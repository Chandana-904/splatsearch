import { create } from "zustand";
import { CONFIG, readWorkerSettings, saveWorkerSettings } from "@/splat/config";
import { type FieldMode } from "@/splat/basis";
import { buffers, executeQuery, type Hit, type QueryResult } from "@/splat/query";
import { gaussianVisible, runtime, type BuildMode, type RenderMode } from "@/splat/runtime";
import { embedLanguageOnPly, parseSplat, sceneFromPly } from "@/splat/io";
import { EXAMPLES, exampleFromAppUrl, exampleSlug, rememberExample, resolveExampleId, type PreparedView, type Scene } from "@/splat/scene";
import { loadLivingRoomScene } from "@/splat/livingRoom";
import { isExtraSemantic, loadSemanticScene, semanticHqReady, semanticLabel } from "@/splat/semanticScenes";
import { deleteUserScene, listUserScenes, mountStoredScene, releaseMounted, type UserSceneMeta } from "@/splat/userScenes";
import {
  fetchArtifact,
  pingWorker,
  pollJob,
  resolveArtifact,
  submitPhotoJob,
  type WorkerJob,
} from "@/splat/workerClient";

export interface JobStage {
  name: string;
  seconds: number;
  done: boolean;
}

export interface Job {
  kind: "studio" | "live" | "worker" | "load";
  status: "running" | "paused" | "done" | "cancelled";
  stage: string;
  stageIndex: number;
  stages: JobStage[];
  progress: number;
  elapsed: number;
  log: string;
  revealed: number;
}

export interface Bookmark {
  name: string;
  yaw: number;
  pitch: number;
  radius: number;
  target: [number, number, number];
  mode: "orbit" | "fly";
  eye: [number, number, number];
  flyYaw: number;
  flyPitch: number;
  fovY?: number;
}

export interface Sample {
  i: number;
  revealed: number;
}

interface Persisted {
  history: string[];
  bookmarks: Bookmark[];
  dismissed: boolean;
}

export const poseBridge: {
  home: (scene: Scene) => boolean;
  capture: () => Bookmark | null;
  apply: (b: Bookmark) => void;
  flyTo: (x: number, y: number, z: number, radius: number, aim?: { yaw: number; pitch: number }) => void;
  rememberSearch: () => void;
  restoreSearch: () => boolean;
  forgetSearch: () => void;
  holdingHome: () => boolean;
  atHome: (scene: Scene) => boolean;
  fovY: () => number;
  aspect: () => number;
  setAuto: (on: boolean) => void;
  setFly: (on: boolean) => void;
  getAngles: () => { yaw: number; pitch: number; radius: number; fov: number };
  setYaw: (yaw: number) => void;
  setPitch: (pitch: number) => void;
  setRadius: (radius: number) => void;
  setFov: (fov: number) => void;
  editing: boolean;
  /** Landing hero keeps a slow orbit after the room loads. */
  heroOrbit: boolean;
  onAngles: ((angles: { yaw: number; pitch: number; radius: number; fov: number }) => void) | null;
} = {
  home: () => false,
  capture: () => null,
  apply: () => {},
  flyTo: () => {},
  rememberSearch: () => {},
  restoreSearch: () => false,
  forgetSearch: () => {},
  holdingHome: () => true,
  atHome: () => false,
  fovY: () => 0.8,
  aspect: () => 1.5,
  setAuto: () => {},
  setFly: () => {},
  getAngles: () => ({ yaw: 0.4, pitch: 0.32, radius: 3.4, fov: 49 }),
  setYaw: () => {},
  setPitch: () => {},
  setRadius: () => {},
  setFov: () => {},
  editing: false,
  heroOrbit: false,
  onAngles: null,
};

const STUDIO = [
  { name: "Ingest", dur: 1.1, cursor: 0.05, features: false },
  { name: "Sparse SfM", dur: 1.6, cursor: 0.24, features: false },
  { name: "RGB densify", dur: 3.5, cursor: 1, features: false },
  { name: "SAM + CLIP", dur: 2.1, cursor: 1, features: false },
  { name: "Scene autoencoder", dur: 1.5, cursor: 1, features: false },
  { name: "Language splat", dur: 2.1, cursor: 1, features: true },
];

const WORKER_STAGES = ["Upload", "COLMAP/SfM", "densify", "SAM+CLIP", "Language splat"];

function bufferMb(scene: Scene) {
  const bytes =
    scene.positions.byteLength +
    scene.colors.byteLength +
    scene.latents.byteLength +
    scene.cov.byteLength +
    scene.opacities.byteLength;
  return bytes / (1024 * 1024);
}

function countRevealed(scene: Scene) {
  let n = 0;
  for (let i = 0; i < scene.count; i++) if (gaussianVisible(scene, i)) n++;
  return n;
}

interface StudioState {
  booted: boolean;
  loaded: boolean;
  gpu: string;
  webgl: boolean;
  sceneName: string;
  blurb: string;
  chips: string[];
  count: number;
  hasLanguage: boolean;
  mode: "search" | "studio" | "live";
  field: FieldMode;
  renderMode: RenderMode;
  isolate: boolean;
  threshold: number;
  temperature: number;
  overlay: number;
  disentangle: boolean;
  dimStale: boolean;
  query: string;
  hits: Hit[];
  explanation: string;
  unknown: string[];
  peakiness: number;
  iou: number | null;
  sharpness: number;
  reverse: { label: string; score: number }[] | null;
  history: string[];
  bookmarks: Bookmark[];
  job: Job | null;
  samples: Sample[];
  dismissed: boolean;
  palette: boolean;
  about: boolean;
  sheet: "library" | "results" | "job" | null;
  staged: string[];
  stagedFiles: File[];
  workerUrl: string;
  workerToken: string;
  workerReachable: boolean;
  workerCuda: boolean;
  workerVersion: string;
  workerStatus: string;
  fly: boolean;
  fps: number;
  drawn: number;
  fresh: number;
  memoryMb: number;
  audit: string;
  loadingScene: string | null;
  sceneId: string;
  userScenes: UserSceneMeta[];
  pendingQuery: string;
  livingHq: boolean;
  /** Background HQ upgrade. "loading" while the 780k splat is still arriving. */
  hd: "loading" | null;
  hdProgress: number;
  boot: () => void;
  dismiss: () => void;
  loadExample: (id: string) => void;
  loadUserScene: (id: string) => Promise<void>;
  removeUserScene: (id: string) => Promise<void>;
  refreshUserScenes: () => Promise<void>;
  armUserHq: (id: string) => void;
  loadScene: (scene: Scene) => void;
  stagePhotos: (files: File[]) => void;
  saveWorker: (url: string, token: string) => void;
  testWorker: () => Promise<void>;
  trainOnWorker: () => Promise<void>;
  search: (text: string, source?: "text" | "voice" | "refine") => void;
  setQueryDraft: (text: string) => void;
  setField: (field: FieldMode) => void;
  setRenderMode: (mode: RenderMode) => void;
  setIsolate: (on: boolean) => void;
  setThreshold: (v: number) => void;
  setTemperature: (v: number) => void;
  setOverlay: (v: number) => void;
  setDisentangle: (on: boolean) => void;
  setDimStale: (on: boolean) => void;
  selectHit: (id: number) => void;
  clearQuery: () => void;
  startStudio: () => void;
  startLive: () => void;
  pauseJob: () => void;
  cancelJob: () => void;
  tick: (dt: number) => void;
  setReverse: (labels: { label: string; score: number }[] | null) => void;
  saveBookmark: () => void;
  applyBookmark: (index: number) => void;
  setFly: (on: boolean) => void;
  setGpu: (name: string, ok: boolean) => void;
  syncHud: () => void;
  setPalette: (on: boolean) => void;
  setAbout: (on: boolean) => void;
  setSheet: (sheet: StudioState["sheet"]) => void;
  setMode: (mode: StudioState["mode"]) => void;
  setLivingHq: (on: boolean) => void;
}

