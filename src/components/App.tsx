import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Bookmark,
  Box,
  Camera,
  Cpu,
  Crosshair,
  Download,
  Eye,
  EyeOff,
  ImagePlus,
  Info,
  Layers,
  Link2,
  Mic,
  MoreHorizontal,
  Orbit,
  Pause,
  Play,
  Radio,
  Search,
  Square,
  Trash2,
  Upload,
  Video,
  X,
} from "lucide-react";
import { Line, LineChart, ResponsiveContainer } from "recharts";
import { Viewport } from "@/components/Viewport";
import { AddSceneSheet } from "@/components/AddSceneSheet";
import { ThemeToggle } from "@/components/ThemeToggle";
import { cn } from "@/lib/cn";
import { CONFIG } from "@/splat/config";
import { downloadText, isolatedPly, parseSplat, sceneFromManifest, sceneFromPly } from "@/splat/io";
import type { FieldMode } from "@/splat/basis";
import type { RenderMode } from "@/splat/runtime";
import { runtime } from "@/splat/runtime";
import { EXAMPLES, poseBridge, useStudio } from "@/splat/store";
import { readSavedCapture } from "@/splat/workerClient";

const MODES: { id: RenderMode; label: string }[] = [
  { id: "rgb", label: "RGB" },
  { id: "depth", label: "Depth" },
  { id: "opacity", label: "Opacity" },
  { id: "relevancy", label: "Heat" },
  { id: "segmentation", label: "Segments" },
  { id: "split", label: "Split" },
];

const FIELDS: { id: FieldMode; label: string; dim: string }[] = [
  { id: "studio", label: "Studio", dim: `${CONFIG.studioLatent}-D` },
  { id: "two-stage", label: "Live 2-stage", dim: `${CONFIG.liveLatent}-D` },
  { id: "one-stage", label: "Live 1-stage", dim: `${CONFIG.liveLatent}-D` },
];

export function App({ autoExample = null }: { autoExample?: string | null }) {
  const boot = useStudio((s) => s.boot);
  const loadingScene = useStudio((s) => s.loadingScene);
  const palette = useStudio((s) => s.palette);
  const about = useStudio((s) => s.about);
  const [mounted, setMounted] = useState(false);
  const [drag, setDrag] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [toast, setToast] = useState("");
  const menuRef = useRef(false);
  const addRef = useRef(false);
  menuRef.current = menuOpen;
  addRef.current = addOpen;

  useEffect(() => {
    boot();
    setMounted(true);
  }, [boot]);

  useEffect(() => {
    if (readSavedCapture()) setAddOpen(true);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 7000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        useStudio.getState().setPalette(true);
      }
      if (e.key === "Escape") {
        const target = e.target as HTMLElement | null;
        if (target?.getAttribute?.("aria-label") === "Language query") return;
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
        const queryActive = Boolean(studio.query.trim() || studio.hits.length);
        if (queryActive) studio.clearQuery();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div
      className={cn("studio relative h-dvh overflow-hidden text-fg", drag && "ring-2 ring-lime ring-inset")}
      onDragOver={(e) => {
        e.preventDefault();
        setDrag(true);
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDrag(false);
        void ingest(e.dataTransfer.files);
      }}
    >
      <div className="absolute inset-0">
        <Viewport />
      </div>
      <SearchStack />
      <SceneStrip />
      <Link
        to="/"
        aria-label="SplatSearch home"
        className="studio-glass absolute top-3 left-3 z-40 flex h-10 items-center gap-1.5 rounded-full pr-1 pl-1 text-fg lg:pr-3"
      >
        <span className="grid size-8 place-items-center rounded-lg bg-[#2F6FF0] text-sm font-semibold text-white">S</span>
        <span className="hidden text-sm font-semibold tracking-tight lg:inline">SplatSearch</span>
      </Link>
      <button
        type="button"
        className="studio-glass absolute top-3 right-3 z-50 grid size-10 place-items-center rounded-full"
        aria-label="Menu"
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((open) => !open)}
      >
        <MoreHorizontal className="size-5" />
      </button>
      {menuOpen && (
        <StudioMenu
          mounted={mounted}
          onClose={() => setMenuOpen(false)}
          onAddScene={() => {
            setMenuOpen(false);
            setAddOpen(true);
          }}
          onToast={(message) => setToast(message)}
        />
      )}
      {addOpen && <AddSceneSheet onClose={() => setAddOpen(false)} onAdded={(message) => { setToast(message); setAddOpen(false); }} />}
      {toast && (
        <p className="studio-glass pointer-events-none absolute top-16 left-1/2 z-50 max-w-[min(28rem,calc(100%-2rem))] -translate-x-1/2 truncate rounded-full px-4 py-2 text-sm">
          {toast}
        </p>
      )}
      <LoadBar expectFile={Boolean(autoExample) || Boolean(loadingScene)} />
      <HdBadge />
      <FlyHint />
      <input
        id="import-proxy"
        type="file"
        accept="image/*,.ply,.splat,.json"
        multiple
        className="hidden"
        onChange={(e) => {
          void ingest(e.target.files);
          e.target.value = "";
        }}
      />
      {about && <About />}
      {palette && <Palette />}
    </div>
  );
}

const SCENE_PICKS = [
  { id: "living-room-semantic", label: "Living room", thumb: "/examples/living-room/thumb.jpg" },
  { id: "lego-kitchen-semantic", label: "Bulldozer", thumb: "/examples/lego-kitchen/thumb.jpg" },
  { id: "kitchen-counter-semantic", label: "Counter", thumb: "/examples/kitchen-counter/thumb.jpg" },
  { id: "bonsai-room-semantic", label: "Bonsai", thumb: "/examples/bonsai-room/thumb.jpg" },
  { id: "desk-semantic", label: "My Desk", thumb: "/examples/desk/thumb.jpg" },
  { id: "table-semantic", label: "My Table", thumb: "/examples/table/thumb.jpg" },
] as const;

function SearchStack() {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-40 px-14 pt-3 max-[430px]:pr-14 max-[430px]:pl-16">
      <div className="mx-auto flex w-full max-w-xl flex-col items-center">
        <SearchDock />
        <ResultPill />
      </div>
    </div>
  );
}

