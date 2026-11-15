import type { FrameView } from "@/splat/renderer";
import type { Scene } from "@/splat/scene";

const PER_S = 20;
const PER_L = 8;
const PER = PER_S + PER_L;
const allow = new Uint8Array(256);
const largeId = new Uint8Array(256);

let builtFor: Scene | null = null;
let indexed = 0;
let sawTable = false;
let items = new Int32Array(0);
let depths = new Float32Array(0);
let cols = 0;
let rows = 0;
let cellPx = 32;
let camX = Number.NaN;
let camY = 0;
let camZ = 0;
let camFX = 0;
let camFY = 0;
let camFZ = 0;
let camFov = 0;
let camW = 0;
let camH = 0;
let moving = false;

function armAllow(scene: Scene | null) {
  allow.fill(0);
  largeId.fill(0);
  if (!scene) return;
  const rows = scene.labelTable?.labels;
  if (!rows) {
    allow.fill(1);
    allow[0] = 0;
    return;
  }
  for (let id = 1; id < rows.length && id < 256; id++) {
    if (labelName(scene, id)) allow[id] = 1;
    const name = (rows[id]?.name || "").toLowerCase();
    if (LARGE.has(name)) largeId[id] = 1;
  }
  sawTable = true;
}

function sameView(view: FrameView, w: number, h: number) {
  return (
    camW === w &&
    camH === h &&
    Math.abs(view.eyeX - camX) < 2e-3 &&
    Math.abs(view.eyeY - camY) < 2e-3 &&
    Math.abs(view.eyeZ - camZ) < 2e-3 &&
    Math.abs(view.fwdX - camFX) < 2e-4 &&
    Math.abs(view.fwdY - camFY) < 2e-4 &&
    Math.abs(view.fwdZ - camFZ) < 2e-4 &&
    Math.abs(view.fovY - camFov) < 1e-4
  );
}

function ensureGrid(w: number, h: number) {
  cellPx = Math.min(40, Math.max(24, Math.ceil(Math.max(w, h) / 64)));
  const c = Math.max(1, Math.ceil(w / cellPx));
  const r = Math.max(1, Math.ceil(h / cellPx));
  if (c !== cols || r !== rows || items.length < c * r * PER) {
    cols = c;
    rows = r;
    items = new Int32Array(cols * rows * PER);
    depths = new Float32Array(cols * rows * PER);
  }
  items.fill(-1);
}

function reset(scene: Scene | null, view?: FrameView | null, w = 0, h = 0) {
  sawTable = false;
  armAllow(scene);
  builtFor = scene;
  indexed = 0;
  if (scene && view && w >= 2 && h >= 2) {
    ensureGrid(w, h);
    camX = view.eyeX;
    camY = view.eyeY;
    camZ = view.eyeZ;
    camFX = view.fwdX;
    camFY = view.fwdY;
    camFZ = view.fwdZ;
    camFov = view.fovY;
    camW = w;
    camH = h;
  } else {
    camX = Number.NaN;
    camW = 0;
    camH = 0;
    if (items.length) items.fill(-1);
  }
}

function insert(cell: number, gi: number, depth: number, large: boolean) {
  const base = cell * PER + (large ? PER_S : 0);
  const nslot = large ? PER_L : PER_S;
  let free = -1;
  let worst = -1;
  let worstD = -1;
  for (let k = 0; k < nslot; k++) {
    const cur = items[base + k];
    if (cur < 0) {
      free = k;
      break;
    }
    if (depths[base + k] > worstD) {
      worstD = depths[base + k];
      worst = k;
    }
  }
  if (free >= 0) {
    items[base + free] = gi;
    depths[base + free] = depth;
    return;
  }
  if (worst >= 0 && depth < worstD) {
    items[base + worst] = gi;
    depths[base + worst] = depth;
  }
}

