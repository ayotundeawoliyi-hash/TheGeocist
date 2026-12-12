"""Light rigs for the orchard set (Blender 4.0, legacy EEVEE). apply(scene, rig) with rig one of
"dusk", "night", "late", "sunrise", "explain".

Each rig sets the sky (gradient, glow round the moon or sun, the moon or sun disc), the ambient light (sky above,
ground bounce below), one dominant key (a sun lamp with soft shadows), a cool or warm fill without shadows, the
distance haze, and the porch lamps. Colour management is Standard / no look / exposure 0 / gamma 1 / sRGB, with a
light EEVEE bloom so lamps and the sun glow. Lit set surfaces stay mostly below clipping; the contrast comes from
light placement and colour. Night rigs are bright enough to read (median around 60-80 / 255).
"""
import bpy, math
from mathutils import Vector

RIGS = {
    # sky: horizon, mid, zenith (linear); glow: dir toward the moon or sun, colour, power; disc: colour, size (cos)
    # key: direction the light comes FROM, colour, strength, angle (deg); fill: from, colour, strength
    # ambient: sky, ground; haze: colour, start, distance, amount; lamps: porch lamp scale
    "night": dict(
        sky=((0.10, 0.17, 0.40), (0.04, 0.085, 0.25), (0.012, 0.032, 0.12)),
        glow=((0.16, 0.95, 0.30), (0.20, 0.27, 0.45), 40.0), disc=((2.6, 2.75, 2.9), 0.99994),
        key=((-0.3, -0.78, 0.56), (0.84, 0.9, 1.0), 2.7, 4.0),
        fill=((0.45, 0.8, 0.35), (0.30, 0.42, 0.75), 0.7),
        ambient=((0.075, 0.11, 0.24), (0.03, 0.035, 0.055)),
        haze=((0.075, 0.13, 0.30), 14.0, 75.0, 0.9), lamps=1.0),
    "late": dict(
        sky=((0.07, 0.125, 0.30), (0.028, 0.06, 0.19), (0.008, 0.022, 0.09)),
        glow=((-0.35, 0.9, 0.18), (0.14, 0.2, 0.36), 50.0), disc=((2.2, 2.4, 2.6), 0.99994),
        key=((-0.4, -0.72, 0.5), (0.76, 0.86, 1.0), 2.2, 4.0),
        fill=((0.5, 0.75, 0.3), (0.26, 0.4, 0.72), 0.55),
        ambient=((0.06, 0.095, 0.21), (0.025, 0.032, 0.05)),
        haze=((0.06, 0.105, 0.24), 10.0, 55.0, 0.92), lamps=0.8),
    "dusk": dict(
        sky=((0.62, 0.32, 0.2), (0.11, 0.13, 0.34), (0.022, 0.045, 0.16)),
        glow=((-0.62, 0.78, -0.02), (0.85, 0.36, 0.14), 7.0), disc=((0, 0, 0), 0.99999),
        key=((-0.85, 0.35, 0.2), (1.0, 0.6, 0.36), 2.2, 3.0),
        fill=((0.4, -0.7, 0.6), (0.34, 0.45, 0.85), 0.9),
        ambient=((0.09, 0.1, 0.22), (0.045, 0.035, 0.04)),
        haze=((0.22, 0.17, 0.28), 14.0, 80.0, 0.85), lamps=0.9, mid_pos=0.16),
    "sunrise": dict(
        sky=((1.0, 0.6, 0.3), (0.7, 0.5, 0.52), (0.22, 0.32, 0.62)),
        glow=((0.78, 0.6, 0.05), (1.0, 0.55, 0.25), 5.0), disc=((8.0, 5.6, 3.0), 0.99978),
        key=((0.78, 0.6, 0.14), (1.0, 0.68, 0.42), 4.2, 2.0),
        fill=((-0.5, -0.6, 0.6), (0.42, 0.52, 0.85), 0.75),
        ambient=((0.3, 0.3, 0.44), (0.16, 0.11, 0.09)),
        haze=((0.95, 0.68, 0.52), 20.0, 120.0, 0.55), lamps=0.3, mid_pos=0.24),
    "explain": dict(
        sky=((0.09, 0.19, 0.5), (0.045, 0.1, 0.34), (0.016, 0.045, 0.18)),
        glow=((0.16, 0.95, 0.30), (0.18, 0.26, 0.5), 50.0), disc=((2.4, 2.55, 2.75), 0.99994),
        key=((-0.3, -0.75, 0.6), (0.82, 0.9, 1.0), 3.0, 3.0),
        fill=((0.5, 0.75, 0.3), (0.32, 0.45, 0.85), 0.8),
        ambient=((0.09, 0.13, 0.3), (0.035, 0.04, 0.07)),
        haze=((0.08, 0.15, 0.38), 20.0, 120.0, 0.85), lamps=1.0),
}


