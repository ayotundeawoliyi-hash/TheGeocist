// Detailed props for the steamboat short, in the cartoon-shorts kit's painted look (kitpaint.ts + kit ink): every prop
// has 3-6 layers of small parts (fittings, straps, handles, labels, tools) so it holds up in a close-up.
// World metres, y up, every builder returns a Group with its base at y = 0. No rows of small dots or holes anywhere
// (the user's rule): bolts and rivets are left out; seams, straps and bands carry the detail instead.
import * as THREE from "three";
import { box, cyl, mesh, rng, canvasTex } from "../barings/real";
import { K, wood } from "./kitpaint";
import { flatPaint } from "./kit/painted_wood";
import { roundedBox } from "./kit/materials";
import { img, lathe, decal, ingot } from "./items";

const g = () => new THREE.Group();
type V3 = [number, number, number];
const v3 = (p: V3) => new THREE.Vector3(...p);
/** a tube along points (pipes, rods, chains of handles) */
export const tube = (p: THREE.Object3D, pts: V3[], r: number, m: THREE.Material, seg = 48, closed = false) => {
  const o = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(v3), closed), seg, r, 10, closed), m); p.add(o); return o;
};
/** a pipe flange: a short fat disc around a pipe at p, facing dir */
const flange = (p: THREE.Object3D, at: V3, dir: V3, r: number, m: THREE.Material) => {
  const o = mesh(new THREE.CylinderGeometry(r, r, r * 0.5, 20), m); o.position.set(...at); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v3(dir).normalize()); p.add(o); return o;
};
const M = {
  lagging: () => wood({ base: "#3f8a5c", metres: 0.8, width: 0.1, len: 0, nails: false, grain: 0.35, edge: 0.2, seamWidth: 0.01, vertical: true, box: false, seed: 21 }),
  velvet: () => flatPaint("#9e1f2c", 0.9),
  leather: () => flatPaint("#2f6a48", 0.7),
  galv: () => new THREE.MeshStandardMaterial({ color: "#a3abb5", roughness: 0.4, metalness: 0.3 }),
  paper: () => flatPaint("#f3ead2", 0.85),
  water: () => new THREE.MeshStandardMaterial({ color: "#3f86c8", roughness: 0.2 }),
  glassClear: () => new THREE.MeshStandardMaterial({ color: "#d8eef8", roughness: 0.06, transparent: true, opacity: 0.45 }),
  flame: () => new THREE.MeshStandardMaterial({ color: "#ffd27a", emissive: new THREE.Color("#ff9a2a"), emissiveIntensity: 2.4, roughness: 0.6 }),
};
/** cylinder with UVs in metres (for painted wood wrapped round it) */
function cylUV(r: number, h: number, seg = 48, open = false) {
  const geo = new THREE.CylinderGeometry(r, r, h, seg, 1, open), uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * 2 * Math.PI * r) / 0.8, (uv.getY(i) * h) / 0.8);
  return geo;
}

// ======================================================================================================
// THE GEOCIST HEATING CO. BOILER, No. 7 — the hero prop
// ======================================================================================================
/** drum along z with the front head facing +z at z = 0, drum centre at y = 1.42: green-painted lagging in brass
 *  bands; a dished iron front head with the maker's plate, a handhole yoke, the water glass between guard rods,
 *  three try-cocks, the pressure gauge on a pigtail siphon; a steam dome with a brass cap, the safety valve with its
 *  lever and ball, the whistle with its pull rod; the main steam pipe with flanges running aft and down into the
 *  deck; a feed pump; two iron saddles; the brick firebox with an iron front, arched fire doors on strap hinges with
 *  latches, the ash-pit door with damper slots; the hearth plate, a poker and slice bar, a coal pail; the stack with
 *  its damper lever, brass band and a feathered crown. */
