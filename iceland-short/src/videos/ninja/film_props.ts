// THE NINJA SHORT · two story props for the film.
// teacup(): a celadon yunomi of green tea on the stone that tips over at time t0 (rolls about its rim, a little bounce,
// a rock to rest) and spills a growing pool of tea.  clockScroll(): the painted hanging scroll of the body clock, the
// night curve sinking lowest between two and five; the little guard card slides down it (positions from SCROLL_CURVE).
import * as THREE from "three";
import * as P from "./paint";

export function teacup(p: THREE.Object3D, x: number, y: number, z: number, t0: number, dir = 1, hy = 0, hx = 0) {
  // hy > 0: the cup slips from a hand at height hy (x offset hx), falls, lands at t0 (tea splashes) and then tips
  const G = new THREE.Group(); G.position.set(x, y, z); p.add(G);
  const piv = new THREE.Group(); piv.position.x = dir * 0.036; G.add(piv);   // the rim edge it tips over
  const cup = new THREE.Group(); cup.position.x = -dir * 0.036; piv.add(cup);
  const glaze = new THREE.MeshPhysicalMaterial({ color: "#a8c4a0", roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.1,
    map: P.paint("celadon", 256, 128, (g, w, h, rr) => { g.fillStyle = "#b4ccaa"; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${rr() < 0.5 ? "90,120,96" : "220,236,214"},${rr() * 0.12})`; g.fillRect(rr() * w, rr() * h, 2, 2); }
      g.strokeStyle = "rgba(60,80,70,0.25)"; g.lineWidth = 1; for (let i = 0; i < 40; i++) { const yy = rr() * h; g.beginPath(); g.moveTo(rr() * w, yy); g.lineTo(rr() * w, yy + (rr() - 0.5) * 20); g.stroke(); }   // crackle
      const gr = g.createLinearGradient(0, h * 0.8, 0, h); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(150,110,70,0.9)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, 4) });
  const pts = [[0.0, 0], [0.026, 0], [0.027, 0.006], [0.024, 0.008], [0.03, 0.012], [0.036, 0.05], [0.038, 0.078], [0.036, 0.08], [0.033, 0.078], [0.031, 0.05], [0.026, 0.014], [0, 0.012]].map(([a, b]) => new THREE.Vector2(a, b));
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), glaze); body.castShadow = true; body.receiveShadow = true; cup.add(body);
  const tea = new THREE.Mesh(new THREE.CircleGeometry(0.031, 32), new THREE.MeshStandardMaterial({ color: "#6a8a2a", roughness: 0.15 })); tea.rotation.x = -Math.PI / 2; tea.position.y = 0.064; cup.add(tea);
  // the spill: an uneven puddle that runs out of the cup's mouth (a blob with a tongue along the tip direction and a
  // thin rivulet that finds the joint in the paving), glossy, with a darker rim where the tea is deeper
  const blob = P.paint("teapool", 256, 256, (g, w, h, rr) => {
    g.clearRect(0, 0, w, h); const cx = w * 0.22, cy = h * 0.5;
    const lobe = (x: number, y: number, r: number) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.82, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    lobe(cx, cy, 34); for (let i = 0; i < 9; i++) lobe(cx + 18 + i * 13, cy + Math.sin(i * 1.7) * 14, 30 - i * 1.6);   // the main tongue
    lobe(cx + 40, cy - 34, 18); lobe(cx + 70, cy + 32, 16);
    g.strokeStyle = "rgba(255,255,255,1)"; g.lineWidth = 7; g.lineCap = "round"; g.beginPath(); g.moveTo(cx + 140, cy + 6); g.bezierCurveTo(cx + 170, cy + 10, cx + 185, cy + 40, cx + 215, cy + 44); g.stroke();   // rivulet
  }, 7);
  const tint = P.paint("teacol", 256, 256, (g, w, h) => { g.fillStyle = "#8a9a34"; g.fillRect(0, 0, w, h); const gr = g.createRadialGradient(w * 0.22, h * 0.5, 0, w * 0.22, h * 0.5, w * 0.8); gr.addColorStop(0, "rgba(70,90,20,0.9)"); gr.addColorStop(1, "rgba(150,170,70,0.2)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, 8);
  const poolGeo = new THREE.PlaneGeometry(0.75, 0.75); poolGeo.translate(0.375 - 0.75 * 0.22, 0, 0);   // grows out from the cup's mouth
  const pool = new THREE.Mesh(poolGeo, new THREE.MeshPhysicalMaterial({ map: tint, alphaMap: blob, transparent: true, opacity: 0.9, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02, depthWrite: false }));
  pool.rotation.x = -Math.PI / 2; pool.rotation.z = dir > 0 ? 0 : Math.PI; pool.position.set(dir * 0.07, 0.004, 0.0); pool.scale.set(0.001, 0.001, 1); G.add(pool);
  // steam: a few soft wisps rising off the hot tea and fading
  const wispT = P.paint("wisp", 64, 64, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, "rgba(255,255,255,0.55)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, 9);
  const wisps = [0, 1, 2, 3, 4].map((i) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: wispT, transparent: true, depthWrite: false, opacity: 0 })); m.scale.set(0.06, 0.09, 1); G.add(m); return m; });
  const fallT = hy > 0 ? Math.sqrt((2 * hy) / 9.8) : 0;
  const drops: { m: THREE.Mesh; v: THREE.Vector3 }[] = [];
  const dm = new THREE.MeshPhysicalMaterial({ color: "#8aa83a", roughness: 0.05, clearcoat: 1 });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.3 * Math.sin(i * 7), sp = 0.5 + 0.5 * ((i * 37) % 10) / 10;
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.006 + 0.004 * (i % 3), 8, 6), dm); m.visible = false; G.add(m);
    drops.push({ m, v: new THREE.Vector3(Math.cos(a) * sp * 0.9, 1.1 + 0.9 * ((i * 53) % 10) / 10, Math.sin(a) * sp * 0.9) }); }
  return (t: number) => { const u = t - t0;
    if (hy > 0) { const fu = t - (t0 - fallT); G.visible = fu >= 0;
      const q = Math.min(1, Math.max(0, fu / fallT)); G.position.y = y + hy * (1 - q * q); G.position.x = x + hx * (1 - q);
      cup.rotation.z = u < 0 ? -dir * 0.45 * Math.sin(Math.PI * q) : 0;   // it wobbles as it falls
      for (const d of drops) { const w = u; d.m.visible = w > 0 && w < 0.42;
        if (d.m.visible) d.m.position.set(dir * 0.04 + d.v.x * w, 0.07 + d.v.y * w - 4.9 * w * w, d.v.z * w); }
      if (u < 0) return; }
    let a = 0;
    if (u > 0) { const q = Math.min(1, u / 0.22); a = q * q * (Math.PI / 2 - 0.12); if (u > 0.22) a = Math.PI / 2 - 0.12 + 0.05 * Math.sin(Math.min(1, (u - 0.22) / 0.3) * Math.PI) * Math.exp(-(u - 0.22) * 4); }
    piv.rotation.z = -dir * a; tea.visible = u < 0.15;
    const roll = u > 0.3 ? Math.min(0.06, (u - 0.3) * 0.12) : 0; G.position.x = x + dir * roll;
    const k = u > 0.1 ? Math.min(1, (u - 0.1) / 0.9) : 0; const s = 0.001 + Math.pow(k, 0.55); pool.scale.set(s, 0.35 + 0.65 * s, 1);   // gushes out fast, then creeps
    wisps.forEach((m, i) => { const w = ((u - 0.25 - i * 0.18) % 0.9 + 0.9) % 0.9; const on = u > 0.25 + i * 0.18;
      m.material.opacity = on ? 0.5 * Math.sin(Math.PI * w / 0.9) : 0; m.position.set(dir * (0.08 + i * 0.035), 0.02 + w * 0.22, (i % 2 ? 0.02 : -0.02) + 0.03 * Math.sin(u * 3 + i)); m.scale.set(0.05 + w * 0.08, 0.08 + w * 0.1, 1); }); };
}

/** a garden rock: a lumpy grey stone, flattish top at about h, castShadow (a guard sits on it) */
export function gardenRock(p: THREE.Object3D, x: number, z: number, r = 0.38, h = 0.42) {
  const geo = new THREE.IcosahedronGeometry(1, 3); const pos = geo.attributes.position; const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i);
    const n = 1 + 0.12 * Math.sin(v.x * 5.1 + v.z * 3.3) + 0.08 * Math.sin(v.y * 7.7 + v.x * 2.1) + 0.05 * Math.sin(v.z * 11.3);
    v.multiplyScalar(n); if (v.y > 0.42) v.y = 0.42 + (v.y - 0.42) * 0.15; if (v.y < -0.2) v.y = -0.2; pos.setXYZ(i, v.x, v.y, v.z); }
  geo.computeVertexNormals();
  const tex = P.paint("rockskin", 256, 256, (g, w, hh, rr) => { g.fillStyle = "#9a9288"; g.fillRect(0, 0, w, hh);
    for (let i = 0; i < 2400; i++) { g.fillStyle = `rgba(${rr() < 0.5 ? "40,44,52" : "210,214,220"},${rr() * 0.18})`; g.fillRect(rr() * w, rr() * hh, 3, 3); }
    g.fillStyle = "rgba(80,120,50,0.55)"; for (let i = 0; i < 70; i++) { g.beginPath(); g.arc(rr() * w, hh * (0.6 + rr() * 0.4), 4 + rr() * 10, 0, 7); g.fill(); } }, 4);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: "#c8bcae", map: tex, roughness: 0.95 }));
  m.scale.set(r * 1.25, h / 0.45, r * 0.9); m.rotation.y = 0.6; m.position.set(x, 0, z); m.castShadow = true; m.receiveShadow = true; p.add(m); return m;
}

/** a pale moth that flutters in, lands on (x, y, z) - a guard's nose - at t0 + 0.6, takes off at t0 + 0.7, loops out of
 *  frame and brushes past the nose again at t0 + 1.85 before leaving. Wings flap at ~14 Hz; a soft glow keeps it visible at night. */
export function moth(p: THREE.Object3D, x: number, y: number, z: number, t0: number) {
  const G = new THREE.Group(); G.scale.setScalar(1.9); p.add(G);
  const mat = new THREE.MeshStandardMaterial({ color: "#fff4dc", emissive: "#e8d8a8", emissiveIntensity: 0.8, side: THREE.DoubleSide, roughness: 0.8,
    map: P.paint("mothwing", 128, 128, (g, w, h) => { g.fillStyle = "#f2e6c8"; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(120,96,70,0.5)";
      g.beginPath(); g.arc(w * 0.55, h * 0.45, 12, 0, 7); g.fill(); g.strokeStyle = "rgba(90,70,50,0.6)"; g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, i * h / 3); g.stroke(); } }, 4) });
  const wing = new THREE.Shape(); wing.moveTo(0, 0); wing.quadraticCurveTo(0.05, 0.045, 0.075, 0.02); wing.quadraticCurveTo(0.06, -0.03, 0, -0.012);
  const wg = new THREE.ShapeGeometry(wing); const L = new THREE.Mesh(wg, mat), R = new THREE.Mesh(wg, mat); R.scale.x = -1;
  const pl = new THREE.Group(), pr = new THREE.Group(); pl.add(L); pr.add(R); G.add(pl, pr);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.03, 4, 8), new THREE.MeshStandardMaterial({ color: "#6a5440" })); G.add(body);
  const K: [number, number, number, number][] = [[-0.1, 0.7, 0.3, 0.25], [0.6, 0, 0, 0.05], [0.7, 0, 0, 0.05], [1.0, -0.55, 0.3, 0.25], [1.4, -1.1, 0.7, 0.35],
    [1.6, 0.9, 0.25, 0.3], [1.85, 0.06, 0.03, 0.06], [2.2, -0.8, 0.6, 0.4], [2.5, -1.4, 0.9, 0.5]];
  return (t: number) => { const u = t - t0; G.visible = u > -0.1 && u < 2.5;
    if (!G.visible) return;
    let i = 0; while (i < K.length - 2 && K[i + 1][0] < u) i++;
    const a = K[i], b = K[i + 1], q = Math.max(0, Math.min(1, (u - a[0]) / (b[0] - a[0]))), e = q * q * (3 - 2 * q);
    const wob = u > 0.6 && u < 0.7 ? 0 : 1;
    G.position.set(x + a[1] + (b[1] - a[1]) * e + wob * 0.02 * Math.sin(u * 23), y + a[2] + (b[2] - a[2]) * e + wob * 0.025 * Math.sin(u * 17 + 1), z + a[3] + (b[3] - a[3]) * e);
    const fl = wob ? 0.9 * Math.sin(u * 88) : 0.25; pl.rotation.y = fl; pr.rotation.y = -fl; G.rotation.z = 0.3 * Math.sin(u * 5); };
}

// the curve: hours from 10 pm (left) to noon (right); alertness lowest at 3:30 am
export const SCROLL = { x: 0, y: 1.5, z: -7.2, w: 1.3, h: 2.1 };
export const alert = (hr: number) => 0.5 - 0.45 * Math.cos((2 * Math.PI * (hr - 3.5)) / 24);
/** a point on the painted curve in world metres, hr in [-2, 12] */
export function curvePt(hr: number): [number, number] { const u = (hr + 2) / 14; return [SCROLL.x - 0.48 + 0.96 * u, SCROLL.y - 0.62 + 1.12 * alert(hr)]; }

export function clockScroll(p: THREE.Object3D) {
  const { x, y, z, w, h } = SCROLL, PX = 512, PY = Math.round((512 * h) / w);
  const map = P.paint("clockscroll", PX, PY, (g, W, H, rr) => {
    // aged paper with a silk mount (blue-grey brocade bands top and bottom)
    g.fillStyle = "#e9dcc0"; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${rr() < 0.5 ? "120,90,50" : "255,250,235"},${rr() * 0.06})`; g.fillRect(rr() * W, rr() * H, 1 + rr() * 3, 1 + rr() * 3); }
    for (const [y0, hh] of [[0, 0.12], [0.88, 0.12]]) { g.fillStyle = "#3a4a6a"; g.fillRect(0, y0 * H, W, hh * H); g.fillStyle = "rgba(220,190,110,0.5)";
      for (let i = 0; i < 60; i++) { const cx = rr() * W, cy = (y0 + rr() * hh) * H; g.beginPath(); g.arc(cx, cy, 2 + rr() * 3, 0, 7); g.fill(); } }
    g.fillStyle = "#c9a85a"; g.fillRect(0, 0.12 * H, W, 4); g.fillRect(0, 0.88 * H - 4, W, 4);
    // world (m) -> canvas
    const X = (wx: number) => ((wx - (x - w / 2)) / w) * W, Y = (wy: number) => ((y + h / 2 - wy) / h) * H;
    // night wash: deep blue from 10 pm to 6 am fading into dawn, the low hours (2-5) a darker band
    const [n0] = curvePt(-2), [n1] = curvePt(6), [n2] = curvePt(12), [b0] = curvePt(2), [b1] = curvePt(5);
    const top = Y(y + 0.62), bot = Y(y - 0.66);
    const sky = g.createLinearGradient(X(n0), 0, X(n2), 0); sky.addColorStop(0, "rgba(40,60,120,0.55)"); sky.addColorStop((n1 - n0) / (n2 - n0) - 0.08, "rgba(40,60,120,0.45)"); sky.addColorStop((n1 - n0) / (n2 - n0) + 0.06, "rgba(240,180,90,0.35)"); sky.addColorStop(1, "rgba(250,220,140,0.2)");
    g.fillStyle = sky; g.fillRect(X(n0), top, X(n2) - X(n0), bot - top);
    g.fillStyle = "rgba(20,24,60,0.35)"; g.fillRect(X(b0), top, X(b1) - X(b0), bot - top);
    // moon and sun painted in the corners of the picture
    g.fillStyle = "#f4efd8"; g.beginPath(); g.arc(X(n0) + 30, top + 30, 16, 0, 7); g.fill(); g.fillStyle = "rgba(40,60,120,0.9)"; g.beginPath(); g.arc(X(n0) + 38, top + 25, 14, 0, 7); g.fill();
    g.fillStyle = "#e0602a"; g.beginPath(); g.arc(X(n2) - 30, top + 30, 15, 0, 7); g.fill();
    // axis and hour marks in ink
    g.strokeStyle = "#2a1e18"; g.lineWidth = 3; g.beginPath(); g.moveTo(X(n0), bot); g.lineTo(X(n2), bot); g.stroke();
    g.font = "bold 22px serif"; g.fillStyle = "#2a1e18"; g.textAlign = "center";
    for (let hr = -2; hr <= 12; hr += 2) { const [px] = curvePt(hr); g.beginPath(); g.moveTo(X(px), bot); g.lineTo(X(px), bot + 9); g.stroke(); const lab = ((hr + 24) % 12) || 12; g.fillText(String(lab), X(px), bot + 32); }
    g.font = "bold 18px serif"; g.fillText("AM", X(curvePt(4)[0]), bot + 54);
    // the curve: a thick red brush line, wobbling slightly like ink
    g.strokeStyle = "#b8231c"; g.lineCap = "round"; g.lineJoin = "round";
    for (const [lw, al] of [[11, 0.25], [7, 0.95]] as const) { g.lineWidth = lw; g.globalAlpha = al; g.beginPath();
      for (let k = 0; k <= 140; k++) { const hr = -2 + (14 * k) / 140, [px, py] = curvePt(hr); const wob = Math.sin(k * 0.9) * 0.6; k ? g.lineTo(X(px), Y(py) + wob) : g.moveTo(X(px), Y(py)); } g.stroke(); }
    g.globalAlpha = 1;
    // a red seal stamp at the bottom
    g.fillStyle = "rgba(190,30,30,0.85)"; g.fillRect(W - 70, Y(y - 0.78) - 10, 40, 40); g.fillStyle = "#e9dcc0"; g.font = "bold 26px serif"; g.fillText("刻", W - 50, Y(y - 0.78) + 20);
  }, 12);
  const G = new THREE.Group(); p.add(G);
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: 0.9 })); paper.position.set(x, y, z); paper.receiveShadow = true; G.add(paper);
  for (const [yy, r] of [[y + h / 2 + 0.02, 0.025], [y - h / 2 - 0.03, 0.035]]) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w + 0.12, 16), new THREE.MeshStandardMaterial({ color: "#3a2416", roughness: 0.5 })); rod.rotation.z = Math.PI / 2; rod.position.set(x, yy, z + 0.01); rod.castShadow = true; G.add(rod);
    for (const s of [-1, 1]) { const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.4, r * 1.4, 0.04, 16), new THREE.MeshStandardMaterial({ color: "#c9a04a", roughness: 0.3, metalness: 0.7 })); cap.rotation.z = Math.PI / 2; cap.position.set(x + s * (w / 2 + 0.07), yy, z + 0.01); G.add(cap); }
  }
  const cord = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(x - w / 2 + 0.1, y + h / 2 + 0.03, z + 0.01), new THREE.Vector3(x, y + h / 2 + 0.35, z), new THREE.Vector3(x + w / 2 - 0.1, y + h / 2 + 0.03, z + 0.01)]), 20, 0.006, 6), new THREE.MeshStandardMaterial({ color: "#6a3a2a" })); G.add(cord);
  return G;
}

