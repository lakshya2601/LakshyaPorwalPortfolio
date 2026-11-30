import bpy, os, math
from mathutils import Vector
D = os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.open_mainfile(filepath=os.path.join(D, 'radio.blend'))
S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.samples = 48; S.render.resolution_x = 900; S.render.resolution_y = 640
S.world = bpy.data.worlds.new('w'); S.world.use_nodes = True; S.world.node_tree.nodes['Background'].inputs[0].default_value = (.02, .02, .025, 1)
bpy.ops.mesh.primitive_plane_add(size=2); fl = bpy.context.object; m = bpy.data.materials.new('desk'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.03, .07, .045, 1); fl.data.materials.append(m)
L = bpy.data.lights.new('k', 'SPOT'); L.energy = 40; L.color = (1, .78, .5); L.spot_size = 1.2; L.shadow_soft_size = .08
lo = bpy.data.objects.new('k', L); S.collection.objects.link(lo); lo.location = (.5, -.3, .5); lo.rotation_euler = (Vector((0, 0, .07)) - lo.location).to_track_quat('-Z', 'Y').to_euler()
F = bpy.data.lights.new('f', 'AREA'); F.energy = 4; F.color = (.6, .7, 1); F.size = .5
fo = bpy.data.objects.new('f', F); S.collection.objects.link(fo); fo.location = (-.5, -.4, .4); fo.rotation_euler = (Vector((0, 0, .07)) - fo.location).to_track_quat('-Z', 'Y').to_euler()
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); S.collection.objects.link(cam); S.camera = cam; cam.data.lens = 50
cam.location = (.22, -.48, .32); cam.rotation_euler = (Vector((0, 0, .08)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
S.render.filepath = os.path.join(D, 'radio_test.png'); bpy.ops.render.render(write_still=True); print('ok')