/** Project labelled splats into a screen grid. Safe to call every frame. */
export function pumpHoverIndex(
  scene: Scene | null,
  view?: FrameView | null,
  backingW = 0,
  backingH = 0,
  budget = 48000,
) {
  if (!scene || scene.count <= 0 || !view || backingW < 2 || backingH < 2) {
    if (builtFor) reset(null);
    return;
  }
  const sceneChanged = builtFor !== scene || indexed > scene.count;
  const viewMoved = !sameView(view, backingW, backingH);
  if (sceneChanged || viewMoved) {
    const keepSkipping = moving && viewMoved && !sceneChanged;
    reset(scene, view, backingW, backingH);
    moving = true;
    if (keepSkipping) return;
  } else if (!sawTable && scene.labelTable) {
    armAllow(scene);
    indexed = 0;
    items.fill(-1);
    moving = false;
  } else {
    moving = false;
  }
  const limit = Math.min(scene.count, scene.labeledCount ?? 0);
  const end = Math.min(limit, indexed + budget);
  const ids = scene.instanceIds;
  const pos = scene.positions;
  const opac = scene.opacities;
  const fy = (backingH * 0.5) / Math.tan(view.fovY * 0.5);
  const margin = 48;
  for (let i = indexed; i < end; i++) {
    const id = ids[i];
    if (!id || !allow[id]) continue;
    const alpha = opac[i];
    if (alpha < 0.02) continue;
    const p = i * 3;
    const wx = pos[p] - view.eyeX;
    const wy = pos[p + 1] - view.eyeY;
    const wz = pos[p + 2] - view.eyeZ;
    const depth = wx * view.fwdX + wy * view.fwdY + wz * view.fwdZ;
    if (depth < 0.15) continue;
    const cx = wx * view.rightX + wy * view.rightY + wz * view.rightZ;
    const cy = wx * view.upX + wy * view.upY + wz * view.upZ;
    const sx = backingW * 0.5 + (fy * cx) / depth;
    const sy = backingH * 0.5 - (fy * cy) / depth;
    if (sx < -margin || sy < -margin || sx >= backingW + margin || sy >= backingH + margin) continue;
    const c = Math.min(cols - 1, Math.max(0, (sx / cellPx) | 0));
    const r = Math.min(rows - 1, Math.max(0, (sy / cellPx) | 0));
    insert(r * cols + c, i, depth, largeId[id] === 1);
  }
  indexed = end;
}

const SKIP = new Set(["other", "background", "unlabelled", "unlabeled", "wall", "walls", "ceiling"]);

export function labelName(scene: Scene, id: number): string | null {
  if (id <= 0) return null;
  const rec = scene.labelTable?.labels[id];
  const raw = rec?.name || scene.instances[id]?.label || "";
  const name = raw.trim();
  if (!name || SKIP.has(name.toLowerCase())) return null;
  const count = rec?.count ?? scene.instances[id]?.count;
  if (count !== undefined && count < 50) return null;
  return name;
}

export function hoverIndexReady(scene: Scene | null): boolean {
  if (!scene || builtFor !== scene) return false;
  const limit = Math.min(scene.count, scene.labeledCount ?? 0);
  return limit > 0 && indexed >= limit;
}

export interface HoverHit {
  id: number;
  name: string;
}

