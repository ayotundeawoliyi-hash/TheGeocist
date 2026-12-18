// Dipper short · THE CAST: five different people, all in the kit's bean-and-stroke look (references/character_sheet.md).
// Each one reads by one big shape: the engineer's hard hat and vest, the rival's suit and slick hair, the general's medals and moustache,
// the pilot's orange flight suit and ginger spikes, the radar man's tie and round eyes.
import type { Style3 } from "../../kit/character/build";
import type { Face } from "../../kit/character/skeleton";

const SKIN = "#FFF6EC";
const BASE = { stripeA: "#ffffff", stripeB: "#ffffff", bandana: "#ffffff", dots: "#ffffff", skin: SKIN, skinShade: [0.84, 0.8, 0.94] as [number, number, number] };
export interface CastMember { id: string; style: Style3; face: Face }

/** the ENGINEER (the reference): yellow hard hat, round glasses, orange hi-vis vest open over a blue shirt, jeans, tan gloves, brown boots */
export const ENG: CastMember = {
  id: "eng",
  style: {
    ...BASE, width: 1.02, seed: 11,
    clothes: [
      { t: "plain", color: "#F2701F" },
      { t: "band", s0: 0.5, s1: 0.6, color: "#F1E9CF" }, { t: "band", s0: 0.8, s1: 0.9, color: "#F1E9CF" },
      { t: "strip", ang: 0.62, w: 0.07, s0: 0.9, s1: 1.4, color: "#F1E9CF" }, { t: "strip", ang: -0.62, w: 0.07, s0: 0.9, s1: 1.4, color: "#F1E9CF" },
      { t: "pocket", ang: 0.5, s: 0.46, w: 0.2, h: 0.16, color: "#E0601A" }, { t: "pocket", ang: -0.5, s: 0.46, w: 0.2, h: 0.16, color: "#E0601A" },
      { t: "open", s0: 0.22, s1: 1.4, a0: 0.2, a1: 0.24, inner: "#4C7CC4" },
      { t: "buttons", ang: 0, s0: 0.5, s1: 1.05, n: 4, r: 0.028, color: "#FFFFFF" },
      { t: "band", s0: -0.1, s1: 0.22, color: "#33557F" },
    ],
    hat: { t: "hard", color: "#F6BE21" },
    hair: { color: "#2B1E1E", theta: 1.05, vol: 0.01 },
    mark: { t: "glasses" },
    handColor: "#D7A867", boots: "#8A5328",
  },
  face: { eyes: "moon", lid: 0.55, mouth: "smile", mouthScale: 0.8, brows: { ang: 0.05, height: 0.03 }, eyesY: 0.03 },
};

/** the RIVAL engineer: navy suit over a white shirt, gold tie, slick black hair, a smug smirk */
export const RIVAL: CastMember = {
  id: "rival",
  style: {
    ...BASE, width: 0.9, size: 1.05, seed: 23,
    clothes: [{ t: "plain", color: "#25336B" }, { t: "open", s0: 0.55, s1: 1.4, a0: 0.05, a1: 0.3, inner: "#F7F4EC" },
      { t: "panel", s0: 0.55, s1: 1.4, a: 0.055, color: "#E8B72E" }, { t: "buttons", ang: 0.12, s0: 0.38, s1: 0.48, n: 2, r: 0.026, color: "#1A2350" },
      { t: "band", s0: -0.1, s1: 0.2, color: "#1E2A58" }],
    hat: null,
    hair: { color: "#141018", theta: 0.62, amp: 0.04, spikes: 0, vol: 0.05, fall: { phi: 0.55, width: 0.42, length: 0.22 } },
    handColor: undefined,
  },
  face: { eyes: "moon", lid: 0.38, mouth: "smirk", mouthTilt: 0.18, brows: { ang: -0.16, height: 0.01 }, eyesY: 0.03, look: 0.25 } as Face,
};

/** the GENERAL: olive uniform, gold buttons, a belt, ribbon bars, grey hair and a big grey moustache, stern */
export const GENERAL: CastMember = {
  id: "general",
  style: {
    ...BASE, width: 1.2, seed: 5,
    clothes: [{ t: "plain", color: "#5E6B38" },
      { t: "pocket", ang: 0.55, s: 1.05, w: 0.2, h: 0.17, color: "#55622F" }, { t: "pocket", ang: -0.55, s: 1.05, w: 0.2, h: 0.17, color: "#55622F" },
      { t: "strip", ang: -0.48, w: 0.07, s0: 1.1, s1: 1.15, color: "#C8312C" }, { t: "strip", ang: -0.62, w: 0.07, s0: 1.1, s1: 1.15, color: "#2F5FB8" },
      { t: "strip", ang: -0.48, w: 0.07, s0: 1.16, s1: 1.21, color: "#E6B93A" }, { t: "strip", ang: -0.62, w: 0.07, s0: 1.16, s1: 1.21, color: "#2E8B57" },
      { t: "buttons", ang: 0, s0: 0.5, s1: 1.2, n: 4, r: 0.034, color: "#F0C43C" },
      { t: "band", s0: 0.3, s1: 0.42, color: "#4A2E1C" }, { t: "buttons", ang: 0, s0: 0.36, s1: 0.36, n: 1, r: 0.05, color: "#F0C43C" },
      { t: "band", s0: -0.1, s1: 0.3, color: "#4D5930" }],
    hat: null,
    hair: { color: "#C9C9CF", theta: 0.55, amp: 0.03, spikes: 0, vol: 0.02 },
    mark: { t: "mustache" },
  },
  face: { eyes: "moon", lid: 0.32, mouth: "line", mouthScale: 0.9, brows: { ang: -0.24, height: -0.005 }, eyesY: 0.04 },
};

