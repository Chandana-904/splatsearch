import { readFileSync } from "node:fs";

const splat = readFileSync("/workspace/public/examples/table/table_app.splat");
const labels = readFileSync("/workspace/public/examples/table/table_app.labels.bin");
const meta = JSON.parse(readFileSync("/workspace/public/examples/table/table.labels.json", "utf8"));
const N = 250000;
const names = new Map(meta.labels.map((r) => [r.id, r.name]));
const pos = new Float32Array(N * 3);
const opac = new Float32Array(N);
const scales = new Float32Array(N * 3);
const id = new Uint8Array(labels.buffer, labels.byteOffset, N);
const view = new DataView(splat.buffer, splat.byteOffset, splat.byteLength);
for (let i = 0; i < N; i++) {
  const b = i * 32;
  const o3 = i * 3;
  pos[o3] = view.getFloat32(b, true);
  pos[o3 + 1] = view.getFloat32(b + 4, true);
  pos[o3 + 2] = view.getFloat32(b + 8, true);
  scales[o3] = Math.abs(view.getFloat32(b + 12, true));
  scales[o3 + 1] = Math.abs(view.getFloat32(b + 16, true));
  scales[o3 + 2] = Math.abs(view.getFloat32(b + 20, true));
  opac[i] = splat[b + 27] / 255;
}
const eye = [-2.171, 5.554, 1.872];
const target = [0.184, 3.32, -0.104];
const fovY = 0.72;
let fwdX = target[0] - eye[0], fwdY = target[1] - eye[1], fwdZ = target[2] - eye[2];
const fl = Math.hypot(fwdX, fwdY, fwdZ);
fwdX /= fl; fwdY /= fl; fwdZ /= fl;
let rightX = fwdY * 0 - fwdZ * 1, rightY = fwdZ * 0 - fwdX * 0, rightZ = fwdX * 1 - fwdY * 0;
const rl = Math.hypot(rightX, rightY, rightZ);
rightX /= rl; rightY /= rl; rightZ /= rl;
const upX = rightY * fwdZ - rightZ * fwdY;
const upY = rightZ * fwdX - rightX * fwdZ;
const upZ = rightX * fwdY - rightY * fwdX;
const W = 1280, H = 720;
const fyp = (H * 0.5) / Math.tan(fovY * 0.5);
const tan = Math.tan(fovY * 0.5);
const SKIP = new Set(["other", "wall", "walls", "ceiling", "background", "unlabelled", "unlabeled"]);
const LARGE = new Set(["table", "desk", "floor", "carpet", "wall", "walls", "ceiling", "other", "ground", "background"]);
const counts = new Map();
for (let i = 0; i < N; i++) counts.set(id[i], (counts.get(id[i]) || 0) + 1);
const allow = (lid) => {
  const name = names.get(lid) || "";
  return Boolean(name) && !SKIP.has(name.toLowerCase()) && (counts.get(lid) || 0) >= 50;
};
const isLarge = (lid) => LARGE.has((names.get(lid) || "").toLowerCase());

const cellPx = 32;
const PER_S = 20;
const PER_L = 8;
const PER = PER_S + PER_L;
const cols = Math.ceil(W / cellPx);
const rows = Math.ceil(H / cellPx);
const items = new Int32Array(cols * rows * PER);
const depths = new Float32Array(cols * rows * PER);
items.fill(-1);

function project(i) {
  const o = i * 3;
  const wx = pos[o] - eye[0], wy = pos[o + 1] - eye[1], wz = pos[o + 2] - eye[2];
  const cx = wx * rightX + wy * rightY + wz * rightZ;
  const cy = wx * upX + wy * upY + wz * upZ;
  const cz = wx * fwdX + wy * fwdY + wz * fwdZ;
  if (cz < 0.15) return null;
  return { x: W * 0.5 + (fyp * cx) / cz, y: H * 0.5 - (fyp * cy) / cz, z: cz };
}
function insert(cell, gi, depth, large) {
  const base = cell * PER + (large ? PER_S : 0);
  const nslot = large ? PER_L : PER_S;
  let free = -1, worst = -1, worstD = -1;
  for (let k = 0; k < nslot; k++) {
    const cur = items[base + k];
    if (cur < 0) { free = k; break; }
    if (depths[base + k] > worstD) { worstD = depths[base + k]; worst = k; }
  }
  if (free >= 0) { items[base + free] = gi; depths[base + free] = depth; return; }
  if (depth < worstD) { items[base + worst] = gi; depths[base + worst] = depth; }
}
let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
for (let i = 0; i < N; i++) {
  if (!allow(id[i]) || opac[i] < 0.02) continue;
  const p = project(i);
  if (!p) continue;
  if (id[i] === 3) {
    if (p.x < minX) minX = p.x; if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y; if (p.y > maxY) maxY = p.y;
  }
  if (p.x < -40 || p.y < -40 || p.x >= W + 40 || p.y >= H + 40) continue;
  const c = Math.min(cols - 1, Math.max(0, (p.x / cellPx) | 0));
  const r = Math.min(rows - 1, Math.max(0, (p.y / cellPx) | 0));
  insert(r * cols + c, i, p.z, isLarge(id[i]));
}
console.log("bbox", minX.toFixed(1), minY.toFixed(1), maxX.toFixed(1), maxY.toFixed(1));

