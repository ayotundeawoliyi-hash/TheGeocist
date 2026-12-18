// THE DIPPER: the sets, in a bright toy-like 3D look (patchwork fields of green and gold, round trees, puffy clouds,
// a painted asphalt runway, a white city far off), with the steamboat kit's light and ink. World metres, y up.
//   world():    terrain (flat airfield round the origin, rolling patchwork hills outside), runway along x at z = 0,
//               apron z -20..-70, hangars, tower, radar tower at RADAR, the border fence at x = BORDER, clouds, city.
//   H(x, z):    terrain height.  COURSE_Z: the line the jets fly along (z = 900).
//   jet(kind):  a jet, nose to +x, 14 m long, origin at its middle (gold: name band on the nose, setPink(k)).
//   radarRoom(), warRoom(): interiors.  missile(), splash(): the paint missile and its pink splash.
import * as THREE from "three";
import { box, cyl, mesh, rng, canvasTex, pbr } from "../barings/real";
import { flatPaint } from "../steamboat/kit/painted_wood";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type V3 = [number, number, number];
export const COURSE_Z = 900, BORDER = 1250, HILL = 200;
export const RADAR: V3 = [90, 0, -62];
/** the enemy radar on a hilltop past the border, looking back down the course (-x) */
export const ENEMY: V3 = [1540, 0, COURSE_Z - 20];
/** the war-room model is centred on this world point; 1 m of table = 260 m of land */
export const MODEL_C = [1180, COURSE_Z];
export const modelPt = (x: number, y: number, z: number): V3 => [(x - MODEL_C[0]) / 260, 1.02 + (y + H(x, z)) / 260, (z - MODEL_C[1]) / 260];
const memo = new Map<string, unknown>();
const once = <T>(k: string, f: () => T): T => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k) as T; };
const flat = (c: string, r = 0.75) => once("f" + c + r, () => flatPaint(c, r));
const sm = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ------------------------------------------------------------------ terrain
/** terrain height: flat airfield, then rolling hills; along the course z = COURSE_Z a row of round hills every 170 m */
export function H(x: number, z: number) {
  const r = Math.hypot(x * 0.75, z * 1.0);
  const out = sm(230, 420, r);
  const roll = 16 + 12 * Math.sin(x * 0.011 + 1.0) * Math.sin(z * 0.013 + 0.4) + 8 * Math.sin(x * 0.027 - z * 0.019);
  const dz = z - COURSE_Z;
  const row = 42 * Math.pow(0.5 - 0.5 * Math.cos((2 * Math.PI * (x - 40)) / HILL), 1.3) * (0.78 + 0.22 * Math.sin(x * 0.0041 + 0.7)) * (0.8 + 0.2 * Math.cos((2 * Math.PI * dz) / 300));
  const nearCourse = sm(420, 140, Math.abs(dz));
  return out * (roll * (1 - 0.7 * nearCourse) + row * nearCourse + 4);
}
// the patchwork: one big painted texture over the whole land (1 px ~ 1 m): wavy fields of greens and golds with
// furrow rows, darker hedge lines between fields, and short mown grass round the airfield
export const LAND = { x0: -1700, z0: -1900, size: 4400, n: 4096 };
const FIELD = ["#f4c92c", "#f0b820", "#f7d75a", "#e9c23a", "#d8b434", "#f2c040", "#ebb92e", "#5aa634", "#4c9a2e", "#6fb63c"].map((c) => new THREE.Color(c));
const fid = (x: number, z: number) => { const fx = Math.floor((x + 22 * Math.sin(z / 55)) / 64), fz = Math.floor((z + 20 * Math.sin(x / 70)) / 52); return [fx, fz, Math.abs(Math.sin(fx * 127.1 + fz * 311.7) * 43758.5) % 1]; };
export const landTex = () => once("land", () => {
  const { x0, z0, size, n } = LAND, c = document.createElement("canvas"); c.width = c.height = n;
  const g = c.getContext("2d")!, img = g.createImageData(n, n), D = img.data, k = size / n;
  const grass = new THREE.Color("#72c043"), grass2 = new THREE.Color("#63b23a");
  let prevRow = new Int32Array(n);
  for (let j = 0; j < n; j++) { const z = z0 + j * k; let prevId = -1; const row = new Int32Array(n);
    for (let i = 0; i < n; i++) { const x = x0 + i * k; const [fx, fz, h] = fid(x, z); const id = (fx * 7919 + fz * 104729) | 0; row[i] = id;
      const near = sm(300, 210, Math.hypot(x * 0.75, z));
      const col = FIELD[Math.floor(h * FIELD.length)]; let r = col.r, gg = col.g, b = col.b;
      // furrows: stripes across the field in its own direction
      const ang = h * 6.28, s = Math.sin((x * Math.cos(ang) + z * Math.sin(ang)) * 1.4); const f = 1 + 0.07 * s;
      r *= f; gg *= f; b *= f;
      if (near > 0) { const gm = (Math.floor(x / 9) + Math.floor(z / 9)) % 2 ? grass : grass2; r += (gm.r - r) * near; gg += (gm.g - gg) * near; b += (gm.b - b) * near; }
      const edge = (id !== prevId && i > 0) || (j > 0 && prevRow[i] !== id);
      if (edge && near < 0.5) { r = 0.22; gg = 0.42; b = 0.14; }
      prevId = id; const o = (j * n + i) * 4;
      D[o] = Math.min(255, Math.pow(r, 1 / 2.2) * 255); D[o + 1] = Math.min(255, Math.pow(gg, 1 / 2.2) * 255); D[o + 2] = Math.min(255, Math.pow(b, 1 / 2.2) * 255); D[o + 3] = 255; }
    prevRow = row; }
  g.putImageData(img, 0, 0);
  // thicken the hedge lines a touch
  g.globalCompositeOperation = "source-over";
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; return t; });

const detailTex = () => once("det", () => { const t = canvasTex(256, 256, (g) => {
  g.fillStyle = "#cccccc"; g.fillRect(0, 0, 256, 256); const r = rng(21);
  for (let i = 0; i < 2600; i++) { const x = r() * 256, y = r() * 256, l = 4 + r() * 10, v = 150 + r() * 105; g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 1.5 + r() * 2;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (r() - 0.5) * 4, y - l * 0.6, x + (r() - 0.5) * 6, y - l); g.stroke(); }
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; return t; });
export function terrain(size = 4400, seg = 640, cx = 500, cz = 300) {
  const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2); g.translate(cx, 0, cz);
  const p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i); p.setY(i, H(x, z));
    uv.setXY(i, (x - LAND.x0) / LAND.size, 1 - (z - LAND.z0) / LAND.size);
  }
  g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ map: landTex(), roughness: 0.95 });
  // close up the 1 m texture is soft: multiply a tiled painted-grass detail (world-space, 3 m tiles) that fades with distance
  const det = detailTex();
  m.onBeforeCompile = (sh) => {
    sh.uniforms.tDet = { value: det };
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp;").replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp; uniform sampler2D tDet;")
      .replace("#include <map_fragment>", "#include <map_fragment>\n{ float dd = length(vWp - cameraPosition); vec3 dt = texture2D(tDet, vWp.xz / 3.0).rgb; vec3 dt2 = texture2D(tDet, vWp.xz / 17.0).rgb; diffuseColor.rgb *= mix(dt * 1.25, vec3(1.0), smoothstep(40.0, 260.0, dd)) * mix(dt2 * 1.2, vec3(1.0), smoothstep(300.0, 1200.0, dd)); }");
  };
  const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.castShadow = true; return o;
}

/** split points into ~400 m chunks so each instanced mesh is frustum-culled on its own */
const chunks = <T extends number[]>(pts: T[], size = 400) => { const m = new Map<string, T[]>(); for (const p of pts) { const k = Math.floor(p[0] / size) + "," + Math.floor(p[1] / size); if (!m.has(k)) m.set(k, []); m.get(k)!.push(p); } return [...m.values()]; };
/** toy trees (instanced): a short trunk under a crown of three soft lobes, each tree its own shade of green */
export function forest(p: THREE.Object3D, n: number, seed: number, area: (r: () => number) => [number, number] | null, scale = 1) {
  const r = rng(seed), all: number[][] = [];
  for (let i = 0; i < n * 3 && all.length < n; i++) { const a = area(r); if (a) all.push([a[0], a[1], (0.7 + r() * 0.6) * scale, r()]); }
  const lobe = once("lobe", () => new THREE.IcosahedronGeometry(1, 2)), tg = once("trunkG", () => new THREE.CylinderGeometry(0.2, 0.32, 2, 6));
  const lm = once("lobeM", () => new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.85 })), tm = once("trunkM", () => new THREE.MeshStandardMaterial({ color: "#7a4e2a", roughness: 0.9 }));
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), C = new THREE.Color();
  const greens = ["#2f8a2e", "#3a9a34", "#47a83a", "#2a7a30", "#55b040", "#23702c"];
  for (const pts of chunks(all)) {
    const c1 = new THREE.InstancedMesh(lobe, lm, pts.length), c2 = new THREE.InstancedMesh(lobe, lm, pts.length), c3 = new THREE.InstancedMesh(lobe, lm, pts.length), trunk = new THREE.InstancedMesh(tg, tm, pts.length);
    pts.forEach(([x, z, s, h], i) => {
      const y = H(x, z);
      trunk.setMatrixAt(i, M.compose(P.set(x, y + 1 * s, z), Q, S.set(s, s, s)));
      c1.setMatrixAt(i, M.compose(P.set(x, y + 3.1 * s, z), Q, S.set(2.0 * s, 2.0 * s, 2.0 * s)));
      c2.setMatrixAt(i, M.compose(P.set(x - 0.9 * s, y + 3.9 * s, z + 0.5 * s), Q, S.set(1.45 * s, 1.4 * s, 1.45 * s)));
      c3.setMatrixAt(i, M.compose(P.set(x + 0.8 * s, y + 4.3 * s, z - 0.3 * s), Q, S.set(1.2 * s, 1.15 * s, 1.2 * s)));
      C.set(greens[Math.floor(h * greens.length)]); c1.setColorAt(i, C); C.offsetHSL(0, 0, 0.05); c2.setColorAt(i, C); C.offsetHSL(0, 0, 0.04); c3.setColorAt(i, C);
    });
    for (const o of [c1, c2, c3, trunk]) { o.castShadow = true; o.receiveShadow = true; o.computeBoundingSphere(); p.add(o); }
  }
}
/** clustered woods: sample round cluster centres, then trees round each */
export const woods = (centres: number, spread: number, avoid: (x: number, z: number) => boolean, seed = 13) => { const r0 = rng(seed), C: [number, number, number][] = [];
  for (let i = 0; i < centres; i++) C.push([-1100 + r0() * 3400, -1300 + r0() * 2900, 15 + r0() * spread]);
  return (r: () => number): [number, number] | null => { const c = C[Math.floor(r() * C.length)], a = r() * 6.283, d = Math.sqrt(r()) * c[2]; const x = c[0] + Math.cos(a) * d, z = c[1] + Math.sin(a) * d; return avoid(x, z) ? null : [x, z]; }; };

