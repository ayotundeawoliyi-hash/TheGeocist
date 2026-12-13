// The steamboat short's OUTDOOR WORLD round the river (replaces river.ts banks()): a gold-rush river reach in the
// cartoon-shorts kit's painted look. World metres, y up, the kit sea is the water at y = 0 (river.ts mountRiver).
// The boats race up the river towards +z (upstream) along x ≈ 0 (the Little Wren) and x ≈ +16 (the rival).
//   - the river: a straight race reach z -430 .. 470 with the LEFT (west) waterline at x = -34 and the RIGHT (east) at
//     x = +40; downstream (-z) it bends to +x round a painted-stone bluff with strata bands on its outer (west) bank and
//     a sandbar on the inner bank; upstream (+z) it bends to -x under wooded hills. shoreAt(z), groundY(x, z).
//   - banks: a painted heightfield (sand beach with a lap line, a red-earth cut bank, grass that turns to golden
//     California hills in layers), reeds with cattails, rocks, driftwood, a sand spit; cottonwoods, drooping willows,
//     valley oaks, pines, poplars and bushes (instanced, faceted, in chunks so they cull).
//   - COPPER LANDING (west bank, z 180 .. 330, facing the river and the sun): a wharf on pilings with bollards, a
//     derrick, cotton bales, crates and barrels, a rowboat at the ladder and the COPPER LANDING board; the FREIGHT &
//     GOLD shed; Front Street with false-front stores (GENERAL STORE, ASSAY OFFICE, RIVER HOTEL ...), boardwalks,
//     hitching rails, lamp posts, a parked freight wagon, telegraph poles with sagging wires; a white church with a
//     steeple on the rise behind; and THE GOLDEN FLEECE BANK: stone, four columns, a pediment with a golden fleece,
//     the name in gold letters on the frieze, heavy oak doors, an iron balcony.
//   - downstream on the east bank: a farm (red barn, white farmhouse, worm rail fences, a cornfield, a windmill,
//     haystacks, poplars); a woodyard landing with ranks of split cordwood across from the race start; a moored
//     flatboat; channel daymarks on posts; herons in the shallows and V-shaped birds in the sky.
// No rows of dots, holes or rivets anywhere (the user's rule): bands, planks, seams and lines carry the detail.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { box, cyl, mesh, rng, canvasTex } from "../barings/real";
import { K, wood } from "./kitpaint";
import { flatPaint, paintedMetal, paintedStone } from "./kit/painted_wood";
import { inkOutline } from "./kit/ink";
import { Ropes, ropeMat } from "./kit/rope";
import { img, lathe, decal } from "./items";
import type { Foam } from "./kit/sea";

type V3 = [number, number, number];
type O3 = THREE.Object3D;
const TAU = Math.PI * 2;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
const smooth = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// =====================================================================================================================
// noise
// =====================================================================================================================
const hash = (i: number, j: number, s: number) => { let h = Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263) ^ Math.imul((s | 0) + 1, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const vnoise = (x: number, z: number, s: number) => { const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  return lerp(lerp(hash(i, j, s), hash(i + 1, j, s), u), lerp(hash(i, j + 1, s), hash(i + 1, j + 1, s), u), v); };
const fbm = (x: number, z: number, oct = 4, s = 0) => { let a = 0.5, f = 1, t = 0, n = 0; for (let k = 0; k < oct; k++) { t += a * vnoise(x * f, z * f, s + k * 17); n += a; a *= 0.5; f *= 2.03; } return t / n; };

// =====================================================================================================================
// the river's shape
// =====================================================================================================================
/** plateau height of the banks above the water (m) */
export const PL = 1.6;
/** the race reach: straight between z0 and z1 with these waterlines */
export const RIVER = { left: -34, right: 40, z0: -400, z1: 470 };
const CEN = (RIVER.left + RIVER.right) / 2, HALF = (RIVER.right - RIVER.left) / 2, BLUFF_H = 22;
/** x of the river's centre line at z (bends to +x downstream, to -x upstream) */
export const riverCentre = (z: number) => {
  if (z < RIVER.z0) { const s = RIVER.z0 - z, m = Math.min(s, 300); return CEN + (m * m) / 520 + Math.max(0, s - 300) * (600 / 520); }
  if (z > RIVER.z1) { const s = z - RIVER.z1, m = Math.min(s, 320); return CEN - (m * m) / 620 - Math.max(0, s - 320) * (640 / 620); }
  return CEN;
};
const halfW = (z: number) => HALF + 9 * smooth(470, 720, Math.abs(z - 20));
const outside = (z: number) => Math.max(RIVER.z0 - z, z - RIVER.z1, 0);
const spitK = (s: number, z: number) => (s > 0 ? Math.exp(-(((z + 95) / 24) ** 2)) : 0);
const barK = (s: number, z: number) => (s > 0 ? smooth(-660, -580, z) * (1 - smooth(-480, -420, z)) : 0);
const wob = (z: number, s: number) => (fbm(z / 45, s * 7.3 + 3, 3, 5) - 0.5) * 2 * (0.1 + 2.4 * smooth(0, 140, outside(z)));
/** the two waterlines [west, east] at z */
export const shoreAt = (z: number): [number, number] => { const c = riverCentre(z), w = halfW(z);
  return [c - w + wob(z, -1), c + w + wob(z, 1) - 6.5 * spitK(1, z) - 16 * barK(1, z)]; };

const townK = (s: number, d: number, z: number) => (s < 0 ? smooth(150, 192, z) * (1 - smooth(388, 430, z)) * (1 - smooth(125, 190, d)) : 0);
const farmK = (s: number, d: number, z: number) => (s > 0 ? smooth(-410, -360, z) * (1 - smooth(-140, -100, z)) * (1 - smooth(175, 240, d)) : 0);
const bluffK = (s: number, z: number) => (s < 0 ? 1 - smooth(-540, -445, z) : 0);
const beachW = (s: number, z: number) => 2.6 + 8 * spitK(s, z) + 15 * barK(s, z);

/** landmark hills [x, z, radius, height]: a pine hill closing the view upstream, a golden hill behind the town, hills
 *  behind the bluff and the farm, one across from the town */
const HILLS: [number, number, number, number][] = [[30, 780, 150, 85], [-120, 700, 120, 45], [-240, 330, 120, 48], [70, -840, 170, 70], [250, -270, 130, 52], [200, 250, 110, 38], [-200, -160, 120, 34]];
/** height of the land on side s (-1 west, +1 east) at d metres from the waterline (d < 0 under water) */
function landH(s: number, d: number, x: number, z: number) {
  if (d <= 0) return Math.max(-3.2, d * 0.42);
  const sp = Math.max(spitK(s, z), barK(s, z)), beach = beachW(s, z), top = (0.74 - 0.12 * sp) * (0.86 + 0.3 * fbm(z / 30, s * 3, 2, 91)), lip = 0.9 + 1.3 * fbm(z / 22, s * 5, 2, 93);
  // the sand climbs clear of the swell (~0.4 m) within the first 1.6 m, then rises gently to the top of the beach
  const t0 = Math.min(0.46, top * 0.8);
  let y = d < beach ? t0 * smooth(0, 1, d / 1.6) + (top - t0) * Math.pow(d / beach, 1.25) : lerp(top, PL, smooth(0, 1, (d - beach) / lip));
  const e = d - beach - lip;
  if (e > 0) {
    y += (fbm(x / 70, z / 70, 3, 2) - 0.42) * 3.4 * smooth(4, 90, e);
    y += fbm(x / 150, z / 150, 3, 4) * 30 * smooth(45, 230, e);
    y += Math.pow(fbm(x / 300, z / 300, 4, 3), 1.6) * 230 * smooth(200, 620, e);
    let hb = 0; for (const [hx, hz, hr, hh] of HILLS) hb += hh * Math.exp(-((x - hx) ** 2 + (z - hz) ** 2) / (hr * hr)); y += hb * smooth(8, 70, e);
    const tk = townK(s, d, z); if (tk > 0) y = lerp(y, PL + Math.max(0, d - 52) * 0.07, tk);
    const fk = farmK(s, d, z); if (fk > 0) y = lerp(y, PL + 0.3 + Math.max(0, d - 10) * 0.014 + (fbm(x / 60, z / 60, 2, 9) - 0.5) * 0.9, fk);
  }
  const bk = bluffK(s, z); if (bk > 0) y += BLUFF_H * bk * smooth(9, 12, d);
  return y;
}
/** ground height at any (x, z) (below 0 in the river) */
export const groundY = (x: number, z: number) => { const [l, r] = shoreAt(z); return x < (l + r) / 2 ? landH(-1, l - x, x, z) : landH(1, x - r, x, z); };

/** foam lines along the race reach's waterlines and round the moored flatboat (add them to sea.foam) */
export const WORLD_FOAM: Foam[] = [
  { a: [RIVER.left, RIVER.z0], b: [RIVER.left, RIVER.z1], r: 0.15 },
  { a: [RIVER.right, RIVER.z0], b: [RIVER.right, -128], r: 0.15 }, { a: [RIVER.right, -62], b: [RIVER.right, RIVER.z1], r: 0.15 },
  { a: [37.6, -158.5], b: [37.6, -145.5], r: 2.35 },
];

// =====================================================================================================================
// paint
// =====================================================================================================================
const memo = new Map<string, unknown>();
const once = <T>(k: string, f: () => T): T => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k) as T; };
const col = (h: string) => new THREE.Color(h);
const flat = (c: string, r = 0.8) => once("f" + c + r, () => flatPaint(c, r));
const facet = (c = "#ffffff", r = 0.9) => once("fac" + c + r, () => new THREE.MeshStandardMaterial({ color: c, vertexColors: true, flatShading: true, roughness: r }));
const clap = (base: string, seed = 9) => wood({ base, metres: 1.5, width: 0.17, len: 0, nails: false, grain: 0.15, edge: 0.13, seed });
const boards = (base: string, seed = 3) => wood({ base, metres: 1.6, width: 0.3, len: 0, nails: false, grain: 0.6, edge: 0.12, vertical: true, seed });
const shingle = (base: string) => wood({ base, metres: 1.2, width: 0.2, len: 0.42, nails: false, grain: 0.25, edge: 0.16, seamWidth: 0.02, knots: 0, seed: 17 });
const planks = (base = "#bf9563") => wood({ base, metres: 2.4, width: 0.26, len: 3.2, nails: false, grain: 0.8, edge: 0.15, knots: 1, seed: 23 });
const stone = (base: string, seed = 12, metres = 5) => once("st" + base + seed, () => paintedStone({ base, metres, cracks: 5, seed }));
const iron = () => once("ironW", () => paintedMetal("#2c323c", { rough: 0.5, metal: 0.15 }));

/** box-projected (xz) canvas material that multiplies the vertex colours: one texture for all the land */
function xzMat(key: string, metres: number, draw: (g: CanvasRenderingContext2D, W: number) => void, vc = true) {
  return once(key, () => {
    const W = 1024, t = canvasTex(W, W, (g) => draw(g, W)); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    const m = new THREE.MeshStandardMaterial({ map: t, vertexColors: vc, roughness: 0.95 }), U = { uScale: { value: 1 / metres } };
    m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U);
      sh.vertexShader = "uniform float uScale;\n" + sh.vertexShader.replace("#include <uv_vertex>", "#include <uv_vertex>\n vMapUv = (modelMatrix * vec4(position, 1.0)).xz * uScale;"); };
    m.customProgramCacheKey = () => "xz" + key;
    return m;
  });
}
const wrapDraw = (W: number, x: number, y: number, f: (x: number, y: number) => void) => { for (const dx of [0, -W, W]) for (const dy of [0, -W, W]) f(x + dx, y + dy); };
/** the land: a white painted ground (soft lighter and darker patches, tufts of short blade strokes); the vertex
 *  colours give it grass, sand, earth or golden hill */
const landMat = () => xzMat("land", 7, (g, W) => {
  const R = rng(77); g.fillStyle = "#ffffff"; g.fillRect(0, 0, W, W);
  for (let i = 0; i < 30; i++) { const x = R() * W, y = R() * W, rx = 60 + R() * 150, ry = 40 + R() * 90, a = R() * 3, k = R() < 0.5 ? 0.9 : 1;
    wrapDraw(W, x, y, (X, Y) => { g.fillStyle = k < 1 ? "rgba(200,205,190,0.35)" : "rgba(255,255,240,0.5)"; g.beginPath(); g.ellipse(X, Y, rx, ry, a, 0, TAU); g.fill(); }); }
  g.lineCap = "round";
  for (let t = 0; t < 520; t++) { const x = R() * W, y = R() * W, n = 3 + Math.floor(R() * 3), dk = R() < 0.72;
    for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.35 + (R() - 0.5) * 0.2, L = 9 + R() * 10;
      wrapDraw(W, x, y, (X, Y) => { g.strokeStyle = dk ? "rgba(120,130,105,0.42)" : "rgba(255,255,235,0.55)"; g.lineWidth = 3; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(a) * L, Y + Math.sin(a) * L); g.stroke(); }); } }
});
/** packed dirt for the street, the levee and the road: tan with long wheel ruts along z and soft patches */
const dirtMat = () => xzMat("dirt", 9, (g, W) => {
  const R = rng(5); g.fillStyle = "#d3ab72"; g.fillRect(0, 0, W, W);
  for (let i = 0; i < 26; i++) { const x = R() * W, y = R() * W, rx = 50 + R() * 140, ry = 30 + R() * 80; wrapDraw(W, x, y, (X, Y) => { g.fillStyle = R() < 0.5 ? "rgba(160,112,62,0.22)" : "rgba(238,206,150,0.3)"; g.beginPath(); g.ellipse(X, Y, rx, ry, R() * 3, 0, TAU); g.fill(); }); }
  for (const x0 of [0.18, 0.31, 0.62, 0.77]) { g.strokeStyle = "rgba(128,86,48,0.42)"; g.lineWidth = 9; g.beginPath(); for (let y = 0; y <= W; y += 16) { const x = x0 * W + 6 * Math.sin(y / 90 + x0 * 9); if (y) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke();
    g.strokeStyle = "rgba(250,226,180,0.4)"; g.lineWidth = 4; g.beginPath(); for (let y = 0; y <= W; y += 16) { const x = x0 * W + 9 + 6 * Math.sin(y / 90 + x0 * 9); if (y) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); }
}, false);

// =====================================================================================================================
// geometry helpers
// =====================================================================================================================
type Part = { g: THREE.BufferGeometry; m?: THREE.Matrix4; c?: string | THREE.Color };
/** merges parts (each with a transform and a flat vertex colour) into one non-indexed geometry with a colour attribute */
function mergeParts(parts: Part[]) {
  const gs = parts.map((p) => { const g = p.g.index ? p.g.toNonIndexed() : p.g.clone();
    for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal") g.deleteAttribute(k);
    if (p.m) g.applyMatrix4(p.m); g.computeVertexNormals();
    const n = g.attributes.position.count, a = new Float32Array(n * 3), c = p.c instanceof THREE.Color ? p.c : col((p.c as string) ?? "#ffffff");
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute("color", new THREE.BufferAttribute(a, 3)); return g; });
  return mergeGeometries(gs)!;
}
const M4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
/** a faceted lump: an icosahedron with its corners pushed in and out */
function lump(r: number, detail: number, seed: number, amt = 0.14) {
  const g = new THREE.IcosahedronGeometry(r, detail), p = g.attributes.position, R = rng(seed), map = new Map<string, number>();
  for (let i = 0; i < p.count; i++) { const k = `${Math.round(p.getX(i) * 1e3)},${Math.round(p.getY(i) * 1e3)},${Math.round(p.getZ(i) * 1e3)}`; let d = map.get(k); if (d === undefined) { d = 1 + (R() - 0.5) * 2 * amt; map.set(k, d); }
    p.setXYZ(i, p.getX(i) * d, p.getY(i) * d, p.getZ(i) * d); }
  return g;
}
/** darker below, lighter and warmer on top (painted light on a canopy) */
function shadeY(g: THREE.BufferGeometry, lo = 0.7, hi = 1.12) {
  g.computeBoundingBox(); const b = g.boundingBox!, p = g.attributes.position, c = g.attributes.color as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const t = (p.getY(i) - b.min.y) / Math.max(1e-3, b.max.y - b.min.y), k = lo + (hi - lo) * t;
    c.setXYZ(i, c.getX(i) * k * (1.03 + 0.06 * t), c.getY(i) * k, c.getZ(i) * k * (1.1 - 0.22 * t)); }
  return g;
}
/** a jagged cone tier (pines): every other corner of the hem hangs lower */
function tier(r: number, h: number, seg = 8, jag = 0.2) {
  const g = new THREE.ConeGeometry(r, h, seg, 1, false), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { if (Math.abs(p.getY(i) + h / 2) > 1e-4) continue; const x = p.getX(i), z = p.getZ(i), rr = Math.hypot(x, z); if (rr < 1e-3) continue;
    const k = Math.round(((Math.atan2(z, x) + TAU) % TAU) / (TAU / seg)) % 2; if (k) { p.setY(i, p.getY(i) - h * jag); p.setX(i, x * 1.08); p.setZ(i, z * 1.08); } }
  return g;
}
/** a box with its bottom at y, rotated about its centre */
function bx(p: O3, w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) {
  const o = mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y + h / 2, z); o.rotation.set(rx, ry, rz); p.add(o); return o;
}
/** a beam between two points (square section s) */
function beam(p: O3, a: V3, b: V3, s: number, m: THREE.Material) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B), o = mesh(new THREE.BoxGeometry(s, L, s), m);
  o.position.copy(A).add(B).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); p.add(o); return o;
}
/** a round pole between two points */
function pole(p: O3, a: V3, b: V3, r: number, m: THREE.Material, seg = 7) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B), o = mesh(new THREE.CylinderGeometry(r, r, L, seg), m);
  o.position.copy(A).add(B).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); p.add(o); return o;
}
/** a triangle (gable) in the z-y plane at x, base w centred on z, apex rise above y, thickness t */
function gable(p: O3, w: number, rise: number, t: number, m: THREE.Material, x: number, y: number, z: number) {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, rise); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }); g.translate(0, 0, -t / 2); g.rotateY(Math.PI / 2);
  const o = mesh(g, m); o.position.set(x, y, z); p.add(o); return o;
}
/** gable roof with its ridge along x from x0 to x1, span w across z centred on zc, eaves at y, ridge rise; ends closed */
function roof(p: O3, x0: number, x1: number, zc: number, w: number, y: number, rise: number, m: THREE.Material, wall?: THREE.Material, over = 0.4) {
  const half = w / 2 + over, ang = Math.atan2(rise, w / 2), sl = half / Math.cos(ang), L = Math.abs(x1 - x0) + over * 2, xc = (x0 + x1) / 2;
  for (const s of [-1, 1]) { const o = mesh(new THREE.BoxGeometry(L, 0.16, sl), m); o.position.set(xc, y + rise / 2 - (over * Math.tan(ang)) / 2 + 0.08, zc + (s * (w / 2 + over)) / 2); o.rotation.x = s * ang; p.add(o); }
  bx(p, L, 0.12, 0.26, m, xc, y + rise + 0.02, zc);
  const dir = Math.sign(x1 - x0) || 1;
  if (wall) { gable(p, w, rise, 0.14, wall, x0 + dir * 0.07, y, zc); gable(p, w, rise, 0.14, wall, x1 - dir * 0.07, y, zc); }
}
/** the same with the ridge along z (from z0 to z1), span w across x centred on xc */
function roofZ(p: O3, z0: number, z1: number, xc: number, w: number, y: number, rise: number, m: THREE.Material, wall?: THREE.Material, over = 0.4) {
  const R = new THREE.Group(); R.position.set(xc, 0, 0); R.rotation.y = Math.PI / 2; p.add(R); roof(R, -z0, -z1, 0, w, y, rise, m, wall, over);
}
/** a canvas sign: coloured board with a dark border and cream letters with a shadow (like the sign_*.png set) */
function signTex(lines: string[], o: { bg?: string; fg?: string; edge?: string; w?: number; h?: number; font?: string } = {}) {
  const W = o.w ?? 1600, H = o.h ?? 360;
  return canvasTex(W, H, (g) => {
    g.fillStyle = o.edge ?? "#3a2418"; g.fillRect(0, 0, W, H); g.fillStyle = o.bg ?? "#7a2e22"; g.fillRect(22, 22, W - 44, H - 44);
    g.strokeStyle = "rgba(255,240,210,0.25)"; g.lineWidth = 6; g.strokeRect(40, 40, W - 80, H - 80);
    const n = lines.length, fs = Math.min((H - 90) / n * 0.86, 230); g.textAlign = "center"; g.textBaseline = "middle";
    lines.forEach((t, i) => { const y = H / 2 + (i - (n - 1) / 2) * fs * 1.08; let f = fs; g.font = `bold ${f}px ${o.font ?? '"Liberation Serif", "DejaVu Serif", Georgia, serif'}`;
      while (g.measureText(t).width > W - 150 && f > 20) { f -= 6; g.font = `bold ${f}px ${o.font ?? '"Liberation Serif", "DejaVu Serif", Georgia, serif'}`; }
      g.fillStyle = "rgba(30,15,8,0.55)"; g.fillText(t, W / 2 + 7, y + 8); g.fillStyle = o.fg ?? "#f6e7bf"; g.fillText(t, W / 2, y); });
  });
}
/** a sign board (box) with a texture on its +x face, centred at (x, y, z) facing +x */
function signBoard(p: O3, t: THREE.Texture, w: number, h: number, x: number, y: number, z: number, frame = "#3a2418") {
  bx(p, 0.1, h + 0.16, w + 0.16, flat(frame), x - 0.05, y - h / 2 - 0.08, z);
  decal(p, t, w, h, x + 0.012, y, z, Math.PI / 2);
}

