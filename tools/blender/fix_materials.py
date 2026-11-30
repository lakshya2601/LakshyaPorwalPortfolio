# Replace the stripy procedural desk wood and the flat green leather with more natural versions, in place.
import bpy, os
D = os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.open_mainfile(filepath=os.path.join(D, 'office.blend'))

def rebuild(m, build):
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    for n in [n for n in nt.nodes if n.type not in ('BSDF_PRINCIPLED', 'OUTPUT_MATERIAL')]: nt.nodes.remove(n)
    col, rough = build(nt)
    nt.links.new(col, b.inputs['Base Color'])
    if rough is not None: nt.links.new(rough, b.inputs['Roughness'])

def N(nt, t, **kw):
    n = nt.nodes.new(t)
    for k, v in kw.items(): n.inputs[k].default_value = v
    return n

def ramp(nt, fac, stops):
    r = nt.nodes.new('ShaderNodeValToRGB'); el = r.color_ramp.elements
    while len(el) < len(stops): el.new(0)
    for e, (p, c) in zip(el, stops): e.position = p; e.color = (*c, 1)
    nt.links.new(fac, r.inputs[0]); return r.outputs[0]

def walnut(nt):
    tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = N(nt, 'ShaderNodeMapping'); mp.inputs['Scale'].default_value = (0.35, 9.0, 9.0)   # grain runs along X
    nt.links.new(tc.outputs['Object'], mp.inputs[0])
    fib = N(nt, 'ShaderNodeTexNoise', Scale=7.0, Detail=14.0, Roughness=.62); nt.links.new(mp.outputs[0], fib.inputs[0])
    warp = N(nt, 'ShaderNodeTexNoise', Scale=1.6, Detail=3.0); nt.links.new(tc.outputs['Object'], warp.inputs[0])
    rings = N(nt, 'ShaderNodeTexWave', Scale=1.1, Distortion=9.0, Detail=6.0); rings.bands_direction = 'Y'
    mp2 = N(nt, 'ShaderNodeMapping'); mp2.inputs['Scale'].default_value = (0.6, 3.0, 3.0); nt.links.new(tc.outputs['Object'], mp2.inputs[0]); nt.links.new(mp2.outputs[0], rings.inputs[0])
    pores = N(nt, 'ShaderNodeTexNoise', Scale=420.0, Detail=2.0); nt.links.new(mp.outputs[0], pores.inputs[0])
    a = N(nt, 'ShaderNodeMath'); a.operation = 'MULTIPLY_ADD'; nt.links.new(fib.outputs['Fac'], a.inputs[0]); a.inputs[1].default_value = .7; a.inputs[2].default_value = .0
    b2 = N(nt, 'ShaderNodeMath'); b2.operation = 'MULTIPLY_ADD'; nt.links.new(rings.outputs['Fac'], b2.inputs[0]); b2.inputs[1].default_value = .18; nt.links.new(a.outputs[0], b2.inputs[2])
    c = N(nt, 'ShaderNodeMath'); c.operation = 'MULTIPLY_ADD'; nt.links.new(warp.outputs['Fac'], c.inputs[0]); c.inputs[1].default_value = .22; nt.links.new(b2.outputs[0], c.inputs[2])
    col = ramp(nt, c.outputs[0], [(.28, (.085, .042, .022)), (.5, (.15, .078, .04)), (.68, (.2, .11, .058)), (.82, (.17, .09, .048))])
    # dark pores
    pr = ramp(nt, pores.outputs['Fac'], [(.55, (1, 1, 1)), (.7, (.78, .74, .72))])
    mul = nt.nodes.new('ShaderNodeMix'); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'; mul.inputs['Factor'].default_value = 1
    nt.links.new(col, mul.inputs[6]); nt.links.new(pr, mul.inputs[7])
    rough = ramp(nt, fib.outputs['Fac'], [(.3, (.38, .38, .38)), (.7, (.52, .52, .52))])
    return mul.outputs[2], rough

def leather(nt):
    tc = nt.nodes.new('ShaderNodeTexCoord')
    big = N(nt, 'ShaderNodeTexNoise', Scale=6.0, Detail=6.0); nt.links.new(tc.outputs['Object'], big.inputs[0])
    grain = N(nt, 'ShaderNodeTexVoronoi', Scale=900.0); nt.links.new(tc.outputs['Object'], grain.inputs[0])
    wear = N(nt, 'ShaderNodeTexNoise', Scale=2.2, Detail=10.0, Roughness=.7); nt.links.new(tc.outputs['Object'], wear.inputs[0])
    base = ramp(nt, big.outputs['Fac'], [(.35, (.022, .055, .034)), (.65, (.034, .078, .048))])
    g = ramp(nt, grain.outputs['Distance'], [(.0, (.82, .82, .82)), (.35, (1, 1, 1))])
    w = ramp(nt, wear.outputs['Fac'], [(.6, (1, 1, 1)), (.78, (1.35, 1.3, 1.2))])
    m1 = nt.nodes.new('ShaderNodeMix'); m1.data_type = 'RGBA'; m1.blend_type = 'MULTIPLY'; m1.inputs['Factor'].default_value = 1; nt.links.new(base, m1.inputs[6]); nt.links.new(g, m1.inputs[7])
    m2 = nt.nodes.new('ShaderNodeMix'); m2.data_type = 'RGBA'; m2.blend_type = 'MULTIPLY'; m2.inputs['Factor'].default_value = 1; nt.links.new(m1.outputs[2], m2.inputs[6]); nt.links.new(w, m2.inputs[7])
    return m2.outputs[2], None

done = []
for m in bpy.data.materials:
    if m.name.startswith('wood') and not m.name.startswith('woodDark'): rebuild(m, walnut); done.append(m.name)
    if m.name.startswith('greenLeather'): rebuild(m, leather); done.append(m.name)
print('rebuilt', done)
bpy.ops.wm.save_mainfile()
