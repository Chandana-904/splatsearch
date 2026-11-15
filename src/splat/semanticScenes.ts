import { decodeSplat } from "@/splat/splatBytes";
import { CLASSES, COLORS, LATENT_DIM, MATERIALS, writeLatent, type MaterialName } from "@/splat/basis";
import type { InstanceInfo, LabelRecord, Scene } from "@/splat/scene";

/** File-backed scenes other than the living room. Living Room keeps its own loader. */
export const SEMANTIC_FILES: Record<
  string,
  {
    slug: string;
    json: string;
    splat: string;
    labels: string;
    count: number;
    hqSplat: string;
    hqLabels: string;
    hqCount: number;
    name: string;
  }
> = {
  "lego-kitchen-semantic": {
    slug: "lego-kitchen",
    json: "lego-kitchen.labels.json",
    splat: "lego-kitchen_app.splat",
    labels: "lego-kitchen_app.labels.bin",
    count: 250000,
    hqSplat: "lego-kitchen_hq.splat",
    hqLabels: "lego-kitchen_hq.labels.bin",
    hqCount: 780000,
    name: "Lego Bulldozer Table (semantic)",
  },
  "kitchen-counter-semantic": {
    slug: "kitchen-counter",
    json: "kitchen-counter.labels.json",
    splat: "kitchen-counter_app.splat",
    labels: "kitchen-counter_app.labels.bin",
    count: 250000,
    hqSplat: "kitchen-counter_hq.splat",
    hqLabels: "kitchen-counter_hq.labels.bin",
    hqCount: 780000,
    name: "Kitchen Counter (semantic)",
  },
  "bonsai-room-semantic": {
    slug: "bonsai-room",
    json: "bonsai-room.labels.json",
    splat: "bonsai-room_app.splat",
    labels: "bonsai-room_app.labels.bin",
    count: 250000,
    hqSplat: "bonsai-room_hq.splat",
    hqLabels: "bonsai-room_hq.labels.bin",
    hqCount: 780000,
    name: "Bonsai Studio (semantic)",
  },
  "desk-semantic": {
    slug: "desk",
    json: "desk.labels.json",
    splat: "desk_app.splat",
    labels: "desk_app.labels.bin",
    count: 250000,
    hqSplat: "desk_hq.splat",
    hqLabels: "desk_hq.labels.bin",
    hqCount: 353436,
    name: "My Desk",
  },
  "table-semantic": {
    slug: "table",
    json: "table.labels.json",
    splat: "table_app.splat",
    labels: "table_app.labels.bin",
    count: 250000,
    hqSplat: "table_hq.splat",
    hqLabels: "table_hq.labels.bin",
    hqCount: 366117,
    name: "My Table",
  },
};

export function isExtraSemantic(id: string): boolean {
  return Object.prototype.hasOwnProperty.call(SEMANTIC_FILES, id);
}

export function semanticHqReady(id: string): boolean {
  return Boolean(SEMANTIC_FILES[id]?.hqSplat);
}

export function semanticLabel(id: string): string | null {
  return SEMANTIC_FILES[id]?.name ?? null;
}

/** Register a scene whose files are already blob: or http URLs. Same decode path as the examples. */
export function registerSemanticScene(id: string, spec: (typeof SEMANTIC_FILES)[string]) {
  SEMANTIC_FILES[id] = spec;
}

export function unregisterSemanticScene(id: string) {
  delete SEMANTIC_FILES[id];
  jobs.delete(id);
  jobs.delete(`${id}:hq`);
  cache.delete(id);
  cache.delete(`${id}:hq`);
}

function assetUrl(base: string, name: string): string {
  if (/^(?:blob:|https?:)/i.test(name)) return name;
  return `${base}/${name}`;
}

interface RawLabel {
  id: number;
  name: string;
  segColor: [number, number, number];
  basis: { classes: [string, number][]; material: string | null; color?: string | null };
  synonyms: string[];
  countApp: number;
  countHQ?: number;
  centroid?: [number, number, number];
  aabbMin?: [number, number, number];
  aabbMax?: [number, number, number];
}

interface RawView {
  name: string;
  eye: [number, number, number];
  target: [number, number, number];
  fovY: number;
  cutY?: number;
}

interface SceneJson {
  id: string;
  name: string;
  blurb: string;
  chips: string[];
  home: { eye: [number, number, number]; target: [number, number, number]; fovY: number };
  views: RawView[];
  labels: RawLabel[];
  phraseGroups: Record<string, string[]>;
}