let studioClock = 0;
let sampleAcc = 0;
let workerRun = 0;
let workerProbe = 0;
let livingGen = 0;
let livingInflight: { hq: boolean; gen: number } | null = null;
let fileInflight: { id: string; gen: number } | null = null;
const hqStarted = new Set<string>();
const hqPending = new Map<string, Scene>();
const hqDone = new Set<string>();
const hqClock = new Map<string, number>();
const hqRefined = new Map<string, number>();
let hqHoldOff = false;
let armedHome = "";

function homeKey(scene: Scene) {
  const eye = scene.homeEye.map((n) => n.toFixed(3)).join(",");
  const target = scene.homeTarget.map((n) => n.toFixed(3)).join(",");
  return `${scene.id}|${eye}|${target}|${(scene.homeFov ?? 0).toFixed(4)}`;
}

function isFallbackHome(scene: Scene) {
  const [ex, ey, ez] = scene.homeEye;
  const [tx, ty, tz] = scene.homeTarget;
  return ex === 0 && ey === 2 && ez === 4 && tx === 0 && ty === 1 && tz === 0;
}

/** Put the camera on the label-json home unless the viewer has already moved. */
function settleHome(scene: Scene, force: boolean) {
  const key = homeKey(scene);
  if (!force && isFallbackHome(scene) && armedHome && armedHome !== key) return;
  if (force) {
    if (poseBridge.home(scene)) armedHome = key;
    return;
  }
  if (!poseBridge.holdingHome()) return;
  if (poseBridge.heroOrbit && key === armedHome) return;
  if (key === armedHome && poseBridge.atHome(scene)) return;
  if (poseBridge.home(scene)) armedHome = key;
}

function dropQuery() {
  buffers.raw = new Float32Array(0);
  buffers.norm = new Float32Array(0);
  buffers.version++;
  runtime.hasQuery = false;
  runtime.hits = [];
  runtime.selected = -1;
  runtime.isolate = false;
  poseBridge.forgetSearch();
  useStudio.setState({
    query: "",
    pendingQuery: "",
    hits: [],
    explanation: "",
    unknown: [],
    peakiness: 0,
    iou: null,
    reverse: null,
    isolate: false,
  });
  syncAppUrl("");
}

function publishHqStats(id: string, scene: Scene) {
  const started = hqClock.get(id);
  if (started === undefined) return;
  const w = window as Window & { __hqMs?: number; __hqCount?: number; __hqId?: string };
  w.__hqMs = Math.round(performance.now() - started);
  w.__hqCount = scene.count;
  w.__hqId = id;
}

function maybeRefineHq(scene: Scene, swapped: boolean) {
  const state = useStudio.getState();
  const text = (state.pendingQuery || (runtime.hasQuery ? state.query : "")).trim();
  const covered = Boolean(scene.labelTable) && (scene.labeledCount ?? 0) >= scene.count && scene.count > 0;
  if (!text || !covered) return;
  const prev = hqRefined.get(scene.id) ?? -1;
  const full = scene.count >= Math.floor(scene.positions.length / 3);
  if (!swapped && !full && scene.count - prev < 50000) return;
  if (prev === scene.count && !swapped) return;
  hqRefined.set(scene.id, scene.count);
  useStudio.getState().search(text, "refine");
}

function syncHqStore(scene: Scene, ready: boolean) {
  const state = useStudio.getState();
  useStudio.setState({
    count: scene.count,
    hasLanguage: scene.hasLanguage,
    memoryMb: bufferMb(scene),
    chips: scene.chips.length ? scene.chips : state.chips,
    livingHq: Boolean(scene.hq),
    hd: ready ? null : "loading",
    hdProgress: ready ? 1 : state.hdProgress,
    blurb: scene.blurb || state.blurb,
  });
}

function adoptHq(id: string, done = false) {
  if (hqHoldOff) return;
  if (done) hqDone.add(id);
  const hq = hqPending.get(id);
  const cur = runtime.scene;
  if (!hq || !cur || cur.id !== id) return;
  if (hq !== cur && hq.count < cur.count) {
    if (!hqDone.has(id)) useStudio.setState({ hd: "loading" });
    return;
  }
  const swapped = hq !== cur;
  if (swapped) {
    runtime.scene = hq;
    runtime.featuresOn = hq.hasLanguage;
  }
  settleHome(hq, false);
  const ready = hqDone.has(id);
  if (ready) publishHqStats(id, hq);
  syncHqStore(hq, ready);
  maybeRefineHq(hq, swapped || ready);
}

function forgetHq(id: string) {
  hqStarted.delete(id);
  hqDone.delete(id);
  hqPending.delete(id);
  hqClock.delete(id);
  hqRefined.delete(id);
}

const hqIdle = new Set<string>();

/** Start the HQ download after the app splat has painted, so the two transfers do not share first paint. */
function scheduleHq(id: string) {
  if (hqHoldOff || hqStarted.has(id) || hqIdle.has(id)) return;
  hqIdle.add(id);
  const fire = () => {
    hqIdle.delete(id);
    if (hqHoldOff || runtime.scene?.id !== id || runtime.scene.hq) return;
    kickHq(id);
  };
  if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(fire, { timeout: 1800 });
  else window.setTimeout(fire, 700);
}

function urlQuery() {
  if (typeof window === "undefined") return "";
  return new URL(window.location.href).searchParams.get("q")?.trim() ?? "";
}

function adoptUrlQuery() {
  const text = urlQuery();
  if (!text) return;
  const cur = useStudio.getState();
  if (cur.pendingQuery.trim() || cur.query.trim()) return;
  useStudio.setState({ query: text, pendingQuery: text });
}

function syncAppUrl(query: string) {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  const path = url.pathname.replace(/\/+$/, "") || "/";
  if (path !== "/app" && !path.endsWith("/app")) return;
  const id = runtime.scene?.id;
  if (id) url.searchParams.set("example", exampleSlug(id));
  const state = useStudio.getState();
  const text = query.trim() || state.pendingQuery.trim() || state.query.trim();
  if (text) url.searchParams.set("q", text);
  else url.searchParams.delete("q");
  const next = `${url.pathname}${url.search}${url.hash}`;
  const cur = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (next !== cur) window.history.replaceState(window.history.state, "", next);
}