/** a dirt track laid on the ground along a polyline (half-width hw) */
function ribbon(pl: [number, number][], hw: number) {
  const pts: THREE.Vector2[] = []; for (let i = 0; i < pl.length - 1; i++) { const a = pl[i], b = pl[i + 1], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2); for (let k = 0; k < n; k++) pts.push(new THREE.Vector2(lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n))); }
  pts.push(new THREE.Vector2(...pl[pl.length - 1]));
  const pos: number[] = [], idx: number[] = [];
  pts.forEach((p, i) => { const q = pts[Math.min(pts.length - 1, i + 1)], o = pts[Math.max(0, i - 1)], dx = q.x - o.x, dz = q.y - o.y, L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L;
    for (const s of [-1, 0, 1]) { const x = p.x + nx * hw * s, z = p.y + nz * hw * s; pos.push(x, groundY(x, z) + 0.06, z); }
    if (i) { const a = (i - 1) * 3, b = i * 3; idx.push(a, b, a + 1, a + 1, b, b + 1, a + 1, b + 1, a + 2, a + 2, b + 1, b + 2); } });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  if (g.attributes.normal.getY(1) < 0) { const ix = g.index!.array as Uint32Array | Uint16Array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } g.computeVertexNormals(); }
  g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  const m = new THREE.Mesh(g, dirtMat()); m.receiveShadow = true; m.userData.noInk = true; m.userData.noBake = true; return m;
}

// =====================================================================================================================
// the land
// =====================================================================================================================
const D_COLS = [-12, -6, -3, -1.4, -0.5, 0, 0.35, 0.7, 1.1, 1.6, 2.1, 2.6, 3.0, 3.4, 3.8, 4.3, 5, 6, 7.5, 9.5, 11, 12.5, 14.5, 17.5, 21.5, 26.5, 33, 41, 51, 63, 78, 96, 118, 145, 178, 218, 266, 324, 394, 478, 580, 700, 840, 1000, 1200, 1450];
function zRows() { const out: number[] = []; let z = -1500; while (z < 1500) { out.push(z); z += z > -700 && z < 580 ? 2.5 : z > -1000 && z < 920 ? 6 : 20; } out.push(1500); return out; }
const C = {
  deep: col("#5a4632"), wet: col("#8e6c46"), lap: col("#efe2c2"), sand: col("#e3bd80"), sand2: col("#d6a86a"), earth: col("#a8603a"), earth2: col("#8a4b2e"),
  grass: col("#5fae43"), grassL: col("#8ac653"), grassD: col("#438f36"), gold: col("#dcb24e"), gold2: col("#e7c869"), olive: col("#9aa645"), forest: col("#3d7c45"), ridge: col("#5f8a70"),
};
const tmpC = new THREE.Color(), tmpC2 = new THREE.Color();
function landCol(s: number, d: number, y: number, x: number, z: number, out: THREE.Color) {
  const beach = beachW(s, z), sp = Math.max(spitK(s, z), barK(s, z));
  if (y < -0.18) return out.copy(C.deep).lerp(C.wet, smooth(-1.2, -0.18, y));
  if (d < beach) {
    out.copy(C.wet).lerp(C.sand, smooth(0.05, 0.3 - 0.12 * sp, y));
    out.lerp(C.lap, 0.85 * Math.exp(-(((y - 0.14 + 0.05 * sp) / 0.045) ** 2)));
    return out.lerp(C.sand2, 0.5 * fbm(x / 9, z / 9, 2, 31));
  }
  const e = d - beach - (0.9 + 1.3 * fbm(z / 22, s * 5, 2, 93));
  if (e < 0.4 && bluffK(s, z) < 0.5) return out.copy(C.earth).lerp(C.earth2, fbm(x / 5, z / 5, 2, 7));
  // grass: lush by the water, golden on the hills, olive and forest patches, blue-green on the high ridges
  const p = fbm(x / 38, z / 38, 3, 11), hill = smooth(30, 320, e) * (0.45 + 0.9 * fbm(x / 210, z / 210, 3, 13));
  out.copy(C.grass).lerp(p > 0.5 ? C.grassL : C.grassD, Math.abs(p - 0.5) * 1.6);
  tmpC.copy(C.gold).lerp(C.gold2, fbm(x / 60, z / 60, 2, 19)).lerp(C.olive, smooth(0.55, 0.75, fbm(x / 90, z / 90, 3, 23)) * 0.7);
  out.lerp(tmpC, smooth(0.35, 0.75, hill));
  tmpC2.copy(C.forest).lerp(C.ridge, smooth(60, 200, y));
  out.lerp(tmpC2, smooth(70, 170, y) * 0.85);
  return out;
}
function terrain() {
  const zs = zRows(), G = new THREE.Group(), mat = landMat(), c = new THREE.Color(), nc = D_COLS.length, e = 0.6;
  for (const s of [-1, 1]) for (let c0 = 0; c0 < zs.length - 1; c0 += 48) {
    const rows = zs.slice(c0, Math.min(zs.length, c0 + 49)), nr = rows.length, pos = new Float32Array(nr * nc * 3), nor = new Float32Array(nr * nc * 3), cl = new Float32Array(nr * nc * 3), idx: number[] = [];
    rows.forEach((z, i) => { const w0 = shoreAt(z)[s < 0 ? 0 : 1];
      D_COLS.forEach((d, j) => { const x = w0 + s * d, y = landH(s, d, x, z), k = (i * nc + j) * 3;
        pos[k] = x; pos[k + 1] = y; pos[k + 2] = z;
        const hx = groundY(x + e, z) - groundY(x - e, z), hz = groundY(x, z + e) - groundY(x, z - e), n = new THREE.Vector3(-hx, 2 * e, -hz).normalize();
        nor[k] = n.x; nor[k + 1] = n.y; nor[k + 2] = n.z; landCol(s, d, y, x, z, c); cl[k] = c.r; cl[k + 1] = c.g; cl[k + 2] = c.b; }); });
    for (let i = 0; i < nr - 1; i++) for (let j = 0; j < nc - 1; j++) { const a = i * nc + j, b = a + nc, cc = a + 1, dd = b + 1; if (s > 0) idx.push(a, b, cc, cc, b, dd); else idx.push(a, cc, b, cc, dd, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); g.setAttribute("color", new THREE.BufferAttribute(cl, 3)); g.setIndex(idx);
    g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(nr * nc * 2), 2));
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.castShadow = false; m.userData.noInk = true; G.add(m);
  }
  return G;
}

/** the painted-stone bluff round the downstream bend: stacked strata slabs (ochre, rust, cream, brown), each set back
 *  a little from the one below with a ledge, the top one capped with grass */
function bluff() {
  const G = new THREE.Group(), cols = ["#b77a4a", "#d9a35e", "#c4673f", "#e6cf9c", "#b5714a", "#d88f52", "#e2bd84"], n = cols.length, lh = BLUFF_H / n;
  const grass = flat("#5fae43", 0.95);
  for (let k = 0; k < n; k++) {
    const zEnd = -445 - k * 14, pts: THREE.Vector2[] = [], back: THREE.Vector2[] = [], R = rng(31 + k);
    for (let z = -1300; z <= zEnd; z += 6) { const l = shoreAt(z)[0], j = (vnoise(z / 6, k * 3.1, 44) - 0.5) * 1.8 + (fbm(z / 40, 2, 2, 45) - 0.5) * 5, inset = 2.6 + k * 0.85 + j + (z > zEnd - 30 ? (z - zEnd + 30) * 0.25 : 0);
      pts.push(new THREE.Vector2(l - inset, z)); back.push(new THREE.Vector2(l - 46, z)); void R; }
    const shape = new THREE.Shape([...pts, ...back.reverse()]);
    const top = PL + (k + 1) * lh - (k === n - 1 ? 0.25 : 0), bot = k === 0 ? -0.4 : PL + k * lh - 0.02;
    const g = new THREE.ExtrudeGeometry(shape, { depth: top - bot, bevelEnabled: false }); g.rotateX(Math.PI / 2); g.translate(0, top, 0); g.computeVertexNormals();
    const side = stone(cols[k], 40 + k, 7);
    const o = new THREE.Mesh(g, [k === n - 1 ? grass : side, side]); o.castShadow = true; o.receiveShadow = true; G.add(o);
  }
  return G;
}

// =====================================================================================================================
// trees and plants (instanced, faceted, in z-chunks so they cull)
// =====================================================================================================================
type TreeKind = "cotton" | "willow" | "oak" | "pine" | "poplar" | "bush";
type Inst = { k: TreeKind; x: number; y: number; z: number; s: number; ry: number; c: string; lod: number };
const LEAF: Record<TreeKind, string[]> = {
  cotton: ["#5aa83c", "#6ab446", "#4f9c38", "#78bd4c", "#62ae40"], willow: ["#93c955", "#a2d05c", "#86bf4e"], oak: ["#4f8f38", "#5c9a3c", "#6a9e38", "#55933a"],
  pine: ["#2f7a4c", "#3a8a54", "#2b6e46"], poplar: ["#5fa63e", "#6cb046"], bush: ["#4f9c38", "#6aa83e", "#7cb848", "#5a9a3a"],
};
const BARK: Record<TreeKind, string> = { cotton: "#8c7a66", willow: "#7d6c58", oak: "#5e4532", pine: "#8a4e30", poplar: "#9a8f7a", bush: "#5e4532" };
/** tree geometry by kind and level of detail (0 near: rounder lumps and limbs; 1 mid: faceted lumps; 2 far: fewer lumps).
 *  Trunks are open tubes (their ends hide in the ground and the crown) */
function treeGeo(k: TreeKind, lod: number): { leaf: THREE.BufferGeometry; trunk: THREE.BufferGeometry } {
  return once(`tree${k}${lod}`, () => {
    const L: Part[] = [], T: Part[] = [], dt = lod === 0 ? 1 : 0, ts = lod === 0 ? 7 : 5, tube = (r0: number, r1: number, h: number) => new THREE.CylinderGeometry(r0, r1, h, ts, 1, true);
    if (k === "cotton") {
      T.push({ g: tube(0.3, 0.55, 7), m: M4(0, 3.5) }); if (lod < 2) T.push({ g: tube(0.14, 0.24, 3.4), m: M4(0.9, 6.6, 0, 0, 0, -0.65) }, { g: tube(0.13, 0.22, 3.2), m: M4(-0.8, 6.8, 0.3, 0.3, 0, 0.6) });
      const B: [number, number, number, number][] = [[0, 10.2, 0, 3.2], [2.5, 8.9, 0.6, 2.6], [-2.4, 9.1, -0.7, 2.7], [0.3, 8.6, 2.4, 2.4], [-0.5, 8.9, -2.5, 2.3]];
      B.slice(0, lod === 2 ? 3 : 5).forEach(([x, y, z, r], i) => L.push({ g: lump(r * (lod === 2 ? 1.12 : 1), dt, 11 + i), m: M4(x, y, z, 0, i, 0, 1, 0.86, 1) }));
    } else if (k === "willow") {
      T.push({ g: tube(0.3, 0.46, 4.6), m: M4(0.3, 2.2, 0, 0, 0, -0.14) });
      L.push({ g: lump(2.7, dt, 5), m: M4(0.5, 5.0, 0, 0, 0, 0, 1.1, 0.62, 1.1) });
      const n = lod === 0 ? 13 : lod === 1 ? 10 : 7; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + 0.3, r = i % 2 ? 2.55 : 1.9, h = 3.2 + (i % 3) * 0.6;
        L.push({ g: new THREE.ConeGeometry(0.85, h, lod === 0 ? 5 : 4, 1, true), m: M4(0.5 + Math.cos(a) * r, 4.9 - h / 2, Math.sin(a) * r, Math.PI, a, Math.cos(a) * 0.12) }); }
    } else if (k === "oak") {
      T.push({ g: tube(0.38, 0.62, 3.4), m: M4(0, 1.7) }); if (lod < 2) T.push({ g: tube(0.2, 0.3, 3.0), m: M4(1.0, 3.6, 0, 0, 0, -0.85) }, { g: tube(0.2, 0.3, 3.0), m: M4(-1.0, 3.7, 0.2, 0.2, 0, 0.85) });
      const B: [number, number, number, number][] = [[0, 5.6, 0, 3.0], [2.6, 5.0, 0.5, 2.4], [-2.7, 5.1, -0.4, 2.5], [0.3, 4.9, 2.4, 2.2]];
      B.slice(0, lod === 2 ? 3 : 4).forEach(([x, y, z, r], i) => L.push({ g: lump(r * (lod === 2 ? 1.1 : 1), dt, 21 + i), m: M4(x, y, z, 0, i, 0, 1.15, 0.62, 1.15) }));
    } else if (k === "pine") {
      T.push({ g: tube(0.18, 0.34, 9), m: M4(0, 4.5) });
      const tiers: [number, number, number][] = [[3.1, 3.6, 3.6], [2.5, 3.2, 5.8], [1.9, 2.9, 7.8], [1.2, 2.6, 9.6]];
      tiers.slice(lod === 2 ? 1 : 0).forEach(([r, h, y], i) => L.push({ g: tier(r * (lod === 2 ? 1.15 : 1), h, lod === 0 ? 8 : 6, 0.18), m: M4(0, y, 0, 0, i * 0.4) }));
    } else if (k === "poplar") {
      T.push({ g: tube(0.2, 0.32, 3), m: M4(0, 1.5) });
      L.push({ g: lump(1.7, dt, 41, 0.1), m: M4(0, 7.4, 0, 0, 0, 0, 1, 3.4, 1) });
    } else {
      [[0, 0.8, 0, 1.15], [0.9, 0.6, 0.4, 0.85], [-0.8, 0.6, -0.3, 0.9]].slice(0, lod === 2 ? 2 : 3).forEach(([x, y, z, r], i) => L.push({ g: lump(r, dt, 51 + i), m: M4(x, y, z, 0, i, 0, 1, 0.72, 1) }));
      T.push({ g: tube(0.08, 0.12, 0.6), m: M4(0, 0.3) });
    }
    return { leaf: shadeY(mergeParts(L), k === "pine" ? 0.62 : 0.7, k === "pine" ? 1.05 : 1.14), trunk: mergeParts(T) };
  });
}
/** builds instanced trees from a list, one InstancedMesh pair (leaves, trunk) per kind, lod, side and 160 m chunk of z */
function forest(list: Inst[]) {
  const G = new THREE.Group(), buckets = new Map<string, Inst[]>();
  for (const t of list) { const key = `${t.k}|${t.lod}|${Math.floor(t.z / 160)}|${t.x < 0 ? "w" : "e"}`; let b = buckets.get(key); if (!b) buckets.set(key, (b = [])); b.push(t); }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  for (const [key, arr] of buckets) {
    const [k, ls] = key.split("|") as [TreeKind, string], lod = +ls, geo = treeGeo(k, lod);
    const leaf = new THREE.InstancedMesh(geo.leaf, facet("#ffffff", 0.92), arr.length), trunk = new THREE.InstancedMesh(geo.trunk, facet(BARK[k], 0.9), arr.length);
    arr.forEach((t, i) => { e.set(0, t.ry, 0); q.setFromEuler(e); m4.compose(new THREE.Vector3(t.x, t.y, t.z), q, new THREE.Vector3(t.s, t.s * (0.92 + 0.16 * ((i * 0.618) % 1)), t.s));
      leaf.setMatrixAt(i, m4); trunk.setMatrixAt(i, m4); leaf.setColorAt(i, c.set(t.c)); });
    for (const im of [leaf, trunk]) { im.castShadow = lod < 2; im.receiveShadow = true; im.computeBoundingSphere(); G.add(im); }
    inkOutline(leaf, lod === 0 ? { width: 0.05, min: 1.4, max: 4 } : { width: 0.07, min: 1.1, max: 3 });
    if (lod === 0) inkOutline(trunk, { width: 0.05, min: 1.4, max: 4 });
  }
  return G;
}

