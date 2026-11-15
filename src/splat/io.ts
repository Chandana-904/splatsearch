import { COLORS, LATENT_DIM, writeLatent, type ClassName, type ColorName, type MaterialName } from "@/splat/basis";
import { emptyLanguageScene, type Scene } from "@/splat/scene";
import { buffers } from "@/splat/query";
import { runtime } from "@/splat/runtime";

const SH_C0 = 0.28209479177387814;

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function covFrom(sx: number, sy: number, sz: number, qx: number, qy: number, qz: number, qw: number, dst: Float32Array, o: number) {
  const n = Math.hypot(qx, qy, qz, qw) || 1;
  const x = qx / n;
  const y = qy / n;
  const z = qz / n;
  const w = qw / n;
  const xx = x * x;
  const yy = y * y;
  const zz = z * z;
  const xy = x * y;
  const xz = x * z;
  const yz = y * z;
  const wx = w * x;
  const wy = w * y;
  const wz = w * z;
  const r00 = 1 - 2 * (yy + zz);
  const r01 = 2 * (xy - wz);
  const r02 = 2 * (xz + wy);
  const r10 = 2 * (xy + wz);
  const r11 = 1 - 2 * (xx + zz);
  const r12 = 2 * (yz - wx);
  const r20 = 2 * (xz - wy);
  const r21 = 2 * (yz + wx);
  const r22 = 1 - 2 * (xx + yy);
  const m00 = r00 * sx;
  const m01 = r01 * sy;
  const m02 = r02 * sz;
  const m10 = r10 * sx;
  const m11 = r11 * sy;
  const m12 = r12 * sz;
  const m20 = r20 * sx;
  const m21 = r21 * sy;
  const m22 = r22 * sz;
  dst[o] = m00 * m00 + m01 * m01 + m02 * m02;
  dst[o + 1] = m00 * m10 + m01 * m11 + m02 * m12;
  dst[o + 2] = m00 * m20 + m01 * m21 + m02 * m22;
  dst[o + 3] = m10 * m10 + m11 * m11 + m12 * m12;
  dst[o + 4] = m10 * m20 + m11 * m21 + m12 * m22;
  dst[o + 5] = m20 * m20 + m21 * m21 + m22 * m22;
}

type Prop = { name: string; size: number; read: (view: DataView, offset: number) => number };

function propType(type: string): { size: number; read: (view: DataView, offset: number) => number } | null {
  switch (type) {
    case "float":
    case "float32":
      return { size: 4, read: (v, o) => v.getFloat32(o, true) };
    case "double":
    case "float64":
      return { size: 8, read: (v, o) => v.getFloat64(o, true) };
    case "uchar":
    case "uint8":
      return { size: 1, read: (v, o) => v.getUint8(o) };
    case "char":
    case "int8":
      return { size: 1, read: (v, o) => v.getInt8(o) };
    case "ushort":
    case "uint16":
      return { size: 2, read: (v, o) => v.getUint16(o, true) };
    case "short":
    case "int16":
      return { size: 2, read: (v, o) => v.getInt16(o, true) };
    case "uint":
    case "uint32":
      return { size: 4, read: (v, o) => v.getUint32(o, true) };
    case "int":
    case "int32":
      return { size: 4, read: (v, o) => v.getInt32(o, true) };
    default:
      return null;
  }
}

