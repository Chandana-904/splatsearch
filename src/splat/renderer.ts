import { buffers } from "@/splat/query";
import { gaussianVisible, runtime } from "@/splat/runtime";
import type { Scene } from "@/splat/scene";

const TEX_W = 2048;

const VERT = `#version 300 es
precision highp float;
precision highp int;

layout(location=0) in vec2 aCorner;
layout(location=1) in float aIndex;

uniform highp sampler2D uPos;
uniform highp sampler2D uCov0;
uniform highp sampler2D uCov1;
uniform highp sampler2D uRgb;
uniform highp sampler2D uSeg;
uniform highp sampler2D uNorm;
uniform vec3 uEye;
uniform vec3 uRight;
uniform vec3 uUp;
uniform vec3 uFwd;
uniform vec2 uFocal;
uniform vec2 uViewport;
uniform float uTexW;
uniform float uCursor;
uniform float uBuild;
uniform float uMode;
uniform float uOverlay;
uniform float uPop;
uniform float uHover;

out vec2 vLocal;
out vec4 vColor;
out vec4 vHeat;
out float vHover;

vec4 fetch4(highp sampler2D tex, int index) {
  int w = int(uTexW);
  int y = index / w;
  int x = index - y * w;
  return texelFetch(tex, ivec2(x, y), 0);
}

vec3 heatColor(float t) {
  float u = clamp(t, 0.0, 1.0);
  if (u < 0.5) {
    float k = u / 0.5;
    return vec3(0.1 + 0.4 * k, 0.12 + 0.5 * k, 0.08 + 0.05 * k);
  }
  float k = (u - 0.5) / 0.5;
  return vec3(0.5 + 0.34 * k, 0.62 + 0.38 * k, 0.13 + 0.75 * k);
}

void main() {
  vHover = 0.0;
  int index = int(aIndex + 0.5);
  vec4 pos = fetch4(uPos, index);
  vec4 cov1 = fetch4(uCov1, index);
  if (uBuild > 0.5 && uBuild < 1.5 && cov1.z > uCursor) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    vLocal = vec2(0.0);
    vColor = vec4(0.0);
    vHeat = vec4(0.0);
    return;
  }
  if (uBuild > 1.5 && cov1.w > uCursor) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    vLocal = vec2(0.0);
    vColor = vec4(0.0);
    vHeat = vec4(0.0);
    return;
  }
  vec3 world = pos.xyz - uEye;
  float x = dot(world, uRight);
  float y = dot(world, uUp);
  float z = dot(world, uFwd);
  if (z < 0.12 || z > 80.0) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    vLocal = vec2(0.0);
    vColor = vec4(0.0);
    vHeat = vec4(0.0);
    return;
  }
  vec4 cov0 = fetch4(uCov0, index);
  float Cxx = cov0.x;
  float Cxy = cov0.y;
  float Cxz = cov0.z;
  float Cyy = cov0.w;
  float Cyz = cov1.x;
  float Czz = cov1.y;
  float qx = Cxx * uRight.x + Cxy * uRight.y + Cxz * uRight.z;
  float qy = Cxy * uRight.x + Cyy * uRight.y + Cyz * uRight.z;
  float qz = Cxz * uRight.x + Cyz * uRight.y + Czz * uRight.z;
  float ux = Cxx * uUp.x + Cxy * uUp.y + Cxz * uUp.z;
  float uy = Cxy * uUp.x + Cyy * uUp.y + Cyz * uUp.z;
  float uz = Cxz * uUp.x + Cyz * uUp.y + Czz * uUp.z;
  float fxv = Cxx * uFwd.x + Cxy * uFwd.y + Cxz * uFwd.z;
  float fyv = Cxy * uFwd.x + Cyy * uFwd.y + Cyz * uFwd.z;
  float fzv = Cxz * uFwd.x + Cyz * uFwd.y + Czz * uFwd.z;
  float cxx = dot(uRight, vec3(qx, qy, qz));
  float cxy = dot(uRight, vec3(ux, uy, uz));
  float cxz = dot(uRight, vec3(fxv, fyv, fzv));
  float cyy = dot(uUp, vec3(ux, uy, uz));
  float cyz = dot(uUp, vec3(fxv, fyv, fzv));
  float czz = dot(uFwd, vec3(fxv, fyv, fzv));
  float zz = z * z;
  float j0x = uFocal.x / z;
  float j0z = (-uFocal.x * x) / zz;
  float j1y = -uFocal.y / z;
  float j1z = (uFocal.y * y) / zz;
  float a = j0x * (cxx * j0x + cxz * j0z) + j0z * (cxz * j0x + czz * j0z);
  float b = j0x * (cxy * j1y + cxz * j1z) + j0z * (cyz * j1y + czz * j1z);
  float c = j1y * (cyy * j1y + cyz * j1z) + j1z * (cyz * j1y + czz * j1z);
  a += 0.3;
  c += 0.3;
  float mid = 0.5 * (a + c);
  float disc = mid * mid - (a * c - b * b);
  if (disc < 0.0) disc = 0.0;
  float root = sqrt(disc);
  float l1 = mid + root;
  float l2 = max(mid - root, 1e-4);
  if (l1 <= 0.0) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    vLocal = vec2(0.0);
    vColor = vec4(0.0);
    vHeat = vec4(0.0);
    return;
  }
  vec2 v1;
  if (abs(b) < 1e-6) v1 = a >= c ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  else v1 = normalize(vec2(b, l1 - a));
  vec2 v2 = vec2(-v1.y, v1.x);
  float r1 = min(220.0, 3.0 * sqrt(l1));
  float r2 = min(220.0, 3.0 * sqrt(max(l2, 0.0)));
  float px = uViewport.x * 0.5 + (uFocal.x * x) / z;
  float py = uViewport.y * 0.5 - (uFocal.y * y) / z;
  float rad = max(r1, r2);
  if (px < -rad || py < -rad || px > uViewport.x + rad || py > uViewport.y + rad) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    vLocal = vec2(0.0);
    vColor = vec4(0.0);
    vHeat = vec4(0.0);
    return;
  }
  vec2 ndc = vec2(px / uViewport.x * 2.0 - 1.0, 1.0 - py / uViewport.y * 2.0);
  vec2 axis1 = vec2(v1.x * r1 * 2.0 / uViewport.x, -v1.y * r1 * 2.0 / uViewport.y);
  vec2 axis2 = vec2(v2.x * r2 * 2.0 / uViewport.x, -v2.y * r2 * 2.0 / uViewport.y);
  gl_Position = vec4(ndc + aCorner.x * axis1 + aCorner.y * axis2, 0.0, 1.0);
  vLocal = aCorner * 3.0;

  vec4 rgb = fetch4(uRgb, index);
  vec3 col = rgb.rgb;
  float alpha = pos.w;
  float rel = fetch4(uNorm, index).r;
  vec3 ht = heatColor(rel);
  if (uMode > 0.5 && uMode < 1.5) {
    float g = clamp(1.6 / z, 0.15, 1.0);
    col = vec3(g);
  } else if (uMode > 1.5 && uMode < 2.5) {
    col = vec3(0.85);
  } else if (uMode > 2.5 && uMode < 3.5) {
    col = mix(vec3(0.08, 0.09, 0.06), ht, rel);
  } else if (uMode > 3.5 && uMode < 4.5) {
    int sid = int(rgb.a + 0.5);
    if (sid < 0) sid = 0;
    if (sid > 255) sid = 255;
    col = texelFetch(uSeg, ivec2(sid, 0), 0).rgb;
  } else if (uPop < 0.5 && uMode < 0.5) {
    float k = uOverlay * rel;
    col = mix(col, ht, k);
  }
  if (uPop > 0.5 && !(uMode > 2.5 && uMode < 3.5)) {
    if (rel > 0.45) col = min(vec3(1.0), col * 1.22);
    else col *= 0.6;
  }
  if (uHover > 0.5 && abs(rgb.a - uHover) < 0.5) {
    vHover = 1.0;
    col = min(vec3(1.0), col * 1.06);
  }
  vColor = vec4(col, alpha);
  vHeat = vec4(ht, rel);
}
`;

