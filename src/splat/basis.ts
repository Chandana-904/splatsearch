import { CONFIG } from "@/splat/config";

export const LATENT_DIM = CONFIG.latentDim;
export const CLASS_COUNT = 32;
export const COLOR_COUNT = 12;
export const MATERIAL_COUNT = 4;
export const COLOR_OFFSET = CLASS_COUNT;
export const MATERIAL_OFFSET = CLASS_COUNT + COLOR_COUNT;

export const CLASSES = [
  "wall",
  "floor",
  "ceiling",
  "window",
  "door",
  "sofa",
  "chair",
  "stool",
  "table",
  "desk",
  "tv",
  "monitor",
  "plant",
  "lamp",
  "mug",
  "vase",
  "apple",
  "book",
  "keyboard",
  "laptop",
  "rug",
  "cushion",
  "bottle",
  "shelf",
  "cabinet",
  "flower",
  "pillow",
  "path",
  "bench",
  "foliage",
  "fruit",
  "screen",
] as const;

export const COLORS = [
  "red",
  "orange",
  "yellow",
  "green",
  "blue",
  "cyan",
  "pink",
  "white",
  "black",
  "brown",
  "gray",
  "teal",
] as const;

export const MATERIALS = ["wood", "fabric", "metal", "glass"] as const;

export type ClassName = (typeof CLASSES)[number];
export type ColorName = (typeof COLORS)[number];
export type MaterialName = (typeof MATERIALS)[number];
export type FieldMode = "studio" | "two-stage" | "one-stage";

const CLASS_INDEX = new Map<string, number>(CLASSES.map((name, i) => [name, i]));
const COLOR_INDEX = new Map<string, number>(COLORS.map((name, i) => [name, i]));
const MATERIAL_INDEX = new Map<string, number>(MATERIALS.map((name, i) => [name, i]));

export function classIndex(name: string): number {
  const i = CLASS_INDEX.get(name);
  if (i === undefined) throw new Error(`Unknown class ${name}`);
  return i;
}

export function colorIndex(name: string): number {
  const i = COLOR_INDEX.get(name);
  if (i === undefined) throw new Error(`Unknown color ${name}`);
  return i;
}

export type Lexeme =
  | { kind: "class"; index: number }
  | { kind: "color"; index: number }
  | { kind: "material"; index: number }
  | { kind: "generic" };

const LEX = new Map<string, Lexeme>();

function add(word: string, lex: Lexeme) {
  LEX.set(word, lex);
}

for (let i = 0; i < CLASSES.length; i++) add(CLASSES[i], { kind: "class", index: i });
for (let i = 0; i < COLORS.length; i++) add(COLORS[i], { kind: "color", index: i });
for (let i = 0; i < MATERIALS.length; i++) add(MATERIALS[i], { kind: "material", index: i });

const ALIASES: [string, Lexeme][] = [
  ["walls", { kind: "class", index: classIndex("wall") }],
  ["ground", { kind: "class", index: classIndex("floor") }],
  ["windows", { kind: "class", index: classIndex("window") }],
  ["couch", { kind: "class", index: classIndex("sofa") }],
  ["settee", { kind: "class", index: classIndex("sofa") }],
  ["loveseat", { kind: "class", index: classIndex("sofa") }],
  ["chairs", { kind: "class", index: classIndex("chair") }],
  ["seat", { kind: "class", index: classIndex("chair") }],
  ["stools", { kind: "class", index: classIndex("stool") }],
  ["tables", { kind: "class", index: classIndex("table") }],
  ["desk", { kind: "class", index: classIndex("desk") }],
  ["desks", { kind: "class", index: classIndex("desk") }],
  ["television", { kind: "class", index: classIndex("tv") }],
  ["tele", { kind: "class", index: classIndex("tv") }],
  ["display", { kind: "class", index: classIndex("monitor") }],
  ["monitor", { kind: "class", index: classIndex("monitor") }],
  ["plants", { kind: "class", index: classIndex("plant") }],
  ["houseplant", { kind: "class", index: classIndex("plant") }],
  ["succulent", { kind: "class", index: classIndex("plant") }],
  ["potted", { kind: "class", index: classIndex("plant") }],
  ["lamps", { kind: "class", index: classIndex("lamp") }],
  ["light", { kind: "class", index: classIndex("lamp") }],
  ["mugs", { kind: "class", index: classIndex("mug") }],
  ["cup", { kind: "class", index: classIndex("mug") }],
  ["cups", { kind: "class", index: classIndex("mug") }],
  ["coffee", { kind: "class", index: classIndex("mug") }],
  ["espresso", { kind: "class", index: classIndex("mug") }],
  ["teacup", { kind: "class", index: classIndex("mug") }],
  ["vases", { kind: "class", index: classIndex("vase") }],
  ["apples", { kind: "class", index: classIndex("apple") }],
  ["books", { kind: "class", index: classIndex("book") }],
  ["notebook", { kind: "class", index: classIndex("book") }],
  ["laptop", { kind: "class", index: classIndex("laptop") }],
  ["computer", { kind: "class", index: classIndex("laptop") }],
  ["macbook", { kind: "class", index: classIndex("laptop") }],
  ["rug", { kind: "class", index: classIndex("rug") }],
  ["carpet", { kind: "class", index: classIndex("rug") }],
  ["cushions", { kind: "class", index: classIndex("cushion") }],
  ["bottles", { kind: "class", index: classIndex("bottle") }],
  ["shelves", { kind: "class", index: classIndex("shelf") }],
  ["bookshelf", { kind: "class", index: classIndex("shelf") }],
  ["flowers", { kind: "class", index: classIndex("flower") }],
  ["bloom", { kind: "class", index: classIndex("flower") }],
  ["pillows", { kind: "class", index: classIndex("pillow") }],
  ["foliage", { kind: "class", index: classIndex("foliage") }],
  ["leaves", { kind: "class", index: classIndex("foliage") }],
  ["bush", { kind: "class", index: classIndex("foliage") }],
  ["fruits", { kind: "class", index: classIndex("fruit") }],
  ["screens", { kind: "class", index: classIndex("screen") }],
  ["something", { kind: "generic" }],
  ["anything", { kind: "generic" }],
  ["object", { kind: "generic" }],
  ["grey", { kind: "color", index: colorIndex("gray") }],
  ["wooden", { kind: "material", index: MATERIAL_INDEX.get("wood")! }],
  ["cloth", { kind: "material", index: MATERIAL_INDEX.get("fabric")! }],
  ["metallic", { kind: "material", index: MATERIAL_INDEX.get("metal")! }],
];

