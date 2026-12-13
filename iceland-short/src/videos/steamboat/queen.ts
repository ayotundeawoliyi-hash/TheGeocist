// THE IRON QUEEN: the rival boat of the steamboat short, "the perfect boat". A big, proud Western-river SIDE-wheeler,
// built to read apart from the Little Wren (small, white, red trim, green shutters, one stern wheel) at a glance:
// a dark iron black-blue hull and fascias, crimson cabins, gold rails and trim, two great paddle boxes with the name
// board and a sunburst fan, tall twin black stacks with gilded feathered crowns and a gilt crown hung between them,
// three decks (main, boiler deck with the long saloon, hurricane deck with the texas) and a gilt pilot house on top.
// Her battery of four polished iron boilers stands on the open main deck forward, fire doors open, with the stokers'
// floor, coal bunkers and shovels in front of them, so the stokers' beat can be staged from the side or the bow.
// `glow` 0..1 heats the steel above the fires (the boiler bellies, the lower half of each boiler head and the crown
// plate over the fire doors) from dull red to bright cherry red, with a red light spilling on the stokers' floor.
// `wreck` is the quiet aftermath: a boiler torn open, the forward decks fallen in on it, one stack down across the
// guard and the other kinked, debris on deck and in the water, the boat listing and down by the bow; no fire, no people.
// World metres, y up, bow +z, the boat's centre at the origin; the kit sea is at y = 0 and the main deck at y = 0.6.
// No rows of dots anywhere (the user's rule): seams, bands, straps, slats and rails carry the detail.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mesh, rng, canvasTex } from "../barings/real";
import { K, wood } from "./kitpaint";
import { flatPaint, paintedMetal } from "./kit/painted_wood";
import { inkOutline } from "./kit/ink";
import { img, decal } from "./items";
import { coalBunker, shovel2, barrel2 } from "./props2";
import type { Foam } from "./kit/sea";

type V2 = [number, number];
type V3 = [number, number, number];

// ---------------- the boat's frame (deck-relative y inside the builder; the group stands at y = QUEEN_DECK) ----------------
/** main deck height above the water (the group's y) */
export const QUEEN_DECK = 0.6;
const HW = 5.0, GW = 6.6, BOW = 17.8, STERN = -16.4;        // hull half beam, guard half width, bow and stern z
const BD = 3.2, BDT = 3.4;                                   // boiler deck: underside, floor top
const HD = 6.2, HDT = 6.38;                                  // hurricane deck (roof): underside, top
const TXT = 8.45;                                            // texas roof top
const PB = { z: -2.6, hub: 2.0, R: 4.5, r: 3.5, x0: 5.15, x1: 7.5, y0: -0.25 };   // paddle box / wheel
const BX = [-2.1, -0.7, 0.7, 2.1], BR = 0.58, BY = 1.62, BF = 5.6, BL = 6.6, LG = 3.0;  // boilers: x, radius, centre y, front z, length, hot length
const STK = { x: 1.85, z: 4.85, r: 0.56, y0: 3.0, top: 17.8 };
const PH = { z: -1.8, s: 2.8 };                              // pilot house centre z and size, on the texas roof
const SIDE_POSTS = [5.45, 3.7, -7.4, -9.5, -11.6, -13.4];

/** marks for staging, world coordinates for a Queen at the origin (y = the deck the person stands on) */
export const QUEEN_MARK = {
  deckY: QUEEN_DECK,
  /** centre of each boiler's fire door (y = door centre), the stokers face -z to feed them */
  boilerFronts: BX.map((x) => [x, QUEEN_DECK + 0.55, BF + 0.2] as V3),
  /** where the four stokers stand (on the stokers' floor, facing -z toward the doors) */
  stokers: BX.map((x) => [x, QUEEN_DECK, 7.05] as V3),
  /** the coal bunkers (centres, on deck) and a spot by each for a stoker filling the shovel */
  coal: [[-4.3, QUEEN_DECK, 7.1], [4.3, QUEEN_DECK, 7.1]] as V3[],
  /** the plate that glows: the middle of the crown plate over the doors, and the outer boilers' bellies */
  glowPlate: [0, QUEEN_DECK + 0.97, BF + 0.17] as V3,
  bellies: [[-2.1 - BR, QUEEN_DECK + BY - 0.3, BF - 1.3], [2.1 + BR, QUEEN_DECK + BY - 0.3, BF - 1.3]] as V3[],
  /** the pilot's spot behind the wheel, facing +z */
  pilotHouse: [0, QUEEN_DECK + TXT, PH.z - 0.45] as V3,
  /** the gilt crown between the stacks, the stack tops (for smoke), the paddle wheel hubs */
  crown: [0, QUEEN_DECK + 13.1, STK.z] as V3,
  stackTops: [[-STK.x, QUEEN_DECK + STK.top + 0.9, STK.z], [STK.x, QUEEN_DECK + STK.top + 0.9, STK.z]] as V3[],
  wheels: [[-6.32, QUEEN_DECK + PB.hub, PB.z], [6.32, QUEEN_DECK + PB.hub, PB.z]] as V3[],
  /** the saloon promenade (boiler deck), forward, port and starboard */
  promenade: [[-4.0, QUEEN_DECK + BDT, 4.2], [4.0, QUEEN_DECK + BDT, 4.2]] as V3[],
  /** bow tip, stern, overall extents */
  bow: [0, QUEEN_DECK, BOW] as V3, stern: [0, QUEEN_DECK, STERN] as V3,
  size: { beam: 2 * HW, guards: 2 * GW, boxes: 2 * PB.x1, length: BOW - STERN, stackTop: QUEEN_DECK + STK.top + 1.0 },
};

/** the kit sea's foam round a Queen at the origin: the hull (two capsules, the fine bow) and the two paddle wheels */
export const QUEEN_FOAM: Foam[] = [
  { a: [0, -15.4], b: [0, 6.4], r: 5.05 },
  { a: [0, 6.4], b: [0, 14.2], r: 3.1 },
  { a: [-6.35, PB.z - 2.4], b: [-6.35, PB.z + 2.4], r: 1.15 },
  { a: [6.35, PB.z - 2.4], b: [6.35, PB.z + 2.4], r: 1.15 },
];
/** the kit sea's wake for a Queen at the origin under way (bow +z); push it into sea.wakes */
export const QUEEN_WAKE = { c: [0, 0.7] as V2, dir: [0, 1] as V2, L: 34.2, B: 10.4, vel: 2.4 };
/** foam and wake for a Queen moved to (x, z) (heading +z); vel 0 = stopped (the wreck drifting: use ~0.3) */
export function queenSea(x = 0, z = 0, vel = 2.4) {
  return {
    foam: QUEEN_FOAM.map((f) => ({ a: [f.a[0] + x, f.a[1] + z] as V2, b: [f.b[0] + x, f.b[1] + z] as V2, r: f.r })),
    wake: { ...QUEEN_WAKE, c: [QUEEN_WAKE.c[0] + x, QUEEN_WAKE.c[1] + z] as V2, vel },
  };
}

// ---------------- paint ----------------
const memo = new Map<string, THREE.Material>();
const once = <M extends THREE.Material>(k: string, f: () => M): M => { let m = memo.get(k); if (!m) { m = f(); memo.set(k, m); } return m as M; };
const PH_GLASS = () => once("phglass", () => new THREE.MeshStandardMaterial({ color: "#5a8fc0", roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.38, depthWrite: false }));
const Q = {
  /** iron plating of the hull: black-blue plates with seams */
  hull: () => once("hull", () => { const m = wood({ base: "#22304e", metres: 2.4, width: 0.42, len: 2.4, nails: false, grain: 0, edge: 0.08, variation: 0.04, seamWidth: 0.014, relief: 0.8, seed: 41 }) as THREE.MeshStandardMaterial; m.roughness = 0.5; return m; }),
  navy: () => once("navy", () => paintedMetal("#273a62", { rough: 0.5, metal: 0.1 })),
  navyDk: () => once("navyDk", () => paintedMetal("#1c2846", { rough: 0.55, metal: 0.1 })),
  crimson: () => once("crim", () => flatPaint("#b8273d", 0.55)),
  crimsonDk: () => once("crimDk", () => flatPaint("#8e1b2e", 0.6)),
  siding: () => wood({ base: "#b42a3e", metres: 1.5, width: 0.17, len: 0, nails: false, grain: 0.12, edge: 0.13, seamWidth: 0.01, seed: 31 }),
  cream: () => once("cream", () => flatPaint("#f4e6c4", 0.6)),
  roof: () => wood({ base: "#dccba6", metres: 3.6, width: 0.9, len: 0, nails: false, grain: 0, edge: 0.05, variation: 0.03, seamWidth: 0.012, seed: 33 }),
  gold: K.gold, brass: K.brass, brassDk: K.brassDk,
  boiler: () => once("boiler", () => paintedMetal("#8994a6", { rough: 0.3, metal: 0.32 })),
  ironDk: K.ironDk, stack: K.stack, glass: K.glass, deck: K.deck,
  soot: () => once("soot", () => flatPaint("#2c2a2e", 0.9)),
  doorBlack: () => once("doorBlack", () => flatPaint("#141418", 0.9)),
};

// ---------------- the heat: a ramp from cold iron through dull red to cherry red with a hot orange core ----------------
/** a heat mask (white = hottest) drawn on a canvas, linear */
const heatTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d")!; g.fillStyle = "#000"; g.fillRect(0, 0, w, h); draw(g);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
};
const blob = (g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, a = 1) => {
  g.save(); g.translate(x, y); g.scale(rx, ry); const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(0.45, `rgba(255,255,255,${a * 0.72})`); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore();
};
/** iron that heats with HEAT.value: the map says where (white = right over the fire) */
const heatMat = (HEAT: { value: number }, map: THREE.Texture, color = "#8994a6", rough = 0.3, metal = 0.32) => {
  const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, emissive: "#ffffff", emissiveMap: map });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uHeat = HEAT;
    sh.fragmentShader = "uniform float uHeat;\n" + sh.fragmentShader
      .replace("#include <color_fragment>", `#include <color_fragment>
        float hm = clamp(texture2D(emissiveMap, vEmissiveMapUv).r * (0.12 + 0.98 * uHeat) * smoothstep(0.0, 0.12, uHeat), 0.0, 1.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.1, 0.025, 0.02), smoothstep(0.06, 0.4, hm));`)
      .replace("#include <emissivemap_fragment>", `
        vec3 hc = mix(vec3(0.0), vec3(0.2, 0.008, 0.002), smoothstep(0.05, 0.28, hm));
        hc = mix(hc, vec3(0.62, 0.02, 0.012), smoothstep(0.28, 0.6, hm));
        hc = mix(hc, vec3(0.95, 0.07, 0.035), smoothstep(0.6, 0.85, hm));
        hc = mix(hc, vec3(1.0, 0.2, 0.06), smoothstep(0.85, 1.0, hm));
        totalEmissiveRadiance = hc * 1.15;`);
  };
  m.customProgramCacheKey = () => "qheat";
  return m;
};

// ---------------- merged geometry: hundreds of small parts as one mesh per paint ----------------
const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(1, 1, 1), _e = new THREE.Euler();
const mat4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, "YXZ")), _s);
class Bag {
  private L = new Map<THREE.Material, THREE.BufferGeometry[]>();
  /** adds a geometry (consumed) placed by the matrix */
  add(g: THREE.BufferGeometry, m: THREE.Material, M?: THREE.Matrix4) {
    const q = g.index ? g.toNonIndexed() : g.clone();
    for (const k of Object.keys(q.attributes)) if (k !== "position" && k !== "normal" && k !== "uv") q.deleteAttribute(k);
    q.clearGroups(); if (M) q.applyMatrix4(M);
    let a = this.L.get(m); if (!a) { a = []; this.L.set(m, a); } a.push(q); return this;
  }
  /** box centred at (x, y, z) in frame F, rotated (YXZ) */
  bc(w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, F?: THREE.Matrix4, rx = 0, ry = 0, rz = 0, r = 0) {
    const g = r > 0 ? new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2, h / 2, d / 2)) : new THREE.BoxGeometry(w, h, d);
    const M = mat4(x, y, z, rx, ry, rz); if (F) M.premultiply(F); return this.add(g, m, M);
  }
  /** box with its bottom at y */
  b(w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, r = 0, F?: THREE.Matrix4) { return this.bc(w, h, d, m, x, y + h / 2, z, F, 0, 0, 0, r); }
  /** vertical cylinder from its base */
  c(r0: number, r1: number, h: number, m: THREE.Material, x: number, y: number, z: number, seg = 16, F?: THREE.Matrix4) {
    const M = mat4(x, y + h / 2, z); if (F) M.premultiply(F); return this.add(new THREE.CylinderGeometry(r1, r0, h, seg), m, M);
  }
  /** a rod between two points */
  rod(a: V3, b: V3, r: number, m: THREE.Material, seg = 8) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
    const M = new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), _s);
    return this.add(new THREE.CylinderGeometry(r, r, L, seg), m, M);
  }
  flush(p: THREE.Object3D, cast = true) {
    for (const [m, gs] of this.L) { const g = mergeGeometries(gs, false); if (g) p.add(mesh(g, m, cast)); }
    this.L.clear(); return p;
  }
}

