"""Rick's Clips faces.

Measured on their close-ups (the office boss, the worker, the smirking white head):
Eyes are plain UPRIGHT dark ovals (never slanted), about 0.10 x 0.14 of the head width, 0.15 head widths either side of
the face centre. At rest a straight lid line cuts the top off (their adults look calm, a little unimpressed).
EVERY face has brows: short THICK dark bars, gently arched, level at rest, about 0.15 W wide, one eye-height above the
eye, just under the hairline. Feelings move the brows: angry drops the inner ends, worried lifts them, skeptical raises one.
Happy closes the eyes into thick arcs (0.16 W wide) under higher brows; shock opens them into white rings with a dot.
Mouths are bold and solid black: a thin wide tapered crescent smile, a short dash, a smirk, an "o", a wide open D (no
tongue, no teeth), and for
nervous a tall white bar of gritted teeth in two rows (no toothy grins otherwise).
Features sit like an adult's (eyes mid-head, mouth well below): bunched low they read as a baby face, "cute".

Every function has the generator's face signature (x, y, W, H, s, f): face point, head width/height, scale, facing.
"""
import itertools, math
import make_characters as M
from make_characters import INK, stroke, mix, poly, ink_ring

DARK, TONGUE = M.DARK, M.TONGUE
_ids = itertools.count()
# measured on their close-ups against our head width W: their eyes, brows and mouths are ~1.4x the first pass
FEAT, MOUTH = 1.4, 1.7
# eye size on top of the part sizes below: the user asked for bigger eyes and mouths ("a bit small")
EYE = 1.3
# eye centres either side of the face centre (head widths); glasses and sunglasses use the same spacing
EX = 0.15
# the lid every resting face has (fraction of the eye cut off by a straight lid line)
REST_LID = 0.22
# where the features sit, as fractions of the head height from the face point the cast script passes (head centre
# + 0.08 H). Theirs are spread over the head like an adult's: eyes on the head's middle line, mouth ~0.2 H below.
# Features bunched low on a big round head read as a baby face ("cute"), which is not their look.
EYE_Y, MOUTH_Y = -0.08, 0.13
# brow half-length and the brow's rise above the eye centre (fractions of the eye scale We); a style study can set them
BROW_HW, BROW_UP = 0.068, 0.10
# the lid line's half length in eye radii, and how far its ends droop (fraction of We)
LID_K, LID_ARCH = 2.1, 0.0

# ---------------- parts ----------------
def _oval_eye(cx, cy, W, lid=0.0):
    """a plain upright solid oval (no slant, no lid at rest). lid > 0 = a STRAIGHT horizontal lid line across the
    eye, the oval cut off above it (0.45 unimpressed, 0.55 bored)"""
    rx, ry = 0.038*W, 0.055*W
    if lid <= 0:
        return f'<ellipse cx="{cx:.1f}" cy="{cy:.1f}" rx="{rx:.1f}" ry="{ry:.1f}" fill="{INK}"/>', cy - ry
    ly = cy - ry + lid*2*ry
    cid = f"rce{next(_ids)}"
    out = (f'<clipPath id="{cid}"><rect x="{cx-rx*2:.1f}" y="{ly:.1f}" width="{rx*4:.1f}" height="{ry*3:.1f}"/></clipPath>'
           f'<ellipse clip-path="url(#{cid})" cx="{cx:.1f}" cy="{cy:.1f}" rx="{rx:.1f}" ry="{ry:.1f}" fill="{INK}"/>')
    if LID_ARCH:   # a lid that droops a little at its ends (a style study sets it; the cast keeps the straight lid)
        out += stroke(f"M {cx-rx*LID_K:.1f} {ly + LID_ARCH*W:.1f} Q {cx:.1f} {ly - LID_ARCH*W:.1f} {cx+rx*LID_K:.1f} {ly + LID_ARCH*W:.1f}", 1, 0.022*W)
    else:
        out += stroke(f"M {cx-rx*LID_K:.1f} {ly:.1f} L {cx+rx*LID_K:.1f} {ly:.1f}", 1, 0.022*W)   # their lid: about twice the eye's width
    return out, ly

def _brow(cx, top, W, side, tilt=0.0, lift=0.0, arch=0.008):
    """a short THICK bar over the eye, gently arched, level at rest. tilt < 0 drops the inner end onto the eye
    (angry, determined), tilt > 0 raises it (worried); lift raises the whole bar (happy, surprised, skeptical)"""
    hw = BROW_HW*W
    y = top - 0.052*W - lift*W                     # a clear gap above the lid, like their kid's and chef's brows
    yi, yo = y - tilt*0.03*W, y + tilt*0.03*W
    xi, xo = cx - side*hw, cx + side*hw
    return (f'<path d="M {xi:.1f} {yi:.1f} Q {cx:.1f} {(yi+yo)/2 - arch*W*2:.1f} {xo:.1f} {yo:.1f}" stroke="{INK}" '
            f'stroke-width="{0.033*W:.1f}" stroke-linecap="round" fill="none"/>')

def _happy(cx, cy, W):
    hw = 0.062*W
    return (f'<path d="M {cx-hw:.1f} {cy+0.02*W:.1f} Q {cx:.1f} {cy-0.07*W:.1f} {cx+hw:.1f} {cy+0.02*W:.1f}" '
            f'stroke="{INK}" stroke-width="{0.032*W:.1f}" stroke-linecap="round" fill="none"/>')

def _wide(cx, cy, W, f):
    r = 0.068*W
    return (f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r:.1f}" fill="#ffffff" stroke="{INK}" stroke-width="{0.018*W:.1f}"/>'
            f'<circle cx="{cx+f*0.018*W:.1f}" cy="{cy+0.006*W:.1f}" r="{0.024*W:.1f}" fill="{INK}"/>')

