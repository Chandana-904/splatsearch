import {
  CLASSES,
  COLORS,
  LATENT_DIM,
  type FieldMode,
  type Literal,
  channelFraction,
  classMargin,
  decodeLatent,
  parseQuery,
  relevancyOf,
  topLabels,
} from "@/splat/basis";
import type { InstanceInfo, LabelTable, Scene } from "@/splat/scene";

export interface Hit {
  instanceId: number;
  label: string;
  score: number;
  count: number;
  centroid: [number, number, number];
  aabbMin: [number, number, number];
  aabbMax: [number, number, number];
}

export interface QueryResult {
  text: string;
  hits: Hit[];
  explanation: string;
  unknown: string[];
  peakiness: number;
  iou: number | null;
  sharpness: number;
  reverse: { label: string; score: number }[] | null;
}

export interface QueryOptions {
  field: FieldMode;
  temperature: number;
  threshold: number;
  featuresOn: boolean;
  visible: (index: number) => boolean;
}

interface Box {
  min: [number, number, number];
  max: [number, number, number];
}

function emptyBox(): Box {
  return {
    min: [Infinity, Infinity, Infinity],
    max: [-Infinity, -Infinity, -Infinity],
  };
}

function addPoint(box: Box, x: number, y: number, z: number) {
  if (x < box.min[0]) box.min[0] = x;
  if (y < box.min[1]) box.min[1] = y;
  if (z < box.min[2]) box.min[2] = z;
  if (x > box.max[0]) box.max[0] = x;
  if (y > box.max[1]) box.max[1] = y;
  if (z > box.max[2]) box.max[2] = z;
}

function volume(box: Box): number {
  if (box.min[0] === Infinity) return 0;
  return (
    Math.max(0.04, box.max[0] - box.min[0]) *
    Math.max(0.04, box.max[1] - box.min[1]) *
    Math.max(0.04, box.max[2] - box.min[2])
  );
}

function iou(a: Box, b: Box): number {
  if (a.min[0] === Infinity || b.min[0] === Infinity) return 0;
  const ix = Math.max(0, Math.min(a.max[0], b.max[0]) - Math.max(a.min[0], b.min[0]));
  const iy = Math.max(0, Math.min(a.max[1], b.max[1]) - Math.max(a.min[1], b.min[1]));
  const iz = Math.max(0, Math.min(a.max[2], b.max[2]) - Math.max(a.min[2], b.min[2]));
  const inter = ix * iy * iz;
  const union = volume(a) + volume(b) - inter;
  return union > 1e-6 ? inter / union : 0;
}

function horiz(a: InstanceInfo, b: InstanceInfo) {
  const dx = a.centroid[0] - b.centroid[0];
  const dz = a.centroid[2] - b.centroid[2];
  return Math.hypot(dx, dz);
}

function classNameOf(lit: Literal): string | null {
  if (lit.lex.kind !== "class") return null;
  return CLASSES[lit.lex.index];
}

function anchorHit(inst: InstanceInfo, anchors: Literal[]): boolean {
  for (const lit of anchors) {
    const name = classNameOf(lit);
    if (name && inst.className === name) return true;
  }
  return false;
}

const decoded = new Float32Array(LATENT_DIM);

export function measureSharpness(scene: Scene, field: FieldMode): number {
  if (!scene.hasLanguage || scene.count === 0) return 0;
  const step = Math.max(1, Math.floor(scene.count / 240));
  let acc = 0;
  let n = 0;
  for (let i = 0; i < scene.count; i += step) {
    decodeLatent(scene.latents, i * LATENT_DIM, field, decoded);
    if (field === "one-stage") {
      const bleed = scene.instances[scene.instanceIds[i]]?.bleed;
      if (bleed) for (let d = 0; d < LATENT_DIM; d++) decoded[d] += bleed[d] * 0.28;
    }
    acc += classMargin(decoded);
    n++;
  }
  return n ? acc / n : 0;
}

