import type { FrameView } from "@/splat/renderer";
import type { Scene } from "@/splat/scene";

const WORLD_UP_X = 0;
const WORLD_UP_Y = 1;
const WORLD_UP_Z = 0;

function clamp(v: number, a: number, b: number) {
  return Math.max(a, Math.min(b, v));
}

function wrapPi(v: number) {
  const turn = Math.PI * 2;
  let x = v % turn;
  if (x > Math.PI) x -= turn;
  if (x < -Math.PI) x += turn;
  return x;
}

export class CameraRig {
  mode: "orbit" | "fly" = "orbit";
  targetX = 0;
  targetY = 0.8;
  targetZ = 0;
  yaw = 0.4;
  pitch = 0.32;
  radius = 3.4;
  eyeX = 0;
  eyeY = 1.4;
  eyeZ = 2;
  flyYaw = 0;
  flyPitch = 0;
  speed = 0;
  fovY = 0.86;
  keys = new Set<string>();
  drivingUntil = 0;
  private zoomUntil = 0;
  private lookUntil = 0;
  auto = true;
  /** Radians per second while auto-orbiting. The landing hero uses a slower rate. */
  orbitRate = 0.08;
  /** False after home(); true once the viewer orbits, pans, zooms, or flies. */
  userAimed = false;
  private goal: {
    x: number;
    y: number;
    z: number;
    radius: number;
    sx: number;
    sy: number;
    sz: number;
    sr: number;
    yaw0: number;
    pitch0: number;
    yaw1: number;
    pitch1: number;
    t0: number;
    dur: number;
  } | null = null;
  private savedSearch: { x: number; y: number; z: number; radius: number; yaw: number; pitch: number } | null = null;

  home(scene: Scene) {
    this.mode = "orbit";
    this.targetX = scene.homeTarget[0];
    this.targetY = scene.homeTarget[1];
    this.targetZ = scene.homeTarget[2];
    const dx = scene.homeEye[0] - scene.homeTarget[0];
    const dy = scene.homeEye[1] - scene.homeTarget[1];
    const dz = scene.homeEye[2] - scene.homeTarget[2];
    this.radius = Math.max(0.4, Math.hypot(dx, dy, dz));
    this.pitch = clamp(Math.asin(clamp(dy / this.radius, -1, 1)), -1.15, 1.25);
    this.yaw = Math.atan2(dx, dz);
    this.fovY = scene.homeFov ?? 0.86;
    this.goal = null;
    this.savedSearch = null;
    this.userAimed = false;
  }

  setFly(on: boolean) {
    this.userAimed = true;
    if (on && this.mode !== "fly") {
      const v = this.view();
      this.eyeX = v.eyeX;
      this.eyeY = v.eyeY;
      this.eyeZ = v.eyeZ;
      this.flyYaw = Math.atan2(-v.fwdX, -v.fwdZ);
      this.flyPitch = Math.asin(clamp(v.fwdY, -1, 1));
      this.mode = "fly";
      return;
    }
    if (!on && this.mode === "fly") {
      const v = this.view();
      this.targetX = v.eyeX + v.fwdX * this.radius;
      this.targetY = v.eyeY + v.fwdY * this.radius;
      this.targetZ = v.eyeZ + v.fwdZ * this.radius;
      this.pitch = clamp(Math.asin(clamp((v.eyeY - this.targetY) / this.radius, -1, 1)), -1.15, 1.25);
      const dx = v.eyeX - this.targetX;
      const dz = v.eyeZ - this.targetZ;
      this.yaw = Math.atan2(dx, dz);
      this.mode = "orbit";
    }
  }

  clearGoal() {
    this.goal = null;
  }

  /** Orbit yaw/pitch in radians, radius in world units, fov in degrees. Fly mode reports the fly look until a slider edit returns to orbit. */
  getAngles(): { yaw: number; pitch: number; radius: number; fov: number } {
    const yaw = this.mode === "fly" ? this.flyYaw : this.yaw;
    const pitch = this.mode === "fly" ? this.flyPitch : this.pitch;
    return {
      yaw: wrapPi(yaw),
      pitch,
      radius: this.radius,
      fov: (this.fovY * 180) / Math.PI,
    };
  }

  setYaw(yaw: number) {
    this.beginAngleEdit();
    this.yaw = wrapPi(yaw);
  }

  setPitch(pitch: number) {
    this.beginAngleEdit();
    this.pitch = clamp(pitch, -1.15, 1.25);
  }

  setRadius(radius: number) {
    this.beginAngleEdit();
    this.radius = clamp(radius, 0.35, 18);
  }

  setFov(fovDegrees: number) {
    this.fovY = (clamp(fovDegrees, 30, 90) * Math.PI) / 180;
  }

  private beginAngleEdit() {
    this.userAimed = true;
    if (this.mode === "fly") this.setFly(false);
    this.goal = null;
    this.drivingUntil = typeof performance !== "undefined" ? performance.now() + 1600 : 0;
  }

