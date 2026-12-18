// THE NINJA SHORT · outside the shogun's castle: a long white wall on a sloped stone base with a tiled cap, the roofed
// gate with heavy studded doors, the keep behind, pines, stone lanterns, a painted sky (night with a big moon, or day).
// World metres, y up; the wall runs along x at z = 0 and faces +z (the camera's side).  castle({night}) -> { G, animate, ROOF }
import * as THREE from "three";
import { box, cyl, mesh, rng, T, pbrTex } from "../barings/real";
import { paintedWood } from "../steamboat/kit/painted_wood";
import * as P from "./paint";
import { castleProps } from "./castle_props";

export const WALL_H = 4.4, CAP_Y = WALL_H + 0.55, ROOF: [number, number, number] = [0, 7.75, -0.6];   // ROOF: the gatehouse ridge (where the ninjas sit)

export function castle(o: { night?: boolean; moon?: [number, number] } = {}) {
  const night = !!o.night, G = new THREE.Group(), r = rng(11);
  const plaster = pbrTex(T.plaster("#efe9dc"), 6, 1, { rough: 0.9 }), stone = pbrTex(T.stone(), 5, 1, { tint: "#a8a29a", rough: 0.95 });
  const tileT = P.paint("rooftile", 512, 256, (g, w, h) => { g.fillStyle = "#3a3f4c"; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 32) { const gr = g.createLinearGradient(x, 0, x + 32, 0); gr.addColorStop(0, "rgba(0,0,0,0.45)"); gr.addColorStop(0.5, "rgba(190,200,225,0.3)"); gr.addColorStop(1, "rgba(0,0,0,0.45)"); g.fillStyle = gr; g.fillRect(x, 0, 32, h); }
    g.fillStyle = "rgba(0,0,0,0.35)"; for (let y = 0; y < h; y += 42) g.fillRect(0, y, w, 4); });
  const tile = (sx: number, sy: number) => { const t = tileT.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(sx, sy); t.needsUpdate = true; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.55, metalness: 0.15 }); };
  const wood = paintedWood({ base: "#4a3226", width: 0.22, metres: 2, vertical: true, grain: 1.4, variation: 0.1, seed: 3, rough: 0.75 });
  const IRON = new THREE.MeshStandardMaterial({ color: "#23242c", roughness: 0.5, metalness: 0.5 }), GOLD = new THREE.MeshStandardMaterial({ color: "#e8b64c", roughness: 0.35, metalness: 0.5 });
  // ground: a flagstone path to the gate, grass either side, a gravel court behind the wall
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(160, 120), new THREE.MeshStandardMaterial({ map: (() => { const t = P.paint("grass", 512, 512, (g, w, h, rr) => { g.fillStyle = "#4f7a3a"; g.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { g.strokeStyle = ["#3d6a2e", "#679a44", "#587f36", "#2f5626"][i % 4]; const x = rr() * w, y = rr() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rr() * 4 - 2, y - 5 - rr() * 6); g.stroke(); } }, 5); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(40, 30); return t; })(), roughness: 1 }));
  gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; G.add(gr);
  const path = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 40), pbrTex(T.slabs(), 2, 18, { tint: "#b8b2a6", rough: 0.9 })); path.rotation.x = -Math.PI / 2; path.position.set(0, 0.015, 19); path.receiveShadow = true; G.add(path);
  // the wall, in two runs either side of the gate: sloped stone base, white plaster, a dark timber band, a tiled cap
  const GW = 2.3;   // half width of the gate opening
  for (const s of [-1, 1]) { const x0 = s * GW, x1 = s * 46, len = Math.abs(x1 - x0), mx = (x0 + x1) / 2;
    const base = mesh(new THREE.CylinderGeometry(0.75, 1.35, 1.5, 4, 1), stone); base.rotation.y = Math.PI / 4; base.scale.set(len / (1.35 * Math.SQRT2), 1, 1); base.position.set(mx, 0.75, 0); G.add(base);
    box(G, len, WALL_H - 1.5, 0.8, plaster, mx, 1.5, 0); box(G, len, 0.22, 0.86, wood, mx, WALL_H - 0.7, 0);
    for (let x = Math.min(x0, x1) + 1.5; x < Math.max(x0, x1); x += 3.2) box(G, 0.5, 0.26, 0.9, "#1c1a22", x, 3.1, 0.0);   // arrow slits
    for (const k of [-1, 1]) { const cap = box(G, len, 0.12, 1.1, tile(len / 1.2, 1), mx, WALL_H + 0.18, k * 0.42); cap.rotation.x = k * 0.5; }
    cyl(G, 0.13, 0.13, len, tile(1, 1), mx, 0, 0, 10).rotation.z = Math.PI / 2; G.children[G.children.length - 1].position.set(mx, WALL_H + 0.5, 0); }
  // the gate: two great posts, a lintel, doors with iron bands and studs, a gatehouse with a hipped tile roof
  for (const s of [-1, 1]) { box(G, 0.6, 5.2, 0.9, wood, s * (GW + 0.3), 0, 0.1); cyl(G, 0.36, 0.42, 0.3, stone, s * (GW + 0.3), 0, 0.1, 4).rotation.y = Math.PI / 4;
    const door = new THREE.Group(); door.position.set(s * GW * 0.5, 0, 0.12); G.add(door); box(door, GW + 0.08, 4.1, 0.16, wood, 0, 0, 0); box(door, 0.12, 4.1, 0.06, IRON, -s * GW / 2, 0, 0.1);
    for (const y of [0.5, 2.0, 3.5]) { box(door, GW - 0.04, 0.16, 0.2, IRON, 0, y, 0); for (let k = 0; k < 5; k++) { const st = mesh(new THREE.SphereGeometry(0.06, 10, 8), IRON); st.position.set(-GW / 2 + 0.3 + k * 0.42, y + 0.08, 0.11); door.add(st); } }
    const ring = mesh(new THREE.TorusGeometry(0.13, 0.025, 8, 18), GOLD); ring.position.set(-s * (GW / 2 - 0.3), 1.9, 0.14); door.add(ring); }
  box(G, 2 * GW + 1.8, 0.6, 1.0, wood, 0, 4.1, 0.1); box(G, 2 * GW + 2.6, 1.7, 2.6, plaster, 0, 4.7, -0.6);
  for (const x of [-1.2, 0, 1.2]) { box(G, 0.86, 0.66, 0.08, wood, x, 5.22, 0.7); box(G, 0.7, 0.5, 0.1, "#1c1a22", x, 5.3, 0.72); for (let k = -2; k <= 2; k++) box(G, 0.05, 0.5, 0.12, wood, x + k * 0.13, 5.3, 0.74); }
  box(G, 2 * GW + 2.7, 0.2, 2.7, wood, 0, 6.4, -0.6);
  const roofG = new THREE.CylinderGeometry(0.6, 4.6, 1.3, 4, 1); const roof = mesh(roofG, tile(6, 2)); roof.rotation.y = Math.PI / 4; roof.scale.set(1.25, 1, 0.62); roof.position.set(0, 7.2, -0.6); G.add(roof);
  cyl(G, 0.12, 0.12, 1.3, tile(1, 1), 0, 0, 0, 10).rotation.z = Math.PI / 2; G.children[G.children.length - 1].position.set(0, 7.88, -0.6);
  for (const s of [-1, 1]) { const fish = mesh(new THREE.ConeGeometry(0.12, 0.42, 8), GOLD); fish.position.set(s * 0.62, 8.08, -0.6); fish.rotation.z = -s * 0.5; G.add(fish); }
  // the keep behind the wall: three white storeys, each with a flared tile roof, lit windows at night
  { const K = new THREE.Group(); K.position.set(8, 0, -26); G.add(K); const base = mesh(new THREE.CylinderGeometry(7.6, 9.6, 5, 4, 1), stone); base.rotation.y = Math.PI / 4; base.position.y = 2.5; K.add(base);
    const win = new THREE.MeshStandardMaterial({ color: night ? "#ffcf80" : "#2a2630", emissive: night ? "#ffb050" : "#000000", emissiveIntensity: night ? 1.6 : 0 });
    let y = 5; for (const [w, h] of [[10, 3.4], [7.6, 3.0], [5.2, 2.8]] as [number, number][]) { box(K, w, h, w * 0.8, plaster, 0, y, 0); box(K, w + 0.1, 0.3, w * 0.8 + 0.1, wood, 0, y + h * 0.35, 0);
      for (let k = -1; k <= 1; k++) box(K, 0.7, 1.0, 0.1, win, k * w * 0.28, y + h * 0.4, w * 0.4 + 0.02, 0, false);
      const rf = mesh(new THREE.CylinderGeometry(w * 0.5, w * 0.95, 1.3, 4, 1), tile(8, 2)); rf.rotation.y = Math.PI / 4; rf.scale.z = 0.8; rf.position.y = y + h + 0.6; K.add(rf); y += h + 1.1; }
    for (const s of [-1, 1]) { const fish = mesh(new THREE.ConeGeometry(0.3, 1.0, 8), GOLD); fish.position.set(s * 1.4, y + 0.7, 0); fish.rotation.z = -s * 0.5; K.add(fish); } }
  // pines: a leaning trunk and flat layered clouds of needles
  const bark = new THREE.MeshStandardMaterial({ color: "#5a3a2a", roughness: 1 }), leaf = new THREE.MeshStandardMaterial({ color: night ? "#2f5a4a" : "#3f7a44", roughness: 1 });
  const pine = (x: number, z: number, h: number) => { const g = new THREE.Group(); g.position.set(x, 0, z); G.add(g); const tr = cyl(g, 0.12, 0.26, h, bark, 0, 0, 0, 8); tr.rotation.z = (r() - 0.5) * 0.3;
    for (let k = 0; k < 5; k++) { const c = mesh(new THREE.SphereGeometry(1, 14, 10), leaf); const a = r() * 6.3, rad = k < 4 ? 0.7 + r() * 0.9 : 0; c.scale.set(1.3 + r() * 0.8, 0.34, 1.0 + r() * 0.6); c.position.set(Math.cos(a) * rad, h * (0.62 + 0.1 * k) + r() * 0.3, Math.sin(a) * rad); g.add(c); } };
  for (const [x, z, h] of [[-7.5, 4, 6.4], [9, 6, 7], [-15, -6, 8], [17, -5, 7.5], [-24, 3, 7], [27, 4, 6.6], [-4.6, -7, 7.6], [3.5, -9, 6.8]] as number[][]) pine(x, z, h);
  // stone lanterns down the path, each a real warm light at night
  const lamps: THREE.PointLight[] = [];
  for (const [x, z] of [[-3.2, 3.2], [3.2, 3.2], [-3.2, 10], [3.2, 10]]) { const g = new THREE.Group(); g.position.set(x, 0, z); G.add(g);
    cyl(g, 0.3, 0.36, 0.2, stone, 0, 0, 0, 6); cyl(g, 0.12, 0.14, 1.0, stone, 0, 0.2, 0, 8); cyl(g, 0.3, 0.2, 0.12, stone, 0, 1.2, 0, 6);
    const fire = cyl(g, 0.2, 0.2, 0.34, new THREE.MeshStandardMaterial({ color: "#ffe2a8", emissive: "#ffa040", emissiveIntensity: night ? 2.4 : 0.3 }), 0, 1.32, 0, 6, false); fire.userData.noPaint = true;
    const top = mesh(new THREE.ConeGeometry(0.42, 0.3, 6), stone); top.position.y = 1.81; g.add(top);
    if (night) { const L = new THREE.PointLight("#ffa856", 9, 9, 1.6); L.position.y = 1.5; g.add(L); lamps.push(L); } }
  // the sky: a painted dome; at night stars and a big moon with a halo
  const sky = P.paint(night ? "skyN" : "skyD", 1024, 512, (g, w, h, rr) => { const gr = g.createLinearGradient(0, 0, 0, h);
    if (night) { gr.addColorStop(0, "#0d1140"); gr.addColorStop(0.55, "#2a3a94"); gr.addColorStop(1, "#6a6ac8"); } else { gr.addColorStop(0, "#2f7fe0"); gr.addColorStop(0.6, "#8cc4f6"); gr.addColorStop(1, "#e6f0fa"); }
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    if (night) { g.fillStyle = "#fff"; for (let i = 0; i < 500; i++) { g.globalAlpha = 0.3 + rr() * 0.7; const s = rr() < 0.08 ? 3 : 1.5; g.fillRect(rr() * w, rr() * h * 0.8, s, s); } g.globalAlpha = 1; }
  }, 3);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.MeshBasicMaterial({ map: sky, side: THREE.BackSide, fog: false, toneMapped: false })); dome.userData.noPaint = true; G.add(dome);
  let moon: THREE.Group | null = null;
  if (night) { moon = new THREE.Group(); const mt = P.paint("moon", 256, 256, (g, w, h) => { const mg = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); mg.addColorStop(0, "rgba(255,252,228,1)"); mg.addColorStop(0.36, "rgba(255,248,210,1)"); mg.addColorStop(0.42, "rgba(190,205,255,0.5)"); mg.addColorStop(1, "rgba(150,170,255,0)"); g.fillStyle = mg; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(190,190,170,0.35)"; for (const [x, y, q] of [[110, 110, 12], [140, 128, 8], [122, 146, 6]]) { g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); } });
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: mt, fog: false, toneMapped: false, depthWrite: false })); sp.scale.setScalar(120); moon.add(sp); const [mx, my] = o.moon ?? [-40, 150]; moon.position.set(mx, my, -340); G.add(moon); }
  const props = castleProps(G, night);
  return { G, lamps, moon, animate: (t: number) => { props(t); lamps.forEach((L, i) => (L.intensity = 9 * (1 + 0.1 * Math.sin(t * 9 + i * 2) + 0.05 * Math.sin(t * 23 + i)))); } };
}
