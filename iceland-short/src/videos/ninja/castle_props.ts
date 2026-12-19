// THE NINJA SHORT · old-Japan dressing for the castle front, things a feudal castle had that a modern street does not:
// tall nobori war banners on poles (waving), a wooden watchtower (yagura) with a fire bell, a spear rack, sake casks
// stacked by the gate, rice-straw bales, a taiko alarm drum on a stand, a bamboo fence, a stone well with a bucket,
// paper lanterns hanging from the gate, and real 3D clouds drifting left across the sky.
import * as THREE from "three";
import { box, cyl, mesh, rng } from "../barings/real";
import * as P from "./paint";

export function castleProps(G: THREE.Group, night: boolean) {
  const r = rng(77), anims: ((t: number) => void)[] = [];
  const wood = new THREE.MeshStandardMaterial({ color: "#6a4630", roughness: 0.85 }), dark = new THREE.MeshStandardMaterial({ color: "#3c2a20", roughness: 0.9 });
  const straw = new THREE.MeshStandardMaterial({ color: "#c9a85e", roughness: 1 }), rope = new THREE.MeshStandardMaterial({ color: "#a8834a", roughness: 1 });
  const iron = new THREE.MeshStandardMaterial({ color: "#2a2a30", roughness: 0.5, metalness: 0.5 }), stone = new THREE.MeshStandardMaterial({ color: "#8d8a86", roughness: 0.95 });

  // nobori banners: a tall pole, a cross arm, a long cloth with the clan crest that ripples in the wind
  const banner = (x: number, z: number, col: string, seed: number) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); G.add(g);
    cyl(g, 0.045, 0.06, 6.2, dark, 0, 0, 0, 8); box(g, 0.9, 0.05, 0.05, dark, 0.42, 5.9, 0);
    const tex = P.paint("nobori" + seed, 128, 512, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h);
      c.fillStyle = "rgba(255,255,255,0.9)"; c.fillRect(0, 0, w, 26); for (let y = 40; y < h; y += 90) { c.beginPath(); c.arc(w / 2, y + 30, 26, 0, 7); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(w / 2, y + 30, 14, 0, 7); c.fill(); c.fillStyle = "rgba(255,255,255,0.9)"; }
      for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(0,0,0,${0.04 + Math.random() * 0.05})`; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }, seed);
    const geo = new THREE.PlaneGeometry(0.8, 3.6, 8, 24); geo.translate(0.42, 5.9 - 1.8, 0);
    const base = (geo.attributes.position.array as Float32Array).slice();
    const cloth = mesh(geo, new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.9 })); g.add(cloth);
    const ph = r() * 6;
    anims.push((t) => { const a = geo.attributes.position.array as Float32Array;
      for (let i = 0; i < a.length; i += 3) { const u = (base[i] - 0.02) / 0.8, v = (5.9 - base[i + 1]) / 3.6; a[i + 2] = base[i + 2] + 0.12 * u * Math.sin(t * 2.6 - u * 3 - v * 2 + ph) + 0.05 * Math.sin(t * 4.1 + v * 5 + ph); }
      geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); });
  };
  for (const [x, z, c, s] of [[-5.4, 3.6, "#2a3a8c", 1], [5.4, 3.6, "#8c1f24", 2], [-11, 2.6, "#8c1f24", 3], [11, 2.6, "#2a3a8c", 4], [-19, 2.2, "#2a3a8c", 5], [19, 2.2, "#8c1f24", 6]] as [number, number, string, number][]) banner(x, z, c, s);

  // the watchtower: four splayed legs, cross braces, a plank deck with a rail, a little roof, a fire bell
  { const g = new THREE.Group(); g.position.set(-14, 0, 7); G.add(g);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const leg = cyl(g, 0.09, 0.12, 7.2, wood, sx * 1.05, 0, sz * 1.05, 8); leg.rotation.set(sz * -0.05, 0, sx * 0.05); }
    for (const y of [1.6, 3.6]) for (const s of [-1, 1]) { const b = box(g, 2.6, 0.08, 0.08, wood, 0, y, s * 1.0); b.rotation.z = s * 0.5; const b2 = box(g, 0.08, 0.08, 2.6, wood, s * 1.0, y, 0); b2.rotation.x = s * 0.5; }
    box(g, 2.6, 0.12, 2.6, dark, 0, 5.6, 0); for (const s of [-1, 1]) { box(g, 2.6, 0.08, 0.08, wood, 0, 6.4, s * 1.28); box(g, 0.08, 0.08, 2.6, wood, s * 1.28, 6.4, 0); }
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cyl(g, 0.05, 0.05, 1.6, wood, sx * 1.2, 5.7, sz * 1.2, 6);
    const roof = mesh(new THREE.ConeGeometry(2.3, 0.9, 4), new THREE.MeshStandardMaterial({ color: "#3a3f4c", roughness: 0.6 })); roof.rotation.y = Math.PI / 4; roof.position.y = 7.75; g.add(roof);
    const bell = mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.4, 14), new THREE.MeshStandardMaterial({ color: "#8a6a2a", roughness: 0.35, metalness: 0.7 })); bell.position.set(0, 6.9, 0); g.add(bell);
    for (let k = 0; k < 7; k++) box(g, 0.08, 0.06, 0.5, wood, 0.6, 0.4 + k * 0.75, 1.15); }   // a ladder

  // a spear rack against the wall with five spears
  { const g = new THREE.Group(); g.position.set(6.6, 0, 1.0); G.add(g);
    for (const x of [-0.9, 0.9]) box(g, 0.1, 1.6, 0.1, wood, x, 0, 0); box(g, 2.0, 0.1, 0.14, wood, 0, 1.4, 0); box(g, 2.0, 0.1, 0.14, wood, 0, 0.3, 0);
    for (let k = 0; k < 5; k++) { const x = -0.7 + k * 0.35; const sh = cyl(g, 0.025, 0.025, 3.1, dark, x, 0.05, 0.06, 6); sh.rotation.z = 0.04;
      const tip = mesh(new THREE.ConeGeometry(0.05, 0.36, 4), iron); tip.position.set(x + 0.06, 3.32, 0.06); g.add(tip); } }

  // sake casks: straw-wrapped barrels with rope ties and a painted label, stacked in a pyramid by the gate
  const caskTex = P.paint("cask", 256, 128, (c, w, h, rr) => { c.fillStyle = "#d8c08a"; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) { c.strokeStyle = `rgba(${120 + rr() * 60},${90 + rr() * 40},40,0.5)`; const x = rr() * w; c.beginPath(); c.moveTo(x, rr() * h); c.lineTo(x + 2, rr() * h); c.stroke(); }
    c.fillStyle = "#f2ead2"; c.fillRect(w * 0.38, h * 0.22, w * 0.24, h * 0.56); c.fillStyle = "#b01e24"; c.beginPath(); c.arc(w / 2, h / 2, 14, 0, 7); c.fill();
    c.fillStyle = "#1a1418"; c.fillRect(w / 2 - 3, h * 0.28, 6, h * 0.12); }, 4);
  const caskM = new THREE.MeshStandardMaterial({ map: caskTex, roughness: 0.95 }), lid = new THREE.MeshStandardMaterial({ color: "#9a7448", roughness: 0.8 });
  const cask = (x: number, y: number, z: number, ry: number) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; G.add(g);
    const b = mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.62, 20), [caskM, lid, lid]); b.position.y = 0.31; g.add(b);
    for (const yy of [0.08, 0.54]) { const t = mesh(new THREE.TorusGeometry(0.345, 0.022, 6, 24), rope); t.rotation.x = Math.PI / 2; t.position.y = yy; g.add(t); } };
  for (const [x, y, z] of [[-3.6, 0, 1.3], [-4.3, 0, 1.4], [-5.0, 0, 1.3], [-3.95, 0.62, 1.35], [-4.65, 0.62, 1.35], [-4.3, 1.24, 1.35]]) cask(x, y, z, r() * 6);

  // rice-straw bales (tawara) in a heap on the other side
  for (const [x, y, z] of [[3.8, 0, 1.4], [4.5, 0, 1.6], [4.15, 0.42, 1.5], [4.9, 0, 1.2]]) { const g = new THREE.Group(); g.position.set(x, y + 0.24, z); g.rotation.y = 0.2 + r() * 0.3; G.add(g);
    const b = mesh(new THREE.CapsuleGeometry(0.24, 0.42, 6, 14), straw); b.rotation.z = Math.PI / 2; g.add(b);
    for (const xx of [-0.22, 0, 0.22]) { const t = mesh(new THREE.TorusGeometry(0.245, 0.02, 6, 18), rope); t.rotation.y = Math.PI / 2; t.position.x = xx; g.add(t); } }

  // the taiko alarm drum on a wooden stand, beaters resting on top
  { const g = new THREE.Group(); g.position.set(8.6, 0, 3.2); g.rotation.y = -0.5; G.add(g);
    for (const x of [-0.5, 0.5]) box(g, 0.1, 1.2, 0.5, wood, x, 0, 0);
    const d = mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.7, 28), [new THREE.MeshStandardMaterial({ color: "#7a2a1e", roughness: 0.5 }), new THREE.MeshStandardMaterial({ color: "#e6d8b8", roughness: 0.9 }), new THREE.MeshStandardMaterial({ color: "#e6d8b8", roughness: 0.9 })]);
    d.rotation.z = Math.PI / 2; d.position.y = 1.25; g.add(d);
    for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2; for (const s of [-1, 1]) { const st = mesh(new THREE.SphereGeometry(0.025, 6, 5), iron); st.position.set(s * 0.33, 1.25 + Math.sin(a) * 0.56, Math.cos(a) * 0.56); g.add(st); } }
    for (const s of [-1, 1]) { const b = cyl(g, 0.025, 0.03, 0.5, wood, s * 0.15, 1.82, 0, 6); b.rotation.z = Math.PI / 2 + s * 0.2; } }

  // a bamboo fence along the path on both sides
  const bamboo = new THREE.MeshStandardMaterial({ color: "#a89a52", roughness: 0.6 });
  for (const s of [-1, 1]) for (let z = 5; z < 22; z += 0.14) { if (Math.abs(z - 13) < 0.7) continue; const h = 1.0 + 0.04 * Math.sin(z * 9);
    cyl(G, 0.05, 0.05, h, bamboo, s * 6.0, 0, z, 6, false); }
  for (const s of [-1, 1]) for (const y of [0.35, 0.8]) { const rail = cyl(G, 0.035, 0.035, 17, dark, s * 6.06, y, 13.5, 6); rail.rotation.x = Math.PI / 2; rail.position.set(s * 6.06, y, 13.5); }

  // a stone well with a roof frame, a rope and a bucket
  { const g = new THREE.Group(); g.position.set(10.5, 0, 9); G.add(g);
    const ring = mesh(new THREE.CylinderGeometry(0.7, 0.75, 0.8, 8, 1, true), stone); ring.position.y = 0.4; g.add(ring); box(g, 1.3, 0.04, 1.3, "#141824", 0, 0.62, 0);
    for (const s of [-1, 1]) box(g, 0.1, 2.0, 0.1, wood, s * 0.75, 0, 0); box(g, 1.7, 0.1, 0.1, wood, 0, 2.0, 0);
    const rf = mesh(new THREE.ConeGeometry(1.25, 0.5, 4), new THREE.MeshStandardMaterial({ color: "#5a3e2a", roughness: 0.9 })); rf.rotation.y = Math.PI / 4; rf.scale.z = 0.6; rf.position.y = 2.35; g.add(rf);
    cyl(g, 0.01, 0.01, 1.2, rope, 0, 0.85, 0, 4); const bk = cyl(g, 0.15, 0.12, 0.24, wood, 0.95, 0, 0.3, 12); bk.rotation.z = 0.1; }

  // paper lanterns (chochin) hanging from the gate lintel, glowing at night, swinging a little
  const lanterns: THREE.Group[] = [];
  const lpaper = new THREE.MeshStandardMaterial({ map: P.paint("chochin", 128, 128, (c, w, h) => { c.fillStyle = "#e9392a"; c.fillRect(0, 0, w, h); c.strokeStyle = "rgba(0,0,0,0.25)"; c.lineWidth = 2; for (let y = 6; y < h; y += 11) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } c.fillStyle = "#1a1418"; c.font = "bold 50px serif"; c.textAlign = "center"; c.fillText("御", w / 2, h * 0.66); }, 9),
    emissive: new THREE.Color("#ff6a30"), emissiveIntensity: night ? 1.2 : 0.15, roughness: 0.8 });
  for (const x of [-1.5, 1.5]) { const g = new THREE.Group(); g.position.set(x, 4.1, 0.75); G.add(g);
    cyl(g, 0.008, 0.008, 0.3, iron, 0, -0.3, 0, 4); const l = mesh(new THREE.SphereGeometry(0.28, 20, 14), lpaper); l.scale.y = 1.35; l.position.y = -0.7; l.userData.noPaint = true; g.add(l);
    for (const y of [-0.33, -1.07]) cyl(g, 0.16, 0.16, 0.06, dark, 0, y, 0, 14);
    if (night) { const L = new THREE.PointLight("#ff8a4a", 2.2, 3.5, 1.6); L.position.y = -0.7; g.add(L); }
    lanterns.push(g); }
  anims.push((t) => lanterns.forEach((g, i) => (g.rotation.z = 0.05 * Math.sin(t * 1.3 + i * 1.7))));

  // painted clouds drifting left across the sky: soft cumulus with sunlit tops and lilac-grey bellies (by day), or
  // thin moonlit bands with bright silver edges (by night). Each is a flat card always facing the camera.
  const ctex = (k: number) => P.paint("cumulus" + k + (night ? "n" : "d"), 512, 256, (g, w, h, rr) => {
    const puffs: [number, number, number][] = []; const n = 22 + Math.floor(rr() * 10);
    for (let i = 0; i < n; i++) { const u = i / (n - 1), x = w * (0.12 + 0.76 * u), rad = h * (0.06 + 0.17 * Math.sin(Math.PI * u) * (0.4 + rr() * 0.8)); puffs.push([x + (rr() - 0.5) * 40, h * 0.72 - rad * (0.3 + rr() * 0.9), rad]); }
    for (let i = 0; i < 4; i++) { const u = 0.3 + rr() * 0.4; puffs.push([w * u, h * 0.5 - rr() * h * 0.12, h * (0.1 + rr() * 0.09)]); }
    g.filter = night ? "blur(6px)" : "blur(4px)";
    for (const [x, y, rad] of puffs) { const gr = g.createRadialGradient(x - rad * 0.3, y - rad * 0.4, rad * 0.1, x, y, rad);
      if (night) { gr.addColorStop(0, "rgba(224,242,255,0.95)"); gr.addColorStop(0.6, "rgba(120,172,224,0.9)"); gr.addColorStop(1, "rgba(66,116,178,0.85)"); }
      else { gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.55, "rgba(246,248,255,1)"); gr.addColorStop(1, "rgba(196,204,230,1)"); }
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill(); }
    g.filter = "blur(6px)"; g.globalCompositeOperation = "destination-out"; g.fillStyle = "rgba(0,0,0,1)"; g.fillRect(0, h * 0.74, w, h);   // a flat bottom
    g.globalCompositeOperation = "source-atop"; const sh = g.createLinearGradient(0, h * 0.35, 0, h * 0.74);
    sh.addColorStop(0, "rgba(0,0,0,0)"); sh.addColorStop(1, night ? "rgba(16,56,104,0.5)" : "rgba(140,150,190,0.4)"); g.fillStyle = sh; g.fillRect(0, 0, w, h);   // shaded belly
  }, 60 + k);
  const clouds: THREE.Sprite[] = [], cr = rng(5);
  // (the painted clouds are retired: the sky photo in castle.ts carries real ones)
  for (let i = 0; i < 0; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: ctex(i % 4), fog: false, toneMapped: false, depthWrite: false, transparent: true, opacity: night ? 0.75 : 1 }));
    const wd = 70 + cr() * 90; sp.scale.set(wd, wd / 2, 1); sp.position.set(-260 + cr() * 520, 45 + cr() * 70, -250 - cr() * 110); sp.userData.x0 = sp.position.x; sp.renderOrder = -1; G.add(sp); clouds.push(sp); }
  anims.push((t) => clouds.forEach((c) => { const x = c.userData.x0 - t * 2.2; c.position.x = ((x + 300) % 600 + 600) % 600 - 300; }));

  return (t: number) => anims.forEach((f) => f(t));
}
