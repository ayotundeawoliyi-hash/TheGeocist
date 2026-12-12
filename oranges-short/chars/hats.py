"""Hats for the ice-oranges cast, rebuilt on the kit's approved construction (make_characters.straw_hat / kid_cap):
every hat is built from the head's own outline, so it wraps the skull instead of floating on it, and it sits
above the brows (P063: the hat is the character's head marker; the face stays fully readable).

Rules kept from the user's notes: flat fills in two or three tones (P146), a near-black contour (P070), no white
highlight lines, no clusters of small round shapes (stitching is dashes, never dots; one pompom at most).
No hair shows under a hat: their sheriff, cap kid and tow guy show none from the front.

Head geometry (make_oranges.geom): W = head width, H = head height, (cx, hcy) = head centre, f = facing side
(+1 right, -1 left). The face is drawn at (cx + 0.10 f W, hcy + 0.08 H); the brows reach up to about hcy - 0.21 H
on the most surprised faces, so every brim and bill keeps its lower edge above that line over the face.
"""
import math
from make_characters import INK, mix, stroke, poly, catmull, ink_ring, tapered

# every hat sits this much (head heights) higher than the first fit: their cop cap leaves ~0.1 head of forehead
# between the visor and the brows, and our raised brows (surprised, nervous) must stay clear of every hat
LIFT = 0.07

_n = [0]
def _cid(p):
    _n[0] += 1
    return f"{p}{_n[0]}"

def _fill(pts, col, ring=8.0, s=1.0, taper=0.45):
    return f'<path d="{poly(pts)}" fill="{col}"/>' + ink_ring(pts, ring*s, taper)

def _clip(pts, inner, p="hc"):
    c = _cid(p)
    return f'<clipPath id="{c}"><path d="{poly(pts)}"/></clipPath><g clip-path="url(#{c})">{inner}</g>'

def head_span(hp, y):
    """left and right x of the head outline at height y"""
    xs = []
    for (x1, y1), (x2, y2) in zip(hp, hp[1:] + hp[:1]):
        if (y1 - y)*(y2 - y) <= 0 and y1 != y2:
            xs.append(x1 + (y - y1)*(x2 - x1)/(y2 - y1))
    return (min(xs), max(xs)) if xs else (None, None)

def dome(hp, cx, hcy, W, H, base, sag, grow, fc, lift=0.0, lean=0.0):
    """the top of the skull above a base curve (lowest at the face centre fc, sag px), grown by `grow` and lifted
    by `lift` px so the hat stands a little proud of the head; lean shifts the crown toward one side (px)"""
    def by(x):
        u = (x - fc)/(W*0.62)
        return base + sag*max(0.0, 1 - u*u)
    pts = []
    for x, y in hp:
        gx, gy = cx + (x - cx)*grow, hcy + (y - hcy)*grow - lift
        k = max(0.0, (base - gy)/(H*0.5))          # 0 at the base, ~1 at the crown
        gx += lean*k
        pts.append((gx, gy))
    top = [p for p in pts if p[1] < by(p[0])]
    top.sort(key=lambda p: math.atan2(p[1] - hcy, p[0] - cx))      # left end, over the crown, right end
    xl, xr = top[0][0], top[-1][0]
    steps = 18
    close = [(xr + (xl - xr)*i/steps, by(xr + (xl - xr)*i/steps)) for i in range(steps + 1)]
    return top + close, by

def side_hair(color, f, back=0.13, front=0.06, top=0.30, back_end=-0.02, front_end=-0.11):
    """hair showing under a hat: a sideburn on the facing side and a fuller patch over the ear on the back side,
    both hugging the head outline from the hat's base down (fractions of H below the head centre)"""
    dark = mix(color, INK, 0.40)
    def draw(cx, hcy, W, H, s, f_, hp):
        out = ""
        for side in (-1, 1):
            is_back = side == -f
            th = (back if is_back else front)*W
            y0, y1 = hcy - top*H, hcy + (back_end if is_back else front_end)*H
            n = 14
            outer, inner = [], []
            for i in range(n + 1):
                y = y0 + (y1 - y0)*i/n
                xl, xr = head_span(hp, y)
                if xl is None: continue
                x = xr if side > 0 else xl
                ox = cx + (x - cx)*1.035
                t = th*(1 - 0.75*(i/n)**1.6)
                outer.append((ox, y))
                inner.append((ox - side*t, y + (4*s if i == n else 0)))
            if len(outer) < 3: continue
            shape = catmull(outer + inner[::-1], 6)
            out += f'<path d="{poly(shape)}" fill="{color}"/>'
            st = ""
            for q in range(2 if is_back else 1):
                xa = outer[1][0] - side*th*(0.35 + 0.3*q)
                st += stroke(f"M {xa:.1f} {y0 + 6*s:.1f} Q {xa - side*4*s:.1f} {(y0 + y1)/2:.1f} {outer[-2][0] - side*th*0.2:.1f} {y1 - 6*s:.1f}", s, 2.4, dark)
            out += _clip(shape, st, "sh") + ink_ring(shape, 6*s, 0.35)
        return out
    return draw