export function sceneFromPly(buffer: ArrayBuffer, name: string): Scene {
  const bytes = new Uint8Array(buffer);
  let headerEnd = 0;
  const marker = "end_header";
  for (let i = 0; i < Math.min(bytes.length, 2_000_000) - marker.length; i++) {
    let ok = true;
    for (let k = 0; k < marker.length; k++) {
      if (bytes[i + k] !== marker.charCodeAt(k)) {
        ok = false;
        break;
      }
    }
    if (ok) {
      headerEnd = i + marker.length;
      if (bytes[headerEnd] === 13) headerEnd++;
      if (bytes[headerEnd] === 10) headerEnd++;
      break;
    }
  }
  const header = new TextDecoder().decode(bytes.subarray(0, headerEnd));
  const countMatch = header.match(/element vertex\s+(\d+)/);
  const count = countMatch ? Number(countMatch[1]) : 0;
  if (!count) throw new Error("PLY has no vertices.");
  const binary = /format\s+binary_little_endian/.test(header);
  const props: Prop[] = [];
  let stride = 0;
  for (const line of header.split(/\r?\n/)) {
    const m = line.match(/^property\s+(\w+)\s+(\w+)/);
    if (!m) continue;
    const spec = propType(m[1]);
    if (!spec) continue;
    props.push({ name: m[2], size: spec.size, read: spec.read });
    stride += spec.size;
  }
  const step = Math.max(1, Math.ceil(count / 40000));
  const n = Math.ceil(count / step);
  const positions = new Float32Array(n * 3);
  const scales = new Float32Array(n * 3);
  const colors = new Float32Array(n * 3);
  const opacities = new Float32Array(n);
  const cov = new Float32Array(n * 6);
  const rots = new Float32Array(n * 4);
  const view = new DataView(buffer);
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;
  let w = 0;
  const idx = (prop: string) => props.findIndex((p) => p.name === prop);
  const ix = idx("x");
  const iy = idx("y");
  const iz = idx("z");
  if (ix < 0 || iy < 0 || iz < 0) throw new Error("PLY is missing x y z.");
  const offsets: number[] = [];
  let cursor = 0;
  for (const p of props) {
    offsets.push(cursor);
    cursor += p.size;
  }
  const readAt = (base: number, prop: string, fallback: number) => {
    const i = idx(prop);
    if (i < 0) return fallback;
    return props[i].read(view, base + offsets[i]);
  };

  if (!binary) {
    const body = new TextDecoder().decode(bytes.subarray(headerEnd));
    const lines = body.split(/\r?\n/).filter((l) => l.trim().length > 0);
    let out = 0;
    for (let i = 0; i < lines.length && out < n; i += step) {
      const parts = lines[i].trim().split(/\s+/).map(Number);
      const map = (prop: string, fallback: number) => {
        const iProp = idx(prop);
        return iProp >= 0 && Number.isFinite(parts[iProp]) ? parts[iProp] : fallback;
      };
      w = pushVert(out, map, positions, scales, colors, opacities, cov, rots, (x, y, z) => {
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        minZ = Math.min(minZ, z);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
        maxZ = Math.max(maxZ, z);
      });
      out++;
    }
    return finish(name, out, positions, scales, colors, opacities, cov, rots, minX, minY, minZ, maxX, maxY, maxZ);
  }

  let out = 0;
  for (let i = 0; i < count && out < n; i += step) {
    const base = headerEnd + i * stride;
    if (base + stride > buffer.byteLength) break;
    const map = (prop: string, fallback: number) => readAt(base, prop, fallback);
    pushVert(out, map, positions, scales, colors, opacities, cov, rots, (x, y, z) => {
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      minZ = Math.min(minZ, z);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
      maxZ = Math.max(maxZ, z);
    });
    out++;
  }
  void w;
  return finish(name, out, positions, scales, colors, opacities, cov, rots, minX, minY, minZ, maxX, maxY, maxZ);
}

function pushVert(
  out: number,
  map: (prop: string, fallback: number) => number,
  positions: Float32Array,
  scales: Float32Array,
  colors: Float32Array,
  opacities: Float32Array,
  cov: Float32Array,
  rots: Float32Array,
  bounds: (x: number, y: number, z: number) => void,
) {
  const x = map("x", 0);
  const y = map("y", 0);
  const z = map("z", 0);
  let r = map("red", -1);
  let g = map("green", -1);
  let b = map("blue", -1);
  if (r < 0) {
    r = map("f_dc_0", 0) * SH_C0 + 0.5;
    g = map("f_dc_1", 0) * SH_C0 + 0.5;
    b = map("f_dc_2", 0) * SH_C0 + 0.5;
  } else if (r > 1 || g > 1 || b > 1) {
    r /= 255;
    g /= 255;
    b /= 255;
  }
  let sx = map("scale_0", 0.03);
  let sy = map("scale_1", sx);
  let sz = map("scale_2", sx);
  if (sx < 0 || sy < 0 || sz < 0) {
    sx = Math.exp(sx);
    sy = Math.exp(sy);
    sz = Math.exp(sz);
  }
  sx = Math.min(Math.abs(sx) || 0.02, 0.5);
  sy = Math.min(Math.abs(sy) || 0.02, 0.5);
  sz = Math.min(Math.abs(sz) || 0.02, 0.5);
  let opacity = map("opacity", 0.8);
  if (opacity < 0 || opacity > 1) opacity = 1 / (1 + Math.exp(-opacity));
  const o3 = out * 3;
  positions[o3] = x;
  positions[o3 + 1] = y;
  positions[o3 + 2] = z;
  scales[o3] = sx;
  scales[o3 + 1] = sy;
  scales[o3 + 2] = sz;
  colors[o3] = Math.max(0, Math.min(1, r));
  colors[o3 + 1] = Math.max(0, Math.min(1, g));
  colors[o3 + 2] = Math.max(0, Math.min(1, b));
  opacities[out] = Math.max(0.05, Math.min(1, opacity));
  const qx = map("rot_1", 0);
  const qy = map("rot_2", 0);
  const qz = map("rot_3", 0);
  const qw = map("rot_0", 1);
  const r4 = out * 4;
  rots[r4] = qx;
  rots[r4 + 1] = qy;
  rots[r4 + 2] = qz;
  rots[r4 + 3] = qw;
  covFrom(sx, sy, sz, qx, qy, qz, qw, cov, out * 6);
  bounds(x, y, z);
  return out;
}