export function boiler2(o: { L?: number; R?: number; stack?: number; light?: boolean } = {}) {
  const G = g(), L = o.L ?? 4.6, R = o.R ?? 0.62, Y = 1.42;
  // drum: lagging between the iron heads
  const lag = mesh(cylUV(R, L - 0.2, 64), M.lagging()); lag.rotation.x = Math.PI / 2; lag.position.set(0, Y, -L / 2); G.add(lag);
  for (const z of [-0.14, -0.95, -L / 2, -L + 0.95, -L + 0.14]) { const b = mesh(new THREE.CylinderGeometry(R + 0.018, R + 0.018, 0.07, 64), K.brass()); b.rotation.x = Math.PI / 2; b.position.set(0, Y, z); G.add(b); }
  // front head: a dished iron end, a brass ring, the maker's plate, the handhole yoke
  const head = lathe(G, [[0, 0.11], [0.3, 0.1], [0.5, 0.075], [R - 0.02, 0.03], [R + 0.03, 0.0], [R + 0.03, -0.07], [0, -0.07]], K.ironDk(), 64);
  head.rotation.x = Math.PI / 2; head.position.set(0, Y, -0.03);
  const ring = mesh(new THREE.TorusGeometry(R + 0.02, 0.025, 8, 64), K.brass()); ring.position.set(0, Y, 0.0); G.add(ring);
  decal(G, img("maker_plate.png"), 0.56, 0.3, 0, Y + 0.2, 0.115, 0, 0, { metal: 0.6, rough: 0.35 });
  { const hh = mesh(roundedBox(0.3, 0.2, 0.04, 0.02), K.iron()); hh.position.set(0, Y - 0.24, 0.1); G.add(hh); // handhole plate + yoke
    box(G, 0.42, 0.045, 0.04, K.ironDk(), 0, Y - 0.262, 0.135, 0.01); const nut = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 6), K.brass()); nut.rotation.x = Math.PI / 2; nut.position.set(0, Y - 0.24, 0.165); G.add(nut); }
  // water glass with guard rods, its top and bottom brass cocks with little wheel handles; three try-cocks beside it
  const gx = -0.4, gy0 = Y - 0.34, gy1 = Y + 0.16;
  for (const yy of [gy0, gy1]) { const c = mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.12, 14), K.brass()); c.rotation.x = Math.PI / 2; c.position.set(gx, yy, 0.12); G.add(c);
    const w = mesh(new THREE.TorusGeometry(0.035, 0.009, 6, 16), K.red()); w.position.set(gx - 0.075, yy, 0.17); w.rotation.y = Math.PI / 2; G.add(w); box(G, 0.07, 0.012, 0.012, K.brass(), gx - 0.04, yy - 0.006, 0.17); }
  cyl(G, 0.022, 0.022, gy1 - gy0 - 0.06, M.glassClear(), gx, gy0 + 0.03, 0.17, 12);
  cyl(G, 0.017, 0.017, (gy1 - gy0) * 0.55, M.water(), gx, gy0 + 0.03, 0.17, 10);
  for (const sx of [-1, 1]) cyl(G, 0.006, 0.006, gy1 - gy0 - 0.06, K.brass(), gx + sx * 0.045, gy0 + 0.03, 0.2, 6);
  for (let i = 0; i < 3; i++) { const yy = Y - 0.28 + i * 0.16, c = mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.09, 12), K.brass()); c.rotation.x = Math.PI / 2; c.position.set(0.42, yy, 0.12); G.add(c);
    box(G, 0.09, 0.016, 0.016, K.brassDk(), 0.42, yy + 0.02, 0.17, 0.006); }
  // pressure gauge on a pigtail siphon above the head
  { const px = 0.32, py = Y + R + 0.26;
    tube(G, [[px, Y + R - 0.05, -0.08], [px, Y + R + 0.02, -0.08], [px + 0.07, Y + R + 0.07, -0.08], [px, Y + R + 0.12, -0.08], [px - 0.07, Y + R + 0.07, -0.06], [px, Y + R + 0.04, -0.04], [px, py - 0.12, -0.02]], 0.012, K.brass(), 64);
    const cs = mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.07, 40), K.brass()); cs.rotation.x = Math.PI / 2; cs.position.set(px, py, 0.0); G.add(cs);
    const dial = canvasTex(256, 256, (c) => {
      c.fillStyle = "#f6f0de"; c.beginPath(); c.arc(128, 128, 124, 0, 7); c.fill();
      c.strokeStyle = "#c62a20"; c.lineWidth = 16; c.beginPath(); c.arc(128, 128, 100, Math.PI * 1.95, Math.PI * 2.25); c.stroke();
      c.strokeStyle = "#2a2a2a"; for (let i = 0; i <= 10; i++) { const a = Math.PI * (0.75 + 1.5 * i / 10); c.lineWidth = i % 5 ? 4 : 7; c.beginPath(); c.moveTo(128 + (i % 5 ? 98 : 88) * Math.cos(a), 128 + (i % 5 ? 98 : 88) * Math.sin(a)); c.lineTo(128 + 114 * Math.cos(a), 128 + 114 * Math.sin(a)); c.stroke(); }
      c.fillStyle = "#2a2a2a"; c.font = "bold 30px Georgia, serif"; c.textAlign = "center"; c.fillText("LBS", 128, 186);
      c.strokeStyle = "#1b1b1b"; c.lineWidth = 9; c.beginPath(); c.moveTo(128, 128); c.lineTo(128 + 90 * Math.cos(-0.6), 128 + 90 * Math.sin(-0.6)); c.stroke();
      c.fillStyle = "#1b1b1b"; c.beginPath(); c.arc(128, 128, 14, 0, 7); c.fill(); });
    const dm = new THREE.Mesh(new THREE.CircleGeometry(0.12, 40), new THREE.MeshStandardMaterial({ map: dial, roughness: 0.35 })); dm.position.set(px, py, 0.037); G.add(dm);
    const bz = mesh(new THREE.TorusGeometry(0.125, 0.014, 8, 40), K.brassDk()); bz.position.set(px, py, 0.04); G.add(bz); }
  // steam dome (iron, brass foot band and cap), safety valve, whistle
  const dz = -1.3;
  lathe(G, [[0.3, 0], [0.3, 0.06], [0.27, 0.08], [0.27, 0.36], [0.23, 0.44], [0.13, 0.48], [0, 0.49]], K.iron(), 48, 0, Y + R - 0.1, dz);
  { const b = mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.06, 48), K.brass()); b.position.set(0, Y + R - 0.06, dz); G.add(b); }
  lathe(G, [[0.14, 0], [0.14, 0.04], [0.06, 0.08], [0, 0.09]], K.brass(), 32, 0, Y + R + 0.38, dz);
  // safety valve on the dome: body, spindle, lever to a fulcrum post, ball weight at its end
  const sv = Y + R + 0.46;
  lathe(G, [[0.055, 0], [0.055, 0.12], [0.08, 0.14], [0.08, 0.18], [0.03, 0.2], [0, 0.2]], K.brass(), 24, 0, sv, dz);
  box(G, 0.025, 0.2, 0.025, K.ironDk(), 0, sv, dz - 0.24, 0.006);
  box(G, 0.03, 0.03, 0.72, K.ironDk(), 0, sv + 0.2, dz + 0.1, 0.008);
  const ball = mesh(new THREE.SphereGeometry(0.075, 20, 14), K.ironDk()); ball.position.set(0, sv + 0.21, dz + 0.42); G.add(ball);
  // whistle on its own pipe with a pull rod and a handle
  { const wx = 0.32, wz = -2.05;
    cyl(G, 0.026, 0.026, 0.48, K.brass(), wx, Y + R - 0.05, wz, 12);
    lathe(G, [[0.04, 0], [0.05, 0.03], [0.05, 0.05], [0.062, 0.06], [0.062, 0.28], [0.07, 0.3], [0.07, 0.33], [0.035, 0.37], [0.012, 0.42], [0, 0.43]], K.brass(), 28, wx, Y + R + 0.43, wz);
    box(G, 0.16, 0.02, 0.02, K.brassDk(), wx + 0.06, Y + R + 0.47, wz, 0.006);
    cyl(G, 0.006, 0.006, 0.9, K.ironDk(), wx + 0.14, Y + R - 0.42, wz, 6);
    const kn = mesh(new THREE.SphereGeometry(0.03, 12, 10), K.oak("#7a4a28")); kn.position.set(wx + 0.14, Y + R - 0.44, wz); G.add(kn); }
  // main steam pipe from the dome aft and down through the deck, with flanges and a big stop valve wheel
  { const m = K.ironDk(), pts: V3[] = [[0, Y + R + 0.3, dz - 0.3], [0, Y + R + 0.42, dz - 0.6], [-0.3, Y + R + 0.42, dz - 1.4], [-0.68, Y + R + 0.2, dz - 2.0], [-0.82, Y - 0.3, dz - 2.4], [-0.82, 0.02, dz - 2.6]];
    tube(G, pts, 0.055, m, 80);
    flange(G, [-0.3, Y + R + 0.42, dz - 1.4], [0, 0, -1], 0.1, m); flange(G, [-0.82, Y - 0.3, dz - 2.4], [0, 1, -0.4], 0.1, m);
    const vb = mesh(new THREE.SphereGeometry(0.11, 18, 14), K.brass()); vb.position.set(-0.3, Y + R + 0.42, dz - 1.15); G.add(vb);
    cyl(G, 0.015, 0.015, 0.18, K.brass(), -0.3, Y + R + 0.48, dz - 1.15, 8);
    const wh = mesh(new THREE.TorusGeometry(0.1, 0.014, 8, 28), K.red()); wh.rotation.x = Math.PI / 2; wh.position.set(-0.3, Y + R + 0.66, dz - 1.15); G.add(wh);
    for (let k = 0; k < 3; k++) { const s = box(G, 0.2, 0.014, 0.014, K.red(), -0.3, Y + R + 0.653, dz - 1.15, 0.004); s.rotation.y = (k * Math.PI) / 3; } }
  // feed pump on the deck beside the boiler, its pipe up into the drum through a check valve
  { const px = -0.95, pz = -0.7;
    box(G, 0.34, 0.08, 0.34, K.ironDk(), px, 0, pz, 0.015);
    lathe(G, [[0.09, 0], [0.09, 0.4], [0.11, 0.42], [0.11, 0.46], [0.05, 0.5], [0, 0.5]], K.iron(), 24, px, 0.08, pz);
    box(G, 0.03, 0.03, 0.5, K.ironDk(), px, 0.62, pz + 0.1, 0.008).rotation.x = -0.3;
    tube(G, [[px + 0.08, 0.35, pz], [px + 0.25, 0.4, pz], [-R + 0.05, Y - 0.3, pz - 0.05]], 0.025, K.brass(), 32);
    const cv = mesh(new THREE.SphereGeometry(0.05, 14, 10), K.brass()); cv.position.set(-R + 0.02, Y - 0.32, pz - 0.05); G.add(cv); }
  // two iron saddles under the back half of the drum
  for (const z of [-2.6, -3.9]) { const s = new THREE.Shape(); s.moveTo(-R - 0.1, 0); s.lineTo(R + 0.1, 0); s.lineTo(R + 0.1, Y - 0.3); s.absarc(0, Y, R + 0.005, -0.35, -Math.PI + 0.35, true); s.lineTo(-R - 0.1, 0);
    const sg = new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: false, curveSegments: 24 }); sg.translate(0, 0, -0.07); const sm = mesh(sg, K.ironDk()); sm.position.z = z; G.add(sm); }
  // firebox: brick sides, an iron front with brass trim, fire doors on strap hinges with latches, the ash-pit door
  const fw = 2 * R + 0.36, fz = 2.2;
  box(G, fw, 0.98, fz, K.brick(), 0, 0, -fz / 2 + 0.02, 0.02);
  box(G, fw + 0.1, 0.06, fz + 0.04, K.ironDk(), 0, 0.98, -fz / 2 + 0.02, 0.02);
  box(G, fw + 0.06, 1.0, 0.08, K.ironDk(), 0, 0, 0.06, 0.02);
  box(G, fw + 0.1, 0.06, 0.1, K.brass(), 0, 0.96, 0.06, 0.015); box(G, fw + 0.1, 0.05, 0.1, K.brass(), 0, 0.0, 0.06, 0.015);
  const fireTex = canvasTex(256, 256, (c) => {
    const gr = c.createRadialGradient(128, 200, 10, 128, 170, 170); gr.addColorStop(0, "#fff6c0"); gr.addColorStop(0.35, "#ffc23a"); gr.addColorStop(0.75, "#ff7414"); gr.addColorStop(1, "#b8300c");
    c.fillStyle = gr; c.fillRect(0, 0, 256, 256);
    c.fillStyle = "#fff0a0"; for (const [x, h] of [[60, 120], [110, 170], [160, 140], [205, 100]]) { c.beginPath(); c.moveTo(x - 26, 256); c.quadraticCurveTo(x - 10, 256 - h * 0.5, x, 256 - h); c.quadraticCurveTo(x + 12, 256 - h * 0.5, x + 26, 256); c.fill(); }
    c.fillStyle = "#3a2018"; c.beginPath(); c.moveTo(0, 256); for (let x = 0; x <= 256; x += 32) c.quadraticCurveTo(x + 16, 236, x + 32, 250); c.lineTo(256, 256); c.fill(); });
  const arch = new THREE.Shape(); arch.moveTo(-0.17, 0); arch.lineTo(0.17, 0); arch.lineTo(0.17, 0.24); arch.absarc(0, 0.24, 0.17, 0, Math.PI, false); arch.lineTo(-0.17, 0);
  for (const sx of [-1, 1]) {
    const x = sx * 0.26;
    const op = new THREE.Mesh(new THREE.ShapeGeometry(arch, 16), new THREE.MeshStandardMaterial({ map: fireTex, emissiveMap: fireTex, emissive: "#ffffff", emissiveIntensity: 1.6, roughness: 1 }));
    op.position.set(x, 0.3, 0.105); G.add(op);
    const rim = mesh(new THREE.ShapeGeometry(arch, 16), K.brass()); rim.scale.setScalar(1.16); rim.position.set(x, 0.27, 0.103); G.add(rim);
    const d = new THREE.Group(); d.position.set(x + sx * 0.19, 0.3, 0.12); d.rotation.y = sx * 1.75; G.add(d);
    const dg = new THREE.ExtrudeGeometry(arch, { depth: 0.035, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1, curveSegments: 16 }); dg.translate(-sx * 0.17, 0, 0);
    const dm = mesh(dg, K.iron()); dm.position.z = -0.017; d.add(dm);
    for (const hy of [0.08, 0.3]) box(d, 0.3, 0.035, 0.012, K.ironDk(), -sx * 0.15, hy, 0.03, 0.005);   // strap hinges
    const lat = box(d, 0.1, 0.03, 0.02, K.brass(), -sx * 0.3, 0.2, 0.035, 0.006); void lat;
    const kn = mesh(new THREE.SphereGeometry(0.026, 12, 10), K.brass()); kn.position.set(-sx * 0.33, 0.14, 0.05); d.add(kn);
    const hp = cyl(G, 0.018, 0.018, 0.4, K.ironDk(), x + sx * 0.19, 0.28, 0.13, 8); void hp;   // hinge pin
  }
  // ash-pit door with damper slots (long thin slots: lines, not dots)
  box(G, 0.7, 0.18, 0.03, K.iron(), 0, 0.06, 0.11, 0.01);
  for (let i = 0; i < 4; i++) box(G, 0.12, 0.02, 0.01, flatPaint("#141418", 0.9), -0.2 + i * 0.133, 0.14, 0.127, 0, false);
  box(G, 0.6, 0.025, 0.025, K.brass(), 0, 0.2, 0.13, 0.006);
  // hearth plate, poker and slice bar, a coal pail
  box(G, fw + 0.5, 0.02, 0.8, K.iron(), 0, 0, 0.5, 0.008);
  { const P = g(); P.position.set(fw / 2 + 0.06, 0, 0.18); P.rotation.set(0, 0, 0.13); G.add(P);
    cyl(P, 0.012, 0.012, 1.4, K.ironDk(), 0, 0, 0, 6); const r = mesh(new THREE.TorusGeometry(0.04, 0.01, 6, 16), K.ironDk()); r.position.y = 1.44; P.add(r);
    cyl(P, 0.012, 0.012, 1.3, K.iron(), 0.06, 0, 0.04, 6); box(P, 0.1, 0.04, 0.02, K.iron(), 0.06, 1.3, 0.04, 0.004); }
  { const pail = g(); pail.position.set(-fw / 2 - 0.35, 0, 0.45); G.add(pail);
    lathe(pail, [[0, 0], [0.15, 0], [0.19, 0.3], [0.2, 0.31], [0.19, 0.31], [0.15, 0.015], [0, 0.015]], M.galv(), 32);
    lathe(pail, [[0, 0.2], [0.17, 0.2], [0.16, 0.24], [0.12, 0.27], [0.05, 0.28], [0, 0.285]], K.coal(), 20);
    const hd = mesh(new THREE.TorusGeometry(0.19, 0.008, 6, 24, Math.PI), K.ironDk()); hd.position.y = 0.31; hd.rotation.set(0, 0.4, 0); pail.add(hd); }
  if (o.light !== false) { const f = new THREE.PointLight("#ff8a3a", 0.9, 3.2, 2); f.position.set(0, 0.45, 0.6); G.add(f); }
  // the stack: a smokebox at the back, damper lever, brass band, the feathered crown
  const st = o.stack ?? 8.5, sx0 = -L - 0.25;
  box(G, 0.95, 0.95, 0.95, K.ironDk(), 0, Y - 0.25, sx0, 0.03);
  { const dd = mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 32), K.iron()); dd.rotation.z = Math.PI / 2; dd.position.set(0.48, Y + 0.2, sx0); G.add(dd); }
  stack(G, 0, Y + 0.7, sx0, st);
  return G;
}

