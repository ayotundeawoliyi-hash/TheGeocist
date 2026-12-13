// Combined preview: every part together. Scenes:
//   "race"  — the outdoor river (world2) with the Little Wren at x 0 and the Iron Queen at x +16, both bow +z,
//             their foam, wakes and stack smoke, and OUR 2D cast as cards on deck.
//   "town"  — the Wren come in to the landing at the gold town (z 272), the engineer at the bow.
//   "vault" — the Golden Fleece Bank vault with the miner at his gold and the engineer in the doorway.
// Cards are PNGs composed by steamboat-short/blender/sb_cards.py into cards/ (served next to this page).
import { preview, type Ctx } from "../partview";
import { emitter, updateAll, type V3 } from "../../steam";
import { littleWren2, WREN_MARK, WREN_FOAM, WREN_WAKE } from "../../wren";
import { ironQueen, QUEEN_MARK, queenSea } from "../../queen";
import { riverWorld2, WORLD_FOAM, TOWN } from "../../world2";
import { goldenFleeceVault, vaultLighting } from "../../vault";

const WIND: V3 = [0.35, 0, -1.8];
const QX = 20;
const add = (p: number[], x = 0, y = 0, z = 0): V3 => [p[0] + x, p[1] + y, p[2] + z];

function wren(ctx: Ctx, x: number, z: number) {
  const b = littleWren2(); b.position.set(x, 0, z); ctx.R.add(b);
  WREN_MARK.smoke.forEach((p, i) => emitter(b, { kind: "smoke", at: p, wind: WIND, seed: 1 + i, size: 0.75 }));
  emitter(b, { kind: "chuff", at: WREN_MARK.escape, wind: WIND, seed: 3, size: 0.9, rate: 2 });
  ctx.onFrame((_c, t) => b.update(t));
  return b;
}

preview({
  race: (ctx) => {
    const W = riverWorld2(); ctx.R.add(W.group);
    wren(ctx, 0, 0);
    const q = ironQueen({ glow: 0.35 }); q.position.x = QX; ctx.R.add(q);
    QUEEN_MARK.stackTops.forEach((p, i) => emitter(q, { kind: "smoke", at: p, wind: WIND, seed: 11 + i, size: 1.3, dark: 1 }));
    const qs = queenSea(QX, 0, 2.4);
    ctx.river.sea.foam = [...WREN_FOAM.map((f) => ({ ...f })), ...qs.foam, WORLD_FOAM[0], WORLD_FOAM[1]];
    ctx.river.sea.wakes = [...WREN_WAKE.map((w) => ({ ...w })), qs.wake];
    const dy = WREN_MARK.deckY;
    ctx.card("cards/eng.png", ...add(WREN_MARK.eng, 0, dy), 1.75, 0.995);
    ctx.card("cards/owner.png", ...add(WREN_MARK.porch, 0, dy), 1.8, 0.995);
    ctx.card("cards/rival.png", ...add(QUEEN_MARK.promenade[0], QX + 1.5, 0, 0.8), 1.85, 0.995);
    QUEEN_MARK.stokers.slice(1, 3).forEach((p, i) => ctx.card(`cards/stoker${i + 1}.png`, ...add(p, QX), 1.75, 0.995));
    ctx.onFrame((cam, t) => { q.update(t); W.update(t); updateAll(t, cam); });
  },
  town: (ctx) => {
    const W = riverWorld2(); ctx.R.add(W.group);
    const x = TOWN.wharf.x1 + 4.2, z = TOWN.z - 6;
    wren(ctx, x, z);
    ctx.river.sea.foam = [...WREN_FOAM.map((f) => ({ a: [f.a[0] + x, f.a[1] + z] as [number, number], b: [f.b[0] + x, f.b[1] + z] as [number, number], r: f.r * 0.7 })), ...WORLD_FOAM];
    ctx.river.sea.wakes = [];
    const dy = WREN_MARK.deckY;
    ctx.card("cards/eng.png", ...add(WREN_MARK.bowSpot, x, dy, z), 1.75, 0.995);
    ctx.card("cards/miner.png", TOWN.wharf.x1 - 2.5, TOWN.wharf.y, TOWN.z, 1.8, 0.995);
    ctx.onFrame((cam, t) => { W.update(t); updateAll(t, cam); });
  },
  vault: (ctx) => {
    ctx.noRiver();
    const V = goldenFleeceVault(); ctx.R.add(V.group);
    ctx.ink(ctx.R);
    const m = V.marks;
    ctx.card("cards/miner.png", m.miner.pos[0], m.miner.pos[1], m.miner.pos[2], 1.8, 0.995);
    ctx.card("cards/eng.png", m.doorway.pos[0] + 0.6, m.doorway.pos[1], m.doorway.pos[2] + 0.4, 1.75, 0.995);
    const look = vaultLighting(ctx.scene, ctx.river);
    ctx.onFrame((_c, t) => { look(); V.update(t); });
  },
});
