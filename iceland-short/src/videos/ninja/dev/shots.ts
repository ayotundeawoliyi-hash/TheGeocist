// The ninja short's scenes (steamboat partview harness: window.setup(name), window.cam(x, y, z, lx, ly, lz, fov, t)).
// Scene name = base|k=v options.
//   hall            the shogun's hall by day: the sun through the paper doors throws their lattice on the mats
//   hall|night=1    the same hall at 3 AM: blue moonlight through the paper, lanterns and candles lit
import * as THREE from "three";
import { preview, type Ctx } from "../../steamboat/dev/partview";
import { shogunHall } from "../hall";
import { prison } from "../prison";

type Opt = Record<string, string>;
const parse = (name: string): [string, Opt] => { const [b, ...r] = name.split("|"); return [b, Object.fromEntries(r.map((s) => s.split("=") as [string, string]))]; };

async function build(name: string, ctx: Ctx) {
  const [base, o] = parse(name);
  if (base === "prison") {
    const Pz = prison(); ctx.R.add(Pz.G); ctx.ink(Pz.ink, { width: 0.012, min: 1.4, max: 3.5 }); ctx.noRiver(); const L = ctx.river.light;
    L.move(new THREE.Vector3(0.1, 0.75, -0.65).normalize()); L.sun.intensity = 0.9; L.sun.color.set("#93a4ff"); L.sky.color.set("#5a62d8"); L.sky.groundColor.set("#33224e"); L.sky.intensity = 1.5;
    const bg = new THREE.Color("#0e0c22"); ctx.onFrame((_c, t) => { ctx.scene.environmentIntensity = 0.1; ctx.scene.background = bg; ctx.scene.fog = null; Pz.animate(t); });
    return;
  }
  if (base !== "hall") throw new Error("no scene " + base);
  const night = o.night === "1", H = shogunHall({ night }); ctx.R.add(H.G); ctx.ink(H.ink, { width: 0.01, min: 1.2, max: 3 });
  ctx.noRiver(); const L = ctx.river.light;
  if (night) { L.move(new THREE.Vector3(0.8, 0.5, 0.35).normalize()); L.sun.intensity = 1.2; L.sun.color.set("#8e9cff"); L.sky.color.set("#5a5cc8"); L.sky.groundColor.set("#2a1838"); L.sky.intensity = 1.0; }
  else { L.move(new THREE.Vector3(0.78, 0.42, 0.46).normalize()); L.sun.intensity = 5.5; L.sun.color.set("#ffe2b4"); L.sky.color.set("#b9b4e0"); L.sky.groundColor.set("#7a3446"); L.sky.intensity = 0.8; }
  if (o.sun) L.sun.intensity = +o.sun; if (o.sky) L.sky.intensity = +o.sky;
  const bg = new THREE.Color(night ? "#0c0a1c" : "#1a1210");
  ctx.onFrame((_c, t) => { ctx.scene.environmentIntensity = night ? 0.12 : +(o.env ?? 0.2); if (o.exp) ctx.gl.toneMappingExposure = +o.exp; ctx.scene.background = bg; ctx.scene.fog = null; H.animate(t); });
}

preview(new Proxy({}, { get: (_t, k: string) => (ctx: Ctx) => build(k, ctx), ownKeys: () => ["hall"], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) }) as Record<string, (ctx: Ctx) => void>);
