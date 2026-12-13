"""Cast for "Why Perfect Boilers Don't Work" (the steamboat short), drawn with the same generator and rules as the
ice-oranges cast (oranges-short/chars/make_oranges.py, imported here unchanged): white bean heads, plum ink, barrel
torsos, arms from the shoulder, round ball hands, straight thick stick legs, Rick's eyes and brows on every face,
hair on everyone (no hats, no bald heads, no glasses), men only, no hand or held thing over the face.

Cast:
  eng     the youngest engineer (hero): blue work shirt under bib overalls, brown quiff, round rookie eyes. Holds the
          hand drill (hook) and the little lead plug he made.
  owner   his boat's owner: maroon suit, gold watch chain, dark slicked hair and a dark moustache. The only one who
          talks ("You put a hole in my boat?" mad; "Even your plug can't keep up." pleased).
  rival   the captain of the perfect boat: crisp white jacket, slicked black hair, smug.
  stoker1, stoker2  the perfect boat's stokers: sooty undershirt / work shirt with braces, shovels of coal.
  miner   the richest miner alive: purple frock coat, gold bow tie and chain, grey hair and goatee; holds the contract.
Run:  python3 make_steam.py [ids...]  ->  steamboat-short/chars/sprites/*.png + sprites.json (+ lineup.png)
"""
import os, sys, json, math
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, "/home/user/thegeocist/oranges-short/chars")
import make_oranges as MO
import make_characters as M
import coats as C
import ricks_eyes as R
import hats as HT
from make_characters import INK, mix, poly, catmull, ink_ring
sys.path.insert(0, HERE)
import sb_detail as SD

MO.OUT = f"{HERE}/sprites"
MO.MANIFEST = f"{HERE}/sprites.json"
S = MO.S
DOWN = MO.DOWN
# the owner talks while mad: a stern talk set too (his brows down, the same three talk mouths)
R.TEETH_STYLE = "full"     # the railroad grins: a full row of big teeth
R.SMIRK_STYLE = "rail"     # and its smirk: one short tapered stroke rising to the side
for _k in ("stern", "angry", "rage"):
    if _k not in R.TALK_KINDS: R.TALK_KINDS.append(_k)

# ---------------- poses (left arm, right arm) in screen sides; right-facing figures reach with the right arm ----------------
MO.POSE.update({
    "drill":   (((0.46, 0.50), (0.18, 0.40)), ((0.60, 0.46), (0.74, 0.44))),     # brace drill held level, bit forward (faces right)
    "plug":    (DOWN, ((0.66, 0.12), (0.80, -0.20))),                              # the little plug held up beside the head (faces right)
    "shovel":  (((0.46, 0.52), (0.10, 0.44)), ((0.56, 0.58), (0.66, 0.78))),      # shovel of coal, blade low and forward (faces right)
    "contract": (((0.62, 0.40), (0.88, 0.30)), DOWN),                             # paper held out to the left (faces left)
    "point_l": (((0.74, 0.16), (1.12, 0.02)), DOWN),                              # point to the left (faces left)
    "fist_l":  (((0.66, 0.14), (0.78, -0.16)), DOWN),                             # a fist raised on the facing side (faces left)
})