/** a steamboat stack: iron pipe with a base flange, a damper lever, a brass band and a crown of flared "feathers" */
export function stack(G: THREE.Object3D, x: number, y: number, z: number, h: number, r = 0.34) {
  lathe(G, [[r + 0.1, 0], [r + 0.1, 0.06], [r, 0.12], [r, h], [0, h]], K.stack(), 40, x, y, z);
  box(G, 0.05, 0.05, 0.5, K.ironDk(), x + r, y + 0.9, z + 0.1, 0.01).rotation.x = 0.3;
  const band = mesh(new THREE.CylinderGeometry(r + 0.02, r + 0.02, 0.1, 40), K.brass()); band.position.set(x, y + h * 0.62, z); G.add(band);
  // the crown: a flared collar and 12 pointed feathers bent outwards (each a thin curved blade)
  lathe(G, [[r, 0], [r + 0.05, 0.12], [r + 0.08, 0.16], [r - 0.02, 0.16], [r - 0.02, 0]], K.brass(), 40, x, y + h, z);
  const n = 12, fe = new THREE.Shape(); fe.moveTo(-0.07, 0); fe.quadraticCurveTo(-0.08, 0.22, 0, 0.46); fe.quadraticCurveTo(0.08, 0.22, 0.07, 0); fe.lineTo(-0.07, 0);
  const fg = new THREE.ExtrudeGeometry(fe, { depth: 0.02, bevelEnabled: false, curveSegments: 8 });
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, f = mesh(fg, K.stack()); f.position.set(x + Math.sin(a) * (r + 0.05), y + h + 0.12, z + Math.cos(a) * (r + 0.05)); f.rotation.set(0, a, 0, "YXZ"); f.rotateX(0.42); G.add(f); }
}

