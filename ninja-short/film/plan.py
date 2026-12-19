"""The ninja short, shot by shot (SHOTS.md), timed to the Puck voice. Writes $KIT/cards/anim_s<i>.json (the moving cast of
each shot) and $KIT/shots.json (scene, frames, camera start/end) for film.js, and $KIT/events.json (cup clinks, the roof fall).
Every figure is alive: irregular blinks, head turns with a reason, walk cycles when they move, hops, lip flap on the
shogun's line from the voice, drooping and toppling when they doze, and the roof fall.
    python3 plan.py KIT VOICE.wav"""
import json, math, os, sys, wave, random
import numpy as np
from PIL import Image
KIT, WAV = sys.argv[1].rstrip("/") + "/", sys.argv[2]; FPS = 30; TAIL = 8
HT = {"ninja": 1.62, "ninja2": 1.5, "shogun": 1.78, "guard": 1.85, "guard2": 1.8, "guard3": 1.82, "servant": 1.58, "servant2": 1.52, "official": 1.7, "official2": 1.62, "official3": 1.72}
geo = {}
def dims(cid):
    if cid not in geo:
        im = Image.open(KIT + f"cards/{cid}.png"); bb = im.getbbox(); geo[cid] = (HT[cid] * im.height / (bb[3] - bb[1]), bb[3] / im.height)
    return geo[cid]
w = wave.open(WAV); sr = w.getframerate(); a = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32)
if w.getnchannels() == 2: a = a[::2]
env = np.array([np.sqrt(np.mean(a[int(i * sr / FPS):int((i + 1) * sr / FPS)] ** 2) + 1) for i in range(int(len(a) / sr * FPS))]); env /= np.percentile(env, 95)
have = lambda n: os.path.exists(KIT + f"cards/{n}.png")
step = lambda *ks: (lambda t: [v for (a, v) in ks if a <= t][-1])
smooth = lambda u: u * u * (3 - 2 * u)

def blinks(t1, seed):
    r = random.Random(seed); out, t = [], r.uniform(0.3, 1.6)
    while t < t1:
        out.append(t); t += 0.3 if r.random() < 0.15 else r.uniform(1.8, 4.0)
    return out

def keyed(keys, t, ease="smooth"):
    """piecewise value from [(t, v, mode)]: mode of the segment's end key: smooth / fall (gravity) / lin / hold"""
    if t <= keys[0][0]: return keys[0][1]
    for (t0, v0, *_), (t1, v1, *m) in zip(keys, keys[1:]):
        if t0 <= t < t1:
            u = (t - t0) / (t1 - t0); md = m[0] if m else ease
            if md == "fall": u = u * u
            elif md == "hold": u = 0
            elif md == "smooth": u = smooth(u)
            return v0 + (v1 - v0) * u
    return keys[-1][1]