# ---------------- garments: the detail pass lives in sb_detail.py (stitched straps and braces, flap pockets, seams,
# collars and lapels, neckerchief, belts and buckles, cuffs, smooth watch chains with fobs, pins, folds) ----------------
# ---------------- face extras ----------------
def dark_moustache(x, y, W, H, s, f):
    """the owner's moustache, drawn like Rick's train passenger: a small dark handlebar between the eyes and the mouth,
    two arms that dip a little and curl up into a hook at the tips. It sits 0.45 eye-gaps under the eye line;
    the owner's mouths are lowered (mouth_drop) so the whole mouth shows under it. Detail pass: bolder (the arms twice
    as thick at the root, tapering into the curls) with two short darker hair strokes on each arm."""
    E = R.ES*W
    my = y + H*R.EYE_Y + 0.45*E; cx = x - f*R.MOUTH_DX*E; out = ""
    ctrl = [(0.000, -0.003), (0.030, 0.006), (0.064, 0.012), (0.096, 0.008), (0.120, -0.006), (0.131, -0.024), (0.124, -0.040), (0.108, -0.043), (0.099, -0.033)]
    for side in (-1, 1):
        cl = catmull([(cx + side*u*W, my + v*W) for u, v in ctrl], 6)
        n = len(cl); left, right = [], []
        for i, (px, py) in enumerate(cl):
            t = i/(n - 1)
            w = (0.054*(1 - t)**0.85 + 0.007)*W/2
            qx, qy = cl[min(n - 1, i + 1)]; ox, oy = cl[max(0, i - 1)]
            dx, dy = qx - ox, qy - oy; L = math.hypot(dx, dy) or 1
            nx, ny = -dy/L, dx/L
            left.append((px + nx*w, py + ny*w)); right.append((px - nx*w, py - ny*w))
        pts = left + right[::-1]
        out += f'<path d="{poly(pts + pts[:1])}" fill="#2b1d22" stroke="{INK}" stroke-width="{2.4*s:.1f}" stroke-linejoin="round"/>'
        for a, b in ((0.10, 0.34), (0.30, 0.55)):             # two short strand strokes along the arm, a shade lighter
            i0, i1 = int(a*(n - 1)), int(b*(n - 1))
            out += f'<path d="M {cl[i0][0]:.1f} {cl[i0][1] - 0.004*W:.1f} L {cl[i1][0]:.1f} {cl[i1][1] - 0.003*W:.1f}" stroke="#5a4450" stroke-width="{1.8*s:.1f}" stroke-linecap="round" opacity="0.85"/>'
    return out

def miner_goatee(x, y, W, H, s, f):
    """the miner's grey goatee: a pointed tuft hanging from the chin, well below the mouth (never mistaken for a tongue).
    Detail pass: shaped like a combed goatee: full cheeks of beard under the lip that narrow into a point with a little
    twist toward the facing side; a lighter grey on the lit side, darker strand lines running down to the tip"""
    gx, gy = x + f*W*0.01, y + H*0.335
    ctrl = [(-21, -1), (-8, 2), (8, 2), (21, -1), (19, 12), (11, 24), (5, 33), (9*1.0, 40), (-1, 37), (-6, 27), (-15, 16)]
    pts = catmull([(gx + f*u*s, gy + v*s) for u, v in ctrl], 8)
    if f < 0: pts = pts[::-1]
    out = f'<path d="{poly(pts)}" fill="#a29dae"/>'
    cid = f"gt{int(gx)}{int(gy)}"
    det = f'<path d="M {gx - f*16*s:.1f} {gy + 2*s:.1f} Q {gx - f*12*s:.1f} {gy + 20*s:.1f} {gx + f*1*s:.1f} {gy + 34*s:.1f}" stroke="#cdc9d6" stroke-width="{6*s:.1f}" fill="none" stroke-linecap="round" opacity="0.8"/>'
    for a, b, q in ((-9, 2, 0.5), (0, 8, 0.6), (9, 13, 0.55)):
        det += f'<path d="M {gx + f*a*s:.1f} {gy + 5*s:.1f} Q {gx + f*(a*0.6 + 1)*s:.1f} {gy + 20*s:.1f} {gx + f*(b*q + 3)*s:.1f} {gy + 31*s:.1f}" stroke="#6f6a7b" stroke-width="{2.2*s:.1f}" fill="none" stroke-linecap="round"/>'
    out += f'<clipPath id="{cid}"><path d="{poly(pts)}"/></clipPath><g clip-path="url(#{cid})">{det}</g>'
    return out + ink_ring(pts, 4.2*s, 0.3)