// ======================================================================================================
// THE MINER'S GOLD
// ======================================================================================================
/** a gold coin with a raised rim and a stamped face (rim torus + face disc) */
function coinGeo() { const g1 = new THREE.CylinderGeometry(0.03, 0.03, 0.006, 24); return g1; }
const COIN = coinGeo(), RIM = new THREE.TorusGeometry(0.027, 0.0035, 6, 24).rotateX(Math.PI / 2);
export function coin(p: THREE.Object3D, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) {
  const c = g(); c.position.set(x, y, z); c.rotation.set(rx, ry, rz); p.add(c);
  c.add(mesh(COIN, K.gold()), Object.assign(mesh(RIM, K.brass()), {}).translateY(0.003)); return c;
}
/** a smooth gold nugget: a lumpy ball (deterministic bumps) */
export function nugget(p: THREE.Object3D, x: number, y: number, z: number, s: number, seed: number) {
  const geo = new THREE.SphereGeometry(1, 14, 10), P = geo.attributes.position, r = rng(seed);
  const k = [r() * 6, r() * 6, r() * 6];
  for (let i = 0; i < P.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(P, i), d = 1 + 0.16 * Math.sin(v.x * 2.3 + k[0]) * Math.sin(v.y * 2.7 + k[1]) + 0.1 * Math.sin(v.z * 3.1 + k[2]); P.setXYZ(i, v.x * d * 1.15, v.y * d * 0.72, v.z * d); }
  geo.computeVertexNormals(); const o = mesh(geo, K.gold()); o.position.set(x, y + s * 0.6, z); o.scale.setScalar(s); o.rotation.y = r() * 6; p.add(o); return o;
}
/** a canvas gold-dust sack: a full belly, a gathered neck tied with rope, two loose rope ends, the stamp */
export function sack2(G: THREE.Object3D, x: number, z: number, s = 1, ry = 0) {
  const S = g(); S.position.set(x, 0, z); S.scale.setScalar(s); S.rotation.y = ry; G.add(S);
  const prof: [number, number][] = [[0, 0], [0.13, 0.004], [0.2, 0.04], [0.225, 0.12], [0.215, 0.21], [0.18, 0.28], [0.11, 0.335], [0.055, 0.36], [0.05, 0.375], [0.075, 0.4], [0.1, 0.44], [0.085, 0.47], [0, 0.465]];
  const geo = new THREE.LatheGeometry(prof.map(([r, h]) => new THREE.Vector2(r, h)), 40), P = geo.attributes.position;
  for (let i = 0; i < P.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(P, i), a = Math.atan2(v.z, v.x), top = Math.max(0, (v.y - 0.36) / 0.1); const k = 1 + 0.07 * top * Math.sin(a * 7) + 0.025 * Math.sin(a * 3 + v.y * 9); P.setXYZ(i, v.x * k, v.y, v.z * k); }
  geo.computeVertexNormals(); S.add(mesh(geo, K.canvas()));
  const tie = mesh(new THREE.TorusGeometry(0.058, 0.013, 8, 24), K.rope()); tie.rotation.x = Math.PI / 2; tie.position.y = 0.37; S.add(tie);
  tube(S, [[0.05, 0.37, 0.03], [0.1, 0.33, 0.07], [0.11, 0.26, 0.1]], 0.009, K.rope(), 16);
  tube(S, [[0.04, 0.37, 0.04], [0.06, 0.31, 0.1], [0.04, 0.24, 0.13]], 0.009, K.rope(), 16);
  decal(S, img("sack_stamp.png"), 0.22, 0.22, 0, 0.17, 0.222, 0, 0, { rough: 0.95 });
  return S;
}
/** a balance scale: a brass pillar on a wooden base, the beam with two pans on chains (lines), nuggets in one pan */
export function scale() {
  const G = g();
  box(G, 0.5, 0.06, 0.22, K.oak("#6e4224"), 0, 0, 0, 0.012);
  lathe(G, [[0.05, 0.06], [0.05, 0.1], [0.022, 0.13], [0.018, 0.55], [0.03, 0.57], [0.03, 0.6], [0, 0.62]], K.brass(), 20);
  const beam = g(); beam.position.y = 0.58; beam.rotation.z = 0.06; G.add(beam);
  box(beam, 0.5, 0.02, 0.02, K.brass(), 0, -0.01, 0, 0.005);
  for (const sx of [-1, 1]) { const px = sx * 0.24;
    for (const a of [0, 2.1, 4.2]) tube(beam, [[px, 0, 0], [px + Math.cos(a) * 0.08, -0.26, Math.sin(a) * 0.08]], 0.0025, K.brassDk(), 4);
    const pan = lathe(beam, [[0, -0.29], [0.06, -0.29], [0.1, -0.27], [0.105, -0.255], [0.1, -0.255], [0.058, -0.28], [0, -0.28]], K.brass(), 28); pan.position.x = px;
    if (sx > 0) for (let i = 0; i < 3; i++) nugget(beam, px - 0.03 + i * 0.03, -0.282, (i - 1) * 0.02, 0.022, 40 + i); }
  return G;
}
/** the miner's pile: ingots on a pallet, coin stacks (one toppled), three sacks, a pan of nuggets, the scale, the strongbox */
export function gold2() {
  const G = g();
  // pallet of planks under the ingot pyramid
  for (let i = 0; i < 5; i++) box(G, 0.17, 0.035, 1.2, K.pine("#b88a52"), -0.7 + i * 0.18, 0.06, 0.45, 0.006);
  for (const z of [-0.05, 0.45, 0.95]) box(G, 0.9, 0.06, 0.08, K.oak("#7a4a28"), -0.34, 0, z, 0.008);
  const rows = [4, 3, 2, 1];
  rows.forEach((n, row) => { for (let i = 0; i < n; i++) ingot(G, -0.34 + (i - (n - 1) / 2) * 0.2, 0.095 + row * 0.075, 0.25 + (row % 2) * 0.02, Math.PI / 2); ingot(G, -0.34 + (0 - (n - 1) / 2) * 0.2, 0.095 + row * 0.075, 0.25, Math.PI / 2); });
  for (let k = 0; k < 2; k++) for (let i = 0; i < 4 - k; i++) ingot(G, -0.34 + (i - (3 - k) / 2) * 0.2, 0.095 + k * 0.075, 0.7, Math.PI / 2);
  // coin stacks
  const stacks: [number, number, number][] = [[0.25, 0.7, 9], [0.33, 0.62, 12], [0.4, 0.74, 7], [0.2, 0.56, 5]];
  for (const [x, z, n] of stacks) for (let i = 0; i < n; i++) coin(G, x + Math.sin(i * 1.7) * 0.003, i * 0.0065, z + Math.cos(i * 2.3) * 0.003, 0, i * 0.7, 0);
  for (let i = 0; i < 6; i++) coin(G, 0.48 + i * 0.04, 0.03 - i * 0.004, 0.82 + i * 0.015, 0, 0, 1.3 - i * 0.2);   // toppled stack, leaning in a row
  sack2(G, 0.55, 0.05, 1, 0.3); sack2(G, 0.85, -0.12, 0.9, -0.5); sack2(G, 0.72, 0.3, 0.95, 1.2);
  // a gold pan of nuggets
  { const pan = g(); pan.position.set(0.15, 0, 1.05); G.add(pan);
    lathe(pan, [[0, 0], [0.16, 0], [0.24, 0.07], [0.25, 0.075], [0.235, 0.075], [0.155, 0.012], [0, 0.012]], K.ironDk(), 40);
    for (let i = 0; i < 6; i++) nugget(pan, Math.cos(i * 1.4) * 0.08, 0.012, Math.sin(i * 1.4) * 0.07, 0.03 + (i % 3) * 0.008, 10 + i); }
  const sc = scale(); sc.position.set(1.1, 0, 0.55); sc.rotation.y = -0.4; G.add(sc);
  const B = strongbox2(); B.position.set(-0.6, 0, -0.45); B.rotation.y = 0.25; G.add(B);
  return G;
}

