/**
 * CUDA worker HTTP client. The browser never runs COLMAP, OpenCLIP, or SAM.
 *
 *   GET  /health
 *        → { ok: true, cuda: boolean, version: string }
 *   POST /v1/jobs
 *        multipart fields:
 *          direct:  images (repeat), name, objects, quality
 *          chunked: uploadId, name, objects, quality
 *          quality is "standard" or "high" (never "fast", never omitted)
 *        → { jobId: string }
 *   GET  /v1/jobs/:id
 *        → { status: "queued"|"running"|"done"|"error", stage?, progress?, error?, artifactUrl? }
 *   GET  artifactUrl
 *        → .ply or .splat bytes (relative URLs resolve against the worker origin)
 *
 * Send `Authorization: Bearer <token>` when a token is set.
 */

export interface WorkerHealth {
  ok: boolean;
  cuda: boolean;
  version: string;
  gpu?: string;
  vramGB?: number;
  busy?: boolean;
  queued?: number;
}

export type WorkerJobStatus = "queued" | "running" | "done" | "error" | "cancelled";

/** The Colab session no longer has this job (404, or the worker URL changed). */
export class MissingJobError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MissingJobError";
  }
}

export const SESSION_GONE = "The previous session is gone. Start the notebook again and paste its Worker URL.";

export function sameWorkerUrl(a: string, b: string): boolean {
  return a.trim().replace(/\/+$/, "") === b.trim().replace(/\/+$/, "");
}

export interface WorkerSceneInfo {
  slug?: string;
  name?: string;
  count?: number;
  labels?: { id?: number; name?: string }[];
  files?: unknown;
  labelsJson?: unknown;
  timings?: unknown;
  capture?: unknown;
}

export interface WorkerJob {
  status: WorkerJobStatus;
  stage?: string;
  progress?: number;
  error?: string;
  errorStep?: string;
  artifactUrl?: string;
  labelsUrl?: string;
  labelsJsonUrl?: string;
  appSplatUrl?: string;
  appLabelsUrl?: string;
  sceneZipUrl?: string;
  stageDetail?: string;
  stages?: string[];
  etaSeconds?: number;
  queuePosition?: number;
  scene?: WorkerSceneInfo;
}

const HEALTH_TIMEOUT_MS = 8000;
const UPLOAD_TIMEOUT_MS = 120000;
const POLL_TIMEOUT_MS = 15000;
const ARTIFACT_TIMEOUT_MS = 10 * 60 * 1000;

function joinUrl(base: string, path: string): string {
  const root = base.replace(/\/+$/, "");
  return `${root}${path.startsWith("/") ? path : `/${path}`}`;
}

export function resolveArtifact(workerUrl: string, artifactUrl: string): string {
  if (/^https?:\/\//i.test(artifactUrl)) return artifactUrl;
  return joinUrl(workerUrl, artifactUrl);
}

function assertWorkerUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) throw new Error("Set a worker URL first.");
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error("Worker URL is not a valid URL.");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Worker URL must start with http:// or https://.");
  }
  if (typeof location !== "undefined" && location.protocol === "https:" && parsed.protocol === "http:") {
    throw new Error("This page is HTTPS. Use an https:// worker URL (a plain http:// worker is blocked).");
  }
  return trimmed;
}

function authHeaders(token?: string): Headers {
  const headers = new Headers();
  if (token?.trim()) headers.set("Authorization", `Bearer ${token.trim()}`);
  return headers;
}

async function readError(res: Response): Promise<string> {
  const body = await res.text().catch(() => "");
  return messageFromBody(res.status, body);
}

export function messageFromBody(status: number, body: string): string {
  try {
    const data = JSON.parse(body) as { detail?: unknown };
    if (typeof data.detail === "string" && data.detail.trim()) return data.detail.trim();
    if (Array.isArray(data.detail)) {
      const first = data.detail[0] as { msg?: string } | undefined;
      if (first?.msg) return first.msg;
    }
  } catch {
    /* plain text */
  }
  const trimmed = body.trim();
  return trimmed.slice(0, 400) || `Worker request failed (${status}).`;
}

async function request(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error(`CUDA worker timed out after ${Math.round(timeoutMs / 1000)}s.`);
    }
    const detail = error instanceof Error ? error.message : "network error";
    throw new Error(`CUDA worker offline — ${detail}`);
  } finally {
    clearTimeout(timer);
  }
}