def _chevron(cx, cy, W, side):
    a, b = 0.045*W, 0.034*W
    # "> <": each chevron points in toward the nose (the user: "> <", not "< >")
    return stroke(f"M {cx+side*a:.1f} {cy-b:.1f} L {cx-side*a*0.6:.1f} {cy:.1f} L {cx+side*a:.1f} {cy+b:.1f}", 1, 0.026*W)

def _cheek_eye(cx, cy, W, lift=0.35):
    """a grinning eye: the upright oval pushed up from below by the cheek (a soft upward arc cuts its bottom)"""
    rx, ry = 0.038*W, 0.055*W
    cut = cy + ry - lift*2*ry
    cid = f"rcg{next(_ids)}"
    d = (f"M {cx-rx*2:.1f} {cy-ry*2:.1f} L {cx+rx*2:.1f} {cy-ry*2:.1f} L {cx+rx*2:.1f} {cut+0.3*ry:.1f} "
         f"Q {cx:.1f} {cut-0.55*ry:.1f} {cx-rx*2:.1f} {cut+0.3*ry:.1f} Z")
    out = (f'<clipPath id="{cid}"><path d="{d}"/></clipPath>'
           f'<ellipse clip-path="url(#{cid})" cx="{cx:.1f}" cy="{cy:.1f}" rx="{rx:.1f}" ry="{ry:.1f}" fill="{INK}"/>')
    return out, cy - ry

def _closed(cx, cy, W):
    hw = 0.045*W
    return stroke(f"M {cx-hw:.1f} {cy:.1f} L {cx+hw:.1f} {cy:.1f}", 1, 0.022*W)

# ---------------- eyes + brows ----------------
def eyes(x, y, W, f, state="open", lid=0.0, brows=None, odd_brow=None):
    """both eyes. state: open | happy | wide | lol | closed. Brows always: brows = (tilt, lift) for both (level by
    default), odd_brow = (tilt, lift) for the facing-side brow alone (a raised skeptical brow)."""
    ex, out, We = EX*W, "", W*EYE
    if brows is None: brows = (0.0, 0.012 if state == "happy" else 0.0)
    for side in (-1, 1):
        cx = x + side*ex
        if state == "open":
            e, top = _oval_eye(cx, y, We, lid)
        elif state == "happy":
            e, top = _happy(cx, y, We), y - 0.03*We
        elif state == "wide":
            e, top = _wide(cx, y, We, f), y - 0.066*We
        elif state == "cheek":
            e, top = _cheek_eye(cx, y, We, lid if lid > 0 else 0.35)
        elif state == "lol":
            e, top = _chevron(cx, y, We, side), y - 0.034*We
        else:
            e, top = _closed(cx, y, We), y - 0.03*We
        out += e
        b = odd_brow if (odd_brow and side == f) else brows
        # their brows sit HIGH and at one height whatever the eyes do (measured on their chef and coaster kid:
        # brow ~0.18 head widths above the eye centre, with forehead showing between lid and brow; their cop in the
        # burglar short: brow-to-lid gap ~1.7-2 eye widths)
        if b: out += _brow(cx, y - BROW_UP*We, We, side, *b)
    return out

# ---------------- mouths ----------------
def _wedge(x, y, W, hw, thick, lift_l, lift_r, frown=False):
    """their mouth: a FILLED dark crescent, thick in the middle, tapering to round ends. lift_* raise each end
    (a smirk lifts one); frown flips it"""
    k = -1 if frown else 1
    yl, yr = y - k*lift_l*W, y - k*lift_r*W
    top = y + k*thick*W*0.35; bot = y + k*thick*W*1.75
    return (f'<path d="M {x-hw*W:.1f} {yl:.1f} Q {x:.1f} {top:.1f} {x+hw*W:.1f} {yr:.1f} Q {x:.1f} {bot:.1f} {x-hw*W:.1f} {yl:.1f} Z" '
            f'fill="{DARK}" stroke="{DARK}" stroke-width="{0.014*W:.1f}" stroke-linejoin="round"/>')

def _smile(x, y, W, f, w=0.085, depth=0.018):
    """their smile: a thin WIDE dark crescent, thickest in the middle, ends tapered and lifted"""
    return _wedge(x, y, W, w, max(depth, 0.016), 0.018, 0.018)

def _line(x, y, W, w=0.05, tilt=0.0):
    """a short flat mouth: a thick dash, slightly frowning"""
    return _wedge(x, y + 0.004*W, W, w, 0.012, -0.002 + tilt, -0.002 - tilt, frown=True)

def _smirk(x, y, W, f):
    """lopsided: the facing-side end curls up thick, the other end stays low and thin"""
    return (_wedge(x + f*0.012*W, y, W, 0.065, 0.024, 0.03 if f < 0 else -0.004, 0.03 if f > 0 else -0.004))

def _frown(x, y, W, w=0.05):
    return _wedge(x, y + 0.012*W, W, w, 0.02, -0.006, -0.006, frown=True)

def _grit(x, y, W, w=0.085, h=0.075):
    """gritted teeth for strain: a white bar, inked, with one bite line and a few tooth lines"""
    out = (f'<rect x="{x-w*W:.1f}" y="{y-h*W*0.5:.1f}" width="{2*w*W:.1f}" height="{h*W:.1f}" rx="{h*W*0.32:.1f}" '
           f'fill="#ffffff" stroke="{INK}" stroke-width="{0.016*W:.1f}"/>')
    out += stroke(f"M {x-w*W*0.92:.1f} {y:.1f} L {x+w*W*0.92:.1f} {y:.1f}", 1, 0.009*W)
    for k in (-0.6, -0.2, 0.2, 0.6):
        out += stroke(f"M {x+k*w*W:.1f} {y-h*W*0.45:.1f} L {x+k*w*W:.1f} {y+h*W*0.45:.1f}", 1, 0.009*W)
    return out