/** reeds: a clump of tilted blades with two cattails */
const reedGeo = () => once("reed", () => {
  const P: Part[] = [], R = rng(9), greens = ["#6f9a3a", "#86ad48", "#5d8a34", "#9ab64e"];
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + R(), h = 1.0 + R() * 0.9, t = 0.12 + R() * 0.2;
    P.push({ g: new THREE.ConeGeometry(0.05, h, 3, 1, true), m: M4(Math.cos(a) * 0.18, h / 2, Math.sin(a) * 0.18, Math.sin(a) * t, 0, -Math.cos(a) * t), c: greens[i % 4] }); }
  for (const [x, z, h] of [[0.06, 0.04, 1.75], [-0.1, -0.05, 1.5]]) { P.push({ g: new THREE.CylinderGeometry(0.012, 0.016, h, 3, 1, true), m: M4(x, h / 2, z), c: "#7a9a40" });
    P.push({ g: new THREE.CylinderGeometry(0.05, 0.05, 0.3, 5), m: M4(x, h - 0.12, z), c: "#7a4a26" }); }
  return mergeParts(P);
});
/** a rock: a faceted lump flattened a little */
const rockGeo = () => once("rock", () => { const g = new THREE.DodecahedronGeometry(1, 0), p = g.attributes.position, R = rng(3);
  for (let i = 0; i < p.count; i++) { const k = 1 + (vnoise(p.getX(i) * 3 + 5, p.getZ(i) * 3 + p.getY(i) * 2, 8) - 0.5) * 0.35; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.7, p.getZ(i) * k); } void R;
  return shadeY(mergeParts([{ g }]), 0.8, 1.1); });
/** a grass tuft (bank edge) */
const tuftGeo = () => once("tuft", () => { const P: Part[] = [], R = rng(4);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + R(), h = 0.35 + R() * 0.35, t = 0.3; P.push({ g: new THREE.ConeGeometry(0.06, h, 3, 1, true), m: M4(Math.cos(a) * 0.08, h / 2, Math.sin(a) * 0.08, Math.sin(a) * t, 0, -Math.cos(a) * t), c: i % 2 ? "#5d9e3a" : "#7eb64a" }); }
  return mergeParts(P); });
function instanced(geo: THREE.BufferGeometry, mat: THREE.Material, pts: { x: number; y: number; z: number; s: number | V3; ry: number; c?: string }[], chunk = 200, ink?: { width: number; min: number; max: number }) {
  const G = new THREE.Group(), b = new Map<number, typeof pts>();
  for (const p of pts) { const k = Math.floor(p.z / chunk) * 2 + (p.x < 0 ? 0 : 1); let a = b.get(k); if (!a) b.set(k, (a = [])); a.push(p); }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  for (const arr of b.values()) { const im = new THREE.InstancedMesh(geo, mat, arr.length);
    arr.forEach((p, i) => { q.setFromEuler(new THREE.Euler(0, p.ry, 0)); const s = typeof p.s === "number" ? [p.s, p.s, p.s] : p.s; m4.compose(new THREE.Vector3(p.x, p.y, p.z), q, new THREE.Vector3(...s)); im.setMatrixAt(i, m4); if (p.c) im.setColorAt(i, c.set(p.c)); });
    im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere(); G.add(im); if (ink) inkOutline(im, ink); }
  return G;
}

// =====================================================================================================================
// bake: merge the meshes of a built group by material (one draw call per material), so the town costs little
// =====================================================================================================================
function bake(root: THREE.Object3D) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), buckets = new Map<string, { mat: THREE.Material; cast: boolean; geos: THREE.BufferGeometry[] }>(), done: THREE.Mesh[] = [];
  root.traverse((o) => { const m = o as THREE.Mesh;
    if (!m.isMesh || (m as unknown as THREE.InstancedMesh).isInstancedMesh || Array.isArray(m.material) || m.userData.noBake || m.userData.isInk) return;
    if (m.geometry.attributes.aS || m.userData.noInk) return;
    let g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal" && k !== "uv") g.deleteAttribute(k);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.clearGroups(); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld));
    const key = m.material.uuid + (m.castShadow ? "c" : "n"); let b = buckets.get(key); if (!b) buckets.set(key, (b = { mat: m.material, cast: m.castShadow, geos: [] })); b.geos.push(g); done.push(m); });
  for (const m of done) m.parent?.remove(m);
  for (const b of buckets.values()) { const mm = new THREE.Mesh(mergeGeometries(b.geos)!, b.mat); mm.castShadow = b.cast; mm.receiveShadow = true; root.add(mm); }
  // drop empty groups
  return root;
}

// =====================================================================================================================
// small props
// =====================================================================================================================
const barrelGeo = () => once("barrelG", () => { const pr: THREE.Vector2[] = []; for (let i = 0; i <= 8; i++) { const y = (i / 8) * 0.86; pr.push(new THREE.Vector2(0.28 + 0.05 * Math.sin((Math.PI * y) / 0.86), y)); } pr.push(new THREE.Vector2(0.24, 0.86), new THREE.Vector2(0, 0.86)); pr.unshift(new THREE.Vector2(0, 0)); return new THREE.LatheGeometry(pr, 12); });
function barrel(p: O3, x: number, y: number, z: number, c = "#b9793e", side = false) {
  const G = new THREE.Group(); G.position.set(x, y, z); if (side) { G.rotation.z = Math.PI / 2; G.position.y += 0.32; } p.add(G);
  G.add(mesh(barrelGeo(), wood({ base: c, metres: 0.9, width: 0.1, len: 0, nails: false, grain: 1.2, edge: 0.2, vertical: true, seed: 3 })));
  for (const u of [0.12, 0.74]) { const h = mesh(new THREE.CylinderGeometry(0.325, 0.325, 0.07, 12, 1, true), iron()); h.position.y = u; G.add(h); }
  return G;
}
function crate(p: O3, x: number, y: number, z: number, s = 0.8, ry = 0, c = "#d2a466") {
  const G = new THREE.Group(); G.position.set(x, y, z); G.rotation.y = ry; p.add(G);
  box(G, s, s, s, K.pine(c), 0, 0, 0, 0); const bt = K.oak("#8a5f36");
  for (const zz of [-1, 1]) { for (const yy of [0, s - 0.08]) box(G, s + 0.02, 0.08, 0.03, bt, 0, yy, zz * s / 2); beam(G, [-s / 2 + 0.05, 0.06, zz * s / 2], [s / 2 - 0.05, s - 0.06, zz * s / 2], 0.07, bt); }
  for (const xx of [-1, 1]) for (const yy of [0, s - 0.08]) box(G, 0.03, 0.08, s + 0.02, bt, xx * s / 2, yy, 0);
  return G;
}
/** cotton bale: burlap with dark rope bands */
function bale(p: O3, x: number, y: number, z: number, ry = 0) {
  const G = new THREE.Group(); G.position.set(x, y, z); G.rotation.y = ry; p.add(G);
  box(G, 0.85, 0.75, 1.45, flat("#efe4cc", 0.95), 0, 0, 0, 0.08);
  for (const zz of [-0.5, -0.17, 0.17, 0.5]) box(G, 0.9, 0.8, 0.05, flat("#6e4a2e", 0.9), 0, -0.025, zz);
  return G;
}
function sack(p: O3, x: number, y: number, z: number, ry = 0) {
  const g = lump(0.32, 1, 7, 0.06); const o = mesh(g, flat("#d8c49a", 0.95)); o.scale.set(1.2, 0.6, 0.85); o.position.set(x, y + 0.18, z); o.rotation.y = ry; p.add(o);
  const t = mesh(new THREE.CylinderGeometry(0.06, 0.12, 0.16, 7), flat("#d8c49a", 0.95)); t.position.set(x + Math.cos(ry) * 0.36, y + 0.3, z - Math.sin(ry) * 0.36); t.rotation.z = Math.PI / 2; t.rotation.y = ry; p.add(t);
}
/** cast-iron lamp post with a glass lantern, base at (x, y, z) */
function lampPost(p: O3, x: number, y: number, z: number, h = 3.4) {
  lathe(p, [[0.16, 0], [0.16, 0.25], [0.1, 0.32], [0.07, 0.9], [0.055, h - 0.4], [0.09, h - 0.3], [0.09, h - 0.24], [0, h - 0.24]], iron(), 8, x, y, z);
  box(p, 0.36, 0.5, 0.36, flat("#fff1c8", 0.3), x, y + h - 0.24, z); for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(p, 0.04, 0.5, 0.04, iron(), x + dx * 0.18, y + h - 0.24, z + dz * 0.18);
  lathe(p, [[0.3, 0], [0.12, 0.2], [0.04, 0.32], [0, 0.34]], iron(), 8, x, y + h + 0.26, z);
}
function hitchRail(p: O3, x: number, y: number, z0: number, z1: number) {
  const m = K.oak("#8f6038"); box(p, 0.12, 0.12, Math.abs(z1 - z0) + 0.3, m, x, y + 0.95, (z0 + z1) / 2); for (const z of [z0, z1]) box(p, 0.16, 1.07, 0.16, m, x, y, z);
}
/** a spoked wagon wheel in the y-z plane... facing x */
function wheel(p: O3, x: number, y: number, z: number, r: number, m: THREE.Material, n = 12) {
  const W = new THREE.Group(); W.position.set(x, y, z); p.add(W);
  const rim = mesh(new THREE.TorusGeometry(r - 0.04, 0.05, 6, 24), m); rim.rotation.y = Math.PI / 2; W.add(rim);
  const hub = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.22, 10), m); hub.rotation.z = Math.PI / 2; W.add(hub);
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU; const s = mesh(new THREE.BoxGeometry(0.035, r - 0.08, 0.05), m); s.position.set(0, Math.cos(a) * (r - 0.08) / 2, Math.sin(a) * (r - 0.08) / 2); s.rotation.x = a; W.add(s); }
  return W;
}

// =====================================================================================================================
// COPPER LANDING (west bank)
// =====================================================================================================================
/** the town's numbers: the wharf (deck y, x from the bank to the outer edge, z span), the street, the building line */
export const TOWN = { z: 272, face: -61.5, street: [-58.5, -46] as [number, number], wharf: { x0: -38, x1: -24, z0: 246, z1: 298, y: PL + 0.15 }, bankDoor: [-65.1, PL + 1.3, 272] as V3 };

type Front = { z0: number; z1: number; stories: 1 | 2 | 3; wall: string; trim: string; shut?: string; sign?: THREE.Texture; signW?: number; awning?: "roof" | "stripes" | "veranda" | "none"; depth?: number; open?: boolean; door?: string; seed?: number };
/** a false-front building facing +x with its front at x = TOWN.face: clapboard walls, a tall false front with a
 *  cornice and brackets, windows with frames, sash bars and shutters, a panelled door with a transom, display windows,
 *  a porch roof or striped awning on posts over the boardwalk, the sign board, a shingled roof and a brick chimney */
function falseFront(T: O3, f: Front) {
  const G = new THREE.Group(), w = f.z1 - f.z0, zc = (f.z0 + f.z1) / 2, dep = f.depth ?? 14, sh = 3.6, h1 = f.stories * sh, hf = h1 + 1.4 + (f.stories === 1 ? 0.6 : 0);
  G.position.set(TOWN.face, PL + 0.3, zc); T.add(G);
  const wall = clap(f.wall, f.seed ?? 9), trim = flat(f.trim, 0.6), dark = flat("#3a2418", 0.7);
  box(G, dep, h1 + 0.6, w - 0.2, wall, -dep / 2, -0.6, 0);
  box(G, dep + 0.2, 0.6, w, stone("#b9a58a", 3, 2), -dep / 2, -0.9, 0);
  box(G, 0.3, hf - h1 + 0.2, w, wall, -0.15, h1 - 0.2, 0);
  // the false front's crown: cornice, a frieze board and brackets
  box(G, 0.7, 0.28, w + 0.5, trim, 0.1, hf, 0); box(G, 0.5, 0.16, w + 0.3, trim, 0.05, hf - 0.16, 0); box(G, 0.16, 0.5, w + 0.1, trim, 0.06, hf - 0.66, 0);
  for (const s of [-1, 1]) { box(G, 0.4, hf + 0.6, 0.34, trim, 0.05, -0.6, s * (w / 2 - 0.12)); bx(G, 0.36, 0.6, 0.24, trim, 0.2, hf - 0.6, s * (w / 2 - 0.45)); }
  // roof behind (ridge along x) and a chimney
  roof(G, -0.3, -dep, 0, w - 0.4, h1, Math.min(2.6, w * 0.22), shingle("#6e5a4c"), wall, 0.3);
  box(G, 0.7, 2.4, 0.7, K.brick(), -dep * 0.65, h1 - 0.2, w * 0.25, 0); box(G, 0.85, 0.16, 0.85, dark, -dep * 0.65, h1 + 2.2, w * 0.25);
  // upper floors: windows with frames, sash bars, sills and shutters
  for (let st = 1; st < f.stories; st++) { const nW = Math.max(2, Math.round(w / 3.2)), y = st * sh + 0.6;
    for (let i = 0; i < nW; i++) { const z = -w / 2 + (w * (i + 0.5)) / nW; winX(G, 0.02, y, z, 1.0, 1.75, trim, f.shut ? flat(f.shut, 0.6) : null); } }
  // ground floor: a door with a transom and display windows on either side
  const dz = f.open ? 0 : w > 9 ? 0 : -w * 0.22;
  if (f.open) { box(G, 0.1, 3.0, w * 0.6, flat("#2e2018", 0.9), 0.0, 0, 0); for (const s of [-1, 1]) box(G, 0.2, 3.1, 0.28, trim, 0.06, 0, s * w * 0.31); box(G, 0.24, 0.3, w * 0.64, trim, 0.06, 3.0, 0); }
  else {
    box(G, 0.12, 2.5, 1.25, K.oak(f.door ?? "#6a3e22"), 0.04, 0, dz); box(G, 0.14, 0.5, 1.25, K.glass(), 0.04, 2.55, dz);
    for (const s of [-1, 1]) box(G, 0.2, 3.2, 0.16, trim, 0.08, 0, dz + s * 0.7); box(G, 0.22, 0.18, 1.6, trim, 0.08, 3.1, dz); box(G, 0.2, 0.1, 1.3, trim, 0.08, 2.48, dz);
    const side = [-1, 1].filter((s) => Math.abs(dz + s * 2.4) < w / 2 - 0.6);
    for (const s of side) { const zz = dz + s * (0.7 + Math.min(2.2, w / 2 - 1.4) / 2 + 0.25), ww = Math.min(2.2, w / 2 - 1.4);
      box(G, 0.14, 0.75, ww + 0.3, trim, 0.05, 0, zz); box(G, 0.08, 1.9, ww, K.glass(), 0.03, 0.75, zz); box(G, 0.2, 0.14, ww + 0.36, trim, 0.06, 0.7, zz); box(G, 0.2, 0.18, ww + 0.36, trim, 0.06, 2.65, zz);
      box(G, 0.12, 1.9, 0.08, trim, 0.07, 0.75, zz); }
  }
  // porch roof / striped awning / two-level veranda over the boardwalk (3 m deep)
  const aw = f.awning ?? "roof";
  if (aw === "roof" || aw === "veranda") {
    const y0 = sh - 0.25;
    if (aw === "roof") { const r = mesh(new THREE.BoxGeometry(3.3, 0.12, w + 0.2), shingle("#7a6250")); r.position.set(1.55, y0 + 0.2, 0); r.rotation.z = -0.12; G.add(r); }
    box(G, 0.18, 0.24, w + 0.2, trim, 3.1, y0 - 0.2, 0);
    const nP = Math.max(2, Math.round(w / 3.4)); for (let i = 0; i <= nP; i++) { const z = -w / 2 + 0.2 + ((w - 0.4) * i) / nP; box(G, 0.18, y0 + 0.1, 0.18, trim, 3.05, -0.3, z); bx(G, 0.08, 0.7, 0.08, trim, 2.75, y0 - 0.8, z, 0, 0, 0.75); }
    if (aw === "veranda") { // a balcony on the porch roof with a rail, and an upper porch roof
      box(G, 3.2, 0.12, w, planks("#c49a68"), 1.6, y0 + 0.3, 0);
      for (let i = 0; i <= nP; i++) { const z = -w / 2 + 0.2 + ((w - 0.4) * i) / nP; box(G, 0.16, sh - 0.2, 0.16, trim, 3.05, y0 + 0.4, z); }
      box(G, 0.12, 0.1, w, trim, 3.05, y0 + 1.35, 0); box(G, 0.1, 0.08, w, trim, 3.05, y0 + 0.75, 0);
      for (let i = 0; i < Math.round(w / 0.5); i++) box(G, 0.05, 0.95, 0.05, trim, 3.05, y0 + 0.42, -w / 2 + 0.25 + i * 0.5);
      const r2 = mesh(new THREE.BoxGeometry(3.3, 0.12, w + 0.2), shingle("#7a6250")); r2.position.set(1.55, y0 + sh + 0.25, 0); r2.rotation.z = -0.12; G.add(r2);
    }
  } else if (aw === "stripes") {
    const t = once("stripe" + f.wall, () => { const tx = canvasTex(256, 64, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#f4efe4" : "#c8402e"; g.fillRect(0, i * 8, 256, 8); } }); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(1, w / 2.6); return tx; });
    const a = mesh(new THREE.BoxGeometry(2.4, 0.06, w - 0.3), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 })); a.position.set(1.05, sh - 0.6, 0); a.rotation.z = -0.42; G.add(a);
    box(G, 0.06, 0.35, w - 0.3, K.red(), 2.15, sh - 1.4, 0);
    for (const s of [-1, 1]) pole(G, [0.1, sh - 0.2, s * (w / 2 - 0.3)], [2.15, sh - 1.05, s * (w / 2 - 0.3)], 0.03, iron());
  }
  // the sign board on the false front
  if (f.sign) { const sw = f.signW ?? Math.min(w - 1.2, 6.4), shh = sw * (360 / 1600); signBoard(G, f.sign, sw, shh, 0.32, h1 + (hf - h1) * 0.25 + (f.stories > 1 ? -0.2 : 0.4), 0); }
  return G;
}
/** a window on a wall facing +x at local x: frame, glass, a cross sash bar, a sill, a head, optional shutters */
function winX(G: O3, x: number, y: number, z: number, w: number, h: number, trim: THREE.Material, shut: THREE.Material | null) {
  box(G, 0.06, h, w, K.glass(), x + 0.02, y, z);
  box(G, 0.12, 0.12, w + 0.2, trim, x + 0.06, y - 0.12, z); box(G, 0.16, 0.18, w + 0.34, trim, x + 0.08, y + h, z);
  for (const s of [-1, 1]) box(G, 0.12, h, 0.1, trim, x + 0.06, y, z + s * (w / 2 + 0.05));
  box(G, 0.08, 0.06, w, trim, x + 0.06, y + h * 0.5, z); box(G, 0.08, h, 0.05, trim, x + 0.06, y, z);
  if (shut) for (const s of [-1, 1]) { box(G, 0.08, h + 0.1, w * 0.5, shut, x + 0.04, y - 0.05, z + s * (w * 0.75 + 0.12)); box(G, 0.1, 0.05, w * 0.5 - 0.1, trim, x + 0.07, y + h * 0.45, z + s * (w * 0.75 + 0.12)); }
}

/** the golden fleece: a ram's fleece slung by its middle from a ring, head and horn to one side, legs hanging; gold,
 *  extruded so the ink draws it. In the y-z plane facing +x, about 2.4 m wide */
function fleece(p: O3, x: number, y: number, z: number, s = 1) {
  const G = new THREE.Group(); G.position.set(x, y, z); G.rotation.y = Math.PI / 2; G.scale.setScalar(s); p.add(G);
  const gold = K.gold(), ex = (sh: THREE.Shape, d: number, zz = 0) => { const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1, curveSegments: 8 }); const o = mesh(g, gold); o.position.z = zz; G.add(o); return o; };
  // body: a sagging fleece with a wavy (curly) outline
  const body = new THREE.Shape(), N = 40;
  for (let i = 0; i <= N; i++) { const a = (i / N) * TAU, rx = 0.95, ry = 0.36, k = 1 + 0.07 * Math.sin(a * 11), px = Math.cos(a) * rx * k, py = Math.sin(a) * ry * k - 0.18 * Math.cos(a) ** 2 + 0.12;
    if (i) body.lineTo(px, py); else body.moveTo(px, py); }
  ex(body, 0.16);
  // the band round its middle and the ring above
  const band = new THREE.Shape(); band.moveTo(-0.1, -0.2); band.lineTo(0.1, -0.2); band.lineTo(0.06, 0.78); band.lineTo(-0.06, 0.78); band.closePath(); ex(band, 0.1, 0.12);
  const ring = mesh(new THREE.TorusGeometry(0.17, 0.05, 6, 16), gold); ring.position.set(0, 0.95, 0.17); G.add(ring);
  // head hanging at the left with a curled horn
  const head = new THREE.Shape(); head.moveTo(-0.82, 0.12); head.quadraticCurveTo(-1.25, 0.05, -1.32, -0.42); head.quadraticCurveTo(-1.3, -0.62, -1.16, -0.6); head.quadraticCurveTo(-1.02, -0.3, -0.72, -0.12); head.closePath(); ex(head, 0.18);
  const hp: THREE.Vector3[] = []; for (let i = 0; i <= 24; i++) { const t = i / 24, a = t * TAU * 1.1, r = 0.2 * (1 - 0.65 * t); hp.push(new THREE.Vector3(-1.08 + Math.cos(a) * r, -0.08 + Math.sin(a) * r, 0.26)); }
  G.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hp), 32, 0.05, 6), gold));
  // legs hanging
  for (const [lx, ang] of [[-0.5, 0.15], [-0.25, -0.05], [0.42, 0.08], [0.68, -0.12]] as [number, number][]) { const L = new THREE.Shape(); L.moveTo(-0.07, 0); L.lineTo(0.07, 0); L.lineTo(0.05, -0.55); L.lineTo(0.09, -0.66); L.lineTo(-0.07, -0.66); L.lineTo(-0.05, -0.55); L.closePath(); const o = ex(L, 0.12, 0.02); o.position.set(lx, -0.12, 0.02); o.rotation.z = ang; }
  // tail
  const tl = new THREE.Shape(); tl.moveTo(0.9, 0.05); tl.quadraticCurveTo(1.25, 0.0, 1.2, -0.35); tl.lineTo(1.08, -0.3); tl.quadraticCurveTo(1.1, -0.08, 0.86, -0.08); tl.closePath(); ex(tl, 0.12);
  return G;
}
const bankLetters = () => once("bankLetters", () => canvasTex(2400, 260, (g) => {
  g.fillStyle = "#1f4a3a"; g.fillRect(0, 0, 2400, 260); g.strokeStyle = "#c9a046"; g.lineWidth = 10; g.strokeRect(14, 14, 2372, 232); g.lineWidth = 3; g.strokeRect(34, 34, 2332, 192);
  g.textAlign = "center"; g.textBaseline = "middle"; g.font = 'bold 168px "Liberation Serif", "DejaVu Serif", Georgia, serif';
  const t = "GOLDEN FLEECE BANK", spread = 1.12; const cw = g.measureText(t).width * spread;
  let x = 1200 - cw / 2; for (const ch of t) { const w = g.measureText(ch).width; const cx = x + (w * spread) / 2;
    g.fillStyle = "rgba(10,20,12,0.6)"; g.fillText(ch, cx + 6, 140); const gr = g.createLinearGradient(0, 60, 0, 200); gr.addColorStop(0, "#fff2b0"); gr.addColorStop(0.45, "#f2c040"); gr.addColorStop(1, "#b97c1c"); g.fillStyle = gr; g.fillText(ch, cx, 134); x += w * spread; }
}));
/** THE GOLDEN FLEECE BANK: the grandest building on Front Street. A stone podium with steps, four giant columns, the
 *  name in gold on the frieze, a pediment with the golden fleece on a red tympanum, heavy panelled oak doors with
 *  brass pulls and a fanlight, barred windows, an iron balcony over the door, lamp posts at the steps */