# ---------------- props in the hands ----------------
def drill_svg(hl, hr, s, f):
    """a hand brace: a round wooden knob at the back hand, a steel crank bent round the front hand, the chuck and a
    long bit pointing forward"""
    (x0, y0), (x1, y1) = hl, hr
    steel, dk, wood = "#b4bac2", "#6c7279", "#9c6634"
    tip = (x1 + f*120*s, y1 - 4*s); chuck = (x1 + f*52*s, y1 - 2*s)
    bend = [(x0, y0), (x0 + f*30*s, y0 - 2*s), (x0 + f*40*s, y0 + 34*s), (x1 - f*8*s, y1 + 34*s), (x1, y1), chuck]
    d = "M " + " L ".join(f"{px:.1f} {py:.1f}" for px, py in bend)
    out = f'<path d="{d}" stroke="{INK}" stroke-width="{13*s:.1f}" fill="none" stroke-linejoin="round"/>'
    out += f'<path d="{d}" stroke="{steel}" stroke-width="{7*s:.1f}" fill="none" stroke-linejoin="round"/>'
    out += f'<path d="M {chuck[0]:.1f} {chuck[1]:.1f} L {tip[0]:.1f} {tip[1]:.1f}" stroke="{INK}" stroke-width="{8*s:.1f}" fill="none" stroke-linecap="round"/>'
    out += f'<path d="M {chuck[0]:.1f} {chuck[1]:.1f} L {tip[0]:.1f} {tip[1]:.1f}" stroke="{dk}" stroke-width="{4*s:.1f}" fill="none" stroke-linecap="round"/>'
    out += f'<rect x="{min(chuck[0], chuck[0] - f*26*s) :.1f}" y="{chuck[1]-9*s:.1f}" width="{26*s:.1f}" height="{18*s:.1f}" rx="{4*s:.1f}" fill="{steel}" stroke="{INK}" stroke-width="{3*s:.1f}"/>'
    out += f'<ellipse cx="{x0 - f*10*s:.1f}" cy="{y0:.1f}" rx="{13*s:.1f}" ry="{20*s:.1f}" fill="{wood}" stroke="{INK}" stroke-width="{3.5*s:.1f}"/>'
    out += f'<ellipse cx="{x1 - f*2*s:.1f}" cy="{y1 + 34*s:.1f}" rx="{9*s:.1f}" ry="{12*s:.1f}" fill="{wood}" stroke="{INK}" stroke-width="{3*s:.1f}"/>'
    return out

def plug_svg(x, y, s, f):
    """the little fusible plug: a brass hex head, a threaded body and the dull grey lead core showing at the end"""
    out = f'<g transform="rotate({-12*f} {x:.1f} {y:.1f})">'
    out += f'<rect x="{x-15*s:.1f}" y="{y-34*s:.1f}" width="{30*s:.1f}" height="{30*s:.1f}" rx="{3*s:.1f}" fill="#d0a24a" stroke="{INK}" stroke-width="{3.2*s:.1f}"/>'
    out += f'<path d="M {x-15*s:.1f} {y-24*s:.1f} L {x+15*s:.1f} {y-24*s:.1f}" stroke="#a87a2c" stroke-width="{2*s:.1f}"/>'
    out += f'<rect x="{x-10*s:.1f}" y="{y-58*s:.1f}" width="{20*s:.1f}" height="{25*s:.1f}" fill="#c69a46" stroke="{INK}" stroke-width="{3*s:.1f}"/>'
    for k in range(4): out += f'<path d="M {x-10*s:.1f} {y-(54-k*6)*s:.1f} L {x+10*s:.1f} {y-(52-k*6)*s:.1f}" stroke="#8a6524" stroke-width="{1.6*s:.1f}"/>'
    out += f'<ellipse cx="{x:.1f}" cy="{y-58*s:.1f}" rx="{8*s:.1f}" ry="{3.5*s:.1f}" fill="#8d929c" stroke="{INK}" stroke-width="{2*s:.1f}"/>'
    return out + "</g>"