  forgetSearch() {
    this.savedSearch = null;
    this.goal = null;
  }

  /** True when the orbit pose is the scene's json home view. */
  atHome(scene: Scene): boolean {
    const dx = scene.homeEye[0] - scene.homeTarget[0];
    const dy = scene.homeEye[1] - scene.homeTarget[1];
    const dz = scene.homeEye[2] - scene.homeTarget[2];
    const radius = Math.max(0.4, Math.hypot(dx, dy, dz));
    const pitch = clamp(Math.asin(clamp(dy / radius, -1, 1)), -1.15, 1.25);
    const yaw = Math.atan2(dx, dz);
    const fov = scene.homeFov ?? 0.86;
    if (this.mode !== "orbit" || this.goal) return false;
    const ang = (a: number, b: number) => Math.abs(wrapPi(a - b)) < 0.02;
    return (
      Math.abs(this.targetX - scene.homeTarget[0]) < 0.02 &&
      Math.abs(this.targetY - scene.homeTarget[1]) < 0.02 &&
      Math.abs(this.targetZ - scene.homeTarget[2]) < 0.02 &&
      Math.abs(this.radius - radius) < 0.02 &&
      ang(this.yaw, yaw) &&
      Math.abs(this.pitch - pitch) < 0.02 &&
      Math.abs(this.fovY - fov) < 0.01
    );
  }
  rememberSearch() {
    if (this.savedSearch) return;
    this.savedSearch = {
      x: this.targetX,
      y: this.targetY,
      z: this.targetZ,
      radius: this.radius,
      yaw: this.yaw,
      pitch: this.pitch,
    };
  }

  /** Fly back to the view from before the search. False when there was nothing to undo. */
  restoreSearch(): boolean {
    const saved = this.savedSearch;
    this.savedSearch = null;
    if (!saved) {
      this.goal = null;
      return false;
    }
    this.flyTo(saved.x, saved.y, saved.z, saved.radius, { yaw: saved.yaw, pitch: saved.pitch });
    return true;
  }

  flyTo(x: number, y: number, z: number, radius: number, aim?: { yaw: number; pitch: number }) {
    this.userAimed = true;
    if (this.mode === "fly") this.setFly(false);
    const now = typeof performance !== "undefined" ? performance.now() : 0;
    this.goal = {
      x,
      y,
      z,
      radius: clamp(radius, 0.35, 80),
      sx: this.targetX,
      sy: this.targetY,
      sz: this.targetZ,
      sr: this.radius,
      yaw0: this.yaw,
      pitch0: this.pitch,
      yaw1: aim?.yaw ?? this.yaw,
      pitch1: aim?.pitch ?? this.pitch,
      t0: now,
      dur: 800,
    };
  }

  orbitDrag(dx: number, dy: number) {
    this.userAimed = true;
    this.drivingUntil = performance.now() + 1600;
    this.goal = null;
    this.yaw -= dx * 0.005;
    this.pitch = clamp(this.pitch + dy * 0.005, -1.15, 1.25);
  }

  pan(dx: number, dy: number) {
    this.userAimed = true;
    this.drivingUntil = performance.now() + 1600;
    this.goal = null;
    const v = this.view();
    const s = this.radius * 0.0016;
    this.targetX += -v.rightX * dx * s + v.upX * dy * s;
    this.targetY += -v.rightY * dx * s + v.upY * dy * s;
    this.targetZ += -v.rightZ * dx * s + v.upZ * dy * s;
  }

  isInteracting() {
    const now = performance.now();
    return this.keys.size > 0 || this.goal !== null || now < this.zoomUntil || now < this.lookUntil;
  }

  zoom(delta: number) {
    this.userAimed = true;
    this.goal = null;
    this.zoomUntil = performance.now() + 400;
    this.radius = clamp(this.radius * Math.exp(delta * 0.0012), 0.35, 18);
  }

  look(dx: number, dy: number) {
    this.userAimed = true;
    this.lookUntil = performance.now() + 250;
    this.flyYaw -= dx * 0.0022;
    this.flyPitch = clamp(this.flyPitch - dy * 0.0022, -1.25, 1.25);
  }

  /** Snap a fly-to to its end. Used when a redraw is already slower than the animation. */
  finishGoal() {
    if (!this.goal) return;
    this.goal.t0 = performance.now() - this.goal.dur;
  }