const cache = new Map<string, Scene>();

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function triplet(v: [number, number, number] | undefined, fallback: [number, number, number]): [number, number, number] {
  return v && v.length === 3 ? [v[0], v[1], v[2]] : fallback;
}

function paintLatent(dst: Float32Array, label: RawLabel) {
  const rng = mulberry32(1000 + label.id);
  const classes = label.basis.classes.filter((row): row is [string, number] => CLASSES.includes(row[0] as (typeof CLASSES)[number]));
  const colorName = label.basis.color;
  const color =
    colorName && COLORS.includes(colorName as (typeof COLORS)[number]) ? ([[colorName, 0.9]] as [string, number][]) : [];
  const material =
    label.basis.material && (MATERIALS as readonly string[]).includes(label.basis.material)
      ? ([[label.basis.material, 0.6]] as [MaterialName, number][])
      : [];
  writeLatent(dst, 0, classes, color, material, rng);
}

interface Listener {
  onProgress: (progress: number, label: string) => void;
  onPartial: (scene: Scene) => void;
}

interface DecodeJob {
  promise: Promise<Scene>;
  scene: Scene | null;
  progress: number;
  bytes: number;
  byteTotal: number;
  label: string;
  listeners: Set<Listener>;
  labels: Uint8Array | null;
  hq: boolean;
}

const jobs = new Map<string, DecodeJob>();

function bump(scene: Scene) {
  scene.revision = (scene.revision ?? 0) + 1;
}

/** Download fills the bar to 70%. Parsed splats fill it to 97%. Ready is 100%. */
function recompute(job: DecodeJob, label?: string) {
  if (job.progress >= 1) return;
  const bytes = job.byteTotal > 0 ? Math.min(1, job.bytes / job.byteTotal) : 0;
  const expected = job.scene ? job.scene.positions.length / 3 : 0;
  const splats = expected > 0 && job.scene ? Math.min(1, job.scene.count / expected) : 0;
  const blended = Math.max(bytes * 0.7, splats * 0.9);
  job.progress = Math.max(job.progress, Math.min(0.97, blended));
  if (label && job.progress < 0.98) job.label = label;
}

function shellFor(id: string, spec: (typeof SEMANTIC_FILES)[string], json: SceneJson | null, hq = false): Scene {
  const total = hq ? spec.hqCount : spec.count;
  const positions = new Float32Array(total * 3);
  const scales = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const scene: Scene = {
    id: json?.id ?? id,
    name: json?.name ?? spec.name,
    blurb: json?.blurb ?? `Loading ${spec.name}…`,
    source: "example",
    hasLanguage: false,
    count: 0,
    revision: 1,
    positions,
    scales,
    colors,
    coupled: colors,
    opacities: new Float32Array(total),
    latents: new Float32Array(0),
    instanceIds: new Uint16Array(total),
    detailT: new Float32Array(total),
    scanT: new Float32Array(total),
    lastSeen: new Float32Array(total),
    cov: new Float32Array(total * 6),
    instances: [],
    homeEye: json?.home.eye ?? [0, 2, 4],
    homeTarget: json?.home.target ?? [0, 1, 0],
    homeFov: json?.home.fovY ?? 0.8,
    chips: [],
    hq,
  };
  return scene;
}

function applyMeta(scene: Scene, json: SceneJson) {
  scene.id = json.id;
  scene.name = json.name;
  scene.blurb = json.blurb;
  scene.homeEye = json.home.eye;
  scene.homeTarget = json.home.target;
  scene.homeFov = json.home.fovY;
  scene.preparedViews = json.views
    .filter((view) => view.cutY === undefined)
    .map((view) => ({ name: view.name, eye: view.eye, target: view.target, fovY: view.fovY }));
}