def card(cid, n, pos=(0, 0, 0), face=None, turn=None, pose=None, talk=None, vt0=None, path=None, walk=False, ykeys=None, rkeys=None,
         hops=(), seed=0, hide=(), droop=0, shiver=None, flip=None, scale=1.0, flat=False, snore=None, sag=None):
    """one figure over n frames (shot-local time t = f / 30). face(t) -> '', 'blink', 'm_shock', ... ; turn(t) -> -1/0/1;
    pose(t) -> '' or a pose prefix (fan1, th, x, wk...). path [(t, x, z)]; ykeys / rkeys [(t, value, mode)] for height and lean.
    snore=(t0) from then on the eyes stay shut and the mouth opens and shuts slowly (talk_blink / blink)."""
    face = face or step((0, "")); turn = turn or step((0, 0)); h, sole = dims(cid); h *= scale
    urls, idx, P, xf, fl = [], [], [], [], []
    bl = blinks(n / FPS, seed); prev, take = None, -99
    for f in range(n):
        t = f / FPS; fc, tr = face(t), turn(t); ps = pose(t) if pose else ""
        if (fc, tr, ps) != prev: take = f if prev else -99
        prev = (fc, tr, ps)
        x, y, z = pos; moving = False
        if path:
            k = [q for q in path if q[0] <= t]; k1 = [q for q in path if q[0] > t]
            if k and k1:
                a0, b0 = k[-1], k1[0]; u = (t - a0[0]) / (b0[0] - a0[0]); us = smooth(u) if len(path) == 2 else u
                x, z = a0[1] + (b0[1] - a0[1]) * us, a0[2] + (b0[2] - a0[2]) * us; moving = (a0[1], a0[2]) != (b0[1], b0[2])
            else: _, x, z = (k[-1] if k else path[0])
        if walk and moving and have(f"{cid}_wk1"): ps = f"wk{(f // 4) % 4}"
        tk = talk and any(a <= t < b for a, b in talk); v = fc
        if tk:
            e = env[min(len(env) - 1, int((vt0 + t) * FPS))] if vt0 is not None else 0.4 + 0.6 * abs(math.sin(t * 13 + math.sin(t * 5)))
            m = "talk2" if e > 0.62 else ("talk" if e > 0.22 else "")
            v = m if fc == "" else fc
        if snore is not None and t >= snore: v = "talk_blink" if int((t - snore) / 0.8) % 2 == 0 else "blink"
        blink = any(b <= t < b + 3 / FPS for b in bl) or (0 <= f - take < 2 and take > 0)
        if blink and v in ("", "talk", "talk2"): v = "talk_blink" if v.startswith("talk") else "blink"
        tn = {0: "", -1: "l", 1: "r"}[tr]
        cands = ["_".join(q for q in (cid, ps, v, tn) if q), "_".join(q for q in (cid, ps, v) if q), "_".join(q for q in (cid, ps, "blink" if v == "talk_blink" else "") if q),
                 "_".join(q for q in (cid, ps) if q), "_".join(q for q in (cid, v, tn) if q), "_".join(q for q in (cid, v) if q), cid]
        name = next(c for c in cands if have(c)); u_ = f"cards/{name}.png"
        if u_ not in urls: urls.append(u_)
        idx.append(urls.index(u_))
        sx = sy = 1.0; rz = 0.0
        if moving: y += 0.03 * abs(math.sin(math.pi * t * 2.6)); rz += 0.02 * math.sin(math.pi * t * 2.6)
        if ykeys: y = keyed(ykeys, t)
        if rkeys: rz += keyed(rkeys, t)
        if droop:   # dozing: while the eyes are shut he sags and leans, then jolts upright when they open
            dz = sum(1 for g in range(max(0, f - 14), f + 1) if face(g / FPS) == "blink") / 15
            sy -= 0.04 * dz; rz += droop * 0.1 * dz
        if sag: rz += sag[1] * 0.16 * smooth(min(1, max(0, (t - sag[0]) / 0.8)))   # nods off for good: a slow lean
        if shiver and shiver[0] <= t < shiver[1]: x += 0.012 * math.sin(t * 70); sx += 0.02 * math.sin(t * 55)
        for (ht, hh) in hops:   # crouch 3, air 10, land 5
            jf = f - round(ht * FPS)
            if 0 <= jf < 3: q = math.sin(math.pi * jf / 3); sy -= 0.07 * q; sx += 0.05 * q
            elif 3 <= jf < 13: ua = (jf - 3) / 10; y += hh * math.sin(math.pi * ua); sy += 0.05 * (1 - 2 * ua) * (ua < 0.5)
            elif 13 <= jf < 18: q = math.sin(math.pi * (jf - 13) / 5); sy -= 0.08 * q; sx += 0.06 * q
        lie = min(1.0, abs(rz) / 1.5)
        if lie > 0.3: y += 0.2 * lie   # lying on the ground: the body's half-thickness above the floor
        hf = f - take
        if take > 0 and 0 <= hf < 4: q = math.sin(math.pi * hf / 4); sy += 0.03 * q; sx -= 0.02 * q
        elif take > 0 and 4 <= hf < 9: q = math.sin(math.pi * (hf - 4) / 5); sy -= 0.015 * q
        if tk: rz += 0.014 * math.sin(t * 2 * math.pi / 0.9 + seed)
        rz += -0.02 * tr
        if any(a <= t < b for a, b in hide): x += 1000
        P.append([round(x, 4), round(y, 4), round(z, 4)]); xf.append([round(sx, 4), round(sy, 4), round(rz, 4)]); fl.append(1 if (flip and flip(t)) else 0)
    return dict(urls=urls, h=round(h, 4), sole=round(sole, 4), f0=0, idx=idx, pos=P, flip=fl, xf=xf, flat=flat)

def drowsy(seed, t1, jolt=True):
    r = random.Random(seed); t = r.uniform(0, 0.8); out = [(0, "m_happy")]
    while t < t1:
        out.append((t, "blink")); t += r.uniform(0.9, 1.8)
        if jolt and r.random() < 0.5: out.append((t, "m_shock")); t += 0.35
        out.append((t, "m_happy")); t += r.uniform(0.8, 1.6)
    return step(*out)

def fan(t): return f"fan{int(t * 6) % 3}" if int(t * 6) % 6 < 3 else "fan1"   # a lazy fan: flick, flick, flick, rest

