import { LATENT_DIM } from "@/splat/basis";

export interface InstanceInfo {
  id: number;
  label: string;
  className: string;
  centroid: [number, number, number];
  aabbMin: [number, number, number];
  aabbMax: [number, number, number];
  count: number;
  colorName: string;
  bleed: Float32Array;
}

export interface Scene {
  id: string;
  name: string;
  blurb: string;
  source: "example" | "ply" | "splat" | "manifest" | "photos";
  hasLanguage: boolean;
  count: number;
  positions: Float32Array;
  scales: Float32Array;
  colors: Float32Array;
  coupled: Float32Array;
  opacities: Float32Array;
  latents: Float32Array;
  instanceIds: Uint16Array;
  detailT: Float32Array;
  scanT: Float32Array;
  lastSeen: Float32Array;
  cov: Float32Array;
  instances: InstanceInfo[];
  homeEye: [number, number, number];
  homeTarget: [number, number, number];
  /** Radians. Omitted scenes keep the default orbit FOV. */
  homeFov?: number;
  chips: string[];
  /** Per-label semantic table. Present on the file-backed semantic examples. */
  labelTable?: LabelTable;
  /** RGB 0–1, 3 floats per label id, for segmentation mode. */
  segColors?: Float32Array;
  /** Camera bookmarks baked with the example (Dollhouse/cut views omitted). */
  preparedViews?: PreparedView[];
  hq?: boolean;
  /** Bumped when streamed splats or labels change, so the renderer redraws. */
  revision?: number;
  /** How many leading Gaussians have a label id copied from the label file, in file order. */
  labeledCount?: number;
}

export interface LabelRecord {
  id: number;
  name: string;
  className: string;
  synonyms: string[];
  count: number;
  centroid: [number, number, number];
  aabbMin: [number, number, number];
  aabbMax: [number, number, number];
}

export interface LabelTable {
  labels: LabelRecord[];
  phraseGroups: Record<string, string[]>;
  /** name and synonym → label ids */
  lookup: Map<string, number[]>;
}

export interface PreparedView {
  name: string;
  eye: [number, number, number];
  target: [number, number, number];
  fovY: number;
}

export interface ExampleMeta {
  id: string;
  name: string;
  blurb: string;
  badge: string;
  chips: string[];
  /** Set when the scene is fetched, so the gallery does not build it synchronously. */
  count?: number;
}

export const EXAMPLES: ExampleMeta[] = [
  {
    id: "living-room-semantic",
    name: "Living Room (semantic)",
    blurb:
      "Real Mip-NeRF 360 living room, 3D Gaussian Splatting with per-Gaussian semantic labels (Grounding-DINO + SAM lifted to 3D). Search sofa, piano, teddy bear, or \"something to sit on\".",
    badge: "Semantic 3DGS",
    chips: ["sofa", "something to sit on", "piano", "teddy bear on the chair", "bowl on the table", "tv or speaker"],
    count: 150000,
  },
  {
    id: "lego-kitchen-semantic",
    name: "Lego Bulldozer Table (semantic)",
    blurb:
      "Real Mip-NeRF 360 'kitchen' capture: a Lego Technic bulldozer on a wooden table with placemats, chairs and plants. Every Gaussian carries a semantic label. Search bulldozer, oven gloves, placemat or \"something to sit on\".",
    badge: "Semantic 3DGS",
    chips: ["lego bulldozer", "oven gloves", "placemat", "chair", "potted plant", "something to sit on"],
    count: 250000,
  },
  {
    id: "kitchen-counter-semantic",
    name: "Kitchen Counter (semantic)",
    blurb:
      "Real Mip-NeRF 360 'counter' capture: a granite kitchen counter crowded with baking gear, bread, eggs, fruit and a plant. Every Gaussian carries a semantic label. Search eggs, oven gloves, bread, mixing bowl or \"something to bake with\".",
    badge: "Semantic 3DGS",
    chips: ["egg carton", "oven gloves", "bread", "steel bowl", "potted plant", "something to bake with"],
    count: 250000,
  },
  {
    id: "bonsai-room-semantic",
    name: "Bonsai Studio (semantic)",
    blurb:
      "Real Mip-NeRF 360 'bonsai' capture: a Lego cherry-blossom bonsai on a draped stand in a music room with a keyboard, bicycle and office chair. Every Gaussian carries a semantic label. Search bonsai, piano, bicycle or \"something to sit on\".",
    badge: "Semantic 3DGS",
    chips: ["bonsai tree", "piano keyboard", "bicycle", "office chair", "plush toy", "something to sit on"],
    count: 250000,
  },
  {
    id: "desk-semantic",
    name: "My Desk",
    blurb:
      "Phone capture of a desk with a purple cloth, an open laptop, a closed laptop, cables and a yellow notepad, trained on a Colab T4 (12,000 steps, 118 of 150 frames placed). Search laptop, keyboard or notebook. Softer and hazier than the four example scenes.",
    badge: "My Desk",
    chips: ["laptop", "keyboard", "notebook", "desk", "electronics"],
    count: 250000,
  },
  {
    id: "table-semantic",
    name: "My Table",
    blurb:
      "Phone capture of a table with a blue ring-pattern cloth, a bottle, remotes, a notebook, earphones and keys, trained on a Colab T4 (12,000 steps, all 150 frames placed). Search bottle, earphones, notebook or keys. Softer than the example scenes; the watch was not labelled.",
    badge: "My scene",
    chips: ["table", "bottle", "remote control", "earphones", "notebook", "keys"],
    count: 250000,
  },
];

