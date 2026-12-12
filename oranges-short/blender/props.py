"""Props and effects for the ice-oranges short (Blender 4.0, legacy EEVEE; metres, Z up; marks from layout.py).

build(scene) -> dict of per-frame callables. Each one is cheap (object transforms, object colours read by the
materials through Object Info, light energies, one material value); none rebuilds geometry:
  sprinklers(farmer_on, neigh_on, t)   0..1 each; t = film seconds (spins the heads, scrolls the water)
  fires(lit_list, t)                   one 0..1 flame size per barrel (BARRELS order); flicker from t
  pump(choke, t)                       0..1: the engine shakes, the exhaust puffs dark smoke, the gauge drops
  valve(open)                          0..1: the red hand wheel turns 2.5 turns
  thermos(air_c, fruit_c)              needles in degrees C; returns (air_obj, fruit_obj) (roots, hide these)
  warmer(crystal)                      0..1: clear gel -> white crystal spreading from the disc, warm glow; returns its root
  truck_lights(on)                     0..1 headlights
Static: sprinkler risers and ground pipes, fire barrels, the farmer's pump shed and house, the neighbour's house,
camp chairs, cooler, crisps, flask, pickup truck, crates, radio.
Water is streaked ribbon arcs + a fine mist sheet, never droplets (trypophobia: no dots, holes or bubbles anywhere).
Textures: tex_props/ (Poly Haven, CC0; CREDITS_props.md).
Preview: xvfb-run -a blender -b --python props.py -- --preview <outdir> [--all]
"""
import bpy, math, os, sys, time, random
from mathutils import Vector, Matrix, Euler

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from layout import *  # noqa: E402,F401,F403

TEXDIR = os.path.join(HERE, "tex_props")
TAU = 2 * math.pi
FONT_BOLD = "/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf"

# ------------------------------------------------------------------ small maths
def clamp01(x): return 0.0 if x < 0 else 1.0 if x > 1 else x
def sstep(a, b, x):
    t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t)
def fract(x): return x - math.floor(x)
def hsh(n):
    s = math.sin(n * 127.1 + 311.7) * 43758.5453; return s - math.floor(s)
def lin(h, a=1.0):
    """sRGB hex -> linear RGBA"""
    h = h.lstrip("#"); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    f = lambda x: x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4
    return (f(c[0]), f(c[1]), f(c[2]), a)
def T(x=0, y=0, z=0): return Matrix.Translation((x, y, z))
def R(x=0, y=0, z=0): return Euler((x, y, z)).to_matrix().to_4x4()
def S(x, y=None, z=None): return Matrix.Diagonal((x, x if y is None else y, x if z is None else z, 1))


# ------------------------------------------------------------------ mesh builder
class MB:
    """vertices + faces with per-corner UVs (metres), a material index per face and an optional per-vertex colour"""
    def __init__(s):
        s.v, s.c, s.f, s.uv, s.mi, s.sm = [], [], [], [], [], []
        s.col = (1.0, 1.0, 1.0, 1.0); s.has_col = False
    def vert(s, p):
        s.v.append(Vector(p)); s.c.append(s.col); return len(s.v) - 1
    def face(s, idx, uvs, mi=0, smooth=True):
        s.f.append(tuple(idx)); s.uv.append([tuple(u) for u in uvs]); s.mi.append(mi); s.sm.append(smooth)
    def xf(s, st, M):
        if M is not None:
            for i in range(st, len(s.v)): s.v[i] = M @ s.v[i]
        return s
    def color(s, c):
        s.col = tuple(c); s.has_col = True; return s

    def box(s, sx, sy, sz, c=(0, 0, 0), mi=0, M=None, z0=True):
        """axis box of size sx, sy, sz; c = centre (bottom centre if z0)"""
        st = len(s.v); x, y, z = c; z = z + sz / 2 if z0 else z
        P = [s.vert((x + a * sx / 2, y + b * sy / 2, z + d * sz / 2)) for a in (-1, 1) for b in (-1, 1) for d in (-1, 1)]
        def q(i0, i1, i2, i3, su, sv): s.face((P[i0], P[i1], P[i2], P[i3]), [(0, 0), (su, 0), (su, sv), (0, sv)], mi, False)
        q(0, 4, 5, 1, sx, sz); q(6, 2, 3, 7, sx, sz); q(2, 0, 1, 3, sy, sz); q(4, 6, 7, 5, sy, sz); q(1, 5, 7, 3, sx, sy); q(2, 6, 4, 0, sx, sy)
        return s.xf(st, M)

    def sweep(s, pts, radius, seg=12, closed=False, caps=True, mi=0, prof=None, smooth=True, M=None, up=None):
        """a tube along a polyline (radius: float or one per point); prof: closed 2D profile in the (N, B) frame"""
        pts = [Vector(p) for p in pts]; n = len(pts); st = len(s.v)
        rad = list(radius) if isinstance(radius, (list, tuple)) else [radius] * n
        Tg = []
        for i in range(n):
            d = (pts[(i + 1) % n] - pts[i - 1]) if closed else (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)])
            Tg.append(d.normalized())
        a = Vector(up) if up is not None else (Vector((0, 0, 1)) if abs(Tg[0].z) < 0.9 else Vector((1, 0, 0)))
        Nn = [(a - Tg[0] * a.dot(Tg[0])).normalized()]
        for i in range(1, n):
            q = Tg[i - 1].rotation_difference(Tg[i]); v = q @ Nn[-1]; v = (v - Tg[i] * v.dot(Tg[i])).normalized(); Nn.append(v)
        Bn = [Tg[i].cross(Nn[i]) for i in range(n)]
        prof = prof or [(math.cos(TAU * k / seg), math.sin(TAU * k / seg)) for k in range(seg)]
        m = len(prof)
        Ls = [0.0]
        for i in range(1, n): Ls.append(Ls[-1] + (pts[i] - pts[i - 1]).length)
        for i in range(n):
            for (px, py) in prof: s.vert(pts[i] + (Nn[i] * px + Bn[i] * py) * rad[i])
        circ = TAU * max(rad)
        for i in range(n if closed else n - 1):
            j = (i + 1) % n; vj = Ls[i] + (pts[j] - pts[i]).length
            for k in range(m):
                k2 = (k + 1) % m
                s.face((st + i * m + k, st + i * m + k2, st + j * m + k2, st + j * m + k),
                       [(k / m * circ, Ls[i]), ((k + 1) / m * circ, Ls[i]), ((k + 1) / m * circ, vj), (k / m * circ, vj)], mi, smooth)
        if caps and not closed:
            r0, r1 = rad[0], rad[-1]
            s.face([st + k for k in range(m)][::-1], [(prof[k][0] * r0, prof[k][1] * r0) for k in range(m)][::-1], mi, False)
            e = st + (n - 1) * m
            s.face([e + k for k in range(m)], [(prof[k][0] * r1, prof[k][1] * r1) for k in range(m)], mi, False)
        return s.xf(st, M)

    def rod(s, a, b, r0, r1=None, seg=12, caps=True, mi=0, M=None):
        return s.sweep([a, b], [r0, r0 if r1 is None else r1], seg, caps=caps, mi=mi, M=M)

    def pipe(s, pts, r, bend=None, seg=12, caps=True, mi=0, M=None, steps=6):
        """polyline with rounded bends"""
        P = [Vector(p) for p in pts]; out = [P[0]]; bend = bend or r * 3
        for i in range(1, len(P) - 1):
            a, b, c = P[i - 1], P[i], P[i + 1]; bi = min(bend, (b - a).length / 2, (c - b).length / 2)
            e = b + (a - b).normalized() * bi; f = b + (c - b).normalized() * bi
            for k in range(steps + 1):
                t = k / steps; out.append(e * (1 - t) ** 2 + b * 2 * t * (1 - t) + f * t * t)
        out.append(P[-1])
        return s.sweep(out, r, seg, caps=caps, mi=mi, M=M)

    def ring(s, R_, r, seg=12, n=40, mi=0, M=None, prof=None):
        """torus in the XY plane"""
        pts = [(R_ * math.cos(TAU * k / n), R_ * math.sin(TAU * k / n), 0) for k in range(n)]
        return s.sweep(pts, r, seg, closed=True, mi=mi, M=M, prof=prof, up=(0, 0, 1))

    def lathe(s, prof, seg=24, mi=0, M=None, smooth=True):
        """surface of revolution around Z of [(r, z), ...] from bottom to top (outward normals)"""
        st = len(s.v); n = len(prof); rmax = max(p[0] for p in prof) or 1e-3
        for k in range(seg):
            a = TAU * k / seg
            for (r, z) in prof: s.vert((max(r, 1e-4) * math.cos(a), max(r, 1e-4) * math.sin(a), z))
        Ls = [0.0]
        for i in range(1, n): Ls.append(Ls[-1] + math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]))
        for k in range(seg):
            k2 = (k + 1) % seg; u0, u1 = k / seg * TAU * rmax, (k + 1) / seg * TAU * rmax
            for i in range(n - 1):
                s.face((st + k * n + i, st + k2 * n + i, st + k2 * n + i + 1, st + k * n + i + 1), [(u0, Ls[i]), (u1, Ls[i]), (u1, Ls[i + 1]), (u0, Ls[i + 1])], mi, smooth)
        return s.xf(st, M)

    def grid(s, fn, nu, nv, mi=0, uv=None, smooth=True, M=None, flip=False):
        st = len(s.v)
        for j in range(nv + 1):
            for i in range(nu + 1): s.vert(fn(i / nu, j / nv))
        U = (lambda a, b: uv(a, b)) if uv else (lambda a, b: (a, b))
        for j in range(nv):
            for i in range(nu):
                a = st + j * (nu + 1) + i; q = [a, a + 1, a + nu + 2, a + nu + 1]
                quv = [U(i / nu, j / nv), U((i + 1) / nu, j / nv), U((i + 1) / nu, (j + 1) / nv), U(i / nu, (j + 1) / nv)]
                if flip: q, quv = q[::-1], quv[::-1]
                s.face(q, quv, mi, smooth)
        return s.xf(st, M)

    def prism(s, poly, d, mi=0, M=None, smooth=True):
        """2D polygon in (x, z) extruded along y from -d/2 to d/2"""
        n = len(poly); st = len(s.v)
        area = sum(poly[i][0] * poly[(i + 1) % n][1] - poly[(i + 1) % n][0] * poly[i][1] for i in range(n))
        if area < 0: poly = poly[::-1]
        for yy in (-d / 2, d / 2):
            for (a, b) in poly: s.vert((a, yy, b))
        s.face([st + i for i in range(n)], [(a, b) for (a, b) in poly], mi, False)
        s.face([st + n + i for i in range(n)][::-1], [(a, b) for (a, b) in poly][::-1], mi, False)
        per = 0.0
        for i in range(n):
            j = (i + 1) % n; l = math.hypot(poly[j][0] - poly[i][0], poly[j][1] - poly[i][1])
            s.face((st + i, st + n + i, st + n + j, st + j), [(per, 0), (per, d), (per + l, d), (per + l, 0)], mi, smooth)
            per += l
        return s.xf(st, M)


    def loft(s, rings, mi=0, caps=True, smooth=False, M=None):
        """closed rings of equal length (lists of points), joined in order; caps at both ends (normals fixed later)"""
        st = len(s.v); m = len(rings[0]); R_ = [[Vector(p) for p in r] for r in rings]
        for r in R_:
            for p in r: s.vert(p)
        vs = [0.0]
        for i in range(1, len(R_)): vs.append(vs[-1] + (sum(R_[i], Vector()) / m - sum(R_[i - 1], Vector()) / m).length)
        for i in range(len(R_) - 1):
            us = [0.0]
            for k in range(m): us.append(us[-1] + (R_[i][(k + 1) % m] - R_[i][k]).length)
            for k in range(m):
                k2 = (k + 1) % m
                s.face((st + i * m + k, st + i * m + k2, st + (i + 1) * m + k2, st + (i + 1) * m + k),
                       [(us[k], vs[i]), (us[k + 1], vs[i]), (us[k + 1], vs[i + 1]), (us[k], vs[i + 1])], mi, smooth)
        if caps:
            for i, rev in ((0, True), (len(R_) - 1, False)):
                idx = [st + i * m + k for k in range(m)]; uv = [(p.x, p.y + p.z) for p in R_[i]]
                if rev: idx, uv = idx[::-1], uv[::-1]
                s.face(idx, uv, mi, False)
        return s.xf(st, M)