def _o(x, y, W, rx=0.022, ry=0.026):
    return f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{rx*W:.1f}" ry="{ry*W:.1f}" fill="{DARK}"/>'

def _open(x, y, W, w=0.075, h=0.07, tongue=False):
    """an open D-shaped mouth (flat top, round bottom), solid black like theirs: no tongue, no teeth"""
    hw, hh = w*W, h*W
    out = (f'<path d="M {x-hw:.1f} {y:.1f} Q {x:.1f} {y-0.012*W:.1f} {x+hw:.1f} {y:.1f} '
           f'Q {x+hw*0.9:.1f} {y+hh*1.1:.1f} {x:.1f} {y+hh:.1f} Q {x-hw*0.9:.1f} {y+hh*1.1:.1f} {x-hw:.1f} {y:.1f} Z" fill="{DARK}"/>')
    if tongue:
        out += f'<ellipse cx="{x:.1f}" cy="{y+hh*0.78:.1f}" rx="{hw*0.55:.1f}" ry="{hh*0.26:.1f}" fill="{TONGUE}"/>'
    return out

def _tall(x, y, W, w=0.04, h=0.075):
    return f'<ellipse cx="{x:.1f}" cy="{y+h*W*0.45:.1f}" rx="{w*W:.1f}" ry="{h*W*0.6:.1f}" fill="{DARK}"/>'

def _wavy(x, y, W):
    hw = 0.06*W; d = f"M {x-hw:.1f} {y:.1f}"
    for k in range(4):
        x1 = x - hw + (k+0.5)*hw/2; x2 = x - hw + (k+1)*hw/2
        d += f" Q {x1:.1f} {y+(0.014 if k % 2 else -0.014)*W:.1f} {x2:.1f} {y:.1f}"
    return stroke(d, 1, 0.016*W, DARK)

# ---------------- his expressions, measured (2026-12) ----------------
# Measured on their cop (the furniture short, head 625 px wide) and 16 face crops from their Shorts, against our faces
# rendered at the same size (scratchpad wf/expr: catalogue.json = theirs, ours.json = ours). Every number below is in
# HEAD widths W (the head outline's width), not the eye scale We the parts above use.
# - the eyes are 0.27 W apart (centre to centre); ours were 0.30
ES = 0.27
# - lid line: 0.21 W long with its round caps, 0.032 W thick, its middle 0.009 W higher than its ends (it arches; ours was
#   straight); the dark oval (0.099 x 0.143 W, the old size) hangs under it and is cut by the lid's curve
LID_LEN, LID_T, LID_ARC = 0.21, 0.032, 0.009
OVAL_RX, OVAL_RY = 0.0494, 0.0715
# - the oval slides under the fixed lid toward where he looks: 0.07 lid lengths per unit of gaze (his 0.05-0.10)
GAZE_K = 0.07
# - brows taper: thickness T(u) = Tmid*(0.60 + 0.40 sin(pi u)) with round ends, which measures 0.70 end/middle like his
#   (0.68-0.72; ours were uniform, 0.97), 0.20 W long, middle 0.011 W above the chord; at rest the inner ends lift
#   7 degrees and the far-side brow (3/4 view) sits 0.035 W higher (his cop 0.05, crop 01 0.058)
BROW_L, BROW_T, BROW_TAPER, BROW_ARC = 0.20, 0.045, 0.60, 0.011
FAR_UP = 0.035
# - ring eyes: 0.25 W across, wall 0.031 W, white inside, ONE solid pupil 0.075 W pushed 0.30 inner radii toward the look
#   (ours were 0.198 W with a 0.022 W wall); at ES 0.27 the rings keep a 0.02 W white gap, so they never read as glasses
RING_D, RING_WALL, PUPIL_D = 0.25, 0.031, 0.075
# - closed eyes: one thick line 0.23 W x 0.042 W, a very shallow U (middle 0.006 W lower than the ends), sitting where
#   the lid comes down to (0.016 W under the eye centre); the half blink leaves a 0.03 W slit of oval under the lid
SHUT_L, SHUT_T, SHUT_SAG, SHUT_Y, HALF_DEPTH = 0.23, 0.042, 0.006, 0.016, 0.03
# - under a hat the brows are lowered (then flattened) to stay under the brim, keeping this much forehead over the eye
BROW_GAP = 0.03

def depth_of(lid):
    """the oval's visible depth under the lid (head widths) for the old lid fraction: 0.22 -> 0.096 (his cop 0.096)"""
    return 0.143*(1 - lid) - LID_T/2

