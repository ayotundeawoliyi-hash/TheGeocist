// THE NINJA SHORT · the close-up objects of the castle front, built from their real parts the way a prop maker would:
// a Kasuga stone lantern (hex base, ringed column, petal tier, a fire box with posts and a glowing paper core, a hex
// roof with curled corners, an onion finial; mossy weathered stone), red paper lanterns with real ribs and lacquer caps,
// straw-wrapped sake barrels with a painted brand label, rope lacing and a rope-handled lid, and rice bales with
// radial straw end caps and twisted rope bands.
import * as THREE from "three";
import { box, mesh, rng } from "../barings/real";
import * as P from "./paint";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";

const V = (x: number, y: number) => new THREE.Vector2(x, y);
let STONE: THREE.MeshStandardMaterial | null = null, ROPE: THREE.MeshStandardMaterial | null = null;
/** weathered granite: grey speckle, darker rain streaks, lichen and moss blotches */
export function stoneMat() {
  if (STONE) return STONE;
  const t = P.paint("lanternstone", 512, 512, (g, w, h, rr) => { g.fillStyle = "#97928a"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { const v = 90 + rr() * 90; g.fillStyle = `rgba(${v},${v - 4},${v - 10},0.35)`; g.fillRect(rr() * w, rr() * h, 2, 2); }
    for (let i = 0; i < 30; i++) { const x = rr() * w; g.strokeStyle = `rgba(40,38,34,${0.06 + rr() * 0.08})`; g.lineWidth = 4 + rr() * 10; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (rr() - 0.5) * 20, h * (0.3 + rr() * 0.7)); g.stroke(); }
    for (let i = 0; i < 26; i++) { const x = rr() * w, y = rr() * h, rad = 8 + rr() * 34, moss = rr() < 0.6;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, moss ? "rgba(84,110,46,0.75)" : "rgba(196,190,150,0.5)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
      if (moss) for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(${100 + rr() * 50},${130 + rr() * 50},60,0.6)`; g.fillRect(x + (rr() - 0.5) * rad * 1.4, y + (rr() - 0.5) * rad * 1.4, 2, 2); } } }, 12);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; STONE = new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }); return STONE;
}
/** twisted straw rope: diagonal strands */
export function ropeMat() {
  if (ROPE) return ROPE;
  const t = P.paint("rope3", 256, 64, (g, w, h, rr) => { g.fillStyle = "#9a7a42"; g.fillRect(0, 0, w, h);
    for (let x = -h; x < w + h; x += 12) { const gr = g.createLinearGradient(x, 0, x + 10, 0); gr.addColorStop(0, "#6a4e26"); gr.addColorStop(0.5, "#d4b06a"); gr.addColorStop(1, "#6a4e26"); g.fillStyle = gr; g.beginPath(); g.moveTo(x, h); g.lineTo(x + 10, h); g.lineTo(x + 10 + h * 0.6, 0); g.lineTo(x + h * 0.6, 0); g.fill(); }
    for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(240,220,160,${rr() * 0.3})`; g.fillRect(rr() * w, rr() * h, 3, 1); } }, 13);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 1); ROPE = new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }); return ROPE;
}
const ring = (p: THREE.Object3D, R: number, tube: number, y: number, rot: "x" | "y" = "x") => { const m = mesh(new THREE.TorusGeometry(R, tube, 8, 40), ropeMat()); if (rot === "x") m.rotation.x = Math.PI / 2; else m.rotation.y = Math.PI / 2; m.position.y = y; p.add(m); return m; };

