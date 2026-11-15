import { decodeSplat } from "@/splat/splatBytes";
import { LATENT_DIM, MATERIALS, writeLatent, type MaterialName } from "@/splat/basis";
import { resolveExampleId, type InstanceInfo, type LabelRecord, type Scene } from "@/splat/scene";

const BASE = "/examples/living-room";

interface RawLabel {
  id: number;
  name: string;
  segColor: [number, number, number];
  basis: { classes: [string, number][]; material: string | null; color?: string | null };
  synonyms: string[];
  countApp: number;
  countWeb?: number;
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

interface RoomJson {
  id: string;
  name: string;
  blurb: string;
  chips: string[];
  home: { eye: [number, number, number]; target: [number, number, number]; fovY: number };
  views: RawView[];
  labels: RawLabel[];
  phraseGroups: Record<string, string[]>;
  files: { app: { splat: string; labels: string }; hq: { splat: string; labels: string } };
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
  const color = label.basis.color ? ([[label.basis.color, 0.9]] as [string, number][]) : [];
  const material =
    label.basis.material && (MATERIALS as readonly string[]).includes(label.basis.material)
      ? ([[label.basis.material, 0.6]] as [MaterialName, number][])
      : [];
  // Empty basis classes (curtain, piano, "other", …) must not be painted as every
  // object at once — that ties sofa/book/stool/screen at 0.25 in the reverse panel.
  writeLatent(dst, 0, label.basis.classes, color, material, rng);
}

const FILES = {
  app: {
    splat: `${BASE}/room_app.splat`,
    labels: `${BASE}/room_app.labels.bin`,
  },
  hq: {
    splat: `${BASE}/room_hq.splat`,
    labels: `${BASE}/room_hq.labels.bin`,
  },
} as const;

const HOME_EYE: [number, number, number] = [-2.78, 3.382, 2.374];
const HOME_TARGET: [number, number, number] = [-1.661, 2.55, 0.672];
const HOME_FOV = 0.7898;

interface Listener {
  onProgress: (progress: number, label: string) => void;
  onPartial: (scene: Scene) => void;
}

interface DecodeJob {
  promise: Promise<Scene>;
  scene: Scene | null;
  progress: number;
  /** Bytes of the .splat received so far, and the expected size. */
  bytes: number;
  byteTotal: number;
  label: string;
  listeners: Set<Listener>;
  /** Label ids in the same order as the .splat file. Null until the bin arrives. */
  labels: Uint8Array | null;
}

const jobs = new Map<string, DecodeJob>();

function stamp(name: string) {
  if (typeof performance === "undefined" || performance.getEntriesByName(name).length) return;
  performance.mark(name);
}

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

function shellFor(total: number, json: RoomJson | null, hq: boolean): Scene {
  const positions = new Float32Array(total * 3);
  const scales = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const scene: Scene = {
    id: json?.id ?? "living-room-semantic",
    name: json?.name ?? "Living Room (semantic)",
    blurb: json?.blurb ?? "Loading the semantic living room…",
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
    homeEye: json?.home.eye ?? HOME_EYE,
    homeTarget: json?.home.target ?? HOME_TARGET,
    homeFov: json?.home.fovY ?? HOME_FOV,
    chips: [],
    hq,
  };
  return scene;
}

function applyMeta(scene: Scene, json: RoomJson) {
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

function attachTable(scene: Scene, json: RoomJson, hq: boolean) {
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
    const count = hq ? (label.countHQ ?? label.countWeb ?? label.countApp) : label.countApp;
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

/** Copy label ids onto the decoded prefix. Index i in the label file is Gaussian i. */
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

async function fillLatents(scene: Scene, json: RoomJson, labels: Uint8Array) {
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
  stamp("living-language");
}

async function fillLanguage(scene: Scene, json: RoomJson, labels: Uint8Array, hq: boolean) {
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
  hq: boolean,
  json: RoomJson | null,
  start: number,
  decoded: { positions: Float32Array; scales: Float32Array; colors: Float32Array; opacities: Float32Array; cov: Float32Array },
) {
  const count = decoded.opacities.length;
  if (!count) return;
  if (!job.scene) job.scene = shellFor(hq ? 780000 : 150000, json, hq);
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
  if (scene.count >= 2048) stamp("living-preview");
  if (scene.count >= 10000) stamp("living-10k");
  if (scene.count >= 150000) stamp("living-geometry");
  publish(job);
}

function publish(job: DecodeJob) {
  for (const listener of job.listeners) {
    listener.onProgress(job.progress, job.label);
    if (job.scene && job.scene.count > 0) listener.onPartial(job.scene);
  }
}

function ensureJob(hq: boolean): DecodeJob {
  const key = hq ? "hq" : "app";
  const existing = jobs.get(key);
  if (existing) return existing;
  const files = hq ? FILES.hq : FILES.app;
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
    label: "Fetching living room",
    listeners: new Set(),
    labels: null,
  };
  jobs.set(key, job);
  const jsonPromise = fetch(`${BASE}/room.labels.json`).then((res) => {
    if (!res.ok) throw new Error("Could not load the living-room label table.");
    return res.json() as Promise<RoomJson>;
  });
  const worker = new Worker(new URL("./living.worker.ts", import.meta.url), { type: "module" });
  let labels: Uint8Array | null = null;
  let json: RoomJson | null = null;
  let geometryDone = false;
  const fail = (error: unknown) => {
    if (settled) return;
    settled = true;
    worker.terminate();
    jobs.delete(key);
    rejectJob(error instanceof Error ? error : new Error("Could not load the living room."));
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
  void jsonPromise.then((value) => {
    json = value;
    if (!job.scene) job.scene = shellFor(hq ? 780000 : 150000, value, hq);
    applyMeta(job.scene, value);
    attachTable(job.scene, value, hq);
    if (job.labels && applyIds(job.scene, job.labels)) bump(job.scene);
    if (job.scene.count > 0) publish(job);
    void finish();
  }).catch(fail);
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
      absorbChunk(job, hq, json, msg.start ?? 0, {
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
      if (job.scene) {
        bump(job.scene);
        if (job.scene.count >= 150000) stamp("living-geometry");
      }
      publish(job);
      void finish();
      return;
    }
    if (msg.type === "error") fail(new Error(msg.message || "Could not parse the living room."));
  };
  worker.onerror = () => fail(new Error("The living-room parser stopped."));
  void (async () => {
    try {
      const [splatRes, labelRes] = await Promise.all([fetch(files.splat), fetch(files.labels)]);
      if (!splatRes.ok) throw new Error(`Could not load ${files.splat} (${splatRes.status}).`);
      if (!labelRes.ok) throw new Error(`Could not load ${files.labels} (${labelRes.status}).`);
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
      const total = Number(splatRes.headers.get("content-length") || 0) || (hq ? 24960000 : 4800000);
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
        absorbChunk(job, hq, json, 0, decodeSplat(bytes, 0, Math.min(2048, n)));
        const copy = bytes.slice();
        forward(copy);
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
            absorbChunk(job, hq, json, 0, decodeSplat(prefix, 0, 2048));
          }
        }
        if (!settled && !previewed && got >= 32) {
          const prefix = parts.length === 1 ? parts[0] : concatBytes(parts, got);
          const n = Math.floor(prefix.byteLength / 32);
          absorbChunk(job, hq, json, 0, decodeSplat(prefix, 0, Math.min(2048, n)));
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

/** True when this page was opened directly on the semantic living room. */
export function wantsLivingRoomFromUrl(): boolean {
  if (typeof window === "undefined") return false;
  const url = new URL(window.location.href);
  const path = url.pathname.replace(/\/+$/, "");
  if (!path.endsWith("/app")) return false;
  const id = resolveExampleId(url.searchParams.get("example")) ?? resolveExampleId(url.searchParams.get("scene"));
  return id === "living-room-semantic";
}

/** Start the splat and label download without waiting for React effects. */
export function preloadLivingRoom(hq = false) {
  if (typeof window === "undefined") return;
  const key = hq ? "hq" : "app";
  if (cache.has(key)) return;
  ensureJob(hq);
}

export function loadLivingRoomScene(
  hq: boolean,
  onProgress: (progress: number, label: string) => void,
  onPartial?: (scene: Scene) => void,
): Promise<Scene> {
  const key = hq ? "hq" : "app";
  const cached = cache.get(key);
  if (cached) {
    onProgress(1, "Ready");
    onPartial?.(cached);
    return Promise.resolve(cached);
  }
  const job = ensureJob(hq);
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