const FRAG = `#version 300 es
precision highp float;
in vec2 vLocal;
in vec4 vColor;
in vec4 vHeat;
in float vHover;
uniform float uIsolate;
uniform float uThreshold;
uniform float uSplit;
uniform float uSplitX;
uniform float uRim;
out vec4 frag;
void main() {
  float g = exp(-0.5 * dot(vLocal, vLocal));
  if (g < 0.012) discard;
  if (uIsolate > 0.5 && vHeat.a < uThreshold) discard;
  vec3 col = vColor.rgb;
  if (uSplit > 0.5 && gl_FragCoord.x > uSplitX) col = vHeat.rgb;
  else if (uRim > 0.5 && vHeat.a > 0.45) {
    float rim = smoothstep(0.28, 0.05, g);
    vec3 lime = vec3(0.7137, 1.0, 0.2314);
    col = mix(col, lime, rim * 0.45);
  }
  if (vHover > 0.5) {
    float edge = smoothstep(0.48, 0.06, g);
    vec3 glow = vec3(0.86, 0.98, 0.62);
    col = mix(col, glow, edge * 0.5);
  }
  float a = vColor.a * g;
  if (a < 0.004) discard;
  frag = vec4(col * a, a);
}
`;

export interface FrameView {
  eyeX: number;
  eyeY: number;
  eyeZ: number;
  rightX: number;
  rightY: number;
  rightZ: number;
  upX: number;
  upY: number;
  upZ: number;
  fwdX: number;
  fwdY: number;
  fwdZ: number;
  fovY: number;
}