def _lid_eye(cx, cy, W, f, d, g=1.0, L=LID_LEN, T=LID_T, arc=LID_ARC, rx=OVAL_RX, ry=OVAL_RY):
    """his half-lid eye: the dark oval cut by an arched lid line, the oval shifted g*0.07 lid lengths toward the look.
    d = visible depth of the oval under the lid. Returns (svg, top of the lid line)."""
    ox = cx + f*g*GAZE_K*L*W
    yc = cy + ry*W - d*W - T*W/2                     # the lid's centre line at its middle
    hp, a = (L - T)/2*W, arc*W
    y0, ctl = yc + a, yc - a                         # ends; control point (the curve's middle lands on yc)
    cid = f"rcl{next(_ids)}"; e = 3*T*W
    out = (f'<clipPath id="{cid}"><path d="M {cx-hp-e:.1f} {y0:.1f} L {cx-hp:.1f} {y0:.1f} Q {cx:.1f} {ctl:.1f} {cx+hp:.1f} {y0:.1f} '
           f'L {cx+hp+e:.1f} {y0:.1f} L {cx+hp+e:.1f} {cy+3*ry*W:.1f} L {cx-hp-e:.1f} {cy+3*ry*W:.1f} Z"/></clipPath>'
           f'<ellipse clip-path="url(#{cid})" cx="{ox:.1f}" cy="{cy:.1f}" rx="{rx*W:.1f}" ry="{ry*W:.1f}" fill="{INK}"/>'
           f'<path d="M {cx-hp:.1f} {y0:.1f} Q {cx:.1f} {ctl:.1f} {cx+hp:.1f} {y0:.1f}" stroke="{INK}" stroke-width="{T*W:.1f}" '
           f'stroke-linecap="round" fill="none"/>')
    return out, yc - T*W/2

def _ring_eye(cx, cy, W, f, D=RING_D, wall=RING_WALL, pD=PUPIL_D, off=0.30, ang=-20.0):
    """his shock eye: a thick dark ring, white inside, one solid pupil off-centre. off = pupil offset in inner radii,
    ang = its direction in degrees (0 = toward the facing side, + = up)"""
    r, Ri, a = (D - wall)/2*W, (D/2 - wall)*W, math.radians(ang)
    px, py = cx + f*math.cos(a)*off*Ri, cy - math.sin(a)*off*Ri
    return (f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r:.1f}" fill="#ffffff" stroke="{INK}" stroke-width="{wall*W:.1f}"/>'
            f'<circle cx="{px:.1f}" cy="{py:.1f}" r="{pD/2*W:.1f}" fill="{INK}"/>'), cy - D/2*W

def _full_eye(cx, cy, W, f, rx=0.06, ry=0.085, oy=-0.005, bar=False):
    """a full upright oval (oh, worried: 0.12 x 0.17 W, his 0.114-0.131 x 0.153-0.187); worried adds his floating lid bar,
    0.20 x 0.032 W, 0.006 W above the oval"""
    ocy = cy + oy*W; ox = cx + f*0.008*W
    out = f'<ellipse cx="{ox:.1f}" cy="{ocy:.1f}" rx="{rx*W:.1f}" ry="{ry*W:.1f}" fill="{INK}"/>'
    top = ocy - ry*W
    if bar:
        T, hp, a = LID_T*W, (0.20 - LID_T)/2*W, LID_ARC*W
        yc = top - 0.006*W - T/2
        out += (f'<path d="M {cx-hp:.1f} {yc+a:.1f} Q {cx:.1f} {yc-a:.1f} {cx+hp:.1f} {yc+a:.1f}" stroke="{INK}" '
                f'stroke-width="{T:.1f}" stroke-linecap="round" fill="none"/>')
        top = yc - T/2
    return out, top

def _slit_eye(cx, cy, W, f):
    """his narrowest look (ref 05): a long lid bar 0.23 x 0.033 W and, after a 0.008 W gap, a flat slit 0.115 x 0.055 W"""
    T, hp, a = 0.033*W, (0.23 - 0.033)/2*W, 0.008*W
    sy = cy + (OVAL_RY - 0.005 - 0.0275)*W                      # the slit's bottom where the ovals' bottoms are
    yc = sy - 0.0275*W - 0.008*W - T/2
    return (f'<ellipse cx="{cx:.1f}" cy="{sy:.1f}" rx="{0.0575*W:.1f}" ry="{0.0275*W:.1f}" fill="{INK}"/>'
            f'<path d="M {cx-hp:.1f} {yc+a:.1f} Q {cx:.1f} {yc-a:.1f} {cx+hp:.1f} {yc+a:.1f}" stroke="{INK}" '
            f'stroke-width="{T:.1f}" stroke-linecap="round" fill="none"/>'), yc - T/2

def _shut_eye(cx, cy, W, f, L=SHUT_L, T=SHUT_T, sag=SHUT_SAG):
    """closed: one thick dark line, a very shallow U"""
    hp, ys = (L - T)/2*W, cy + SHUT_Y*W
    return (f'<path d="M {cx-hp:.1f} {ys:.1f} Q {cx:.1f} {ys+2*sag*W:.1f} {cx+hp:.1f} {ys:.1f}" stroke="{INK}" '
            f'stroke-width="{T*W:.1f}" stroke-linecap="round" fill="none"/>'), ys - T*W/2

def _tbrow(cx, side, W, ymid, tilt, T=BROW_T, L=BROW_L, arch=BROW_ARC, taper=BROW_TAPER):
    """his brow: a tapered dark bar with round ends. ymid = the middle of its centre line; tilt = degrees the INNER end
    rises (+ worried / at rest, - angry); arch = how much the middle stands above the chord. Returns (svg, top y, bottom y)."""
    Lp = (L - T*taper)*W; tn = math.tan(math.radians(tilt))
    pts = []
    for i in range(25):
        u = i/24
        x = cx - side*Lp/2 + side*Lp*u                             # u = 0 at the inner end (toward the nose)
        y = ymid + arch*W - tn*Lp*(0.5 - u) - arch*W*4*u*(1 - u)
        pts.append((x, y, T*W*(taper + (1 - taper)*math.sin(math.pi*u))/2))
    top, bot = [], []
    for i, (x, y, h) in enumerate(pts):
        a, b = pts[max(0, i - 1)], pts[min(len(pts) - 1, i + 1)]
        dx, dy = b[0] - a[0], b[1] - a[1]; n = math.hypot(dx, dy) or 1.0
        nx, ny = dy/n, -dx/n                                       # a unit normal
        if ny > 0: nx, ny = -nx, -ny                               # pointing up the screen
        top.append((x + nx*h, y + ny*h)); bot.append((x - nx*h, y - ny*h))
    r0 = T*W*taper/2
    out = f'<path d="{poly(top + bot[::-1])}" fill="{INK}"/>'
    for x, y, _ in (pts[0], pts[-1]):
        out += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r0:.1f}" fill="{INK}"/>'
    ys = [p[1] for p in top + bot] + [pts[0][1] - r0, pts[-1][1] - r0, pts[0][1] + r0, pts[-1][1] + r0]
    return out, min(ys), max(ys)

