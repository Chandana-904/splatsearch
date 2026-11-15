import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";
import { readWorkerSettings } from "@/splat/config";
import { runtime } from "@/splat/runtime";
import { useStudio } from "@/splat/store";
import {
  attachUserHq,
  mountUserBuffers,
  normalizeSceneJson,
  objectNames,
  saveUserScene,
  writeStoredFiles,
} from "@/splat/userScenes";
import {
  adoptableJob,
  cancelWorkerJob,
  captureQuality,
  fetchArtifact,
  freshUploadLock,
  listWorkerJobs,
  MissingJobError,
  NO_GPU_WORKER,
  OFFLINE_WORKER,
  pingWorker,
  readSavedCapture,
  resolveArtifact,
  sameWorkerUrl,
  SESSION_GONE,
  submitCaptureJob,
  watchJob,
  writeSavedCapture,
  writeUploadLock,
  type CaptureQuality,
  type WorkerHealth,
  type WorkerJob,
} from "@/splat/workerClient";

const FRIENDLY = ["Upload", "Cameras", "Training", "Labelling objects", "Packing"] as const;

const ACCEPT = "video/mp4,video/quicktime,video/webm,video/*,.zip,image/jpeg,image/png,image/heic,image/heif,.jpg,.jpeg,.png,.heic,.zip";

function vramText(value?: number) {
  if (typeof value !== "number" || !Number.isFinite(value)) return "?";
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function stageIndex(job: WorkerJob | null): number {
  if (!job) return 0;
  const stages = job.stages ?? [];
  const current = (job.stage || "").toLowerCase();
  if (stages.length && current) {
    const exact = stages.findIndex((name) => name.toLowerCase() === current);
    if (exact >= 0) return Math.min(exact, FRIENDLY.length - 1);
  }
  if (/pack|language splat|export/i.test(current)) return 4;
  if (/sam|clip|label/i.test(current)) return 3;
  if (/dens|train/i.test(current)) return 2;
  if (/colmap|sfm|camera/i.test(current)) return 1;
  return 0;
}

function etaText(seconds?: number) {
  if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds < 0) return "";
  if (seconds < 90) return `${Math.max(1, Math.round(seconds))}s left`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 90) return `about ${minutes} min left`;
  return `about ${(minutes / 60).toFixed(1)} h left`;
}

function sceneKey(jobId: string) {
  const clean = jobId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 28);
  return `user-${clean || "scene"}`;
}