# ------------------------------------------------------------------ the shots (start times in seconds, from the voice)
CUTS = [0.0, 3.92, 6.62, 9.2, 11.72, 13.4, 14.62, 15.6, 18.12, 20.22, 22.26, 24.56, 25.96, 28.6, 29.94, 32.36, 33.08, 34.5, 36.46,
        40.1, 44.96, 47.62, 51.26, 54.74, 56.8, 59.4, 63.3]
F = [round(c * FPS) for c in CUTS]
shots, events = [], [(20.5, "clink"), (33.66, "clink")]
def shot(i, scene, cards, c0, c1, ease="io", tail=TAIL):
    f0, f1 = F[i], F[i + 1]
    for c in cards: c["f0"] = f0
    json.dump(dict(cards=cards), open(KIT + f"cards/anim_s{i}.json", "w"))
    shots.append(dict(i=i, scene=scene + f"|anim=s{i}", f0=f0, f1=f1, tail=tail if i < len(CUTS) - 2 else 0, c0=c0, c1=c1, ease=ease))
def N(i): return F[i + 1] - F[i] + TAIL
RIDGE = 8.47   # top of the gatehouse ridge tiles (castle_more.ts)
MOON = "moon=-12:44"

# 0 · 0.0-3.92 "The two best ninjas in Japan never attacked before three in the morning."  The camera rises up the gate to
#     the two partners on the ridge against the moon; they glance at each other, the red one turns to us with a smirk.
n = N(0); shot(0, f"castle|night=1|{MOON}", [
    card("ninja", n, (-0.55, RIDGE, -0.6), step((0, ""), (2.75, "m_smirk")), step((0, 0), (1.2, 1), (2.2, 0)), seed=1),
    card("ninja2", n, (0.55, RIDGE, -0.6), step((0, ""), (2.9, "m_happy")), step((0, 0), (1.3, -1), (2.5, 0)), hops=[(3.1, 0.2)], seed=2)],
    [0.6, 2.6, 14.5, 0, 4.2, -0.6, 44], [0.3, 8.6, 5.6, 0, 9.15, -0.6, 42])

# 1 · 3.92-6.62 "You see, the shogun had the toughest guards in the country."  The hall by day: push past three stern guards
#     to the shogun fanning himself on his seat.
n = N(1); shot(1, "hall", [
    card("guard", n, (-0.78, 0, -8.0), step((0, "m_angry")), step((0, 0), (1.4, 1), (2.2, 0)), seed=11),
    card("guard2", n, (0.78, 0, -8.2), step((0, "m_angry")), step((0, 0), (1.0, -1), (1.9, 0)), seed=12),
    card("guard3", n, (0.85, 0, -10.2), step((0, "m_smirk")), seed=13),
    card("shogun", n, (0, 0.36, -12.0), step((0, "m_smirk")), pose=fan, seed=14)],
    [0.5, 1.4, -2.6, 0, 1.5, -10.5, 44], [0.12, 1.5, -5.4, 0, 1.55, -11.8, 40])

# 2 · 6.62-9.2 "At midnight, the first ninja slipped over the wall"  On the wall top, a hop, and the drop into the courtyard.
n = N(2); shot(2, f"castle|night=1|{MOON}", [
    card("ninja", n, (-5.2, 0, 0.9), step((0, ""), (1.9, "m_smirk")), step((0, 0), (0.5, 1), (1.2, 0)), seed=21,
         path=[(0, -9.3, 0.15), (1.0, -9.5, 0.15), (1.55, -9.55, 1.9)], ykeys=[(0, 4.95), (1.0, 4.95, "hold"), (1.15, 5.2, "smooth"), (1.55, 0.0, "fall")],
         hops=[(1.58, 0.0)])],
    [-7.4, 5.0, 9.0, -9.4, 4.7, 0.3, 40], [-8.2, 1.5, 8.0, -9.5, 1.2, 1.9, 42])

# 3 · 9.2-11.72 "and a spear missed his nose by an inch."  Close on his face; a guard's spear slides in from the right and
#     stops at his nose; his eyes go wide, he hops back. The guard scowls.
n = N(3); shot(3, f"castle|night=1|{MOON}", [
    card("ninja", n, (-9.55, 0, 1.9), step((0, ""), (0.55, "m_shock"), (1.9, "m_worried")), step((0, 0), (0.45, 1)), seed=31, hops=[(0.75, 0.18)]),
    card("guard", n, (-3.9, 0, 1.15), step((0, "m_angry")), pose=step((0, "th")), path=[(0, -7.8, 2.05), (0.5, -8.75, 2.05)], seed=32, flip=step((0, 1)))],
    [-9.05, 1.5, 6.9, -9.15, 1.35, 1.9, 36], [-9.1, 1.48, 6.3, -9.15, 1.35, 1.9, 34])