/** Front-to-back label alpha. Glass in front of a surface wins before the surface does. */
export function pickHover(
  scene: Scene,
  view: FrameView,
  pxCss: number,
  pyCss: number,
  backingW: number,
  backingH: number,
  clientW: number,
  clientH: number,
  preferId = 0,
): HoverHit | null {
  if (!scene.count || indexed <= 0 || builtFor !== scene || !sameView(view, backingW, backingH)) return null;
  const dpr = backingW / Math.max(1, clientW);
  const px = pxCss * dpr;
  const py = pyCss * dpr;
  const width = backingW;
  const height = backingH;
  const xndc = (px / width) * 2 - 1;
  const yndc = 1 - (py / height) * 2;
  const aspect = width / height;
  const tan = Math.tan(view.fovY * 0.5);
  let dx = view.fwdX + view.rightX * xndc * tan * aspect + view.upX * yndc * tan;
  let dy = view.fwdY + view.rightY * xndc * tan * aspect + view.upY * yndc * tan;
  let dz = view.fwdZ + view.rightZ * xndc * tan * aspect + view.upZ * yndc * tan;
  const len = Math.hypot(dx, dy, dz) || 1;
  dx /= len;
  dy /= len;
  dz /= len;
  const pos = scene.positions;
  const ids = scene.instanceIds;
  const opac = scene.opacities;
  const rad = 16 * dpr;
  const holdRad = 28 * dpr;
  if (seen.length < scene.count) seen = new Uint32Array(scene.count);
  stamp = stamp >= 0xfffffff0 ? 1 : stamp + 1;
  if (stamp === 1) seen.fill(0);
  let n = 0;
  const ring = Math.max(1, Math.ceil(holdRad / Math.max(1, cellPx)));
  const c0 = Math.min(cols - 1, Math.max(0, (px / cellPx) | 0));
  const r0 = Math.min(rows - 1, Math.max(0, (py / cellPx) | 0));
  for (let oy = -ring; oy <= ring; oy++) {
    for (let ox = -ring; ox <= ring; ox++) {
      const c = c0 + ox;
      const r = r0 + oy;
      if (c < 0 || r < 0 || c >= cols || r >= rows) continue;
      const base = (r * cols + c) * PER;
      for (let k = 0; k < PER; k++) {
        const gi = items[base + k];
        if (gi < 0 || gi >= scene.count || seen[gi] === stamp) continue;
        const nameId = ids[gi] || 0;
        if (!allow[nameId]) continue;
        const opacity = opac[gi];
        if (opacity < 0.015) continue;
        const p = gi * 3;
        const vx = pos[p] - view.eyeX;
        const vy = pos[p + 1] - view.eyeY;
        const vz = pos[p + 2] - view.eyeZ;
        const depth = vx * dx + vy * dy + vz * dz;
        if (depth < 0.12) continue;
        const ex = vx - dx * depth;
        const ey = vy - dy * depth;
        const ez = vz - dz * depth;
        const dist = Math.hypot(ex, ey, ez);
        const pxWorld = (2 * depth * tan) / height;
        const spx = dist / Math.max(1e-6, pxWorld);
        if (spx > holdRad) continue;
        let alpha: number;
        if (spx <= rad) alpha = Math.min(0.92, opacity);
        else {
          const weight = gaussianWeight(scene, gi, ex, ey, ez);
          if (weight < 0.05) continue;
          alpha = Math.min(0.92, opacity * weight);
        }
        if (alpha < 0.004) continue;
        seen[gi] = stamp;
        if (n < MAX_CAND) {
          candD[n] = depth;
          candA[n] = alpha;
          candL[n] = nameId;
          candP[n] = spx;
          n++;
        } else {
          let far = 0;
          for (let i = 1; i < MAX_CAND; i++) if (candD[i] > candD[far]) far = i;
          if (depth < candD[far]) {
            candD[far] = depth;
            candA[far] = alpha;
            candL[far] = nameId;
            candP[far] = spx;
          }
        }
      }
    }
  }
  if (!n) return null;
  const order = candOrder;
  order.length = n;
  for (let i = 0; i < n; i++) order[i] = i;
  order.sort((a, b) => candD[a] - candD[b]);
  acc.fill(0);
  let trans = 1;
  let winner = 0;
  let largeDepth = Infinity;
  for (let i = 0; i < n && trans > 0.02; i++) {
    const at = order[i];
    const id = candL[at];
    const alpha = candA[at];
    if (alpha < 0.004) continue;
    acc[id] += trans * alpha;
    trans *= 1 - alpha;
    if (!winner && acc[id] >= 0.15) {
      winner = id;
    }
    const name = labelName(scene, id);
    if (name && LARGE.has(name.toLowerCase()) && candD[at] < largeDepth) largeDepth = candD[at];
  }
  let smallId = 0;
  let smallAcc = 0;
  let frontId = 0;
  let frontAcc = 0;
  for (let id = 1; id < acc.length; id++) {
    if (acc[id] <= 0) continue;
    const name = labelName(scene, id);
    if (!name || LARGE.has(name.toLowerCase())) continue;
    if (acc[id] > smallAcc) {
      smallAcc = acc[id];
      smallId = id;
    }
    if (largeDepth < Infinity) {
      for (let i = 0; i < n; i++) {
        if (candL[i] === id && candD[i] < largeDepth - 0.01 && acc[id] >= frontAcc) {
          frontId = id;
          frontAcc = acc[id];
          break;
        }
      }
    }
  }
  const winnerName = winner ? labelName(scene, winner) : null;
  const winnerLarge = Boolean(winnerName && LARGE.has(winnerName.toLowerCase()));
  if ((winnerLarge || !winner) && smallAcc >= 0.08) winner = smallId;
  else if ((winnerLarge || !winner) && frontId) winner = frontId;
  const prefer = preferId ? labelName(scene, preferId) : null;
  if (prefer && acc[preferId] >= 0.05) {
    let holdPx = Infinity;
    for (let i = 0; i < n; i++) if (candL[i] === preferId && candP[i] < holdPx) holdPx = candP[i];
    const preferLarge = LARGE.has(prefer.toLowerCase());
    const nextName = winner ? labelName(scene, winner) : null;
    const nextLarge = Boolean(nextName && LARGE.has(nextName.toLowerCase()));
    if (holdPx <= holdRad && (!winner || winner === preferId || (preferLarge === nextLarge && acc[preferId] + 0.06 >= acc[winner]))) {
      if (!(preferLarge && !nextLarge)) return { id: preferId, name: prefer };
    }
  }
  if (!winner) return null;
  const name = labelName(scene, winner);
  if (!name) return null;
  return { id: winner, name };
}

