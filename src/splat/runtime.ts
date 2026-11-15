import type { FieldMode } from "@/splat/basis";
import type { Hit } from "@/splat/query";
import { buffers } from "@/splat/query";
import type { Scene } from "@/splat/scene";

export type RenderMode = "rgb" | "depth" | "opacity" | "relevancy" | "segmentation" | "split";
export type BuildMode = "idle" | "studio" | "live";

export const runtime = {
  scene: null as Scene | null,
  build: "idle" as BuildMode,
  cursor: 1,
  featuresOn: false,
  field: "studio" as FieldMode,
  disentangle: true,
  dimStale: false,
  liveClock: 1,
  isolate: false,
  threshold: 0.45,
  overlay: 0.72,
  renderMode: "rgb" as RenderMode,
  temperature: 0.36,
  hits: [] as Hit[],
  selected: -1,
  hasQuery: false,
  fps: 0,
  drawn: 0,
  freshFrac: 1,
  bufferMb: 0,
  interacting: false,
  /** Label id under the cursor, or -1. Drives the hover outline. */
  hoverId: -1,
};

export function gaussianVisible(scene: Scene, index: number): boolean {
  if (runtime.build === "studio" && scene.detailT[index] > runtime.cursor) return false;
  if (runtime.build === "live" && scene.scanT[index] > runtime.cursor) return false;
  return true;
}

export function currentNorm(): Float32Array {
  const scene = runtime.scene;
  if (!scene || buffers.norm.length !== scene.count) return buffers.norm;
  return buffers.norm;
}