export async function pingWorker(url: string, token?: string): Promise<WorkerHealth> {
  const base = assertWorkerUrl(url);
  const res = await request(joinUrl(base, "/health"), { headers: authHeaders(token) }, HEALTH_TIMEOUT_MS);
  if (!res.ok) throw new Error(await readError(res));
  const data = (await res.json()) as Partial<WorkerHealth>;
  if (!data || data.ok !== true) throw new Error("Worker health did not report ok.");
  return {
    ok: true,
    cuda: Boolean(data.cuda),
    version: typeof data.version === "string" && data.version ? data.version : "unknown",
    gpu: typeof data.gpu === "string" ? data.gpu : undefined,
    vramGB: typeof data.vramGB === "number" && Number.isFinite(data.vramGB) ? data.vramGB : undefined,
    busy: Boolean(data.busy),
    queued: typeof data.queued === "number" ? data.queued : undefined,
  };
}

export async function submitPhotoJob(
  files: File[],
  opts: { url: string; token?: string; name?: string },
): Promise<{ jobId: string }> {
  if (!files.length) throw new Error("Stage at least one photo.");
  const base = assertWorkerUrl(opts.url);
  const body = new FormData();
  for (const file of files) body.append("images", file, file.name);
  if (opts.name?.trim()) body.append("name", opts.name.trim());
  const res = await request(
    joinUrl(base, "/v1/jobs"),
    { method: "POST", body, headers: authHeaders(opts.token) },
    UPLOAD_TIMEOUT_MS,
  );
  if (!res.ok) throw new Error(await readError(res));
  const data = (await res.json()) as { jobId?: unknown };
  if (!data || typeof data.jobId !== "string" || !data.jobId) throw new Error("Worker did not return a job id.");
  return { jobId: data.jobId };
}