def _brow_fit(cx, side, W, eye_top, b, ceil_y=None, L=BROW_L, taper=BROW_TAPER):
    """place a brow b = (h, tilt, T, arch): its centre line's middle h head widths over the eye's top. Under a hat
    (ceil_y = the lowest y the brim leaves free) it moves down, and if the forehead runs out it flattens, never under it."""
    h, tilt, T, arch = b
    svg, y0, y1 = _tbrow(cx, side, W, eye_top - h*W, tilt, T, L, arch, taper)
    if ceil_y is None or y0 >= ceil_y: return svg
    for _ in range(10):
        svg, y0, y1 = _tbrow(cx, side, W, eye_top - h*W, tilt, T, L, arch, taper)
        dy = ceil_y - y0
        if y1 + dy <= eye_top - BROW_GAP*W: break
        tilt *= 0.8; arch *= 0.8
    return _tbrow(cx, side, W, eye_top - h*W + max(0.0, ceil_y - y0), tilt, T, L, arch, taper)[0]

def _B(h, tilt, T=BROW_T, arch=BROW_ARC): return (h, tilt, T, arch)

def spec(kind, rest_lid=0.0):
    """the eyes and brows of a reaction: (eye kind, eye options, near brow, far brow). The far brow is on the facing
    side (side == f: the 3/4 view turns the face that way). Brow h = height of the brow's middle over the eye's top
    (his measure); tilt = inner end up, degrees. Sources: cop = their cop, NN = face crop NN."""
    L = rest_lid if rest_lid > 0 else REST_LID
    d0 = depth_of(L)
    N, F = _B(0.167, 7.0), _B(0.167 + FAR_UP, 7.0)                 # cop: 0.167 / 0.216, inner ends up 7.4 / 7.7
    STERN = dict(T=0.055, arch=0.012)
    if kind == "neutral":     return "lid", dict(d=d0), N, F
    if kind == "unimpressed": return "lid", dict(d=depth_of(max(L, 0.40))), _B(0.14, 4.0), _B(0.15, 4.0)   # 11: low, near level
    if kind == "bored":       return "lid", dict(d=depth_of(max(L, 0.55))), _B(0.14, 3.0), _B(0.15, 3.0)
    if kind in ("smirk", "one_brow"):                                # 08, 10, the chef: one brow down flat, the other up
        return "lid", dict(d=d0), _B(0.06, -3.0, BROW_T, 0.0), _B(0.19, 0.0, 0.038, 0.014)
    if kind == "suspicious":  return "lid", dict(d=depth_of(max(L, 0.35))), _B(0.167, 0.0), _B(0.17, -10.0)
    if kind == "oh":          return "full", dict(), _B(0.15, 6.0), _B(0.17, 6.0)
    if kind in ("stunned", "wow"): return "ring", dict(off=0.30, ang=-20.0), _B(0.14, 6.5), _B(0.155, 6.5)   # 02
    if kind == "scream":      return "ring", dict(off=0.30, ang=-20.0), _B(0.14, 22.0), _B(0.155, 22.0)
    if kind == "look_up":     return "ring", dict(off=0.40, ang=25.0), _B(0.15, -4.0), _B(0.165, 0.0)    # 04
    if kind == "alarmed":                                            # 06: pinpoint pupils, low V brows
        return "ring", dict(D=0.26, wall=0.033, pD=0.045, off=0.37, ang=-45.0), _B(0.06, -13.0, 0.048, 0.010), _B(0.10, -13.0, 0.048, 0.010)
    if kind == "nervous":     return "ring", dict(D=0.24, wall=0.030, pD=0.07, off=0.0), _B(0.14, 19.5), _B(0.155, 19.5)   # 16
    if kind in ("angry", "stern"):                                   # 01, 03: half-lid, brows down 12 deg to the nose
        return "lid", dict(d=0.10), _B(0.13, -12.0, **STERN), _B(0.18, -12.0, **STERN)
    if kind == "yell":        return "lid", dict(d=depth_of(0.45)), _B(0.11, -20.0, **STERN), _B(0.16, -20.0, **STERN)  # the squint
    if kind == "determined":  return "lid", dict(d=0.125), _B(0.15, -8.0, 0.05), _B(0.18, -8.0, 0.05)    # 13
    if kind == "worried":     return "worried", dict(), _B(0.16, 30.0, 0.055, 0.009), _B(0.19, 30.0, 0.055, 0.009)   # 14
    if kind == "slit":        return "slit", dict(), _B(0.20, -5.0, 0.05), _B(0.23, -5.0, 0.05)        # 05
    if kind in ("eyes_shut", "smug"): return "shut", dict(), _B(0.18, 0.0, BROW_T, 0.013), _B(0.20, 0.0, BROW_T, 0.013)  # 12, 15
    if kind in ("content", "giggle", "laugh", "big_laugh", "blissful"): return "happy", dict(), _B(0.175, 4.0), _B(0.195, 4.0)
    if kind == "lol":         return "lol", dict(), _B(0.153, 0.0), _B(0.17, 0.0)
    if kind == "smile":       return "lid", dict(d=depth_of(L*0.6)), _B(0.175, 7.0), _B(0.205, 7.0)
    if kind == "happy":       return "plain", dict(), _B(0.155, 5.0), _B(0.175, 5.0)
    if kind == "grin":        return "cheek", dict(), _B(0.16, 3.0), _B(0.18, 3.0)
    return "lid", dict(d=d0), N, F                                   # neutral, blink and anything else