function kickHq(id: string) {
  if (hqHoldOff) return;
  if (isExtraSemantic(id) && !semanticHqReady(id)) return;
  if (!hqClock.has(id)) hqClock.set(id, performance.now());
  if (hqStarted.has(id)) {
    adoptHq(id, hqDone.has(id));
    return;
  }
  hqStarted.add(id);
  if (runtime.scene?.id === id) useStudio.setState({ hd: "loading", hdProgress: 0 });
  const onProgress = (progress: number) => {
    if (hqHoldOff || runtime.scene?.id !== id || hqDone.has(id)) return;
    const cur = useStudio.getState();
    if (cur.hd === "loading" && Math.abs(cur.hdProgress - progress) < 0.008) return;
    useStudio.setState({ hd: "loading", hdProgress: progress });
  };
  const onPartial = (scene: Scene) => {
    hqPending.set(id, scene);
    adoptHq(id, false);
  };
  const promise =
    id === "living-room-semantic"
      ? loadLivingRoomScene(true, onProgress, onPartial)
      : loadSemanticScene(id, onProgress, onPartial, true);
  void promise
    .then((scene) => {
      hqPending.set(id, scene);
      adoptHq(id, true);
    })
    .catch(() => {
      hqDone.add(id);
      if (runtime.scene?.id === id) useStudio.setState({ hd: null });
    });
}

function stopWorkerRun() {
  workerRun += 1;
}

function persist(partial: Partial<Persisted>) {
  if (typeof localStorage === "undefined") return;
  const prev = readPersist();
  localStorage.setItem("splat-search-v1", JSON.stringify({ ...prev, ...partial }));
}

function readPersist(): Persisted {
  const empty = { history: [], bookmarks: [], dismissed: false };
  if (typeof localStorage === "undefined") return empty;
  try {
    const raw = localStorage.getItem("splat-search-v1");
    if (!raw) return empty;
    const data = JSON.parse(raw) as Partial<Persisted>;
    return {
      history: Array.isArray(data.history) ? data.history.filter((h) => typeof h === "string").slice(0, 12) : [],
      bookmarks: Array.isArray(data.bookmarks) ? data.bookmarks.slice(0, 16) : [],
      dismissed: Boolean(data.dismissed),
    };
  } catch {
    return empty;
  }
}

function applyResult(result: QueryResult) {
  runtime.hits = result.hits;
  runtime.selected = result.hits[0]?.instanceId ?? -1;
  runtime.hasQuery = Boolean(result.text.trim()) && result.hits.length > 0;
  runtime.threshold = useStudio.getState().threshold;
  return {
    hits: result.hits,
    explanation: result.explanation,
    unknown: result.unknown,
    peakiness: result.peakiness,
    iou: result.iou,
    sharpness: result.sharpness,
    reverse: null as StudioState["reverse"],
  };
}

function rerun() {
  const scene = runtime.scene;
  const state = useStudio.getState();
  if (!scene || !state.query.trim()) return;
  const result = executeQuery(scene, state.query, {
    field: runtime.field,
    temperature: runtime.temperature,
    threshold: runtime.threshold,
    featuresOn: runtime.featuresOn,
    visible: (i) => gaussianVisible(scene, i),
  });
  useStudio.setState(applyResult(result));
}

let listedUserScenes = false;

/** Scene loads set `booted` before the menu effect runs, so listing cannot sit behind that guard. */
function ensureUserScenes() {
  if (listedUserScenes || typeof indexedDB === "undefined") return;
  listedUserScenes = true;
  void listUserScenes()
    .then((userScenes) => useStudio.setState({ userScenes }))
    .catch(() => {
      listedUserScenes = false;
    });
}

