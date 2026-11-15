import { registerSemanticScene, SEMANTIC_FILES, unregisterSemanticScene } from "@/splat/semanticScenes";

export interface UserSceneMeta {
  id: string;
  name: string;
  createdAt: number;
  objects: string[];
}

interface UserFiles {
  labelsJson: string;
  appSplat: ArrayBuffer;
  appLabels: ArrayBuffer;
  hqSplat: ArrayBuffer | null;
  hqLabels: ArrayBuffer | null;
}

const DB = "splat-search-user-scenes";
const META = "meta";
const FILES = "files";

function db(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(DB, 1);
    open.onupgradeneeded = () => {
      const base = open.result;
      if (!base.objectStoreNames.contains(META)) base.createObjectStore(META, { keyPath: "id" });
      if (!base.objectStoreNames.contains(FILES)) base.createObjectStore(FILES, { keyPath: "id" });
    };
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(open.error ?? new Error("Could not open saved scenes."));
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("Could not save the scene."));
    tx.onabort = () => reject(tx.error ?? new Error("Could not save the scene."));
  });
}

export async function listUserScenes(): Promise<UserSceneMeta[]> {
  const base = await db();
  return new Promise((resolve, reject) => {
    const tx = base.transaction(META, "readonly");
    const req = tx.objectStore(META).getAll();
    req.onsuccess = () => {
      const rows = (req.result as UserSceneMeta[]) ?? [];
      rows.sort((a, b) => b.createdAt - a.createdAt);
      resolve(rows);
    };
    req.onerror = () => reject(req.error ?? new Error("Could not list scenes."));
  });
}

export async function saveUserScene(meta: UserSceneMeta, files: UserFiles): Promise<void> {
  const base = await db();
  const tx = base.transaction([META, FILES], "readwrite");
  tx.objectStore(META).put(meta);
  tx.objectStore(FILES).put({ id: meta.id, ...files });
  await txDone(tx);
}

export async function deleteUserScene(id: string): Promise<void> {
  const base = await db();
  const tx = base.transaction([META, FILES], "readwrite");
  tx.objectStore(META).delete(id);
  tx.objectStore(FILES).delete(id);
  await txDone(tx);
  releaseMounted(id);
}

async function readFiles(id: string): Promise<(UserFiles & { id: string }) | null> {
  const base = await db();
  return new Promise((resolve, reject) => {
    const tx = base.transaction(FILES, "readonly");
    const req = tx.objectStore(FILES).get(id);
    req.onsuccess = () => resolve((req.result as (UserFiles & { id: string }) | undefined) ?? null);
    req.onerror = () => reject(req.error ?? new Error("Could not read the scene."));
  });
}

function vec(value: unknown, fallback: [number, number, number]): [number, number, number] {
  if (!Array.isArray(value) || value.length < 3) return fallback;
  const n = value.slice(0, 3).map((v) => (typeof v === "number" && Number.isFinite(v) ? v : 0)) as [number, number, number];
  return n;
}

function colorOf(id: number): [number, number, number] {
  const hue = (id * 47) % 360;
  const s = 0.55;
  const l = 0.55;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + hue / 30) % 12;
    return l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
  };
  return [Math.round(f(0) * 255), Math.round(f(8) * 255), Math.round(f(4) * 255)];
}

/** Force the example-loader id and fill any fields the example schema requires. */
export function normalizeSceneJson(raw: unknown, id: string, name: string): Record<string, unknown> {
  const src = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const homeRaw = src.home && typeof src.home === "object" ? (src.home as Record<string, unknown>) : {};
  const home = {
    name: typeof homeRaw.name === "string" ? homeRaw.name : "View 1",
    eye: vec(homeRaw.eye, [0, 2, 4]),
    target: vec(homeRaw.target, [0, 1, 0]),
    fovY: typeof homeRaw.fovY === "number" ? homeRaw.fovY : 0.8,
  };
  const viewsIn = Array.isArray(src.views) ? src.views : [];
  const views = (viewsIn.length ? viewsIn : [home]).map((view) => {
    const row = view && typeof view === "object" ? (view as Record<string, unknown>) : {};
    return {
      name: typeof row.name === "string" ? row.name : "View",
      eye: vec(row.eye, home.eye),
      target: vec(row.target, home.target),
      fovY: typeof row.fovY === "number" ? row.fovY : home.fovY,
      ...(typeof row.cutY === "number" ? { cutY: row.cutY } : {}),
    };
  });
  const labelsIn = Array.isArray(src.labels) ? src.labels : [];
  const labels = labelsIn.map((row, index) => {
    const label = row && typeof row === "object" ? (row as Record<string, unknown>) : {};
    const labelId = typeof label.id === "number" ? label.id : index;
    const labelName = typeof label.name === "string" && label.name.trim() ? label.name.trim() : `object ${labelId}`;
    const basis = label.basis && typeof label.basis === "object" ? (label.basis as Record<string, unknown>) : {};
    const classes = Array.isArray(basis.classes) && basis.classes.length ? basis.classes : [[labelName, 1]];
    const seg = Array.isArray(label.segColor) ? vec(label.segColor, colorOf(labelId)) : colorOf(labelId);
    return {
      ...label,
      id: labelId,
      name: labelName,
      segColor: seg,
      basis: {
        classes,
        material: typeof basis.material === "string" ? basis.material : null,
        color: typeof basis.color === "string" ? basis.color : null,
      },
      synonyms: Array.isArray(label.synonyms) ? label.synonyms.filter((s): s is string => typeof s === "string") : [],
      countApp: typeof label.countApp === "number" ? label.countApp : 0,
      countHQ: typeof label.countHQ === "number" ? label.countHQ : undefined,
      centroid: vec(label.centroid, [0, 0, 0]),
      aabbMin: vec(label.aabbMin, [0, 0, 0]),
      aabbMax: vec(label.aabbMax, [0, 0, 0]),
    };
  });
  const phrase = src.phraseGroups && typeof src.phraseGroups === "object" ? src.phraseGroups : {};
  const chips = Array.isArray(src.chips) ? src.chips.filter((chip): chip is string => typeof chip === "string") : [];
  return {
    ...src,
    id,
    name: name.trim() || (typeof src.name === "string" ? src.name : "My scene"),
    blurb: typeof src.blurb === "string" ? src.blurb : "Captured with the Colab GPU worker.",
    badge: "My scene",
    chips,
    home,
    views,
    labels,
    phraseGroups: phrase,
  };
}