def render_setup(scene):
    """colour management and bloom shared by every rig (samples, shadows and AO are left to the caller)"""
    scene.render.engine = 'BLENDER_EEVEE'
    e = scene.eevee
    e.use_bloom = True
    e.bloom_threshold = 0.9
    e.bloom_intensity = 0.05
    e.bloom_radius = 6.0
    e.bloom_knee = 0.5
    vs = scene.view_settings
    scene.display_settings.display_device = 'sRGB'
    vs.view_transform = 'Standard'
    vs.look = 'None'
    vs.exposure = 0.0
    vs.gamma = 1.0


def sun(scene, name, frm, col, strength, angle_deg, shadow):
    ob = bpy.data.objects.get(name)
    if ob is None:
        ld = bpy.data.lights.new(name, 'SUN')
        ob = bpy.data.objects.new(name, ld)
        scene.collection.objects.link(ob)
    ld = ob.data
    d = -Vector(frm).normalized()
    ob.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    ld.color = col
    ld.energy = strength
    ld.angle = math.radians(angle_deg)
    ld.use_shadow = shadow
    ld.use_contact_shadow = False
    ld.shadow_cascade_count = 4
    ld.shadow_cascade_max_distance = 70.0
    ld.shadow_cascade_exponent = 0.75
    ld.shadow_cascade_fade = 0.1
    ld.shadow_buffer_bias = 0.6
    ld.specular_factor = 1.0
    return ob


def apply(scene, rig):
    R = RIGS[rig]
    render_setup(scene)
    w = scene.world
    nt = w.node_tree
    hz, md, zn = R["sky"]
    el = nt.nodes["sky_ramp"].color_ramp.elements
    el[0].color, el[1].color, el[2].color = hz + (1,), md + (1,), zn + (1,)
    el[1].position = R.get("mid_pos", 0.12)
    gd, gc, gp = R["glow"]
    sd = nt.nodes["sun_dir"]
    for i in range(3):
        sd.inputs[i].default_value = gd[i]
    nt.nodes["glow_color"].outputs[0].default_value = gc + (1,)
    nt.nodes["glow_power"].outputs[0].default_value = gp
    dc, ds = R["disc"]
    nt.nodes["disc_color"].outputs[0].default_value = dc + (1,)
    nt.nodes["disc_size"].outputs[0].default_value = ds
    amb, gnd = R["ambient"]
    nt.nodes["ambient"].outputs[0].default_value = amb + (1,)
    nt.nodes["ambient_ground"].outputs[0].default_value = gnd + (1,)
    kf, kc, ks, ka = R["key"]
    sun(scene, "GroveKey", kf, kc, ks, ka, True)
    ff, fc, fs = R["fill"]
    sun(scene, "GroveFill", ff, fc, fs, 10.0, False)
    hc, h0, hd, ha = R["haze"]
    ng = bpy.data.node_groups["GroveHaze"]
    ng.nodes["color"].outputs[0].default_value = hc + (1,)
    ng.nodes["start"].outputs[0].default_value = h0
    ng.nodes["distance"].outputs[0].default_value = hd
    ng.nodes["amount"].outputs[0].default_value = ha
    for ob in scene.objects:
        if ob.type == 'LIGHT' and ob.name.endswith("_porchlamp"):
            ob.data.energy = 120.0 * R["lamps"]
    for m in bpy.data.materials:
        if m.name.startswith("GroveLamp") and m.node_tree:
            for n in m.node_tree.nodes:
                if n.type == 'BSDF_PRINCIPLED':
                    n.inputs["Emission Strength"].default_value = 6.0 * R["lamps"]