/** hedgerows: little bushes along the field edges */
export function hedges(p: THREE.Object3D, x0: number, x1: number, z0: number, z1: number, avoid: (x: number, z: number) => boolean, seed = 31) {
  const r = rng(seed), pts: number[][] = [], st = 6;
  for (let x = x0; x < x1; x += st) for (let z = z0; z < z1; z += st) {
    const a = fid(x, z), bx = fid(x + st, z), bz = fid(x, z + st);
    if ((a[0] !== bx[0] || a[1] !== bx[1] || a[0] !== bz[0] || a[1] !== bz[1]) && r() < 0.28 && !avoid(x, z)) pts.push([x + r() * 2, z + r() * 2, 1.7 + r() * 1.6]);
  }
  const g = new THREE.IcosahedronGeometry(1, 1), m = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.9 });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), C = new THREE.Color();
  for (const ch of chunks(pts)) { const im = new THREE.InstancedMesh(g, m, ch.length);
    ch.forEach(([x, z, s], i) => { im.setMatrixAt(i, M.compose(P.set(x, H(x, z) + s * 0.55, z), Q, S.set(s * 1.3, s, s * 1.3))); C.setHSL(0.28 + r() * 0.05, 0.5, 0.24 + r() * 0.07); im.setColorAt(i, C); });
    im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere(); p.add(im); }
}
/** round hay bales lying in the golden fields */
export function bales(p: THREE.Object3D, n: number, avoid: (x: number, z: number) => boolean, seed = 41) {
  const r = rng(seed), pts: number[][] = [];
  for (let i = 0; i < n * 6 && pts.length < n; i++) { const x = -1000 + r() * 3200, z = -1200 + r() * 2800; const h = fid(x, z)[2]; const ci = Math.floor(h * 10);
    if (ci < 7 && !avoid(x, z)) { const cx = x, cz = z, k = 2 + Math.floor(r() * 4); for (let j = 0; j < k; j++) pts.push([cx + j * 6 + r() * 2, cz + r() * 4, r() * 3]); } }
  const end = canvasTex(64, 64, (g) => { g.fillStyle = "#e9c04a"; g.fillRect(0, 0, 64, 64); g.strokeStyle = "#b8902a"; g.lineWidth = 2; g.beginPath(); for (let a = 0; a < 28; a += 0.2) g.lineTo(32 + Math.cos(a) * a * 1.1, 32 + Math.sin(a) * a * 1.1); g.stroke(); });
  const side = canvasTex(64, 64, (g) => { g.fillStyle = "#e3b844"; g.fillRect(0, 0, 64, 64); g.strokeStyle = "rgba(150,110,30,0.5)"; for (let y = 2; y < 64; y += 5) { g.beginPath(); g.moveTo(0, y); g.lineTo(64, y + 2); g.stroke(); } });
  const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.85, 0.85, 1.3, 18), [new THREE.MeshStandardMaterial({ map: side, roughness: 0.95 }), new THREE.MeshStandardMaterial({ map: end, roughness: 0.95 }), new THREE.MeshStandardMaterial({ map: end, roughness: 0.95 })], pts.length);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1), P = new THREE.Vector3(), E = new THREE.Euler();
  pts.forEach(([x, z, a], i) => { Q.setFromEuler(E.set(Math.PI / 2, a, 0, "YXZ")); im.setMatrixAt(i, M.compose(P.set(x, H(x, z) + 0.82, z), Q, S)); });
  im.castShadow = true; im.receiveShadow = true; p.add(im);
}
/** a farmstead: white house with a red roof, a red barn with white trim, a silo */
export function farm(p: THREE.Object3D, x: number, z: number, ry: number) {
  const G = new THREE.Group(); G.position.set(x, H(x, z) - 0.2, z); G.rotation.y = ry; p.add(G);
  const prism = (w: number, d: number, h: number, m: THREE.Material, y: number, px = 0) => { const sh = new THREE.Shape(); sh.moveTo(-d / 2 - 0.4, 0); sh.lineTo(0, h); sh.lineTo(d / 2 + 0.4, 0); sh.lineTo(-d / 2 - 0.4, 0);
    const g = new THREE.ExtrudeGeometry(sh, { depth: w + 0.8, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(px - w / 2 - 0.4, y, 0); G.add(mesh(g, m)); };
  const wtex = canvasTex(128, 64, (g) => { g.fillStyle = "#f6f2ea"; g.fillRect(0, 0, 128, 64); g.fillStyle = "#4a6a9a"; for (const x of [16, 52, 88]) { g.fillRect(x, 18, 18, 22); g.fillStyle = "#ffffff"; g.fillRect(x + 8, 18, 2, 22); g.fillStyle = "#4a6a9a"; } });
  box(G, 8, 5, 6, new THREE.MeshStandardMaterial({ map: wtex, roughness: 0.8 }), 0, 0, 0); prism(8, 6, 3, flat("#c8432e", 0.6), 5);
  box(G, 0.8, 2, 0.8, flat("#b0b0b0", 0.6), 2.4, 6, -1);
  const btex = canvasTex(128, 128, (g) => { g.fillStyle = "#b8352a"; g.fillRect(0, 0, 128, 128); g.fillStyle = "rgba(0,0,0,0.12)"; for (let x = 0; x < 128; x += 8) g.fillRect(x, 0, 2, 128);
    g.strokeStyle = "#ffffff"; g.lineWidth = 6; g.strokeRect(40, 56, 48, 72); g.beginPath(); g.moveTo(40, 56); g.lineTo(88, 128); g.moveTo(88, 56); g.lineTo(40, 128); g.stroke(); });
  box(G, 12, 7, 9, new THREE.MeshStandardMaterial({ map: btex, roughness: 0.8 }), 14, 0, 2); prism(12, 9, 4.5, flat("#5a5e66", 0.6), 7, 14);
  cyl(G, 2.2, 2.2, 13, flat("#d8dce2", 0.35), 22.5, 0, -2.5, 20); const dome = mesh(new THREE.SphereGeometry(2.2, 20, 10, 0, 6.3, 0, Math.PI / 2), flat("#c8432e", 0.5)); dome.position.set(22.5, 13, -2.5); G.add(dome);
  return G;
}
/** a white wind turbine; returns the rotor to spin */
export function turbine(p: THREE.Object3D, x: number, z: number, ry: number) {
  const y = H(x, z), w = flat("#f4f6f8", 0.35); cyl(p, 0.9, 1.5, 48, w, x, y - 1, z, 16);
  const hub = new THREE.Group(); hub.position.set(x, y + 48, z); hub.rotation.y = ry; p.add(hub); box(hub, 2, 2, 4.5, w, 0, -1, -1, 0.4);
  const rot = new THREE.Group(); rot.position.set(0, 0, 1.6); hub.add(rot); const nose = mesh(new THREE.SphereGeometry(1.1, 16, 10), w); rot.add(nose);
  for (let k = 0; k < 3; k++) { const b = box(rot, 1.4, 22, 0.3, w, 0, 0, 0, 0.12); b.geometry.translate(0, 0, 0); const arm = new THREE.Group(); arm.rotation.z = (k * 2 * Math.PI) / 3; rot.add(arm); arm.add(b); b.position.set(0, 11.5, 0); }
  return rot;
}

// ------------------------------------------------------------------ airfield
const asphalt = () => once("asph", () => { const t = canvasTex(512, 512, (g) => {
  g.fillStyle = "#5d6170"; g.fillRect(0, 0, 512, 512); const r = rng(9);
  for (let i = 0; i < 14000; i++) { const v = 70 + r() * 60; g.fillStyle = `rgba(${v},${v + 4},${v + 14},0.5)`; g.fillRect(r() * 512, r() * 512, 2, 2); }
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; });
function runwayTex(len: number) { return canvasTex(2048, 128, (g) => {
  const a = asphalt().image as HTMLCanvasElement; for (let x = 0; x < 2048; x += 512) for (let y = 0; y < 128; y += 512) g.drawImage(a, x, y);
  g.fillStyle = "#f4f2ea"; g.fillRect(0, 6, 2048, 5); g.fillRect(0, 117, 2048, 5);
  for (let x = 20; x < 2048; x += 2048 / (len / 18)) g.fillRect(x, 60, 2048 / (len / 18) * 0.5, 7);
  for (let i = 0; i < 8; i++) { g.fillRect(30 + i * 10, 20, 6, 88); g.fillRect(2048 - 36 - i * 10, 20, 6, 88); }
}); }
const concrete = () => once("conc", () => { const t = canvasTex(512, 512, (g) => {
  g.fillStyle = "#a59e93"; g.fillRect(0, 0, 512, 512); const r = rng(3);
  for (let i = 0; i < 9000; i++) { const v = 130 + r() * 55; g.fillStyle = `rgba(${v + 6},${v},${v - 10},0.45)`; g.fillRect(r() * 512, r() * 512, 2, 2); }
  for (let i = 0; i < 18; i++) { g.fillStyle = `rgba(60,52,44,${0.05 + r() * 0.08})`; g.beginPath(); g.ellipse(r() * 512, r() * 512, 10 + r() * 40, 6 + r() * 22, r() * 3, 0, 7); g.fill(); }
  g.strokeStyle = "rgba(78,70,62,0.55)"; g.lineWidth = 3; for (let k = 0; k <= 512; k += 128) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 512); g.moveTo(0, k); g.lineTo(512, k); g.stroke(); }
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(16, 6); return t; });

/** a hangar like the storybook base: a red corrugated arch roof, a cream plaster front with a brick base, a window
 *  band and a painted sign over big sliding doors (olive, teal ...), lit inside, and a little office annex */
const facade = (w: number, h: number, num: string) => once("fac" + w + h + num, () => canvasTex(512, 256, (g) => {
  g.fillStyle = "#f3e6cc"; g.fillRect(0, 0, 512, 256); const r = rng(w);
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${200 + r() * 40},${180 + r() * 40},${140 + r() * 40},0.25)`; g.fillRect(r() * 512, r() * 256, 2, 2); }
  const by = 256 - 256 * (1.3 / (h * 0.95)); g.fillStyle = "#b4573e"; g.fillRect(0, by, 512, 256 - by);
  g.strokeStyle = "rgba(255,220,190,0.45)"; g.lineWidth = 1.5; for (let y = by; y < 256; y += 5) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  const wy = 256 - 256 * (h * 0.8 / (h * 0.95)); g.fillStyle = "#e2d2b2"; g.fillRect(40, wy - 6, 432, 30);
  for (let x = 60; x < 460; x += 34) { g.fillStyle = "#5d8fbf"; g.fillRect(x, wy, 22, 18); g.fillStyle = "rgba(255,255,255,0.6)"; g.fillRect(x + 2, wy + 2, 6, 14); g.strokeStyle = "#ffffff"; g.lineWidth = 2; g.strokeRect(x, wy, 22, 18); }
  g.fillStyle = "#2f4a7a"; g.fillRect(186, wy - 44, 140, 34); g.strokeStyle = "#f2c230"; g.lineWidth = 3; g.strokeRect(188, wy - 42, 136, 30);
  g.fillStyle = "#ffffff"; g.font = "bold 22px DejaVu Sans, Arial"; g.textAlign = "center"; g.fillText("HANGAR " + num, 256, wy - 19);
}));
function hangar(p: THREE.Object3D, x: number, z: number, w = 44, d = 36, h = 12, roofC = "#c9503e", door = "#5f7f4a", num = "7") {
  const G = new THREE.Group(); G.position.set(x, 0, z); p.add(G);
  const shape = new THREE.Shape(); shape.moveTo(-w / 2, 0); shape.lineTo(-w / 2, h * 0.45); shape.quadraticCurveTo(0, h * 1.35, w / 2, h * 0.45); shape.lineTo(w / 2, 0); shape.lineTo(-w / 2, 0);
  const g = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false, curveSegments: 24 }); g.translate(0, 0, -d / 2);
  const ribs = once("ribs" + roofC, () => { const t = canvasTex(64, 512, (c) => { c.fillStyle = roofC; c.fillRect(0, 0, 64, 512);
    for (let y = 0; y < 512; y += 16) { c.fillStyle = "rgba(0,0,0,0.16)"; c.fillRect(0, y, 64, 5); c.fillStyle = "rgba(255,255,255,0.14)"; c.fillRect(0, y + 8, 64, 2); }
    c.fillStyle = "rgba(60,20,10,0.25)"; c.fillRect(0, 0, 3, 512); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.12, 0.08); return t; });
  const ft = facade(w, h, num).clone(); ft.repeat.set(1 / w, 1 / (h * 0.95)); ft.offset.set(0.5, 0); ft.needsUpdate = true;
  const shell = mesh(g, [new THREE.MeshStandardMaterial({ map: ft, roughness: 0.8 }), new THREE.MeshStandardMaterial({ color: "#ffffff", map: ribs, roughness: 0.55, metalness: 0.15 })]); G.add(shell);
  // the open bay: lit inside (warm ceiling lamps on a pale floor), doors slid half open
  box(G, w * 0.8, h * 0.7, 0.3, flat("#6a6f78", 0.9), 0, 0, d / 2 - 2.5);
  box(G, w * 0.8, 0.2, 3, flat("#c8c2b6", 0.9), 0, 0.01, d / 2 - 1.2);
  for (const lx of [-w * 0.25, 0, w * 0.25]) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), new THREE.MeshBasicMaterial({ color: "#fff2c8" })); l.position.set(lx, h * 0.62, d / 2 - 2.0); G.add(l); }
  const dtex = canvasTex(128, 128, (c) => { c.fillStyle = door; c.fillRect(0, 0, 128, 128); c.fillStyle = "rgba(0,0,0,0.2)"; for (let xx = 0; xx < 128; xx += 21) c.fillRect(xx, 0, 3, 128);
    c.fillStyle = "rgba(255,255,255,0.55)"; for (let xx = 6; xx < 128; xx += 21) c.fillRect(xx, 46, 10, 9); c.fillStyle = "#f2c230"; c.fillRect(0, 118, 128, 10); c.fillStyle = "#2a2a30"; for (let xx = 0; xx < 128; xx += 16) c.fillRect(xx, 118, 8, 10); });
  const dm = new THREE.MeshStandardMaterial({ map: dtex, roughness: 0.5, metalness: 0.2 });
  box(G, w * 0.3, h * 0.72, 0.5, dm, -w * 0.31, 0, d / 2 + 0.2, 0.1);
  box(G, w * 0.3, h * 0.72, 0.5, dm, w * 0.34, 0, d / 2 + 0.6, 0.1);
  // office annex with a red pitched roof, a door and a bench
  const ax = w / 2 + 4.5, wt = canvasTex(128, 64, (c) => { c.fillStyle = "#f3e6cc"; c.fillRect(0, 0, 128, 64); c.fillStyle = "#b4573e"; c.fillRect(0, 52, 128, 12);
    for (const xx of [14, 50, 92]) { c.fillStyle = "#5d8fbf"; c.fillRect(xx, 16, 20, 18); c.strokeStyle = "#fff"; c.lineWidth = 2; c.strokeRect(xx, 16, 20, 18); } c.fillStyle = "#5f7f4a"; c.fillRect(70, 24, 14, 30); });
  box(G, 8, 4.2, 10, new THREE.MeshStandardMaterial({ map: wt, roughness: 0.8 }), ax, 0, d / 2 - 6);
  const sh = new THREE.Shape(); sh.moveTo(-4.6, 0); sh.lineTo(0, 2.4); sh.lineTo(4.6, 0); sh.lineTo(-4.6, 0);
  const rg = new THREE.ExtrudeGeometry(sh, { depth: 10.8, bevelEnabled: false }); rg.translate(0, 0, -5.4); const rf = mesh(rg, flat(roofC, 0.6)); rf.position.set(ax, 4.2, d / 2 - 6); G.add(rf);
  return G;
}
function tower(p: THREE.Object3D, x: number, z: number) {
  const G = new THREE.Group(); G.position.set(x, 0, z); p.add(G);
  const cream = flat("#f3e6cc", 0.7), red = flat("#c9503e", 0.6);
  cyl(G, 2.4, 3.0, 15, cream, 0, 0, 0, 20);
  for (let k = 1; k < 4; k++) cyl(G, 3.05 - k * 0.15, 3.05 - k * 0.15, 0.25, flat("#b4573e", 0.6), 0, k * 3.8, 0, 20);
  cyl(G, 3.8, 3.4, 0.5, flat("#3f4652", 0.5), 0, 15, 0, 18);
  cyl(G, 4.4, 3.6, 3.4, new THREE.MeshStandardMaterial({ color: "#8fd0f0", roughness: 0.1, metalness: 0.35 }), 0, 15.5, 0, 16);
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; const m = box(G, 0.14, 3.4, 0.14, flat("#3f4652", 0.5), Math.cos(a) * 4.05, 15.5, Math.sin(a) * 4.05); m.rotation.y = -a; }
  cyl(G, 5.0, 4.6, 0.7, red, 0, 18.9, 0, 18); cyl(G, 0.12, 0.12, 4, flat("#333", 0.5), 0, 19.6, 0, 6);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), new THREE.MeshBasicMaterial({ color: "#ff4030" })); beacon.position.set(0, 23.7, 0); G.add(beacon);
  const wt = canvasTex(256, 128, (c) => { c.fillStyle = "#f3e6cc"; c.fillRect(0, 0, 256, 128); c.fillStyle = "#b4573e"; c.fillRect(0, 112, 256, 16);
    for (let row = 0; row < 2; row++) for (let xx = 12; xx < 250; xx += 30) { c.fillStyle = "#5d8fbf"; c.fillRect(xx, 18 + row * 48, 18, 26); c.strokeStyle = "#fff"; c.lineWidth = 2.5; c.strokeRect(xx, 18 + row * 48, 18, 26); } });
  box(G, 18, 7, 10, new THREE.MeshStandardMaterial({ map: wt, roughness: 0.8 }), -11, 0, 2);
  box(G, 18.6, 0.6, 10.6, red, -11, 7, 2);
  const sg = canvasTex(512, 96, (c) => { c.fillStyle = "#2f4a7a"; c.fillRect(0, 0, 512, 96); c.strokeStyle = "#f2c230"; c.lineWidth = 6; c.strokeRect(6, 6, 500, 84); c.fillStyle = "#fff"; c.font = "bold 50px DejaVu Sans, Arial"; c.textAlign = "center"; c.fillText("AIR BASE 7", 256, 66); });
  const sgn = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.7), new THREE.MeshBasicMaterial({ map: sg })); sgn.position.set(-11, 8.6, 7.35); G.add(sgn);
  return G;
}
/** a radar station: a concrete pad, a square tower with a railed deck and a big curved rectangular antenna that turns
 *  (dish.rotation.y; the antenna faces +z in the dish group), an operations hut, sandbags, a fence and a flag.
 *  The antenna's centre sits 15.2 m above the station's origin. enemy: red-brown and charcoal, maroon flag. */
export function radarStation(p: THREE.Object3D, x: number, y: number, z: number, enemy = false) {
  const G = new THREE.Group(); G.position.set(x, y, z); p.add(G); const B = 0.6;
  const wallC = enemy ? "#9a5a48" : "#f3e6cc", trimC = enemy ? "#3a3236" : "#2f4a7a", flagC = enemy ? "#7a1e2e" : "#2f5aa8";
  const conc = flat("#b2aa9c", 0.85), steel = flat("#d2d6de", 0.45), darkS = flat(enemy ? "#3a3236" : "#4a5260", 0.5);
  box(G, 32, 5, 32, conc, 0, B - 5, 0, 0.3);
  const tt = canvasTex(128, 256, (c) => { c.fillStyle = wallC; c.fillRect(0, 0, 128, 256); const r = rng(enemy ? 5 : 6);
    for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(0,0,0,${r() * 0.06})`; c.fillRect(r() * 128, r() * 256, 3, 3); }
    c.fillStyle = trimC; c.fillRect(0, 0, 128, 14); c.fillRect(0, 120, 128, 6);
    for (const xx of [16, 52, 88]) { c.fillStyle = "#5d8fbf"; c.fillRect(xx, 30, 22, 30); c.strokeStyle = "#fff"; c.lineWidth = 2; c.strokeRect(xx, 30, 22, 30); }
    c.fillStyle = trimC; c.fillRect(50, 196, 28, 60); });
  box(G, 6.5, 10.4, 6.5, new THREE.MeshStandardMaterial({ map: tt, roughness: 0.8 }), 0, B, 0, 0.15);
  box(G, 8, 0.45, 8, darkS, 0, B + 10.4, 0);
  for (const s of [-1, 1]) { box(G, 8, 0.1, 0.1, steel, 0, B + 11.8, s * 3.95); box(G, 0.1, 0.1, 8, steel, s * 3.95, B + 11.8, 0); }
  for (let k = -3; k <= 3; k += 2) for (const s of [-1, 1]) { cyl(G, 0.05, 0.05, 1.4, steel, k, B + 10.85, s * 3.95, 5); cyl(G, 0.05, 0.05, 1.4, steel, s * 3.95, B + 10.85, k, 5); }
  const dish = new THREE.Group(); dish.position.set(0, B + 10.85, 0); G.add(dish);
  cyl(dish, 1.2, 1.4, 0.9, darkS, 0, 0, 0, 18); box(dish, 1.3, 2.4, 1.3, steel, 0, 0.9, 0, 0.1);
  const W = 14, AH = 4.4, f = 5, rg = new THREE.PlaneGeometry(W, AH, 28, 6), P = rg.attributes.position as THREE.BufferAttribute;
  for (let k = 0; k < P.count; k++) { const px = P.getX(k); P.setZ(k, (px * px) / (4 * f)); } rg.computeVertexNormals();
  const mt = once("antTex", () => canvasTex(512, 160, (c) => { c.fillStyle = "#eef1f5"; c.fillRect(0, 0, 512, 160); c.strokeStyle = "#8a94a4"; c.lineWidth = 2;
    for (let xx = 0; xx <= 512; xx += 16) { c.beginPath(); c.moveTo(xx, 0); c.lineTo(xx, 160); c.stroke(); } for (let yy = 0; yy <= 160; yy += 16) { c.beginPath(); c.moveTo(0, yy); c.lineTo(512, yy); c.stroke(); }
    c.lineWidth = 10; c.strokeStyle = "#5a6272"; c.strokeRect(0, 0, 512, 160); }));
  const refl = mesh(rg, new THREE.MeshStandardMaterial({ map: mt, roughness: 0.45, metalness: 0.25, side: THREE.DoubleSide })); refl.position.set(0, 4.3, -0.4); refl.rotation.x = -0.16; dish.add(refl);
  for (const sx of [-1, 1]) { const arm = box(dish, 0.22, 0.22, 4.4, darkS, sx * 3.2, 2.6, 0.4); arm.rotation.y = sx * 0.62; arm.rotation.x = 0.35; }
  const boom = cyl(dish, 0.09, 0.09, 4.6, steel, 0, 0, 0, 8); boom.rotation.x = Math.PI / 2 - 0.12; boom.position.set(0, 3.1, 2.2);
  box(dish, 0.9, 0.7, 0.8, darkS, 0, 3.0, 4.3, 0.1);
  const bl = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshBasicMaterial({ color: "#ff3a2a" })); bl.position.set(0, 6.7, 0.2); dish.add(bl);
  // operations hut with a flat roof, an air unit and a whip aerial
  const ht = canvasTex(128, 64, (c) => { c.fillStyle = wallC; c.fillRect(0, 0, 128, 64); c.fillStyle = trimC; c.fillRect(0, 0, 128, 6);
    for (const xx of [12, 44]) { c.fillStyle = "#5d8fbf"; c.fillRect(xx, 18, 20, 16); c.strokeStyle = "#fff"; c.lineWidth = 2; c.strokeRect(xx, 18, 20, 16); } c.fillStyle = trimC; c.fillRect(86, 22, 16, 42); });
  box(G, 9, 3.6, 6, new THREE.MeshStandardMaterial({ map: ht, roughness: 0.8 }), -9.5, B, 8); box(G, 9.6, 0.35, 6.6, darkS, -9.5, B + 3.6, 8);
  box(G, 1.6, 0.9, 1.2, steel, -11.5, B + 3.95, 7.4, 0.1); cyl(G, 0.04, 0.04, 6, darkS, -6, B + 3.95, 9.8, 5);
  // sandbags round the tower foot
  const bagG = new THREE.SphereGeometry(1, 10, 6), bm = new THREE.MeshStandardMaterial({ color: "#c2b07e", roughness: 0.95 }), ring = new THREE.InstancedMesh(bagG, bm, 96);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), Pv = new THREE.Vector3(), E = new THREE.Euler(); let n = 0;
  for (let l = 0; l < 3; l++) for (let k = 0; k < 32; k++) { const a = (k + l * 0.5) / 32 * Math.PI * 2; if (Math.abs(a - 1.9) < 0.3) continue; Q.setFromEuler(E.set(0, -a, 0));
    ring.setMatrixAt(n++, M.compose(Pv.set(Math.cos(a) * 6.2, B + 0.22 + l * 0.4, Math.sin(a) * 6.2), Q, S.set(0.42, 0.22, 0.68))); }
  ring.count = n; ring.castShadow = ring.receiveShadow = true; G.add(ring);
  // a fence round the pad: posts and two rails, a gate gap
  const post = flat("#8a8e96", 0.5);
  for (const [ax, az, bx, bz] of [[-15, -15, 15, -15], [15, -15, 15, 15], [15, 15, 3, 15], [-3, 15, -15, 15], [-15, 15, -15, -15]]) {
    const L = Math.hypot(bx - ax, bz - az), a = -Math.atan2(bz - az, bx - ax);
    for (const yy of [1.0, 1.9]) { const r2 = box(G, L, 0.06, 0.06, post, (ax + bx) / 2, B + yy, (az + bz) / 2); r2.rotation.y = a; }
    const nn = Math.ceil(L / 3); for (let i = 0; i <= nn; i++) cyl(G, 0.06, 0.06, 2.1, post, ax + ((bx - ax) * i) / nn, B, az + ((bz - az) * i) / nn, 5); }
  // the flag
  cyl(G, 0.08, 0.1, 9, flat("#d8dce2", 0.4), 11, B, -10, 8);
  const fg = new THREE.PlaneGeometry(2.8, 1.7, 12, 2); const FP = fg.attributes.position as THREE.BufferAttribute; for (let k = 0; k < FP.count; k++) FP.setZ(k, 0.18 * Math.sin((FP.getX(k) + 1.4) * 2.4)); fg.computeVertexNormals();
  const ftx = canvasTex(256, 160, (c) => { c.fillStyle = flagC; c.fillRect(0, 0, 256, 160);
    if (enemy) { c.fillStyle = "#1e1a1e"; c.fillRect(0, 60, 256, 40); c.fillStyle = "#f2c230"; c.beginPath(); c.arc(70, 80, 30, 0, 7); c.fill(); c.fillStyle = "#1e1a1e"; c.beginPath(); c.arc(80, 80, 24, 0, 7); c.fill(); }
    else { c.fillStyle = "#fff"; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? 18 : 44; c.lineTo(128 + Math.cos(a) * rr, 80 + Math.sin(a) * rr); } c.fill(); } });
  const fl = mesh(fg, new THREE.MeshStandardMaterial({ map: ftx, side: THREE.DoubleSide, roughness: 0.8 })); fl.position.set(12.45, B + 8.0, -10); G.add(fl);
  return { G, dish };
}
/** the radar tower: lattice legs, a platform, and a dish that turns (dish.rotation.y = t * speed) */
export function radarTower(p: THREE.Object3D, x: number, y: number, z: number, h = 16) {
  const G = new THREE.Group(); G.position.set(x, y, z); p.add(G);
  const steel = flat("#c8ccd4", 0.5), red = flat("#d23a2e", 0.55);
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const l = cyl(G, 0.18, 0.28, h, a * b > 0 ? steel : red, a * 1.6, 0, b * 1.6, 8); l.rotation.set(-b * 0.05, 0, a * 0.05); }
  for (let k = 1; k < 5; k++) for (const s of [-1, 1]) { const bar = box(G, 3.4 - k * 0.1, 0.14, 0.14, steel, 0, (h * k) / 5, s * 1.55); bar.rotation.z = s * 0.5; const b2 = box(G, 0.14, 0.14, 3.4 - k * 0.1, steel, s * 1.55, (h * k) / 5, 0); b2.rotation.x = s * 0.5; }
  box(G, 4.4, 0.4, 4.4, flat("#5c6676", 0.6), 0, h, 0);
  const dish = new THREE.Group(); dish.position.set(0, h + 0.4, 0); G.add(dish);
  cyl(dish, 0.4, 0.5, 1.6, steel, 0, 0, 0, 10);
  const bowl = mesh(new THREE.SphereGeometry(4, 28, 12, 0, Math.PI * 2, 0, 0.75), new THREE.MeshStandardMaterial({ color: "#f2f4f8", roughness: 0.4, metalness: 0.2, side: THREE.DoubleSide }));
  bowl.rotation.x = -Math.PI / 2 + 0.25; bowl.position.set(0, 3.2, -1.2); bowl.scale.set(1.3, 0.9, 0.9); dish.add(bowl);
  cyl(dish, 0.08, 0.08, 3.2, red, 0, 1.6, 0.6, 6).rotation.x = 0.5;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), red); ball.position.set(0, 3.0, 1.8); dish.add(ball);
  return { G, dish };
}
/** a toy town far off: pastel blocks (salmon, cream, pink, peach) with red pitched roofs and dot windows, teal domes
 *  and a clock tower, like a painted storybook skyline */