function attachTable(scene: Scene, json: SceneJson, hq = false) {
  if (scene.labelTable) return;
  const records: LabelRecord[] = [];
  const lookup = new Map<string, number[]>();
  const addKey = (key: string, id: number) => {
    const k = key.toLowerCase();
    const list = lookup.get(k);
    if (list) list.push(id);
    else lookup.set(k, [id]);
  };
  const instances: InstanceInfo[] = [];
  const seg = new Float32Array(json.labels.length * 3);
  for (const label of json.labels) {
    const count = hq ? (label.countHQ ?? label.countApp) : label.countApp;
    const className = label.basis.classes[0]?.[0] ?? label.name;
    const centroid = triplet(label.centroid, [0, 0, 0]);
    const aabbMin = triplet(label.aabbMin, centroid);
    const aabbMax = triplet(label.aabbMax, centroid);
    const rec: LabelRecord = {
      id: label.id,
      name: label.name,
      className,
      synonyms: label.synonyms.map((s) => s.toLowerCase()),
      count,
      centroid,
      aabbMin,
      aabbMax,
    };
    records[label.id] = rec;
    addKey(label.name, label.id);
    for (const syn of rec.synonyms) addKey(syn, label.id);
    instances[label.id] = {
      id: label.id,
      label: label.name,
      className,
      centroid,
      aabbMin,
      aabbMax,
      count,
      colorName: label.basis.color || "gray",
      bleed: new Float32Array(LATENT_DIM),
    };
    seg[label.id * 3] = label.segColor[0] / 255;
    seg[label.id * 3 + 1] = label.segColor[1] / 255;
    seg[label.id * 3 + 2] = label.segColor[2] / 255;
  }
  scene.instances = instances;
  scene.segColors = seg;
  scene.labelTable = { labels: records, phraseGroups: json.phraseGroups, lookup };
  scene.chips = json.chips.filter((chip) => {
    const rec = records.find((row) => row && row.name === chip);
    return !rec || rec.count >= 50;
  });
}

function applyIds(scene: Scene, labels: Uint8Array): boolean {
  const n = Math.min(scene.count, labels.length);
  const from = scene.labeledCount ?? 0;
  if (n <= from) return false;
  const ids = scene.instanceIds;
  for (let i = from; i < n; i++) ids[i] = labels[i];
  scene.labeledCount = n;
  if (scene.labelTable && n >= scene.count && scene.count > 0) scene.hasLanguage = true;
  return true;
}

async function fillLatents(scene: Scene, json: SceneJson, labels: Uint8Array) {
  if (labels.length < scene.count) {
    throw new Error(`Label file has ${labels.length} bytes for ${scene.count} Gaussians.`);
  }
  applyIds(scene, labels);
  let zmin = Infinity;
  let zmax = -Infinity;
  for (let i = 0; i < scene.count; i++) {
    const z = scene.positions[i * 3 + 2];
    if (z < zmin) zmin = z;
    if (z > zmax) zmax = z;
  }
  const zSpan = Math.max(1e-6, zmax - zmin);
  let maxId = 0;
  for (const label of json.labels) if (label.id > maxId) maxId = label.id;
  const table = new Float32Array((maxId + 1) * LATENT_DIM);
  for (const label of json.labels) {
    const template = new Float32Array(LATENT_DIM);
    paintLatent(template, label);
    table.set(template, label.id * LATENT_DIM);
  }
  if (scene.latents.length < scene.count * LATENT_DIM) scene.latents = new Float32Array(scene.count * LATENT_DIM);
  const latents = scene.latents;
  const ids = scene.instanceIds;
  const detail = scene.detailT;
  const scan = scene.scanT;
  const pos = scene.positions;
  const step = 50000;
  let cursor = 0;
  while (cursor < scene.count) {
    const n = scene.count;
    const end = Math.min(n, cursor + step);
    const inv = 1 / Math.max(1, n);
    for (let i = cursor; i < end; i++) {
      const id = labels[i];
      ids[i] = id;
      detail[i] = i * inv;
      scan[i] = (pos[i * 3 + 2] - zmin) * (1 / zSpan);
      const o = i * LATENT_DIM;
      const s = id * LATENT_DIM;
      for (let k = 0; k < LATENT_DIM; k++) latents[o + k] = table[s + k];
    }
    cursor = end;
    if (cursor < scene.count) await new Promise((resolve) => setTimeout(resolve, 0));
  }
  scene.labeledCount = scene.count;
  scene.hasLanguage = true;
  bump(scene);
}

async function fillLanguage(scene: Scene, json: SceneJson, labels: Uint8Array, hq = false) {
  attachTable(scene, json, hq);
  await fillLatents(scene, json, labels);
}

function concatBytes(parts: Uint8Array[], got: number) {
  const out = new Uint8Array(got);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.byteLength;
  }
  return out;
}