def _eye(et, cx, cy, W, f, side, o):
    We = W*EYE
    if et == "lid":     return _lid_eye(cx, cy, W, f, **o)
    if et == "ring":    return _ring_eye(cx, cy, W, f, **o)
    if et == "full":    return _full_eye(cx, cy, W, f)
    if et == "worried": return _full_eye(cx, cy, W, f, bar=True)
    if et == "slit":    return _slit_eye(cx, cy, W, f)
    if et == "shut":    return _shut_eye(cx, cy, W, f)
    if et == "happy":   return _happy(cx, cy, We), cy - 0.03*We
    if et == "lol":     return _chevron(cx, cy, We, side), cy - 0.034*We
    if et == "cheek":   return _cheek_eye(cx, cy, We, 0.33)
    return _lid_eye(cx, cy, W, f, d=2*OVAL_RY, arc=0.0, T=0.0001) if et == "plain" else _oval_eye(cx, cy, We, 0)

def face_eyes(x, y, W, f, kind, rest_lid=0.0, ceil=None, blink=None):
    """both eyes and brows of a reaction, at the eye line (x, y). ceil = (left, right): how far over the eye centre the
    hat's brim leaves room on each side of the screen (head widths); None = no hat. blink: None | "half" | "shut" keeps
    this reaction's brows where they are and closes its eyes (the half blink leaves a 0.03 W slit under the lid)."""
    et, o, nb, fb = spec(kind, rest_lid)
    out = ""
    for side in (-1, 1):
        cx = x + side*ES/2*W
        e, top = _eye(et, cx, y, W, f, side, o)                    # the brows sit on the OPEN eye's top
        if blink == "shut":
            e = _shut_eye(cx, y, W, f)[0]
        elif blink == "half":
            if et in ("worried", "full"): e = _lid_eye(cx, y + -0.005*W, W, f, d=HALF_DEPTH, g=0.0, L=0.20, rx=0.06, ry=0.085)[0]
            else: e = _lid_eye(cx, y, W, f, d=HALF_DEPTH, g=o.get("g", 1.0))[0]
        out += e
        c = None if ceil is None else y - (ceil[0] if side < 0 else ceil[1])*W
        out += _brow_fit(cx, side, W, top, fb if side == f else nb, c)
    return out

# reactions with their own blink frames (held long; the brows and mouth stay through the blink)
BLINK_KINDS = ["neutral", "unimpressed", "one_brow", "stern", "worried", "smirk", "angry", "suspicious", "smile", "oh", "bored"]
# reactions a talker can hold through a line (talk_<kind>_<0|1|2>: these eyes and brows, the talk mouths unchanged)
TALK_KINDS = ["one_brow", "unimpressed", "worried", "wow", "eyes_shut"]
# the new reactions borrow these reactions' mouths (no new mouth drawings)
MOUTH_OF = {"slit": "bored", "alarmed": "oh", "worried": "unimpressed"}
CHIN_UP = 0.065                                                     # smug: the face slides up 0.065 W (the chef's chin-up)

# ---------------- the reactions (the names the generator's library uses) ----------------
def rest_mouth(kind, x, y, W, f):
    """the resting mouth: deadpan by default (their adults rarely smile at rest)"""
    if kind == "smirk": return _smirk(x, y, W, f)
    if kind == "frown": return _frown(x, y, W, 0.05)
    return _line(x, y, W, 0.055)

def face_mouth(kind, mouth, mx, my, Wm, W, f):
    """the mouth of each reaction: EXACTLY the drawings of the first library (the user: keep the mouths)"""
    kind = MOUTH_OF.get(kind, kind)
    if kind == "unimpressed": return _frown(mx, my, Wm, 0.042)
    if kind == "bored":       return _line(mx, my, Wm, 0.06)
    if kind == "smirk":       return _smirk(mx, my, Wm, f)
    if kind == "suspicious":  return _line(mx + f*0.02*W, my, Wm, 0.03)
    if kind == "oh":          return _o(mx, my + 0.01*W, Wm)
    if kind == "stunned":     return _o(mx, my + 0.012*W, Wm, 0.018, 0.03)
    if kind == "wow":         return _open(mx, my - 0.01*W, Wm, 0.05, 0.07)
    if kind == "scream":      return _tall(mx, my - 0.02*W, Wm, 0.045, 0.1)
    if kind == "yell":        return _open(mx, my - 0.015*W, Wm, 0.08, 0.08)
    if kind == "nervous":     return _grit(mx, my, Wm)
    if kind == "content":     return _smile(mx, my, Wm, f)
    if kind == "giggle":      return _open(mx, my - 0.005*W, Wm, 0.05, 0.04)
    if kind == "laugh":       return _open(mx, my - 0.012*W, Wm, 0.085, 0.075)
    if kind == "big_laugh":   return _open(mx, my - 0.02*W, Wm, 0.11, 0.10)
    if kind == "blissful":    return _open(mx, my - 0.005*W, Wm, 0.055, 0.05)
    if kind == "lol":         return _open(mx, my - 0.015*W, Wm, 0.08, 0.08)
    if kind == "angry":       return _frown(mx, my, Wm, 0.05)
    if kind == "neutral":     return _line(mx, my, Wm, 0.045)
    if kind == "smile":       return _wedge(mx, my, Wm, 0.07, 0.018, 0.014, 0.014)
    if kind == "happy":       return _open(mx, my - 0.008*W, Wm, 0.075, 0.05)
    if kind == "grin":        return _wedge(mx, my, Wm, 0.11, 0.034, 0.036, 0.036)
    return rest_mouth(mouth, mx, my, Wm, f)                         # blink, one_brow, stern, eyes_shut, look_up ...