/** the strongbox: oak with iron corner brackets and straps that follow the domed lid, ring handles at the ends, a
 *  hasp with a hanging padlock, the lid thrown open on its hinges with red velvet inside, heaped with coins and bars */
export function strongbox2() {
  const B = g(), oak = K.oak("#7a4a28"), iron = K.ironDk(), w = 0.66, d = 0.44, h = 0.36;
  box(B, w, h, d, oak, 0, 0, 0, 0.012);
  box(B, w + 0.02, 0.04, d + 0.02, oak, 0, 0, 0, 0.01);
  box(B, w - 0.04, 0.01, d - 0.04, M.velvet(), 0, h - 0.05, 0, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { // L-shaped corner brackets
    box(B, 0.1, h + 0.01, 0.022, iron, sx * (w / 2 - 0.04), 0, sz * (d / 2 + 0.002), 0.006); box(B, 0.022, h + 0.01, 0.1, iron, sx * (w / 2 + 0.002), 0, sz * (d / 2 - 0.04), 0.006); }
  for (const x of [-0.17, 0.17]) box(B, 0.05, h + 0.014, d + 0.014, iron, x, -0.002, 0, 0.006);
  for (const sx of [-1, 1]) { const pl = box(B, 0.02, 0.1, 0.16, iron, sx * (w / 2 + 0.012), h * 0.55, 0, 0.005); void pl;
    const rg = mesh(new THREE.TorusGeometry(0.05, 0.011, 8, 20), iron); rg.rotation.y = Math.PI / 2; rg.position.set(sx * (w / 2 + 0.03), h * 0.5, 0); B.add(rg); }
  // hasp and padlock
  box(B, 0.08, 0.12, 0.016, K.brass(), 0, h - 0.15, d / 2 + 0.012, 0.005);
  { const pl = g(); pl.position.set(0, h - 0.2, d / 2 + 0.04); pl.rotation.x = 0.15; B.add(pl);
    box(pl, 0.075, 0.085, 0.03, K.brass(), 0, -0.085, 0, 0.012);
    const sh = mesh(new THREE.TorusGeometry(0.025, 0.007, 8, 18, Math.PI), K.iron()); sh.position.y = 0.0; pl.add(sh); }
  // lid: half drum on the back hinge, open past upright, velvet inside, straps round its curve
  const L = new THREE.Group(); L.position.set(0, h, -d / 2); L.rotation.x = -1.95; B.add(L);
  const lg = new THREE.CylinderGeometry(d / 2, d / 2, w, 40, 1, true, 0, Math.PI); lg.rotateZ(Math.PI / 2);
  const lid = mesh(lg, K.oak("#6e4224")); lid.position.set(0, 0, d / 2); L.add(lid);
  const lin = mesh(new THREE.CylinderGeometry(d / 2 - 0.012, d / 2 - 0.012, w - 0.02, 40, 1, true, 0, Math.PI).rotateZ(Math.PI / 2), (() => { const m = M.velvet().clone(); m.side = THREE.BackSide; return m; })()); lin.position.set(0, 0, d / 2); L.add(lin);
  const cap = new THREE.CircleGeometry(d / 2, 24, 0, Math.PI);
  for (const sx of [-1, 1]) { const c = mesh(cap.clone().rotateY(sx * Math.PI / 2), K.oak("#6e4224")); c.position.set(sx * w / 2, 0, d / 2); L.add(c); }
  for (const x of [-0.17, 0.17, -w / 2 + 0.02, w / 2 - 0.02]) { const st = mesh(new THREE.TorusGeometry(d / 2 + 0.006, 0.014, 6, 28, Math.PI), iron); st.rotation.y = Math.PI / 2; st.position.set(x, 0, d / 2); L.add(st); }
  // the gold: a dome of coins and two bars above the rim, a few coins spilled
  const r = rng(9);
  for (let i = 0; i < 46; i++) { const u = (r() - 0.5) * (w - 0.1), v = (r() - 0.5) * (d - 0.1), dome = 0.08 * (1 - (2 * u / w) ** 2) * (1 - (2 * v / d) ** 2);
    coin(B, u, h - 0.02 + dome + r() * 0.02, v, (r() - 0.5) * 0.9, r() * 3, (r() - 0.5) * 0.9); }
  ingot(B, 0.06, h + 0.05, 0.02, 0.4); ingot(B, -0.14, h + 0.03, -0.05, -0.3);
  for (let i = 0; i < 5; i++) coin(B, 0.12 + i * 0.09, 0.003, d / 2 + 0.08 + (i % 2) * 0.08, 0, i, 0);
  return B;
}

// ======================================================================================================
// COAL, SHOVEL, CRATE, BARREL
// ======================================================================================================
/** a coal bunker: three plank walls, the heap of glossy lumps, a few lumps spilled on the deck */
export function coalBunker(seed = 7) {
  const G = g(), r = rng(seed), m = new THREE.MeshStandardMaterial({ color: "#2e2f38", roughness: 0.32, metalness: 0.1, flatShading: true });
  const W = 1.3, D = 1.0, H = 0.5, pl = K.pine("#a87444");
  box(G, W, H, 0.05, pl, 0, 0, -D / 2, 0.01); for (const sx of [-1, 1]) box(G, 0.05, H, D, pl, sx * W / 2, 0, 0, 0.01);
  box(G, W + 0.06, 0.05, 0.08, K.oak("#6e4224"), 0, H, -D / 2, 0.01); for (const sx of [-1, 1]) box(G, 0.08, 0.05, D, K.oak("#6e4224"), sx * W / 2, H, 0, 0.01);
  box(G, W, 0.12, 0.05, pl, 0, 0, D / 2, 0.01);
  const lump = (x: number, y: number, z: number, s: number) => { const geo = new THREE.IcosahedronGeometry(s, 1), P = geo.attributes.position, k = [r() * 6, r() * 6];
    for (let i = 0; i < P.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(P, i), d = 1 + 0.18 * Math.sin(v.x * 9 + k[0]) * Math.sin(v.z * 8 + k[1]); P.setXYZ(i, v.x * d, v.y * d * 0.8, v.z * d); }
    geo.computeVertexNormals(); const c = mesh(geo, m); c.position.set(x, y, z); c.rotation.set(r() * 3, r() * 3, r() * 3); G.add(c); };
  for (let i = 0; i < 46; i++) { const u = (r() - 0.5) * (W - 0.14), v = (r() - 0.5) * (D - 0.1), hgt = 0.55 * Math.max(0, 1 - (u / (W * 0.62)) ** 2 - (v / (D * 0.75)) ** 2) * (0.7 + 0.3 * (0.5 - v / D)); lump(u, 0.06 + hgt * r(), v, 0.06 + r() * 0.05); }
  for (let i = 0; i < 6; i++) lump((r() - 0.5) * W, 0.04, D / 2 + 0.1 + r() * 0.35, 0.045 + r() * 0.03);
  return G;
}
/** a coal shovel: a dished steel blade with raised sides, the socket, an ash shaft and a D-grip */
export function shovel2() {
  const G = g(), steel = K.iron();
  const bl = g(); G.add(bl);
  box(bl, 0.28, 0.012, 0.34, steel, 0, 0, 0, 0.004);
  for (const sx of [-1, 1]) { const s = box(bl, 0.012, 0.05, 0.32, steel, sx * 0.14, 0, -0.01, 0.003); s.rotation.z = -sx * 0.25; }
  box(bl, 0.28, 0.07, 0.012, steel, 0, 0, -0.17, 0.003);
  const so = mesh(new THREE.CylinderGeometry(0.02, 0.04, 0.14, 12), steel); so.rotation.x = Math.PI / 2 - 0.25; so.position.set(0, 0.04, -0.23); bl.add(so);
  const sh = g(); sh.position.set(0, 0.06, -0.28); sh.rotation.x = -Math.PI / 2 + 0.25; G.add(sh);
  cyl(sh, 0.018, 0.018, 0.85, K.pine("#c58c52"), 0, 0, 0, 10);
  const d = mesh(new THREE.TorusGeometry(0.06, 0.012, 8, 16, Math.PI), K.pine("#c58c52")); d.position.y = 0.88; sh.add(d);
  cyl(sh, 0.012, 0.012, 0.13, K.pine("#c58c52"), 0, 0.94, 0, 8).rotation.z = Math.PI / 2;
  return G;
}
const STENCIL = (lines: [string, number][], frame = true) => canvasTex(512, 512, (c) => {
  c.fillStyle = "#2c2a3a"; c.textAlign = "center"; let y = 200 - (lines.length - 3) * 30;
  for (const [t, s] of lines) { c.font = `bold ${s}px Georgia, serif`; c.fillText(t, 256, y); y += s * 0.95; }
  if (frame) { c.strokeStyle = "#2c2a3a"; c.lineWidth = 6; c.strokeRect(54, 120, 404, 270); }
});
let crateT: THREE.Texture | null = null;
/** a pine crate: plank faces, frame battens, metal corner caps, rope handles, the Geocist stencil front and back */
export function crate2(s = 0.7) {
  const G = g(); crateT ??= STENCIL([["GEOCIST", 92], ["HEATING CO.", 56], ["STEAM COAL", 40]]);
  box(G, s, s, s, K.pine(), 0, 0, 0, 0.012);
  const bat = K.oak("#8a5f36");
  for (const z of [-1, 1]) { decal(G, crateT, s * 0.78, s * 0.78, 0, s / 2, z * (s / 2 + 0.015), z > 0 ? 0 : Math.PI);
    for (const y of [0, s - 0.07]) box(G, s + 0.02, 0.07, 0.028, bat, 0, y, z * s / 2, 0.008);
    for (const x of [-1, 1]) box(G, 0.07, s - 0.14, 0.028, bat, x * (s / 2 - 0.035), 0.07, z * s / 2, 0.008); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) for (const y of [0, s - 0.06]) box(G, 0.07, 0.065, 0.07, K.ironDk(), x * (s / 2 - 0.025), y - 0.003, z * (s / 2 - 0.025), 0.01);
  for (const x of [-1, 1]) tube(G, [[x * (s / 2 + 0.01), s * 0.62, -0.1], [x * (s / 2 + 0.05), s * 0.55, 0], [x * (s / 2 + 0.01), s * 0.62, 0.1]], 0.012, K.rope(), 12);
  return G;
}
let barrelT: THREE.Texture | null = null;
/** a barrel: painted staves, four iron hoops, a plank lid with a chime, a bung, a stencil */
export function barrel2(col = "#c08440") {
  const G = g(), H = 0.82, rad = (y: number) => 0.27 + 0.05 * Math.sin((Math.PI * y) / H), prof: THREE.Vector2[] = [];
  barrelT ??= canvasTex(512, 256, (c) => { c.fillStyle = "#2c2a3a"; c.textAlign = "center"; c.font = "bold 70px Georgia, serif"; c.fillText("SALT PORK", 256, 110); c.font = "bold 40px Georgia, serif"; c.fillText("ST. LOUIS", 256, 170); });
  for (let i = 0; i <= 16; i++) { const y = (i / 16) * H; prof.push(new THREE.Vector2(rad(y), y)); }
  const geo = new THREE.LatheGeometry(prof, 40), uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * 2 * Math.PI * 0.32) / 0.9, (uv.getY(i) * H) / 0.9);
  G.add(mesh(geo, wood({ base: col, metres: 0.9, box: false, width: 0.1, len: 0, nails: false, grain: 1.5, edge: 0.2, seamWidth: 0.011, variation: 0.11 })));
  for (const u of [0.07, 0.24, 0.76, 0.93]) { const y = u * H; const hp = mesh(new THREE.CylinderGeometry(rad(y + 0.03) + 0.008, rad(y - 0.03) + 0.008, 0.06, 40, 1, true), K.ironDk()); hp.position.y = y; G.add(hp); }
  const lid = mesh(new THREE.CylinderGeometry(rad(H) - 0.02, rad(H) - 0.02, 0.02, 28), K.oak("#b87c3c")); lid.position.y = H - 0.025; G.add(lid);
  const bung = mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.03, 12), K.oak("#5a3a22")); bung.rotation.x = Math.PI / 2; bung.position.set(0, H * 0.5, rad(H / 2) + 0.005); G.add(bung);
  const lb = new THREE.Mesh(new THREE.CylinderGeometry(rad(H / 2) + 0.003, rad(H / 2) + 0.003, 0.22, 32, 1, true, -0.7, 1.4), new THREE.MeshStandardMaterial({ map: barrelT, transparent: true, alphaTest: 0.4, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 }));
  lb.position.y = H * 0.62; G.add(lb);
  return G;
}