function rayAt(px, py) {
  const xndc = (px / W) * 2 - 1;
  const yndc = 1 - (py / H) * 2;
  const aspect = W / H;
  let dx = fwdX + rightX * xndc * tan * aspect + upX * yndc * tan;
  let dy = fwdY + rightY * xndc * tan * aspect + upY * yndc * tan;
  let dz = fwdZ + rightZ * xndc * tan * aspect + upZ * yndc * tan;
  const len = Math.hypot(dx, dy, dz);
  return [dx / len, dy / len, dz / len];
}
function pick(px, py) {
  const [dx, dy, dz] = rayAt(px, py);
  const c0 = Math.min(cols - 1, Math.max(0, (px / cellPx) | 0));
  const r0 = Math.min(rows - 1, Math.max(0, (py / cellPx) | 0));
  const cands = [];
  const rad = 16;
  for (let oy = -1; oy <= 1; oy++) {
    for (let ox = -1; ox <= 1; ox++) {
      const c = c0 + ox, r = r0 + oy;
      if (c < 0 || r < 0 || c >= cols || r >= rows) continue;
      const base = (r * cols + c) * PER;
      for (let k = 0; k < PER; k++) {
        const gi = items[base + k];
        if (gi < 0) continue;
        const o = gi * 3;
        const vx = pos[o] - eye[0], vy = pos[o + 1] - eye[1], vz = pos[o + 2] - eye[2];
        const depth = vx * dx + vy * dy + vz * dz;
        if (depth < 0.12) continue;
        const ex = vx - dx * depth, ey = vy - dy * depth, ez = vz - dz * depth;
        const dist = Math.hypot(ex, ey, ez);
        const spx = dist / Math.max(1e-6, (2 * depth * tan) / H);
        if (spx > rad) continue;
        cands.push({ depth, alpha: Math.min(0.92, opac[gi]), lid: id[gi], spx });
      }
    }
  }
  cands.sort((a, b) => a.depth - b.depth);
  const acc = new Map();
  let trans = 1, winner = 0, largeDepth = Infinity;
  for (const c of cands) {
    if (trans <= 0.02) break;
    const a = (acc.get(c.lid) || 0) + trans * c.alpha;
    acc.set(c.lid, a);
    trans *= 1 - c.alpha;
    if (!winner && a >= 0.15) winner = c.lid;
    const name = names.get(c.lid) || "";
    if (LARGE.has(name.toLowerCase()) && c.depth < largeDepth) largeDepth = c.depth;
  }
  let smallId = 0, smallAcc = 0, frontId = 0, frontAcc = 0;
  for (const [lid, a] of acc) {
    const name = names.get(lid) || "";
    if (!name || LARGE.has(name.toLowerCase())) continue;
    if (a > smallAcc) { smallAcc = a; smallId = lid; }
    if (largeDepth < Infinity && cands.some((c) => c.lid === lid && c.depth < largeDepth - 0.01) && a >= frontAcc) {
      frontId = lid; frontAcc = a;
    }
  }
  const wname = names.get(winner) || "";
  const winnerLarge = LARGE.has(wname.toLowerCase());
  let chosen = winner;
  if ((winnerLarge || !winner) && smallAcc >= 0.08) chosen = smallId;
  else if ((winnerLarge || !winner) && frontId) chosen = frontId;
  const by = {};
  for (const c of cands) by[names.get(c.lid)] = (by[names.get(c.lid)] || 0) + 1;
  return { name: names.get(chosen) || "none", winner: wname, bottle: +(acc.get(3) || 0).toFixed(3), table: +(acc.get(9) || 0).toFixed(3), n: cands.length, by };
}

const tally = {};
const colsN = 8, rowsN = 10;
for (let r = 1; r <= rowsN; r++) {
  for (let c = 1; c <= colsN; c++) {
    const px = minX + ((maxX - minX) * c) / (colsN + 1);
    const py = minY + ((maxY - minY) * r) / (rowsN + 1);
    const hit = pick(px, py);
    tally[hit.name] = (tally[hit.name] || 0) + 1;
  }
}
console.log("grid tally", tally);
const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
console.log("center", pick(cx, cy));
// body band: middle 50% of bbox
let body = {};
for (let r = 3; r <= 7; r++) {
  for (let c = 2; c <= 7; c++) {
    const px = minX + ((maxX - minX) * c) / 9;
    const py = minY + ((maxY - minY) * r) / 10;
    const hit = pick(px, py);
    body[hit.name] = (body[hit.name] || 0) + 1;
  }
}
console.log("body", body);