function finish(
  name: string,
  n: number,
  positions: Float32Array,
  scales: Float32Array,
  colors: Float32Array,
  opacities: Float32Array,
  cov: Float32Array,
  rots: Float32Array,
  minX: number,
  minY: number,
  minZ: number,
  maxX: number,
  maxY: number,
  maxZ: number,
  kind: "ply" | "splat" = "ply",
  options?: ParseSplatOptions,
): Scene {
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const cz = (minZ + maxZ) / 2;
  const span = Math.max(maxX - minX, maxY - minY, maxZ - minZ, 0.5);
  const splat = kind === "splat";
  const shell = emptyLanguageScene({
    id: `${splat ? "splat" : "ply"}-${name.replace(/\W+/g, "-").toLowerCase()}`,
    name: name.replace(splat ? /\.splat$/i : /\.ply$/i, ""),
    blurb: splat
      ? "Imported .splat (Splatware / web Gaussian). Solid view + browser language field ready."
      : "Imported 3D Gaussian splat. RGB orbit is live. This file has no language field yet.",
    count: n,
    positions: positions.slice(0, n * 3),
    scales: scales.slice(0, n * 3),
    colors: colors.slice(0, n * 3),
    opacities: opacities.slice(0, n),
    cov: cov.slice(0, n * 6),
    homeEye: [cx, cy + span * 0.15, cz + span * 0.9],
    homeTarget: [cx, cy, cz],
  });
  shell.source = kind;
  if (!options?.keepScales) ensureSolidScales(shell, rots);
  if (options?.skipLanguage) return shell;
  return embedLanguageOnPly(shell);
}

export interface ParseSplatOptions {
  /** Cap imported splats. Infinity keeps every Gaussian. Default 40_000. */
  maxCount?: number;
  /** Do not run ensureSolidScales. Scales are already world-space. */
  keepScales?: boolean;
  /** Do not bake a browser language field. */
  skipLanguage?: boolean;
}

/** antimatter15 / Splatware .splat: 32 bytes, little-endian, xyz + linear scale + RGBA + quat wxyz. */
export function parseSplat(buffer: ArrayBuffer, name: string, options: ParseSplatOptions = {}): Scene {
  if (buffer.byteLength % 32 !== 0) {
    throw new Error("This .splat file is truncated — byte length must be a multiple of 32.");
  }
  const count = buffer.byteLength / 32;
  if (count === 0) throw new Error("This .splat file has no Gaussians.");
  const cap = options.maxCount ?? 40_000;
  const step = Number.isFinite(cap) ? Math.max(1, Math.ceil(count / cap)) : 1;
  const n = Math.ceil(count / step);
  const positions = new Float32Array(n * 3);
  const scales = new Float32Array(n * 3);
  const colors = new Float32Array(n * 3);
  const opacities = new Float32Array(n);
  const cov = new Float32Array(n * 6);
  const rots = new Float32Array(n * 4);
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;
  let out = 0;
  for (let i = 0; i < count && out < n; i += step) {
    const base = i * 32;
    const x = view.getFloat32(base, true);
    const y = view.getFloat32(base + 4, true);
    const z = view.getFloat32(base + 8, true);
    let sx = view.getFloat32(base + 12, true);
    let sy = view.getFloat32(base + 16, true);
    let sz = view.getFloat32(base + 20, true);
    if (!options.keepScales) {
      if (sx < 0) sx = Math.exp(sx);
      if (sy < 0) sy = Math.exp(sy);
      if (sz < 0) sz = Math.exp(sz);
    }
    sx = Math.min(Math.abs(sx) || (options.keepScales ? 0 : 0.02), 0.5);
    sy = Math.min(Math.abs(sy) || (options.keepScales ? 0 : 0.02), 0.5);
    sz = Math.min(Math.abs(sz) || (options.keepScales ? 0 : 0.02), 0.5);
    const o3 = out * 3;
    positions[o3] = x;
    positions[o3 + 1] = y;
    positions[o3 + 2] = z;
    scales[o3] = sx;
    scales[o3 + 1] = sy;
    scales[o3 + 2] = sz;
    colors[o3] = bytes[base + 24] / 255;
    colors[o3 + 1] = bytes[base + 25] / 255;
    colors[o3 + 2] = bytes[base + 26] / 255;
    opacities[out] = options.keepScales
      ? Math.max(0, Math.min(1, bytes[base + 27] / 255))
      : Math.max(0.05, Math.min(1, bytes[base + 27] / 255));
    const qw = (bytes[base + 28] - 128) / 128;
    const qx = (bytes[base + 29] - 128) / 128;
    const qy = (bytes[base + 30] - 128) / 128;
    const qz = (bytes[base + 31] - 128) / 128;
    const r4 = out * 4;
    rots[r4] = qx;
    rots[r4 + 1] = qy;
    rots[r4 + 2] = qz;
    rots[r4 + 3] = qw;
    covFrom(sx, sy, sz, qx, qy, qz, qw, cov, out * 6);
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (z < minZ) minZ = z;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
    if (z > maxZ) maxZ = z;
    out++;
  }
  return finish(name, out, positions, scales, colors, opacities, cov, rots, minX, minY, minZ, maxX, maxY, maxZ, "splat", options);
}

