"""Paper-craft materials. Procedural in Blender, baked to small tiling maps for the game."""
import bpy, math, os
def _nt(name):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    try: m.use_nodes = True
    except Exception: pass
    m.node_tree.nodes.clear(); return m, m.node_tree
class G:
    """Tiny node helper. Noise is sampled on a 4D torus so every map tiles."""
    def __init__(s, nt):
        s.nt = nt; uv = s.n('ShaderNodeTexCoord').outputs['UV']; sep = s.n('ShaderNodeSeparateXYZ'); s.l(uv, sep.inputs[0]); s.u, s.v = sep.outputs[0], sep.outputs[1]; s.torus = {}
    def n(s, t, **k):
        x = s.nt.nodes.new(t)
        for a, b in k.items(): setattr(x, a, b)
        return x
    def l(s, a, b): s.nt.links.new(a, b)
    def m(s, op, a, b=None, c=None):
        x = s.n('ShaderNodeMath', operation=op)
        for i, v in enumerate((a, b, c)):
            if v is None: continue
            if isinstance(v, (int, float)): x.inputs[i].default_value = v
            else: s.l(v, x.inputs[i])
        return x.outputs[0]
    def co(s, sx=1.0, sy=1.0):
        if (sx, sy) in s.torus: return s.torus[(sx, sy)]
        a, b = s.m('MULTIPLY', s.u, math.tau), s.m('MULTIPLY', s.v, math.tau); c = s.n('ShaderNodeCombineXYZ')
        s.l(s.m('MULTIPLY', s.m('COSINE', a), sx), c.inputs[0]); s.l(s.m('MULTIPLY', s.m('SINE', a), sx), c.inputs[1]); s.l(s.m('MULTIPLY', s.m('COSINE', b), sy), c.inputs[2])
        s.torus[(sx, sy)] = (c.outputs[0], s.m('MULTIPLY', s.m('SINE', b), sy)); return s.torus[(sx, sy)]
    def noise(s, scale, detail=4, rough=.55, sx=1.0, sy=1.0):
        x = s.n('ShaderNodeTexNoise', noise_dimensions='4D'); v, w = s.co(sx, sy); s.l(v, x.inputs['Vector']); s.l(w, x.inputs['W']); x.inputs['Scale'].default_value = scale; x.inputs['Detail'].default_value = detail; x.inputs['Roughness'].default_value = rough; return x.outputs[0]
    def voro(s, scale, feature='DISTANCE_TO_EDGE', out='Distance'):
        x = s.n('ShaderNodeTexVoronoi', voronoi_dimensions='4D', feature=feature); v, w = s.co(); s.l(v, x.inputs['Vector']); s.l(w, x.inputs['W']); x.inputs['Scale'].default_value = scale; return x.outputs[out]
    def ramp(s, f, *stops):
        x = s.n('ShaderNodeValToRGB'); s.l(f, x.inputs[0]); e = x.color_ramp.elements
        while len(e) < len(stops): e.new(.5)
        for el, (p, c) in zip(e, stops): el.position = p; c = c ** 1.7 if isinstance(c, (int, float)) else c; el.color = (c, c, c, 1) if isinstance(c, (int, float)) else (*c, 1)
        return x.outputs[0]
    def mul(s, a, b, f=1.0):
        x = s.n('ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); x.inputs[0].default_value = f
        s.l(a, x.inputs[6]); s.l(b, x.inputs[7]); return x.outputs[2]
def card(g):      # corrugated kraft: flutes, fibres, scuffs
    fl = g.m('SINE', g.m('MULTIPLY', g.u, math.tau * 20)); f1 = g.noise(3.2, 6); fib = g.noise(9, 3, .7, 2.6, .45); wear = g.noise(1.6, 5)
    c = g.mul(g.ramp(f1, (.25, .74), (.75, 1.0)), g.ramp(fib, (.3, .82), (.62, 1.0))); c = g.mul(c, g.ramp(wear, (.32, (.72, .68, .64)), (.5, (1, 1, 1))))
    c = g.mul(c, g.ramp(g.m('MULTIPLY_ADD', fl, .5, .5), (0, .86), (.6, 1.0)))
    return c, g.m('ADD', g.m('MULTIPLY', fl, .3), g.m('MULTIPLY', fib, .7)), .16
def brick(g):     # pressed paper clay, crayon-waxed, chipped
    big = g.noise(1.9, 6); fine = g.noise(8, 5, .7); cray = g.noise(7, 2, .5, .5, 2.2); pit = g.voro(6.5, 'F1')
    c = g.mul(g.ramp(big, (.3, .68), (.7, 1.0)), g.ramp(cray, (.36, .8), (.58, 1.0))); c = g.mul(c, g.ramp(pit, (.05, .55), (.2, 1.0)))
    return c, g.m('ADD', g.m('MULTIPLY', big, .8), g.m('ADD', g.m('MULTIPLY', fine, .5), g.m('MULTIPLY', g.m('MINIMUM', pit, .25), 1.6))), .3
def ground(g):    # raked ash and grit over card
    big = g.noise(1.4, 6); grit = g.voro(13, 'F1'); fine = g.noise(12, 4, .75); drift = g.noise(2.4, 3, .5, .7, 1.7)
    c = g.mul(g.ramp(big, (.3, .7), (.68, 1.0)), g.ramp(grit, (.08, .62), (.26, 1.0))); c = g.mul(c, g.ramp(drift, (.35, .84), (.6, 1.0)))
    return c, g.m('ADD', g.m('MULTIPLY', fine, .5), g.m('ADD', g.m('MULTIPLY', g.m('MINIMUM', grit, .3), 1.3), g.m('MULTIPLY', big, .5))), .26
def wood(g):      # layered strips with pencil grain
    gr = g.noise(5.5, 5, .6, .35, 2.6); kn = g.noise(1.6, 2, .5, .5, 1.6); fine = g.noise(12, 3, .7, .4, 2.4)
    c = g.mul(g.ramp(gr, (.32, .58), (.62, 1.0)), g.ramp(kn, (.36, .72), (.6, 1.0)))
    return c, g.m('ADD', g.m('MULTIPLY', gr, .9), g.m('MULTIPLY', fine, .4)), .22
def iron(g):      # graphite and wax-rubbed metal paper
    big = g.noise(2.0, 6, .62); rub = g.noise(9, 4, .7); ham = g.voro(5, 'SMOOTH_F1')
    c = g.mul(g.ramp(big, (.34, (.66, .5, .42)), (.56, (1, 1, 1))), g.ramp(rub, (.35, .74), (.62, 1.0)))
    return c, g.m('ADD', g.m('MULTIPLY', ham, .7), g.m('MULTIPLY', rub, .4)), .16
def embers(g):    # cooling crust. Most seams have gone cold
    e = g.voro(2.0); e2 = g.voro(5.0); live = g.noise(1.3, 4); w = g.noise(5, 5, .6)
    d = g.m('ADD', e, g.m('MULTIPLY', g.m('SUBTRACT', w, .5), .05)); crust = g.ramp(w, (.3, (.014, .008, .007)), (.7, (.040, .023, .018)))
    hot = g.ramp(d, (0, (1.0, .42, .09)), (.018, (.75, .15, .022)), (.05, (.17, .026, .008)), (.12, (0, 0, 0)))
    hot2 = g.ramp(e2, (0, (.24, .04, .01)), (.03, (0, 0, 0)))
    hot = g.mul(hot, g.ramp(live, (.44, .04), (.6, 1.0))); hot2 = g.mul(hot2, g.ramp(live, (.46, 0.0), (.62, .8)))
    a = g.n('ShaderNodeMix', data_type='RGBA', blend_type='ADD'); a.inputs[0].default_value = 1; g.l(crust, a.inputs[6]); g.l(hot, a.inputs[7])
    b = g.n('ShaderNodeMix', data_type='RGBA', blend_type='ADD'); b.inputs[0].default_value = 1; g.l(a.outputs[2], b.inputs[6]); g.l(hot2, b.inputs[7])
    return b.outputs[2], g.m('MINIMUM', d, .12), 1.0
SPEC = {'M_card': (card, .95, 0, 1024), 'M_brick': (brick, .93, 0, 1024), 'M_ground': (ground, .97, 0, 1024), 'M_wood': (wood, .9, 0, 1024), 'M_iron': (iron, .58, .55, 512), 'M_embers': (embers, 1, 0, 1024)}
def bake_maps(out, samples=8):
    """Bakes each procedural to a tiling colour map and normal map."""
    os.makedirs(out, exist_ok=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = samples
    me = bpy.data.meshes.new('bake'); me.from_pydata([(0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0)], [], [(0, 1, 2, 3)]); uv = me.uv_layers.new(name='UVMap')
    for i, p in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): uv.data[i].uv = p
    ob = bpy.data.objects.new('bake', me); sc.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob; ob.select_set(True); files = {}
    for name, (fn, rough, metal, size) in SPEC.items():
        m, nt = _nt('SRC_' + name[2:]); g = G(nt); col, height, strength = fn(g); outn = g.n('ShaderNodeOutputMaterial'); em = g.n('ShaderNodeEmission'); g.l(col, em.inputs[0])
        bs = g.n('ShaderNodeBsdfPrincipled'); bp = g.n('ShaderNodeBump'); bp.inputs['Strength'].default_value = strength; bp.inputs['Distance'].default_value = .02; g.l(height, bp.inputs['Height']); g.l(bp.outputs[0], bs.inputs['Normal']); g.l(col, bs.inputs['Base Color'])
        me.materials.clear(); me.materials.append(m)
        for kind in (('col', 'EMIT', em), ('nrm', 'NORMAL', bs)):
            if kind[0] == 'nrm' and name == 'M_embers': continue
            s = size if kind[0] == 'col' else min(size, 512); im = bpy.data.images.new(f'{name[2:]}_{kind[0]}', s, s); im.colorspace_settings.name = 'sRGB' if kind[0] == 'col' else 'Non-Color'
            t = g.n('ShaderNodeTexImage'); t.image = im; nt.nodes.active = t; g.l(kind[2].outputs[0], outn.inputs[0])
            bpy.ops.object.bake(type=kind[1], margin=0, use_clear=True); im.filepath_raw = os.path.join(out, im.name + '.png'); im.file_format = 'PNG'; im.save(); files[(name, kind[0])] = im; nt.nodes.remove(t)
        g.l(bs.outputs[0], outn.inputs[0]); m.use_fake_user = True
    bpy.data.objects.remove(ob); bpy.data.meshes.remove(me); return files
def game_materials(files):
    for name, (fn, rough, metal, size) in SPEC.items():
        m, nt = _nt(name); g = G(nt); o = g.n('ShaderNodeOutputMaterial'); b = g.n('ShaderNodeBsdfPrincipled'); g.l(b.outputs[0], o.inputs[0]); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
        t = g.n('ShaderNodeTexImage'); t.image = files[(name, 'col')]
        if name == 'M_embers':
            b.inputs['Base Color'].default_value = (0, 0, 0, 1); g.l(t.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 1; continue
        vc = g.n('ShaderNodeVertexColor'); vc.layer_name = 'Col'; g.l(g.mul(t.outputs[0], vc.outputs[0]), b.inputs['Base Color'])
        nm = g.n('ShaderNodeNormalMap'); nm.inputs[0].default_value = 1.0; ti = g.n('ShaderNodeTexImage'); ti.image = files[(name, 'nrm')]; g.l(ti.outputs[0], nm.inputs['Color']); g.l(nm.outputs[0], b.inputs['Normal'])
    for name, rough in (('M_plain', .92), ('M_glow', 1)):
        m, nt = _nt(name); g = G(nt); o = g.n('ShaderNodeOutputMaterial'); vc = g.n('ShaderNodeVertexColor'); vc.layer_name = 'Col'; b = g.n('ShaderNodeBsdfPrincipled'); b.inputs['Roughness'].default_value = rough; g.l(b.outputs[0], o.inputs[0])
        g.l(vc.outputs[0], b.inputs['Base Color'])
        if name == 'M_glow': g.l(vc.outputs[0], b.inputs['Emission Color']); b.inputs['Base Color'].default_value = (0, 0, 0, 1); [nt.links.remove(l) for l in list(b.inputs['Base Color'].links)]; b.inputs['Emission Strength'].default_value = 1.15
        m.use_backface_culling = False