function city(p: THREE.Object3D, x0: number, x1: number, z: number, seed = 7) {
  const r = rng(seed);
  const WALL = ["#e98a7a", "#f4e6d4", "#f2a08c", "#f6c9a8", "#e8786e", "#fbeee2", "#f0b4a0"];
  const win = (base: string) => once("win" + base, () => { const t = canvasTex(128, 256, (g) => {
    g.fillStyle = base; g.fillRect(0, 0, 128, 256); g.fillStyle = "#3a2a3a";
    for (let y = 10; y < 256; y += 16) for (let x = 10; x < 128; x += 16) g.fillRect(x, y, 7, 8);
  }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; });
  const roof = flat("#d6433a", 0.6), teal = flat("#2f9aa0", 0.35), gold = flat("#e8b63a", 0.3);
  const y0 = (x: number) => H(x, z) - 2;
  let tower = false;
  for (let x = x0; x < x1; ) {
    const w = 22 + r() * 22, h = 26 + r() * 34, d = 18 + r() * 14, zz = z + (r() - 0.5) * 50, col = WALL[Math.floor(r() * WALL.length)];
    const t = win(col).clone(); t.repeat.set(w / 18, h / 18); t.needsUpdate = true;
    box(p, w, h, d, new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 }), x + w / 2, y0(x), zz, 0, false);
    // pitched roof: a triangular prism along the block's width
    const sh = new THREE.Shape(); sh.moveTo(-d / 2 - 1, 0); sh.lineTo(0, d * 0.42); sh.lineTo(d / 2 + 1, 0); sh.lineTo(-d / 2 - 1, 0);
    const rg = new THREE.ExtrudeGeometry(sh, { depth: w + 2, bevelEnabled: false }); rg.rotateY(Math.PI / 2); rg.translate(x - 1, y0(x) + h, zz);
    p.add(mesh(rg, roof, false));
    if (r() < 0.18) { const dm = mesh(new THREE.SphereGeometry(d * 0.42, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), teal, false); dm.position.set(x + w / 2, y0(x) + h + d * 0.3, zz); p.add(dm);
      cyl(p, 0.5, 0.5, 6, gold, x + w / 2, y0(x) + h + d * 0.3 + d * 0.4, zz, 6, false); }
    if (!tower && x > (x0 + x1) / 2) { tower = true; const tx = x + w + 6;
      box(p, 16, 120, 16, flat("#d0605a", 0.7), tx, y0(tx), zz, 0, false);
      const ck = canvasTex(128, 128, (g) => { g.fillStyle = "#fff"; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fill(); g.lineWidth = 8; g.strokeStyle = "#333"; g.stroke(); g.beginPath(); g.moveTo(64, 64); g.lineTo(64, 22); g.moveTo(64, 64); g.lineTo(94, 72); g.stroke(); });
      const c = new THREE.Mesh(new THREE.CircleGeometry(5.5, 32), new THREE.MeshBasicMaterial({ map: ck })); c.position.set(tx, y0(tx) + 102, zz + 8.1); p.add(c);
      const sp = mesh(new THREE.ConeGeometry(12, 34, 4), teal, false); sp.rotation.y = Math.PI / 4; sp.position.set(tx, y0(tx) + 137, zz); p.add(sp);
      x = tx + 12; }
    x += w + 1 + r() * 4;
  }
}
/** round blossom beds (instanced balls in red, pink, white, yellow, magenta) along a line */
export function flowerBed(p: THREE.Object3D, x0: number, z0: number, x1: number, z1: number, width: number, n: number, seed = 2) {
  const r = rng(seed), cols = ["#e8323c", "#ff6ab0", "#ffffff", "#ffd23a", "#d94ad6", "#ffffff", "#ff8a3a"];
  const geo = new THREE.IcosahedronGeometry(1, 1), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3();
  const per: number[][][] = cols.map(() => []);
  const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), nx = -dz / L, nz = dx / L;
  for (let i = 0; i < n; i++) { const u = r(), v = (r() - 0.5) * width, x = x0 + dx * u + nx * v, z = z0 + dz * u + nz * v; per[Math.floor(r() * cols.length)].push([x, z, 0.28 + r() * 0.2]); }
  per.forEach((pts, ci) => { if (!pts.length) return; const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: cols[ci], roughness: 0.7 }), pts.length);
    pts.forEach(([x, z, s], i) => im.setMatrixAt(i, M.compose(P.set(x, H(x, z) + 0.35 + s * 0.6, z), Q, S.set(s, s * 0.85, s)))); im.castShadow = true; p.add(im); });
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(L, 0.5, width + 0.4), flat("#3f9a34", 0.8)); leaf.position.set((x0 + x1) / 2, 0.25, (z0 + z1) / 2); leaf.rotation.y = -Math.atan2(dz, dx); p.add(leaf);
}
/** a white rail fence on short posts */
export function whiteFence(p: THREE.Object3D, x0: number, z0: number, x1: number, z1: number) {
  const L = Math.hypot(x1 - x0, z1 - z0), a = -Math.atan2(z1 - z0, x1 - x0), w = flat("#f6f6f2", 0.5), cap = flat("#e8b63a", 0.4);
  for (const y of [0.55, 0.95]) { const rail = box(p, L, 0.12, 0.08, w, (x0 + x1) / 2, y, (z0 + z1) / 2); rail.rotation.y = a; }
  const n = Math.ceil(L / 2.5); for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, z = z0 + ((z1 - z0) * i) / n; box(p, 0.16, 1.15, 0.16, w, x, 0, z); const c = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), cap); c.position.set(x, 1.2, z); p.add(c); }
}
/** a tall yellow street lamp (curved arm) */
export function lamp(p: THREE.Object3D, x: number, z: number, dir = 1) {
  const y = flat("#e8b63a", 0.35); cyl(p, 0.12, 0.16, 9, y, x, 0, z, 8);
  const arm = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.09, 6, 12, Math.PI / 2), y); arm.position.set(x, 8.9, z + dir * 1.0); arm.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2; p.add(arm);
  box(p, 0.4, 0.18, 1.0, y, x, 9.75, z + dir * 1.6);
}
/** golden wheat: dense instanced tufts (thin cones) over a field rectangle */
export function wheat(p: THREE.Object3D, x0: number, z0: number, x1: number, z1: number, n: number, seed = 4) {
  const r = rng(seed), geo = new THREE.ConeGeometry(0.34, 0.95, 6); geo.translate(0, 0.47, 0);
  const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: "#f2c430", roughness: 0.85 }), n), im2 = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: "#e2a81e", roughness: 0.85 }), n);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), E = new THREE.Euler();
  for (let i = 0; i < n; i++) { const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0), s = 0.8 + r() * 0.5; Q.setFromEuler(E.set((r() - 0.5) * 0.3, r() * 6, (r() - 0.5) * 0.3));
    (i % 2 ? im : im2).setMatrixAt(i >> 1, M.compose(P.set(x, H(x, z), z), Q, S.set(s, s, s))); }
  im.count = im2.count = n >> 1; im.receiveShadow = im2.receiveShadow = true; p.add(im, im2);
}
/** a big puffy cumulus: lumpy balls heaped on a flat base, merged into one mesh with a vertex-colour gradient
 *  (sunlit white tops, soft blue-grey bellies) so it reads like the painted clouds of the reference */