const COLOR_RGB: Record<ColorName, [number, number, number]> = {
  red: [0.78, 0.16, 0.12],
  orange: [0.86, 0.48, 0.14],
  yellow: [0.9, 0.82, 0.28],
  green: [0.24, 0.58, 0.24],
  blue: [0.18, 0.34, 0.68],
  cyan: [0.4, 0.78, 0.86],
  pink: [0.86, 0.42, 0.55],
  white: [0.92, 0.91, 0.88],
  black: [0.1, 0.1, 0.11],
  brown: [0.5, 0.32, 0.16],
  gray: [0.55, 0.55, 0.52],
  teal: [0.16, 0.46, 0.42],
};

function nearestColor(r: number, g: number, b: number): ColorName {
  let best: ColorName = "gray";
  let bestD = Infinity;
  for (const name of COLORS) {
    const c = COLOR_RGB[name];
    const d = (r - c[0]) * (r - c[0]) + (g - c[1]) * (g - c[1]) + (b - c[2]) * (b - c[2]);
    if (d < bestD) {
      bestD = d;
      best = name;
    }
  }
  return best;
}

function colorBucket(r: number, g: number, b: number): number {
  switch (nearestColor(r, g, b)) {
    case "black":
      return 0;
    case "white":
    case "gray":
      return 1;
    case "red":
    case "pink":
      return 2;
    case "orange":
    case "yellow":
      return 3;
    case "green":
    case "teal":
      return 4;
    case "blue":
      return 5;
    case "cyan":
      return 6;
    default:
      return 7;
  }
}

function guessClass(
  dx: number,
  dy: number,
  dz: number,
  cy: number,
  minY: number,
  maxY: number,
  extent: number,
  color: ColorName,
): ClassName {
  const horiz = Math.max(dx, dz);
  const thin = Math.min(dx, dz);
  const above = cy - minY;
  const yNorm = above / Math.max(maxY - minY, 1e-4);
  const flat = dy < Math.max(horiz * 0.35, extent * 0.035) && dy < extent * 0.22;
  const slab = thin < extent * 0.12 && Math.max(dx, dz) > extent * 0.28 && dy > extent * 0.22;
  const tallThin = dy > horiz * 1.15 && dy > extent * 0.12 && thin < extent * 0.22;
  const small = horiz < extent * 0.1 && dy < extent * 0.12;

  if (small) {
    if (color === "green" || color === "teal") return "plant";
    if (color === "yellow" || color === "orange") return "lamp";
    if (color === "red" || color === "pink") return dy >= horiz * 0.45 ? "mug" : "apple";
    if (color === "white" || color === "gray") return dy > horiz ? "vase" : "mug";
    if (color === "black" || color === "blue") return dy > horiz * 0.8 ? "bottle" : "mug";
    if (color === "brown") return dy > horiz * 0.8 ? "chair" : "book";
    return "book";
  }
  if (tallThin) {
    if (color === "yellow" || color === "white" || color === "orange") return "lamp";
    return "plant";
  }
  if (yNorm > 0.84 && flat && horiz > extent * 0.28) return "ceiling";
  if (slab && yNorm > 0.12) return color === "cyan" ? "window" : "wall";
  if (flat && above <= extent * 0.08) return "floor";
  if (flat && above < extent * 0.16) return horiz > extent * 0.2 ? "floor" : "rug";
  if (flat && above < extent * 0.62) {
    if ((color === "brown" || color === "orange") && horiz > extent * 0.45) return "desk";
    return "table";
  }
  if ((color === "black" || color === "blue") && dy > horiz * 0.4 && horiz < extent * 0.45) {
    return horiz > extent * 0.16 ? "tv" : "monitor";
  }
  if (color === "green" || color === "teal") return "plant";
  if (horiz > extent * 0.3 && dy < extent * 0.4 && yNorm < 0.55) return "sofa";
  if (color === "brown" || color === "orange") return dy > horiz ? "chair" : "shelf";
  return "chair";
}

