import bpy, os
from mathutils import Vector
D = os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
S.render.engine = 'CYCLES'; S.cycles.samples = 40; S.render.resolution_x = 1000; S.render.resolution_y = 560
S.world = bpy.data.worlds.new('w'); S.world.use_nodes = True; S.world.node_tree.nodes['Background'].inputs[0].default_value = (.015, .015, .02, 1)
for f, x in (('kulhad', .0), ('watch', .13), ('asha_phone', -.13)):
    bpy.ops.import_scene.gltf(filepath=os.path.join(D, f + '.glb'))
    for o in bpy.context.selected_objects:
        if o.parent is None: o.location.x += x
bpy.ops.mesh.primitive_plane_add(size=2); m = bpy.data.materials.new('d'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.03, .07, .045, 1); bpy.context.object.data.materials.append(m)
L = bpy.data.lights.new('k', 'SPOT'); L.energy = 30; L.color = (1, .78, .5); L.spot_size = 1.3; L.shadow_soft_size = .06
lo = bpy.data.objects.new('k', L); S.collection.objects.link(lo); lo.location = (.35, .25, .45); lo.rotation_euler = (Vector((0, 0, 0)) - lo.location).to_track_quat('-Z', 'Y').to_euler()
F = bpy.data.lights.new('f', 'AREA'); F.energy = 3; F.color = (.6, .7, 1); F.size = .6
fo = bpy.data.objects.new('f', F); S.collection.objects.link(fo); fo.location = (-.4, -.4, .4); fo.rotation_euler = (Vector((0, 0, 0)) - fo.location).to_track_quat('-Z', 'Y').to_euler()
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); S.collection.objects.link(cam); S.camera = cam; cam.data.lens = 50
cam.location = (0, -.36, .3); cam.rotation_euler = (Vector((0, 0, .02)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
S.render.filepath = os.path.join(D, 'check.png'); bpy.ops.render.render(write_still=True); print('ok')
