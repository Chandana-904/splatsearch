const scope = globalThis as unknown as {
  onmessage: ((event: MessageEvent) => void) | null;
  postMessage: (data: unknown, transfer?: Transferable[]) => void;
};

let positions = new Float32Array(0);
let count = 0;
const counts = new Uint32Array(65536);

function ensure(n: number) {
  if (positions.length >= n * 3) return;
  const next = new Float32Array(Math.max(n * 3, Math.ceil((positions.length || n * 3) * 1.5)));
  next.set(positions.subarray(0, count * 3));
  positions = next;
}

scope.onmessage = (event: MessageEvent) => {
  const msg = event.data as {
    type?: string;
    start?: number;
    xyz?: Float32Array;
    count?: number;
    eye?: [number, number, number];
    fwd?: [number, number, number];
    token?: number;
  };
  if (msg.type === "reset") {
    count = 0;
    return;
  }
  if (msg.type === "geom" && msg.xyz && typeof msg.start === "number") {
    const n = msg.xyz.length / 3;
    const start = msg.start;
    ensure(start + n);
    positions.set(msg.xyz, start * 3);
    count = Math.max(count, start + n);
    return;
  }
  if (msg.type !== "sort" || !msg.eye || !msg.fwd || typeof msg.token !== "number") return;
  const n = Math.min(msg.count ?? count, count);
  if (n <= 0) {
    const empty = new Float32Array(0);
    scope.postMessage({ type: "sort", token: msg.token, count: 0, order: empty }, [empty.buffer]);
    return;
  }
  const eye = msg.eye;
  const fwd = msg.fwd;
  const depth = new Float32Array(n);
  let zmin = Infinity;
  let zmax = -Infinity;
  for (let i = 0; i < n; i++) {
    const o = i * 3;
    const z = (positions[o] - eye[0]) * fwd[0] + (positions[o + 1] - eye[1]) * fwd[1] + (positions[o + 2] - eye[2]) * fwd[2];
    depth[i] = z;
    if (z < zmin) zmin = z;
    if (z > zmax) zmax = z;
  }
  const span = Math.max(1e-4, zmax - zmin);
  const keys = new Uint16Array(n);
  counts.fill(0);
  for (let i = 0; i < n; i++) {
    const q = ((depth[i] - zmin) / span) * 65535;
    const key = 65535 - (q <= 0 ? 0 : q >= 65535 ? 65535 : q | 0);
    keys[i] = key;
    counts[key]++;
  }
  let sum = 0;
  for (let i = 0; i < 65536; i++) {
    const c = counts[i];
    counts[i] = sum;
    sum += c;
  }
  const order = new Float32Array(n);
  for (let i = 0; i < n; i++) order[counts[keys[i]]++] = i;
  scope.postMessage({ type: "sort", token: msg.token, count: n, order }, [order.buffer]);
};

export {};