export class SplatRenderer {
  private gl: WebGL2RenderingContext;
  private program: WebGLProgram;
  private bufCorner: WebGLBuffer;
  private bufIndex: WebGLBuffer;
  private texPos: WebGLTexture;
  private texCov0: WebGLTexture;
  private texCov1: WebGLTexture;
  private texRgb: WebGLTexture;
  private texSeg: WebGLTexture;
  private texNorm: WebGLTexture;
  private loc: Record<string, WebGLUniformLocation | null> = {};
  private scratch = new Float32Array(TEX_W * 16 * 4);
  private scratchBytes = new Uint8Array(TEX_W * 16 * 4);
  private order = new Float32Array(0);
  private orderN = 0;
  private texH = 0;
  private gpuScene: Scene | null = null;
  private gpuCount = 0;
  private gpuRev = -1;
  private gpuDisentangle = true;
  private normVersion = -1;
  private normCount = -1;
  private segScene: Scene | null = null;
  private sortWorker: Worker | null = null;
  private sortToken = 0;
  private sortBusy = false;
  private workerScene: Scene | null = null;
  private workerCount = 0;
  private postedEyeX = NaN;
  private postedEyeY = NaN;
  private postedEyeZ = NaN;
  private postedFwdX = NaN;
  private postedFwdY = NaN;
  private postedFwdZ = NaN;
  private postedCount = -1;
  private fullResAt = 0;
  /** Last full raster, in milliseconds. Idle frames reuse it instead of redrawing. */
  lastDrawMs = 0;
  debugState() {
    return {
      gpuCount: this.gpuCount,
      sortedCount: this.sortedCount,
      pendingY: this.pendingY,
      pendingY1: this.pendingY1,
      orderN: this.orderN,
      orderSerial: this.orderSerial,
      lastDrawMs: Math.round(this.lastDrawMs),
      allowUnsorted: this.allowUnsorted,
    };
  }
  private lastSliceMs = 0;
  private nextDrawAt = 0;
  private lastStamp = "";
  private orderSerial = 0;
  private sortedCount = 0;
  private pendingY = -1;
  private pendingY1 = 0;
  private pendingScene: Scene | null = null;
  private unsortedAfter = 0;
  private allowUnsorted = false;
  private queuedCount = 0;
  private queuedRev = -1;
  gpu = "WebGL2";
  failed = false;