def under(hair, hat):
    def draw(*a):
        return hair(*a) + hat(*a)
    return draw

# ---------------------------------------------------------------- work cap
def bowl(cx, top_y, band_y, hw, f, sag, n=48):
    """a cap crown like theirs: half a ball sitting on the head, as wide as the head at its band, with a soft
    point toward the back; the band curves down a little toward the front"""
    pts = []
    for i in range(n + 1):
        a = math.pi + math.pi*i/n                       # left end, over the top, right end
        x, y = math.cos(a), math.sin(a)
        k = 1.0 + 0.04*math.exp(-((a - (1.5*math.pi - 0.35*f))**2)/0.08)
        pts.append((cx + hw*x*k, band_y + (band_y - top_y)*y*k))
    for i in range(1, n):
        u = 1 - 2*i/n                                   # right end back to the left end
        pts.append((cx + hw*u, band_y + sag*(1 - u*u)))
    return pts

def work_cap(color, band_f=0.33, top_f=0.67):
    """a work cap drawn the way their kid's cap is: half a ball on the head (as wide as the head at the band), six
    panels with seams and dashed stitching beside them, a cloth button on top, a dark band with a stitch line, and a
    short stub of bill poking out on the facing side"""
    dark, light, band_c = mix(color, INK, 0.30), mix(color, "#ffffff", 0.22), mix(color, INK, 0.55)
    stitch = mix(color, "#ffffff", 0.60)
    def draw(cx, hcy, W, H, s, f, hp):
        hcy -= LIFT*H                                              # sits a tenth of a head above the brows, like their cop's cap
        dash = lambda d, w=2.4: (f'<path d="{d}" stroke="{stitch}" stroke-width="{w*s:.1f}" stroke-dasharray="{7*s:.1f} {5*s:.1f}" '
                                 f'stroke-linecap="round" fill="none" opacity="0.9"/>')
        bx = cx + f*0.03*W
        band_y, top_y, hw, sag = hcy - band_f*H, hcy - top_f*H, 0.53*W, 0.035*H
        cap = bowl(bx, top_y, band_y, hw, f, sag)
        by = lambda x: band_y + sag*max(0.0, 1 - ((x - bx)/hw)**2)
        crown = (bx - f*0.02*W, top_y + 2*s)
        inner = (f'<ellipse cx="{bx - f*0.40*W:.1f}" cy="{band_y - 0.10*H:.1f}" rx="{0.26*W:.1f}" ry="{0.30*H:.1f}" fill="{dark}" opacity="0.55"/>'
                 f'<ellipse cx="{bx + f*0.08*W:.1f}" cy="{top_y + 0.10*H:.1f}" rx="{0.28*W:.1f}" ry="{0.09*H:.1f}" fill="{light}" opacity="0.65"/>')
        for xb, bend in ((bx - f*0.30*W, -0.10), (bx + f*0.16*W, 0.06), (bx + f*0.46*W, 0.14)):    # panel seams
            yb = by(xb) - 0.05*H
            inner += stroke(f"M {crown[0]:.1f} {crown[1]:.1f} Q {xb + f*bend*W:.1f} {(crown[1] + yb)/2 - 0.04*H:.1f} {xb:.1f} {yb:.1f}", s, 3.0, dark)
            inner += dash(f"M {crown[0] + f*9*s:.1f} {crown[1] + 7*s:.1f} Q {xb + f*bend*W + f*9*s:.1f} {(crown[1] + yb)/2 - 0.04*H:.1f} {xb + f*9*s:.1f} {yb - 4*s:.1f}")
        # the band: a dark strip along the bottom with a stitch line above it
        bh = 0.055*H
        bp = [(bx - hw*1.1 + 2.2*hw*i/20, by(bx - hw*1.1 + 2.2*hw*i/20)) for i in range(21)]
        inner += f'<path d="M {bp[0][0]:.1f} {bp[0][1] - bh:.1f} ' + " ".join(f"L {x:.1f} {y - bh:.1f}" for x, y in bp[1:]) + \
                 " ".join(f" L {x:.1f} {y + 4*s:.1f}" for x, y in bp[::-1]) + f' Z" fill="{band_c}"/>'
        inner += dash("M " + " L ".join(f"{x:.1f} {y - bh - 7*s:.1f}" for x, y in bp), 2.2)
        out = f'<path d="{poly(cap)}" fill="{color}"/>' + _clip(cap, inner, "cp") + ink_ring(cap, 8.5*s, 0.45)
        out += (f'<ellipse cx="{crown[0]:.1f}" cy="{crown[1]:.1f}" rx="{0.055*W:.1f}" ry="{0.032*W:.1f}" fill="{color}" '
                f'stroke="{INK}" stroke-width="{3.6*s:.1f}"/>')
        # a short stub of bill on the facing side, at band level, tipping a little down
        ex = bx + f*hw*0.90; ey = by(ex)
        bill = [(ex - f*0.10*W, ey - bh*0.9), (ex + f*0.10*W, ey - bh*0.6), (ex + f*0.22*W, ey + 0.01*H),
                (ex + f*0.20*W, ey + 0.05*H), (ex + f*0.06*W, ey + 0.045*H), (ex - f*0.14*W, ey + 0.012*H)]
        bill = catmull(bill if f > 0 else bill[::-1], 8)
        out += _fill([(x, y + 5*s) for x, y in bill], band_c, 6.5, s, 0.4)
        out += f'<path d="{poly(bill)}" fill="{mix(color, INK, 0.18)}"/>' + ink_ring(bill, 7*s, 0.4)
        return out
    return draw