export function cloud(p: THREE.Object3D, x: number, y: number, z: number, s: number, seed: number) {
  const r = rng(seed), parts: THREE.BufferGeometry[] = [];
  const n = 18 + Math.floor(r() * 10);
  for (let i = 0; i < n; i++) { const u = r() * 2 - 1, v = r() * 2 - 1, rr = s * (0.3 + r() * 0.36) * (1 - 0.45 * Math.abs(u));
    const g = new THREE.IcosahedronGeometry(1, 3); const P = g.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < P.count; k++) { const vx = P.getX(k), vy = P.getY(k), vz = P.getZ(k); const w = 1 + 0.07 * Math.sin(vx * 5 + i) * Math.sin(vy * 4 + i * 2) + 0.05 * Math.sin(vz * 7 - i); P.setXYZ(k, vx * w, vy * w, vz * w); }
    g.scale(rr * 1.15, rr * 0.92, rr); g.translate(u * s * 1.6, Math.max(rr * 0.3, rr * (0.25 + r() * 0.95) * (1 - Math.abs(u) * 0.55)), v * s * 0.5);
    parts.push(g.toNonIndexed()); }
  const base = new THREE.CylinderGeometry(s * 1.45, s * 1.25, s * 0.16, 32, 1); base.scale(1, 1, 0.38); base.translate(0, s * 0.1, 0); parts.push(base.toNonIndexed());
  for (const g of parts) g.deleteAttribute("uv");
  const geo = mergeGeometries(parts); const P = geo.attributes.position as THREE.BufferAttribute, col = new Float32Array(P.count * 3);
  const lo = new THREE.Color("#d3ddef"), hi = new THREE.Color("#ffffff"), c = new THREE.Color();
  for (let k = 0; k < P.count; k++) { const t = Math.min(1, Math.max(0, (P.getY(k) - s * 0.05) / (s * 0.9))); c.copy(lo).lerp(hi, Math.pow(t, 0.6)); col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b; }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  const m = once("cloudM", () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, emissive: new THREE.Color("#a2aec6"), emissiveIntensity: 0.6, fog: false }));
  const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.userData.x0 = x; p.add(o); return o;
}
function borderFence(p: THREE.Object3D) {
  const red = flat("#d23a2e", 0.6), white = flat("#f4f4f4", 0.6);
  for (let z = COURSE_Z - 260; z <= COURSE_Z + 260; z += 9) {
    const y = H(BORDER, z); for (let k = 0; k < 4; k++) cyl(p, 0.18, 0.18, 0.6, k % 2 ? white : red, BORDER, y + k * 0.6, z, 8);
  }
  const line = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 540), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.75 }));
  line.rotation.x = -Math.PI / 2; line.position.set(BORDER, H(BORDER, COURSE_Z) + 0.5, COURSE_Z); p.add(line);
}