for (const [word, lex] of ALIASES) add(word, lex);

const STOP = new Set([
  "the",
  "a",
  "an",
  "of",
  "please",
  "show",
  "me",
  "find",
  "where",
  "is",
  "in",
  "my",
  "some",
  "to",
  "for",
  "this",
  "that",
]);

export function lookupToken(raw: string): Lexeme | null {
  const word = raw.toLowerCase().replace(/[^a-z-]/g, "");
  if (!word || STOP.has(word)) return null;
  const hit = LEX.get(word);
  if (hit) return hit;
  if (word.endsWith("s")) {
    const stem = LEX.get(word.slice(0, -1));
    if (stem) return stem;
  }
  return null;
}

export interface Literal {
  negated: boolean;
  lex: Lexeme;
  raw: string;
}

export interface Clause {
  positives: Literal[];
  negatives: Literal[];
  relation: { type: "near" | "on"; maxDist: number; anchor: Literal[] } | null;
}

const RELATIONS: { phrase: string; type: "near" | "on"; maxDist: number }[] = [
  { phrase: "next to", type: "near", maxDist: 1.25 },
  { phrase: "beside", type: "near", maxDist: 1.25 },
  { phrase: "by the", type: "near", maxDist: 1.8 },
  { phrase: "near the", type: "near", maxDist: 1.8 },
  { phrase: "against the", type: "near", maxDist: 1.4 },
  { phrase: "on top of", type: "on", maxDist: 0.8 },
  { phrase: "on the", type: "on", maxDist: 0.8 },
  { phrase: " by ", type: "near", maxDist: 1.8 },
  { phrase: " near ", type: "near", maxDist: 1.8 },
];

