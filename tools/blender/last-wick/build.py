"""Builds the whole kit. Run inside Blender, or headless with bpy. Writes only inside OUT."""
import sys, os, time, json, math
HERE = globals().get('LASTWICK_HOME') or os.path.dirname(os.path.abspath(__file__)); OUT = os.environ.get('LASTWICK_OUT', os.path.join(HERE, 'out')); sys.path.insert(0, HERE)
import bpy, numpy as np
AO = int(os.environ.get('LASTWICK_AO', '48')); MAPS = os.environ.get('LASTWICK_MAPS'); T0 = time.time()
def log(*a): print(f'[{time.time() - T0:6.1f}s]', *a, flush=True)
os.makedirs(OUT, exist_ok=True)
for c in (bpy.data.objects, bpy.data.meshes, bpy.data.materials, bpy.data.collections, bpy.data.cameras, bpy.data.lights):
    for x in list(c): c.remove(x)
for m in ('wicklib', 'wickmats', 'level', 'level2'): sys.modules.pop(m, None)
import wicklib as L, wickmats as M, level2
sc = bpy.context.scene; sc.render.engine = 'CYCLES'
try:
    p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.refresh_devices()
    for d in p.devices: d.use = d.type == 'OPTIX'
    sc.cycles.device = 'GPU'; log('GPU', [d.name for d in p.devices if d.use])
except Exception as e: log('CPU', e)
if MAPS:
    files = {(n, k): bpy.data.images.load(os.path.join(MAPS, f'{n[2:]}_{k}.png')) for n in M.SPEC for k in ('col', 'nrm') if not (n == 'M_embers' and k == 'nrm')}
    for (n, k), im in files.items(): im.colorspace_settings.name = 'sRGB' if k == 'col' else 'Non-Color'
else: files = M.bake_maps(os.path.join(OUT, 'maps'), 8)
M.game_materials(files); log('materials')
level2.everything(); objs = [o.build() for o in L.Obj.all]; log(len(objs), 'objects', sum(o.tris() for o in L.Obj.all), 'triangles')
bpy.context.view_layer.update()
if AO:
    # Contact shading goes into the vertex colours, so the game pays nothing for it.
    w = bpy.data.worlds.get('Wick') or bpy.data.worlds.new('Wick'); sc.world = w; w.light_settings.distance = 1.6; sc.cycles.samples = AO
    todo = [o for o in objs if o['ao']]; hide = [o for o in objs if o.name.startswith(('flue_', 'wick_', 'smoke_', 'throat_', 'shutter_'))]
    for o in hide: o.hide_render = True
    for o in bpy.context.selected_objects: o.select_set(False)
    for o in todo:
        me = o.data; a = me.color_attributes.new(name='AO', type='FLOAT_COLOR', domain='CORNER'); me.color_attributes.active_color = a; o.hide_render = False
    for i, o in enumerate(todo):
        bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.bake(type='AO', target='VERTEX_COLORS'); o.select_set(False)
        me = o.data; n = len(me.loops); q = np.empty(n * 4, 'f'); c = np.empty(n * 4, 'f'); me.color_attributes['AO'].data.foreach_get('color', q); me.color_attributes['Col'].data.foreach_get('color', c); q = q.reshape(-1, 4); c = c.reshape(-1, 4)
        k = np.clip(q[:, :1], 0, 1) ** 1.25; k = .36 + .64 * k; c[:, :3] *= np.hstack([k ** .92, k, k ** 1.06]); me.color_attributes['Col'].data.foreach_set('color', c.ravel()); me.color_attributes.remove(me.color_attributes['AO']); me.color_attributes.active_color = me.color_attributes['Col']
    for o in hide: o.hide_render = False
    log('contact shading baked')
json.dump({o.name: o.tris() for o in L.Obj.all}, open(os.path.join(OUT, 'triangles.json'), 'w'), indent=1)
# Export: static pieces join per material, moving pieces keep their own node and pivot.
S = bpy.data.collections.new('EXPORT'); sc.collection.children.link(S); byM = {}
for o in objs:
    if not o['dynamic']: byM.setdefault(o.data.materials[0].name, []).append(o)
out = []
for m, l in byM.items():
    dup = []
    for o in l: d = o.copy(); d.data = o.data.copy(); S.objects.link(d); dup.append(d)
    for o in bpy.context.selected_objects: o.select_set(False)
    for d in dup: d.select_set(True)
    bpy.context.view_layer.objects.active = dup[0]
    if len(dup) > 1: bpy.ops.object.join()
    j = bpy.context.view_layer.objects.active; j.name = 'static_' + m[2:]; out.append(j)
for o in bpy.context.selected_objects: o.select_set(False)
for o in out + [o for o in objs if o['dynamic']]: o.select_set(True)
glb = os.path.join(OUT, 'last-wick-kit-raw.glb')
bpy.ops.export_scene.gltf(filepath=glb, use_selection=True, export_format='GLB', export_yup=True, export_apply=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_image_format='AUTO', export_animations=False, export_materials='EXPORT', export_extras=True)
log('exported', os.path.getsize(glb))
for o in out: bpy.data.objects.remove(o)
bpy.data.collections.remove(S); log('done')
