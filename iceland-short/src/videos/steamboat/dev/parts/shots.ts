// Combined scenes for the film and the preview. A scene name is a base plus options, "|"-separated:
//   race|eng=eng.plug.smile|own=owner.hips.smirk|riv=rival.cross.smirk|s1=...|s2=...|glow=0.4|stop=28|quiet=1|qz=150|blast=66|wreck=1
//   town|eng=...|min=miner.contract.smile        vault|min=...|eng=...
// Card k=v places cards/<v>.png (sb_cards.composite: cid.pose.face[.p] = purple). A card left out is not placed.
//   race: the river world, the Little Wren at x 0 and the Iron Queen at x +20 (z = qz), both bow +z.
//         glow = the Queen's boiler glow; stop = time the Wren's plug melts (smoke stops, steam floods out);
//         quiet = the Queen's stacks go quiet; blast = time her boiler blows; wreck = the Queen as a wreck.
import { preview, type Ctx } from "../partview";
import { emitter, updateAll, type V3 } from "../../steam";
import { littleWren2, WREN_MARK, WREN_FOAM, WREN_WAKE } from "../../wren";
import { ironQueen, QUEEN_MARK, queenSea } from "../../queen";
import { riverWorld2, WORLD_FOAM, TOWN } from "../../world2";
import { goldenFleeceVault, vaultLighting } from "../../vault";

const WIND: V3 = [0.35, 0, -1.8];
const QX = 20;
/** the Wren rides this much higher so wave crests never wash over her low main deck */
const LIFT = 0.3;
const add = (p: number[], x = 0, y = 0, z = 0): V3 => [p[0] + x, p[1] + y, p[2] + z];
type Opt = Record<string, string>;
const parse = (name: string): [string, Opt] => { const [b, ...r] = name.split("|"); return [b, Object.fromEntries(r.map((s) => s.split("=") as [string, string]))]; };
const num = (o: Opt, k: string, d: number) => (o[k] !== undefined ? +o[k] : d);
const H: Record<string, number> = { eng: 1.75, owner: 1.8, rival: 1.85, stoker1: 1.75, stoker2: 1.75, miner: 1.8 };
/** v = cid.pose.face[.p], or with a spoken line: cid.pose.face[.p]^talkface^from^to (lip flap through talkface_0/1/2 in that window) */
const FLAP = [0, 2, 1, 2, 0, 1];
const card = (ctx: Ctx, v: string | undefined, p: V3) => {
  if (!v) return; const [base, tf, a, b] = v.split("^"); const h = H[base.split(".")[0]] ?? 1.8;
  if (!tf) { ctx.card(`cards/${base}.png`, p[0], p[1], p[2], h, 0.995); return; }
  const q = base.split("."), url = (f: string) => `cards/${[q[0], q[1], f, ...q.slice(3)].join(".")}.png`;
  ctx.card(url(q[2]), p[0], p[1], p[2], h, 0.995, { urls: [url(q[2]), url(tf + "_0"), url(tf + "_1"), url(tf + "_2")],
    pick: (t) => (t >= +a && t < +b ? 1 + FLAP[Math.floor((t - +a) * 10) % 6] : 0) });
};

function wren(ctx: Ctx, x: number, z: number, o: Opt) {
  const b = littleWren2(); b.position.set(x, LIFT, z); ctx.R.add(b);
  const stop = num(o, "stop", 1e9);
  const until = (t: number) => (t < stop ? 1 : 0);
  WREN_MARK.smoke.forEach((p, i) => emitter(b, { kind: "smoke", at: p, wind: WIND, seed: 1 + i, size: 0.75, strength: until }));
  emitter(b, { kind: "chuff", at: WREN_MARK.escape, wind: WIND, seed: 3, size: 0.9, rate: 2, strength: until });
  if (stop < 1e8) {
    emitter(b, { kind: "burst", at: [WREN_MARK.fireDoors], dir: [0, 0.25, 1], start: stop, end: stop + 2.5, seed: 21, glow: 1 });
    emitter(b, { kind: "steam", at: [0.5, 2.05, 1.0], dir: [0, 1, 0.2], start: stop, end: stop + 4, seed: 22, size: 0.5, speed: 6, rate: 14 });
  }
  ctx.onFrame((_c, t) => b.update(t));
  return b;
}