/** a Kasuga stone lantern about 2 m tall; returns the glowing core so the caller can light it */
export function stoneLantern(g: THREE.Object3D, night: boolean, seed = 1) {
  const r = rng(seed), S = stoneMat();
  const hex = (rt: number, rb: number, h: number, y: number) => { const m = mesh(new THREE.CylinderGeometry(rt, rb, h, 6), S); m.position.y = y + h / 2; m.rotation.y = Math.PI / 6; g.add(m); return m; };
  hex(0.38, 0.42, 0.14, 0); hex(0.3, 0.37, 0.1, 0.14);   // base slab and its sloped lotus step
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2, pt = mesh(new THREE.SphereGeometry(0.07, 8, 6), S); pt.scale.set(1, 0.45, 0.6); pt.position.set(Math.cos(a) * 0.3, 0.25, Math.sin(a) * 0.3); pt.rotation.y = -a; g.add(pt); }
  const col = mesh(new THREE.LatheGeometry([V(0.0, 0), V(0.16, 0), V(0.13, 0.05), V(0.115, 0.3), V(0.14, 0.33), V(0.14, 0.37), V(0.115, 0.4), V(0.11, 0.66), V(0.135, 0.7), V(0.17, 0.74), V(0, 0.74)], 20), S);
  col.position.y = 0.26; g.add(col);
  hex(0.36, 0.2, 0.16, 1.0); hex(0.37, 0.36, 0.04, 1.16);   // the petal tier under the fire box
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + Math.PI / 6, pt = mesh(new THREE.SphereGeometry(0.09, 8, 6), S); pt.scale.set(1, 0.5, 0.5); pt.position.set(Math.cos(a) * 0.25, 1.05, Math.sin(a) * 0.25); pt.rotation.y = -a; g.add(pt); }
  // the fire box: six stone posts round a paper core, a top and bottom frame, two lattice faces
  const core = mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.3, 6), new THREE.MeshStandardMaterial({ color: "#fff0cc", emissive: "#ffa648", emissiveIntensity: night ? 2.2 : 0.25, roughness: 0.9 }), false);
  core.position.y = 1.35; core.rotation.y = Math.PI / 6; core.userData.noPaint = true; g.add(core);
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; box(g, 0.06, 0.34, 0.06, S, Math.cos(a) * 0.22, 1.18, Math.sin(a) * 0.22); }
  hex(0.25, 0.25, 0.04, 1.52);
  for (const a of [Math.PI / 2, -Math.PI / 2 + 0.0]) { const fx = Math.cos(a + Math.PI / 6 * 0) * 0, fz = Math.sin(a) * 0.19;
    for (let k = -1; k <= 1; k++) box(g, 0.02, 0.3, 0.02, S, fx + k * 0.07, 1.2, fz); }
  // the roof: a hex hat with a lip, six curled-up corners, a ridge rib to each corner
  hex(0.48, 0.49, 0.04, 1.56); const kasa = hex(0.12, 0.47, 0.22, 1.6); void kasa;
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2;
    const curl = mesh(new THREE.TorusGeometry(0.045, 0.02, 6, 10, Math.PI * 1.2), S); curl.position.set(Math.cos(a) * 0.49, 1.66, Math.sin(a) * 0.5); curl.rotation.set(0, -a + Math.PI / 2, 0); g.add(curl);
  }
  const fin = mesh(new THREE.LatheGeometry([V(0, 0), V(0.1, 0), V(0.1, 0.05), V(0.07, 0.07), V(0.11, 0.13), V(0.12, 0.19), V(0.09, 0.26), V(0.03, 0.32), V(0, 0.36)], 18), S);
  fin.position.y = 1.8; g.add(fin);
  g.rotation.y = r() * 0.4 - 0.2; return core;
}

/** a red paper chochin with real ribs, black lacquer caps with brass rims, a cord and hook */
export function chochin(g: THREE.Object3D, night: boolean, word = "御", H = 0.78, R = 0.29) {
  const tex = P.paint("chochin2_" + word, 512, 256, (c, w, h) => { c.fillStyle = "#e23a28"; c.fillRect(0, 0, w, h);
    const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "rgba(60,0,0,0.35)"); gr.addColorStop(0.18, "rgba(0,0,0,0)"); gr.addColorStop(0.82, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(60,0,0,0.35)"); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.fillStyle = "#1a1012"; c.fillRect(0, h * 0.08, w, 10); c.fillRect(0, h * 0.9, w, 10);
    c.font = "bold 128px serif"; c.textAlign = "center"; c.textBaseline = "middle"; for (const x of [0.25, 0.75]) c.fillText(word, w * x, h * 0.52); }, 21);
  const pts: THREE.Vector2[] = []; for (let i = 0; i <= 64; i++) { const u = i / 64, y = u * H, rr = R * (0.55 + 0.45 * Math.sin(Math.PI * u)) * (1 - 0.03 * (0.5 + 0.5 * Math.cos(u * Math.PI * 2 * 15))); pts.push(V(rr, y)); }
  const body = mesh(new THREE.LatheGeometry(pts, 28), new THREE.MeshStandardMaterial({ map: tex, emissive: "#ff6a30", emissiveMap: tex, emissiveIntensity: night ? 1.1 : 0.12, roughness: 0.75, side: THREE.DoubleSide }), false);
  body.position.y = -H - 0.1; body.userData.noPaint = true; g.add(body);
  const LAC = new THREE.MeshStandardMaterial({ color: "#151012", roughness: 0.25 }), BR = new THREE.MeshStandardMaterial({ color: "#c99a3e", roughness: 0.3, metalness: 0.7 });
  for (const [y, rr] of [[-0.1, R * 0.6], [-H - 0.12, R * 0.6]] as [number, number][]) { const cp = mesh(new THREE.CylinderGeometry(rr, rr, 0.07, 24), LAC); cp.position.y = y - 0.01; g.add(cp);
    const rim = mesh(new THREE.TorusGeometry(rr, 0.008, 6, 28), BR); rim.rotation.x = Math.PI / 2; rim.position.y = y + (y > -0.2 ? -0.045 : 0.025); g.add(rim); }
  const cord = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.12, 5), "#2a1a12"); cord.position.y = -0.02; g.add(cord);
  const hook = mesh(new THREE.TorusGeometry(0.03, 0.006, 6, 12), BR); hook.position.y = 0.04; g.add(hook);
  return body;
}

