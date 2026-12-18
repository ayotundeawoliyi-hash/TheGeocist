// The ninja short's scenes (steamboat partview harness: window.setup(name), window.cam(x, y, z, lx, ly, lz, fov, t)).
// Scene name = base|k=v options.
//   hall            the shogun's hall by day: the sun through the paper doors throws their lattice on the mats
//   hall|night=1    the same hall at 3 AM: blue moonlight through the paper, lanterns and candles lit
import * as THREE from "three";
import { preview, type Ctx } from "../../steamboat/dev/partview";
import { shogunHall } from "../hall";

type Opt = Record<string, string>;
const parse = (name: string): [string, Opt] => { const [b, ...r] = name.split("|"); return [b, Object.fromEntries(r.map((s) => s.split("=") as [string, string]))]; };

async function build(name: string, ctx: Ctx) {
  const [base, o] = parse(name);
  if (base !== "hall") throw new Error("no scene " + base);
  const night = o.night === "1", H = shogunHall({ night }); ctx.R.add(H.G); ctx.ink(H.ink, { width: 0.01, min: 1.2, max: 3 });
  ctx.noRiver(); const L = ctx.river.light;
  if (night) { L.move(new THREE.Vector3(0.8, 0.5, 0.35).normalize()); L.sun.intensity = 1.2; L.sun.color.set("#8e9cff"); L.sky.color.set("#5a5cc8"); L.sky.groundColor.set("#2a1838"); L.sky.intensity = 1.0; }
  else { L.move(new THREE.Vector3(0.78, 0.42, 0.46).normalize()); L.sun.intensity = 3.4; L.sun.color.set("#ffe0b0"); L.sky.color.set("#fbe6cc"); L.sky.groundColor.set("#9a4a36"); L.sky.intensity = 1.7; }
  if (o.sun) L.sun.intensity = +o.sun; if (o.sky) L.sky.intensity = +o.sky;
  const bg = new THREE.Color(night ? "#0c0a1c" : "#1a1210");
  ctx.onFrame((_c, t) => { ctx.scene.environmentIntensity = night ? 0.12 : +(o.env ?? 0.45); if (o.exp) ctx.gl.toneMappingExposure = +o.exp; ctx.scene.background = bg; ctx.scene.fog = null; H.animate(t); });
}

preview(new Proxy({}, { get: (_t, k: string) => (ctx: Ctx) => build(k, ctx), ownKeys: () => ["hall"], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) }) as Record<string, (ctx: Ctx) => void>);
