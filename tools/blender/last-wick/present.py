"""Lights the finished kit, saves an editable .blend and renders it. Run after build.py in the same session."""
import bpy, math, os, time
from mathutils import Vector
P = globals()['OUT']; RES = globals().get('LASTWICK_RES', (1920, 1140)); SAMP = globals().get('LASTWICK_SAMPLES', 160); Y = .9
B = lambda x, y, z: Vector((x, -z, y)); sc = bpy.context.scene
def coll(n):
    c = bpy.data.collections.get(n) or bpy.data.collections.new(n)
    if n not in sc.collection.children: sc.collection.children.link(c)
    return c
fx, li, ca = coll('13 Placed fire'), coll('14 Lights'), coll('15 Cameras'); src = bpy.data.collections['11 Paper fire']
def inst(n, loc, s=(1, 1, 1), r=(0, 0, 0), name=None):
    o = bpy.data.objects[n]; d = bpy.data.objects.new(name or n + '_placed', o.data); d.location = B(*loc); d.scale = s; d.rotation_euler = r; fx.objects.link(d); return d
surge = []
for i, x in enumerate((-5, -3.5, -2, 3, 4.5, 6)):
    for k, n in enumerate(('flue_outer', 'flue_mid', 'flue_core')): surge.append(inst(n, (x, .72, -3.05), (1.12, 1.0, 1.12), (0, i * .9 + k * .5, 0)))
def wick(x, y, z, s, lean=0): [inst(n, (x, y, z), (s,) * 3, (-math.pi / 2 + lean, 0, k * .6)) for k, n in enumerate(('wick_outer', 'wick_core'))]
for a in ((-17.5, 1.53, -3.95, 1.3), (-16.1, 1.53, -3.95, 1.3), (-14.7, 1.53, -3.95, 1.3), (-13.3, 1.53, -3.95, 1.3), (-6.45, 1.93, -2.62, 1.15), (.5, 2.8, -2.3, 1.15), (8.1, 2.33, -2.62, 1.15), (-20.4, .86, 5, .85), (-11.55, .86, 5.3, .85), (18.55, Y + 1.72, 2.65, 1.9), (15.14, Y + .24, -8.12, 1.2), (15.42, Y + .24, -8.02, 1.9), (15.72, Y + .24, -8.12, 1.5), (15.95, Y + .24, -8.02, 1.0)): wick(*a)
for x, z in ((14.6, 9.25), (8.6, 12.75), (2.6, 9.25), (-3.4, 12.75), (-9.4, 9.25)): wick(x, 1.35, z, 1.12)
for i, (x, y, z, s) in enumerate(((-15.4, 9.6, -11.4, 1.05), (-5.5, 13.3, -12.6, 1.3), (5.6, 10.6, -11.6, 1.1), (15.5, Y + 5.1, -8.72, .4))): inst(f'smoke_{i % 3}', (x, y, z), (s,) * 3, (0, 0, i * 1.4))
for i in range(6): bpy.data.objects[f'cap_{i}'].hide_render = True
src.hide_render = True; src.hide_viewport = True
def light(n, x, y, z, w, c, r=.25): d = bpy.data.lights.new(n, 'POINT'); d.energy = w; d.color = c; d.shadow_soft_size = r; o = bpy.data.objects.new(n, d); o.location = B(x, y, z); li.objects.link(o); return o
heat = [light(f'Flue_{i}', x, 1.0, -.6, 260, (1, .36, .1), .5) for i, x in enumerate((-5, -3.5, -2, 3, 4.5, 6))]
light('Hearth', 15.5, Y + .95, -7.35, 330, (1, .56, .24)); light('Hut_fill', 14.6, Y + 2.2, -4.6, 150, (1, .72, .45), .8); light('Last_wick', 18.3, Y + 2.3, 2.5, 230, (1, .7, .38)); light('Throat', -5.5, 5.3, -6.4, 900, (1, .4, .12), 1.2)
for i in range(4): light(f'Draught_{i}', -17.5 + i * 1.4, 1.95, -3.6, 42, (1, .66, .34), .12)
for i, (x, z) in enumerate(((14.6, 9.25), (8.6, 12.75), (2.6, 9.25), (-3.4, 12.75), (-9.4, 9.25), (-20.4, 5), (-11.55, 5.3))): light(f'Road_{i}', x, 1.75, z, 48, (1, .66, .34), .12)
light('Pootal', -17, 2.2, 9.4, 160, (1, .55, .25), .8)
s = bpy.data.lights.new('Moon', 'SUN'); s.energy = .55; s.color = (.62, .68, 1); s.angle = .2; o = bpy.data.objects.new('Moon', s); o.rotation_euler = (math.radians(48), 0, math.radians(-32)); li.objects.link(o)
w = bpy.data.worlds.get('Wick') or bpy.data.worlds.new('Wick'); sc.world = w
try: w.use_nodes = True
except Exception: pass
nt = w.node_tree; nt.nodes.clear(); bg = nt.nodes.new('ShaderNodeBackground'); bg.inputs[0].default_value = (.045, .034, .044, 1); bg.inputs[1].default_value = .35; ot = nt.nodes.new('ShaderNodeOutputWorld'); nt.links.new(bg.outputs[0], ot.inputs[0])
cams = {}
def cam(n, p, t, lens=36): d = bpy.data.cameras.new(n); d.lens = lens; d.clip_end = 300; o = bpy.data.objects.new(n, d); o.location = B(*p); o.rotation_euler = (B(*t) - B(*p)).to_track_quat('-Z', 'Y').to_euler(); ca.objects.link(o); cams[n] = o
cam('01_overview', (-19, 14, 25), (1.5, .4, -2.5), 30); cam('02_flues', (-9.6, 4.6, 6.2), (.4, 1.1, -3.6), 28); cam('03_refuge', (9.2, 5.6, 4.6), (15.6, 1.8, -7), 30); cam('04_hearth', (13.0, 2.7, -3.2), (15.9, 1.9, -8.4), 26); cam('05_yard', (-10.6, 2.9, 3.4), (-15.2, 1.2, -4.4), 27); cam('06_road_home', (8.8, 3.4, 15.4), (17.0, 1.4, 5.4), 28)
sc.camera = cams['01_overview']; sc.render.engine = 'CYCLES'; sc.cycles.samples = SAMP; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6; sc.cycles.sample_clamp_indirect = 6; sc.render.resolution_x, sc.render.resolution_y = RES; sc.render.resolution_percentage = 100
for vt in ('Standard',):
    try: sc.view_settings.view_transform = vt; break
    except Exception: pass
sc.view_settings.exposure = .75
sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 93
for im in bpy.data.images:
    if im.source == 'FILE' or im.filepath_raw:
        try: im.pack()
        except Exception as e: print('pack', im.name, e)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(P, 'Last_Wick_Refuge.blend'), compress=True)
T = time.time(); only = globals().get('LASTWICK_ONLY')
for n, c in cams.items():
    if only and n not in only: continue
    sc.camera = c; calm = n in ('03_refuge', '04_hearth')
    for x in surge + heat: x.hide_render = calm
    sc.render.filepath = os.path.join(P, 'render_' + n + '.jpg'); bpy.ops.render.render(write_still=True); print('rendered', n, round(time.time() - T, 1), flush=True)
sc.camera = cams['01_overview']
for x in surge + heat: x.hide_render = False
bpy.ops.wm.save_mainfile(compress=True); open(os.path.join(P, 'finished.txt'), 'w').write(bpy.app.version_string)