function ResultPill() {
  const hits = useStudio((s) => s.hits);
  const query = useStudio((s) => s.query);
  const explanation = useStudio((s) => s.explanation);
  const reverse = useStudio((s) => s.reverse);
  const [open, setOpen] = useState(false);
  const selected = runtime.selected;
  useEffect(() => {
    setOpen(false);
  }, [query]);

  if (!hits.length) {
    if (!query.trim() && !reverse?.length) return null;
    return (
      <div className="pointer-events-auto mt-2 flex max-w-full flex-col items-center gap-1">
        {query.trim() && explanation && (
          <p className="studio-glass max-w-md truncate rounded-full px-3 py-1 text-xs text-muted">{explanation}</p>
        )}
        {reverse && reverse.length > 0 && (
          <p className="studio-glass rounded-full px-3 py-1 text-xs text-muted">
            Looks like <span className="text-fg">{reverse[0].label}</span>
          </p>
        )}
      </div>
    );
  }

  const top = hits.find((hit) => hit.instanceId === selected) ?? hits[0];
  return (
    <div className="pointer-events-auto relative mt-2">
      <div className="studio-glass flex items-center rounded-full text-sm shadow-[0_0_24px_rgba(215,240,122,0.16)]">
        <button type="button" className="flex h-9 items-center gap-1.5 px-3" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          <span className="font-medium">{top.label}</span>
          <span className="text-muted">·</span>
          <span className="tabular text-muted">{top.count.toLocaleString()} splats</span>
        </button>
        <button
          type="button"
          className="grid size-9 place-items-center rounded-full text-muted hover:text-fg"
          aria-label="Clear search"
          onClick={() => {
            setOpen(false);
            useStudio.getState().clearQuery();
          }}
        >
          <X className="size-3.5" />
        </button>
      </div>
      {open && (
        <ul className="studio-glass absolute top-11 left-1/2 z-50 flex max-h-72 w-[min(20rem,calc(100vw-2rem))] -translate-x-1/2 flex-col gap-1 overflow-y-auto rounded-2xl p-2">
          {explanation && <li className="px-2 py-1 text-xs text-muted">{explanation}</li>}
          {hits.map((hit) => (
            <li key={hit.instanceId}>
              <button
                type="button"
                onClick={() => useStudio.getState().selectHit(hit.instanceId)}
                className={cn(
                  "flex w-full items-center justify-between rounded-lg px-2 py-2 text-left",
                  hit.instanceId === selected ? "bg-white/10" : "hover:bg-white/5",
                )}
              >
                <span>
                  <span className="block text-sm">{hit.label}</span>
                  <span className="tabular text-xs text-muted">{hit.count.toLocaleString()} splats</span>
                </span>
                <span className="tabular text-sm text-lime">{hit.score.toFixed(2)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function SceneStrip() {
  const name = useStudio((s) => s.sceneName);
  const loaded = useStudio((s) => s.loaded);
  const loadingScene = useStudio((s) => s.loadingScene);
  const sceneId = useStudio((s) => s.sceneId);
  const userScenes = useStudio((s) => s.userScenes);
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-3 z-30 flex justify-center px-3">
      <div className="flex max-w-full flex-col items-center gap-1">
        {userScenes.length > 0 && (
          <div className="studio-glass pointer-events-auto flex max-w-[min(100%,36rem)] items-center gap-1 rounded-2xl p-1">
            <span className="shrink-0 px-1 text-[10px] tracking-wide text-muted uppercase">My scenes</span>
            <div className="flex gap-1 overflow-x-auto">
              {userScenes.map((scene) => {
                const active = sceneId === scene.id || loadingScene === scene.name;
                return (
                  <div key={scene.id} className={cn("relative flex w-[4.5rem] flex-col items-center gap-1 rounded-xl p-1", active && "bg-white/10 ring-1 ring-lime")}>
                    <button type="button" aria-label={scene.name} aria-pressed={active} onClick={() => void useStudio.getState().loadUserScene(scene.id)} className="flex w-full flex-col items-center gap-1">
                      <span className="grid h-10 w-full place-items-center rounded-md bg-white/10 text-sm font-medium text-lime">{scene.name.slice(0, 1).toUpperCase()}</span>
                      <span className="w-full truncate text-center text-[10px] text-muted">{scene.name}</span>
                    </button>
                    <span className="text-[9px] tracking-wide text-lime uppercase">My scene</span>
                    <button
                      type="button"
                      aria-label={`Delete ${scene.name}`}
                      className="absolute top-0.5 right-0.5 grid size-5 place-items-center rounded-full bg-black/50 text-muted hover:text-fg"
                      onClick={() => void useStudio.getState().removeUserScene(scene.id)}
                    >
                      <Trash2 className="size-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
        <div className="studio-glass pointer-events-auto flex max-w-full gap-1 overflow-x-auto rounded-2xl p-1">
          {SCENE_PICKS.map((scene) => {
            const meta = EXAMPLES.find((ex) => ex.id === scene.id);
            const active =
              Boolean(meta && loaded && name === meta.name) ||
              Boolean(meta && loadingScene === meta.name) ||
              (scene.id === "living-room-semantic" && Boolean(loadingScene?.startsWith("Living Room")));
            return (
              <button
                key={scene.id}
                type="button"
                aria-label={scene.label}
                aria-pressed={active}
                onClick={() => useStudio.getState().loadExample(scene.id)}
                className={cn(
                  "flex w-14 shrink-0 flex-col items-center gap-1 rounded-xl p-1 sm:w-[4.5rem]",
                  active && "bg-white/10 ring-1 ring-lime",
                )}
              >
                <img src={scene.thumb} alt="" className="h-10 w-full rounded-md object-cover" />
                <span className="w-full truncate text-center text-[10px] text-muted">{scene.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function StudioMenu({
  mounted,
  onClose,
  onAddScene,
  onToast,
}: {
  mounted: boolean;
  onClose: () => void;
  onAddScene: () => void;
  onToast: (message: string) => void;
}) {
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
  const showHq = (loaded && sceneName === "Living Room (semantic)") || Boolean(loadingScene?.startsWith("Living Room"));
  const workerBar = workerCuda
    ? "CUDA worker online"
    : workerReachable
      ? "Worker reachable · no CUDA"
      : "CUDA worker offline · browser rasterizer";
  return (
    <div className="fixed inset-0 z-50">
      <button type="button" aria-label="Close menu" className="absolute inset-0 bg-black/45" onClick={onClose} />
      <aside className="studio-glass absolute top-3 right-3 bottom-3 flex w-[min(22rem,calc(100%-1.5rem))] flex-col overflow-hidden rounded-2xl">
        <div className="flex h-12 shrink-0 items-center justify-between px-3">
          <p className="text-sm font-medium">Menu</p>
          <button type="button" className="grid size-10 place-items-center text-muted hover:text-fg" onClick={onClose} aria-label="Close menu">
            <X className="size-5" />
          </button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-3 pb-4">
          <Link to="/" onClick={onClose} className="flex h-11 items-center gap-2 rounded-md border border-border px-3 text-sm text-fg hover:border-lime">
            <span className="grid size-5 place-items-center rounded bg-[#2F6FF0] text-[11px] font-semibold leading-none text-white">S</span>
            Home
          </Link>
          <button
            type="button"
            className="flex h-11 items-center gap-2 rounded-md border border-border px-3 text-sm text-fg hover:border-lime"
            onClick={() => {
              const url = window.location.href;
              const done = () => onToast("Link copied");
              const fallback = () => {
                const area = document.createElement("textarea");
                area.value = url;
                area.setAttribute("readonly", "");
                area.style.position = "fixed";
                area.style.left = "-9999px";
                document.body.appendChild(area);
                area.select();
                const ok = document.execCommand("copy");
                area.remove();
                onToast(ok ? "Link copied" : "Could not copy the link");
              };
              if (navigator.clipboard?.writeText) {
                void navigator.clipboard.writeText(url).then(done).catch(fallback);
                return;
              }
              fallback();
            }}
          >
            <Link2 className="size-4 text-lime" />
            Copy link
          </button>
          <button type="button" className="flex h-11 items-center gap-2 rounded-md border border-lime/40 px-3 text-sm hover:border-lime" onClick={onAddScene}>
            <Video className="size-4 text-lime" />
            Add my scene
          </button>
          <div className="text-xs text-muted">
            <p className="tabular text-fg">
              {count.toLocaleString()} gaussians · {drawn.toLocaleString()} drawn · {Math.round(fps)} fps
            </p>
            <p className="mt-1 tabular">
              {memoryMb.toFixed(1)} MB · {dimStale ? `fresh ${(fresh * 100).toFixed(0)}%` : "memory holding"}
            </p>
            <p id="worker-bar" className={cn("mt-1", workerCuda && "text-lime")}>{workerBar}</p>
            <p className="mt-1 truncate" title={gpu}>{gpu}</p>
          </div>
          <Console mounted={mounted} embedded />
          <div className="studio-glass flex items-center gap-1 rounded-full p-1">
            {(["search", "studio", "live"] as const).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => useStudio.getState().setMode(id)}
                className={cn(
                  "h-8 flex-1 rounded-full text-xs font-medium capitalize",
                  mode === id ? "bg-lime text-lime-ink" : "text-muted hover:text-fg",
                )}
              >
                {id}
              </button>
            ))}
          </div>
          <button type="button" className="flex h-11 items-center gap-2 rounded-md border border-border px-3 text-sm hover:border-lime" onClick={() => document.getElementById("import-proxy")?.click()}>
            <Upload className="size-4 text-lime" />
            Import photos, PLY, SPLAT, JSON
          </button>
          {showHq && (
            <label className="flex items-start gap-2 rounded-lg border border-border p-3 text-xs">
              <input
                type="checkbox"
                className="mt-0.5 accent-lime"
                checked={livingHq}
                onChange={(e) => useStudio.getState().setLivingHq(e.target.checked)}
              />
              <span>
                <span className="block font-medium text-fg">HQ splat</span>
                <span className="text-muted">780,000 Gaussians. Heavier, desktop GPU.</span>
              </span>
            </label>
          )}
          <Toggle on={isolate} label="Hide everything else" icon={isolate ? <EyeOff className="size-4" /> : <Eye className="size-4" />} onClick={() => useStudio.getState().setIsolate(!isolate)} />
          <div>
            <p className="text-xs tracking-[0.14em] text-muted uppercase">Display</p>
            <div className="mt-2 grid grid-cols-3 gap-1">
              {MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => useStudio.getState().setRenderMode(m.id)}
                  className={cn("h-10 rounded-md text-xs", renderMode === m.id ? "bg-lime text-lime-ink" : "bg-surface-2 text-muted")}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-3">
            <p className="text-xs tracking-[0.14em] text-muted uppercase">Advanced</p>
            <Slider label="Threshold" value={threshold} min={0.15} max={0.85} step={0.01} display={threshold.toFixed(2)} onChange={(v) => useStudio.getState().setThreshold(v)} />
            <Slider label="Temperature" value={temperature} min={0.2} max={0.9} step={0.01} display={temperature.toFixed(2)} onChange={(v) => useStudio.getState().setTemperature(v)} />
            <Slider label="Heat on RGB" value={overlay} min={0} max={1} step={0.01} display={overlay.toFixed(2)} onChange={(v) => useStudio.getState().setOverlay(v)} />
            <Toggle on={disentangle} label="Disentangle RGB / language" icon={<Layers className="size-4" />} onClick={() => useStudio.getState().setDisentangle(!disentangle)} />
            <Toggle on={dimStale} label="Dim stale memory" icon={<Radio className="size-4" />} onClick={() => useStudio.getState().setDimStale(!dimStale)} />
            <div className="grid grid-cols-3 gap-1">
              {FIELDS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => useStudio.getState().setField(f.id)}
                  className={cn("h-14 rounded-md px-1 text-xs", field === f.id ? "bg-lime text-lime-ink" : "bg-surface-2 text-muted")}
                >
                  <span className="block font-medium">{f.label}</span>
                  <span className="tabular block">{f.dim}</span>
                </button>
              ))}
            </div>
          </div>
          <CameraSection />
          <div>
            <p className="text-xs tracking-[0.14em] text-muted uppercase">Minimap</p>
            <canvas id="menu-minimap" className="mt-2 h-40 w-40 rounded-lg" />
          </div>
          <BookmarkList />
          <WorkerSettings />
          <TrainBlock />
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="h-11 rounded-md bg-lime text-sm font-medium text-lime-ink" onClick={() => useStudio.getState().startStudio()}>
              Run studio
            </button>
            <button type="button" className="h-11 rounded-md border border-border text-sm" onClick={() => useStudio.getState().startLive()}>
              Live scan
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="flex h-11 items-center justify-center gap-2 rounded-md border border-border text-xs" onClick={exportJson}>
              <Download className="size-4" /> Query JSON
            </button>
            <button type="button" className="flex h-11 items-center justify-center gap-2 rounded-md border border-border text-xs" onClick={exportPly}>
              <Box className="size-4" /> Isolate PLY
            </button>
            <button type="button" className="flex h-11 items-center justify-center gap-2 rounded-md border border-border text-xs" onClick={exportPng}>
              <Camera className="size-4" /> Snapshot
            </button>
            <button type="button" className="flex h-11 items-center justify-center gap-2 rounded-md border border-border text-xs" onClick={() => useStudio.getState().setFly(!useStudio.getState().fly)}>
              <Orbit className="size-4" /> Fly / orbit
            </button>
          </div>
          <div className="flex items-center justify-end gap-2">
            <div className="flex items-center">
              <ThemeToggle />
              <button type="button" className="grid size-10 place-items-center text-muted hover:text-fg" onClick={() => useStudio.getState().setAbout(true)} aria-label="About">
                <Info className="size-4" />
              </button>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}

function CameraSection() {
  const [angles, setAngles] = useState({ yaw: 0.4, pitch: 0.32, radius: 3.4, fov: 49 });
  useEffect(() => {
    const push = (next: { yaw: number; pitch: number; radius: number; fov: number }) => {
      setAngles((prev) => {
        if (
          Math.abs(prev.yaw - next.yaw) < 0.004 &&
          Math.abs(prev.pitch - next.pitch) < 0.004 &&
          Math.abs(prev.radius - next.radius) < 0.02 &&
          Math.abs(prev.fov - next.fov) < 0.4
        ) {
          return prev;
        }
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
  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs tracking-[0.14em] text-muted uppercase">Camera</p>
      <Slider
        label="Yaw"
        value={Math.max(-180, Math.min(180, (angles.yaw * 180) / Math.PI))}
        min={-180}
        max={180}
        step={1}
        display={`${Math.round((angles.yaw * 180) / Math.PI)}°`}
        onChange={(deg) => {
          const yaw = (deg * Math.PI) / 180;
          poseBridge.setYaw(yaw);
          setAngles((prev) => ({ ...prev, yaw }));
        }}
        onPointerDown={hold}
        onPointerUp={release}
      />
      <Slider
        label="Pitch"
        value={Math.max((-1.15 * 180) / Math.PI, Math.min((1.25 * 180) / Math.PI, (angles.pitch * 180) / Math.PI))}
        min={(-1.15 * 180) / Math.PI}
        max={(1.25 * 180) / Math.PI}
        step={1}
        display={`${Math.round((angles.pitch * 180) / Math.PI)}°`}
        onChange={(deg) => {
          const pitch = (deg * Math.PI) / 180;
          poseBridge.setPitch(pitch);
          setAngles((prev) => ({ ...prev, pitch }));
        }}
        onPointerDown={hold}
        onPointerUp={release}
      />
      <Slider
        label="Distance"
        value={Math.max(0.4, Math.min(14, angles.radius))}
        min={0.4}
        max={14}
        step={0.05}
        display={angles.radius.toFixed(2)}
        onChange={(radius) => {
          poseBridge.setRadius(radius);
          setAngles((prev) => ({ ...prev, radius }));
        }}
        onPointerDown={hold}
        onPointerUp={release}
      />
      <Slider
        label="FOV"
        value={Math.max(30, Math.min(90, angles.fov))}
        min={30}
        max={90}
        step={1}
        display={`${Math.round(angles.fov)}°`}
        onChange={(fov) => {
          poseBridge.setFov(fov);
          setAngles((prev) => ({ ...prev, fov }));
        }}
        onPointerDown={hold}
        onPointerUp={release}
      />
      <button
        type="button"
        className="h-10 rounded-md bg-lime text-sm font-medium text-lime-ink"
        onClick={() => {
          const scene = runtime.scene;
          if (!scene) return;
          if (useStudio.getState().fly) useStudio.getState().setFly(false);
          poseBridge.home(scene);
          poseBridge.onAngles?.(poseBridge.getAngles());
        }}
      >
        Reset view
      </button>
    </div>
  );
}

function BookmarkList() {
  const bookmarks = useStudio((s) => s.bookmarks);
  return (
    <div>
      <p className="text-xs tracking-[0.14em] text-muted uppercase">Bookmarks</p>
      <button type="button" className="mt-1 flex h-10 items-center gap-2 text-sm text-muted hover:text-fg" onClick={() => useStudio.getState().saveBookmark()}>
        <Bookmark className="size-4" />
        Save camera
      </button>
      {bookmarks.map((b, i) => (
        <button key={`${b.name}-${i}`} type="button" className="block h-9 w-full truncate text-left text-sm" onClick={() => useStudio.getState().applyBookmark(i)}>
          {b.name}
        </button>
      ))}
    </div>
  );
}

function TrainBlock() {
  const staged = useStudio((s) => s.staged);
  const workerReachable = useStudio((s) => s.workerReachable);
  const workerCuda = useStudio((s) => s.workerCuda);
  const workerVersion = useStudio((s) => s.workerVersion);
  const cpuPoints = /cpu-points/i.test(workerVersion);
  if (!staged.length) return null;
  return (
    <div className="rounded-md border border-border p-3">
      <p className="text-xs text-muted">
        {staged.length} photos staged.{" "}
        {workerReachable
          ? workerCuda
            ? "Train on the CUDA worker, or import a PLY / .splat."
            : cpuPoints
              ? "No CUDA on this worker. Train still builds a photo point splat (not a full 3DGS fit)."
              : "Worker has no CUDA and is not the photo trainer. Import a PLY / .splat."
          : "CUDA worker offline. Full COLMAP needs the worker. Import a PLY or .splat for a real scene."}
      </p>
      <button
        type="button"
        disabled={!workerReachable || (!workerCuda && !cpuPoints)}
        className={cn(
          "mt-3 h-11 w-full rounded-md text-sm font-medium",
          workerReachable && (workerCuda || cpuPoints) ? "bg-lime text-lime-ink" : "border border-border text-muted",
        )}
        onClick={() => void useStudio.getState().trainOnWorker()}
      >
        Train on CUDA worker
      </button>
    </div>
  );
}

function Mark() {
  return (
    <span className="relative size-8 shrink-0" aria-hidden>
      <span className="absolute top-1 left-0 size-2 rounded-full bg-lime" />
      <span className="absolute top-0 left-2 size-3 rounded-full bg-lime" />
      <span className="absolute top-3 left-3 size-2 rounded-full bg-lime" />
    </span>
  );
}

function LibraryPane({ onPick }: { onPick?: () => void }) {
  const loaded = useStudio((s) => s.loaded);
  const name = useStudio((s) => s.sceneName);
  const field = useStudio((s) => s.field);
  const staged = useStudio((s) => s.staged);
  const workerReachable = useStudio((s) => s.workerReachable);
  const workerCuda = useStudio((s) => s.workerCuda);
  const workerVersion = useStudio((s) => s.workerVersion);
  const cpuPoints = /cpu-points/i.test(workerVersion);
  const bookmarks = useStudio((s) => s.bookmarks);
  const livingHq = useStudio((s) => s.livingHq);
  const loadingScene = useStudio((s) => s.loadingScene);
  const showHq = (loaded && name === "Living Room (semantic)") || Boolean(loadingScene?.startsWith("Living Room"));
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
      <p className="text-xs font-medium tracking-wide text-muted uppercase">Library</p>
      {EXAMPLES.map((ex) => {
        const active = loaded && name === ex.name;
        return (
          <button
            key={ex.id}
            type="button"
            onClick={() => {
              useStudio.getState().loadExample(ex.id);
              onPick?.();
            }}
            className={cn(
              "rounded-lg border p-3 text-left",
              active ? "border-lime bg-surface-2" : "border-border bg-surface hover:border-lime",
            )}
          >
            <span className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium">{ex.name}</span>
              <span className={cn("rounded-sm px-1.5 py-0.5 text-xs", active ? "bg-lime text-lime-ink" : "bg-surface-3 text-muted")}>
                {active ? (field === "studio" ? "Studio" : "Live") : ex.badge}
              </span>
            </span>
            <span className="mt-1 block text-xs text-muted">{ex.blurb}</span>
          </button>
        );
      })}
      {showHq && (
        <label className="flex items-start gap-2 rounded-lg border border-border bg-surface p-3 text-xs">
          <input
            type="checkbox"
            className="mt-0.5 accent-lime"
            checked={livingHq}
            onChange={(e) => useStudio.getState().setLivingHq(e.target.checked)}
          />
          <span>
            <span className="block font-medium text-fg">HQ splat</span>
            <span className="text-muted">780,000 Gaussians. Heavier, desktop GPU.</span>
          </span>
        </label>
      )}
      <button type="button" className="flex h-11 items-center gap-2 rounded-md border border-border px-3 text-sm hover:border-lime" onClick={() => document.getElementById("import-proxy")?.click()}>
        <Upload className="size-4 text-lime" />
        Import photos, PLY, SPLAT, JSON
      </button>
      <WorkerSettings />
      {staged.length > 0 && (
        <div className="rounded-md border border-border p-3">
          <p className="text-xs text-muted">
            {staged.length} photos staged.{" "}
            {workerReachable
              ? workerCuda
                ? "Train on the CUDA worker, or import a PLY / .splat."
                : cpuPoints
                  ? "No CUDA on this worker. Train still builds a photo point splat (not a full 3DGS fit)."
                  : "Worker has no CUDA and is not the photo trainer. Import a PLY / .splat."
              : "CUDA worker offline. Full COLMAP needs the worker. Import a PLY or .splat for a real scene."}
          </p>
          <button
            type="button"
            disabled={!workerReachable || (!workerCuda && !cpuPoints)}
            className={cn(
              "mt-3 h-11 w-full rounded-md text-sm font-medium",
              workerReachable && (workerCuda || cpuPoints) ? "bg-lime text-lime-ink" : "border border-border text-muted",
            )}
            onClick={() => void useStudio.getState().trainOnWorker()}
          >
            Train on CUDA worker
          </button>
        </div>
      )}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="h-11 rounded-md bg-lime text-sm font-medium text-lime-ink" onClick={() => useStudio.getState().startStudio()}>
          Run studio
        </button>
        <button type="button" className="h-11 rounded-md border border-border text-sm" onClick={() => useStudio.getState().startLive()}>
          Live scan
        </button>
      </div>
      <p className="text-xs font-medium tracking-wide text-muted uppercase">Bookmarks</p>
      <button type="button" className="flex h-11 items-center gap-2 text-sm text-muted hover:text-fg" onClick={() => useStudio.getState().saveBookmark()}>
        <Bookmark className="size-4" />
        Save camera
      </button>
      {bookmarks.map((b, i) => (
        <button key={`${b.name}-${i}`} type="button" className="h-10 truncate text-left text-sm" onClick={() => useStudio.getState().applyBookmark(i)}>
          {b.name}
        </button>
      ))}
    </div>
  );
}

function WorkerSettings() {
  const workerUrl = useStudio((s) => s.workerUrl);
  const workerToken = useStudio((s) => s.workerToken);
  const workerCuda = useStudio((s) => s.workerCuda);
  const workerStatus = useStudio((s) => s.workerStatus);
  const [url, setUrl] = useState(workerUrl);
  const [token, setToken] = useState(workerToken);
  const [testing, setTesting] = useState(false);

  useEffect(() => setUrl(workerUrl), [workerUrl]);
  useEffect(() => setToken(workerToken), [workerToken]);

  const test = async () => {
    setTesting(true);
    useStudio.getState().saveWorker(url, token);
    try {
      await useStudio.getState().testWorker();
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="rounded-md border border-border p-3">
      <p className="text-xs font-medium tracking-wide text-muted uppercase">CUDA worker</p>
      <label className="mt-2 block text-xs text-muted">
        Worker URL
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="http://gpu-box:8091"
          aria-label="Worker URL"
          className="mt-1 h-11 w-full rounded-md border border-border bg-bg px-2 text-sm text-fg outline-none"
        />
      </label>
      <label className="mt-2 block text-xs text-muted">
        Token
        <input
          value={token}
          onChange={(e) => setToken(e.target.value)}
          type="password"
          placeholder="Optional bearer token"
          aria-label="Worker token"
          autoComplete="off"
          className="mt-1 h-11 w-full rounded-md border border-border bg-bg px-2 text-sm text-fg outline-none"
        />
      </label>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button type="button" className="h-11 rounded-md border border-border text-sm" onClick={() => useStudio.getState().saveWorker(url, token)}>
          Save
        </button>
        <button type="button" className="h-11 rounded-md border border-border text-sm" disabled={testing} onClick={() => void test()}>
          {testing ? "Testing…" : "Test connection"}
        </button>
      </div>
      <p data-worker-status className={cn("mt-2 text-xs", workerCuda ? "text-lime" : "text-muted")}>
        {workerStatus || "CUDA worker offline"}
      </p>
    </div>
  );
}

function SearchDock() {
  const query = useStudio((s) => s.query);
  const loaded = useStudio((s) => s.loaded);
  const inputRef = useRef<HTMLInputElement>(null);
  const focused = useRef(false);
  const [listening, setListening] = useState(false);
  const [filled, setFilled] = useState(Boolean(query));
  const rec = useRef<{ stop: () => void } | null>(null);

  const clear = () => {
    if (inputRef.current) inputRef.current.value = "";
    setFilled(false);
    useStudio.getState().clearQuery();
  };

  // Uncontrolled on purpose: a store-controlled value kept only the first keystroke, so Enter searched "p".
  const submit = (text: string) => {
    const full = text;
    if (inputRef.current && inputRef.current.value !== full) inputRef.current.value = full;
    setFilled(Boolean(full.trim()));
    useStudio.getState().search(full);
  };

  useEffect(() => {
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
    const w = window as Window & { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec };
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

  return (
    <div className="pointer-events-auto w-full max-w-xl">
      <form
        className="studio-glass flex items-center gap-2 rounded-full px-3 shadow-[0_0_28px_rgba(215,240,122,0.12)]"
        onSubmit={(e) => {
          e.preventDefault();
          submit(inputRef.current?.value ?? "");
        }}
      >
          <Search className="size-4 shrink-0 text-lime" />
          <input
            ref={inputRef}
            defaultValue={query}
            onFocus={() => {
              focused.current = true;
            }}
            onBlur={() => {
              focused.current = false;
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.preventDefault();
                e.stopPropagation();
                clear();
                return;
              }
              if (e.key !== "Enter") return;
              e.preventDefault();
              submit(e.currentTarget.value);
            }}
            onInput={(e) => setFilled(Boolean(e.currentTarget.value.trim()))}
            placeholder={loaded ? "Search this scene" : "Drop a room, or type to search the example"}
            className="h-12 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted"
            aria-label="Language query"
          />
          {filled && (
            <button type="button" className="grid size-11 place-items-center text-muted hover:text-fg" onClick={clear} aria-label="Clear search">
              <X className="size-4" />
            </button>
          )}
          <button type="button" className={cn("grid size-11 place-items-center", listening && "text-lime")} onClick={mic} aria-label="Voice query">
            <Mic className="size-4" />
          </button>
          <button type="submit" className="h-9 shrink-0 rounded-full bg-lime px-3 text-sm font-medium text-lime-ink sm:px-4">
            Search
          </button>
        </form>
    </div>
  );
}

function HdBadge() {
  const hd = useStudio((s) => s.hd);
  const hdProgress = useStudio((s) => s.hdProgress);
  if (hd !== "loading") return null;
  const pct = Math.max(0, Math.min(100, Math.round(hdProgress * 100)));
  return (
    <div className="pointer-events-none absolute top-16 left-3 z-30" data-hd={pct}>
      <span className="studio-glass rounded-full px-2.5 py-1 text-[11px] font-medium tracking-wide text-lime">HD {pct}%</span>
    </div>
  );
}

function LoadBar({ expectFile }: { expectFile: boolean }) {
  const job = useStudio((s) => s.job);
  const loaded = useStudio((s) => s.loaded);
  const count = useStudio((s) => s.count);
  const loadingScene = useStudio((s) => s.loadingScene);
  const downloading = job?.kind === "load";
  if (!downloading && !(expectFile && !loaded)) return null;
  const pct = Math.max(0, Math.min(100, Math.round((job?.progress ?? 0) * 100)));
  const phase = job?.log || "Downloading";
  const title = loadingScene || "Loading scene";
  const bar = (
    <>
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="min-w-0 truncate text-muted">
          {title}
          <span className="mx-1.5 text-white/30">·</span>
          {phase}
        </span>
        <span className="tabular shrink-0 text-sm text-lime">{pct}%</span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
        <div className="h-full bg-lime shadow-[0_0_12px_rgba(215,240,122,0.55)]" style={{ width: `${pct}%` }} />
      </div>
      {count > 0 && <p className="tabular mt-1.5 text-right text-[11px] text-muted">{count.toLocaleString()} splats</p>}
    </>
  );
  if (!loaded) {
    return (
      <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center p-6">
        <div className="studio-glass w-full max-w-md rounded-2xl p-5" data-load-progress={pct} data-splat-count={count}>
          {bar}
        </div>
      </div>
    );
  }
  return (
    <div className="pointer-events-none absolute inset-x-0 top-40 z-30 flex justify-center px-4">
      <div className="studio-glass w-full max-w-md rounded-2xl px-4 py-3" data-load-progress={pct} data-splat-count={count}>
        {bar}
      </div>
    </div>
  );
}

function EmptyState() {
  const gpu = useStudio((s) => s.gpu);
  const webgl = useStudio((s) => s.webgl);
  const dismissed = useStudio((s) => s.dismissed);
  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex items-end justify-center overflow-y-auto p-4 pt-36 sm:items-center">
      <div className="studio-glass pointer-events-auto w-full max-w-3xl rounded-2xl p-4">
        <p className="text-xs font-medium tracking-wide text-lime uppercase">Splat Search</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">Drop a room. Search it.</h1>
        <p className="mt-2 max-w-xl text-sm text-muted">
          The Gaussians are the index. Language features are the embedding. This view is the results page.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <Card icon={<ImagePlus className="size-5" />} title="Import photos" body="Stage a capture. Full COLMAP training needs a CUDA worker URL — this browser does not train the photos." onClick={() => document.getElementById("import-proxy")?.click()} />
          <Card icon={<Video className="size-5" />} title="Open RGB-D stream" body="Replay a Replica-style sweep. Query the map while it is still growing." onClick={() => useStudio.getState().startLive()} />
          <Card icon={<Box className="size-5" />} title="Load example scene" body="Living Room, Lego Bulldozer Table, Kitchen Counter, Bonsai Studio, My Desk, or My Table — each Gaussian is labeled." onClick={() => useStudio.getState().loadExample("living-room-semantic")} />
        </div>
        {!dismissed && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-surface px-3 py-2">
            <p className="text-xs text-muted">
              <Cpu className="mr-1 inline size-3 text-lime" />
              {webgl ? gpu : "WebGL2 missing — splat view unavailable."} Language basis shipped. OpenCLIP and SAM download with a CUDA worker.
            </p>
            <button type="button" className="h-8 px-2 text-xs text-lime" onClick={() => useStudio.getState().dismiss()}>
              Dismiss
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function Card({ icon, title, body, onClick }: { icon: ReactNode; title: string; body: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="rounded-lg border border-border bg-surface p-3 text-left hover:border-lime">
      <span className="text-lime">{icon}</span>
      <span className="mt-2 block text-sm font-medium">{title}</span>
      <span className="mt-1 block text-xs text-muted">{body}</span>
    </button>
  );
}

function FlyHint() {
  const fly = useStudio((s) => s.fly);
  if (!fly) return null;
  return (
    <p className="studio-glass pointer-events-none absolute bottom-16 left-1/2 z-20 -translate-x-1/2 rounded-full px-3 py-1 text-xs text-muted">
      WASD move · mouse look · Q/E down/up · Shift sprint · Esc exits
    </p>
  );
}

function ResultsPane({ onClose }: { onClose: () => void }) {
  const hits = useStudio((s) => s.hits);
  const query = useStudio((s) => s.query);
  const explanation = useStudio((s) => s.explanation);
  const reverse = useStudio((s) => s.reverse);
  const isolate = useStudio((s) => s.isolate);
  const threshold = useStudio((s) => s.threshold);
  const temperature = useStudio((s) => s.temperature);
  const overlay = useStudio((s) => s.overlay);
  const renderMode = useStudio((s) => s.renderMode);
  const field = useStudio((s) => s.field);
  const disentangle = useStudio((s) => s.disentangle);
  const dimStale = useStudio((s) => s.dimStale);
  const peakiness = useStudio((s) => s.peakiness);
  const iou = useStudio((s) => s.iou);
  const sharpness = useStudio((s) => s.sharpness);
  const selected = runtime.selected;
  const [advanced, setAdvanced] = useState(false);
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between px-3 pt-3">
        <p className="text-xs tracking-[0.14em] text-muted uppercase">Results</p>
        <button type="button" className="grid size-8 place-items-center text-muted hover:text-fg" onClick={onClose} aria-label="Hide results">
          <X className="size-4" />
        </button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-3 pt-2 pb-3">
      <p className="text-sm leading-snug">{explanation}</p>
      {(query.trim() || hits.length > 0) && (
        <button
          type="button"
          className="h-9 rounded-full border border-border px-3 text-xs text-muted hover:text-fg"
          onClick={() => useStudio.getState().clearQuery()}
        >
          Clear search
        </button>
      )}
      <ul className="flex flex-col gap-2">
        {hits.length === 0 && <li className="text-xs text-muted">Top matches land here. Click one to fly the camera and isolate it.</li>}
        {hits.map((hit) => (
          <li key={hit.instanceId}>
            <button
              type="button"
              onClick={() => useStudio.getState().selectHit(hit.instanceId)}
              className={cn(
                "flex w-full items-center justify-between rounded-md border px-3 py-2 text-left",
                hit.instanceId === selected ? "border-lime" : "border-border",
              )}
            >
              <span>
                <span className="block text-sm font-medium">{hit.label}</span>
                <span className="tabular text-xs text-muted">{hit.count} gaussians</span>
              </span>
              <span className="tabular text-sm text-lime">{hit.score.toFixed(2)}</span>
            </button>
          </li>
        ))}
      </ul>
      {reverse && (
        <div className="rounded-md border border-border p-3">
          <p className="text-xs text-muted">This looks like</p>
          <ul className="mt-2 flex flex-col gap-1">
            {reverse.map((row) => (
              <li key={row.label} className="flex justify-between text-sm">
                <span>{row.label}</span>
                <span className="tabular text-lime">{row.score.toFixed(2)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <Toggle on={isolate} label="Hide everything else" icon={isolate ? <EyeOff className="size-4" /> : <Eye className="size-4" />} onClick={() => useStudio.getState().setIsolate(!isolate)} />
      <button
        type="button"
        className="flex h-10 items-center justify-between text-xs tracking-[0.14em] text-muted uppercase"
        aria-expanded={advanced}
        onClick={() => setAdvanced((open) => !open)}
      >
        Advanced
        <span>{advanced ? "–" : "+"}</span>
      </button>
      {advanced && (
      <>
      <div className="grid grid-cols-3 gap-1">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => useStudio.getState().setRenderMode(m.id)}
            className={cn("h-10 rounded-md text-xs", renderMode === m.id ? "bg-lime text-lime-ink" : "bg-surface-2 text-muted")}
          >
            {m.label}
          </button>
        ))}
      </div>
      <Slider label="Threshold" value={threshold} min={0.15} max={0.85} step={0.01} display={threshold.toFixed(2)} onChange={(v) => useStudio.getState().setThreshold(v)} />
      <Slider label="Temperature" value={temperature} min={0.2} max={0.9} step={0.01} display={temperature.toFixed(2)} onChange={(v) => useStudio.getState().setTemperature(v)} />
      <Slider label="Heat on RGB" value={overlay} min={0} max={1} step={0.01} display={overlay.toFixed(2)} onChange={(v) => useStudio.getState().setOverlay(v)} />
      <Toggle on={disentangle} label="Disentangle RGB / language" icon={<Layers className="size-4" />} onClick={() => useStudio.getState().setDisentangle(!disentangle)} />
      <Toggle on={dimStale} label="Dim stale memory" icon={<Radio className="size-4" />} onClick={() => useStudio.getState().setDimStale(!dimStale)} />
      <div className="grid grid-cols-3 gap-1">
        {FIELDS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => useStudio.getState().setField(f.id)}
            className={cn("h-14 rounded-md px-1 text-xs", field === f.id ? "bg-lime text-lime-ink" : "bg-surface-2 text-muted")}
          >
            <span className="block font-medium">{f.label}</span>
            <span className="tabular block">{f.dim}</span>
          </button>
        ))}
      </div>
      <div className="rounded-md bg-surface-2 p-3 text-xs text-muted">
        <p className="tabular">
          Peak {peakiness ? `${peakiness.toFixed(1)}×` : "—"} · IoU {iou === null ? "—" : iou.toFixed(2)} · margin {sharpness.toFixed(2)}
        </p>
        <p className="mt-1">Calibrated against object, thing, stuff, texture. PSNR needs a held-out photo set on the CUDA trainer.</p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="flex h-11 items-center justify-center gap-2 rounded-md border border-border text-xs" onClick={exportJson}>
          <Download className="size-4" /> Query JSON
        </button>
        <button type="button" className="flex h-11 items-center justify-center gap-2 rounded-md border border-border text-xs" onClick={exportPly}>
          <Box className="size-4" /> Isolate PLY
        </button>
        <button type="button" className="flex h-11 items-center justify-center gap-2 rounded-md border border-border text-xs" onClick={exportPng}>
          <Camera className="size-4" /> Snapshot
        </button>
        <button type="button" className="flex h-11 items-center justify-center gap-2 rounded-md border border-border text-xs" onClick={() => useStudio.getState().setFly(!useStudio.getState().fly)}>
          <Orbit className="size-4" /> Fly / orbit
        </button>
      </div>
      </>
      )}
      </div>
    </div>
  );
}

function Slider({
  label,
  value,
  min,
  max,
  step,
  display,
  onChange,
  onPointerDown,
  onPointerUp,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (v: number) => void;
  onPointerDown?: () => void;
  onPointerUp?: () => void;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="flex justify-between text-xs text-muted">
        <span>{label}</span>
        <span className="tabular text-fg">{display}</span>
      </span>
      <input
        className="h-11 accent-lime"
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={label}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}

function Toggle({ on, label, icon, onClick }: { on: boolean; label: string; icon: ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex h-11 items-center justify-between gap-3 text-left text-sm">
      <span className="flex items-center gap-2">
        <span className="text-lime">{icon}</span>
        {label}
      </span>
      <span className={cn("relative h-6 w-11 rounded-full", on ? "bg-lime" : "bg-surface-3")}>
        <span className={cn("absolute top-0.5 size-5 rounded-full", on ? "left-5 bg-lime-ink" : "left-0.5 bg-fg")} />
      </span>
    </button>
  );
}

function Console({ mounted, embedded = false }: { mounted: boolean; embedded?: boolean }) {
  const job = useStudio((s) => s.job);
  const samples = useStudio((s) => s.samples);
  const [open, setOpen] = useState(true);
  if (!embedded || !job || job.kind === "load") return null;
  return (
    <div className="rounded-xl border border-white/10 p-3">
      <div className="flex items-center justify-between gap-3">
        <p className="min-w-0 truncate text-sm font-medium">
          {job.kind === "studio" ? "Studio" : job.kind === "live" ? "Live" : "CUDA worker"} · {job.stage}
        </p>
        <span className="tabular text-xs text-lime">{Math.round(job.progress * 100)}%</span>
        <button type="button" className="text-xs text-muted" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
          {open ? "Hide" : "Show"}
        </button>
        <button type="button" className="grid size-9 place-items-center rounded-full border border-white/10" onClick={() => useStudio.getState().pauseJob()} aria-label={job.status === "paused" ? "Resume" : "Pause"}>
          {job.status === "paused" ? <Play className="size-4" /> : <Pause className="size-4" />}
        </button>
        <button type="button" className="grid size-9 place-items-center rounded-full border border-white/10" onClick={() => useStudio.getState().cancelJob()} aria-label="Cancel">
          <Square className="size-4" />
        </button>
      </div>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
        <div className="h-full bg-lime shadow-[0_0_12px_rgba(215,240,122,0.6)]" style={{ width: `${Math.round(job.progress * 100)}%` }} />
      </div>
      {open && (
        <div className="mt-3 grid gap-3 lg:grid-cols-2">
          <ul className="flex flex-col gap-1">
            {job.stages.map((stage) => (
              <li key={stage.name} className="flex justify-between text-xs text-muted">
                <span className={stage.done ? "text-fg" : undefined}>{stage.name}</span>
                <span className="tabular">{stage.seconds.toFixed(1)}s</span>
              </li>
            ))}
          </ul>
          <div className="min-w-0">
            {mounted && samples.length > 1 && (
              <ResponsiveContainer width="100%" height={72}>
                <LineChart data={samples}>
                  <Line type="monotone" dataKey="revealed" stroke="var(--color-lime)" dot={false} strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            )}
            <p className="text-xs text-muted">{job.log}</p>
            <p className="tabular mt-1 text-xs">{job.revealed.toLocaleString()} revealed · {job.elapsed.toFixed(1)}s</p>
          </div>
        </div>
      )}
    </div>
  );
}

function Palette() {
  const [q, setQ] = useState("");
  const actions = [
    { label: "Run studio", hint: "Train", run: () => useStudio.getState().startStudio() },
    { label: "Start live scan", hint: "Live", run: () => useStudio.getState().startLive() },
    { label: "Hide everything else", hint: "View", run: () => useStudio.getState().setIsolate(true) },
    { label: "Fly camera", hint: "View", run: () => useStudio.getState().setFly(true) },
    { label: "Orbit camera", hint: "View", run: () => useStudio.getState().setFly(false) },
    { label: "About and citations", hint: "Help", run: () => useStudio.getState().setAbout(true) },
    ...EXAMPLES.map((ex) => ({ label: `Load ${ex.name}`, hint: "Library", run: () => useStudio.getState().loadExample(ex.id) })),
  ].filter((a) => a.label.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-bg/80 p-4 pt-24" onClick={() => useStudio.getState().setPalette(false)}>
      <div className="studio-glass w-full max-w-lg overflow-hidden rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 border-b border-border px-3">
          <Crosshair className="size-4 text-lime" />
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Actions" className="h-12 min-w-0 flex-1 bg-transparent text-sm outline-none" />
        </div>
        <ul className="max-h-80 overflow-y-auto p-2">
          {actions.map((a) => (
            <li key={a.label}>
              <button
                type="button"
                className="flex h-11 w-full items-center justify-between rounded-md px-3 text-left text-sm hover:bg-surface-2"
                onClick={() => {
                  a.run();
                  useStudio.getState().setPalette(false);
                }}
              >
                <span>{a.label}</span>
                <span className="text-xs text-muted">{a.hint}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function About() {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-bg/80 p-4" onClick={() => useStudio.getState().setAbout(false)}>
      <div className="studio-glass max-h-full w-full max-w-lg overflow-y-auto rounded-2xl p-5" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs tracking-wide text-lime uppercase">About</p>
            <h2 className="text-xl font-semibold">Splat Search</h2>
          </div>
          <button type="button" className="grid size-11 place-items-center" onClick={() => useStudio.getState().setAbout(false)} aria-label="Close about">
            <X className="size-5" />
          </button>
        </div>
        <p className="mt-3 text-sm text-muted">
          This app implements the methods below as product features — reconstruction, an offline language field, and an online language memory. It is not those papers, and it does not ship their code or datasets.
        </p>
        <ul className="mt-4 flex flex-col gap-3 text-sm">
          <li>
            <a className="text-lime underline" href="https://repo-sam.inria.fr/fungraph/3d-gaussian-splatting/" target="_blank" rel="noreferrer">
              Kerbl, Kopanas, Leimkühler, Drettakis
            </a>
            . 3D Gaussian Splatting for Real-Time Radiance Field Rendering. SIGGRAPH 2023.
          </li>
          <li>
            <a className="text-lime underline" href="https://github.com/minghanqin/LangSplat" target="_blank" rel="noreferrer">
              Qin, Li, Zhou, Wang, Pfister
            </a>
            . LangSplat: 3D Language Gaussian Splatting. CVPR 2024.
          </li>
          <li>
            <a className="text-lime underline" href="https://github.com/rpng/online_lang_splatting" target="_blank" rel="noreferrer">
              Katragadda, Wu, Guo, Huang, Huang, Ren
            </a>
            . Online Language Splatting. ICCV 2025.
          </li>
        </ul>
        <p className="mt-4 text-sm text-muted">
          The browser engine rasterizes anisotropic 3D Gaussians and scores them with LangSplat relevancy: relevancy is the minimum over canonical phrases (“object”, “thing”, “stuff”, “texture”) of exp(sim(query, feature) − sim(phrase, feature)). Studio keeps a sharp scene codebook. Live can run the 15-D two-stage autoencoder or the blurrier one-stage mixer, and can disentangle RGB from language so color does not collapse. OpenCLIP ViT-B/16 and SAM are the CUDA worker’s towers; this build ships an aligned open-vocab basis so search works without those weights.
        </p>
        <p className="mt-3 text-xs text-muted">Encoder {CONFIG.browserEncoder}. Worker tower {CONFIG.workerClip}. Canonical {CONFIG.canonical.join(", ")}.</p>
      </div>
    </div>
  );
}

async function ingest(list: FileList | null) {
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
      const data = JSON.parse(await json.text()) as { name?: string; instances?: [] };
      useStudio.getState().loadScene(sceneFromManifest(data));
      return;
    }
  } catch (error) {
    useStudio.setState({
      explanation: error instanceof Error ? error.message : "Could not read that file.",
    });
    return;
  }
  const images = files.filter((f) => f.type.startsWith("image/"));
  if (images.length) useStudio.getState().stagePhotos(images);
}

function exportJson() {
  const state = useStudio.getState();
  const scene = runtime.scene;
  const payload = {
    version: "1.0",
    scene: scene?.name ?? "",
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
      count: h.count,
    })),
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

interface SpeechRec {
  lang: string;
  interimResults: boolean;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
}