// ---------------- small builders ----------------
const shapeOf = (pts: V2[]) => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
const ring = (outer: V2[], inner: V2[]) => { const s = shapeOf(outer); s.holes.push(new THREE.Path(inner.map(([x, y]) => new THREE.Vector2(x, y)).reverse())); return s; };
/** a flat plan shape (x, z) extruded downward from y = top by `depth` */
const slab = (s: THREE.Shape, depth: number, curve = 24) => { const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: curve }); g.rotateX(Math.PI / 2); return g; };
/** a deck outline (plan) with a straight front at zf, straight sides to zs and a round stern to ze */
function outline(hw: number, zf: number, zs: number, ze: number, n = 7): V2[] {
  const sb: V2[] = [[hw, zf], [hw, zs]];
  for (let i = 1; i <= n; i++) { const t = i / n; sb.push([hw * (1 - t * t), (1 - t) ** 2 * zs + (1 - (1 - t) ** 2) * ze]); }
  const pb = sb.slice(0, -1).reverse().map(([x, z]) => [-x, z] as V2);
  return [...sb, ...pb];
}
/** a shape in the (u, v) plane turned to stand on a side face: u along -z (+x side) or +z (-x side), extruded outward */
const sideGeo = (s: THREE.Shape, depth: number, sx: number, bevel = 0) => {
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 40 });
  g.rotateY(sx * Math.PI / 2); return g;
};
const star = (ro: number, ri: number) => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? ri : ro; if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } return s; };
const latheGeo = (prof: V2[], seg: number, phi0 = 0, phiL = Math.PI * 2) => new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg, phi0, phiL);

/** an ornate rail from a to b (plan points) standing at y: square posts with flat gold caps, a gold top rail, a navy
 *  bottom rail and thin gold balusters between (lines, not dots) */
function ornRail(B: Bag, a: V2, b: V2, y: number, o: { h?: number; bal?: boolean; post?: number; top?: THREE.Material; balM?: THREE.Material; postM?: THREE.Material } = {}) {
  const h = o.h ?? 0.95, dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.05) return;
  const F = mat4(a[0], y, a[1], 0, Math.atan2(dx, dz), 0), top = o.top ?? Q.gold(), pm = o.postM ?? Q.navy(), bm = o.balM ?? Q.gold();
  B.bc(0.11, 0.08, L + 0.06, top, 0, h - 0.04, L / 2, F, 0, 0, 0, 0.02);
  B.bc(0.07, 0.06, L, pm, 0, 0.13, L / 2, F);
  if (o.bal !== false) B.bc(0.05, 0.05, L, pm, 0, h - 0.17, L / 2, F);
  const n = Math.max(1, Math.round(L / (o.post ?? 1.6)));
  for (let i = 0; i <= n; i++) { const z = (L * i) / n; B.bc(0.11, h - 0.06, 0.11, pm, 0, (h - 0.06) / 2, z, F); B.bc(0.15, 0.05, 0.15, top, 0, h + 0.02, z, F); }
  if (o.bal !== false) { const m = Math.max(2, Math.round(L / 0.17)); for (let i = 1; i < m; i++) { const z = (L * i) / m; if (Math.abs(((z / L) * n) % 1) < 0.06 || Math.abs(((z / L) * n) % 1) > 0.94) continue; B.bc(0.032, h - 0.34, 0.032, bm, 0, 0.16 + (h - 0.34) / 2, z, F); } }
}
/** gingerbread under a deck edge between two posts: a board with a shallow arched opening, with a gold edge */
function arch(B: Bag, a: V2, b: V2, yTop: number, h: number, m: THREE.Material, edge: THREE.Material) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.4) return;
  const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(L, 0); s.lineTo(L, -h); s.absellipse(L / 2, -h, L / 2 - 0.02, h * 0.78, 0, Math.PI, false); s.lineTo(0, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false, curveSegments: 20 });
  g.rotateY(-Math.PI / 2);   // shape u -> +z of the frame
  const F = mat4(a[0], yTop, a[1], 0, Math.atan2(dx, dz), 0); B.add(g, m, F.clone().multiply(mat4(0.025, 0, 0)));
  // the gold bead along the arch
  const pts: THREE.Vector3[] = []; for (let i = 0; i <= 20; i++) { const t = Math.PI * (i / 20); pts.push(new THREE.Vector3(0, -h + Math.sin(t) * h * 0.78, L / 2 + Math.cos(t) * (L / 2 - 0.02))); }
  B.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.03, 6, false), edge, F);
}

/** a flag on a pole: a cloth grid streaming aft (-z) that waves in update(t); swallowtail cut by alpha */
type Flag = { mesh: THREE.Mesh; base: Float32Array; W: number; amp: number; ph: number };
function flag(W: number, H: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, tail = false) {
  const geo = new THREE.PlaneGeometry(W, H, 18, 6); geo.translate(W / 2, -H / 2, 0);
  const tx = canvasTex(512, Math.round((512 * H) / W), (g) => { const w = 512, h = Math.round((512 * H) / W); draw(g, w, h);
    if (tail) { g.globalCompositeOperation = "destination-out"; g.beginPath(); g.moveTo(w, 0); g.lineTo(w * 0.72, h / 2); g.lineTo(w, h); g.fill(); g.globalCompositeOperation = "source-over"; } });
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tx, side: THREE.DoubleSide, roughness: 0.85, alphaTest: 0.5 }));
  m.castShadow = true; m.rotation.y = Math.PI / 2; m.userData.noInk = true;
  return { mesh: m, base: (geo.attributes.position.array as Float32Array).slice(), W, amp: 0.1 + 0.06 * W, ph: Math.random() * 0 + W } as Flag;
}
const houseFlag = (g: CanvasRenderingContext2D, w: number, h: number) => {
  g.fillStyle = "#b8273d"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#f2be3c"; g.fillRect(0, h * 0.08, w, h * 0.07); g.fillRect(0, h * 0.85, w, h * 0.07);
  // a gold crown in the middle: band, three points
  const cx = w * 0.42, cy = h * 0.52, s = h * 0.26;
  g.fillStyle = "#f2be3c"; g.beginPath(); g.moveTo(cx - s, cy + s * 0.5); g.lineTo(cx - s * 1.05, cy - s * 0.55); g.lineTo(cx - s * 0.5, cy - s * 0.05); g.lineTo(cx, cy - s * 0.8);
  g.lineTo(cx + s * 0.5, cy - s * 0.05); g.lineTo(cx + s * 1.05, cy - s * 0.55); g.lineTo(cx + s, cy + s * 0.5); g.closePath(); g.fill();
  g.fillRect(cx - s, cy + s * 0.6, s * 2, s * 0.28);
  g.strokeStyle = "#7a1424"; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4);
};

// ---------------- the burst boiler (wreck): the back of the drum, the front plates peeled open like a burst can ----------------
function tornDrum(G: THREE.Group, x: number, r: () => number) {
  const iron = Q.boiler(), soot = once("sootIn", () => new THREE.MeshStandardMaterial({ color: "#4a3a34", roughness: 0.95, side: THREE.BackSide }));
  const LB = 1.7, L2 = BL - LB, back = new THREE.CylinderGeometry(BR, BR, L2, 40, 1, true);
  for (const m of [iron, soot]) { const o = mesh(back, m); o.rotation.x = Math.PI / 2; o.position.set(x, BY, BF - LB - L2 / 2); G.add(o); }
  const bh = mesh(new THREE.CircleGeometry(BR, 32), iron); bh.position.set(x, BY, BF - BL); bh.rotation.y = Math.PI; G.add(bh);
  const ih = mesh(new THREE.CircleGeometry(BR - 0.01, 32), soot); ih.position.set(x, BY, BF - BL + 0.02); ih.rotation.y = Math.PI; G.add(ih);
  // the front of the drum burst: nine plates torn along their seams and peeled outward like a trumpet, jagged ends
  const n = 9, D = (Math.PI * 2) / n, peel = [0.55, 0.95, 1.25, 0.8, 0, 1.1, 0.7, 0.45, 0.65], len = [1.5, 1.3, 1.6, 1.2, 0, 1.4, 1.65, 1.5, 1.3];
  for (let k = 0; k < n; k++) { if (!len[k]) continue;
    const th = k * D + D / 2 + 0.25, L = len[k], geo = new THREE.CylinderGeometry(BR, BR, L, 5, 3, true, th - D / 2 + 0.035, D - 0.07);
    geo.rotateX(Math.PI / 2); geo.translate(0, 0, L / 2);
    const P = geo.attributes.position as THREE.BufferAttribute;   // a jagged torn end, the plate curling outward toward it
    for (let i = 0; i < P.count; i++) { const z = P.getZ(i), u = z / L, k2 = 1 + 0.12 * u * u; P.setX(i, P.getX(i) * k2); P.setY(i, (P.getY(i)) * k2); if (z > L - 0.01) P.setZ(i, z - r() * 0.45); }
    geo.computeVertexNormals();
    const S = new THREE.Group(); S.position.set(x + BR * Math.sin(th), BY - BR * Math.cos(th), BF - LB); S.quaternion.setFromAxisAngle(new THREE.Vector3(Math.cos(th), Math.sin(th), 0), peel[k]); G.add(S);
    for (const m of [iron, soot]) { const o = mesh(geo, m); o.position.set(-BR * Math.sin(th), BR * Math.cos(th), 0); S.add(o); }
  }
  const ring = mesh(new THREE.TorusGeometry(BR + 0.016, 0.035, 6, 40), Q.brass()); ring.position.set(x, BY, BF - LB); G.add(ring);
}