def _split(kind):
    """'blink_half_stern' -> ('stern', 'half'); 'blink_neutral' -> ('neutral', 'shut'); 'blink' -> ('neutral', 'shut')
    with the resting mouth (the old blink)"""
    if kind == "blink": return "neutral", "shut", True
    if kind == "blink_half": return "neutral", "half", True
    if kind.startswith("blink_half_"): return kind[11:], "half", False
    if kind.startswith("blink_"): return kind[6:], "shut", False
    return kind, None, False

def face(kind, rest_lid=0.0, rest_tilt=0.0, mouth="flat", ceil=None):
    """a reaction as a face function. rest_lid / rest_tilt / mouth = the character's own resting lids, brows, mouth;
    ceil = the room under the hat (face_eyes). Kinds: the first library's names (same mouths), his new ones (one_brow,
    stern, slit, alarmed, look_up, worried, eyes_shut, determined, smug) and blink_<kind> / blink_half_<kind>."""
    base, blink, rest = _split(kind)
    def fn(x, y, W, H, s, f):
        my = y + H*MOUTH_Y; mx = x + f*0.01*W; y = y + H*EYE_Y
        Wm = W*MOUTH
        c = ceil
        if base == "smug":                                          # the chin goes up: the whole face slides up
            dy = CHIN_UP*W; my -= dy; y -= dy
            if c is not None: c = (c[0] - CHIN_UP, c[1] - CHIN_UP)
        out = face_eyes(x, y, W, f, base, rest_lid, c, blink)
        return out + (rest_mouth(mouth, mx, my, Wm, f) if rest else face_mouth(base, mouth, mx, my, Wm, W, f))
    return fn

def expr_eyes(kind, rest_lid=0.0, rest_tilt=0.0, ceil=None):
    """a reaction's eyes and brows alone, for talk_face(): a talker keeps his expression through the line"""
    def fn(x, y, W, H, s, f):
        return face_eyes(x, y + H*EYE_Y, W, f, kind, rest_lid, ceil)
    return fn

def talk_eyes(rest_lid=0.0, rest_tilt=0.0, ceil=None):
    """the character's own resting eyes, for talk_face()"""
    return expr_eyes("neutral", rest_lid, rest_tilt, ceil)

# ---------------- glasses on the same eye line (accessories stay on in every reaction) ----------------
def glasses(x, y, W, H, s, f):
    """round wire glasses sized to these eyes: a ring per eye, a bridge, a faint glass tint"""
    ex, y = ES/2*W, y + H*EYE_Y
    r, th = 0.112*W, 0.022*W
    out = ""
    for side in (-1, 1):
        out += (f'<circle cx="{x+side*ex:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="#ffffff" fill-opacity="0.10" '
                f'stroke="{INK}" stroke-width="{th:.1f}"/>')
    out += stroke(f"M {x-ex+r:.1f} {y-0.01*W:.1f} Q {x:.1f} {y-0.04*W:.1f} {x+ex-r:.1f} {y-0.01*W:.1f}", 1, th*0.9)
    return out

def sunglasses(x, y, W, H, s, f):
    """dark flat-topped lenses over these eyes, with a small shine"""
    ex, y = ES/2*W, y + H*EYE_Y
    hw, top, bot = 0.112*W, y - 0.088*W, y + 0.092*W
    out = ""
    for side in (-1, 1):
        cx = x + side*ex
        out += (f'<path d="M {cx-hw:.1f} {top:.1f} L {cx+hw:.1f} {top:.1f} Q {cx+hw*0.95:.1f} {bot:.1f} {cx:.1f} {bot:.1f} '
                f'Q {cx-hw*0.95:.1f} {bot:.1f} {cx-hw:.1f} {top:.1f} Z" fill="#141018" stroke="{INK}" stroke-width="{0.02*W:.1f}"/>')
        out += stroke(f"M {cx-hw*0.55:.1f} {top+0.025*W:.1f} L {cx-hw*0.15:.1f} {top+0.025*W:.1f}", 1, 0.016*W, "#ffffff")
    out += stroke(f"M {x-ex+hw:.1f} {top+0.02*W:.1f} Q {x:.1f} {top:.1f} {x+ex-hw:.1f} {top+0.02*W:.1f}", 1, 0.022*W)
    return out

def talk_face(eyes_fn, state, mouth="flat"):
    """lip-flap frames with the character's own eyes: 0 closed (their resting mouth), 1 half open, 2 open"""
    def fn(x, y, W, H, s, f):
        my = y + H*MOUTH_Y; mx = x + f*0.01*W; Wm = W*MOUTH
        out = eyes_fn(x, y, W, H, s, f)
        if state == 0: return out + rest_mouth(mouth, mx, my, Wm, f)
        if state == 1: return out + f'<ellipse cx="{mx:.1f}" cy="{my+0.012*W:.1f}" rx="{0.045*Wm:.1f}" ry="{0.026*Wm:.1f}" fill="{DARK}"/>'
        return out + _open(mx, my - 0.012*W, Wm, 0.065, 0.065)
    return fn

