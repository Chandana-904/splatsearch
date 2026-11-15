import { useEffect, useRef, useState, type RefObject } from "react";
import { SlidersHorizontal } from "lucide-react";
import { CameraRig } from "@/splat/camera";
import { hoverIndexReady, pickHover, pumpHoverIndex } from "@/splat/hover";
import { describeGaussian, buffers } from "@/splat/query";
import { SplatRenderer, type FrameView } from "@/splat/renderer";
import { gaussianVisible, runtime } from "@/splat/runtime";
import type { Bookmark } from "@/splat/store";
import { poseBridge, useStudio } from "@/splat/store";

export function Viewport({ chrome = true }: { chrome?: boolean }) {
  const glRef = useRef<HTMLCanvasElement>(null);
  const hudRef = useRef<HTMLCanvasElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const rigRef = useRef<CameraRig | null>(null);
  const cameraUi = useRef({ editing: false, open: false, push: (_angles: CameraAngles) => {} });

  useEffect(() => {
    const canvas = glRef.current;
    const hud = hudRef.current;
    const tip = tipRef.current;
    if (!canvas || !hud || !tip) return;
    let renderer: SplatRenderer;
    try {
      renderer = new SplatRenderer(canvas);
    } catch (error) {
      useStudio.getState().setGpu(error instanceof Error ? error.message : "WebGL2 unavailable", false);
      return;
    }
    useStudio.getState().setGpu(renderer.gpu, true);
    const rig = new CameraRig();
    rigRef.current = rig;
    const scene = runtime.scene;
    if (scene) rig.home(scene);

    poseBridge.home = (next) => {
      rig.home(next);
      return true;
    };
    poseBridge.capture = () => ({
      name: "View",
      yaw: rig.yaw,
      pitch: rig.pitch,
      radius: rig.radius,
      target: [rig.targetX, rig.targetY, rig.targetZ],
      mode: rig.mode,
      eye: [rig.eyeX, rig.eyeY, rig.eyeZ],
      flyYaw: rig.flyYaw,
      flyPitch: rig.flyPitch,
      fovY: rig.fovY,
    });
    poseBridge.apply = (b: Bookmark) => {
      rig.userAimed = true;
      rig.mode = b.mode;
      rig.yaw = b.yaw;
      rig.pitch = b.pitch;
      rig.radius = b.radius;
      rig.targetX = b.target[0];
      rig.targetY = b.target[1];
      rig.targetZ = b.target[2];
      rig.eyeX = b.eye[0];
      rig.eyeY = b.eye[1];
      rig.eyeZ = b.eye[2];
      rig.flyYaw = b.flyYaw;
      rig.flyPitch = b.flyPitch;
      if (typeof b.fovY === "number") rig.fovY = b.fovY;
      rig.clearGoal();
    };
    poseBridge.flyTo = (x, y, z, radius, aim) => rig.flyTo(x, y, z, radius, aim);
    poseBridge.rememberSearch = () => rig.rememberSearch();
    poseBridge.restoreSearch = () => rig.restoreSearch();
    poseBridge.forgetSearch = () => rig.forgetSearch();
    poseBridge.holdingHome = () => !rig.userAimed;
    poseBridge.atHome = (next) => rig.atHome(next);
    poseBridge.fovY = () => rig.fovY;
    poseBridge.aspect = () => {
      const w = canvas.clientWidth || 1;
      const h = canvas.clientHeight || 1;
      return w / h;
    };
    poseBridge.setAuto = (on) => {
      rig.auto = on;
    };
    poseBridge.setFly = (on) => rig.setFly(on);
    poseBridge.getAngles = () => rig.getAngles();
    poseBridge.setYaw = (yaw) => rig.setYaw(yaw);
    poseBridge.setPitch = (pitch) => rig.setPitch(pitch);
    poseBridge.setRadius = (radius) => rig.setRadius(radius);
    poseBridge.setFov = (fov) => rig.setFov(fov);

    const viewOf = () => rig.view();
    window.__controlsTest = {
      getYaw: () => (rig.mode === "fly" ? rig.flyYaw : rig.yaw),
      getSpeed: () => rig.speed,
      setKeys: (codes: string[]) => {
        rig.keys.clear();
        for (const code of codes) rig.keys.add(code);
      },
      getPosition: () => {
        const v = viewOf();
        return { x: v.eyeX, y: v.eyeY, z: v.eyeZ };
      },
      setFly: (on: boolean) => {
        rig.setFly(on);
        useStudio.setState({ fly: on });
      },
      setPose: (p: { x: number; y: number; z: number; yaw: number; pitch?: number }) => {
        rig.mode = "fly";
        rig.eyeX = p.x;
        rig.eyeY = p.y;
        rig.eyeZ = p.z;
        rig.flyYaw = p.yaw;
        rig.flyPitch = p.pitch ?? 0;
        useStudio.setState({ fly: true });
      },
    };
    window.__splat = {
      load: (id: string) => useStudio.getState().loadExample(id),
      search: (q: string) => useStudio.getState().search(q),
      audit: () => useStudio.getState().audit,
      hits: () => useStudio.getState().hits.map((h) => h.label),
      angles: () => rig.getAngles(),
      debug: () => {
        const scene = runtime.scene;
        let bottle = 0;
        let bottleSeen = 0;
        if (scene) {
          const inst = scene.instances.find((row) => row.label === "bottle");
          if (inst) {
            for (let i = 0; i < scene.count; i++) {
              if (scene.instanceIds[i] !== inst.id) continue;
              bottle++;
              if (gaussianVisible(scene, i)) bottleSeen++;
            }
          }
        }
        return {
          cursor: runtime.cursor,
          build: runtime.build,
          field: runtime.field,
          featuresOn: runtime.featuresOn,
          count: scene?.count ?? 0,
          drawn: runtime.drawn,
          fps: runtime.fps,
          rasterMs: Math.round(renderer.lastDrawMs),
          gpu: renderer.debugState(),
          hqMs: (window as Window & { __hqMs?: number }).__hqMs ?? null,
          hqCount: (window as Window & { __hqCount?: number }).__hqCount ?? null,
          dpr: canvas.width / Math.max(1, canvas.clientWidth),
          canvas: [canvas.width, canvas.height, canvas.clientWidth, canvas.clientHeight],
          bottle,
          bottleSeen,
          hq: scene?.hq ?? false,
          webgl: renderer.failed ? "failed" : renderer.gpu,
        };
      },
      bookmark: (index: number) => useStudio.getState().applyBookmark(index),
      frame: (x: number, y: number, z: number, dist: number) => poseBridge.flyTo(x, y, z, dist),
      snap: (x: number, y: number, z: number, dist: number) => {
        rig.mode = "orbit";
        rig.clearGoal();
        rig.auto = false;
        rig.targetX = x;
        rig.targetY = y;
        rig.targetZ = z;
        rig.radius = dist;
      },
    };

    const keys = rig.keys;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      keys.add(e.code);
      if (e.code === "KeyF" && !e.metaKey && !e.ctrlKey) {
        const next = rig.mode !== "fly";
        rig.setFly(next);
        useStudio.setState({ fly: next });
      }
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code);
    const clearKeys = () => keys.clear();
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", clearKeys);

    let dragX = 0;
    let dragY = 0;
    let dragging = false;
    let pointerDown = false;
    let moved = 0;
    let pointer = 0;
    const pointers = new Map<number, { x: number; y: number }>();
    let pinch: number | null = null;
    let hoverX = 0;
    let hoverY = 0;
    let hoverInside = false;
    let pinned = false;
    let stickyId = 0;
    let stickyAt = 0;
    let hoverScene = "";
    let hoverRef: typeof runtime.scene = null;
    let indexWasReady = false;
    let pickQueued = false;

    const hideTip = () => {
      tip.classList.add("hidden");
      delete tip.dataset.hover;
      stickyId = 0;
      stickyAt = 0;
      if (runtime.hoverId !== -1) runtime.hoverId = -1;
    };
    const placeTip = (name: string, clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      tip.textContent = name;
      tip.dataset.hover = name;
      tip.classList.remove("hidden");
      const pad = 8;
      let x = clientX - rect.left + 14;
      let y = clientY - rect.top + 18;
      const tw = tip.offsetWidth || 96;
      const th = tip.offsetHeight || 28;
      if (x + tw > rect.width - pad) x = Math.max(pad, clientX - rect.left - tw - 12);
      if (y + th > rect.height - pad) y = Math.max(pad, clientY - rect.top - th - 12);
      tip.style.left = `${x}px`;
      tip.style.top = `${y}px`;
    };
    const runPick = (clientX: number, clientY: number, tap = false) => {
      const scene = runtime.scene;
      if (!scene || (scene.labeledCount ?? 0) < 32) {
        if (tap) hideTip();
        return null;
      }
      const rect = canvas.getBoundingClientRect();
      const hit = pickHover(
        scene,
        rig.view(),
        clientX - rect.left,
        clientY - rect.top,
        canvas.width,
        canvas.height,
        canvas.clientWidth,
        canvas.clientHeight,
        stickyId,
      );
      if (!hit) {
        if (tap || performance.now() - stickyAt > 200) hideTip();
        return null;
      }
      stickyId = hit.id;
      stickyAt = performance.now();
      if (runtime.hoverId !== hit.id) runtime.hoverId = hit.id;
      placeTip(hit.name, clientX, clientY);
      return hit;
    };
    const queuePick = () => {
      if (pickQueued) return;
      pickQueued = true;
      requestAnimationFrame(() => {
        pickQueued = false;
        if (!hoverInside || pointerDown || pinned || rig.mode === "fly") return;
        runPick(hoverX, hoverY);
      });
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDown = true;
      if (rig.mode === "fly") {
        canvas.requestPointerLock?.();
        return;
      }
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      dragX = e.clientX;
      dragY = e.clientY;
      moved = 0;
      dragging = true;
      pointer = e.pointerId;
      canvas.setPointerCapture(e.pointerId);
    };
    const onPointerMove = (e: PointerEvent) => {
      const mouse = e.pointerType !== "touch";
      if (mouse) {
        hoverX = e.clientX;
        hoverY = e.clientY;
        hoverInside = true;
        pinned = false;
      }
      if (rig.mode === "fly" && document.pointerLockElement === canvas) {
        hideTip();
        rig.look(e.movementX, e.movementY);
        return;
      }
      const prev = pointers.get(e.pointerId);
      if (prev) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) {
        const pts = [...pointers.values()];
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (pinch !== null) rig.zoom(pinch - dist);
        pinch = dist;
        hideTip();
        return;
      }
      pinch = null;
      if (!dragging || e.pointerId !== pointer) {
        if (mouse && !pointerDown && rig.mode !== "fly") queuePick();
        return;
      }
      const dx = e.clientX - dragX;
      const dy = e.clientY - dragY;
      dragX = e.clientX;
      dragY = e.clientY;
      moved += Math.abs(dx) + Math.abs(dy);
      if (moved > 4) hideTip();
      if (e.shiftKey || e.button === 2) rig.pan(dx, dy);
      else rig.orbitDrag(dx, dy);
    };
    const onPointerUp = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      if (pointers.size === 0) pointerDown = false;
      if (pointers.size < 2) pinch = null;
      if (e.pointerId !== pointer) return;
      dragging = false;
      const tapped = e.pointerType === "touch" && moved < 10 && rig.mode === "orbit";
      if (tapped && useStudio.getState().loaded) {
        hoverInside = false;
        const hit = runPick(e.clientX, e.clientY, true);
        pinned = Boolean(hit);
      }
      if (moved < 5 && rig.mode === "orbit" && useStudio.getState().loaded && e.pointerType !== "touch") {
        const rect = canvas.getBoundingClientRect();
        const index = renderer.pick(rig.view(), e.clientX - rect.left, e.clientY - rect.top);
        if (index >= 0 && runtime.scene?.hasLanguage && runtime.featuresOn) {
          const labels = describeGaussian(runtime.scene, index, runtime.field, runtime.temperature);
          useStudio.getState().setReverse(labels);
        }
      }
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      rig.zoom(e.deltaY);
    };
    const onLockChange = () => {
      if (document.pointerLockElement !== canvas && rig.mode === "fly") {
        rig.setFly(false);
        useStudio.setState({ fly: false });
      }
    };
    const onPointerLeave = () => {
      hoverInside = false;
      if (!pinned) hideTip();
    };
    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    document.addEventListener("pointerlockchange", onLockChange);

    let last = performance.now();
    let hudAcc = 0;
    let frame = 0;
    let raf = 0;
    const loop = (now: number) => {
      const elapsed = Math.max(0, (now - last) / 1000);
      const dt = Math.min(0.05, elapsed);
      last = now;
      frame++;
      if (renderer.lastDrawMs > 200) rig.finishGoal();
      const studio = useStudio.getState();
      if (poseBridge.heroOrbit) {
        rig.auto = true;
        rig.orbitRate = 0.1;
      } else {
        rig.orbitRate = 0.08;
        rig.auto = !studio.loaded || runtime.build === "live" || runtime.build === "studio";
        if (studio.loaded && runtime.build === "idle") rig.auto = false;
      }
      rig.update(dt);
      runtime.interacting = pointerDown || rig.isInteracting();
      const view = rig.view();
      pumpHoverIndex(runtime.scene, view, canvas.width, canvas.height);
      const sid = runtime.scene?.id ?? "";
      if (runtime.scene !== hoverRef) {
        const same = sid !== "" && sid === hoverScene;
        hoverRef = runtime.scene;
        hoverScene = sid;
        indexWasReady = false;
        if (!same) {
          pinned = false;
          hideTip();
        } else {
          stickyId = 0;
          if (runtime.hoverId !== -1) runtime.hoverId = -1;
        }
      } else if (pointerDown && moved > 3) {
        pinned = false;
        if (!tip.classList.contains("hidden")) hideTip();
      } else if (hoverInside && !pointerDown && !pinned && rig.mode !== "fly") {
        const ready = hoverIndexReady(runtime.scene);
        const waiting = !ready && tip.classList.contains("hidden") && frame % 20 === 0;
        if (waiting || (ready && !indexWasReady)) queuePick();
        indexWasReady = ready;
      }
      renderer.render(view);
      drawHud(hud, view, rig.mode === "fly");
      paintMenuMap(view);
      hudAcc += elapsed;
      if (hudAcc > 0.25) {
        runtime.fps = frame / hudAcc;
        hudAcc = 0;
        frame = 0;
        useStudio.getState().syncHud();
        if (poseBridge.onAngles && !poseBridge.editing) poseBridge.onAngles(rig.getAngles());
      }
      useStudio.getState().tick(dt);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", clearKeys);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("wheel", onWheel);
      document.removeEventListener("pointerlockchange", onLockChange);
      renderer.dispose();
      rigRef.current = null;
      delete window.__controlsTest;
    };
  }, []);

  return (
    <div className="relative h-full min-h-0 w-full bg-stage">
      <canvas ref={glRef} className="absolute inset-0 h-full w-full touch-none" />
      <canvas ref={hudRef} className="pointer-events-none absolute inset-0 h-full w-full" />
      <div
        ref={tipRef}
        className="studio-glass pointer-events-none absolute z-30 hidden max-w-[14rem] truncate rounded-full px-2.5 py-1 text-xs font-medium text-fg"
      />
      {chrome && <SegLegend />}
    </div>
  );
}