# ---------------------------------------------------------------- cowboy hat
def cowboy_hat(color="#9a6538", band="#3a2418"):
    """the neighbour's felt cowboy hat on the straw-hat construction: an oval brim seen from slightly above with
    the sides curling up hard, the brim's thickness under its front edge, a tall pinched crown with a centre crease
    and front dents, and a dark band"""
    dark, light, under_c = mix(color, INK, 0.32), mix(color, "#ffffff", 0.12), mix(color, INK, 0.50)
    def draw(cx, hcy, W, H, s, f, hp):
        hcy -= LIFT*H                                              # sits a tenth of a head above the brows, like their cop's cap
        sx = cx + f*0.04*W
        bcy = hcy - 0.49*H
        rx, ry, lift = 0.84*W, 0.13*W, 0.15*W
        tilt = math.radians(-3*f)
        def brim_pts(dy=0.0, k=1.0):
            pts = []
            for i in range(160):
                a = 2*math.pi*i/160
                x, y = rx*k*math.cos(a), ry*k*math.sin(a)
                y -= lift*abs(math.cos(a))**3                      # the sides curl up
                if math.sin(a) > 0: y += 0.012*W*math.sin(a)**3     # a slight dip at the front
                pts.append((sx + x*math.cos(tilt) - y*math.sin(tilt), bcy + dy + x*math.sin(tilt) + y*math.cos(tilt)))
            return pts
        # the brim's soft shadow on the forehead (their sheriff), clipped to the head
        sh = f'<ellipse cx="{sx:.1f}" cy="{bcy + ry + 0.02*H:.1f}" rx="{0.62*W:.1f}" ry="{0.07*H:.1f}" fill="#5a4e66" opacity="0.30"/>'
        out = _clip(hp, sh, "hs")
        out += _fill(brim_pts(7*s), under_c, 7, s, 0.4)               # thickness
        brim = brim_pts()
        inner = f'<ellipse cx="{sx:.1f}" cy="{bcy - 0.02*H:.1f}" rx="{0.62*W:.1f}" ry="{0.09*W:.1f}" fill="{dark}" opacity="0.45"/>'
        inner += f'<ellipse cx="{sx + f*0.30*W:.1f}" cy="{bcy + 0.10*W:.1f}" rx="{0.36*W:.1f}" ry="{0.05*W:.1f}" fill="{light}" opacity="0.6"/>'
        out += f'<path d="{poly(brim)}" fill="{color}"/>' + _clip(brim, inner, "br") + ink_ring(brim, 8*s, 0.4)
        # crown
        cw, ch = 0.41*W, 0.44*H
        cr = sx + f*0.06*W                                         # the crease sits a little toward the face
        crown = [(sx - cw, bcy + ry*0.10), (sx - cw*1.06, bcy - ch*0.50), (sx - cw*0.90, bcy - ch*0.90),
                 (sx - cw*0.50, bcy - ch*1.05), (cr - 0.06*W, bcy - ch*1.0), (cr, bcy - ch*0.94), (cr + 0.06*W, bcy - ch*1.0),
                 (sx + cw*0.50, bcy - ch*1.05), (sx + cw*0.90, bcy - ch*0.90), (sx + cw*1.06, bcy - ch*0.50),
                 (sx + cw, bcy + ry*0.10), (sx + cw*0.5, bcy + ry*0.36), (sx, bcy + ry*0.42), (sx - cw*0.5, bcy + ry*0.36)]
        crown = catmull(crown, 10)
        bt = bcy - ch*0.20
        inner = f'<ellipse cx="{sx - f*cw*0.95:.1f}" cy="{bcy - ch*0.45:.1f}" rx="{cw*0.50:.1f}" ry="{ch*0.75:.1f}" fill="{dark}" opacity="0.6"/>'
        inner += f'<ellipse cx="{cr + f*cw*0.40:.1f}" cy="{bcy - ch*0.62:.1f}" rx="{cw*0.28:.1f}" ry="{ch*0.30:.1f}" fill="{light}" opacity="0.5"/>'
        inner += (f'<path d="M {sx - cw*1.2:.1f} {bt:.1f} Q {sx:.1f} {bt + ry*0.40:.1f} {sx + cw*1.2:.1f} {bt:.1f} '
                  f'L {sx + cw*1.2:.1f} {bcy + ry*0.6:.1f} L {sx - cw*1.2:.1f} {bcy + ry*0.6:.1f} Z" fill="{band}"/>')
        out += f'<path d="{poly(crown)}" fill="{color}"/>' + _clip(crown, inner, "cw")
        out += tapered((cr, bcy - ch*0.84), (cr + f*0.01*W, bcy - ch*0.66), (cr - f*0.01*W, bcy - ch*0.48), 4.5, 1)   # crease
        out += ink_ring(crown, 8.5*s, 0.45)
        return out
    return draw