function guessMaterial(color: ColorName, className: ClassName): MaterialName {
  if (className === "window" || className === "bottle" || className === "vase" || className === "mug" || className === "tv" || className === "monitor") {
    return "glass";
  }
  if (color === "brown" || color === "orange" || className === "table" || className === "desk" || className === "shelf" || className === "chair" || className === "floor") {
    return "wood";
  }
  if (className === "sofa" || className === "cushion" || className === "rug" || className === "pillow" || color === "pink" || color === "teal") {
    return "fabric";
  }
  if (color === "blue" || color === "white") return "glass";
  return "metal";
}

/** Lift pin-dot 3DGS scales so an imported room reads as solid anisotropic splats. */
export function ensureSolidScales(scene: Scene, rots?: Float32Array) {
  const n = scene.count;
  if (n === 0) return;
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;
  const samples = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const o = i * 3;
    const x = scene.positions[o];
    const y = scene.positions[o + 1];
    const z = scene.positions[o + 2];
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (z < minZ) minZ = z;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
    if (z > maxZ) maxZ = z;
    samples[o] = scene.scales[o];
    samples[o + 1] = scene.scales[o + 1];
    samples[o + 2] = scene.scales[o + 2];
  }
  const extent = Math.max(maxX - minX, maxY - minY, maxZ - minZ, 1e-3);
  const sorted = Array.from(samples).sort((a, b) => a - b);
  const median = sorted[sorted.length >> 1] || 1e-4;
  const target = Math.min(0.08, Math.max(0.02, extent * 0.012));
  const boost = median < target * 0.55 ? target / Math.max(median, 1e-6) : 1;
  const floor = extent * 0.004;
  for (let i = 0; i < n; i++) {
    const o = i * 3;
    const sx = Math.min(0.5, Math.max(floor, scene.scales[o] * boost));
    const sy = Math.min(0.5, Math.max(floor, scene.scales[o + 1] * boost));
    const sz = Math.min(0.5, Math.max(floor, scene.scales[o + 2] * boost));
    scene.scales[o] = sx;
    scene.scales[o + 1] = sy;
    scene.scales[o + 2] = sz;
    const r = i * 4;
    const qx = rots && r + 3 < rots.length ? rots[r] : 0;
    const qy = rots && r + 3 < rots.length ? rots[r + 1] : 0;
    const qz = rots && r + 3 < rots.length ? rots[r + 2] : 0;
    const qw = rots && r + 3 < rots.length ? rots[r + 3] : 1;
    covFrom(sx, sy, sz, qx, qy, qz, qw, scene.cov, i * 6);
  }
}

interface Cluster {
  indices: number[];
  sx: number;
  sy: number;
  sz: number;
  sr: number;
  sg: number;
  sb: number;
  min: [number, number, number];
  max: [number, number, number];
}

function clusterCentroid(c: Cluster): [number, number, number] {
  const n = Math.max(1, c.indices.length);
  return [c.sx / n, c.sy / n, c.sz / n];
}

function dist2(a: [number, number, number], b: [number, number, number]) {
  const dx = a[0] - b[0];
  const dy = a[1] - b[1];
  const dz = a[2] - b[2];
  return dx * dx + dy * dy + dz * dz;
}

function fillCluster(scene: Scene, indices: number[]): Cluster {
  const c: Cluster = {
    indices,
    sx: 0,
    sy: 0,
    sz: 0,
    sr: 0,
    sg: 0,
    sb: 0,
    min: [Infinity, Infinity, Infinity],
    max: [-Infinity, -Infinity, -Infinity],
  };
  for (const i of indices) {
    const o = i * 3;
    const x = scene.positions[o];
    const y = scene.positions[o + 1];
    const z = scene.positions[o + 2];
    c.sx += x;
    c.sy += y;
    c.sz += z;
    c.sr += scene.colors[o];
    c.sg += scene.colors[o + 1];
    c.sb += scene.colors[o + 2];
    if (x < c.min[0]) c.min[0] = x;
    if (y < c.min[1]) c.min[1] = y;
    if (z < c.min[2]) c.min[2] = z;
    if (x > c.max[0]) c.max[0] = x;
    if (y > c.max[1]) c.max[1] = y;
    if (z > c.max[2]) c.max[2] = z;
  }
  return c;
}