  update(dt: number) {
    const reduce = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (this.goal && this.mode === "orbit") {
      const elapsed = performance.now() - this.goal.t0;
      const u = reduce ? 1 : Math.min(1, elapsed / this.goal.dur);
      const k = u < 0.5 ? 4 * u * u * u : 1 - ((-2 * u + 2) ** 3) / 2;
      this.targetX = this.goal.sx + (this.goal.x - this.goal.sx) * k;
      this.targetY = this.goal.sy + (this.goal.y - this.goal.sy) * k;
      this.targetZ = this.goal.sz + (this.goal.z - this.goal.sz) * k;
      this.radius = this.goal.sr + (this.goal.radius - this.goal.sr) * k;
      this.yaw = this.goal.yaw0 + wrapPi(this.goal.yaw1 - this.goal.yaw0) * k;
      this.pitch = this.goal.pitch0 + (this.goal.pitch1 - this.goal.pitch0) * k;
      if (u >= 1) this.goal = null;
    } else if (this.auto && this.mode === "orbit" && performance.now() > this.drivingUntil) {
      this.yaw += dt * this.orbitRate;
    }

    if (this.mode !== "fly") {
      this.speed = 0;
      return;
    }
    const cp = Math.cos(this.flyPitch);
    const forwardX = -Math.sin(this.flyYaw) * cp;
    const forwardY = Math.sin(this.flyPitch);
    const forwardZ = -Math.cos(this.flyYaw) * cp;
    const rightX = Math.cos(this.flyYaw);
    const rightZ = -Math.sin(this.flyYaw);
    let mx = 0;
    let my = 0;
    let mz = 0;
    const down = (code: string) => this.keys.has(code);
    if (down("KeyW") || down("ArrowUp")) {
      mx += forwardX;
      my += forwardY;
      mz += forwardZ;
    }
    if (down("KeyS") || down("ArrowDown")) {
      mx -= forwardX;
      my -= forwardY;
      mz -= forwardZ;
    }
    if (down("KeyD") || down("ArrowRight")) {
      mx += rightX;
      mz += rightZ;
    }
    if (down("KeyA") || down("ArrowLeft")) {
      mx -= rightX;
      mz -= rightZ;
    }
    if (down("KeyE") || down("Space")) my += 1;
    if (down("KeyQ") || down("ControlLeft")) my -= 1;
    const mag = Math.hypot(mx, my, mz);
    const sprint = down("ShiftLeft") || down("ShiftRight") ? 3.1 : 1.45;
    if (mag > 1e-5) {
      this.userAimed = true;
      mx /= mag;
      my /= mag;
      mz /= mag;
      this.eyeX += mx * sprint * dt;
      this.eyeY += my * sprint * dt;
      this.eyeZ += mz * sprint * dt;
    }
    this.speed = Math.hypot(mx * sprint, mz * sprint) * (mag > 1e-5 ? 1 : 0);
  }

  view(): FrameView {
    if (this.mode === "fly") {
      const cp = Math.cos(this.flyPitch);
      const fwdX = -Math.sin(this.flyYaw) * cp;
      const fwdY = Math.sin(this.flyPitch);
      const fwdZ = -Math.cos(this.flyYaw) * cp;
      const rightX = Math.cos(this.flyYaw);
      const rightY = 0;
      const rightZ = -Math.sin(this.flyYaw);
      const upX = rightY * fwdZ - rightZ * fwdY;
      const upY = rightZ * fwdX - rightX * fwdZ;
      const upZ = rightX * fwdY - rightY * fwdX;
      return {
        eyeX: this.eyeX,
        eyeY: this.eyeY,
        eyeZ: this.eyeZ,
        rightX,
        rightY,
        rightZ,
        upX,
        upY,
        upZ,
        fwdX,
        fwdY,
        fwdZ,
        fovY: this.fovY,
      };
    }
    const cp = Math.cos(this.pitch);
    const sp = Math.sin(this.pitch);
    const sy = Math.sin(this.yaw);
    const cy = Math.cos(this.yaw);
    const eyeX = this.targetX + sy * cp * this.radius;
    const eyeY = this.targetY + sp * this.radius;
    const eyeZ = this.targetZ + cy * cp * this.radius;
    let fwdX = this.targetX - eyeX;
    let fwdY = this.targetY - eyeY;
    let fwdZ = this.targetZ - eyeZ;
    const fl = Math.hypot(fwdX, fwdY, fwdZ) || 1;
    fwdX /= fl;
    fwdY /= fl;
    fwdZ /= fl;
    let rightX = fwdY * WORLD_UP_Z - fwdZ * WORLD_UP_Y;
    let rightY = fwdZ * WORLD_UP_X - fwdX * WORLD_UP_Z;
    let rightZ = fwdX * WORLD_UP_Y - fwdY * WORLD_UP_X;
    const rl = Math.hypot(rightX, rightY, rightZ) || 1;
    rightX /= rl;
    rightY /= rl;
    rightZ /= rl;
    const upX = rightY * fwdZ - rightZ * fwdY;
    const upY = rightZ * fwdX - rightX * fwdZ;
    const upZ = rightX * fwdY - rightY * fwdX;
    return {
      eyeX,
      eyeY,
      eyeZ,
      rightX,
      rightY,
      rightZ,
      upX,
      upY,
      upZ,
      fwdX,
      fwdY,
      fwdZ,
      fovY: this.fovY,
    };
  }
}