export const useStudio = create<StudioState>((set, get) => ({
  booted: false,
  loaded: false,
  gpu: "Checking GPU…",
  webgl: true,
  sceneName: "Living Room (semantic)",
  blurb: EXAMPLES[0]!.blurb,
  chips: EXAMPLES[0]!.chips,
  count: 0,
  hasLanguage: true,
  mode: "search",
  field: "studio",
  renderMode: "rgb",
  isolate: false,
  threshold: CONFIG.threshold,
  temperature: CONFIG.temperature,
  overlay: CONFIG.overlay,
  disentangle: true,
  dimStale: false,
  query: "",
  hits: [],
  explanation: "Drop a room. Search it.",
  unknown: [],
  peakiness: 0,
  iou: null,
  sharpness: 0,
  reverse: null,
  history: [],
  bookmarks: [],
  job: null,
  samples: [],
  dismissed: false,
  palette: false,
  about: false,
  sheet: null,
  staged: [],
  stagedFiles: [],
  workerUrl: "",
  workerToken: "",
  workerReachable: false,
  workerCuda: false,
  workerVersion: "",
  workerStatus: "",
  fly: false,
  fps: 0,
  drawn: 0,
  fresh: 1,
  memoryMb: 0,
  audit: "",
  loadingScene: null,
  sceneId: "",
  userScenes: [],
  pendingQuery: "",
  livingHq: false,
  hd: null,
  hdProgress: 0,
  boot: () => {
    ensureUserScenes();
    if (get().booted) return;
    const saved = readPersist();
    const worker = readWorkerSettings();
    const opening = exampleFromAppUrl();
    const meta = EXAMPLES.find((ex) => ex.id === (opening ?? "living-room-semantic")) ?? EXAMPLES[0]!;
    runtime.cursor = 1;
    runtime.build = "idle";
    runtime.featuresOn = false;
    runtime.field = "studio";
    runtime.threshold = CONFIG.threshold;
    runtime.temperature = CONFIG.temperature;
    runtime.overlay = CONFIG.overlay;
    runtime.disentangle = true;
    set({
      booted: true,
      loaded: false,
      history: saved.history,
      bookmarks: saved.bookmarks,
      dismissed: saved.dismissed,
      count: 0,
      memoryMb: 0,
      sceneName: meta.name,
      blurb: meta.blurb,
      chips: meta.chips,
      sharpness: 0,
      audit: "ok",
      workerUrl: worker.url,
      workerToken: worker.token,
      workerReachable: false,
      workerCuda: false,
      workerVersion: "",
      workerStatus: worker.url ? "Checking worker…" : "",
    });
    if (worker.url) void get().testWorker();
  },
  dismiss: () => {
    persist({ dismissed: true });
    set({ dismissed: true });
  },
  loadExample: (id) => {
    const canonical = resolveExampleId(id) ?? (isExtraSemantic(id) ? id : null);
    if (!canonical) return;
    if (runtime.scene && runtime.scene.id !== canonical) dropQuery();
    if (canonical === "living-room-semantic") {
      fileInflight = null;
      void runLiving(false);
      return;
    }
    if (isExtraSemantic(canonical)) {
      void runFile(canonical);
    }
  },
  loadUserScene: async (id) => {
    await mountStoredScene(id);
    get().loadExample(id);
  },
  removeUserScene: async (id) => {
    await deleteUserScene(id);
    releaseMounted(id);
    forgetHq(id);
    const rows = await listUserScenes().catch(() => get().userScenes.filter((row) => row.id !== id));
    set({ userScenes: rows });
    if (get().sceneId === id || runtime.scene?.id === id) get().loadExample("living-room-semantic");
  },
  refreshUserScenes: async () => {
    const userScenes = await listUserScenes();
    set({ userScenes });
  },
  armUserHq: (id) => {
    forgetHq(id);
    kickHq(id);
  },
  loadScene: (scene) => {
    runtime.scene = scene;
    runtime.cursor = 1;
    runtime.build = "idle";
    runtime.featuresOn = scene.hasLanguage;
    runtime.field = "studio";
    runtime.hasQuery = false;
    runtime.hits = [];
    runtime.selected = -1;
    runtime.dimStale = false;
    runtime.isolate = false;
    poseBridge.setAuto(false);
    poseBridge.home(scene);
    const bookmarks = scene.preparedViews?.length ? scene.preparedViews.map(viewToBookmark) : readPersist().bookmarks;
    const sharp = scene.hasLanguage
      ? executeQuery(scene, "", {
          field: "studio",
          temperature: get().temperature,
          threshold: get().threshold,
          featuresOn: true,
          visible: () => true,
        }).sharpness
      : 0;
    set({
      loaded: true,
      sceneName: scene.name,
      blurb: scene.blurb,
      chips: scene.chips,
      count: scene.count,
      hasLanguage: scene.hasLanguage,
      field: "studio",
      mode: "search",
      query: "",
      hits: [],
      explanation: scene.hasLanguage
        ? "Language field ready. Ask for an object."
        : "RGB splat loaded. No language field on this file.",
      unknown: [],
      peakiness: 0,
      iou: null,
      sharpness: sharp,
      reverse: null,
      isolate: false,
      dimStale: false,
      job: null,
      samples: [],
      memoryMb: bufferMb(scene),
      sheet: null,
      fly: false,
      bookmarks,
      sceneId: scene.id,
    });
    poseBridge.setFly(false);
  },
  stagePhotos: (files) => {
    const picked = files.slice(0, 24);
    set({ stagedFiles: picked, staged: picked.map((file) => file.name), sheet: "library" });
  },
  saveWorker: (url, token) => {
    const trimmed = url.trim();
    const secret = token.trim();
    saveWorkerSettings(trimmed, secret);
    set({
      workerUrl: trimmed,
      workerToken: secret,
      workerReachable: false,
      workerCuda: false,
      workerVersion: "",
      workerStatus: trimmed ? "Saved. Test the connection." : "CUDA worker offline.",
    });
  },
  testWorker: async () => {
    const probe = ++workerProbe;
    const { workerUrl, workerToken } = get();
    if (!workerUrl.trim()) {
      set({ workerReachable: false, workerCuda: false, workerVersion: "", workerStatus: "Set a worker URL first." });
      return;
    }
    try {
      const health = await pingWorker(workerUrl, workerToken || undefined);
      if (probe !== workerProbe) return;
      set({
        workerReachable: true,
        workerCuda: health.cuda,
        workerVersion: health.version,
        workerStatus: health.cuda
          ? `CUDA worker online · ${health.version}`
          : `Worker reachable · no CUDA · ${health.version}`,
      });
    } catch (error) {
      if (probe !== workerProbe) return;
      set({
        workerReachable: false,
        workerCuda: false,
        workerVersion: "",
        workerStatus: error instanceof Error ? error.message : "CUDA worker offline.",
      });
    }
  },
  trainOnWorker: async () => {
    const state = get();
    if (!state.workerUrl.trim() || !state.workerReachable) {
      set({
        explanation: "CUDA worker offline. Test a connection, or import a PLY / .splat.",
      });
      return;
    }
    const cpuPoints = /cpu-points/i.test(state.workerVersion);
    if (!state.workerCuda && !cpuPoints) {
      set({
        explanation:
          "This worker has no CUDA and does not advertise cpu-points mode. It cannot train photos. Import a PLY / .splat, or run the photo trainer.",
      });
      return;
    }
    if (!state.stagedFiles.length) {
      set({ explanation: "Stage photos before training." });
      return;
    }
    const run = ++workerRun;
    const url = state.workerUrl;
    const token = state.workerToken || undefined;
    const files = state.stagedFiles;
    const started = performance.now();
    const freshJob = (patch: Partial<Job>): Job => {
      const current = get().job;
      const base: Job = current?.kind === "worker"
        ? current
        : {
            kind: "worker",
            status: "running",
            stage: WORKER_STAGES[0],
            stageIndex: 0,
            stages: WORKER_STAGES.map((name) => ({ name, seconds: 0, done: false })),
            progress: 0,
            elapsed: 0,
            log: "Uploading photos to the CUDA worker.",
            revealed: 0,
          };
      return { ...base, ...patch };
    };
    set({
      sheet: "job",
      explanation: "Sending photos to the CUDA worker. This browser does not run COLMAP.",
      job: freshJob({}),
    });
    const fail = (message: string) => {
      if (run !== workerRun) return;
      const job = get().job;
      set({
        explanation: message,
        job: job?.kind === "worker" ? { ...job, status: "cancelled", log: message } : job,
      });
    };
    const paint = (snap: WorkerJob) => {
      if (run !== workerRun) return;
      const current = get().job;
      if (!current || current.kind !== "worker" || current.status === "paused" || current.status === "cancelled") return;
      const stage = snap.stage || current.stage;
      const index = Math.max(0, WORKER_STAGES.findIndex((name) => name.toLowerCase() === stage.toLowerCase()));
      const stageIndex = index < 0 ? 0 : index;
      const elapsed = (performance.now() - started) / 1000;
      const progress = snap.status === "done"
        ? 1
        : typeof snap.progress === "number" && Number.isFinite(snap.progress)
          ? Math.max(0, Math.min(0.99, snap.progress))
          : (stageIndex + 0.35) / WORKER_STAGES.length;
      set({
        job: {
          ...current,
          status: "running",
          stage: WORKER_STAGES[stageIndex] ?? stage,
          stageIndex,
          stages: WORKER_STAGES.map((name, i) => ({
            name,
            done: i < stageIndex,
            seconds: i < stageIndex ? elapsed / WORKER_STAGES.length : i === stageIndex ? elapsed : 0,
          })),
          progress,
          elapsed,
          log: snap.error || `${stage} · ${Math.round(progress * 100)}%`,
          revealed: current.revealed,
        },
      });
    };
    try {
      const { jobId } = await submitPhotoJob(files, { url, token, name: "capture" });
      if (run !== workerRun) return;
      const finalJob = await pollJob(url, jobId, paint, {
        token,
        isCancelled: () => run !== workerRun,
        isPaused: () => {
          const job = get().job;
          return job?.kind === "worker" && job.status === "paused";
        },
      });
      if (run !== workerRun) return;
      if (finalJob.status === "error") {
        fail(finalJob.error || "Worker reported an error.");
        return;
      }
      if (!finalJob.artifactUrl) {
        fail("Worker finished without an artifact.");
        return;
      }
      paint({ ...finalJob, status: "running", stage: "Language splat", progress: 0.99 });
      const artifactUrl = resolveArtifact(url, finalJob.artifactUrl);
      const buffer = await fetchArtifact(artifactUrl, token);
      if (run !== workerRun) return;
      const path = artifactUrl.split("?")[0].toLowerCase();
      const scene = path.endsWith(".ply")
        ? sceneFromPly(buffer, "worker-capture.ply")
        : parseSplat(buffer, "worker-capture.splat");
      get().loadScene(scene);
      if (run !== workerRun) return;
      const elapsed = (performance.now() - started) / 1000;
      const sparse = scene.count < 500;
      const via = get().workerCuda
        ? "Worker splat loaded."
        : "Photo point splat loaded (CPU, not a full 3DGS fit).";
      set({
        explanation: sparse
          ? "Sparse reconstruction — capture denser overlap or use a full 3DGS worker."
          : `${via} Language field ready. Ask for an object.`,
        job: {
          kind: "worker",
          status: "done",
          stage: "Language splat",
          stageIndex: WORKER_STAGES.length - 1,
          stages: WORKER_STAGES.map((name) => ({ name, done: true, seconds: elapsed / WORKER_STAGES.length })),
          progress: 1,
          elapsed,
          log: `Loaded ${scene.count.toLocaleString()} gaussians from the worker.`,
          revealed: scene.count,
        },
      });
    } catch (error) {
      if (run !== workerRun) return;
      const message = error instanceof Error ? error.message : "CUDA worker failed.";
      if (message === "Cancelled.") return;
      fail(message);
    }
  },
  setQueryDraft: (text) => set({ query: text }),
  search: (text, source = "text") => {
    const state = get();
    const sceneNow = runtime.scene;
    const covered = !sceneNow?.labelTable || ((sceneNow.labeledCount ?? 0) >= sceneNow.count && sceneNow.count > 0);
    const switching = Boolean(state.loadingScene) && !loadTargetsScene(sceneNow, state.loadingScene);
    if (!state.loaded || !sceneNow || !covered || switching) {
      set({ query: text, pendingQuery: text });
      syncAppUrl(text);
      if (!state.loadingScene) {
        const id = sceneNow?.id && (sceneNow.id === "living-room-semantic" || isExtraSemantic(sceneNow.id))
          ? sceneNow.id
          : exampleFromAppUrl() || "living-room-semantic";
        state.loadExample(id);
      }
      return;
    }
    const scene = sceneNow;
    const trimmed = text.trim();
    runtime.temperature = state.temperature;
    runtime.threshold = state.threshold;
    runtime.field = state.field;
    const result = executeQuery(scene, trimmed, {
      field: runtime.field,
      temperature: runtime.temperature,
      threshold: runtime.threshold,
      featuresOn: runtime.featuresOn,
      visible: (i) => gaussianVisible(scene, i),
    });
    const history = trimmed
      ? [trimmed, ...state.history.filter((h) => h !== trimmed)].slice(0, 12)
      : state.history;
    if (trimmed) persist({ history });
    set({
      query: text,
      pendingQuery: source === "refine" ? state.pendingQuery : "",
      history,
      ...applyResult(result),
    });
    if (result.hits.length && source !== "refine") frameMatches(result.hits, scene);
    syncAppUrl(trimmed);
  },
  setField: (field) => {
    runtime.field = field;
    set({ field });
    rerun();
  },
  setRenderMode: (renderMode) => {
    runtime.renderMode = renderMode;
    set({ renderMode });
  },
  setIsolate: (isolate) => {
    runtime.isolate = isolate;
    set({ isolate });
  },
  setThreshold: (threshold) => {
    runtime.threshold = threshold;
    set({ threshold });
    rerun();
  },
  setTemperature: (temperature) => {
    runtime.temperature = temperature;
    set({ temperature });
    rerun();
  },
  setOverlay: (overlay) => {
    runtime.overlay = overlay;
    set({ overlay });
  },
  setDisentangle: (disentangle) => {
    runtime.disentangle = disentangle;
    set({ disentangle });
  },
  setDimStale: (dimStale) => {
    runtime.dimStale = dimStale;
    set({ dimStale });
  },
  selectHit: (id) => {
    runtime.selected = id;
    const hit = get().hits.find((h) => h.instanceId === id);
    set({ hits: get().hits.slice() });
    if (!hit || !runtime.scene) return;
    frameMatches([hit], runtime.scene);
  },
  clearQuery: () => {
    const scene = runtime.scene;
    if (scene) {
      executeQuery(scene, "", {
        field: runtime.field,
        temperature: runtime.temperature,
        threshold: runtime.threshold,
        featuresOn: runtime.featuresOn,
        visible: () => true,
      });
    }
    runtime.hasQuery = false;
    runtime.hits = [];
    runtime.selected = -1;
    poseBridge.restoreSearch();
    set({
      query: "",
      pendingQuery: "",
      hits: [],
      explanation: runtime.featuresOn ? "Language field ready." : "Language field is off.",
      unknown: [],
      peakiness: 0,
      iou: null,
      reverse: null,
    });
    syncAppUrl("");
  },
  startStudio: () => {
    stopWorkerRun();
    const scene = runtime.scene;
    if (!scene || !get().loaded) {
      get().loadExample(scene?.id || "living-room-semantic");
      return;
    }
    runtime.build = "studio";
    runtime.cursor = 0.02;
    runtime.featuresOn = false;
    runtime.field = "studio";
    runtime.dimStale = false;
    runtime.hasQuery = false;
    runtime.hits = [];
    poseBridge.setAuto(true);
    studioClock = 0;
    sampleAcc = 0;
    set({
      loaded: true,
      mode: "studio",
      field: "studio",
      job: {
        kind: "studio",
        status: "running",
        stage: STUDIO[0].name,
        stageIndex: 0,
        stages: STUDIO.map((s) => ({ name: s.name, seconds: 0, done: false })),
        progress: 0,
        elapsed: 0,
        log: "Studio pipeline started on the browser rasterizer.",
        revealed: 0,
      },
      samples: [],
      hasLanguage: true,
      explanation: "Training RGB first. Language search arms at the last stage.",
      hits: [],
      query: get().query,
      sheet: null,
    });
  },
  startLive: () => {
    stopWorkerRun();
    let scene = runtime.scene;
    if (!scene || !get().loaded) {
      get().loadExample(scene?.id || "living-room-semantic");
      scene = runtime.scene;
      if (!scene || !get().loaded) return;
    }
    scene.lastSeen.fill(0);
    runtime.build = "live";
    runtime.cursor = 0;
    runtime.featuresOn = scene.hasLanguage;
    runtime.field = "two-stage";
    runtime.dimStale = true;
    runtime.liveClock = 0;
    runtime.hasQuery = false;
    runtime.hits = [];
    poseBridge.setAuto(true);
    studioClock = 0;
    sampleAcc = 0;
    set({
      mode: "live",
      field: "two-stage",
      dimStale: true,
      fly: false,
      job: {
        kind: "live",
        status: "running",
        stage: "GS-SLAM",
        stageIndex: 0,
        stages: [
          { name: "Track + map", seconds: 0, done: false },
          { name: "Dense CLIP", seconds: 0, done: false },
          { name: "Online AE 15-D", seconds: 0, done: false },
        ],
        progress: 0,
        elapsed: 0,
        log: "Live memory is fusing. Query anytime — a bottle enters late.",
        revealed: 0,
      },
      samples: [],
      explanation: scene.hasLanguage
        ? "Map is growing. Queries hit only geometry seen so far."
        : "This splat has no language features to fuse.",
      hits: [],
    });
  },
  pauseJob: () => {
    const job = get().job;
    if (!job || (job.status !== "running" && job.status !== "paused")) return;
    set({ job: { ...job, status: job.status === "running" ? "paused" : "running" } });
  },
  cancelJob: () => {
    const job = get().job;
    if (!job) return;
    const loading = job.kind === "load";
    if (loading) {
      livingGen += 1;
      livingInflight = null;
      fileInflight = null;
    }
    stopWorkerRun();
    runtime.build = "idle";
    runtime.cursor = 1;
    runtime.dimStale = false;
    runtime.featuresOn = runtime.scene?.hasLanguage ?? false;
    poseBridge.setAuto(false);
    set({
      job: {
        ...job,
        status: "cancelled",
        log: loading
          ? "Cancelled. The scene download was stopped."
          : job.kind === "worker"
            ? "Cancelled. The worker job was stopped."
            : "Cancelled. Full RGB map restored.",
      },
      dimStale: false,
      ...(loading ? { loadingScene: null, pendingQuery: "" } : {}),
    });
  },
  tick: (dt) => {
    const job = get().job;
    if (!job || job.status !== "running" || job.kind === "worker" || job.kind === "load") return;
    studioClock += dt;
    const scene = runtime.scene;
    if (job.kind === "studio") {
      let acc = 0;
      let index = STUDIO.length - 1;
      for (let i = 0; i < STUDIO.length; i++) {
        acc += STUDIO[i].dur;
        if (studioClock < acc) {
          index = i;
          break;
        }
      }
      const prev = STUDIO.slice(0, index).reduce((s, st) => s + st.dur, 0);
      const local = Math.min(1, (studioClock - prev) / STUDIO[index].dur);
      const from = index === 0 ? 0 : STUDIO[index - 1].cursor;
      runtime.cursor = from + (STUDIO[index].cursor - from) * local;
      runtime.featuresOn = STUDIO[index].features && local > 0.05;
      runtime.build = "studio";
      let baked = false;
      if (scene && (scene.source === "ply" || scene.source === "splat") && !scene.hasLanguage && runtime.featuresOn) {
        embedLanguageOnPly(scene);
        baked = true;
      }
      const total = STUDIO.reduce((s, st) => s + st.dur, 0);
      const done = studioClock >= total;
      const stages = STUDIO.map((st, i) => ({
        name: st.name,
        done: i < index || done,
        seconds: i < index ? st.dur : i === index ? (studioClock - prev) : 0,
      }));
      sampleAcc += dt;
      let samples = get().samples;
      if (sampleAcc > 0.35 && scene) {
        sampleAcc = 0;
        samples = [...samples, { i: samples.length, revealed: countRevealed(scene) }].slice(-40);
      }
      if (done) {
        runtime.build = "idle";
        runtime.cursor = 1;
        runtime.featuresOn = true;
        poseBridge.setAuto(false);
        set({
          job: {
            ...job,
            status: "done",
            stage: "Language splat",
            stageIndex: STUDIO.length - 1,
            stages: STUDIO.map((st) => ({ name: st.name, done: true, seconds: st.dur })),
            progress: 1,
            elapsed: studioClock,
            log: "Language field is live. Try a query.",
            revealed: scene ? scene.count : 0,
          },
          samples,
          hasLanguage: scene?.hasLanguage ?? true,
          chips: scene?.chips ?? get().chips,
          blurb: scene?.blurb ?? get().blurb,
          explanation: "Studio field ready.",
        });
        if (get().query.trim()) rerun();
        return;
      }
      set({
        job: {
          ...job,
          stage: STUDIO[index].name,
          stageIndex: index,
          stages,
          progress: Math.min(1, studioClock / total),
          elapsed: studioClock,
          log: `${STUDIO[index].name} · ${(local * 100).toFixed(0)}%`,
          revealed: scene ? countRevealed(scene) : 0,
        },
        samples,
        ...(baked && scene
          ? {
              hasLanguage: true,
              chips: scene.chips,
              blurb: scene.blurb,
              explanation: "Language field ready. Ask for an object.",
            }
          : {}),
      });
      return;
    }
    const liveTotal = 14;
    runtime.build = "live";
    runtime.cursor = Math.min(1, studioClock / 9.5);
    runtime.liveClock = studioClock / 9.5;
    runtime.featuresOn = Boolean(scene?.hasLanguage);
    const progress = Math.min(1, studioClock / liveTotal);
    const stages: JobStage[] = [
      { name: "Track + map", seconds: Math.min(studioClock, 9.5), done: studioClock > 9.5 },
      { name: "Dense CLIP", seconds: Math.min(studioClock, 9.5), done: studioClock > 4 },
      { name: "Online AE 15-D", seconds: Math.min(studioClock, 9.5), done: studioClock > 1 },
    ];
    sampleAcc += dt;
    let samples = get().samples;
    if (sampleAcc > 0.35 && scene) {
      sampleAcc = 0;
      samples = [...samples, { i: samples.length, revealed: countRevealed(scene) }].slice(-48);
    }
    if (studioClock >= liveTotal) {
      runtime.cursor = 1;
      poseBridge.setAuto(false);
      set({
        job: {
          ...job,
          status: "done",
          stage: "Memory holding",
          stageIndex: 2,
          stages: stages.map((s) => ({ ...s, done: true })),
          progress: 1,
          elapsed: studioClock,
          log: "Scan complete. Stale memory stays dim while the toggle is on.",
          revealed: scene ? scene.count : 0,
        },
        samples,
      });
      return;
    }
    set({
      job: {
        ...job,
        stage: studioClock < 9.5 ? "GS-SLAM" : "Memory holding",
        stageIndex: studioClock < 4 ? 0 : studioClock < 9.5 ? 1 : 2,
        stages,
        progress,
        elapsed: studioClock,
        log:
          runtime.cursor < 0.96
            ? "Fusing frames. The bottle is at the end of the sweep."
            : "Geometry is in. Unseen corners go stale until the camera revisits.",
        revealed: scene ? countRevealed(scene) : 0,
      },
      samples,
    });
  },
  setReverse: (reverse) => set({ reverse }),
  saveBookmark: () => {
    const shot = poseBridge.capture();
    if (!shot) return;
    const bookmarks = [...get().bookmarks, { ...shot, name: `View ${get().bookmarks.length + 1}` }].slice(-12);
    persist({ bookmarks });
    set({ bookmarks });
  },
  applyBookmark: (index) => {
    const b = get().bookmarks[index];
    if (b) poseBridge.apply(b);
  },
  setFly: (on) => {
    runtime;
    poseBridge.setFly(on);
    poseBridge.setAuto(false);
    set({ fly: on });
  },
  setGpu: (gpu, webgl) => set({ gpu, webgl }),
  syncHud: () => {
    const fps = runtime.fps;
    const drawn = runtime.drawn;
    const fresh = runtime.freshFrac;
    const cur = get();
    if (fps === cur.fps && drawn === cur.drawn && Math.abs(fresh - cur.fresh) < 0.02) return;
    set({ fps, drawn, fresh });
  },
  setPalette: (palette) => set({ palette }),
  setAbout: (about) => set({ about }),
  setSheet: (sheet) => set({ sheet }),
  setMode: (mode) => {
    if (mode === "studio") set({ mode, field: "studio", sheet: null });
    else if (mode === "live")
      set({ mode, field: "two-stage", dimStale: true, sheet: null });
    else set({ mode, sheet: null });
  },
  setLivingHq: (on) => {
    hqHoldOff = !on;
    if (!on) {
      set({ livingHq: false, hd: null });
      void runLiving(false);
      return;
    }
    const cur = runtime.scene;
    if (cur?.id === "living-room-semantic" && cur.hq && !get().loadingScene) {
      set({ livingHq: true, hd: null });
      return;
    }
    void runLiving(true);
  },
}));