def shovel_svg(hl, hr, s, f):
    """a coal shovel: the ash handle from the back hand down through the front hand to a steel blade heaped with three
    lumps of coal"""
    (x0, y0), (x1, y1) = hl, hr
    dx, dy = x1 - x0, y1 - y0; L = math.hypot(dx, dy); ux, uy = dx / L, dy / L
    grip = (x0 - ux*30*s, y0 - uy*30*s); neck = (x1 + ux*40*s, y1 + uy*40*s)
    out = f'<path d="M {grip[0]:.1f} {grip[1]:.1f} L {neck[0]:.1f} {neck[1]:.1f}" stroke="{INK}" stroke-width="{12*s:.1f}" stroke-linecap="round"/>'
    out += f'<path d="M {grip[0]:.1f} {grip[1]:.1f} L {neck[0]:.1f} {neck[1]:.1f}" stroke="#b07a46" stroke-width="{6.5*s:.1f}" stroke-linecap="round"/>'
    px, py = -uy, ux
    bw, bl = 40*s, 62*s
    a = (neck[0] + px*bw*0.6, neck[1] + py*bw*0.6); b = (neck[0] - px*bw*0.6, neck[1] - py*bw*0.6)
    c_ = (b[0] + ux*bl - px*bw*0.25, b[1] + uy*bl - py*bw*0.25); d_ = (a[0] + ux*bl + px*bw*0.25, a[1] + uy*bl + py*bw*0.25)
    out += f'<path d="{poly([a, b, c_, d_, a])}" fill="#8d939c" stroke="{INK}" stroke-width="{4*s:.1f}" stroke-linejoin="round"/>'
    mx, my = (a[0] + b[0] + c_[0] + d_[0]) / 4, (a[1] + b[1] + c_[1] + d_[1]) / 4
    for k, (ox, oy, r) in enumerate([(-14, -10, 15), (8, -16, 13), (2, 2, 12)]):
        pts = [(mx + ox*s + r*s*math.cos(t)*(1 + 0.18*math.sin(3*t + k)), my + oy*s + r*s*0.8*math.sin(t)) for t in [i/7*6.283 for i in range(7)]]
        out += f'<path d="{poly(pts + pts[:1])}" fill="#26222a" stroke="{INK}" stroke-width="{2.5*s:.1f}"/>'
        out += f'<path d="M {mx+(ox-r*0.4)*s:.1f} {my+(oy-r*0.3)*s:.1f} L {mx+(ox+r*0.1)*s:.1f} {my+(oy-r*0.5)*s:.1f}" stroke="#6a6474" stroke-width="{2*s:.1f}"/>'
    return out

def contract_svg(x, y, s, f):
    """the contract: a cream sheet with handwriting lines, a big title line and one red wax seal with a ribbon"""
    out = f'<g transform="rotate({8*f} {x:.1f} {y:.1f})">'
    out += f'<rect x="{x-44*s:.1f}" y="{y-70*s:.1f}" width="{88*s:.1f}" height="{116*s:.1f}" rx="{3*s:.1f}" fill="#f3e8cc" stroke="{INK}" stroke-width="{4*s:.1f}"/>'
    out += f'<path d="M {x-30*s:.1f} {y-54*s:.1f} L {x+30*s:.1f} {y-54*s:.1f}" stroke="#5a4232" stroke-width="{5*s:.1f}" stroke-linecap="round"/>'
    for k in range(5):
        yy = y + (-36 + k*13)*s; x1 = x + (30 if k % 2 else 18)*s
        out += f'<path d="M {x-32*s:.1f} {yy:.1f} Q {x-6*s:.1f} {yy-3*s:.1f} {x1:.1f} {yy:.1f}" stroke="#8a7560" stroke-width="{2.2*s:.1f}" fill="none" stroke-linecap="round"/>'
    out += f'<path d="M {x+14*s:.1f} {y+30*s:.1f} L {x+8*s:.1f} {y+56*s:.1f} M {x+22*s:.1f} {y+30*s:.1f} L {x+28*s:.1f} {y+56*s:.1f}" stroke="#b8322a" stroke-width="{5*s:.1f}"/>'
    out += f'<circle cx="{x+18*s:.1f}" cy="{y+26*s:.1f}" r="{12*s:.1f}" fill="#c0392b" stroke="{INK}" stroke-width="{3*s:.1f}"/>'
    return out + "</g>"