/** the PILOT (the user's reference): white flight helmet with an orange stripe and a raised blue visor, sage-green flight suit,
 *  orange harness straps (two over the shoulders, one across the chest, one diagonal), a radio on the chest, brown hair peeking out, small worried dot eyes */
export const PILOT: CastMember = {
  id: "pilot",
  style: {
    ...BASE, width: 0.74, size: 1.1, seed: 41,
    clothes: [{ t: "plain", color: "#86A48E" },
      { t: "panel", s0: 0.86, s1: 1.4, a: 0.11, color: "#F4F4EE" },                                                     // white collar
      { t: "strip", ang: 0, w: 0.008, s0: 0.36, s1: 0.86, color: "#EEF3E8", dash: true }, { t: "stitch", s: 0.2, color: "#EEF3E8" },  // zip, hem stitch
      { t: "pocket", ang: -0.62, s: 0.78, w: 0.15, h: 0.17, color: "#7A9883" }, { t: "strip", ang: -0.68, w: 0.022, s0: 0.74, s1: 0.86, color: "#30303A" },   // pen pocket
      { t: "pocket", ang: 0.66, s: 0.8, w: 0.1, h: 0.09, color: "#3F6FB0" },                                            // badge
      { t: "strip", ang: 0.34, w: 0.085, s0: 0.3, s1: 1.4, color: "#EE8A2A" }, { t: "strip", ang: -0.34, w: 0.085, s0: 0.3, s1: 1.4, color: "#EE8A2A" },
      { t: "strip", ang: 0.34, w: 0.01, s0: 0.3, s1: 1.4, color: "#FFE0B0", dash: true }, { t: "strip", ang: -0.34, w: 0.01, s0: 0.3, s1: 1.4, color: "#FFE0B0", dash: true },
      { t: "diag", a0: 0.8, s0: 1.3, a1: -1.05, s1: 0.32, w: 0.075, color: "#26262C" },
      { t: "buttons", ang: -0.08, s0: 0.74, s1: 0.74, n: 1, r: 0.06, color: "#9EA6AE" }, { t: "buttons", ang: -0.08, s0: 0.74, s1: 0.74, n: 1, r: 0.024, color: "#3A3F48" },   // chest radio
      { t: "band", s0: 0.28, s1: 0.35, color: "#EE8A2A" }, { t: "stitch", s: 0.315, color: "#FFE0B0" }, { t: "buttons", ang: 0, s0: 0.315, s1: 0.315, n: 1, r: 0.045, color: "#C9CDD6" }],
    hat: { t: "helmet", color: "#F4F4F0", stripe: "#EE8A2A", visor: "#7FB8E6" },
    hair: { color: "#7A4A2A", theta: 0.9, vol: 0.0, fall: { phi: -1.0, width: 0.38, length: 0.16 } },
  },
  face: { eyes: "dot", eyeSep: 1.3, mouth: "wavy", mouthScale: 0.7, brows: null, eyesY: -0.05 } as Face,
};

/** the RADAR MAN: grey-blue shirt, navy tie, a pen in the pocket, brown curly-top hair, wide ring eyes */
export const RADAR: CastMember = {
  id: "radar",
  style: {
    ...BASE, width: 1.0, size: 1.0, seed: 63,
    clothes: [{ t: "plain", color: "#8EA6C8" }, { t: "pocket", ang: 0.5, s: 1.05, w: 0.18, h: 0.16, color: "#8399BC" },
      { t: "strip", ang: 0.56, w: 0.018, s0: 1.02, s1: 1.13, color: "#C33A33" },
      { t: "panel", s0: 0.45, s1: 1.4, a: 0.05, color: "#22306A" }, { t: "band", s0: -0.1, s1: 0.24, color: "#3E3A44" }],
    hat: null,
    hair: { color: "#6A4428", theta: 0.7, amp: 0.05, spikes: 0, tufts: 4, vol: 0.07 },
  },
  face: { eyes: "ring", mouth: "smile", mouthScale: 0.7, brows: { ang: 0.1, height: 0.03 }, eyesY: 0.02 } as Face,
};

export const CAST = [RIVAL, GENERAL, ENG, PILOT, RADAR];