function absorbCluster(into: Cluster, from: Cluster) {
  if (into === from) return;
  into.indices = into.indices.concat(from.indices);
  into.sx += from.sx;
  into.sy += from.sy;
  into.sz += from.sz;
  into.sr += from.sr;
  into.sg += from.sg;
  into.sb += from.sb;
  for (let k = 0; k < 3; k++) {
    if (from.min[k] < into.min[k]) into.min[k] = from.min[k];
    if (from.max[k] > into.max[k]) into.max[k] = from.max[k];
  }
}

function splitCluster(scene: Scene, cell: Cluster): [Cluster, Cluster] | null {
  if (cell.indices.length < 16) return null;
  const dx = cell.max[0] - cell.min[0];
  const dy = cell.max[1] - cell.min[1];
  const dz = cell.max[2] - cell.min[2];
  let axis = 0;
  if (dy >= dx && dy >= dz) axis = 1;
  else if (dz >= dx && dz >= dy) axis = 2;
  const values = cell.indices.map((i) => scene.positions[i * 3 + axis]);
  values.sort((a, b) => a - b);
  const mid = values[values.length >> 1];
  const left: number[] = [];
  const right: number[] = [];
  for (const i of cell.indices) {
    if (scene.positions[i * 3 + axis] <= mid) left.push(i);
    else right.push(i);
  }
  if (left.length < 8 || right.length < 8) return null;
  return [fillCluster(scene, left), fillCluster(scene, right)];
}

function clusterGaussians(scene: Scene): Cluster[] {
  const n = scene.count;
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i < n; i++) {
    const o = i * 3;
    const x = scene.positions[o];
    const y = scene.positions[o + 1];
    const z = scene.positions[o + 2];
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (z < minZ) minZ = z;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
    if (z > maxZ) maxZ = z;
  }
  const extent = Math.max(maxX - minX, maxY - minY, maxZ - minZ, 1e-3);
  const cell = Math.max(extent / 6, 1e-4);
  const buckets = new Map<string, number[]>();
  for (let i = 0; i < n; i++) {
    const o = i * 3;
    const ix = Math.floor(scene.positions[o] / cell);
    const iy = Math.floor(scene.positions[o + 1] / cell);
    const iz = Math.floor(scene.positions[o + 2] / cell);
    const bucket = colorBucket(scene.colors[o], scene.colors[o + 1], scene.colors[o + 2]);
    const key = `${ix}|${iy}|${iz}|${bucket}`;
    const list = buckets.get(key);
    if (list) list.push(i);
    else buckets.set(key, [i]);
  }
  let cells = [...buckets.values()].map((indices) => fillCluster(scene, indices));
  const minCount = Math.max(8, Math.floor(n * 0.0015));
  let guard = 0;
  while (cells.length > 1 && guard++ < 8000) {
    const tooMany = cells.length > 24;
    const undersized = cells.some((c) => c.indices.length < minCount);
    if (!tooMany && !undersized) break;
    cells.sort((a, b) => a.indices.length - b.indices.length);
    const small = cells[0];
    const origin = clusterCentroid(small);
    let bestI = 1;
    let bestD = Infinity;
    for (let i = 1; i < cells.length; i++) {
      const d = dist2(origin, clusterCentroid(cells[i]));
      if (d < bestD) {
        bestD = d;
        bestI = i;
      }
    }
    absorbCluster(cells[bestI], small);
    cells.splice(0, 1);
  }
  guard = 0;
  while (cells.length < 8 && cells.length > 0 && guard++ < 24) {
    cells.sort((a, b) => b.indices.length - a.indices.length);
    const parts = splitCluster(scene, cells[0]);
    if (!parts) break;
    cells.splice(0, 1, parts[0], parts[1]);
  }
  if (cells.length === 0) cells = [fillCluster(scene, Array.from({ length: n }, (_, i) => i))];
  return cells;
}