# 4 · 11.72-13.4 "At one o'clock, his partner tried."  Low glide along the wall: the green ninja tiptoes along its foot.
n = N(4); shot(4, f"castle|night=1|{MOON}", [
    card("ninja2", n, (0, 0, 1.0), step((0, "m_worried")), step((0, 1), (0.9, 0), (1.3, 1)), seed=41, walk=True, path=[(0, -10.6, 2.4), (1.8, -9.2, 2.45)])],
    [-12.2, 0.7, 6.6, -10.6, 0.9, 2.4, 40], [-10.6, 0.7, 6.4, -9.4, 0.9, 2.4, 40])

# 5 · 13.4-14.62 "Caught. A guard grabbed his ankle."  A guard lunges from behind the stone lantern; the ninja leaps in shock.
n = N(5); shot(5, f"castle|night=1|{MOON}", [
    card("ninja2", n, (-9.1, 0, 2.45), step((0, "m_worried"), (0.45, "m_shock")), step((0, 1), (0.4, -1)), seed=51, hops=[(0.5, 0.35)]),
    card("guard2", n, (-0.7, 0, 1.3), step((0, "m_smirk")), pose=step((0, "th")), path=[(0, -7.4, 3.0), (0.45, -8.35, 2.7)], seed=52, flip=step((0, 1)))],
    [-8.9, 0.55, 5.9, -8.8, 0.8, 2.5, 38], [-9.0, 0.7, 5.5, -8.8, 0.9, 2.5, 36])

# 6 · 14.62-15.6  The jail: the green ninja sulks behind the bars, the guard grins in front of the door.
n = N(6); shot(6, "prison", [
    card("ninja2", n, (0.25, 0, -2.4), step((0, "m_angry")), step((0, 0), (0.5, 1)), seed=61),
    card("guard2", n, (-0.5, 0, -0.5), step((0, "m_smirk")), step((0, 1)), seed=62)],
    [0.1, 1.35, 2.6, 0, 1.25, -2.0, 44], [0.0, 1.35, 2.1, 0, 1.25, -2.0, 42])

# 7 · 15.6-18.12 "The shogun laughed. 'Nobody gets past my men.'"  He throws his head back laughing, then says his line,
#     fan pointing (lip sync from the voice).
V0 = CUTS[7]; n = N(7); shot(7, "hall", [
    card("shogun", n, (0, 0.36, -12.0), step((0, "m_happy"), (1.1, ""), (2.2, "m_smirk")), step((0, 0), (1.15, -1), (1.9, 0)), talk=[(1.15, 2.15)], vt0=V0, seed=71,
         pose=step((0, "fan1"), (1.15, "fan2")), hops=[(0.2, 0.08), (0.55, 0.06)], rkeys=[(0, 0), (0.25, -0.06), (0.9, -0.06), (1.1, 0)])],
    [0, 1.5, -8.6, 0, 1.55, -12.4, 34], [0, 1.52, -9.6, 0, 1.6, -12.4, 32])

# 8 · 18.12-20.22 "He doubled the guards"  Pull back: the three guards become six, popping in two by two.
n = N(8); G6 = [("guard", -0.8, -8.0, 0), ("guard2", 0.8, -8.2, 0), ("guard3", 0.85, -10.2, 0), ("guard", -0.85, -10.0, 0.55), ("guard3", -0.8, -6.2, 0.95), ("guard2", 0.8, -6.3, 0.95)]
shot(8, "hall", [card(c, n, (x, 0, z), step((0, "m_angry")), step((0, 0), (0.9 + j * 0.15, 1 if x < 0 else -1), (1.5, 0)), seed=80 + j,
                      hide=[(0, t0)] if t0 else (), hops=[(t0, 0.25)] if t0 else ()) for j, (c, x, z, t0) in enumerate(G6)]
     + [card("shogun", n, (0, 0.36, -12.0), step((0, "m_smirk")), pose=step((0, "nf")), seed=89)],
    [0, 1.55, -7.0, 0, 1.4, -10.5, 44], [0, 1.75, -2.9, 0, 1.35, -9.5, 48])