function goldenFleeceBank(T: O3) {
  const G = new THREE.Group(), w = 15, zc = TOWN.z, front = -65, dep = 16, pod = 1.3; G.position.set(0, PL, zc); T.add(G);
  const lime = stone("#ead9b4", 12, 4), lime2 = stone("#dcc79c", 14, 4), col_ = flat("#f1e6cc", 0.55), trim = flat("#f4ecd8", 0.5), gold = K.gold();
  // podium and steps (from the street at x -58.5 up to the portico floor)
  box(G, dep + 4.2, pod, w + 1.2, lime2, front - dep / 2 + 2.1, 0, 0);
  for (let i = 0; i < 5; i++) box(G, 0.55, pod * ((i + 1) / 5), 9.0, lime2, front + 4.2 + 2.75 - i * 0.55 - 0.28, 0, 0);
  // walls with rusticated bands on the ground floor
  box(G, dep, 9.2, w, lime, front - dep / 2, pod, 0);
  for (let k = 0; k < 6; k++) box(G, 0.06, 0.06, w + 0.02, flat("#a88f68", 0.9), front + 0.01, pod + 0.6 * (k + 1), 0);
  box(G, 0.4, 0.3, w + 0.2, trim, front + 0.1, pod + 4.25, 0);
  // the portico: four columns (base, shaft with entasis, capital, abacus)
  const cx = front + 3.0;
  for (const z of [-6.2, -2.3, 2.3, 6.2]) {
    lathe(G, [[0.62, 0], [0.62, 0.22], [0.54, 0.3], [0.52, 0.42], [0.46, 0.5], [0.46, 3.8], [0.42, 7.1], [0.5, 7.25], [0.62, 7.42], [0, 7.42]], col_, 16, cx, pod, z);
    box(G, 1.4, 0.3, 1.4, col_, cx, pod + 7.42, z); box(G, 1.4, 0.28, 1.4, col_, cx, pod - 0.0, z);
  }
  // entablature: architrave, the frieze with the gold name, cornice; the porch ceiling
  const eY = pod + 7.72;
  box(G, 3.6, 0.55, w + 0.6, lime, front + 1.8, eY, 0);
  box(G, 3.5, 0.95, w + 0.5, lime, front + 1.8, eY + 0.55, 0);
  decal(G, bankLetters(), w - 1.2, (w - 1.2) * (260 / 2400), front + 3.57, eY + 1.02, 0, Math.PI / 2, 0, { rough: 0.4, metal: 0.2 });
  box(G, 4.0, 0.34, w + 1.2, trim, front + 1.9, eY + 1.5, 0);
  box(G, 3.4, 0.2, w, trim, front + 1.7, eY - 0.18, 0);
  // the pediment: a red tympanum in a cornice frame, the fleece in the middle, raking cornices, gilt acroteria
  const pY = eY + 1.84, pr = 3.0;
  gable(G, w + 0.6, pr, 0.4, flat("#b53a2c", 0.6), cx + 0.55, pY, 0);
  const ang = Math.atan2(pr, (w + 1.2) / 2), sl = (w + 1.6) / 2 / Math.cos(ang);
  for (const s of [-1, 1]) { const o = mesh(new THREE.BoxGeometry(1.1, 0.42, sl), trim); o.position.set(cx + 0.7, pY + pr / 2 + 0.1, (s * (w + 1.2)) / 4); o.rotation.x = s * ang; G.add(o); }
  fleece(G, cx + 0.78, pY + 1.0, 0, 1.0);
  for (const z of [-(w + 0.8) / 2, 0, (w + 0.8) / 2]) { const top = z === 0 ? pY + pr + 0.2 : pY + 0.2; lathe(G, [[0.22, 0], [0.3, 0.2], [0.12, 0.5], [0, 0.6]], gold, 10, cx + 0.7, top, z); }
  // the roof runs from the pediment back over the whole building; a cornice band along the side walls
  roof(G, cx + 0.3, front - dep, 0, w, pY, pr, shingle("#5d6470"), undefined, 0.3);
  box(G, dep + 0.2, 0.4, w + 0.6, trim, front - dep / 2, pod + 9.2, 0);
  gable(G, w, pr, 0.2, lime, front - dep + 0.1, pY, 0);
  // the doors: heavy oak, two leaves with raised panels, brass pulls, a stone surround and a gilt fanlight
  const dX = front + 0.02, oakD = K.oak("#5a3218"), oakL = K.oak("#7a4a26");
  box(G, 0.3, 4.4, 3.4, lime2, dX - 0.1, pod, 0); box(G, 0.16, 3.6, 2.5, oakD, dX + 0.1, pod, 0);
  for (const s of [-1, 1]) { for (const [py, ph] of [[0.25, 1.5], [1.95, 1.4]]) box(G, 0.06, ph, 1.0, oakL, dX + 0.2, pod + py, s * 0.62); lathe(G, [[0.05, 0], [0.07, 0.04], [0.07, 0.4], [0.05, 0.44], [0, 0.44]], K.brass(), 8, dX + 0.29, pod + 1.6, s * 0.18); }
  box(G, 0.2, 3.6, 0.06, flat("#2c1a10", 0.7), dX + 0.18, pod, 0);
  const fan = mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.12, 16, 1, false, 0, Math.PI), K.glass()); fan.rotation.set(0, 0, Math.PI / 2); fan.rotation.order = "ZYX"; fan.position.set(dX + 0.12, pod + 3.62, 0); G.add(fan);
  for (let k = 1; k < 5; k++) { const a = (k / 5) * Math.PI; beam(G, [dX + 0.2, pod + 3.62, 0], [dX + 0.2, pod + 3.62 + Math.sin(a) * 1.15, Math.cos(a) * 1.15], 0.05, gold); }
  const arch = mesh(new THREE.TorusGeometry(1.3, 0.13, 6, 16, Math.PI), trim); arch.rotation.y = Math.PI / 2; arch.position.set(dX + 0.12, pod + 3.62, 0); G.add(arch);
  // barred windows either side (ground floor) and tall windows above
  for (const z of [-4.3, 4.3]) {
    box(G, 0.08, 2.8, 1.5, K.glass(), front + 0.02, pod + 0.9, z); box(G, 0.3, 0.3, 2.0, trim, front + 0.1, pod + 3.7, z); box(G, 0.26, 0.16, 1.9, trim, front + 0.1, pod + 0.76, z);
    for (let k = 0; k < 5; k++) box(G, 0.05, 2.8, 0.05, iron(), front + 0.18, pod + 0.9, z - 0.6 + k * 0.3);
    box(G, 0.08, 2.4, 1.4, K.glass(), front + 0.02, pod + 5.0, z); box(G, 0.26, 0.26, 1.9, trim, front + 0.1, pod + 7.4, z); box(G, 0.24, 0.14, 1.8, trim, front + 0.1, pod + 4.86, z);
    box(G, 0.08, 0.06, 1.4, trim, front + 0.07, pod + 6.2, z); box(G, 0.08, 2.4, 0.05, trim, front + 0.07, pod + 5.0, z);
  }
  // the iron balcony over the door: a stone slab on brackets, a rail with bars and scrolls, French doors behind
  const bY = pod + 4.9;
  box(G, 1.3, 0.22, 4.2, lime2, front + 0.65, bY - 0.22, 0); for (const z of [-1.7, 1.7]) bx(G, 0.9, 0.7, 0.3, lime2, front + 0.35, bY - 0.9, z, 0, 0, 0);
  box(G, 0.1, 2.4, 1.8, K.glass(), front + 0.02, bY, 0); box(G, 0.12, 2.4, 0.08, trim, front + 0.06, bY, 0); box(G, 0.24, 0.24, 2.3, trim, front + 0.1, bY + 2.4, 0);
  const ir = iron(); box(G, 0.07, 0.07, 4.2, ir, front + 1.28, bY + 1.0, 0); box(G, 0.05, 0.05, 4.2, ir, front + 1.28, bY + 0.12, 0);
  for (const z of [-2.08, 2.08]) box(G, 0.05, 1.0, 0.05, ir, front + 1.28, bY, z), box(G, 1.25, 0.06, 0.05, ir, front + 0.66, bY + 1.0, z);
  for (let k = 0; k < 13; k++) box(G, 0.03, 0.9, 0.03, ir, front + 1.28, bY + 0.1, -1.95 + k * 0.325);
  { const pts: THREE.Vector3[] = []; for (let i = 0; i <= 48; i++) { const zz = -2.0 + (4.0 * i) / 48; pts.push(new THREE.Vector3(front + 1.28, bY + 0.55 + 0.2 * Math.sin((zz / 4.0) * TAU * 3), zz)); } G.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.025, 4), ir)); }
  // lamp posts at the foot of the steps and a brass plate
  for (const z of [-4.9, 4.9]) lampPost(G, front + 6.4, 0.3, z, 3.6);
  box(G, 0.04, 0.5, 0.8, K.brass(), front + 0.03, pod + 1.4, 2.5);
  return G;
}

/** the freight shed on the levee: board-and-batten walls, a long roof, sliding doors with braces on the river face,
 *  the FREIGHT & GOLD sign over them and the town's COPPER LANDING board on a frame on the ridge */
function freightShed(T: O3) {
  const G = new THREE.Group(), x0 = -45.5, x1 = -38.6, z0 = 219, z1 = 243, zc = (z0 + z1) / 2, w = z1 - z0, dep = x1 - x0, h = 4.4, xc = (x0 + x1) / 2;
  G.position.set(0, PL + 0.02, 0); T.add(G);
  const wall = boards("#c46a34", 4), trim = flat("#f4efe4", 0.6), dark = boards("#8e4a26", 6);
  box(G, dep, h, w, wall, xc, 0, zc);
  roofZ(G, z0, z1, xc, dep, h, 2.0, shingle("#5d6470"), wall, 0.5);
  for (const zz of [zc - 6.2, zc + 6.2]) {
    box(G, 0.12, 3.5, 4.6, dark, x1 + 0.06, 0, zz);
    for (const s of [-1, 1]) box(G, 0.14, 3.6, 0.16, trim, x1 + 0.14, 0, zz + s * 2.38); box(G, 0.14, 0.16, 4.9, trim, x1 + 0.14, 3.5, zz);
    beam(G, [x1 + 0.15, 0.1, zz - 2.2], [x1 + 0.15, 3.45, zz + 2.2], 0.12, trim); box(G, 0.1, 0.12, 5.6, iron(), x1 + 0.2, 3.75, zz);
  }
  for (const zz of [z0 + 0.08, z1 - 0.08]) for (const xx of [x0 + 0.08, x1 - 0.08]) box(G, 0.18, h, 0.18, trim, xx, 0, zz);
  signBoard(G, img("sign_freight.png"), 4.6, 4.6 * 0.225, x1 + 0.2, 3.58, zc);
  // the contract notice hung between the doors
  decal(G, img("banner.png"), 6.2, 6.2 * (560 / 2400), x1 + 0.03, 1.75, zc, Math.PI / 2);
  for (const yy of [1.75 + 0.75, 1.75 - 0.8]) box(G, 0.08, 0.06, 6.5, K.oak("#5e4027"), x1 + 0.05, yy, zc);
  // the town's name on a frame over the ridge, facing the river
  for (const z of [zc - 3.6, zc + 3.6]) { box(G, 0.2, 3.4, 0.2, K.oak("#6a4a30"), xc + 0.4, h + 1.2, z); beam(G, [xc + 0.4, h + 3.0, z], [xc - 1.8, h + 0.6, z], 0.12, K.oak("#6a4a30")); }
  signBoard(G, img("sign_landing.png"), 7.2, 7.2 * (340 / 1800), xc + 0.55, h + 3.75, zc);
  // a loading platform along the river face
  box(G, 1.6, 0.5, w, planks("#b48a5a"), x1 + 0.8, -0.3, zc);
  return G;
}