function absorbChunk(
  job: DecodeJob,
  id: string,
  spec: (typeof SEMANTIC_FILES)[string],
  json: SceneJson | null,
  start: number,
  decoded: { positions: Float32Array; scales: Float32Array; colors: Float32Array; opacities: Float32Array; cov: Float32Array },
) {
  const count = decoded.opacities.length;
  if (!count) return;
  if (!job.scene) job.scene = shellFor(id, spec, json, job.hq);
  const scene = job.scene;
  scene.positions.set(decoded.positions, start * 3);
  scene.scales.set(decoded.scales, start * 3);
  scene.colors.set(decoded.colors, start * 3);
  scene.opacities.set(decoded.opacities, start);
  scene.cov.set(decoded.cov, start * 6);
  scene.count = Math.max(scene.count, start + count);
  if (job.labels) applyIds(scene, job.labels);
  bump(scene);
  recompute(job, job.byteTotal > 0 && job.bytes < job.byteTotal ? "Downloading" : "Drawing");
  publish(job);
}

function publish(job: DecodeJob) {
  for (const listener of job.listeners) {
    listener.onProgress(job.progress, job.label);
    if (job.scene && job.scene.count > 0) listener.onPartial(job.scene);
  }
}

function ensureJob(id: string, hq = false): DecodeJob {
  const spec = SEMANTIC_FILES[id];
  if (!spec) throw new Error(`Unknown semantic scene ${id}.`);
  const key = hq ? `${id}:hq` : id;
  const existing = jobs.get(key);
  if (existing) return existing;
  const base = `/examples/${spec.slug}`;
  const splatName = hq ? spec.hqSplat : spec.splat;
  const labelName = hq ? spec.hqLabels : spec.labels;
  let settled = false;
  let resolveJob: (scene: Scene) => void = () => {};
  let rejectJob: (error: Error) => void = () => {};
  const promise = new Promise<Scene>((resolve, reject) => {
    resolveJob = resolve;
    rejectJob = reject;
  });
  const job: DecodeJob = {
    promise,
    scene: null,
    progress: 0,
    bytes: 0,
    byteTotal: 0,
    label: "Fetching scene",
    listeners: new Set(),
    labels: null,
    hq,
  };
  jobs.set(key, job);
  const jsonPromise = fetch(assetUrl(base, spec.json)).then((res) => {
    if (!res.ok) throw new Error(`Could not load ${spec.json}.`);
    return res.json() as Promise<SceneJson>;
  });
  const worker = new Worker(new URL("./living.worker.ts", import.meta.url), { type: "module" });
  let labels: Uint8Array | null = null;
  let json: SceneJson | null = null;
  let geometryDone = false;
  const fail = (error: unknown) => {
    if (settled) return;
    settled = true;
    worker.terminate();
    jobs.delete(key);
    rejectJob(error instanceof Error ? error : new Error(`Could not load ${spec.name}.`));
  };
  const finish = async () => {
    if (!geometryDone || !labels || !json || !job.scene || settled) return;
    try {
      applyMeta(job.scene, json);
      job.progress = Math.max(job.progress, 0.99);
      job.label = "Indexing labels";
      publish(job);
      await fillLanguage(job.scene, json, labels, hq);
      if (settled) return;
      job.progress = 1;
      job.label = "Ready";
      publish(job);
      settled = true;
      worker.terminate();
      cache.set(key, job.scene);
      resolveJob(job.scene);
    } catch (error) {
      fail(error);
    }
  };
  void jsonPromise
    .then((value) => {
      json = value;
      if (!job.scene) job.scene = shellFor(id, spec, value, hq);
      applyMeta(job.scene, value);
      attachTable(job.scene, value, hq);
      if (job.labels && applyIds(job.scene, job.labels)) bump(job.scene);
      if (job.scene.count > 0) publish(job);
      void finish();
    })
    .catch(fail);
  worker.onmessage = (event: MessageEvent) => {
    const msg = event.data as {
      type: string;
      start?: number;
      count?: number;
      total?: number;
      positions?: Float32Array;
      scales?: Float32Array;
      colors?: Float32Array;
      opacities?: Float32Array;
      cov?: Float32Array;
      message?: string;
    };
    if (msg.type === "chunk" && msg.positions && msg.scales && msg.colors && msg.opacities && msg.cov) {
      absorbChunk(job, id, spec, json, msg.start ?? 0, {
        positions: msg.positions,
        scales: msg.scales,
        colors: msg.colors,
        opacities: msg.opacities,
        cov: msg.cov,
      });
      return;
    }
    if (msg.type === "done") {
      geometryDone = true;
      if (job.scene && msg.total) job.scene.count = Math.max(job.scene.count, msg.total);
      if (job.scene && job.labels) applyIds(job.scene, job.labels);
      job.progress = Math.max(job.progress, 0.98);
      job.label = "Preparing splats";
      if (job.scene) bump(job.scene);
      publish(job);
      void finish();
      return;
    }
    if (msg.type === "error") fail(new Error(msg.message || `Could not parse ${spec.name}.`));
  };
  worker.onerror = () => fail(new Error(`The ${spec.name} parser stopped.`));
  void (async () => {
    try {
      const [splatRes, labelRes] = await Promise.all([fetch(assetUrl(base, splatName)), fetch(assetUrl(base, labelName))]);
      if (!splatRes.ok) throw new Error(`Could not load ${splatName} (${splatRes.status}).`);
      if (!labelRes.ok) throw new Error(`Could not load ${labelName} (${labelRes.status}).`);
      const labelsTask = labelRes.arrayBuffer().then((buf) => {
        labels = new Uint8Array(buf);
        job.labels = labels;
        if (json && job.scene) attachTable(job.scene, json, hq);
        if (job.scene && applyIds(job.scene, labels)) {
          bump(job.scene);
          publish(job);
        }
        void finish();
      });
      const total = Number(splatRes.headers.get("content-length") || 0) || (hq ? spec.hqCount : spec.count) * 32;
      const report = (got: number) => {
        if (settled) return;
        job.bytes = got;
        job.byteTotal = total;
        recompute(job, "Downloading");
        for (const listener of job.listeners) listener.onProgress(job.progress, job.label);
      };
      const reader = splatRes.body?.getReader();
      const forward = (part: Uint8Array) => {
        worker.postMessage({ type: "bytes", bytes: part.buffer }, [part.buffer]);
      };
      if (!reader) {
        const bytes = new Uint8Array(await splatRes.arrayBuffer());
        report(bytes.byteLength);
        const n = Math.floor(bytes.byteLength / 32);
        absorbChunk(job, id, spec, json, 0, decodeSplat(bytes, 0, Math.min(2048, n)));
        forward(bytes.slice());
      } else {
        const parts: Uint8Array[] = [];
        let got = 0;
        let previewed = false;
        report(0);
        for (;;) {
          if (settled) {
            await reader.cancel().catch(() => {});
            break;
          }
          const { done, value } = await reader.read();
          if (done) break;
          if (!value?.byteLength) continue;
          const copy = value.slice();
          parts.push(copy);
          got += copy.byteLength;
          report(got);
          if (!previewed && got >= 2048 * 32) {
            previewed = true;
            const prefix = parts.length === 1 ? parts[0] : concatBytes(parts, got);
            absorbChunk(job, id, spec, json, 0, decodeSplat(prefix, 0, 2048));
          }
        }
        if (!settled && !previewed && got >= 32) {
          const prefix = parts.length === 1 ? parts[0] : concatBytes(parts, got);
          const n = Math.floor(prefix.byteLength / 32);
          absorbChunk(job, id, spec, json, 0, decodeSplat(prefix, 0, Math.min(2048, n)));
        }
        if (!settled && got >= 32) {
          const all = parts.length === 1 ? parts[0] : concatBytes(parts, got);
          forward(all);
        }
      }
      worker.postMessage({ type: "eof" });
      await labelsTask;
    } catch (error) {
      fail(error);
    }
  })();
  return job;
}

export function preloadSemantic(id: string) {
  if (typeof window === "undefined" || !isExtraSemantic(id)) return;
  if (cache.has(id)) return;
  ensureJob(id);
}

export function loadSemanticScene(
  id: string,
  onProgress: (progress: number, label: string) => void,
  onPartial?: (scene: Scene) => void,
  hq = false,
): Promise<Scene> {
  const key = hq ? `${id}:hq` : id;
  const cached = cache.get(key);
  if (cached) {
    onProgress(1, "Ready");
    onPartial?.(cached);
    return Promise.resolve(cached);
  }
  const job = ensureJob(id, hq);
  const listener: Listener = {
    onProgress,
    onPartial: (scene) => onPartial?.(scene),
  };
  job.listeners.add(listener);
  if (job.scene && job.scene.count > 0) onPartial?.(job.scene);
  onProgress(job.progress, job.label);
  return job.promise.finally(() => {
    job.listeners.delete(listener);
  });
}