export function world(o: { trees?: number } = {}) {
  const G = new THREE.Group();
  G.add(terrain());
  // runway, taxiway, apron
  const rw = new THREE.Mesh(new THREE.PlaneGeometry(380, 26), new THREE.MeshStandardMaterial({ map: runwayTex(380), roughness: 0.9 }));
  rw.rotation.x = -Math.PI / 2; rw.position.set(-10, 0.05, 0); rw.receiveShadow = true; G.add(rw);
  const ap = new THREE.Mesh(new THREE.PlaneGeometry(200, 62), new THREE.MeshStandardMaterial({ map: concrete(), roughness: 0.9 }));
  ap.rotation.x = -Math.PI / 2; ap.position.set(-20, 0.04, -46); ap.receiveShadow = true; G.add(ap);
  const tw = new THREE.Mesh(new THREE.PlaneGeometry(14, 16), new THREE.MeshStandardMaterial({ map: asphalt(), roughness: 0.9 }));
  tw.rotation.x = -Math.PI / 2; tw.position.set(30, 0.045, -18); G.add(tw);
  // apron yellow guide line
  const yl = new THREE.Mesh(new THREE.PlaneGeometry(180, 0.5), new THREE.MeshBasicMaterial({ color: "#f2c230" })); yl.rotation.x = -Math.PI / 2; yl.position.set(-20, 0.06, -30); G.add(yl);
  hangar(G, -70, -98, 44, 34, 12, "#c9503e", "#5f7f4a", "7"); hangar(G, -18, -98, 40, 32, 11, "#d0623a", "#2f8a8a", "8");
  tower(G, 48, -84);
  const rt = radarStation(G, RADAR[0], 0, RADAR[2]);
  // flower meadows along the apron edge
  const fl = canvasTex(256, 256, (g) => { const r = rng(11); for (let i = 0; i < 700; i++) { g.fillStyle = ["#ffffff", "#ffe04a", "#ff6a8a", "#b07cff", "#ffffff"][Math.floor(r() * 5)]; g.beginPath(); g.arc(r() * 256, r() * 256, 1.5 + r() * 2, 0, 7); g.fill(); } });
  fl.wrapS = fl.wrapT = THREE.RepeatWrapping; fl.repeat.set(20, 2);
  for (const z of [-16, 17]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(360, 6), new THREE.MeshBasicMaterial({ map: fl, transparent: true })); m.rotation.x = -Math.PI / 2; m.position.set(-10, 0.07, z); G.add(m); }
  for (const z of [-17.5, 17.5]) { flowerBed(G, -190, z, 170, z, 2.4, 2600, z > 0 ? 5 : 6); whiteFence(G, -190, z + Math.sign(z) * 2.2, 170, z + Math.sign(z) * 2.2); }
  flowerBed(G, -120, -79.5, 80, -79.5, 2.0, 900, 9);
  for (let x = -170; x <= 160; x += 34) { lamp(G, x, -21.5, 1); lamp(G, x + 17, 21.5, -1); }
  wheat(G, -220, 24, 200, 70, 60000, 4); wheat(G, -240, -150, 200, -112, 50000, 7);
  const avoid = (x: number, z: number) => Math.hypot(x * 0.75, z) < 175 || Math.abs(z) < 40 && Math.abs(x) < 400;
  forest(G, o.trees ?? 2600, 5, woods(70, 70, avoid), 1.6);
  forest(G, 700, 6, (r) => { const x = -1100 + r() * 3400, z = -1300 + r() * 2900; return avoid(x, z) ? null : [x, z]; }, 1.7);
  hedges(G, -1000, 2100, -1200, 1500, avoid);
  bales(G, 140, avoid);
  const fr = rng(77); for (let i = 0; i < 26; i++) { const x = -1000 + fr() * 3000, z = -1100 + fr() * 2500; if (!avoid(x, z) && Math.abs(z - COURSE_Z) > 90) farm(G, x, z, fr() * 6.28); }
  const rotors: THREE.Object3D[] = [];
  for (const [x, z] of [[-420, 420], [-300, 520], [-180, 470], [620, -420], [760, -520], [880, -440], [1650, 650], [1780, 760]]) rotors.push(turbine(G, x, z, -0.4));
  city(G, -520, 420, -1150); city(G, 600, 1400, -900, 12);
  borderFence(G);
  const r = rng(3), clouds: THREE.Mesh[] = [];
  for (let i = 0; i < 46; i++) clouds.push(cloud(G, -1600 + r() * 4400, 220 + r() * 170, -1600 + r() * 3600, 55 + r() * 70, i + 1));
  // big ones low over the horizon south of the airfield (the reference's backdrop behind the characters)
  for (let i = 0; i < 9; i++) clouds.push(cloud(G, -700 + i * 170 + r() * 60, 120 + r() * 60, 700 + r() * 500, 70 + r() * 40, 100 + i));
  for (let i = 0; i < 7; i++) clouds.push(cloud(G, -700 + i * 200 + r() * 60, 130 + r() * 60, -900 - r() * 400, 70 + r() * 40, 200 + i));
  G.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) m.receiveShadow = true; });
  // airfield props: windsock, fuel truck, cones, crates, a boarding ladder, a tow tractor
  const sock = new THREE.Group(); sock.position.set(60, 0, 26); G.add(sock); cyl(sock, 0.08, 0.1, 6, flat("#e8e8e8", 0.4), 0, 0, 0, 8);
  for (let k = 0; k < 5; k++) { const c = mesh(new THREE.CylinderGeometry(0.5 - k * 0.07, 0.43 - k * 0.07, 0.7, 14, 1, true), flat(k % 2 ? "#ffffff" : "#ff6a1a", 0.6)); c.rotation.z = Math.PI / 2 + 0.25; c.position.set(0.4 + k * 0.68, 5.7 - k * 0.17, 0); sock.add(c); }
  const truck = new THREE.Group(); truck.position.set(18, 0, -40); truck.rotation.y = 0.5; G.add(truck);
  box(truck, 2.4, 2.2, 2.3, flat("#d23a2e", 0.5), 3.6, 0.7, 0, 0.15); box(truck, 5.6, 2.1, 2.3, flat("#f2f2f2", 0.35), -0.6, 0.8, 0, 0.6);
  box(truck, 0.1, 0.9, 2.0, flat("#7ec4ec", 0.1), 4.82, 1.9, 0);
  for (const [wx, wz] of [[3.4, 1.15], [3.4, -1.15], [-1.6, 1.15], [-1.6, -1.15]]) { const wh = mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 16), flat("#222228", 0.6)); wh.rotation.x = Math.PI / 2; wh.position.set(wx, 0.5, wz); truck.add(wh); }
  const tt = canvasTex(256, 64, (g) => { g.fillStyle = "#f2f2f2"; g.fillRect(0, 0, 256, 64); g.fillStyle = "#d23a2e"; g.font = "bold 40px DejaVu Sans, Arial"; g.textAlign = "center"; g.fillText("FUEL", 128, 46); });
  const tl = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.75), new THREE.MeshBasicMaterial({ map: tt })); tl.position.set(-0.6, 1.9, 1.16); truck.add(tl);
  for (const [cx, cz] of [[-48, -30], [-45, -30], [-42, -30], [10, -28], [13, -28], [-80, -34]]) { const cone = mesh(new THREE.ConeGeometry(0.28, 0.75, 14), flat("#ff6a1a", 0.5)); cone.position.set(cx, 0.375, cz); G.add(cone); box(G, 0.55, 0.06, 0.55, flat("#ff6a1a", 0.5), cx, 0, cz); }
  for (const [cx, cz, k] of [[-58, -70, 3], [-55, -72, 2], [24, -66, 4]]) for (let j = 0; j < k; j++) box(G, 1.2, 1.0, 1.2, flat(j % 2 ? "#6a8a4a" : "#7a9a54", 0.7), cx + (j % 2) * 1.3, Math.floor(j / 2) * 1.0, cz, 0.06);
  const lad = new THREE.Group(); lad.position.set(-12, 0, -58); G.add(lad); const ly = flat("#f2c230", 0.4);
  for (const s2 of [-0.5, 0.5]) { const rail = box(lad, 0.1, 3.2, 0.1, ly, 0, 0, s2); rail.rotation.z = -0.5; } for (let k = 0; k < 6; k++) box(lad, 0.12, 0.06, 1.0, ly, 0.75 - k * 0.27, k * 0.48, 0);
  const tug = new THREE.Group(); tug.position.set(-48, 0, -40); tug.rotation.y = -0.3; G.add(tug); box(tug, 3, 1, 1.8, flat("#f2c230", 0.5), 0, 0.4, 0, 0.2); box(tug, 1.2, 1.1, 1.6, flat("#2a2f3a", 0.4), -0.6, 1.4, 0, 0.1);
  for (const [wx, wz] of [[1, 0.95], [1, -0.95], [-1, 0.95], [-1, -0.95]]) { const wh = mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 14), flat("#222228", 0.6)); wh.rotation.x = Math.PI / 2; wh.position.set(wx, 0.42, wz); tug.add(wh); }
  // apron markings: yellow lead-in lines and stand numbers
  for (let k = 0; k < 8; k++) { const x = -80 + k * 18; const l = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 26), new THREE.MeshBasicMaterial({ color: "#f2c230" })); l.rotation.x = -Math.PI / 2; l.position.set(x, 0.06, -46); G.add(l); }
  return { G, dish: rt.dish, clouds, rotors };
}