export { EXAMPLES };

function viewToBookmark(view: PreparedView): Bookmark {
  const dx = view.eye[0] - view.target[0];
  const dy = view.eye[1] - view.target[1];
  const dz = view.eye[2] - view.target[2];
  const radius = Math.max(0.4, Math.hypot(dx, dy, dz));
  const pitch = Math.max(-1.15, Math.min(1.25, Math.asin(Math.max(-1, Math.min(1, dy / radius)))));
  const yaw = Math.atan2(dx, dz);
  return {
    name: view.name,
    yaw,
    pitch,
    radius,
    target: [view.target[0], view.target[1], view.target[2]],
    mode: "orbit",
    eye: [view.eye[0], view.eye[1], view.eye[2]],
    flyYaw: yaw,
    flyPitch: pitch,
    fovY: view.fovY,
  };
}

function loadJob(progress: number, log: string, revealed = 0): Job {
  return {
    kind: "load",
    status: "running",
    stage: "Loading",
    stageIndex: 0,
    stages: [{ name: "Loading", seconds: 0, done: progress >= 1 }],
    progress,
    elapsed: 0,
    log,
    revealed,
  };
}

function applyLoadProgress(progress: number, log: string, revealed: number) {
  const cur = useStudio.getState().job;
  const prev = cur?.kind === "load" ? cur.progress : 0;
  const next = Math.max(prev, Math.min(1, progress));
  const splats = Math.max(cur?.kind === "load" ? cur.revealed : 0, revealed);
  if (cur?.kind === "load" && Math.abs(next - cur.progress) < 0.004 && cur.log === log && cur.revealed === splats) return;
  useStudio.setState({ job: loadJob(next, log, splats) });
}

