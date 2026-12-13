"""Renders the ice-oranges short in Blender 4.0 (EEVEE) from plan.json (see plan.py / story.py).
usage: xvfb-run -a -s "-screen 0 1280x1024x24" blender -b --python film.py -- <plan_dir> <out_dir>
          [--frames a:b] [--stills f1,f2,...] [--pct 100] [--samples 8] [--main-only]
The flat character cards are unlit (emission) planes that turn to face the camera, like Rick's figures: flat
drawings standing in a lit 3D set. Captions and dissolves are added afterwards by post.py (no watermark, like Rick)."""
import bpy, json, math, os, sys, time
from mathutils import Vector, Matrix
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PLAN, OUT = argv[0], argv[1]
opt = {}
i = 2
while i < len(argv):
    if argv[i] == "--main-only": opt["main_only"] = True; i += 1
    else: opt[argv[i][2:]] = argv[i + 1]; i += 2
os.makedirs(OUT, exist_ok=True)
D = json.load(open(f"{PLAN}/plan.json")); META = D["meta"]
jobs = D["jobs"]
if "frames" in opt:
    a, b = map(int, opt["frames"].split(":")); jobs = [j for j in jobs if a <= j["f"] < b]
if "stills" in opt:
    want = set(int(x) for x in opt["stills"].split(",")); jobs = [j for j in jobs if j["f"] in want and j["tag"] == "m"]
if opt.get("main_only"): jobs = [j for j in jobs if j["tag"] == "m"]

# ---------------- scene ----------------
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "BLENDER_EEVEE"
sc.render.resolution_x, sc.render.resolution_y = 1080, 1920
sc.render.resolution_percentage = int(opt.get("pct", 100))
sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGB"
sc.eevee.taa_render_samples = int(opt.get("samples", 8))
sc.eevee.use_soft_shadows = True
sc.eevee.shadow_cube_size = "1024"; sc.eevee.shadow_cascade_size = "2048"
sc.eevee.use_gtao = True; sc.eevee.gtao_distance = 0.6
sc.view_settings.view_transform = "Standard"; sc.view_settings.look = "None"
sc.view_settings.exposure = 0.0; sc.view_settings.gamma = 1.0
sc.render.fps = META["fps"]

G = P = LIGHT = None
if opt.get("placeholder"): sys.modules["grove"] = sys.modules["props"] = sys.modules["light"] = None
try:
    import grove as G
except Exception as e:
    print("no grove.py yet:", e)
try:
    import props as P
except Exception as e:
    print("no props.py yet:", e)
try:
    import light as LIGHT
except Exception as e:
    print("no light.py yet:", e)
GROVE = G.build(sc) if G else None
PROPS = P.build(sc) if P else None
if not GROVE:   # placeholder set: a ground and a sky, so cards and cameras can be tested
    bpy.ops.mesh.primitive_plane_add(size=200)
    m = bpy.data.materials.new("ground"); m.use_nodes = True
    m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.25, 0.2, 0.15, 1)
    bpy.context.object.data.materials.append(m)
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.08, 0.12, 0.3, 1)
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN")); sc.collection.objects.link(sun)
    sun.rotation_euler = (0.8, 0.2, 0.5); sun.data.energy = 2.0
sc.eevee.use_bloom = True; sc.eevee.bloom_threshold = 1.05; sc.eevee.bloom_intensity = 0.05; sc.eevee.bloom_radius = 5.0

# ---------------- camera ----------------
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
cam.data.sensor_fit = "VERTICAL"; cam.data.clip_start = 0.05; cam.data.clip_end = 600
def set_cam(c):
    pos, look = Vector(c["pos"]), Vector(c["look"])
    q = (look - pos).to_track_quat("-Z", "Y")
    m = q.to_matrix().to_4x4()
    if c.get("roll"): m = m @ Matrix.Rotation(math.radians(c["roll"]), 4, "Z")
    cam.matrix_world = Matrix.Translation(pos) @ m
    cam.data.angle = math.radians(c["fov"])

# ---------------- cards ----------------
K = META["k_mpp"]; CW, CHH = META["canvas"]; FX, FY = META["foot"]
def card_mesh():
    x0, x1 = -FX * K, (CW - FX) * K; z0, z1 = -(CHH - FY) * K, FY * K
    me = bpy.data.meshes.new("card")
    me.from_pydata([(x0, 0, z0), (x1, 0, z0), (x1, 0, z1), (x0, 0, z1)], [], [(0, 1, 2, 3)])
    uv = me.uv_layers.new();
    for li, co in zip(range(4), [(0, 0), (1, 0), (1, 1), (0, 1)]): uv.data[li].uv = co
    return me