_ORIG = MO.body_inner
# props rendered in Blender (sb_items.py) and pasted into the hand by sb_cards.composite instead of drawn here; the
# hand positions (base px) go into the manifest so the compositor knows where the fist is
REAL = set(os.environ.get("REAL_PROPS", "plug").split(","))
HANDS = {}
def body_inner(c, pose, cx=MO.CX, oy=MO.FOOT, face=None, hat=False):
    body, g = _ORIG(c, pose, cx, oy, face, hat)
    body = SD.dress(c, pose, cx, oy, body)          # cuffs / rolled sleeves, trouser stripes, the rag
    seat = pose.startswith("seat_"); arm = pose[5:] if seat else pose
    if arm not in ("drill", "plug", "shovel", "contract"): return body, g
    cc = dict(c); cc["leg_len"] = MO.same_height(c, seat)
    hs = MO.hands(cc, arm, cx, oy); s = cc["scale"]; f = cc.get("face_dir", 1)
    hl, hr = hs[0][2], hs[1][2]
    HANDS.setdefault(c["id"], {})[pose] = dict(hand_l=[round(hl[0], 1), round(hl[1], 1)], hand_r=[round(hr[0], 1), round(hr[1], 1)])
    ball = lambda p: f'<circle cx="{p[0]:.1f}" cy="{p[1]:.1f}" r="{M.HAND_R*s:.1f}" fill="{INK}"/>'
    if arm == "drill": extra = drill_svg(hl, hr, s, f) + ball(hl) + ball(hr)
    elif arm == "plug": extra = ("" if "plug" in REAL else plug_svg(hr[0], hr[1] - 6*s, s, f)) + ball(hr)
    elif arm == "shovel": extra = shovel_svg(hl, hr, s, f) + ball(hl) + ball(hr)
    else: extra = contract_svg(hl[0] - 30*s, hl[1] - 6*s, s, f) + ball(hl)
    return body + extra, g
MO.body_inner = body_inner