/** paper floor lanterns (andon) at [x, z] points: a black lacquer frame, glowing washi sides, a warm point light that
 *  breathes a little like a candle flame. Returns the flicker animation. */
export function hallLanterns(p: THREE.Object3D, pts: number[][]) {
  const lights: THREE.PointLight[] = [];
  const paper = new THREE.MeshStandardMaterial({ color: "#fff1d0", emissive: "#ffb45a", emissiveIntensity: 1.6, roughness: 0.9,
    map: P.paint("washi", 128, 256, (g, w, h, rr) => { g.fillStyle = "#fff4dc"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(60,40,20,0.5)"; g.lineWidth = 3;
      for (let y = 0; y <= h; y += h / 4) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke();
      for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(160,120,60,${rr() * 0.08})`; g.fillRect(rr() * w, rr() * h, 3, 1); } }, 5) });
  const frame = new THREE.MeshStandardMaterial({ color: "#1c1210", roughness: 0.4 });
  for (const [x, z] of pts) {
    const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g);
    for (const [dx, dz] of [[-0.13, -0.13], [0.13, -0.13], [-0.13, 0.13], [0.13, 0.13]]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.78, 0.025), frame); leg.position.set(dx, 0.39, dz); leg.castShadow = true; g.add(leg); }
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.42, 0.24), paper); box.position.y = 0.5; g.add(box);
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.03, 0.29), frame); top.position.y = 0.73; g.add(top);
    const L = new THREE.PointLight("#ffb060", 2.6, 4.5, 1.6); L.position.set(0, 0.55, 0); g.add(L); lights.push(L);
  }
  return (t: number) => lights.forEach((L, i) => { L.intensity = 2.6 * (1 + 0.06 * Math.sin(t * 9.1 + i * 2) + 0.04 * Math.sin(t * 23.7 + i)); });
}
