// A kit-built (kit/character) engineer, for a side-by-side look against our own card engineer: same design (brown
// swept hair, light-blue shirt, navy overalls with a bib and gold buttons, a confident smile), drawn by the kit's
// skeleton-and-cylinder character. Data and a resting stance only; units are D (1 D = D_SCALE m).
import * as THREE from "three";
import { buildCharacter, type Style3 } from "./kit/character/build";
import { local, type Pose3, type V3, type Face } from "./kit/character/skeleton";

export const D_SCALE = 0.53;   // the kit figure stands ~3.3 D = 1.75 m, as tall as our cast

export const ENGINEER: { style: Style3; face: Face } = {
  style: {
    stripeA: "#6fa3dc", stripeB: "#f3f0ea", bandana: "#2c4a80", dots: "#ffffff", skin: "#FFF3E3", skinShade: [0.84, 0.8, 0.94], width: 1.06, hat: null,
    clothes: [{ t: "plain", color: "#6fa3dc" }, { t: "panel", s0: 0.0, s1: 0.9, a: 0.62, color: "#34558a" }, { t: "band", s0: 0.0, s1: 0.42, color: "#34558a" },
      { t: "buttons", ang: 0.42, s0: 0.86, s1: 0.86, n: 1, r: 0.05, color: "#f2b92e" }, { t: "buttons", ang: -0.42, s0: 0.86, s1: 0.86, n: 1, r: 0.05, color: "#f2b92e" }],
    hair: { color: "#7a4a2a", theta: 0.66, amp: 0.05, spikes: 7, vol: 0.05, fall: { phi: 0.5, width: 0.8, length: 0.08 } },
  },
  face: { eyes: "moon", lid: 0.4, mouth: "teeth", mouthScale: 1.0, brows: { ang: -0.06, height: 0.02 }, eyesY: 0.03 },
};

/** a resting stance (the kit example's): weight on one leg, the free foot open, hands relative to the hips */
export function stance(at: [number, number], turn: number, handR: V3, handL: V3, face: Face): Pose3 {
  const g = turn, w = 1, c = local([at[0], 1.21, at[1]], g, 0.1 * w, 0, 0), floor: V3 = [at[0], 0.034, at[1]];
  const dl = (r: number, u: number, f: number): V3 => local([0, 0, 0], g, r, u, f);
  const support = { p: local(floor, g, 0.3 * w, 0, 0), heading: g - 0.6 * w }, free = { p: local(floor, g, -0.36 * w, 0.12, 0.22), heading: g + 0.55 * w, toe: 0.45 };
  return { hips: c, turn: g, lean: [0, -0.03], footR: support, footL: free, kneePoleR: dl(0.9, 0, 0.45), kneePoleL: dl(-0.25, 0, 1),
    handR: local(c, g, ...handR), handL: local(c, g, ...handL), elbowPoleR: dl(1, -0.2, -0.3), elbowPoleL: dl(-1, -0.2, -0.3), face };
}

/** builds the kit engineer standing at (x, z) metres in `parent` space (a group scaled to D_SCALE is made for it),
 *  turned toward the camera; sun = world direction TO the sun */
export function kitEngineer(parent: THREE.Object3D, x: number, y: number, z: number, cam: THREE.Vector3, sun: THREE.Vector3) {
  const G = new THREE.Group(); G.position.set(x, y, z); G.scale.setScalar(D_SCALE); parent.add(G); G.updateMatrixWorld(true);
  const camD = G.worldToLocal(cam.clone()), turn = Math.atan2(camD.x, camD.z);
  const pose = stance([0, 0], turn, [0.62, 1.55, 0.25], [-0.5, 0.36, 0.1], ENGINEER.face);
  const ch = buildCharacter(pose, ENGINEER.style, { cam: [camD.x, camD.y, camD.z], light: [sun.x, sun.y, sun.z], shadow: "#3a4e9a", shadowStrength: 0.5, shadowLength: 1.5 });
  G.add(ch);
  return G;
}
