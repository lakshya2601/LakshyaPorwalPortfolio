# Kulhad, Rakesh's wristwatch (stopped 11:47) and Asha's phone, modelled for close viewing. Exports three GLBs.
import bpy, bmesh, math, os, sys
from mathutils import Vector
D = os.path.dirname(os.path.abspath(__file__)); T = '/home/claude/det/props/tex/'
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def img(p, nc=False):
    i = bpy.data.images.load(p)
    if nc: i.colorspace_settings.name = 'Non-Color'
    return i
def mat(name, col=None, rough=.5, metal=0., tex=None, nrm=None, nstr=1., alpha=None, emit=None, coat=0.):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if coat: b.inputs['Coat Weight'].default_value = coat
    if col: b.inputs['Base Color'].default_value = (*col, 1)
    if tex:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = img(tex); nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
        if alpha == 'tex': nt.links.new(t.outputs['Color'], b.inputs['Alpha']); m.blend_method = 'BLEND'
        if emit: nt.links.new(t.outputs['Color'], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = emit
    if isinstance(alpha, float): b.inputs['Alpha'].default_value = alpha; m.blend_method = 'BLEND'
    if nrm:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = img(nrm, True)
        nm = nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = nstr
        nt.links.new(t.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], b.inputs['Normal'])
    return m
def put(o, m, smooth=True):
    o.data.materials.append(m)
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
    return o
def bev(o, w, s=3):
    b = o.modifiers.new('b', 'BEVEL'); b.width = w; b.segments = s; b.limit_method = 'ANGLE'; return o
def box(sz, loc, m, bw=0, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot); o = bpy.context.object; o.scale = sz; bpy.ops.object.transform_apply(scale=True)
    if bw: bev(o, bw)
    return put(o, m)
def cyl(r, h, loc, m, rot=(0, 0, 0), v=48):
    bpy.ops.mesh.primitive_cylinder_add(vertices=v, radius=r, depth=h, location=loc, rotation=rot); return put(bpy.context.object, m)
def planar_uv(o, axis='z'):
    me = o.data
    if not me.uv_layers: me.uv_layers.new()
    a, b = {'z': (0, 1), 'y': (0, 2), 'x': (1, 2)}[axis]
    cs = [v.co for v in me.vertices]; mn = [min(c[i] for c in cs) for i in (a, b)]; mx = [max(c[i] for c in cs) for i in (a, b)]
    uv = me.uv_layers.active.data
    for p in me.polygons:
        for li in p.loop_indices:
            c = me.vertices[me.loops[li].vertex_index].co; uv[li].uv = ((c[a] - mn[0]) / (mx[0] - mn[0]), (c[b] - mn[1]) / (mx[1] - mn[1]))
def export(name):
    for o in bpy.context.scene.objects: o.select_set(o.type == 'MESH')
    bpy.ops.export_scene.gltf(filepath=os.path.join(D, name + '.glb'), export_format='GLB', export_apply=True, use_selection=True, export_image_format='AUTO')
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(D, name + '.blend'))

# ================= kulhad =================
reset()
clay = mat('terracotta', rough=.93, tex=os.path.join(D, 'kulhad_col.png'), nrm=os.path.join(D, 'kulhad_nrm.png'), nstr=.6)
chai = mat('chai', rough=.18, tex=os.path.join(D, 'chai_col.png'))
prof = [(0, 0), (.024, 0), (.026, .002), (.027, .006), (.029, .012), (.033, .035), (.037, .058), (.0405, .079), (.0412, .0815), (.0405, .0835), (.0385, .0825), (.0365, .079), (.033, .058), (.029, .036), (.0245, .014), (.022, .009), (0, .009)]
me = bpy.data.meshes.new('kulhad'); bm = bmesh.new()
N = 72; rings = []
for k in range(N):
    a = k / N * 2 * math.pi; wob = 1 + .018 * math.sin(a * 3 + .7) + .01 * math.sin(a * 7)
    rings.append([bm.verts.new((r * wob * math.cos(a), r * wob * math.sin(a), z)) for r, z in prof])
uvl = bm.loops.layers.uv.new()
for k in range(N):
    A, B = rings[k], rings[(k + 1) % N]
    for j in range(len(prof) - 1):
        f = bm.faces.new((A[j], B[j], B[j + 1], A[j + 1]))
        u0, u1 = k / N, (k + 1) / N; v0, v1 = j / (len(prof) - 1), (j + 1) / (len(prof) - 1)
        for l, uv in zip(f.loops, [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]): l[uvl].uv = uv
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
bm.to_mesh(me); bm.free(); k = bpy.data.objects.new('kulhad', me); bpy.context.collection.objects.link(k); put(k, clay)
c = cyl(.0352, .001, (0, 0, .061), chai, v=64); planar_uv(c)
export('kulhad')