/** a straw-wrapped sake barrel (komodaru) with a painted brand label, rope lacing, rope bands, a lid with rope handles */
export function sakeBarrel(G: THREE.Object3D, x: number, y: number, z: number, ry: number, brand: number) {
  const names = [["大吉", "#b01e24"], ["松竹", "#1a3a7a"], ["富士", "#b01e24"], ["白鶴", "#1a5a3a"]] as const, [nm, col] = names[brand % names.length];
  const tex = P.paint("komodaru" + brand, 1024, 384, (c, w, h, rr) => { c.fillStyle = "#d2b67c"; c.fillRect(0, 0, w, h);
    for (let row = 0; row < h; row += 8) for (let col2 = 0; col2 < w; col2 += 10) { const v = 0.8 + rr() * 0.3; c.fillStyle = `rgba(${Math.round(150 * v)},${Math.round(112 * v)},${Math.round(56 * v)},0.5)`; c.fillRect(col2 + ((row / 8) % 2) * 5, row, 6, 3); }
    for (let i = 0; i < 2600; i++) { c.strokeStyle = `rgba(${130 + rr() * 80},${100 + rr() * 50},45,0.45)`; c.lineWidth = 1; const xx = rr() * w, yy = rr() * h; c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx + (rr() - 0.5) * 3, yy + 6 + rr() * 10); c.stroke(); }
    c.strokeStyle = "#6a4a22"; c.lineWidth = 6; for (const [y0, y1] of [[0, h * 0.18], [h * 0.82, h]]) for (let xx = 0; xx < w; xx += 64) { c.beginPath(); c.moveTo(xx, y0); c.lineTo(xx + 32, y1); c.lineTo(xx + 64, y0); c.stroke(); }   // rope lacing
    for (const lx of [0.25, 0.75]) { const X = w * lx;
      c.fillStyle = "#f3ecd8"; c.fillRect(X - 110, h * 0.2, 220, h * 0.6); c.strokeStyle = col; c.lineWidth = 10; c.strokeRect(X - 100, h * 0.23, 200, h * 0.54);
      c.fillStyle = col; c.beginPath(); c.arc(X, h * 0.3, 18, 0, 7); c.fill();
      c.fillStyle = "#141012"; c.font = "bold 96px serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(nm[0], X, h * 0.46); c.fillText(nm[1], X, h * 0.66); } }, 30 + brand);
  const pts: THREE.Vector2[] = []; for (let i = 0; i <= 20; i++) { const u = i / 20; pts.push(V(0.33 + 0.035 * Math.sin(Math.PI * u), u * 0.64)); }
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; G.add(g);
  const b = mesh(new THREE.LatheGeometry(pts, 32), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 })); g.add(b);
  const lidT = P.paint("caskLid", 256, 256, (c, w, h, rr) => { c.fillStyle = "#b08a58"; c.fillRect(0, 0, w, h); for (let x2 = 0; x2 < w; x2 += 42) { c.fillStyle = "rgba(60,36,16,0.6)"; c.fillRect(x2, 0, 3, h); }
    for (let i = 0; i < 400; i++) { c.strokeStyle = `rgba(90,60,30,${rr() * 0.3})`; const xx = rr() * w; c.beginPath(); c.moveTo(xx, 0); c.lineTo(xx + 4, h); c.stroke(); } }, 14);
  const lid = mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.03, 28), new THREE.MeshStandardMaterial({ map: lidT, roughness: 0.8 })); lid.position.y = 0.645; g.add(lid);
  ring(g, 0.335, 0.022, 0.03); ring(g, 0.335, 0.022, 0.61); ring(g, 0.36, 0.018, 0.32);
  for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { const hd = mesh(new THREE.TorusGeometry(0.06, 0.014, 6, 12, Math.PI), ropeMat()); hd.position.set(Math.cos(a) * 0.24, 0.66, Math.sin(a) * 0.24); hd.rotation.y = -a + Math.PI / 2; g.add(hd); }
  return g;
}