export async function getJob(url: string, jobId: string, token?: string): Promise<WorkerJob> {
  const base = assertWorkerUrl(url);
  const res = await request(
    joinUrl(base, `/v1/jobs/${encodeURIComponent(jobId)}`),
    { headers: authHeaders(token) },
    POLL_TIMEOUT_MS,
  );
  if (res.status === 404) throw new MissingJobError(await readError(res));
  if (!res.ok) throw new Error(await readError(res));
  const data = (await res.json()) as Partial<WorkerJob> & { stages?: unknown };
  const status = data.status;
  if (status !== "queued" && status !== "running" && status !== "done" && status !== "error" && status !== "cancelled") {
    throw new Error("Worker returned an unknown job status.");
  }
  const stages = Array.isArray(data.stages) ? data.stages.filter((row): row is string => typeof row === "string") : undefined;
  return {
    status,
    stage: typeof data.stage === "string" ? data.stage : undefined,
    progress: typeof data.progress === "number" ? data.progress : undefined,
    error: typeof data.error === "string" ? data.error : undefined,
    errorStep: typeof data.errorStep === "string" ? data.errorStep : undefined,
    artifactUrl: typeof data.artifactUrl === "string" ? data.artifactUrl : undefined,
    labelsUrl: typeof data.labelsUrl === "string" ? data.labelsUrl : undefined,
    labelsJsonUrl: typeof data.labelsJsonUrl === "string" ? data.labelsJsonUrl : undefined,
    appSplatUrl: typeof data.appSplatUrl === "string" ? data.appSplatUrl : undefined,
    appLabelsUrl: typeof data.appLabelsUrl === "string" ? data.appLabelsUrl : undefined,
    sceneZipUrl: typeof data.sceneZipUrl === "string" ? data.sceneZipUrl : undefined,
    stageDetail: typeof data.stageDetail === "string" ? data.stageDetail : undefined,
    stages,
    etaSeconds: typeof data.etaSeconds === "number" ? data.etaSeconds : undefined,
    queuePosition: typeof data.queuePosition === "number" ? data.queuePosition : undefined,
    scene: data.scene && typeof data.scene === "object" ? data.scene : undefined,
  };
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function isTransientWorkerError(error: unknown): boolean {
  if (error instanceof MissingJobError) return false;
  if (error instanceof Error && error.name === "AbortError") return false;
  const msg = error instanceof Error ? error.message : String(error ?? "");
  return /offline|timed out|network|Failed to fetch|Load failed|ECONN|socket/i.test(msg);
}

const POLL_MIN_MS = 90 * 60 * 1000;

/** Poll until done or error. Backoff from 400ms to 2s. Keeps going for at least 90 minutes. Transient network errors retry. */
export async function pollJob(
  url: string,
  jobId: string,
  onProgress: (job: WorkerJob) => void,
  opts?: { token?: string; isCancelled?: () => boolean; isPaused?: () => boolean },
): Promise<WorkerJob> {
  const deadline = Date.now() + POLL_MIN_MS;
  let delay = 400;
  while (Date.now() < deadline) {
    if (opts?.isCancelled?.()) throw new Error("Cancelled.");
    while (opts?.isPaused?.() && !opts?.isCancelled?.()) await sleep(200);
    if (opts?.isCancelled?.()) throw new Error("Cancelled.");
    try {
      const job = await getJob(url, jobId, opts?.token);
      onProgress(job);
      if (job.status === "done" || job.status === "error" || job.status === "cancelled") return job;
    } catch (error) {
      if (!isTransientWorkerError(error)) throw error;
    }
    await sleep(delay);
    delay = Math.min(2000, Math.round(delay * 1.35));
  }
  throw new Error("Worker job timed out.");
}

export async function fetchArtifact(url: string, token?: string): Promise<ArrayBuffer> {
  const res = await request(url, { headers: authHeaders(token) }, ARTIFACT_TIMEOUT_MS);
  if (!res.ok) throw new Error(await readError(res));
  return res.arrayBuffer();
}

export const DIRECT_UPLOAD_LIMIT = 90 * 1024 * 1024;
const DEFAULT_CHUNK = 32 * 1024 * 1024;

export type CaptureQuality = "standard" | "high";

/** The worker also accepts "fast". This app only ever sends standard or high. */
export function captureQuality(value: unknown): CaptureQuality {
  return value === "high" ? "high" : "standard";
}

export interface UploadProgress {
  loaded: number;
  total: number;
}

export interface CaptureJobOptions {
  url: string;
  token?: string;
  name: string;
  objects: string;
  quality: CaptureQuality;
  files: File[];
  onProgress?: (progress: UploadProgress) => void;
  signal?: AbortSignal;
}

function throwIfAborted(signal?: AbortSignal) {
  if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
}

function xhrSend(
  url: string,
  method: string,
  body: XMLHttpRequestBodyInit | null,
  headers: Headers,
  onProgress?: (loaded: number, total: number) => void,
  signal?: AbortSignal,
): Promise<{ status: number; text: string }> {
  throwIfAborted(signal);
  return new Promise((resolve, reject) => {
    const req = new XMLHttpRequest();
    req.open(method, url);
    headers.forEach((value, key) => {
      if (key.toLowerCase() === "content-type" && body instanceof FormData) return;
      req.setRequestHeader(key, value);
    });
    req.responseType = "text";
    req.onerror = () => reject(new Error("CUDA worker offline — network error"));
    req.onabort = () => reject(new DOMException("Aborted", "AbortError"));
    if (onProgress) {
      req.upload.onprogress = (event) => {
        if (event.lengthComputable) onProgress(event.loaded, event.total);
      };
    }
    req.onload = () => resolve({ status: req.status, text: req.responseText || "" });
    const stop = () => req.abort();
    signal?.addEventListener("abort", stop, { once: true });
    req.send(body);
  });
}

async function parseJobId(status: number, text: string): Promise<{ jobId: string }> {
  if (status < 200 || status >= 300) throw new Error(messageFromBody(status, text));
  let data: { jobId?: unknown };
  try {
    data = JSON.parse(text) as { jobId?: unknown };
  } catch {
    throw new Error("Worker did not return a job id.");
  }
  if (!data || typeof data.jobId !== "string" || !data.jobId) throw new Error("Worker did not return a job id.");
  return { jobId: data.jobId };
}

/** Multipart when the upload is ≤ 90 MB, otherwise chunked so the free tunnel accepts it. */
export async function submitCaptureJob(opts: CaptureJobOptions): Promise<{ jobId: string }> {
  if (!opts.files.length) throw new Error("Choose a video or some photos first.");
  const base = assertWorkerUrl(opts.url);
  const total = opts.files.reduce((sum, file) => sum + file.size, 0);
  if (total <= DIRECT_UPLOAD_LIMIT) return submitDirect(base, opts, total);
  return submitChunked(base, opts, total);
}

async function submitDirect(base: string, opts: CaptureJobOptions, total: number): Promise<{ jobId: string }> {
  const body = new FormData();
  for (const file of opts.files) body.append("images", file, file.name);
  body.append("name", opts.name.trim() || "My scene");
  body.append("objects", opts.objects.trim());
  body.append("quality", captureQuality(opts.quality));
  const headers = authHeaders(opts.token);
  const sent = await xhrSend(
    joinUrl(base, "/v1/jobs"),
    "POST",
    body,
    headers,
    (loaded) => opts.onProgress?.({ loaded, total: total || loaded }),
    opts.signal,
  );
  return parseJobId(sent.status, sent.text);
}

async function submitChunked(base: string, opts: CaptureJobOptions, total: number): Promise<{ jobId: string }> {
  throwIfAborted(opts.signal);
  const headers = authHeaders(opts.token);
  const opened = await request(joinUrl(base, "/v1/uploads"), { method: "POST", headers }, 30000);
  if (!opened.ok) throw new Error(await readError(opened));
  const start = (await opened.json()) as { uploadId?: unknown; chunkBytes?: unknown };
  if (!start || typeof start.uploadId !== "string" || !start.uploadId) throw new Error("Worker did not return an upload id.");
  const chunkBytes = typeof start.chunkBytes === "number" && start.chunkBytes > 0 ? start.chunkBytes : DEFAULT_CHUNK;
  let loaded = 0;
  for (const file of opts.files) {
    let index = 0;
    for (let offset = 0; offset < file.size; offset += chunkBytes) {
      throwIfAborted(opts.signal);
      const slice = file.slice(offset, Math.min(file.size, offset + chunkBytes));
      const q = `?filename=${encodeURIComponent(file.name)}&index=${index}`;
      const putHeaders = authHeaders(opts.token);
      putHeaders.set("Content-Type", "application/octet-stream");
      const sent = await xhrSend(
        joinUrl(base, `/v1/uploads/${encodeURIComponent(start.uploadId)}${q}`),
        "PUT",
        slice,
        putHeaders,
        (partLoaded) => opts.onProgress?.({ loaded: loaded + partLoaded, total }),
        opts.signal,
      );
      if (sent.status < 200 || sent.status >= 300) throw new Error(messageFromBody(sent.status, sent.text));
      loaded += slice.size;
      opts.onProgress?.({ loaded, total });
      index += 1;
    }
  }
  const body = new FormData();
  body.append("uploadId", start.uploadId);
  body.append("name", opts.name.trim() || "My scene");
  body.append("objects", opts.objects.trim());
  body.append("quality", captureQuality(opts.quality));
  const created = await xhrSend(joinUrl(base, "/v1/jobs"), "POST", body, authHeaders(opts.token), undefined, opts.signal);
  return parseJobId(created.status, created.text);
}

export interface ListedWorkerJob {
  id: string;
  name: string;
  status: WorkerJobStatus;
  objects: string[] | null;
}

/** Newest first, as the worker returns them. Used only to recover a job whose id was lost. */
export async function listWorkerJobs(url: string, token?: string): Promise<ListedWorkerJob[]> {
  const base = assertWorkerUrl(url);
  const res = await request(joinUrl(base, "/v1/jobs"), { headers: authHeaders(token) }, POLL_TIMEOUT_MS);
  if (res.status === 404) return [];
  if (!res.ok) throw new Error(await readError(res));
  const data = (await res.json()) as { jobs?: unknown };
  if (!Array.isArray(data.jobs)) return [];
  const out: ListedWorkerJob[] = [];
  for (const row of data.jobs) {
    if (!row || typeof row !== "object") continue;
    const job = row as { id?: unknown; name?: unknown; status?: unknown; objects?: unknown };
    const status = job.status;
    if (typeof job.id !== "string" || !job.id) continue;
    if (status !== "queued" && status !== "running" && status !== "done" && status !== "error" && status !== "cancelled") continue;
    const objects = Array.isArray(job.objects) ? job.objects.filter((item): item is string => typeof item === "string") : null;
    out.push({ id: job.id, name: typeof job.name === "string" ? job.name : "", status, objects });
  }
  return out;
}

export function adoptableJob(jobs: ListedWorkerJob[]): ListedWorkerJob | null {
  return jobs.find((job) => job.status === "queued" || job.status === "running" || job.status === "done") ?? null;
}

export async function cancelWorkerJob(url: string, jobId: string, token?: string): Promise<void> {
  const base = assertWorkerUrl(url);
  const res = await request(
    joinUrl(base, `/v1/jobs/${encodeURIComponent(jobId)}`),
    { method: "DELETE", headers: authHeaders(token) },
    POLL_TIMEOUT_MS,
  );
  if (!res.ok && res.status !== 404) throw new Error(await readError(res));
}

export const OFFLINE_WORKER = "GPU worker offline: start the Colab notebook (Runtime → Run all) and paste its Worker URL here.";
export const NO_GPU_WORKER = "Worker has no GPU: in Colab pick Runtime → Change runtime type → T4 GPU";

export const CAPTURE_JOB_KEY = "splat-search-capture-job";

export interface SavedCapture {
  workerUrl: string;
  jobId: string;
  name: string;
  sceneName?: string;
  objects?: string;
  quality?: CaptureQuality;
}

export function readSavedCapture(): SavedCapture | null {
  if (typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem(CAPTURE_JOB_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as SavedCapture;
    if (!data || typeof data.workerUrl !== "string" || typeof data.jobId !== "string" || !data.jobId) return null;
    if (!data.name && data.sceneName) data.name = data.sceneName;
    if (!data.sceneName && data.name) data.sceneName = data.name;
    return data;
  } catch {
    return null;
  }
}

export function writeSavedCapture(job: SavedCapture | null) {
  if (typeof localStorage === "undefined") return;
  if (!job) localStorage.removeItem(CAPTURE_JOB_KEY);
  else {
    const sceneName = job.sceneName || job.name;
    localStorage.setItem(CAPTURE_JOB_KEY, JSON.stringify({ ...job, name: job.name || sceneName, sceneName }));
  }
}

export const UPLOAD_LOCK_KEY = "splat-search-upload-lock";
const UPLOAD_LOCK_MS = 3 * 60 * 1000;

/** Written before POST /v1/jobs so a reload can adopt the job if the response never came back. */
export interface UploadLock {
  workerUrl: string;
  at: number;
  sceneName: string;
  objects: string;
  quality: CaptureQuality;
}

export function readUploadLock(): UploadLock | null {
  if (typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem(UPLOAD_LOCK_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as UploadLock;
    if (!data || typeof data.workerUrl !== "string" || typeof data.at !== "number") return null;
    return data;
  } catch {
    return null;
  }
}

export function writeUploadLock(lock: UploadLock | null) {
  if (typeof localStorage === "undefined") return;
  if (!lock) localStorage.removeItem(UPLOAD_LOCK_KEY);
  else localStorage.setItem(UPLOAD_LOCK_KEY, JSON.stringify(lock));
}

export function freshUploadLock(url: string): UploadLock | null {
  const lock = readUploadLock();
  if (!lock || !url.trim() || !sameWorkerUrl(lock.workerUrl, url)) return null;
  if (Date.now() - lock.at > UPLOAD_LOCK_MS) return null;
  return lock;
}

/** Poll every 4s until the job ends or `stop` returns true. Network errors retry and do not fail the job. */
export async function watchJob(
  url: string,
  jobId: string,
  onProgress: (job: WorkerJob) => void,
  opts?: { token?: string; stop?: () => boolean; onOffline?: (offline: boolean) => void },
): Promise<WorkerJob | null> {
  while (!opts?.stop?.()) {
    try {
      const job = await getJob(url, jobId, opts?.token);
      opts?.onOffline?.(false);
      onProgress(job);
      if (job.status === "done" || job.status === "error" || job.status === "cancelled") return job;
    } catch (error) {
      if (opts?.stop?.()) return null;
      if (error instanceof MissingJobError) throw error;
      if (!isTransientWorkerError(error)) throw error;
      opts?.onOffline?.(true);
    }
    await sleep(4000);
  }
  return null;
}