/** Open-vocab language field for an RGB-only Gaussian splat, clustered in the browser. */
export function embedLanguageOnPly(scene: Scene): Scene {
  const n = scene.count;
  if (n === 0) return scene;
  const rng = mulberry32(scene.count * 17 + 3);
  const cells = clusterGaussians(scene);
  let minY = Infinity;
  let maxY = -Infinity;
  let minX = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i < n; i++) {
    const y = scene.positions[i * 3 + 1];
    const x = scene.positions[i * 3];
    const z = scene.positions[i * 3 + 2];
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  const extent = Math.max(maxX - minX, maxY - minY, maxZ - minZ, 1e-3);
  const latents = new Float32Array(n * LATENT_DIM);
  const instanceIds = new Uint16Array(n);
  const canons: Float32Array[] = [];
  const instances: Scene["instances"] = cells.map((cell, id) => {
    const count = cell.indices.length;
    const centroid = clusterCentroid(cell);
    const meanR = cell.sr / count;
    const meanG = cell.sg / count;
    const meanB = cell.sb / count;
    const colorName = nearestColor(meanR, meanG, meanB);
    const dx = Math.max(cell.max[0] - cell.min[0], 1e-4);
    const dy = Math.max(cell.max[1] - cell.min[1], 1e-4);
    const dz = Math.max(cell.max[2] - cell.min[2], 1e-4);
    const className = guessClass(dx, dy, dz, centroid[1], minY, maxY, extent, colorName);
    const material = guessMaterial(colorName, className);
    const matW = className === "floor" || className === "wall" || className === "ceiling" ? 0.2 : 0.7;
    const canon = new Float32Array(LATENT_DIM);
    writeLatent(canon, 0, [[className, 1]], [[colorName, 0.9]], [[material, matW]], rng);
    canons.push(canon);
    for (const i of cell.indices) {
      writeLatent(latents, i * LATENT_DIM, [[className, 1]], [[colorName, 0.9]], [[material, matW]], rng);
      instanceIds[i] = id;
    }
    return {
      id,
      label: `${colorName} ${className}`,
      className,
      centroid,
      aabbMin: [cell.min[0], cell.min[1], cell.min[2]],
      aabbMax: [cell.max[0], cell.max[1], cell.max[2]],
      count,
      colorName,
      bleed: new Float32Array(LATENT_DIM),
    };
  });
  for (const inst of instances) {
    let best = Infinity;
    let near = -1;
    for (const other of instances) {
      if (other.id === inst.id) continue;
      const d = dist2(inst.centroid, other.centroid);
      if (d < best) {
        best = d;
        near = other.id;
      }
    }
    if (near >= 0) inst.bleed.set(canons[near]);
  }
  const ranked = instances.slice().sort((a, b) => b.count - a.count);
  const chips: string[] = [];
  for (const inst of ranked) {
    if (!chips.includes(inst.label)) chips.push(inst.label);
    if (chips.length === 4) break;
  }
  scene.latents = latents;
  scene.instanceIds = instanceIds;
  scene.instances = instances;
  scene.hasLanguage = true;
  if (scene.source === "splat") {
    scene.blurb = "Imported .splat (Splatware / web Gaussian). Solid view + browser language field ready.";
  } else {
    scene.source = "ply";
    scene.blurb = "Imported splat with browser language field. Search like the examples.";
  }
  scene.chips = chips;
  return scene;
}

export function isolatedPly(scene: Scene): string {
  const norm = buffers.norm;
  const lines = [
    "ply",
    "format ascii 1.0",
    "comment Splat Search isolated subset",
  ];
  const ids: number[] = [];
  for (let i = 0; i < scene.count; i++) {
    if (norm.length === scene.count && norm[i] >= runtime.threshold) ids.push(i);
  }
  lines.push(`element vertex ${ids.length}`, "property float x", "property float y", "property float z");
  lines.push("property float f_dc_0", "property float f_dc_1", "property float f_dc_2");
  lines.push("property float opacity", "property float scale_0", "property float scale_1", "property float scale_2");
  lines.push("property float rot_0", "property float rot_1", "property float rot_2", "property float rot_3", "end_header");
  for (const i of ids) {
    const o = i * 3;
    const r = scene.colors[o];
    const g = scene.colors[o + 1];
    const b = scene.colors[o + 2];
    const a = Math.min(0.99, Math.max(0.01, scene.opacities[i]));
    const logit = Math.log(a / (1 - a));
    lines.push(
      [
        scene.positions[o],
        scene.positions[o + 1],
        scene.positions[o + 2],
        (r - 0.5) / SH_C0,
        (g - 0.5) / SH_C0,
        (b - 0.5) / SH_C0,
        logit,
        Math.log(Math.max(1e-4, scene.scales[o])),
        Math.log(Math.max(1e-4, scene.scales[o + 1])),
        Math.log(Math.max(1e-4, scene.scales[o + 2])),
        1,
        0,
        0,
        0,
      ].join(" "),
    );
  }
  return lines.join("\n");
}

