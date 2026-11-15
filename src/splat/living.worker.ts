import { decodeSplat } from "./splatBytes";

const scope = globalThis as unknown as {
  onmessage: ((event: MessageEvent) => void) | null;
  postMessage: (data: unknown, transfer?: Transferable[]) => void;
};

const BATCH = 8192;
let buf = new Uint8Array(0);
let got = 0;
let parsed = 0;
let eof = false;
let pumping = false;
let finished = false;

function append(chunk: Uint8Array) {
  const nextGot = got + chunk.byteLength;
  if (buf.byteLength < nextGot) {
    const grown = new Uint8Array(Math.max(nextGot, Math.ceil((buf.byteLength || chunk.byteLength) * 1.5)));
    grown.set(buf.subarray(0, got));
    buf = grown;
  }
  buf.set(chunk, got);
  got = nextGot;
}

async function pump() {
  if (pumping || finished) return;
  pumping = true;
  try {
    for (;;) {
      const available = Math.floor(got / 32);
      const want = parsed === 0 ? 2048 : BATCH;
      const remain = available - parsed;
      if (remain < (eof ? 1 : want)) break;
      const count = Math.min(want, remain);
      const decoded = decodeSplat(buf.subarray(0, got), parsed, count);
      scope.postMessage(
        { type: "chunk", start: parsed, count, ...decoded },
        [decoded.positions.buffer, decoded.scales.buffer, decoded.colors.buffer, decoded.opacities.buffer, decoded.cov.buffer],
      );
      parsed += count;
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
    if (eof) {
      finished = true;
      scope.postMessage({ type: "done", total: parsed });
    }
  } catch (error) {
    finished = true;
    const message = error instanceof Error ? error.message : "Could not parse the living room.";
    scope.postMessage({ type: "error", message });
  } finally {
    pumping = false;
  }
  if (!finished && (eof || Math.floor(got / 32) - parsed >= (parsed === 0 ? 2048 : BATCH))) void pump();
}

scope.onmessage = (event: MessageEvent) => {
  const msg = event.data as { type?: string; bytes?: ArrayBuffer };
  if (msg.type === "bytes" && msg.bytes) {
    append(new Uint8Array(msg.bytes));
    void pump();
    return;
  }
  if (msg.type === "eof") {
    eof = true;
    void pump();
  }
};

export {};
