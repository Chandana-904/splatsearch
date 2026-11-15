import { i as __toESM } from "../_runtime.mjs";
import { C as resolveExampleId, _ as preloadLivingRoom, d as exampleFromAppUrl, i as EXAMPLES, r as CONFIG, v as preloadSemantic, y as readWorkerSettings } from "./semanticScenes-BIwrZcDJ.mjs";
import { q as require_react, x as require_jsx_runtime, y as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { E as Bookmark, S as Crosshair, T as Box, _ as Info, a as Trash2, b as Ellipsis, c as Search, d as Pause, f as Orbit, h as Layers, l as Radio, m as Mic, n as Video, r as Upload, s as Square, t as X, u as Play, v as Eye, w as Camera, x as Download, y as EyeOff } from "../_libs/lucide-react.mjs";
import { n as Route } from "./router-CB1IO7lq.mjs";
import { A as watchJob, C as runtime, D as sceneFromPly, E as sceneFromManifest, M as writeStoredFiles, N as writeUploadLock, O as submitCaptureJob, S as resolveArtifact, T as saveUserScene, _ as objectNames, a as ThemeToggle, b as poseBridge, c as attachUserHq, d as fetchArtifact, f as freshUploadLock, g as normalizeSceneJson, h as mountUserBuffers, i as SESSION_GONE, j as writeSavedCapture, k as useStudio, l as cancelWorkerJob, m as listWorkerJobs, n as NO_GPU_WORKER, o as Viewport, p as isolatedPly, r as OFFLINE_WORKER, s as adoptableJob, t as MissingJobError, u as downloadText, v as parseSplat, w as sameWorkerUrl, x as readSavedCapture, y as pingWorker } from "./ThemeToggle--klbRdhl.mjs";
import { t as clsx } from "../_libs/clsx.mjs";
import { n as Line, r as ResponsiveContainer, t as LineChart } from "../_libs/recharts+[...].mjs";
import { t as twMerge } from "../_libs/tailwind-merge.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/app-Bw9kmwVd.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function cn(...inputs) {
	return twMerge(clsx(inputs));
}
var FRIENDLY = [
	"Upload",
	"Cameras",
	"Training",
	"Labelling objects",
	"Packing"
];
var ACCEPT = "video/mp4,video/quicktime,video/webm,video/*,.zip,image/jpeg,image/png,image/heic,image/heif,.jpg,.jpeg,.png,.heic,.zip";
function vramText(value) {
	if (typeof value !== "number" || !Number.isFinite(value)) return "?";
	return Number.isInteger(value) ? String(value) : value.toFixed(1);
}
function stageIndex(job) {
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
function etaText(seconds) {
	if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds < 0) return "";
	if (seconds < 90) return `${Math.max(1, Math.round(seconds))}s left`;
	const minutes = Math.round(seconds / 60);
	if (minutes < 90) return `about ${minutes} min left`;
	return `about ${(minutes / 60).toFixed(1)} h left`;
}
function sceneKey(jobId) {
	return `user-${jobId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 28) || "scene"}`;
}
async function waitForScene(id) {
	const start = performance.now();
	while (performance.now() - start < 3e4) {
		if (useStudio.getState().sceneId === id || runtime.scene?.id === id) return true;
		await new Promise((resolve) => setTimeout(resolve, 150));
	}
	return false;
}
function AddSceneSheet({ onClose, onAdded }) {
	const saveWorker = useStudio((s) => s.saveWorker);
	const stored = readWorkerSettings();
	const savedJob = readSavedCapture();
	const currentUrl = stored.url.trim() || savedJob?.workerUrl || "";
	const resumeNow = Boolean(savedJob && currentUrl && sameWorkerUrl(savedJob.workerUrl, currentUrl));
	const [step, setStep] = (0, import_react.useState)(resumeNow ? 3 : 1);
	const [url, setUrl] = (0, import_react.useState)(resumeNow ? savedJob.workerUrl : stored.url);
	const [token, setToken] = (0, import_react.useState)(stored.token);
	const [more, setMore] = (0, import_react.useState)(Boolean(stored.token));
	const [health, setHealth] = (0, import_react.useState)(null);
	const [connError, setConnError] = (0, import_react.useState)("");
	const [testing, setTesting] = (0, import_react.useState)(true);
	const [files, setFiles] = (0, import_react.useState)([]);
	const [name, setName] = (0, import_react.useState)(savedJob?.sceneName || savedJob?.name || "My scene");
	const [objects, setObjects] = (0, import_react.useState)(savedJob?.objects || "");
	const [quality, setQuality] = (0, import_react.useState)(savedJob?.quality === "fast" ? "fast" : "standard");
	const [uploadPct, setUploadPct] = (0, import_react.useState)(0);
	const [uploading, setUploading] = (0, import_react.useState)(false);
	const [sendError, setSendError] = (0, import_react.useState)("");
	const [job, setJob] = (0, import_react.useState)(null);
	const [progress, setProgress] = (0, import_react.useState)(0);
	const [offline, setOffline] = (0, import_react.useState)(false);
	const [detail, setDetail] = (0, import_react.useState)("");
	const [notice, setNotice] = (0, import_react.useState)(!resumeNow && savedJob ? SESSION_GONE : "");
	const [resuming, setResuming] = (0, import_react.useState)(resumeNow);
	const stop = (0, import_react.useRef)(false);
	const importing = (0, import_react.useRef)(false);
	const uploadAbort = (0, import_react.useRef)(null);
	const fileRef = (0, import_react.useRef)(null);
	const ready = Boolean(health?.ok && health.cuda);
	const remember = (workerUrl, jobId, sceneName, named, pace) => {
		writeSavedCapture({
			workerUrl: workerUrl.trim(),
			jobId,
			name: sceneName,
			sceneName,
			objects: named,
			quality: pace
		});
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
			const result = await pingWorker(nextUrl, nextToken || void 0);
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
	(0, import_react.useEffect)(() => {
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
			if (lock) listWorkerJobs(current, settings.token || void 0).then((jobs) => {
				if (stop.current) return;
				const found = adoptableJob(jobs);
				if (!found) return;
				remember(current, found.id, lock.sceneName || "My scene", lock.objects || "", lock.quality === "fast" ? "fast" : "standard");
				setName(lock.sceneName || "My scene");
				setObjects(lock.objects || "");
				setQuality(lock.quality === "fast" ? "fast" : "standard");
				setResuming(true);
				setNotice("");
				setStep(3);
			}).catch(() => {});
		}
		test(resumeNow && saved ? saved.workerUrl : settings.url, settings.token);
		return () => {
			stop.current = true;
			uploadAbort.current?.abort();
		};
	}, []);
	(0, import_react.useEffect)(() => {
		if (step !== 3) return;
		const pending = readSavedCapture();
		if (!pending) return;
		stop.current = false;
		let max = 0;
		watchJob(pending.workerUrl, pending.jobId, (snap) => {
			if (typeof snap.progress === "number" || snap.status === "done") {
				max = Math.max(max, snap.status === "done" ? 1 : snap.progress || 0);
				setProgress(max);
			}
			setJob(snap);
			if (snap.stageDetail) setDetail(snap.stageDetail);
			if (snap.status === "done" && !importing.current) {
				importing.current = true;
				finish(pending.workerUrl, pending.jobId, snap);
			}
		}, {
			token: token || void 0,
			stop: () => stop.current,
			onOffline: setOffline
		}).catch((error) => {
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
				error: error instanceof Error ? error.message : "Processing failed."
			});
		});
		return () => {
			stop.current = true;
		};
	}, [step]);
	const finish = async (workerUrl, jobId, snap) => {
		if (stop.current) return;
		stop.current = true;
		try {
			if (!snap.labelsJsonUrl || !snap.appSplatUrl || !snap.appLabelsUrl) throw new Error(snap.error || "Worker finished without a scene.");
			setDetail("Downloading the scene…");
			const tokenValue = token || void 0;
			const [jsonBuf, appBuf, labelBuf] = await Promise.all([
				fetchArtifact(resolveArtifact(workerUrl, snap.labelsJsonUrl), tokenValue),
				fetchArtifact(resolveArtifact(workerUrl, snap.appSplatUrl), tokenValue),
				fetchArtifact(resolveArtifact(workerUrl, snap.appLabelsUrl), tokenValue)
			]);
			const jsonText = new TextDecoder().decode(jsonBuf);
			const display = name.trim() || snap.scene?.name || "My scene";
			const id = sceneKey(jobId);
			const normalized = normalizeSceneJson(JSON.parse(jsonText), id, display);
			const names = objectNames(normalized);
			const labelsJson = JSON.stringify(normalized);
			const gaussians = Math.floor(appBuf.byteLength / 32);
			if (gaussians < 1 || labelBuf.byteLength < gaussians) throw new Error(`Label file has ${labelBuf.byteLength} bytes for ${gaussians} Gaussians.`);
			await saveUserScene({
				id,
				name: display,
				createdAt: Date.now(),
				objects: names
			}, {
				labelsJson,
				appSplat: appBuf,
				appLabels: labelBuf,
				hqSplat: null,
				hqLabels: null
			});
			mountUserBuffers(id, display, labelsJson, appBuf, labelBuf);
			await useStudio.getState().refreshUserScenes();
			useStudio.getState().loadExample(id);
			if (!await waitForScene(id)) throw new Error("The scene downloaded but could not be shown.");
			if (snap.artifactUrl && snap.labelsUrl) try {
				setDetail("Loading the sharp version…");
				const [hqBuf, hqLabels] = await Promise.all([fetchArtifact(resolveArtifact(workerUrl, snap.artifactUrl), tokenValue), fetchArtifact(resolveArtifact(workerUrl, snap.labelsUrl), tokenValue)]);
				const hqCount = Math.floor(hqBuf.byteLength / 32);
				if (hqCount > gaussians && hqLabels.byteLength >= hqCount) {
					await writeStoredFiles(id, {
						labelsJson,
						appSplat: appBuf,
						appLabels: labelBuf,
						hqSplat: hqBuf,
						hqLabels
					});
					attachUserHq(id, hqBuf, hqLabels);
					useStudio.getState().armUserHq(id);
				}
			} catch {}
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
				error: error instanceof Error ? error.message : "Could not add the scene."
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
		if (!await test()) {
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
		if (lock) try {
			const found = adoptableJob(await listWorkerJobs(url, token || void 0));
			if (found) {
				const sceneName = lock.sceneName || name.trim() || "My scene";
				remember(url, found.id, sceneName, lock.objects || objects.trim(), lock.quality === "fast" ? "fast" : "standard");
				setResuming(true);
				setStep(3);
				return;
			}
		} catch {
			setSendError("A job may already be running on this worker. Open Add my scene again in a moment — the video will not be uploaded twice.");
			return;
		}
		const ctrl = new AbortController();
		uploadAbort.current = ctrl;
		setUploading(true);
		setUploadPct(0);
		const sceneName = name.trim() || "My scene";
		const named = objects.trim();
		writeUploadLock({
			workerUrl: url.trim(),
			at: Date.now(),
			sceneName,
			objects: named,
			quality
		});
		try {
			const { jobId } = await submitCaptureJob({
				url,
				token: token || void 0,
				name: sceneName,
				objects: named,
				quality,
				files,
				signal: ctrl.signal,
				onProgress: ({ loaded, total }) => setUploadPct(total > 0 ? Math.min(100, Math.round(loaded / total * 100)) : 0)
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
			await cancelWorkerJob(pending.workerUrl, pending.jobId, token || void 0);
		} catch (error) {
			setSendError(error instanceof Error ? error.message : "Could not cancel.");
			return;
		}
		setJob((prev) => ({
			status: "cancelled",
			error: prev?.error || "Cancelled.",
			stage: prev?.stage,
			progress: prev?.progress
		}));
	};
	const index = stageIndex(job);
	const sheetState = job?.status === "error" ? "error" : uploading ? "uploading" : step === 3 ? "progress" : ready ? "connected" : "offline";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "fixed inset-0 z-[60] flex items-end justify-center p-3 sm:items-center",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
			type: "button",
			className: "absolute inset-0 bg-black/55",
			"aria-label": "Close add scene",
			onClick: onClose
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
			role: "dialog",
			"aria-label": "Add my scene",
			"data-sheet-state": sheetState,
			"data-resuming": resuming && step === 3 ? "true" : "false",
			className: "studio-glass relative flex max-h-[min(100dvh-1.5rem,40rem)] w-full max-w-md flex-col overflow-hidden rounded-2xl",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex h-12 shrink-0 items-center justify-between px-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm font-medium",
						children: "Add my scene"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "grid size-10 place-items-center text-muted hover:text-fg",
						"aria-label": "Close",
						onClick: onClose,
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-5" })
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex gap-1 px-4 pb-2 text-[11px]",
					children: [
						"Connect",
						"Upload",
						"Progress"
					].map((label, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: cn("rounded-full px-2 py-1", step === i + 1 ? "bg-lime text-lime-ink" : "text-muted"),
						children: [
							i + 1,
							" ",
							label
						]
					}, label))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 pb-4",
					children: [
						step === 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "block text-xs text-muted",
								children: ["Worker URL", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									value: url,
									onChange: (e) => setUrl(e.target.value),
									placeholder: "https://….trycloudflare.com",
									"aria-label": "Worker URL",
									className: "mt-1 h-11 w-full rounded-md border border-border bg-black/30 px-3 text-sm text-fg outline-none"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-muted",
								children: "The URL changes every time the notebook restarts."
							}),
							notice && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-red-200",
								children: notice
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
								href: "/SplatSearch_GPU_Worker.ipynb",
								download: true,
								className: "text-sm text-lime underline-offset-2 hover:underline",
								children: "Get the Colab notebook"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "text-left text-xs text-muted",
								"aria-expanded": more,
								onClick: () => setMore((v) => !v),
								children: more ? "Less" : "More"
							}),
							more && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "block text-xs text-muted",
								children: ["Token (optional)", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									value: token,
									onChange: (e) => setToken(e.target.value),
									type: "password",
									"aria-label": "Token (optional)",
									autoComplete: "off",
									className: "mt-1 h-11 w-full rounded-md border border-border bg-black/30 px-3 text-sm text-fg outline-none"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConnectionNote, {
								health,
								error: connError,
								testing
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "h-11 rounded-md border border-border text-sm",
								disabled: testing,
								onClick: () => void test(),
								children: testing ? "Testing…" : "Test connection"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "h-11 rounded-md bg-lime text-sm font-medium text-lime-ink disabled:opacity-40",
								disabled: !ready || testing,
								onClick: () => setStep(2),
								children: "Continue"
							})
						] }),
						step === 2 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConnectionNote, {
								health,
								error: connError,
								testing
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => fileRef.current?.click(),
								onDragOver: (e) => e.preventDefault(),
								onDrop: (e) => {
									e.preventDefault();
									const picked = [...e.dataTransfer.files];
									if (picked.length) setFiles(picked);
								},
								className: "rounded-xl border border-dashed border-white/20 px-3 py-6 text-center text-sm",
								children: ["Drop a video, a zip, or photos", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "mt-1 block text-xs text-muted",
									children: "Best: a 20–90 s video, walking slowly around the scene."
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								ref: fileRef,
								id: "add-scene-files",
								type: "file",
								accept: ACCEPT,
								multiple: true,
								className: "hidden",
								onChange: (e) => {
									const picked = [...e.target.files ?? []];
									if (picked.length) setFiles(picked);
									e.target.value = "";
								}
							}),
							files.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "truncate text-xs text-muted",
								children: [
									files.length === 1 ? files[0].name : `${files.length} files`,
									" · ",
									(files.reduce((sum, file) => sum + file.size, 0) / 1048576).toFixed(1),
									" MB"
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "block text-xs text-muted",
								children: ["Scene name", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									value: name,
									onChange: (e) => setName(e.target.value),
									"aria-label": "Scene name",
									className: "mt-1 h-11 w-full rounded-md border border-border bg-black/30 px-3 text-sm text-fg outline-none"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "block text-xs text-muted",
								children: ["Objects to find (optional, comma separated)", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									value: objects,
									onChange: (e) => setObjects(e.target.value),
									placeholder: "sofa, lamp, plant",
									"aria-label": "Objects to find",
									className: "mt-1 h-11 w-full rounded-md border border-border bg-black/30 px-3 text-sm text-fg outline-none"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setQuality("standard"),
									className: cn("rounded-md border px-2 py-2 text-left text-xs", quality === "standard" ? "border-lime text-fg" : "border-border text-muted"),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "block font-medium",
										children: "Standard"
									}), "about 25–40 min"]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setQuality("fast"),
									className: cn("rounded-md border px-2 py-2 text-left text-xs", quality === "fast" ? "border-lime text-fg" : "border-border text-muted"),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "block font-medium",
										children: "Fast"
									}), "about 15–20 min"]
								})]
							}),
							uploading && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "h-1.5 overflow-hidden rounded-full bg-white/10",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "h-full bg-lime",
									style: { width: `${uploadPct}%` }
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "mt-1 text-xs text-muted",
								children: [
									"Uploading ",
									uploadPct,
									"%"
								]
							})] }),
							sendError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-red-300",
								children: sendError
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									className: "h-11 rounded-md border border-border text-sm",
									onClick: () => uploading ? void cancelJob() : setStep(1),
									children: uploading ? "Cancel" : "Back"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									className: "h-11 rounded-md bg-lime text-sm font-medium text-lime-ink disabled:opacity-40",
									disabled: !ready || !files.length || uploading || testing,
									onClick: () => void send(),
									children: uploading ? `Uploading ${uploadPct}%` : "Upload"
								})]
							})
						] }),
						step === 3 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
							resuming && job?.status !== "error" && job?.status !== "cancelled" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-fg",
								children: "Resuming the job already running. The video is not uploaded again."
							}),
							offline && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "rounded-md bg-white/5 px-3 py-2 text-xs text-red-200",
								children: "GPU worker offline: start the Colab notebook (Runtime → Run all) and paste its Worker URL here."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ol", {
								className: "flex flex-col gap-1",
								children: FRIENDLY.map((label, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
									className: cn("flex items-center gap-2 text-sm", i < index ? "text-lime" : i === index ? "text-fg" : "text-muted"),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: cn("grid size-5 place-items-center rounded-full text-[10px]", i <= index ? "bg-lime text-lime-ink" : "bg-white/10"),
										children: i + 1
									}), label]
								}, label))
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "h-1.5 overflow-hidden rounded-full bg-white/10",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "h-full bg-lime transition-[width]",
									style: { width: `${Math.round(progress * 100)}%` }
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs text-muted",
								children: [Math.round(progress * 100), "%"]
							}),
							detail && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-fg",
								children: detail
							}),
							job?.status === "queued" && typeof job.queuePosition === "number" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs text-muted",
								children: [
									"Queued · ",
									job.queuePosition,
									" ahead"
								]
							}),
							etaText(job?.etaSeconds) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-muted",
								children: etaText(job?.etaSeconds)
							}),
							job?.status === "error" && job.error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-red-200",
								children: job.error
							}),
							job?.status === "cancelled" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-red-200",
								children: job.error || "This job was cancelled."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-2 gap-2",
								children: job?.status === "error" || job?.status === "cancelled" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									className: "col-span-2 h-11 rounded-md bg-lime text-sm font-medium text-lime-ink",
									onClick: () => {
										writeSavedCapture(null);
										writeUploadLock(null);
										stop.current = true;
										importing.current = false;
										setResuming(false);
										setJob(null);
										setProgress(0);
										setNotice("");
										setStep(2);
									},
									children: "Try again"
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									className: "col-span-2 h-11 rounded-md border border-border text-sm",
									onClick: () => void cancelJob(),
									children: "Cancel"
								})
							})
						] })
					]
				})
			]
		})]
	});
}
function ConnectionNote({ health, error, testing }) {
	if (testing && !health && !error) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: "text-xs text-muted",
		children: "Checking the worker…"
	});
	if (health?.cuda) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
		className: "flex items-start gap-2 text-sm text-fg",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "mt-1 size-2 shrink-0 rounded-full bg-lime" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
			"Connected · ",
			health.gpu || "GPU",
			" · ",
			vramText(health.vramGB),
			" GB",
			health.busy ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "mt-0.5 block text-xs text-muted",
				children: "busy with another scene"
			}) : null
		] })]
	});
	if (error) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: "text-xs text-red-200",
		children: error
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: "text-xs text-red-200",
		children: OFFLINE_WORKER
	});
}
var MODES = [
	{
		id: "rgb",
		label: "RGB"
	},
	{
		id: "depth",
		label: "Depth"
	},
	{
		id: "opacity",
		label: "Opacity"
	},
	{
		id: "relevancy",
		label: "Heat"
	},
	{
		id: "segmentation",
		label: "Segments"
	},
	{
		id: "split",
		label: "Split"
	}
];
var FIELDS = [
	{
		id: "studio",
		label: "Studio",
		dim: `${CONFIG.studioLatent}-D`
	},
	{
		id: "two-stage",
		label: "Live 2-stage",
		dim: `${CONFIG.liveLatent}-D`
	},
	{
		id: "one-stage",
		label: "Live 1-stage",
		dim: `${CONFIG.liveLatent}-D`
	}
];
function App({ autoExample = null }) {
	const boot = useStudio((s) => s.boot);
	const loadingScene = useStudio((s) => s.loadingScene);
	const palette = useStudio((s) => s.palette);
	const about = useStudio((s) => s.about);
	const [mounted, setMounted] = (0, import_react.useState)(false);
	const [drag, setDrag] = (0, import_react.useState)(false);
	const [menuOpen, setMenuOpen] = (0, import_react.useState)(false);
	const [addOpen, setAddOpen] = (0, import_react.useState)(false);
	const [toast, setToast] = (0, import_react.useState)("");
	const menuRef = (0, import_react.useRef)(false);
	const addRef = (0, import_react.useRef)(false);
	menuRef.current = menuOpen;
	addRef.current = addOpen;
	(0, import_react.useEffect)(() => {
		boot();
		setMounted(true);
	}, [boot]);
	(0, import_react.useEffect)(() => {
		if (readSavedCapture()) setAddOpen(true);
	}, []);
	(0, import_react.useEffect)(() => {
		if (!toast) return;
		const timer = window.setTimeout(() => setToast(""), 7e3);
		return () => window.clearTimeout(timer);
	}, [toast]);
	(0, import_react.useEffect)(() => {
		const onKey = (e) => {
			if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
				e.preventDefault();
				useStudio.getState().setPalette(true);
			}
			if (e.key === "Escape") {
				if (e.target?.getAttribute?.("aria-label") === "Language query") return;
				const studio = useStudio.getState();
				if (studio.fly) {
					studio.setFly(false);
					return;
				}
				if (studio.palette || studio.about) {
					studio.setPalette(false);
					studio.setAbout(false);
					return;
				}
				if (addRef.current) {
					setAddOpen(false);
					return;
				}
				if (menuRef.current) {
					setMenuOpen(false);
					return;
				}
				if (Boolean(studio.query.trim() || studio.hits.length)) studio.clearQuery();
			}
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: cn("studio relative h-dvh overflow-hidden text-fg", drag && "ring-2 ring-lime ring-inset"),
		onDragOver: (e) => {
			e.preventDefault();
			setDrag(true);
		},
		onDragLeave: () => setDrag(false),
		onDrop: (e) => {
			e.preventDefault();
			setDrag(false);
			ingest(e.dataTransfer.files);
		},
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "absolute inset-0",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Viewport, {})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchStack, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SceneStrip, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				className: "studio-glass absolute top-3 right-3 z-50 grid size-10 place-items-center rounded-full",
				"aria-label": "Menu",
				"aria-expanded": menuOpen,
				onClick: () => setMenuOpen((open) => !open),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ellipsis, { className: "size-5" })
			}),
			menuOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StudioMenu, {
				mounted,
				onClose: () => setMenuOpen(false),
				onAddScene: () => {
					setMenuOpen(false);
					setAddOpen(true);
				}
			}),
			addOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AddSceneSheet, {
				onClose: () => setAddOpen(false),
				onAdded: (message) => {
					setToast(message);
					setAddOpen(false);
				}
			}),
			toast && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "studio-glass pointer-events-none absolute top-16 left-1/2 z-50 max-w-[min(28rem,calc(100%-2rem))] -translate-x-1/2 truncate rounded-full px-4 py-2 text-sm",
				children: toast
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadBar, { expectFile: Boolean(autoExample) || Boolean(loadingScene) }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(HdBadge, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FlyHint, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				id: "import-proxy",
				type: "file",
				accept: "image/*,.ply,.splat,.json",
				multiple: true,
				className: "hidden",
				onChange: (e) => {
					ingest(e.target.files);
					e.target.value = "";
				}
			}),
			about && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(About, {}),
			palette && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Palette, {})
		]
	});
}
var SCENE_PICKS = [
	{
		id: "living-room-semantic",
		label: "Living room",
		thumb: "/examples/living-room/thumb.jpg"
	},
	{
		id: "lego-kitchen-semantic",
		label: "Bulldozer",
		thumb: "/examples/lego-kitchen/thumb.jpg"
	},
	{
		id: "kitchen-counter-semantic",
		label: "Counter",
		thumb: "/examples/kitchen-counter/thumb.jpg"
	},
	{
		id: "bonsai-room-semantic",
		label: "Bonsai",
		thumb: "/examples/bonsai-room/thumb.jpg"
	},
	{
		id: "desk-semantic",
		label: "My Desk",
		thumb: "/examples/desk/thumb.jpg"
	}
];
function SearchStack() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "pointer-events-none absolute inset-x-0 top-0 z-40 px-14 pt-3",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mx-auto flex w-full max-w-xl flex-col items-center",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchDock, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResultPill, {})]
		})
	});
}
function ResultPill() {
	const hits = useStudio((s) => s.hits);
	const query = useStudio((s) => s.query);
	const explanation = useStudio((s) => s.explanation);
	const reverse = useStudio((s) => s.reverse);
	const [open, setOpen] = (0, import_react.useState)(false);
	const selected = runtime.selected;
	(0, import_react.useEffect)(() => {
		setOpen(false);
	}, [query]);
	if (!hits.length) {
		if (!query.trim() && !reverse?.length) return null;
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "pointer-events-auto mt-2 flex max-w-full flex-col items-center gap-1",
			children: [query.trim() && explanation && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "studio-glass max-w-md truncate rounded-full px-3 py-1 text-xs text-muted",
				children: explanation
			}), reverse && reverse.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "studio-glass rounded-full px-3 py-1 text-xs text-muted",
				children: ["Looks like ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-fg",
					children: reverse[0].label
				})]
			})]
		});
	}
	const top = hits.find((hit) => hit.instanceId === selected) ?? hits[0];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "pointer-events-auto relative mt-2",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "studio-glass flex items-center rounded-full text-sm shadow-[0_0_24px_rgba(215,240,122,0.16)]",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				className: "flex h-9 items-center gap-1.5 px-3",
				"aria-expanded": open,
				onClick: () => setOpen((v) => !v),
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-medium",
						children: top.label
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-muted",
						children: "·"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "tabular text-muted",
						children: [top.count.toLocaleString(), " splats"]
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				className: "grid size-9 place-items-center rounded-full text-muted hover:text-fg",
				"aria-label": "Clear search",
				onClick: () => {
					setOpen(false);
					useStudio.getState().clearQuery();
				},
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-3.5" })
			})]
		}), open && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
			className: "studio-glass absolute top-11 left-1/2 z-50 flex max-h-72 w-[min(20rem,calc(100vw-2rem))] -translate-x-1/2 flex-col gap-1 overflow-y-auto rounded-2xl p-2",
			children: [explanation && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
				className: "px-2 py-1 text-xs text-muted",
				children: explanation
			}), hits.map((hit) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				onClick: () => useStudio.getState().selectHit(hit.instanceId),
				className: cn("flex w-full items-center justify-between rounded-lg px-2 py-2 text-left", hit.instanceId === selected ? "bg-white/10" : "hover:bg-white/5"),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "block text-sm",
					children: hit.label
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "tabular text-xs text-muted",
					children: [hit.count.toLocaleString(), " splats"]
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "tabular text-sm text-lime",
					children: hit.score.toFixed(2)
				})]
			}) }, hit.instanceId))]
		})]
	});
}
function SceneStrip() {
	const name = useStudio((s) => s.sceneName);
	const loaded = useStudio((s) => s.loaded);
	const loadingScene = useStudio((s) => s.loadingScene);
	const sceneId = useStudio((s) => s.sceneId);
	const userScenes = useStudio((s) => s.userScenes);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "pointer-events-none absolute inset-x-0 bottom-3 z-30 flex justify-center px-3",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex max-w-full flex-col items-center gap-1",
			children: [userScenes.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "studio-glass pointer-events-auto flex max-w-[min(100%,36rem)] items-center gap-1 rounded-2xl p-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "shrink-0 px-1 text-[10px] tracking-wide text-muted uppercase",
					children: "My scenes"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex gap-1 overflow-x-auto",
					children: userScenes.map((scene) => {
						const active = sceneId === scene.id || loadingScene === scene.name;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: cn("relative flex w-[4.5rem] flex-col items-center gap-1 rounded-xl p-1", active && "bg-white/10 ring-1 ring-lime"),
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									"aria-label": scene.name,
									"aria-pressed": active,
									onClick: () => void useStudio.getState().loadUserScene(scene.id),
									className: "flex w-full flex-col items-center gap-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "grid h-10 w-full place-items-center rounded-md bg-white/10 text-sm font-medium text-lime",
										children: scene.name.slice(0, 1).toUpperCase()
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "w-full truncate text-center text-[10px] text-muted",
										children: scene.name
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[9px] tracking-wide text-lime uppercase",
									children: "My scene"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									"aria-label": `Delete ${scene.name}`,
									className: "absolute top-0.5 right-0.5 grid size-5 place-items-center rounded-full bg-black/50 text-muted hover:text-fg",
									onClick: () => void useStudio.getState().removeUserScene(scene.id),
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "size-3" })
								})
							]
						}, scene.id);
					})
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "studio-glass pointer-events-auto flex max-w-full gap-1 overflow-x-auto rounded-2xl p-1",
				children: SCENE_PICKS.map((scene) => {
					const meta = EXAMPLES.find((ex) => ex.id === scene.id);
					const active = Boolean(meta && loaded && name === meta.name) || Boolean(meta && loadingScene === meta.name) || scene.id === "living-room-semantic" && Boolean(loadingScene?.startsWith("Living Room"));
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						"aria-label": scene.label,
						"aria-pressed": active,
						onClick: () => useStudio.getState().loadExample(scene.id),
						className: cn("flex w-[4.5rem] shrink-0 flex-col items-center gap-1 rounded-xl p-1", active && "bg-white/10 ring-1 ring-lime"),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
							src: scene.thumb,
							alt: "",
							className: "h-10 w-full rounded-md object-cover"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "w-full truncate text-center text-[10px] text-muted",
							children: scene.label
						})]
					}, scene.id);
				})
			})]
		})
	});
}
function StudioMenu({ mounted, onClose, onAddScene }) {
	const mode = useStudio((s) => s.mode);
	const isolate = useStudio((s) => s.isolate);
	const threshold = useStudio((s) => s.threshold);
	const temperature = useStudio((s) => s.temperature);
	const overlay = useStudio((s) => s.overlay);
	const renderMode = useStudio((s) => s.renderMode);
	const field = useStudio((s) => s.field);
	const disentangle = useStudio((s) => s.disentangle);
	const dimStale = useStudio((s) => s.dimStale);
	const count = useStudio((s) => s.count);
	const fps = useStudio((s) => s.fps);
	const drawn = useStudio((s) => s.drawn);
	const memoryMb = useStudio((s) => s.memoryMb);
	const gpu = useStudio((s) => s.gpu);
	const fresh = useStudio((s) => s.fresh);
	const workerCuda = useStudio((s) => s.workerCuda);
	const workerReachable = useStudio((s) => s.workerReachable);
	const livingHq = useStudio((s) => s.livingHq);
	const loaded = useStudio((s) => s.loaded);
	const sceneName = useStudio((s) => s.sceneName);
	const loadingScene = useStudio((s) => s.loadingScene);
	const showHq = loaded && sceneName === "Living Room (semantic)" || Boolean(loadingScene?.startsWith("Living Room"));
	const workerBar = workerCuda ? "CUDA worker online" : workerReachable ? "Worker reachable · no CUDA" : "CUDA worker offline · browser rasterizer";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "fixed inset-0 z-50",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
			type: "button",
			"aria-label": "Close menu",
			className: "absolute inset-0 bg-black/45",
			onClick: onClose
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
			className: "studio-glass absolute top-3 right-3 bottom-3 flex w-[min(22rem,calc(100%-1.5rem))] flex-col overflow-hidden rounded-2xl",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex h-12 shrink-0 items-center justify-between px-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm font-medium",
					children: "Menu"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					className: "grid size-10 place-items-center text-muted hover:text-fg",
					onClick: onClose,
					"aria-label": "Close menu",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-5" })
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-3 pb-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						className: "flex h-11 items-center gap-2 rounded-md border border-lime/40 px-3 text-sm hover:border-lime",
						onClick: onAddScene,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Video, { className: "size-4 text-lime" }), "Add my scene"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "text-xs text-muted",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "tabular text-fg",
								children: [
									count.toLocaleString(),
									" gaussians · ",
									drawn.toLocaleString(),
									" drawn · ",
									Math.round(fps),
									" fps"
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "mt-1 tabular",
								children: [
									memoryMb.toFixed(1),
									" MB · ",
									dimStale ? `fresh ${(fresh * 100).toFixed(0)}%` : "memory holding"
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								id: "worker-bar",
								className: cn("mt-1", workerCuda && "text-lime"),
								children: workerBar
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 truncate",
								title: gpu,
								children: gpu
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Console, {
						mounted,
						embedded: true
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "studio-glass flex items-center gap-1 rounded-full p-1",
						children: [
							"search",
							"studio",
							"live"
						].map((id) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => useStudio.getState().setMode(id),
							className: cn("h-8 flex-1 rounded-full text-xs font-medium capitalize", mode === id ? "bg-lime text-lime-ink" : "text-muted hover:text-fg"),
							children: id
						}, id))
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						className: "flex h-11 items-center gap-2 rounded-md border border-border px-3 text-sm hover:border-lime",
						onClick: () => document.getElementById("import-proxy")?.click(),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, { className: "size-4 text-lime" }), "Import photos, PLY, SPLAT, JSON"]
					}),
					showHq && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "flex items-start gap-2 rounded-lg border border-border p-3 text-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "checkbox",
							className: "mt-0.5 accent-lime",
							checked: livingHq,
							onChange: (e) => useStudio.getState().setLivingHq(e.target.checked)
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "block font-medium text-fg",
							children: "HQ splat"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-muted",
							children: "780,000 Gaussians. Heavier, desktop GPU."
						})] })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Toggle, {
						on: isolate,
						label: "Hide everything else",
						icon: isolate ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EyeOff, { className: "size-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "size-4" }),
						onClick: () => useStudio.getState().setIsolate(!isolate)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs tracking-[0.14em] text-muted uppercase",
						children: "Display"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-2 grid grid-cols-3 gap-1",
						children: MODES.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => useStudio.getState().setRenderMode(m.id),
							className: cn("h-10 rounded-md text-xs", renderMode === m.id ? "bg-lime text-lime-ink" : "bg-surface-2 text-muted"),
							children: m.label
						}, m.id))
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col gap-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs tracking-[0.14em] text-muted uppercase",
								children: "Advanced"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Slider, {
								label: "Threshold",
								value: threshold,
								min: .15,
								max: .85,
								step: .01,
								display: threshold.toFixed(2),
								onChange: (v) => useStudio.getState().setThreshold(v)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Slider, {
								label: "Temperature",
								value: temperature,
								min: .2,
								max: .9,
								step: .01,
								display: temperature.toFixed(2),
								onChange: (v) => useStudio.getState().setTemperature(v)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Slider, {
								label: "Heat on RGB",
								value: overlay,
								min: 0,
								max: 1,
								step: .01,
								display: overlay.toFixed(2),
								onChange: (v) => useStudio.getState().setOverlay(v)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Toggle, {
								on: disentangle,
								label: "Disentangle RGB / language",
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Layers, { className: "size-4" }),
								onClick: () => useStudio.getState().setDisentangle(!disentangle)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Toggle, {
								on: dimStale,
								label: "Dim stale memory",
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "size-4" }),
								onClick: () => useStudio.getState().setDimStale(!dimStale)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-3 gap-1",
								children: FIELDS.map((f) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => useStudio.getState().setField(f.id),
									className: cn("h-14 rounded-md px-1 text-xs", field === f.id ? "bg-lime text-lime-ink" : "bg-surface-2 text-muted"),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "block font-medium",
										children: f.label
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "tabular block",
										children: f.dim
									})]
								}, f.id))
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CameraSection, {}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs tracking-[0.14em] text-muted uppercase",
						children: "Minimap"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("canvas", {
						id: "menu-minimap",
						className: "mt-2 h-40 w-40 rounded-lg"
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookmarkList, {}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(WorkerSettings, {}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TrainBlock, {}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: "h-11 rounded-md bg-lime text-sm font-medium text-lime-ink",
							onClick: () => useStudio.getState().startStudio(),
							children: "Run studio"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: "h-11 rounded-md border border-border text-sm",
							onClick: () => useStudio.getState().startLive(),
							children: "Live scan"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 gap-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								className: "flex h-11 items-center justify-center gap-2 rounded-md border border-border text-xs",
								onClick: exportJson,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "size-4" }), " Query JSON"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								className: "flex h-11 items-center justify-center gap-2 rounded-md border border-border text-xs",
								onClick: exportPly,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Box, { className: "size-4" }), " Isolate PLY"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								className: "flex h-11 items-center justify-center gap-2 rounded-md border border-border text-xs",
								onClick: exportPng,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "size-4" }), " Snapshot"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								className: "flex h-11 items-center justify-center gap-2 rounded-md border border-border text-xs",
								onClick: () => useStudio.getState().setFly(!useStudio.getState().fly),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Orbit, { className: "size-4" }), " Fly / orbit"]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/",
							className: "text-sm text-muted hover:text-fg",
							children: "Home"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ThemeToggle, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "grid size-10 place-items-center text-muted hover:text-fg",
								onClick: () => useStudio.getState().setAbout(true),
								"aria-label": "About",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Info, { className: "size-4" })
							})]
						})]
					})
				]
			})]
		})]
	});
}
function CameraSection() {
	const [angles, setAngles] = (0, import_react.useState)({
		yaw: .4,
		pitch: .32,
		radius: 3.4,
		fov: 49
	});
	(0, import_react.useEffect)(() => {
		const push = (next) => {
			setAngles((prev) => {
				if (Math.abs(prev.yaw - next.yaw) < .004 && Math.abs(prev.pitch - next.pitch) < .004 && Math.abs(prev.radius - next.radius) < .02 && Math.abs(prev.fov - next.fov) < .4) return prev;
				return next;
			});
		};
		poseBridge.onAngles = push;
		push(poseBridge.getAngles());
		return () => {
			poseBridge.onAngles = null;
			poseBridge.editing = false;
		};
	}, []);
	const hold = () => {
		poseBridge.editing = true;
	};
	const release = () => {
		poseBridge.editing = false;
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-col gap-3",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs tracking-[0.14em] text-muted uppercase",
				children: "Camera"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Slider, {
				label: "Yaw",
				value: Math.max(-180, Math.min(180, angles.yaw * 180 / Math.PI)),
				min: -180,
				max: 180,
				step: 1,
				display: `${Math.round(angles.yaw * 180 / Math.PI)}°`,
				onChange: (deg) => {
					const yaw = deg * Math.PI / 180;
					poseBridge.setYaw(yaw);
					setAngles((prev) => ({
						...prev,
						yaw
					}));
				},
				onPointerDown: hold,
				onPointerUp: release
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Slider, {
				label: "Pitch",
				value: Math.max(-1.15 * 180 / Math.PI, Math.min(225 / Math.PI, angles.pitch * 180 / Math.PI)),
				min: -1.15 * 180 / Math.PI,
				max: 225 / Math.PI,
				step: 1,
				display: `${Math.round(angles.pitch * 180 / Math.PI)}°`,
				onChange: (deg) => {
					const pitch = deg * Math.PI / 180;
					poseBridge.setPitch(pitch);
					setAngles((prev) => ({
						...prev,
						pitch
					}));
				},
				onPointerDown: hold,
				onPointerUp: release
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Slider, {
				label: "Distance",
				value: Math.max(.4, Math.min(14, angles.radius)),
				min: .4,
				max: 14,
				step: .05,
				display: angles.radius.toFixed(2),
				onChange: (radius) => {
					poseBridge.setRadius(radius);
					setAngles((prev) => ({
						...prev,
						radius
					}));
				},
				onPointerDown: hold,
				onPointerUp: release
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Slider, {
				label: "FOV",
				value: Math.max(30, Math.min(90, angles.fov)),
				min: 30,
				max: 90,
				step: 1,
				display: `${Math.round(angles.fov)}°`,
				onChange: (fov) => {
					poseBridge.setFov(fov);
					setAngles((prev) => ({
						...prev,
						fov
					}));
				},
				onPointerDown: hold,
				onPointerUp: release
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				className: "h-10 rounded-md bg-lime text-sm font-medium text-lime-ink",
				onClick: () => {
					const scene = runtime.scene;
					if (!scene) return;
					if (useStudio.getState().fly) useStudio.getState().setFly(false);
					poseBridge.home(scene);
					poseBridge.onAngles?.(poseBridge.getAngles());
				},
				children: "Reset view"
			})
		]
	});
}
function BookmarkList() {
	const bookmarks = useStudio((s) => s.bookmarks);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-xs tracking-[0.14em] text-muted uppercase",
			children: "Bookmarks"
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
			type: "button",
			className: "mt-1 flex h-10 items-center gap-2 text-sm text-muted hover:text-fg",
			onClick: () => useStudio.getState().saveBookmark(),
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bookmark, { className: "size-4" }), "Save camera"]
		}),
		bookmarks.map((b, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
			type: "button",
			className: "block h-9 w-full truncate text-left text-sm",
			onClick: () => useStudio.getState().applyBookmark(i),
			children: b.name
		}, `${b.name}-${i}`))
	] });
}
function TrainBlock() {
	const staged = useStudio((s) => s.staged);
	const workerReachable = useStudio((s) => s.workerReachable);
	const workerCuda = useStudio((s) => s.workerCuda);
	const workerVersion = useStudio((s) => s.workerVersion);
	const cpuPoints = /cpu-points/i.test(workerVersion);
	if (!staged.length) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-md border border-border p-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
			className: "text-xs text-muted",
			children: [
				staged.length,
				" photos staged.",
				" ",
				workerReachable ? workerCuda ? "Train on the CUDA worker, or import a PLY / .splat." : cpuPoints ? "No CUDA on this worker. Train still builds a photo point splat (not a full 3DGS fit)." : "Worker has no CUDA and is not the photo trainer. Import a PLY / .splat." : "CUDA worker offline. Full COLMAP needs the worker. Import a PLY or .splat for a real scene."
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
			type: "button",
			disabled: !workerReachable || !workerCuda && !cpuPoints,
			className: cn("mt-3 h-11 w-full rounded-md text-sm font-medium", workerReachable && (workerCuda || cpuPoints) ? "bg-lime text-lime-ink" : "border border-border text-muted"),
			onClick: () => void useStudio.getState().trainOnWorker(),
			children: "Train on CUDA worker"
		})]
	});
}
function WorkerSettings() {
	const workerUrl = useStudio((s) => s.workerUrl);
	const workerToken = useStudio((s) => s.workerToken);
	const workerCuda = useStudio((s) => s.workerCuda);
	const workerStatus = useStudio((s) => s.workerStatus);
	const [url, setUrl] = (0, import_react.useState)(workerUrl);
	const [token, setToken] = (0, import_react.useState)(workerToken);
	const [testing, setTesting] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => setUrl(workerUrl), [workerUrl]);
	(0, import_react.useEffect)(() => setToken(workerToken), [workerToken]);
	const test = async () => {
		setTesting(true);
		useStudio.getState().saveWorker(url, token);
		try {
			await useStudio.getState().testWorker();
		} finally {
			setTesting(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-md border border-border p-3",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs font-medium tracking-wide text-muted uppercase",
				children: "CUDA worker"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
				className: "mt-2 block text-xs text-muted",
				children: ["Worker URL", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					value: url,
					onChange: (e) => setUrl(e.target.value),
					placeholder: "http://gpu-box:8091",
					"aria-label": "Worker URL",
					className: "mt-1 h-11 w-full rounded-md border border-border bg-bg px-2 text-sm text-fg outline-none"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
				className: "mt-2 block text-xs text-muted",
				children: ["Token", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					value: token,
					onChange: (e) => setToken(e.target.value),
					type: "password",
					placeholder: "Optional bearer token",
					"aria-label": "Worker token",
					autoComplete: "off",
					className: "mt-1 h-11 w-full rounded-md border border-border bg-bg px-2 text-sm text-fg outline-none"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-2 grid grid-cols-2 gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					className: "h-11 rounded-md border border-border text-sm",
					onClick: () => useStudio.getState().saveWorker(url, token),
					children: "Save"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					className: "h-11 rounded-md border border-border text-sm",
					disabled: testing,
					onClick: () => void test(),
					children: testing ? "Testing…" : "Test connection"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				"data-worker-status": true,
				className: cn("mt-2 text-xs", workerCuda ? "text-lime" : "text-muted"),
				children: workerStatus || "CUDA worker offline"
			})
		]
	});
}
function SearchDock() {
	const query = useStudio((s) => s.query);
	const loaded = useStudio((s) => s.loaded);
	const inputRef = (0, import_react.useRef)(null);
	const focused = (0, import_react.useRef)(false);
	const [listening, setListening] = (0, import_react.useState)(false);
	const [filled, setFilled] = (0, import_react.useState)(Boolean(query));
	const rec = (0, import_react.useRef)(null);
	const clear = () => {
		if (inputRef.current) inputRef.current.value = "";
		setFilled(false);
		useStudio.getState().clearQuery();
	};
	const submit = (text) => {
		const full = text;
		if (inputRef.current && inputRef.current.value !== full) inputRef.current.value = full;
		setFilled(Boolean(full.trim()));
		useStudio.getState().search(full);
	};
	(0, import_react.useEffect)(() => {
		const el = inputRef.current;
		if (!el || focused.current) return;
		if (el.value !== query) el.value = query;
		setFilled(Boolean(el.value.trim()));
	}, [query]);
	const mic = () => {
		if (listening) {
			rec.current?.stop();
			setListening(false);
			return;
		}
		const w = window;
		const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
		if (!Ctor) {
			useStudio.setState({ explanation: "Speech recognition isn’t available in this browser." });
			return;
		}
		const engine = new Ctor();
		engine.lang = "en-US";
		engine.interimResults = false;
		engine.onresult = (ev) => {
			const text = ev.results[0]?.[0]?.transcript ?? "";
			if (text) submit(text);
		};
		engine.onend = () => setListening(false);
		engine.onerror = () => setListening(false);
		rec.current = engine;
		setListening(true);
		engine.start();
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "pointer-events-auto w-full max-w-xl",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
			className: "studio-glass flex items-center gap-2 rounded-full px-3 shadow-[0_0_28px_rgba(215,240,122,0.12)]",
			onSubmit: (e) => {
				e.preventDefault();
				submit(inputRef.current?.value ?? "");
			},
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "size-4 shrink-0 text-lime" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					ref: inputRef,
					defaultValue: query,
					onFocus: () => {
						focused.current = true;
					},
					onBlur: () => {
						focused.current = false;
					},
					onKeyDown: (e) => {
						if (e.key === "Escape") {
							e.preventDefault();
							e.stopPropagation();
							clear();
							return;
						}
						if (e.key !== "Enter") return;
						e.preventDefault();
						submit(e.currentTarget.value);
					},
					onInput: (e) => setFilled(Boolean(e.currentTarget.value.trim())),
					placeholder: loaded ? "Search this scene" : "Drop a room, or type to search the example",
					className: "h-12 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted",
					"aria-label": "Language query"
				}),
				filled && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					className: "grid size-11 place-items-center text-muted hover:text-fg",
					onClick: clear,
					"aria-label": "Clear search",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-4" })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					className: cn("grid size-11 place-items-center", listening && "text-lime"),
					onClick: mic,
					"aria-label": "Voice query",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mic, { className: "size-4" })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "submit",
					className: "h-9 shrink-0 rounded-full bg-lime px-4 text-sm font-medium text-lime-ink",
					children: "Search"
				})
			]
		})
	});
}
function HdBadge() {
	const hd = useStudio((s) => s.hd);
	const hdProgress = useStudio((s) => s.hdProgress);
	if (hd !== "loading") return null;
	const pct = Math.max(0, Math.min(100, Math.round(hdProgress * 100)));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "pointer-events-none absolute top-3 left-3 z-30",
		"data-hd": pct,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: "studio-glass rounded-full px-2.5 py-1 text-[11px] font-medium tracking-wide text-lime",
			children: [
				"HD ",
				pct,
				"%"
			]
		})
	});
}
function LoadBar({ expectFile }) {
	const job = useStudio((s) => s.job);
	const loaded = useStudio((s) => s.loaded);
	const count = useStudio((s) => s.count);
	const loadingScene = useStudio((s) => s.loadingScene);
	if (!(job?.kind === "load") && !(expectFile && !loaded)) return null;
	const pct = Math.max(0, Math.min(100, Math.round((job?.progress ?? 0) * 100)));
	const phase = job?.log || "Downloading";
	const bar = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center justify-between gap-3 text-xs",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "min-w-0 truncate text-muted",
				children: [
					loadingScene || "Loading scene",
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "mx-1.5 text-white/30",
						children: "·"
					}),
					phase
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "tabular shrink-0 text-sm text-lime",
				children: [pct, "%"]
			})]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "mt-2 h-1.5 overflow-hidden rounded-full bg-white/10",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "h-full bg-lime shadow-[0_0_12px_rgba(215,240,122,0.55)]",
				style: { width: `${pct}%` }
			})
		}),
		count > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
			className: "tabular mt-1.5 text-right text-[11px] text-muted",
			children: [count.toLocaleString(), " splats"]
		})
	] });
	if (!loaded) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "pointer-events-none absolute inset-0 z-20 flex items-center justify-center p-6",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "studio-glass w-full max-w-md rounded-2xl p-5",
			"data-load-progress": pct,
			"data-splat-count": count,
			children: bar
		})
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "pointer-events-none absolute inset-x-0 top-40 z-30 flex justify-center px-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "studio-glass w-full max-w-md rounded-2xl px-4 py-3",
			"data-load-progress": pct,
			"data-splat-count": count,
			children: bar
		})
	});
}
function FlyHint() {
	if (!useStudio((s) => s.fly)) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: "studio-glass pointer-events-none absolute bottom-16 left-1/2 z-20 -translate-x-1/2 rounded-full px-3 py-1 text-xs text-muted",
		children: "WASD move · mouse look · Q/E down/up · Shift sprint · Esc exits"
	});
}
function Slider({ label, value, min, max, step, display, onChange, onPointerDown, onPointerUp }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
		className: "flex flex-col gap-1",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: "flex justify-between text-xs text-muted",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: label }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "tabular text-fg",
				children: display
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
			className: "h-11 accent-lime",
			type: "range",
			min,
			max,
			step,
			value,
			"aria-label": label,
			onPointerDown,
			onPointerUp,
			onPointerCancel: onPointerUp,
			onChange: (e) => onChange(Number(e.target.value))
		})]
	});
}
function Toggle({ on, label, icon, onClick }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
		type: "button",
		onClick,
		className: "flex h-11 items-center justify-between gap-3 text-left text-sm",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: "flex items-center gap-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-lime",
				children: icon
			}), label]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: cn("relative h-6 w-11 rounded-full", on ? "bg-lime" : "bg-surface-3"),
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: cn("absolute top-0.5 size-5 rounded-full", on ? "left-5 bg-lime-ink" : "left-0.5 bg-fg") })
		})]
	});
}
function Console({ mounted, embedded = false }) {
	const job = useStudio((s) => s.job);
	const samples = useStudio((s) => s.samples);
	const [open, setOpen] = (0, import_react.useState)(true);
	if (!embedded || !job || job.kind === "load") return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-xl border border-white/10 p-3",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between gap-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "min-w-0 truncate text-sm font-medium",
						children: [
							job.kind === "studio" ? "Studio" : job.kind === "live" ? "Live" : "CUDA worker",
							" · ",
							job.stage
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "tabular text-xs text-lime",
						children: [Math.round(job.progress * 100), "%"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "text-xs text-muted",
						onClick: () => setOpen((v) => !v),
						"aria-expanded": open,
						children: open ? "Hide" : "Show"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "grid size-9 place-items-center rounded-full border border-white/10",
						onClick: () => useStudio.getState().pauseJob(),
						"aria-label": job.status === "paused" ? "Resume" : "Pause",
						children: job.status === "paused" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "size-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pause, { className: "size-4" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "grid size-9 place-items-center rounded-full border border-white/10",
						onClick: () => useStudio.getState().cancelJob(),
						"aria-label": "Cancel",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Square, { className: "size-4" })
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-2 h-1 overflow-hidden rounded-full bg-white/10",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "h-full bg-lime shadow-[0_0_12px_rgba(215,240,122,0.6)]",
					style: { width: `${Math.round(job.progress * 100)}%` }
				})
			}),
			open && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-3 grid gap-3 lg:grid-cols-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
					className: "flex flex-col gap-1",
					children: job.stages.map((stage) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "flex justify-between text-xs text-muted",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: stage.done ? "text-fg" : void 0,
							children: stage.name
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "tabular",
							children: [stage.seconds.toFixed(1), "s"]
						})]
					}, stage.name))
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [
						mounted && samples.length > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResponsiveContainer, {
							width: "100%",
							height: 72,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LineChart, {
								data: samples,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Line, {
									type: "monotone",
									dataKey: "revealed",
									stroke: "var(--color-lime)",
									dot: false,
									strokeWidth: 2
								})
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-muted",
							children: job.log
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "tabular mt-1 text-xs",
							children: [
								job.revealed.toLocaleString(),
								" revealed · ",
								job.elapsed.toFixed(1),
								"s"
							]
						})
					]
				})]
			})
		]
	});
}
function Palette() {
	const [q, setQ] = (0, import_react.useState)("");
	const actions = [
		{
			label: "Run studio",
			hint: "Train",
			run: () => useStudio.getState().startStudio()
		},
		{
			label: "Start live scan",
			hint: "Live",
			run: () => useStudio.getState().startLive()
		},
		{
			label: "Hide everything else",
			hint: "View",
			run: () => useStudio.getState().setIsolate(true)
		},
		{
			label: "Fly camera",
			hint: "View",
			run: () => useStudio.getState().setFly(true)
		},
		{
			label: "Orbit camera",
			hint: "View",
			run: () => useStudio.getState().setFly(false)
		},
		{
			label: "About and citations",
			hint: "Help",
			run: () => useStudio.getState().setAbout(true)
		},
		...EXAMPLES.map((ex) => ({
			label: `Load ${ex.name}`,
			hint: "Library",
			run: () => useStudio.getState().loadExample(ex.id)
		}))
	].filter((a) => a.label.toLowerCase().includes(q.toLowerCase()));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-50 flex items-start justify-center bg-bg/80 p-4 pt-24",
		onClick: () => useStudio.getState().setPalette(false),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "studio-glass w-full max-w-lg overflow-hidden rounded-2xl",
			onClick: (e) => e.stopPropagation(),
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2 border-b border-border px-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Crosshair, { className: "size-4 text-lime" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					autoFocus: true,
					value: q,
					onChange: (e) => setQ(e.target.value),
					placeholder: "Actions",
					className: "h-12 min-w-0 flex-1 bg-transparent text-sm outline-none"
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "max-h-80 overflow-y-auto p-2",
				children: actions.map((a) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					className: "flex h-11 w-full items-center justify-between rounded-md px-3 text-left text-sm hover:bg-surface-2",
					onClick: () => {
						a.run();
						useStudio.getState().setPalette(false);
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: a.label }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-xs text-muted",
						children: a.hint
					})]
				}) }, a.label))
			})]
		})
	});
}
function About() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-50 flex items-center justify-center bg-bg/80 p-4",
		onClick: () => useStudio.getState().setAbout(false),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "studio-glass max-h-full w-full max-w-lg overflow-y-auto rounded-2xl p-5",
			onClick: (e) => e.stopPropagation(),
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs tracking-wide text-lime uppercase",
						children: "About"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-xl font-semibold",
						children: "Splat Search"
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "grid size-11 place-items-center",
						onClick: () => useStudio.getState().setAbout(false),
						"aria-label": "Close about",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-5" })
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-3 text-sm text-muted",
					children: "This app implements the methods below as product features — reconstruction, an offline language field, and an online language memory. It is not those papers, and it does not ship their code or datasets."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
					className: "mt-4 flex flex-col gap-3 text-sm",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
							className: "text-lime underline",
							href: "https://repo-sam.inria.fr/fungraph/3d-gaussian-splatting/",
							target: "_blank",
							rel: "noreferrer",
							children: "Kerbl, Kopanas, Leimkühler, Drettakis"
						}), ". 3D Gaussian Splatting for Real-Time Radiance Field Rendering. SIGGRAPH 2023."] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
							className: "text-lime underline",
							href: "https://github.com/minghanqin/LangSplat",
							target: "_blank",
							rel: "noreferrer",
							children: "Qin, Li, Zhou, Wang, Pfister"
						}), ". LangSplat: 3D Language Gaussian Splatting. CVPR 2024."] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
							className: "text-lime underline",
							href: "https://github.com/rpng/online_lang_splatting",
							target: "_blank",
							rel: "noreferrer",
							children: "Katragadda, Wu, Guo, Huang, Huang, Ren"
						}), ". Online Language Splatting. ICCV 2025."] })
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-4 text-sm text-muted",
					children: "The browser engine rasterizes anisotropic 3D Gaussians and scores them with LangSplat relevancy: relevancy is the minimum over canonical phrases (“object”, “thing”, “stuff”, “texture”) of exp(sim(query, feature) − sim(phrase, feature)). Studio keeps a sharp scene codebook. Live can run the 15-D two-stage autoencoder or the blurrier one-stage mixer, and can disentangle RGB from language so color does not collapse. OpenCLIP ViT-B/16 and SAM are the CUDA worker’s towers; this build ships an aligned open-vocab basis so search works without those weights."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-3 text-xs text-muted",
					children: [
						"Encoder ",
						CONFIG.browserEncoder,
						". Worker tower ",
						CONFIG.workerClip,
						". Canonical ",
						CONFIG.canonical.join(", "),
						"."
					]
				})
			]
		})
	});
}
async function ingest(list) {
	if (!list || list.length === 0) return;
	const files = [...list];
	const splat = files.find((f) => f.name.toLowerCase().endsWith(".splat"));
	const ply = files.find((f) => f.name.toLowerCase().endsWith(".ply"));
	const json = files.find((f) => f.name.toLowerCase().endsWith(".json"));
	try {
		if (splat) {
			useStudio.getState().loadScene(parseSplat(await splat.arrayBuffer(), splat.name));
			return;
		}
		if (ply) {
			useStudio.getState().loadScene(sceneFromPly(await ply.arrayBuffer(), ply.name));
			return;
		}
		if (json) {
			const data = JSON.parse(await json.text());
			useStudio.getState().loadScene(sceneFromManifest(data));
			return;
		}
	} catch (error) {
		useStudio.setState({ explanation: error instanceof Error ? error.message : "Could not read that file." });
		return;
	}
	const images = files.filter((f) => f.type.startsWith("image/"));
	if (images.length) useStudio.getState().stagePhotos(images);
}
function exportJson() {
	const state = useStudio.getState();
	const payload = {
		version: "1.0",
		scene: runtime.scene?.name ?? "",
		query: state.query,
		field: state.field,
		threshold: state.threshold,
		temperature: state.temperature,
		hits: state.hits.map((h) => ({
			label: h.label,
			score: h.score,
			centroid: h.centroid,
			aabbMin: h.aabbMin,
			aabbMax: h.aabbMax,
			count: h.count
		}))
	};
	downloadText("splat-search-query.json", JSON.stringify(payload, null, 2), "application/json");
}
function exportPly() {
	const scene = runtime.scene;
	if (!scene) return;
	downloadText("isolated.ply", isolatedPly(scene), "application/octet-stream");
}
function exportPng() {
	const canvas = document.querySelector("canvas");
	if (!canvas) return;
	const a = document.createElement("a");
	a.href = canvas.toDataURL("image/png");
	a.download = "splat-search.png";
	a.click();
}
function preloadExample(id) {
	if (id === "living-room-semantic") preloadLivingRoom(false);
	else preloadSemantic(id);
}
var bootExample = exampleFromAppUrl();
if (bootExample) preloadExample(bootExample);
var kickedId = null;
function StudioRoute() {
	const { scene, example } = Route.useSearch();
	const id = resolveExampleId(example) ?? resolveExampleId(scene) ?? "living-room-semantic";
	if (typeof window !== "undefined") {
		preloadExample(id);
		if (kickedId !== id) {
			kickedId = id;
			queueMicrotask(() => useStudio.getState().loadExample(id));
		}
	}
	(0, import_react.useEffect)(() => {
		useStudio.getState().loadExample(id);
	}, [id]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(App, { autoExample: id });
}
//#endregion
export { StudioRoute as component };