/** a rice-straw bale (tawara) lying on its side: fibrous body, radial straw end caps, three twisted rope bands */
export function riceBale(G: THREE.Object3D, x: number, y: number, z: number, ry: number) {
  const body = P.paint("tawara2", 512, 256, (c, w, h, rr) => { c.fillStyle = "#c6a25a"; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 5000; i++) { const v = rr(); c.strokeStyle = `rgba(${150 + v * 90},${115 + v * 70},${50 + v * 30},0.55)`; c.lineWidth = 1 + rr(); const yy = rr() * h, xx = rr() * w; c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx + 20 + rr() * 40, yy + (rr() - 0.5) * 3); c.stroke(); } }, 15);
  const capT = P.paint("tawaraCap", 256, 256, (c, w, h, rr) => { c.fillStyle = "#b8944e"; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 700; i++) { const a = rr() * Math.PI * 2, r0 = rr() * 20, r1 = 60 + rr() * 68, v = rr(); c.strokeStyle = `rgba(${140 + v * 90},${105 + v * 70},${45 + v * 30},0.6)`; c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * r0, h / 2 + Math.sin(a) * r0); c.lineTo(w / 2 + Math.cos(a) * r1, h / 2 + Math.sin(a) * r1); c.stroke(); }
    c.fillStyle = "#7a5a2a"; c.beginPath(); c.arc(w / 2, h / 2, 14, 0, 7); c.fill(); }, 16);
  const pts: THREE.Vector2[] = []; for (let i = 0; i <= 24; i++) { const u = i / 24; pts.push(V(0.2 + 0.06 * Math.sin(Math.PI * u), u * 0.8 - 0.4)); }
  const g = new THREE.Group(); g.position.set(x, y + 0.25, z); g.rotation.y = ry; G.add(g);
  const b = mesh(new THREE.LatheGeometry(pts, 28), new THREE.MeshStandardMaterial({ map: body, roughness: 1 })); b.rotation.z = Math.PI / 2; g.add(b);
  for (const s of [-1, 1]) { const cp = mesh(new THREE.CircleGeometry(0.23, 24), new THREE.MeshStandardMaterial({ map: capT, roughness: 1, side: THREE.DoubleSide })); cp.position.x = s * 0.41; cp.rotation.y = s * Math.PI / 2; cp.scale.setScalar(1.05); g.add(cp);
    const lip = mesh(new THREE.TorusGeometry(0.22, 0.03, 6, 24), new THREE.MeshStandardMaterial({ map: body, roughness: 1 })); lip.position.x = s * 0.4; lip.rotation.y = Math.PI / 2; g.add(lip); }
  for (const xx of [-0.26, 0, 0.26]) { const t = mesh(new THREE.TorusGeometry(0.2 + 0.06 * Math.sin(Math.PI * (xx / 0.8 + 0.5)) + 0.005, 0.018, 6, 28), ropeMat()); t.rotation.y = Math.PI / 2; t.position.x = xx; g.add(t); }
  return g;
}

/** the taiko alarm drum: a bulging red-lacquer barrel with stave lines, hide heads painted with a three-comma crest,
 *  two rings of iron tacks, carry rings, a carved stand, two beaters with wrapped grips */