function SegLegend() {
  const mode = useStudio((s) => s.renderMode);
  const count = useStudio((s) => s.count);
  const name = useStudio((s) => s.sceneName);
  if (mode !== "segmentation") return null;
  const scene = runtime.scene;
  const table = scene?.labelTable;
  const colors = scene?.segColors;
  if (!scene || !table || !colors || scene.name !== name) return null;
  const rows = table.labels.filter((row) => row && row.count >= 50);
  if (!rows.length) return null;
  return (
    <div className="pointer-events-none absolute bottom-3 left-3 z-20 max-h-[46%] w-40 overflow-y-auto rounded-lg border border-white/15 bg-black/60 p-2 text-[11px] text-white">
      <p className="mb-1 text-[10px] tracking-wide text-white/60 uppercase">Segments · {count.toLocaleString()}</p>
      {rows.map((row) => {
        const i = row.id * 3;
        const background = `rgb(${Math.round(colors[i] * 255)}, ${Math.round(colors[i + 1] * 255)}, ${Math.round(colors[i + 2] * 255)})`;
        return (
          <div key={row.id} className="flex items-center gap-2 py-0.5">
            <span className="size-2.5 shrink-0 rounded-sm" style={{ background }} />
            <span className="truncate">{row.name}</span>
          </div>
        );
      })}
    </div>
  );
}