# ---------------------------------------------------------------- night cap
def night_cap(color="#4f7fd0", cuff="#f1ede4", pom="#f1ede4"):
    """a pajama night cap: a soft cloth cone over the skull above a rolled cuff, its long tail flopping over the
    crown and hanging down the back of the head, ending in one round pompom"""
    dark = mix(color, INK, 0.30); light = mix(color, "#ffffff", 0.18)
    def draw(cx, hcy, W, H, s, f, hp):
        hcy -= LIFT*H                                              # sits a tenth of a head above the brows, like their cop's cap
        P = lambda u, v: (cx + f*u*W, hcy + v*H)                  # u > 0 = toward the face
        y0 = hcy - 0.435*H                                        # top of the cuff
        body = [P(0.47, -0.41), P(0.45, -0.53), P(0.30, -0.64), P(0.06, -0.78), P(-0.24, -0.86), P(-0.52, -0.78),
                P(-0.72, -0.56), P(-0.82, -0.26), P(-0.82, 0.02), P(-0.73, 0.0), P(-0.70, -0.22), P(-0.62, -0.42),
                P(-0.50, -0.45), P(-0.46, -0.41)]
        body = catmull(body if f > 0 else body[::-1], 8)
        inner = f'<ellipse cx="{P(-0.55, -0.35)[0]:.1f}" cy="{P(-0.55, -0.35)[1]:.1f}" rx="{0.30*W:.1f}" ry="{0.32*H:.1f}" fill="{dark}" opacity="0.5"/>'
        inner += f'<ellipse cx="{P(0.10, -0.55)[0]:.1f}" cy="{P(0.10, -0.55)[1]:.1f}" rx="{0.26*W:.1f}" ry="{0.07*H:.1f}" fill="{light}" opacity="0.6"/>'
        for q in range(2):                                         # soft folds where the tail bends
            a_, c_, b_ = P(-0.06 - 0.18*q, -0.74), P(-0.46 - 0.08*q, -0.66), P(-0.60 - 0.06*q, -0.36 + 0.04*q)
            inner += stroke(f"M {a_[0]:.1f} {a_[1]:.1f} Q {c_[0]:.1f} {c_[1]:.1f} {b_[0]:.1f} {b_[1]:.1f}", s, 2.8, dark)
        out = f'<path d="{poly(body)}" fill="{color}"/>' + _clip(body, inner, "nc") + ink_ring(body, 8*s, 0.45)
        # rolled cuff: a rounded band across the head
        y1 = hcy - 0.335*H; hw = 0.47*W; bxc = cx + f*0.02*W; r = (y1 - y0)/2
        top = [(bxc - hw + 2*hw*i/16, y0 + 0.03*H*(1 - (2*i/16 - 1)**2)) for i in range(17)]
        bot = [(bxc + hw - 2*hw*i/16, y1 + 0.035*H*(1 - (2*i/16 - 1)**2)) for i in range(17)]
        rend = [(bxc + hw + r*0.6*math.sin(math.pi*i/8), (y0 + y1)/2 - r*math.cos(math.pi*i/8)) for i in range(1, 8)]
        lend = [(bxc - hw - r*0.6*math.sin(math.pi*i/8), (y0 + y1)/2 + r*math.cos(math.pi*i/8)) for i in range(1, 8)]
        cu = top + rend + bot + lend
        cin = stroke("M " + " L ".join(f"{x:.1f} {y + r*0.9:.1f}" for x, y in top[2:-2]), s, 2.4, mix(cuff, INK, 0.22))
        out += f'<path d="{poly(cu)}" fill="{cuff}"/>' + _clip(cu, cin, "cu") + ink_ring(cu, 7*s, 0.4)
        # one pompom, shaded so it reads as a ball
        px, py = P(-0.78, 0.07); rr = 0.09*W
        ball = [(px + math.cos(t)*rr, py + math.sin(t)*rr*0.96) for t in [i*math.pi/24 for i in range(48)]]
        sh = f'<ellipse cx="{px + f*0.30*rr:.1f}" cy="{py + 0.35*rr:.1f}" rx="{rr*0.85:.1f}" ry="{rr*0.72:.1f}" fill="{mix(pom, INK, 0.22)}" opacity="0.8"/>'
        out += f'<path d="{poly(ball)}" fill="{pom}"/>' + _clip(ball, sh, "pp") + ink_ring(ball, 6.5*s, 0.35)
        return out
    return draw