export function taiko(G: THREE.Object3D, x: number, z: number, ry: number) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; G.add(g);
  const bodyT = P.paint("taikoBody", 512, 256, (c, w, h, rr) => { c.fillStyle = "#8a1e16"; c.fillRect(0, 0, w, h);
    for (let x2 = 0; x2 < w; x2 += 32) { c.fillStyle = "rgba(30,0,0,0.35)"; c.fillRect(x2, 0, 2, h); c.fillStyle = "rgba(255,120,90,0.08)"; c.fillRect(x2 + 4, 0, 10, h); }
    for (let i = 0; i < 200; i++) { c.fillStyle = `rgba(40,10,6,${rr() * 0.2})`; c.fillRect(rr() * w, rr() * h, 1 + rr() * 6, 1); } }, 17);
  const headT = P.paint("taikoHead", 256, 256, (c, w, h) => { c.fillStyle = "#ead9b4"; c.fillRect(0, 0, w, h); const gr = c.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, 128); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(90,60,20,0.4)"); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.fillStyle = "#1a1416"; for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2; c.save(); c.translate(w / 2, h / 2); c.rotate(a); c.beginPath(); c.arc(0, -26, 22, 0, Math.PI * 2); c.fill(); c.beginPath(); c.moveTo(-22, -26); c.quadraticCurveTo(-30, 20, 18, 34); c.quadraticCurveTo(-8, 10, 22, -26); c.fill(); c.restore(); } }, 18);
  const pts: THREE.Vector2[] = []; for (let i = 0; i <= 20; i++) { const u = i / 20; pts.push(V(0.5 + 0.08 * Math.sin(Math.PI * u), u * 0.72 - 0.36)); }
  const drum = new THREE.Group(); drum.position.y = 1.28; drum.rotation.z = Math.PI / 2; g.add(drum);
  drum.add(mesh(new THREE.LatheGeometry(pts, 36), new THREE.MeshStandardMaterial({ map: bodyT, roughness: 0.35 })));
  const IR = new THREE.MeshStandardMaterial({ color: "#26262c", roughness: 0.4, metalness: 0.6 }), BR = new THREE.MeshStandardMaterial({ color: "#c99a3e", roughness: 0.3, metalness: 0.7 });
  const tg = new THREE.SphereGeometry(0.011, 6, 5), tacks: THREE.Matrix4[] = [];
  for (const s of [-1, 1]) { const hd = mesh(new THREE.CircleGeometry(0.5, 36), new THREE.MeshStandardMaterial({ map: headT, roughness: 0.85 })); hd.rotation.x = s * Math.PI / 2; hd.position.y = s * 0.361; drum.add(hd);
    for (const [rr2, yy] of [[0.508, 0.335], [0.52, 0.31]] as [number, number][]) for (let k = 0; k < 64; k++) { const a = (k / 64) * Math.PI * 2; tacks.push(new THREE.Matrix4().makeTranslation(Math.cos(a) * rr2, s * yy, Math.sin(a) * rr2)); } }
  const im = new THREE.InstancedMesh(tg, IR, tacks.length); tacks.forEach((m, i) => im.setMatrixAt(i, m)); drum.add(im);
  for (const a of [Math.PI / 2, -Math.PI / 2]) { const cr = mesh(new THREE.TorusGeometry(0.05, 0.01, 6, 14), BR); cr.position.set(Math.cos(a) * 0.585, 0, Math.sin(a) * 0.585); cr.rotation.y = -a; drum.add(cr); }
  const wood = new THREE.MeshStandardMaterial({ color: "#5a3a26", roughness: 0.6 }), dark = new THREE.MeshStandardMaterial({ color: "#2a1c16", roughness: 0.5 });
  for (const s of [-1, 1]) { for (const dz of [-0.28, 0.28]) { const lg = box(g, 0.09, 1.1, 0.09, wood, s * 0.46, 0, dz); lg.rotation.x = -Math.sign(dz) * 0.16; }
    box(g, 0.12, 0.08, 0.74, dark, s * 0.46, 0.0, 0); box(g, 0.1, 0.07, 0.6, wood, s * 0.46, 0.6, 0);
    const cradle = mesh(new THREE.TorusGeometry(0.2, 0.035, 6, 14, Math.PI), dark); cradle.position.set(s * 0.46, 1.08, 0); cradle.rotation.set(0, Math.PI / 2, Math.PI); g.add(cradle); }
  box(g, 0.92, 0.07, 0.08, wood, 0, 0.25, 0);
  box(g, 0.1, 0.12, 0.36, dark, 0.56, 0.62, 0);   // a beater holder on the stand's side
  for (const s of [-1, 1]) { const b = new THREE.Group(); b.position.set(0.6, 0.9, s * 0.07); b.rotation.set(0, 0, s * 0.06); g.add(b);
    b.add(mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.46, 8), "#c9a878")); const grip = mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.14, 8), ropeMat()); grip.position.y = -0.15; b.add(grip); }
  return g;
}

/** a Japanese well (ido): a round wall of fitted river stones in mortar, a flat stone rim, a slim notched wooden frame
 *  (igeta) on top, a round plank lid slid half off, two posts with a shingle roof, a pulley wheel, a rope down to a
 *  hanging bucket, a second bucket and a bamboo ladle on the frame, stepping stones and moss round the foot */
