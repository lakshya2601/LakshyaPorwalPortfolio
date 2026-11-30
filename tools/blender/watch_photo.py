# Close-up "photo" of Rakesh's watch for the inspect card: the real 3D watch, lamp-lit, shallow depth of field.
import bpy, math, os, sys
from mathutils import Vector
OUT = sys.argv[sys.argv.index('--') + 1]
bpy.ops.wm.open_mainfile(filepath='/home/claude/det/props3/watch.blend'); S = bpy.context.scene
for o in list(S.objects):
    if o.type in ('LIGHT', 'CAMERA'): bpy.data.objects.remove(o)
S.render.engine = 'CYCLES'; S.cycles.samples = int(os.environ.get('SPP', 96)); S.cycles.use_denoising = True; S.render.film_transparent = True
S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'
w = S.world or bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True
bg = w.node_tree.nodes.get('Background'); bg.inputs[0].default_value = (.035, .03, .028, 1); bg.inputs[1].default_value = 1
def light(kind, name, energy, col, loc, size, tgt=(0, 0, .012)):
    L = bpy.data.lights.new(name, kind); L.energy = energy; L.color = col
    if kind == 'AREA': L.size = size
    else: L.shadow_soft_size = size
    o = bpy.data.objects.new(name, L); S.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
light('AREA', 'key', 5, (1, .78, .52), (-.16, .13, .2), .07)     # the banker's lamp
light('AREA', 'rim', 2, (.6, .7, 1), (.17, .1, .06), .05)       # cool window edge on the bezel
M = bpy.data.materials
def bsdf(m): return m.node_tree.nodes['Principled BSDF']
c = bsdf(M['crystal']); c.inputs['Alpha'].default_value = 1; c.inputs['Transmission Weight'].default_value = 1; c.inputs['Roughness'].default_value = .015; c.inputs['IOR'].default_value = 1.5
def bump(m, scale, strength, rough_var=None):
    nt = m.node_tree; b = bsdf(m)
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = scale; nz.inputs['Detail'].default_value = 8
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = strength; bp.inputs['Distance'].default_value = .0002
    nt.links.new(nz.outputs[0], bp.inputs['Height']); nt.links.new(bp.outputs[0], b.inputs['Normal'])
    if rough_var:
        mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value, mr.inputs['To Max'].default_value = rough_var
        nt.links.new(nz.outputs[0], mr.inputs['Value']); nt.links.new(mr.outputs[0], b.inputs['Roughness'])
bump(M['strap'], 2200, .35, (.62, .9)); bump(M['steel'], 4000, .04, (.12, .3)); bump(M['dial'], 3000, .02)
bump(M['strap'], 600, .2)
nt = M['strap'].node_tree; ti = [n for n in nt.nodes if n.type == 'TEX_IMAGE'][0]
mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = 1; mx.inputs[7].default_value = (.4, .26, .16, 1); bsdf(M['strap']).inputs['Specular IOR Level'].default_value = .18
nt.links.new(ti.outputs[0], mx.inputs[6]); nt.links.new(mx.outputs[2], bsdf(M['strap']).inputs['Base Color'])
dt_ = M['dial'].node_tree; dti = [n for n in dt_.nodes if n.type == 'TEX_IMAGE'][0]
dm = dt_.nodes.new('ShaderNodeMix'); dm.data_type = 'RGBA'; dm.blend_type = 'MULTIPLY'; dm.inputs['Factor'].default_value = 1; dm.inputs[7].default_value = (.9, .82, .68, 1)
dt_.links.new(dti.outputs[0], dm.inputs[6]); dt_.links.new(dm.outputs[2], bsdf(M['dial']).inputs['Base Color'])
cb = bsdf(M['crack']); cb.inputs['Base Color'].default_value = (.8, .8, .8, 1)
ct = M['crack'].node_tree; cti = [n for n in ct.nodes if n.type == 'TEX_IMAGE'][0]
for l in list(ct.links):
    if l.to_socket == cb.inputs['Alpha']: print('crack alpha linked')
for k in ('steel',): bsdf(M[k]).inputs['Base Color'].default_value = (.5, .48, .45, 1)
def card(name, col, strength, loc, size):
    bpy.ops.mesh.primitive_plane_add(size=1, location=loc); o = bpy.context.object; o.scale = (*size, 1); o.rotation_euler = (Vector((0, 0, 0)) - Vector(loc)).to_track_quat('Z', 'Y').to_euler()
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.remove(nt.nodes['Principled BSDF'])
    em = nt.nodes.new('ShaderNodeEmission'); em.inputs[0].default_value = (*col, 1); em.inputs[1].default_value = strength; nt.links.new(em.outputs[0], nt.nodes['Material Output'].inputs[0]); o.data.materials.append(m); o.visible_camera = False
card('win', (.55, .65, 1), 1.5, (.25, .2, .12), (.05, .4)); card('lampc', (1, .75, .45), 6, (-.18, .14, .22), (.08, .08)); card('floor', (.25, .2, .14), .5, (0, -.3, .02), (.6, .1))

# a contact shadow on an invisible floor, so the watch sits on something
bpy.ops.mesh.primitive_plane_add(size=.6, location=(0, 0, -.0005)); fl = bpy.context.object; fl.is_shadow_catcher = True
fm = bpy.data.materials.new('pad'); fm.use_nodes = True; bsdf(fm).inputs['Base Color'].default_value = (.03, .06, .045, 1); bsdf(fm).inputs['Roughness'].default_value = .8; fl.data.materials.append(fm)
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); S.collection.objects.link(cam); S.camera = cam
cam.data.lens = 100; cam.location = (.03, -.13, .2)
cam.rotation_euler = (Vector((0, -.006, .01)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
cam.data.dof.use_dof = True; cam.data.dof.focus_distance = (Vector((0, 0, .014)) - cam.location).length; cam.data.dof.aperture_fstop = 14
S.render.resolution_x = 1000; S.render.resolution_y = 1000
S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; S.render.filepath = OUT
bpy.ops.render.render(write_still=True)