// ======================================================================================================
// THE CONTRACT DESK AND THE ENGINE TELEGRAPH
// ======================================================================================================
/** the agent's pedestal desk: two drawer pedestals with brass pulls, a green leather top with a gilt border, the
 *  contract with its seal and ribbon on a blotter, a stack of papers, inkwell and quill in a pen tray, a hand bell,
 *  an oil lamp with a glowing chimney, and a spindle-back chair */
export function desk2(light = true) {
  const G = g(), oak = K.oak("#7e4e2c"), oakDk = K.oak("#5e3a20");
  for (const sx of [-1, 1]) { box(G, 0.46, 0.7, 0.72, oak, sx * 0.52, 0.02, 0, 0.012); box(G, 0.48, 0.03, 0.74, oakDk, sx * 0.52, 0, 0, 0.01);
    for (let i = 0; i < 3; i++) { const y = 0.08 + i * 0.21; box(G, 0.4, 0.18, 0.02, oakDk, sx * 0.52, y, 0.365, 0.008);
      const pull = mesh(new THREE.TorusGeometry(0.025, 0.006, 6, 14, Math.PI), K.brass()); pull.rotation.z = Math.PI; pull.position.set(sx * 0.52, y + 0.1, 0.385); G.add(pull);
      box(G, 0.07, 0.035, 0.008, K.brass(), sx * 0.52, y + 0.1, 0.378, 0.003); } }
  box(G, 0.6, 0.12, 0.02, oakDk, 0, 0.6, 0.36, 0.006); box(G, 0.6, 0.66, 0.02, oak, 0, 0.06, -0.35, 0.006);
  box(G, 1.6, 0.05, 0.86, oak, 0, 0.72, 0, 0.015);
  box(G, 1.4, 0.006, 0.68, M.leather(), 0, 0.77, 0, 0);
  { const bd = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.31, 4, 1).rotateZ(Math.PI / 4).scale(2.2, 1.05, 1).rotateX(-Math.PI / 2), flatPaint("#d8a648", 0.5)); bd.position.y = 0.777; G.add(bd); }
  box(G, 0.6, 0.008, 0.45, flatPaint("#e9e0c8", 0.9), -0.12, 0.776, 0.04, 0.002);
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.56), new THREE.MeshStandardMaterial({ map: img("contract.png"), roughness: 0.75 }));
  paper.rotation.set(-Math.PI / 2, 0, 0.06); paper.position.set(-0.12, 0.786, 0.04); paper.receiveShadow = true; G.add(paper);
  tube(G, [[-0.02, 0.788, 0.22], [0.05, 0.787, 0.3], [0.03, 0.787, 0.36]], 0.008, K.red(), 10); tube(G, [[-0.02, 0.788, 0.22], [-0.06, 0.787, 0.31], [-0.1, 0.787, 0.35]], 0.008, K.red(), 10);
  for (let i = 0; i < 5; i++) box(G, 0.3, 0.008, 0.4, M.paper(), -0.6 + (i % 2) * 0.01, 0.776 + i * 0.009, -0.12 + i * 0.004, 0.002).rotation.y = (i - 2) * 0.04;
  // pen tray, inkwell, quill
  box(G, 0.28, 0.025, 0.08, K.oak("#5e3a20"), 0.45, 0.775, -0.22, 0.008);
  lathe(G, [[0, 0], [0.055, 0], [0.06, 0.04], [0.045, 0.07], [0.026, 0.08], [0.03, 0.095], [0, 0.095]], new THREE.MeshStandardMaterial({ color: "#1d2a44", roughness: 0.08 }), 24, 0.4, 0.8, -0.22);
  const Q = g(); Q.position.set(0.47, 0.86, -0.2); Q.rotation.set(0.0, 0.2, -0.9); G.add(Q);
  cyl(Q, 0.004, 0.006, 0.3, flatPaint("#efe6d0", 0.6), 0, -0.05, 0, 8);
  const vane = new THREE.Shape(); vane.moveTo(0, 0); vane.quadraticCurveTo(0.05, 0.1, 0.004, 0.26); vane.quadraticCurveTo(-0.03, 0.12, 0, 0);
  const vm = mesh(new THREE.ShapeGeometry(vane, 12), (() => { const m = flatPaint("#f7f3ea", 0.7).clone(); m.side = THREE.DoubleSide; return m; })()); vm.position.y = 0.0; Q.add(vm);
  // hand bell
  lathe(G, [[0, 0], [0.05, 0], [0.045, 0.01], [0.03, 0.05], [0.015, 0.06], [0.008, 0.09], [0.015, 0.1], [0, 0.105]], K.brass(), 24, 0.68, 0.775, 0.22);
  // oil lamp: brass font, glass chimney, flame
  const lx = 0.62, lz = 0.05;
  lathe(G, [[0, 0], [0.08, 0], [0.08, 0.02], [0.03, 0.05], [0.025, 0.12], [0.07, 0.16], [0.075, 0.22], [0.05, 0.25], [0.035, 0.26], [0, 0.26]], K.brass(), 32, lx, 0.775, lz);
  lathe(G, [[0.03, 0], [0.05, 0.05], [0.052, 0.1], [0.03, 0.16], [0.028, 0.3], [0, 0.3]], M.glassClear(), 28, lx, 1.035, lz);
  const fl = mesh(new THREE.SphereGeometry(0.018, 12, 10), M.flame(), false); fl.scale.set(1, 2, 1); fl.position.set(lx, 1.09, lz); G.add(fl);
  if (light) { const pl = new THREE.PointLight("#ffb050", 0.6, 3, 2); pl.position.set(lx, 1.12, lz); G.add(pl); }
  // the chair behind
  const C = g(); C.position.set(0, 0, -0.75); G.add(C);
  box(C, 0.5, 0.05, 0.46, oak, 0, 0.45, 0, 0.012);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(C, 0.022, 0.018, 0.45, oakDk, sx * 0.21, 0, sz * 0.19, 10);
  for (const sx of [-1, 1]) cyl(C, 0.022, 0.02, 0.55, oakDk, sx * 0.21, 0.5, -0.2, 10);
  for (let i = 0; i < 5; i++) cyl(C, 0.01, 0.01, 0.42, oak, -0.14 + i * 0.07, 0.52, -0.2, 6);
  box(C, 0.5, 0.08, 0.05, oak, 0, 0.98, -0.2, 0.015);
  return G;
}
/** the pilot house engine telegraph: a turned brass pedestal on a wooden step, the round head with a domed top and
 *  finial, the order dial behind glass with a pointer, the handle lever with its grip, a brass bezel */
