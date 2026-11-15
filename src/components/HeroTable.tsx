import { useEffect, useRef, useState } from "react";
import { CameraRig } from "@/splat/camera";
import { SplatRenderer } from "@/splat/renderer";
import { runtime } from "@/splat/runtime";
import { loadSemanticScene } from "@/splat/semanticScenes";

const NARROW = "(max-width: 720px)";

/** Landing hero: app-splat My Table only, started once the hero is near the viewport. */
export function HeroTable() {
  const host = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const hostEl = host.current;
    const canvas = canvasRef.current;
    if (!hostEl || !canvas) return;
    if (window.matchMedia(NARROW).matches) {
      setFallback(true);
      return;
    }

    let alive = true;
    let started = false;
    let renderer: SplatRenderer | null = null;
    let raf = 0;
    const rig = new CameraRig();
    rig.auto = true;
    rig.orbitRate = 0.045;
    let homed = false;
    let drag = false;
    let lastX = 0;
    let lastY = 0;
    let moved = 0;

    const onDown = (event: PointerEvent) => {
      drag = true;
      moved = 0;
      lastX = event.clientX;
      lastY = event.clientY;
      canvas.setPointerCapture(event.pointerId);
    };
    const onMove = (event: PointerEvent) => {
      if (!drag) return;
      const dx = event.clientX - lastX;
      const dy = event.clientY - lastY;
      lastX = event.clientX;
      lastY = event.clientY;
      moved += Math.abs(dx) + Math.abs(dy);
      if (moved < 4) return;
      rig.auto = false;
      runtime.interacting = true;
      rig.orbitDrag(dx, dy);
    };
    const onUp = () => {
      drag = false;
      runtime.interacting = false;
    };

    const adopt = (scene: NonNullable<typeof runtime.scene>) => {
      if (!alive) return;
      runtime.scene = scene;
      runtime.build = "idle";
      runtime.featuresOn = false;
      runtime.hasQuery = false;
      runtime.hoverId = -1;
      runtime.hits = [];
      if (!homed && scene.homeEye && scene.homeTarget) {
        rig.home(scene);
        homed = true;
      }
      if (scene.count > 2000) {
        canvas.dataset.ready = "1";
        setLive(true);
      }
    };

    const begin = () => {
      if (started || !alive) return;
      started = true;
      try {
        renderer = new SplatRenderer(canvas);
      } catch {
        if (alive) setFallback(true);
        return;
      }
      canvas.addEventListener("pointerdown", onDown);
      canvas.addEventListener("pointermove", onMove);
      canvas.addEventListener("pointerup", onUp);
      canvas.addEventListener("pointercancel", onUp);
      let last = performance.now();
      const loop = (now: number) => {
        if (!alive || !renderer) return;
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        rig.update(dt);
        renderer.render(rig.view());
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
      void loadSemanticScene(
        "table-semantic",
        () => {},
        (partial) => adopt(partial),
        false,
      )
        .then((scene) => adopt(scene))
        .catch(() => {
          if (alive) setFallback(true);
        });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        const start = () => {
          if (alive) begin();
        };
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(start, { timeout: 1500 });
            else window.setTimeout(start, 250);
          });
        });
      },
      { rootMargin: "240px" },
    );
    observer.observe(hostEl);

    return () => {
      alive = false;
      observer.disconnect();
      cancelAnimationFrame(raf);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      renderer?.dispose();
      if (runtime.scene?.id === "table-semantic" && !runtime.scene.hq) runtime.scene = null;
    };
  }, []);

  return (
    <div ref={host} className="absolute inset-0">
      <img
        src="/examples/table/thumb.jpg"
        alt=""
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${live && !fallback ? "pointer-events-none opacity-0" : "opacity-100"}`}
      />
      {!fallback && (
        <canvas
          ref={canvasRef}
          className={`absolute inset-0 h-full w-full touch-none transition-opacity duration-500 ${live ? "opacity-100" : "opacity-0"}`}
          aria-label="My Table, drag to look around"
        />
      )}
      {live && (
        <p className="pointer-events-none absolute top-4 left-1/2 z-20 -translate-x-1/2 rounded-full bg-black/55 px-3 py-1.5 text-xs text-white">
          Drag to look around
        </p>
      )}
    </div>
  );
}
