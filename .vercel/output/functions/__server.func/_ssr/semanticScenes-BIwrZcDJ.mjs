//#region node_modules/.nitro/vite/services/ssr/assets/semanticScenes-BIwrZcDJ.js
function cov(sx, sy, sz, qx, qy, qz, qw, dst, o) {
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
/** Decode `count` Gaussians starting at gaussian index `start` inside `bytes`. */
function decodeSplat(bytes, start, count) {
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
		cov(sx, sy, sz, (bytes[base + 29] - 128) / 128, (bytes[base + 30] - 128) / 128, (bytes[base + 31] - 128) / 128, qw, covs, i * 6);
	}
	return {
		positions,
		scales,
		colors,
		opacities,
		cov: covs
	};
}
var default_default = "# Splat Search browser engine. Scene files are generated in-app — no dataset root path.\nlatent_dim: 48\nstudio_latent: 8\nlive_latent: 15\ntemperature: 0.36\nthreshold: 0.45\noverlay: 0.72\ncanonical: [object, thing, stuff, texture]\nbrowser_encoder: open-vocab-basis\nworker_clip: OpenCLIP-ViT-B-16\n# Remote CUDA worker. Empty in this browser build — set a URL in the library\n# (localStorage) or via VITE_WORKER_URL. This host does not run CUDA.\nworker_url: \"\"\nworker_token: \"\"\n";
var WORKER_URL_KEY = "splat-search-worker-url";
var WORKER_TOKEN_KEY = "splat-search-worker-token";
function parseSimple(src) {
	const num = (key, fallback) => {
		const m = src.match(new RegExp(`^${key}:\\s*([0-9.]+)\\s*$`, "m"));
		return m ? Number(m[1]) : fallback;
	};
	const canon = src.match(/canonical:\s*\[([^\]]+)\]/);
	const canonical = canon ? canon[1].split(",").map((s) => s.trim().replace(/["']/g, "")).filter(Boolean) : [
		"object",
		"thing",
		"stuff",
		"texture"
	];
	const str = (key, fallback) => {
		const m = src.match(new RegExp(`^${key}:\\s*(.*)\\s*$`, "m"));
		if (!m) return fallback;
		return m[1].trim().replace(/^["']|["']$/g, "");
	};
	return {
		latentDim: num("latent_dim", 48),
		studioLatent: num("studio_latent", 8),
		liveLatent: num("live_latent", 15),
		temperature: num("temperature", .36),
		threshold: num("threshold", .45),
		overlay: num("overlay", .72),
		canonical,
		browserEncoder: str("browser_encoder", "open-vocab-basis"),
		workerClip: str("worker_clip", "OpenCLIP-ViT-B-16"),
		workerUrl: str("worker_url", ""),
		workerToken: str("worker_token", "")
	};
}
var CONFIG = parseSimple(default_default);
function envOverride(key) {
	const value = {
		"BASE_URL": "/",
		"DEV": false,
		"MODE": "production",
		"PROD": true,
		"SSR": true,
		"TSS_DEV_SERVER": "false",
		"TSS_DEV_SSR_STYLES_BASEPATH": "/",
		"TSS_DEV_SSR_STYLES_ENABLED": "true",
		"TSS_DISABLE_CSRF_MIDDLEWARE_WARNING": "false",
		"TSS_INLINE_CSS_ENABLED": "false",
		"TSS_ROUTER_BASEPATH": "",
		"TSS_SERVER_FN_BASE": "/_serverFn/",
		"VITE_AUTH_ENABLED": "false",
		"VITE_DEV_SERVER_HOST": "0.0.0.0"
	}[key];
	return typeof value === "string" ? value.trim() : "";
}
/** YAML, then VITE_WORKER_URL / VITE_WORKER_TOKEN, then localStorage after the user saves. */
function readWorkerSettings() {
	let url = envOverride("VITE_WORKER_URL") || CONFIG.workerUrl;
	let token = envOverride("VITE_WORKER_TOKEN") || CONFIG.workerToken;
	if (typeof localStorage !== "undefined") {
		const storedUrl = localStorage.getItem(WORKER_URL_KEY);
		const storedToken = localStorage.getItem(WORKER_TOKEN_KEY);
		if (storedUrl !== null) url = storedUrl;
		if (storedToken !== null) token = storedToken;
	}
	return {
		url: url.trim(),
		token: token.trim()
	};
}
function saveWorkerSettings(url, token) {
	if (typeof localStorage === "undefined") return;
	localStorage.setItem(WORKER_URL_KEY, url.trim());
	localStorage.setItem(WORKER_TOKEN_KEY, token.trim());
}
var LATENT_DIM = CONFIG.latentDim;
var CLASSES = [
	"wall",
	"floor",
	"ceiling",
	"window",
	"door",
	"sofa",
	"chair",
	"stool",
	"table",
	"desk",
	"tv",
	"monitor",
	"plant",
	"lamp",
	"mug",
	"vase",
	"apple",
	"book",
	"keyboard",
	"laptop",
	"rug",
	"cushion",
	"bottle",
	"shelf",
	"cabinet",
	"flower",
	"pillow",
	"path",
	"bench",
	"foliage",
	"fruit",
	"screen"
];
var COLORS = [
	"red",
	"orange",
	"yellow",
	"green",
	"blue",
	"cyan",
	"pink",
	"white",
	"black",
	"brown",
	"gray",
	"teal"
];
var MATERIALS = [
	"wood",
	"fabric",
	"metal",
	"glass"
];
var CLASS_INDEX = new Map(CLASSES.map((name, i) => [name, i]));
var COLOR_INDEX = new Map(COLORS.map((name, i) => [name, i]));
var MATERIAL_INDEX = new Map(MATERIALS.map((name, i) => [name, i]));
function classIndex(name) {
	const i = CLASS_INDEX.get(name);
	if (i === void 0) throw new Error(`Unknown class ${name}`);
	return i;
}
function colorIndex(name) {
	const i = COLOR_INDEX.get(name);
	if (i === void 0) throw new Error(`Unknown color ${name}`);
	return i;
}
var LEX = /* @__PURE__ */ new Map();
function add(word, lex) {
	LEX.set(word, lex);
}
for (let i = 0; i < CLASSES.length; i++) add(CLASSES[i], {
	kind: "class",
	index: i
});
for (let i = 0; i < COLORS.length; i++) add(COLORS[i], {
	kind: "color",
	index: i
});
for (let i = 0; i < MATERIALS.length; i++) add(MATERIALS[i], {
	kind: "material",
	index: i
});
var ALIASES = [
	["walls", {
		kind: "class",
		index: classIndex("wall")
	}],
	["ground", {
		kind: "class",
		index: classIndex("floor")
	}],
	["windows", {
		kind: "class",
		index: classIndex("window")
	}],
	["couch", {
		kind: "class",
		index: classIndex("sofa")
	}],
	["settee", {
		kind: "class",
		index: classIndex("sofa")
	}],
	["loveseat", {
		kind: "class",
		index: classIndex("sofa")
	}],
	["chairs", {
		kind: "class",
		index: classIndex("chair")
	}],
	["seat", {
		kind: "class",
		index: classIndex("chair")
	}],
	["stools", {
		kind: "class",
		index: classIndex("stool")
	}],
	["tables", {
		kind: "class",
		index: classIndex("table")
	}],
	["desk", {
		kind: "class",
		index: classIndex("desk")
	}],
	["desks", {
		kind: "class",
		index: classIndex("desk")
	}],
	["television", {
		kind: "class",
		index: classIndex("tv")
	}],
	["tele", {
		kind: "class",
		index: classIndex("tv")
	}],
	["display", {
		kind: "class",
		index: classIndex("monitor")
	}],
	["monitor", {
		kind: "class",
		index: classIndex("monitor")
	}],
	["plants", {
		kind: "class",
		index: classIndex("plant")
	}],
	["houseplant", {
		kind: "class",
		index: classIndex("plant")
	}],
	["succulent", {
		kind: "class",
		index: classIndex("plant")
	}],
	["potted", {
		kind: "class",
		index: classIndex("plant")
	}],
	["lamps", {
		kind: "class",
		index: classIndex("lamp")
	}],
	["light", {
		kind: "class",
		index: classIndex("lamp")
	}],
	["mugs", {
		kind: "class",
		index: classIndex("mug")
	}],
	["cup", {
		kind: "class",
		index: classIndex("mug")
	}],
	["cups", {
		kind: "class",
		index: classIndex("mug")
	}],
	["coffee", {
		kind: "class",
		index: classIndex("mug")
	}],
	["espresso", {
		kind: "class",
		index: classIndex("mug")
	}],
	["teacup", {
		kind: "class",
		index: classIndex("mug")
	}],
	["vases", {
		kind: "class",
		index: classIndex("vase")
	}],
	["apples", {
		kind: "class",
		index: classIndex("apple")
	}],
	["books", {
		kind: "class",
		index: classIndex("book")
	}],
	["notebook", {
		kind: "class",
		index: classIndex("book")
	}],
	["laptop", {
		kind: "class",
		index: classIndex("laptop")
	}],
	["computer", {
		kind: "class",
		index: classIndex("laptop")
	}],
	["macbook", {
		kind: "class",
		index: classIndex("laptop")
	}],
	["rug", {
		kind: "class",
		index: classIndex("rug")
	}],
	["carpet", {
		kind: "class",
		index: classIndex("rug")
	}],
	["cushions", {
		kind: "class",
		index: classIndex("cushion")
	}],
	["bottles", {
		kind: "class",
		index: classIndex("bottle")
	}],
	["shelves", {
		kind: "class",
		index: classIndex("shelf")
	}],
	["bookshelf", {
		kind: "class",
		index: classIndex("shelf")
	}],
	["flowers", {
		kind: "class",
		index: classIndex("flower")
	}],
	["bloom", {
		kind: "class",
		index: classIndex("flower")
	}],
	["pillows", {
		kind: "class",
		index: classIndex("pillow")
	}],
	["foliage", {
		kind: "class",
		index: classIndex("foliage")
	}],
	["leaves", {
		kind: "class",
		index: classIndex("foliage")
	}],
	["bush", {
		kind: "class",
		index: classIndex("foliage")
	}],
	["fruits", {
		kind: "class",
		index: classIndex("fruit")
	}],
	["screens", {
		kind: "class",
		index: classIndex("screen")
	}],
	["something", { kind: "generic" }],
	["anything", { kind: "generic" }],
	["object", { kind: "generic" }],
	["grey", {
		kind: "color",
		index: colorIndex("gray")
	}],
	["wooden", {
		kind: "material",
		index: MATERIAL_INDEX.get("wood")
	}],
	["cloth", {
		kind: "material",
		index: MATERIAL_INDEX.get("fabric")
	}],
	["metallic", {
		kind: "material",
		index: MATERIAL_INDEX.get("metal")
	}]
];
for (const [word, lex] of ALIASES) add(word, lex);
var STOP = /* @__PURE__ */ new Set([
	"the",
	"a",
	"an",
	"of",
	"please",
	"show",
	"me",
	"find",
	"where",
	"is",
	"in",
	"my",
	"some",
	"to",
	"for",
	"this",
	"that"
]);
function lookupToken(raw) {
	const word = raw.toLowerCase().replace(/[^a-z-]/g, "");
	if (!word || STOP.has(word)) return null;
	const hit = LEX.get(word);
	if (hit) return hit;
	if (word.endsWith("s")) {
		const stem = LEX.get(word.slice(0, -1));
		if (stem) return stem;
	}
	return null;
}
var RELATIONS = [
	{
		phrase: "next to",
		type: "near",
		maxDist: 1.25
	},
	{
		phrase: "beside",
		type: "near",
		maxDist: 1.25
	},
	{
		phrase: "by the",
		type: "near",
		maxDist: 1.8
	},
	{
		phrase: "near the",
		type: "near",
		maxDist: 1.8
	},
	{
		phrase: "against the",
		type: "near",
		maxDist: 1.4
	},
	{
		phrase: "on top of",
		type: "on",
		maxDist: .8
	},
	{
		phrase: "on the",
		type: "on",
		maxDist: .8
	},
	{
		phrase: " by ",
		type: "near",
		maxDist: 1.8
	},
	{
		phrase: " near ",
		type: "near",
		maxDist: 1.8
	}
];
function literalsFrom(text, negated) {
	const lits = [];
	const unknown = [];
	const parts = text.toLowerCase().replace(/[^a-z\s-]/g, " ").split(/\s+/).filter(Boolean);
	for (const part of parts) {
		if (part === "and" || part === "or" || part === "not") continue;
		const lex = lookupToken(part);
		if (!lex) {
			if (!STOP.has(part)) unknown.push(part);
			continue;
		}
		lits.push({
			negated,
			lex,
			raw: part
		});
	}
	return {
		lits,
		unknown
	};
}
function parseQuery(text) {
	const unknown = [];
	const chunks = text.split(/\s+or\s+/i).map((s) => s.trim()).filter(Boolean);
	const clauses = [];
	for (const chunk of chunks) {
		let subject = chunk;
		let relation = null;
		const lower = ` ${chunk.toLowerCase()} `;
		for (const rel of RELATIONS) {
			const probe = rel.phrase.startsWith(" ") ? lower : chunk.toLowerCase();
			const phrase = rel.phrase.trim();
			const i = probe.indexOf(phrase);
			if (i <= 0) continue;
			const offset = rel.phrase.startsWith(" ") ? i - 1 : i;
			subject = chunk.slice(0, Math.max(0, offset)).trim();
			const anchor = literalsFrom(chunk.slice(offset + phrase.length).trim(), false);
			unknown.push(...anchor.unknown);
			relation = {
				type: rel.type,
				maxDist: rel.maxDist,
				anchor: anchor.lits
			};
			break;
		}
		const positives = [];
		const negatives = [];
		const segments = subject.split(/\s+and\s+/i);
		for (const segment of segments) {
			const neg = /^\s*not\s+/i.test(segment) || /^\s*-/.test(segment);
			const parsed = literalsFrom(segment.replace(/^\s*not\s+/i, "").replace(/^\s*-/, ""), neg);
			unknown.push(...parsed.unknown);
			for (const lit of parsed.lits) if (neg || lit.negated) negatives.push({
				...lit,
				negated: true
			});
			else positives.push(lit);
		}
		if (positives.length === 0 && negatives.length === 0 && !relation) continue;
		clauses.push({
			positives,
			negatives,
			relation
		});
	}
	return {
		clauses,
		unknown
	};
}
function l2(v, n = LATENT_DIM) {
	let s = 0;
	for (let i = 0; i < n; i++) s += v[i] * v[i];
	return Math.sqrt(s);
}
function normalizeInto(src, dst, n = LATENT_DIM) {
	const len = l2(src, n) || 1;
	for (let i = 0; i < n; i++) dst[i] = src[i] / len;
}
function canonVector(fill) {
	const v = new Float32Array(LATENT_DIM);
	fill(v);
	normalizeInto(v, v);
	return v;
}
var ARCH = [
	"wall",
	"floor",
	"ceiling",
	"door",
	"path"
].map(classIndex);
var CANONS = [
	{
		name: "object",
		v: canonVector((v) => {
			for (let i = 0; i < 32; i++) if (!ARCH.includes(i)) v[i] = i === classIndex("window") ? .45 : 1;
		})
	},
	{
		name: "thing",
		v: canonVector((v) => {
			for (let i = 0; i < 32; i++) if (!ARCH.includes(i)) v[i] = .65;
			v[classIndex("window")] = .4;
		})
	},
	{
		name: "stuff",
		v: canonVector((v) => {
			v[classIndex("wall")] = 1;
			v[classIndex("floor")] = 1;
			v[classIndex("ceiling")] = .9;
			v[classIndex("door")] = .55;
			v[classIndex("rug")] = .85;
			v[classIndex("path")] = .8;
			v[classIndex("window")] = .35;
		})
	},
	{
		name: "texture",
		v: canonVector((v) => {
			v[classIndex("wall")] = .7;
			v[classIndex("floor")] = .95;
			v[classIndex("rug")] = 1;
			v[classIndex("path")] = .6;
			v[44 + MATERIAL_INDEX.get("wood")] = .85;
			v[44 + MATERIAL_INDEX.get("fabric")] = .75;
		})
	}
];
function decodeLatent(src, offset, mode, dst) {
	if (mode === "studio") {
		let max = 1e-6;
		for (let i = 0; i < 32; i++) max = Math.max(max, src[offset + i]);
		for (let i = 0; i < 32; i++) {
			const x = src[offset + i] / max;
			dst[i] = x * x * src[offset + i];
		}
		for (let i = 32; i < LATENT_DIM; i++) dst[i] = src[offset + i];
		return;
	}
	if (mode === "two-stage") {
		for (let i = 0; i < 32; i++) dst[i] = src[offset + i] * .97;
		for (let i = 32; i < LATENT_DIM; i++) dst[i] = src[offset + i] * .82;
		return;
	}
	for (let i = 0; i < 32; i++) {
		const prev = src[offset + (i + 32 - 1) % 32];
		const next = src[offset + (i + 1) % 32];
		dst[i] = src[offset + i] * .46 + prev * .27 + next * .27;
	}
	const red = src[offset + 32 + colorIndex("red")];
	dst[classIndex("apple")] += red * .55;
	dst[classIndex("flower")] += red * .35;
	dst[classIndex("mug")] += red * .22;
	for (let i = 32; i < LATENT_DIM; i++) dst[i] = src[offset + i];
}
function writeLatent(dst, offset, classes, colors, materials, rng) {
	dst.fill(0, offset, offset + LATENT_DIM);
	for (const [name, w] of classes) dst[offset + classIndex(name)] = w;
	for (const [name, w] of colors) dst[offset + 32 + colorIndex(name)] = w;
	for (const [name, w] of materials) dst[offset + 44 + MATERIAL_INDEX.get(name)] = w;
	for (let i = 0; i < 32; i++) dst[offset + i] += (rng() - .5) * .02;
}
function channelFraction(raw, lex) {
	if (lex.kind === "generic") {
		let obj = 0;
		let all = 0;
		for (let i = 0; i < 32; i++) {
			all += raw[i];
			if (!ARCH.includes(i)) obj += raw[i];
		}
		return obj / (all + 1e-6);
	}
	if (lex.kind === "class") {
		let s = 0;
		for (let i = 0; i < 32; i++) s += raw[i];
		return raw[lex.index] / (s + 1e-6);
	}
	if (lex.kind === "color") {
		let s = 0;
		for (let i = 0; i < 12; i++) s += raw[32 + i];
		return raw[32 + lex.index] / (s + 1e-6);
	}
	let s = 0;
	for (let i = 0; i < 4; i++) s += raw[44 + i];
	return raw[44 + lex.index] / (s + 1e-6);
}
function queryVector(lits, dst) {
	dst.fill(0);
	let any = false;
	for (const lit of lits) {
		if (lit.negated) continue;
		any = true;
		const lex = lit.lex;
		if (lex.kind === "class") dst[lex.index] += 1;
		else if (lex.kind === "color") dst[32 + lex.index] += 1.05;
		else if (lex.kind === "material") dst[44 + lex.index] += .9;
		else for (let i = 0; i < 32; i++) if (!ARCH.includes(i)) dst[i] += .18;
	}
	if (!any) return false;
	normalizeInto(dst, dst);
	return true;
}
var qTmp = new Float32Array(LATENT_DIM);
var fTmp = new Float32Array(LATENT_DIM);
/** LangSplat relevancy: min over canonical phrases of exp(sim(q,f) − sim(canon,f)). */
function relevancyOf(decoded, positives, temperature) {
	if (!queryVector(positives, qTmp)) return 0;
	normalizeInto(decoded, fTmp);
	let simQ = 0;
	for (let i = 0; i < LATENT_DIM; i++) simQ += qTmp[i] * fTmp[i];
	let rel = Infinity;
	for (const canon of CANONS) {
		let simC = 0;
		for (let i = 0; i < LATENT_DIM; i++) simC += canon.v[i] * fTmp[i];
		const s = Math.exp((simQ - simC) / temperature);
		if (s < rel) rel = s;
	}
	return rel;
}
function classMargin(raw) {
	let a = 0;
	let b = 0;
	for (let i = 0; i < 32; i++) {
		const v = raw[i];
		if (v >= a) {
			b = a;
			a = v;
		} else if (v > b) b = v;
	}
	return (a - b) / (a + 1e-6);
}
function topLabels(decoded, temperature) {
	normalizeInto(decoded, fTmp);
	let simObj = 0;
	for (let i = 0; i < LATENT_DIM; i++) simObj += CANONS[0].v[i] * fTmp[i];
	const scored = [];
	for (let i = 0; i < 32; i++) {
		const sim = fTmp[i];
		scored.push({
			label: CLASSES[i],
			score: Math.exp((sim - simObj) / temperature)
		});
	}
	scored.sort((a, b) => b.score - a.score);
	const top = scored.slice(0, 4);
	const sum = top.reduce((s, t) => s + t.score, 0) || 1;
	return top.map((t) => ({
		label: t.label,
		score: t.score / sum
	}));
}
var EXAMPLES = [
	{
		id: "living-room-semantic",
		name: "Living Room (semantic)",
		blurb: "Real Mip-NeRF 360 living room, 3D Gaussian Splatting with per-Gaussian semantic labels (Grounding-DINO + SAM lifted to 3D). Search sofa, piano, teddy bear, or \"something to sit on\".",
		badge: "Semantic 3DGS",
		chips: [
			"sofa",
			"something to sit on",
			"piano",
			"teddy bear on the chair",
			"bowl on the table",
			"tv or speaker"
		],
		count: 15e4
	},
	{
		id: "lego-kitchen-semantic",
		name: "Lego Bulldozer Table (semantic)",
		blurb: "Real Mip-NeRF 360 'kitchen' capture: a Lego Technic bulldozer on a wooden table with placemats, chairs and plants. Every Gaussian carries a semantic label. Search bulldozer, oven gloves, placemat or \"something to sit on\".",
		badge: "Semantic 3DGS",
		chips: [
			"lego bulldozer",
			"oven gloves",
			"placemat",
			"chair",
			"potted plant",
			"something to sit on"
		],
		count: 25e4
	},
	{
		id: "kitchen-counter-semantic",
		name: "Kitchen Counter (semantic)",
		blurb: "Real Mip-NeRF 360 'counter' capture: a granite kitchen counter crowded with baking gear, bread, eggs, fruit and a plant. Every Gaussian carries a semantic label. Search eggs, oven gloves, bread, mixing bowl or \"something to bake with\".",
		badge: "Semantic 3DGS",
		chips: [
			"egg carton",
			"oven gloves",
			"bread",
			"steel bowl",
			"potted plant",
			"something to bake with"
		],
		count: 25e4
	},
	{
		id: "bonsai-room-semantic",
		name: "Bonsai Studio (semantic)",
		blurb: "Real Mip-NeRF 360 'bonsai' capture: a Lego cherry-blossom bonsai on a draped stand in a music room with a keyboard, bicycle and office chair. Every Gaussian carries a semantic label. Search bonsai, piano, bicycle or \"something to sit on\".",
		badge: "Semantic 3DGS",
		chips: [
			"bonsai tree",
			"piano keyboard",
			"bicycle",
			"office chair",
			"plush toy",
			"something to sit on"
		],
		count: 25e4
	},
	{
		id: "desk-semantic",
		name: "My Desk",
		blurb: "Phone capture of a desk with a purple cloth, an open laptop, a closed laptop, cables and a yellow notepad, trained on a Colab T4 (12,000 steps, 118 of 150 frames placed). Search laptop, keyboard or notebook. Softer and hazier than the four example scenes.",
		badge: "My Desk",
		chips: [
			"laptop",
			"keyboard",
			"notebook",
			"desk",
			"electronics"
		],
		count: 25e4
	}
];
var EXAMPLE_ALIASES = {
	"living-room": "living-room-semantic",
	"living-room-semantic": "living-room-semantic",
	"lego-kitchen": "lego-kitchen-semantic",
	"lego-kitchen-semantic": "lego-kitchen-semantic",
	"lego-bulldozer-table": "lego-kitchen-semantic",
	"kitchen-counter": "kitchen-counter-semantic",
	"kitchen-counter-semantic": "kitchen-counter-semantic",
	"bonsai-room": "bonsai-room-semantic",
	"bonsai-room-semantic": "bonsai-room-semantic",
	"bonsai-studio": "bonsai-room-semantic",
	desk: "desk-semantic",
	"my-desk": "desk-semantic",
	"desk-semantic": "desk-semantic"
};
/** Map a URL slug, id, or display name onto an example id. Never builds a scene. */
function resolveExampleId(raw) {
	if (!raw) return null;
	const key = raw.trim().toLowerCase().replace(/[()]/g, "").replace(/\s+/g, "-");
	if (EXAMPLE_ALIASES[key]) return EXAMPLE_ALIASES[key];
	return EXAMPLES.find((ex) => ex.name.toLowerCase() === raw.trim().toLowerCase())?.id ?? null;
}
var PUBLIC_SLUG = {
	"living-room-semantic": "living-room",
	"lego-kitchen-semantic": "lego-kitchen",
	"kitchen-counter-semantic": "kitchen-counter",
	"bonsai-room-semantic": "bonsai-room",
	"desk-semantic": "desk"
};
/** Public query slug. The semantic room is `/app?example=living-room`. */
function exampleSlug(id) {
	return PUBLIC_SLUG[id] ?? id;
}
/** Example requested by `/app`, or the living room when the app is opened with none. */
function exampleFromAppUrl() {
	if (typeof window === "undefined") return null;
	const url = new URL(window.location.href);
	const path = url.pathname.replace(/\/+$/, "") || "/";
	if (path !== "/app" && !path.endsWith("/app")) return null;
	return resolveExampleId(url.searchParams.get("example")) ?? resolveExampleId(url.searchParams.get("scene")) ?? "living-room-semantic";
}
var cache$2 = /* @__PURE__ */ new Map();
function rememberExample(scene) {
	cache$2.set(scene.id, scene);
}
function emptyLanguageScene(partial) {
	const n = partial.count;
	const lat = new Float32Array(n * LATENT_DIM);
	const inst = new Uint16Array(n);
	const detail = new Float32Array(n);
	const scan = new Float32Array(n);
	return {
		id: partial.id,
		name: partial.name,
		blurb: partial.blurb,
		source: "ply",
		hasLanguage: false,
		count: n,
		positions: partial.positions,
		scales: partial.scales,
		colors: partial.colors,
		coupled: partial.colors.slice(),
		opacities: partial.opacities,
		latents: lat,
		instanceIds: inst,
		detailT: detail,
		scanT: scan,
		lastSeen: new Float32Array(n),
		cov: partial.cov,
		instances: [{
			id: 0,
			label: "splat",
			className: "wall",
			centroid: [
				0,
				0,
				0
			],
			aabbMin: [
				0,
				0,
				0
			],
			aabbMax: [
				0,
				0,
				0
			],
			count: n,
			colorName: "gray",
			bleed: new Float32Array(LATENT_DIM)
		}],
		homeEye: partial.homeEye,
		homeTarget: partial.homeTarget,
		chips: []
	};
}
var BASE = "/examples/living-room";
var cache$1 = /* @__PURE__ */ new Map();
function mulberry32$1(seed) {
	let a = seed >>> 0;
	return () => {
		a |= 0;
		a = a + 1831565813 | 0;
		let t = Math.imul(a ^ a >>> 15, 1 | a);
		t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
		return ((t ^ t >>> 14) >>> 0) / 4294967296;
	};
}
function triplet$1(v, fallback) {
	return v && v.length === 3 ? [
		v[0],
		v[1],
		v[2]
	] : fallback;
}
function paintLatent$1(dst, label) {
	const rng = mulberry32$1(1e3 + label.id);
	const color = label.basis.color ? [[label.basis.color, .9]] : [];
	const material = label.basis.material && MATERIALS.includes(label.basis.material) ? [[label.basis.material, .6]] : [];
	writeLatent(dst, 0, label.basis.classes, color, material, rng);
}
var FILES = {
	app: {
		splat: `${BASE}/room_app.splat`,
		labels: `${BASE}/room_app.labels.bin`
	},
	hq: {
		splat: `${BASE}/room_hq.splat`,
		labels: `${BASE}/room_hq.labels.bin`
	}
};
var HOME_EYE = [
	-2.78,
	3.382,
	2.374
];
var HOME_TARGET = [
	-1.661,
	2.55,
	.672
];
var HOME_FOV = .7898;
var jobs$1 = /* @__PURE__ */ new Map();
function stamp(name) {
	if (typeof performance === "undefined" || performance.getEntriesByName(name).length) return;
	performance.mark(name);
}
function bump$1(scene) {
	scene.revision = (scene.revision ?? 0) + 1;
}
/** Download fills the bar to 70%. Parsed splats fill it to 97%. Ready is 100%. */
function recompute$1(job, label) {
	if (job.progress >= 1) return;
	const bytes = job.byteTotal > 0 ? Math.min(1, job.bytes / job.byteTotal) : 0;
	const expected = job.scene ? job.scene.positions.length / 3 : 0;
	const splats = expected > 0 && job.scene ? Math.min(1, job.scene.count / expected) : 0;
	const blended = Math.max(bytes * .7, splats * .9);
	job.progress = Math.max(job.progress, Math.min(.97, blended));
	if (label && job.progress < .98) job.label = label;
}
function shellFor$1(total, json, hq) {
	const positions = new Float32Array(total * 3);
	const scales = new Float32Array(total * 3);
	const colors = new Float32Array(total * 3);
	return {
		id: json?.id ?? "living-room-semantic",
		name: json?.name ?? "Living Room (semantic)",
		blurb: json?.blurb ?? "Loading the semantic living room…",
		source: "example",
		hasLanguage: false,
		count: 0,
		revision: 1,
		positions,
		scales,
		colors,
		coupled: colors,
		opacities: new Float32Array(total),
		latents: /* @__PURE__ */ new Float32Array(0),
		instanceIds: new Uint16Array(total),
		detailT: new Float32Array(total),
		scanT: new Float32Array(total),
		lastSeen: new Float32Array(total),
		cov: new Float32Array(total * 6),
		instances: [],
		homeEye: json?.home.eye ?? HOME_EYE,
		homeTarget: json?.home.target ?? HOME_TARGET,
		homeFov: json?.home.fovY ?? HOME_FOV,
		chips: [],
		hq
	};
}
function applyMeta$1(scene, json) {
	scene.id = json.id;
	scene.name = json.name;
	scene.blurb = json.blurb;
	scene.homeEye = json.home.eye;
	scene.homeTarget = json.home.target;
	scene.homeFov = json.home.fovY;
	scene.preparedViews = json.views.filter((view) => view.cutY === void 0).map((view) => ({
		name: view.name,
		eye: view.eye,
		target: view.target,
		fovY: view.fovY
	}));
}
function attachTable$1(scene, json, hq) {
	if (scene.labelTable) return;
	const records = [];
	const lookup = /* @__PURE__ */ new Map();
	const addKey = (key, id) => {
		const k = key.toLowerCase();
		const list = lookup.get(k);
		if (list) list.push(id);
		else lookup.set(k, [id]);
	};
	const instances = [];
	const seg = new Float32Array(json.labels.length * 3);
	for (const label of json.labels) {
		const count = hq ? label.countHQ ?? label.countWeb ?? label.countApp : label.countApp;
		const className = label.basis.classes[0]?.[0] ?? label.name;
		const centroid = triplet$1(label.centroid, [
			0,
			0,
			0
		]);
		const aabbMin = triplet$1(label.aabbMin, centroid);
		const aabbMax = triplet$1(label.aabbMax, centroid);
		const rec = {
			id: label.id,
			name: label.name,
			className,
			synonyms: label.synonyms.map((s) => s.toLowerCase()),
			count,
			centroid,
			aabbMin,
			aabbMax
		};
		records[label.id] = rec;
		addKey(label.name, label.id);
		for (const syn of rec.synonyms) addKey(syn, label.id);
		instances[label.id] = {
			id: label.id,
			label: label.name,
			className,
			centroid,
			aabbMin,
			aabbMax,
			count,
			colorName: label.basis.color || "gray",
			bleed: new Float32Array(LATENT_DIM)
		};
		seg[label.id * 3] = label.segColor[0] / 255;
		seg[label.id * 3 + 1] = label.segColor[1] / 255;
		seg[label.id * 3 + 2] = label.segColor[2] / 255;
	}
	scene.instances = instances;
	scene.segColors = seg;
	scene.labelTable = {
		labels: records,
		phraseGroups: json.phraseGroups,
		lookup
	};
	scene.chips = json.chips.filter((chip) => {
		const rec = records.find((row) => row && row.name === chip);
		return !rec || rec.count >= 50;
	});
}
/** Copy label ids onto the decoded prefix. Index i in the label file is Gaussian i. */
function applyIds$1(scene, labels) {
	const n = Math.min(scene.count, labels.length);
	const from = scene.labeledCount ?? 0;
	if (n <= from) return false;
	const ids = scene.instanceIds;
	for (let i = from; i < n; i++) ids[i] = labels[i];
	scene.labeledCount = n;
	if (scene.labelTable && n >= scene.count && scene.count > 0) scene.hasLanguage = true;
	return true;
}
async function fillLatents$1(scene, json, labels) {
	if (labels.length < scene.count) throw new Error(`Label file has ${labels.length} bytes for ${scene.count} Gaussians.`);
	applyIds$1(scene, labels);
	let zmin = Infinity;
	let zmax = -Infinity;
	for (let i = 0; i < scene.count; i++) {
		const z = scene.positions[i * 3 + 2];
		if (z < zmin) zmin = z;
		if (z > zmax) zmax = z;
	}
	const zSpan = Math.max(1e-6, zmax - zmin);
	let maxId = 0;
	for (const label of json.labels) if (label.id > maxId) maxId = label.id;
	const table = new Float32Array((maxId + 1) * LATENT_DIM);
	for (const label of json.labels) {
		const template = new Float32Array(LATENT_DIM);
		paintLatent$1(template, label);
		table.set(template, label.id * LATENT_DIM);
	}
	if (scene.latents.length < scene.count * LATENT_DIM) scene.latents = new Float32Array(scene.count * LATENT_DIM);
	const latents = scene.latents;
	const ids = scene.instanceIds;
	const detail = scene.detailT;
	const scan = scene.scanT;
	const pos = scene.positions;
	const step = 5e4;
	let cursor = 0;
	while (cursor < scene.count) {
		const n = scene.count;
		const end = Math.min(n, cursor + step);
		const inv = 1 / Math.max(1, n);
		for (let i = cursor; i < end; i++) {
			const id = labels[i];
			ids[i] = id;
			detail[i] = i * inv;
			scan[i] = (pos[i * 3 + 2] - zmin) * (1 / zSpan);
			const o = i * LATENT_DIM;
			const s = id * LATENT_DIM;
			for (let k = 0; k < LATENT_DIM; k++) latents[o + k] = table[s + k];
		}
		cursor = end;
		if (cursor < scene.count) await new Promise((resolve) => setTimeout(resolve, 0));
	}
	scene.labeledCount = scene.count;
	scene.hasLanguage = true;
	bump$1(scene);
	stamp("living-language");
}
async function fillLanguage$1(scene, json, labels, hq) {
	attachTable$1(scene, json, hq);
	await fillLatents$1(scene, json, labels);
}
function concatBytes$1(parts, got) {
	const out = new Uint8Array(got);
	let offset = 0;
	for (const part of parts) {
		out.set(part, offset);
		offset += part.byteLength;
	}
	return out;
}
function absorbChunk$1(job, hq, json, start, decoded) {
	const count = decoded.opacities.length;
	if (!count) return;
	if (!job.scene) job.scene = shellFor$1(hq ? 78e4 : 15e4, json, hq);
	const scene = job.scene;
	scene.positions.set(decoded.positions, start * 3);
	scene.scales.set(decoded.scales, start * 3);
	scene.colors.set(decoded.colors, start * 3);
	scene.opacities.set(decoded.opacities, start);
	scene.cov.set(decoded.cov, start * 6);
	scene.count = Math.max(scene.count, start + count);
	if (job.labels) applyIds$1(scene, job.labels);
	bump$1(scene);
	recompute$1(job, job.byteTotal > 0 && job.bytes < job.byteTotal ? "Downloading" : "Drawing");
	if (scene.count >= 2048) stamp("living-preview");
	if (scene.count >= 1e4) stamp("living-10k");
	if (scene.count >= 15e4) stamp("living-geometry");
	publish$1(job);
}
function publish$1(job) {
	for (const listener of job.listeners) {
		listener.onProgress(job.progress, job.label);
		if (job.scene && job.scene.count > 0) listener.onPartial(job.scene);
	}
}
function ensureJob$1(hq) {
	const key = hq ? "hq" : "app";
	const existing = jobs$1.get(key);
	if (existing) return existing;
	const files = hq ? FILES.hq : FILES.app;
	let settled = false;
	let resolveJob = () => {};
	let rejectJob = () => {};
	const job = {
		promise: new Promise((resolve, reject) => {
			resolveJob = resolve;
			rejectJob = reject;
		}),
		scene: null,
		progress: 0,
		bytes: 0,
		byteTotal: 0,
		label: "Fetching living room",
		listeners: /* @__PURE__ */ new Set(),
		labels: null
	};
	jobs$1.set(key, job);
	const jsonPromise = fetch(`${BASE}/room.labels.json`).then((res) => {
		if (!res.ok) throw new Error("Could not load the living-room label table.");
		return res.json();
	});
	const worker = new Worker(new URL("./living.worker.ts", import.meta.url), { type: "module" });
	let labels = null;
	let json = null;
	let geometryDone = false;
	const fail = (error) => {
		if (settled) return;
		settled = true;
		worker.terminate();
		jobs$1.delete(key);
		rejectJob(error instanceof Error ? error : /* @__PURE__ */ new Error("Could not load the living room."));
	};
	const finish = async () => {
		if (!geometryDone || !labels || !json || !job.scene || settled) return;
		try {
			applyMeta$1(job.scene, json);
			job.progress = Math.max(job.progress, .99);
			job.label = "Indexing labels";
			publish$1(job);
			await fillLanguage$1(job.scene, json, labels, hq);
			if (settled) return;
			job.progress = 1;
			job.label = "Ready";
			publish$1(job);
			settled = true;
			worker.terminate();
			cache$1.set(key, job.scene);
			resolveJob(job.scene);
		} catch (error) {
			fail(error);
		}
	};
	jsonPromise.then((value) => {
		json = value;
		if (!job.scene) job.scene = shellFor$1(hq ? 78e4 : 15e4, value, hq);
		applyMeta$1(job.scene, value);
		attachTable$1(job.scene, value, hq);
		if (job.labels && applyIds$1(job.scene, job.labels)) bump$1(job.scene);
		if (job.scene.count > 0) publish$1(job);
		finish();
	}).catch(fail);
	worker.onmessage = (event) => {
		const msg = event.data;
		if (msg.type === "chunk" && msg.positions && msg.scales && msg.colors && msg.opacities && msg.cov) {
			absorbChunk$1(job, hq, json, msg.start ?? 0, {
				positions: msg.positions,
				scales: msg.scales,
				colors: msg.colors,
				opacities: msg.opacities,
				cov: msg.cov
			});
			return;
		}
		if (msg.type === "done") {
			geometryDone = true;
			if (job.scene && msg.total) job.scene.count = Math.max(job.scene.count, msg.total);
			if (job.scene && job.labels) applyIds$1(job.scene, job.labels);
			job.progress = Math.max(job.progress, .98);
			job.label = "Preparing splats";
			if (job.scene) {
				bump$1(job.scene);
				if (job.scene.count >= 15e4) stamp("living-geometry");
			}
			publish$1(job);
			finish();
			return;
		}
		if (msg.type === "error") fail(new Error(msg.message || "Could not parse the living room."));
	};
	worker.onerror = () => fail(/* @__PURE__ */ new Error("The living-room parser stopped."));
	(async () => {
		try {
			const [splatRes, labelRes] = await Promise.all([fetch(files.splat), fetch(files.labels)]);
			if (!splatRes.ok) throw new Error(`Could not load ${files.splat} (${splatRes.status}).`);
			if (!labelRes.ok) throw new Error(`Could not load ${files.labels} (${labelRes.status}).`);
			const labelsTask = labelRes.arrayBuffer().then((buf) => {
				labels = new Uint8Array(buf);
				job.labels = labels;
				if (json && job.scene) attachTable$1(job.scene, json, hq);
				if (job.scene && applyIds$1(job.scene, labels)) {
					bump$1(job.scene);
					publish$1(job);
				}
				finish();
			});
			const total = Number(splatRes.headers.get("content-length") || 0) || (hq ? 2496e4 : 48e5);
			const report = (got) => {
				if (settled) return;
				job.bytes = got;
				job.byteTotal = total;
				recompute$1(job, "Downloading");
				for (const listener of job.listeners) listener.onProgress(job.progress, job.label);
			};
			const reader = splatRes.body?.getReader();
			const forward = (part) => {
				worker.postMessage({
					type: "bytes",
					bytes: part.buffer
				}, [part.buffer]);
			};
			if (!reader) {
				const bytes = new Uint8Array(await splatRes.arrayBuffer());
				report(bytes.byteLength);
				const n = Math.floor(bytes.byteLength / 32);
				absorbChunk$1(job, hq, json, 0, decodeSplat(bytes, 0, Math.min(2048, n)));
				forward(bytes.slice());
			} else {
				const parts = [];
				let got = 0;
				let previewed = false;
				report(0);
				for (;;) {
					if (settled) {
						await reader.cancel().catch(() => {});
						break;
					}
					const { done, value } = await reader.read();
					if (done) break;
					if (!value?.byteLength) continue;
					const copy = value.slice();
					parts.push(copy);
					got += copy.byteLength;
					report(got);
					if (!previewed && got >= 65536) {
						previewed = true;
						const prefix = parts.length === 1 ? parts[0] : concatBytes$1(parts, got);
						absorbChunk$1(job, hq, json, 0, decodeSplat(prefix, 0, 2048));
					}
				}
				if (!settled && !previewed && got >= 32) {
					const prefix = parts.length === 1 ? parts[0] : concatBytes$1(parts, got);
					const n = Math.floor(prefix.byteLength / 32);
					absorbChunk$1(job, hq, json, 0, decodeSplat(prefix, 0, Math.min(2048, n)));
				}
				if (!settled && got >= 32) forward(parts.length === 1 ? parts[0] : concatBytes$1(parts, got));
			}
			worker.postMessage({ type: "eof" });
			await labelsTask;
		} catch (error) {
			fail(error);
		}
	})();
	return job;
}
/** Start the splat and label download without waiting for React effects. */
function preloadLivingRoom(hq = false) {
	if (typeof window === "undefined") return;
	const key = hq ? "hq" : "app";
	if (cache$1.has(key)) return;
	ensureJob$1(hq);
}
function loadLivingRoomScene(hq, onProgress, onPartial) {
	const key = hq ? "hq" : "app";
	const cached = cache$1.get(key);
	if (cached) {
		onProgress(1, "Ready");
		onPartial?.(cached);
		return Promise.resolve(cached);
	}
	const job = ensureJob$1(hq);
	const listener = {
		onProgress,
		onPartial: (scene) => onPartial?.(scene)
	};
	job.listeners.add(listener);
	if (job.scene && job.scene.count > 0) onPartial?.(job.scene);
	onProgress(job.progress, job.label);
	return job.promise.finally(() => {
		job.listeners.delete(listener);
	});
}
/** File-backed scenes other than the living room. Living Room keeps its own loader. */
var SEMANTIC_FILES = {
	"lego-kitchen-semantic": {
		slug: "lego-kitchen",
		json: "lego-kitchen.labels.json",
		splat: "lego-kitchen_app.splat",
		labels: "lego-kitchen_app.labels.bin",
		count: 25e4,
		hqSplat: "lego-kitchen_hq.splat",
		hqLabels: "lego-kitchen_hq.labels.bin",
		hqCount: 78e4,
		name: "Lego Bulldozer Table (semantic)"
	},
	"kitchen-counter-semantic": {
		slug: "kitchen-counter",
		json: "kitchen-counter.labels.json",
		splat: "kitchen-counter_app.splat",
		labels: "kitchen-counter_app.labels.bin",
		count: 25e4,
		hqSplat: "kitchen-counter_hq.splat",
		hqLabels: "kitchen-counter_hq.labels.bin",
		hqCount: 78e4,
		name: "Kitchen Counter (semantic)"
	},
	"bonsai-room-semantic": {
		slug: "bonsai-room",
		json: "bonsai-room.labels.json",
		splat: "bonsai-room_app.splat",
		labels: "bonsai-room_app.labels.bin",
		count: 25e4,
		hqSplat: "bonsai-room_hq.splat",
		hqLabels: "bonsai-room_hq.labels.bin",
		hqCount: 78e4,
		name: "Bonsai Studio (semantic)"
	},
	"desk-semantic": {
		slug: "desk",
		json: "desk.labels.json",
		splat: "desk_app.splat",
		labels: "desk_app.labels.bin",
		count: 25e4,
		hqSplat: "desk_hq.splat",
		hqLabels: "desk_hq.labels.bin",
		hqCount: 353436,
		name: "My Desk"
	}
};
function isExtraSemantic(id) {
	return Object.prototype.hasOwnProperty.call(SEMANTIC_FILES, id);
}
function semanticHqReady(id) {
	return Boolean(SEMANTIC_FILES[id]?.hqSplat);
}
function semanticLabel(id) {
	return SEMANTIC_FILES[id]?.name ?? null;
}
/** Register a scene whose files are already blob: or http URLs. Same decode path as the examples. */
function registerSemanticScene(id, spec) {
	SEMANTIC_FILES[id] = spec;
}
function unregisterSemanticScene(id) {
	delete SEMANTIC_FILES[id];
	jobs.delete(id);
	jobs.delete(`${id}:hq`);
	cache.delete(id);
	cache.delete(`${id}:hq`);
}
function assetUrl(base, name) {
	if (/^(?:blob:|https?:)/i.test(name)) return name;
	return `${base}/${name}`;
}
var cache = /* @__PURE__ */ new Map();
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
function triplet(v, fallback) {
	return v && v.length === 3 ? [
		v[0],
		v[1],
		v[2]
	] : fallback;
}
function paintLatent(dst, label) {
	const rng = mulberry32(1e3 + label.id);
	const classes = label.basis.classes.filter((row) => CLASSES.includes(row[0]));
	const colorName = label.basis.color;
	writeLatent(dst, 0, classes, colorName && COLORS.includes(colorName) ? [[colorName, .9]] : [], label.basis.material && MATERIALS.includes(label.basis.material) ? [[label.basis.material, .6]] : [], rng);
}
var jobs = /* @__PURE__ */ new Map();
function bump(scene) {
	scene.revision = (scene.revision ?? 0) + 1;
}
/** Download fills the bar to 70%. Parsed splats fill it to 97%. Ready is 100%. */
function recompute(job, label) {
	if (job.progress >= 1) return;
	const bytes = job.byteTotal > 0 ? Math.min(1, job.bytes / job.byteTotal) : 0;
	const expected = job.scene ? job.scene.positions.length / 3 : 0;
	const splats = expected > 0 && job.scene ? Math.min(1, job.scene.count / expected) : 0;
	const blended = Math.max(bytes * .7, splats * .9);
	job.progress = Math.max(job.progress, Math.min(.97, blended));
	if (label && job.progress < .98) job.label = label;
}
function shellFor(id, spec, json, hq = false) {
	const total = hq ? spec.hqCount : spec.count;
	const positions = new Float32Array(total * 3);
	const scales = new Float32Array(total * 3);
	const colors = new Float32Array(total * 3);
	return {
		id: json?.id ?? id,
		name: json?.name ?? spec.name,
		blurb: json?.blurb ?? `Loading ${spec.name}…`,
		source: "example",
		hasLanguage: false,
		count: 0,
		revision: 1,
		positions,
		scales,
		colors,
		coupled: colors,
		opacities: new Float32Array(total),
		latents: /* @__PURE__ */ new Float32Array(0),
		instanceIds: new Uint16Array(total),
		detailT: new Float32Array(total),
		scanT: new Float32Array(total),
		lastSeen: new Float32Array(total),
		cov: new Float32Array(total * 6),
		instances: [],
		homeEye: json?.home.eye ?? [
			0,
			2,
			4
		],
		homeTarget: json?.home.target ?? [
			0,
			1,
			0
		],
		homeFov: json?.home.fovY ?? .8,
		chips: [],
		hq
	};
}
function applyMeta(scene, json) {
	scene.id = json.id;
	scene.name = json.name;
	scene.blurb = json.blurb;
	scene.homeEye = json.home.eye;
	scene.homeTarget = json.home.target;
	scene.homeFov = json.home.fovY;
	scene.preparedViews = json.views.filter((view) => view.cutY === void 0).map((view) => ({
		name: view.name,
		eye: view.eye,
		target: view.target,
		fovY: view.fovY
	}));
}
function attachTable(scene, json, hq = false) {
	if (scene.labelTable) return;
	const records = [];
	const lookup = /* @__PURE__ */ new Map();
	const addKey = (key, id) => {
		const k = key.toLowerCase();
		const list = lookup.get(k);
		if (list) list.push(id);
		else lookup.set(k, [id]);
	};
	const instances = [];
	const seg = new Float32Array(json.labels.length * 3);
	for (const label of json.labels) {
		const count = hq ? label.countHQ ?? label.countApp : label.countApp;
		const className = label.basis.classes[0]?.[0] ?? label.name;
		const centroid = triplet(label.centroid, [
			0,
			0,
			0
		]);
		const aabbMin = triplet(label.aabbMin, centroid);
		const aabbMax = triplet(label.aabbMax, centroid);
		const rec = {
			id: label.id,
			name: label.name,
			className,
			synonyms: label.synonyms.map((s) => s.toLowerCase()),
			count,
			centroid,
			aabbMin,
			aabbMax
		};
		records[label.id] = rec;
		addKey(label.name, label.id);
		for (const syn of rec.synonyms) addKey(syn, label.id);
		instances[label.id] = {
			id: label.id,
			label: label.name,
			className,
			centroid,
			aabbMin,
			aabbMax,
			count,
			colorName: label.basis.color || "gray",
			bleed: new Float32Array(LATENT_DIM)
		};
		seg[label.id * 3] = label.segColor[0] / 255;
		seg[label.id * 3 + 1] = label.segColor[1] / 255;
		seg[label.id * 3 + 2] = label.segColor[2] / 255;
	}
	scene.instances = instances;
	scene.segColors = seg;
	scene.labelTable = {
		labels: records,
		phraseGroups: json.phraseGroups,
		lookup
	};
	scene.chips = json.chips.filter((chip) => {
		const rec = records.find((row) => row && row.name === chip);
		return !rec || rec.count >= 50;
	});
}
function applyIds(scene, labels) {
	const n = Math.min(scene.count, labels.length);
	const from = scene.labeledCount ?? 0;
	if (n <= from) return false;
	const ids = scene.instanceIds;
	for (let i = from; i < n; i++) ids[i] = labels[i];
	scene.labeledCount = n;
	if (scene.labelTable && n >= scene.count && scene.count > 0) scene.hasLanguage = true;
	return true;
}
async function fillLatents(scene, json, labels) {
	if (labels.length < scene.count) throw new Error(`Label file has ${labels.length} bytes for ${scene.count} Gaussians.`);
	applyIds(scene, labels);
	let zmin = Infinity;
	let zmax = -Infinity;
	for (let i = 0; i < scene.count; i++) {
		const z = scene.positions[i * 3 + 2];
		if (z < zmin) zmin = z;
		if (z > zmax) zmax = z;
	}
	const zSpan = Math.max(1e-6, zmax - zmin);
	let maxId = 0;
	for (const label of json.labels) if (label.id > maxId) maxId = label.id;
	const table = new Float32Array((maxId + 1) * LATENT_DIM);
	for (const label of json.labels) {
		const template = new Float32Array(LATENT_DIM);
		paintLatent(template, label);
		table.set(template, label.id * LATENT_DIM);
	}
	if (scene.latents.length < scene.count * LATENT_DIM) scene.latents = new Float32Array(scene.count * LATENT_DIM);
	const latents = scene.latents;
	const ids = scene.instanceIds;
	const detail = scene.detailT;
	const scan = scene.scanT;
	const pos = scene.positions;
	const step = 5e4;
	let cursor = 0;
	while (cursor < scene.count) {
		const n = scene.count;
		const end = Math.min(n, cursor + step);
		const inv = 1 / Math.max(1, n);
		for (let i = cursor; i < end; i++) {
			const id = labels[i];
			ids[i] = id;
			detail[i] = i * inv;
			scan[i] = (pos[i * 3 + 2] - zmin) * (1 / zSpan);
			const o = i * LATENT_DIM;
			const s = id * LATENT_DIM;
			for (let k = 0; k < LATENT_DIM; k++) latents[o + k] = table[s + k];
		}
		cursor = end;
		if (cursor < scene.count) await new Promise((resolve) => setTimeout(resolve, 0));
	}
	scene.labeledCount = scene.count;
	scene.hasLanguage = true;
	bump(scene);
}
async function fillLanguage(scene, json, labels, hq = false) {
	attachTable(scene, json, hq);
	await fillLatents(scene, json, labels);
}
function concatBytes(parts, got) {
	const out = new Uint8Array(got);
	let offset = 0;
	for (const part of parts) {
		out.set(part, offset);
		offset += part.byteLength;
	}
	return out;
}
function absorbChunk(job, id, spec, json, start, decoded) {
	const count = decoded.opacities.length;
	if (!count) return;
	if (!job.scene) job.scene = shellFor(id, spec, json, job.hq);
	const scene = job.scene;
	scene.positions.set(decoded.positions, start * 3);
	scene.scales.set(decoded.scales, start * 3);
	scene.colors.set(decoded.colors, start * 3);
	scene.opacities.set(decoded.opacities, start);
	scene.cov.set(decoded.cov, start * 6);
	scene.count = Math.max(scene.count, start + count);
	if (job.labels) applyIds(scene, job.labels);
	bump(scene);
	recompute(job, job.byteTotal > 0 && job.bytes < job.byteTotal ? "Downloading" : "Drawing");
	publish(job);
}
function publish(job) {
	for (const listener of job.listeners) {
		listener.onProgress(job.progress, job.label);
		if (job.scene && job.scene.count > 0) listener.onPartial(job.scene);
	}
}
function ensureJob(id, hq = false) {
	const spec = SEMANTIC_FILES[id];
	if (!spec) throw new Error(`Unknown semantic scene ${id}.`);
	const key = hq ? `${id}:hq` : id;
	const existing = jobs.get(key);
	if (existing) return existing;
	const base = `/examples/${spec.slug}`;
	const splatName = hq ? spec.hqSplat : spec.splat;
	const labelName = hq ? spec.hqLabels : spec.labels;
	let settled = false;
	let resolveJob = () => {};
	let rejectJob = () => {};
	const job = {
		promise: new Promise((resolve, reject) => {
			resolveJob = resolve;
			rejectJob = reject;
		}),
		scene: null,
		progress: 0,
		bytes: 0,
		byteTotal: 0,
		label: "Fetching scene",
		listeners: /* @__PURE__ */ new Set(),
		labels: null,
		hq
	};
	jobs.set(key, job);
	const jsonPromise = fetch(assetUrl(base, spec.json)).then((res) => {
		if (!res.ok) throw new Error(`Could not load ${spec.json}.`);
		return res.json();
	});
	const worker = new Worker(new URL("./living.worker.ts", import.meta.url), { type: "module" });
	let labels = null;
	let json = null;
	let geometryDone = false;
	const fail = (error) => {
		if (settled) return;
		settled = true;
		worker.terminate();
		jobs.delete(key);
		rejectJob(error instanceof Error ? error : /* @__PURE__ */ new Error(`Could not load ${spec.name}.`));
	};
	const finish = async () => {
		if (!geometryDone || !labels || !json || !job.scene || settled) return;
		try {
			applyMeta(job.scene, json);
			job.progress = Math.max(job.progress, .99);
			job.label = "Indexing labels";
			publish(job);
			await fillLanguage(job.scene, json, labels, hq);
			if (settled) return;
			job.progress = 1;
			job.label = "Ready";
			publish(job);
			settled = true;
			worker.terminate();
			cache.set(key, job.scene);
			resolveJob(job.scene);
		} catch (error) {
			fail(error);
		}
	};
	jsonPromise.then((value) => {
		json = value;
		if (!job.scene) job.scene = shellFor(id, spec, value, hq);
		applyMeta(job.scene, value);
		attachTable(job.scene, value, hq);
		if (job.labels && applyIds(job.scene, job.labels)) bump(job.scene);
		if (job.scene.count > 0) publish(job);
		finish();
	}).catch(fail);
	worker.onmessage = (event) => {
		const msg = event.data;
		if (msg.type === "chunk" && msg.positions && msg.scales && msg.colors && msg.opacities && msg.cov) {
			absorbChunk(job, id, spec, json, msg.start ?? 0, {
				positions: msg.positions,
				scales: msg.scales,
				colors: msg.colors,
				opacities: msg.opacities,
				cov: msg.cov
			});
			return;
		}
		if (msg.type === "done") {
			geometryDone = true;
			if (job.scene && msg.total) job.scene.count = Math.max(job.scene.count, msg.total);
			if (job.scene && job.labels) applyIds(job.scene, job.labels);
			job.progress = Math.max(job.progress, .98);
			job.label = "Preparing splats";
			if (job.scene) bump(job.scene);
			publish(job);
			finish();
			return;
		}
		if (msg.type === "error") fail(new Error(msg.message || `Could not parse ${spec.name}.`));
	};
	worker.onerror = () => fail(/* @__PURE__ */ new Error(`The ${spec.name} parser stopped.`));
	(async () => {
		try {
			const [splatRes, labelRes] = await Promise.all([fetch(assetUrl(base, splatName)), fetch(assetUrl(base, labelName))]);
			if (!splatRes.ok) throw new Error(`Could not load ${splatName} (${splatRes.status}).`);
			if (!labelRes.ok) throw new Error(`Could not load ${labelName} (${labelRes.status}).`);
			const labelsTask = labelRes.arrayBuffer().then((buf) => {
				labels = new Uint8Array(buf);
				job.labels = labels;
				if (json && job.scene) attachTable(job.scene, json, hq);
				if (job.scene && applyIds(job.scene, labels)) {
					bump(job.scene);
					publish(job);
				}
				finish();
			});
			const total = Number(splatRes.headers.get("content-length") || 0) || (hq ? spec.hqCount : spec.count) * 32;
			const report = (got) => {
				if (settled) return;
				job.bytes = got;
				job.byteTotal = total;
				recompute(job, "Downloading");
				for (const listener of job.listeners) listener.onProgress(job.progress, job.label);
			};
			const reader = splatRes.body?.getReader();
			const forward = (part) => {
				worker.postMessage({
					type: "bytes",
					bytes: part.buffer
				}, [part.buffer]);
			};
			if (!reader) {
				const bytes = new Uint8Array(await splatRes.arrayBuffer());
				report(bytes.byteLength);
				const n = Math.floor(bytes.byteLength / 32);
				absorbChunk(job, id, spec, json, 0, decodeSplat(bytes, 0, Math.min(2048, n)));
				forward(bytes.slice());
			} else {
				const parts = [];
				let got = 0;
				let previewed = false;
				report(0);
				for (;;) {
					if (settled) {
						await reader.cancel().catch(() => {});
						break;
					}
					const { done, value } = await reader.read();
					if (done) break;
					if (!value?.byteLength) continue;
					const copy = value.slice();
					parts.push(copy);
					got += copy.byteLength;
					report(got);
					if (!previewed && got >= 65536) {
						previewed = true;
						const prefix = parts.length === 1 ? parts[0] : concatBytes(parts, got);
						absorbChunk(job, id, spec, json, 0, decodeSplat(prefix, 0, 2048));
					}
				}
				if (!settled && !previewed && got >= 32) {
					const prefix = parts.length === 1 ? parts[0] : concatBytes(parts, got);
					const n = Math.floor(prefix.byteLength / 32);
					absorbChunk(job, id, spec, json, 0, decodeSplat(prefix, 0, Math.min(2048, n)));
				}
				if (!settled && got >= 32) forward(parts.length === 1 ? parts[0] : concatBytes(parts, got));
			}
			worker.postMessage({ type: "eof" });
			await labelsTask;
		} catch (error) {
			fail(error);
		}
	})();
	return job;
}
function preloadSemantic(id) {
	if (typeof window === "undefined" || !isExtraSemantic(id)) return;
	if (cache.has(id)) return;
	ensureJob(id);
}
function loadSemanticScene(id, onProgress, onPartial, hq = false) {
	const key = hq ? `${id}:hq` : id;
	const cached = cache.get(key);
	if (cached) {
		onProgress(1, "Ready");
		onPartial?.(cached);
		return Promise.resolve(cached);
	}
	const job = ensureJob(id, hq);
	const listener = {
		onProgress,
		onPartial: (scene) => onPartial?.(scene)
	};
	job.listeners.add(listener);
	if (job.scene && job.scene.count > 0) onPartial?.(job.scene);
	onProgress(job.progress, job.label);
	return job.promise.finally(() => {
		job.listeners.delete(listener);
	});
}
//#endregion
export { resolveExampleId as C, topLabels as D, semanticLabel as E, unregisterSemanticScene as O, rememberExample as S, semanticHqReady as T, preloadLivingRoom as _, LATENT_DIM as a, registerSemanticScene as b, classMargin as c, exampleFromAppUrl as d, exampleSlug as f, parseQuery as g, loadSemanticScene as h, EXAMPLES as i, writeLatent as k, decodeLatent as l, loadLivingRoomScene as m, COLORS as n, SEMANTIC_FILES as o, isExtraSemantic as p, CONFIG as r, channelFraction as s, CLASSES as t, emptyLanguageScene as u, preloadSemantic as v, saveWorkerSettings as w, relevancyOf as x, readWorkerSettings as y };