# ---------------------------------------------------------------- beanie
def beanie(color="#43a86b"):
    """the burglar's beanie from their furniture short: a smooth soft dome, wider than tall, over a THICK rolled
    cuff that runs straight across the forehead just above the brows, a shade lighter than the dome, with a few
    faint knit ribs (lines, never dots) and no pompom"""
    dark, light, cuff_c = mix(color, INK, 0.30), mix(color, "#ffffff", 0.16), mix(color, "#ffffff", 0.10)
    rib = mix(color, INK, 0.22)
    def draw(cx, hcy, W, H, s, f, hp):
        hcy -= LIFT*H
        bxc = cx + f*0.02*W
        y1 = hcy - 0.335*H; y0 = hcy - 0.465*H; r = (y1 - y0)/2; hw = 0.47*W
        crown = bowl(bxc - f*0.01*W, hcy - 0.83*H, y0 + 0.03*H, hw + 0.6*r, f, 0.02*H)
        inner = (f'<ellipse cx="{bxc - f*0.36*W:.1f}" cy="{y0 - 0.08*H:.1f}" rx="{0.26*W:.1f}" ry="{0.30*H:.1f}" fill="{dark}" opacity="0.55"/>'
                 f'<ellipse cx="{bxc + f*0.10*W:.1f}" cy="{hcy - 0.72*H:.1f}" rx="{0.24*W:.1f}" ry="{0.07*H:.1f}" fill="{light}" opacity="0.6"/>')
        inner += stroke(f"M {bxc - f*0.02*W:.1f} {hcy - 0.80*H:.1f} Q {bxc + f*0.16*W:.1f} {hcy - 0.66*H:.1f} {bxc + f*0.22*W:.1f} {y0 + 0.01*H:.1f}", s, 2.4, dark)
        out = f'<path d="{poly(crown)}" fill="{color}"/>' + _clip(crown, inner, "bn") + ink_ring(crown, 8*s, 0.45)
        top = [(bxc - hw + 2*hw*i/16, y0 + 0.025*H*(1 - (2*i/16 - 1)**2)) for i in range(17)]
        bot = [(bxc + hw - 2*hw*i/16, y1 + 0.03*H*(1 - (2*i/16 - 1)**2)) for i in range(17)]
        rend = [(bxc + hw + r*0.6*math.sin(math.pi*i/8), (y0 + y1)/2 - r*math.cos(math.pi*i/8)) for i in range(1, 8)]
        lend = [(bxc - hw - r*0.6*math.sin(math.pi*i/8), (y0 + y1)/2 + r*math.cos(math.pi*i/8)) for i in range(1, 8)]
        cu = top + rend + bot + lend
        cin = f'<rect x="{bxc - hw - r:.1f}" y="{(y0 + y1)/2 + 0.2*r:.1f}" width="{2*hw + 2*r:.1f}" height="{r*1.2:.1f}" fill="{dark}" opacity="0.22"/>'
        for k in range(-6, 7):                                    # knit ribs
            x = bxc + k*0.07*W
            cin += stroke(f"M {x:.1f} {y0 + 0.02*H:.1f} L {x:.1f} {y1 + 0.03*H:.1f}", s, 2.0, rib)
        out += f'<path d="{poly(cu)}" fill="{cuff_c}"/>' + _clip(cu, cin, "bc") + ink_ring(cu, 7.5*s, 0.4)
        return out
    return draw