export function well(G: THREE.Object3D, x: number, z: number, night: boolean) {
  const g = new THREE.Group(); g.position.set(x, 0, z); G.add(g); const r = rng(41);
  const wallT = P.paint("wellStones", 1024, 256, (c, w, h, rr) => { c.fillStyle = "#5c574e"; c.fillRect(0, 0, w, h);
    for (let y = 6; y < h; ) { const bh = 44 + rr() * 22; for (let x2 = -rr() * 60; x2 < w; ) { const bw = 60 + rr() * 70, v = 0.8 + rr() * 0.3, warm = rr();
        const cx = x2 + bw / 2, cy = y + bh / 2, gr = c.createRadialGradient(cx - bw * 0.15, cy - bh * 0.25, 4, cx, cy, bw * 0.6);
        gr.addColorStop(0, `rgb(${Math.round((138 + 14 * warm) * v)},${Math.round((132 + 6 * warm) * v)},${Math.round(118 * v)})`); gr.addColorStop(1, `rgb(${Math.round(92 * v)},${Math.round(88 * v)},${Math.round(80 * v)})`);
        c.fillStyle = gr; c.beginPath(); c.ellipse(cx, cy, bw / 2 - 3, bh / 2 - 3, (rr() - 0.5) * 0.2, 0, 7); c.fill();
        if (rr() < 0.35) { c.fillStyle = `rgba(80,110,50,${0.3 + rr() * 0.3})`; c.beginPath(); c.ellipse(cx + (rr() - 0.5) * bw * 0.4, cy + bh * 0.25, bw * 0.25, bh * 0.15, 0, 0, 7); c.fill(); }
        x2 += bw; } y += bh; }
    const dg = c.createLinearGradient(0, 0, 0, h); dg.addColorStop(0, "rgba(0,0,0,0)"); dg.addColorStop(1, "rgba(30,40,20,0.35)"); c.fillStyle = dg; c.fillRect(0, 0, w, h); }, 22);
  wallT.wrapS = THREE.RepeatWrapping; wallT.repeat.set(2, 1);
  const wm = new THREE.MeshStandardMaterial({ map: wallT, roughness: 0.95 });
  const outer = mesh(new THREE.CylinderGeometry(0.66, 0.7, 0.72, 40, 1, true), wm); outer.position.y = 0.36; g.add(outer);
  const inner = mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.72, 40, 1, true), new THREE.MeshStandardMaterial({ map: wallT, roughness: 0.95, side: THREE.BackSide, color: "#6a6a66" })); inner.position.y = 0.36; g.add(inner);
  // the rim: flat cut stones round the top
  const S = stoneMat();
  const prof = [V(0.5, 0), V(0.74, 0), V(0.75, 0.05), V(0.73, 0.09), V(0.51, 0.09), V(0.49, 0.05), V(0.5, 0)];   // a ring of cut stones: open in the middle
  for (let k = 0; k < 10; k++) { const a0 = (k / 10) * Math.PI * 2, seg = mesh(new THREE.LatheGeometry(prof, 6, a0 + 0.015, Math.PI * 2 / 10 - 0.03), S); seg.position.y = 0.72; g.add(seg); }
  // looking in: the shaft darkens with depth down to black water with a sky glint
  const shaftT = P.paint("wellShaft", 64, 256, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(0,0,0,0.92)"); c.fillStyle = gr; c.fillRect(0, 0, w, h); }, 25);
  const shade = mesh(new THREE.CylinderGeometry(0.495, 0.495, 0.25, 32, 1, true), new THREE.MeshBasicMaterial({ map: shaftT, transparent: true, opacity: 0.6, side: THREE.BackSide, depthWrite: false }), false); shade.position.y = 0.675; shade.userData.noPaint = true; g.add(shade);
  const hole = mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.1, 32), new THREE.MeshStandardMaterial({ color: "#0d1418", roughness: 0.9 })); hole.position.y = 0.77; g.add(hole);
  // the water: a real mirror surface (it reflects the rim, roof, rope and sky above) broken by slow ripples spreading
  // from a drip, deep green-teal where it shows through, darker in the shadow of the shaft walls; a leaf floating on it
  const WATER_SHADER = {
    name: "WellWater",
    uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uT: { value: 0 }, uDeep: { value: new THREE.Color(night ? "#04121a" : "#0d2a2c") } },
    vertexShader: `uniform mat4 textureMatrix; varying vec4 vUv; varying vec2 vP;
      void main() { vP = position.xy; vUv = textureMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 color; uniform sampler2D tDiffuse; uniform float uT; uniform vec3 uDeep; varying vec4 vUv; varying vec2 vP;
      void main() {
        vec2 c = vec2(-0.12, 0.08); float d = length(vP - c);
        float w = sin(d * 70.0 - uT * 5.0) * exp(-d * 5.0) * 0.8 + sin(vP.x * 23.0 + uT * 1.3) * 0.15 + sin(vP.y * 31.0 - uT * 1.7) * 0.12;
        vec2 dir = normalize(vP - c + 1e-4);
        vec4 uv = vUv; uv.xy += dir * w * 0.012 * uv.w;
        vec3 refl = texture2DProj(tDiffuse, uv).rgb;
        float r = length(vP) / 0.5; float edge = smoothstep(0.55, 1.0, r);
        vec3 col = mix(uDeep, refl * color, 0.72);
        col += vec3(0.9, 0.95, 1.0) * pow(max(w, 0.0), 6.0) * 0.18;   // tiny glints on ripple crests
        col *= 1.0 - edge * 0.55;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` };
  const water = new Reflector(new THREE.CircleGeometry(0.5, 48), { shader: WATER_SHADER as never, color: night ? "#7a9ab0" : "#a8c4c8", textureWidth: 512, textureHeight: 512, clipBias: 0.003, multisample: 0 });
  water.rotation.x = -Math.PI / 2; water.position.y = 0.55; water.userData.noPaint = true; water.userData.cutout = true; g.add(water);
  const leafM = mesh(new THREE.CircleGeometry(0.045, 8), new THREE.MeshStandardMaterial({ color: "#b8862a", roughness: 0.6 })); leafM.scale.set(1, 0.45, 1); leafM.rotation.x = -Math.PI / 2; leafM.position.set(0.18, 0.553, -0.1); g.add(leafM);
  g.userData.tick = (t: number) => { ((water.material as THREE.ShaderMaterial).uniforms.uT.value = t); leafM.position.x = 0.18 + 0.02 * Math.sin(t * 0.4); leafM.rotation.z = t * 0.08; };
  hole.visible = false;
  // the igeta: four slim beams crossing in a # with notched overhanging ends
  const hin = new THREE.MeshStandardMaterial({ color: "#9a7650", roughness: 0.75 }), dark = new THREE.MeshStandardMaterial({ color: "#3c2a20", roughness: 0.8 });
  for (const s2 of [-1, 1]) { box(g, 1.75, 0.09, 0.1, hin, 0, 0.8, s2 * 0.55); box(g, 0.1, 0.09, 1.75, hin, s2 * 0.55, 0.85, 0);
    for (const e of [-1, 1]) { box(g, 0.02, 0.07, 0.11, dark, e * 0.8, 0.81, s2 * 0.55); box(g, 0.11, 0.07, 0.02, dark, s2 * 0.55, 0.86, e * 0.8); } }
  // the lid: round, planks with two battens, slid half off and tilted onto the frame
  const lidT = P.paint("wellLid", 256, 256, (c, w, h, rr) => { c.fillStyle = "#a88458"; c.fillRect(0, 0, w, h); for (let x2 = 0; x2 < w; x2 += 36) { c.fillStyle = "rgba(50,30,14,0.7)"; c.fillRect(x2, 0, 3, h); c.fillStyle = "rgba(255,230,180,0.1)"; c.fillRect(x2 + 4, 0, 8, h); }
    for (let i = 0; i < 300; i++) { c.strokeStyle = `rgba(90,60,30,${rr() * 0.3})`; const xx = rr() * w; c.beginPath(); c.moveTo(xx, 0); c.lineTo(xx + 3, h); c.stroke(); } }, 23);
  const lid = new THREE.Group(); lid.visible = false;   // (no lid: it hid the opening)
  lid.add(mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.035, 32), new THREE.MeshStandardMaterial({ map: lidT, roughness: 0.8 })));
  for (const bz of [-0.22, 0.22]) box(lid, 0.9, 0.04, 0.07, dark, 0, 0.017, bz);
  const knob = mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 12, Math.PI), ropeMat()); knob.position.y = 0.04; lid.add(knob);
  // posts, beam, shingle roof, pulley
  for (const s2 of [-1, 1]) { box(g, 0.11, 2.3, 0.11, dark, s2 * 0.95, 0, 0); box(g, 0.2, 0.06, 0.2, S, s2 * 0.95, 0, 0); }
  box(g, 2.1, 0.12, 0.12, dark, 0, 2.15, 0);
  const roofT = P.paint("wellRoof2", 512, 256, (c, w, h, rr) => { c.fillStyle = "#4a3426"; c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 26) for (let x2 = ((y / 26) % 2) * 20; x2 < w; x2 += 40) { const v = 0.8 + rr() * 0.4; c.fillStyle = `rgb(${Math.round(110 * v)},${Math.round(80 * v)},${Math.round(56 * v)})`; c.fillRect(x2 + 1, y + 1, 38, 24); c.fillStyle = "rgba(0,0,0,0.4)"; c.fillRect(x2 + 1, y + 21, 38, 4); } }, 24);
  for (const s2 of [-1, 1]) { const rf = box(g, 2.5, 0.05, 0.95, new THREE.MeshStandardMaterial({ map: roofT, roughness: 0.85 }), 0, 0, 0); rf.position.set(0, 2.4, s2 * 0.4); rf.rotation.x = s2 * 0.55; }
  box(g, 2.6, 0.1, 0.1, dark, 0, 2.54, 0);
  const IRN = new THREE.MeshStandardMaterial({ color: "#2a2a30", roughness: 0.45, metalness: 0.6 });
  const pul = mesh(new THREE.TorusGeometry(0.1, 0.03, 8, 22), new THREE.MeshStandardMaterial({ color: "#6a4a30", roughness: 0.6 })); pul.position.set(0, 1.92, 0); g.add(pul);
  const hub = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 10), IRN); hub.rotation.x = Math.PI / 2; hub.position.set(0, 1.92, 0); g.add(hub);
  for (const s2 of [-1, 1]) box(g, 0.03, 0.2, 0.02, IRN, 0, 1.94, s2 * 0.05);
  // rope: one side down into the well with a bucket hanging at the mouth, the other tied off on the post
  const ropeA = mesh(new THREE.CylinderGeometry(0.009, 0.009, 1.06, 5), ropeMat()); ropeA.position.set(-0.1, 1.38, 0); g.add(ropeA);
  const ropeB = mesh(new THREE.CylinderGeometry(0.009, 0.009, 1.0, 5), ropeMat()); ropeB.position.set(0.1, 1.42, 0); ropeB.rotation.z = -0.05; g.add(ropeB);
  const staves = new THREE.MeshStandardMaterial({ map: P.paint("staves", 128, 64, (c, w, h) => { c.fillStyle = "#9a7448"; c.fillRect(0, 0, w, h); for (let x2 = 0; x2 < w; x2 += 11) { c.fillStyle = "rgba(50,30,14,0.6)"; c.fillRect(x2, 0, 2, h); } }, 20), roughness: 0.8 });
  const bucket = (p: THREE.Object3D, bx: number, by: number, bz: number, ry: number) => { const bk = new THREE.Group(); bk.position.set(bx, by, bz); bk.rotation.y = ry; p.add(bk);
    const b = mesh(new THREE.CylinderGeometry(0.14, 0.115, 0.24, 16, 1, true), staves); b.position.y = 0.12; bk.add(b);
    const bot = mesh(new THREE.CircleGeometry(0.115, 16), staves); bot.rotation.x = -Math.PI / 2; bot.position.y = 0.02; bk.add(bot);
    for (const y of [0.05, 0.2]) { const t = mesh(new THREE.TorusGeometry(y > 0.1 ? 0.137 : 0.12, 0.008, 6, 20), IRN); t.rotation.x = Math.PI / 2; t.position.y = y; bk.add(t); }
    const hd = mesh(new THREE.TorusGeometry(0.14, 0.007, 6, 16, Math.PI), IRN); hd.position.y = 0.24; bk.add(hd); return bk; };
  bucket(g, -0.1, 0.62, 0, 0.3);
  bucket(g, -0.62, 0.895, 0.62, 1.2);
  const ladle = new THREE.Group(); ladle.position.set(0.55, 0.9, -0.55); ladle.rotation.y = -0.6; g.add(ladle);
  const handle = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.5, 6), "#c8b070"); handle.rotation.z = Math.PI / 2; handle.position.x = 0.2; ladle.add(handle);
  const cup = mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.07, 12), "#c8b070"); cup.position.y = 0.03; ladle.add(cup);
  // stepping stones and a little moss round the foot
  for (const [sx, sz, sr] of [[0.2, 1.15, 0.22], [-0.45, 1.5, 0.2], [0.35, 1.85, 0.24], [1.05, 0.7, 0.18]] as number[][]) { const st = mesh(new THREE.CylinderGeometry(sr, sr * 1.05, 0.06, 9), S); st.position.set(sx, 0.03, sz); st.rotation.y = r() * 3; st.scale.z = 0.8; g.add(st); }
  return g;
}