type AnimCard = { urls: string[]; h: number; sole: number; f0: number; idx: number[]; pos: number[][]; flip: number[] };
/** anim=i: the shot's animated cast from cards/anim_i.json (plan.py: per-frame image, position and flip for each card) */
async function animCards(ctx: Ctx, i: string) {
  const spec = (await (await fetch(`cards/anim_${i}.json`)).json()) as { cards: AnimCard[] };
  for (const c of spec.cards) {
    const at = (t: number) => Math.max(0, Math.min(c.idx.length - 1, Math.round(t * 30) - c.f0));
    ctx.card(c.urls[c.idx[0]], c.pos[0][0], c.pos[0][1], c.pos[0][2], c.h, c.sole, { urls: c.urls, pick: (t) => c.idx[at(t)], pos: (t) => c.pos[at(t)], flip: (t) => c.flip[at(t)] === 1 });
  }
}

async function build(name: string, ctx: Ctx) {
  const [base, o] = parse(name);
  if (o.anim) await animCards(ctx, o.anim);
  const dy = WREN_MARK.deckY + LIFT;
  if (base === "race") {
    const W = riverWorld2(); ctx.R.add(W.group);
    wren(ctx, 0, 0, o);
    const qz = num(o, "qz", 0), wreck = o.wreck === "1";
    const q = ironQueen({ glow: num(o, "glow", 0.35), wreck }); q.position.set(QX, 0, qz); ctx.R.add(q);
    if (!wreck && o.quiet !== "1") QUEEN_MARK.stackTops.forEach((p, i) => emitter(q, { kind: "smoke", at: p, wind: WIND, seed: 11 + i, size: 1.3, dark: 1 }));
    if (o.blast) emitter(ctx.R, { kind: "blast", at: [QX, 2, qz + 4], start: +o.blast, size: 45, seed: 9 });
    if (wreck) QUEEN_MARK.stackTops.forEach((p, i) => emitter(q, { kind: "smoke", at: [p[0], 3, p[2]], wind: WIND, seed: 31 + i, size: 1.0, dark: 0.6, rate: 3 }));
    const qs = queenSea(QX, qz, wreck ? 0.2 : 2.4);
    ctx.river.sea.foam = [...WREN_FOAM.map((f) => ({ ...f })), ...qs.foam, WORLD_FOAM[0], WORLD_FOAM[1]];
    ctx.river.sea.wakes = [...WREN_WAKE.map((w) => ({ ...w })), qs.wake];
    card(ctx, o.eng, add(WREN_MARK.eng, 0, dy));
    card(ctx, o.own, o.ownd === "1" ? [-2.1, dy, 4.3] : add(WREN_MARK.porch, 0, dy));
    card(ctx, o.riv, add(QUEEN_MARK.promenade[0], QX + 1.5, 0, qz + 0.8));
    card(ctx, o.s1, add(QUEEN_MARK.stokers[1], QX, 0, qz));
    card(ctx, o.s2, add(QUEEN_MARK.stokers[2], QX, 0, qz));
    ctx.onFrame((cam, t) => { q.update(t); W.update(t); updateAll(t, cam); });
  } else if (base === "town") {
    const W = riverWorld2(); ctx.R.add(W.group);
    const x = TOWN.wharf.x1 + 4.2, z = TOWN.z - 6;
    wren(ctx, x, z, o);
    ctx.river.sea.foam = [...WREN_FOAM.map((f) => ({ a: [f.a[0] + x, f.a[1] + z] as [number, number], b: [f.b[0] + x, f.b[1] + z] as [number, number], r: f.r * 0.7 })), ...WORLD_FOAM];
    ctx.river.sea.wakes = [];
    card(ctx, o.eng, add(WREN_MARK.bowSpot, x, dy, z));
    card(ctx, o.min, [TOWN.wharf.x1 - 2.5, TOWN.wharf.y, TOWN.z - 1]);
    ctx.onFrame((cam, t) => { W.update(t); updateAll(t, cam); });
  } else if (base === "vault") {
    ctx.noRiver();
    const V = goldenFleeceVault(); ctx.R.add(V.group);
    ctx.ink(ctx.R);
    const m = V.marks;
    card(ctx, o.min, m.miner.pos as V3);
    card(ctx, o.eng, add(m.doorway.pos, 0.6, 0, 0.4));
    const look = vaultLighting(ctx.scene, ctx.river);
    ctx.onFrame((_c, t) => { look(); V.update(t); });
  } else throw new Error("no scene " + base);
}

const named: Record<string, string> = {
  race: "race|eng=eng.plug.smile|own=owner.hips.smirk|riv=rival.cross.smirk|s1=stoker1.shovel.neutral|s2=stoker2.shovel.worried",
  town: "town|eng=eng.plug.smile|min=miner.contract.smile", vault: "vault|eng=eng.plug.smile|min=miner.contract.smile",
};
preview(new Proxy({}, { get: (_t, k: string) => (ctx: Ctx) => build(named[k] ?? k, ctx), ownKeys: () => Object.keys(named), getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) }) as Record<string, (ctx: Ctx) => void>);