def short_hair(color, fringe=0.05):
    """the dad's hair from their furniture short: a short soft cap over the top of the skull, the hairline well
    above the brows with a few shallow points of fringe, a darker band just inside the hairline, and a few thin
    curved tufts standing up at the crown, leaning back"""
    dark, hi = mix(color, INK, 0.28), mix(color, "#ffffff", 0.25)
    def draw(cx, hcy, W, H, s, f, hp):
        top = min(y for x, y in hp)
        R = hcy - top
        def hl(x):
            uf = f*(x - cx)/(W*0.5)                                    # > 0 toward the face
            zig = 0.035*max(0.0, math.cos(uf*math.pi*2.2 + 0.6))**3   # shallow points of fringe
            v = 0.63 - zig
            if uf < -0.40: v -= 0.40*min(1.0, (-0.40 - uf)/0.55)**1.4   # down the back of the head toward the ear
            if uf > 0.80: v -= 0.05*min(1.0, (uf - 0.80)/0.15)**2        # a short sideburn at the temple
            return hcy - R*v
        G = [(cx + (x - cx)*1.045, top - 0.06*R + (y - top)*1.045) for x, y in hp]
        arc = [p for p in G if p[1] < hl(p[0])]
        arc.sort(key=lambda q: math.atan2(q[1] - (hcy + 0.3*H), q[0] - cx))
        xl, xr = arc[0][0], arc[-1][0]
        edge = [(xr + (xl - xr)*t/60, hl(xr + (xl - xr)*t/60)) for t in range(61)]
        shape = arc + edge
        out = ""
        for bx, h, lean in ((-0.02, 0.32, 0.11), (0.09, 0.25, 0.08)):   # two tufts, drawn first
            x0 = cx + f*bx*W; y0 = top + 0.12*R
            tx, ty = x0 - f*lean*W, top - h*R
            bw = 0.065*W
            d = (f"M {x0 - bw:.1f} {y0:.1f} Q {x0 - f*0.02*W:.1f} {top - 0.10*R:.1f} {tx:.1f} {ty:.1f} "
                 f"Q {x0 + f*0.03*W:.1f} {top - 0.02*R:.1f} {x0 + bw:.1f} {y0:.1f} Z")
            out += f'<path d="{d}" fill="{color}" stroke="{INK}" stroke-width="{4.5*s:.1f}" stroke-linejoin="round"/>'
        out += f'<path d="{poly(shape)}" fill="{color}"/>'
        line = "M " + " L ".join(f"{x:.1f} {y - 0.05*R:.1f}" for x, y in edge[3:-3])
        inner = f'<path d="{line}" stroke="{dark}" stroke-width="{0.035*W:.1f}" fill="none" opacity="0.55"/>'
        inner += f'<ellipse cx="{cx + f*0.06*W:.1f}" cy="{top + 0.10*R:.1f}" rx="{0.26*W:.1f}" ry="{0.06*H:.1f}" fill="{hi}" opacity="0.45"/>'
        for q in range(2):                                            # two strand bands following the skull
            pts = [(cx + (x - cx)*(0.78 - 0.18*q), top + (y - top)*(0.78 - 0.18*q) + R*(0.12 + 0.07*q)) for x, y in arc[5:-5:3]]
            inner += stroke("M " + " L ".join(f"{x:.1f} {y:.1f}" for x, y in pts), s, 2.6, hi)
        out += _clip(shape, inner, "sh") + ink_ring(shape, 8.0*s, 0.45)
        return out
    return draw