# 9 · 20.22-22.26 "and gave every one of them a cup of strong green tea."  Track down the line: servants walk with trays,
#     each guard's eyes pop wide awake (cup clink at 20.5).
n = N(9); shot(9, "hall", [
    card("servant", n, (-0.4, 0, -6.6), step((0, "m_happy")), step((0, -1)), walk=False, path=[(0, -0.35, -5.6), (2.0, -0.4, -8.6)], seed=91),
    card("servant2", n, (0.4, 0, -8.6), step((0, "m_happy")), step((0, 1)), path=[(0, 0.4, -7.4), (2.0, 0.42, -10.0)], seed=92),
    card("guard3", n, (-1.0, 0, -6.0), step((0, "m_angry"), (0.28, "m_shock"), (0.9, "m_happy")), pose=step((0, ""), (0.28, "th")), hops=[(0.28, 0.2)], seed=93),
    card("guard2", n, (1.0, 0, -6.1), step((0, "m_angry"), (0.7, "m_shock"), (1.3, "m_happy")), hops=[(0.7, 0.2)], seed=94),
    card("guard", n, (-1.0, 0, -8.0), step((0, "m_angry"), (1.15, "m_shock")), hops=[(1.15, 0.22)], seed=95),
    card("guard2", n, (1.0, 0, -8.2), step((0, "m_angry"), (1.55, "m_shock")), hops=[(1.55, 0.2)], seed=96)],
    [-1.6, 1.55, -2.6, -0.3, 1.35, -6.8, 44], [-1.7, 1.55, -4.6, -0.2, 1.35, -9.2, 44])

# 10 · 22.26-24.56 "They even tried together, in broad daylight."  Sunny gate, wide: both ninjas in black tiptoe across
#      the open grass in plain view.
n = N(10); shot(10, "castle", [
    card("ninja", n, (0, 0, 0), step((0, "m_smirk")), step((0, 1)), walk=True, path=[(0, -4.4, 12.9), (2.4, -1.6, 12.0)], seed=101),
    card("ninja2", n, (0, 0, 0), step((0, "m_worried")), step((0, 1), (1.4, 0)), walk=True, path=[(0, -5.1, 13.4), (2.4, -2.3, 12.5)], seed=102)],
    [0.6, 1.6, 18.2, -3.0, 1.2, 10.5, 42], [0.2, 1.55, 17.4, -2.4, 1.2, 10.0, 42])

# 11 · 24.56-25.96 "They didn't reach the gate."  Six guards with spears block the gate and stare; the ninjas freeze.
n = N(11); G6d = [("guard", -2.1, 2.4), ("guard3", -1.25, 2.1), ("guard2", -0.4, 2.3), ("guard", 0.45, 2.1), ("guard3", 1.3, 2.3), ("guard2", 2.15, 2.1)]
shot(11, "castle", [card(c, n, (x, 0, z), step((0, "m_angry" if j % 2 else "m_smirk")), step((0, 0)), seed=110 + j) for j, (c, x, z) in enumerate(G6d)] + [
    card("ninja", n, (-0.95, 0, 5.6), step((0, "m_shock"), (0.5, "m_worried")), pose=step((0, "wk1")), seed=118),
    card("ninja2", n, (0.95, 0, 5.7), step((0, "m_shock"), (0.6, "m_worried")), pose=step((0, "wk2")), seed=119, hops=[(0.05, 0.1)])],
    [0.25, 1.55, 10.8, 0, 1.25, 2.5, 42], [0.12, 1.55, 10.0, 0, 1.25, 2.5, 40])

# 12 · 25.96-28.6 "So the two of them just sat on the roof... and waited."  Night ridge, slow push; bored, blinking, clouds go by.
n = N(12); shot(12, f"castle|night=1|{MOON}", [
    card("ninja", n, (-0.5, RIDGE, -0.6), step((0, "m_worried"), (1.6, "blink"), (1.75, "m_worried")), step((0, 0), (1.9, 1), (2.4, 0)), seed=121, rkeys=[(0, 0.04)]),
    card("ninja2", n, (0.5, RIDGE, -0.6), step((0, "blink"), (0.2, "m_worried")), step((0, 0), (2.1, -1)), seed=122, rkeys=[(0, -0.05)], droop=-1)],
    [3.6, 8.9, 5.0, 0, 9.0, -0.6, 38], [2.6, 8.9, 4.2, 0, 9.05, -0.6, 36])