export function objectNames(json: Record<string, unknown>, limit = 6): string[] {
  const labels = Array.isArray(json.labels) ? json.labels : [];
  const names: string[] = [];
  for (const row of labels) {
    if (!row || typeof row !== "object") continue;
    const label = row as { id?: number; name?: string };
    const name = (label.name || "").trim();
    const key = name.toLowerCase();
    if (!name || label.id === 0 || key === "other" || key === "background" || key === "unlabelled" || key === "unlabeled") continue;
    names.push(name);
    if (names.length >= limit) break;
  }
  return names;
}

const blobs = new Map<string, string[]>();

function blobOf(bytes: ArrayBuffer | Uint8Array, type: string): string {
  const copy = bytes instanceof Uint8Array ? bytes.slice() : new Uint8Array(bytes);
  return URL.createObjectURL(new Blob([copy], { type }));
}

export function releaseMounted(id: string) {
  const urls = blobs.get(id);
  if (urls) for (const url of urls) URL.revokeObjectURL(url);
  blobs.delete(id);
  if (SEMANTIC_FILES[id]) unregisterSemanticScene(id);
}

export function mountUserBuffers(
  id: string,
  name: string,
  labelsJson: string,
  appSplat: ArrayBuffer,
  appLabels: ArrayBuffer,
  hqSplat?: ArrayBuffer | null,
  hqLabels?: ArrayBuffer | null,
) {
  releaseMounted(id);
  const parsed = JSON.parse(labelsJson) as unknown;
  const json = normalizeSceneJson(parsed, id, name);
  const urls = [
    blobOf(new TextEncoder().encode(JSON.stringify(json)), "application/json"),
    blobOf(appSplat, "application/octet-stream"),
    blobOf(appLabels, "application/octet-stream"),
  ];
  const appCount = Math.max(1, Math.floor(appSplat.byteLength / 32));
  let hqSplatUrl = "";
  let hqLabelsUrl = "";
  let hqCount = 0;
  if (hqSplat && hqSplat.byteLength >= 32 && hqLabels && hqLabels.byteLength >= 1) {
    hqSplatUrl = blobOf(hqSplat, "application/octet-stream");
    hqLabelsUrl = blobOf(hqLabels, "application/octet-stream");
    urls.push(hqSplatUrl, hqLabelsUrl);
    hqCount = Math.floor(hqSplat.byteLength / 32);
  }
  blobs.set(id, urls);
  registerSemanticScene(id, {
    slug: "user",
    json: urls[0],
    splat: urls[1],
    labels: urls[2],
    count: appCount,
    hqSplat: hqSplatUrl,
    hqLabels: hqLabelsUrl,
    hqCount,
    name: json.name as string,
  });
}

export async function mountStoredScene(id: string): Promise<void> {
  if (SEMANTIC_FILES[id]?.splat) return;
  const files = await readFiles(id);
  if (!files) throw new Error("That scene is no longer saved in this browser.");
  const metaName = JSON.parse(files.labelsJson) as { name?: string };
  mountUserBuffers(id, metaName.name || "My scene", files.labelsJson, files.appSplat, files.appLabels, files.hqSplat, files.hqLabels);
}

export function attachUserHq(id: string, hqSplat: ArrayBuffer, hqLabels: ArrayBuffer) {
  const spec = SEMANTIC_FILES[id];
  if (!spec) throw new Error("Scene is not loaded.");
  const splatUrl = blobOf(hqSplat, "application/octet-stream");
  const labelsUrl = blobOf(hqLabels, "application/octet-stream");
  const urls = blobs.get(id) ?? [];
  urls.push(splatUrl, labelsUrl);
  blobs.set(id, urls);
  spec.hqSplat = splatUrl;
  spec.hqLabels = labelsUrl;
  spec.hqCount = Math.floor(hqSplat.byteLength / 32);
}

export async function writeStoredFiles(id: string, files: UserFiles): Promise<void> {
  const base = await db();
  const tx = base.transaction(FILES, "readwrite");
  tx.objectStore(FILES).put({ id, ...files });
  await txDone(tx);
}

export type { UserFiles };