def _star(x, y, r, col, s, rot=0.0):
    pts = []
    for i in range(10):
        a = -math.pi/2 + rot + i*math.pi/5
        rr = r if i % 2 == 0 else r*0.45
        pts.append((x + rr*math.cos(a), y + rr*math.sin(a)))
    return (f'<path d="{poly(pts)}" fill="{col}" stroke="{INK}" stroke-width="{3.6*s:.1f}" stroke-linejoin="round"/>')

def _rounded(pts, r, n=5):
    """a closed polygon with its corners rounded (quadratic, radius r px), densely sampled"""
    out = []; m = len(pts)
    for i in range(m):
        p0, p1, p2 = pts[i-1], pts[i], pts[(i+1) % m]
        d0 = math.hypot(p1[0]-p0[0], p1[1]-p0[1]) or 1; d2 = math.hypot(p2[0]-p1[0], p2[1]-p1[1]) or 1
        r0, r2 = min(r, d0*0.45), min(r, d2*0.45)
        a = (p1[0] + (p0[0]-p1[0])*r0/d0, p1[1] + (p0[1]-p1[1])*r0/d0)
        b = (p1[0] + (p2[0]-p1[0])*r2/d2, p1[1] + (p2[1]-p1[1])*r2/d2)
        for k in range(n + 1):
            t = k/n
            out.append(((1-t)**2*a[0] + 2*(1-t)*t*p1[0] + t*t*b[0], (1-t)**2*a[1] + 2*(1-t)*t*p1[1] + t*t*b[1]))
    return out

# his cap front (oar.jpg, x fraction across the crown, light on the BACK side): a flat horizontal gradient
CAP_GRAD = ((0, "#2f5ac1"), (0.10, "#2651bc"), (0.25, "#1f46a6"), (0.50, "#143086"), (0.75, "#12266a"),
            (0.90, "#0e205c"), (1, "#0d1c53"))