# 13 · 28.6-29.94 "Two o'clock. Nothing."  From the ridge down: the guards below stand wide awake; the ninjas peer over.
n = N(13); G5 = [("guard", -1.6, 3.0), ("guard2", -0.5, 3.4), ("guard3", 0.6, 3.1), ("guard", 1.7, 3.5)]
shot(13, f"castle|night=1|{MOON}", [card(c, n, (x, 0, z), step((0, "m_angry")), step((0, 0), (0.4 + j * 0.2, 1 if j % 2 else -1)), seed=130 + j) for j, (c, x, z) in enumerate(G5)] + [
    card("ninja", n, (-0.45, 6.58, 1.4), step((0, "m_worried")), step((0, 0), (0.6, -1)), seed=136),
    card("ninja2", n, (0.45, 6.58, 1.4), step((0, "m_worried"), (0.9, "blink"), (1.05, "m_worried")), step((0, 1)), seed=137)],
    [0.6, 1.5, 10.2, 0, 3.6, 2.0, 50], [0.4, 1.6, 9.4, 0, 3.8, 2.0, 50])

# 14 · 29.94-32.36 "Then, at three... a guard's head started to droop."  Close on one guard: lids sag, he nods, the spear tilts.
n = N(14); shot(14, f"castle|night=1|{MOON}", [
    card("guard3", n, (0.4, 0, 2.8), step((0, "m_happy"), (0.7, "blink"), (1.2, "m_shock"), (1.45, "m_happy"), (1.75, "blink")), seed=141, droop=1,
         pose=step((0, ""), (2.0, "x")), sag=(1.8, 1)),
    card("guard2", n, (1.45, 0, 3.0), step((0, "m_happy"), (1.0, "blink"), (1.6, "m_happy")), seed=142, droop=-1)],
    [0.55, 1.55, 6.8, 0.6, 1.55, 2.8, 34], [0.6, 1.5, 6.0, 0.6, 1.5, 2.8, 32])

# 15 · 32.36-33.08 "Then another."  Pull back: the next guard topples onto the grass, asleep.
n = N(15); shot(15, f"castle|night=1|{MOON}", [
    card("guard3", n, (0.4, 0, 2.8), step((0, "blink")), pose=step((0, "x")), seed=151, rkeys=[(0, 0.16)], snore=0.0),
    card("guard2", n, (1.45, 0, 3.0), step((0, "blink"), (0.12, "m_shock")), seed=152, rkeys=[(0, 0), (0.15, 0), (0.45, -1.5, "fall")], snore=0.55)],
    [0.8, 1.5, 6.6, 0.9, 1.2, 2.8, 36], [0.9, 1.6, 7.3, 0.9, 1.1, 2.8, 40])

# 16 · 33.08-34.5 "A teacup tipped over."  Close on a guard's teacup on the paving: it tips and the tea runs (clink 33.66).
CUP = (0.9, 0.02, 3.9); n = N(16); shot(16, f"castle|night=1|{MOON}|cup={CUP[0]}:{CUP[1]}:{CUP[2]}:{CUTS[16] + 0.5:.2f}", [
    card("guard2", n, (1.45, 0, 3.0), step((0, "blink")), seed=161, rkeys=[(0, -1.5)], snore=0.0)],
    [CUP[0] + 0.3, 0.2, CUP[2] + 0.55, CUP[0] + 0.02, 0.06, CUP[2] - 0.05, 30], [CUP[0] + 0.24, 0.17, CUP[2] + 0.44, CUP[0] + 0.04, 0.05, CUP[2] - 0.05, 28])

# 17 · 34.5-36.46 "And the ninjas walked right past them."  The gate, wide: the green ninja creeps along the gate roof eave,
#      slips, and falls flat on the grass (the meme sound); nobody wakes. The red one hops down neatly, helps... no, just
#      steps over him; the green one gets up and both stroll between the snoring guards.
T = CUTS[17]; n = N(17); EAVE = (0.5, 6.55, 1.75)
events.append((T + 0.42, "meme"))
sl = [("guard3", -1.2, 2.9, 1.5), ("guard2", 1.45, 3.0, -1.5), ("guard", -2.3, 3.6, 1.5), ("guard", 2.4, 3.4, 0)]
shot(17, f"castle|night=1|{MOON}", [card(c, n, (x, 0, z), step((0, "blink")), seed=170 + j, rkeys=[(0, r)] if r else None, snore=0.0 if r else None, droop=0 if r else 1,
                                        pose=None if r else step((0, "x"))) for j, (c, x, z, r) in enumerate(sl)] + [
    card("ninja2", n, (0, 0, 0), step((0, "m_worried"), (0.3, "m_shock"), (1.05, "m_worried"), (1.35, "m_smirk")), step((0, -1), (0.3, 0)), seed=178,
         path=[(0, EAVE[0], EAVE[2]), (0.3, EAVE[0] - 0.15, EAVE[2]), (0.75, EAVE[0] - 0.35, EAVE[2] + 0.6), (1.2, EAVE[0] - 0.35, EAVE[2] + 0.6), (2.0, -0.3, 4.8)],
         ykeys=[(0, EAVE[1]), (0.3, EAVE[1], "hold"), (0.36, EAVE[1] + 0.15), (0.75, 0.0, "fall")],
         rkeys=[(0, 0), (0.36, 0), (0.75, 1.5, "fall"), (1.05, 1.5, "hold"), (1.25, 0)], walk=True),
    card("ninja", n, (0, 0, 0), step((0, ""), (0.4, "m_shock"), (0.9, "m_smirk")), step((0, 0), (0.45, -1), (1.1, 0)), seed=179,
         path=[(0, EAVE[0] + 0.9, EAVE[2]), (0.85, EAVE[0] + 0.9, EAVE[2]), (1.1, EAVE[0] + 0.7, EAVE[2] + 0.5), (2.0, 0.45, 5.0)],
         ykeys=[(0, EAVE[1]), (0.85, EAVE[1], "hold"), (0.92, EAVE[1] + 0.15), (1.1, 0.0, "fall")], hops=[(1.12, 0.0)], walk=True)],
    [0.6, 2.4, 13.5, 0.2, 3.2, 2.2, 46], [0.4, 1.7, 11.0, 0.1, 1.5, 3.4, 46])

