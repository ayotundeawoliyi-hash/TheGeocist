"""Style study: the cop from Rick's Clips' furniture short, drawn with our kit, beside their frame.
Run: python3 cop_study.py OUT_PREFIX REFERENCE_FRAME"""
import sys, math
import make_oranges as O, make_characters as M, ricks_eyes as R, hats as HT, coats as C
from make_characters import INK, mix
import cairosvg
from PIL import Image

def police_shirt(base, f, star="#f4c430"):
    """their cop's shirt: two chest pockets with flaps, a placket line down the middle, a gold star near the
    shoulder, a black belt with a square gold buckle"""
    dark = mix(base, INK, 0.40)
    def draw(cx, t, w, h, s):
        out = ""
        for side in (-1, 1):
            out += C.pocket(cx + side*w*0.31 - w*0.15, t + h*0.26, w*0.30, h*0.22, base, s, True, None)
        out += C._line(f"M {cx:.1f} {t+h*0.04:.1f} L {cx:.1f} {t+h*0.86:.1f}", s, dark, 3.0, 0.85)
        by = t + h*0.80
        out += f'<rect x="{cx - w*1.2:.1f}" y="{by:.1f}" width="{w*2.4:.1f}" height="{h*0.085:.1f}" fill="#16121c"/>'
        out += f'<rect x="{cx - w*0.11:.1f}" y="{by - h*0.012:.1f}" width="{w*0.22:.1f}" height="{h*0.11:.1f}" rx="{2*s:.1f}" fill="#f2c94c" stroke="{INK}" stroke-width="{3*s:.1f}"/>'
        out += HT._star(cx + w*0.38, t + h*0.17, w*0.15, star, s, 0.15)      # on the shoulder, over the pocket
        return out
    return draw

# their cop, measured on the 1080x1920 frame against the head outline's width (625 px there): eyes 0.090 wide and
# 0.096 tall below the lid, centres 0.27 apart; lid lines 0.19 long; brows 0.18 long and 0.04 thick, 0.18 above
# the lid (the raised one 0.23, arched); mouth a flat pill 0.29 wide, 0.05 tall, 0.235 below the lid; the
# features are a softer plum (#3d313d) than the outline
FEATURE = "#3b2f3c"
def cop_face(x, y, W, H, s, f):
    keep = R.EYE, R.EX, R.BROW_HW, R.BROW_UP, R.LID_K, R.LID_ARCH
    R.EYE, R.EX, R.BROW_HW, R.BROW_UP, R.LID_K, R.LID_ARCH = 1.18, 0.136, 0.058, 0.12, 1.82, 0.004
    try:
        ye = y + H*R.EYE_Y; my = y + H*R.MOUTH_Y + 0.014*W
        out = R.eyes(x, ye, W, f, "open", 0.18, brows=())         # eyes and lids; the brows are drawn below
        We = W*R.EYE
        for side in (-1, 1):                                      # their brows: thick in the middle, tapering ends
            tilt, lift, arch = (0.27, 0.043, 0.008) if side == f else (0.34, 0.0, 0.0035)
            bx = x + side*R.EX*W
            by = ye - R.BROW_UP*We - 0.052*We - lift*We
            hw = R.BROW_HW*We + 0.012*We
            T = 0.034*We
            top, bot = [], []
            for i in range(21):
                u = i/20; xx = bx - side*hw + side*2*hw*u
                yy = by + (-tilt*0.03*We)*(1 - u) + (tilt*0.03*We)*u - arch*We*2*4*u*(1 - u)
                th = T*(0.60 + 0.40*math.sin(math.pi*u))/2
                top.append((xx, yy - th)); bot.append((xx, yy + th))
            pts = top + bot[::-1]
            out += f'<path d="{M.poly(pts)}" fill="{M.INK}"/>'
            for (ax, ay), (bx_, by_) in ((top[0], bot[0]), (top[-1], bot[-1])):      # round ends
                out += f'<circle cx="{(ax + bx_)/2:.1f}" cy="{(ay + by_)/2:.1f}" r="{(by_ - ay)/2:.1f}" fill="{M.INK}"/>'
        mw, mh = 0.262*W, 0.030*W                                 # a flat lens with round ends, as thick top as bottom
        d = (f"M {x - mw/2:.1f} {my:.1f} Q {x:.1f} {my - mh:.1f} {x + mw/2:.1f} {my:.1f} "
             f"Q {x:.1f} {my + mh:.1f} {x - mw/2:.1f} {my:.1f} Z")
        out += f'<path d="{d}" fill="{FEATURE}" stroke="{FEATURE}" stroke-width="{0.026*W:.1f}" stroke-linejoin="round"/>'
    finally:
        R.EYE, R.EX, R.BROW_HW, R.BROW_UP, R.LID_K, R.LID_ARCH = keep
    return out.replace(M.INK, FEATURE)

COP = dict(id="cop", rest=(0.30, 0.0), mouth="flat", seed=401, face_dir=1, torso="#2f5bd0", pants="#1c2440",
           build="stocky", scale=O.S, hat=HT.police_cap(), torso_extra=police_shirt("#2f5bd0", 1), gloves=False,
           eyes=O.eyes_plain, poses=["hips"], faces=["neutral"], talk=False)
COP.update(O.LEGS)

if __name__ == "__main__":
    out, ref = sys.argv[1], sys.argv[2]
    parts = [O.body_inner(COP, "hips", 400, 1030, cop_face, True)[0]]
    svg = M.svg_doc("".join(parts), 800, 1150, bg="#f3f0ea")
    cairosvg.svg2png(bytestring=svg.encode(), write_to=out + "_cop.png", output_width=1200)
    ours = Image.open(out + "_cop.png").convert("RGB")
    theirs = Image.open(ref).convert("RGB")
    T = 1100
    a = theirs.resize((int(theirs.width*T/theirs.height), T), Image.LANCZOS)
    b = ours.resize((int(ours.width*T/ours.height), T), Image.LANCZOS)
    S = Image.new("RGB", (a.width + b.width + 30, T + 20), "white"); S.paste(a, (10, 10)); S.paste(b, (a.width + 20, 10))
    S.save(out + "_vs.png"); print(out + "_vs.png")