export function telegraph2() {
  const G = g();
  box(G, 0.6, 0.08, 0.6, K.oak("#6e4224"), 0, 0, 0, 0.015);
  lathe(G, [[0.2, 0.08], [0.2, 0.12], [0.16, 0.14], [0.1, 0.2], [0.075, 0.3], [0.068, 0.85], [0.09, 0.9], [0.11, 0.95], [0, 0.96]], K.brass(), 40);
  const band = mesh(new THREE.TorusGeometry(0.072, 0.012, 8, 28), K.brassDk()); band.rotation.x = Math.PI / 2; band.position.y = 0.6; G.add(band);
  const hd = mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.16, 56), K.brass()); hd.rotation.x = Math.PI / 2; hd.position.set(0, 1.22, 0); G.add(hd);
  for (const sz of [-1, 1]) { const bz = mesh(new THREE.TorusGeometry(0.265, 0.02, 8, 56), K.brassDk()); bz.position.set(0, 1.22, sz * 0.085); G.add(bz); }
  lathe(G, [[0.18, 0], [0.16, 0.06], [0.1, 0.1], [0.03, 0.12], [0.03, 0.18], [0.05, 0.2], [0, 0.24]], K.brass(), 32, 0, 1.46, 0);
  const fm = new THREE.Mesh(new THREE.CircleGeometry(0.235, 56), new THREE.MeshStandardMaterial({ map: img("dial.png"), roughness: 0.4 })); fm.position.set(0, 1.22, 0.081); G.add(fm);
  const gl2 = new THREE.Mesh(new THREE.CircleGeometry(0.24, 40), M.glassClear()); gl2.position.set(0, 1.22, 0.09); G.add(gl2);
  const ptr = box(G, 0.012, 0.18, 0.006, flatPaint("#1b1b1b", 0.5), 0, 1.22, 0.084, 0.002); ptr.geometry.translate(0, -0.0, 0); ptr.rotation.z = -0.55;
  const lev = new THREE.Group(); lev.position.set(0.3, 1.22, 0); lev.rotation.z = -0.5; G.add(lev);
  box(lev, 0.04, 0.38, 0.03, K.brassDk(), 0, 0, 0, 0.01);
  const grip = mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.12, 14), K.oak("#2a1b14")); grip.position.y = 0.42; lev.add(grip);
  const hub = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 20), K.brass()); hub.rotation.z = Math.PI / 2; hub.position.set(0.28, 1.22, 0); G.add(hub);
  return G;
}