# ---------------- the cast ----------------
FACES = MO.ALL_FACES
BASIC = ["rest", "point", "cross", "hips", "both_up", "shrug", "present", "wave"]
CAST = [
    dict(id="eng", rest=(0.0, 0.0), mouth="flat", look="determined", seed=511, face_dir=1, torso="#5b8fd0", pants="#2f3d5c", build="slim", scale=S,
         hat=SD.eng_hair("#7a4a2c"), torso_extra=SD.overalls("#5b8fd0", "#34507e", 1), eyes=MO.eyes_round, sleeves=("wrist", "#5b8fd0", None),
         show="plug", poses=BASIC + ["drill", "plug", "pointup"] + MO.WALK, faces=FACES, talk=False),
    dict(id="owner", rest=(0.25, 0.0), mouth="flat", look="stern", acc=dark_moustache, mouth_drop=0.22, seed=512, face_dir=-1, torso="#7a2f45", pants="#3a2732", build="chubby", scale=S,
         hat=SD.owner_hair("#3a2730"), torso_extra=SD.owner_suit("#7a2f45", -1), eyes=MO.eyes_stern, sleeves=("wrist", "#7a2f45", "#f4efe4"),
         show="point_l", poses=BASIC + ["point_l", "fist_l"] + MO.WALK, faces=FACES + ["rage"], talk=True),
    # the owner gone purple with rage (Rick's boss on "You're wrecking my railroad": the whole head violet, brows down,
    # the mouth flapping, white steam puffs popping off his head (the puffs are added by sb_plan.py))
    dict(id="ownerp", rest=(0.25, 0.0), mouth="flat", look="rage", acc=dark_moustache, mouth_drop=0.22, seed=512, face_dir=-1, torso="#7a2f45", pants="#3a2732", build="chubby", scale=S,
         skin="#8f47c6", hat=SD.owner_hair("#3a2730"), torso_extra=SD.owner_suit("#7a2f45", -1), eyes=MO.eyes_stern, sleeves=("wrist", "#7a2f45", "#f4efe4"),
         show="fist_l", poses=["rest", "point_l", "fist_l", "hips"], faces=["rage", "angry", "stern", "neutral"], talk=True),
    dict(id="rival", rest=(0.2, 0.0), mouth="smirk", look="smug", seed=513, face_dir=-1, torso="#eceae4", pants="#1d2a5c", build="regular", scale=S,
         hat=SD.rival_hair("#2a2430"), torso_extra=SD.captain_jacket("#eceae4", -1), eyes=MO.eyes_plain,
         sleeves=("wrist", "#f1efe9", "#ffffff", SD.GOLD, 2), stripe=SD.GOLD,
         show="cross", poses=BASIC + ["point_l"] + MO.WALK, faces=FACES, talk=False),
    dict(id="stoker1", rest=(0.0, 0.0), mouth="flat", look="content", seed=514, face_dir=1, torso="#d8cfbd", pants="#3b3038", build="stocky", scale=S,
         hat=SD.stoker_spiky("#c4622d"), torso_extra=SD.stoker_shirt("#d8cfbd", 1, "#5a3a26", "#3b3038", seed=0), eyes=MO.eyes_plain,
         sleeves=("rolled", "#d8cfbd"),
         show="shovel", poses=BASIC + ["shovel"], faces=FACES, talk=False),
    dict(id="stoker2", rest=(0.0, 0.0), mouth="flat", look="blissful", seed=515, face_dir=1, torso="#8c6f58", pants="#2e2a33", build="regular", scale=S,
         hat=SD.stoker_bowl("#3e2c24"), torso_extra=SD.stoker_shirt("#8c6f58", 1, "#2a3b5c", "#2e2a33", belt="#2c211c", seed=1), eyes=MO.eyes_plain,
         sleeves=("rolled", "#8c6f58"), rag=True,
         show="shovel", poses=BASIC + ["shovel"], faces=FACES, talk=False),
    dict(id="miner", rest=(0.0, 0.0), mouth="flat", look="smile", acc=miner_goatee, seed=516, face_dir=-1, torso="#6a3fa0", pants="#2f2540", build="chubby", scale=S,
         hat=SD.miner_hair(), torso_extra=SD.miner_coat("#6a3fa0", -1), eyes=MO.eyes_plain, sleeves=("wrist", "#4a2b7a", "#f4efe4"),
         show="contract", poses=BASIC + ["contract", "point_l"], faces=FACES, talk=False),
]
# Rick's railroad legs: thin sticks close at the hip, a soft forward knee, and a short flat foot on the ground
# (the user: flat and short, about an eighth of a head width, a small round heel)
for _c in CAST: _c.update(MO.LEGS); _c.update(rick_feet=True, foot_len=0.13, toe_down=0, heel_r=0.45, hip=0.11, ankle=0.17, knee_bow=7, leg_w=11.0)

if __name__ == "__main__":
    os.makedirs(MO.OUT, exist_ok=True)
    only = sys.argv[1:]
    man = json.load(open(MO.MANIFEST)) if os.path.exists(MO.MANIFEST) and only else {}
    if "lineup" in only:
        MO.lineup(f"{HERE}/lineup.png", CAST); print("lineup"); sys.exit()
    for c in CAST:
        if only and not any(c["id"].startswith(p) for p in only): continue
        R.MOUTH_DROP = c.get("mouth_drop", 0.0)
        MO.build(c, 1.5, man); print("built", c["id"], flush=True)
        for pose, hd in HANDS.get(c["id"], {}).items():
            if pose in man[c["id"]]["bodies"]: man[c["id"]]["bodies"][pose].update(hd)
        R.MOUTH_DROP = 0.0
    json.dump(dict(sorted(man.items())), open(MO.MANIFEST, "w"), indent=1)
    MO.lineup(f"{HERE}/lineup.png", CAST)
    print("done")