export function downloadText(filename: string, text: string, mime: string) {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export interface ManifestInstance {
  label?: string;
  className?: string;
  color?: string;
  material?: string;
  rgb?: number[];
  center?: number[];
  radius?: number[];
  count?: number;
}

export function sceneFromManifest(data: { name?: string; instances?: ManifestInstance[] }): Scene {
  const instances = data.instances ?? [];
  if (!instances.length) throw new Error("Manifest needs instances.");
  const rng = mulberry32(7);
  const cap = Math.min(8000, instances.reduce((s, inst) => s + (inst.count ?? 80), 0));
  const positions = new Float32Array(cap * 3);
  const scales = new Float32Array(cap * 3);
  const colors = new Float32Array(cap * 3);
  const opacities = new Float32Array(cap);
  const latents = new Float32Array(cap * LATENT_DIM);
  const instanceIds = new Uint16Array(cap);
  const detailT = new Float32Array(cap);
  const scanT = new Float32Array(cap);
  const cov = new Float32Array(cap * 6);
  let n = 0;
  const built: Scene["instances"] = [];
  instances.forEach((inst, id) => {
    const count = Math.min(inst.count ?? 80, cap - n);
    const center = inst.center ?? [0, 0.5, 0];
    const radius = inst.radius ?? [0.08, 0.08, 0.08];
    const rgb = inst.rgb ?? [0.7, 0.7, 0.7];
    const className = inst.className || "mug";
    const color = inst.color || "gray";
    const material = (inst.material || "wood") as MaterialName;
    const latent = new Float32Array(LATENT_DIM);
    writeLatent(latent, 0, [[className, 1]], [[color, 0.8]], [[material, 0.5]], rng);
    const sx0 = n;
    for (let k = 0; k < count; k++) {
      const theta = rng() * Math.PI * 2;
      const phi = Math.acos(2 * rng() - 1);
      const r = Math.cbrt(rng());
      const x = center[0] + Math.sin(phi) * Math.cos(theta) * radius[0] * r;
      const y = center[1] + Math.cos(phi) * radius[1] * r;
      const z = center[2] + Math.sin(phi) * Math.sin(theta) * radius[2] * r;
      const o = n * 3;
      positions[o] = x;
      positions[o + 1] = y;
      positions[o + 2] = z;
      const s = 0.018;
      scales[o] = s;
      scales[o + 1] = s;
      scales[o + 2] = s;
      colors[o] = rgb[0];
      colors[o + 1] = rgb[1];
      colors[o + 2] = rgb[2];
      opacities[n] = 0.9;
      latents.set(latent, n * LATENT_DIM);
      instanceIds[n] = id;
      detailT[n] = 0;
      scanT[n] = 0;
      cov[n * 6] = s * s;
      cov[n * 6 + 3] = s * s;
      cov[n * 6 + 5] = s * s;
      n++;
    }
    let cx = 0;
    let cy = 0;
    let cz = 0;
    for (let i = sx0; i < n; i++) {
      cx += positions[i * 3];
      cy += positions[i * 3 + 1];
      cz += positions[i * 3 + 2];
    }
    const c = Math.max(1, n - sx0);
    built.push({
      id,
      label: inst.label || className,
      className,
      centroid: [cx / c, cy / c, cz / c],
      aabbMin: [center[0] - radius[0], center[1] - radius[1], center[2] - radius[2]],
      aabbMax: [center[0] + radius[0], center[1] + radius[1], center[2] + radius[2]],
      count: c,
      colorName: color,
      bleed: new Float32Array(LATENT_DIM),
    });
  });
  const shell = emptyLanguageScene({
    id: `manifest-${Date.now()}`,
    name: data.name || "Manifest",
    blurb: "Scene manifest with a language basis on each instance.",
    count: n,
    positions: positions.slice(0, n * 3),
    scales: scales.slice(0, n * 3),
    colors: colors.slice(0, n * 3),
    opacities: opacities.slice(0, n),
    cov: cov.slice(0, n * 6),
    homeEye: [0.4, 1.2, 1.6],
    homeTarget: [0, 0.6, 0],
  });
  shell.hasLanguage = true;
  shell.source = "manifest";
  shell.latents = latents.slice(0, n * LATENT_DIM);
  shell.instanceIds = instanceIds.slice(0, n);
  shell.detailT = detailT.slice(0, n);
  shell.scanT = scanT.slice(0, n);
  shell.lastSeen = new Float32Array(n);
  shell.instances = built;
  shell.chips = built.slice(0, 4).map((i) => i.label);
  return shell;
}
