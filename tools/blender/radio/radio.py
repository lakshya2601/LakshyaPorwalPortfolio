# A 1970s-style portable transistor radio, modelled for the desk. Exports radio.glb (PBR, image textures).
import bpy, bmesh, math, os
D = os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
def img(n): return bpy.data.images.load(os.path.join(D, n))
def mat(name, col=None, rough=.5, metal=0., tex=None, nrm=None, nstr=1., coat=0.):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if coat: b.inputs['Coat Weight'].default_value = coat
    if col: b.inputs['Base Color'].default_value = (*col, 1)
    if tex:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = img(tex); nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    if nrm:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = img(nrm); t.image.colorspace_settings.name = 'Non-Color'
        nm = nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = nstr
        nt.links.new(t.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], b.inputs['Normal'])
    return m
M = dict(
    leather=mat('leather', rough=.6, tex='leather_col.png', nrm='leather_nrm.png', nstr=.45),
    grille=mat('grille', rough=.38, metal=.9, tex='grille_col.png', nrm='grille_nrm.png'),
    chrome=mat('chrome', (.86, .86, .84), .16, 1.),
    dial=mat('dial', rough=.22, tex='dial_col.png'),
    glass=mat('glass', (.9, .92, .9), .04, 0, coat=0.),
    badge=mat('badge', rough=.35, metal=.6, tex='badge_col.png'),
    knob=mat('knob', (.72, .66, .55), .32, coat=.6),
    knobcap=mat('knobcap', (.78, .58, .26), .25, 1.),
    needle=mat('needle', (.7, .05, .03), .4),
    strap=mat('strap', (.06, .03, .02), .55),
    black=mat('black', (.015, .013, .012), .45),
)
gl = M['glass'].node_tree.nodes['Principled BSDF']; gl.inputs['Transmission Weight'].default_value = 1.; gl.inputs['IOR'].default_value = 1.45
def done(o, m, smooth=True):
    o.data.materials.append(M[m])
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
    return o
def bevel(o, w, seg=4):
    b = o.modifiers.new('b', 'BEVEL'); b.width = w; b.segments = seg; b.limit_method = 'ANGLE'; return o
def cube(sz, loc, m, bw=0, seg=4, smooth=True):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o = bpy.context.object; o.scale = sz; bpy.ops.object.transform_apply(scale=True)
    if bw: bevel(o, bw, seg)
    return done(o, m, smooth)
def cyl(r, h, loc, m, rot=(0, 0, 0), v=32):
    bpy.ops.mesh.primitive_cylinder_add(vertices=v, radius=r, depth=h, location=loc, rotation=rot); return done(bpy.context.object, m)

W, H, Dp = .25, .155, .075          # x width, z height, y depth; front faces -Y
body = cube((W, Dp, H), (0, 0, H / 2), 'leather', .02, 6)
# front panel recessed frame (chrome trim) + grille + dial window
cube((W - .012, .004, H - .03), (0, -Dp / 2 - .0005, H / 2 + .002), 'black', .003, 2)
g = cube((.135, .003, .1), (-.045, -Dp / 2 - .0025, H / 2), 'grille', .002, 2)
for z in (H / 2 + .052, H / 2 - .052):
    cube((.14, .004, .004), (-.045, -Dp / 2 - .004, z), 'chrome', .0015, 2)
for x in (-.045 - .07, -.045 + .07):
    cube((.004, .004, .108), (x, -Dp / 2 - .004, H / 2), 'chrome', .0015, 2)
dial = cube((.075, .002, .05), (.075, -Dp / 2 - .0025, H / 2 + .02), 'dial', 0, 1, False)
for z in (H / 2 + .02 + .026, H / 2 + .02 - .026): cube((.08, .004, .003), (.075, -Dp / 2 - .004, z), 'chrome', .001, 2)
for x in (.075 - .039, .075 + .039): cube((.003, .004, .055), (x, -Dp / 2 - .004, H / 2 + .02), 'chrome', .001, 2)
cube((.0012, .0012, .046), (.068, -Dp / 2 - .0038, H / 2 + .02), 'needle', 0, 1)
badge = cube((.05, .002, .014), (.075, -Dp / 2 - .003, H / 2 - .035), 'badge', .0008, 2, False)
# UVs on the flat image panels: project from front
def front_uv(o):
    me = o.data; xs = [v.co.x for v in me.vertices]; zs = [v.co.z for v in me.vertices]
    x0, x1, z0, z1 = min(xs), max(xs), min(zs), max(zs)
    if not me.uv_layers: me.uv_layers.new()
    uv = me.uv_layers.active.data
    for poly in me.polygons:
        for li in poly.loop_indices:
            v = me.vertices[me.loops[li].vertex_index].co
            uv[li].uv = ((v.x - x0) / (x1 - x0), (v.z - z0) / (z1 - z0))
for o in (g, dial, badge): front_uv(o)
# knobs on the right side, ribbed
for i, z in enumerate((H / 2 + .03, H / 2 - .025)):
    k = cyl(.017, .016, (W / 2 + .008, -.005, z), 'knob', (0, math.pi / 2, 0), 40)
    for r in range(24):
        a = r / 24 * math.pi * 2
        cube((.014, .0025, .0025), (W / 2 + .008, -.005 + math.cos(a) * .0172, z + math.sin(a) * .0172), 'knob', .0008, 1)
    cyl(.008, .0025, (W / 2 + .0165, -.005, z), 'knobcap', (0, math.pi / 2, 0), 24)
# carrying strap with chrome lugs
for s in (-1, 1):
    cyl(.006, .012, (s * (W / 2 - .025), 0, H + .004), 'chrome', (0, 0, 0), 20)
bpy.ops.curve.primitive_bezier_curve_add(location=(0, 0, 0)); c = bpy.context.object; sp = c.data.splines[0]
p0, p1 = sp.bezier_points
p0.co = (-(W / 2 - .025), 0, H + .008); p0.handle_left = p0.co; p0.handle_right = (-(W / 2 - .03), 0, H + .09)
p1.co = ((W / 2 - .025), 0, H + .008); p1.handle_left = ((W / 2 - .03), 0, H + .09); p1.handle_right = p1.co
c.data.bevel_mode = 'PROFILE'; c.data.bevel_depth = .0035; c.data.extrude = .0; c.data.bevel_resolution = 3
bpy.ops.object.convert(target='MESH'); strap = bpy.context.object; strap.scale = (1, 3.2, 1); bpy.ops.object.transform_apply(scale=True); done(strap, 'strap')
# folded telescopic antenna along the top back
cyl(.0032, .21, (-.005, Dp / 2 - .01, H + .005), 'chrome', (0, math.pi / 2, 0), 16)
cyl(.0045, .012, (-.112, Dp / 2 - .01, H + .005), 'chrome', (0, math.pi / 2, 0), 16)
cyl(.005, .008, (.105, Dp / 2 - .01, H + .004), 'black', (0, 0, 0), 16)
# rubber feet
for sx in (-1, 1):
    for sy in (-1, 1): cyl(.007, .004, (sx * (W / 2 - .02), sy * (Dp / 2 - .015), .001), 'black', (0, 0, 0), 16)
# UV the body (leather) with a smart projection
bpy.context.view_layer.objects.active = body; body.select_set(True)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=.01); bpy.ops.object.mode_set(mode='OBJECT')
for l in body.data.uv_layers.active.data: l.uv = (l.uv[0] * 2.6, l.uv[1] * 2.6)
# export
for o in S.objects: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(D, 'radio.glb'), export_format='GLB', export_apply=True, use_selection=True, export_image_format='JPEG')
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(D, 'radio.blend'))
print('ok')