# 18 · 36.46-40.1 "So, why does this keep happening? Well, it's called the circadian low."  The hall at 3 AM: glide over
#      officials slumped, servants asleep on the mats, a guard asleep standing.
n = N(18); hs = [("official", -1.3, -5.2, 1.5), ("servant", 1.3, -5.6, -1.5), ("guard", -1.35, -7.4, 0), ("official2", 1.35, -7.8, 0),
                 ("servant2", -1.3, -9.6, -1.5), ("official3", 1.3, -9.8, 1.5), ("guard3", 0.9, -11.0, 0)]
shot(18, "hall|night=1|mess=1", [card(c, n, (x, 0, z), drowsy(180 + j, 5) if r == 0 else step((0, "blink")), seed=180 + j, rkeys=[(0, r)] if r else None,
                                     snore=0.0 if r else None, droop=1 if x < 0 else -1) for j, (c, x, z, r) in enumerate(hs)],
     [0.0, 2.2, -2.6, 0, 0.6, -8.0, 50], [0.0, 1.9, -5.0, 0, 0.5, -10.0, 50])

# 19 · 40.1-44.96 "Your body runs on a clock. Between two and five in the morning, it hits rock bottom."  The painted
#      body-clock scroll: a little guard rides the red curve down and lands at the bottom between 2 and 5 (43.98).
def curvept(hr):
    al = 0.5 - 0.45 * math.cos(2 * math.pi * (hr - 3.5) / 24); u = (hr + 2) / 14
    return 0 - 0.48 + 0.96 * u, 1.5 - 0.62 + 1.12 * al
n = N(19); path, yk = [], []
for k in range(41):
    tt = 0.4 + 3.4 * k / 40; hr = -2 + 5.5 * smooth(k / 40); px, py = curvept(hr); path.append((tt, px, -7.2 + 0.03)); yk.append((tt, py - 0.01, "lin"))
shot(19, "hall|night=1|scroll=1", [card("guard", n, (path[0][1], yk[0][1], -7.17), step((0, "m_happy"), (1.6, "m_shock"), (3.9, "blink")), seed=190, scale=0.16, flat=True,
                                        path=path, ykeys=yk, rkeys=[(0, 0), (0.4, 0.5), (3.6, 0.5), (3.85, 0)], snore=4.1)],
     [0, 1.5, -4.9, 0, 1.5, -7.2, 46], [-0.1, 1.2, -5.9, -0.08, 1.05, -7.2, 40])

# 20 · 44.96-47.62 "Your body cools down, your brain slows down"  Close on one guard: he shivers and hugs himself cold,
#      then blinks slower and slower.
n = N(20); shot(20, "hall|night=1", [
    card("guard2", n, (0.0, 0, -8.2), step((0, "m_worried"), (1.4, "blink"), (1.75, "m_happy"), (2.1, "blink"), (2.6, "m_happy")), seed=201, shiver=(0, 1.4), droop=1)],
    [0.3, 1.5, -5.2, 0, 1.42, -8.2, 36], [0.25, 1.48, -5.7, 0, 1.4, -8.2, 34])