/** the wharf on pilings: plank deck, a timber edge with fender piles, X bracing, iron bollards, a ladder, the derrick */
function wharf(T: O3, ropes: Ropes) {
  const G = new THREE.Group(), W = TOWN.wharf, y = W.y, wood_ = planks("#c79c66"), pile = K.board("#6e5236"), dk = K.oak("#5e4027");
  T.add(G);
  box(G, W.x1 - W.x0, 0.24, W.z1 - W.z0, wood_, (W.x0 + W.x1) / 2, y - 0.24, (W.z0 + W.z1) / 2);
  box(G, 0.34, 0.42, W.z1 - W.z0 + 0.3, dk, W.x1 + 0.08, y - 0.5, (W.z0 + W.z1) / 2);
  for (const z of [W.z0, W.z1]) box(G, W.x1 - W.x0, 0.42, 0.3, dk, (W.x0 + W.x1) / 2, y - 0.5, z);
  for (let z = W.z0; z <= W.z1 + 0.01; z += 3.25) { cyl(G, 0.2, 0.22, y + 1.8, pile, W.x1 + 0.25, -1.8, z, 8); if (z < W.z1 - 1) { beam(G, [W.x1 + 0.12, -0.3, z], [W.x1 + 0.12, y - 0.5, z + 3.25], 0.12, pile); beam(G, [W.x1 + 0.12, y - 0.5, z], [W.x1 + 0.12, -0.3, z + 3.25], 0.12, pile); } }
  for (let z = W.z0 + 1.6; z < W.z1; z += 6.5) for (const x of [-27.5, -31, -34.5]) cyl(G, 0.18, 0.2, y + 1.8, pile, x, -1.8, z, 7);
  for (let z = W.z0 + 4.9; z < W.z1; z += 6.5) box(G, 0.26, y + 0.35, 0.3, dk, W.x1 + 0.45, -0.6, z);
  // bollards
  for (let z = W.z0 + 2.5; z < W.z1; z += 9.5) lathe(G, [[0.24, 0], [0.24, 0.08], [0.15, 0.14], [0.13, 0.42], [0.22, 0.5], [0.24, 0.58], [0, 0.6]], iron(), 10, W.x1 - 0.5, y, z);
  // ladder down to the water and a floating stage at the south end
  const lz = 248.4;
  for (const s of [-1, 1]) box(G, 0.1, y + 1.4, 0.1, dk, W.x1 + 0.34, -0.5, lz + s * 0.3);
  for (let k = 0; k < 6; k++) box(G, 0.07, 0.06, 0.6, dk, W.x1 + 0.34, -0.2 + k * 0.32, lz);
  box(G, 2.0, 0.3, 4.2, planks("#a98258"), W.x1 + 1.5, -0.08, lz - 2.6);
  // the derrick at the north end: a mast with a boom swung over the water, a hook and a hanging crate
  const dz = 294.5, mx = W.x1 - 2.2; cyl(G, 0.16, 0.22, 7.2, K.oak("#6e4a2c"), mx, y, dz, 8);
  pole(G, [mx, y + 1.0, dz], [W.x1 + 4.2, y + 5.8, dz + 1.2], 0.12, K.oak("#7e5634"));
  for (const s of [-1, 1]) beam(G, [mx, y, dz + s * 1.6], [mx, y + 2.2, dz], 0.1, dk);
  ropes.rope([mx, y + 7.1, dz], [W.x1 + 4.2, y + 5.8, dz + 1.2], { sag: 0.05, r: 0.025 });
  ropes.rope([W.x1 + 4.2, y + 5.8, dz + 1.2], [W.x1 + 4.2, y + 2.6, dz + 1.2], { sag: 0, r: 0.025 });
  ropes.rope([mx, y + 7.1, dz], [mx - 5, PL, dz - 3], { sag: 0.15, r: 0.022 });
  crate(G, W.x1 + 4.2, y + 1.7, dz + 1.2, 0.85, 0.3);
  ropes.rope([mx, y + 6.8, dz], [mx - 4, PL, dz + 3.4], { sag: 0.12, r: 0.022 });
  // cargo: cotton bales, crates, barrels, sacks, a hand cart
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) bale(G, -33.5 + j * 0.95, y, 280 + i * 1.55, 0);
  for (let i = 0; i < 3; i++) bale(G, -33.0, y + 0.8, 280.8 + i * 1.55, 0); bale(G, -31.2, y, 283.3, 0.6);
  crate(G, -30.4, y, 260.5, 0.9, 0.2); crate(G, -30.2, y + 0.9, 260.6, 0.75, -0.2); crate(G, -31.4, y, 261.6, 0.8, 0.5); crate(G, -29.2, y, 262.2, 0.7, -0.1);
  for (const [x, z] of [[-35.4, 252.5], [-34.8, 253.3], [-35.6, 254.2], [-34.6, 254.6]]) barrel(G, x, y, z, ["#b9793e", "#a86a34", "#c48a4a"][Math.floor(z) % 3]);
  barrel(G, -35.0, y, 255.6, "#b9793e", true);
  for (const [x, z, r] of [[-28.8, 270.5, 0.2], [-28.3, 271.3, 1.4], [-29.2, 272.0, 2.1]]) sack(G, x, y, z, r);
  // a two-wheeled hand cart
  const hc = new THREE.Group(); hc.position.set(-30.0, y, 266.0); hc.rotation.y = 0.5; G.add(hc);
  box(hc, 1.6, 0.12, 0.9, planks("#b48a5a"), 0, 0.55, 0); for (const s of [-1, 1]) box(hc, 1.6, 0.35, 0.06, K.oak("#7a4a26"), 0, 0.67, s * 0.45);
  for (const s of [-1, 1]) wheel(hc, 0.2, 0.42, s * 0.55, 0.42, K.red(), 8).rotation.y = Math.PI / 2;
  pole(hc, [-0.8, 0.6, -0.4], [-1.9, 0.9, -0.45], 0.04, K.oak("#7a4a26")); pole(hc, [-0.8, 0.6, 0.4], [-1.9, 0.9, 0.45], 0.04, K.oak("#7a4a26"));
  lampPost(G, W.x1 - 0.7, y, 248, 3.6); lampPost(G, W.x1 - 0.7, y, 295, 3.6);
  return G;
}

/** a small rowboat (lapstrake hull from a lathe-like loft), oars across the thwarts; bow +z */
function rowboat(c = "#2f7a4f") {
  const G = new THREE.Group(), L = 4.2, B = 1.35, prof = (t: number) => Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.08)), 0.7);
  const shape = new THREE.Shape(); const N = 24;
  for (let i = 0; i <= N; i++) { const t = i / N; shape.lineTo((B / 2) * prof(t), -L / 2 + L * t); } for (let i = N; i >= 0; i--) { const t = i / N; shape.lineTo((-B / 2) * prof(t), -L / 2 + L * t); }
  const g = new THREE.ExtrudeGeometry(shape, { depth: 0.55, bevelEnabled: false, curveSegments: 4 }); g.rotateX(Math.PI / 2); g.translate(0, 0.45, 0);
  const hull = mesh(g, [flat("#c9a46a", 0.8), wood({ base: c, metres: 1, width: 0.14, len: 0, nails: false, grain: 0.2, edge: 0.2, seed: 2 })]); G.add(hull);
  const rim = new THREE.Shape(); for (let i = 0; i <= N; i++) { const t = i / N; rim.lineTo((B / 2 + 0.04) * prof(t), -L / 2 + L * t); } for (let i = N; i >= 0; i--) { const t = i / N; rim.lineTo((-B / 2 - 0.04) * prof(t), -L / 2 + L * t); }
  const hole = new THREE.Path(); for (let i = 0; i <= N; i++) { const t = i / N; hole.lineTo((B / 2 - 0.08) * prof(t) * 0.97, -L / 2 + 0.12 + (L - 0.24) * t); } for (let i = N; i >= 0; i--) { const t = i / N; hole.lineTo((-B / 2 + 0.08) * prof(t) * 0.97, -L / 2 + 0.12 + (L - 0.24) * t); } rim.holes.push(hole);
  const rg = new THREE.ExtrudeGeometry(rim, { depth: 0.07, bevelEnabled: false }); rg.rotateX(Math.PI / 2); rg.translate(0, 0.5, 0); G.add(mesh(rg, K.white()));
  for (const z of [-0.9, 0.2, 1.1]) box(G, B * 0.92 * prof((z + L / 2) / L), 0.06, 0.28, K.oak("#b07a44"), 0, 0.32, z);
  for (const s of [-1, 1]) { const o = pole(G, [s * 0.1, 0.42, -0.4], [s * 0.3, 0.44, 2.0], 0.03, K.oak("#d8b078")); void o; box(G, 0.14, 0.02, 0.55, K.oak("#d8b078"), s * 0.32, 0.42, 1.95); }
  return G;
}

/** telegraph wires: thin sagging tubes merged into one dark mesh */
class Wires { geos: THREE.BufferGeometry[] = [];
  add(a: V3, b: V3, sag: number, r = 0.02) { const pts: THREE.Vector3[] = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new THREE.Vector3(lerp(a[0], b[0], t), lerp(a[1], b[1], t) - 4 * sag * t * (1 - t), lerp(a[2], b[2], t))); }
    this.geos.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, r, 4)); }
  mesh() { const m = new THREE.Mesh(this.geos.length ? mergeGeometries(this.geos)! : new THREE.BufferGeometry(), flat("#2a2426", 0.6)); m.castShadow = false; m.userData.noInk = true; m.userData.noBake = true; return m; } }
function telegraphLine(T: O3, pts: V3[], ropes: Wires) {
  const m = K.oak("#7a5a3c"), ends: V3[][] = [];
  for (const [x, y, z] of pts) { cyl(T, 0.11, 0.15, 7.4, m, x, y - 0.4, z, 6); box(T, 0.14, 0.14, 1.7, m, x, y + 6.3, z); beam(T, [x, y + 5.4, z - 0.1], [x, y + 6.3, z - 0.6], 0.07, m);
    for (const s of [-0.7, 0.7]) lathe(T, [[0.06, 0], [0.07, 0.08], [0.04, 0.16], [0, 0.17]], flat("#3f8f7a", 0.3), 6, x, y + 6.44, z + s);
    ends.push([[x, y + 6.58, z - 0.7], [x, y + 6.58, z + 0.7]]); }
  for (let i = 0; i < ends.length - 1; i++) for (const k of [0, 1]) { const a = ends[i][k], b = ends[i + 1][k], L = Math.hypot(b[0] - a[0], b[2] - a[2]); ropes.add(a, b, 0.012 * L, 0.02); }
}

/** the church on the rise behind the town: white clapboard, a steep roof, a square tower with a louvred belfry and an
 *  octagonal spire with a vane, pointed windows */
function church(T: O3, x: number, z: number) {
  const y = groundY(x, z), G = new THREE.Group(); G.position.set(x, y, z); T.add(G);
  const wall = K.siding(), trim = flat("#f8f4ea", 0.6), roofM = shingle("#7a3a30"), w = 9, dep = 16;
  box(G, dep + 0.4, 0.8, w + 0.4, stone("#b9a58a", 3, 2), -dep / 2, -0.6, 0);
  box(G, dep, 6.2, w, wall, -dep / 2, 0, 0);
  roof(G, -0.1, -dep, 0, w, 6.2, 4.8, roofM, wall, 0.45);
  for (const zz of [-w / 2, w / 2]) for (let i = 0; i < 4; i++) { const xx = -3 - i * 3.6; const s = Math.sign(zz);
    const sh = new THREE.Shape(); sh.moveTo(-0.55, 0); sh.lineTo(0.55, 0); sh.lineTo(0.55, 2.2); sh.quadraticCurveTo(0.5, 2.9, 0, 3.2); sh.quadraticCurveTo(-0.5, 2.9, -0.55, 2.2); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: false }); const o = mesh(g, K.glass()); o.position.set(xx, 1.6, zz + s * 0.02); if (s < 0) o.rotation.y = Math.PI; G.add(o);
    const f = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: false }), trim); f.scale.set(1.2, 1.08, 1); f.position.set(xx, 1.45, zz - s * 0.02); if (s < 0) f.rotation.y = Math.PI; G.add(f); }
  // tower and spire on the front (+x) gable
  const tx = 1.6; box(G, 3.6, 9.4, 3.6, wall, tx, 0, 0); box(G, 3.9, 0.3, 3.9, trim, tx, 9.4, 0);
  box(G, 3.0, 3.0, 3.0, wall, tx, 9.7, 0);
  for (const [dx, dz, ry] of [[1.51, 0, 0], [-1.51, 0, 0], [0, 1.51, Math.PI / 2], [0, -1.51, Math.PI / 2]]) { const L = new THREE.Group(); L.position.set(tx + dx, 10.2, dz); L.rotation.y = ry; G.add(L);
    box(L, 0.06, 1.9, 1.5, flat("#3a3040", 0.8), 0, 0, 0); for (let k = 0; k < 6; k++) bx(L, 0.1, 0.08, 1.5, trim, 0.03, 0.15 + k * 0.3, 0, 0, 0, 0.4); }
  box(G, 3.4, 0.3, 3.4, trim, tx, 12.7, 0);
  const sp = mesh(new THREE.ConeGeometry(2.0, 8.4, 8), roofM); sp.position.set(tx, 13.0 + 4.2, 0); sp.rotation.y = Math.PI / 8; G.add(sp);
  cyl(G, 0.05, 0.05, 1.6, K.gold(), tx, 21.3, 0, 6); bx(G, 0.06, 0.06, 1.0, K.gold(), tx, 22.3, 0); const vn = new THREE.Shape(); vn.moveTo(0, 0); vn.lineTo(0.5, 0.18); vn.lineTo(0, 0.36); vn.closePath();
  const va = mesh(new THREE.ExtrudeGeometry(vn, { depth: 0.04, bevelEnabled: false }), K.gold()); va.position.set(tx, 22.2, 0.5); G.add(va);
  // the front door under the tower with steps and a pointed window above
  box(G, 0.1, 2.6, 1.6, K.oak("#7a3a22"), tx + 1.82, 0, 0); box(G, 0.16, 0.2, 2.0, trim, tx + 1.86, 2.6, 0); for (const s of [-1, 1]) box(G, 0.14, 2.7, 0.16, trim, tx + 1.86, 0, s * 0.88);
  for (let i = 0; i < 3; i++) box(G, 0.5, 0.2 * (i + 1), 2.6, stone("#d9cdb4", 5, 2), tx + 3.2 - i * 0.45, -0.6 + 0.0, 0);
  box(G, 0.08, 1.6, 0.9, K.glass(), tx + 1.81, 4.2, 0); box(G, 0.12, 0.14, 1.2, trim, tx + 1.84, 5.8, 0);
  return G;
}
/** a simple gabled house facing +x (rotate the group for other ways) */
function house(T: O3, x: number, z: number, ry: number, o: { w: number; d: number; h: number; wall: string; trim?: string; shut?: string; roof?: string; porch?: boolean; seed?: number }) {
  const y = groundY(x, z), G = new THREE.Group(); G.position.set(x, y, z); G.rotation.y = ry; T.add(G);
  const wall = clap(o.wall, o.seed ?? 5), trim = flat(o.trim ?? "#f4efe4", 0.6), shut = o.shut ? flat(o.shut, 0.6) : null;
  box(G, o.d + 0.2, 0.7, o.w + 0.2, stone("#b9a58a", 3, 2), -o.d / 2, -0.5, 0);
  box(G, o.d, o.h, o.w, wall, -o.d / 2, 0.1, 0);
  roof(G, 0, -o.d, 0, o.w, o.h + 0.1, o.w * 0.36, shingle(o.roof ?? "#6e5a4c"), wall, 0.35);
  box(G, 0.6, 1.8, 0.6, K.brick(), -o.d * 0.5, o.h + 0.6, -o.w * 0.18);
  box(G, 0.1, 2.1, 0.95, K.oak("#7a4a26"), 0.02, 0.2, 0); box(G, 0.14, 0.14, 1.2, trim, 0.05, 2.3, 0); for (const s of [-1, 1]) box(G, 0.12, 2.2, 0.12, trim, 0.05, 0.2, s * 0.55);
  for (const s of [-1, 1]) winX(G, 0.0, 1.1, s * o.w * 0.3, 0.85, 1.25, trim, shut);
  if (o.h > 4.5) for (const s of [-1, 1]) winX(G, 0.0, 3.9, s * o.w * 0.25, 0.8, 1.1, trim, shut);
  for (const s of [-1, 1]) box(G, 0.16, o.h, 0.16, trim, 0.05, 0.1, s * (o.w / 2 - 0.05));
  if (o.porch) { const r = mesh(new THREE.BoxGeometry(2.4, 0.1, o.w * 0.8), shingle(o.roof ?? "#6e5a4c")); r.position.set(1.1, 2.75, 0); r.rotation.z = -0.15; G.add(r);
    box(G, 2.4, 0.25, o.w * 0.8, planks("#b48a5a"), 1.2, 0.0, 0); for (const s of [-1, 1]) box(G, 0.14, 2.6, 0.14, trim, 2.2, 0.2, s * o.w * 0.38); }
  return G;
}
/** a picket fence along a line (pickets are a row of lines, fine) */
function fenceLine(T: O3, a: [number, number], b: [number, number], m: THREE.Material) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ry = Math.atan2(b[0] - a[0], b[1] - a[1]), G = new THREE.Group(); G.position.set(a[0], groundY(a[0], a[1]), a[1]); G.rotation.y = ry; T.add(G);
  box(G, 0.05, 0.07, L, m, 0, 0.75, L / 2); box(G, 0.05, 0.07, L, m, 0, 0.3, L / 2);
  for (let t = 0; t <= L; t += 0.32) box(G, 0.04, 1.05, 0.09, m, 0.05, 0, t);
}
/** the freight wagon parked on Front Street: blue bed with plank sides, red wheels and running gear, tongue down */
function wagon(T: O3, x: number, z: number, ry: number) {
  const G = new THREE.Group(); G.position.set(x, PL + 0.02, z); G.rotation.y = ry; T.add(G);
  const blue = wood({ base: "#2f5f9c", metres: 1.2, width: 0.22, len: 0, nails: false, grain: 0.3, edge: 0.18, seed: 6 }), red = flat("#c0392b", 0.6);
  box(G, 1.5, 0.12, 4.0, planks("#b48a5a"), 0, 1.0, 0); for (const s of [-1, 1]) box(G, 0.08, 0.7, 4.0, blue, s * 0.76, 1.0, 0); for (const s of [-1, 1]) box(G, 1.6, 0.7, 0.08, blue, 0, 1.0, s * 2.0);
  for (const s of [-1, 1]) { box(G, 0.12, 0.12, 4.0, red, s * 0.5, 0.82, 0); }
  for (const [zz, r] of [[1.35, 0.52], [-1.35, 0.72]] as [number, number][]) { box(G, 1.9, 0.12, 0.12, red, 0, r - 0.06, zz); for (const s of [-1, 1]) wheel(G, s * 0.98, r, zz, r, red, 12); }
  pole(G, [0, 0.5, 1.4], [0, 0.08, 4.4], 0.06, red); box(G, 0.5, 0.08, 0.1, red, 0, 0.06, 4.2);
  crate(G, 0.2, 1.12, -0.9, 0.8, 0.1); barrel(G, -0.3, 1.12, 0.4); sack(G, 0.3, 1.12, 1.2, 0.4);
  // a canvas bonnet on bows
  const bon = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 2.6, 12, 1, true, -Math.PI / 2, Math.PI), flat("#f3ead6", 0.9)); bon.rotation.x = Math.PI / 2; bon.rotation.y = Math.PI; bon.position.set(0, 1.7, -0.6);
  bon.material = once("bonnet", () => { const m = flatPaint("#f3ead6", 0.9); m.side = THREE.DoubleSide; return m; }); G.add(bon);
  for (const zz of [-1.9, 0.7]) { const t = mesh(new THREE.TorusGeometry(0.87, 0.04, 5, 14, Math.PI), K.oak("#7a4a26")); t.position.set(0, 1.7, zz); G.add(t); }
  return G;
}

