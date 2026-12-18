"""Characters drawn like the reference mayor: a tall bell body, a round head,
thin ink legs, soft painted shading, a light rim along one edge, round 3D boots
and a slight hand-drawn wobble. Rendered by Chromium (render_svg.js) for the filters.

Units: head about 206 wide, centre (0, 0), +y down. Characters face viewer-left.
"""
import os, sys, subprocess

INK = "#18151C"
SW = 10.5
VB = (-230, -190, 460, 780)
HERE = os.path.dirname(os.path.abspath(__file__))


def mix(a, b, t):
    a = [int(a[i:i + 2], 16) for i in (1, 3, 5)]
    b = [int(b[i:i + 2], 16) for i in (1, 3, 5)]
    return "#" + "".join(f"{round(x + (y - x) * t):02x}" for x, y in zip(a, b))


def ink(w=SW):
    return f'stroke="{INK}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round"'


class Doc:
    def __init__(self, cid, seed=3):
        self.cid, self.defs, self.body, self.n = cid, [], [], 0
        self.defs.append(
            f'<filter id="{cid}_wob" x="-10%" y="-10%" width="120%" height="120%">'
            f'<feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="{seed}"/>'
            f'<feDisplacementMap in="SourceGraphic" scale="3.2" xChannelSelector="R" yChannelSelector="G"/></filter>')
        for s in (2, 5, 9, 14):
            self.defs.append(f'<filter id="{cid}_b{s}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="{s}"/></filter>')

    def blur(self, s):
        return f'filter="url(#{self.cid}_b{s})"'

    def uid(self, s):
        self.n += 1
        return f"{self.cid}_{s}{self.n}"

    def lin(self, stops, x1=0, y1=0, x2=1, y2=0):
        i = self.uid("g")
        st = "".join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in stops)
        self.defs.append(f'<linearGradient id="{i}" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}">{st}</linearGradient>')
        return f"url(#{i})"

    def rad(self, stops, cx=0.4, cy=0.35, r=0.7):
        i = self.uid("r")
        st = "".join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in stops)
        self.defs.append(f'<radialGradient id="{i}" cx="{cx}" cy="{cy}" r="{r}">{st}</radialGradient>')
        return f"url(#{i})"

    def clip(self, shape):
        i = self.uid("c")
        self.defs.append(f'<clipPath id="{i}">{shape}</clipPath>')
        return i

    def add(self, s):
        self.body.append(s)

    def svg(self, scale=1.0):
        x, y, w, h = VB
        return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w*scale:.0f}" height="{h*scale:.0f}" '
                f'viewBox="{x} {y} {w} {h}"><defs>{"".join(self.defs)}</defs>'
                f'<g filter="url(#{self.cid}_wob)">{"".join(self.body)}</g></svg>')


# ------------------------------------------------------------------ shapes

def bell(top, bot, wt, wb, rt=22, sag=12):
    """Mayor-style body: narrow rounded top, straight flaring sides, round hem."""
    a, b = wt / 2, wb / 2
    return (f"M {-a+rt},{top} L {a-rt},{top} Q {a},{top} {a+2},{top+rt} "
            f"L {b-2},{bot-30} Q {b+2},{bot+2} {b-34},{bot+4} "
            f"Q 0,{bot+sag+4} {-b+34},{bot+4} Q {-b-2},{bot+2} {-b+2},{bot-30} "
            f"L {-a-2},{top+rt} Q {-a},{top} {-a+rt},{top} Z")


def painted(d, path, color, rim="#ffffff", rim_op=0.75, folds=(), dark_side=-1, inner=None):
    """Fill a shape with soft painted shading: base, soft dark side, folds, light rim."""
    cid = d.clip(f'<path d="{path}"/>')
    dark, lite = mix(color, INK, 0.45), mix(color, "#ffffff", 0.22)
    d.add(f'<g clip-path="url(#{cid})">')
    d.add(f'<path d="{path}" fill="{color}"/>')
    # soft darker half on the shadow side, soft light on the other
    d.add(f'<rect x="{-300 if dark_side < 0 else 30}" y="-400" width="270" height="1400" fill="{dark}" opacity="0.55" {d.blur(14)}/>')
    d.add(f'<rect x="{-20 if dark_side < 0 else -250}" y="-400" width="120" height="1400" fill="{lite}" opacity="0.35" {d.blur(14)}/>')
    for x, y0, y1 in folds:
        d.add(f'<path d="M {x},{y0} Q {x+3},{(y0+y1)/2} {x-2},{y1}" fill="none" stroke="{lite}" stroke-width="3" opacity="0.55" {d.blur(2)}/>')
        d.add(f'<path d="M {x+5},{y0+10} Q {x+8},{(y0+y1)/2} {x+3},{y1}" fill="none" stroke="{dark}" stroke-width="4" opacity="0.5" {d.blur(2)}/>')
    if inner:
        inner(d)
    # light rim inside the outline on the lit edge (reference: white rim on the robe's right side)
    d.add(f'<path d="{path}" fill="none" stroke="{rim}" stroke-width="7" opacity="{rim_op}" '
          f'transform="translate({-9*dark_side*-1 if False else 9},{-7})" {d.blur(2)}/>')
    d.add(f'<path d="{path}" fill="none" stroke="{INK}" stroke-width="16" opacity="0.35" transform="translate(-6,8)" {d.blur(5)}/>')
    d.add('</g>')
    d.add(f'<path d="{path}" fill="none" {ink()}/>')


