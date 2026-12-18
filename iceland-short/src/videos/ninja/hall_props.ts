// THE NINJA SHORT · what the 3 AM hall is littered with, and what the ninjas came for:
//   loot  the shogun's treasure on the dais: a black-and-gold lacquer chest, lid open, heaped with oval gold koban
//         coins, a gold seal on a red cushion beside it, lit by its own warm glow so it pulls the eye
//   mess  tipped teacups with little spilled-tea puddles, tea trays, a sake flask, spears dropped across the floor
import * as THREE from "three";
import { box, cyl, mesh, rng } from "../barings/real";
import { DAIS, D } from "./hall";

export function hallProps(G: THREE.Group, o: { loot?: boolean; mess?: boolean; night?: boolean }) {
  const r = rng(41), anims: ((t: number) => void)[] = [];
  const gold = new THREE.MeshStandardMaterial({ color: "#f2c14e", roughness: 0.28, metalness: 0.85, emissive: new THREE.Color("#7a4a08"), emissiveIntensity: o.night ? 0.55 : 0.15 });
  const lacq = new THREE.MeshStandardMaterial({ color: "#16121a", roughness: 0.25, metalness: 0.1 }), red = new THREE.MeshStandardMaterial({ color: "#a8182c", roughness: 0.6 });
  const wood = new THREE.MeshStandardMaterial({ color: "#6a4630", roughness: 0.8 }), iron = new THREE.MeshStandardMaterial({ color: "#2a2a30", roughness: 0.45, metalness: 0.6 });
  const cream = new THREE.MeshStandardMaterial({ color: "#efe6d0", roughness: 0.5 }), tea = new THREE.MeshStandardMaterial({ color: "#7fa04a", roughness: 0.15, transparent: true, opacity: 0.85 });

  if (o.loot) {
    const g = new THREE.Group(); g.position.set(0.55, DAIS, D - 0.2); g.rotation.y = Math.PI + 0.35; G.add(g);   // its open front faces the throne (and the camera there)
    // the chest: lacquer body with gold corner plates and bands, a lid tipped open on hinges
    box(g, 0.9, 0.5, 0.55, lacq, 0, 0, 0);
    for (const y of [0.04, 0.42]) box(g, 0.92, 0.05, 0.57, gold, 0, y, 0);
    for (const x of [-0.44, 0.44]) for (const z of [-0.26, 0.26]) box(g, 0.06, 0.5, 0.06, gold, x, 0, z);
    box(g, 0.14, 0.16, 0.02, gold, 0, 0.26, 0.28);   // the lock plate
    const lid = new THREE.Group(); lid.position.set(0, 0.5, -0.27); lid.rotation.x = -1.15; g.add(lid);
    box(lid, 0.92, 0.07, 0.56, lacq, 0, 0, 0.28); box(lid, 0.94, 0.02, 0.58, gold, 0, 0.07, 0.28);
    // the heap of koban: flattened gold ovals piled up out of the chest and spilling onto the dais
    const coin = new THREE.CylinderGeometry(0.06, 0.06, 0.012, 18); coin.scale(1, 1, 0.62);
    const heap = new THREE.InstancedMesh(coin, gold, 260); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
    for (let i = 0; i < 260; i++) { let x, y, z;
      if (i < 200) { const a = r() * 6.3, rr = Math.sqrt(r()); x = Math.cos(a) * rr * 0.4; z = Math.sin(a) * rr * 0.22; y = 0.46 + 0.16 * (1 - rr * rr) + r() * 0.03; }
      else { x = (r() - 0.5) * 1.6; z = 0.33 + r() * 0.5; y = 0.008; }
      Q.setFromEuler(E.set((r() - 0.5) * 0.7, r() * 6, (r() - 0.5) * 0.7)); heap.setMatrixAt(i, M.compose(new THREE.Vector3(x, y, z), Q, new THREE.Vector3(1, 1, 1))); }
    heap.castShadow = true; g.add(heap);
    // the shogun's gold seal on a red cushion beside the chest
    box(g, 0.32, 0.08, 0.32, red, 0.75, 0, 0.1); box(g, 0.13, 0.1, 0.13, gold, 0.75, 0.08, 0.1); const knob = mesh(new THREE.SphereGeometry(0.06, 14, 10), gold); knob.position.set(0.75, 0.24, 0.1); g.add(knob);
    // its own warm glow and a soft sparkle that breathes, so the eye goes straight to it
    const L = new THREE.PointLight("#ffc860", o.night ? 7 : 3, 3.2, 1.6); L.position.set(0, 0.9, 0.35); g.add(L);
    anims.push((t) => { L.intensity = (o.night ? 7 : 3) * (1 + 0.12 * Math.sin(t * 2.1)); gold.emissiveIntensity = (o.night ? 0.55 : 0.15) * (1 + 0.25 * Math.sin(t * 2.1)); });
  }

  if (o.mess) {
    // tea trays left on the floor, cups tipped over with a little puddle of spilled tea
    const cup = (x: number, z: number, tipped: boolean) => { const c = cyl(G, 0.05, 0.04, 0.08, cream, x, 0, z, 16);
      if (tipped) { c.rotation.z = Math.PI / 2; c.rotation.y = r() * 6; c.position.y = 0.05;
        const p = mesh(new THREE.CircleGeometry(0.14 + r() * 0.06, 20), tea, false); p.rotation.x = -Math.PI / 2; p.scale.y = 0.7; p.position.set(x + 0.08, 0.006, z + 0.02); p.userData.noPaint = true; G.add(p); } };
    const tray = (x: number, z: number, ry: number) => { const b = box(G, 0.46, 0.04, 0.3, red, x, 0, z); b.rotation.y = ry; };
    for (const [x, z, tp] of [[-0.9, -4.9, 1], [-0.7, -5.2, 0], [0.85, -7.3, 1], [-0.95, -9.3, 1], [1.0, -9.5, 0], [0.75, -3.4, 1], [-0.6, -7.6, 1]] as number[][]) cup(x, z, !!tp);
    for (const [x, z, ry] of [[-0.85, -5.05, 0.3], [0.95, -9.4, -0.4], [-1.0, -9.2, 0.1]] as number[][]) tray(x, z, ry);
    // a sake flask on its side
    { const f = new THREE.Group(); f.position.set(0.7, 0.07, -5.6); f.rotation.z = Math.PI / 2; f.rotation.y = 0.6; G.add(f);
      const body = mesh(new THREE.SphereGeometry(0.07, 16, 12), cream); body.scale.y = 1.2; f.add(body); cyl(f, 0.025, 0.03, 0.1, cream, 0, 0.06, 0, 12); }
    // spears dropped across the floor by the guards who fell asleep
    for (const [x, z, ry] of [[-1.6, -6.9, 0.25], [1.5, -10.0, -0.3], [-1.8, -11.0, 1.2]] as number[][]) { const s = new THREE.Group(); s.position.set(x, 0.03, z); s.rotation.y = ry; G.add(s);
      const sh = cyl(s, 0.025, 0.025, 2.6, wood, 0, 0, 0, 8); sh.rotation.z = Math.PI / 2; sh.position.set(0, 0, 0);
      const tip = mesh(new THREE.ConeGeometry(0.045, 0.32, 4), iron); tip.rotation.z = -Math.PI / 2; tip.position.set(1.45, 0, 0); s.add(tip); }
  }
  return (t: number) => anims.forEach((f) => f(t));
}
