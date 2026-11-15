import raw from "../../configs/default.yaml?raw";

export interface EngineConfig {
  latentDim: number;
  studioLatent: number;
  liveLatent: number;
  temperature: number;
  threshold: number;
  overlay: number;
  canonical: string[];
  browserEncoder: string;
  workerClip: string;
  workerUrl: string;
  workerToken: string;
}

export const WORKER_URL_KEY = "splat-search-worker-url";
export const WORKER_TOKEN_KEY = "splat-search-worker-token";

function parseSimple(src: string): EngineConfig {
  const num = (key: string, fallback: number) => {
    const m = src.match(new RegExp(`^${key}:\\s*([0-9.]+)\\s*$`, "m"));
    return m ? Number(m[1]) : fallback;
  };
  const canon = src.match(/canonical:\s*\[([^\]]+)\]/);
  const canonical = canon
    ? canon[1].split(",").map((s) => s.trim().replace(/["']/g, "")).filter(Boolean)
    : ["object", "thing", "stuff", "texture"];
  const str = (key: string, fallback: string) => {
    const m = src.match(new RegExp(`^${key}:\\s*(.*)\\s*$`, "m"));
    if (!m) return fallback;
    return m[1].trim().replace(/^["']|["']$/g, "");
  };
  return {
    latentDim: num("latent_dim", 48),
    studioLatent: num("studio_latent", 8),
    liveLatent: num("live_latent", 15),
    temperature: num("temperature", 0.36),
    threshold: num("threshold", 0.45),
    overlay: num("overlay", 0.72),
    canonical,
    browserEncoder: str("browser_encoder", "open-vocab-basis"),
    workerClip: str("worker_clip", "OpenCLIP-ViT-B-16"),
    workerUrl: str("worker_url", ""),
    workerToken: str("worker_token", ""),
  };
}

export const CONFIG = parseSimple(raw);

function envOverride(key: string): string {
  const env = import.meta.env as Record<string, string | boolean | undefined>;
  const value = env[key];
  return typeof value === "string" ? value.trim() : "";
}

/** YAML, then VITE_WORKER_URL / VITE_WORKER_TOKEN, then localStorage after the user saves. */
export function readWorkerSettings(): { url: string; token: string } {
  let url = envOverride("VITE_WORKER_URL") || CONFIG.workerUrl;
  let token = envOverride("VITE_WORKER_TOKEN") || CONFIG.workerToken;
  if (typeof localStorage !== "undefined") {
    const storedUrl = localStorage.getItem(WORKER_URL_KEY);
    const storedToken = localStorage.getItem(WORKER_TOKEN_KEY);
    if (storedUrl !== null) url = storedUrl;
    if (storedToken !== null) token = storedToken;
  }
  return { url: url.trim(), token: token.trim() };
}

export function saveWorkerSettings(url: string, token: string) {
  if (typeof localStorage === "undefined") return;
  localStorage.setItem(WORKER_URL_KEY, url.trim());
  localStorage.setItem(WORKER_TOKEN_KEY, token.trim());
}