const LARGE = new Set([
  "table",
  "desk",
  "floor",
  "carpet",
  "rug",
  "countertop",
  "counter",
  "wall",
  "walls",
  "ceiling",
  "other",
  "ground",
  "background",
]);

const MAX_CAND = 160;
const candD = new Float32Array(MAX_CAND);
const candA = new Float32Array(MAX_CAND);
const candL = new Uint16Array(MAX_CAND);
const candP = new Float32Array(MAX_CAND);
const candOrder: number[] = [];
const acc = new Float32Array(256);
let seen = new Uint32Array(0);
let stamp = 0;

function gaussianWeight(scene: Scene, gi: number, ex: number, ey: number, ez: number) {
  const cov = scene.cov;
  const o = gi * 6;
  if (!cov || cov.length < o + 6) return 0;
  const a = cov[o];
  const b = cov[o + 1];
  const c = cov[o + 2];
  const d = cov[o + 3];
  const e = cov[o + 4];
  const f = cov[o + 5];
  const det = a * (d * f - e * e) - b * (b * f - c * e) + c * (b * e - d * c);
  if (!(det > 1e-14)) return 0;
  const inv = 1 / det;
  const ia = (d * f - e * e) * inv;
  const ib = (c * e - b * f) * inv;
  const ic = (b * e - d * c) * inv;
  const id = (a * f - c * c) * inv;
  const ie = (b * c - a * e) * inv;
  const ig = (a * d - b * b) * inv;
  const q = ex * (ia * ex + ib * ey + ic * ez) + ey * (ib * ex + id * ey + ie * ez) + ez * (ic * ex + ie * ey + ig * ez);
  if (!(q >= 0) || q > 16) return 0;
  return Math.exp(-0.5 * q);
}
