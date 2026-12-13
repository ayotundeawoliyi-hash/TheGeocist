// Props shelf: every detailed prop from props2.ts on a plank pier over the river, 8 m apart along x.
import * as THREE from "three";
import { preview } from "../partview";
import { K } from "../../kitpaint";
import { box } from "../../../barings/real";
import { plug } from "../../items";
import { boiler2, gold2, desk2, telegraph2, crate2, coalBunker, barrel2, shovel2, strongbox2 } from "../../props2";

preview({
  items: (ctx) => {
    const F = new THREE.Group(); F.position.y = 0.6; ctx.R.add(F);
    box(F, 60, 0.3, 9, K.deck(), 23, -0.3, 0.5, 0.02);
    const put = (o: THREE.Object3D, x: number, z: number, ry = 0, y = 0) => { o.position.set(x, y, z); o.rotation.y = ry; F.add(o); return o; };
    put(plug(6), 0, 0, 0.3);
    put(boiler2({ stack: 2.0, light: true }), 8, 1.5);
    put(gold2(), 16, 0);
    put(desk2(), 24, 0);
    put(telegraph2(), 32, 0);
    put(crate2(0.72), 39.2, -0.1, -0.3); put(coalBunker(7), 40.6, 0.0); put(barrel2(), 42.0, -0.4);
    put(shovel2(), 40.9, 0.9, 0.5);
    put(strongbox2(), 48, 0, 0.25);
    F.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.receiveShadow = true; });
    ctx.ink(F);
  },
});