function drawHud(hud: HTMLCanvasElement, view: FrameView, fly: boolean) {
  const parent = hud.parentElement;
  if (!parent) return;
  const w = parent.clientWidth;
  const h = parent.clientHeight;
  if (hud.width !== w || hud.height !== h) {
    hud.width = w;
    hud.height = h;
  }
  const ctx = hud.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, w, h);
  if (fly) {
    ctx.strokeStyle = "#d6ff3c";
    ctx.beginPath();
    ctx.moveTo(w / 2 - 8, h / 2);
    ctx.lineTo(w / 2 + 8, h / 2);
    ctx.moveTo(w / 2, h / 2 - 8);
    ctx.lineTo(w / 2, h / 2 + 8);
    ctx.stroke();
  }
}

function paintMenuMap(view: FrameView) {
  const canvas = document.getElementById("menu-minimap");
  if (!(canvas instanceof HTMLCanvasElement)) return;
  const scene = runtime.scene;
  const ctx = canvas.getContext("2d");
  if (!ctx || !scene) return;
  const map = 160;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const px = Math.floor(map * dpr);
  if (canvas.width !== px || canvas.height !== px) {
    canvas.width = px;
    canvas.height = px;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, map, map);
  ctx.fillStyle = "rgba(12,13,10,0.72)";
  ctx.strokeStyle = "rgba(214,255,60,0.35)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(0, 0, map, map, 8);
  ctx.fill();
  ctx.stroke();
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  const step = Math.max(1, Math.floor(scene.count / 900));
  for (let i = 0; i < scene.count; i += step) {
    const x = scene.positions[i * 3];
    const z = scene.positions[i * 3 + 2];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  const span = Math.max(maxX - minX, maxZ - minZ, 0.1);
  const plot = (x: number, z: number) => ({
    px: 8 + ((x - minX) / span) * (map - 16),
    py: 8 + ((z - minZ) / span) * (map - 16),
  });
  for (let i = 0; i < scene.count; i += step) {
    const p = plot(scene.positions[i * 3], scene.positions[i * 3 + 2]);
    const rel = runtime.hasQuery && buffers.norm.length > i ? buffers.norm[i] : 0;
    ctx.fillStyle = rel > runtime.threshold ? "#d6ff3c" : "rgba(244,246,236,0.35)";
    ctx.fillRect(p.px, p.py, 1.5, 1.5);
  }
  const cam = plot(view.eyeX, view.eyeZ);
  ctx.fillStyle = "#d6ff3c";
  ctx.beginPath();
  ctx.arc(cam.px, cam.py, 3, 0, Math.PI * 2);
  ctx.fill();
}

type CameraAngles = { yaw: number; pitch: number; radius: number; fov: number };

const PITCH_MIN = -1.15;
const PITCH_MAX = 1.25;

function CameraPanel({
  rigRef,
  cameraUi,
}: {
  rigRef: RefObject<CameraRig | null>;
  cameraUi: RefObject<{ editing: boolean; open: boolean; push: (angles: CameraAngles) => void }>;
}) {
  const [open, setOpen] = useState(false);
  const [angles, setAngles] = useState<CameraAngles>({ yaw: 0.4, pitch: 0.32, radius: 3.4, fov: 49 });

  useEffect(() => {
    const ui = cameraUi.current;
    if (!ui) return;
    ui.open = open;
    ui.push = (next) => {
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
    return () => {
      ui.open = false;
    };
  }, [cameraUi, open]);

  useEffect(() => {
    const up = () => {
      if (cameraUi.current) cameraUi.current.editing = false;
    };
    window.addEventListener("pointerup", up);
    return () => window.removeEventListener("pointerup", up);
  }, [cameraUi]);

  const read = () => {
    const rig = rigRef.current;
    if (rig) setAngles(rig.getAngles());
  };

  const edit = (apply: (rig: CameraRig) => void) => {
    const rig = rigRef.current;
    const ui = cameraUi.current;
    if (!rig || !ui) return;
    if (useStudio.getState().fly) {
      useStudio.getState().setFly(false);
      if (document.pointerLockElement) document.exitPointerLock();
    }
    apply(rig);
    setAngles(rig.getAngles());
  };

  const endEdit = () => {
    if (cameraUi.current) cameraUi.current.editing = false;
  };

  return (
    <div className="absolute right-3 bottom-3 z-20 w-60 max-w-[calc(100%-1.5rem)]">
      <button
        type="button"
        className="studio-glass ml-auto flex h-10 items-center gap-2 rounded-full px-3 text-xs text-fg"
        onClick={() => {
          setOpen((v) => !v);
          read();
        }}
        aria-expanded={open}
      >
        <SlidersHorizontal className="size-4 text-lime" />
        Camera
      </button>
      {open && (
        <div className="studio-glass mt-2 flex flex-col gap-3 rounded-2xl p-3">
          <p className="text-xs font-medium tracking-wide text-muted uppercase">Camera</p>
          <AngleSlider
            label="Yaw"
            min={-180}
            max={180}
            step={1}
            value={clamp((angles.yaw * 180) / Math.PI, -180, 180)}
            display={`${Math.round((angles.yaw * 180) / Math.PI)}°`}
            onPointerDown={() => {
              if (cameraUi.current) cameraUi.current.editing = true;
            }}
            onPointerUp={endEdit}
            onChange={(deg) => edit((rig) => rig.setYaw((deg * Math.PI) / 180))}
          />
          <AngleSlider
            label="Pitch"
            min={(PITCH_MIN * 180) / Math.PI}
            max={(PITCH_MAX * 180) / Math.PI}
            step={1}
            value={clamp((angles.pitch * 180) / Math.PI, (PITCH_MIN * 180) / Math.PI, (PITCH_MAX * 180) / Math.PI)}
            display={`${Math.round((angles.pitch * 180) / Math.PI)}°`}
            onPointerDown={() => {
              if (cameraUi.current) cameraUi.current.editing = true;
            }}
            onPointerUp={endEdit}
            onChange={(deg) => edit((rig) => rig.setPitch((deg * Math.PI) / 180))}
          />
          <AngleSlider
            label="Distance"
            min={0.4}
            max={14}
            step={0.05}
            value={clamp(angles.radius, 0.4, 14)}
            display={angles.radius.toFixed(2)}
            onPointerDown={() => {
              if (cameraUi.current) cameraUi.current.editing = true;
            }}
            onPointerUp={endEdit}
            onChange={(radius) => edit((rig) => rig.setRadius(radius))}
          />
          <AngleSlider
            label="FOV"
            min={30}
            max={90}
            step={1}
            value={clamp(angles.fov, 30, 90)}
            display={`${Math.round(angles.fov)}°`}
            onPointerDown={() => {
              if (cameraUi.current) cameraUi.current.editing = true;
            }}
            onPointerUp={endEdit}
            onChange={(fov) => edit((rig) => rig.setFov(fov))}
          />
          <button
            type="button"
            className="h-10 rounded-md bg-lime text-sm font-medium text-lime-ink"
            onClick={() => {
              const scene = runtime.scene;
              const rig = rigRef.current;
              if (!scene || !rig) return;
              if (useStudio.getState().fly) useStudio.getState().setFly(false);
              rig.home(scene);
              setAngles(rig.getAngles());
            }}
          >
            Reset view
          </button>
        </div>
      )}
    </div>
  );
}

function AngleSlider({
  label,
  min,
  max,
  step,
  value,
  display,
  onChange,
  onPointerDown,
  onPointerUp,
}: {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  display: string;
  onChange: (v: number) => void;
  onPointerDown: () => void;
  onPointerUp: () => void;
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

function clamp(v: number, a: number, b: number) {
  return Math.max(a, Math.min(b, v));
}

declare global {
  interface Window {
    __controlsTest?: {
      getYaw: () => number;
      getSpeed: () => number;
      setKeys: (codes: string[]) => void;
      getPosition: () => { x: number; y: number; z: number };
      setFly: (on: boolean) => void;
      setPose: (p: { x: number; y: number; z: number; yaw: number; pitch?: number }) => void;
    };
    __splat?: {
      load: (id: string) => void;
      search: (q: string) => void;
      audit: () => string;
      hits: () => string[];
      angles: () => { yaw: number; pitch: number; radius: number; fov: number };
      debug: () => {
        cursor: number;
        build: string;
        field: string;
        featuresOn: boolean;
        count: number;
        drawn: number;
        fps: number;
        rasterMs: number;
        gpu: {
          gpuCount: number;
          sortedCount: number;
          pendingY: number;
          pendingY1: number;
          orderN: number;
          orderSerial: number;
          lastDrawMs: number;
          allowUnsorted: boolean;
        };
        hqMs: number | null;
        hqCount: number | null;
        dpr: number;
        canvas: number[];
        bottle: number;
        bottleSeen: number;
        hq: boolean;
        webgl: string;
      };
      bookmark: (index: number) => void;
      frame: (x: number, y: number, z: number, dist: number) => void;
      snap: (x: number, y: number, z: number, dist: number) => void;
    };
  }
}