function town(ropes: Ropes, wires: Wires) {
  const T = new THREE.Group(), face = TOWN.face;
  // the street, the levee and the bulkhead along the water
  const st = new THREE.Mesh(new THREE.PlaneGeometry(-38.0 - face, 196), dirtMat()); st.rotation.x = -Math.PI / 2; st.position.set((face + -38.0) / 2, PL + 0.025, 274); st.receiveShadow = true; T.add(st);
  for (let z = 186; z < 368; z += 2.2) { if (z > TOWN.wharf.z0 - 1 && z < TOWN.wharf.z1 + 1) continue; cyl(T, 0.17, 0.19, PL + 1.2, K.board("#6e5236"), -37.6, -1.1, z, 7); }
  box(T, 0.18, 0.5, 182, K.oak("#6a4a30"), -37.55, PL - 0.4, 277); box(T, 0.4, 1.9, 182, planks("#9a7650"), -37.9, -0.3, 277);
  // the boardwalk in front of the buildings
  for (const [z0, z1] of [[178, 263.6], [280.4, 328]]) { box(T, 3.0, 0.3, z1 - z0, planks("#c49a68"), face + 1.5, PL, (z0 + z1) / 2); box(T, 0.16, 0.34, z1 - z0, K.oak("#7a5236"), face + 3.0, PL - 0.04, (z0 + z1) / 2); }
  // the buildings, south to north
  const S = (lines: string[], bg: string, fg = "#f6e7bf") => signTex(lines, { bg, fg });
  const fronts: Front[] = [
    { z0: 180, z1: 194, stories: 2, wall: "#b8402e", trim: "#f4efe4", sign: S(["LIVERY & FEED"], "#2f4a3a"), open: true, seed: 3 },
    { z0: 196, z1: 207.5, stories: 2, wall: "#e8b84a", trim: "#f4efe4", shut: "#2f7a4f", sign: img("sign_store.png"), awning: "stripes", seed: 4 },
    { z0: 209.5, z1: 218, stories: 1, wall: "#d9c9a3", trim: "#7a3b2a", sign: img("sign_assay.png"), awning: "roof", seed: 5 },
    { z0: 220, z1: 238, stories: 3, wall: "#86b7d8", trim: "#f4efe4", shut: "#6a2c5a", sign: img("sign_hotel.png"), signW: 8.2, awning: "veranda", seed: 6 },
    { z0: 245, z1: 252.5, stories: 1, wall: "#e9e2d0", trim: "#2f5a8a", sign: S(["TELEGRAPH", "OFFICE"], "#2f5a8a"), awning: "roof", seed: 7 },
    { z0: 254.5, z1: 263, stories: 2, wall: "#d9734a", trim: "#f4efe4", shut: "#24365e", sign: S(["DRY GOODS"], "#24365e"), awning: "roof", seed: 8 },
    { z0: 281.5, z1: 292, stories: 2, wall: "#4fa89a", trim: "#f4efe4", shut: "#b8402e", sign: S(["SALOON"], "#7a2e22"), awning: "veranda", seed: 9 },
    { z0: 294, z1: 301.5, stories: 1, wall: "#e39aa4", trim: "#f4efe4", sign: S(["BOOTS & SHOES"], "#5a2e4a"), awning: "stripes", seed: 10 },
    { z0: 303.5, z1: 311, stories: 2, wall: "#f0dc8c", trim: "#7a3b2a", shut: "#7a3b2a", sign: S(["BAKERY"], "#7a3b2a"), awning: "roof", seed: 11 },
    { z0: 313.5, z1: 326, stories: 1, wall: "#9a6a44", trim: "#e9d9b8", sign: S(["BLACKSMITH"], "#3a3a44"), open: true, awning: "none", seed: 12 },
  ];
  for (const f of fronts) falseFront(T, f);
  goldenFleeceBank(T);
  freightShed(T);
  wharf(T, ropes);
  // hitching rails, lamp posts, the wagon, barrels and crates along the street
  for (const [z0, z1] of [[199, 205], [212, 216], [284, 290], [305, 309]]) hitchRail(T, face + 5.2, PL, z0, z1);
  for (const z of [190, 216, 242, 300, 322]) lampPost(T, face + 3.3, PL + 0.3, z, 3.4);
  wagon(T, -50.5, 228, 0.1);
  for (const [x, z] of [[face + 2.2, 206.4], [face + 2.5, 236.8], [face + 2.2, 291]]) barrel(T, x, PL + 0.3, z);
  crate(T, face + 2.3, PL + 0.3, 219.0, 0.7, 0.3); crate(T, -44.6, PL, 245.6, 0.8, 0.1); crate(T, -44.0, PL, 246.5, 0.7, 0.6);
  // telegraph poles along the street (east side) into the telegraph office
  const tp: V3[] = [[-46.4, PL, 249], [-46.4, PL, 226], [-46.4, PL, 203], [-46.4, PL, 180]]; telegraphLine(T, tp, wires); wires.add([-46.4, PL + 6.58, 249 - 0.7], [face + 0.3, PL + 4.9, 249.2], 0.3); wires.add([-46.4, PL + 6.58, 249 + 0.7], [face + 0.3, PL + 4.9, 249.8], 0.3);
  // houses behind, the church on the rise
  const H: [number, number, number, Parameters<typeof house>[3]][] = [
    [-80, 200, 0, { w: 7, d: 8, h: 3.4, wall: "#f2ead8", shut: "#2f7a4f", porch: true }], [-82, 226, 0.1, { w: 8, d: 9, h: 5.6, wall: "#e6b85a", shut: "#7a3b2a", seed: 6 }],
    [-84, 318, -0.08, { w: 7.5, d: 8, h: 3.6, wall: "#a9cfe0", shut: "#24365e", porch: true, seed: 7 }], [-88, 340, 0.05, { w: 8, d: 9, h: 5.4, wall: "#f2ead8", shut: "#b8402e", seed: 8 }],
    [-118, 214, 0.2, { w: 7, d: 8, h: 3.4, wall: "#d98a6a", seed: 9 }], [-124, 248, -0.1, { w: 8, d: 8, h: 3.6, wall: "#f0e2b0", shut: "#2f7a4f", porch: true, seed: 10 }],
    [-112, 352, 0.15, { w: 7, d: 8, h: 3.4, wall: "#e9e2d0", shut: "#2f5a8a", seed: 11 }], [-130, 300, 0, { w: 7.5, d: 8, h: 5.2, wall: "#c4dcb8", shut: "#7a3b2a", seed: 12 }],
    [-79, 362, 0, { w: 7, d: 8, h: 3.4, wall: "#f2c6a0", shut: "#2f7a4f", porch: true, seed: 13 }],
  ];
  for (const [x, z, ry, o] of H) house(T, x, z, ry, o);
  church(T, -101, 282);
  fenceLine(T, [-76.5, 195], [-76.5, 206], K.white()); fenceLine(T, [-80.5, 312], [-80.5, 324], K.white()); fenceLine(T, [-75.5, 356], [-75.5, 368], K.white());
  return T;
}

// =====================================================================================================================
// the farm, the woodyard and things on the water (east bank, downstream)
// =====================================================================================================================
function barn(F: O3, x: number, z: number, ry: number) {
  const y = groundY(x, z), G = new THREE.Group(); G.position.set(x, y, z); G.rotation.y = ry; F.add(G);
  const red = boards("#bf3a2c", 21), trim = flat("#f6f1e6", 0.6), w = 11, dep = 18, h = 5.6;
  box(G, dep + 0.3, 0.8, w + 0.3, stone("#a99a86", 9, 2), -dep / 2, -0.6, 0);
  box(G, dep, h, w, red, -dep / 2, 0.2, 0);
  roof(G, 0, -dep, 0, w, h + 0.2, 4.6, shingle("#5f6672"), red, 0.5);
  // the big doors on the front gable with white frames and X braces, the hayloft door and its hood
  const dw = 4.6, dh = 4.0;
  for (const s of [-1, 1]) { const zz = s * dw / 4; box(G, 0.12, dh, dw / 2 - 0.05, boards("#a8322a", 22), 0.06, 0.2, zz);
    for (const [a, b] of [[[0.14, 0.3, zz - dw / 4 + 0.15], [0.14, dh + 0.1, zz + dw / 4 - 0.15]], [[0.14, dh + 0.1, zz - dw / 4 + 0.15], [0.14, 0.3, zz + dw / 4 - 0.15]]] as [V3, V3][]) beam(G, a, b, 0.14, trim);
    box(G, 0.16, 0.16, dw / 2, trim, 0.14, 0.2 + dh / 2, zz); }
  box(G, 0.18, 0.2, dw + 0.4, trim, 0.12, 0.2 + dh, 0); for (const s of [-1, 1]) box(G, 0.18, dh, 0.2, trim, 0.12, 0.2, s * (dw / 2 + 0.1));
  box(G, 0.12, 1.6, 1.6, boards("#a8322a", 23), 0.06, h + 0.9, 0); box(G, 0.16, 0.14, 1.9, trim, 0.12, h + 2.5, 0); for (const s of [-1, 1]) box(G, 0.16, 1.7, 0.14, trim, 0.12, h + 0.85, s * 0.88);
  beam(G, [0.14, h + 0.9, -0.8], [0.14, h + 2.5, 0.8], 0.1, trim);
  box(G, 1.4, 0.16, 0.2, K.oak("#7a4a26"), 0.6, h + 3.6, 0);
  // corner trim, small windows on the side, a cupola with a vane on the ridge
  for (const s of [-1, 1]) for (const xx of [0.0, -dep]) box(G, 0.2, h, 0.2, trim, xx + (xx === 0 ? 0.02 : -0.02), 0.2, s * (w / 2 + 0.02));
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { box(G, 1.0, 0.9, 0.08, K.glass(), -4 - i * 5, 2.6, s * (w / 2 + 0.02)); box(G, 1.24, 0.12, 0.12, trim, -4 - i * 5, 3.5, s * (w / 2 + 0.05)); box(G, 1.24, 0.12, 0.12, trim, -4 - i * 5, 2.48, s * (w / 2 + 0.05)); }
  const cu = new THREE.Group(); cu.position.set(-dep / 2, h + 0.2 + 4.4, 0); G.add(cu);
  box(cu, 1.6, 1.3, 1.6, red, 0, 0, 0); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) bx(cu, 0.06, 0.08, 1.2, trim, s * 0.81, 0.25 + k * 0.32, 0, 0, 0, s * 0.4);
  const cr = mesh(new THREE.ConeGeometry(1.35, 1.1, 4), shingle("#5f6672")); cr.position.y = 1.85; cr.rotation.y = Math.PI / 4; cu.add(cr);
  cyl(cu, 0.035, 0.035, 1.1, iron(), 0, 2.3, 0, 6); const ar = new THREE.Shape(); ar.moveTo(-0.55, 0); ar.lineTo(0.35, 0); ar.lineTo(0.35, 0.12); ar.lineTo(0.6, -0.04); ar.lineTo(0.35, -0.2); ar.lineTo(0.35, -0.08); ar.lineTo(-0.55, -0.08); ar.closePath();
  const av = mesh(new THREE.ExtrudeGeometry(ar, { depth: 0.03, bevelEnabled: false }), iron()); av.position.set(0, 3.1, 0); cu.add(av);
  return G;
}
function farmhouse(F: O3, x: number, z: number, ry: number) {
  house(F, x, z, ry, { w: 10, d: 8, h: 5.6, wall: "#f4efe4", shut: "#2f7a4f", roof: "#5f6672", porch: true, seed: 14 });
}
/** a worm (zig-zag) rail fence from a to b: split rails stacked five high, crossing at the corners */
function wormFence(F: O3, a: [number, number], b: [number, number]) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), dir = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], nrm = [-dir[1], dir[0]], n = Math.max(1, Math.round(L / 3.1)), m = K.oak("#9a7a58");
  for (let i = 0; i < n; i++) { const t0 = (i / n) * L, t1 = ((i + 1) / n) * L, o0 = (i % 2 ? 0.45 : -0.45), o1 = -o0;
    const p0: [number, number] = [a[0] + dir[0] * t0 + nrm[0] * o0, a[1] + dir[1] * t0 + nrm[1] * o0], p1: [number, number] = [a[0] + dir[0] * t1 + nrm[0] * o1, a[1] + dir[1] * t1 + nrm[1] * o1];
    const y0 = groundY(p0[0], p0[1]), y1 = groundY(p1[0], p1[1]);
    for (let k = 0; k < 5; k++) beam(F, [p0[0] - dir[0] * 0.25, y0 + 0.12 + k * 0.24 + (i % 2) * 0.12, p0[1] - dir[1] * 0.25], [p1[0] + dir[0] * 0.25, y1 + 0.12 + k * 0.24 + ((i + 1) % 2) * 0.12, p1[1] + dir[1] * 0.25], 0.11, m); }
}
/** an American farm windmill (a Halladay-style wheel on a timber tower with a tail vane); returns the wheel to spin */
function windmill(F: O3, x: number, z: number, ry: number) {
  const y = groundY(x, z), G = new THREE.Group(); G.position.set(x, y, z); G.rotation.y = ry; F.add(G);
  const m = K.oak("#c9a476"), h = 10;
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) beam(G, [sx * 1.6, 0, sz * 1.6], [sx * 0.4, h, sz * 0.4], 0.16, m);
  for (let k = 1; k < 4; k++) { const t = k / 4, r = lerp(1.6, 0.4, t), yy = h * t; for (const [ax, az, bx2, bz] of [[-r, -r, r, -r], [r, -r, r, r], [r, r, -r, r], [-r, r, -r, -r]]) beam(G, [ax, yy, az], [bx2, yy, bz], 0.1, m); }
  for (let k = 0; k < 3; k++) { const t0 = k / 4, t1 = (k + 1) / 4, r0 = lerp(1.6, 0.4, t0), r1 = lerp(1.6, 0.4, t1); beam(G, [-r0, h * t0, -r0], [r1, h * t1, -r1], 0.07, m); beam(G, [r0, h * t0, r0], [-r1, h * t1, r1], 0.07, m); }
  box(G, 1.2, 0.2, 1.2, K.oak("#8a6a4a"), 0, h, 0);
  const W = new THREE.Group(); W.position.set(0.9, h + 0.9, 0); G.add(W);
  const hub = mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.4, 10), iron()); hub.rotation.z = Math.PI / 2; W.add(hub);
  const blade = flat("#f2ead8", 0.7);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; const b = mesh(new THREE.BoxGeometry(0.04, 2.1, 0.34), blade); b.position.set(0, Math.cos(a) * 1.5, Math.sin(a) * 1.5); b.rotation.set(a, 0.35, 0, "XYZ"); W.add(b); }
  for (const r of [0.55, 2.4]) { const t = mesh(new THREE.TorusGeometry(r, 0.035, 5, 28), K.red()); t.rotation.y = Math.PI / 2; W.add(t); }
  box(G, 2.6, 0.08, 0.08, iron(), -0.4, h + 0.86, 0);
  const vane = new THREE.Shape(); vane.moveTo(0, -0.5); vane.lineTo(1.8, -0.7); vane.lineTo(1.8, 0.7); vane.lineTo(0, 0.5); vane.closePath();
  const vm = mesh(new THREE.ExtrudeGeometry(vane, { depth: 0.04, bevelEnabled: false }), K.red()); vm.position.set(-0.6, h + 0.9, -0.02); vm.rotation.y = Math.PI; G.add(vm);
  return W;
}
const hayGeo = () => once("hay", () => { const pr: THREE.Vector2[] = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pr.push(new THREE.Vector2(2.1 * Math.pow(Math.sin(Math.PI * 0.5 * (1 - t) + 0.25), 0.9) * (1 - 0.9 * t ** 3), t * 4.2)); } pr.unshift(new THREE.Vector2(0, 0)); pr.push(new THREE.Vector2(0, 4.2)); return new THREE.LatheGeometry(pr, 12); });
function haystack(F: O3, x: number, z: number, s: number) {
  const y = groundY(x, z), m = once("haym", () => { const t = canvasTex(256, 256, (g) => { g.fillStyle = "#e6be5a"; g.fillRect(0, 0, 256, 256); const R = rng(4); for (let i = 0; i < 160; i++) { const x = R() * 256, y = R() * 256; g.strokeStyle = R() < 0.5 ? "rgba(170,120,40,0.45)" : "rgba(255,240,170,0.5)"; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 8, y + 22 + R() * 20); g.stroke(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 2); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }); });
  const o = mesh(hayGeo(), m); o.position.set(x, y - 0.1, z); o.scale.setScalar(s); F.add(o); cyl(F, 0.05, 0.06, 1.3, K.oak("#7a5a3c"), x, y + 4.0 * s, z, 5);
}
/** corn: a stalk with two leaves and a tassel (rows of them make lines, not dots) */
const cornGeo = () => once("corn", () => mergeParts([
  { g: new THREE.CylinderGeometry(0.03, 0.05, 2.2, 3, 1, true), m: M4(0, 1.1), c: "#6f9a3a" },
  { g: new THREE.ConeGeometry(0.1, 1.1, 3, 1, true), m: M4(0.32, 1.25, 0, 0, 0, -1.0, 1, 1, 0.35), c: "#86b048" }, { g: new THREE.ConeGeometry(0.1, 1.0, 3, 1, true), m: M4(-0.3, 1.6, 0.05, 0, 0.3, 1.05, 1, 1, 0.35), c: "#7aa842" },
  { g: new THREE.ConeGeometry(0.09, 0.9, 3, 1, true), m: M4(0.05, 0.9, 0.3, 1.0, 0, 0, 1, 1, 0.35), c: "#86b048" },
  { g: new THREE.ConeGeometry(0.08, 0.5, 3, 1, true), m: M4(0, 2.4), c: "#e3c25e" },
]));
function farm(F: O3) {
  const out = { wheel: null as THREE.Group | null };
  barn(F, 96, -238, -2.25);
  farmhouse(F, 74, -186, Math.PI + 0.35);
  out.wheel = windmill(F, 84, -208, 0.6);
  for (const [x, z, s] of [[112, -204, 0.95], [119, -214, 0.85], [108, -219, 0.8], [124, -200, 0.75]] as V3[]) haystack(F, x, z, s);
  // fences: along the river side of the farm and round the cornfield
  wormFence(F, [52, -342], [52, -160]); wormFence(F, [58, -341], [126, -341]); wormFence(F, [126, -341], [126, -266]); wormFence(F, [58, -266], [126, -266]);
  // a cart track from the farmhouse down to the bank, and on to the barn
  F.add(ribbon([[45, -170], [56, -175], [68, -184]], 1.8)); F.add(ribbon([[78, -194], [84, -214], [88, -230]], 1.8));
  return out;
}
function cornfield() {
  const pts: { x: number; y: number; z: number; s: V3; ry: number }[] = [], R = rng(12);
  for (let z = -336; z < -272; z += 2.0) for (let x = 62; x < 122; x += 1.0) pts.push({ x: x + (R() - 0.5) * 0.2, y: groundY(x, z) - 0.05, z: z + (R() - 0.5) * 0.15, s: [1, 0.85 + R() * 0.3, 1], ry: R() * TAU });
  return instanced(cornGeo(), facet("#ffffff", 0.85), pts, 40);
}