const EXAMPLE_ALIASES: Record<string, string> = {
  "living-room": "living-room-semantic",
  "living-room-semantic": "living-room-semantic",
  "lego-kitchen": "lego-kitchen-semantic",
  "lego-kitchen-semantic": "lego-kitchen-semantic",
  "lego-bulldozer-table": "lego-kitchen-semantic",
  "kitchen-counter": "kitchen-counter-semantic",
  "kitchen-counter-semantic": "kitchen-counter-semantic",
  "bonsai-room": "bonsai-room-semantic",
  "bonsai-room-semantic": "bonsai-room-semantic",
  "bonsai-studio": "bonsai-room-semantic",
  desk: "desk-semantic",
  "my-desk": "desk-semantic",
  "desk-semantic": "desk-semantic",
  table: "table-semantic",
  "my-table": "table-semantic",
  "table-semantic": "table-semantic",
};

/** Map a URL slug, id, or display name onto an example id. Never builds a scene. */
export function resolveExampleId(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const key = raw
    .trim()
    .toLowerCase()
    .replace(/[()]/g, "")
    .replace(/\s+/g, "-");
  if (EXAMPLE_ALIASES[key]) return EXAMPLE_ALIASES[key];
  const byName = EXAMPLES.find((ex) => ex.name.toLowerCase() === raw.trim().toLowerCase());
  return byName?.id ?? null;
}

const PUBLIC_SLUG: Record<string, string> = {
  "living-room-semantic": "living-room",
  "lego-kitchen-semantic": "lego-kitchen",
  "kitchen-counter-semantic": "kitchen-counter",
  "bonsai-room-semantic": "bonsai-room",
  "desk-semantic": "desk",
  "table-semantic": "table",
};

/** Public query slug. The semantic room is `/app?example=living-room`. */
export function exampleSlug(id: string): string {
  return PUBLIC_SLUG[id] ?? id;
}

/** Example requested by `/app`, or the living room when the app is opened with none. */
export function exampleFromAppUrl(): string | null {
  if (typeof window === "undefined") return null;
  const url = new URL(window.location.href);
  const path = url.pathname.replace(/\/+$/, "") || "/";
  if (path !== "/app" && !path.endsWith("/app")) return null;
  return resolveExampleId(url.searchParams.get("example")) ?? resolveExampleId(url.searchParams.get("scene")) ?? "living-room-semantic";
}

const cache = new Map<string, Scene>();

export function getExample(id: string): Scene {
  const hit = cache.get(id);
  if (hit) return hit;
  const meta = EXAMPLES.find((ex) => ex.id === id);
  throw new Error(`${meta?.name ?? id} loads from files. Use loadExample.`);
}

export function rememberExample(scene: Scene) {
  cache.set(scene.id, scene);
}

export function emptyLanguageScene(partial: {
  id: string;
  name: string;
  blurb: string;
  count: number;
  positions: Float32Array;
  scales: Float32Array;
  colors: Float32Array;
  opacities: Float32Array;
  cov: Float32Array;
  homeEye: [number, number, number];
  homeTarget: [number, number, number];
}): Scene {
  const n = partial.count;
  const lat = new Float32Array(n * LATENT_DIM);
  const inst = new Uint16Array(n);
  const detail = new Float32Array(n);
  const scan = new Float32Array(n);
  return {
    id: partial.id,
    name: partial.name,
    blurb: partial.blurb,
    source: "ply",
    hasLanguage: false,
    count: n,
    positions: partial.positions,
    scales: partial.scales,
    colors: partial.colors,
    coupled: partial.colors.slice(),
    opacities: partial.opacities,
    latents: lat,
    instanceIds: inst,
    detailT: detail,
    scanT: scan,
    lastSeen: new Float32Array(n),
    cov: partial.cov,
    instances: [
      {
        id: 0,
        label: "splat",
        className: "wall",
        centroid: [0, 0, 0],
        aabbMin: [0, 0, 0],
        aabbMax: [0, 0, 0],
        count: n,
        colorName: "gray",
        bleed: new Float32Array(LATENT_DIM),
      },
    ],
    homeEye: partial.homeEye,
    homeTarget: partial.homeTarget,
    chips: [],
  };
}