# ================= wristwatch (face up, strap curling to the desk) =================
reset()
steel = mat('steel', (.78, .78, .76), .28, 1.)
dark = mat('handsteel', (.05, .05, .055), .35, .8)
dial = mat('dial', rough=.45, tex=T + 'watch_dial.png')
glass = mat('crystal', (.9, .92, .95), .04, 0, alpha=.12)
crack = mat('crack', rough=.1, tex=T + 'watch_crack.png', alpha='tex')
strap = mat('strap', rough=.62, tex=os.path.join(D, 'strap_col.png'))
Z = .0085  # case sits on the strap
case = cyl(.0195, .0085, (0, 0, Z), steel, v=64); bev(case, .0012)
bpy.ops.mesh.primitive_torus_add(major_radius=.0182, minor_radius=.0017, major_segments=64, minor_segments=12, location=(0, 0, Z + .0043)); put(bpy.context.object, steel)
dd = cyl(.0168, .0004, (0, 0, Z + .0046), dial, v=64); planar_uv(dd)
# hands at 11:47 (+ seconds): angle measured clockwise from 12 (+Y)
def hand(len_, w, ang_deg, z):
    a = math.radians(ang_deg); o = box((w, len_, .0004), (math.sin(a) * len_ / 2 * .85, math.cos(a) * len_ / 2 * .85, z), dark, rot=(0, 0, -a)); return o
hand(.011, .0016, (11 + 47 / 60) * 30, Z + .0052); hand(.0155, .0011, 47 * 6, Z + .0055); hand(.0165, .0004, 23 * 6, Z + .0058)
cyl(.0012, .0008, (0, 0, Z + .006), dark, v=16)
bpy.ops.mesh.primitive_uv_sphere_add(radius=.0172, segments=48, ring_count=24, location=(0, 0, Z + .0046)); g = bpy.context.object; g.scale = (1, 1, .18); bpy.ops.object.transform_apply(scale=True)
bm = bmesh.new(); bm.from_mesh(g.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -1e-5], context='VERTS'); bm.to_mesh(g.data); bm.free(); put(g, glass)
cr = cyl(.0165, .0001, (0, 0, Z + .0076), crack, v=64); planar_uv(cr)
cyl(.0025, .0035, (.0212, 0, Z), steel, rot=(0, math.pi / 2, 0), v=24)
for sx in (-1, 1):
    for sy in (-1, 1): box((.0045, .004, .0035), (sx * .0195, sy * .0072, Z - .0005), steel, .0008)
# straps: subdivided strips that bend down to the desk
def strap_piece(sign, length, holes):
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=40, y_subdivisions=2, size=1); o = bpy.context.object
    o.scale = (length, .0175, 1); bpy.ops.object.transform_apply(scale=True)
    sol = o.modifiers.new('s', 'SOLIDIFY'); sol.thickness = .0026
    for v in o.data.vertices:
        x = v.co.x + length / 2                     # 0..length from the case outward
        v.co.x = sign * (.021 + x)
        v.co.z = .0045 * math.exp(-x / .012) + .0006
    planar_uv(o); put(o, strap)
    return o
strap_piece(1, .085, True); strap_piece(-1, .07, False)
# buckle at the end of the short strap
bx = -(.021 + .07)
for (sx, sz) in [((.003, .021, .003), (bx - .002, 0, .0016)), ((.016, .003, .003), (bx + .006, .0105, .0016)), ((.016, .003, .003), (bx + .006, -.0105, .0016))]:
    box(sx, sz, steel, .0006)
box((.014, .0012, .0012), (bx + .006, 0, .0028), steel)
export('watch')

# ================= Asha's phone =================
reset()
body = mat('frame', (.06, .062, .07), .3, .6)
blackglass = mat('bezel', (.005, .005, .006), .06, coat=1.)
screen = mat('screen', rough=.08, tex=os.path.join(D, 'screen.png'), emit=.45)
W, Hh, Dz = .0745, .1595, .0084
b = box((W, Hh, Dz), (0, 0, Dz / 2), body, .006)
box((W - .002, Hh - .002, .0006), (0, 0, Dz + .0002), blackglass, .0035)
sc = box((W - .0062, Hh - .0086, .0002), (0, -.0006, Dz + .0006), screen); planar_uv(sc)
cyl(.0016, .0003, (0, Hh / 2 - .0065, Dz + .0007), blackglass, v=24)          # selfie camera
for y, l in ((.025, .012), (.004, .022)): box((.0012, l, .0028), (W / 2 + .0003, y, Dz / 2), body, .0004)
export('asha_phone')
print('ok')
