import { i as __toESM } from "../_runtime.mjs";
import { C as resolveExampleId, D as topLabels, E as semanticLabel, O as unregisterSemanticScene, S as rememberExample, T as semanticHqReady, a as LATENT_DIM, b as registerSemanticScene, c as classMargin, d as exampleFromAppUrl, g as parseQuery, h as loadSemanticScene, i as EXAMPLES, k as writeLatent, l as decodeLatent, m as loadLivingRoomScene, n as COLORS, o as SEMANTIC_FILES, p as isExtraSemantic, r as CONFIG, s as channelFraction, t as CLASSES, u as emptyLanguageScene, w as saveWorkerSettings, x as relevancyOf, y as readWorkerSettings } from "./semanticScenes-BIwrZcDJ.mjs";
import { q as require_react, x as require_jsx_runtime } from "../_libs/@tanstack/react-router+[...].mjs";
import { o as Sun, p as Moon } from "../_libs/lucide-react.mjs";
import { t as create } from "../_libs/zustand.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/ThemeToggle--klbRdhl.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var WORLD_UP_X = 0;
var WORLD_UP_Y = 1;
var WORLD_UP_Z = 0;
function clamp(v, a, b) {
	return Math.max(a, Math.min(b, v));
}
function wrapPi(v) {
	const turn = Math.PI * 2;
	let x = v % turn;
	if (x > Math.PI) x -= turn;
	if (x < -Math.PI) x += turn;
	return x;
}
var CameraRig = class {
	mode = "orbit";
	targetX = 0;
	targetY = .8;
	targetZ = 0;
	yaw = .4;
	pitch = .32;
	radius = 3.4;
	eyeX = 0;
	eyeY = 1.4;
	eyeZ = 2;
	flyYaw = 0;
	flyPitch = 0;
	speed = 0;
	fovY = .86;
	keys = /* @__PURE__ */ new Set();
	drivingUntil = 0;
	zoomUntil = 0;
	lookUntil = 0;
	auto = true;
	/** Radians per second while auto-orbiting. The landing hero uses a slower rate. */
	orbitRate = .08;
	/** False after home(); true once the viewer orbits, pans, zooms, or flies. */
	userAimed = false;
	goal = null;
	savedSearch = null;
	home(scene) {
		this.mode = "orbit";
		this.targetX = scene.homeTarget[0];
		this.targetY = scene.homeTarget[1];
		this.targetZ = scene.homeTarget[2];
		const dx = scene.homeEye[0] - scene.homeTarget[0];
		const dy = scene.homeEye[1] - scene.homeTarget[1];
		const dz = scene.homeEye[2] - scene.homeTarget[2];
		this.radius = Math.max(.4, Math.hypot(dx, dy, dz));
		this.pitch = clamp(Math.asin(clamp(dy / this.radius, -1, 1)), -1.15, 1.25);
		this.yaw = Math.atan2(dx, dz);
		this.fovY = scene.homeFov ?? .86;
		this.goal = null;
		this.savedSearch = null;
		this.userAimed = false;
	}
	setFly(on) {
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
	getAngles() {
		const yaw = this.mode === "fly" ? this.flyYaw : this.yaw;
		const pitch = this.mode === "fly" ? this.flyPitch : this.pitch;
		return {
			yaw: wrapPi(yaw),
			pitch,
			radius: this.radius,
			fov: this.fovY * 180 / Math.PI
		};
	}
	setYaw(yaw) {
		this.beginAngleEdit();
		this.yaw = wrapPi(yaw);
	}
	setPitch(pitch) {
		this.beginAngleEdit();
		this.pitch = clamp(pitch, -1.15, 1.25);
	}
	setRadius(radius) {
		this.beginAngleEdit();
		this.radius = clamp(radius, .35, 18);
	}
	setFov(fovDegrees) {
		this.fovY = clamp(fovDegrees, 30, 90) * Math.PI / 180;
	}
	beginAngleEdit() {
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
	atHome(scene) {
		const dx = scene.homeEye[0] - scene.homeTarget[0];
		const dy = scene.homeEye[1] - scene.homeTarget[1];
		const dz = scene.homeEye[2] - scene.homeTarget[2];
		const radius = Math.max(.4, Math.hypot(dx, dy, dz));
		const pitch = clamp(Math.asin(clamp(dy / radius, -1, 1)), -1.15, 1.25);
		const yaw = Math.atan2(dx, dz);
		const fov = scene.homeFov ?? .86;
		if (this.mode !== "orbit" || this.goal) return false;
		const ang = (a, b) => Math.abs(wrapPi(a - b)) < .02;
		return Math.abs(this.targetX - scene.homeTarget[0]) < .02 && Math.abs(this.targetY - scene.homeTarget[1]) < .02 && Math.abs(this.targetZ - scene.homeTarget[2]) < .02 && Math.abs(this.radius - radius) < .02 && ang(this.yaw, yaw) && Math.abs(this.pitch - pitch) < .02 && Math.abs(this.fovY - fov) < .01;
	}
	rememberSearch() {
		if (this.savedSearch) return;
		this.savedSearch = {
			x: this.targetX,
			y: this.targetY,
			z: this.targetZ,
			radius: this.radius,
			yaw: this.yaw,
			pitch: this.pitch
		};
	}
	/** Fly back to the view from before the search. False when there was nothing to undo. */
	restoreSearch() {
		const saved = this.savedSearch;
		this.savedSearch = null;
		if (!saved) {
			this.goal = null;
			return false;
		}
		this.flyTo(saved.x, saved.y, saved.z, saved.radius, {
			yaw: saved.yaw,
			pitch: saved.pitch
		});
		return true;
	}
	flyTo(x, y, z, radius, aim) {
		this.userAimed = true;
		if (this.mode === "fly") this.setFly(false);
		const now = typeof performance !== "undefined" ? performance.now() : 0;
		this.goal = {
			x,
			y,
			z,
			radius: clamp(radius, .35, 80),
			sx: this.targetX,
			sy: this.targetY,
			sz: this.targetZ,
			sr: this.radius,
			yaw0: this.yaw,
			pitch0: this.pitch,
			yaw1: aim?.yaw ?? this.yaw,
			pitch1: aim?.pitch ?? this.pitch,
			t0: now,
			dur: 800
		};
	}
	orbitDrag(dx, dy) {
		this.userAimed = true;
		this.drivingUntil = performance.now() + 1600;
		this.goal = null;
		this.yaw -= dx * .005;
		this.pitch = clamp(this.pitch + dy * .005, -1.15, 1.25);
	}
	pan(dx, dy) {
		this.userAimed = true;
		this.drivingUntil = performance.now() + 1600;
		this.goal = null;
		const v = this.view();
		const s = this.radius * .0016;
		this.targetX += -v.rightX * dx * s + v.upX * dy * s;
		this.targetY += -v.rightY * dx * s + v.upY * dy * s;
		this.targetZ += -v.rightZ * dx * s + v.upZ * dy * s;
	}
	isInteracting() {
		const now = performance.now();
		return this.keys.size > 0 || this.goal !== null || now < this.zoomUntil || now < this.lookUntil;
	}
	zoom(delta) {
		this.userAimed = true;
		this.goal = null;
		this.zoomUntil = performance.now() + 400;
		this.radius = clamp(this.radius * Math.exp(delta * .0012), .35, 18);
	}
	look(dx, dy) {
		this.userAimed = true;
		this.lookUntil = performance.now() + 250;
		this.flyYaw -= dx * .0022;
		this.flyPitch = clamp(this.flyPitch - dy * .0022, -1.25, 1.25);
	}
	/** Snap a fly-to to its end. Used when a redraw is already slower than the animation. */
	finishGoal() {
		if (!this.goal) return;
		this.goal.t0 = performance.now() - this.goal.dur;
	}
	update(dt) {
		const reduce = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
		if (this.goal && this.mode === "orbit") {
			const elapsed = performance.now() - this.goal.t0;
			const u = reduce ? 1 : Math.min(1, elapsed / this.goal.dur);
			const k = u < .5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2;
			this.targetX = this.goal.sx + (this.goal.x - this.goal.sx) * k;
			this.targetY = this.goal.sy + (this.goal.y - this.goal.sy) * k;
			this.targetZ = this.goal.sz + (this.goal.z - this.goal.sz) * k;
			this.radius = this.goal.sr + (this.goal.radius - this.goal.sr) * k;
			this.yaw = this.goal.yaw0 + wrapPi(this.goal.yaw1 - this.goal.yaw0) * k;
			this.pitch = this.goal.pitch0 + (this.goal.pitch1 - this.goal.pitch0) * k;
			if (u >= 1) this.goal = null;
		} else if (this.auto && this.mode === "orbit" && performance.now() > this.drivingUntil) this.yaw += dt * this.orbitRate;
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
		const down = (code) => this.keys.has(code);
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
	view() {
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
				fovY: this.fovY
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
			fovY: this.fovY
		};
	}
};
var CELL = .16;
var INV = 1 / CELL;
var NEAR2 = CELL * .5 * (CELL * .5);
var SIZE = 1 << 18;
var MASK = 262143;
var PER = 8;
var occ = new Uint8Array(SIZE);
var cx = new Int16Array(SIZE);
var cy = new Int16Array(SIZE);
var cz = new Int16Array(SIZE);
var items = new Int32Array(SIZE * PER);
var ops = new Uint8Array(SIZE * PER);
var allow = /* @__PURE__ */ new Uint8Array(256);
var builtFor = null;
var indexed = 0;
var sawTable = false;
function armAllow(scene) {
	allow.fill(0);
	if (!scene) return;
	const rows = scene.labelTable?.labels;
	if (!rows) {
		allow.fill(1);
		allow[0] = 0;
		return;
	}
	for (let id = 1; id < rows.length && id < 256; id++) if (labelName(scene, id)) allow[id] = 1;
	sawTable = true;
}
function reset(scene) {
	occ.fill(0);
	items.fill(-1);
	sawTable = false;
	armAllow(scene);
	builtFor = scene;
	indexed = 0;
}
function hash(ix, iy, iz) {
	return ix * 73856093 ^ iy * 19349663 ^ iz * 83492791;
}
function slotOf(ix, iy, iz, insert) {
	let h = hash(ix, iy, iz) & MASK;
	for (let n = 0; n < 28; n++) {
		const s = h + n & MASK;
		if (!occ[s]) {
			if (!insert) return -1;
			occ[s] = 1;
			cx[s] = ix;
			cy[s] = iy;
			cz[s] = iz;
			const base = s * PER;
			for (let k = 0; k < PER; k++) items[base + k] = -1;
			return s;
		}
		if (cx[s] === ix && cy[s] === iy && cz[s] === iz) return s;
	}
	return -1;
}
function insert(slot, gi, label, op, pos, ids) {
	const base = slot * PER;
	const p = gi * 3;
	const px = pos[p];
	const py = pos[p + 1];
	const pz = pos[p + 2];
	let free = -1;
	let low = 0;
	let lowOp = 255;
	let repl = -1;
	let replD = 1e9;
	for (let k = 0; k < PER; k++) {
		const at = base + k;
		const cur = items[at];
		if (cur < 0) {
			free = k;
			break;
		}
		if (ops[at] < lowOp) {
			lowOp = ops[at];
			low = k;
		}
		if ((ids[cur] || 0) !== label) continue;
		const q = cur * 3;
		const dx = pos[q] - px;
		const dy = pos[q + 1] - py;
		const dz = pos[q + 2] - pz;
		const d2 = dx * dx + dy * dy + dz * dz;
		if (d2 < NEAR2 && d2 < replD) {
			repl = k;
			replD = d2;
		}
	}
	if (repl >= 0) {
		const at = base + repl;
		if (op > ops[at]) {
			items[at] = gi;
			ops[at] = op;
		}
		return;
	}
	const at = base + (free >= 0 ? free : low);
	if (free < 0 && op <= ops[at]) return;
	items[at] = gi;
	ops[at] = op;
}
/** Index a slice of labelled splats. Safe to call every frame. */
function pumpHoverIndex(scene, budget = 12e3) {
	if (!scene || scene.count <= 0) {
		if (builtFor) reset(null);
		return;
	}
	if (builtFor !== scene || indexed > scene.count) reset(scene);
	else if (!sawTable && scene.labelTable) armAllow(scene);
	const limit = Math.min(scene.count, scene.labeledCount ?? 0);
	const end = Math.min(limit, indexed + budget);
	const ids = scene.instanceIds;
	const pos = scene.positions;
	const opac = scene.opacities;
	for (let i = indexed; i < end; i++) {
		const id = ids[i];
		if (!id || !allow[id]) continue;
		const alpha = opac[i];
		if (alpha < .05) continue;
		const p = i * 3;
		const s = slotOf(Math.floor(pos[p] * INV), Math.floor(pos[p + 1] * INV), Math.floor(pos[p + 2] * INV), true);
		if (s >= 0) insert(s, i, id, Math.min(255, alpha * 255 | 0), pos, ids);
	}
	indexed = end;
}
function labelName(scene, id) {
	if (id <= 0) return null;
	const name = ((scene.labelTable?.labels[id])?.name || scene.instances[id]?.label || "").trim();
	if (!name) return null;
	const key = name.toLowerCase();
	if (key === "other" || key === "background" || key === "unlabelled" || key === "unlabeled") return null;
	return name;
}
/** Nearest sufficiently opaque labelled splat under the cursor. Ignores background. */
function pickHover(scene, view, pxCss, pyCss, backingW, backingH, clientW, clientH) {
	if (!scene.count || indexed <= 0 || builtFor !== scene) return null;
	const dpr = backingW / Math.max(1, clientW);
	const px = pxCss * dpr;
	const py = pyCss * dpr;
	const width = backingW;
	const height = backingH;
	const xndc = px / width * 2 - 1;
	const yndc = 1 - py / height * 2;
	const aspect = width / height;
	const tan = Math.tan(view.fovY * .5);
	let dx = view.fwdX + view.rightX * xndc * tan * aspect + view.upX * yndc * tan;
	let dy = view.fwdY + view.rightY * xndc * tan * aspect + view.upY * yndc * tan;
	let dz = view.fwdZ + view.rightZ * xndc * tan * aspect + view.upZ * yndc * tan;
	const len = Math.hypot(dx, dy, dz) || 1;
	dx /= len;
	dy /= len;
	dz /= len;
	const pos = scene.positions;
	const scales = scene.scales;
	const ids = scene.instanceIds;
	const opac = scene.opacities;
	const cap = 14 * dpr;
	const minRad = 6 * dpr;
	let bestCover = 0;
	let bestId = 0;
	let bestT = 0;
	const step = CELL * .7;
	for (let t = .25; t < 36; t += step) {
		if (bestId && t > bestT + CELL) break;
		const x = view.eyeX + dx * t;
		const y = view.eyeY + dy * t;
		const z = view.eyeZ + dz * t;
		const ix = Math.floor(x * INV);
		const iy = Math.floor(y * INV);
		const iz = Math.floor(z * INV);
		for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) for (let oz = -1; oz <= 1; oz++) {
			const s = slotOf(ix + ox, iy + oy, iz + oz, false);
			if (s < 0) continue;
			const base = s * PER;
			for (let k = 0; k < PER; k++) {
				const gi = items[base + k];
				if (gi < 0 || gi >= scene.count) continue;
				const nameId = ids[gi] || 0;
				if (!allow[nameId]) continue;
				const p = gi * 3;
				const vx = pos[p] - view.eyeX;
				const vy = pos[p + 1] - view.eyeY;
				const vz = pos[p + 2] - view.eyeZ;
				const depth = vx * dx + vy * dy + vz * dz;
				if (depth < .15) continue;
				const ex = vx - dx * depth;
				const ey = vy - dy * depth;
				const ez = vz - dz * depth;
				const dist = Math.hypot(ex, ey, ez);
				const pxWorld = 2 * depth * tan / height;
				const spx = dist / Math.max(1e-6, pxWorld);
				const scale = Math.max(scales[p], scales[p + 1], scales[p + 2], .004);
				if (spx > Math.min(cap, Math.max(minRad, scale * 2.2 / pxWorld))) continue;
				const cover = Math.max(opac[gi], ops[base + k] / 255) * Math.exp(-.5 * (dist / scale) * (dist / scale));
				if (cover < .04) continue;
				if (!bestId || depth < bestT - .12 || depth < bestT + .12 && cover > bestCover) {
					bestCover = cover;
					bestId = nameId;
					bestT = depth;
				}
			}
		}
	}
	if (!bestId) return null;
	const name = labelName(scene, bestId);
	if (!name) return null;
	return {
		id: bestId,
		name
	};
}
function emptyBox() {
	return {
		min: [
			Infinity,
			Infinity,
			Infinity
		],
		max: [
			-Infinity,
			-Infinity,
			-Infinity
		]
	};
}
function addPoint(box, x, y, z) {
	if (x < box.min[0]) box.min[0] = x;
	if (y < box.min[1]) box.min[1] = y;
	if (z < box.min[2]) box.min[2] = z;
	if (x > box.max[0]) box.max[0] = x;
	if (y > box.max[1]) box.max[1] = y;
	if (z > box.max[2]) box.max[2] = z;
}
function volume(box) {
	if (box.min[0] === Infinity) return 0;
	return Math.max(.04, box.max[0] - box.min[0]) * Math.max(.04, box.max[1] - box.min[1]) * Math.max(.04, box.max[2] - box.min[2]);
}
function iou(a, b) {
	if (a.min[0] === Infinity || b.min[0] === Infinity) return 0;
	const ix = Math.max(0, Math.min(a.max[0], b.max[0]) - Math.max(a.min[0], b.min[0]));
	const iy = Math.max(0, Math.min(a.max[1], b.max[1]) - Math.max(a.min[1], b.min[1]));
	const iz = Math.max(0, Math.min(a.max[2], b.max[2]) - Math.max(a.min[2], b.min[2]));
	const inter = ix * iy * iz;
	const union = volume(a) + volume(b) - inter;
	return union > 1e-6 ? inter / union : 0;
}
function horiz(a, b) {
	const dx = a.centroid[0] - b.centroid[0];
	const dz = a.centroid[2] - b.centroid[2];
	return Math.hypot(dx, dz);
}
function classNameOf(lit) {
	if (lit.lex.kind !== "class") return null;
	return CLASSES[lit.lex.index];
}
function anchorHit(inst, anchors) {
	for (const lit of anchors) {
		const name = classNameOf(lit);
		if (name && inst.className === name) return true;
	}
	return false;
}
var decoded = new Float32Array(LATENT_DIM);
function measureSharpness(scene, field) {
	if (!scene.hasLanguage || scene.count === 0) return 0;
	const step = Math.max(1, Math.floor(scene.count / 240));
	let acc = 0;
	let n = 0;
	for (let i = 0; i < scene.count; i += step) {
		decodeLatent(scene.latents, i * LATENT_DIM, field, decoded);
		if (field === "one-stage") {
			const bleed = scene.instances[scene.instanceIds[i]]?.bleed;
			if (bleed) for (let d = 0; d < LATENT_DIM; d++) decoded[d] += bleed[d] * .28;
		}
		acc += classMargin(decoded);
		n++;
	}
	return n ? acc / n : 0;
}
function describeGaussian(scene, index, field, temperature) {
	const named = scene.labelTable?.labels[scene.instanceIds[index] ?? 0]?.name;
	if (named) return [{
		label: named,
		score: 1
	}];
	decodeLatent(scene.latents, index * LATENT_DIM, field, decoded);
	if (field === "one-stage") {
		const bleed = scene.instances[scene.instanceIds[index]]?.bleed;
		if (bleed) for (let d = 0; d < LATENT_DIM; d++) decoded[d] += bleed[d] * .28;
	}
	return topLabels(decoded, temperature);
}
var LABEL_RELS = [
	{
		phrase: "on top of",
		type: "on",
		maxDist: .8
	},
	{
		phrase: "next to",
		type: "near",
		maxDist: 1.25
	},
	{
		phrase: "near the",
		type: "near",
		maxDist: 1.8
	},
	{
		phrase: "by the",
		type: "near",
		maxDist: 1.8
	},
	{
		phrase: "on the",
		type: "on",
		maxDist: .8
	},
	{
		phrase: "beside",
		type: "near",
		maxDist: 1.25
	}
];
function tidyLabelText(text) {
	return text.toLowerCase().replace(/\bshow me\b/g, " ").replace(/\bfind\b/g, " ").replace(/\s+/g, " ").trim();
}
function dropArticles(text) {
	return text.replace(/\b(the|a|an)\b/g, " ").replace(/\s+/g, " ").trim();
}
function lookupLabel(table, phrase) {
	const key = phrase.trim();
	if (!key) return null;
	const group = table.phraseGroups[key];
	if (group) {
		const ids = [];
		for (const name of group) {
			const hit = table.lookup.get(name.toLowerCase());
			if (hit) {
				for (const id of hit) if (!ids.includes(id)) ids.push(id);
			}
		}
		return ids;
	}
	const exact = table.lookup.get(key);
	if (exact?.length) return exact.slice();
	if (key.endsWith("s")) {
		const stem = table.lookup.get(key.slice(0, -1));
		if (stem?.length) return stem.slice();
	}
	const words = key.split(/\s+/).filter(Boolean);
	if (words.length < 2) return null;
	const ids = [];
	for (const word of words) {
		let hit = table.lookup.get(word);
		if (!hit?.length && word.endsWith("s")) hit = table.lookup.get(word.slice(0, -1));
		if (!hit?.length) return null;
		for (const id of hit) if (!ids.includes(id)) ids.push(id);
	}
	return ids;
}
function resolveLabelClause(table, clause) {
	const plain = dropArticles(clause);
	const named = lookupLabel(table, clause) ?? (plain !== clause ? lookupLabel(table, plain) : null);
	if (named) return new Set(named);
	let subject = clause;
	let relation = null;
	let anchorText = "";
	for (const rel of LABEL_RELS) {
		const at = clause.indexOf(rel.phrase);
		if (at <= 0) continue;
		subject = clause.slice(0, at).trim();
		anchorText = clause.slice(at + rel.phrase.length).trim();
		relation = rel;
		break;
	}
	if (!relation) return null;
	const subjects = lookupLabel(table, dropArticles(subject));
	if (!subjects) return null;
	const anchors = lookupLabel(table, dropArticles(anchorText));
	if (!anchors) return null;
	const kept = /* @__PURE__ */ new Set();
	for (const sid of subjects) {
		const inst = table.labels[sid];
		if (!inst) continue;
		for (const aid of anchors) {
			const anchor = table.labels[aid];
			if (!anchor) continue;
			const h = horiz(instAs(inst), instAs(anchor));
			const dy = inst.centroid[1] - anchor.centroid[1];
			if (relation.type === "on" ? h <= relation.maxDist && dy > -.08 && dy < 1.2 : h <= relation.maxDist) kept.add(sid);
		}
	}
	return kept;
}
function instAs(rec) {
	return {
		id: rec.id,
		label: rec.name,
		className: rec.className,
		centroid: rec.centroid,
		aabbMin: rec.aabbMin,
		aabbMax: rec.aabbMax,
		count: rec.count,
		colorName: "gray",
		bleed: /* @__PURE__ */ new Float32Array(0)
	};
}
/** Exact label-table match. Null means the phrase is not fully covered, so the latent path should run. */
function queryLabels(scene, text, _opts) {
	const table = scene.labelTable;
	if (!table) return null;
	const cleaned = tidyLabelText(text);
	if (!cleaned) return null;
	const parts = cleaned.split(/\s+or\s+/).map((part) => part.trim()).filter(Boolean);
	if (parts.length === 0) return null;
	const matched = /* @__PURE__ */ new Set();
	for (const part of parts) {
		const ids = resolveLabelClause(table, part);
		if (!ids) return null;
		for (const id of ids) matched.add(id);
	}
	const raw = new Float32Array(scene.count);
	const norm = new Float32Array(scene.count);
	let n = 0;
	const counts = /* @__PURE__ */ new Map();
	for (let i = 0; i < scene.count; i++) {
		const id = scene.instanceIds[i];
		if (!matched.has(id)) continue;
		raw[i] = 1;
		norm[i] = 1;
		n++;
		counts.set(id, (counts.get(id) ?? 0) + 1);
	}
	const hits = [];
	const quiet = [];
	let sparse = 0;
	for (const id of matched) {
		const rec = table.labels[id];
		const count = counts.get(id) ?? 0;
		if (!rec || rec.count < 50) {
			if (rec && rec.count < 50) sparse++;
			continue;
		}
		if (count === 0) {
			quiet.push(rec.name);
			continue;
		}
		hits.push({
			instanceId: id,
			label: rec.name,
			score: 1,
			count,
			centroid: rec.centroid,
			aabbMin: rec.aabbMin,
			aabbMax: rec.aabbMax
		});
	}
	hits.sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
	const names = hits.map((hit) => hit.label);
	const shown = names.length > 4 ? `${names.slice(0, 4).join(", ")} …` : names.join(", ");
	const result = {
		text,
		hits,
		explanation: names.length ? `Matched labels: ${shown} (${n.toLocaleString()} Gaussians)` : quiet.length ? `Matched labels: ${quiet.join(", ")} (0 Gaussians)` : sparse ? "That object is too small in this capture to highlight." : "No labeled object is that close to the anchor.",
		unknown: [],
		peakiness: n ? scene.count / n : 0,
		iou: null,
		sharpness: 0,
		reverse: null
	};
	publish(raw, norm);
	return result;
}
function executeQuery(scene, text, opts) {
	const semantic = Boolean(scene.labelTable);
	const covered = semantic && (scene.labeledCount ?? 0) >= scene.count && scene.count > 0;
	if (semantic && text.trim() && !covered) {
		publish(new Float32Array(scene.count), new Float32Array(scene.count));
		return {
			text,
			hits: [],
			explanation: "Indexing labels…",
			unknown: [],
			peakiness: 0,
			iou: null,
			sharpness: 0,
			reverse: null
		};
	}
	if (scene.labelTable && text.trim()) {
		const labeled = queryLabels(scene, text, opts);
		if (labeled) return labeled;
	}
	const raw = new Float32Array(scene.count);
	const norm = new Float32Array(scene.count);
	const parsed = parseQuery(text.trim());
	const sharpness = measureSharpness(scene, opts.field);
	const base = {
		text,
		hits: [],
		explanation: "",
		unknown: parsed.unknown,
		peakiness: 0,
		iou: null,
		sharpness,
		reverse: null
	};
	if (!text.trim()) {
		base.explanation = "Type a query. The Gaussians are the index.";
		publish(raw, norm);
		return base;
	}
	if (!scene.hasLanguage || !opts.featuresOn) {
		base.explanation = scene.hasLanguage ? "Language field is still training. Orbit works — search turns on after the language stage." : "This splat has RGB only. Language search needs a Studio or Live field — load an example, or run Studio once a CUDA worker is attached.";
		publish(raw, norm);
		return base;
	}
	if (parsed.clauses.length === 0) {
		base.explanation = parsed.unknown.length ? `No open-vocab basis for “${parsed.unknown[0]}”. Try a noun or a color.` : "That query didn’t contain a searchable word.";
		publish(raw, norm);
		return base;
	}
	const allow = new Uint8Array(scene.instances.length);
	allow.fill(1);
	for (const clause of parsed.clauses) {
		if (!clause.relation) continue;
		const anchors = scene.instances.filter((inst) => anchorHit(inst, clause.relation.anchor));
		if (anchors.length === 0) continue;
		const next = new Uint8Array(scene.instances.length);
		for (const inst of scene.instances) for (const anchor of anchors) {
			const h = horiz(inst, anchor);
			const dy = inst.centroid[1] - anchor.centroid[1];
			if (clause.relation.type === "on" ? h <= clause.relation.maxDist && dy > -.08 && dy < 1.2 : h <= clause.relation.maxDist) next[inst.id] = 1;
		}
		for (let i = 0; i < allow.length; i++) allow[i] = allow[i] && next[i] ? 1 : 0;
	}
	let maxRaw = 0;
	for (let i = 0; i < scene.count; i++) {
		if (!opts.visible(i)) continue;
		const id = scene.instanceIds[i];
		if (!allow[id]) continue;
		decodeLatent(scene.latents, i * LATENT_DIM, opts.field, decoded);
		if (opts.field === "one-stage") {
			const bleed = scene.instances[id]?.bleed;
			if (bleed) for (let d = 0; d < LATENT_DIM; d++) decoded[d] += bleed[d] * .28;
		}
		let best = 0;
		for (const clause of parsed.clauses) {
			if (clause.positives.length === 0) continue;
			let rel = relevancyOf(decoded, clause.positives, opts.temperature);
			for (const neg of clause.negatives) rel *= Math.exp(-2.4 * channelFraction(decoded, neg.lex));
			if (rel > best) best = rel;
		}
		raw[i] = best;
		if (best > maxRaw) maxRaw = best;
	}
	const CONFIDENT = 1.8;
	const denom = Math.max(maxRaw, CONFIDENT);
	for (let i = 0; i < scene.count; i++) norm[i] = raw[i] / denom;
	const buckets = /* @__PURE__ */ new Map();
	const sample = [];
	const step = Math.max(1, Math.floor(scene.count / 1500));
	for (let i = 0; i < scene.count; i++) {
		if (i % step === 0) sample.push(raw[i]);
		if (norm[i] < opts.threshold || !opts.visible(i)) continue;
		const id = scene.instanceIds[i];
		let b = buckets.get(id);
		if (!b) {
			b = {
				sum: 0,
				n: 0,
				box: emptyBox(),
				cx: 0,
				cy: 0,
				cz: 0
			};
			buckets.set(id, b);
		}
		b.sum += norm[i];
		b.n++;
		const o = i * 3;
		b.cx += scene.positions[o];
		b.cy += scene.positions[o + 1];
		b.cz += scene.positions[o + 2];
		addPoint(b.box, scene.positions[o], scene.positions[o + 1], scene.positions[o + 2]);
	}
	sample.sort((a, c) => a - c);
	const median = sample.length ? sample[sample.length >> 1] : 0;
	const peakiness = maxRaw / (median + .001);
	const hits = [];
	if (maxRaw >= CONFIDENT) for (const [id, b] of buckets) {
		if (b.n < 8) continue;
		const inst = scene.instances[id];
		hits.push({
			instanceId: id,
			label: inst?.label ?? "region",
			score: b.sum / b.n,
			count: b.n,
			centroid: [
				b.cx / b.n,
				b.cy / b.n,
				b.cz / b.n
			],
			aabbMin: [
				b.box.min[0],
				b.box.min[1],
				b.box.min[2]
			],
			aabbMax: [
				b.box.max[0],
				b.box.max[1],
				b.box.max[2]
			]
		});
	}
	hits.sort((a, c) => c.score - a.score || c.count - a.count);
	const top = hits.slice(0, 5);
	const pred = emptyBox();
	const gt = emptyBox();
	for (let i = 0; i < scene.count; i++) {
		if (!opts.visible(i)) continue;
		const o = i * 3;
		const x = scene.positions[o];
		const y = scene.positions[o + 1];
		const z = scene.positions[o + 2];
		if (norm[i] >= opts.threshold) addPoint(pred, x, y, z);
		const inst = scene.instances[scene.instanceIds[i]];
		if (!inst || !allow[inst.id]) continue;
		if (oracle(inst, parsed.clauses)) addPoint(gt, x, y, z);
	}
	base.hits = top;
	base.peakiness = peakiness;
	base.iou = gt.min[0] === Infinity ? null : iou(pred, gt);
	if (top.length === 0) base.explanation = maxRaw < CONFIDENT ? "No sharp peak — nothing in view matches that phrase yet." : "Nothing crossed the threshold. Drag threshold down, or try a chip.";
	else {
		const box = base.iou === null ? "" : ` · box IoU ${base.iou.toFixed(2)}`;
		base.explanation = `${top[0].label} · ${top[0].score.toFixed(2)} · peak ${peakiness.toFixed(1)}×${box}`;
	}
	publish(raw, norm);
	return base;
}
function clauseMatches(inst, clause) {
	const classes = clause.positives.filter((lit) => lit.lex.kind === "class");
	const colors = clause.positives.filter((lit) => lit.lex.kind === "color");
	const generics = clause.positives.filter((lit) => lit.lex.kind === "generic");
	if (classes.length && !classes.some((lit) => classNameOf(lit) === inst.className)) return false;
	if (colors.length && !colors.some((lit) => lit.lex.kind === "color" && COLORS[lit.lex.index] === inst.colorName)) return false;
	if (!classes.length && !colors.length && generics.length) return inst.className !== "wall" && inst.className !== "floor" && inst.className !== "ceiling";
	if (!classes.length && !colors.length && !generics.length) return false;
	for (const neg of clause.negatives) {
		if (neg.lex.kind === "color" && COLORS[neg.lex.index] === inst.colorName) return false;
		if (neg.lex.kind === "class" && classNameOf(neg) === inst.className) return false;
	}
	return true;
}
function oracle(inst, clauses) {
	return clauses.some((clause) => clauseMatches(inst, clause));
}
var buffers = {
	raw: /* @__PURE__ */ new Float32Array(0),
	norm: /* @__PURE__ */ new Float32Array(0),
	version: 0
};
function publish(raw, norm) {
	buffers.raw = raw;
	buffers.norm = norm;
	buffers.version++;
}
var runtime = {
	scene: null,
	build: "idle",
	cursor: 1,
	featuresOn: false,
	field: "studio",
	disentangle: true,
	dimStale: false,
	liveClock: 1,
	isolate: false,
	threshold: .45,
	overlay: .72,
	renderMode: "rgb",
	temperature: .36,
	hits: [],
	selected: -1,
	hasQuery: false,
	fps: 0,
	drawn: 0,
	freshFrac: 1,
	bufferMb: 0,
	interacting: false,
	/** Label id under the cursor, or -1. Drives the hover outline. */
	hoverId: -1
};
function gaussianVisible(scene, index) {
	if (runtime.build === "studio" && scene.detailT[index] > runtime.cursor) return false;
	if (runtime.build === "live" && scene.scanT[index] > runtime.cursor) return false;
	return true;
}
var TEX_W = 2048;
var VERT = `#version 300 es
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
var FRAG = `#version 300 es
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
var SplatRenderer = class {
	canvas;
	gl;
	program;
	bufCorner;
	bufIndex;
	texPos;
	texCov0;
	texCov1;
	texRgb;
	texSeg;
	texNorm;
	loc = {};
	scratch = new Float32Array(TEX_W * 16 * 4);
	scratchBytes = new Uint8Array(TEX_W * 16 * 4);
	order = /* @__PURE__ */ new Float32Array(0);
	orderN = 0;
	texH = 0;
	gpuScene = null;
	gpuCount = 0;
	gpuRev = -1;
	gpuDisentangle = true;
	normVersion = -1;
	normCount = -1;
	segScene = null;
	sortWorker = null;
	sortToken = 0;
	sortBusy = false;
	workerScene = null;
	workerCount = 0;
	postedEyeX = NaN;
	postedEyeY = NaN;
	postedEyeZ = NaN;
	postedFwdX = NaN;
	postedFwdY = NaN;
	postedFwdZ = NaN;
	postedCount = -1;
	fullResAt = 0;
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
			allowUnsorted: this.allowUnsorted
		};
	}
	lastSliceMs = 0;
	nextDrawAt = 0;
	lastStamp = "";
	orderSerial = 0;
	sortedCount = 0;
	pendingY = -1;
	pendingY1 = 0;
	pendingScene = null;
	unsortedAfter = 0;
	allowUnsorted = false;
	queuedCount = 0;
	queuedRev = -1;
	gpu = "WebGL2";
	failed = false;
	constructor(canvas) {
		this.canvas = canvas;
		const gl = canvas.getContext("webgl2", {
			alpha: false,
			antialias: false,
			premultipliedAlpha: true,
			preserveDrawingBuffer: true,
			powerPreference: "high-performance"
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
		if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(String(gl.getProgramInfoLog(program)));
		this.program = program;
		for (const name of [
			"uPos",
			"uCov0",
			"uCov1",
			"uRgb",
			"uSeg",
			"uNorm",
			"uEye",
			"uRight",
			"uUp",
			"uFwd",
			"uFocal",
			"uViewport",
			"uTexW",
			"uCursor",
			"uBuild",
			"uMode",
			"uOverlay",
			"uPop",
			"uHover",
			"uIsolate",
			"uThreshold",
			"uSplit",
			"uSplitX",
			"uRim"
		]) this.loc[name] = gl.getUniformLocation(program, name);
		this.bufCorner = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, this.bufCorner);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
			-1,
			-1,
			1,
			-1,
			-1,
			1,
			1,
			1
		]), gl.STATIC_DRAW);
		this.bufIndex = gl.createBuffer();
		this.texPos = this.makeTex();
		this.texCov0 = this.makeTex();
		this.texCov1 = this.makeTex();
		this.texRgb = this.makeTex();
		this.texSeg = this.makeTex();
		this.texNorm = this.makeTex();
		const seg = /* @__PURE__ */ new Float32Array(1024);
		for (let i = 0; i < 256; i++) {
			seg[i * 4] = .55;
			seg[i * 4 + 1] = .55;
			seg[i * 4 + 2] = .55;
			seg[i * 4 + 3] = 1;
		}
		this.allocTex(this.texSeg, 256, 1, seg);
		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
		gl.disable(gl.DEPTH_TEST);
		gl.disable(gl.CULL_FACE);
	}
	shader(type, src) {
		const gl = this.gl;
		const sh = gl.createShader(type);
		if (!sh) throw new Error("shader");
		gl.shaderSource(sh, src);
		gl.compileShader(sh);
		if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(String(gl.getShaderInfoLog(sh)));
		return sh;
	}
	makeTex() {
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
	allocTex(tex, width, height, data) {
		const gl = this.gl;
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, width, height, 0, gl.RGBA, gl.FLOAT, data);
	}
	resize() {
		const now = performance.now();
		if (runtime.interacting) this.fullResAt = now + 150;
		const cap = now < this.fullResAt ? 1 : window.innerWidth < 800 ? 1.5 : 2;
		const dpr = Math.min(window.devicePixelRatio || 1, cap);
		const w = Math.max(1, Math.floor(this.canvas.clientWidth * dpr));
		const h = Math.max(1, Math.floor(this.canvas.clientHeight * dpr));
		if (this.canvas.width !== w || this.canvas.height !== h) {
			this.canvas.width = w;
			this.canvas.height = h;
		}
	}
	render(view) {
		this.resize();
		const w = this.canvas.width;
		const h = this.canvas.height;
		const scene = runtime.scene;
		if (!scene || scene.count === 0) {
			runtime.drawn = 0;
			this.lastStamp = "";
			this.gl.viewport(0, 0, w, h);
			this.gl.clearColor(.055, .06, .045, 1);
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
		if (!this.allowUnsorted && this.gpuCount >= 35e4 && this.sortedCount < this.gpuCount) {
			this.requestSort(scene, view);
			if (!this.unsortedAfter) this.unsortedAfter = now + 4e3;
			if (now < this.unsortedAfter) {
				runtime.drawn = this.lastDrawnCount();
				return;
			}
		} else this.unsortedAfter = 0;
		const t0 = performance.now();
		this.drawSorted(scene, view, w, h);
		this.lastDrawMs = performance.now() - t0;
		this.lastStamp = stamp;
		if (this.lastDrawMs > 80) this.nextDrawAt = performance.now() + Math.min(1200, this.lastDrawMs);
	}
	lastDrawnCount() {
		return Math.min(this.orderN, runtime.scene?.count ?? 0);
	}
	frameStamp(scene, view, w, h) {
		const q = (n) => Math.round(n * 1e4);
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
			Math.round(runtime.cursor * 1e3),
			Math.round(runtime.overlay * 100),
			runtime.isolate ? 1 : 0,
			Math.round(runtime.threshold * 100),
			runtime.hasQuery ? 1 : 0,
			runtime.hoverId,
			runtime.disentangle ? 1 : 0,
			q(view.eyeX),
			q(view.eyeY),
			q(view.eyeZ),
			q(view.fwdX),
			q(view.fwdY),
			q(view.fwdZ),
			q(view.upX),
			q(view.fovY)
		].join(",");
	}
	sliceRows() {
		if (this.lastSliceMs <= 0) return 16;
		if (this.lastSliceMs < 6) return 200;
		if (this.lastSliceMs < 14) return 48;
		return 12;
	}
	/** Upload a few texture rows and return true when more remain. */
	pumpUpload() {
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
	finishUpload(scene) {
		this.gpuCount = this.queuedCount;
		this.gpuRev = this.queuedRev;
		this.gpuDisentangle = runtime.disentangle;
		const n = this.gpuCount;
		if (this.sortedCount >= n && this.order.length >= n) {
			this.orderN = n;
			this.uploadOrder(n);
			this.orderSerial += 1;
		} else if (this.orderN < n) this.growOrder(n);
		this.syncWorker(scene, 0, n);
	}
	drawSorted(scene, view, w, h) {
		const gl = this.gl;
		gl.viewport(0, 0, w, h);
		gl.clearColor(.055, .06, .045, 1);
		gl.clear(gl.COLOR_BUFFER_BIT);
		this.syncNorm(scene);
		this.requestSort(scene, view);
		const drawn = Math.min(this.orderN, scene.count);
		runtime.drawn = drawn;
		if (!drawn) return;
		const fy = h * .5 / Math.tan(view.fovY * .5);
		const mode = runtime.renderMode === "depth" ? 1 : runtime.renderMode === "opacity" ? 2 : runtime.renderMode === "relevancy" ? 3 : runtime.renderMode === "segmentation" ? 4 : runtime.renderMode === "split" ? 5 : 0;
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
		gl.uniform1f(this.loc.uSplitX, w * .5);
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
	bindTex(unit, tex, name) {
		const gl = this.gl;
		gl.activeTexture(gl.TEXTURE0 + unit);
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.uniform1i(this.loc[name], unit);
	}
	syncScene(scene) {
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
		if (grew || revised || this.segScene !== scene) this.uploadSeg(scene);
	}
	allocByte(tex, width, height) {
		const gl = this.gl;
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
	}
	uploadRange(scene, from, to) {
		if (to <= from) return;
		const y0 = Math.floor(from / TEX_W);
		const y1 = Math.ceil(to / TEX_W);
		const batch = 16;
		for (let y = y0; y < y1; y += batch) {
			const rows = Math.min(batch, y1 - y);
			this.pack(scene, y, rows);
			y * TEX_W;
			const n = rows * TEX_W;
			this.subFloat(this.texPos, y, rows, this.scratch.subarray(0, n * 4));
			this.packCov0(scene, y, rows);
			this.subFloat(this.texCov0, y, rows, this.scratch.subarray(0, n * 4));
			this.packCov1(scene, y, rows);
			this.subFloat(this.texCov1, y, rows, this.scratch.subarray(0, n * 4));
			this.packRgb(scene, y, rows);
			this.subFloat(this.texRgb, y, rows, this.scratch.subarray(0, n * 4));
		}
	}
	subFloat(tex, y, rows, data) {
		const gl = this.gl;
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, TEX_W, rows, gl.RGBA, gl.FLOAT, data);
	}
	pack(scene, y, rows) {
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
	packCov0(scene, y, rows) {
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
	packCov1(scene, y, rows) {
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
	packRgb(scene, y, rows) {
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
	uploadSeg(scene) {
		this.segScene = scene;
		const dst = /* @__PURE__ */ new Float32Array(1024);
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
	syncNorm(scene) {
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
				bytes[o] = rel <= 0 ? 0 : rel >= 1 ? 255 : rel * 255 | 0;
				bytes[o + 1] = 0;
				bytes[o + 2] = 0;
				bytes[o + 3] = 255;
			}
			const gl = this.gl;
			gl.bindTexture(gl.TEXTURE_2D, this.texNorm);
			gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, TEX_W, nRows, gl.RGBA, gl.UNSIGNED_BYTE, bytes.subarray(0, n * 4));
		}
	}
	growOrder(count) {
		const next = new Float32Array(count);
		if (this.orderN > 0) next.set(this.order.subarray(0, Math.min(this.orderN, count)));
		for (let i = this.orderN; i < count; i++) next[i] = i;
		this.order = next;
		this.orderN = count;
		this.uploadOrder(count);
	}
	uploadOrder(n) {
		const gl = this.gl;
		gl.bindBuffer(gl.ARRAY_BUFFER, this.bufIndex);
		gl.bufferData(gl.ARRAY_BUFFER, this.order.subarray(0, n), gl.DYNAMIC_DRAW);
	}
	syncWorker(scene, _from, to) {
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
		worker.postMessage({
			type: "geom",
			start,
			xyz
		}, [xyz.buffer]);
		this.postedCount = -1;
	}
	requestSort(scene, view) {
		this.ensureWorker();
		const worker = this.sortWorker;
		if (!worker || this.workerCount < scene.count) return;
		if (!(Math.hypot(view.eyeX - this.postedEyeX, view.eyeY - this.postedEyeY, view.eyeZ - this.postedEyeZ) > 8e-4 || Math.abs(view.fwdX * this.postedFwdX + view.fwdY * this.postedFwdY + view.fwdZ * this.postedFwdZ - 1) > 1e-5 || this.postedCount !== scene.count)) return;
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
			eye: [
				view.eyeX,
				view.eyeY,
				view.eyeZ
			],
			fwd: [
				view.fwdX,
				view.fwdY,
				view.fwdZ
			]
		});
	}
	ensureWorker() {
		if (this.sortWorker) return;
		const worker = new Worker(new URL("./sort.worker.ts", import.meta.url), { type: "module" });
		worker.onmessage = (event) => {
			const msg = event.data;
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
	pick(view, pxCss, pyCss) {
		const scene = runtime.scene;
		if (!scene) return -1;
		const dpr = this.canvas.width / Math.max(1, this.canvas.clientWidth);
		const width = this.canvas.width;
		const height = this.canvas.height;
		const px = pxCss * dpr;
		const py = pyCss * dpr;
		height * .5 / Math.tan(view.fovY * .5);
		const xndc = px / width * 2 - 1;
		const yndc = 1 - py / height * 2;
		const aspect = width / height;
		const tan = Math.tan(view.fovY * .5);
		const dx = view.fwdX + view.rightX * xndc * tan * aspect + view.upX * yndc * tan;
		const dy = view.fwdY + view.rightY * xndc * tan * aspect + view.upY * yndc * tan;
		const dz = view.fwdZ + view.rightZ * xndc * tan * aspect + view.upZ * yndc * tan;
		const len = Math.hypot(dx, dy, dz) || 1;
		const dirX = dx / len;
		const dirY = dy / len;
		const dirZ = dz / len;
		let best = -1;
		let bestD = .09;
		const step = 1;
		for (let i = 0; i < scene.count; i += step) {
			if (!gaussianVisible(scene, i)) continue;
			const o = i * 3;
			const vx = scene.positions[o] - view.eyeX;
			const vy = scene.positions[o + 1] - view.eyeY;
			const vz = scene.positions[o + 2] - view.eyeZ;
			const t = vx * dirX + vy * dirY + vz * dirZ;
			if (t < .15) continue;
			const dist = Math.hypot(vx - dirX * t, vy - dirY * t, vz - dirZ * t);
			const reach = Math.max(scene.scales[o], scene.scales[o + 1], scene.scales[o + 2]) * 2.4;
			if (dist < Math.max(reach, .03) && dist < bestD) {
				bestD = dist;
				best = i;
			}
		}
		return best;
	}
	projectPoint(view, x, y, z) {
		const w = this.canvas.clientWidth;
		const h = this.canvas.clientHeight;
		const dw = this.canvas.width;
		const dh = this.canvas.height;
		const fy = dh * .5 / Math.tan(view.fovY * .5);
		const wx = x - view.eyeX;
		const wy = y - view.eyeY;
		const wz = z - view.eyeZ;
		const cx = wx * view.rightX + wy * view.rightY + wz * view.rightZ;
		const cy = wx * view.upX + wy * view.upY + wz * view.upZ;
		const cz = wx * view.fwdX + wy * view.fwdY + wz * view.fwdZ;
		if (cz < .1) return {
			x: 0,
			y: 0,
			ok: false
		};
		return {
			x: (dw * .5 + fy * cx / cz) * (w / dw),
			y: (dh * .5 - fy * cy / cz) * (h / dh),
			ok: true
		};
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
};
var SH_C0 = .28209479177387814;
function mulberry32(seed) {
	let a = seed >>> 0;
	return () => {
		a |= 0;
		a = a + 1831565813 | 0;
		let t = Math.imul(a ^ a >>> 15, 1 | a);
		t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
		return ((t ^ t >>> 14) >>> 0) / 4294967296;
	};
}
function covFrom(sx, sy, sz, qx, qy, qz, qw, dst, o) {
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
function propType(type) {
	switch (type) {
		case "float":
		case "float32": return {
			size: 4,
			read: (v, o) => v.getFloat32(o, true)
		};
		case "double":
		case "float64": return {
			size: 8,
			read: (v, o) => v.getFloat64(o, true)
		};
		case "uchar":
		case "uint8": return {
			size: 1,
			read: (v, o) => v.getUint8(o)
		};
		case "char":
		case "int8": return {
			size: 1,
			read: (v, o) => v.getInt8(o)
		};
		case "ushort":
		case "uint16": return {
			size: 2,
			read: (v, o) => v.getUint16(o, true)
		};
		case "short":
		case "int16": return {
			size: 2,
			read: (v, o) => v.getInt16(o, true)
		};
		case "uint":
		case "uint32": return {
			size: 4,
			read: (v, o) => v.getUint32(o, true)
		};
		case "int":
		case "int32": return {
			size: 4,
			read: (v, o) => v.getInt32(o, true)
		};
		default: return null;
	}
}
function sceneFromPly(buffer, name) {
	const bytes = new Uint8Array(buffer);
	let headerEnd = 0;
	const marker = "end_header";
	for (let i = 0; i < Math.min(bytes.length, 2e6) - 10; i++) {
		let ok = true;
		for (let k = 0; k < 10; k++) if (bytes[i + k] !== marker.charCodeAt(k)) {
			ok = false;
			break;
		}
		if (ok) {
			headerEnd = i + 10;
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
	const props = [];
	let stride = 0;
	for (const line of header.split(/\r?\n/)) {
		const m = line.match(/^property\s+(\w+)\s+(\w+)/);
		if (!m) continue;
		const spec = propType(m[1]);
		if (!spec) continue;
		props.push({
			name: m[2],
			size: spec.size,
			read: spec.read
		});
		stride += spec.size;
	}
	const step = Math.max(1, Math.ceil(count / 4e4));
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
	const idx = (prop) => props.findIndex((p) => p.name === prop);
	const ix = idx("x");
	const iy = idx("y");
	const iz = idx("z");
	if (ix < 0 || iy < 0 || iz < 0) throw new Error("PLY is missing x y z.");
	const offsets = [];
	let cursor = 0;
	for (const p of props) {
		offsets.push(cursor);
		cursor += p.size;
	}
	const readAt = (base, prop, fallback) => {
		const i = idx(prop);
		if (i < 0) return fallback;
		return props[i].read(view, base + offsets[i]);
	};
	if (!binary) {
		const lines = new TextDecoder().decode(bytes.subarray(headerEnd)).split(/\r?\n/).filter((l) => l.trim().length > 0);
		let out = 0;
		for (let i = 0; i < lines.length && out < n; i += step) {
			const parts = lines[i].trim().split(/\s+/).map(Number);
			const map = (prop, fallback) => {
				const iProp = idx(prop);
				return iProp >= 0 && Number.isFinite(parts[iProp]) ? parts[iProp] : fallback;
			};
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
		return finish(name, out, positions, scales, colors, opacities, cov, rots, minX, minY, minZ, maxX, maxY, maxZ);
	}
	let out = 0;
	for (let i = 0; i < count && out < n; i += step) {
		const base = headerEnd + i * stride;
		if (base + stride > buffer.byteLength) break;
		const map = (prop, fallback) => readAt(base, prop, fallback);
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
	return finish(name, out, positions, scales, colors, opacities, cov, rots, minX, minY, minZ, maxX, maxY, maxZ);
}
function pushVert(out, map, positions, scales, colors, opacities, cov, rots, bounds) {
	const x = map("x", 0);
	const y = map("y", 0);
	const z = map("z", 0);
	let r = map("red", -1);
	let g = map("green", -1);
	let b = map("blue", -1);
	if (r < 0) {
		r = map("f_dc_0", 0) * SH_C0 + .5;
		g = map("f_dc_1", 0) * SH_C0 + .5;
		b = map("f_dc_2", 0) * SH_C0 + .5;
	} else if (r > 1 || g > 1 || b > 1) {
		r /= 255;
		g /= 255;
		b /= 255;
	}
	let sx = map("scale_0", .03);
	let sy = map("scale_1", sx);
	let sz = map("scale_2", sx);
	if (sx < 0 || sy < 0 || sz < 0) {
		sx = Math.exp(sx);
		sy = Math.exp(sy);
		sz = Math.exp(sz);
	}
	sx = Math.min(Math.abs(sx) || .02, .5);
	sy = Math.min(Math.abs(sy) || .02, .5);
	sz = Math.min(Math.abs(sz) || .02, .5);
	let opacity = map("opacity", .8);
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
	opacities[out] = Math.max(.05, Math.min(1, opacity));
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
function finish(name, n, positions, scales, colors, opacities, cov, rots, minX, minY, minZ, maxX, maxY, maxZ, kind = "ply", options) {
	const cx = (minX + maxX) / 2;
	const cy = (minY + maxY) / 2;
	const cz = (minZ + maxZ) / 2;
	const span = Math.max(maxX - minX, maxY - minY, maxZ - minZ, .5);
	const splat = kind === "splat";
	const shell = emptyLanguageScene({
		id: `${splat ? "splat" : "ply"}-${name.replace(/\W+/g, "-").toLowerCase()}`,
		name: name.replace(splat ? /\.splat$/i : /\.ply$/i, ""),
		blurb: splat ? "Imported .splat (Splatware / web Gaussian). Solid view + browser language field ready." : "Imported 3D Gaussian splat. RGB orbit is live. This file has no language field yet.",
		count: n,
		positions: positions.slice(0, n * 3),
		scales: scales.slice(0, n * 3),
		colors: colors.slice(0, n * 3),
		opacities: opacities.slice(0, n),
		cov: cov.slice(0, n * 6),
		homeEye: [
			cx,
			cy + span * .15,
			cz + span * .9
		],
		homeTarget: [
			cx,
			cy,
			cz
		]
	});
	shell.source = kind;
	if (!options?.keepScales) ensureSolidScales(shell, rots);
	if (options?.skipLanguage) return shell;
	return embedLanguageOnPly(shell);
}
/** antimatter15 / Splatware .splat: 32 bytes, little-endian, xyz + linear scale + RGBA + quat wxyz. */
function parseSplat(buffer, name, options = {}) {
	if (buffer.byteLength % 32 !== 0) throw new Error("This .splat file is truncated — byte length must be a multiple of 32.");
	const count = buffer.byteLength / 32;
	if (count === 0) throw new Error("This .splat file has no Gaussians.");
	const cap = options.maxCount ?? 4e4;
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
		sx = Math.min(Math.abs(sx) || (options.keepScales ? 0 : .02), .5);
		sy = Math.min(Math.abs(sy) || (options.keepScales ? 0 : .02), .5);
		sz = Math.min(Math.abs(sz) || (options.keepScales ? 0 : .02), .5);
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
		opacities[out] = options.keepScales ? Math.max(0, Math.min(1, bytes[base + 27] / 255)) : Math.max(.05, Math.min(1, bytes[base + 27] / 255));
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
var COLOR_RGB = {
	red: [
		.78,
		.16,
		.12
	],
	orange: [
		.86,
		.48,
		.14
	],
	yellow: [
		.9,
		.82,
		.28
	],
	green: [
		.24,
		.58,
		.24
	],
	blue: [
		.18,
		.34,
		.68
	],
	cyan: [
		.4,
		.78,
		.86
	],
	pink: [
		.86,
		.42,
		.55
	],
	white: [
		.92,
		.91,
		.88
	],
	black: [
		.1,
		.1,
		.11
	],
	brown: [
		.5,
		.32,
		.16
	],
	gray: [
		.55,
		.55,
		.52
	],
	teal: [
		.16,
		.46,
		.42
	]
};
function nearestColor(r, g, b) {
	let best = "gray";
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
function colorBucket(r, g, b) {
	switch (nearestColor(r, g, b)) {
		case "black": return 0;
		case "white":
		case "gray": return 1;
		case "red":
		case "pink": return 2;
		case "orange":
		case "yellow": return 3;
		case "green":
		case "teal": return 4;
		case "blue": return 5;
		case "cyan": return 6;
		default: return 7;
	}
}
function guessClass(dx, dy, dz, cy, minY, maxY, extent, color) {
	const horiz = Math.max(dx, dz);
	const thin = Math.min(dx, dz);
	const above = cy - minY;
	const yNorm = above / Math.max(maxY - minY, 1e-4);
	const flat = dy < Math.max(horiz * .35, extent * .035) && dy < extent * .22;
	const slab = thin < extent * .12 && Math.max(dx, dz) > extent * .28 && dy > extent * .22;
	const tallThin = dy > horiz * 1.15 && dy > extent * .12 && thin < extent * .22;
	if (horiz < extent * .1 && dy < extent * .12) {
		if (color === "green" || color === "teal") return "plant";
		if (color === "yellow" || color === "orange") return "lamp";
		if (color === "red" || color === "pink") return dy >= horiz * .45 ? "mug" : "apple";
		if (color === "white" || color === "gray") return dy > horiz ? "vase" : "mug";
		if (color === "black" || color === "blue") return dy > horiz * .8 ? "bottle" : "mug";
		if (color === "brown") return dy > horiz * .8 ? "chair" : "book";
		return "book";
	}
	if (tallThin) {
		if (color === "yellow" || color === "white" || color === "orange") return "lamp";
		return "plant";
	}
	if (yNorm > .84 && flat && horiz > extent * .28) return "ceiling";
	if (slab && yNorm > .12) return color === "cyan" ? "window" : "wall";
	if (flat && above <= extent * .08) return "floor";
	if (flat && above < extent * .16) return horiz > extent * .2 ? "floor" : "rug";
	if (flat && above < extent * .62) {
		if ((color === "brown" || color === "orange") && horiz > extent * .45) return "desk";
		return "table";
	}
	if ((color === "black" || color === "blue") && dy > horiz * .4 && horiz < extent * .45) return horiz > extent * .16 ? "tv" : "monitor";
	if (color === "green" || color === "teal") return "plant";
	if (horiz > extent * .3 && dy < extent * .4 && yNorm < .55) return "sofa";
	if (color === "brown" || color === "orange") return dy > horiz ? "chair" : "shelf";
	return "chair";
}
function guessMaterial(color, className) {
	if (className === "window" || className === "bottle" || className === "vase" || className === "mug" || className === "tv" || className === "monitor") return "glass";
	if (color === "brown" || color === "orange" || className === "table" || className === "desk" || className === "shelf" || className === "chair" || className === "floor") return "wood";
	if (className === "sofa" || className === "cushion" || className === "rug" || className === "pillow" || color === "pink" || color === "teal") return "fabric";
	if (color === "blue" || color === "white") return "glass";
	return "metal";
}
/** Lift pin-dot 3DGS scales so an imported room reads as solid anisotropic splats. */
function ensureSolidScales(scene, rots) {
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
	const extent = Math.max(maxX - minX, maxY - minY, maxZ - minZ, .001);
	const sorted = Array.from(samples).sort((a, b) => a - b);
	const median = sorted[sorted.length >> 1] || 1e-4;
	const target = Math.min(.08, Math.max(.02, extent * .012));
	const boost = median < target * .55 ? target / Math.max(median, 1e-6) : 1;
	const floor = extent * .004;
	for (let i = 0; i < n; i++) {
		const o = i * 3;
		const sx = Math.min(.5, Math.max(floor, scene.scales[o] * boost));
		const sy = Math.min(.5, Math.max(floor, scene.scales[o + 1] * boost));
		const sz = Math.min(.5, Math.max(floor, scene.scales[o + 2] * boost));
		scene.scales[o] = sx;
		scene.scales[o + 1] = sy;
		scene.scales[o + 2] = sz;
		const r = i * 4;
		covFrom(sx, sy, sz, rots && r + 3 < rots.length ? rots[r] : 0, rots && r + 3 < rots.length ? rots[r + 1] : 0, rots && r + 3 < rots.length ? rots[r + 2] : 0, rots && r + 3 < rots.length ? rots[r + 3] : 1, scene.cov, i * 6);
	}
}
function clusterCentroid(c) {
	const n = Math.max(1, c.indices.length);
	return [
		c.sx / n,
		c.sy / n,
		c.sz / n
	];
}
function dist2(a, b) {
	const dx = a[0] - b[0];
	const dy = a[1] - b[1];
	const dz = a[2] - b[2];
	return dx * dx + dy * dy + dz * dz;
}
function fillCluster(scene, indices) {
	const c = {
		indices,
		sx: 0,
		sy: 0,
		sz: 0,
		sr: 0,
		sg: 0,
		sb: 0,
		min: [
			Infinity,
			Infinity,
			Infinity
		],
		max: [
			-Infinity,
			-Infinity,
			-Infinity
		]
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
function absorbCluster(into, from) {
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
function splitCluster(scene, cell) {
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
	const left = [];
	const right = [];
	for (const i of cell.indices) if (scene.positions[i * 3 + axis] <= mid) left.push(i);
	else right.push(i);
	if (left.length < 8 || right.length < 8) return null;
	return [fillCluster(scene, left), fillCluster(scene, right)];
}
function clusterGaussians(scene) {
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
	const extent = Math.max(maxX - minX, maxY - minY, maxZ - minZ, .001);
	const cell = Math.max(extent / 6, 1e-4);
	const buckets = /* @__PURE__ */ new Map();
	for (let i = 0; i < n; i++) {
		const o = i * 3;
		const key = `${Math.floor(scene.positions[o] / cell)}|${Math.floor(scene.positions[o + 1] / cell)}|${Math.floor(scene.positions[o + 2] / cell)}|${colorBucket(scene.colors[o], scene.colors[o + 1], scene.colors[o + 2])}`;
		const list = buckets.get(key);
		if (list) list.push(i);
		else buckets.set(key, [i]);
	}
	let cells = [...buckets.values()].map((indices) => fillCluster(scene, indices));
	const minCount = Math.max(8, Math.floor(n * .0015));
	let guard = 0;
	while (cells.length > 1 && guard++ < 8e3) {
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
function embedLanguageOnPly(scene) {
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
	const extent = Math.max(maxX - minX, maxY - minY, maxZ - minZ, .001);
	const latents = new Float32Array(n * LATENT_DIM);
	const instanceIds = new Uint16Array(n);
	const canons = [];
	const instances = cells.map((cell, id) => {
		const count = cell.indices.length;
		const centroid = clusterCentroid(cell);
		const colorName = nearestColor(cell.sr / count, cell.sg / count, cell.sb / count);
		const className = guessClass(Math.max(cell.max[0] - cell.min[0], 1e-4), Math.max(cell.max[1] - cell.min[1], 1e-4), Math.max(cell.max[2] - cell.min[2], 1e-4), centroid[1], minY, maxY, extent, colorName);
		const material = guessMaterial(colorName, className);
		const matW = className === "floor" || className === "wall" || className === "ceiling" ? .2 : .7;
		const canon = new Float32Array(LATENT_DIM);
		writeLatent(canon, 0, [[className, 1]], [[colorName, .9]], [[material, matW]], rng);
		canons.push(canon);
		for (const i of cell.indices) {
			writeLatent(latents, i * LATENT_DIM, [[className, 1]], [[colorName, .9]], [[material, matW]], rng);
			instanceIds[i] = id;
		}
		return {
			id,
			label: `${colorName} ${className}`,
			className,
			centroid,
			aabbMin: [
				cell.min[0],
				cell.min[1],
				cell.min[2]
			],
			aabbMax: [
				cell.max[0],
				cell.max[1],
				cell.max[2]
			],
			count,
			colorName,
			bleed: new Float32Array(LATENT_DIM)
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
	const chips = [];
	for (const inst of ranked) {
		if (!chips.includes(inst.label)) chips.push(inst.label);
		if (chips.length === 4) break;
	}
	scene.latents = latents;
	scene.instanceIds = instanceIds;
	scene.instances = instances;
	scene.hasLanguage = true;
	if (scene.source === "splat") scene.blurb = "Imported .splat (Splatware / web Gaussian). Solid view + browser language field ready.";
	else {
		scene.source = "ply";
		scene.blurb = "Imported splat with browser language field. Search like the examples.";
	}
	scene.chips = chips;
	return scene;
}
function isolatedPly(scene) {
	const norm = buffers.norm;
	const lines = [
		"ply",
		"format ascii 1.0",
		"comment Splat Search isolated subset"
	];
	const ids = [];
	for (let i = 0; i < scene.count; i++) if (norm.length === scene.count && norm[i] >= runtime.threshold) ids.push(i);
	lines.push(`element vertex ${ids.length}`, "property float x", "property float y", "property float z");
	lines.push("property float f_dc_0", "property float f_dc_1", "property float f_dc_2");
	lines.push("property float opacity", "property float scale_0", "property float scale_1", "property float scale_2");
	lines.push("property float rot_0", "property float rot_1", "property float rot_2", "property float rot_3", "end_header");
	for (const i of ids) {
		const o = i * 3;
		const r = scene.colors[o];
		const g = scene.colors[o + 1];
		const b = scene.colors[o + 2];
		const a = Math.min(.99, Math.max(.01, scene.opacities[i]));
		const logit = Math.log(a / (1 - a));
		lines.push([
			scene.positions[o],
			scene.positions[o + 1],
			scene.positions[o + 2],
			(r - .5) / SH_C0,
			(g - .5) / SH_C0,
			(b - .5) / SH_C0,
			logit,
			Math.log(Math.max(1e-4, scene.scales[o])),
			Math.log(Math.max(1e-4, scene.scales[o + 1])),
			Math.log(Math.max(1e-4, scene.scales[o + 2])),
			1,
			0,
			0,
			0
		].join(" "));
	}
	return lines.join("\n");
}
function downloadText(filename, text, mime) {
	const blob = new Blob([text], { type: mime });
	const url = URL.createObjectURL(blob);
	const a = document.createElement("a");
	a.href = url;
	a.download = filename;
	a.click();
	URL.revokeObjectURL(url);
}
function sceneFromManifest(data) {
	const instances = data.instances ?? [];
	if (!instances.length) throw new Error("Manifest needs instances.");
	const rng = mulberry32(7);
	const cap = Math.min(8e3, instances.reduce((s, inst) => s + (inst.count ?? 80), 0));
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
	const built = [];
	instances.forEach((inst, id) => {
		const count = Math.min(inst.count ?? 80, cap - n);
		const center = inst.center ?? [
			0,
			.5,
			0
		];
		const radius = inst.radius ?? [
			.08,
			.08,
			.08
		];
		const rgb = inst.rgb ?? [
			.7,
			.7,
			.7
		];
		const className = inst.className || "mug";
		const color = inst.color || "gray";
		const material = inst.material || "wood";
		const latent = new Float32Array(LATENT_DIM);
		writeLatent(latent, 0, [[className, 1]], [[color, .8]], [[material, .5]], rng);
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
			const s = .018;
			scales[o] = s;
			scales[o + 1] = s;
			scales[o + 2] = s;
			colors[o] = rgb[0];
			colors[o + 1] = rgb[1];
			colors[o + 2] = rgb[2];
			opacities[n] = .9;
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
			centroid: [
				cx / c,
				cy / c,
				cz / c
			],
			aabbMin: [
				center[0] - radius[0],
				center[1] - radius[1],
				center[2] - radius[2]
			],
			aabbMax: [
				center[0] + radius[0],
				center[1] + radius[1],
				center[2] + radius[2]
			],
			count: c,
			colorName: color,
			bleed: new Float32Array(LATENT_DIM)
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
		homeEye: [
			.4,
			1.2,
			1.6
		],
		homeTarget: [
			0,
			.6,
			0
		]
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
var DB = "splat-search-user-scenes";
var META = "meta";
var FILES = "files";
function db() {
	return new Promise((resolve, reject) => {
		const open = indexedDB.open(DB, 1);
		open.onupgradeneeded = () => {
			const base = open.result;
			if (!base.objectStoreNames.contains(META)) base.createObjectStore(META, { keyPath: "id" });
			if (!base.objectStoreNames.contains(FILES)) base.createObjectStore(FILES, { keyPath: "id" });
		};
		open.onsuccess = () => resolve(open.result);
		open.onerror = () => reject(open.error ?? /* @__PURE__ */ new Error("Could not open saved scenes."));
	});
}
function txDone(tx) {
	return new Promise((resolve, reject) => {
		tx.oncomplete = () => resolve();
		tx.onerror = () => reject(tx.error ?? /* @__PURE__ */ new Error("Could not save the scene."));
		tx.onabort = () => reject(tx.error ?? /* @__PURE__ */ new Error("Could not save the scene."));
	});
}
async function listUserScenes() {
	const base = await db();
	return new Promise((resolve, reject) => {
		const req = base.transaction(META, "readonly").objectStore(META).getAll();
		req.onsuccess = () => {
			const rows = req.result ?? [];
			rows.sort((a, b) => b.createdAt - a.createdAt);
			resolve(rows);
		};
		req.onerror = () => reject(req.error ?? /* @__PURE__ */ new Error("Could not list scenes."));
	});
}
async function saveUserScene(meta, files) {
	const tx = (await db()).transaction([META, FILES], "readwrite");
	tx.objectStore(META).put(meta);
	tx.objectStore(FILES).put({
		id: meta.id,
		...files
	});
	await txDone(tx);
}
async function deleteUserScene(id) {
	const tx = (await db()).transaction([META, FILES], "readwrite");
	tx.objectStore(META).delete(id);
	tx.objectStore(FILES).delete(id);
	await txDone(tx);
	releaseMounted(id);
}
async function readFiles(id) {
	const base = await db();
	return new Promise((resolve, reject) => {
		const req = base.transaction(FILES, "readonly").objectStore(FILES).get(id);
		req.onsuccess = () => resolve(req.result ?? null);
		req.onerror = () => reject(req.error ?? /* @__PURE__ */ new Error("Could not read the scene."));
	});
}
function vec(value, fallback) {
	if (!Array.isArray(value) || value.length < 3) return fallback;
	return value.slice(0, 3).map((v) => typeof v === "number" && Number.isFinite(v) ? v : 0);
}
function colorOf(id) {
	const hue = id * 47 % 360;
	const s = .55;
	const l = .55;
	const a = s * Math.min(l, .44999999999999996);
	const f = (n) => {
		const k = (n + hue / 30) % 12;
		return l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
	};
	return [
		Math.round(f(0) * 255),
		Math.round(f(8) * 255),
		Math.round(f(4) * 255)
	];
}
/** Force the example-loader id and fill any fields the example schema requires. */
function normalizeSceneJson(raw, id, name) {
	const src = raw && typeof raw === "object" ? raw : {};
	const homeRaw = src.home && typeof src.home === "object" ? src.home : {};
	const home = {
		name: typeof homeRaw.name === "string" ? homeRaw.name : "View 1",
		eye: vec(homeRaw.eye, [
			0,
			2,
			4
		]),
		target: vec(homeRaw.target, [
			0,
			1,
			0
		]),
		fovY: typeof homeRaw.fovY === "number" ? homeRaw.fovY : .8
	};
	const viewsIn = Array.isArray(src.views) ? src.views : [];
	const views = (viewsIn.length ? viewsIn : [home]).map((view) => {
		const row = view && typeof view === "object" ? view : {};
		return {
			name: typeof row.name === "string" ? row.name : "View",
			eye: vec(row.eye, home.eye),
			target: vec(row.target, home.target),
			fovY: typeof row.fovY === "number" ? row.fovY : home.fovY,
			...typeof row.cutY === "number" ? { cutY: row.cutY } : {}
		};
	});
	const labels = (Array.isArray(src.labels) ? src.labels : []).map((row, index) => {
		const label = row && typeof row === "object" ? row : {};
		const labelId = typeof label.id === "number" ? label.id : index;
		const labelName = typeof label.name === "string" && label.name.trim() ? label.name.trim() : `object ${labelId}`;
		const basis = label.basis && typeof label.basis === "object" ? label.basis : {};
		const classes = Array.isArray(basis.classes) && basis.classes.length ? basis.classes : [[labelName, 1]];
		const seg = Array.isArray(label.segColor) ? vec(label.segColor, colorOf(labelId)) : colorOf(labelId);
		return {
			...label,
			id: labelId,
			name: labelName,
			segColor: seg,
			basis: {
				classes,
				material: typeof basis.material === "string" ? basis.material : null,
				color: typeof basis.color === "string" ? basis.color : null
			},
			synonyms: Array.isArray(label.synonyms) ? label.synonyms.filter((s) => typeof s === "string") : [],
			countApp: typeof label.countApp === "number" ? label.countApp : 0,
			countHQ: typeof label.countHQ === "number" ? label.countHQ : void 0,
			centroid: vec(label.centroid, [
				0,
				0,
				0
			]),
			aabbMin: vec(label.aabbMin, [
				0,
				0,
				0
			]),
			aabbMax: vec(label.aabbMax, [
				0,
				0,
				0
			])
		};
	});
	const phrase = src.phraseGroups && typeof src.phraseGroups === "object" ? src.phraseGroups : {};
	const chips = Array.isArray(src.chips) ? src.chips.filter((chip) => typeof chip === "string") : [];
	return {
		...src,
		id,
		name: name.trim() || (typeof src.name === "string" ? src.name : "My scene"),
		blurb: typeof src.blurb === "string" ? src.blurb : "Captured with the Colab GPU worker.",
		badge: "My scene",
		chips,
		home,
		views,
		labels,
		phraseGroups: phrase
	};
}
function objectNames(json, limit = 6) {
	const labels = Array.isArray(json.labels) ? json.labels : [];
	const names = [];
	for (const row of labels) {
		if (!row || typeof row !== "object") continue;
		const label = row;
		const name = (label.name || "").trim();
		const key = name.toLowerCase();
		if (!name || label.id === 0 || key === "other" || key === "background" || key === "unlabelled" || key === "unlabeled") continue;
		names.push(name);
		if (names.length >= limit) break;
	}
	return names;
}
var blobs = /* @__PURE__ */ new Map();
function blobOf(bytes, type) {
	const copy = bytes instanceof Uint8Array ? bytes.slice() : new Uint8Array(bytes);
	return URL.createObjectURL(new Blob([copy], { type }));
}
function releaseMounted(id) {
	const urls = blobs.get(id);
	if (urls) for (const url of urls) URL.revokeObjectURL(url);
	blobs.delete(id);
	if (SEMANTIC_FILES[id]) unregisterSemanticScene(id);
}
function mountUserBuffers(id, name, labelsJson, appSplat, appLabels, hqSplat, hqLabels) {
	releaseMounted(id);
	const json = normalizeSceneJson(JSON.parse(labelsJson), id, name);
	const urls = [
		blobOf(new TextEncoder().encode(JSON.stringify(json)), "application/json"),
		blobOf(appSplat, "application/octet-stream"),
		blobOf(appLabels, "application/octet-stream")
	];
	const appCount = Math.max(1, Math.floor(appSplat.byteLength / 32));
	let hqSplatUrl = "";
	let hqLabelsUrl = "";
	let hqCount = 0;
	if (hqSplat && hqSplat.byteLength >= 32 && hqLabels && hqLabels.byteLength >= 1) {
		hqSplatUrl = blobOf(hqSplat, "application/octet-stream");
		hqLabelsUrl = blobOf(hqLabels, "application/octet-stream");
		urls.push(hqSplatUrl, hqLabelsUrl);
		hqCount = Math.floor(hqSplat.byteLength / 32);
	}
	blobs.set(id, urls);
	registerSemanticScene(id, {
		slug: "user",
		json: urls[0],
		splat: urls[1],
		labels: urls[2],
		count: appCount,
		hqSplat: hqSplatUrl,
		hqLabels: hqLabelsUrl,
		hqCount,
		name: json.name
	});
}
async function mountStoredScene(id) {
	if (SEMANTIC_FILES[id]?.splat) return;
	const files = await readFiles(id);
	if (!files) throw new Error("That scene is no longer saved in this browser.");
	mountUserBuffers(id, JSON.parse(files.labelsJson).name || "My scene", files.labelsJson, files.appSplat, files.appLabels, files.hqSplat, files.hqLabels);
}
function attachUserHq(id, hqSplat, hqLabels) {
	const spec = SEMANTIC_FILES[id];
	if (!spec) throw new Error("Scene is not loaded.");
	const splatUrl = blobOf(hqSplat, "application/octet-stream");
	const labelsUrl = blobOf(hqLabels, "application/octet-stream");
	const urls = blobs.get(id) ?? [];
	urls.push(splatUrl, labelsUrl);
	blobs.set(id, urls);
	spec.hqSplat = splatUrl;
	spec.hqLabels = labelsUrl;
	spec.hqCount = Math.floor(hqSplat.byteLength / 32);
}
async function writeStoredFiles(id, files) {
	const tx = (await db()).transaction(FILES, "readwrite");
	tx.objectStore(FILES).put({
		id,
		...files
	});
	await txDone(tx);
}
/** The Colab session no longer has this job (404, or the worker URL changed). */
var MissingJobError = class extends Error {
	constructor(message) {
		super(message);
		this.name = "MissingJobError";
	}
};
var SESSION_GONE = "The previous session is gone. Start the notebook again and paste its Worker URL.";
function sameWorkerUrl(a, b) {
	return a.trim().replace(/\/+$/, "") === b.trim().replace(/\/+$/, "");
}
var HEALTH_TIMEOUT_MS = 8e3;
var UPLOAD_TIMEOUT_MS = 12e4;
var POLL_TIMEOUT_MS = 15e3;
var ARTIFACT_TIMEOUT_MS = 6e5;
function joinUrl(base, path) {
	return `${base.replace(/\/+$/, "")}${path.startsWith("/") ? path : `/${path}`}`;
}
function resolveArtifact(workerUrl, artifactUrl) {
	if (/^https?:\/\//i.test(artifactUrl)) return artifactUrl;
	return joinUrl(workerUrl, artifactUrl);
}
function assertWorkerUrl(url) {
	const trimmed = url.trim();
	if (!trimmed) throw new Error("Set a worker URL first.");
	let parsed;
	try {
		parsed = new URL(trimmed);
	} catch {
		throw new Error("Worker URL is not a valid URL.");
	}
	if (parsed.protocol !== "http:" && parsed.protocol !== "https:") throw new Error("Worker URL must start with http:// or https://.");
	if (typeof location !== "undefined" && location.protocol === "https:" && parsed.protocol === "http:") throw new Error("This page is HTTPS. Use an https:// worker URL (a plain http:// worker is blocked).");
	return trimmed;
}
function authHeaders(token) {
	const headers = new Headers();
	if (token?.trim()) headers.set("Authorization", `Bearer ${token.trim()}`);
	return headers;
}
async function readError(res) {
	const body = await res.text().catch(() => "");
	return messageFromBody(res.status, body);
}
function messageFromBody(status, body) {
	try {
		const data = JSON.parse(body);
		if (typeof data.detail === "string" && data.detail.trim()) return data.detail.trim();
		if (Array.isArray(data.detail)) {
			const first = data.detail[0];
			if (first?.msg) return first.msg;
		}
	} catch {}
	return body.trim().slice(0, 400) || `Worker request failed (${status}).`;
}
async function request(url, init, timeoutMs) {
	const ctrl = new AbortController();
	const timer = setTimeout(() => ctrl.abort(), timeoutMs);
	try {
		return await fetch(url, {
			...init,
			signal: ctrl.signal
		});
	} catch (error) {
		if (error instanceof Error && error.name === "AbortError") throw new Error(`CUDA worker timed out after ${Math.round(timeoutMs / 1e3)}s.`);
		const detail = error instanceof Error ? error.message : "network error";
		throw new Error(`CUDA worker offline — ${detail}`);
	} finally {
		clearTimeout(timer);
	}
}
async function pingWorker(url, token) {
	const res = await request(joinUrl(assertWorkerUrl(url), "/health"), { headers: authHeaders(token) }, HEALTH_TIMEOUT_MS);
	if (!res.ok) throw new Error(await readError(res));
	const data = await res.json();
	if (!data || data.ok !== true) throw new Error("Worker health did not report ok.");
	return {
		ok: true,
		cuda: Boolean(data.cuda),
		version: typeof data.version === "string" && data.version ? data.version : "unknown",
		gpu: typeof data.gpu === "string" ? data.gpu : void 0,
		vramGB: typeof data.vramGB === "number" && Number.isFinite(data.vramGB) ? data.vramGB : void 0,
		busy: Boolean(data.busy),
		queued: typeof data.queued === "number" ? data.queued : void 0
	};
}
async function submitPhotoJob(files, opts) {
	if (!files.length) throw new Error("Stage at least one photo.");
	const base = assertWorkerUrl(opts.url);
	const body = new FormData();
	for (const file of files) body.append("images", file, file.name);
	if (opts.name?.trim()) body.append("name", opts.name.trim());
	const res = await request(joinUrl(base, "/v1/jobs"), {
		method: "POST",
		body,
		headers: authHeaders(opts.token)
	}, UPLOAD_TIMEOUT_MS);
	if (!res.ok) throw new Error(await readError(res));
	const data = await res.json();
	if (!data || typeof data.jobId !== "string" || !data.jobId) throw new Error("Worker did not return a job id.");
	return { jobId: data.jobId };
}
async function getJob(url, jobId, token) {
	const res = await request(joinUrl(assertWorkerUrl(url), `/v1/jobs/${encodeURIComponent(jobId)}`), { headers: authHeaders(token) }, POLL_TIMEOUT_MS);
	if (res.status === 404) throw new MissingJobError(await readError(res));
	if (!res.ok) throw new Error(await readError(res));
	const data = await res.json();
	const status = data.status;
	if (status !== "queued" && status !== "running" && status !== "done" && status !== "error" && status !== "cancelled") throw new Error("Worker returned an unknown job status.");
	const stages = Array.isArray(data.stages) ? data.stages.filter((row) => typeof row === "string") : void 0;
	return {
		status,
		stage: typeof data.stage === "string" ? data.stage : void 0,
		progress: typeof data.progress === "number" ? data.progress : void 0,
		error: typeof data.error === "string" ? data.error : void 0,
		errorStep: typeof data.errorStep === "string" ? data.errorStep : void 0,
		artifactUrl: typeof data.artifactUrl === "string" ? data.artifactUrl : void 0,
		labelsUrl: typeof data.labelsUrl === "string" ? data.labelsUrl : void 0,
		labelsJsonUrl: typeof data.labelsJsonUrl === "string" ? data.labelsJsonUrl : void 0,
		appSplatUrl: typeof data.appSplatUrl === "string" ? data.appSplatUrl : void 0,
		appLabelsUrl: typeof data.appLabelsUrl === "string" ? data.appLabelsUrl : void 0,
		sceneZipUrl: typeof data.sceneZipUrl === "string" ? data.sceneZipUrl : void 0,
		stageDetail: typeof data.stageDetail === "string" ? data.stageDetail : void 0,
		stages,
		etaSeconds: typeof data.etaSeconds === "number" ? data.etaSeconds : void 0,
		queuePosition: typeof data.queuePosition === "number" ? data.queuePosition : void 0,
		scene: data.scene && typeof data.scene === "object" ? data.scene : void 0
	};
}
function sleep(ms) {
	return new Promise((resolve) => setTimeout(resolve, ms));
}
function isTransientWorkerError(error) {
	if (error instanceof MissingJobError) return false;
	if (error instanceof Error && error.name === "AbortError") return false;
	const msg = error instanceof Error ? error.message : String(error ?? "");
	return /offline|timed out|network|Failed to fetch|Load failed|ECONN|socket/i.test(msg);
}
var POLL_MIN_MS = 54e5;
/** Poll until done or error. Backoff from 400ms to 2s. Keeps going for at least 90 minutes. Transient network errors retry. */
async function pollJob(url, jobId, onProgress, opts) {
	const deadline = Date.now() + POLL_MIN_MS;
	let delay = 400;
	while (Date.now() < deadline) {
		if (opts?.isCancelled?.()) throw new Error("Cancelled.");
		while (opts?.isPaused?.() && !opts?.isCancelled?.()) await sleep(200);
		if (opts?.isCancelled?.()) throw new Error("Cancelled.");
		try {
			const job = await getJob(url, jobId, opts?.token);
			onProgress(job);
			if (job.status === "done" || job.status === "error" || job.status === "cancelled") return job;
		} catch (error) {
			if (!isTransientWorkerError(error)) throw error;
		}
		await sleep(delay);
		delay = Math.min(2e3, Math.round(delay * 1.35));
	}
	throw new Error("Worker job timed out.");
}
async function fetchArtifact(url, token) {
	const res = await request(url, { headers: authHeaders(token) }, ARTIFACT_TIMEOUT_MS);
	if (!res.ok) throw new Error(await readError(res));
	return res.arrayBuffer();
}
var DEFAULT_CHUNK = 33554432;
function throwIfAborted(signal) {
	if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
}
function xhrSend(url, method, body, headers, onProgress, signal) {
	throwIfAborted(signal);
	return new Promise((resolve, reject) => {
		const req = new XMLHttpRequest();
		req.open(method, url);
		headers.forEach((value, key) => {
			if (key.toLowerCase() === "content-type" && body instanceof FormData) return;
			req.setRequestHeader(key, value);
		});
		req.responseType = "text";
		req.onerror = () => reject(/* @__PURE__ */ new Error("CUDA worker offline — network error"));
		req.onabort = () => reject(new DOMException("Aborted", "AbortError"));
		if (onProgress) req.upload.onprogress = (event) => {
			if (event.lengthComputable) onProgress(event.loaded, event.total);
		};
		req.onload = () => resolve({
			status: req.status,
			text: req.responseText || ""
		});
		const stop = () => req.abort();
		signal?.addEventListener("abort", stop, { once: true });
		req.send(body);
	});
}
async function parseJobId(status, text) {
	if (status < 200 || status >= 300) throw new Error(messageFromBody(status, text));
	let data;
	try {
		data = JSON.parse(text);
	} catch {
		throw new Error("Worker did not return a job id.");
	}
	if (!data || typeof data.jobId !== "string" || !data.jobId) throw new Error("Worker did not return a job id.");
	return { jobId: data.jobId };
}
/** Multipart when the upload is ≤ 90 MB, otherwise chunked so the free tunnel accepts it. */
async function submitCaptureJob(opts) {
	if (!opts.files.length) throw new Error("Choose a video or some photos first.");
	const base = assertWorkerUrl(opts.url);
	const total = opts.files.reduce((sum, file) => sum + file.size, 0);
	if (total <= 94371840) return submitDirect(base, opts, total);
	return submitChunked(base, opts, total);
}
async function submitDirect(base, opts, total) {
	const body = new FormData();
	for (const file of opts.files) body.append("images", file, file.name);
	body.append("name", opts.name.trim() || "My scene");
	body.append("objects", opts.objects.trim());
	body.append("quality", opts.quality);
	const headers = authHeaders(opts.token);
	const sent = await xhrSend(joinUrl(base, "/v1/jobs"), "POST", body, headers, (loaded) => opts.onProgress?.({
		loaded,
		total: total || loaded
	}), opts.signal);
	return parseJobId(sent.status, sent.text);
}
async function submitChunked(base, opts, total) {
	throwIfAborted(opts.signal);
	const headers = authHeaders(opts.token);
	const opened = await request(joinUrl(base, "/v1/uploads"), {
		method: "POST",
		headers
	}, 3e4);
	if (!opened.ok) throw new Error(await readError(opened));
	const start = await opened.json();
	if (!start || typeof start.uploadId !== "string" || !start.uploadId) throw new Error("Worker did not return an upload id.");
	const chunkBytes = typeof start.chunkBytes === "number" && start.chunkBytes > 0 ? start.chunkBytes : DEFAULT_CHUNK;
	let loaded = 0;
	for (const file of opts.files) {
		let index = 0;
		for (let offset = 0; offset < file.size; offset += chunkBytes) {
			throwIfAborted(opts.signal);
			const slice = file.slice(offset, Math.min(file.size, offset + chunkBytes));
			const q = `?filename=${encodeURIComponent(file.name)}&index=${index}`;
			const putHeaders = authHeaders(opts.token);
			putHeaders.set("Content-Type", "application/octet-stream");
			const sent = await xhrSend(joinUrl(base, `/v1/uploads/${encodeURIComponent(start.uploadId)}${q}`), "PUT", slice, putHeaders, (partLoaded) => opts.onProgress?.({
				loaded: loaded + partLoaded,
				total
			}), opts.signal);
			if (sent.status < 200 || sent.status >= 300) throw new Error(messageFromBody(sent.status, sent.text));
			loaded += slice.size;
			opts.onProgress?.({
				loaded,
				total
			});
			index += 1;
		}
	}
	const body = new FormData();
	body.append("uploadId", start.uploadId);
	body.append("name", opts.name.trim() || "My scene");
	body.append("objects", opts.objects.trim());
	body.append("quality", opts.quality);
	const created = await xhrSend(joinUrl(base, "/v1/jobs"), "POST", body, authHeaders(opts.token), void 0, opts.signal);
	return parseJobId(created.status, created.text);
}
/** Newest first, as the worker returns them. Used only to recover a job whose id was lost. */
async function listWorkerJobs(url, token) {
	const res = await request(joinUrl(assertWorkerUrl(url), "/v1/jobs"), { headers: authHeaders(token) }, POLL_TIMEOUT_MS);
	if (res.status === 404) return [];
	if (!res.ok) throw new Error(await readError(res));
	const data = await res.json();
	if (!Array.isArray(data.jobs)) return [];
	const out = [];
	for (const row of data.jobs) {
		if (!row || typeof row !== "object") continue;
		const job = row;
		const status = job.status;
		if (typeof job.id !== "string" || !job.id) continue;
		if (status !== "queued" && status !== "running" && status !== "done" && status !== "error" && status !== "cancelled") continue;
		const objects = Array.isArray(job.objects) ? job.objects.filter((item) => typeof item === "string") : null;
		out.push({
			id: job.id,
			name: typeof job.name === "string" ? job.name : "",
			status,
			objects
		});
	}
	return out;
}
function adoptableJob(jobs) {
	return jobs.find((job) => job.status === "queued" || job.status === "running" || job.status === "done") ?? null;
}
async function cancelWorkerJob(url, jobId, token) {
	const res = await request(joinUrl(assertWorkerUrl(url), `/v1/jobs/${encodeURIComponent(jobId)}`), {
		method: "DELETE",
		headers: authHeaders(token)
	}, POLL_TIMEOUT_MS);
	if (!res.ok && res.status !== 404) throw new Error(await readError(res));
}
var OFFLINE_WORKER = "GPU worker offline: start the Colab notebook (Runtime → Run all) and paste its Worker URL here.";
var NO_GPU_WORKER = "Worker has no GPU: in Colab pick Runtime → Change runtime type → T4 GPU";
var CAPTURE_JOB_KEY = "splat-search-capture-job";
function readSavedCapture() {
	if (typeof localStorage === "undefined") return null;
	try {
		const raw = localStorage.getItem(CAPTURE_JOB_KEY);
		if (!raw) return null;
		const data = JSON.parse(raw);
		if (!data || typeof data.workerUrl !== "string" || typeof data.jobId !== "string" || !data.jobId) return null;
		if (!data.name && data.sceneName) data.name = data.sceneName;
		if (!data.sceneName && data.name) data.sceneName = data.name;
		return data;
	} catch {
		return null;
	}
}
function writeSavedCapture(job) {
	if (typeof localStorage === "undefined") return;
	if (!job) localStorage.removeItem(CAPTURE_JOB_KEY);
	else {
		const sceneName = job.sceneName || job.name;
		localStorage.setItem(CAPTURE_JOB_KEY, JSON.stringify({
			...job,
			name: job.name || sceneName,
			sceneName
		}));
	}
}
var UPLOAD_LOCK_KEY = "splat-search-upload-lock";
var UPLOAD_LOCK_MS = 18e4;
function readUploadLock() {
	if (typeof localStorage === "undefined") return null;
	try {
		const raw = localStorage.getItem(UPLOAD_LOCK_KEY);
		if (!raw) return null;
		const data = JSON.parse(raw);
		if (!data || typeof data.workerUrl !== "string" || typeof data.at !== "number") return null;
		return data;
	} catch {
		return null;
	}
}
function writeUploadLock(lock) {
	if (typeof localStorage === "undefined") return;
	if (!lock) localStorage.removeItem(UPLOAD_LOCK_KEY);
	else localStorage.setItem(UPLOAD_LOCK_KEY, JSON.stringify(lock));
}
function freshUploadLock(url) {
	const lock = readUploadLock();
	if (!lock || !url.trim() || !sameWorkerUrl(lock.workerUrl, url)) return null;
	if (Date.now() - lock.at > UPLOAD_LOCK_MS) return null;
	return lock;
}
/** Poll every 4s until the job ends or `stop` returns true. Network errors retry and do not fail the job. */
async function watchJob(url, jobId, onProgress, opts) {
	while (!opts?.stop?.()) {
		try {
			const job = await getJob(url, jobId, opts?.token);
			opts?.onOffline?.(false);
			onProgress(job);
			if (job.status === "done" || job.status === "error" || job.status === "cancelled") return job;
		} catch (error) {
			if (opts?.stop?.()) return null;
			if (error instanceof MissingJobError) throw error;
			if (!isTransientWorkerError(error)) throw error;
			opts?.onOffline?.(true);
		}
		await sleep(4e3);
	}
	return null;
}
var poseBridge = {
	home: () => false,
	capture: () => null,
	apply: () => {},
	flyTo: () => {},
	rememberSearch: () => {},
	restoreSearch: () => false,
	forgetSearch: () => {},
	holdingHome: () => true,
	atHome: () => false,
	fovY: () => .8,
	aspect: () => 1.5,
	setAuto: () => {},
	setFly: () => {},
	getAngles: () => ({
		yaw: .4,
		pitch: .32,
		radius: 3.4,
		fov: 49
	}),
	setYaw: () => {},
	setPitch: () => {},
	setRadius: () => {},
	setFov: () => {},
	editing: false,
	heroOrbit: false,
	onAngles: null
};
var STUDIO = [
	{
		name: "Ingest",
		dur: 1.1,
		cursor: .05,
		features: false
	},
	{
		name: "Sparse SfM",
		dur: 1.6,
		cursor: .24,
		features: false
	},
	{
		name: "RGB densify",
		dur: 3.5,
		cursor: 1,
		features: false
	},
	{
		name: "SAM + CLIP",
		dur: 2.1,
		cursor: 1,
		features: false
	},
	{
		name: "Scene autoencoder",
		dur: 1.5,
		cursor: 1,
		features: false
	},
	{
		name: "Language splat",
		dur: 2.1,
		cursor: 1,
		features: true
	}
];
var WORKER_STAGES = [
	"Upload",
	"COLMAP/SfM",
	"densify",
	"SAM+CLIP",
	"Language splat"
];
function bufferMb(scene) {
	return (scene.positions.byteLength + scene.colors.byteLength + scene.latents.byteLength + scene.cov.byteLength + scene.opacities.byteLength) / 1048576;
}
function countRevealed(scene) {
	let n = 0;
	for (let i = 0; i < scene.count; i++) if (gaussianVisible(scene, i)) n++;
	return n;
}
var studioClock = 0;
var sampleAcc = 0;
var workerRun = 0;
var workerProbe = 0;
var livingGen = 0;
var livingInflight = null;
var fileInflight = null;
var hqStarted = /* @__PURE__ */ new Set();
var hqPending = /* @__PURE__ */ new Map();
var hqDone = /* @__PURE__ */ new Set();
var hqClock = /* @__PURE__ */ new Map();
var hqRefined = /* @__PURE__ */ new Map();
var hqHoldOff = false;
var armedHome = "";
function homeKey(scene) {
	const eye = scene.homeEye.map((n) => n.toFixed(3)).join(",");
	const target = scene.homeTarget.map((n) => n.toFixed(3)).join(",");
	return `${scene.id}|${eye}|${target}|${(scene.homeFov ?? 0).toFixed(4)}`;
}
function isFallbackHome(scene) {
	const [ex, ey, ez] = scene.homeEye;
	const [tx, ty, tz] = scene.homeTarget;
	return ex === 0 && ey === 2 && ez === 4 && tx === 0 && ty === 1 && tz === 0;
}
/** Put the camera on the label-json home unless the viewer has already moved. */
function settleHome(scene, force) {
	const key = homeKey(scene);
	if (!force && isFallbackHome(scene) && armedHome && armedHome !== key) return;
	if (force) {
		if (poseBridge.home(scene)) armedHome = key;
		return;
	}
	if (!poseBridge.holdingHome()) return;
	if (poseBridge.heroOrbit && key === armedHome) return;
	if (key === armedHome && poseBridge.atHome(scene)) return;
	if (poseBridge.home(scene)) armedHome = key;
}
function dropQuery() {
	buffers.raw = /* @__PURE__ */ new Float32Array(0);
	buffers.norm = /* @__PURE__ */ new Float32Array(0);
	buffers.version++;
	runtime.hasQuery = false;
	runtime.hits = [];
	runtime.selected = -1;
	runtime.isolate = false;
	poseBridge.forgetSearch();
	useStudio.setState({
		query: "",
		pendingQuery: "",
		hits: [],
		explanation: "",
		unknown: [],
		peakiness: 0,
		iou: null,
		reverse: null,
		isolate: false
	});
}
function publishHqStats(id, scene) {
	const started = hqClock.get(id);
	if (started === void 0) return;
	const w = window;
	w.__hqMs = Math.round(performance.now() - started);
	w.__hqCount = scene.count;
	w.__hqId = id;
}
function maybeRefineHq(scene, swapped) {
	const state = useStudio.getState();
	const text = (state.pendingQuery || (runtime.hasQuery ? state.query : "")).trim();
	const covered = Boolean(scene.labelTable) && (scene.labeledCount ?? 0) >= scene.count && scene.count > 0;
	if (!text || !covered) return;
	const prev = hqRefined.get(scene.id) ?? -1;
	const full = scene.count >= Math.floor(scene.positions.length / 3);
	if (!swapped && !full && scene.count - prev < 5e4) return;
	if (prev === scene.count && !swapped) return;
	hqRefined.set(scene.id, scene.count);
	useStudio.getState().search(text, "refine");
}
function syncHqStore(scene, ready) {
	const state = useStudio.getState();
	useStudio.setState({
		count: scene.count,
		hasLanguage: scene.hasLanguage,
		memoryMb: bufferMb(scene),
		chips: scene.chips.length ? scene.chips : state.chips,
		livingHq: Boolean(scene.hq),
		hd: ready ? null : "loading",
		hdProgress: ready ? 1 : state.hdProgress,
		blurb: scene.blurb || state.blurb
	});
}
function adoptHq(id, done = false) {
	if (hqHoldOff) return;
	if (done) hqDone.add(id);
	const hq = hqPending.get(id);
	const cur = runtime.scene;
	if (!hq || !cur || cur.id !== id) return;
	if (hq !== cur && hq.count < cur.count) {
		if (!hqDone.has(id)) useStudio.setState({ hd: "loading" });
		return;
	}
	const swapped = hq !== cur;
	if (swapped) {
		runtime.scene = hq;
		runtime.featuresOn = hq.hasLanguage;
	}
	settleHome(hq, false);
	const ready = hqDone.has(id);
	if (ready) publishHqStats(id, hq);
	syncHqStore(hq, ready);
	maybeRefineHq(hq, swapped || ready);
}
function forgetHq(id) {
	hqStarted.delete(id);
	hqDone.delete(id);
	hqPending.delete(id);
	hqClock.delete(id);
	hqRefined.delete(id);
}
function kickHq(id) {
	if (hqHoldOff) return;
	if (isExtraSemantic(id) && !semanticHqReady(id)) return;
	if (!hqClock.has(id)) hqClock.set(id, performance.now());
	if (hqStarted.has(id)) {
		adoptHq(id, hqDone.has(id));
		return;
	}
	hqStarted.add(id);
	if (runtime.scene?.id === id) useStudio.setState({
		hd: "loading",
		hdProgress: 0
	});
	const onProgress = (progress) => {
		if (hqHoldOff || runtime.scene?.id !== id || hqDone.has(id)) return;
		const cur = useStudio.getState();
		if (cur.hd === "loading" && Math.abs(cur.hdProgress - progress) < .008) return;
		useStudio.setState({
			hd: "loading",
			hdProgress: progress
		});
	};
	const onPartial = (scene) => {
		hqPending.set(id, scene);
		adoptHq(id, false);
	};
	(id === "living-room-semantic" ? loadLivingRoomScene(true, onProgress, onPartial) : loadSemanticScene(id, onProgress, onPartial, true)).then((scene) => {
		hqPending.set(id, scene);
		adoptHq(id, true);
	}).catch(() => {
		hqDone.add(id);
		if (runtime.scene?.id === id) useStudio.setState({ hd: null });
	});
}
function stopWorkerRun() {
	workerRun += 1;
}
function persist(partial) {
	if (typeof localStorage === "undefined") return;
	const prev = readPersist();
	localStorage.setItem("splat-search-v1", JSON.stringify({
		...prev,
		...partial
	}));
}
function readPersist() {
	const empty = {
		history: [],
		bookmarks: [],
		dismissed: false
	};
	if (typeof localStorage === "undefined") return empty;
	try {
		const raw = localStorage.getItem("splat-search-v1");
		if (!raw) return empty;
		const data = JSON.parse(raw);
		return {
			history: Array.isArray(data.history) ? data.history.filter((h) => typeof h === "string").slice(0, 12) : [],
			bookmarks: Array.isArray(data.bookmarks) ? data.bookmarks.slice(0, 16) : [],
			dismissed: Boolean(data.dismissed)
		};
	} catch {
		return empty;
	}
}
function applyResult(result) {
	runtime.hits = result.hits;
	runtime.selected = result.hits[0]?.instanceId ?? -1;
	runtime.hasQuery = Boolean(result.text.trim()) && result.hits.length > 0;
	runtime.threshold = useStudio.getState().threshold;
	return {
		hits: result.hits,
		explanation: result.explanation,
		unknown: result.unknown,
		peakiness: result.peakiness,
		iou: result.iou,
		sharpness: result.sharpness,
		reverse: null
	};
}
function rerun() {
	const scene = runtime.scene;
	const state = useStudio.getState();
	if (!scene || !state.query.trim()) return;
	const result = executeQuery(scene, state.query, {
		field: runtime.field,
		temperature: runtime.temperature,
		threshold: runtime.threshold,
		featuresOn: runtime.featuresOn,
		visible: (i) => gaussianVisible(scene, i)
	});
	useStudio.setState(applyResult(result));
}
var listedUserScenes = false;
/** Scene loads set `booted` before the menu effect runs, so listing cannot sit behind that guard. */
function ensureUserScenes() {
	if (listedUserScenes || typeof indexedDB === "undefined") return;
	listedUserScenes = true;
	listUserScenes().then((userScenes) => useStudio.setState({ userScenes })).catch(() => {
		listedUserScenes = false;
	});
}
var useStudio = create((set, get) => ({
	booted: false,
	loaded: false,
	gpu: "Checking GPU…",
	webgl: true,
	sceneName: "Living Room (semantic)",
	blurb: EXAMPLES[0].blurb,
	chips: EXAMPLES[0].chips,
	count: 0,
	hasLanguage: true,
	mode: "search",
	field: "studio",
	renderMode: "rgb",
	isolate: false,
	threshold: CONFIG.threshold,
	temperature: CONFIG.temperature,
	overlay: CONFIG.overlay,
	disentangle: true,
	dimStale: false,
	query: "",
	hits: [],
	explanation: "Drop a room. Search it.",
	unknown: [],
	peakiness: 0,
	iou: null,
	sharpness: 0,
	reverse: null,
	history: [],
	bookmarks: [],
	job: null,
	samples: [],
	dismissed: false,
	palette: false,
	about: false,
	sheet: null,
	staged: [],
	stagedFiles: [],
	workerUrl: "",
	workerToken: "",
	workerReachable: false,
	workerCuda: false,
	workerVersion: "",
	workerStatus: "",
	fly: false,
	fps: 0,
	drawn: 0,
	fresh: 1,
	memoryMb: 0,
	audit: "",
	loadingScene: null,
	sceneId: "",
	userScenes: [],
	pendingQuery: "",
	livingHq: false,
	hd: null,
	hdProgress: 0,
	boot: () => {
		ensureUserScenes();
		if (get().booted) return;
		const saved = readPersist();
		const worker = readWorkerSettings();
		const opening = exampleFromAppUrl();
		const meta = EXAMPLES.find((ex) => ex.id === (opening ?? "living-room-semantic")) ?? EXAMPLES[0];
		runtime.cursor = 1;
		runtime.build = "idle";
		runtime.featuresOn = false;
		runtime.field = "studio";
		runtime.threshold = CONFIG.threshold;
		runtime.temperature = CONFIG.temperature;
		runtime.overlay = CONFIG.overlay;
		runtime.disentangle = true;
		set({
			booted: true,
			loaded: false,
			history: saved.history,
			bookmarks: saved.bookmarks,
			dismissed: saved.dismissed,
			count: 0,
			memoryMb: 0,
			sceneName: meta.name,
			blurb: meta.blurb,
			chips: meta.chips,
			sharpness: 0,
			audit: "ok",
			workerUrl: worker.url,
			workerToken: worker.token,
			workerReachable: false,
			workerCuda: false,
			workerVersion: "",
			workerStatus: worker.url ? "Checking worker…" : ""
		});
		if (worker.url) get().testWorker();
	},
	dismiss: () => {
		persist({ dismissed: true });
		set({ dismissed: true });
	},
	loadExample: (id) => {
		const canonical = resolveExampleId(id) ?? (isExtraSemantic(id) ? id : null);
		if (!canonical) return;
		if (runtime.scene && runtime.scene.id !== canonical) dropQuery();
		if (canonical === "living-room-semantic") {
			fileInflight = null;
			runLiving(false);
			return;
		}
		if (isExtraSemantic(canonical)) runFile(canonical);
	},
	loadUserScene: async (id) => {
		await mountStoredScene(id);
		get().loadExample(id);
	},
	removeUserScene: async (id) => {
		await deleteUserScene(id);
		releaseMounted(id);
		forgetHq(id);
		set({ userScenes: await listUserScenes().catch(() => get().userScenes.filter((row) => row.id !== id)) });
		if (get().sceneId === id || runtime.scene?.id === id) get().loadExample("living-room-semantic");
	},
	refreshUserScenes: async () => {
		set({ userScenes: await listUserScenes() });
	},
	armUserHq: (id) => {
		forgetHq(id);
		kickHq(id);
	},
	loadScene: (scene) => {
		runtime.scene = scene;
		runtime.cursor = 1;
		runtime.build = "idle";
		runtime.featuresOn = scene.hasLanguage;
		runtime.field = "studio";
		runtime.hasQuery = false;
		runtime.hits = [];
		runtime.selected = -1;
		runtime.dimStale = false;
		runtime.isolate = false;
		poseBridge.setAuto(false);
		poseBridge.home(scene);
		const bookmarks = scene.preparedViews?.length ? scene.preparedViews.map(viewToBookmark) : readPersist().bookmarks;
		const sharp = scene.hasLanguage ? executeQuery(scene, "", {
			field: "studio",
			temperature: get().temperature,
			threshold: get().threshold,
			featuresOn: true,
			visible: () => true
		}).sharpness : 0;
		set({
			loaded: true,
			sceneName: scene.name,
			blurb: scene.blurb,
			chips: scene.chips,
			count: scene.count,
			hasLanguage: scene.hasLanguage,
			field: "studio",
			mode: "search",
			query: "",
			hits: [],
			explanation: scene.hasLanguage ? "Language field ready. Ask for an object." : "RGB splat loaded. No language field on this file.",
			unknown: [],
			peakiness: 0,
			iou: null,
			sharpness: sharp,
			reverse: null,
			isolate: false,
			dimStale: false,
			job: null,
			samples: [],
			memoryMb: bufferMb(scene),
			sheet: null,
			fly: false,
			bookmarks,
			sceneId: scene.id
		});
		poseBridge.setFly(false);
	},
	stagePhotos: (files) => {
		const picked = files.slice(0, 24);
		set({
			stagedFiles: picked,
			staged: picked.map((file) => file.name),
			sheet: "library"
		});
	},
	saveWorker: (url, token) => {
		const trimmed = url.trim();
		const secret = token.trim();
		saveWorkerSettings(trimmed, secret);
		set({
			workerUrl: trimmed,
			workerToken: secret,
			workerReachable: false,
			workerCuda: false,
			workerVersion: "",
			workerStatus: trimmed ? "Saved. Test the connection." : "CUDA worker offline."
		});
	},
	testWorker: async () => {
		const probe = ++workerProbe;
		const { workerUrl, workerToken } = get();
		if (!workerUrl.trim()) {
			set({
				workerReachable: false,
				workerCuda: false,
				workerVersion: "",
				workerStatus: "Set a worker URL first."
			});
			return;
		}
		try {
			const health = await pingWorker(workerUrl, workerToken || void 0);
			if (probe !== workerProbe) return;
			set({
				workerReachable: true,
				workerCuda: health.cuda,
				workerVersion: health.version,
				workerStatus: health.cuda ? `CUDA worker online · ${health.version}` : `Worker reachable · no CUDA · ${health.version}`
			});
		} catch (error) {
			if (probe !== workerProbe) return;
			set({
				workerReachable: false,
				workerCuda: false,
				workerVersion: "",
				workerStatus: error instanceof Error ? error.message : "CUDA worker offline."
			});
		}
	},
	trainOnWorker: async () => {
		const state = get();
		if (!state.workerUrl.trim() || !state.workerReachable) {
			set({ explanation: "CUDA worker offline. Test a connection, or import a PLY / .splat." });
			return;
		}
		const cpuPoints = /cpu-points/i.test(state.workerVersion);
		if (!state.workerCuda && !cpuPoints) {
			set({ explanation: "This worker has no CUDA and does not advertise cpu-points mode. It cannot train photos. Import a PLY / .splat, or run the photo trainer." });
			return;
		}
		if (!state.stagedFiles.length) {
			set({ explanation: "Stage photos before training." });
			return;
		}
		const run = ++workerRun;
		const url = state.workerUrl;
		const token = state.workerToken || void 0;
		const files = state.stagedFiles;
		const started = performance.now();
		const freshJob = (patch) => {
			const current = get().job;
			return {
				...current?.kind === "worker" ? current : {
					kind: "worker",
					status: "running",
					stage: WORKER_STAGES[0],
					stageIndex: 0,
					stages: WORKER_STAGES.map((name) => ({
						name,
						seconds: 0,
						done: false
					})),
					progress: 0,
					elapsed: 0,
					log: "Uploading photos to the CUDA worker.",
					revealed: 0
				},
				...patch
			};
		};
		set({
			sheet: "job",
			explanation: "Sending photos to the CUDA worker. This browser does not run COLMAP.",
			job: freshJob({})
		});
		const fail = (message) => {
			if (run !== workerRun) return;
			const job = get().job;
			set({
				explanation: message,
				job: job?.kind === "worker" ? {
					...job,
					status: "cancelled",
					log: message
				} : job
			});
		};
		const paint = (snap) => {
			if (run !== workerRun) return;
			const current = get().job;
			if (!current || current.kind !== "worker" || current.status === "paused" || current.status === "cancelled") return;
			const stage = snap.stage || current.stage;
			const index = Math.max(0, WORKER_STAGES.findIndex((name) => name.toLowerCase() === stage.toLowerCase()));
			const stageIndex = index < 0 ? 0 : index;
			const elapsed = (performance.now() - started) / 1e3;
			const progress = snap.status === "done" ? 1 : typeof snap.progress === "number" && Number.isFinite(snap.progress) ? Math.max(0, Math.min(.99, snap.progress)) : (stageIndex + .35) / WORKER_STAGES.length;
			set({ job: {
				...current,
				status: "running",
				stage: WORKER_STAGES[stageIndex] ?? stage,
				stageIndex,
				stages: WORKER_STAGES.map((name, i) => ({
					name,
					done: i < stageIndex,
					seconds: i < stageIndex ? elapsed / WORKER_STAGES.length : i === stageIndex ? elapsed : 0
				})),
				progress,
				elapsed,
				log: snap.error || `${stage} · ${Math.round(progress * 100)}%`,
				revealed: current.revealed
			} });
		};
		try {
			const { jobId } = await submitPhotoJob(files, {
				url,
				token,
				name: "capture"
			});
			if (run !== workerRun) return;
			const finalJob = await pollJob(url, jobId, paint, {
				token,
				isCancelled: () => run !== workerRun,
				isPaused: () => {
					const job = get().job;
					return job?.kind === "worker" && job.status === "paused";
				}
			});
			if (run !== workerRun) return;
			if (finalJob.status === "error") {
				fail(finalJob.error || "Worker reported an error.");
				return;
			}
			if (!finalJob.artifactUrl) {
				fail("Worker finished without an artifact.");
				return;
			}
			paint({
				...finalJob,
				status: "running",
				stage: "Language splat",
				progress: .99
			});
			const artifactUrl = resolveArtifact(url, finalJob.artifactUrl);
			const buffer = await fetchArtifact(artifactUrl, token);
			if (run !== workerRun) return;
			const scene = artifactUrl.split("?")[0].toLowerCase().endsWith(".ply") ? sceneFromPly(buffer, "worker-capture.ply") : parseSplat(buffer, "worker-capture.splat");
			get().loadScene(scene);
			if (run !== workerRun) return;
			const elapsed = (performance.now() - started) / 1e3;
			const sparse = scene.count < 500;
			const via = get().workerCuda ? "Worker splat loaded." : "Photo point splat loaded (CPU, not a full 3DGS fit).";
			set({
				explanation: sparse ? "Sparse reconstruction — capture denser overlap or use a full 3DGS worker." : `${via} Language field ready. Ask for an object.`,
				job: {
					kind: "worker",
					status: "done",
					stage: "Language splat",
					stageIndex: WORKER_STAGES.length - 1,
					stages: WORKER_STAGES.map((name) => ({
						name,
						done: true,
						seconds: elapsed / WORKER_STAGES.length
					})),
					progress: 1,
					elapsed,
					log: `Loaded ${scene.count.toLocaleString()} gaussians from the worker.`,
					revealed: scene.count
				}
			});
		} catch (error) {
			if (run !== workerRun) return;
			const message = error instanceof Error ? error.message : "CUDA worker failed.";
			if (message === "Cancelled.") return;
			fail(message);
		}
	},
	setQueryDraft: (text) => set({ query: text }),
	search: (text, source = "text") => {
		const state = get();
		const sceneNow = runtime.scene;
		const covered = !sceneNow?.labelTable || (sceneNow.labeledCount ?? 0) >= sceneNow.count && sceneNow.count > 0;
		const switching = Boolean(state.loadingScene) && !loadTargetsScene(sceneNow, state.loadingScene);
		if (!state.loaded || !sceneNow || !covered || switching) {
			set({
				query: text,
				pendingQuery: text
			});
			if (!state.loadingScene) {
				const id = sceneNow?.id && (sceneNow.id === "living-room-semantic" || isExtraSemantic(sceneNow.id)) ? sceneNow.id : exampleFromAppUrl() || "living-room-semantic";
				state.loadExample(id);
			}
			return;
		}
		const scene = sceneNow;
		const trimmed = text.trim();
		runtime.temperature = state.temperature;
		runtime.threshold = state.threshold;
		runtime.field = state.field;
		const result = executeQuery(scene, trimmed, {
			field: runtime.field,
			temperature: runtime.temperature,
			threshold: runtime.threshold,
			featuresOn: runtime.featuresOn,
			visible: (i) => gaussianVisible(scene, i)
		});
		const history = trimmed ? [trimmed, ...state.history.filter((h) => h !== trimmed)].slice(0, 12) : state.history;
		if (trimmed) persist({ history });
		set({
			query: text,
			pendingQuery: source === "refine" ? state.pendingQuery : "",
			history,
			...applyResult(result)
		});
		if (result.hits.length && source !== "refine") frameMatches(result.hits, scene);
	},
	setField: (field) => {
		runtime.field = field;
		set({ field });
		rerun();
	},
	setRenderMode: (renderMode) => {
		runtime.renderMode = renderMode;
		set({ renderMode });
	},
	setIsolate: (isolate) => {
		runtime.isolate = isolate;
		set({ isolate });
	},
	setThreshold: (threshold) => {
		runtime.threshold = threshold;
		set({ threshold });
		rerun();
	},
	setTemperature: (temperature) => {
		runtime.temperature = temperature;
		set({ temperature });
		rerun();
	},
	setOverlay: (overlay) => {
		runtime.overlay = overlay;
		set({ overlay });
	},
	setDisentangle: (disentangle) => {
		runtime.disentangle = disentangle;
		set({ disentangle });
	},
	setDimStale: (dimStale) => {
		runtime.dimStale = dimStale;
		set({ dimStale });
	},
	selectHit: (id) => {
		runtime.selected = id;
		const hit = get().hits.find((h) => h.instanceId === id);
		set({ hits: get().hits.slice() });
		if (!hit || !runtime.scene) return;
		frameMatches([hit], runtime.scene);
	},
	clearQuery: () => {
		const scene = runtime.scene;
		if (scene) executeQuery(scene, "", {
			field: runtime.field,
			temperature: runtime.temperature,
			threshold: runtime.threshold,
			featuresOn: runtime.featuresOn,
			visible: () => true
		});
		runtime.hasQuery = false;
		runtime.hits = [];
		runtime.selected = -1;
		poseBridge.restoreSearch();
		set({
			query: "",
			pendingQuery: "",
			hits: [],
			explanation: runtime.featuresOn ? "Language field ready." : "Language field is off.",
			unknown: [],
			peakiness: 0,
			iou: null,
			reverse: null
		});
	},
	startStudio: () => {
		stopWorkerRun();
		const scene = runtime.scene;
		if (!scene || !get().loaded) {
			get().loadExample(scene?.id || "living-room-semantic");
			return;
		}
		runtime.build = "studio";
		runtime.cursor = .02;
		runtime.featuresOn = false;
		runtime.field = "studio";
		runtime.dimStale = false;
		runtime.hasQuery = false;
		runtime.hits = [];
		poseBridge.setAuto(true);
		studioClock = 0;
		sampleAcc = 0;
		set({
			loaded: true,
			mode: "studio",
			field: "studio",
			job: {
				kind: "studio",
				status: "running",
				stage: STUDIO[0].name,
				stageIndex: 0,
				stages: STUDIO.map((s) => ({
					name: s.name,
					seconds: 0,
					done: false
				})),
				progress: 0,
				elapsed: 0,
				log: "Studio pipeline started on the browser rasterizer.",
				revealed: 0
			},
			samples: [],
			hasLanguage: true,
			explanation: "Training RGB first. Language search arms at the last stage.",
			hits: [],
			query: get().query,
			sheet: null
		});
	},
	startLive: () => {
		stopWorkerRun();
		let scene = runtime.scene;
		if (!scene || !get().loaded) {
			get().loadExample(scene?.id || "living-room-semantic");
			scene = runtime.scene;
			if (!scene || !get().loaded) return;
		}
		scene.lastSeen.fill(0);
		runtime.build = "live";
		runtime.cursor = 0;
		runtime.featuresOn = scene.hasLanguage;
		runtime.field = "two-stage";
		runtime.dimStale = true;
		runtime.liveClock = 0;
		runtime.hasQuery = false;
		runtime.hits = [];
		poseBridge.setAuto(true);
		studioClock = 0;
		sampleAcc = 0;
		set({
			mode: "live",
			field: "two-stage",
			dimStale: true,
			fly: false,
			job: {
				kind: "live",
				status: "running",
				stage: "GS-SLAM",
				stageIndex: 0,
				stages: [
					{
						name: "Track + map",
						seconds: 0,
						done: false
					},
					{
						name: "Dense CLIP",
						seconds: 0,
						done: false
					},
					{
						name: "Online AE 15-D",
						seconds: 0,
						done: false
					}
				],
				progress: 0,
				elapsed: 0,
				log: "Live memory is fusing. Query anytime — a bottle enters late.",
				revealed: 0
			},
			samples: [],
			explanation: scene.hasLanguage ? "Map is growing. Queries hit only geometry seen so far." : "This splat has no language features to fuse.",
			hits: []
		});
	},
	pauseJob: () => {
		const job = get().job;
		if (!job || job.status !== "running" && job.status !== "paused") return;
		set({ job: {
			...job,
			status: job.status === "running" ? "paused" : "running"
		} });
	},
	cancelJob: () => {
		const job = get().job;
		if (!job) return;
		const loading = job.kind === "load";
		if (loading) {
			livingGen += 1;
			livingInflight = null;
			fileInflight = null;
		}
		stopWorkerRun();
		runtime.build = "idle";
		runtime.cursor = 1;
		runtime.dimStale = false;
		runtime.featuresOn = runtime.scene?.hasLanguage ?? false;
		poseBridge.setAuto(false);
		set({
			job: {
				...job,
				status: "cancelled",
				log: loading ? "Cancelled. The scene download was stopped." : job.kind === "worker" ? "Cancelled. The worker job was stopped." : "Cancelled. Full RGB map restored."
			},
			dimStale: false,
			...loading ? {
				loadingScene: null,
				pendingQuery: ""
			} : {}
		});
	},
	tick: (dt) => {
		const job = get().job;
		if (!job || job.status !== "running" || job.kind === "worker" || job.kind === "load") return;
		studioClock += dt;
		const scene = runtime.scene;
		if (job.kind === "studio") {
			let acc = 0;
			let index = STUDIO.length - 1;
			for (let i = 0; i < STUDIO.length; i++) {
				acc += STUDIO[i].dur;
				if (studioClock < acc) {
					index = i;
					break;
				}
			}
			const prev = STUDIO.slice(0, index).reduce((s, st) => s + st.dur, 0);
			const local = Math.min(1, (studioClock - prev) / STUDIO[index].dur);
			const from = index === 0 ? 0 : STUDIO[index - 1].cursor;
			runtime.cursor = from + (STUDIO[index].cursor - from) * local;
			runtime.featuresOn = STUDIO[index].features && local > .05;
			runtime.build = "studio";
			let baked = false;
			if (scene && (scene.source === "ply" || scene.source === "splat") && !scene.hasLanguage && runtime.featuresOn) {
				embedLanguageOnPly(scene);
				baked = true;
			}
			const total = STUDIO.reduce((s, st) => s + st.dur, 0);
			const done = studioClock >= total;
			const stages = STUDIO.map((st, i) => ({
				name: st.name,
				done: i < index || done,
				seconds: i < index ? st.dur : i === index ? studioClock - prev : 0
			}));
			sampleAcc += dt;
			let samples = get().samples;
			if (sampleAcc > .35 && scene) {
				sampleAcc = 0;
				samples = [...samples, {
					i: samples.length,
					revealed: countRevealed(scene)
				}].slice(-40);
			}
			if (done) {
				runtime.build = "idle";
				runtime.cursor = 1;
				runtime.featuresOn = true;
				poseBridge.setAuto(false);
				set({
					job: {
						...job,
						status: "done",
						stage: "Language splat",
						stageIndex: STUDIO.length - 1,
						stages: STUDIO.map((st) => ({
							name: st.name,
							done: true,
							seconds: st.dur
						})),
						progress: 1,
						elapsed: studioClock,
						log: "Language field is live. Try a query.",
						revealed: scene ? scene.count : 0
					},
					samples,
					hasLanguage: scene?.hasLanguage ?? true,
					chips: scene?.chips ?? get().chips,
					blurb: scene?.blurb ?? get().blurb,
					explanation: "Studio field ready."
				});
				if (get().query.trim()) rerun();
				return;
			}
			set({
				job: {
					...job,
					stage: STUDIO[index].name,
					stageIndex: index,
					stages,
					progress: Math.min(1, studioClock / total),
					elapsed: studioClock,
					log: `${STUDIO[index].name} · ${(local * 100).toFixed(0)}%`,
					revealed: scene ? countRevealed(scene) : 0
				},
				samples,
				...baked && scene ? {
					hasLanguage: true,
					chips: scene.chips,
					blurb: scene.blurb,
					explanation: "Language field ready. Ask for an object."
				} : {}
			});
			return;
		}
		const liveTotal = 14;
		runtime.build = "live";
		runtime.cursor = Math.min(1, studioClock / 9.5);
		runtime.liveClock = studioClock / 9.5;
		runtime.featuresOn = Boolean(scene?.hasLanguage);
		const progress = Math.min(1, studioClock / liveTotal);
		const stages = [
			{
				name: "Track + map",
				seconds: Math.min(studioClock, 9.5),
				done: studioClock > 9.5
			},
			{
				name: "Dense CLIP",
				seconds: Math.min(studioClock, 9.5),
				done: studioClock > 4
			},
			{
				name: "Online AE 15-D",
				seconds: Math.min(studioClock, 9.5),
				done: studioClock > 1
			}
		];
		sampleAcc += dt;
		let samples = get().samples;
		if (sampleAcc > .35 && scene) {
			sampleAcc = 0;
			samples = [...samples, {
				i: samples.length,
				revealed: countRevealed(scene)
			}].slice(-48);
		}
		if (studioClock >= liveTotal) {
			runtime.cursor = 1;
			poseBridge.setAuto(false);
			set({
				job: {
					...job,
					status: "done",
					stage: "Memory holding",
					stageIndex: 2,
					stages: stages.map((s) => ({
						...s,
						done: true
					})),
					progress: 1,
					elapsed: studioClock,
					log: "Scan complete. Stale memory stays dim while the toggle is on.",
					revealed: scene ? scene.count : 0
				},
				samples
			});
			return;
		}
		set({
			job: {
				...job,
				stage: studioClock < 9.5 ? "GS-SLAM" : "Memory holding",
				stageIndex: studioClock < 4 ? 0 : studioClock < 9.5 ? 1 : 2,
				stages,
				progress,
				elapsed: studioClock,
				log: runtime.cursor < .96 ? "Fusing frames. The bottle is at the end of the sweep." : "Geometry is in. Unseen corners go stale until the camera revisits.",
				revealed: scene ? countRevealed(scene) : 0
			},
			samples
		});
	},
	setReverse: (reverse) => set({ reverse }),
	saveBookmark: () => {
		const shot = poseBridge.capture();
		if (!shot) return;
		const bookmarks = [...get().bookmarks, {
			...shot,
			name: `View ${get().bookmarks.length + 1}`
		}].slice(-12);
		persist({ bookmarks });
		set({ bookmarks });
	},
	applyBookmark: (index) => {
		const b = get().bookmarks[index];
		if (b) poseBridge.apply(b);
	},
	setFly: (on) => {
		poseBridge.setFly(on);
		poseBridge.setAuto(false);
		set({ fly: on });
	},
	setGpu: (gpu, webgl) => set({
		gpu,
		webgl
	}),
	syncHud: () => {
		const fps = runtime.fps;
		const drawn = runtime.drawn;
		const fresh = runtime.freshFrac;
		const cur = get();
		if (fps === cur.fps && drawn === cur.drawn && Math.abs(fresh - cur.fresh) < .02) return;
		set({
			fps,
			drawn,
			fresh
		});
	},
	setPalette: (palette) => set({ palette }),
	setAbout: (about) => set({ about }),
	setSheet: (sheet) => set({ sheet }),
	setMode: (mode) => {
		if (mode === "studio") set({
			mode,
			field: "studio",
			sheet: null
		});
		else if (mode === "live") set({
			mode,
			field: "two-stage",
			dimStale: true,
			sheet: null
		});
		else set({
			mode,
			sheet: null
		});
	},
	setLivingHq: (on) => {
		hqHoldOff = !on;
		if (!on) {
			set({
				livingHq: false,
				hd: null
			});
			runLiving(false);
			return;
		}
		const cur = runtime.scene;
		if (cur?.id === "living-room-semantic" && cur.hq && !get().loadingScene) {
			set({
				livingHq: true,
				hd: null
			});
			return;
		}
		runLiving(true);
	}
}));
function viewToBookmark(view) {
	const dx = view.eye[0] - view.target[0];
	const dy = view.eye[1] - view.target[1];
	const dz = view.eye[2] - view.target[2];
	const radius = Math.max(.4, Math.hypot(dx, dy, dz));
	const pitch = Math.max(-1.15, Math.min(1.25, Math.asin(Math.max(-1, Math.min(1, dy / radius)))));
	const yaw = Math.atan2(dx, dz);
	return {
		name: view.name,
		yaw,
		pitch,
		radius,
		target: [
			view.target[0],
			view.target[1],
			view.target[2]
		],
		mode: "orbit",
		eye: [
			view.eye[0],
			view.eye[1],
			view.eye[2]
		],
		flyYaw: yaw,
		flyPitch: pitch,
		fovY: view.fovY
	};
}
function loadJob(progress, log, revealed = 0) {
	return {
		kind: "load",
		status: "running",
		stage: "Loading",
		stageIndex: 0,
		stages: [{
			name: "Loading",
			seconds: 0,
			done: progress >= 1
		}],
		progress,
		elapsed: 0,
		log,
		revealed
	};
}
function applyLoadProgress(progress, log, revealed) {
	const cur = useStudio.getState().job;
	const prev = cur?.kind === "load" ? cur.progress : 0;
	const next = Math.max(prev, Math.min(1, progress));
	const splats = Math.max(cur?.kind === "load" ? cur.revealed : 0, revealed);
	if (cur?.kind === "load" && Math.abs(next - cur.progress) < .004 && cur.log === log && cur.revealed === splats) return;
	useStudio.setState({ job: loadJob(next, log, splats) });
}
function splatProgress(scene) {
	const expected = scene.positions.length / 3;
	if (!expected || scene.count <= 0) return 0;
	const splats = Math.min(1, scene.count / expected);
	if (scene.hasLanguage && splats >= .98) return 1;
	return Math.min(.96, splats * .9);
}
function finishLoadJob(gen, scene) {
	const pending = useStudio.getState().pendingQuery.trim();
	useStudio.setState({
		pendingQuery: "",
		job: loadJob(1, "Ready", scene.count)
	});
	if (pending && gen === livingGen) useStudio.getState().search(pending);
	window.setTimeout(() => {
		if (gen !== livingGen) return;
		const job = useStudio.getState().job;
		if (job?.kind === "load" && job.progress >= 1 && job.log === "Ready") useStudio.setState({
			job: null,
			loadingScene: null
		});
	}, 500);
}
async function runLiving(hq) {
	if (livingInflight?.hq === hq) return;
	const gen = ++livingGen;
	livingInflight = {
		hq,
		gen
	};
	fileInflight = null;
	let homed = false;
	const label = hq ? "Living Room HQ" : "Living Room (semantic)";
	useStudio.setState({
		loadingScene: label,
		livingHq: hq,
		explanation: hq ? "Loading the heavier living-room splat…" : "Loading Living Room (semantic)…",
		job: loadJob(0, "Downloading", 0)
	});
	const onPartial = (scene) => {
		if (gen !== livingGen) return;
		if (!hq && runtime.scene && runtime.scene !== scene && runtime.scene.hq && runtime.scene.id === scene.id) return;
		const first = !homed;
		const previousId = runtime.scene?.id;
		runtime.scene = scene;
		runtime.build = "idle";
		runtime.featuresOn = scene.hasLanguage;
		runtime.field = "studio";
		if (first) {
			homed = true;
			runtime.hasQuery = false;
			runtime.hits = [];
			runtime.selected = -1;
			runtime.isolate = false;
			runtime.dimStale = false;
			poseBridge.setAuto(false);
		}
		settleHome(scene, first && previousId !== scene.id);
		const cur = useStudio.getState();
		if (!first && cur.loaded && cur.count === scene.count && cur.hasLanguage === scene.hasLanguage && cur.sceneName === scene.name) return;
		const bookmarks = scene.preparedViews?.length ? scene.preparedViews.map(viewToBookmark) : cur.bookmarks;
		const text = (cur.pendingQuery || (runtime.hasQuery ? cur.query : "")).trim();
		const covered = Boolean(scene.labelTable) && (scene.labeledCount ?? 0) >= scene.count && scene.count > 0;
		const prevJob = useStudio.getState().job;
		const progress = Math.max(prevJob?.kind === "load" ? prevJob.progress : 0, splatProgress(scene));
		useStudio.setState({
			booted: true,
			loaded: true,
			sceneName: scene.name,
			blurb: scene.blurb,
			chips: scene.chips,
			count: scene.count,
			hasLanguage: scene.hasLanguage,
			memoryMb: bufferMb(scene),
			bookmarks,
			sceneId: scene.id,
			job: loadJob(progress, progress >= 1 ? "Ready" : prevJob?.kind === "load" ? prevJob.log : "Drawing", scene.count),
			explanation: text && covered ? cur.explanation : scene.hasLanguage ? "Language field ready. Ask for an object." : "Drawing the room…"
		});
		if (text && covered && scene.id === "living-room-semantic") useStudio.getState().search(text, "refine");
		if (!hq) adoptHq("living-room-semantic");
	};
	try {
		if (!hq) kickHq("living-room-semantic");
		const scene = await loadLivingRoomScene(hq, (progress, text) => {
			if (gen !== livingGen) return;
			applyLoadProgress(progress, text, runtime.scene?.id === "living-room-semantic" ? runtime.scene.count : 0);
		}, onPartial);
		if (gen !== livingGen) return;
		rememberExample(scene);
		onPartial(scene);
		finishLoadJob(gen, scene);
	} catch (error) {
		if (gen !== livingGen) return;
		const message = error instanceof Error ? error.message : "Could not load the living room.";
		useStudio.setState({
			loadingScene: null,
			pendingQuery: "",
			job: null,
			explanation: message
		});
	} finally {
		if (livingInflight?.gen === gen) livingInflight = null;
	}
}
function loadTargetsScene(scene, loading) {
	if (!loading) return true;
	if (!scene) return false;
	if (scene.name === loading) return true;
	return loading.startsWith("Living Room") && scene.id === "living-room-semantic";
}
function frameMatches(hits, scene) {
	if (!hits.length) return;
	let minX = Infinity;
	let minY = Infinity;
	let minZ = Infinity;
	let maxX = -Infinity;
	let maxY = -Infinity;
	let maxZ = -Infinity;
	let hitGauss = 0;
	for (const hit of hits) {
		hitGauss += hit.count;
		minX = Math.min(minX, hit.aabbMin[0]);
		minY = Math.min(minY, hit.aabbMin[1]);
		minZ = Math.min(minZ, hit.aabbMin[2]);
		maxX = Math.max(maxX, hit.aabbMax[0]);
		maxY = Math.max(maxY, hit.aabbMax[1]);
		maxZ = Math.max(maxZ, hit.aabbMax[2]);
	}
	if (scene.count > 0 && hitGauss > scene.count * .55) return;
	const boxes = scene.labelTable?.labels?.filter((row) => row && row.count >= 50) ?? scene.instances.filter((row) => row.count >= 50);
	if (boxes.length) {
		let sminX = Infinity;
		let sminY = Infinity;
		let sminZ = Infinity;
		let smaxX = -Infinity;
		let smaxY = -Infinity;
		let smaxZ = -Infinity;
		for (const rec of boxes) {
			sminX = Math.min(sminX, rec.aabbMin[0]);
			sminY = Math.min(sminY, rec.aabbMin[1]);
			sminZ = Math.min(sminZ, rec.aabbMin[2]);
			smaxX = Math.max(smaxX, rec.aabbMax[0]);
			smaxY = Math.max(smaxY, rec.aabbMax[1]);
			smaxZ = Math.max(smaxZ, rec.aabbMax[2]);
		}
		const ud = Math.hypot(maxX - minX, maxY - minY, maxZ - minZ);
		const sd = Math.hypot(smaxX - sminX, smaxY - sminY, smaxZ - sminZ);
		if (sd > .001 && ud > sd * .72) return;
	}
	const cx = (minX + maxX) / 2;
	const cy = (minY + maxY) / 2;
	const cz = (minZ + maxZ) / 2;
	const fov = poseBridge.fovY();
	const aspect = Math.max(.4, poseBridge.aspect());
	const radius = Math.max(.05, Math.hypot(maxX - minX, maxY - minY, maxZ - minZ) * .5);
	const fovX = 2 * Math.atan(Math.tan(fov / 2) * aspect);
	const limit = Math.max(.2, Math.min(fov, fovX));
	const dist = radius * 1.15 / Math.sin(limit / 2);
	poseBridge.rememberSearch();
	poseBridge.setAuto(false);
	poseBridge.flyTo(cx, cy, cz, dist);
}
async function runFile(id) {
	if (fileInflight?.id === id) return;
	const gen = ++livingGen;
	livingInflight = null;
	fileInflight = {
		id,
		gen
	};
	const label = EXAMPLES.find((ex) => ex.id === id)?.name ?? semanticLabel(id) ?? id;
	let homed = false;
	useStudio.setState({
		loadingScene: label,
		livingHq: false,
		explanation: `Loading ${label}…`,
		job: loadJob(0, "Downloading", 0)
	});
	const onPartial = (scene) => {
		if (gen !== livingGen) return;
		if (runtime.scene && runtime.scene !== scene && runtime.scene.hq && runtime.scene.id === scene.id) return;
		const first = !homed;
		const previousId = runtime.scene?.id;
		runtime.scene = scene;
		runtime.build = "idle";
		runtime.featuresOn = scene.hasLanguage;
		runtime.field = "studio";
		if (first) {
			homed = true;
			runtime.hasQuery = false;
			runtime.hits = [];
			runtime.selected = -1;
			runtime.isolate = false;
			runtime.dimStale = false;
			poseBridge.setAuto(false);
		}
		settleHome(scene, first && previousId !== scene.id);
		const cur = useStudio.getState();
		if (!first && cur.loaded && cur.count === scene.count && cur.hasLanguage === scene.hasLanguage && cur.sceneName === scene.name) return;
		const bookmarks = scene.preparedViews?.length ? scene.preparedViews.map(viewToBookmark) : cur.bookmarks;
		const text = (cur.pendingQuery || (runtime.hasQuery ? cur.query : "")).trim();
		const covered = Boolean(scene.labelTable) && (scene.labeledCount ?? 0) >= scene.count && scene.count > 0;
		const prevJob = useStudio.getState().job;
		const progress = Math.max(prevJob?.kind === "load" ? prevJob.progress : 0, splatProgress(scene));
		useStudio.setState({
			booted: true,
			loaded: true,
			sceneName: scene.name,
			blurb: scene.blurb,
			chips: scene.chips,
			count: scene.count,
			hasLanguage: scene.hasLanguage,
			memoryMb: bufferMb(scene),
			bookmarks,
			sceneId: scene.id,
			job: loadJob(progress, progress >= 1 ? "Ready" : prevJob?.kind === "load" ? prevJob.log : "Drawing", scene.count),
			explanation: text && covered ? cur.explanation : scene.hasLanguage ? "Language field ready. Ask for an object." : "Drawing the scene…"
		});
		if (text && covered) useStudio.getState().search(text, "refine");
		adoptHq(id);
	};
	try {
		if (isExtraSemantic(id)) kickHq(id);
		const scene = await loadSemanticScene(id, (progress, text) => {
			if (gen !== livingGen) return;
			applyLoadProgress(progress, text, runtime.scene?.id === id ? runtime.scene.count : 0);
		}, onPartial);
		if (gen !== livingGen) return;
		rememberExample(scene);
		onPartial(scene);
		finishLoadJob(gen, scene);
	} catch (error) {
		if (gen !== livingGen) return;
		const message = error instanceof Error ? error.message : `Could not load ${label}.`;
		useStudio.setState({
			loadingScene: null,
			pendingQuery: "",
			job: null,
			explanation: message
		});
	} finally {
		if (fileInflight?.gen === gen) fileInflight = null;
	}
}
function Viewport({ chrome = true }) {
	const glRef = (0, import_react.useRef)(null);
	const hudRef = (0, import_react.useRef)(null);
	const tipRef = (0, import_react.useRef)(null);
	const rigRef = (0, import_react.useRef)(null);
	(0, import_react.useRef)({
		editing: false,
		open: false,
		push: (_angles) => {}
	});
	(0, import_react.useEffect)(() => {
		const canvas = glRef.current;
		const hud = hudRef.current;
		const tip = tipRef.current;
		if (!canvas || !hud || !tip) return;
		let renderer;
		try {
			renderer = new SplatRenderer(canvas);
		} catch (error) {
			useStudio.getState().setGpu(error instanceof Error ? error.message : "WebGL2 unavailable", false);
			return;
		}
		useStudio.getState().setGpu(renderer.gpu, true);
		const rig = new CameraRig();
		rigRef.current = rig;
		const scene = runtime.scene;
		if (scene) rig.home(scene);
		poseBridge.home = (next) => {
			rig.home(next);
			return true;
		};
		poseBridge.capture = () => ({
			name: "View",
			yaw: rig.yaw,
			pitch: rig.pitch,
			radius: rig.radius,
			target: [
				rig.targetX,
				rig.targetY,
				rig.targetZ
			],
			mode: rig.mode,
			eye: [
				rig.eyeX,
				rig.eyeY,
				rig.eyeZ
			],
			flyYaw: rig.flyYaw,
			flyPitch: rig.flyPitch,
			fovY: rig.fovY
		});
		poseBridge.apply = (b) => {
			rig.userAimed = true;
			rig.mode = b.mode;
			rig.yaw = b.yaw;
			rig.pitch = b.pitch;
			rig.radius = b.radius;
			rig.targetX = b.target[0];
			rig.targetY = b.target[1];
			rig.targetZ = b.target[2];
			rig.eyeX = b.eye[0];
			rig.eyeY = b.eye[1];
			rig.eyeZ = b.eye[2];
			rig.flyYaw = b.flyYaw;
			rig.flyPitch = b.flyPitch;
			if (typeof b.fovY === "number") rig.fovY = b.fovY;
			rig.clearGoal();
		};
		poseBridge.flyTo = (x, y, z, radius, aim) => rig.flyTo(x, y, z, radius, aim);
		poseBridge.rememberSearch = () => rig.rememberSearch();
		poseBridge.restoreSearch = () => rig.restoreSearch();
		poseBridge.forgetSearch = () => rig.forgetSearch();
		poseBridge.holdingHome = () => !rig.userAimed;
		poseBridge.atHome = (next) => rig.atHome(next);
		poseBridge.fovY = () => rig.fovY;
		poseBridge.aspect = () => {
			return (canvas.clientWidth || 1) / (canvas.clientHeight || 1);
		};
		poseBridge.setAuto = (on) => {
			rig.auto = on;
		};
		poseBridge.setFly = (on) => rig.setFly(on);
		poseBridge.getAngles = () => rig.getAngles();
		poseBridge.setYaw = (yaw) => rig.setYaw(yaw);
		poseBridge.setPitch = (pitch) => rig.setPitch(pitch);
		poseBridge.setRadius = (radius) => rig.setRadius(radius);
		poseBridge.setFov = (fov) => rig.setFov(fov);
		const viewOf = () => rig.view();
		window.__controlsTest = {
			getYaw: () => rig.mode === "fly" ? rig.flyYaw : rig.yaw,
			getSpeed: () => rig.speed,
			setKeys: (codes) => {
				rig.keys.clear();
				for (const code of codes) rig.keys.add(code);
			},
			getPosition: () => {
				const v = viewOf();
				return {
					x: v.eyeX,
					y: v.eyeY,
					z: v.eyeZ
				};
			},
			setFly: (on) => {
				rig.setFly(on);
				useStudio.setState({ fly: on });
			},
			setPose: (p) => {
				rig.mode = "fly";
				rig.eyeX = p.x;
				rig.eyeY = p.y;
				rig.eyeZ = p.z;
				rig.flyYaw = p.yaw;
				rig.flyPitch = p.pitch ?? 0;
				useStudio.setState({ fly: true });
			}
		};
		window.__splat = {
			load: (id) => useStudio.getState().loadExample(id),
			search: (q) => useStudio.getState().search(q),
			audit: () => useStudio.getState().audit,
			hits: () => useStudio.getState().hits.map((h) => h.label),
			angles: () => rig.getAngles(),
			debug: () => {
				const scene = runtime.scene;
				let bottle = 0;
				let bottleSeen = 0;
				if (scene) {
					const inst = scene.instances.find((row) => row.label === "bottle");
					if (inst) for (let i = 0; i < scene.count; i++) {
						if (scene.instanceIds[i] !== inst.id) continue;
						bottle++;
						if (gaussianVisible(scene, i)) bottleSeen++;
					}
				}
				return {
					cursor: runtime.cursor,
					build: runtime.build,
					field: runtime.field,
					featuresOn: runtime.featuresOn,
					count: scene?.count ?? 0,
					drawn: runtime.drawn,
					fps: runtime.fps,
					rasterMs: Math.round(renderer.lastDrawMs),
					gpu: renderer.debugState(),
					hqMs: window.__hqMs ?? null,
					hqCount: window.__hqCount ?? null,
					dpr: canvas.width / Math.max(1, canvas.clientWidth),
					canvas: [
						canvas.width,
						canvas.height,
						canvas.clientWidth,
						canvas.clientHeight
					],
					bottle,
					bottleSeen,
					hq: scene?.hq ?? false,
					webgl: renderer.failed ? "failed" : renderer.gpu
				};
			},
			bookmark: (index) => useStudio.getState().applyBookmark(index),
			frame: (x, y, z, dist) => poseBridge.flyTo(x, y, z, dist),
			snap: (x, y, z, dist) => {
				rig.mode = "orbit";
				rig.clearGoal();
				rig.auto = false;
				rig.targetX = x;
				rig.targetY = y;
				rig.targetZ = z;
				rig.radius = dist;
			}
		};
		const keys = rig.keys;
		const onKeyDown = (e) => {
			const tag = e.target?.tagName;
			if (tag === "INPUT" || tag === "TEXTAREA") return;
			keys.add(e.code);
			if (e.code === "KeyF" && !e.metaKey && !e.ctrlKey) {
				const next = rig.mode !== "fly";
				rig.setFly(next);
				useStudio.setState({ fly: next });
			}
		};
		const onKeyUp = (e) => keys.delete(e.code);
		const clearKeys = () => keys.clear();
		window.addEventListener("keydown", onKeyDown);
		window.addEventListener("keyup", onKeyUp);
		window.addEventListener("blur", clearKeys);
		let dragX = 0;
		let dragY = 0;
		let dragging = false;
		let pointerDown = false;
		let moved = 0;
		let pointer = 0;
		const pointers = /* @__PURE__ */ new Map();
		let pinch = null;
		let hoverX = 0;
		let hoverY = 0;
		let hoverInside = false;
		let pinned = false;
		let lastPick = 0;
		let misses = 0;
		let hoverScene = "";
		const hideTip = () => {
			tip.classList.add("hidden");
			delete tip.dataset.hover;
			misses = 0;
			if (runtime.hoverId !== -1) runtime.hoverId = -1;
		};
		const placeTip = (name, clientX, clientY) => {
			const rect = canvas.getBoundingClientRect();
			tip.textContent = name;
			tip.dataset.hover = name;
			tip.classList.remove("hidden");
			const pad = 8;
			let x = clientX - rect.left + 14;
			let y = clientY - rect.top + 18;
			const tw = tip.offsetWidth || 96;
			const th = tip.offsetHeight || 28;
			if (x + tw > rect.width - pad) x = Math.max(pad, clientX - rect.left - tw - 12);
			if (y + th > rect.height - pad) y = Math.max(pad, clientY - rect.top - th - 12);
			tip.style.left = `${x}px`;
			tip.style.top = `${y}px`;
		};
		const runPick = (clientX, clientY) => {
			const scene = runtime.scene;
			if (!scene || (scene.labeledCount ?? 0) < 32) {
				hideTip();
				return;
			}
			const rect = canvas.getBoundingClientRect();
			const hit = pickHover(scene, rig.view(), clientX - rect.left, clientY - rect.top, canvas.width, canvas.height, canvas.clientWidth, canvas.clientHeight);
			if (!hit) {
				misses += 1;
				if (misses >= 2) hideTip();
				return;
			}
			misses = 0;
			if (runtime.hoverId !== hit.id) runtime.hoverId = hit.id;
			placeTip(hit.name, clientX, clientY);
		};
		const onPointerDown = (e) => {
			pointerDown = true;
			if (rig.mode === "fly") {
				canvas.requestPointerLock?.();
				return;
			}
			pointers.set(e.pointerId, {
				x: e.clientX,
				y: e.clientY
			});
			dragX = e.clientX;
			dragY = e.clientY;
			moved = 0;
			dragging = true;
			pointer = e.pointerId;
			canvas.setPointerCapture(e.pointerId);
		};
		const onPointerMove = (e) => {
			if (e.pointerType !== "touch") {
				hoverX = e.clientX;
				hoverY = e.clientY;
				hoverInside = true;
				pinned = false;
			}
			if (rig.mode === "fly" && document.pointerLockElement === canvas) {
				rig.look(e.movementX, e.movementY);
				return;
			}
			if (pointers.get(e.pointerId)) pointers.set(e.pointerId, {
				x: e.clientX,
				y: e.clientY
			});
			if (pointers.size === 2) {
				const pts = [...pointers.values()];
				const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
				if (pinch !== null) rig.zoom(pinch - dist);
				pinch = dist;
				return;
			}
			pinch = null;
			if (!dragging || e.pointerId !== pointer) return;
			const dx = e.clientX - dragX;
			const dy = e.clientY - dragY;
			dragX = e.clientX;
			dragY = e.clientY;
			moved += Math.abs(dx) + Math.abs(dy);
			if (e.shiftKey || e.button === 2) rig.pan(dx, dy);
			else rig.orbitDrag(dx, dy);
		};
		const onPointerUp = (e) => {
			pointers.delete(e.pointerId);
			if (pointers.size === 0) pointerDown = false;
			if (pointers.size < 2) pinch = null;
			if (e.pointerId !== pointer) return;
			dragging = false;
			if (e.pointerType === "touch" && moved < 10 && rig.mode === "orbit" && useStudio.getState().loaded) {
				pinned = true;
				hoverInside = false;
				runPick(e.clientX, e.clientY);
			}
			if (moved < 5 && rig.mode === "orbit" && useStudio.getState().loaded && e.pointerType !== "touch") {
				const rect = canvas.getBoundingClientRect();
				const index = renderer.pick(rig.view(), e.clientX - rect.left, e.clientY - rect.top);
				if (index >= 0 && runtime.scene?.hasLanguage && runtime.featuresOn) {
					const labels = describeGaussian(runtime.scene, index, runtime.field, runtime.temperature);
					useStudio.getState().setReverse(labels);
				}
			}
		};
		const onWheel = (e) => {
			e.preventDefault();
			rig.zoom(e.deltaY);
		};
		const onLockChange = () => {
			if (document.pointerLockElement !== canvas && rig.mode === "fly") {
				rig.setFly(false);
				useStudio.setState({ fly: false });
			}
		};
		const onPointerLeave = () => {
			hoverInside = false;
			if (!pinned) hideTip();
		};
		canvas.addEventListener("pointerdown", onPointerDown);
		canvas.addEventListener("pointermove", onPointerMove);
		canvas.addEventListener("pointerleave", onPointerLeave);
		window.addEventListener("pointerup", onPointerUp);
		canvas.addEventListener("wheel", onWheel, { passive: false });
		canvas.addEventListener("contextmenu", (e) => e.preventDefault());
		document.addEventListener("pointerlockchange", onLockChange);
		let last = performance.now();
		let hudAcc = 0;
		let frame = 0;
		let raf = 0;
		const loop = (now) => {
			const elapsed = Math.max(0, (now - last) / 1e3);
			const dt = Math.min(.05, elapsed);
			last = now;
			frame++;
			if (renderer.lastDrawMs > 200) rig.finishGoal();
			const studio = useStudio.getState();
			if (poseBridge.heroOrbit) {
				rig.auto = true;
				rig.orbitRate = .1;
			} else {
				rig.orbitRate = .08;
				rig.auto = !studio.loaded || runtime.build === "live" || runtime.build === "studio";
				if (studio.loaded && runtime.build === "idle") rig.auto = false;
			}
			rig.update(dt);
			runtime.interacting = pointerDown || rig.isInteracting();
			const view = rig.view();
			pumpHoverIndex(runtime.scene);
			const sid = runtime.scene?.id ?? "";
			if (sid !== hoverScene) {
				hoverScene = sid;
				pinned = false;
				hideTip();
			} else if (pointerDown && moved > 3) {
				pinned = false;
				if (runtime.hoverId !== -1 || !tip.classList.contains("hidden")) hideTip();
			} else if (hoverInside && !pointerDown && rig.mode !== "fly" && now - lastPick > 90) {
				lastPick = now;
				runPick(hoverX, hoverY);
			}
			renderer.render(view);
			drawHud(hud, view, rig.mode === "fly");
			paintMenuMap(view);
			hudAcc += elapsed;
			if (hudAcc > .25) {
				runtime.fps = frame / hudAcc;
				hudAcc = 0;
				frame = 0;
				useStudio.getState().syncHud();
				if (poseBridge.onAngles && !poseBridge.editing) poseBridge.onAngles(rig.getAngles());
			}
			useStudio.getState().tick(dt);
			raf = requestAnimationFrame(loop);
		};
		raf = requestAnimationFrame(loop);
		return () => {
			cancelAnimationFrame(raf);
			window.removeEventListener("keydown", onKeyDown);
			window.removeEventListener("keyup", onKeyUp);
			window.removeEventListener("blur", clearKeys);
			canvas.removeEventListener("pointerdown", onPointerDown);
			canvas.removeEventListener("pointermove", onPointerMove);
			canvas.removeEventListener("pointerleave", onPointerLeave);
			window.removeEventListener("pointerup", onPointerUp);
			canvas.removeEventListener("wheel", onWheel);
			document.removeEventListener("pointerlockchange", onLockChange);
			renderer.dispose();
			rigRef.current = null;
			delete window.__controlsTest;
		};
	}, []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "relative h-full min-h-0 w-full bg-stage",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("canvas", {
				ref: glRef,
				className: "absolute inset-0 h-full w-full touch-none"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("canvas", {
				ref: hudRef,
				className: "pointer-events-none absolute inset-0 h-full w-full"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				ref: tipRef,
				className: "studio-glass pointer-events-none absolute z-30 hidden max-w-[14rem] truncate rounded-full px-2.5 py-1 text-xs font-medium text-fg"
			}),
			chrome && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SegLegend, {})
		]
	});
}
function SegLegend() {
	const mode = useStudio((s) => s.renderMode);
	const count = useStudio((s) => s.count);
	const name = useStudio((s) => s.sceneName);
	if (mode !== "segmentation") return null;
	const scene = runtime.scene;
	const table = scene?.labelTable;
	const colors = scene?.segColors;
	if (!scene || !table || !colors || scene.name !== name) return null;
	const rows = table.labels.filter((row) => row && row.count >= 50);
	if (!rows.length) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "pointer-events-none absolute bottom-3 left-3 z-20 max-h-[46%] w-40 overflow-y-auto rounded-lg border border-white/15 bg-black/60 p-2 text-[11px] text-white",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
			className: "mb-1 text-[10px] tracking-wide text-white/60 uppercase",
			children: ["Segments · ", count.toLocaleString()]
		}), rows.map((row) => {
			const i = row.id * 3;
			const background = `rgb(${Math.round(colors[i] * 255)}, ${Math.round(colors[i + 1] * 255)}, ${Math.round(colors[i + 2] * 255)})`;
			return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2 py-0.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "size-2.5 shrink-0 rounded-sm",
					style: { background }
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "truncate",
					children: row.name
				})]
			}, row.id);
		})]
	});
}
function drawHud(hud, view, fly) {
	const parent = hud.parentElement;
	if (!parent) return;
	const w = parent.clientWidth;
	const h = parent.clientHeight;
	if (hud.width !== w || hud.height !== h) {
		hud.width = w;
		hud.height = h;
	}
	const ctx = hud.getContext("2d");
	if (!ctx) return;
	ctx.clearRect(0, 0, w, h);
	if (fly) {
		ctx.strokeStyle = "#d6ff3c";
		ctx.beginPath();
		ctx.moveTo(w / 2 - 8, h / 2);
		ctx.lineTo(w / 2 + 8, h / 2);
		ctx.moveTo(w / 2, h / 2 - 8);
		ctx.lineTo(w / 2, h / 2 + 8);
		ctx.stroke();
	}
}
function paintMenuMap(view) {
	const canvas = document.getElementById("menu-minimap");
	if (!(canvas instanceof HTMLCanvasElement)) return;
	const scene = runtime.scene;
	const ctx = canvas.getContext("2d");
	if (!ctx || !scene) return;
	const map = 160;
	const dpr = Math.min(window.devicePixelRatio || 1, 2);
	const px = Math.floor(map * dpr);
	if (canvas.width !== px || canvas.height !== px) {
		canvas.width = px;
		canvas.height = px;
	}
	ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
	ctx.clearRect(0, 0, map, map);
	ctx.fillStyle = "rgba(12,13,10,0.72)";
	ctx.strokeStyle = "rgba(214,255,60,0.35)";
	ctx.lineWidth = 1;
	ctx.beginPath();
	ctx.roundRect(0, 0, map, map, 8);
	ctx.fill();
	ctx.stroke();
	let minX = Infinity;
	let maxX = -Infinity;
	let minZ = Infinity;
	let maxZ = -Infinity;
	const step = Math.max(1, Math.floor(scene.count / 900));
	for (let i = 0; i < scene.count; i += step) {
		const x = scene.positions[i * 3];
		const z = scene.positions[i * 3 + 2];
		if (x < minX) minX = x;
		if (x > maxX) maxX = x;
		if (z < minZ) minZ = z;
		if (z > maxZ) maxZ = z;
	}
	const span = Math.max(maxX - minX, maxZ - minZ, .1);
	const plot = (x, z) => ({
		px: 8 + (x - minX) / span * 144,
		py: 8 + (z - minZ) / span * 144
	});
	for (let i = 0; i < scene.count; i += step) {
		const p = plot(scene.positions[i * 3], scene.positions[i * 3 + 2]);
		ctx.fillStyle = (runtime.hasQuery && buffers.norm.length > i ? buffers.norm[i] : 0) > runtime.threshold ? "#d6ff3c" : "rgba(244,246,236,0.35)";
		ctx.fillRect(p.px, p.py, 1.5, 1.5);
	}
	const cam = plot(view.eyeX, view.eyeZ);
	ctx.fillStyle = "#d6ff3c";
	ctx.beginPath();
	ctx.arc(cam.px, cam.py, 3, 0, Math.PI * 2);
	ctx.fill();
}
var KEY = "splat-search-theme";
function ThemeToggle() {
	const [dark, setDark] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		setDark(document.documentElement.classList.contains("dark"));
	}, []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
		type: "button",
		"aria-label": dark ? "Switch to light" : "Switch to dark",
		className: "grid size-11 place-items-center rounded-full text-muted hover:text-fg",
		onClick: () => {
			const next = !document.documentElement.classList.contains("dark");
			document.documentElement.classList.toggle("dark", next);
			try {
				localStorage.setItem(KEY, next ? "dark" : "light");
			} catch {}
			setDark(next);
		},
		children: dark ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sun, { className: "size-5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Moon, { className: "size-5" })
	});
}
//#endregion
export { watchJob as A, runtime as C, sceneFromPly as D, sceneFromManifest as E, writeStoredFiles as M, writeUploadLock as N, submitCaptureJob as O, resolveArtifact as S, saveUserScene as T, objectNames as _, ThemeToggle as a, poseBridge as b, attachUserHq as c, fetchArtifact as d, freshUploadLock as f, normalizeSceneJson as g, mountUserBuffers as h, SESSION_GONE as i, writeSavedCapture as j, useStudio as k, cancelWorkerJob as l, listWorkerJobs as m, NO_GPU_WORKER as n, Viewport as o, isolatedPly as p, OFFLINE_WORKER as r, adoptableJob as s, MissingJobError as t, downloadText as u, parseSplat as v, sameWorkerUrl as w, readSavedCapture as x, pingWorker as y };