export function describeGaussian(scene: Scene, index: number, field: FieldMode, temperature: number) {
  const named = scene.labelTable?.labels[scene.instanceIds[index] ?? 0]?.name;
  if (named) return [{ label: named, score: 1 }];
  decodeLatent(scene.latents, index * LATENT_DIM, field, decoded);
  if (field === "one-stage") {
    const bleed = scene.instances[scene.instanceIds[index]]?.bleed;
    if (bleed) for (let d = 0; d < LATENT_DIM; d++) decoded[d] += bleed[d] * 0.28;
  }
  return topLabels(decoded, temperature);
}

const LABEL_RELS: { phrase: string; type: "near" | "on"; maxDist: number }[] = [
  { phrase: "on top of", type: "on", maxDist: 0.8 },
  { phrase: "next to", type: "near", maxDist: 1.25 },
  { phrase: "near the", type: "near", maxDist: 1.8 },
  { phrase: "by the", type: "near", maxDist: 1.8 },
  { phrase: "on the", type: "on", maxDist: 0.8 },
  { phrase: "beside", type: "near", maxDist: 1.25 },
];

function tidyLabelText(text: string): string {
  return text
    .toLowerCase()
    .replace(/\bshow me\b/g, " ")
    .replace(/\bfind\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function dropArticles(text: string): string {
  return text.replace(/\b(the|a|an)\b/g, " ").replace(/\s+/g, " ").trim();
}

function lookupLabel(table: LabelTable, phrase: string): number[] | null {
  const key = phrase.trim();
  if (!key) return null;
  const group = table.phraseGroups[key];
  if (group) {
    const ids: number[] = [];
    for (const name of group) {
      const hit = table.lookup.get(name.toLowerCase());
      if (hit) for (const id of hit) if (!ids.includes(id)) ids.push(id);
    }
    return ids;
  }
  const exact = table.lookup.get(key);
  if (exact?.length) return exact.slice();
  if (key.endsWith("s")) {
    const stem = table.lookup.get(key.slice(0, -1));
    if (stem?.length) return stem.slice();
  }
  const words = key.split(/\s+/).filter(Boolean);
  if (words.length < 2) return null;
  const ids: number[] = [];
  for (const word of words) {
    let hit = table.lookup.get(word);
    if (!hit?.length && word.endsWith("s")) hit = table.lookup.get(word.slice(0, -1));
    if (!hit?.length) return null;
    for (const id of hit) if (!ids.includes(id)) ids.push(id);
  }
  return ids;
}

function resolveLabelClause(table: LabelTable, clause: string): Set<number> | null {
  const plain = dropArticles(clause);
  const named = lookupLabel(table, clause) ?? (plain !== clause ? lookupLabel(table, plain) : null);
  if (named) return new Set(named);
  let subject = clause;
  let relation: (typeof LABEL_RELS)[number] | null = null;
  let anchorText = "";
  for (const rel of LABEL_RELS) {
    const at = clause.indexOf(rel.phrase);
    if (at <= 0) continue;
    subject = clause.slice(0, at).trim();
    anchorText = clause.slice(at + rel.phrase.length).trim();
    relation = rel;
    break;
  }
  if (!relation) return null;
  const subjects = lookupLabel(table, dropArticles(subject));
  if (!subjects) return null;
  const anchors = lookupLabel(table, dropArticles(anchorText));
  if (!anchors) return null;
  const kept = new Set<number>();
  for (const sid of subjects) {
    const inst = table.labels[sid];
    if (!inst) continue;
    for (const aid of anchors) {
      const anchor = table.labels[aid];
      if (!anchor) continue;
      const h = horiz(instAs(inst), instAs(anchor));
      const dy = inst.centroid[1] - anchor.centroid[1];
      const ok = relation.type === "on" ? h <= relation.maxDist && dy > -0.08 && dy < 1.2 : h <= relation.maxDist;
      if (ok) kept.add(sid);
    }
  }
  return kept;
}

function instAs(rec: { id: number; name: string; className: string; centroid: [number, number, number]; aabbMin: [number, number, number]; aabbMax: [number, number, number]; count: number }): InstanceInfo {
  return {
    id: rec.id,
    label: rec.name,
    className: rec.className,
    centroid: rec.centroid,
    aabbMin: rec.aabbMin,
    aabbMax: rec.aabbMax,
    count: rec.count,
    colorName: "gray",
    bleed: new Float32Array(0),
  };
}

/** Exact label-table match. Null means the phrase is not fully covered, so the latent path should run. */
function queryLabels(scene: Scene, text: string, _opts: QueryOptions): QueryResult | null {
  const table = scene.labelTable;
  if (!table) return null;
  const cleaned = tidyLabelText(text);
  if (!cleaned) return null;
  const parts = cleaned.split(/\s+or\s+/).map((part) => part.trim()).filter(Boolean);
  if (parts.length === 0) return null;
  const matched = new Set<number>();
  for (const part of parts) {
    const ids = resolveLabelClause(table, part);
    if (!ids) return null;
    for (const id of ids) matched.add(id);
  }
  const raw = new Float32Array(scene.count);
  const norm = new Float32Array(scene.count);
  let n = 0;
  const counts = new Map<number, number>();
  for (let i = 0; i < scene.count; i++) {
    const id = scene.instanceIds[i];
    if (!matched.has(id)) continue;
    raw[i] = 1;
    norm[i] = 1;
    n++;
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  const hits: Hit[] = [];
  const quiet: string[] = [];
  let sparse = 0;
  for (const id of matched) {
    const rec = table.labels[id];
    const count = counts.get(id) ?? 0;
    if (!rec || rec.count < 50) {
      if (rec && rec.count < 50) sparse++;
      continue;
    }
    if (count === 0) {
      quiet.push(rec.name);
      continue;
    }
    hits.push({
      instanceId: id,
      label: rec.name,
      score: 1,
      count,
      centroid: rec.centroid,
      aabbMin: rec.aabbMin,
      aabbMax: rec.aabbMax,
    });
  }
  hits.sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  const names = hits.map((hit) => hit.label);
  const shown = names.length > 4 ? `${names.slice(0, 4).join(", ")} …` : names.join(", ");
  const result: QueryResult = {
    text,
    hits,
    explanation: names.length
      ? `Matched labels: ${shown} (${n.toLocaleString()} Gaussians)`
      : quiet.length
        ? `Matched labels: ${quiet.join(", ")} (0 Gaussians)`
        : sparse
          ? "That object is too small in this capture to highlight."
          : "No labeled object is that close to the anchor.",
    unknown: [],
    peakiness: n ? scene.count / n : 0,
    iou: null,
    sharpness: 0,
    reverse: null,
  };
  publish(raw, norm);
  return result;
}

export function executeQuery(scene: Scene, text: string, opts: QueryOptions): QueryResult {
  const semantic = Boolean(scene.labelTable);
  const covered = semantic && (scene.labeledCount ?? 0) >= scene.count && scene.count > 0;
  if (semantic && text.trim() && !covered) {
    const raw = new Float32Array(scene.count);
    const norm = new Float32Array(scene.count);
    publish(raw, norm);
    return {
      text,
      hits: [],
      explanation: "Indexing labels…",
      unknown: [],
      peakiness: 0,
      iou: null,
      sharpness: 0,
      reverse: null,
    };
  }
  if (scene.labelTable && text.trim()) {
    const labeled = queryLabels(scene, text, opts);
    if (labeled) return labeled;
  }
  const raw = new Float32Array(scene.count);
  const norm = new Float32Array(scene.count);
  const parsed = parseQuery(text.trim());
  const sharpness = measureSharpness(scene, opts.field);
  const base: QueryResult = {
    text,
    hits: [],
    explanation: "",
    unknown: parsed.unknown,
    peakiness: 0,
    iou: null,
    sharpness,
    reverse: null,
  };

  if (!text.trim()) {
    base.explanation = "Type a query. The Gaussians are the index.";
    publish(raw, norm);
    return base;
  }
  if (!scene.hasLanguage || !opts.featuresOn) {
    base.explanation = scene.hasLanguage
      ? "Language field is still training. Orbit works — search turns on after the language stage."
      : "This splat has RGB only. Language search needs a Studio or Live field — load an example, or run Studio once a CUDA worker is attached.";
    publish(raw, norm);
    return base;
  }
  if (parsed.clauses.length === 0) {
    base.explanation = parsed.unknown.length
      ? `No open-vocab basis for “${parsed.unknown[0]}”. Try a noun or a color.`
      : "That query didn’t contain a searchable word.";
    publish(raw, norm);
    return base;
  }

  const allow = new Uint8Array(scene.instances.length);
  allow.fill(1);
  for (const clause of parsed.clauses) {
    if (!clause.relation) continue;
    const anchors = scene.instances.filter((inst) => anchorHit(inst, clause.relation!.anchor));
    if (anchors.length === 0) continue;
    const next = new Uint8Array(scene.instances.length);
    for (const inst of scene.instances) {
      for (const anchor of anchors) {
        const h = horiz(inst, anchor);
        const dy = inst.centroid[1] - anchor.centroid[1];
        const ok =
          clause.relation.type === "on"
            ? h <= clause.relation.maxDist && dy > -0.08 && dy < 1.2
            : h <= clause.relation.maxDist;
        if (ok) next[inst.id] = 1;
      }
    }
    for (let i = 0; i < allow.length; i++) allow[i] = allow[i] && next[i] ? 1 : 0;
  }

  let maxRaw = 0;
  for (let i = 0; i < scene.count; i++) {
    if (!opts.visible(i)) continue;
    const id = scene.instanceIds[i];
    if (!allow[id]) continue;
    decodeLatent(scene.latents, i * LATENT_DIM, opts.field, decoded);
    if (opts.field === "one-stage") {
      const bleed = scene.instances[id]?.bleed;
      if (bleed) for (let d = 0; d < LATENT_DIM; d++) decoded[d] += bleed[d] * 0.28;
    }
    let best = 0;
    for (const clause of parsed.clauses) {
      if (clause.positives.length === 0) continue;
      let rel = relevancyOf(decoded, clause.positives, opts.temperature);
      for (const neg of clause.negatives) {
        rel *= Math.exp(-2.4 * channelFraction(decoded, neg.lex));
      }
      if (rel > best) best = rel;
    }
    raw[i] = best;
    if (best > maxRaw) maxRaw = best;
  }

  const CONFIDENT = 1.8;
  const denom = Math.max(maxRaw, CONFIDENT);
  for (let i = 0; i < scene.count; i++) norm[i] = raw[i] / denom;

  const buckets = new Map<
    number,
    { sum: number; n: number; box: Box; cx: number; cy: number; cz: number }
  >();
  const sample: number[] = [];
  const step = Math.max(1, Math.floor(scene.count / 1500));
  for (let i = 0; i < scene.count; i++) {
    if (i % step === 0) sample.push(raw[i]);
    if (norm[i] < opts.threshold || !opts.visible(i)) continue;
    const id = scene.instanceIds[i];
    let b = buckets.get(id);
    if (!b) {
      b = { sum: 0, n: 0, box: emptyBox(), cx: 0, cy: 0, cz: 0 };
      buckets.set(id, b);
    }
    b.sum += norm[i];
    b.n++;
    const o = i * 3;
    b.cx += scene.positions[o];
    b.cy += scene.positions[o + 1];
    b.cz += scene.positions[o + 2];
    addPoint(b.box, scene.positions[o], scene.positions[o + 1], scene.positions[o + 2]);
  }
  sample.sort((a, c) => a - c);
  const median = sample.length ? sample[sample.length >> 1] : 0;
  const peakiness = maxRaw / (median + 1e-3);

  const hits: Hit[] = [];
  if (maxRaw >= CONFIDENT) {
    for (const [id, b] of buckets) {
      if (b.n < 8) continue;
      const inst = scene.instances[id];
      hits.push({
        instanceId: id,
        label: inst?.label ?? "region",
        score: b.sum / b.n,
        count: b.n,
        centroid: [b.cx / b.n, b.cy / b.n, b.cz / b.n],
        aabbMin: [b.box.min[0], b.box.min[1], b.box.min[2]],
        aabbMax: [b.box.max[0], b.box.max[1], b.box.max[2]],
      });
    }
  }
  hits.sort((a, c) => c.score - a.score || c.count - a.count);
  const top = hits.slice(0, 5);

  const pred = emptyBox();
  const gt = emptyBox();
  for (let i = 0; i < scene.count; i++) {
    if (!opts.visible(i)) continue;
    const o = i * 3;
    const x = scene.positions[o];
    const y = scene.positions[o + 1];
    const z = scene.positions[o + 2];
    if (norm[i] >= opts.threshold) addPoint(pred, x, y, z);
    const inst = scene.instances[scene.instanceIds[i]];
    if (!inst || !allow[inst.id]) continue;
    if (oracle(inst, parsed.clauses)) addPoint(gt, x, y, z);
  }

  base.hits = top;
  base.peakiness = peakiness;
  base.iou = gt.min[0] === Infinity ? null : iou(pred, gt);
  if (top.length === 0) {
    base.explanation =
      maxRaw < CONFIDENT
        ? "No sharp peak — nothing in view matches that phrase yet."
        : "Nothing crossed the threshold. Drag threshold down, or try a chip.";
  } else {
    const box = base.iou === null ? "" : ` · box IoU ${base.iou.toFixed(2)}`;
    base.explanation = `${top[0].label} · ${top[0].score.toFixed(2)} · peak ${peakiness.toFixed(1)}×${box}`;
  }
  publish(raw, norm);
  return base;
}

function clauseMatches(inst: InstanceInfo, clause: { positives: Literal[]; negatives: Literal[] }): boolean {
  const classes = clause.positives.filter((lit) => lit.lex.kind === "class");
  const colors = clause.positives.filter((lit) => lit.lex.kind === "color");
  const generics = clause.positives.filter((lit) => lit.lex.kind === "generic");
  if (classes.length && !classes.some((lit) => classNameOf(lit) === inst.className)) return false;
  if (colors.length && !colors.some((lit) => lit.lex.kind === "color" && COLORS[lit.lex.index] === inst.colorName)) return false;
  if (!classes.length && !colors.length && generics.length) {
    return inst.className !== "wall" && inst.className !== "floor" && inst.className !== "ceiling";
  }
  if (!classes.length && !colors.length && !generics.length) return false;
  for (const neg of clause.negatives) {
    if (neg.lex.kind === "color" && COLORS[neg.lex.index] === inst.colorName) return false;
    if (neg.lex.kind === "class" && classNameOf(neg) === inst.className) return false;
  }
  return true;
}

function oracle(inst: InstanceInfo, clauses: { positives: Literal[]; negatives: Literal[] }[]): boolean {
  return clauses.some((clause) => clauseMatches(inst, clause));
}

export const buffers: { raw: Float32Array; norm: Float32Array; version: number } = {
  raw: new Float32Array(0),
  norm: new Float32Array(0),
  version: 0,
};

function publish(raw: Float32Array, norm: Float32Array) {
  buffers.raw = raw;
  buffers.norm = norm;
  buffers.version++;
}

export interface AuditRow {
  query: string;
  top: string;
  ok: boolean;
  detail: string;
}

export function auditScene(scene: Scene): AuditRow[] {
  const opts: QueryOptions = {
    field: "studio",
    temperature: 0.36,
    threshold: 0.45,
    featuresOn: true,
    visible: () => true,
  };
  const expect: [string, (hits: Hit[]) => boolean][] =
    scene.id === "living-room-semantic"
      ? [["sofa", (h) => h.some((x) => x.label === "sofa")]]
      : scene.id === "lego-kitchen-semantic"
        ? [["lego bulldozer", (h) => h.some((x) => x.label === "lego bulldozer")]]
        : scene.id === "kitchen-counter-semantic"
          ? [["oven gloves", (h) => h.some((x) => x.label === "oven gloves")]]
          : scene.id === "bonsai-room-semantic"
            ? [["bonsai tree", (h) => h.some((x) => x.label === "bonsai tree")]]
            : scene.id === "desk-semantic"
              ? [["laptop", (h) => h.some((x) => x.label === "laptop")]]
              : scene.id === "table-semantic"
                ? [["bottle", (h) => h.some((x) => x.label === "bottle")]]
                : [];
  return expect.map(([query, pred]) => {
    const result = executeQuery(scene, query, opts);
    const ok = pred(result.hits) && (result.iou === null || result.iou > 0.15);
    return {
      query,
      top: result.hits.map((h) => `${h.label}:${h.score.toFixed(2)}`).join(", ") || "—",
      ok,
      detail: result.explanation,
    };
  });
}
