function cov(
  sx: number,
  sy: number,
  sz: number,
  qx: number,
  qy: number,
  qz: number,
  qw: number,
  dst: Float32Array,
  o: number,
) {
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

export interface SplatDecoded {
  positions: Float32Array;
  scales: Float32Array;
  colors: Float32Array;
  opacities: Float32Array;
  cov: Float32Array;
}

/** Decode `count` Gaussians starting at gaussian index `start` inside `bytes`. */
export function decodeSplat(bytes: Uint8Array, start: number, count: number): SplatDecoded {
  const positions = new Float32Array(count * 3);
  const scales = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const opacities = new Float32Array(count);
  const covs = new Float32Array(count * 6);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (let i = 0; i < count; i++) {
    const base = (start + i) * 32;
    const o3 = i * 3;
    const sx = Math.abs(view.getFloat32(base + 12, true)) || 0;
    const sy = Math.abs(view.getFloat32(base + 16, true)) || 0;
    const sz = Math.abs(view.getFloat32(base + 20, true)) || 0;
    positions[o3] = view.getFloat32(base, true);
    positions[o3 + 1] = view.getFloat32(base + 4, true);
    positions[o3 + 2] = view.getFloat32(base + 8, true);
    scales[o3] = sx;
    scales[o3 + 1] = sy;
    scales[o3 + 2] = sz;
    colors[o3] = bytes[base + 24] / 255;
    colors[o3 + 1] = bytes[base + 25] / 255;
    colors[o3 + 2] = bytes[base + 26] / 255;
    opacities[i] = Math.max(0, Math.min(1, bytes[base + 27] / 255));
    const qw = (bytes[base + 28] - 128) / 128;
    const qx = (bytes[base + 29] - 128) / 128;
    const qy = (bytes[base + 30] - 128) / 128;
    const qz = (bytes[base + 31] - 128) / 128;
    cov(sx, sy, sz, qx, qy, qz, qw, covs, i * 6);
  }
  return { positions, scales, colors, opacities, cov: covs };
}