function splatProgress(scene: Scene): number {
  const expected = scene.positions.length / 3;
  if (!expected || scene.count <= 0) return 0;
  const splats = Math.min(1, scene.count / expected);
  if (scene.hasLanguage && splats >= 0.98) return 1;
  return Math.min(0.96, splats * 0.9);
}

function finishLoadJob(gen: number, scene: Scene) {
  const pending = useStudio.getState().pendingQuery.trim();
  useStudio.setState({
    pendingQuery: "",
    job: loadJob(1, "Ready", scene.count),
  });
  if (pending && gen === livingGen) useStudio.getState().search(pending);
  window.setTimeout(() => {
    if (gen !== livingGen) return;
    const job = useStudio.getState().job;
    if (job?.kind === "load" && job.progress >= 1 && job.log === "Ready") {
      useStudio.setState({ job: null, loadingScene: null });
    }
  }, 500);
}

async function runLiving(hq: boolean) {
  if (livingInflight?.hq === hq) return;
  adoptUrlQuery();
  const gen = ++livingGen;
  livingInflight = { hq, gen };
  fileInflight = null;
  let homed = false;
  const label = hq ? "Living Room HQ" : "Living Room (semantic)";
  useStudio.setState({
    loadingScene: label,
    livingHq: hq,
    explanation: hq ? "Loading the heavier living-room splat…" : "Loading Living Room (semantic)…",
    job: loadJob(0, "Downloading", 0),
  });
  const onPartial = (scene: Scene) => {
    if (gen !== livingGen) return;
    if (!hq && runtime.scene && runtime.scene !== scene && runtime.scene.hq && runtime.scene.id === scene.id) return;
    const first = !homed;
    const previousId = runtime.scene?.id;
    runtime.scene = scene;
    runtime.build = "idle";
    runtime.featuresOn = scene.hasLanguage;
    runtime.field = "studio";
    if (first) {
      homed = true;
      runtime.hasQuery = false;
      runtime.hits = [];
      runtime.selected = -1;
      runtime.isolate = false;
      runtime.dimStale = false;
      poseBridge.setAuto(false);
    }
    settleHome(scene, first && previousId !== scene.id);
    const cur = useStudio.getState();
    if (!first && cur.loaded && cur.count === scene.count && cur.hasLanguage === scene.hasLanguage && cur.sceneName === scene.name) return;
    const bookmarks = scene.preparedViews?.length ? scene.preparedViews.map(viewToBookmark) : cur.bookmarks;
    const text = (cur.pendingQuery || (runtime.hasQuery ? cur.query : "")).trim();
    const covered = Boolean(scene.labelTable) && (scene.labeledCount ?? 0) >= scene.count && scene.count > 0;
    const prevJob = useStudio.getState().job;
    const progress = Math.max(prevJob?.kind === "load" ? prevJob.progress : 0, splatProgress(scene));
    useStudio.setState({
      booted: true,
      loaded: true,
      sceneName: scene.name,
      blurb: scene.blurb,
      chips: scene.chips,
      count: scene.count,
      hasLanguage: scene.hasLanguage,
      memoryMb: bufferMb(scene),
      bookmarks,
      sceneId: scene.id,
      job: loadJob(progress, progress >= 1 ? "Ready" : prevJob?.kind === "load" ? prevJob.log : "Drawing", scene.count),
      explanation: text && covered ? cur.explanation : scene.hasLanguage ? "Language field ready. Ask for an object." : "Drawing the room…",
    });
    if (text && covered && scene.id === "living-room-semantic") useStudio.getState().search(text, "refine");
    else if (!text) syncAppUrl("");
    if (!hq && scene.count > 2000) scheduleHq("living-room-semantic");
  };
  try {
    const scene = await loadLivingRoomScene(hq, (progress, text) => {
      if (gen !== livingGen) return;
      const revealed = runtime.scene?.id === "living-room-semantic" ? runtime.scene.count : 0;
      applyLoadProgress(progress, text, revealed);
    }, onPartial);
    if (gen !== livingGen) return;
    rememberExample(scene);
    onPartial(scene);
    finishLoadJob(gen, scene);
  } catch (error) {
    if (gen !== livingGen) return;
    const message = error instanceof Error ? error.message : "Could not load the living room.";
    useStudio.setState({ loadingScene: null, pendingQuery: "", job: null, explanation: message });
  } finally {
    if (livingInflight?.gen === gen) livingInflight = null;
  }
}