/** cordwood ranks: long faces painted as stacked round logs (bands, no end rings), short ends as split wedges */
const cordMats = () => once("cord", () => {
  const end = canvasTex(512, 512, (g) => { g.fillStyle = "#5a3a22"; g.fillRect(0, 0, 512, 512); const R = rng(7);
    for (let row = 0; row < 5; row++) { let x = -20 + R() * 20; while (x < 512) { const w = 70 + R() * 50, y0 = row * 102 + 6, h = 90; const c = ["#e2b27a", "#d49a5e", "#ecc48c", "#c98a50"][Math.floor(R() * 4)];
      g.fillStyle = c; g.beginPath(); const tri = R() < 0.5; if (tri) { g.moveTo(x + 4, y0 + h); g.lineTo(x + w / 2 + (R() - 0.5) * 20, y0 + 4); g.lineTo(x + w - 4, y0 + h); } else { g.moveTo(x + 4, y0 + 8); g.lineTo(x + w - 6, y0 + 4); g.lineTo(x + w - 10, y0 + h); g.lineTo(x + 10, y0 + h - 4); } g.closePath(); g.fill();
      g.fillStyle = "rgba(255,240,210,0.25)"; g.fillRect(x + 10, y0 + 14, w * 0.3, 6); x += w + 4; } } });
  // the long faces: round logs lying along the rank, each a band shaded light on top and dark underneath, with a few
  // butt joints (short vertical seams) so it reads as stacked lengths of wood
  const side = canvasTex(512, 512, (g) => { const R = rng(9), n = 6, bh = 512 / n;
    for (let row = 0; row < n; row++) { const y0 = row * bh, c = ["#8a5a36", "#7a4e30", "#946640", "#6e4628", "#86583a", "#7e5232"][row];
      const gr = g.createLinearGradient(0, y0, 0, y0 + bh); gr.addColorStop(0, "#4a2e1a"); gr.addColorStop(0.12, c); gr.addColorStop(0.35, "#b0804e"); gr.addColorStop(0.6, c); gr.addColorStop(0.92, "#4a2e1a"); gr.addColorStop(1, "#2e1c10");
      g.fillStyle = gr; g.fillRect(0, y0, 512, bh);
      g.strokeStyle = "rgba(40,22,10,0.35)"; g.lineWidth = 3; for (let k = 0; k < 3; k++) { const yy = y0 + bh * (0.3 + 0.2 * k) + (R() - 0.5) * 6; g.beginPath(); g.moveTo(0, yy); for (let x = 0; x <= 512; x += 64) g.lineTo(x, yy + Math.sin(x * 0.02 + row) * 3); g.stroke(); }
      let x = R() * 200; while (x < 512) { g.fillStyle = "#2e1c10"; g.fillRect(x, y0 + 4, 6, bh - 8); g.fillStyle = "#d8a870"; g.fillRect(x + 6, y0 + 8, 5, bh - 16); x += 180 + R() * 220; } } });
  for (const t of [end, side]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  return { end: new THREE.MeshStandardMaterial({ map: end, roughness: 0.9 }), side: new THREE.MeshStandardMaterial({ map: side, roughness: 0.9 }), top: flat("#6e4a30", 0.9) };
});
function cordRank(p: O3, x: number, y: number, z: number, len: number, h = 1.25, ry = 0) {
  const M = cordMats(), g = new THREE.BoxGeometry(1.2, h, len), uv = g.attributes.uv;
  // uv in metres: the long faces (±x) show round logs lying along the rank, the short ends (±z) the split wedges
  for (let i = 0; i < uv.count; i++) { const f = Math.floor(i / 4); const sx = f < 2 ? len : f < 4 ? 1.2 : 1.2, sy = f < 2 ? h : f < 4 ? len : h; uv.setXY(i, uv.getX(i) * sx / (f < 2 ? 2.4 : 1.6), uv.getY(i) * sy / (f < 2 ? 1.3 : 1.6)); }
  const o = mesh(g, [M.side, M.side, M.top, M.top, M.end, M.end]); o.position.set(x, y + h / 2, z); o.rotation.y = ry; p.add(o);
  for (const s of [-1, 1]) for (const dx of [-0.5, 0.5]) { const st = mesh(new THREE.BoxGeometry(0.12, h + 0.4, 0.12), K.oak("#6a4a30")); st.position.set(x + dx * Math.cos(ry) + s * (len / 2 + 0.07) * Math.sin(ry), y + (h + 0.4) / 2, z - dx * Math.sin(ry) + s * (len / 2 + 0.07) * Math.cos(ry)); st.rotation.y = ry; p.add(st); }
}
function woodyard(F: O3, ropes: Ropes) {
  const G = new THREE.Group(); F.add(G); const y = PL + 0.02;
  // a plank landing stage on piles out to the channel
  const dk = planks("#b48a5a"), pile = K.board("#6e5236");
  box(G, 6.0, 0.2, 9.0, dk, 38.5, 1.15, 8);
  for (const z of [4, 8, 12]) for (const x of [36, 39, 41.4]) cyl(G, 0.16, 0.18, 3.2, pile, x, -1.9, z, 7);
  box(G, 0.26, 0.3, 9.2, K.oak("#5e4027"), 35.5, 0.95, 8);
  // cordwood ranks along the bank (long faces to the river, so the boats see stacked logs)
  for (const [x, z, len] of [[46.0, -6, 6], [46.0, 1.5, 6], [47.6, 13, 7], [49.0, 22, 6], [49.6, -2.5, 5]] as V3[]) cordRank(G, x, groundY(x, z), z, len, 1.7, 0);
  // the woodcutter's shack, a sawbuck, a chopping block with an axe, a wheelbarrow
  const S = new THREE.Group(); S.position.set(58, groundY(58, 6), 6); S.rotation.y = 0.15; G.add(S);
  box(S, 4.5, 2.8, 4.0, boards("#a07048", 30), 0, 0, 0); const r = mesh(new THREE.BoxGeometry(5.2, 0.14, 4.8), shingle("#6e5a4c")); r.position.set(0, 3.15, 0); r.rotation.z = 0.18; S.add(r);
  box(S, 0.1, 2.0, 0.9, K.oak("#6a3e22"), -2.27, 0, 0.6); winX(S, -2.25, 1.1, -0.9, 0.7, 0.8, flat("#e9d9b8"), null); cyl(S, 0.1, 0.1, 1.6, iron(), 1.2, 3.0, -1, 8);
  signBoard(S, signTex(["WOOD YARD"], { bg: "#2f6a48" }), 3.4, 0.76, -2.45, 2.25, 0);
  const sbx = 54.5, sbz = -6; for (const s of [-1, 1]) { beam(G, [sbx - 0.45, groundY(sbx, sbz), sbz + s * 0.5], [sbx + 0.45, groundY(sbx, sbz) + 1.0, sbz + s * 0.5], 0.07, K.oak("#7a5a3c")); beam(G, [sbx + 0.45, groundY(sbx, sbz), sbz + s * 0.5], [sbx - 0.45, groundY(sbx, sbz) + 1.0, sbz + s * 0.5], 0.07, K.oak("#7a5a3c")); }
  pole(G, [sbx, groundY(sbx, sbz) + 0.85, sbz - 1.3], [sbx, groundY(sbx, sbz) + 0.85, sbz + 1.3], 0.16, K.board("#8a6a4a"));
  const cb = [53.0, groundY(53, 4), 4] as V3; cyl(G, 0.38, 0.42, 0.6, K.oak("#b48a5a"), cb[0], cb[1], cb[2], 9);
  pole(G, [cb[0] + 0.05, cb[1] + 0.62, cb[2]], [cb[0] + 0.55, cb[1] + 1.25, cb[2] + 0.3], 0.03, K.oak("#d8b078")); box(G, 0.04, 0.16, 0.24, K.iron(), cb[0] + 0.02, cb[1] + 0.56, cb[2] - 0.03);
  void y; void ropes;
  return G;
}

/** a flatboat moored at the east bank: a plank box hull with raked ends, a long cabin with a curved roof, a steering
 *  sweep, crates and barrels on deck; bow +z */
function flatboat() {
  const G = new THREE.Group(), hullM = boards("#8a6444", 40), L = 14, B = 4.6;
  box(G, B, 1.0, L - 2.4, hullM, 0, -0.4, 0);
  for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(B, 1.0, 1.6); const o = mesh(g, hullM); o.position.set(0, 0.1, s * (L / 2 - 0.65)); o.rotation.x = s * -0.55; G.add(o); }
  box(G, B + 0.1, 0.12, L - 1.6, planks("#b48a5a"), 0, 0.6, 0);
  box(G, B + 0.16, 0.16, L - 2.2, K.oak("#5e4027"), 0, 0.45, 0);
  const cab = boards("#a87850", 41); box(G, B - 0.6, 1.9, 8.4, cab, 0, 0.72, -0.8);
  const rg = new THREE.CylinderGeometry(2.6, 2.6, 8.8, 14, 1, false, -0.85, 1.7); rg.rotateX(-Math.PI / 2);
  const rf = mesh(rg, wood({ base: "#a8503a", metres: 1.4, width: 0.3, len: 0, nails: false, grain: 0.3, edge: 0.15, seed: 42 })); rf.position.set(0, 0.72 + 1.9 - 2.6 * Math.cos(0.85) + 0.04, -0.8); G.add(rf);
  box(G, 0.1, 1.6, 0.9, K.red(), 0, 0.72, 3.42 - 0.02); box(G, 0.9, 1.6, 0.1, K.red(), 0, 0.72, 3.42);
  winX(G, B / 2 - 0.3, 1.5, -2.5, 0.7, 0.6, flat("#e9d9b8"), null);
  cyl(G, 0.09, 0.09, 1.4, iron(), 1.0, 2.9, -3.6, 8);
  // the steering sweep on a post at the stern, side sweeps on the roof
  cyl(G, 0.12, 0.14, 2.4, K.oak("#6e4a2c"), 0, 0.6, -L / 2 + 0.9, 7);
  pole(G, [0, 3.0, -L / 2 + 0.9], [0.6, 2.2, -L / 2 - 7.0], 0.08, K.oak("#c9a476")); box(G, 0.1, 0.9, 2.0, K.oak("#c9a476"), 0.7, 1.6, -L / 2 - 6.4);
  for (const s of [-1, 1]) pole(G, [s * 1.4, 3.2, 2.2], [s * 1.6, 3.4, -4.4], 0.07, K.oak("#c9a476"));
  crate(G, 1.2, 0.66, 5.0, 0.8, 0.2); crate(G, -1.0, 0.66, 5.2, 0.7, -0.3); barrel(G, 0.2, 0.66, 5.6); barrel(G, -1.6, 0.66, -5.8); bale(G, 1.3, 0.66, -5.8, 0.1);
  return G;
}
/** a long pennant on a staff top at (x, y, z); returns the cloth to wave */
function pennant(p: O3, x: number, y: number, z: number, c = "#c8402e", L = 2.4) {
  const sh = new THREE.Shape(); sh.moveTo(0, 0.22); sh.lineTo(L, 0.02); sh.lineTo(L * 0.92, -0.04); sh.lineTo(0, -0.22); sh.closePath();
  const m = once("pen" + c, () => { const q = flatPaint(c, 0.7); q.side = THREE.DoubleSide; return q; });
  const H = new THREE.Group(); H.position.set(x, y, z); p.add(H); const o = new THREE.Mesh(new THREE.ShapeGeometry(sh, 4), m); o.castShadow = true; H.add(o);
  lathe(p, [[0.06, 0], [0.09, 0.08], [0, 0.16]], K.gold(), 8, x, y + 0.24, z);
  return H;
}
/** a keelboat: a long pointed hull, the cargo box with a cambered roof and walkways along its sides, a mast with a furled
 *  square sail, a steering sweep; bow +z */
function keelboat() {
  const G = new THREE.Group(), L = 17, B = 3.2, N = 28, prof = (t: number) => Math.pow(Math.sin(Math.PI * t), 0.55);
  const sh = new THREE.Shape(); for (let i = 0; i <= N; i++) { const t = i / N; sh.lineTo((B / 2) * prof(t), -L / 2 + L * t); } for (let i = N; i >= 0; i--) { const t = i / N; sh.lineTo((-B / 2) * prof(t), -L / 2 + L * t); }
  const g = new THREE.ExtrudeGeometry(sh, { depth: 1.2, bevelEnabled: false, curveSegments: 4 }); g.rotateX(Math.PI / 2); g.translate(0, 0.75, 0);
  G.add(mesh(g, [planks("#c29a66"), wood({ base: "#2f5f7a", metres: 1.2, width: 0.2, len: 0, nails: false, grain: 0.3, edge: 0.18, seed: 44 })]));
  const sg = new THREE.ExtrudeGeometry(sh, { depth: 0.14, bevelEnabled: false, curveSegments: 4 }); sg.rotateX(Math.PI / 2); sg.scale(1.03, 1, 1.01); sg.translate(0, 0.78, 0); G.add(mesh(sg, K.white()));
  const cb = boards("#c9a476", 45); box(G, B - 1.1, 1.5, 9.5, cb, 0, 0.75, -0.8);
  const rf = new THREE.CylinderGeometry(4, 4, 9.9, 12, 1, false, -0.27, 0.54); rf.rotateX(-Math.PI / 2); const r = mesh(rf, flat("#7a3a2a", 0.8)); r.position.set(0, 0.75 + 1.5 - 4 * Math.cos(0.27) + 0.04, -0.8); G.add(r);
  box(G, 0.9, 1.2, 0.08, K.red(), 0, 0.75, 3.96);
  // mast and the furled sail on its yard, a steering sweep
  cyl(G, 0.09, 0.12, 8.5, K.oak("#a07a52"), 0, 0.75, 5.0, 7); pole(G, [-1.8, 7.2, 5.1], [1.8, 7.2, 5.1], 0.07, K.oak("#a07a52"));
  const sail = mesh(new THREE.CylinderGeometry(0.2, 0.2, 3.4, 8), flat("#efe4cc", 0.9)); sail.rotation.z = Math.PI / 2; sail.position.set(0, 6.95, 5.2); G.add(sail);
  cyl(G, 0.1, 0.12, 1.6, K.oak("#6e4a2c"), 0, 0.75, -L / 2 + 1.0, 6); pole(G, [0, 2.3, -L / 2 + 1.0], [0.4, 1.4, -L / 2 - 6.0], 0.07, K.oak("#c9a476")); box(G, 0.08, 0.8, 1.8, K.oak("#c9a476"), 0.45, 0.9, -L / 2 - 5.4);
  crate(G, 0.4, 0.78, 6.6, 0.7, 0.2); barrel(G, -0.6, 0.78, -6.4);
  return G;
}
/** a channel daymark: a pile with a diamond board facing up and down the river */
function daymark(p: O3, x: number, z: number, red: boolean) {
  const G = new THREE.Group(); G.position.set(x, 0, z); p.add(G);
  cyl(G, 0.16, 0.2, 5.2, K.board("#6e5236"), 0, -1.4, 0, 7); box(G, 0.4, 0.14, 0.4, K.oak("#5e4027"), 0, 3.8, 0);
  const t = once("dm" + red, () => canvasTex(256, 256, (g) => { g.fillStyle = "#f4efe4"; g.fillRect(0, 0, 256, 256); g.fillStyle = red ? "#c8402e" : "#24365e"; g.fillRect(36, 36, 184, 184); g.fillStyle = "#f4efe4"; g.fillRect(36, 118, 184, 20); }));
  const b = mesh(new THREE.BoxGeometry(1.1, 1.1, 0.08), [flat("#f4efe4"), flat("#f4efe4"), flat("#f4efe4"), flat("#f4efe4"), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 })]);
  b.position.set(0, 2.6, 0); b.rotation.z = Math.PI / 4; G.add(b);
  return G;
}
/** a grey heron standing (bill toward +z): body, S-neck, black crest, yellow bill, stilt legs */
function heron(p: O3, x: number, y: number, z: number, ry: number) {
  const G = new THREE.Group(); G.position.set(x, y, z); G.rotation.y = ry; p.add(G);
  const grey = flat("#8ea2b8", 0.8), white = flat("#f2f2ee", 0.8), dark = flat("#2c3038", 0.7), yel = flat("#f0b030", 0.5);
  const b = mesh(lump(0.32, 1, 3, 0.04), grey); b.scale.set(0.75, 0.85, 1.5); b.position.set(0, 1.05, 0); b.rotation.x = 0.35; G.add(b);
  const pts = [new THREE.Vector3(0, 1.15, 0.32), new THREE.Vector3(0, 1.45, 0.38), new THREE.Vector3(0, 1.6, 0.25), new THREE.Vector3(0, 1.78, 0.36)];
  G.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.06, 6), white));
  const hd = mesh(lump(0.1, 1, 4, 0.02), white); hd.scale.set(0.9, 0.9, 1.4); hd.position.set(0, 1.82, 0.42); G.add(hd);
  const bl = mesh(new THREE.ConeGeometry(0.04, 0.34, 5), yel); bl.rotation.x = Math.PI / 2; bl.position.set(0, 1.81, 0.64); G.add(bl);
  pole(G, [0, 1.86, 0.36], [0, 1.9, 0.1], 0.02, dark);
  for (const s of [-1, 1]) pole(G, [s * 0.07, 0.9, -0.05], [s * 0.08, 0.0, 0.0], 0.022, flat("#c8a050", 0.6));
  box(G, 0.12, 0.06, 0.5, dark, 0, 1.12, -0.32).rotation.x = 0.4;
  return G;
}
/** a flat V bird (wings hinge at the body); returns [group, left wing, right wing] to flap */
function vbird(c = "#2a2c38") {
  const G = new THREE.Group(), m = once("bird" + c, () => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, fog: true }));
  const wing = (s: number) => { const sh = new THREE.Shape(); sh.moveTo(0, 0.12); sh.quadraticCurveTo(s * 0.45, 0.2, s * 1.0, -0.05); sh.quadraticCurveTo(s * 0.5, 0.02, 0, -0.12); sh.closePath();
    const o = new THREE.Mesh(new THREE.ShapeGeometry(sh, 4), m); o.rotation.x = -Math.PI / 2; const H = new THREE.Group(); H.add(o); G.add(H); return H; };
  const L = wing(-1), R = wing(1); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.02, 0.5, 5), m); b.rotation.x = Math.PI / 2; G.add(b);
  return { G, L, R };
}

