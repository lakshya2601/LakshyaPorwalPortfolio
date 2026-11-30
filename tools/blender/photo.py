# Photographic close-ups for the inspect cards: each printed texture on a real, slightly curled and creased
# sheet of paper, lit by the desk lamp from the upper left, rendered in Cycles with a transparent background.
import bpy, bmesh, os, sys, math, random
from mathutils import Vector
SRC = sys.argv[sys.argv.index('--') + 1]; OUT = sys.argv[sys.argv.index('--') + 2]
JOBS = [  # file, folds across height (fractions), curl, wrinkle, roughness, gloss coat
  ('story.jpg', [.5], .018, .6, .92, 0), ('lab_report.jpg', [1/3, 2/3], .014, .5, .9, 0),
  ('notebook.jpg', [], .012, .35, .9, 0), ('ticket.jpg', [.55], .02, 1.0, .85, 0),
  ('receipt.jpg', [], .03, 1.2, .8, 0), ('receipt_back.jpg', [], .03, 1.2, .8, 0),
  ('bizcard.jpg', [], .01, 1.4, .7, 0), ('pressid.jpg', [], .004, .2, .3, 1), ('pressid_back.jpg', [], .004, .2, .3, 1),
  ('packet.jpg', [], .02, .9, .35, 1),
]
only = sys.argv[sys.argv.index('--') + 3:] if len(sys.argv) > sys.argv.index('--') + 3 else None
for f, folds, curl, wr, rough, gloss in JOBS:
    if only and f not in only: continue
    random.seed(f)
    bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
    S.render.engine = 'CYCLES'; S.cycles.samples = int(os.environ.get('SPP', 48)); S.cycles.use_denoising = True; S.render.film_transparent = True
    S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'
    S.world = bpy.data.worlds.new('w'); S.world.use_nodes = True; S.world.node_tree.nodes['Background'].inputs[0].default_value = (.02, .018, .02, 1)
    img = bpy.data.images.load(os.path.join(SRC, f)); W, H = img.size; asp = W / H
    w, h = (1.0, 1.0 / asp) if asp >= 1 else (asp, 1.0)
    me = bpy.data.meshes.new('p'); bm = bmesh.new(); N = 120
    uvl = bm.loops.layers.uv.new()
    vs = [[bm.verts.new((0, 0, 0)) for i in range(N + 1)] for j in range(N + 1)]
    ph = [random.uniform(0, 6) for _ in range(6)]
    waves = [(random.uniform(-1, 1) * random.uniform(6, 34), random.uniform(-1, 1) * random.uniform(6, 34), random.uniform(0, 6), random.uniform(.3, 1)) for _ in range(9)]
    for j in range(N + 1):
        for i in range(N + 1):
            u, v = i / N, j / N; x, y = (u - .5) * w, (v - .5) * h
            z = curl * (math.sin(u * math.pi) * .4 + (abs(v - .5) * 2) ** 3 * .8)        # bowed sheet, lifting edges
            for fd in folds: z += -.006 * math.exp(-((v - fd) * 90) ** 2) + .035 * abs(v - fd)  # crease valleys, panels tilt
            z += wr * .0011 * sum(a * math.sin(fu * u + fv * v + p) / (1 + math.hypot(fu, fv) / 12) for fu, fv, p, a in waves)
            if f == 'packet.jpg': z += .05 * math.sin(math.pi * u) ** .6 * math.sin(math.pi * min(max((v - .04) / .92, 0), 1)) ** .6
            if u < .1 and v > .88: z += .02 * ((.1 - u) / .1) * ((v - .88) / .12)       # a dog-eared corner
            vs[j][i].co = (x, y, z)
    for j in range(N):
        for i in range(N):
            fc = bm.faces.new((vs[j][i], vs[j][i + 1], vs[j + 1][i + 1], vs[j + 1][i]))
            for l, (a, b) in zip(fc.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))): l[uvl].uv = (a / N, b / N)
    bm.to_mesh(me); ob = bpy.data.objects.new('p', me); S.collection.objects.link(ob)
    for p in me.polygons: p.use_smooth = True
    sol = ob.modifiers.new('s', 'SOLIDIFY'); sol.thickness = .0025; sol.offset = -1
    m = bpy.data.materials.new('m'); m.use_nodes = True; nt = m.node_tree; bs = nt.nodes['Principled BSDF']
    ti = nt.nodes.new('ShaderNodeTexImage'); ti.image = img; nt.links.new(ti.outputs[0], bs.inputs['Base Color'])
    bs.inputs['Roughness'].default_value = rough
    if gloss: bs.inputs['Coat Weight'].default_value = .5; bs.inputs['Coat Roughness'].default_value = .18
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 900; nz.inputs['Detail'].default_value = 6
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .08 if not gloss else .02; bp.inputs['Distance'].default_value = .0004
    nt.links.new(nz.outputs[0], bp.inputs['Height']); nt.links.new(bp.outputs[0], bs.inputs['Normal'])
    me.materials.append(m)
    def light(kind, name, energy, col, loc, size):
        L = bpy.data.lights.new(name, kind); L.energy = energy; L.color = col
        if kind == 'AREA': L.size = size
        if kind == 'SPOT': L.spot_size = 1.6; L.spot_blend = 1.0
        else: L.shadow_soft_size = size
        o = bpy.data.objects.new(name, L); S.collection.objects.link(o); o.location = loc
        o.rotation_euler = (Vector((0, 0, 0)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    light('SPOT', 'key', 260, (1, .78, .52), (-1.4, 1.1, .75), .12)     # the banker's lamp, warm, upper left
    light('AREA', 'fill', 9, (.55, .66, 1), (1.3, -.6, .9), 1.6)    # cool window/night fill
    light('AREA', 'top', 6, (1, .95, .88), (0, 0, 2.2), 2.0)
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); S.collection.objects.link(cam); S.camera = cam
    cam.data.type = 'ORTHO'; cam.data.ortho_scale = max(w, h) * 1.12
    cam.location = (0, -.16, 2.0); cam.rotation_euler = (math.radians(4.5), 0, 0)
    long = int(os.environ.get('LONG', 1100)); S.render.resolution_x = round(long * min(1, asp) * 1.0 if asp < 1 else long); S.render.resolution_y = round(long if asp < 1 else long / asp)
    S.render.resolution_x = int(S.render.resolution_x * 1.04); S.render.resolution_y = int(S.render.resolution_y * 1.06)
    S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'
    S.render.filepath = os.path.join(OUT, f.rsplit('.', 1)[0] + '_photo.png'); bpy.ops.render.render(write_still=True); print('done', f, flush=True)