// ---------------- the hero part: the boiler battery ----------------
function boilers(G: THREE.Group, wreck: boolean, HEAT: { value: number }) {
  const B = new Bag(), r0 = rng(23);
  // heat masks: bellies (u around the lower half, v along the drum, front = top of the canvas), head halves, crown plate
  const mBelly = heatMat(HEAT, heatTex(256, 256, (g) => { blob(g, 128, 30, 92, 200); blob(g, 128, 20, 52, 110, 0.7); }));
  const mHead = heatMat(HEAT, heatTex(256, 256, (g) => { blob(g, 256, 128, 128, 150); blob(g, 256, 128, 70, 80, 0.6); }));   // lathe uv: u around, v centre (bottom) -> rim (top)
  const mBand = heatMat(HEAT, heatTex(512, 64, (g) => { for (const x of BX) blob(g, ((x + 2.95) / 5.9) * 512, 70, 80, 90); }), "#5d6674", 0.45, 0.2);
  const iron = Q.boiler();
  BX.forEach((x, i) => {
    const torn = wreck && i === 2;
    // the drum: upper half, the hot front of the lower half, the rest of the lower half
    if (!torn) {
      const hot = mesh(new THREE.CylinderGeometry(BR, BR, LG, 48, 1, true, -Math.PI, Math.PI * 2), mBelly); hot.rotation.x = Math.PI / 2; hot.position.set(x, BY, BF - LG / 2); G.add(hot);
      const lo = mesh(new THREE.CylinderGeometry(BR, BR, BL - LG, 40, 1, true), iron); lo.rotation.x = Math.PI / 2; lo.position.set(x, BY, BF - LG - (BL - LG) / 2); G.add(lo);
      // the front head: a dished plate, the lower half heats; brass ring, a handhole plate with its yoke
      const hd = mesh(new THREE.CylinderGeometry(BR + 0.03, BR + 0.03, 0.1, 48), mHead); hd.rotation.x = Math.PI / 2; hd.position.set(x, BY, BF); G.add(hd);
      B.add(new THREE.TorusGeometry(BR + 0.03, 0.03, 6, 40), Q.brass(), mat4(x, BY, BF + 0.05));
      B.bc(0.26, 0.17, 0.04, Q.ironDk(), x, BY + 0.24, BF + 0.07, undefined, 0, 0, 0, 0.015);
      B.bc(0.38, 0.04, 0.035, Q.brassDk(), x, BY + 0.24, BF + 0.1);
      // bands round the drum, the back head
      for (const z of [BF - 0.18, BF - LG, BF - BL + 0.18]) B.add(new THREE.CylinderGeometry(BR + 0.016, BR + 0.016, 0.07, 40, 1, true), Q.brass(), mat4(x, BY, z, Math.PI / 2));
      B.add(new THREE.CircleGeometry(BR, 32), iron, mat4(x, BY, BF - BL, 0, Math.PI));
      // a neck up to the steam drum
      B.c(0.12, 0.12, 0.3, Q.boiler(), x, BY + BR - 0.06, 2.2, 14);
    }
    if (torn) tornDrum(G, x, r0);
    // the iron saddle under the back half, the leg down to the mud drum
    for (const zz of [1.3, 0.35]) { B.b(BR * 2 + 0.06, 0.12, 0.2, Q.ironDk(), x, BY - BR - 0.1, zz); B.b(0.5, BY - BR - 0.1, 0.16, Q.navyDk(), x, 0, zz, 0.02); }
    B.c(0.1, 0.1, BY - BR - 0.35, Q.ironDk(), x, 0.35, -0.2, 12);
  });
  // the outer boilers' water glass and try-cocks on the heads (left and right of the battery)
  for (const sx of [-1, 1]) { const x = sx * (2.1 + 0.36);
    for (const yy of [BY - 0.3, BY + 0.2]) B.add(new THREE.CylinderGeometry(0.035, 0.035, 0.12, 12), Q.brass(), mat4(x, yy, BF + 0.06, Math.PI / 2));
    B.c(0.022, 0.022, 0.44, Q.glass(), x, BY - 0.27, BF + 0.12, 10);
    B.bc(0.012, 0.44, 0.012, Q.brass(), x - 0.05, BY - 0.05, BF + 0.15); B.bc(0.012, 0.44, 0.012, Q.brass(), x + 0.05, BY - 0.05, BF + 0.15); }
  // mud drum across the back, steam drum across the top, the main steam pipe aft, safety valves with levers
  B.add(new THREE.CylinderGeometry(0.3, 0.3, 5.8, 24), Q.ironDk(), mat4(0, 0.36, -0.2, 0, 0, Math.PI / 2));
  for (const sx of [-1, 1]) B.add(new THREE.CircleGeometry(0.3, 24), Q.brass(), mat4(sx * 2.91, 0.36, -0.2, 0, (sx * Math.PI) / 2));
  B.add(new THREE.CylinderGeometry(0.38, 0.38, 6.1, 28), Q.boiler(), mat4(0, BY + BR + 0.5, 2.2, 0, 0, Math.PI / 2));
  for (const x of [-2.8, -1.4, 0, 1.4, 2.8]) B.add(new THREE.CylinderGeometry(0.4, 0.4, 0.07, 28, 1, true), Q.brass(), mat4(x, BY + BR + 0.5, 2.2, 0, 0, Math.PI / 2));
  for (const sx of [-1, 1]) B.add(new THREE.CircleGeometry(0.38, 28), Q.ironDk(), mat4(sx * 3.05, BY + BR + 0.5, 2.2, 0, (sx * Math.PI) / 2));
  B.rod([0, BY + BR + 0.8, 2.0], [0, BY + BR + 0.82, -1.3], 0.09, Q.ironDk(), 14);
  for (const x of [-0.9, 0.9]) { B.c(0.08, 0.07, 0.12, Q.brass(), x, BY + BR + 0.84, 2.2, 14); B.bc(0.03, 0.03, 0.62, Q.ironDk(), x, BY + BR + 0.99, 2.42); B.bc(0.1, 0.1, 0.1, Q.ironDk(), x, BY + BR + 0.99, 2.7, undefined, 0, 0, 0, 0.02); }
  // the steam gauge on the breeching front, facing the stokers
  if (!wreck) B.add(new THREE.CylinderGeometry(0.19, 0.19, 0.08, 32), Q.brass(), mat4(0, 2.62, BF + 0.08, Math.PI / 2));
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.16, 32), new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (c) => {
    c.fillStyle = "#f6f0de"; c.beginPath(); c.arc(128, 128, 124, 0, 7); c.fill();
    c.strokeStyle = "#c62a20"; c.lineWidth = 18; c.beginPath(); c.arc(128, 128, 98, Math.PI * 1.9, Math.PI * 2.25); c.stroke();
    c.strokeStyle = "#2a2a2a"; for (let i = 0; i <= 10; i++) { const a = Math.PI * (0.75 + (1.5 * i) / 10); c.lineWidth = i % 5 ? 4 : 8; c.beginPath(); c.moveTo(128 + 92 * Math.cos(a), 128 + 92 * Math.sin(a)); c.lineTo(128 + 114 * Math.cos(a), 128 + 114 * Math.sin(a)); c.stroke(); }
    c.strokeStyle = "#1b1b1b"; c.lineWidth = 10; c.beginPath(); c.moveTo(128, 128); c.lineTo(128 + 92 * Math.cos(0.15), 128 + 92 * Math.sin(0.15)); c.stroke(); }), roughness: 0.35 }));
  dial.position.set(0, 2.62, BF + 0.125); if (!wreck) G.add(dial);
  // the breeching (smoke box) over the front of the drums, its doors with strap hinges, the stack bases
  if (wreck) {   // only the port half of the breeching is left, blackened; a crumpled sheet hangs off its torn end
    B.b(3.0, 0.86, 1.25, Q.soot(), -1.5, 2.14, BF - 0.62, 0.05); B.b(3.04, 0.07, 1.31, Q.brassDk(), -1.5, 2.97, BF - 0.62, 0.02);
    B.bc(1.1, 0.05, 0.9, Q.soot(), 0.25, 2.55, BF - 0.5, undefined, 0.3, 0.4, -1.0, 0.02);
    B.b(1.0, 0.6, 0.05, Q.ironDk(), -2.1, 2.26, BF + 0.03, 0.02);
    const hd = new THREE.Group(); hd.position.set(1.5, 0.08, 7.7); hd.rotation.set(1.3, 0.5, 0.2, "YXZ"); G.add(hd);   // the blown-off head
    const hb = new Bag(); hb.add(new THREE.CylinderGeometry(BR + 0.03, BR + 0.03, 0.1, 40), Q.boiler()); hb.add(new THREE.TorusGeometry(BR + 0.03, 0.03, 6, 40), Q.brass(), mat4(0, 0.05, 0, Math.PI / 2));
    hb.bc(0.26, 0.04, 0.17, Q.ironDk(), 0, 0.07, 0.24, undefined, 0, 0, 0, 0.015); hb.flush(hd);
  } else {
  B.b(6.0, 0.86, 1.25, Q.navyDk(), 0, 2.14, BF - 0.62, 0.05);
  B.b(6.08, 0.07, 1.31, Q.brass(), 0, 2.97, BF - 0.62, 0.02); B.b(6.08, 0.06, 1.31, Q.brass(), 0, 2.12, BF - 0.62, 0.02);
  }
  for (const x of [-2.1, -0.7, 0.7, 2.1]) { if (Math.abs(x) < 1 || (wreck && x > 0)) continue; B.b(1.0, 0.6, 0.05, Q.ironDk(), x, 2.26, BF + 0.03, 0.02); for (const yy of [2.36, 2.7]) B.b(0.62, 0.05, 0.03, Q.brassDk(), x - 0.15, yy, BF + 0.07); B.b(0.06, 0.16, 0.05, Q.brass(), x + 0.4, 2.5, BF + 0.08, 0.01); }
  // the furnace: brick setting, iron front with brass trim, four arched fire doors swung open, ash-pit doors
  B.b(5.9, BY - BR + 0.02, LG, K.brick(), 0, 0, BF - LG / 2, 0.02);
  B.b(5.94, BY - BR - 0.12, 0.12, Q.ironDk(), 0, 0, BF + 0.06, 0.02);
  const band = mesh(new THREE.BoxGeometry(5.94, 0.2, 0.12), mBand); band.position.set(0, BY - BR - 0.04, BF + 0.06); G.add(band);
  B.b(6.02, 0.06, 0.16, Q.brass(), 0, BY - BR - 0.18, BF + 0.08, 0.015); B.b(6.02, 0.06, 0.16, Q.brass(), 0, 0, BF + 0.08, 0.015);
  for (const sx of [-1, 1]) B.b(0.1, BY - BR + 0.02, 0.16, Q.brass(), sx * 2.97, 0, BF + 0.08, 0.015);
  const fireTex = canvasTex(256, 256, (c) => {
    const gr = c.createRadialGradient(128, 210, 10, 128, 170, 180); gr.addColorStop(0, "#fff6c0"); gr.addColorStop(0.35, "#ffc23a"); gr.addColorStop(0.75, "#ff7414"); gr.addColorStop(1, "#b8300c");
    c.fillStyle = gr; c.fillRect(0, 0, 256, 256);
    c.fillStyle = "#fff0a0"; for (const [x, h] of [[55, 130], [110, 180], [165, 150], [212, 110]]) { c.beginPath(); c.moveTo(x - 28, 256); c.quadraticCurveTo(x - 10, 256 - h * 0.5, x, 256 - h); c.quadraticCurveTo(x + 12, 256 - h * 0.5, x + 28, 256); c.fill(); }
    c.fillStyle = "#3a2018"; c.beginPath(); c.moveTo(0, 256); for (let x = 0; x <= 256; x += 32) c.quadraticCurveTo(x + 16, 232, x + 32, 248); c.lineTo(256, 256); c.fill(); });
  const fireM = new THREE.MeshStandardMaterial({ color: "#000000", emissiveMap: fireTex, emissive: "#ffffff", emissiveIntensity: 0.85, roughness: 1 });
  const dw = 0.22, dh = 0.3, dy = 0.24;
  const door = new THREE.Shape(); door.moveTo(-dw, 0); door.lineTo(dw, 0); door.lineTo(dw, dh); door.absarc(0, dh, dw, 0, Math.PI, false); door.lineTo(-dw, 0);
  const doorG = new THREE.ExtrudeGeometry(door, { depth: 0.04, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 1, curveSegments: 14 });
  for (const x of BX) {
    if (wreck) { B.add(new THREE.ShapeGeometry(door, 14), Q.doorBlack(), mat4(x, dy, BF + 0.136)); }
    else { const op = new THREE.Mesh(new THREE.ShapeGeometry(door, 14), fireM); op.position.set(x, dy, BF + 0.136); G.add(op); }
    B.add(new THREE.ShapeGeometry(door, 14), Q.brass(), new THREE.Matrix4().compose(new THREE.Vector3(x, dy - 0.035, BF + 0.128), new THREE.Quaternion(), new THREE.Vector3(1.17, 1.13, 1)));
    // the door swung wide open on its hinge (left hinge), strap hinges, a latch
    const open = wreck ? 0.25 : 1.3;
    const F = mat4(x - dw - 0.02, dy, BF + 0.15, 0, open);
    const dg = doorG.clone(); dg.translate(dw, 0, -0.02); B.add(dg, Q.ironDk(), F.clone());
    for (const hy of [0.08, 0.34]) B.bc(0.34, 0.04, 0.012, Q.ironDk(), 0.17, hy, 0.035, F);
    B.bc(0.08, 0.035, 0.02, Q.brass(), 2 * dw - 0.05, 0.22, 0.04, F);
    B.c(0.018, 0.018, 0.5, Q.ironDk(), x - dw - 0.02, dy - 0.02, BF + 0.15, 8);
    // ash-pit door with three long damper slots
    B.b(0.5, 0.14, 0.03, Q.navyDk(), x, 0.05, BF + 0.13, 0.01);
    for (let k = 0; k < 3; k++) B.b(0.1, 0.022, 0.01, Q.doorBlack(), x - 0.15 + k * 0.15, 0.11, BF + 0.146);
  }
  B.flush(G);
  if (!wreck) {
    const fl = new THREE.PointLight("#ff8a3a", 2.2, 6, 2); fl.position.set(0, 0.55, BF + 0.9); G.add(fl);
    const hl = new THREE.PointLight("#ff1e08", 0, 8, 2); hl.position.set(0, 1.0, BF + 1.4); G.add(hl);
    return { fireM, heatLight: hl };
  }
  return { fireM, heatLight: null as THREE.PointLight | null };
}