async function waitForScene(id: string) {
  const start = performance.now();
  while (performance.now() - start < 30000) {
    if (useStudio.getState().sceneId === id || runtime.scene?.id === id) return true;
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  return false;
}

export function AddSceneSheet({ onClose, onAdded }: { onClose: () => void; onAdded: (message: string) => void }) {
  const saveWorker = useStudio((s) => s.saveWorker);
  const stored = readWorkerSettings();
  const savedJob = readSavedCapture();
  const currentUrl = stored.url.trim() || savedJob?.workerUrl || "";
  const resumeNow = Boolean(savedJob && currentUrl && sameWorkerUrl(savedJob.workerUrl, currentUrl));
  const [step, setStep] = useState<1 | 2 | 3>(resumeNow ? 3 : 1);
  const [url, setUrl] = useState(resumeNow ? savedJob!.workerUrl : stored.url);
  const [token, setToken] = useState(stored.token);
  const [more, setMore] = useState(Boolean(stored.token));
  const [health, setHealth] = useState<WorkerHealth | null>(null);
  const [connError, setConnError] = useState("");
  const [testing, setTesting] = useState(true);
  const [files, setFiles] = useState<File[]>([]);
  const [name, setName] = useState(savedJob?.sceneName || savedJob?.name || "My scene");
  const [objects, setObjects] = useState(savedJob?.objects || "");
  const [quality, setQuality] = useState<CaptureQuality>(captureQuality(savedJob?.quality));
  const [uploadPct, setUploadPct] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [sendError, setSendError] = useState("");
  const [job, setJob] = useState<WorkerJob | null>(null);
  const [progress, setProgress] = useState(0);
  const [offline, setOffline] = useState(false);
  const [detail, setDetail] = useState("");
  const [notice, setNotice] = useState(!resumeNow && savedJob ? SESSION_GONE : "");
  const [resuming, setResuming] = useState(resumeNow);
  const stop = useRef(false);
  const importing = useRef(false);
  const uploadAbort = useRef<AbortController | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const ready = Boolean(health?.ok && health.cuda);

  const remember = (workerUrl: string, jobId: string, sceneName: string, named: string, pace: CaptureQuality) => {
    writeSavedCapture({ workerUrl: workerUrl.trim(), jobId, name: sceneName, sceneName, objects: named, quality: pace });
    writeUploadLock(null);
  };

  const test = async (nextUrl = url, nextToken = token) => {
    setTesting(true);
    setConnError("");
    setHealth(null);
    saveWorker(nextUrl, nextToken);
    const saved = readSavedCapture();
    if (saved && nextUrl.trim() && !sameWorkerUrl(saved.workerUrl, nextUrl)) {
      writeSavedCapture(null);
      writeUploadLock(null);
      setNotice(SESSION_GONE);
      setResuming(false);
      setJob(null);
      setStep(1);
    }
    if (!nextUrl.trim()) {
      setConnError(OFFLINE_WORKER);
      setTesting(false);
      return false;
    }
    try {
      const result = await pingWorker(nextUrl, nextToken || undefined);
      setHealth(result);
      if (!result.cuda) {
        setConnError(NO_GPU_WORKER);
        setTesting(false);
        return false;
      }
      setTesting(false);
      return true;
    } catch {
      setConnError(OFFLINE_WORKER);
      setTesting(false);
      return false;
    }
  };

  useEffect(() => {
    stop.current = false;
    const settings = readWorkerSettings();
    const saved = readSavedCapture();
    const current = settings.url.trim() || saved?.workerUrl || "";
    if (saved && current && !sameWorkerUrl(saved.workerUrl, current)) {
      writeSavedCapture(null);
      writeUploadLock(null);
      setNotice(SESSION_GONE);
      setResuming(false);
      setStep(1);
    } else if (!saved && current) {
      const lock = freshUploadLock(current);
      if (lock) {
        void listWorkerJobs(current, settings.token || undefined)
          .then((jobs) => {
            if (stop.current) return;
            const found = adoptableJob(jobs);
            if (!found) return;
            remember(current, found.id, lock.sceneName || "My scene", lock.objects || "", captureQuality(lock.quality));
            setName(lock.sceneName || "My scene");
            setObjects(lock.objects || "");
            setQuality(captureQuality(lock.quality));
            setResuming(true);
            setNotice("");
            setStep(3);
          })
          .catch(() => {});
      }
    }
    void test(resumeNow && saved ? saved.workerUrl : settings.url, settings.token);
    return () => {
      stop.current = true;
      uploadAbort.current?.abort();
    };
    // Re-check the stored job once when the sheet opens. Test connection is GET /health only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (step !== 3) return;
    const pending = readSavedCapture();
    if (!pending) return;
    stop.current = false;
    let max = 0;
    void watchJob(
      pending.workerUrl,
      pending.jobId,
      (snap) => {
        if (typeof snap.progress === "number" || snap.status === "done") {
          max = Math.max(max, snap.status === "done" ? 1 : snap.progress || 0);
          setProgress(max);
        }
        setJob(snap);
        if (snap.stageDetail) setDetail(snap.stageDetail);
        if (snap.status === "done" && !importing.current) {
          importing.current = true;
          void finish(pending.workerUrl, pending.jobId, snap);
        }
      },
      {
        token: token || undefined,
        stop: () => stop.current,
        onOffline: setOffline,
      },
    ).catch((error: unknown) => {
      if (stop.current) return;
      if (error instanceof MissingJobError) {
        writeSavedCapture(null);
        writeUploadLock(null);
        setResuming(false);
        setJob(null);
        setNotice(SESSION_GONE);
        setStep(1);
        return;
      }
      setJob({
        status: "error",
        error: error instanceof Error ? error.message : "Processing failed.",
      });
    });
    return () => {
      stop.current = true;
    };
    // Restart the watch only when we enter step 3.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const finish = async (workerUrl: string, jobId: string, snap: WorkerJob) => {
    if (stop.current) return;
    stop.current = true;
    try {
      if (!snap.labelsJsonUrl || !snap.appSplatUrl || !snap.appLabelsUrl) {
        throw new Error(snap.error || "Worker finished without a scene.");
      }
      setDetail("Downloading the scene…");
      const tokenValue = token || undefined;
      const [jsonBuf, appBuf, labelBuf] = await Promise.all([
        fetchArtifact(resolveArtifact(workerUrl, snap.labelsJsonUrl), tokenValue),
        fetchArtifact(resolveArtifact(workerUrl, snap.appSplatUrl), tokenValue),
        fetchArtifact(resolveArtifact(workerUrl, snap.appLabelsUrl), tokenValue),
      ]);
      const jsonText = new TextDecoder().decode(jsonBuf);
      const display = name.trim() || snap.scene?.name || "My scene";
      const id = sceneKey(jobId);
      const normalized = normalizeSceneJson(JSON.parse(jsonText) as unknown, id, display);
      const names = objectNames(normalized);
      const labelsJson = JSON.stringify(normalized);
      const gaussians = Math.floor(appBuf.byteLength / 32);
      if (gaussians < 1 || labelBuf.byteLength < gaussians) {
        throw new Error(`Label file has ${labelBuf.byteLength} bytes for ${gaussians} Gaussians.`);
      }
      await saveUserScene(
        { id, name: display, createdAt: Date.now(), objects: names },
        { labelsJson, appSplat: appBuf, appLabels: labelBuf, hqSplat: null, hqLabels: null },
      );
      mountUserBuffers(id, display, labelsJson, appBuf, labelBuf);
      await useStudio.getState().refreshUserScenes();
      useStudio.getState().loadExample(id);
      const shown = await waitForScene(id);
      if (!shown) throw new Error("The scene downloaded but could not be shown.");
      if (snap.artifactUrl && snap.labelsUrl) {
        try {
          setDetail("Loading the sharp version…");
          const [hqBuf, hqLabels] = await Promise.all([
            fetchArtifact(resolveArtifact(workerUrl, snap.artifactUrl), tokenValue),
            fetchArtifact(resolveArtifact(workerUrl, snap.labelsUrl), tokenValue),
          ]);
          const hqCount = Math.floor(hqBuf.byteLength / 32);
          if (hqCount > gaussians && hqLabels.byteLength >= hqCount) {
            await writeStoredFiles(id, { labelsJson, appSplat: appBuf, appLabels: labelBuf, hqSplat: hqBuf, hqLabels });
            attachUserHq(id, hqBuf, hqLabels);
            useStudio.getState().armUserHq(id);
          }
        } catch {
          /* The quick version is already on screen. */
        }
      }
      writeSavedCapture(null);
      writeUploadLock(null);
      const shownNames = names.slice(0, 4).join(", ");
      const moreNames = names.length > 4 ? ", …" : "";
      onAdded(shownNames ? `${display} added · objects: ${shownNames}${moreNames}` : `${display} added`);
      onClose();
    } catch (error) {
      stop.current = false;
      setJob({
        status: "error",
        error: error instanceof Error ? error.message : "Could not add the scene.",
      });
    }
  };

  const send = async () => {
    setSendError("");
    const pending = readSavedCapture();
    if (pending && sameWorkerUrl(pending.workerUrl, url)) {
      setResuming(true);
      setStep(3);
      return;
    }
    const ok = await test();
    if (!ok) {
      setStep(1);
      return;
    }
    const still = readSavedCapture();
    if (still && sameWorkerUrl(still.workerUrl, url)) {
      setResuming(true);
      setStep(3);
      return;
    }
    const lock = freshUploadLock(url);
    if (lock) {
      try {
        const found = adoptableJob(await listWorkerJobs(url, token || undefined));
        if (found) {
          const sceneName = lock.sceneName || name.trim() || "My scene";
          remember(url, found.id, sceneName, lock.objects || objects.trim(), captureQuality(lock.quality));
          setResuming(true);
          setStep(3);
          return;
        }
      } catch {
        setSendError("A job may already be running on this worker. Open Add my scene again in a moment — the video will not be uploaded twice.");
        return;
      }
    }
    const ctrl = new AbortController();
    uploadAbort.current = ctrl;
    setUploading(true);
    setUploadPct(0);
    const sceneName = name.trim() || "My scene";
    const named = objects.trim();
    writeUploadLock({ workerUrl: url.trim(), at: Date.now(), sceneName, objects: named, quality });
    try {
      const { jobId } = await submitCaptureJob({
        url,
        token: token || undefined,
        name: sceneName,
        objects: named,
        quality,
        files,
        signal: ctrl.signal,
        onProgress: ({ loaded, total }) => setUploadPct(total > 0 ? Math.min(100, Math.round((loaded / total) * 100)) : 0),
      });
      remember(url, jobId, sceneName, named, quality);
      setResuming(false);
      setNotice("");
      setProgress(0);
      setJob(null);
      setOffline(false);
      setStep(3);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        writeUploadLock(null);
        return;
      }
      const message = error instanceof Error ? error.message : OFFLINE_WORKER;
      if (!/offline|timed out|network|Failed to fetch|Load failed/i.test(message)) writeUploadLock(null);
      setSendError(message);
    } finally {
      setUploading(false);
      uploadAbort.current = null;
    }
  };

  const cancelJob = async () => {
    const pending = readSavedCapture();
    if (!pending) {
      uploadAbort.current?.abort();
      writeUploadLock(null);
      setUploading(false);
      setStep(2);
      return;
    }
    try {
      await cancelWorkerJob(pending.workerUrl, pending.jobId, token || undefined);
    } catch (error) {
      setSendError(error instanceof Error ? error.message : "Could not cancel.");
      return;
    }
    setJob((prev) => ({ status: "cancelled", error: prev?.error || "Cancelled.", stage: prev?.stage, progress: prev?.progress }));
  };

  const index = stageIndex(job);
  const sheetState = job?.status === "error" ? "error" : uploading ? "uploading" : step === 3 ? "progress" : ready ? "connected" : "offline";

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center p-3 sm:items-center">
      <button type="button" className="absolute inset-0 bg-black/55" aria-label="Close add scene" onClick={onClose} />
      <section
        role="dialog"
        aria-label="Add my scene"
        data-sheet-state={sheetState}
        data-resuming={resuming && step === 3 ? "true" : "false"}
        className="studio-glass relative flex max-h-[min(100dvh-1.5rem,40rem)] w-full max-w-md flex-col overflow-hidden rounded-2xl"
      >
        <div className="flex h-12 shrink-0 items-center justify-between px-4">
          <p className="text-sm font-medium">Add my scene</p>
          <button type="button" className="grid size-10 place-items-center text-muted hover:text-fg" aria-label="Close" onClick={onClose}>
            <X className="size-5" />
          </button>
        </div>
        <div className="flex gap-1 px-4 pb-2 text-[11px]">
          {(["Connect", "Upload", "Progress"] as const).map((label, i) => (
            <span key={label} className={cn("rounded-full px-2 py-1", step === i + 1 ? "bg-lime text-lime-ink" : "text-muted")}>
              {i + 1} {label}
            </span>
          ))}
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 pb-4">
          {step === 1 && (
            <>
              <label className="block text-xs text-muted">
                Worker URL
                <input
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://….trycloudflare.com"
                  aria-label="Worker URL"
                  className="mt-1 h-11 w-full rounded-md border border-border bg-black/30 px-3 text-sm text-fg outline-none"
                />
              </label>
              <p className="text-xs text-muted">The URL changes every time the notebook restarts.</p>
              {notice && <p className="text-sm text-red-200">{notice}</p>}
              <a href="/SplatSearch_GPU_Worker.ipynb" download className="text-sm text-lime underline-offset-2 hover:underline">
                Get the Colab notebook
              </a>
              <button type="button" className="text-left text-xs text-muted" aria-expanded={more} onClick={() => setMore((v) => !v)}>
                {more ? "Less" : "More"}
              </button>
              {more && (
                <label className="block text-xs text-muted">
                  Token (optional)
                  <input
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    type="password"
                    aria-label="Token (optional)"
                    autoComplete="off"
                    className="mt-1 h-11 w-full rounded-md border border-border bg-black/30 px-3 text-sm text-fg outline-none"
                  />
                </label>
              )}
              <ConnectionNote health={health} error={connError} testing={testing} />
              <button
                type="button"
                className="h-11 rounded-md border border-border text-sm"
                disabled={testing}
                onClick={() => void test()}
              >
                {testing ? "Testing…" : "Test connection"}
              </button>
              <button
                type="button"
                className="h-11 rounded-md bg-lime text-sm font-medium text-lime-ink disabled:opacity-40"
                disabled={!ready || testing}
                onClick={() => setStep(2)}
              >
                Continue
              </button>
            </>
          )}
          {step === 2 && (
            <>
              <ConnectionNote health={health} error={connError} testing={testing} />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const picked = [...e.dataTransfer.files];
                  if (picked.length) setFiles(picked);
                }}
                className="rounded-xl border border-dashed border-white/20 px-3 py-6 text-center text-sm"
              >
                Drop a video, a zip, or photos
                <span className="mt-1 block text-xs text-muted">Best: a 20–90 s video, walking slowly around the scene.</span>
              </button>
              <input
                ref={fileRef}
                id="add-scene-files"
                type="file"
                accept={ACCEPT}
                multiple
                className="hidden"
                onChange={(e) => {
                  const picked = [...(e.target.files ?? [])];
                  if (picked.length) setFiles(picked);
                  e.target.value = "";
                }}
              />
              {files.length > 0 && (
                <p className="truncate text-xs text-muted">
                  {files.length === 1 ? files[0].name : `${files.length} files`} · {(files.reduce((sum, file) => sum + file.size, 0) / (1024 * 1024)).toFixed(1)} MB
                </p>
              )}
              <label className="block text-xs text-muted">
                Scene name
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  aria-label="Scene name"
                  className="mt-1 h-11 w-full rounded-md border border-border bg-black/30 px-3 text-sm text-fg outline-none"
                />
              </label>
              <label className="block text-xs text-muted">
                Objects to find (optional, comma separated)
                <input
                  value={objects}
                  onChange={(e) => setObjects(e.target.value)}
                  placeholder="sofa, lamp, plant"
                  aria-label="Objects to find"
                  className="mt-1 h-11 w-full rounded-md border border-border bg-black/30 px-3 text-sm text-fg outline-none"
                />
              </label>
              <div>
                <p className="text-xs text-muted">Quality</p>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setQuality("standard")}
                    aria-pressed={quality === "standard"}
                    className={cn("rounded-md border px-2 py-2 text-left text-xs", quality === "standard" ? "border-lime text-fg" : "border-border text-muted")}
                  >
                    <span className="block font-medium">Standard</span>
                    default
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuality("high")}
                    aria-pressed={quality === "high"}
                    className={cn("rounded-md border px-2 py-2 text-left text-xs", quality === "high" ? "border-lime text-fg" : "border-border text-muted")}
                  >
                    <span className="block font-medium">High</span>
                    longer train
                  </button>
                </div>
                <p className="mt-1 text-xs text-muted">High takes about 45–60 minutes for a 1–2 minute video on a free Colab T4. Keep the Colab tab open.</p>
              </div>
              {uploading && (
                <div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full bg-lime" style={{ width: `${uploadPct}%` }} />
                  </div>
                  <p className="mt-1 text-xs text-muted">Uploading {uploadPct}%</p>
                </div>
              )}
              {sendError && <p className="text-xs text-red-300">{sendError}</p>}
              <div className="grid grid-cols-2 gap-2">
                <button type="button" className="h-11 rounded-md border border-border text-sm" onClick={() => (uploading ? void cancelJob() : setStep(1))}>
                  {uploading ? "Cancel" : "Back"}
                </button>
                <button
                  type="button"
                  className="h-11 rounded-md bg-lime text-sm font-medium text-lime-ink disabled:opacity-40"
                  disabled={!ready || !files.length || uploading || testing}
                  onClick={() => void send()}
                >
                  {uploading ? `Uploading ${uploadPct}%` : "Upload"}
                </button>
              </div>
            </>
          )}
          {step === 3 && (
            <>
              {resuming && job?.status !== "error" && job?.status !== "cancelled" && (
                <p className="text-sm text-fg">Resuming the job already running. The video is not uploaded again.</p>
              )}
              {offline && <p className="rounded-md bg-white/5 px-3 py-2 text-xs text-red-200">{OFFLINE_WORKER}</p>}
              <ol className="flex flex-col gap-1">
                {FRIENDLY.map((label, i) => (
                  <li key={label} className={cn("flex items-center gap-2 text-sm", i < index ? "text-lime" : i === index ? "text-fg" : "text-muted")}>
                    <span className={cn("grid size-5 place-items-center rounded-full text-[10px]", i <= index ? "bg-lime text-lime-ink" : "bg-white/10")}>
                      {i + 1}
                    </span>
                    {label}
                  </li>
                ))}
              </ol>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                <div className="h-full bg-lime transition-[width]" style={{ width: `${Math.round(progress * 100)}%` }} />
              </div>
              <p className="text-xs text-muted">{Math.round(progress * 100)}%</p>
              {detail && <p className="text-sm text-fg">{detail}</p>}
              {job?.status === "queued" && typeof job.queuePosition === "number" && (
                <p className="text-xs text-muted">Queued · {job.queuePosition} ahead</p>
              )}
              {etaText(job?.etaSeconds) && <p className="text-xs text-muted">{etaText(job?.etaSeconds)}</p>}
              {job?.status === "error" && job.error && <p className="text-sm text-red-200">{job.error}</p>}
              {job?.status === "cancelled" && <p className="text-sm text-red-200">{job.error || "This job was cancelled."}</p>}
              <div className="grid grid-cols-2 gap-2">
                {job?.status === "error" || job?.status === "cancelled" ? (
                  <button
                    type="button"
                    className="col-span-2 h-11 rounded-md bg-lime text-sm font-medium text-lime-ink"
                    onClick={() => {
                      writeSavedCapture(null);
                      writeUploadLock(null);
                      stop.current = true;
                      importing.current = false;
                      setResuming(false);
                      setJob(null);
                      setProgress(0);
                      setNotice("");
                      setStep(2);
                    }}
                  >
                    Try again
                  </button>
                ) : (
                  <button type="button" className="col-span-2 h-11 rounded-md border border-border text-sm" onClick={() => void cancelJob()}>
                    Cancel
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}

function ConnectionNote({ health, error, testing }: { health: WorkerHealth | null; error: string; testing: boolean }) {
  if (testing && !health && !error) return <p className="text-xs text-muted">Checking the worker…</p>;
  if (health?.cuda) {
    return (
      <p className="flex items-start gap-2 text-sm text-fg">
        <span className="mt-1 size-2 shrink-0 rounded-full bg-lime" />
        <span>
          Connected · {health.gpu || "GPU"} · {vramText(health.vramGB)} GB
          {health.busy ? <span className="mt-0.5 block text-xs text-muted">busy with another scene</span> : null}
        </span>
      </p>
    );
  }
  if (error) return <p className="text-xs text-red-200">{error}</p>;
  return <p className="text-xs text-red-200">{OFFLINE_WORKER}</p>;
}
