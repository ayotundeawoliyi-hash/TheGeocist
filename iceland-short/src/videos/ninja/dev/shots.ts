// The ninja short's scenes (steamboat partview harness: window.setup(name), window.cam(x, y, z, lx, ly, lz, fov, t)).
// Scene name = base|k=v options.
//   hall            the shogun's hall by day: the sun through the paper doors throws their lattice on the mats
//   hall|night=1    the same hall at 3 AM: blue moonlight through the paper, lanterns and candles lit
import * as THREE from "three";
import { preview, type Ctx } from "../../steamboat/dev/partview";
import { shogunHall, HW, SEAT } from "../hall";
import { beam } from "../../barings/real";
import { prison } from "../prison";
import { mountPost } from "../post";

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
  if (night) { L.move(new THREE.Vector3(0.8, 0.5, 0.35).normalize()); L.sun.intensity = 1.6; L.sun.color.set("#8e9cff"); L.sky.color.set("#4a4cc0"); L.sky.groundColor.set("#241430"); L.sky.intensity = 0.34; }
  else { L.move(new THREE.Vector3(0.82, 0.25, 0.5).normalize()); L.sun.intensity = 10; L.sun.color.set("#ffd9a0"); L.sky.color.set("#9a94d8"); L.sky.groundColor.set("#6a2a40"); L.sky.intensity = 0.42;
    // dusty shafts of sun from the paper doors, and a warm pool on the throne (the brightest place in the room)
    const dir = new THREE.Vector3(-0.82, -0.25, -0.5).normalize(); for (const z of [4.2, 0.6, -3.0, -6.6]) beam(H.G, new THREE.Vector3(HW - 0.3, 1.9, z), dir, 0.75, 8, "#ffd9a0", 0.16); }
  { const sp = new THREE.SpotLight(night ? "#ffb060" : "#ffe6b8", night ? 22 : 30, 12, 0.34, 0.85, 1.2); sp.position.set(0, 4.2, SEAT[2] + 4.2); sp.target.position.set(0, 1.2, SEAT[2] - 0.3); H.G.add(sp, sp.target); }
  if (o.sun) L.sun.intensity = +o.sun; if (o.sky) L.sky.intensity = +o.sky;
  if (o.post !== "0") { const Pp = mountPost(ctx.gl, ctx.scene, ctx.cam, { ao: +(o.ao ?? 1), bloom: +(o.bloom ?? 0.45), bloomAt: +(o.bat ?? 0.92), vignette: +(o.vig ?? 0.55), tint: night ? "#221737" : "#2d0a1a", lift: +(o.lift ?? 0.45) }); ctx.setRender(Pp.render); }
  const bg = new THREE.Color(night ? "#0c0a1c" : "#1a1210");
  ctx.onFrame((_c, t) => { ctx.scene.environmentIntensity = night ? 0.05 : +(o.env ?? 0.1); if (o.exp) ctx.gl.toneMappingExposure = +o.exp; ctx.scene.background = bg; ctx.scene.fog = null; H.animate(t); });
}

preview(new Proxy({}, { get: (_t, k: string) => (ctx: Ctx) => build(k, ctx), ownKeys: () => ["hall"], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) }) as Record<string, (ctx: Ctx) => void>);