// ------------------------------------------------------------------ jets
const nameTex = (pink: number) => canvasTex(512, 128, (g) => {
  g.fillStyle = "#1d2a52"; g.beginPath(); g.roundRect(6, 14, 500, 100, 30); g.fill();
  g.font = "bold 70px DejaVu Sans, Arial";
  g.font = "bold 70px DejaVu Sans, Arial"; g.textAlign = "center"; g.textBaseline = "middle";
  g.lineWidth = 8; g.strokeStyle = "#2a1a08"; g.strokeText("★ GENERAL ★", 256, 66);
  g.fillStyle = pink ? "#ff4fa8" : "#ffd447"; g.fillText("★ GENERAL ★", 256, 66);
  if (pink) { const r = rng(5); g.fillStyle = "#ff3d9e"; for (let i = 0; i < 16; i++) { g.beginPath(); g.arc(200 + r() * 160, 30 + r() * 70, 8 + r() * 30, 0, 7); g.fill(); } }
});
const roundel = () => once("roundel", () => canvasTex(128, 128, (g) => { g.fillStyle = "#ffffff"; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill(); g.fillStyle = "#24427a"; g.beginPath(); g.arc(64, 64, 46, 0, 7); g.fill();
  g.fillStyle = "#ffffff"; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? 16 : 38; g.lineTo(64 + Math.cos(a) * rr, 64 + Math.sin(a) * rr); } g.fill(); }));
const PROF = [[0.02, 7], [0.3, 6.4], [0.55, 5.3], [0.76, 3.6], [0.85, 1.6], [0.86, -2.5], [0.8, -5.2], [0.66, -7]];
/** fuselage radius at x (nose +7, tail -7) */
export const rad = (x: number) => { for (let i = 0; i < PROF.length - 1; i++) { const [r0, y0] = PROF[i], [r1, y1] = PROF[i + 1]; if (x <= y0 && x >= y1) return r0 + ((r1 - r0) * (y0 - x)) / (y0 - y1); } return 0.5; };
/** a decal wrapped on the fuselage: centred at x, `len` long, around the angle `ang` (0 = +z side, pi/2 = top) spanning `span` rad.
 *  The canvas is drawn landscape (text reads nose-ward on the +z side) and turned to run along the body. */
export function decal(G: THREE.Object3D, draw: (g: CanvasRenderingContext2D) => void, x: number, len: number, ang: number, span: number, w = 512, h = 128) {
  const c = document.createElement("canvas"); c.width = h; c.height = w; const g = c.getContext("2d")!;
  g.translate(0, w); g.rotate(-Math.PI / 2); draw(g);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const geo = new THREE.CylinderGeometry(1, 1, len, 24, 24, true, ang - span / 2, span);
  { const P = geo.attributes.position as THREE.BufferAttribute; for (let i = 0; i < P.count; i++) { const yy = P.getY(i), rr = rad(x + yy) + 0.018, l = Math.hypot(P.getX(i), P.getZ(i)); P.setXYZ(i, (P.getX(i) / l) * rr, yy, (P.getZ(i) / l) * rr); } geo.computeVertexNormals(); }
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.rotation.z = -Math.PI / 2; m.position.x = x; G.add(m); return m;
}
export type Jet = THREE.Group & { setPink: (k: number) => void; canopy: THREE.Object3D; gear: THREE.Group; splat: (k: number) => void; burn: (k: number) => void };
/** the jet's skin: base colour, a lighter belly (counter-shading), panel lines with rivets, a little soot towards the tail.
 *  Mapped on the lathe: u runs round the body (u 0..0.5 = the belly), v from tail (0) to nose (1). */