// ---------------- the paddle boxes and wheels ----------------
let fanTex: THREE.Texture | null = null;
function paddleBox(G: THREE.Group, sx: number, wheels: THREE.Group[], wreck: boolean) {
  const B = new Bag(), R = PB.R, hub = PB.hub, z0 = PB.z, xo = sx * PB.x1;
  // the face: a tall panel with a round top, the inner panel, the housing over the wheel, the end walls
  const face = new THREE.Shape(); face.moveTo(-R, PB.y0); face.lineTo(R, PB.y0); face.lineTo(R, hub); face.absarc(0, hub, R, 0, Math.PI, false); face.lineTo(-R, PB.y0);
  const fg = sideGeo(face, 0.16, sx); B.add(fg, Q.navy(), mat4(sx * (PB.x1 - 0.16), 0, z0));
  B.add(sideGeo(face, 0.1, sx), Q.navyDk(), mat4(sx * PB.x0, 0, z0));
  B.add(new THREE.CylinderGeometry(R, R, PB.x1 - PB.x0, 48, 1, true, 0, Math.PI), Q.navyDk(), mat4(sx * (PB.x0 + PB.x1) / 2, hub, z0, 0, 0, Math.PI / 2));
  for (const s of [-1, 1]) B.b(PB.x1 - PB.x0, hub - PB.y0, 0.1, Q.navyDk(), sx * (PB.x0 + PB.x1) / 2, PB.y0, z0 + s * (R - 0.05));
  // the arch moulding, the edge mouldings, the hub line, a gold ridge strip over the housing
  B.add(new THREE.TorusGeometry(R - 0.02, 0.08, 8, 64, Math.PI), Q.gold(), mat4(xo + sx * 0.02, hub, z0, 0, (sx * Math.PI) / 2));
  for (const s of [-1, 1]) B.b(0.1, hub - PB.y0, 0.16, Q.gold(), xo + sx * 0.03, PB.y0, z0 + s * (R - 0.08), 0.02);
  B.b(0.1, 0.12, 2 * R - 0.1, Q.gold(), xo + sx * 0.03, PB.y0, z0, 0.02);
  B.add(new THREE.TorusGeometry(R + 0.01, 0.06, 6, 64, Math.PI), Q.gold(), mat4(sx * (PB.x0 + 0.05), hub, z0, 0, (sx * Math.PI) / 2));
  // the sunburst: painted wedges in the arch, gold slats along the rays, a gold half sun at the hub
  fanTex ??= canvasTex(512, 512, (c) => {
    const n = 14; c.fillStyle = "#273a62"; c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < n; i++) { const a0 = (i / n) * Math.PI, a1 = ((i + 1) / n) * Math.PI;
      c.fillStyle = i % 2 ? "#f4e2b8" : "#b8273d"; c.beginPath(); c.moveTo(256, 256); c.arc(256, 256, 256, -a0, -a1, true); c.closePath(); c.fill(); }
    const gr = c.createRadialGradient(256, 256, 60, 256, 256, 256); gr.addColorStop(0, "rgba(255,210,120,0.35)"); gr.addColorStop(1, "rgba(255,210,120,0)"); c.fillStyle = gr; c.fillRect(0, 0, 512, 512);
  });
  const fan = new THREE.Mesh(new THREE.CircleGeometry(R - 0.5, 56, 0, Math.PI), new THREE.MeshStandardMaterial({ map: fanTex, roughness: 0.6 }));
  fan.position.set(xo + sx * 0.012, hub + 0.06, z0); fan.rotation.y = (sx * Math.PI) / 2; fan.receiveShadow = true; G.add(fan);
  B.add(new THREE.TorusGeometry(R - 0.48, 0.05, 6, 56, Math.PI), Q.gold(), mat4(xo + sx * 0.03, hub + 0.06, z0, 0, (sx * Math.PI) / 2));
  for (let k = 1; k < 14; k++) { const a = (k / 14) * Math.PI, rm = (R - 0.5 + 1.0) / 2, L = R - 0.5 - 1.0;
    B.bc(0.07, L, 0.07, Q.gold(), xo + sx * 0.04, hub + 0.06 + Math.sin(a) * rm, z0 + Math.cos(a) * rm, undefined, Math.PI / 2 - a); }
  const half = new THREE.Shape(); half.moveTo(1.0, 0); half.absarc(0, 0, 1.0, 0, Math.PI, false); half.lineTo(1.0, 0);
  B.add(sideGeo(half, 0.12, sx, 0.03), Q.gold(), mat4(xo, hub + 0.06, z0));
  const half2 = new THREE.Shape(); half2.moveTo(0.62, 0); half2.absarc(0, 0, 0.62, 0, Math.PI, false); half2.lineTo(0.62, 0);
  B.add(sideGeo(half2, 0.06, sx), Q.crimson(), mat4(xo + sx * 0.165, hub + 0.07, z0));
  // the name board under the fan (gold backing, the painted board), panels below it
  B.b(0.1, 1.02, 6.3, Q.gold(), xo + sx * 0.03, 0.86, z0, 0.03);
  decal(G, img("name_queen.png"), 6.1, 0.89, xo + sx * 0.085, 0.86 + 0.51, z0, (sx * Math.PI) / 2);
  for (const s of [-1, 1]) { B.b(0.06, 0.78, 3.4, Q.crimson(), xo + sx * 0.03, PB.y0 + 0.16, z0 + s * 2.05, 0.02); B.b(0.08, 0.06, 3.5, Q.gold(), xo + sx * 0.04, PB.y0 + 0.92, z0 + s * 2.05, 0.01); B.b(0.08, 0.06, 3.5, Q.gold(), xo + sx * 0.04, PB.y0 + 0.13, z0 + s * 2.05, 0.01); }
  // the gold star on top of the arch
  if (!wreck || sx < 0) { B.b(0.5, 0.18, 0.5, Q.gold(), xo - sx * 0.25, hub + R - 0.02, z0, 0.03);
    B.add(sideGeo(star(0.62, 0.27), 0.12, sx, 0.02), Q.gold(), mat4(xo - sx * 0.31, hub + R + 0.72, z0)); }
  B.flush(G);
  // the wheel: two rims, twelve arms each, twelve red buckets, the shaft
  const W = new THREE.Group(); W.position.set(sx * 6.32, hub, z0); G.add(W); wheels.push(W);
  const wb = new Bag(), r = PB.r;
  for (const s of [-1, 1]) { wb.add(new THREE.TorusGeometry(r - 0.25, 0.06, 6, 48), Q.ironDk(), mat4(s * 0.85, 0, 0, 0, Math.PI / 2));
    for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; wb.bc(0.07, r - 0.3, 0.07, Q.ironDk(), s * 0.85, Math.cos(a) * (r - 0.3) / 2, Math.sin(a) * (r - 0.3) / 2, undefined, a); } }
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2 + 0.13; wb.bc(1.95, 0.6, 0.09, Q.crimson(), 0, Math.cos(a) * (r - 0.3), Math.sin(a) * (r - 0.3), undefined, a); }
  wb.add(new THREE.CylinderGeometry(0.2, 0.2, 2.6, 16), Q.ironDk(), mat4(-sx * 0.6, 0, 0, 0, 0, Math.PI / 2));
  wb.flush(W);
}

// ---------------- crown ornament (between the stacks) ----------------
function crown(s = 1) {
  const G = new THREE.Group(), B = new Bag(), gold = Q.gold();
  B.add(latheGeo([[0.62, 0], [0.66, 0.05], [0.62, 0.1], [0.6, 0.32], [0.64, 0.36], [0.6, 0.4], [0.5, 0.4], [0.5, 0], [0.62, 0]], 32), gold);
  B.add(new THREE.CylinderGeometry(0.615, 0.615, 0.12, 32, 1, true), Q.crimson(), mat4(0, 0.2, 0));
  // five points, each a pointed blade bent slightly out
  const pt = new THREE.Shape(); pt.moveTo(-0.24, 0); pt.quadraticCurveTo(-0.1, 0.18, 0, 0.62); pt.quadraticCurveTo(0.1, 0.18, 0.24, 0); pt.lineTo(-0.24, 0);
  const pg = new THREE.ExtrudeGeometry(pt, { depth: 0.06, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 1, curveSegments: 8 });
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; const M = mat4(Math.sin(a) * 0.58, 0.38, Math.cos(a) * 0.58, 0.14, a); B.add(pg.clone(), gold, M); }
  // the velvet cap and two arches crossing over it, the star on top
  B.add(new THREE.SphereGeometry(0.5, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), Q.crimson(), new THREE.Matrix4().compose(new THREE.Vector3(0, 0.38, 0), new THREE.Quaternion(), new THREE.Vector3(1, 0.95, 1)));
  for (const a of [0, Math.PI / 2]) B.add(new THREE.TorusGeometry(0.5, 0.05, 6, 24, Math.PI), gold, mat4(0, 0.4, 0, 0, a));
  B.add(latheGeo([[0.0, 0], [0.12, 0.02], [0.08, 0.12], [0, 0.16]], 12), gold, mat4(0, 0.88, 0));
  const st = new THREE.ExtrudeGeometry(star(0.3, 0.13), { depth: 0.07, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 1 }); st.translate(0, 0, -0.035);
  B.add(st, gold, mat4(0, 1.32, 0)); B.add(st.clone(), gold, mat4(0, 1.32, 0, 0, Math.PI / 2));
  B.flush(G); G.scale.setScalar(s); return G;
}

// ---------------- a stack with a gilded feathered crown ----------------
function stackGeo(B: Bag, x: number, y: number, z: number, h: number, r: number) {
  B.add(latheGeo([[r + 0.16, 0], [r + 0.16, 0.1], [r, 0.26], [r, h], [r - 0.05, h], [r - 0.05, h - 0.4]], 28), Q.stack(), mat4(x, y, z));
  B.add(new THREE.CircleGeometry(r - 0.04, 24), Q.doorBlack(), mat4(x, y + h - 0.4, z, -Math.PI / 2));
  for (const f of [0.3, 0.58, 0.8]) B.add(new THREE.CylinderGeometry(r + 0.03, r + 0.03, 0.16, 28), Q.gold(), mat4(x, y + h * f, z));
  // the crown: a flared gold collar and fourteen feathers bent outward
  B.add(latheGeo([[r, 0], [r + 0.09, 0.2], [r + 0.14, 0.28], [r - 0.02, 0.28], [r - 0.02, 0]], 28), Q.gold(), mat4(x, y + h - 0.02, z));
  const fe = new THREE.Shape(); fe.moveTo(-0.13, 0); fe.quadraticCurveTo(-0.14, 0.38, 0, 0.86); fe.quadraticCurveTo(0.14, 0.38, 0.13, 0); fe.lineTo(-0.13, 0);
  const fg = new THREE.ExtrudeGeometry(fe, { depth: 0.035, bevelEnabled: false, curveSegments: 8 });
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; B.add(fg.clone(), Q.gold(), mat4(x + Math.sin(a) * (r + 0.1), y + h + 0.2, z + Math.cos(a) * (r + 0.1), 0.5, a)); }
}