function loadTargetsScene(scene: Scene | null, loading: string | null): boolean {
  if (!loading) return true;
  if (!scene) return false;
  if (scene.name === loading) return true;
  return loading.startsWith("Living Room") && scene.id === "living-room-semantic";
}

function frameMatches(hits: Hit[], scene: Scene) {
  if (!hits.length) return;
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;
  let hitGauss = 0;
  for (const hit of hits) {
    hitGauss += hit.count;
    minX = Math.min(minX, hit.aabbMin[0]);
    minY = Math.min(minY, hit.aabbMin[1]);
    minZ = Math.min(minZ, hit.aabbMin[2]);
    maxX = Math.max(maxX, hit.aabbMax[0]);
    maxY = Math.max(maxY, hit.aabbMax[1]);
    maxZ = Math.max(maxZ, hit.aabbMax[2]);
  }
  if (scene.count > 0 && hitGauss > scene.count * 0.55) return;
  const boxes = (scene.labelTable?.labels?.filter((row) => row && row.count >= 50) ??
    scene.instances.filter((row) => row.count >= 50)) as { aabbMin: [number, number, number]; aabbMax: [number, number, number] }[];
  if (boxes.length) {
    let sminX = Infinity;
    let sminY = Infinity;
    let sminZ = Infinity;
    let smaxX = -Infinity;
    let smaxY = -Infinity;
    let smaxZ = -Infinity;
    for (const rec of boxes) {
      sminX = Math.min(sminX, rec.aabbMin[0]);
      sminY = Math.min(sminY, rec.aabbMin[1]);
      sminZ = Math.min(sminZ, rec.aabbMin[2]);
      smaxX = Math.max(smaxX, rec.aabbMax[0]);
      smaxY = Math.max(smaxY, rec.aabbMax[1]);
      smaxZ = Math.max(smaxZ, rec.aabbMax[2]);
    }
    const ud = Math.hypot(maxX - minX, maxY - minY, maxZ - minZ);
    const sd = Math.hypot(smaxX - sminX, smaxY - sminY, smaxZ - sminZ);
    if (sd > 1e-3 && ud > sd * 0.72) return;
  }
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const cz = (minZ + maxZ) / 2;
  const fov = poseBridge.fovY();
  const aspect = Math.max(0.4, poseBridge.aspect());
  const radius = Math.max(0.05, Math.hypot(maxX - minX, maxY - minY, maxZ - minZ) * 0.5);
  const fovX = 2 * Math.atan(Math.tan(fov / 2) * aspect);
  const limit = Math.max(0.2, Math.min(fov, fovX));
  const dist = (radius * 1.15) / Math.sin(limit / 2);
  poseBridge.rememberSearch();
  poseBridge.setAuto(false);
  poseBridge.flyTo(cx, cy, cz, dist);
}