# ---------------- hair (no bald heads: the user's rule; older men get grey hair) ----------------
def _cubic(p0, c1, c2, p3, n=24):
    return [((1-t)**3*p0[0] + 3*(1-t)**2*t*c1[0] + 3*(1-t)*t*t*c2[0] + t**3*p3[0],
             (1-t)**3*p0[1] + 3*(1-t)**2*t*c1[1] + 3*(1-t)*t*t*c2[1] + t**3*p3[1]) for t in [k/n for k in range(n+1)]]

def hair(color, part=1, style=None, rise=0.0):
    """their hair, measured on the boss, the "Japan" guy and the office pair: a cap over the skull that comes DOWN the
    temples to about eye level, a hairline with character (a fringe sweeping diagonally from high on one side to low
    on the other, or two curtains splitting at a side part for the older men), and a few long parallel strand bands
    that follow the flow (lighter bands on dark hair, darker on grey). style: "sweep" | "part" | "bowl"
    (default: "part" for grey, "sweep" otherwise). part = +1 puts the high side / part on the facing side."""
    style = style or ("part" if color.lower() in ("#a39fae",) else "sweep")
    grey = style == "part"
    band = mix(color, INK, 0.30) if grey else mix(color, "#ffffff", 0.22)
    hi = mix(color, "#ffffff", 0.30)
    def draw(cx, hcy, W, H, s, f, hp):
        k = part*f                                                     # +1: high side / part on screen right
        P = lambda u, v: (cx + k*u*W, hcy + (v - rise*(1 - min(1.0, abs(u)/0.55)) if v < 0 else v)*H)   # rise lifts the hairline over the brows
        side_y = hcy + 0.02*H
        arc = [(cx + (x-cx)*1.04, hcy + (y-hcy)*1.04) for x, y in hp if y < side_y]
        arc.sort(key=lambda q: math.atan2(q[1]-(hcy+0.3*H), q[0]-cx))  # screen left end -> over the top -> right end
        L, Rt = arc[0], arc[-1]
        hi_end, lo_end = (Rt, L) if k > 0 else (L, Rt)               # ends on the high side and the low side
        if style == "part":
            A = P(0.10, -0.33)                                         # the part's point on the hairline
            edge = _cubic(hi_end, P(0.44, -0.16), P(0.20, -0.24), A) + _cubic(A, P(0.04, -0.20), P(-0.20, -0.20), lo_end)[1:]
            strands = [_cubic(P(0.11, -0.40 - 0.07*q), P(0.0, -0.30 - 0.07*q), P(-0.30, -0.27 - 0.06*q), P(-0.50, -0.06 - 0.10*q)) for q in range(3)]
            strands += [_cubic(P(0.13, -0.42 - 0.06*q), P(0.24, -0.33 - 0.06*q), P(0.40, -0.24 - 0.05*q), P(0.52, -0.08 - 0.08*q)) for q in range(2)]
        elif style == "bowl":
            edge = _cubic(hi_end, P(0.40, -0.28), P(-0.40, -0.28), lo_end)
            strands = [_cubic(P(0.42, -0.14 - 0.09*q), P(0.30, -0.36 - 0.08*q), P(-0.30, -0.36 - 0.08*q), P(-0.42, -0.14 - 0.09*q)) for q in range(3)]
        else:                                                          # sweep
            edge = _cubic(hi_end, P(0.40, -0.34), P(-0.06, -0.26), lo_end)
            strands = [_cubic(P(0.44, -0.18 - 0.08*q), P(0.34, -0.42 - 0.06*q), P(-0.10, -0.36 - 0.07*q), P(-0.48, -0.10 - 0.09*q)) for q in range(3)]
        if k < 0: edge = edge[::-1]
        shape = arc + (edge[::-1] if edge[0][0] < edge[-1][0] else edge)  # close the cap: right end back to the left end
        cid = f"rh{int(cx)}{int(hcy)}{int(W)}{abs(hash((color, style, part))) % 99999}"
        out = f'<path d="{poly(shape)}" fill="{color}"/>'
        out += f'<clipPath id="{cid}"><path d="{poly(shape)}"/></clipPath><g clip-path="url(#{cid})">'
        out += f'<ellipse cx="{cx+k*0.05*W:.1f}" cy="{hcy-0.40*H:.1f}" rx="{0.30*W:.1f}" ry="{0.07*H:.1f}" fill="{hi}" opacity="0.35"/>'
        for q, st in enumerate(strands):
            d = "M " + " L ".join(f"{x:.1f} {y:.1f}" for x, y in st)
            out += stroke(d, s, 3.4 if q % 2 == 0 else 2.6, band)
        out += '</g>' + ink_ring(shape, 8.5*s, 0.45)
        if style == "part":                                            # the part: an ink line from the crown to the point
            A = P(0.10, -0.33); C0 = P(0.16, -0.52)
            out += stroke(f"M {C0[0]:.1f} {C0[1]:.1f} Q {cx+k*0.11*W:.1f} {hcy-0.42*H:.1f} {A[0]:.1f} {A[1]:.1f}", s, 4.2)
        return out
    return draw

def hair_under(hat, color, part=1, style=None):
    """hair under a hat: the hair cap is drawn first, the hat over it, so the hair shows at the temples"""
    h = hair(color, part, style)
    def draw(cx, hcy, W, H, s, f, hp):
        return h(cx, hcy, W, H, s, f, hp) + hat(cx, hcy, W, H, s, f, hp)
    return draw