  constructor(private canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      premultipliedAlpha: true,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    });
    if (!gl) {
      this.failed = true;
      throw new Error("WebGL2 is required for the Gaussian rasterizer.");
    }
    this.gl = gl;
    gl.getExtension("EXT_color_buffer_float");
    gl.getExtension("OES_texture_float_linear");
    const dbg = gl.getExtension("WEBGL_debug_renderer_info");
    if (dbg) this.gpu = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || "WebGL2");
    const vs = this.shader(gl.VERTEX_SHADER, VERT);
    const fs = this.shader(gl.FRAGMENT_SHADER, FRAG);
    const program = gl.createProgram();
    if (!program) throw new Error("Could not create the splat program.");
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(String(gl.getProgramInfoLog(program)));
    }
    this.program = program;
    for (const name of [
      "uPos", "uCov0", "uCov1", "uRgb", "uSeg", "uNorm",
      "uEye", "uRight", "uUp", "uFwd", "uFocal", "uViewport", "uTexW",
      "uCursor", "uBuild", "uMode", "uOverlay", "uPop", "uHover",
      "uIsolate", "uThreshold", "uSplit", "uSplitX", "uRim",
    ]) {
      this.loc[name] = gl.getUniformLocation(program, name);
    }
    this.bufCorner = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufCorner);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    this.bufIndex = gl.createBuffer()!;
    this.texPos = this.makeTex();
    this.texCov0 = this.makeTex();
    this.texCov1 = this.makeTex();
    this.texRgb = this.makeTex();
    this.texSeg = this.makeTex();
    this.texNorm = this.makeTex();
    const seg = new Float32Array(256 * 4);
    for (let i = 0; i < 256; i++) {
      seg[i * 4] = 0.55;
      seg[i * 4 + 1] = 0.55;
      seg[i * 4 + 2] = 0.55;
      seg[i * 4 + 3] = 1;
    }
    this.allocTex(this.texSeg, 256, 1, seg);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
  }

  private shader(type: number, src: string) {
    const gl = this.gl;
    const sh = gl.createShader(type);
    if (!sh) throw new Error("shader");
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      throw new Error(String(gl.getShaderInfoLog(sh)));
    }
    return sh;
  }

  private makeTex() {
    const gl = this.gl;
    const tex = gl.createTexture();
    if (!tex) throw new Error("texture");
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tex;
  }

  private allocTex(tex: WebGLTexture, width: number, height: number, data: Float32Array | null) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, width, height, 0, gl.RGBA, gl.FLOAT, data);
  }

  resize() {
    const now = performance.now();
    if (runtime.interacting) this.fullResAt = now + 150;
    const moving = now < this.fullResAt;
    const cap = moving ? 1 : window.innerWidth < 800 ? 1.5 : 2;
    const dpr = Math.min(window.devicePixelRatio || 1, cap);
    const w = Math.max(1, Math.floor(this.canvas.clientWidth * dpr));
    const h = Math.max(1, Math.floor(this.canvas.clientHeight * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
  }

  render(view: FrameView) {
    this.resize();
    const w = this.canvas.width;
    const h = this.canvas.height;
    const scene = runtime.scene;
    if (!scene || scene.count === 0) {
      runtime.drawn = 0;
      this.lastStamp = "";
      this.gl.viewport(0, 0, w, h);
      this.gl.clearColor(0.055, 0.06, 0.045, 1);
      this.gl.clear(this.gl.COLOR_BUFFER_BIT);
      return;
    }
    if (this.pumpUpload()) {
      runtime.drawn = this.lastDrawnCount();
      return;
    }
    this.syncScene(scene);
    if (this.pumpUpload()) {
      runtime.drawn = this.lastDrawnCount();
      return;
    }
    const stamp = this.frameStamp(scene, view, w, h);
    if (stamp === this.lastStamp) {
      runtime.drawn = this.lastDrawnCount();
      return;
    }
    const now = performance.now();
    if (this.lastStamp && this.lastDrawMs > 80 && now < this.nextDrawAt) {
      runtime.drawn = this.lastDrawnCount();
      return;
    }
    if (!this.allowUnsorted && this.gpuCount >= 350000 && this.sortedCount < this.gpuCount) {
      this.requestSort(scene, view);
      if (!this.unsortedAfter) this.unsortedAfter = now + 4000;
      if (now < this.unsortedAfter) {
        runtime.drawn = this.lastDrawnCount();
        return;
      }
    } else {
      this.unsortedAfter = 0;
    }
    const t0 = performance.now();
    this.drawSorted(scene, view, w, h);
    this.lastDrawMs = performance.now() - t0;
    this.lastStamp = stamp;
    if (this.lastDrawMs > 80) this.nextDrawAt = performance.now() + Math.min(1200, this.lastDrawMs);
  }

  private lastDrawnCount() {
    return Math.min(this.orderN, runtime.scene?.count ?? 0);
  }

  private frameStamp(scene: Scene, view: FrameView, w: number, h: number) {
    const q = (n: number) => Math.round(n * 10000);
    return [
      scene.id,
      scene.hq ? 1 : 0,
      this.gpuCount,
      this.gpuRev,
      this.orderSerial,
      buffers.version,
      w,
      h,
      runtime.renderMode,
      runtime.build,
      Math.round(runtime.cursor * 1000),
      Math.round(runtime.overlay * 100),
      runtime.isolate ? 1 : 0,
      Math.round(runtime.threshold * 100),
      runtime.hasQuery ? 1 : 0,
      runtime.hoverId,
      runtime.disentangle ? 1 : 0,
      q(view.eyeX), q(view.eyeY), q(view.eyeZ),
      q(view.fwdX), q(view.fwdY), q(view.fwdZ),
      q(view.upX), q(view.fovY),
    ].join(",");
  }

  private sliceRows() {
    if (this.lastSliceMs <= 0) return 16;
    if (this.lastSliceMs < 6) return 200;
    if (this.lastSliceMs < 14) return 48;
    return 12;
  }

  /** Upload a few texture rows and return true when more remain. */
  private pumpUpload(): boolean {
    const scene = this.pendingScene;
    if (this.pendingY < 0 || !scene) return false;
    const t0 = performance.now();
    const yEnd = Math.min(this.pendingY1, this.pendingY + this.sliceRows());
    if (yEnd > this.pendingY) this.uploadRange(scene, this.pendingY * TEX_W, yEnd * TEX_W);
    this.pendingY = yEnd;
    this.lastSliceMs = performance.now() - t0;
    if (this.pendingY < this.pendingY1) return true;
    this.pendingY = -1;
    this.pendingScene = null;
    this.finishUpload(scene);
    return false;
  }

  private finishUpload(scene: Scene) {
    this.gpuCount = this.queuedCount;
    this.gpuRev = this.queuedRev;
    this.gpuDisentangle = runtime.disentangle;
    const n = this.gpuCount;
    if (this.sortedCount >= n && this.order.length >= n) {
      this.orderN = n;
      this.uploadOrder(n);
      this.orderSerial += 1;
    } else if (this.orderN < n) {
      this.growOrder(n);
    }
    this.syncWorker(scene, 0, n);
  }

  private drawSorted(scene: Scene, view: FrameView, w: number, h: number) {
    const gl = this.gl;
    gl.viewport(0, 0, w, h);
    gl.clearColor(0.055, 0.06, 0.045, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    this.syncNorm(scene);
    this.requestSort(scene, view);
    const drawn = Math.min(this.orderN, scene.count);
    runtime.drawn = drawn;
    if (!drawn) return;
    const fy = h * 0.5 / Math.tan(view.fovY * 0.5);
    const mode =
      runtime.renderMode === "depth" ? 1
      : runtime.renderMode === "opacity" ? 2
      : runtime.renderMode === "relevancy" ? 3
      : runtime.renderMode === "segmentation" ? 4
      : runtime.renderMode === "split" ? 5
      : 0;
    const build = runtime.build === "studio" ? 1 : runtime.build === "live" ? 2 : 0;
    const rimMode = mode === 0 || mode === 4 || mode === 5;
    const pop = runtime.hasQuery && rimMode && buffers.norm.length === scene.count;
    gl.useProgram(this.program);
    this.bindTex(0, this.texPos, "uPos");
    this.bindTex(1, this.texCov0, "uCov0");
    this.bindTex(2, this.texCov1, "uCov1");
    this.bindTex(3, this.texRgb, "uRgb");
    this.bindTex(4, this.texSeg, "uSeg");
    this.bindTex(5, this.texNorm, "uNorm");
    gl.uniform3f(this.loc.uEye, view.eyeX, view.eyeY, view.eyeZ);
    gl.uniform3f(this.loc.uRight, view.rightX, view.rightY, view.rightZ);
    gl.uniform3f(this.loc.uUp, view.upX, view.upY, view.upZ);
    gl.uniform3f(this.loc.uFwd, view.fwdX, view.fwdY, view.fwdZ);
    gl.uniform2f(this.loc.uFocal, fy, fy);
    gl.uniform2f(this.loc.uViewport, w, h);
    gl.uniform1f(this.loc.uTexW, TEX_W);
    gl.uniform1f(this.loc.uCursor, runtime.cursor);
    gl.uniform1f(this.loc.uBuild, build);
    gl.uniform1f(this.loc.uMode, mode);
    gl.uniform1f(this.loc.uOverlay, mode === 0 || mode === 5 ? runtime.overlay : mode === 3 ? 1 : 0);
    gl.uniform1f(this.loc.uPop, pop ? 1 : 0);
    gl.uniform1f(this.loc.uHover, runtime.hoverId);
    gl.uniform1f(this.loc.uIsolate, runtime.isolate && runtime.hasQuery ? 1 : 0);
    gl.uniform1f(this.loc.uThreshold, runtime.threshold);
    gl.uniform1f(this.loc.uSplit, mode === 5 ? 1 : 0);
    gl.uniform1f(this.loc.uSplitX, w * 0.5);
    gl.uniform1f(this.loc.uRim, pop ? 1 : 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufCorner);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufIndex);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(1, 1);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, drawn);
    runtime.freshFrac = 1;
  }

  private bindTex(unit: number, tex: WebGLTexture, name: string) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(this.loc[name], unit);
  }

  private syncScene(scene: Scene) {
    const count = scene.count;
    const rev = scene.revision ?? 0;
    const disentangle = runtime.disentangle;
    const capacity = Math.max(count, Math.floor(scene.positions.length / 3));
    const rows = Math.max(1, Math.ceil(capacity / TEX_W));
    if (this.gpuScene !== scene || this.texH !== rows) {
      this.gpuScene = scene;
      this.texH = rows;
      this.gpuCount = 0;
      this.gpuRev = -1;
      this.queuedCount = 0;
      this.queuedRev = -1;
      this.pendingY = -1;
      this.pendingScene = null;
      this.sortedCount = 0;
      this.normVersion = -1;
      this.normCount = -1;
      this.allocTex(this.texPos, TEX_W, rows, null);
      this.allocTex(this.texCov0, TEX_W, rows, null);
      this.allocTex(this.texCov1, TEX_W, rows, null);
      this.allocTex(this.texRgb, TEX_W, rows, null);
      this.allocByte(this.texNorm, TEX_W, rows);
      this.orderN = 0;
      this.orderSerial += 1;
      this.postedCount = -1;
      this.lastStamp = "";
    }
    if (disentangle !== this.gpuDisentangle) {
      this.gpuDisentangle = disentangle;
      this.gpuCount = 0;
      this.queuedCount = 0;
      this.pendingY = -1;
      this.pendingScene = null;
      this.lastStamp = "";
    }
    if (this.pendingY >= 0 && this.pendingScene === scene) {
      if (count > this.queuedCount) {
        this.pendingY1 = Math.max(this.pendingY1, Math.ceil(count / TEX_W));
        this.queuedCount = count;
      } else if (rev !== this.queuedRev && count === this.queuedCount) {
        this.pendingY = 0;
        this.pendingY1 = Math.ceil(count / TEX_W);
      }
      this.queuedRev = rev;
      if (this.segScene !== scene) this.uploadSeg(scene);
      return;
    }
    const grew = count > this.gpuCount;
    const revised = rev !== this.gpuRev && count === this.gpuCount && this.gpuCount > 0;
    if (grew || revised) {
      const from = grew ? this.gpuCount : 0;
      this.pendingScene = scene;
      this.pendingY = Math.floor(from / TEX_W);
      this.pendingY1 = Math.max(this.pendingY + 1, Math.ceil(count / TEX_W));
      this.queuedCount = count;
      this.queuedRev = rev;
    }
    if (grew || revised || this.segScene !== scene) {
      this.uploadSeg(scene);
    }
  }

  private allocByte(tex: WebGLTexture, width: number, height: number) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  }

  private uploadRange(scene: Scene, from: number, to: number) {
    if (to <= from) return;
    const y0 = Math.floor(from / TEX_W);
    const y1 = Math.ceil(to / TEX_W);
    const batch = 16;
    for (let y = y0; y < y1; y += batch) {
      const rows = Math.min(batch, y1 - y);
      this.pack(scene, y, rows);
      const start = y * TEX_W;
      const n = rows * TEX_W;
      this.subFloat(this.texPos, y, rows, this.scratch.subarray(0, n * 4));
      this.packCov0(scene, y, rows);
      this.subFloat(this.texCov0, y, rows, this.scratch.subarray(0, n * 4));
      this.packCov1(scene, y, rows);
      this.subFloat(this.texCov1, y, rows, this.scratch.subarray(0, n * 4));
      this.packRgb(scene, y, rows);
      this.subFloat(this.texRgb, y, rows, this.scratch.subarray(0, n * 4));
      void start;
    }
  }

  private subFloat(tex: WebGLTexture, y: number, rows: number, data: Float32Array) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, TEX_W, rows, gl.RGBA, gl.FLOAT, data);
  }

  private pack(scene: Scene, y: number, rows: number) {
    const dst = this.scratch;
    const base = y * TEX_W;
    const n = rows * TEX_W;
    const count = scene.count;
    for (let i = 0; i < n; i++) {
      const gi = base + i;
      const o = i * 4;
      if (gi >= count) {
        dst[o] = dst[o + 1] = dst[o + 2] = dst[o + 3] = 0;
        continue;
      }
      const p = gi * 3;
      dst[o] = scene.positions[p];
      dst[o + 1] = scene.positions[p + 1];
      dst[o + 2] = scene.positions[p + 2];
      dst[o + 3] = scene.opacities[gi];
    }
  }

  private packCov0(scene: Scene, y: number, rows: number) {
    const dst = this.scratch;
    const base = y * TEX_W;
    const n = rows * TEX_W;
    const count = scene.count;
    for (let i = 0; i < n; i++) {
      const gi = base + i;
      const o = i * 4;
      if (gi >= count) {
        dst[o] = dst[o + 1] = dst[o + 2] = dst[o + 3] = 0;
        continue;
      }
      const c = gi * 6;
      dst[o] = scene.cov[c];
      dst[o + 1] = scene.cov[c + 1];
      dst[o + 2] = scene.cov[c + 2];
      dst[o + 3] = scene.cov[c + 3];
    }
  }

  private packCov1(scene: Scene, y: number, rows: number) {
    const dst = this.scratch;
    const base = y * TEX_W;
    const n = rows * TEX_W;
    const count = scene.count;
    for (let i = 0; i < n; i++) {
      const gi = base + i;
      const o = i * 4;
      if (gi >= count) {
        dst[o] = dst[o + 1] = dst[o + 2] = dst[o + 3] = 0;
        continue;
      }
      const c = gi * 6;
      dst[o] = scene.cov[c + 4];
      dst[o + 1] = scene.cov[c + 5];
      dst[o + 2] = scene.detailT[gi] || 0;
      dst[o + 3] = scene.scanT[gi] || 0;
    }
  }

  private packRgb(scene: Scene, y: number, rows: number) {
    const dst = this.scratch;
    const base = y * TEX_W;
    const n = rows * TEX_W;
    const count = scene.count;
    const src = runtime.disentangle ? scene.colors : scene.coupled;
    for (let i = 0; i < n; i++) {
      const gi = base + i;
      const o = i * 4;
      if (gi >= count) {
        dst[o] = dst[o + 1] = dst[o + 2] = dst[o + 3] = 0;
        continue;
      }
      const p = gi * 3;
      dst[o] = src[p];
      dst[o + 1] = src[p + 1];
      dst[o + 2] = src[p + 2];
      dst[o + 3] = scene.instanceIds[gi] || 0;
    }
  }

  private uploadSeg(scene: Scene) {
    this.segScene = scene;
    const dst = new Float32Array(256 * 4);
    const seg = scene.segColors;
    if (seg) {
      const n = Math.min(256, seg.length / 3);
      for (let i = 0; i < n; i++) {
        dst[i * 4] = seg[i * 3];
        dst[i * 4 + 1] = seg[i * 3 + 1];
        dst[i * 4 + 2] = seg[i * 3 + 2];
        dst[i * 4 + 3] = 1;
      }
    }
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.texSeg);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 256, 1, gl.RGBA, gl.FLOAT, dst);
  }

  private syncNorm(scene: Scene) {
    if (this.normVersion === buffers.version && this.normCount === scene.count) return;
    this.normVersion = buffers.version;
    this.normCount = scene.count;
    const count = scene.count;
    const rows = Math.max(1, Math.ceil(Math.max(count, 1) / TEX_W));
    const use = buffers.norm.length === count ? buffers.norm : null;
    const batch = 16;
    const limit = Math.min(rows, this.texH);
    for (let y = 0; y < limit; y += batch) {
      const nRows = Math.min(batch, limit - y);
      const n = nRows * TEX_W;
      const bytes = this.scratchBytes;
      const base = y * TEX_W;
      for (let i = 0; i < n; i++) {
        const gi = base + i;
        const o = i * 4;
        const rel = use && gi < count ? use[gi] : 0;
        bytes[o] = rel <= 0 ? 0 : rel >= 1 ? 255 : (rel * 255) | 0;
        bytes[o + 1] = 0;
        bytes[o + 2] = 0;
        bytes[o + 3] = 255;
      }
      const gl = this.gl;
      gl.bindTexture(gl.TEXTURE_2D, this.texNorm);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, TEX_W, nRows, gl.RGBA, gl.UNSIGNED_BYTE, bytes.subarray(0, n * 4));
    }
  }

  private growOrder(count: number) {
    const next = new Float32Array(count);
    if (this.orderN > 0) next.set(this.order.subarray(0, Math.min(this.orderN, count)));
    for (let i = this.orderN; i < count; i++) next[i] = i;
    this.order = next;
    this.orderN = count;
    this.uploadOrder(count);
  }

  private uploadOrder(n: number) {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufIndex);
    gl.bufferData(gl.ARRAY_BUFFER, this.order.subarray(0, n), gl.DYNAMIC_DRAW);
  }

  private syncWorker(scene: Scene, _from: number, to: number) {
    this.ensureWorker();
    const worker = this.sortWorker;
    if (!worker) return;
    if (this.workerScene !== scene) {
      this.workerScene = scene;
      this.workerCount = 0;
      worker.postMessage({ type: "reset" });
    }
    if (to <= this.workerCount) return;
    const start = this.workerCount;
    const xyz = scene.positions.slice(start * 3, to * 3);
    this.workerCount = to;
    worker.postMessage({ type: "geom", start, xyz }, [xyz.buffer]);
    this.postedCount = -1;
  }

  private requestSort(scene: Scene, view: FrameView) {
    this.ensureWorker();
    const worker = this.sortWorker;
    if (!worker || this.workerCount < scene.count) return;
    const moved =
      Math.hypot(view.eyeX - this.postedEyeX, view.eyeY - this.postedEyeY, view.eyeZ - this.postedEyeZ) > 0.0008
      || Math.abs(view.fwdX * this.postedFwdX + view.fwdY * this.postedFwdY + view.fwdZ * this.postedFwdZ - 1) > 1e-5
      || this.postedCount !== scene.count;
    if (!moved) return;
    if (this.sortBusy) return;
    this.sortToken += 1;
    this.sortBusy = true;
    this.postedEyeX = view.eyeX;
    this.postedEyeY = view.eyeY;
    this.postedEyeZ = view.eyeZ;
    this.postedFwdX = view.fwdX;
    this.postedFwdY = view.fwdY;
    this.postedFwdZ = view.fwdZ;
    this.postedCount = scene.count;
    worker.postMessage({
      type: "sort",
      token: this.sortToken,
      count: scene.count,
      eye: [view.eyeX, view.eyeY, view.eyeZ],
      fwd: [view.fwdX, view.fwdY, view.fwdZ],
    });
  }

  private ensureWorker() {
    if (this.sortWorker) return;
    const worker = new Worker(new URL("./sort.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (event: MessageEvent) => {
      const msg = event.data as { type?: string; token?: number; count?: number; order?: Float32Array };
      this.sortBusy = false;
      if (!msg?.order || msg.token !== this.sortToken) return;
      const scene = runtime.scene;
      const n = msg.count ?? msg.order.length;
      if (!scene || n <= 0) return;
      const next = new Float32Array(Math.max(scene.count, n));
      next.set(msg.order.subarray(0, n));
      for (let i = n; i < scene.count; i++) next[i] = i;
      this.order = next;
      this.sortedCount = n;
      this.orderN = Math.min(n, this.gpuCount || n);
      this.uploadOrder(this.orderN);
      this.orderSerial += 1;
    };
    worker.onerror = () => {
      this.sortBusy = false;
      this.postedCount = -1;
      this.allowUnsorted = true;
    };
    this.sortWorker = worker;
  }

  pick(view: FrameView, pxCss: number, pyCss: number): number {
    const scene = runtime.scene;
    if (!scene) return -1;
    const dpr = this.canvas.width / Math.max(1, this.canvas.clientWidth);
    const width = this.canvas.width;
    const height = this.canvas.height;
    const px = pxCss * dpr;
    const py = pyCss * dpr;
    const fy = height * 0.5 / Math.tan(view.fovY * 0.5);
    const fx = fy;
    const xndc = (px / width) * 2 - 1;
    const yndc = 1 - (py / height) * 2;
    const aspect = width / height;
    const tan = Math.tan(view.fovY * 0.5);
    const dx = view.fwdX + view.rightX * xndc * tan * aspect + view.upX * yndc * tan;
    const dy = view.fwdY + view.rightY * xndc * tan * aspect + view.upY * yndc * tan;
    const dz = view.fwdZ + view.rightZ * xndc * tan * aspect + view.upZ * yndc * tan;
    const len = Math.hypot(dx, dy, dz) || 1;
    const dirX = dx / len;
    const dirY = dy / len;
    const dirZ = dz / len;
    let best = -1;
    let bestD = 0.09;
    const step = 1;
    for (let i = 0; i < scene.count; i += step) {
      if (!gaussianVisible(scene, i)) continue;
      const o = i * 3;
      const vx = scene.positions[o] - view.eyeX;
      const vy = scene.positions[o + 1] - view.eyeY;
      const vz = scene.positions[o + 2] - view.eyeZ;
      const t = vx * dirX + vy * dirY + vz * dirZ;
      if (t < 0.15) continue;
      const dist = Math.hypot(vx - dirX * t, vy - dirY * t, vz - dirZ * t);
      const reach = Math.max(scene.scales[o], scene.scales[o + 1], scene.scales[o + 2]) * 2.4;
      if (dist < Math.max(reach, 0.03) && dist < bestD) {
        bestD = dist;
        best = i;
      }
    }
    return best;
  }

  projectPoint(view: FrameView, x: number, y: number, z: number): { x: number; y: number; ok: boolean } | null {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    const dw = this.canvas.width;
    const dh = this.canvas.height;
    const fy = dh * 0.5 / Math.tan(view.fovY * 0.5);
    const wx = x - view.eyeX;
    const wy = y - view.eyeY;
    const wz = z - view.eyeZ;
    const cx = wx * view.rightX + wy * view.rightY + wz * view.rightZ;
    const cy = wx * view.upX + wy * view.upY + wz * view.upZ;
    const cz = wx * view.fwdX + wy * view.fwdY + wz * view.fwdZ;
    if (cz < 0.1) return { x: 0, y: 0, ok: false };
    const px = (dw * 0.5 + (fy * cx) / cz) * (w / dw);
    const py = (dh * 0.5 - (fy * cy) / cz) * (h / dh);
    return { x: px, y: py, ok: true };
  }

  dispose() {
    const gl = this.gl;
    this.sortWorker?.terminate();
    this.sortWorker = null;
    gl.deleteProgram(this.program);
    gl.deleteBuffer(this.bufCorner);
    gl.deleteBuffer(this.bufIndex);
    gl.deleteTexture(this.texPos);
    gl.deleteTexture(this.texCov0);
    gl.deleteTexture(this.texCov1);
    gl.deleteTexture(this.texRgb);
    gl.deleteTexture(this.texSeg);
    gl.deleteTexture(this.texNorm);
  }
}