# 21 · 47.62-51.26 "and even the toughest guard can barely keep his eyes open."  Push in on the biggest guard: he fights
#      his lids (scowl, shut, jolt, shut...), loses, and topples asleep on "open".
n = N(21); shot(21, "hall|night=1", [
    card("guard", n, (0.0, 0, -8.0), step((0, "m_angry"), (0.9, "blink"), (1.3, "m_shock"), (1.55, "m_angry"), (2.1, "blink"), (2.45, "m_shock"), (2.65, "blink")), seed=211, droop=1,
         rkeys=[(0, 0), (2.75, 0), (3.2, 1.5, "fall")], snore=3.25, hops=[(1.3, 0.1)])],
    [0.0, 1.6, -4.4, 0, 1.45, -8.0, 40], [0.0, 1.45, -5.0, 0, 0.75, -8.0, 42])

# 22 · 51.26-54.74 "They crept down the hallway... slid open the shogun's door... and yawned."  Follow them down the night
#      corridor to the gold door; both stop and yawn huge.
n = N(22); shot(22, "corridor|night=1", [
    card("ninja", n, (0, 0, 0), step((0, "m_smirk"), (3.0, "talk_blink")), step((0, 0), (1.0, 1), (1.6, 0)), seed=221, walk=True, path=[(0, -0.3, -8.5), (2.7, -0.3, -14.6)], rkeys=[(0, 0), (3.0, 0), (3.3, -0.06)]),
    card("ninja2", n, (0, 0, 0), step((0, "m_worried"), (3.1, "talk_blink")), step((0, 0), (1.2, -1), (1.9, 0)), seed=222, walk=True, path=[(0, 0.3, -7.8), (2.75, 0.32, -14.2)], rkeys=[(0, 0), (3.1, 0), (3.4, 0.06)])],
    [0.2, 1.45, -4.2, 0, 1.2, -16.0, 46], [0.15, 1.4, -10.6, 0, 1.2, -17.0, 46])

# 23 · 54.74-56.8 "In the morning, the shogun woke up"  The bedroom, morning sun through the shoji: he sits up in the futon
#      and stretches (only his top half shows above the quilt).
n = N(23); shot(23, "bedroom", [
    card("shogun", n, (0.35, -0.95, -1.55), step((0, "blink"), (1.05, "talk_blink"), (1.6, "m_happy")), seed=231, pose=step((0, "nf")), ykeys=[(0, -0.95), (0.4, -0.95, "hold"), (1.2, -0.5)],
         rkeys=[(0, 0), (1.2, 0), (1.5, 0.05), (1.9, 0)])],
    [1.6, 1.15, 0.9, 0.35, 0.4, -1.4, 45], [1.35, 1.05, 0.5, 0.35, 0.45, -1.4, 43])

# 24 · 56.8-59.4 "to two ninjas snoring on his floor."  Down from the shogun to the floor: both ninjas asleep on the mats,
#      one hugging the treasure chest; the shogun stares.
n = N(24); shot(24, "bedroom", [
    card("shogun", n, (0.35, -0.5, -1.55), step((0, "m_shock")), step((0, 0), (1.2, -1)), seed=241, pose=step((0, "nf"))),
    card("ninja", n, (-0.05, 0, 0.6), step((0, "blink")), seed=242, rkeys=[(0, 1.5)], snore=0.0),
    card("ninja2", n, (-1.05, 0, 0.75), step((0, "blink")), seed=243, rkeys=[(0, 1.5)], snore=0.4)],
    [-0.4, 1.35, 1.0, 0.35, 0.85, -1.4, 45], [-1.6, 2.3, 1.6, -0.75, 0.2, -0.2, 56])

# 25 · 59.4-63.3 "Because at three in the morning, nobody is awake. Not even the ninjas."  Slow pull back to the wide room:
#      the shogun looks from one to the other; on "not even the ninjas" the red one opens his eyes, sees him, shuts them.
n = N(25); shot(25, "bedroom", [
    card("shogun", n, (0.35, -0.5, -1.55), step((0, "m_worried")), step((0, -1), (0.9, 0), (1.5, 1), (2.2, -1)), seed=251, pose=step((0, "nf"))),
    card("ninja", n, (-0.05, 0, 0.6), step((0, "blink"), (2.55, "m_shock"), (3.1, "blink")), seed=252, rkeys=[(0, 1.5)]),
    card("ninja2", n, (-1.05, 0, 0.75), step((0, "blink")), seed=253, rkeys=[(0, 1.5)], snore=0.0)],
    [-1.75, 2.4, 1.5, -0.65, 0.25, -0.35, 58], [-2.1, 2.8, 1.72, -0.6, 0.4, -0.6, 64], ease="lin")

json.dump(shots, open(KIT + "shots.json", "w")); json.dump(events, open(KIT + "events.json", "w"))
print("shots", len(shots), "frames", F[-1])