COLL = {"root": None}
def make(name, mb, mats, coll=None, parent=None, loc=(0, 0, 0), rot=(0, 0, 0), scale=None, smooth_angle=35.0, fix=False):
    return obj(name, mesh_only(name, mb, mats, smooth_angle, fix), coll, parent, loc, rot, scale)

def mesh_only(name, mb, mats, smooth_angle=35.0, fix=False):
    """a mesh datablock from a builder (shared by linked duplicates)"""
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in mb.v], [], mb.f)
    uvl = me.uv_layers.new(name="UVMap")
    uvl.data.foreach_set("uv", [c for face in mb.uv for u in face for c in u])
    me.polygons.foreach_set("material_index", mb.mi); me.polygons.foreach_set("use_smooth", mb.sm)
    if mb.has_col:
        ca = me.color_attributes.new("amp", "FLOAT_COLOR", "POINT")
        ca.data.foreach_set("color", [x for c in mb.c for x in c])
    me.use_auto_smooth = True; me.auto_smooth_angle = math.radians(smooth_angle)
    if fix:   # closed solids: point every face outward
        import bmesh
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    for m in (mats if isinstance(mats, (list, tuple)) else [mats]): me.materials.append(m)
    me.update()
    return me

def obj(name, data, coll=None, parent=None, loc=(0, 0, 0), rot=(0, 0, 0), scale=None):
    ob = bpy.data.objects.new(name, data); (coll or COLL["root"]).objects.link(ob)
    if parent is not None: ob.parent = parent
    ob.location = loc; ob.rotation_euler = rot
    if scale is not None: ob.scale = scale
    return ob

def empty(name, coll=None, parent=None, loc=(0, 0, 0), rot=(0, 0, 0)):
    return obj(name, None, coll, parent, loc, rot)


# ------------------------------------------------------------------ materials
IMGS = {}
def img(fn, cs):
    k = (fn, cs)
    if k not in IMGS:
        im = bpy.data.images.load(os.path.join(TEXDIR, fn), check_existing=True); im.colorspace_settings.name = cs; IMGS[k] = im
    return IMGS[k]

def mat_new(name, blend=None, shadow=None, cull=False, backface=True):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    if blend: m.blend_method = blend
    if shadow: m.shadow_method = shadow
    m.use_backface_culling = cull; m.show_transparent_back = backface
    return m, nt

def nd(nt, typ, **kw):
    n = nt.nodes.new(typ)
    for k, v in kw.items():
        if k in n.inputs: n.inputs[k].default_value = v
        else: setattr(n, k, v)
    return n

def ln(nt, a, b): nt.links.new(a, b)

def math_(nt, op, a, b=None, clamp=False):
    """math node; a/b are sockets or numbers"""
    n = nt.nodes.new("ShaderNodeMath"); n.operation = op; n.use_clamp = clamp
    for i, x in enumerate((a, b)):
        if x is None: continue
        if isinstance(x, (int, float)): n.inputs[i].default_value = x
        else: nt.links.new(x, n.inputs[i])
    return n.outputs[0]