MESH = card_mesh()
POOL = []
def card_obj(i):
    while len(POOL) <= i:
        n = len(POOL)
        mat = bpy.data.materials.new(f"card{n}"); mat.use_nodes = True
        nt = mat.node_tree; nt.nodes.clear()
        tex = nt.nodes.new("ShaderNodeTexImage"); tex.interpolation = "Cubic"; tex.extension = "CLIP"
        em = nt.nodes.new("ShaderNodeEmission"); tr = nt.nodes.new("ShaderNodeBsdfTransparent")
        mix = nt.nodes.new("ShaderNodeMixShader"); out = nt.nodes.new("ShaderNodeOutputMaterial")
        nt.links.new(tex.outputs["Color"], em.inputs["Color"]); nt.links.new(tex.outputs["Alpha"], mix.inputs[0])
        nt.links.new(tr.outputs[0], mix.inputs[1]); nt.links.new(em.outputs[0], mix.inputs[2]); nt.links.new(mix.outputs[0], out.inputs[0])
        mat.blend_method = "BLEND"; mat.shadow_method = "NONE"; mat.use_backface_culling = False; mat.show_transparent_back = False
        ob = bpy.data.objects.new(f"card{n}", MESH.copy()); ob.data.materials.append(mat); sc.collection.objects.link(ob)
        POOL.append((ob, tex))
    return POOL[i]
IMGS = {}
def img(key):
    if key not in IMGS:
        im = bpy.data.images.load(f"{PLAN}/cards/{key}.png"); im.alpha_mode = "STRAIGHT"; IMGS[key] = im
    return IMGS[key]
def place_cards(cards):
    cpos = cam.matrix_world.translation
    for i, cd in enumerate(cards):
        ob, tex = card_obj(i)
        tex.image = img(cd["img"])
        p = Vector((cd["x"], cd["y"], cd["dz"]))
        to = Vector((cpos.x - p.x, cpos.y - p.y, 0.0))
        if to.length > 1e-6 and cd.get("push"): p += to.normalized() * cd["push"]
        yaw = math.atan2(to.x, -to.y)
        ob.location = p
        ob.rotation_euler = (0.0, math.radians(cd.get("tilt", 0.0)), yaw)
        ob.scale = (cd.get("sx", 1.0), 1.0, cd.get("sy", 1.0))
        ob.hide_render = False
    for ob, _ in POOL[len(cards):]: ob.hide_render = True

# ---------------- film-side effects ----------------
glow_l = bpy.data.objects.new("heatglow", bpy.data.lights.new("heatglow", "POINT")); sc.collection.objects.link(glow_l)
glow_l.data.color = (1.0, 0.55, 0.2); glow_l.data.shadow_soft_size = 0.15
import layout as LY
def set_glow(u, at):
    glow_l.location = at; glow_l.data.energy = 60.0 * u; glow_l.hide_render = u <= 0.001

def apply_set(S, sid):
    g, p = GROVE or {}, PROPS or {}
    if "set_ice" in g: g["set_ice"](S["ice"])
    if "set_frost" in g: g["set_frost"](S["frost"])
    if "crack" in g: g["crack"](S["crack"])
    if "sprinklers" in p: p["sprinklers"](S["farmer_on"], S["neigh_on"], T)
    if "fires" in p: p["fires"](S["fires"], T)
    if "pump" in p: p["pump"](S["choke"], T)
    if "valve" in p: p["valve"](S["valve"])
    if "truck_lights" in p: p["truck_lights"](S["truck"] > 0.5)
    if "thermos" in p:
        on = S["thermos"] is not None
        if on: p["thermos"](*S["thermos"])
        for ob in p.get("thermos_objs", []): ob.hide_render = not on
    if "warmer" in p:
        on = S["warmer"] is not None
        if on: p["warmer"](S["warmer"])
        for ob in p.get("warmer_objs", []): ob.hide_render = not on
    set_glow(S.get("glow", 0.0) if sid in (13, 14, 17) else 0.0, LY.HERO_ORANGE)
    if sid == 16 and p.get("warmer_objs"):
        set_glow(1.2 * (S["warmer"] or 0.0), Vector(META["warmer_at"]) + Vector((0, 0, 0.12)))

rig = None; T = 0.0
t_all = time.time()
for n, j in enumerate(jobs):
    T = j["f"] / META["fps"]
    if LIGHT and j["rig"] != rig: LIGHT.apply(sc, j["rig"]); rig = j["rig"]
    sc.eevee.bloom_threshold = 1.05
    set_cam(j["cam"])
    apply_set(j["set"], j["shot"])
    place_cards(j["cards"])
    sc.frame_set(j["f"])
    sc.render.filepath = f"{OUT}/{j['f']:05d}{'' if j['tag'] == 'm' else 'd'}.png"
    t0 = time.time(); bpy.ops.render.render(write_still=True)
    print(f"render {n + 1}/{len(jobs)} f{j['f']} shot{j['shot']} {j['tag']} {time.time() - t0:.1f}s", flush=True)
print(f"done {len(jobs)} renders in {time.time() - t_all:.0f}s", flush=True)