function literalsFrom(text: string, negated: boolean): { lits: Literal[]; unknown: string[] } {
  const lits: Literal[] = [];
  const unknown: string[] = [];
  const parts = text
    .toLowerCase()
    .replace(/[^a-z\s-]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  for (const part of parts) {
    if (part === "and" || part === "or" || part === "not") continue;
    const lex = lookupToken(part);
    if (!lex) {
      if (!STOP.has(part)) unknown.push(part);
      continue;
    }
    lits.push({ negated, lex, raw: part });
  }
  return { lits, unknown };
}

export function parseQuery(text: string): { clauses: Clause[]; unknown: string[] } {
  const unknown: string[] = [];
  const chunks = text
    .split(/\s+or\s+/i)
    .map((s) => s.trim())
    .filter(Boolean);
  const clauses: Clause[] = [];
  for (const chunk of chunks) {
    let subject = chunk;
    let relation: Clause["relation"] = null;
    const lower = ` ${chunk.toLowerCase()} `;
    for (const rel of RELATIONS) {
      const probe = rel.phrase.startsWith(" ") ? lower : chunk.toLowerCase();
      const phrase = rel.phrase.trim();
      const i = probe.indexOf(phrase);
      if (i <= 0) continue;
      const offset = rel.phrase.startsWith(" ") ? i - 1 : i;
      subject = chunk.slice(0, Math.max(0, offset)).trim();
      const anchorText = chunk.slice(offset + phrase.length).trim();
      const anchor = literalsFrom(anchorText, false);
      unknown.push(...anchor.unknown);
      relation = { type: rel.type, maxDist: rel.maxDist, anchor: anchor.lits };
      break;
    }
    const positives: Literal[] = [];
    const negatives: Literal[] = [];
    const segments = subject.split(/\s+and\s+/i);
    for (const segment of segments) {
      const neg = /^\s*not\s+/i.test(segment) || /^\s*-/.test(segment);
      const cleaned = segment.replace(/^\s*not\s+/i, "").replace(/^\s*-/, "");
      const parsed = literalsFrom(cleaned, neg);
      unknown.push(...parsed.unknown);
      for (const lit of parsed.lits) {
        if (neg || lit.negated) negatives.push({ ...lit, negated: true });
        else positives.push(lit);
      }
    }
    if (positives.length === 0 && negatives.length === 0 && !relation) continue;
    clauses.push({ positives, negatives, relation });
  }
  return { clauses, unknown };
}

function l2(v: ArrayLike<number>, n = LATENT_DIM): number {
  let s = 0;
  for (let i = 0; i < n; i++) s += v[i] * v[i];
  return Math.sqrt(s);
}

export function normalizeInto(src: ArrayLike<number>, dst: Float32Array, n = LATENT_DIM) {
  const len = l2(src, n) || 1;
  for (let i = 0; i < n; i++) dst[i] = src[i] / len;
}

function canonVector(fill: (v: Float32Array) => void): Float32Array {
  const v = new Float32Array(LATENT_DIM);
  fill(v);
  normalizeInto(v, v);
  return v;
}

const ARCH = ["wall", "floor", "ceiling", "door", "path"].map(classIndex);

export const CANONS: { name: string; v: Float32Array }[] = [
  {
    name: "object",
    v: canonVector((v) => {
      for (let i = 0; i < CLASS_COUNT; i++) {
        if (!ARCH.includes(i)) v[i] = i === classIndex("window") ? 0.45 : 1;
      }
    }),
  },
  {
    name: "thing",
    v: canonVector((v) => {
      for (let i = 0; i < CLASS_COUNT; i++) {
        if (!ARCH.includes(i)) v[i] = 0.65;
      }
      v[classIndex("window")] = 0.4;
    }),
  },
  {
    name: "stuff",
    v: canonVector((v) => {
      v[classIndex("wall")] = 1;
      v[classIndex("floor")] = 1;
      v[classIndex("ceiling")] = 0.9;
      v[classIndex("door")] = 0.55;
      v[classIndex("rug")] = 0.85;
      v[classIndex("path")] = 0.8;
      v[classIndex("window")] = 0.35;
    }),
  },
  {
    name: "texture",
    v: canonVector((v) => {
      v[classIndex("wall")] = 0.7;
      v[classIndex("floor")] = 0.95;
      v[classIndex("rug")] = 1;
      v[classIndex("path")] = 0.6;
      v[MATERIAL_OFFSET + MATERIAL_INDEX.get("wood")!] = 0.85;
      v[MATERIAL_OFFSET + MATERIAL_INDEX.get("fabric")!] = 0.75;
    }),
  },
];

export function decodeLatent(src: Float32Array, offset: number, mode: FieldMode, dst: Float32Array) {
  if (mode === "studio") {
    let max = 1e-6;
    for (let i = 0; i < CLASS_COUNT; i++) max = Math.max(max, src[offset + i]);
    for (let i = 0; i < CLASS_COUNT; i++) {
      const x = src[offset + i] / max;
      dst[i] = x * x * src[offset + i];
    }
    for (let i = CLASS_COUNT; i < LATENT_DIM; i++) dst[i] = src[offset + i];
    return;
  }
  if (mode === "two-stage") {
    for (let i = 0; i < CLASS_COUNT; i++) dst[i] = src[offset + i] * 0.97;
    for (let i = CLASS_COUNT; i < LATENT_DIM; i++) dst[i] = src[offset + i] * 0.82;
    return;
  }
  for (let i = 0; i < CLASS_COUNT; i++) {
    const prev = src[offset + ((i + CLASS_COUNT - 1) % CLASS_COUNT)];
    const next = src[offset + ((i + 1) % CLASS_COUNT)];
    dst[i] = src[offset + i] * 0.46 + prev * 0.27 + next * 0.27;
  }
  const red = src[offset + COLOR_OFFSET + colorIndex("red")];
  dst[classIndex("apple")] += red * 0.55;
  dst[classIndex("flower")] += red * 0.35;
  dst[classIndex("mug")] += red * 0.22;
  for (let i = CLASS_COUNT; i < LATENT_DIM; i++) dst[i] = src[offset + i];
}

export function writeLatent(
  dst: Float32Array,
  offset: number,
  classes: [string, number][],
  colors: [string, number][],
  materials: [string, number][],
  rng: () => number,
) {
  dst.fill(0, offset, offset + LATENT_DIM);
  for (const [name, w] of classes) dst[offset + classIndex(name)] = w;
  for (const [name, w] of colors) dst[offset + COLOR_OFFSET + colorIndex(name)] = w;
  for (const [name, w] of materials) dst[offset + MATERIAL_OFFSET + MATERIAL_INDEX.get(name)!] = w;
  for (let i = 0; i < CLASS_COUNT; i++) dst[offset + i] += (rng() - 0.5) * 0.02;
}

export function channelFraction(raw: ArrayLike<number>, lex: Lexeme): number {
  if (lex.kind === "generic") {
    let obj = 0;
    let all = 0;
    for (let i = 0; i < CLASS_COUNT; i++) {
      all += raw[i];
      if (!ARCH.includes(i)) obj += raw[i];
    }
    return obj / (all + 1e-6);
  }
  if (lex.kind === "class") {
    let s = 0;
    for (let i = 0; i < CLASS_COUNT; i++) s += raw[i];
    return raw[lex.index] / (s + 1e-6);
  }
  if (lex.kind === "color") {
    let s = 0;
    for (let i = 0; i < COLOR_COUNT; i++) s += raw[COLOR_OFFSET + i];
    return raw[COLOR_OFFSET + lex.index] / (s + 1e-6);
  }
  let s = 0;
  for (let i = 0; i < MATERIAL_COUNT; i++) s += raw[MATERIAL_OFFSET + i];
  return raw[MATERIAL_OFFSET + lex.index] / (s + 1e-6);
}

export function queryVector(lits: Literal[], dst: Float32Array): boolean {
  dst.fill(0);
  let any = false;
  for (const lit of lits) {
    if (lit.negated) continue;
    any = true;
    const lex = lit.lex;
    if (lex.kind === "class") dst[lex.index] += 1;
    else if (lex.kind === "color") dst[COLOR_OFFSET + lex.index] += 1.05;
    else if (lex.kind === "material") dst[MATERIAL_OFFSET + lex.index] += 0.9;
    else {
      for (let i = 0; i < CLASS_COUNT; i++) if (!ARCH.includes(i)) dst[i] += 0.18;
    }
  }
  if (!any) return false;
  normalizeInto(dst, dst);
  return true;
}

const qTmp = new Float32Array(LATENT_DIM);
const fTmp = new Float32Array(LATENT_DIM);

/** LangSplat relevancy: min over canonical phrases of exp(sim(q,f) − sim(canon,f)). */
export function relevancyOf(
  decoded: ArrayLike<number>,
  positives: Literal[],
  temperature: number,
): number {
  if (!queryVector(positives, qTmp)) return 0;
  normalizeInto(decoded, fTmp);
  let simQ = 0;
  for (let i = 0; i < LATENT_DIM; i++) simQ += qTmp[i] * fTmp[i];
  let rel = Infinity;
  for (const canon of CANONS) {
    let simC = 0;
    for (let i = 0; i < LATENT_DIM; i++) simC += canon.v[i] * fTmp[i];
    const s = Math.exp((simQ - simC) / temperature);
    if (s < rel) rel = s;
  }
  return rel;
}

export function classMargin(raw: ArrayLike<number>): number {
  let a = 0;
  let b = 0;
  for (let i = 0; i < CLASS_COUNT; i++) {
    const v = raw[i];
    if (v >= a) {
      b = a;
      a = v;
    } else if (v > b) b = v;
  }
  return (a - b) / (a + 1e-6);
}

export function topLabels(decoded: ArrayLike<number>, temperature: number): { label: string; score: number }[] {
  normalizeInto(decoded, fTmp);
  let simObj = 0;
  for (let i = 0; i < LATENT_DIM; i++) simObj += CANONS[0].v[i] * fTmp[i];
  const scored: { label: string; score: number }[] = [];
  for (let i = 0; i < CLASS_COUNT; i++) {
    const sim = fTmp[i];
    scored.push({ label: CLASSES[i], score: Math.exp((sim - simObj) / temperature) });
  }
  scored.sort((a, b) => b.score - a.score);
  const top = scored.slice(0, 4);
  const sum = top.reduce((s, t) => s + t.score, 0) || 1;
  return top.map((t) => ({ label: t.label, score: t.score / sum }));
}

export const ARCH_INDEXES = ARCH;