def police_cap(color="#2f5bd0", band="#10162c", peak="#0e1525", star="#f4c430"):
    """the cop's peaked cap, measured on their furniture short (oar.jpg, head W = 627 px, y from the head centre):
    a crown front about one head wide (fill -0.51..+0.46 W at the top, -0.48..+0.44 lower, centred 0.02 W to the
    back) and 0.23 W tall, its top edge ARCHED (-0.71 W in the middle, -0.63/-0.64 at the corners), the bottom at
    -0.48 W; a flat horizontal gradient light on the back side (CAP_GRAD), no highlight ellipse, one thin glint line
    under the top edge near the facing corner; a near-black navy band (-0.48..-0.42 W); a dark peak like a flat
    lens under the band from -0.22 W out past the crown on the facing side, its lower edge -0.33 W in the middle, with
    a small glint at its tip; an even ink line about 0.03 W. It sits at a fixed height on the head (cap top -0.74 W,
    head visible from -0.33 W): it does not follow the head's top point."""
    if color.lower() == "#2f5bd0":
        stops = CAP_GRAD
    else:
        from make_characters import cloth_tones
        lt, md, dk = cloth_tones(color)
        stops = ((0, lt), (0.25, md), (1, dk))
    def draw(cx, hcy, W, H, s, f, hp):
        P = lambda u, v: (cx + f*u*W, hcy + v*W)                 # u > 0 toward the facing side, v down (head widths)
        ring = 0.030*W/s                                          # ink width, in kit units (x s)
        def shape(pts, r=0.0, smooth=False):
            """points in (u, v) along the ink's centre line, clockwise for f = +1; corners rounded by r (W)"""
            pts = [P(u, v) for u, v in pts]
            if f < 0: pts = pts[::-1]
            return catmull(pts, 8) if smooth else (_rounded(pts, r*W) if r > 0 else pts)
        arch = lambda u, k: -0.720 + k*(u + 0.02)**2              # the crown's arched top (his: -0.72 / -0.664 / -0.69)
        # the peak: a flat dark lens under the band, from -0.22 W out past the crown on the facing side
        def bez(p0, p1, p2, p3, n=16):
            return [tuple((1-t)**3*p0[i] + 3*(1-t)**2*t*p1[i] + 3*(1-t)*t*t*p2[i] + t**3*p3[i] for i in (0, 1))
                    for t in [k/n for k in range(n)]]
        lt, rt = (-0.222, -0.362), (0.565, -0.362)                # a sharp back tip, a round facing tip
        lens = (bez(lt, (-0.05, -0.402), (0.40, -0.406), (0.545, -0.384)) + bez((0.545, -0.384), (0.585, -0.374), (0.585, -0.348), (0.54, -0.340), 5)
                + bez((0.54, -0.340), (0.45, -0.320), (0.0, -0.324), lt))
        pk = shape(lens, 0.0)
        out = f'<path d="{poly(pk)}" fill="{peak}"/>' + ink_ring(pk, ring*s, 0.1)
        gx, gy = P(0.41, -0.372)
        out += (f'<rect x="{gx - 0.0065*W:.1f}" y="{gy - 0.0095*W:.1f}" width="{0.013*W:.1f}" height="{0.019*W:.1f}" '
                f'rx="{0.005*W:.1f}" fill="#cbc5ca"/>')
        # the band: near-black navy between two ink lines, its ends rounded
        top = [(-0.476, -0.446), (-0.25, -0.458), (-0.02, -0.468), (0.20, -0.462), (0.444, -0.458)]
        bot = [(0.440, -0.402), (0.20, -0.403), (-0.02, -0.407), (-0.25, -0.399), (-0.472, -0.392)]
        bp = shape(top + bot, 0.022)
        out += f'<path d="{poly(bp)}" fill="{band}"/>' + ink_ring(bp, ring*s, 0.1)
        # the crown front: an arched top, sides leaning OUT toward the top (a trapezoid), a slightly curved bottom
        tl = [(u, arch(u, 0.388)) for u in (-0.47, -0.40, -0.30, -0.20, -0.10)]
        tr = [(u, arch(u, 0.293)) for u in (-0.02, 0.08, 0.18, 0.28, 0.37, 0.44)]
        cr = shape([(-0.523, -0.628)] + tl + tr + [(0.482, -0.646), (0.470, -0.58), (0.452, -0.46), (0.20, -0.462),
                   (-0.02, -0.469), (-0.25, -0.457), (-0.484, -0.444), (-0.503, -0.54)], 0.02)
        gid = _cid("pg")
        xa, xb = ("0", "1") if f > 0 else ("1", "0")               # light on the back side
        grad = (f'<linearGradient id="{gid}" x1="{xa}" x2="{xb}" y1="0" y2="0">'
                + "".join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in stops) + '</linearGradient>')
        out += f'<defs>{grad}</defs><path d="{poly(cr)}" fill="url(#{gid})"/>'
        # one thin glint line under the top edge near the facing corner (his: 0.08 W long, about 2 px)
        a, b, c = P(0.365, -0.648), P(0.41, -0.641), P(0.452, -0.627)
        out += (f'<path d="M {a[0]:.1f} {a[1]:.1f} Q {b[0]:.1f} {b[1]:.1f} {c[0]:.1f} {c[1]:.1f}" stroke="#a9c2f2" '
                f'stroke-width="{0.0055*W:.1f}" stroke-linecap="round" fill="none" opacity="0.85"/>')
        out += ink_ring(cr, ring*s, 0.1)
        st = P(-0.019, -0.587)
        out += _star(st[0], st[1], 0.078*W, star, s)                  # his: 0.10 W of yellow tip to tip
        return out
    return draw