def mrange(nt, x, a, b, c=0.0, d=1.0, smooth=True):
    n = nt.nodes.new("ShaderNodeMapRange"); n.interpolation_type = "SMOOTHSTEP" if smooth else "LINEAR"; n.clamp = True
    nt.links.new(x, n.inputs["Value"]); n.inputs["From Min"].default_value = a; n.inputs["From Max"].default_value = b
    n.inputs["To Min"].default_value = c; n.inputs["To Max"].default_value = d
    return n.outputs[0]

def ramp(nt, x, stops):
    n = nt.nodes.new("ShaderNodeValToRGB"); el = n.color_ramp.elements
    el[0].position, el[0].color = stops[0][0], stops[0][1]; el[1].position, el[1].color = stops[-1][0], stops[-1][1]
    for p, c in stops[1:-1]:
        e = el.new(p); e.color = c
    nt.links.new(x, n.inputs[0]); return n.outputs[0]

def principled(nt, **kw):
    b = nt.nodes.new("ShaderNodeBsdfPrincipled")
    for k, v in kw.items(): b.inputs[k].default_value = v
    return b

def out(nt, sh):
    o = nt.nodes.new("ShaderNodeOutputMaterial"); nt.links.new(sh, o.inputs[0]); return o

def photo(name, tex, tile, tint=None, rough=1.0, metal=0.0, nrm=1.0, sat=1.15, val=1.0, coat=0.0, spec=0.5):
    """a Poly Haven material (diffuse / GL normal / roughness), UVs in metres, tile = metres per repeat"""
    m, nt = mat_new(name)
    bs = principled(nt, Metallic=metal); bs.inputs["Specular IOR Level"].default_value = spec
    if coat: bs.inputs["Coat Weight"].default_value = coat
    out(nt, bs.outputs[0])
    tc = nt.nodes.new("ShaderNodeTexCoord"); mp = nd(nt, "ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1 / tile, 1 / tile, 1)
    ln(nt, tc.outputs["UV"], mp.inputs["Vector"])
    def im(suffix, cs):
        n = nt.nodes.new("ShaderNodeTexImage"); n.image = img(f"{tex}_{suffix}.jpg", cs); ln(nt, mp.outputs[0], n.inputs[0]); return n
    col = im("diff", "sRGB").outputs["Color"]
    hs = nd(nt, "ShaderNodeHueSaturation", Saturation=sat, Value=val); ln(nt, col, hs.inputs["Color"]); col = hs.outputs[0]
    if tint:
        mx = nd(nt, "ShaderNodeMixRGB", blend_type="MULTIPLY"); mx.inputs[0].default_value = 1; mx.inputs[2].default_value = lin(tint)
        ln(nt, col, mx.inputs[1]); col = mx.outputs[0]
    ln(nt, col, bs.inputs["Base Color"])
    ln(nt, math_(nt, "MULTIPLY", im("rough", "Non-Color").outputs[0], rough), bs.inputs["Roughness"])
    nm = nd(nt, "ShaderNodeNormalMap", Strength=nrm); ln(nt, im("nor", "Non-Color").outputs[0], nm.inputs["Color"]); ln(nt, nm.outputs[0], bs.inputs["Normal"])
    m["bsdf"] = bs.name
    return m

def plain(name, color, rough=0.5, metal=0.0, emit=None, estr=0.0, coat=0.0, spec=0.5, alpha=None):
    m, nt = mat_new(name)
    bs = principled(nt, **{"Base Color": lin(color) if isinstance(color, str) else color, "Roughness": rough, "Metallic": metal, "Specular IOR Level": spec})
    if coat: bs.inputs["Coat Weight"].default_value = coat
    if emit:
        bs.inputs["Emission Color"].default_value = lin(emit) if isinstance(emit, str) else emit; bs.inputs["Emission Strength"].default_value = estr
    if alpha is not None:
        bs.inputs["Alpha"].default_value = alpha; m.blend_method = "BLEND"; m.shadow_method = "NONE"
    out(nt, bs.outputs[0]); m["bsdf"] = bs.name
    return m

def emission_mat(name, color, strength):
    m, nt = mat_new(name, shadow="NONE")
    e = nd(nt, "ShaderNodeEmission", Color=lin(color) if isinstance(color, str) else color, Strength=strength); out(nt, e.outputs[0])
    m["emit"] = e.name
    return m


class Mats:
    """the shared material library (built once per build())"""
    def __init__(s):
        s.galv = photo("p_galv", "rusty_metal_sheet", 0.8, tint="#eef2f5", rough=0.75, metal=0.55, sat=0.9)
        s.rust = photo("p_rust", "rusty_metal_05", 1.0, rough=1.0, metal=0.35, sat=1.2)
        s.rustred = photo("p_rustred", "rusty_painted_metal", 1.0, rough=1.0, metal=0.25, sat=1.15)
        s.green = photo("p_green", "green_metal_rust", 0.9, rough=0.85, metal=0.3, sat=1.25)
        s.redpaint = photo("p_redpaint", "rusty_painted_metal", 0.45, rough=0.75, metal=0.2, sat=1.25)
        s.planks = photo("p_planks", "weathered_planks", 1.6, tint="#fff0dc", rough=1.0, sat=1.1)
        s.planks_dark = photo("p_planks_dark", "weathered_planks", 1.2, tint="#c9a888", rough=1.0, sat=1.1)
        s.roof = photo("p_roof", "rusty_corrugated_iron", 3.66, rough=0.9, metal=0.45, sat=1.15)
        s.ply = photo("p_ply", "plywood", 1.2, tint="#ffe2b8", rough=0.95, sat=1.1)
        s.concrete = photo("p_concrete", "dirty_concrete", 1.5, tint="#e6dfd6", rough=1.0)
        s.brass = plain("m_brass", "#c99a3c", rough=0.3, metal=0.85)
        s.steel = plain("m_steel", "#9aa1a8", rough=0.35, metal=0.85)
        s.chrome = plain("m_chrome", "#eceef0", rough=0.08, metal=1.0)
        s.iron = plain("m_iron", "#2c2c2e", rough=0.55, metal=0.6)
        s.rubber = plain("m_rubber", "#1c1b1b", rough=0.85, spec=0.3)
        s.wood = plain("m_wood", "#7c5a3a", rough=0.85)
        s.char = plain("m_char", "#24170f", rough=0.95, spec=0.2)
        s.dark = plain("m_dark", "#141210", rough=0.8)
        s.black = plain("m_black", "#0e0e10", rough=0.45)


# ------------------------------------------------------------------ effect materials (driven per object through Object Info)
def spray_mat(name, sheet):
    """streaked glossy water (tubes) or a fine mist fan (sheet). Object colour R = on; vertex colour amp: R strength, B pulse"""
    m, nt = mat_new(name, blend="BLEND", shadow="NONE", cull=not sheet, backface=sheet)
    tc = nt.nodes.new("ShaderNodeTexCoord"); sp = nd(nt, "ShaderNodeSeparateXYZ"); ln(nt, tc.outputs["UV"], sp.inputs[0])
    s_, v_ = sp.outputs[0], sp.outputs[1]
    at = nd(nt, "ShaderNodeAttribute", attribute_name="amp"); ac = nd(nt, "ShaderNodeSeparateColor"); ln(nt, at.outputs["Color"], ac.inputs[0])
    oi = nt.nodes.new("ShaderNodeObjectInfo"); oc = nd(nt, "ShaderNodeSeparateColor"); ln(nt, oi.outputs["Color"], oc.inputs[0])
    tm = nd(nt, "ShaderNodeValue"); tm.name = "time"; tm.label = "time"
    rnd = oi.outputs["Random"]
    on = math_(nt, "MULTIPLY", oc.outputs[0], ac.outputs[0])
    if not sheet:
        u = math_(nt, "ADD", math_(nt, "SUBTRACT", math_(nt, "MULTIPLY", s_, 2.6), math_(nt, "MULTIPLY", tm.outputs[0], 1.35)), math_(nt, "MULTIPLY", rnd, 9.0))
        cv = nd(nt, "ShaderNodeCombineXYZ"); ln(nt, u, cv.inputs[0]); ln(nt, math_(nt, "MULTIPLY", v_, 7.0), cv.inputs[1]); ln(nt, math_(nt, "MULTIPLY", rnd, 3.0), cv.inputs[2])
        nz = nd(nt, "ShaderNodeTexNoise", Scale=2.4, Detail=3.0, Roughness=0.6, Distortion=0.3); ln(nt, cv.outputs[0], nz.inputs["Vector"])
        streak = mrange(nt, nz.outputs["Fac"], 0.35, 0.7)
        lw = nd(nt, "ShaderNodeLayerWeight", Blend=0.5)
        core = math_(nt, "POWER", math_(nt, "SUBTRACT", 1.0, lw.outputs["Facing"]), 1.6)
        env = math_(nt, "MULTIPLY", mrange(nt, s_, 0.0, 0.03), mrange(nt, s_, 0.5, 1.0, 1.0, 0.0))
        near = mrange(nt, s_, 0.02, 0.28, 1.0, 0.0)
        a1 = math_(nt, "MULTIPLY", math_(nt, "MULTIPLY", env, core), math_(nt, "ADD", 0.15, math_(nt, "MULTIPLY", streak, 0.85)))
        a2 = math_(nt, "MULTIPLY", math_(nt, "MULTIPLY", near, core), 0.9)
        a = math_(nt, "MAXIMUM", a1, a2)
        # the impact arm chops the side fan: pulses
        pl = mrange(nt, math_(nt, "SINE", math_(nt, "ADD", math_(nt, "MULTIPLY", tm.outputs[0], 11.3), math_(nt, "MULTIPLY", rnd, 40.0))), 0.2, 1.0)
        pm = math_(nt, "ADD", math_(nt, "SUBTRACT", 1.0, ac.outputs[2]), math_(nt, "MULTIPLY", ac.outputs[2], pl))
        alpha = math_(nt, "MULTIPLY", math_(nt, "MULTIPLY", a, on), pm, clamp=True)
        bs = principled(nt, **{"Base Color": (0.80, 0.90, 1.0, 1), "Roughness": 0.1, "Specular IOR Level": 0.8, "Emission Color": (0.62, 0.78, 1.0, 1), "Emission Strength": 0.45, "IOR": 1.33})
        ln(nt, alpha, bs.inputs["Alpha"]); out(nt, bs.outputs[0])
    else:
        u = math_(nt, "ADD", math_(nt, "SUBTRACT", math_(nt, "MULTIPLY", s_, 2.0), math_(nt, "MULTIPLY", tm.outputs[0], 0.9)), math_(nt, "MULTIPLY", rnd, 9.0))
        cv = nd(nt, "ShaderNodeCombineXYZ"); ln(nt, u, cv.inputs[0]); ln(nt, math_(nt, "MULTIPLY", v_, 9.0), cv.inputs[1])
        nz = nd(nt, "ShaderNodeTexNoise", Scale=2.2, Detail=3.0, Roughness=0.6, Distortion=0.2); ln(nt, cv.outputs[0], nz.inputs["Vector"])
        streak = mrange(nt, nz.outputs["Fac"], 0.35, 0.72)
        env = math_(nt, "MULTIPLY", mrange(nt, s_, 0.08, 0.3), mrange(nt, s_, 0.7, 1.0, 1.0, 0.0))
        env = math_(nt, "MULTIPLY", env, math_(nt, "MULTIPLY", math_(nt, "POWER", math_(nt, "SUBTRACT", 1.0, v_), 1.4), mrange(nt, v_, 0.0, 0.08)))
        alpha = math_(nt, "MULTIPLY", math_(nt, "MULTIPLY", env, math_(nt, "ADD", 0.14, math_(nt, "MULTIPLY", streak, 0.4))), on, clamp=True)
        em = nd(nt, "ShaderNodeEmission", Color=(0.72, 0.84, 1.0, 1), Strength=0.8); tr = nt.nodes.new("ShaderNodeBsdfTransparent")
        mx = nt.nodes.new("ShaderNodeMixShader"); ln(nt, alpha, mx.inputs[0]); ln(nt, tr.outputs[0], mx.inputs[1]); ln(nt, em.outputs[0], mx.inputs[2]); out(nt, mx.outputs[0])
    return m

def flame_mat(name, core):
    """additive flame tongues: rising noise carves each tongue into licks of uneven height, soft at the silhouette.
    Vertex colour amp: R = height along its own tongue (0..1), G = the tongue's seed. Object colour R = strength (0 = out)"""
    m, nt = mat_new(name, blend="BLEND", shadow="NONE", cull=True, backface=False)
    tc = nt.nodes.new("ShaderNodeTexCoord"); sp = nd(nt, "ShaderNodeSeparateXYZ"); ln(nt, tc.outputs["Object"], sp.inputs[0])
    oi = nt.nodes.new("ShaderNodeObjectInfo"); oc = nd(nt, "ShaderNodeSeparateColor"); ln(nt, oi.outputs["Color"], oc.inputs[0])
    at = nd(nt, "ShaderNodeAttribute", attribute_name="amp"); ac = nd(nt, "ShaderNodeSeparateColor"); ln(nt, at.outputs["Color"], ac.inputs[0])
    q, seed = ac.outputs[0], ac.outputs[1]
    tm = nd(nt, "ShaderNodeValue"); tm.name = "time"; tm.label = "time"; rnd = oi.outputs["Random"]
    x, y, z = sp.outputs[0], sp.outputs[1], sp.outputs[2]
    def nz(sx, sz, speed, scale, detail, rough, off):
        cv = nd(nt, "ShaderNodeCombineXYZ")
        ln(nt, math_(nt, "ADD", math_(nt, "MULTIPLY", x, sx), math_(nt, "ADD", math_(nt, "MULTIPLY", rnd, 17.0 + off), math_(nt, "MULTIPLY", seed, 11.0))), cv.inputs[0])
        ln(nt, math_(nt, "ADD", math_(nt, "MULTIPLY", y, sx), math_(nt, "MULTIPLY", seed, 7.0 + off)), cv.inputs[1])
        ln(nt, math_(nt, "SUBTRACT", math_(nt, "MULTIPLY", z, sz), math_(nt, "MULTIPLY", tm.outputs[0], speed)), cv.inputs[2])
        n = nd(nt, "ShaderNodeTexNoise", Scale=scale, Detail=detail, Roughness=rough); ln(nt, cv.outputs[0], n.inputs["Vector"])
        return n.outputs["Fac"]
    fine = nz(3.6, 2.1, 3.4, 1.7, 2.0, 0.55, 0.0)        # turbulence that eats the edges
    tongue = nz(1.9, 1.1, 2.2, 1.4, 1.0, 0.5, 5.0)       # big licks: uneven heights
    top = mrange(nt, math_(nt, "ADD", q, math_(nt, "MULTIPLY", math_(nt, "SUBTRACT", tongue, 0.5), 1.4)), 0.2, 0.95, 1.0, 0.0)
    bot = mrange(nt, q, 0.0, 0.14)
    lw = nd(nt, "ShaderNodeLayerWeight", Blend=0.5)
    edge = math_(nt, "POWER", math_(nt, "SUBTRACT", 1.0, lw.outputs["Facing"]), 1.8)
    heat = math_(nt, "MULTIPLY", math_(nt, "MULTIPLY", math_(nt, "MULTIPLY", edge, top), bot), 1.8)
    heat = math_(nt, "SUBTRACT", heat, math_(nt, "MULTIPLY", math_(nt, "SUBTRACT", fine, 0.45), 1.0 if core else 1.7))
    heat = math_(nt, "SUBTRACT", heat, math_(nt, "MULTIPLY", q, 0.3))
    mask = mrange(nt, heat, 0.0, 0.32)
    if core:
        col = ramp(nt, heat, [(0.0, (1.0, 0.34, 0.03, 1)), (0.5, (1.0, 0.62, 0.14, 1)), (1.0, (1.0, 0.86, 0.52, 1))]); k = 1.3
    else:
        col = ramp(nt, heat, [(0.0, (0.5, 0.03, 0.0, 1)), (0.2, (0.95, 0.13, 0.01, 1)), (0.45, (1.0, 0.32, 0.02, 1)), (0.8, (1.0, 0.55, 0.1, 1)), (1.0, (1.0, 0.75, 0.32, 1))]); k = 1.25
    strength = math_(nt, "MULTIPLY", math_(nt, "MULTIPLY", mask, oc.outputs[0]), k)
    em = nt.nodes.new("ShaderNodeEmission"); ln(nt, col, em.inputs["Color"]); ln(nt, strength, em.inputs["Strength"])
    tr = nt.nodes.new("ShaderNodeBsdfTransparent"); ad = nt.nodes.new("ShaderNodeAddShader")
    ln(nt, em.outputs[0], ad.inputs[0]); ln(nt, tr.outputs[0], ad.inputs[1]); out(nt, ad.outputs[0])
    return m

def glow_disc_mat(name, color, k):
    """additive pool of light on the ground: UV.x = distance from the centre (0..1); Object colour R = strength"""
    m, nt = mat_new(name, blend="BLEND", shadow="NONE", cull=True, backface=False)
    tc = nt.nodes.new("ShaderNodeTexCoord"); sp = nd(nt, "ShaderNodeSeparateXYZ"); ln(nt, tc.outputs["UV"], sp.inputs[0])
    oi = nt.nodes.new("ShaderNodeObjectInfo"); oc = nd(nt, "ShaderNodeSeparateColor"); ln(nt, oi.outputs["Color"], oc.inputs[0])
    fall = math_(nt, "POWER", math_(nt, "SUBTRACT", 1.0, sp.outputs[0], clamp=True), 2.4)
    em = nd(nt, "ShaderNodeEmission", Color=color); ln(nt, math_(nt, "MULTIPLY", math_(nt, "MULTIPLY", fall, oc.outputs[0]), k), em.inputs["Strength"])
    tr = nt.nodes.new("ShaderNodeBsdfTransparent"); ad = nt.nodes.new("ShaderNodeAddShader")
    ln(nt, em.outputs[0], ad.inputs[0]); ln(nt, tr.outputs[0], ad.inputs[1]); out(nt, ad.outputs[0])
    return m

def smoke_mat(name):
    """soft smoke puff: Object colour R = alpha, G = lightness (0 sooty .. 1 pale), B = warm underglow"""
    m, nt = mat_new(name, blend="BLEND", shadow="NONE", cull=True, backface=False)
    tc = nt.nodes.new("ShaderNodeTexCoord"); oi = nt.nodes.new("ShaderNodeObjectInfo"); oc = nd(nt, "ShaderNodeSeparateColor"); ln(nt, oi.outputs["Color"], oc.inputs[0])
    tm = nd(nt, "ShaderNodeValue"); tm.name = "time"; tm.label = "time"
    va = nd(nt, "ShaderNodeVectorMath", operation="ADD"); ln(nt, tc.outputs["Object"], va.inputs[0])
    cvr = nd(nt, "ShaderNodeCombineXYZ"); ln(nt, math_(nt, "MULTIPLY", oi.outputs["Random"], 13.0), cvr.inputs[0]); ln(nt, math_(nt, "MULTIPLY", tm.outputs[0], -0.25), cvr.inputs[2])
    ln(nt, cvr.outputs[0], va.inputs[1])
    nz = nd(nt, "ShaderNodeTexNoise", Scale=1.6, Detail=3.0, Roughness=0.55, Distortion=0.4); ln(nt, va.outputs[0], nz.inputs["Vector"])
    lw = nd(nt, "ShaderNodeLayerWeight", Blend=0.5)
    core = math_(nt, "POWER", math_(nt, "SUBTRACT", 1.0, lw.outputs["Facing"]), 1.8)
    a = math_(nt, "MULTIPLY", math_(nt, "MULTIPLY", core, mrange(nt, nz.outputs["Fac"], 0.3, 0.68, 0.15, 1.0)), oc.outputs[0], clamp=True)
    mixc = nd(nt, "ShaderNodeMixRGB", blend_type="MIX"); ln(nt, oc.outputs[1], mixc.inputs[0])
    mixc.inputs[1].default_value = (0.012, 0.011, 0.010, 1); mixc.inputs[2].default_value = (0.30, 0.31, 0.33, 1)
    df = nt.nodes.new("ShaderNodeBsdfDiffuse"); ln(nt, mixc.outputs[0], df.inputs["Color"])
    sp = nd(nt, "ShaderNodeSeparateXYZ"); ln(nt, tc.outputs["Object"], sp.inputs[0])
    warm = math_(nt, "MULTIPLY", oc.outputs[2], mrange(nt, sp.outputs[2], -0.6, 0.4, 1.0, 0.0))
    em = nd(nt, "ShaderNodeEmission", Color=(1.0, 0.36, 0.08, 1)); ln(nt, math_(nt, "MULTIPLY", warm, 0.9), em.inputs["Strength"])
    ad = nt.nodes.new("ShaderNodeAddShader"); ln(nt, df.outputs[0], ad.inputs[0]); ln(nt, em.outputs[0], ad.inputs[1])
    tr = nt.nodes.new("ShaderNodeBsdfTransparent"); mx = nt.nodes.new("ShaderNodeMixShader")
    ln(nt, a, mx.inputs[0]); ln(nt, tr.outputs[0], mx.inputs[1]); ln(nt, ad.outputs[0], mx.inputs[2]); out(nt, mx.outputs[0])
    return m

def glow_photo(base, name, color, kmax, zlo=None, zhi=None):
    """a copy of a photo material whose emission follows Object colour R (fire light inside the barrel, the coals)"""
    m = base.copy(); m.name = name; nt = m.node_tree; bs = nt.nodes[m["bsdf"]]
    oi = nt.nodes.new("ShaderNodeObjectInfo"); oc = nd(nt, "ShaderNodeSeparateColor"); ln(nt, oi.outputs["Color"], oc.inputs[0])
    k = math_(nt, "MULTIPLY", oc.outputs[0], kmax)
    if zlo is not None:
        tc = nt.nodes.new("ShaderNodeTexCoord"); sp = nd(nt, "ShaderNodeSeparateXYZ"); ln(nt, tc.outputs["Object"], sp.inputs[0])
        k = math_(nt, "MULTIPLY", k, mrange(nt, sp.outputs[2], zlo, zhi))
    bs.inputs["Emission Color"].default_value = color; ln(nt, k, bs.inputs["Emission Strength"])
    return m

def ember_mat(name):
    m, nt = mat_new(name)
    tc = nt.nodes.new("ShaderNodeTexCoord"); oi = nt.nodes.new("ShaderNodeObjectInfo"); oc = nd(nt, "ShaderNodeSeparateColor"); ln(nt, oi.outputs["Color"], oc.inputs[0])
    tm = nd(nt, "ShaderNodeValue"); tm.name = "time"; tm.label = "time"
    va = nd(nt, "ShaderNodeVectorMath", operation="ADD"); ln(nt, tc.outputs["Object"], va.inputs[0])
    cvt = nd(nt, "ShaderNodeCombineXYZ"); ln(nt, math_(nt, "MULTIPLY", tm.outputs[0], 0.15), cvt.inputs[2]); ln(nt, cvt.outputs[0], va.inputs[1])
    nz = nd(nt, "ShaderNodeTexNoise", Scale=7.0, Detail=3.0, Roughness=0.6, Distortion=1.2); ln(nt, va.outputs[0], nz.inputs["Vector"])
    hot = mrange(nt, nz.outputs["Fac"], 0.38, 0.68)
    col = ramp(nt, hot, [(0.0, (0.25, 0.02, 0.0, 1)), (0.5, (1.0, 0.25, 0.02, 1)), (1.0, (1.0, 0.7, 0.25, 1))])
    bs = principled(nt, **{"Base Color": (0.02, 0.015, 0.012, 1), "Roughness": 0.95})
    ln(nt, col, bs.inputs["Emission Color"]); ln(nt, math_(nt, "MULTIPLY", math_(nt, "ADD", math_(nt, "MULTIPLY", hot, 1.6), 0.25), oc.outputs[0]), bs.inputs["Emission Strength"])
    out(nt, bs.outputs[0])
    return m


def set_time(mats, t):
    for m in mats:
        n = m.node_tree.nodes.get("time")
        if n is not None and abs(n.outputs[0].default_value - t) > 1e-6: n.outputs[0].default_value = t


# ------------------------------------------------------------------ sprinklers
RISER = 4.3                                    # heads just above the ~4 m canopies (over-tree frost sprinklers)
HEAD_S = 1.35
SPR_ROWS_F = ROWS_F[:3]
SPR_ROWS_N = ROWS_N[:3]
SPR_Y = [y + 3.0 for y in TREES_Y[:4]]      # between the trees of the front rows
SPR_OFF = 0.9                                  # off the row centre so the riser clears the canopy
NOZ = math.radians(24)
HEADER_Y = VALVE[1] + 0.85                     # the farmer's header pipe runs along the grove edge

def spray_mesh(tip, X=6.2, drop=3.9):
    """one head's water in local coords (nozzle along +X): the live jet, two older jets (the head turns), the arm's
    side fan and a fine mist sheet trailing the rotation. UV.x = s along the throw; vertex colour amp R = strength,
    B = pulse; tubes and sheet go to separate material slots"""
    mb = MB()
    def traj(s, X_, al, dr, yaw):
        ta = math.tan(al); k2 = (ta * X_ + dr) / (X_ * X_); x = s * X_
        p = Vector((tip.x + x, 0.0, tip.z + ta * x - k2 * x * x))
        return Matrix.Rotation(yaw, 3, "Z") @ p
    def jet(amp, X_, al, dr, yaw, w0, w1, n=20, pulse=0.0):
        mb.color((amp, 0.0, pulse, 1.0))
        pts, rad = [], []
        for i in range(n + 1):
            s = (i / n) ** 1.3; pts.append(traj(s, X_, al, dr, yaw)); rad.append(w0 + (w1 - w0) * s ** 1.5)
        st = len(mb.f); mb.sweep(pts, rad, seg=8, caps=False, mi=0)
        # UV.x = s (0..1 along), UV.y = around (0..1)
        k = 0
        for i in range(n):
            for j in range(8):
                f = st + k; s0, s1 = (i / n) ** 1.3, ((i + 1) / n) ** 1.3
                mb.uv[f] = [(s0, j / 8), (s0, (j + 1) / 8), (s1, (j + 1) / 8), (s1, j / 8)]; k += 1
    def sheet(amp, X_, al, dr, yaw0, yaw1, ns=14, na=9):
        mb.color((amp, 1.0, 0.0, 1.0))
        mb.grid(lambda u, v: traj(0.1 + 0.9 * u, X_, al, dr * (1 + 0.12 * v), yaw0 + (yaw1 - yaw0) * v), ns, na, mi=1,
                uv=lambda u, v: (0.1 + 0.9 * u, v))
    jet(1.0, X, NOZ, drop, 0.0, 0.010, 0.26)
    jet(0.55, X, NOZ, drop, -0.14, 0.02, 0.36)
    jet(0.3, X, NOZ, drop, -0.32, 0.03, 0.45)
    jet(0.8, 2.3, math.radians(5), 1.2, 0.5, 0.012, 0.22, n=12, pulse=1.0)
    sheet(1.0, X, NOZ, drop, -0.04, -0.95)
    return mb

def build_sprinklers(M, coll):
    jm, sm = spray_mat("fx_spray_jet", False), spray_mat("fx_spray_mist", True)
    # shared meshes
    rb = MB()
    rb.rod((0, 0, 0.035), (0, 0, RISER - 0.05), 0.021, seg=10)
    rb.rod((0, 0, RISER - 0.06), (0, 0, RISER), 0.028, seg=10)
    rb.rod((0, 0, 2.1), (0, 0, 2.17), 0.027, seg=10)
    rb.rod((0, -0.07, 0.035), (0, 0.07, 0.035), 0.045, seg=10)
    rb.rod((0, 0, 0.035), (0, 0, 0.12), 0.03, 0.026, seg=10)
    rb.box(0.045, 0.045, 2.6, (0.075, 0, 0), mi=1)
    rb.box(0.11, 0.06, 0.025, (0.04, 0, 1.3), mi=2); rb.box(0.11, 0.06, 0.025, (0.04, 0, 2.45), mi=2)
    riser_me = mesh_only("spr_riser_proto", rb, [M.galv, M.wood, M.black])
    ca, sa = math.cos(NOZ), math.sin(NOZ)
    hb = MB()
    hb.lathe([(0.0, 0.0), (0.018, 0.0), (0.018, 0.04), (0.017, 0.042), (0.014, 0.075), (0.0, 0.076)], seg=14)
    hb.rod((0, 0, 0.062), (0.11 * ca, 0, 0.062 + 0.11 * sa), 0.011, 0.0065, seg=10)
    hb.rod((0, 0, 0.075), (0, 0, 0.155), 0.0045, seg=6)
    hb.rod((0, 0.0, 0.15), (0.075, 0.0, 0.15), 0.004, seg=6)          # the bridge holding the arm pin
    hb.xf(0, S(HEAD_S))
    head_me = mesh_only("spr_head_proto", hb, [M.brass])
    ab = MB()
    ab.box(0.17, 0.014, 0.008, (0.025, 0, 0.112))
    ab.box(0.012, 0.02, 0.045, (0.105, 0.012, 0.062))
    ab.box(0.032, 0.022, 0.024, (-0.055, 0, 0.094))
    ab.ring(0.01, 0.0028, seg=6, n=14, M=T(0, 0, 0.142))
    ab.xf(0, S(HEAD_S))
    arm_me = mesh_only("spr_arm_proto", ab, [M.brass])
    tip = Vector((0.11 * ca, 0, 0.062 + 0.11 * sa)) * HEAD_S
    spray_me = mesh_only("spr_spray_proto", spray_mesh(tip), [jm, sm])

    heads = []
    for grp, rows in ((0, SPR_ROWS_F), (1, SPR_ROWS_N)):
        for ri, row in enumerate(rows):
            for y in SPR_Y:
                x = row + SPR_OFF; i = len(heads)
                r = obj(f"spr_riser_{i}", riser_me, coll, loc=(x, y, 0))
                h = obj(f"spr_head_{i}", head_me, coll, loc=(x, y, RISER))
                a = obj(f"spr_arm_{i}", arm_me, coll, parent=h)
                sp = obj(f"spr_spray_{i}", spray_me, coll, parent=h)
                sp.color = (0, 0, 0, 1)
                heads.append(dict(grp=grp, head=h, arm=a, spray=sp, ph=hsh(i * 7.31 + 2.2), part=(ri == 0), cen=(math.pi if grp == 0 else 0.0)))
    # ground pipes: laterals along each row (+Y) and a header along the grove edge
    gb = MB()
    for rows in (SPR_ROWS_F, SPR_ROWS_N):
        for row in rows:
            x = row + SPR_OFF
            gb.rod((x, HEADER_Y, 0.035), (x, SPR_Y[-1] + 2.5, 0.035), 0.035, seg=10)
            gb.rod((x, HEADER_Y - 0.08, 0.05), (x, HEADER_Y + 0.08, 0.05), 0.058, seg=10)   # the tee on the header
    gb.rod((VALVE[0] - 0.3, HEADER_Y, 0.05), (min(SPR_ROWS_F) + SPR_OFF - 0.25, HEADER_Y, 0.05), 0.05, seg=12)
    gb.rod((2.6, HEADER_Y, 0.05), (max(SPR_ROWS_N) + SPR_OFF + 0.25, HEADER_Y, 0.05), 0.05, seg=12)
    gb.pipe([(2.6, HEADER_Y, 0.05), (2.2, HEADER_Y, 0.05), (2.2, HEADER_Y, -0.3)], 0.05, seg=12)
    gb.lathe([(0.0, -0.02), (0.16, -0.02), (0.15, 0.05), (0.0, 0.06)], seg=16, mi=1, M=T(2.2, HEADER_Y, 0))
    make("spr_ground_pipes", gb, [M.galv, M.concrete], coll)

    def update(farmer_on, neigh_on, t):
        set_time((jm, sm), t)
        for h in heads:
            on = clamp01(neigh_on if h["grp"] else farmer_on); run = on > 0.001
            if h["part"]:
                ph = (t * 0.21 if run else 0.0) + h["ph"] * TAU
                th = h["cen"] + 1.2 * math.sin(ph); rev = math.cos(ph) < 0
            else:
                th = h["ph"] * TAU + (t * (0.2 + 0.1 * h["ph"]) if run else 0.0); rev = False
            sw = (max(0.0, math.sin(t * 11.3 + h["ph"] * 40.0)) ** 3) * 0.9 * min(1.0, on * 2) if run else 0.0
            h["head"].rotation_euler.z = th
            h["arm"].rotation_euler.z = -sw
            k = 0.55 + 0.45 * on
            sp = h["spray"]; sp.scale = (k, -k if rev else k, 1.0); sp.color = (on, 0.0, 0.0, 1.0)
            sp.hide_render = not run
    return update


# ------------------------------------------------------------------ fire barrels
BAR_R, BAR_H = 0.29, 0.88
LIT_FIRE_SHADOW = tuple(int(c) for c in os.environ.get("PROPS_FIRE_SHADOW", "0").split(",") if c != "")          # barrels whose light casts soft shadows (cost: one cube map each)

def build_fires(M, coll):
    fo, fc, smk, emb = flame_mat("fx_flame", False), flame_mat("fx_flame_core", True), smoke_mat("fx_smoke"), ember_mat("fx_embers")
    soot = glow_photo(photo("p_soot", "rusty_metal_05", 0.9, tint="#5a4436", rough=1.0, metal=0.2), "p_soot_glow", (1.0, 0.36, 0.08, 1), 1.6, 0.45, 0.85)
    vent = emission_mat("fx_vent", "#ff7a1c", 0.0)
    vnt = vent.node_tree; oi = vnt.nodes.new("ShaderNodeObjectInfo"); oc = nd(vnt, "ShaderNodeSeparateColor"); ln(vnt, oi.outputs["Color"], oc.inputs[0])
    ln(vnt, math_(vnt, "MULTIPLY", oc.outputs[0], 1.1), vnt.nodes[vent["emit"]].inputs["Strength"])
    # barrel shell (rust outside, sooty glowing inside), coals, the draft vent, two charred sticks
    bb = MB()
    bb.lathe([(BAR_R, 0.0), (BAR_R, BAR_H)], seg=36)
    bb.ring(BAR_R, 0.012, seg=8, n=40, M=T(0, 0, BAR_H))
    for z in (0.015, BAR_H * 0.34, BAR_H * 0.67): bb.ring(BAR_R + 0.002, 0.008, seg=6, n=40, M=T(0, 0, z))
    bb.lathe([(BAR_R - 0.006, BAR_H - 0.004), (BAR_R - 0.006, 0.3)], seg=36, mi=1)
    bb.lathe([(0.0, 0.70), (BAR_R - 0.007, 0.70)][::-1], seg=36, mi=2)
    # the draft vent cut low on the lane side: a curved glowing patch
    bb.grid(lambda u, v: Vector((math.sin((u - 0.5) * 0.52) * (BAR_R + 0.003), -math.cos((u - 0.5) * 0.52) * (BAR_R + 0.003), 0.07 + 0.1 * v)), 6, 1, mi=3)
    bb.rod((0.06, -0.04, 0.55), (-0.16, 0.1, 1.12), 0.028, 0.022, seg=7, mi=4)
    bb.rod((-0.08, 0.05, 0.55), (0.14, -0.12, 1.02), 0.024, 0.02, seg=7, mi=4)
    barrel_me = mesh_only("fire_barrel_proto", bb, [M.rust, soot, emb, vent, M.char])
    # flames: an outer shell and a hot core (surfaces of revolution; the shader erodes them into tongues)
    def shell(h, r, n=18):
        prof = []
        for i in range(n + 1):
            z = h * i / n; q = z / h
            rr = r * (math.sin(min(1.0, q / 0.22) * math.pi / 2) ** 0.7) * (1 - q) ** 0.75
            prof.append((rr, z))
        return prof
    flb = MB(); flb.lathe(shell(1.35, 0.3), seg=24, mi=0); flb.lathe(shell(0.62, 0.17), seg=16, mi=1, M=T(0, 0, 0.04))
    flame_me = mesh_only("fire_flame_proto", flb, [fo, fc])
    pb = MB(); pb.lathe([(math.sin(math.pi * i / 8) * 0.5, -0.5 * math.cos(math.pi * i / 8)) for i in range(9)], seg=12)
    puff_me = mesh_only("fx_puff_proto", pb, [smk])

    bars = []
    for i, (x, y, z) in enumerate(BARRELS):
        b = obj(f"fire_barrel_{i}", barrel_me, coll, loc=(x, y, z), rot=(0.012 * math.sin(i * 3.1), 0.01 * math.cos(i * 2.3), (hsh(i + 0.3) - 0.5) * 0.6))
        if i % 3 == 1:
            b.material_slots[0].link = "OBJECT"; b.material_slots[0].material = M.rustred
        b.color = (0, 0, 0, 1)
        f = obj(f"fire_flame_{i}", flame_me, coll, parent=b, loc=(0, 0, 0.6)); f.color = (0, 0, 0, 1)
        ld = bpy.data.lights.new(f"fire_light_{i}", "POINT"); ld.color = (1.0, 0.52, 0.2); ld.energy = 0.0
        ld.shadow_soft_size = 0.18; ld.use_shadow = i in LIT_FIRE_SHADOW
        ld.use_custom_distance = True; ld.cutoff_distance = 14.0
        lo = obj(f"fire_light_{i}", ld, coll, loc=(x, y, z + 1.25))
        puffs = []
        for j in range(4):
            p = obj(f"fire_smoke_{i}_{j}", puff_me, coll, loc=(x, y, 2.0)); p.color = (0, 0, 0, 1); puffs.append(p)
        bars.append(dict(b=b, f=f, l=ld, lo=lo, puffs=puffs, s=hsh(i * 1.7 + 0.4), x=x, y=y, z=z))

    def update(lit_list, t):
        set_time((fo, fc, smk, emb), t)
        for i, B in enumerate(bars):
            L = clamp01(lit_list[i] if i < len(lit_list) else 0.0); s = B["s"]
            fl = 1 + 0.1 * math.sin(11.3 * t + s * 17) + 0.06 * math.sin(23.1 * t + s * 5) + 0.04 * math.sin(37.7 * t + s * 3)
            amt = sstep(0.0, 0.2, L)
            hk = (0.35 + 0.65 * L) * (0.93 + 0.07 * math.sin(5.3 * t + s * 9))
            f = B["f"]; f.hide_render = amt <= 0.001
            f.scale = (0.75 + 0.25 * L, 0.75 + 0.25 * L, hk); f.color = (amt * fl, 0, 0, 1)
            B["b"].color = (L * fl, 0, 0, 1)
            B["l"].energy = 140.0 * L * fl; B["lo"].hide_render = L <= 0.001
            for j, p in enumerate(B["puffs"]):
                age = fract(t * 0.21 + j / 4 + s)
                p.hide_render = L <= 0.001
                p.location = (B["x"] + 0.55 * age + 0.06 * math.sin(t * 0.7 + j), B["y"] + 0.25 * age, B["z"] + 1.3 + 0.6 * L + 2.6 * age)
                sc = (0.32 + 1.05 * age) * (0.7 + 0.3 * L); p.scale = (sc, sc, sc * 0.85)
                p.color = (0.28 * L * math.sin(math.pi * age) ** 1.2, 0.12, L * (1 - age) * 0.6, 1)
    return update


# ------------------------------------------------------------------ build
def build(scene):
    root = bpy.data.collections.new("props"); scene.collection.children.link(root); COLL["root"] = root
    def sub(n):
        c = bpy.data.collections.new(n); root.children.link(c); return c
    M = Mats()
    api = {"collection": root}
    api["sprinklers"] = build_sprinklers(M, sub("props_sprinklers"))
    api["fires"] = build_fires(M, sub("props_fires"))
    # neutral start
    api["sprinklers"](0.0, 0.0, 0.0); api["fires"]([0.0] * len(BARRELS), 0.0)
    return api


# ------------------------------------------------------------------ preview
def _preview_set(scene):
    """stand-ins for the orchard (the real set is built elsewhere): ground, lane, tree blobs, fence, hero orange, night"""
    c = bpy.data.collections.new("preview_set"); scene.collection.children.link(c)
    gm = plain("pv_ground", "#5a4632", rough=0.95); lm = plain("pv_lane", "#7a6248", rough=0.95)
    leaf = plain("pv_leaf", "#1f5a26", rough=0.8); bark = plain("pv_bark", "#4a3424", rough=0.9); orng = plain("pv_orange", "#f07a12", rough=0.4)
    g = MB(); g.box(160, 160, 0.1, (0, 0, -0.1)); make("pv_ground", g, [gm], c)
    l = MB(); l.box(160, 5.0, 0.02, (0, -9.5, -0.01)); make("pv_lane", l, [lm], c)
    tb = MB(); tb.lathe([(math.sin(math.pi * i / 10) * 1.75, 2.3 - 1.7 * math.cos(math.pi * i / 10)) for i in range(11)], seg=18)
    tb.rod((0, 0, 0), (0, 0, 1.0), 0.12, 0.09, seg=8, mi=1)
    tme = mesh_only("pv_tree_proto", tb, [leaf, bark])
    for row in ROWS_F[:4] + ROWS_N[:4]:
        for y in TREES_Y[:5]: obj("pv_tree", tme, c, loc=(row, y, 0), rot=(0, 0, hsh(row * 3 + y)))
    fb = MB()
    for y in [-7.0 + 2.5 * k for k in range(12)]: fb.box(0.09, 0.09, 1.3, (0, y, 0), mi=0)
    for zz in (0.45, 0.8, 1.15): fb.rod((0, -7.0, zz), (0, 20.5, zz), 0.004, seg=4, mi=1)
    make("pv_fence", fb, [plain("pv_post", "#7a5c40", rough=0.9), plain("pv_wire", "#8a8e92", rough=0.4, metal=0.8)], c)
    ob = MB(); ob.lathe([(math.sin(math.pi * i / 10) * 0.042, -0.042 * math.cos(math.pi * i / 10)) for i in range(11)], seg=16)
    make("pv_orange", ob, [orng], c, loc=HERO_ORANGE)
    w = bpy.data.worlds.new("pv_night"); w.use_nodes = True; bg = w.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = lin("#24346e"); bg.inputs["Strength"].default_value = 0.55; scene.world = w
    sd = bpy.data.lights.new("pv_moon", "SUN"); sd.color = (0.72, 0.8, 1.0); sd.energy = 1.1; sd.angle = math.radians(3)
    so = obj("pv_moon", sd, c); so.rotation_euler = Euler((math.radians(50), 0, math.radians(-145)))
    return c

def _camera(scene, loc, look, fov):
    cd = bpy.data.cameras.get("pv_cam") or bpy.data.cameras.new("pv_cam")
    co = bpy.data.objects.get("pv_cam") or obj("pv_cam", cd, scene.collection)
    cd.sensor_fit = "VERTICAL"; cd.angle = math.radians(fov); cd.clip_start = 0.02; cd.clip_end = 600
    co.location = loc; d = Vector(look) - Vector(loc); co.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    scene.camera = co

def _render_settings(scene, w=1080, h=1920):
    r = scene.render; r.engine = "BLENDER_EEVEE"; r.resolution_x, r.resolution_y, r.resolution_percentage = w, h, 100
    e = scene.eevee; e.taa_render_samples = 8; e.use_bloom = True; e.bloom_threshold = 0.9; e.bloom_intensity = 0.08; e.bloom_radius = 6.0
    e.use_gtao = True; e.gtao_distance = 1.0; e.use_soft_shadows = True; e.shadow_cube_size = "512"; e.shadow_cascade_size = "2048"
    scene.view_settings.view_transform = "Standard"; scene.view_settings.look = "None"; scene.view_settings.exposure = 0.0
    r.image_settings.file_format = "PNG"

VIEWS = {
    "fire_barrel": dict(cam=((4.6, -8.1, 1.35), (3.0, -6.2, 0.95), 40), state=dict(fires=1.0)),
    "sprinkler": dict(cam=((-1.0, -11.0, 1.7), (-4.0, 6.0, 2.0), 45), state=dict(spr=1.0)),
}

def _preview(outdir, which):
    os.makedirs(outdir, exist_ok=True)
    scene = bpy.context.scene
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    _render_settings(scene); _preview_set(scene)
    t0 = time.time(); api = build(scene); print(f"[props] build {time.time() - t0:.1f}s")
    tris = 0
    for o in api["collection"].all_objects:
        if o.type == "MESH": tris += sum(len(p.vertices) - 2 for p in o.data.polygons)
    print(f"[props] objects {len(api['collection'].all_objects)}  triangles {tris}")
    t = 3.2
    for name in which:
        V = VIEWS[name]; st = V["state"]
        api["sprinklers"](st.get("spr", 0.0), st.get("sprn", 0.0), t)
        api["fires"]([st.get("fires", 0.0)] * len(BARRELS), t)
        _camera(scene, *V["cam"])
        scene.render.filepath = os.path.join(outdir, name + ".png")
        times = []
        for k in range(2):
            a = time.time(); bpy.ops.render.render(write_still=True); times.append(time.time() - a)
        api["collection"].hide_render = True
        scene.render.filepath = os.path.join(outdir, name + "_noprops.png")
        a = time.time(); bpy.ops.render.render(write_still=False); base = time.time() - a
        api["collection"].hide_render = False
        print(f"[props] {name}: {times[-1]:.2f}s/frame with props (first {times[0]:.1f}s incl. shader compile), {base:.2f}s without -> props add {times[-1] - base:.2f}s")

if __name__ == "__main__":
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if "--preview" in argv:
        od = argv[argv.index("--preview") + 1]
        which = list(VIEWS.keys()) if "--views" not in argv else argv[argv.index("--views") + 1].split(",")
        _preview(od, which)