// =====================================================================================================================
// the world
// =====================================================================================================================
export type World2 = {
  group: THREE.Group;
  /** the race reach's waterlines [west x, east x] (use shoreAt(z) elsewhere) */
  shoreX: [number, number];
  marks: Record<string, V3>;
  /** call every frame: the windmill turns, the birds fly and flap, moored boats bob */
  update: (t: number) => void;
};
export function riverWorld2(o: { seed?: number; town?: boolean; farm?: boolean; birds?: boolean } = {}): World2 {
  const W = new THREE.Group(), R = rng(o.seed ?? 7), ropes = new Ropes(); W.name = "riverWorld2";
  const named = <T extends THREE.Object3D>(o: T, n: string) => { o.name = n; return o; };
  W.add(named(terrain(), "terrain")); const BL = named(bluff(), "bluff"); W.add(BL); inkOutline(BL, { width: 0.06, min: 1.4, max: 4 });

  // ---------------- trees: riparian belts, woods, hill groves, pines on the high ground ----------------
  const trees: Inst[] = [], pick = <T>(a: T[]) => a[Math.floor(R() * a.length)];
  const free = (s: number, d: number, x: number, z: number) => {
    if (s < 0 && z > 168 && z < 392 && d < 150) return d > 106 && R() < 0.5;                                          // the town: a few behind it
    if (s < 0 && z > -440 && z < 175 && Math.abs(d - 16) < 4.5) return false;                                        // the river road
    if (s > 0 && z > -350 && z < -150 && d > 8 && d < 100) return false;                                             // the farm
    if (s > 0 && z > -300 && z < -165 && d > 5 && d < 16) return R() < 0.15;                                          // its river front
    if (s > 0 && z > -16 && z < 34 && d < 26) return false;                                                           // the woodyard
    if (s > 0 && spitK(s, z) > 0.3 && d < 14) return false;
    if (bluffK(s, z) > 0.2 && d < 14) return false;
    if (barK(s, z) > 0.3 && d < 26) return false;
    return true;
  };
  const lodOf = (d: number, z: number) => (d < 30 && z > -620 && z < 640 ? 0 : d < 210 && Math.abs(z) < 950 ? 1 : 2);
  const add = (k: TreeKind, s: number, d: number, z: number, sc: number) => { const x = shoreAt(z)[s < 0 ? 0 : 1] + s * d; if (!free(s, d, x, z)) return;
    trees.push({ k, x, y: groundY(x, z) - 0.25, z, s: sc, ry: R() * TAU, c: R() < 0.04 && k === "cotton" ? "#d8b040" : pick(LEAF[k]), lod: lodOf(d, z) }); };
  for (const s of [-1, 1]) {
    for (let z = -1350; z < 1350; z += 3.2 + R() * 4) {
      const near = Math.abs(z) < 760, g = fbm(z / 60, s * 9, 2, 61);
      // bank belt: willows close to the water, cottonwoods behind, bushes along the lip
      if (R() < 0.6) add(R() < 0.45 ? "willow" : "cotton", s, 5.5 + R() * 9, z, 0.8 + R() * 0.45);
      if (near && R() < 0.5) add("bush", s, 4.2 + R() * 3, z, 0.7 + R() * 0.6);
      if (R() < 0.3 + 0.35 * g) add(R() < 0.6 ? "cotton" : R() < 0.5 ? "oak" : "poplar", s, 18 + R() * 26, z, 0.85 + R() * 0.4);
      if (bluffK(s, z) > 0.5 && R() < 0.7) add("pine", s, 15 + R() * 30, z, 0.9 + R() * 0.4);
    }
    // woods and groves behind the bank: dense where a slow noise says "wood", open meadow elsewhere
    for (let i = 0; i < 1900; i++) { const z = -1300 + R() * 2600, d = 40 + Math.pow(R(), 1.6) * 1000, x = shoreAt(z)[s < 0 ? 0 : 1] + s * d;
      const wood_ = fbm(x / 130, z / 130, 3, 71) + (d < 200 ? 0.04 : 0); if (wood_ < 0.56 || !free(s, d, x, z)) continue;
      const y = groundY(x, z), k: TreeKind = y > 60 ? "pine" : d < 220 ? (R() < 0.55 ? "cotton" : R() < 0.7 ? "oak" : "pine") : R() < 0.7 ? "oak" : "pine";
      trees.push({ k, x, y: y - 0.4, z, s: 0.95 + R() * 0.5 + (d > 300 ? 0.4 : 0), ry: R() * TAU, c: pick(LEAF[k]), lod: lodOf(d, z) }); }
  }
  // groves on the landmark hills (pines on the upstream one), in clumps
  for (const [hx, hz, hr, hh] of HILLS) for (let c = 0; c < 9; c++) { const a = R() * TAU, rr = Math.sqrt(R()) * hr * 0.75, cx = hx + Math.cos(a) * rr, cz = hz + Math.sin(a) * rr;
    for (let i = 0; i < 7; i++) { const x = cx + (R() - 0.5) * 26, z = cz + (R() - 0.5) * 26, [l, r] = shoreAt(z), s = x < (l + r) / 2 ? -1 : 1, d = s < 0 ? l - x : x - r; if (d < 30 || !free(s, d, x, z)) continue;
      const k: TreeKind = hh > 60 || R() < 0.3 ? "pine" : R() < 0.7 ? "oak" : "cotton"; trees.push({ k, x, y: groundY(x, z) - 0.4, z, s: 1.0 + R() * 0.5, ry: R() * TAU, c: pick(LEAF[k]), lod: lodOf(d, z) }); } }
  // poplars by the farm and the church, a few big trees behind the town
  for (const [x, z] of [[66, -214], [68, -222], [70, -230], [128, -228], [131, -236], [134, -244]]) trees.push({ k: "poplar", x, y: groundY(x, z) - 0.2, z, s: 1.0 + R() * 0.2, ry: R() * TAU, c: pick(LEAF.poplar), lod: 1 });
  for (const [x, z] of [[-114, 268], [-116, 300], [-140, 270], [-142, 330]]) trees.push({ k: R() < 0.5 ? "poplar" : "cotton", x, y: groundY(x, z) - 0.2, z, s: 1.0, ry: R() * TAU, c: pick(LEAF.cotton), lod: 1 });
  W.add(named(forest(trees), "trees")); console.log("trees", trees.length, [0, 1, 2].map((l) => trees.filter((t) => t.lod === l).length).join("/"));

  // ---------------- the shore: reeds, rocks, tufts, driftwood, herons ----------------
  const reeds: { x: number; y: number; z: number; s: number; ry: number }[] = [], rocks: { x: number; y: number; z: number; s: V3; ry: number; c: string }[] = [], tufts: typeof reeds = [];
  for (const s of [-1, 1]) {
    for (let z = -760; z < 720; z += 9 + R() * 14) {
      if (s < 0 && z > 176 && z < 372) continue; if (s > 0 && z > -18 && z < 36) continue;
      const n = 3 + Math.floor(R() * 7), dz = R() * 6;
      if (fbm(z / 40, s * 5, 2, 81) > 0.42) for (let i = 0; i < n; i++) { const zz = z + dz + (R() - 0.5) * 7, d = -1.6 + R() * 2.6, x = shoreAt(zz)[s < 0 ? 0 : 1] + s * d; reeds.push({ x, y: Math.max(-0.4, groundY(x, zz)) - 0.05, z: zz, s: 0.8 + R() * 0.5, ry: R() * TAU }); }
      if (R() < 0.35) { const k = 1 + Math.floor(R() * 4); for (let i = 0; i < k; i++) { const zz = z + (R() - 0.5) * 6, d = -1.0 + R() * 3.2, x = shoreAt(zz)[s < 0 ? 0 : 1] + s * d, sc = 0.35 + R() * 0.7;
        rocks.push({ x, y: groundY(x, zz) + sc * 0.15, z: zz, s: [sc * (1 + R() * 0.6), sc, sc * (1 + R() * 0.4)], ry: R() * TAU, c: pick(["#9aa3ad", "#a89a86", "#8c96a2", "#b3a690"]) }); } }
      for (let i = 0; i < 3; i++) { const zz = z + R() * 10, d = 2.9 + R() * 2.6, x = shoreAt(zz)[s < 0 ? 0 : 1] + s * d; tufts.push({ x, y: groundY(x, zz) - 0.05, z: zz, s: 0.8 + R() * 0.8, ry: R() * TAU }); }
    }
  }
  W.add(named(instanced(reedGeo(), facet("#ffffff", 0.85), reeds, 120), "reeds"));
  W.add(named(instanced(rockGeo(), facet("#ffffff", 0.9), rocks, 200, { width: 0.04, min: 1.4, max: 4 }), "rocks"));
  W.add(named(instanced(tuftGeo(), facet("#ffffff", 0.9), tufts, 200), "tufts"));
  const DW = named(new THREE.Group(), "driftwood"); W.add(DW);
  const drift = flat("#c2ae92", 0.9);
  for (const [zz, s, d, L, ry] of [[-22, -1, 0.6, 6.5, 0.4], [44, -1, -0.4, 5, -0.3], [118, -1, 1.2, 7, 0.2], [-180, -1, 0.3, 6, -0.5], [-300, -1, 0.8, 5.5, 0.6], [-88, 1, 1.5, 7.5, -0.35], [-104, 1, 4.0, 5, 0.5], [-250, 1, 0.2, 6, 0.3], [150, 1, 0.5, 6, -0.4], [330, 1, 0.9, 5.5, 0.25], [-560, 1, 9, 8, 0.6], [-610, 1, 14, 6, -0.2]] as number[][]) {
    const x = shoreAt(zz)[s < 0 ? 0 : 1] + s * d, y = Math.max(-0.1, groundY(x, zz)) + 0.12;
    const G = new THREE.Group(); G.position.set(x, y, zz); G.rotation.y = ry; DW.add(G);
    const lg = mesh(new THREE.CylinderGeometry(0.2, 0.28, L, 7), drift); lg.rotation.x = Math.PI / 2; lg.rotation.z = 0.05; G.add(lg);
    pole(G, [0, 0.05, L * 0.2], [0.9, 0.5, L * 0.35], 0.08, drift); pole(G, [0, 0, -L * 0.25], [-0.7, 0.35, -L * 0.42], 0.07, drift);
    const rt = new THREE.Group(); rt.position.set(0, 0, -L / 2); G.add(rt); for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + 0.3; pole(rt, [0, 0, 0], [Math.cos(a) * 0.7, Math.sin(a) * 0.6, -0.4], 0.05, drift); }
  }
  heron(DW, -33.3, -0.28, 12, 2.4); heron(DW, -33.6, -0.25, 17, 0.9); heron(DW, 35.2, groundY(35.2, -95) - 0.02, -95, -2.0); heron(DW, 52, groundY(52, -560), -560, 1.2);
  bake(DW); inkOutline(DW, { width: 0.03, min: 1.6, max: 5 });

  // ---------------- the river road with telegraph poles (west bank, from the town downstream) ----------------
  const wires = new Wires(), road = named(new THREE.Group(), "road"); W.add(road);
  { const pl: [number, number][] = []; for (let z = 182; z >= -470; z -= 8) { const l = shoreAt(z)[0], x = l - 16 - (z < -400 ? (-400 - z) * 0.35 : 0); pl.push([x, z]); }
    road.add(ribbon(pl, 3.0));
    const tp: V3[] = []; for (let i = 3; i < pl.length; i += 3) { const [px, pz] = pl[i], x = px + 4.2; tp.push([x, groundY(x, pz), pz]); }
    telegraphLine(road, tp, wires);
    for (const k of [-0.7, 0.7]) wires.add([-46.4, PL + 6.58, 180 + k], [tp[0][0], tp[0][1] + 6.58, tp[0][2] + k], 0.25); }
  bake(road); inkOutline(road, { width: 0.03, min: 1.2, max: 3 });

  // ---------------- the town, the farm, the woodyard ----------------
  let wheel: THREE.Group | null = null;
  if (o.town !== false) { const T = named(town(ropes, wires), "town"); W.add(T); bake(T); inkOutline(T, { width: 0.035, min: 1.6, max: 5 }); }
  if (o.farm !== false) {
    const F = named(new THREE.Group(), "farm"); W.add(F); const wh = farm(F).wheel!; wheel = wh; woodyard(F, ropes); W.add(named(cornfield(), "corn"));
    // the windmill's wheel stays live (it turns): lift it out before baking
    wh.updateMatrixWorld(true); const host = new THREE.Group(); wh.getWorldPosition(host.position); wh.getWorldQuaternion(host.quaternion);
    wh.parent!.remove(wh); wh.position.set(0, 0, 0); wh.quaternion.identity(); host.add(wh); W.add(host); inkOutline(host, { width: 0.03, min: 1.4, max: 4 });
    bake(F); inkOutline(F, { width: 0.035, min: 1.6, max: 5 });
  }
  W.add(wires.mesh());

  // ---------------- on the water ----------------
  const water = named(new THREE.Group(), "water"); W.add(water);
  const fb = flatboat(); fb.position.set(37.6, 0, -152); fb.rotation.y = 0.04; water.add(fb);
  ropes.rope([37.6, 1.0, -145.5], [43.5, groundY(43.5, -141) + 0.6, -141], { sag: 0.35, r: 0.03 }); ropes.rope([37.6, 1.0, -158.5], [43.5, groundY(43.5, -163) + 0.6, -163], { sag: 0.35, r: 0.03 });
  const stakes = new THREE.Group(); W.add(stakes); for (const z of [-141, -163]) cyl(stakes, 0.1, 0.12, 1.0, K.oak("#6a4a30"), 43.5, groundY(43.5, z) - 0.3, z, 6);
  const rb = rowboat(); rb.position.set(-21.6, -0.18, 241.5); rb.rotation.y = 0.12; water.add(rb);
  ropes.rope([-21.4, 0.42, 243.5], [TOWN.wharf.x1 + 0.3, 0.2, 246.4], { sag: 0.25, r: 0.025 });
  const kb = keelboat(); kb.position.set(-31.3, -0.35, 208); kb.rotation.y = 0.02; water.add(kb);
  ropes.rope([-31.3, 0.9, 216.2], [-37.6, PL + 0.1, 219.5], { sag: 0.3, r: 0.03 }); ropes.rope([-31.3, 0.9, 199.8], [-37.6, PL + 0.1, 197], { sag: 0.3, r: 0.03 });
  const rb2 = rowboat("#b8402e"); rb2.position.set(36.2, -0.15, 15.5); rb2.rotation.y = -0.2; water.add(rb2);
  ropes.rope([36.0, 0.42, 17.5], [36.6, 1.3, 12.0], { sag: 0.3, r: 0.025 });
  const marksG = new THREE.Group(); W.add(marksG);
  for (const [z, s] of [[-300, -1], [-40, -1], [140, -1], [-380, 1], [130, 1], [420, 1]] as number[][]) daymark(marksG, shoreAt(z)[s < 0 ? 0 : 1] - s * 2.4, z, s < 0);
  bake(marksG); bake(stakes);
  for (const g of [fb, kb, marksG, stakes]) inkOutline(g, { width: 0.03, min: 1.6, max: 5 }); for (const g of [rb, rb2]) inkOutline(g, { width: 0.02, min: 1.6, max: 5 });

  W.add(ropes.mesh(ropeMat("#3a3330", { contrast: 0.15 }), false));

  // ---------------- birds ----------------
  const birds: { b: ReturnType<typeof vbird>; c: V3; r: number; w: number; ph: number; fl: number }[] = [];
  if (o.birds !== false) {
    const flock: V3 = [-10, 46, 150];
    for (let i = 0; i < 7; i++) { const b = vbird(); const k = Math.ceil(i / 2) * (i % 2 ? 1 : -1); b.G.scale.setScalar(1.3); W.add(b.G); birds.push({ b, c: [flock[0] + k * 3.2, flock[1] + Math.abs(k) * 0.4, flock[2] - Math.abs(k) * 3.0], r: 0, w: 0, ph: i * 0.7, fl: 3.2 }); }
    for (const [x, y, z, r] of [[20, 34, 60, 30], [-40, 28, -80, 22], [60, 40, -180, 35], [-20, 52, 320, 40], [30, 26, 220, 26]]) { const b = vbird("#333442"); b.G.scale.setScalar(0.9); W.add(b.G); birds.push({ b, c: [x, y, z], r, w: 0.12 + R() * 0.08, ph: R() * 6, fl: 4 + R() * 2 }); }
  }
  const bob: [THREE.Object3D, number, number][] = [[fb, 0, 0.6], [rb, -0.18, 1.7], [rb2, -0.15, 2.3], [kb, -0.35, 3.1]];
  // pennants on the derrick and over the freight shed
  const flags: THREE.Group[] = [];
  if (o.town !== false) { const P = new THREE.Group(); W.add(P); const fx = (-45.5 + -38.6) / 2 + 0.4, fy = PL + 0.02 + 4.4 + 1.2 + 3.4;
    flags.push(pennant(P, fx, fy + 0.9, 231 - 3.6, "#c8402e"), pennant(P, fx, fy + 0.9, 231 + 3.6, "#f0c040"), pennant(P, TOWN.wharf.x1 - 2.2, TOWN.wharf.y + 7.3, 294.5, "#2f5a8a", 3.0));
    for (const z of [231 - 3.6, 231 + 3.6]) cyl(P, 0.05, 0.05, 1.1, K.oak("#6a4a30"), fx, fy - 0.2, z, 6); }
  const update = (t: number) => {
    if (wheel) wheel.rotation.x = t * 1.6;
    for (const B of birds) { const flap = Math.sin(t * B.fl + B.ph) * 0.55;
      B.b.L.rotation.z = flap; B.b.R.rotation.z = -flap;
      if (B.r > 0) { const a = t * B.w + B.ph; B.b.G.position.set(B.c[0] + Math.cos(a) * B.r, B.c[1] + Math.sin(a * 2) * 1.5, B.c[2] + Math.sin(a) * B.r); B.b.G.rotation.y = -a; }
      else { B.b.G.position.set(B.c[0], B.c[1] + Math.sin(t * 0.7 + B.ph) * 0.3, B.c[2] + t * 9 - 60); B.b.G.rotation.y = 0; } }
    flags.forEach((f, i) => { f.rotation.y = 0.5 + 0.25 * Math.sin(t * 2.1 + i * 1.7) + 0.08 * Math.sin(t * 5.3 + i); f.scale.y = 1 + 0.12 * Math.sin(t * 6 + i * 2); });
    for (const [ob, y0, ph] of bob) { ob.position.y = y0 + 0.05 * Math.sin(t * 1.3 + ph); ob.rotation.z = 0.02 * Math.sin(t * 1.1 + ph * 2); }
  };
  update(0);

  const W_ = TOWN.wharf;
  const marks: Record<string, V3> = {
    /** where the Little Wren lies alongside the wharf (her centreline, bow +z): starboard side to the wharf edge */
    landing: [W_.x1 + 4.2, 0, 272], wharfEdge: [W_.x1, W_.y, 272], wharfDeck: [-30, W_.y, 272],
    bankDoor: TOWN.bankDoor, bankSteps: [-58.8, PL, 272], bankFront: [-30, 6, 272], street: [-52, PL, 260], hotel: [TOWN.face, PL, 229], freightShed: [-38.2, PL, 231],
    church: [-101, groundY(-101, 282), 282], farm: [96, groundY(96, -238), -238], barnDoor: [91, groundY(91, -232), -232], windmill: [84, groundY(84, -208), -208],
    woodyard: [41.5, 1.35, 8], flatboat: [37.6, 0.6, -152], sandSpit: [36, groundY(36, -95), -95], bluff: [60, PL + BLUFF_H, -640], sandbar: [58, groundY(58, -560), -560], heron: [-35, 0, 12],
  };
  return { group: W, shoreX: [RIVER.left, RIVER.right], marks, update };
}