def leg(d, pts, w=9.5):
    (ax, ay), (bx, by), (cx, cy) = pts
    d.add(f'<path d="M {ax},{ay} Q {bx},{by} {cx},{cy}" fill="none" stroke="{INK}" stroke-width="{w}" stroke-linecap="round"/>')


def arm(d, pts, w=9):
    leg(d, pts, w)


def hand(d, x, y, r=19):
    g = d.rad([(0, "#5A5662"), (0.45, "#2A2730"), (1, "#0F0D12")], cx=0.38, cy=0.32, r=0.75)
    d.add(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{g}" {ink(4)}/>')
    d.add(f'<ellipse cx="{x-r*0.32}" cy="{y-r*0.38}" rx="{r*0.28}" ry="{r*0.16}" fill="#ffffff" opacity="0.55" transform="rotate(-25 {x-r*0.32} {y-r*0.38})" {d.blur(2)}/>')


def boot(d, x, top, color="#1E1C22", w=58, h=74, toe=1):
    """Round 3D boot like the reference: a shaded column, an opening on top,
    a toe pushing forward at the bottom, a soft shine."""
    dark, mid, lite = mix(color, "#000000", 0.4), mix(color, "#ffffff", 0.18), mix(color, "#ffffff", 0.38)
    g = d.lin([(0, dark), (0.3, lite), (0.55, mid), (1, dark)])
    bot = top + h
    toe_x = x - toe * 10
    path = (f"M {x-w/2+6},{top+8} Q {x-w/2},{top+8} {x-w/2},{top+20} L {x-w/2-2},{bot-22} "
            f"Q {toe_x-w/2-8},{bot-14} {toe_x-w/2-4},{bot-4} Q {toe_x-w/2},{bot+4} {toe_x},{bot+4} "
            f"L {x+w/2-6},{bot+4} Q {x+w/2+2},{bot+2} {x+w/2+2},{bot-12} L {x+w/2},{top+20} "
            f"Q {x+w/2},{top+8} {x+w/2-6},{top+8} Z")
    d.add(f'<path d="{path}" fill="{g}" {ink(6.5)}/>')
    # opening on top (the leg goes into it)
    d.add(f'<ellipse cx="{x}" cy="{top+10}" rx="{w/2-3}" ry="9" fill="{mix(color, "#ffffff", 0.1)}" {ink(4.5)}/>')
    d.add(f'<ellipse cx="{x}" cy="{top+12}" rx="{w/2-12}" ry="4.5" fill="{dark}"/>')
    # shine and sole
    d.add(f'<path d="M {x-w*0.18},{top+26} L {x-w*0.2},{bot-18}" stroke="#ffffff" stroke-width="5" opacity="0.5" stroke-linecap="round" {d.blur(2)}/>')
    d.add(f'<path d="M {toe_x-w/2+2},{bot-3} L {x+w/2-4},{bot-3}" stroke="{lite}" stroke-width="2.5" opacity="0.6"/>')


def head(d):
    cid = d.clip('<circle cx="0" cy="0" r="103"/>')
    d.add(f'<g clip-path="url(#{cid})"><circle cx="0" cy="0" r="103" fill="#FBFAFC"/>'
          f'<circle cx="10" cy="9" r="104" fill="none" stroke="#B9B4C6" stroke-width="30" opacity="0.8" {d.blur(9)}/>'
          f'<circle cx="-30" cy="-34" r="40" fill="#ffffff" opacity="0.9" {d.blur(14)}/></g>')
    return cid


def head_line(d):
    d.add(f'<circle cx="0" cy="0" r="103" fill="none" {ink()}/>')


def soft_brow(d, x, y, ang, w=20, color="#8E8A94", t=11):
    import math
    dx, dy = math.cos(ang) * w, math.sin(ang) * w
    d.add(f'<path d="M {x-dx},{y-dy} L {x+dx},{y+dy}" stroke="{color}" stroke-width="{t}" stroke-linecap="round"/>')
    d.add(f'<path d="M {x-dx},{y-dy} L {x+dx},{y+dy}" stroke="#ffffff" stroke-width="{t*0.3}" stroke-linecap="round" opacity="0.35" transform="translate(-1,-2)"/>')


def angry_eye(d, x, y, side, w=22, h=27, lid=42, slant=10):
    """Reference eye: a thick slanted lid line with a narrow black drop hanging under it."""
    t = slant * side          # side -1: the eye on viewer-left, lid rises outward
    ly0, ly1 = y - t * 0.5, y + t * 0.5
    def ly(xx):
        return ly0 + (ly1 - ly0) * (xx - (x - lid / 2)) / lid
    a, b = x - w / 2, x + w / 2
    d.add(f'<path d="M {a},{ly(a)} L {b},{ly(b)} C {b+1},{ly(b)+h*0.8} {x+w*0.2},{y+h} {x},{y+h} '
          f'C {x-w*0.2},{y+h} {a-1},{ly(a)+h*0.8} {a},{ly(a)} Z" fill="{INK}"/>')
    d.add(f'<path d="M {x-lid/2},{ly0} L {x+lid/2},{ly1}" stroke="{INK}" stroke-width="6" stroke-linecap="round"/>')


def stache(d, x, y, color="#B5B1B9"):
    p = (f"M {x},{y-6} Q {x-16},{y-14} {x-34},{y-4} Q {x-44},{y+2} {x-40},{y+14} Q {x-32},{y+4} {x-18},{y+8} "
         f"Q {x-6},{y+10} {x},{y+4} Q {x+6},{y+10} {x+18},{y+8} Q {x+32},{y+4} {x+40},{y+14} "
         f"Q {x+44},{y+2} {x+34},{y-4} Q {x+16},{y-14} {x},{y-6} Z")
    cid = d.clip(f'<path d="{p}"/>')
    d.add(f'<path d="{p}" fill="{color}"/>')
    d.add(f'<g clip-path="url(#{cid})"><path d="M {x-36},{y+10} Q {x},{y} {x+36},{y+10}" stroke="{mix(color, INK, 0.4)}" stroke-width="7" fill="none" {d.blur(2)}/>'
          f'<path d="M {x-28},{y-4} Q {x-14},{y-8} {x-4},{y-2} M {x+4},{y-2} Q {x+14},{y-8} {x+28},{y-4}" stroke="#ffffff" stroke-width="3" fill="none" opacity="0.7"/></g>')
    d.add(f'<path d="{p}" fill="none" {ink(4.5)}/>')


def shout(d, x, y, rx=16, ry=19):
    """Round open mouth like the reference: dark oval, teeth on top, pink tongue."""
    cy = y + ry
    cid = d.clip(f'<ellipse cx="{x}" cy="{cy}" rx="{rx}" ry="{ry}"/>')
    d.add(f'<g clip-path="url(#{cid})"><ellipse cx="{x}" cy="{cy}" rx="{rx}" ry="{ry}" fill="#5E1A28"/>'
          f'<rect x="{x-rx}" y="{cy-ry}" width="{2*rx}" height="{ry*0.55}" fill="#ffffff"/>'
          f'<ellipse cx="{x}" cy="{cy+ry*0.75}" rx="{rx*0.7}" ry="{ry*0.5}" fill="#EC8E9C"/></g>')
    d.add(f'<ellipse cx="{x}" cy="{cy}" rx="{rx}" ry="{ry}" fill="none" {ink(5.5)}/>')


def officer_cap(d, color="#56643A"):
    dark, lite = mix(color, INK, 0.4), mix(color, "#ffffff", 0.2)
    # band
    band = "M -98,-90 L 98,-90 L 95,-52 Q 0,-38 -95,-52 Z"
    cid = d.clip(f'<path d="{band}"/>')
    d.add(f'<path d="{band}" fill="#2A2621"/>')
    d.add(f'<g clip-path="url(#{cid})"><path d="M -98,-66 Q 0,-54 98,-66" stroke="#4A433A" stroke-width="8" fill="none" {d.blur(5)}/></g>')
    d.add(f'<path d="{band}" fill="none" {ink()}/>')
    # crown: a wide soft oval seen from a little above
    crown = "M -100,-86 C -158,-96 -132,-150 0,-152 C 132,-150 158,-96 100,-86 Q 0,-70 -100,-86 Z"
    cid = d.clip(f'<path d="{crown}"/>')
    d.add(f'<path d="{crown}" fill="{color}"/>')
    d.add(f'<g clip-path="url(#{cid})"><ellipse cx="-30" cy="-128" rx="80" ry="16" fill="{lite}" opacity="0.7" {d.blur(9)}/>'
          f'<path d="M -150,-92 Q 0,-70 150,-92" stroke="{dark}" stroke-width="16" fill="none" opacity="0.7" {d.blur(6)}/>'
          f'<path d="M -128,-118 Q -110,-140 -60,-146" stroke="#ffffff" stroke-width="4" opacity="0.5" fill="none" {d.blur(2)}/></g>')
    d.add(f'<path d="{crown}" fill="none" {ink()}/>')
    # gold cord
    d.add(f'<path d="M -92,-60 Q 0,-46 92,-60" fill="none" stroke="#7A5A12" stroke-width="7"/>')
    d.add(f'<path d="M -92,-61 Q 0,-47 92,-61" fill="none" stroke="#E9BE45" stroke-width="3.4"/>')
    # visor: glossy black
    vis = "M -102,-56 Q -40,-44 24,-52 Q -18,-32 -110,-40 Q -120,-50 -102,-56 Z"
    g = d.lin([(0, "#3E3A44"), (1, "#0E0C10")], 0, 0, 0, 1)
    d.add(f'<path d="{vis}" fill="{g}" {ink(6)}/>')
    d.add(f'<path d="M -96,-46 Q -60,-40 -16,-44" fill="none" stroke="#ffffff" stroke-width="3.5" opacity="0.55" stroke-linecap="round" {d.blur(2)}/>')
    # badge
    gb = d.rad([(0, "#FFE9A0"), (0.6, "#E2B53A"), (1, "#9C7414")], 0.35, 0.3, 0.8)
    d.add(f'<path d="M -34,-104 L -18,-80 L -34,-62 L -50,-80 Z" fill="{gb}" {ink(4)}/>')
    d.add(f'<circle cx="-34" cy="-81" r="6" fill="#C23A2E" {ink(2)}/>')


def gold_button(d, x, y, r=6.5):
    g = d.rad([(0, "#FFF0B0"), (0.55, "#E2B53A"), (1, "#8E6A10")], 0.35, 0.3, 0.8)
    d.add(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{g}" {ink(2.6)}/>')


# ------------------------------------------------------------------ characters

def general():
    d = Doc("gen", seed=5)
    top, bot, wt, wb = 90, 354, 170, 258
    coat = "#56643A"
    # legs and boots first (behind the coat)
    leg(d, [(-44, bot - 10), (-52, bot + 60), (-44, bot + 112)])
    leg(d, [(40, bot - 10), (46, bot + 66), (40, bot + 124)])
    boot(d, -44, bot + 100, w=52, h=84)
    boot(d, 40, bot + 112, w=52, h=84)
    # far arm, hand on the hip
    arm(d, [(wt/2 - 4, top + 48), (wt/2 + 52, top + 96), (wt/2 + 26, top + 150)])
    hand(d, wt/2 + 28, top + 152)
    # coat
    body = bell(top, bot, wt, wb)
    def inner(d):
        # wide turned-down collar with lapels
        col = mix(coat, INK, 0.22)
        lap = (f"M {-wt/2-10},{top-6} L {wt/2+10},{top-6} L {wt/2+6},{top+44} Q {wt/2-20},{top+52} 14,{top+92} "
               f"L -14,{top+92} Q {-wt/2+20},{top+52} {-wt/2-6},{top+44} Z")
        d.add(f'<path d="{lap}" fill="{col}"/>')
        d.add(f'<path d="M -30,{top-6} L 30,{top-6} L 0,{top+80} Z" fill="#CDBB8A"/>')
        d.add(f'<path d="M -9,{top+6} L 9,{top+6} L 6,{top+18} L -6,{top+18} Z" fill="#3A3420" {ink(2.4)}/>')
        d.add(f'<path d="M -6,{top+18} L 6,{top+18} L 7,{top+62} L 0,{top+72} L -7,{top+62} Z" fill="#3A3420" {ink(2.4)}/>')
        d.add(f'<path d="M -30,{top-6} L 0,{top+80} L 30,{top-6}" fill="none" {ink(3.4)}/>')
        d.add(f'<path d="{lap}" fill="none" stroke="{INK}" stroke-width="3.6" stroke-linejoin="round"/>')
        d.add(f'<path d="M {-wt/2},{top+50} Q -40,{top+66} -14,{top+92} M {wt/2},{top+50} Q 40,{top+66} 14,{top+92}" fill="none" stroke="{mix(coat, '#ffffff', 0.3)}" stroke-width="2.5" opacity="0.5"/>')
        # belt
        by = top + 150
        d.add(f'<path d="M {-wb/2},{by} Q 0,{by+8} {wb/2},{by} L {wb/2},{by+20} Q 0,{by+28} {-wb/2},{by+20} Z" fill="#5A3A22" stroke="{INK}" stroke-width="3.4"/>')
        gb = d.rad([(0, "#FFF0B0"), (0.6, "#E2B53A"), (1, "#8E6A10")], 0.35, 0.3, 0.8)
        d.add(f'<rect x="-16" y="{by-2}" width="32" height="28" rx="5" fill="{gb}" {ink(3.4)}/>')
        d.add(f'<rect x="-8" y="{by+6}" width="16" height="12" rx="2" fill="#5A3A22"/>')
        # two rows of gold buttons
        for k in range(3):
            for x in (-30, 30):
                gold_button(d, x * (1 + k * 0.06), top + 100 + k * 22)
        for x in (-42, 42):
            gold_button(d, x, by + 50)
        # ribbon bar and a hanging star on the chest
        cols = ["#C0392B", "#F3F0E6", "#2A57A6", "#2E7D4F", "#E2B53A", "#7A3E9C"]
        for i, c in enumerate(cols):
            xx, yy = 34 + (i % 3) * 14, top + 58 + (i // 3) * 11
            d.add(f'<rect x="{xx}" y="{yy}" width="14" height="11" rx="2" fill="{c}" stroke="{INK}" stroke-width="1.8"/>')
        d.add(f'<path d="M -66,{top+56} L -50,{top+56} L -53,{top+80} L -63,{top+80} Z" fill="#2A57A6" {ink(2.2)}/>')
        gs = d.rad([(0, "#FFF0B0"), (0.6, "#E2B53A"), (1, "#8E6A10")], 0.35, 0.3, 0.8)
        d.add(f'<path d="M -58,{top+76} l 6,12 l 13,1 l -10,8 l 4,13 l -13,-7 l -13,7 l 4,-13 l -10,-8 l 13,-1 Z" fill="{gs}" {ink(2.6)}/>')
        # gold shoulder boards
        for s in (-1, 1):
            d.add(f'<path d="M {s*(wt/2-44)},{top+2} L {s*(wt/2+4)},{top+4} Q {s*(wt/2+10)},{top+16} {s*(wt/2+2)},{top+24} L {s*(wt/2-44)},{top+20} Z" fill="#D9A92E" {ink(3)}/>')
    painted(d, body, coat, rim="#E8F0C8", rim_op=0.6,
            folds=[(-62, top + 176, bot), (-12, top + 176, bot), (48, top + 174, bot), (92, top + 170, bot - 10)],
            inner=inner)
    # near arm: pointing forward
    arm(d, [(-wt/2 + 6, top + 50), (-wt/2 - 50, top + 70), (-wt/2 - 92, top + 58)])
    hand(d, -wt/2 - 98, top + 58)
    # head
    head(d)
    head_line(d)
    officer_cap(d, coat)
    soft_brow(d, -44, -14, 0.22, w=22, t=8.5)
    soft_brow(d, 26, -14, -0.22, w=22, t=8.5)
    angry_eye(d, -42, 14, 1)
    angry_eye(d, 24, 14, -1)
    stache(d, -10, 56)
    shout(d, -10, 66)
    return d


CHARS = {"general": general}


def render(names, outdir, scale=1.5):
    os.makedirs(outdir, exist_ok=True)
    args = []
    for n in names:
        svg = f"{outdir}/{n}.svg"
        with open(svg, "w") as f:
            f.write(CHARS[n]().svg())
        args += [svg, f"{outdir}/{n}.png"]
    subprocess.run(["node", os.path.join(HERE, "render_svg.js"), str(scale)] + args, check=True)


if __name__ == "__main__":
    render(sys.argv[2:] or list(CHARS), sys.argv[1])