// ---------------- the whole boat ----------------
export type QueenBoat = THREE.Group & {
  /** 0 = cold iron .. 1 = bright cherry red (crown plate, boiler bellies, heads) */
  setGlow: (v: number) => void;
  /** flags wave, wheels turn (not on the wreck) */
  update: (t: number) => void;
  marks: typeof QUEEN_MARK;
};
export function ironQueen(o: { glow?: number; wreck?: boolean; ink?: boolean } = {}): QueenBoat {
  const wreck = !!o.wreck, root = new THREE.Group() as QueenBoat, G = new THREE.Group(); G.position.y = QUEEN_DECK; root.add(G);
  const B = new Bag(), r = rng(17);
  // ---- hull: iron plating below the guards, the guard deck with a notch for each wheel, the rub stripes ----
  const hull = new THREE.Shape(); hull.moveTo(0, STERN + 0.2); hull.quadraticCurveTo(HW, STERN + 0.2, HW, STERN + 2.0); hull.lineTo(HW, 5.5); hull.quadraticCurveTo(HW, 13.2, 0, BOW - 0.2); hull.quadraticCurveTo(-HW, 13.2, -HW, 5.5); hull.lineTo(-HW, STERN + 2.0); hull.quadraticCurveTo(-HW, STERN + 0.2, 0, STERN + 0.2);
  const hm = mesh(slab(hull, 1.7), Q.hull()); hm.position.y = -0.3; G.add(hm);
  const guardPts = (k: number): THREE.Shape => {
    const g = new THREE.Shape(), w = GW * k, zn0 = PB.z - PB.R + 0.6, zn1 = PB.z + PB.R - 0.6, xi = PB.x0 * k;
    g.moveTo(0, STERN * k); g.quadraticCurveTo(w, STERN * k, w, (STERN + 3.0) * k); g.lineTo(w, zn0); g.lineTo(xi, zn0); g.lineTo(xi, zn1); g.lineTo(w, zn1); g.lineTo(w, 4.5);
    g.quadraticCurveTo(w, 6.8, 5.0 * k, 8.4); g.quadraticCurveTo(4.0 * k, 14.2, 0, BOW * k + (k - 1) * 0.3);
    g.quadraticCurveTo(-4.0 * k, 14.2, -5.0 * k, 8.4); g.quadraticCurveTo(-w, 6.8, -w, 4.5); g.lineTo(-w, zn1); g.lineTo(-xi, zn1); g.lineTo(-xi, zn0); g.lineTo(-w, zn0); g.lineTo(-w, (STERN + 3.0) * k); g.quadraticCurveTo(-w, STERN * k, 0, STERN * k);
    return g; };
  const dk = mesh(slab(guardPts(1), 0.34), [Q.deck(), Q.navy()]); G.add(dk);
  { const s1 = mesh(slab(guardPts(1.012), 0.13), Q.crimson()); s1.position.y = -0.17; G.add(s1);
    const s2 = mesh(slab(guardPts(1.016), 0.045), Q.gold()); s2.position.y = -0.025; G.add(s2);
    const s3 = mesh(slab(hull, 0.06), Q.gold()); s3.position.y = -0.42; s3.scale.set(1.012, 1, 1.004); G.add(s3); }
  // ---- the bow: a solid bulwark round the forecastle with a gold cap rail, the name boards, the jackstaff ----
  const bowCurve = new THREE.QuadraticBezierCurve(new THREE.Vector2(5.0, 8.4), new THREE.Vector2(4.0, 14.2), new THREE.Vector2(0, BOW));
  const bp = bowCurve.getPoints(9).map((p) => [p.x - 0.06 * Math.sign(p.x || 1), p.y - 0.05] as V2);
  const bw: V2[] = [[GW - 0.08, 6.0], [GW - 0.08, 6.6], [5.9, 7.7], ...bp];
  for (const sx of [-1, 1]) for (let i = 0; i < bw.length - 1; i++) {
    const a = bw[i], b = bw[i + 1], dx = (b[0] - a[0]) * sx, dz = b[1] - a[1], L = Math.hypot(dx, dz), F = mat4(sx * a[0], 0, a[1], 0, Math.atan2(dx, dz));
    B.bc(0.12, 0.66, L + 0.12, Q.navy(), 0, 0.33, L / 2, F); B.bc(0.2, 0.07, L + 0.14, Q.gold(), 0, 0.68, L / 2, F); B.bc(0.135, 0.06, L + 0.12, Q.crimson(), 0, 0.5, L / 2, F);
  }
  for (const sx of [-1, 1]) { const t = 0.36, p = bowCurve.getPoint(t), d = bowCurve.getTangent(t), n = new THREE.Vector2(d.y, -d.x).normalize();
    decal(G, img("name_queen.png"), 2.7, 0.4, sx * (p.x + n.x * 0.02), 0.27, p.y + n.y * 0.02, Math.atan2(sx * n.x, n.y)); }
  B.c(0.07, 0.05, 5.6, Q.gold(), 0, 0.2, BOW - 0.75, 10); B.b(0.5, 0.5, 0.4, Q.navy(), 0, 0, BOW - 0.75, 0.04);
  // ---- forecastle fittings: capstan, two pairs of bitts, the landing stage on its derrick (port side) ----
  B.add(latheGeo([[0.55, 0], [0.55, 0.1], [0.36, 0.16], [0.3, 0.6], [0.36, 0.72], [0.48, 0.76], [0.48, 0.86], [0, 0.88]], 24), Q.ironDk(), mat4(0, 0, 13.4));
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; B.bc(0.08, 0.5, 0.08, Q.brass(), Math.sin(a) * 0.34, 0.42, 13.4 + Math.cos(a) * 0.34, undefined, 0, a, 0.08); }
  B.bc(1.9, 0.07, 0.07, K.oak("#8a5530"), 0, 0.8, 13.4, undefined, 0, 0.5); B.bc(1.9, 0.07, 0.07, K.oak("#8a5530"), 0, 0.8, 13.4, undefined, 0, 0.5 + Math.PI / 2);
  for (const sx of [-1, 1]) for (const dz of [-0.35, 0.35]) { B.c(0.17, 0.17, 0.62, Q.ironDk(), sx * 3.2, 0, 11.2 + dz, 16); B.c(0.21, 0.21, 0.07, Q.brass(), sx * 3.2, 0.62, 11.2 + dz, 16); }
  for (const sx of [-1, 1]) B.bc(0.12, 0.12, 0.7, Q.ironDk(), sx * 3.2, 0.42, 11.2);
  { const S = new THREE.Group(); S.position.set(-4.1, 0.05, 9.0); S.rotation.set(-0.45, -0.12, 0, "YXZ"); G.add(S);
    const sb = new Bag(), Ls = 10.2;
    sb.b(1.5, 0.1, Ls, Q.deck(), 0, 0, Ls / 2, 0.02);
    for (const s of [-1, 1]) { sb.b(0.12, 0.22, Ls, Q.navy(), s * 0.78, -0.05, Ls / 2, 0.02); for (let i = 0; i <= 6; i++) sb.b(0.06, 0.9, 0.06, Q.ironDk(), s * 0.78, 0.15, 0.6 + (i * (Ls - 1.2)) / 6); sb.rod([s * 0.78, 1.05, 0.6], [s * 0.78, 1.05, Ls - 0.6], 0.03, K.rope(), 6); }
    for (let i = 0; i < 22; i++) sb.b(1.5, 0.03, 0.06, Q.navyDk(), 0, 0.1, 0.3 + i * 0.45);
    sb.flush(S);
    // the derrick mast stands inboard of the stage, which hangs swung out over the port bow, clear of the boiler fronts
    const mx = -3.15, mz = 12.4;
    B.c(0.16, 0.12, 9.6, K.oak("#9a6236"), mx, 0, mz, 14); B.c(0.2, 0.2, 0.12, Q.gold(), mx, 9.55, mz, 14);
    B.b(0.8, 0.5, 0.8, Q.navy(), mx, 0, mz, 0.04);
    for (const s of [-0.7, 0.7]) { const t = new THREE.Vector3(s, 0.2, Ls - 0.4).applyEuler(S.rotation).add(S.position); B.rod([mx, 9.3, mz], [t.x, t.y, t.z], 0.025, K.rope(), 5); }
    B.rod([mx, 8.6, mz], [-2.5, 0.6, 14.8], 0.02, K.rope(), 5); }
  // ---- the stokers' floor: iron plates in front of the furnace; coal bunkers either side, shovels, barrow, bucket ----
  B.b(6.2, 0.03, 2.3, Q.navyDk(), 0, 0, BF + 1.3, 0.01);
  for (const x of [-1.4, 0, 1.4]) B.b(0.025, 0.035, 2.3, Q.ironDk(), x, 0, BF + 1.3);
  for (const sx of [-1, 1]) for (const dz of [-0.68, 0.68]) { const cb = coalBunker(sx > 0 ? 7 + (dz > 0 ? 1 : 0) : 9 + (dz > 0 ? 1 : 0)); cb.position.set(sx * 4.3, 0, 7.1 + dz); cb.rotation.y = -sx * Math.PI / 2; G.add(cb); }
  { const s1 = shovel2(); s1.position.set(-3.7, 0.5, 6.7); s1.rotation.set(-0.95, 0.4, 0.15, "YXZ"); G.add(s1);
    const s2 = shovel2(); s2.position.set(3.75, 0.55, 7.4); s2.rotation.set(-0.95, -2.6, -0.1, "YXZ"); G.add(s2);
    const s3 = shovel2(); s3.position.set(1.4, 0.03, 8.2); s3.rotation.set(0, 2.5, 0, "YXZ"); G.add(s3);
    const s4 = shovel2(); s4.position.set(-1.55, 0.03, 7.9); s4.rotation.set(0, -2.2, 0, "YXZ"); G.add(s4); }
  { const X = new THREE.Group(); X.position.set(-2.95, 0, 8.6); X.rotation.y = 0.35; G.add(X); const xb = new Bag();   // a coal barrow
    xb.add(latheGeo([[0.0, 0], [0.32, 0], [0.48, 0.42], [0.44, 0.42], [0.28, 0.04], [0, 0.04]], 4, Math.PI / 4), Q.navy(), new THREE.Matrix4().compose(new THREE.Vector3(0, 0.3, 0), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1.5)));
    xb.add(latheGeo([[0, 0.3], [0.42, 0.3], [0.3, 0.44], [0, 0.48]], 4, Math.PI / 4), K.coal(), new THREE.Matrix4().compose(new THREE.Vector3(0, 0.3, 0), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1.5)));
    xb.add(new THREE.TorusGeometry(0.22, 0.05, 6, 20), Q.ironDk(), mat4(0, 0.22, 0.75, 0, Math.PI / 2)); xb.c(0.03, 0.03, 0.4, Q.ironDk(), 0, 0, 0.75, 8);
    for (const s of [-1, 1]) { xb.rod([s * 0.3, 0.25, 0.72], [s * 0.36, 0.55, -1.0], 0.03, K.oak("#8a5530"), 6); xb.rod([s * 0.3, 0.3, -0.4], [s * 0.3, 0, -0.5], 0.025, Q.ironDk(), 6); }
    xb.flush(X); }
  { const P = new Bag(); P.add(latheGeo([[0, 0], [0.17, 0], [0.21, 0.32], [0.22, 0.33], [0.21, 0.33], [0.17, 0.015], [0, 0.015]], 24), Q.navy(), mat4(3.0, 0, 8.65));
    P.add(new THREE.CircleGeometry(0.2, 20), new THREE.MeshStandardMaterial({ color: "#3f86c8", roughness: 0.2 }), mat4(3.0, 0.25, 8.65, -Math.PI / 2));
    P.add(new THREE.TorusGeometry(0.21, 0.01, 6, 16, Math.PI), Q.ironDk(), mat4(3.0, 0.33, 8.65));
    // poker and slice bar leaning against the furnace front at its ends
    P.rod([-3.05, 0, BF + 0.35], [-3.02, 1.5, BF + 0.18], 0.02, Q.ironDk(), 6); P.rod([-3.2, 0, BF + 0.4], [-3.12, 1.42, BF + 0.2], 0.018, K.iron(), 6);
    P.rod([3.1, 0, BF + 0.4], [3.04, 1.45, BF + 0.2], 0.02, Q.ironDk(), 6);
    P.flush(G); }
  { const b1 = barrel2("#b07a3e"); b1.position.set(5.4, 0, 5.0); G.add(b1); const b2 = barrel2("#a86e38"); b2.position.set(5.55, 0, 4.2); b2.rotation.y = 1.2; G.add(b2); }
  // ---- the boiler battery ----
  const HEAT = { value: 0 }, fire = boilers(G, wreck, HEAT);
  // ---- the forward decks hang in pivot groups (identity on the proud boat; the wreck drops them onto the boilers):
  //      the boiler deck's port and starboard forward halves hinge at z = 0, the forward roof at z = 1 ----
  const pivot = (y: number, z: number) => { const p = new THREE.Group(); p.position.set(0, y, z); G.add(p); const i = new THREE.Group(); i.position.set(0, -y, -z); p.add(i); return { p, i }; };
  const bdP = pivot(BDT, 0), bdS = pivot(BDT, 0), rfF = pivot(HDT, 1.0);
  const BP = new Bag(), BS = new Bag(), RF = new Bag();
  // ---- main deck posts (under the boiler deck), the bulkhead behind the boilers, the aft engine room walls ----
  const gone = (x: number, z: number) => wreck && x > 0 && z > 3;        // the blast took the starboard forward posts
  const drop = (z: number) => (wreck && z > 0 ? z * 0.09 : 0);           // the port half sags onto the breeching
  for (const sx of [-1, 1]) for (const z of SIDE_POSTS) { if (gone(sx, z)) continue; const h = BD - drop(z);
    B.b(0.18, h, 0.18, Q.navy(), sx * 6.42, 0, z, 0.02); B.b(0.26, 0.12, 0.26, Q.gold(), sx * 6.42, h - 0.42, z, 0.02); B.b(0.26, 0.1, 0.26, Q.gold(), sx * 6.42, 0, z, 0.02); }
  for (const x of [-3.3, 3.3]) { if (gone(x, 5.45)) continue; const h = BD - drop(5.45); B.b(0.18, h, 0.18, Q.navy(), x, 0, 5.45, 0.02); B.b(0.26, 0.12, 0.26, Q.gold(), x, h - 0.42, 5.45, 0.02); }
  if (wreck) { B.bc(0.18, 2.1, 0.18, Q.navy(), 6.0, 1.0, 5.9, undefined, 0.35, 0, -0.55, 0.02); B.bc(0.18, 1.3, 0.18, Q.navy(), 3.3, 0.65, 5.45, undefined, 0, 0, 0, 0.02);
    B.bc(0.16, 1.6, 0.16, Q.navy(), 2.7, 0.12, 7.4, undefined, 1.45, 0.6, 0, 0.02); }
  B.b(10.2, BD, 0.14, Q.navyDk(), 0, 0, -1.45, 0.02);
  B.b(1.3, 2.3, 0.08, Q.crimson(), 0, 0, -1.36, 0.02); B.b(1.45, 0.1, 0.1, Q.gold(), 0, 2.3, -1.34, 0.02);
  for (const sx of [-1, 1]) {
    B.b(0.12, BD, PB.z + PB.R + 1.45 - (PB.z - PB.R), Q.navyDk(), sx * 5.1, 0, (PB.z + PB.R + 1.45 + PB.z - PB.R) / 2 - 0.7, 0.02);
    const z0 = PB.z - PB.R - 0.05, z1 = -13.3, zc = (z0 + z1) / 2;
    B.b(0.14, BD, z0 - z1, wood({ base: "#273a62", metres: 1.5, width: 0.17, len: 0, nails: false, grain: 0.1, edge: 0.1, seed: 35 }), sx * 6.3, 0, zc, 0.02);
    for (const z of [-8.45, -10.55, -12.4]) { B.b(0.06, 2.2, 1.35, Q.crimson(), sx * 6.38, 0.06, z, 0.02); B.b(0.08, 0.1, 1.5, Q.gold(), sx * 6.39, 2.26, z, 0.015); for (const dz of [-0.72, 0.72]) B.b(0.08, 2.3, 0.08, Q.gold(), sx * 6.39, 0.02, z + dz, 0.015);
      B.b(0.07, 0.04, 1.2, Q.crimsonDk(), sx * 6.41, 1.1, z); }
    B.b(0.1, 0.12, z0 - z1 + 0.1, Q.gold(), sx * 6.36, BD - 0.18, zc, 0.02);
  }
  ornRail(B, [-5.9, -13.6], [-3.2, -15.8], 0, { h: 0.85 }); ornRail(B, [-3.2, -15.8], [3.2, -15.8], 0, { h: 0.85 }); ornRail(B, [3.2, -15.8], [5.9, -13.6], 0, { h: 0.85 });
  // ---- the paddle boxes and wheels ----
  const wheels: THREE.Group[] = [];
  for (const sx of [-1, 1]) paddleBox(G, sx, wheels, wreck);
  // ---- boiler deck: the floor (aft, port-forward, starboard-forward), the fascia, a cream ceiling, arches, the rail ----
  const fwdBD = 5.75, brk: V2[] = [[0.25, fwdBD], [0.6, 4.3], [-0.15, 3.0], [0.55, 1.4], [0.0, 0.0]];
  const halves = (w: number, zf: number): [V2[], V2[]] => [[[-w, 0], [-w, zf], ...brk.map(([x, z]) => [x, Math.min(z, zf)] as V2)], [[w, 0], [0, 0], ...brk.slice(0, -1).reverse().map(([x, z]) => [x, Math.min(z, zf)] as V2), [w, zf]]];
  const ceilM = wood({ base: "#f1e3c0", metres: 1.2, width: 0.1, len: 0, nails: false, grain: 0.1, edge: 0.08, seamWidth: 0.008, seed: 37 });
  { const f0 = mesh(slab(shapeOf(outline(6.55, 0.0, -13.4, -16.0)), 0.2), [Q.deck(), Q.navy()]); f0.position.y = BDT; G.add(f0);
    const ce = mesh(slab(shapeOf(outline(6.5, 0.0, -13.4, -15.9)), 0.03), ceilM); ce.position.y = BD + 0.01; G.add(ce);
    const [hp, hs] = halves(6.55, fwdBD), [cp, cs] = halves(6.5, fwdBD - 0.05);
    for (const [pts, cpts, tgt] of [[hp, cp, bdP.i], [hs, cs, bdS.i]] as [V2[], V2[], THREE.Group][]) {
      const f = mesh(slab(shapeOf(pts), 0.2), [Q.deck(), Q.navy()]); f.position.y = BDT; tgt.add(f);
      const c = mesh(slab(shapeOf(cpts), 0.03), wreck && tgt === bdS.i ? Q.soot() : ceilM); c.position.y = BD + 0.01; tgt.add(c); }
    if (!wreck) { const f1 = mesh(slab(ring(outline(6.6, fwdBD + 0.05, -13.4, -16.05), outline(6.2, fwdBD - 0.3, -13.4, -15.6)), 0.12), Q.crimson()); f1.position.y = BD + 0.1; G.add(f1);
      const f2 = mesh(slab(ring(outline(6.63, fwdBD + 0.08, -13.4, -16.08), outline(6.2, fwdBD - 0.3, -13.4, -15.6)), 0.05), Q.gold()); f2.position.y = BD + 0.2; G.add(f2); }
    else { const f1 = mesh(slab(ring(outline(6.6, 0.0, -13.4, -16.05), outline(6.2, -0.3, -13.4, -15.6)), 0.12), Q.crimson()); f1.position.y = BD + 0.1; G.add(f1);
      for (const [sx, T] of [[-1, BP], [1, BS]] as [number, Bag][]) { T.b(0.06, 0.12, fwdBD, Q.crimson(), sx * 6.58, BD - 0.02, fwdBD / 2); T.b(6.3, 0.12, 0.06, Q.crimson(), sx * 3.3, BD - 0.02, fwdBD + 0.03); } } }
  const archPosts = (sx: number) => SIDE_POSTS.map((z) => [sx * 6.42, z] as V2);
  const AB = new Bag();
  for (const sx of [-1, 1]) { const pp = archPosts(sx); for (let i = 0; i < pp.length - 1; i++) { if (pp[i][1] > PB.z && pp[i + 1][1] < PB.z) continue; const fw = pp[i][1] > 0;
    if (fw && wreck && sx > 0) continue; arch(fw ? (sx < 0 ? BP : BS) : AB, [pp[i][0] + sx * 0.06, pp[i][1] - 0.09], [pp[i + 1][0] + sx * 0.06, pp[i + 1][1] + 0.09], BD, 0.52, Q.cream(), Q.gold()); } }
  for (const [a, b] of [[-6.42, -3.3], [-3.3, 3.3], [3.3, 6.42]] as V2[]) { if (wreck && a > -4) continue; arch(a > 0 ? BS : BP, [a + 0.09, 5.55], [b - 0.09, 5.55], BD, a === -3.3 ? 0.62 : 0.52, Q.cream(), Q.gold()); }
  AB.flush(G);
  const bdRail = new Bag();
  ornRail(BP, [-6.42, 5.6], [0.25, 5.6], BDT); if (!wreck) ornRail(BS, [0.25, 5.6], [6.42, 5.6], BDT); else ornRail(BS, [1.6, 5.6], [6.42, 5.6], BDT);
  for (const sx of [-1, 1]) { ornRail(sx < 0 ? BP : BS, [sx * 6.42, 5.6], [sx * 6.42, PB.z + PB.R - 0.1], BDT); ornRail(bdRail, [sx * 6.42, PB.z - PB.R + 0.1], [sx * 6.42, -13.4], BDT);
    const st = outline(6.42, 5.6, -13.4, -15.9).slice(1, 9); if (sx < 0) st.forEach((p) => (p[0] = -p[0]));
    for (let i = 0; i < st.length - 1; i++) ornRail(bdRail, st[i], st[i + 1], BDT, { post: 3 }); }
  bdRail.flush(G);
  // hurricane-deck posts along the promenade rail, with gold capitals (the forward ones stand on the forward halves)
  for (const sx of [-1, 1]) for (const z of SIDE_POSTS) { if (gone(sx, z)) continue; const T = z > 0 ? (sx < 0 ? BP : BS) : B; T.b(0.14, HD - BDT, 0.14, Q.navy(), sx * 6.42, BDT, z, 0.02); T.b(0.22, 0.1, 0.22, Q.gold(), sx * 6.42, HD - 0.36, z, 0.02); }
  for (const x of [-3.3, 3.3]) { if (gone(x, 5.5)) continue; const T = x < 0 ? BP : BS; T.b(0.14, HD - BDT, 0.14, Q.navy(), x, BDT, 5.5, 0.02); T.b(0.22, 0.1, 0.22, Q.gold(), x, HD - 0.36, 5.5, 0.02); }
  // ---- the main saloon cabin: crimson clapboard, tall windows with cream frames and gold arched heads, pilasters ----
  const CB = new Bag(), cz0 = 2.4, cz1 = -14.0, ch = HD - BDT;
  CB.b(9.2, ch, cz0 - cz1, Q.siding(), 0, BDT, (cz0 + cz1) / 2, 0.04);
  CB.b(9.3, 0.18, cz0 - cz1 + 0.1, Q.navy(), 0, BDT, (cz0 + cz1) / 2, 0.02);
  CB.b(9.34, 0.1, cz0 - cz1 + 0.14, Q.gold(), 0, HD - 0.22, (cz0 + cz1) / 2, 0.02);
  const winHead = new THREE.Shape(); winHead.moveTo(-0.44, 0); winHead.absarc(0, 0, 0.44, 0, Math.PI, false); winHead.lineTo(-0.44, 0);
  const win = (x: number, z: number, face: number, w = 0.7, h = 1.45, y = BDT + 0.62) => {   // a window on a wall facing +-x
    const F = mat4(x, 0, z, 0, (face * Math.PI) / 2);
    CB.bc(w, h, 0.06, Q.glass(), 0, y + h / 2, 0.0, F);
    CB.bc(w + 0.2, 0.1, 0.1, Q.cream(), 0, y + h + 0.05, 0.03, F, 0, 0, 0, 0.02); CB.bc(w + 0.26, 0.1, 0.14, Q.cream(), 0, y - 0.05, 0.05, F, 0, 0, 0, 0.02);
    for (const s of [-1, 1]) CB.bc(0.1, h, 0.1, Q.cream(), s * (w / 2 + 0.05), y + h / 2, 0.03, F, 0, 0, 0, 0.02);
    CB.bc(w, 0.05, 0.05, Q.cream(), 0, y + h * 0.55, 0.03, F);
    const hg = new THREE.ExtrudeGeometry(winHead, { depth: 0.07, bevelEnabled: false, curveSegments: 16 }); hg.scale((w + 0.2) / 0.88, 0.75, 1);
    CB.add(hg, Q.gold(), F.clone().multiply(mat4(0, y + h + 0.1, 0.0)));
  };
  const wz: number[] = []; for (let z = 1.45; z > -13.4; z -= 1.62) wz.push(z);
  for (const sx of [-1, 1]) { for (const z of wz) win(sx * 4.6, z, sx);
    for (let i = 0; i < wz.length - 1; i++) CB.b(0.08, ch - 0.4, 0.14, Q.gold(), sx * 4.63, BDT + 0.18, (wz[i] + wz[i + 1]) / 2, 0.02); }
  // the cabin front: double doors with glazed panels, two windows each side
  { const F = mat4(0, 0, cz0, 0, 0);
    CB.bc(1.6, 2.35, 0.08, Q.cream(), 0, BDT + 1.175, 0.03, F, 0, 0, 0, 0.02);
    for (const s of [-1, 1]) { CB.bc(0.62, 1.0, 0.05, Q.glass(), s * 0.37, BDT + 1.55, 0.08, F); CB.bc(0.62, 0.62, 0.05, Q.crimsonDk(), s * 0.37, BDT + 0.5, 0.08, F); }
    CB.bc(1.9, 0.12, 0.12, Q.gold(), 0, BDT + 2.42, 0.06, F, 0, 0, 0, 0.02);
    for (const x of [-3.3, -2.0, 2.0, 3.3]) win(x, cz0, 0, 0.66, 1.4); }
  CB.flush(G);
  // ---- hurricane deck (roof): canvas-covered with a navy fascia, gold line and arches under its edge; the forward
  //      part (z > 1) is its own piece in the roof pivot ----
  const roof = G;
  { const r0 = mesh(slab(shapeOf(outline(6.7, 1.0, -13.4, -16.1)), 0.18), [Q.roof(), Q.navy()]); r0.position.y = HDT; roof.add(r0);
    const r1 = mesh(slab(shapeOf([[-6.7, 1.0], [6.7, 1.0], [6.7, 5.85], [-6.7, 5.85]]), 0.18), [Q.roof(), Q.navy()]); r1.position.y = HDT; rfF.i.add(r1);
    const f2 = mesh(slab(shapeOf(outline(6.74, 1.0, -13.4, -16.14)), 0.05), Q.gold()); f2.position.y = HD + 0.03; roof.add(f2);
    const f3 = mesh(slab(shapeOf([[-6.74, 1.0], [6.74, 1.0], [6.74, 5.89], [-6.74, 5.89]]), 0.05), Q.gold()); f3.position.y = HD + 0.03; rfF.i.add(f3); }
  { const RB = new Bag();
    for (const sx of [-1, 1]) { const pp = archPosts(sx); for (let i = 0; i < pp.length - 1; i++) { if (pp[i][1] > PB.z && pp[i + 1][1] < PB.z) continue; arch(pp[i][1] > 1 ? RF : RB, [pp[i][0] + sx * 0.06, pp[i][1] - 0.08], [pp[i + 1][0] + sx * 0.06, pp[i + 1][1] + 0.08], HD, 0.4, Q.cream(), Q.gold()); } }
    for (const [a, b] of [[-6.42, -3.3], [-3.3, 3.3], [3.3, 6.42]] as V2[]) arch(RF, [a + 0.08, 5.55], [b - 0.08, 5.55], HD, 0.42, Q.cream(), Q.gold());
    // the roof rail: navy posts, a gold top rail (no balusters), round the roof edge
    const ro = outline(6.55, 5.7, -13.4, -15.95);
    const rr = { h: 0.7, bal: false, post: 2.2 }, zA = PB.z + PB.R + 0.1, zB = PB.z - PB.R - 0.1;
    for (let i = 0; i < ro.length; i++) { const a = ro[i], b = ro[(i + 1) % ro.length];
      if (Math.abs(a[0]) > 6 && Math.abs(b[0]) > 6 && Math.min(a[1], b[1]) < zA && Math.max(a[1], b[1]) > zB) {
        const hi = a[1] > b[1] ? a : b, lo = a[1] > b[1] ? b : a; ornRail(RF, hi, [hi[0], zA], HDT, rr); ornRail(RB, [lo[0], zB], lo, HDT, rr); continue; }
      ornRail(Math.min(a[1], b[1]) > 1 ? RF : RB, a, b, HDT, rr); }
    // the clerestory along the saloon roof: a long glazed band with gold mullions (fore and aft of the texas)
    for (const [za, zb] of [[2.2, -0.2], [-9.8, -13.4]] as V2[]) { if (wreck && za > 0) continue; const L = za - zb, zc = (za + zb) / 2;
      RB.b(4.2, 0.7, L, Q.cream(), 0, HDT, zc, 0.03); RB.b(4.26, 0.32, L + 0.06, Q.glass(), 0, HDT + 0.22, zc);
      for (let z = za - 0.45; z > zb + 0.2; z -= 0.9) for (const sx of [-1, 1]) RB.b(0.05, 0.36, 0.06, Q.gold(), sx * 2.14, HDT + 0.2, z);
      RB.b(4.7, 0.12, L + 0.4, Q.roof(), 0, HDT + 0.7, zc, 0.03); RB.b(4.76, 0.06, L + 0.46, Q.gold(), 0, HDT + 0.7, zc, 0.01); }
    RB.flush(roof); }
  // ---- the texas: a crimson cabin on the roof with cream windows, its roof with a gold edge ----
  const TB = new Bag(), tz0 = -0.4, tz1 = -9.6;
  TB.b(5.2, TXT - 0.15 - HDT, tz0 - tz1, Q.siding(), 0, HDT, (tz0 + tz1) / 2, 0.04);
  TB.b(5.3, 0.14, tz0 - tz1 + 0.1, Q.navy(), 0, HDT, (tz0 + tz1) / 2, 0.02);
  TB.b(6.0, 0.15, tz0 - tz1 + 0.9, Q.roof(), 0, TXT - 0.15, (tz0 + tz1) / 2, 0.03); TB.b(6.06, 0.06, tz0 - tz1 + 0.96, Q.gold(), 0, TXT - 0.16, (tz0 + tz1) / 2, 0.01);
  for (const sx of [-1, 1]) for (let z = -1.6; z > -9.2; z -= 1.5) { const F = mat4(sx * 2.6, 0, z, 0, (sx * Math.PI) / 2);
    TB.bc(0.55, 0.85, 0.05, Q.glass(), 0, HDT + 1.0, 0, F); TB.bc(0.72, 0.09, 0.1, Q.cream(), 0, HDT + 1.47, 0.03, F, 0, 0, 0, 0.02); TB.bc(0.76, 0.09, 0.12, Q.cream(), 0, HDT + 0.54, 0.04, F, 0, 0, 0, 0.02);
    for (const s of [-1, 1]) TB.bc(0.09, 0.85, 0.09, Q.cream(), s * 0.32, HDT + 1.0, 0.03, F); }
  TB.bc(0.9, 1.75, 0.06, Q.crimsonDk(), 0, HDT + 0.875, tz0 + 0.02); TB.bc(1.04, 0.1, 0.1, Q.gold(), 0, HDT + 1.8, tz0 + 0.04);
  TB.flush(G);
  // ---- the gilt pilot house: crimson panels in gold frames, glass all round with gold mullions, a gold square dome ----
  const PHG = new THREE.Group(); PHG.position.set(0, TXT, PH.z); G.add(PHG);
  { const P = new Bag(), s = PH.s, h1 = 0.95, h2 = 1.2;
    P.b(s, h1, s, Q.crimson(), 0, 0, 0, 0.03);
    for (const [x, z, ry] of [[0, s / 2, 0], [0, -s / 2, Math.PI], [s / 2, 0, Math.PI / 2], [-s / 2, 0, -Math.PI / 2]] as V3[]) { const F = mat4(x, 0, z, 0, ry);
      for (const u of [-0.62, 0.62]) { P.bc(1.05, 0.06, 0.05, Q.gold(), u, 0.2, 0.02, F); P.bc(1.05, 0.06, 0.05, Q.gold(), u, 0.78, 0.02, F); P.bc(0.06, 0.58, 0.05, Q.gold(), u - 0.5, 0.49, 0.02, F); P.bc(0.06, 0.58, 0.05, Q.gold(), u + 0.5, 0.49, 0.02, F); }
      for (const u of [-0.47, 0.47]) P.bc(0.07, h2, 0.07, Q.gold(), u, h1 + h2 / 2, -0.04, F); }
    P.b(s - 0.12, h2, s - 0.12, PH_GLASS(), 0, h1, 0);
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as V2[]) P.b(0.16, h1 + h2 + 0.1, 0.16, Q.gold(), (x * s) / 2, 0, (z * s) / 2, 0.03);
    P.b(s + 0.14, 0.1, s + 0.14, Q.gold(), 0, 0, 0, 0.02); P.b(s + 0.1, 0.08, s + 0.1, Q.gold(), 0, h1 - 0.04, 0, 0.02);
    P.b(s + 0.2, 0.2, s + 0.2, Q.navy(), 0, h1 + h2, 0, 0.03); P.b(s + 0.5, 0.1, s + 0.5, Q.gold(), 0, h1 + h2 + 0.2, 0, 0.03);
    const dome = latheGeo([[2.1, 0], [2.0, 0.12], [1.5, 0.32], [0.95, 0.6], [0.6, 0.9], [0.36, 1.12], [0.2, 1.32], [0, 1.4]], 4, Math.PI / 4).toNonIndexed(); dome.computeVertexNormals();
    P.add(dome, Q.gold(), mat4(0, h1 + h2 + 0.3, 0));
    P.add(latheGeo([[0.14, 0], [0.1, 0.3], [0.16, 0.42], [0.06, 0.62], [0.03, 1.0], [0, 1.05]], 12), Q.gold(), mat4(0, h1 + h2 + 1.62, 0));
    const st = new THREE.ExtrudeGeometry(star(0.36, 0.15), { depth: 0.08, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1 }); st.translate(0, 0, -0.04);
    P.add(st, Q.gold(), mat4(0, h1 + h2 + 2.95, 0)); P.add(st.clone(), Q.gold(), mat4(0, h1 + h2 + 2.95, 0, 0, Math.PI / 2));
    // the big wheel inside, half sunk in its slot, spokes and handles
    P.add(new THREE.TorusGeometry(0.95, 0.05, 6, 40), K.oak("#7a4a28"), mat4(0, 0.85, 0.45)); P.add(new THREE.TorusGeometry(0.18, 0.06, 6, 20), Q.brass(), mat4(0, 0.85, 0.45));
    for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; P.bc(0.05, 1.22, 0.05, K.oak("#8a5530"), Math.sin(a) * 0.61, 0.85 + Math.cos(a) * 0.61, 0.45, undefined, 0, 0, -a); }
    P.flush(PHG);
    decal(PHG, img("name_queen.png"), 2.4, 0.35, 0, 0.5, s / 2 + 0.035); }
  // ---- the stacks, the crown hung between them on a spreader, the guys; the bell; the escape pipes ----
  const SB = new Bag();
  const crownG = crown(1.5);
  if (!wreck) {
    for (const sx of [-1, 1]) stackGeo(SB, sx * STK.x, STK.y0, STK.z, STK.top - STK.y0, STK.r);
    SB.bc(2 * STK.x, 0.14, 0.14, Q.navyDk(), 0, 14.9, STK.z, undefined, 0, 0, 0, 0.03); SB.bc(2 * STK.x - 0.9, 0.07, 0.18, Q.gold(), 0, 15.0, STK.z, undefined, 0, 0, 0, 0.02);
    for (const sx of [-1, 1]) { SB.add(new THREE.CylinderGeometry(STK.r + 0.05, STK.r + 0.05, 0.22, 24), Q.gold(), mat4(sx * STK.x, 14.95, STK.z)); SB.rod([sx * 0.45, 14.85, STK.z], [sx * 0.42, 14.2, STK.z], 0.03, Q.gold(), 6); }
    crownG.position.set(0, 12.2, STK.z); G.add(crownG);
    for (const sx of [-1, 1]) { const top: V3 = [sx * (STK.x + 0.2), 12.0, STK.z];
      SB.rod(top, [sx * 5.9, HDT + 0.05, 5.4], 0.022, Q.ironDk(), 5); SB.rod(top, [sx * 5.4, HDT + 0.05, 0.9], 0.022, Q.ironDk(), 5); SB.rod(top, [sx * 2.6, HDT + 0.05, 5.5], 0.022, Q.ironDk(), 5); }
  } else {
    // the port stack still stands, kinked: its top third bent over to port and aft, a crumpled black collar at the kink
    const S = new THREE.Group(); S.position.set(-STK.x, STK.y0, STK.z); S.rotation.set(-0.05, 0, 0.06); G.add(S);
    const kb = new Bag(), hk = 8.2, rr = rng(5);
    kb.add(latheGeo([[STK.r + 0.16, 0], [STK.r + 0.16, 0.1], [STK.r, 0.26], [STK.r, hk]], 28), Q.stack());
    kb.add(new THREE.CylinderGeometry(STK.r + 0.03, STK.r + 0.03, 0.16, 28), Q.gold(), mat4(0, 4.4, 0));
    const col = new THREE.CylinderGeometry(STK.r + 0.1, STK.r + 0.02, 0.6, 14, 2); const cp = col.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < cp.count; i++) { const k = 1 + (rr() - 0.5) * 0.22; cp.setX(i, cp.getX(i) * k); cp.setZ(i, cp.getZ(i) * k); cp.setY(i, cp.getY(i) + (rr() - 0.5) * 0.12); }
    col.computeVertexNormals(); kb.add(col, Q.soot(), mat4(0, hk, 0)); kb.flush(S);
    const T = new THREE.Group(); T.position.set(0, hk + 0.15, 0); T.rotation.set(-0.4, 0.3, 0.95, "YXZ"); S.add(T);
    const tb = new Bag(); stackGeo(tb, 0, 0, 0, STK.top - STK.y0 - hk - 0.3, STK.r); tb.flush(T);
    // two slack guys still hanging from it, the spreader bar and the crown fallen onto the sagging forward roof
    for (const [a, b] of [[[-2.2, 10.6, 4.9], [-5.9, HDT - 0.3, 5.3]], [[-2.2, 10.6, 4.9], [-5.2, HDT - 0.05, 1.2]]] as [V3, V3][]) {
      const m: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 1.4, (a[2] + b[2]) / 2];
      SB.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, m, b].map((p) => new THREE.Vector3(...p))), 16, 0.022, 5, false), Q.ironDk()); }
    RF.rod([-2.6, HDT + 0.09, 4.2], [0.9, HDT + 0.09, 2.3], 0.08, Q.navyDk(), 8);
    crownG.position.set(-0.3, HDT + 0.95, 3.0); crownG.rotation.set(0.25, 0.7, 1.42, "YXZ"); rfF.i.add(crownG);
  }
  // the escape pipes aft of the paddle boxes, a brass flare on top
  for (const sx of [-1, 1]) { SB.c(0.15, 0.15, 11.2 - HDT, Q.stack(), sx * 3.9, HDT, PB.z - PB.R - 0.3, 16); SB.add(latheGeo([[0.15, 0], [0.24, 0.3], [0.21, 0.32], [0.12, 0.05]], 16), Q.brass(), mat4(sx * 3.9, 11.2, PB.z - PB.R - 0.3)); }
  // the bell between the stacks: a gold bell in a navy yoke on gold posts (on the forward roof)
  { const bz = 3.4; for (const sx of [-1, 1]) { RF.b(0.14, 1.6, 0.14, Q.navy(), sx * 0.6, HDT, bz, 0.02); RF.b(0.2, 0.1, 0.2, Q.gold(), sx * 0.6, HDT + 1.6, bz, 0.02); }
    RF.b(1.4, 0.14, 0.18, Q.gold(), 0, HDT + 1.45, bz, 0.03);
    RF.add(latheGeo([[0.05, 0.62], [0.16, 0.6], [0.2, 0.5], [0.24, 0.25], [0.34, 0.06], [0.4, 0.0], [0.36, -0.02], [0, 0.0]], 28), Q.gold(), mat4(0, HDT + 0.75, bz));
    RF.add(new THREE.TorusGeometry(0.36, 0.035, 6, 28), Q.brassDk(), mat4(0, HDT + 0.78, bz, Math.PI / 2)); }
  // ---- hog chains: the iron trusses that keep the long hull straight, over hog posts on the roof ----
  for (const sx of [-1, 1]) { const x = sx * 3.5, pts: V3[] = wreck ? [[x, 7.2, 2.5], [x, 8.6, 1.6], [x, 9.3, -2.0], [x, 9.0, -6.6], [x, 7.6, -10.6], [x, HDT, -12.9]] : [[x, HDT, 5.6], [x, 7.6, 4.2], [x, 8.6, 1.6], [x, 9.3, -2.0], [x, 9.0, -6.6], [x, 7.6, -10.6], [x, HDT, -12.9]];
    SB.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 60, 0.05, 6, false), Q.ironDk());
    for (const [z, y] of [[1.6, 8.6], [-2.0, 9.3], [-6.6, 9.0], [-10.6, 7.6]] as V2[]) { SB.b(0.16, y - HDT, 0.16, K.oak("#7a5030"), x, HDT, z, 0.02); SB.b(0.22, 0.1, 0.22, Q.ironDk(), x, y - 0.05, z, 0.02); }
  }
  // the yawl on the roof aft, upside down on chocks, and the stern flagstaff
  { const Y = new THREE.Group(); Y.position.set(0, HDT + 0.32, -14.2); Y.rotation.y = Math.PI / 2; G.add(Y);
    const hullY = latheGeo([[0, -0.0], [0.42, 0.02], [0.6, 0.18], [0.62, 0.42]], 20, 0, Math.PI); const yb = new Bag();
    yb.add(hullY, Q.cream(), new THREE.Matrix4().compose(new THREE.Vector3(0, 0.42, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI, 0, 0)), new THREE.Vector3(3.2, 1, 1)));
    yb.b(4.0, 0.06, 0.08, Q.crimson(), 0, 0.03, 0.6, 0.01); yb.b(4.0, 0.06, 0.08, Q.crimson(), 0, 0.03, -0.6, 0.01);
    for (const x of [-1.2, 1.2]) yb.b(0.2, 0.32, 1.4, Q.navy(), x, -0.32, 0, 0.02);
    yb.flush(Y); }
  SB.c(0.06, 0.045, 4.6, Q.gold(), 0, HDT, -15.4, 10); SB.b(0.4, 0.3, 0.4, Q.navy(), 0, HDT, -15.4, 0.03);
  SB.flush(G);
  B.flush(G); BP.flush(bdP.i); BS.flush(bdS.i); RF.flush(rfF.i);
  // ---- the wreck: the forward decks fall in, the boat settles, lists to starboard and dips her bow; debris ----
  if (wreck) {
    bdP.p.rotation.x = 0.09; bdS.p.position.set(0.6, BDT - 0.08, 0); bdS.i.position.x = -0.6; bdS.p.rotation.set(0.07, 0, -0.29); rfF.p.rotation.set(0.11, 0, -0.1);
    G.position.y = QUEEN_DECK - 0.12; G.rotation.set(0.018, 0, -0.045); G.updateMatrixWorld(true);
    // the starboard stack, fallen from the breeching across the starboard bow into the river, its crown in the water
    const A = new THREE.Vector3(2.3, 2.55, 4.5), Bw = G.worldToLocal(new THREE.Vector3(12.6, 0.2, 7.6)), d = Bw.clone().sub(A), L = d.length();
    const FS = new THREE.Group(); FS.position.copy(A); FS.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); FS.rotateY(0.5); G.add(FS);
    const fb = new Bag(); stackGeo(fb, 0, 0, 0, L, STK.r); fb.flush(FS);
    // planks and broken trim on the foredeck
    const DB = new Bag(), dr = rng(31), mats = [Q.deck(), Q.cream(), Q.crimson(), Q.deck(), Q.navy(), Q.cream()];
    for (let i = 0; i < 16; i++) { const x = -2.6 + dr() * 6.4, z = 6.2 + dr() * 4.2, Lp = 1.0 + dr() * 1.8, lean = dr() < 0.35;
      DB.bc(0.2 + dr() * 0.08, 0.05, Lp, mats[i % mats.length], x, 0.05 + (lean ? 0.3 : dr() * 0.08), z, undefined, lean ? 0.35 : (dr() - 0.5) * 0.1, dr() * Math.PI, (dr() - 0.5) * 0.2, 0.01); }
    DB.flush(G);
    const RL = new THREE.Group(); RL.position.set(-0.4, 0.12, 9.2); RL.rotation.set(0, 0.5, Math.PI / 2 - 0.15, "YXZ"); G.add(RL);
    const rl = new Bag(); ornRail(rl, [0, 0], [0, 2.4], 0); rl.flush(RL);
    // floating debris round her: planks, two barrels on their sides, a crate, a cream arch board
    const FD = new Bag(), fr = rng(77);
    const fl = (x: number, z: number, Lp: number, m: THREE.Material) => FD.bc(0.24, 0.07, Lp, m, x, 0.02, z, undefined, (fr() - 0.5) * 0.1, fr() * Math.PI, (fr() - 0.5) * 0.1, 0.01);
    for (const [x, z, Lp, k] of [[9.0, 7.0, 2.2, 0], [11.5, 10.5, 1.6, 1], [8.2, 17.5, 2.6, 2], [12.8, 16.0, 1.4, 0], [6.0, 21.5, 2.0, 1], [-1.5, 22.0, 1.8, 0], [13.5, 4.5, 2.0, 3], [10.0, -2.0, 1.5, 0], [-8.8, 9.0, 1.7, 0]] as number[][])
      fl(x, z, Lp, [Q.deck(), Q.cream(), Q.crimson(), Q.navy()][k]);
    FD.flush(root);
    for (const [x, z, ry] of [[10.8, 12.2, 0.4], [7.6, 19.6, 2.0]]) { const bb = barrel2("#b07a3e"); bb.position.set(x, 0.18, z); bb.rotation.set(Math.PI / 2 - 0.15, ry, 0, "YXZ"); root.add(bb); }
    { const cr = new THREE.Group(); cr.position.set(12.0, -0.12, 8.4); cr.rotation.set(0.2, 0.7, 0.15); root.add(cr); const cb = new Bag(); cb.b(0.7, 0.7, 0.7, K.pine(), 0, -0.35, 0, 0.02); for (const y of [-0.3, 0.25]) cb.b(0.74, 0.07, 0.74, K.oak("#8a5f36"), 0, y, 0, 0.01); cb.flush(cr); }
  }
  // ---- flags: the house flag aft, a swallowtail at the jackstaff, a long pennant over the pilot house ----
  const flags: Flag[] = [];
  const addFlag = (f: Flag, x: number, y: number, z: number) => { f.mesh.position.set(x, y, z); G.add(f.mesh); flags.push(f); };
  addFlag(flag(2.7, 1.6, houseFlag), 0, HDT + 4.55, -15.45);
  addFlag(flag(1.9, 1.15, houseFlag, true), 0, 5.75, BOW - 0.78);
  addFlag(flag(3.4, 0.6, (g, w, h) => { g.fillStyle = "#b8273d"; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h / 2); g.lineTo(0, h); g.fill(); g.fillStyle = "#f2be3c"; g.beginPath(); g.moveTo(0, h * 0.36); g.lineTo(w * 0.92, h / 2); g.lineTo(0, h * 0.64); g.fill(); }), 0, TXT + 3.6, -9.0);
  { const sp = new Bag(); sp.c(0.05, 0.035, 3.7, Q.gold(), 0, TXT, -9.0, 8); sp.b(0.3, 0.2, 0.3, Q.navy(), 0, TXT, -9.0, 0.02); sp.flush(G); }
  G.traverse((ob) => { const m = ob as THREE.Mesh; if (m.isMesh) m.receiveShadow = true; });
  void r;

  // ---- the glow ----
  root.setGlow = (v: number) => {
    const g = THREE.MathUtils.clamp(v, 0, 1); HEAT.value = wreck ? 0 : g;
    if (fire.heatLight) fire.heatLight.intensity = 9 * g * g;
    fire.fireM.emissiveIntensity = 0.85 + 0.3 * g;
  };
  root.setGlow(o.glow ?? 0);
  root.update = (t: number) => {
    if (!wreck) for (const W of wheels) W.rotation.x = t * 0.9;
    for (const f of flags) { const P = f.mesh.geometry.attributes.position as THREE.BufferAttribute, b = f.base, n = P.count;
      for (let i = 0; i < n; i++) { const u = Math.max(0, b[i * 3] / f.W), x = b[i * 3], y = b[i * 3 + 1];
        if (wreck) { P.setX(i, x * 0.32); P.setY(i, y - x * 0.62 * u); P.setZ(i, 0.07 * Math.sin(x * 7.0 + 0.4 * Math.sin(t * 0.7)) * u); }   // limp: hanging down the staff in folds
        else { P.setZ(i, f.amp * Math.pow(u, 1.2) * Math.sin(x * 2.6 - t * 7.0 + y * 0.8 + f.ph) + 0.04 * u * Math.sin(t * 3.1 + x)); P.setY(i, y - 0.05 * u * u); } }
      P.needsUpdate = true; f.mesh.geometry.computeVertexNormals(); }
  };
  root.update(0);
  root.marks = QUEEN_MARK;
  if (o.ink !== false) inkOutline(root, { width: 0.02, min: 3.2, max: 7 });
  return root;
}