async function runFile(id: string) {
  if (fileInflight?.id === id) return;
  adoptUrlQuery();
  const gen = ++livingGen;
  livingInflight = null;
  fileInflight = { id, gen };
  const meta = EXAMPLES.find((ex) => ex.id === id);
  const label = meta?.name ?? semanticLabel(id) ?? id;
  let homed = false;
  useStudio.setState({
    loadingScene: label,
    livingHq: false,
    explanation: `Loading ${label}…`,
    job: loadJob(0, "Downloading", 0),
  });
  const onPartial = (scene: Scene) => {
    if (gen !== livingGen) return;
    if (runtime.scene && runtime.scene !== scene && runtime.scene.hq && runtime.scene.id === scene.id) return;
    const first = !homed;
    const previousId = runtime.scene?.id;
    runtime.scene = scene;
    runtime.build = "idle";
    runtime.featuresOn = scene.hasLanguage;
    runtime.field = "studio";
    if (first) {
      homed = true;
      runtime.hasQuery = false;
      runtime.hits = [];
      runtime.selected = -1;
      runtime.isolate = false;
      runtime.dimStale = false;
      poseBridge.setAuto(false);
    }
    settleHome(scene, first && previousId !== scene.id);
    const cur = useStudio.getState();
    if (!first && cur.loaded && cur.count === scene.count && cur.hasLanguage === scene.hasLanguage && cur.sceneName === scene.name) return;
    const bookmarks = scene.preparedViews?.length ? scene.preparedViews.map(viewToBookmark) : cur.bookmarks;
    const text = (cur.pendingQuery || (runtime.hasQuery ? cur.query : "")).trim();
    const covered = Boolean(scene.labelTable) && (scene.labeledCount ?? 0) >= scene.count && scene.count > 0;
    const prevJob = useStudio.getState().job;
    const progress = Math.max(prevJob?.kind === "load" ? prevJob.progress : 0, splatProgress(scene));
    useStudio.setState({
      booted: true,
      loaded: true,
      sceneName: scene.name,
      blurb: scene.blurb,
      chips: scene.chips,
      count: scene.count,
      hasLanguage: scene.hasLanguage,
      memoryMb: bufferMb(scene),
      bookmarks,
      sceneId: scene.id,
      job: loadJob(progress, progress >= 1 ? "Ready" : prevJob?.kind === "load" ? prevJob.log : "Drawing", scene.count),
      explanation: text && covered ? cur.explanation : scene.hasLanguage ? "Language field ready. Ask for an object." : "Drawing the scene…",
    });
    if (text && covered) useStudio.getState().search(text, "refine");
    else if (!text) syncAppUrl("");
    if (scene.count > 2000) scheduleHq(id);
    adoptHq(id);
  };
  try {
    const scene = await loadSemanticScene(
      id,
      (progress, text) => {
        if (gen !== livingGen) return;
        const revealed = runtime.scene?.id === id ? runtime.scene.count : 0;
        applyLoadProgress(progress, text, revealed);
      },
      onPartial,
    );
    if (gen !== livingGen) return;
    rememberExample(scene);
    onPartial(scene);
    finishLoadJob(gen, scene);
  } catch (error) {
    if (gen !== livingGen) return;
    const message = error instanceof Error ? error.message : `Could not load ${label}.`;
    useStudio.setState({ loadingScene: null, pendingQuery: "", job: null, explanation: message });
  } finally {
    if (fileInflight?.gen === gen) fileInflight = null;
  }
}
