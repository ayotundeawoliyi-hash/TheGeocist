// The Little Wren on the river (no banks): the hero boat at the origin, her foam and wake, wheel and flags moving.
import * as THREE from "three";
import { preview } from "../partview";
import { littleWren2, WREN_FOAM, WREN_WAKE } from "../../wren";

preview({
  wren: (ctx) => {
    const t0 = performance.now();
    const b = littleWren2(); ctx.R.add(b);
    ctx.river.sea.foam = WREN_FOAM.map((f) => ({ ...f }));
    ctx.river.sea.wakes = WREN_WAKE.map((w) => ({ ...w }));
    ctx.onFrame((_cam, t) => b.update(t));
    let tris = 0, meshes = 0, inks = 0;
    b.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const g = m.geometry, n = g.index ? g.index.count / 3 : g.attributes.position.count / 3; if (m.userData.isInk) inks++; else { meshes++; tris += n; } });
    const top: [number, string][] = []; b.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || m.userData.isInk) return; const g = m.geometry; top.push([g.index ? g.index.count / 3 : g.attributes.position.count / 3, ((m.material as THREE.MeshStandardMaterial).color?.getHexString?.() ?? "?") + "/" + (m.parent?.name || m.parent?.type)]); });
    top.sort((a, c) => c[0] - a[0]); console.log("heaviest: " + top.slice(0, 10).map(([n, k]) => `${k} ${Math.round(n / 1000)}k`).join(", "));
    console.log(`wren: ${meshes} meshes, ${inks} ink, ${Math.round(tris / 1000)}k tris, built in ${Math.round(performance.now() - t0)} ms`);
  },
});