function skinTex(base: string, belly: string, line: string, seed: number) {
  const t = canvasTex(1024, 512, (g) => {
    const W = 1024, Hh = 512; // x = v (along the body), y = u (round it)
    const gr = g.createLinearGradient(0, 0, 0, Hh);
    gr.addColorStop(0, belly); gr.addColorStop(0.42, belly); gr.addColorStop(0.58, base); gr.addColorStop(1, base);
    g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
    // soft mottling
    const r = rng(seed); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "255,255,255" : "0,0,0"},0.035)`; g.beginPath(); g.ellipse(r() * W, r() * Hh, 6 + r() * 30, 3 + r() * 12, r() * 3, 0, 7); g.fill(); }
    // soot towards the nozzle
    const sg = g.createLinearGradient(0, 0, 140, 0); sg.addColorStop(0, "rgba(20,18,22,0.55)"); sg.addColorStop(1, "rgba(20,18,22,0)"); g.fillStyle = sg; g.fillRect(0, 0, 140, Hh);
    // panel lines across and along the body, with rivet dots
    g.strokeStyle = line; g.lineWidth = 2.2;
    const across = [70, 150, 250, 330, 420, 500, 590, 660, 740, 820, 880];
    for (const x of across) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, Hh); g.stroke(); }
    for (const y of [64, 128, 192, 256, 320, 384, 448]) for (let k = 0; k < across.length - 1; k++) if ((k + y / 64) % 2 < 1.3) { g.beginPath(); g.moveTo(across[k], y); g.lineTo(across[k + 1], y); g.stroke(); }
    g.fillStyle = line; for (const x of across) for (let y = 6; y < Hh; y += 14) { g.beginPath(); g.arc(x + 5, y, 1.3, 0, 7); g.fill(); }
    // access hatches
    for (let i = 0; i < 9; i++) { const x = 160 + r() * 680, y = 270 + r() * 200; g.strokeRect(x, y, 26 + r() * 30, 16 + r() * 16); }
  });
  t.anisotropy = 8; return t;
}
const wingTex = (base: string, line: string) => { const t = canvasTex(256, 256, (g) => { g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = line; g.lineWidth = 2; for (let x = 0; x <= 256; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); } for (let y = 0; y <= 256; y += 96) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
  g.fillStyle = line; for (let x = 0; x <= 256; x += 64) for (let y = 4; y < 256; y += 12) { g.beginPath(); g.arc(x + 4, y, 1.1, 0, 7); g.fill(); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.45, 0.45); return t; };

export function jet(kind: "gold" | "dipper"): Jet {
  const G = new THREE.Group() as Jet;
  const gold = kind === "gold";
  const skin = gold ? skinTex("#f6c63c", "#f8d466", "rgba(150,96,10,0.55)", 3) : skinTex("#6f819b", "#b9c4d2", "rgba(28,34,48,0.5)", 8);
  const body = gold ? new THREE.MeshStandardMaterial({ map: skin, roughness: 0.22, metalness: 0.75, emissive: new THREE.Color("#5a3600"), emissiveIntensity: 0.22, envMapIntensity: 1.6 })
    : new THREE.MeshStandardMaterial({ map: skin, roughness: 0.55, metalness: 0.2 });
  const wm = gold ? new THREE.MeshStandardMaterial({ map: wingTex("#f6c63c", "rgba(150,96,10,0.55)"), roughness: 0.24, metalness: 0.75, emissive: new THREE.Color("#5a3600"), emissiveIntensity: 0.22, envMapIntensity: 1.6 })
    : new THREE.MeshStandardMaterial({ map: wingTex("#6f819b", "rgba(28,34,48,0.5)"), roughness: 0.55, metalness: 0.2 });
  const dark = flat(gold ? "#8a6414" : "#3e4a5c", 0.5), steel = flat("#9aa2ae", 0.35), black = flat("#1c1c22", 0.5);
  // fuselage: the profile resampled evenly so the skin's v runs straight along the body
  const prof: THREE.Vector2[] = []; for (let i = 0; i <= 48; i++) { const x = -7 + (14 * i) / 48; prof.push(new THREE.Vector2(Math.max(0.015, rad(x)), x)); }
  const fus = mesh(new THREE.LatheGeometry(prof, 36), body); fus.rotation.z = -Math.PI / 2; G.add(fus);
  // radome and pitot tube
  if (!gold) { const nose = mesh(new THREE.LatheGeometry(prof.filter((p) => p.y >= 5.6).map((p) => new THREE.Vector2(p.x + 0.008, p.y)), 36), flat("#4a525e", 0.45)); nose.rotation.z = -Math.PI / 2; G.add(nose); }
  const pit = cyl(G, 0.018, 0.03, 1.0, steel, 0, 0, 0, 6); pit.rotation.z = -Math.PI / 2; pit.position.set(7.4, 0, 0);
  // dorsal spine from the canopy to the fin
  const sp = mesh(new THREE.CylinderGeometry(0.32, 0.38, 6.2, 16, 1, false, -Math.PI / 2, Math.PI), body); sp.rotation.z = Math.PI / 2; sp.position.set(-1.2, 0.62, 0); G.add(sp);
  // canopy: tinted glass, a frame round its base and one hoop
  const glass = new THREE.MeshStandardMaterial({ color: "#e2f4ff", roughness: 0.03, metalness: 0.1, transparent: true, opacity: 0.18, envMapIntensity: 1.2, depthWrite: false });
  const can = mesh(new THREE.SphereGeometry(1, 32, 16), glass, false); can.scale.set(1.8, 0.95, 0.6); can.position.set(3.3, 0.72, 0); G.add(can); G.canopy = can;
  const hoop = mesh(new THREE.TorusGeometry(0.56, 0.04, 6, 24, Math.PI), dark); hoop.scale.set(0.8, 1.2, 1); hoop.rotation.y = Math.PI / 2; hoop.position.set(2.05, 0.72, 0); G.add(hoop);
  const rim = mesh(new THREE.TorusGeometry(1, 0.035, 6, 40), dark); rim.scale.set(1.78, 0.56, 1); rim.rotation.x = Math.PI / 2; rim.position.set(3.3, 0.8, 0); G.add(rim);
  box(G, 0.22, 0.6, 0.4, black, 2.2, 0.75, 0, 0.05);   // seat headrest
  // wings (leading-edge strakes, a sawtooth), tailplanes, fin with a rudder line, wingtip rails
  const wingShape = (pts: number[][]) => { const sh = new THREE.Shape(); sh.moveTo(pts[0][0], pts[0][1]); for (const q of pts.slice(1)) sh.lineTo(q[0], q[1]); return sh; };
  const wing = (pts: number[][], th: number, m: THREE.Material, y: number) => { for (const sgn of [1, -1]) {
    const g = new THREE.ExtrudeGeometry(wingShape(pts.map(([a, b]) => [a, b * sgn])), { depth: th, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2 });
    g.rotateX(Math.PI / 2); g.translate(0, y + th / 2, 0); G.add(mesh(g, m)); } };
  wing([[4.6, 0.55], [2.4, 0.8], [-2.8, 0.75], [-4.5, 5.6], [-3.4, 5.7], [-2.6, 5.7]], 0.14, wm, -0.12);
  wing([[-4.9, 0.5], [-6.9, 0.5], [-7.4, 2.7], [-6.5, 2.75]], 0.1, wm, 0.02);
  const fin = new THREE.ExtrudeGeometry(wingShape([[-3.9, 0.55], [-6.9, 0.55], [-7.6, 3.6], [-6.5, 3.65]]), { depth: 0.12, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1 }); fin.translate(0, 0, -0.06); G.add(mesh(fin, wm));
  const rud = box(G, 0.04, 2.6, 0.14, dark, -7.0, 1.0, 0); rud.rotation.z = -0.2;
  for (const sgn of [1, -1]) { const rail = cyl(G, 0.07, 0.07, 2.2, steel, 0, 0, 0, 8); rail.rotation.z = Math.PI / 2; rail.position.set(-3.6, -0.1, sgn * 5.72);
    const aam = cyl(G, 0.09, 0.09, 2.6, flat("#f2f2f2", 0.4), 0, 0, 0, 10); aam.rotation.z = Math.PI / 2; aam.position.set(-3.3, -0.24, sgn * 5.72);
    const tip = mesh(new THREE.ConeGeometry(0.09, 0.4, 10), flat(gold ? "#1d2a52" : "#d23a2e", 0.4)); tip.rotation.z = -Math.PI / 2; tip.position.set(-1.8, -0.24, sgn * 5.72); G.add(tip);
    const nav = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: sgn > 0 ? "#3aff6a" : "#ff3a3a" })); nav.position.set(-3.5, -0.02, sgn * 5.85); G.add(nav); }
  // intakes: a ramp box with a black mouth each side of the cockpit
  for (const sgn of [1, -1]) { const ib = box(G, 3.2, 0.95, 0.62, body, 0.2, -0.75, sgn * 0.78, 0.12);
    const mouth = box(G, 0.06, 0.78, 0.5, black, 1.82, -0.66, sgn * 0.8); void ib; void mouth; }
  // nozzle with petals, and the afterburner glow (scaled in flight by jet.burn)
  const noz = mesh(new THREE.CylinderGeometry(0.62, 0.7, 0.9, 20, 1, true), flat("#3a3a42", 0.3)); noz.rotation.z = Math.PI / 2; noz.position.x = -7.25; G.add(noz);
  const inner = new THREE.Mesh(new THREE.CircleGeometry(0.6, 20), new THREE.MeshBasicMaterial({ color: "#ff9a3a" })); inner.rotation.y = -Math.PI / 2; inner.position.x = -7.1; G.add(inner);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.55, 3.2, 20, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: "varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "varying vec2 vU; void main(){ float a = pow(1.0 - vU.y, 0.0) * pow(vU.y, 1.6); vec3 c = mix(vec3(1.0, 0.45, 0.1), vec3(0.5, 0.75, 1.0), vU.y * vU.y); gl_FragColor = vec4(c * a * 0.9, 1.0); }" }));
  flame.rotation.z = Math.PI / 2; flame.position.x = -7.7 - 1.6; G.add(flame); G.burn = (k: number) => { flame.visible = k > 0.01; flame.scale.set(1, k, 1); flame.position.x = -7.7 - 1.6 * k; };
  if (kind === "gold") {
    const ring = mesh(new THREE.CylinderGeometry(rad(5.05) + 0.012, rad(4.8) + 0.012, 0.25, 36, 1, true), flat("#1d2a52", 0.5)); ring.rotation.z = -Math.PI / 2; ring.position.x = 4.92; G.add(ring);
    const mats: THREE.MeshStandardMaterial[] = [];
    const tex = [nameTex(0), nameTex(1)];
    for (const a of [0, Math.PI]) { const d = decal(G, (g) => g.drawImage(tex[0].image as HTMLCanvasElement, 0, 0), 4.2, 2.3, a, 1.25); mats.push(d.material as THREE.MeshStandardMaterial); }
    G.setPink = (k) => { for (const m of mats) { const g = ((m.map as THREE.CanvasTexture).image as HTMLCanvasElement).getContext("2d")!; const want = k > 0.5 ? 1 : 0;
      if (m.userData.pink !== want) { m.userData.pink = want; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 128, 512); g.translate(0, 512); g.rotate(-Math.PI / 2); g.drawImage(tex[want].image as HTMLCanvasElement, 0, 0); g.restore(); m.map!.needsUpdate = true; } } };
  } else {
    G.setPink = () => {};
    for (const a of [0, Math.PI]) decal(G, (g) => { g.font = "bold 70px DejaVu Sans, Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 8; g.strokeStyle = "#2a3242"; g.strokeText("DIPPER", 256, 66); g.fillStyle = "#f4f4f4"; g.fillText("DIPPER", 256, 66); }, 4.3, 2.0, a, 1.1);
    for (const a of [0, Math.PI]) decal(G, (g) => g.drawImage(roundel().image as HTMLCanvasElement, 0, 0), -3.6, 1.1, a, 1.3, 128, 128);
    const stripe = mesh(new THREE.CylinderGeometry(rad(-5.35) + 0.012, rad(-5.85) + 0.012, 0.5, 36, 1, true), flat("#d23a2e", 0.5)); stripe.rotation.z = -Math.PI / 2; stripe.position.x = -5.6; G.add(stripe);
  }
  // landing gear (parked jets): nose wheel and two main wheels, fuselage bottom ~1.25 m up
  const gear = new THREE.Group(); G.add(gear); G.gear = gear; gear.visible = false;
  const tyre = flat("#26262c", 0.6), strut = flat("#c8ccd4", 0.4);
  for (const [x, z] of [[4.2, 0], [-1.6, 1.3], [-1.6, -1.3]]) {
    cyl(gear, 0.07, 0.07, 1.3, strut, x, -1.95, z, 8);
    const w = mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 16), tyre); w.rotation.x = Math.PI / 2; w.position.set(x, -1.62, z); gear.add(w);
  }
  // paint hits: pink blobs stuck on the fuselage and wing (k 0..1 grows them)
  const pink = new THREE.MeshStandardMaterial({ color: "#ff3d9e", roughness: 0.3, emissive: new THREE.Color("#5a0028"), emissiveIntensity: 0.35 });
  const sr = rng(kind === "gold" ? 3 : 8), blobs: THREE.Mesh[] = [];
  for (let i = 0; i < 26; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), pink); const a = sr() * Math.PI * 2, x = 2.0 + sr() * 4.2;
    const rr = x > 5.3 ? 0.55 : 0.86; b.position.set(x, Math.cos(a) * rr, Math.sin(a) * rr); b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, Math.cos(a), Math.sin(a))); b.userData.s = 0.18 + sr() * 0.42; b.visible = false; G.add(b); blobs.push(b); }
  G.splat = (k) => blobs.forEach((b, i) => { const q = Math.max(0, Math.min(1, k * 1.6 - i / 40)); b.visible = q > 0; b.scale.set(b.userData.s * q, b.userData.s * q * 0.35, b.userData.s * q); });
  G.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return G;
}

/** the practice missile: white body, red nose, four fins */
export function missile() {
  const G = new THREE.Group();
  const b = cyl(G, 0.16, 0.16, 2.0, flat("#f4f4f4", 0.4), 0, -1, 0, 12); b.position.set(0, 0, 0); b.rotation.z = Math.PI / 2;
  const n = mesh(new THREE.ConeGeometry(0.16, 0.6, 12), flat("#ff3d9e", 0.4)); n.rotation.z = -Math.PI / 2; n.position.x = 1.3; G.add(n);
  for (let k = 0; k < 4; k++) { const f = box(G, 0.5, 0.02, 0.36, flat("#d23a2e", 0.5), -0.8, -0.01, 0); f.rotation.x = (k * Math.PI) / 2; }
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshBasicMaterial({ color: "#ffd27a" })); glow.position.x = -1.05; G.add(glow);
  return G;
}
/** smoke puffs along a path (instanced balls, older ones bigger and fainter) */
export function smokeTrail(p: THREE.Object3D, n = 60) {
  const m = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1, transparent: true, opacity: 0.85, emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.3 });
  const balls: THREE.Mesh[] = []; for (let i = 0; i < n; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), m.clone()); b.visible = false; p.add(b); balls.push(b); }
  return (pts: THREE.Vector3[]) => balls.forEach((b, i) => { const q = pts[i]; b.visible = !!q; if (q) { const age = i / n; b.position.copy(q); b.scale.setScalar(0.35 + age * 1.6); (b.material as THREE.MeshStandardMaterial).opacity = 0.85 * (1 - age); } });
}
/** a pink paint splash: blobs thrown out from a point, k = 0..1 */
export function splash(p: THREE.Object3D, seed = 1) {
  const r = rng(seed), m = new THREE.MeshStandardMaterial({ color: "#ff3d9e", roughness: 0.35, emissive: new THREE.Color("#6a0030"), emissiveIntensity: 0.4, transparent: true });
  const bits = Array.from({ length: 34 }, () => { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), m); b.visible = false; p.add(b);
    const v = new THREE.Vector3(r() - 0.5, r() - 0.3, r() - 0.5).normalize().multiplyScalar(3 + r() * 6); return { b, v, s: 0.25 + r() * 0.55 }; });
  return (at: THREE.Vector3, k: number, drift: THREE.Vector3) => { m.opacity = Math.max(0, 1 - Math.max(0, k - 0.55) / 0.45);
    for (const q of bits) { q.b.visible = k > 0 && k < 1; q.b.position.copy(at).addScaledVector(q.v, Math.pow(k, 0.6)).addScaledVector(drift, k); q.b.scale.setScalar(q.s * (1 - 0.4 * k)); } };
}

// ------------------------------------------------------------------ interiors
/** the radar room: dark teal walls, a console with a big round scope (drawScope fills its canvas each frame) */
/** a sunny view for a window: blue sky, puffy clouds, golden fields and a green hill line */
const viewTex = () => once("view", () => canvasTex(256, 192, (g) => {
  const sk = g.createLinearGradient(0, 0, 0, 120); sk.addColorStop(0, "#2a7ee6"); sk.addColorStop(1, "#cfe8fb"); g.fillStyle = sk; g.fillRect(0, 0, 256, 192);
  g.fillStyle = "#ffffff"; for (const [x, y, r] of [[50, 50, 18], [72, 42, 22], [96, 52, 16], [180, 70, 14], [198, 62, 19], [218, 72, 13]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  g.fillStyle = "#5aa634"; g.beginPath(); g.moveTo(0, 122); for (let x = 0; x <= 256; x += 16) g.lineTo(x, 116 + 8 * Math.sin(x / 30)); g.lineTo(256, 192); g.lineTo(0, 192); g.fill();
  g.fillStyle = "#f2c040"; g.fillRect(0, 138, 256, 54); g.fillStyle = "#e0a828"; for (let y = 142; y < 192; y += 7) g.fillRect(0, y, 256, 2);
  g.fillStyle = "#e98a7a"; g.fillRect(150, 104, 14, 16); g.fillStyle = "#d6433a"; g.beginPath(); g.moveTo(148, 104); g.lineTo(157, 96); g.lineTo(166, 104); g.fill();
}));
export function radarRoom() {
  const G = new THREE.Group();
  box(G, 12, 0.2, 10, flat("#3a4256", 0.8), 0, -0.2, 0);
  const floor = canvasTex(256, 256, (g) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? "#8c96a8" : "#aab4c4"; g.fillRect(x * 32, y * 32, 32, 32); } });
  floor.wrapS = floor.wrapT = THREE.RepeatWrapping; floor.repeat.set(4, 3);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(12, 10), new THREE.MeshStandardMaterial({ map: floor, roughness: 0.6 })); fl.rotation.x = -Math.PI / 2; fl.position.y = 0.01; fl.receiveShadow = true; G.add(fl);
  const wall = flat("#efe3c8", 0.85), trim = flat("#3f8a86", 0.7);
  box(G, 12, 4, 0.3, wall, 0, 0, -3.2); box(G, 0.3, 4, 10, wall, -5.5, 0, 0); box(G, 0.3, 4, 10, wall, 5.5, 0, 0);
  box(G, 12, 1.3, 0.34, trim, 0, 0, -3.15); box(G, 0.34, 1.3, 10, trim, -5.45, 0, 0); box(G, 0.34, 1.3, 10, trim, 5.45, 0, 0);
  box(G, 12, 0.12, 0.38, flat("#f4f0e4", 0.5), 0, 1.3, -3.13);
  const vw = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.3), new THREE.MeshBasicMaterial({ map: viewTex(), toneMapped: false })); vw.position.set(2.9, 2.55, -3.03); G.add(vw);
  for (const [w2, h2, x2, y2] of [[2.1, 0.12, 2.9, 1.84], [2.1, 0.12, 2.9, 3.14], [0.12, 1.42, 1.9, 1.84], [0.12, 1.42, 3.9, 1.84], [0.08, 1.3, 2.9, 1.9]] as number[][]) box(G, w2, h2, 0.14, flat("#f4f0e4", 0.5), x2, y2, -3.0);
  // console with the scope
  box(G, 5.6, 1.0, 1.1, flat("#7a8598", 0.5), 0, 0, -2.4, 0.05);
  const top = box(G, 5.6, 0.9, 0.5, flat("#5b6578", 0.5), 0, 1.0, -2.75, 0.05); top.rotation.x = -0.3;
  const scope = document.createElement("canvas"); scope.width = scope.height = 512; const st = new THREE.CanvasTexture(scope); st.colorSpace = THREE.SRGBColorSpace;
  const sc = new THREE.Mesh(new THREE.CircleGeometry(0.62, 48), new THREE.MeshBasicMaterial({ map: st, toneMapped: false })); sc.position.set(0, 1.62, -2.48); sc.rotation.x = -0.3; G.add(sc);
  const bez = mesh(new THREE.TorusGeometry(0.66, 0.06, 10, 48), flat("#2a2f3a", 0.4)); bez.position.copy(sc.position); bez.rotation.x = -0.3; G.add(bez);
  for (const x of [-2, 2]) { const s2 = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.5), new THREE.MeshBasicMaterial({ color: "#2b8a5a" })); s2.position.set(x, 1.5, -2.62); s2.rotation.x = -0.3; G.add(s2);
    for (let k = 0; k < 5; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), new THREE.MeshBasicMaterial({ color: ["#ff4a4a", "#ffd24a", "#4aff8a"][k % 3] })); b.position.set(x - 0.3 + k * 0.15, 1.12, -2.2); G.add(b); } }
  // a wall map with pins and a clock
  const map = canvasTex(512, 320, (g) => { g.fillStyle = "#e8dcb8"; g.fillRect(0, 0, 512, 320); g.strokeStyle = "#8a7a52"; g.lineWidth = 3; g.strokeRect(4, 4, 504, 312);
    g.fillStyle = "#9ac46a"; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(60 + i * 50, 160 + Math.sin(i) * 60, 40, 28, 0, 0, 7); g.fill(); }
    g.strokeStyle = "#c0392b"; g.setLineDash([12, 8]); g.lineWidth = 4; g.beginPath(); g.moveTo(330, 10); g.lineTo(320, 310); g.stroke(); });
  const mp = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2), new THREE.MeshStandardMaterial({ map, roughness: 0.8 })); mp.position.set(-3.4, 2.5, -3.0); G.add(mp);
  const clk = canvasTex(128, 128, (g) => { g.fillStyle = "#fff"; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = "#222"; g.stroke(); g.beginPath(); g.moveTo(64, 64); g.lineTo(64, 24); g.moveTo(64, 64); g.lineTo(92, 70); g.stroke(); });
  const ck = new THREE.Mesh(new THREE.CircleGeometry(0.4, 32), new THREE.MeshBasicMaterial({ map: clk })); ck.position.set(4.6, 2.9, -3.0); G.add(ck);
  const lamp = cyl(G, 0.5, 0.2, 0.4, flat("#2a2f3a", 0.5), 0, 3.4, 0, 16);
  void lamp;
  /** draw the scope: sweep angle a, blips [x, y, strength] in -1..1 */
  const drawScope = (t: number, blips: [number, number, number][]) => {
    const g = scope.getContext("2d")!; g.fillStyle = "#04200f"; g.fillRect(0, 0, 512, 512);
    g.strokeStyle = "rgba(90,255,140,0.35)"; g.lineWidth = 2; for (const r of [60, 130, 200, 250]) { g.beginPath(); g.arc(256, 256, r, 0, 7); g.stroke(); }
    g.beginPath(); g.moveTo(0, 256); g.lineTo(512, 256); g.moveTo(256, 0); g.lineTo(256, 512); g.stroke();
    const a = t * 2.4;
    for (let k = 0; k < 40; k++) { const aa = a - k * 0.02; g.strokeStyle = `rgba(110,255,150,${0.5 * (1 - k / 40)})`; g.lineWidth = 6; g.beginPath(); g.moveTo(256, 256); g.lineTo(256 + Math.cos(aa) * 256, 256 + Math.sin(aa) * 256); g.stroke(); }
    for (const [x, y, s] of blips) { const ang = Math.atan2(y, x); let d = (a - ang) % (Math.PI * 2); if (d < 0) d += Math.PI * 2; const fade = Math.max(0.25, 1 - d / 5);
      g.fillStyle = `rgba(190,255,190,${fade * s})`; g.beginPath(); g.arc(256 + x * 230, 256 + y * 230, 10 + 14 * s * fade, 0, 7); g.fill(); }
    st.needsUpdate = true;
  };
  G.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) { m.receiveShadow = true; m.castShadow = true; } });
  return { G, drawScope };
}

/** the war room: wood panels and navy walls, a long map table with a model of the hills, a radar and two tiny jets */
export function warRoom() {
  const G = new THREE.Group();
  const floor = canvasTex(256, 256, (g) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? "#8a5a34" : "#7a4e2c"; g.fillRect(0, i * 16, 256, 16); g.fillStyle = "rgba(0,0,0,0.15)"; g.fillRect(((i * 97) % 256), i * 16, 3, 16); } });
  floor.wrapS = floor.wrapT = THREE.RepeatWrapping; floor.repeat.set(5, 5);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(14, 12), new THREE.MeshStandardMaterial({ map: floor, roughness: 0.6 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; G.add(fl);
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(8, 6), flat("#9a2e2e", 0.9)); rug.rotation.x = -Math.PI / 2; rug.position.y = 0.01; G.add(rug);
  const wallTex = canvasTex(256, 256, (g) => { g.fillStyle = "#efdcb4"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#e5cd9e"; for (let x = 0; x < 256; x += 32) g.fillRect(x, 0, 12, 256);
    g.fillStyle = "rgba(200,150,60,0.35)"; for (let y = 16; y < 256; y += 64) for (let x = 22; x < 256; x += 64) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 3 : 7; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); } });
  wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping; wallTex.repeat.set(6, 2);
  const wall = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.8 }), wood = flat("#6a3e22", 0.5);
  box(G, 14, 4.6, 0.3, wall, 0, 0, -4.5); box(G, 0.3, 4.6, 12, wall, -6.5, 0, 0); box(G, 0.3, 4.6, 12, wall, 6.5, 0, 0);
  box(G, 14, 1.3, 0.36, wood, 0, 0, -4.45); box(G, 0.36, 1.3, 12, wood, -6.45, 0, 0); box(G, 0.36, 1.3, 12, wood, 6.45, 0, 0);
  // window with sky
  const win = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.2), new THREE.MeshBasicMaterial({ map: viewTex(), toneMapped: false })); win.position.set(3.2, 2.6, -4.3); G.add(win);
  box(G, 2.8, 0.14, 0.2, flat("#f4f0e4", 0.5), 3.2, 1.45, -4.25); box(G, 2.8, 0.14, 0.2, flat("#f4f0e4", 0.5), 3.2, 3.65, -4.25);
  box(G, 0.12, 2.2, 0.2, flat("#f4f0e4", 0.5), 3.2, 1.5, -4.25); box(G, 2.6, 0.1, 0.2, flat("#f4f0e4", 0.5), 3.2, 2.55, -4.25);
  for (const x of [1.6, 4.8]) box(G, 0.6, 3.2, 0.2, flat("#2a6a4a", 0.9), x, 1.0, -4.2);
  // flags
  for (const [x, c] of [[-2.6, "#2b4a8a"], [-1.4, "#c8352b"]] as [number, string][]) { cyl(G, 0.04, 0.04, 2.8, flat("#e2b53a", 0.3), x, 0, -3.9, 8);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.6), new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 0.8 })); f.position.set(x + 0.47, 2.4, -3.9); G.add(f); }
  // the table and the model on it (a 1:1000 of the world: tiny terrain, radar tower, two jets)
  box(G, 6.4, 0.9, 3.4, wood, 0, 0, 0, 0.05); box(G, 6.6, 0.12, 3.6, flat("#4a2a16", 0.5), 0, 0.9, 0, 0.03);
  for (const s of [-1, 1]) box(G, 6.6, 0.06, 0.1, flat("#e2b53a", 0.3), 0, 1.02, s * 1.78);
  const MS = 1 / 260, model = new THREE.Group(); model.position.set(0, 1.02, 0); G.add(model);
  const mt = terrain(1600, 220, MODEL_C[0], MODEL_C[1]); mt.scale.set(MS, MS, MS); mt.position.set(-MODEL_C[0] * MS, 0, -MODEL_C[1] * MS); model.add(mt);
  // clip the model to the table top (world planes: the war room stands at the origin)
  const clip = [new THREE.Plane(new THREE.Vector3(1, 0, 0), 3.0), new THREE.Plane(new THREE.Vector3(-1, 0, 0), 3.0), new THREE.Plane(new THREE.Vector3(0, 0, 1), 1.6), new THREE.Plane(new THREE.Vector3(0, 0, -1), 1.6)];
  const mm = (mt.material as THREE.MeshStandardMaterial).clone(); mm.clippingPlanes = clip; mt.material = mm;
  // the border: a dashed red line across the model
  const bl = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 3.2), new THREE.MeshBasicMaterial({ color: "#d23a2e" })); bl.rotation.x = -Math.PI / 2; bl.position.set((BORDER - MODEL_C[0]) * MS, 0.32, 0); model.add(bl);
  const [mx, my, mz] = modelPt(ENEMY[0], ENEMY[1], ENEMY[2]);
  const tr = new THREE.Group(); tr.scale.setScalar(0.012); tr.position.set(mx, my - 1.02, mz); model.add(tr); radarStation(tr, 0, 0, 0, true);
  const j1 = jet("gold"); j1.scale.setScalar(0.025); j1.position.set(-1.6, 0.85, 0.3); model.add(j1);
  const j2 = jet("dipper"); j2.scale.setScalar(0.025); j2.position.set(-1.0, 0.32, -0.3); j2.rotation.z = 0.25; model.add(j2);
  for (const j of [j1, j2]) cyl(model, 0.006, 0.006, j.position.y, flat("#cfd4dc", 0.3), j.position.x, 0, j.position.z, 6);
  G.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) { m.receiveShadow = true; m.castShadow = true; } });
  return { G, j1, j2 };
}
