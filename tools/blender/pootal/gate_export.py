# Adds the matching rear face of the ring and writes the game file.
import bpy,bmesh,numpy as np,cv2,os,sys
W=os.environ.get('GATE_WORK','/home/claude/work');OUT=sys.argv[-1]
c=cv2.imread(W+'/bake-color.png').astype('f4')/255;ao=cv2.imread(W+'/bake-ao.png',0);ao=cv2.bilateralFilter(ao,7,28,4);ao=cv2.resize(ao,c.shape[1::-1],interpolation=cv2.INTER_CUBIC).astype('f4')/255
lin=lambda x:np.where(x<=.04045,x/12.92,((x+.055)/1.055)**2.4);srgb=lambda x:np.where(x<=.0031308,x*12.92,1.055*np.clip(x,0,1)**(1/2.4)-.055)
L=lin(c)*float(os.environ.get('LIFT','1.15'))*(.22+.78*ao[...,None]**1.25)
cv2.imwrite(W+'/gate-color.png',(np.clip(srgb(L),0,1)*255).astype('u1'))
n=cv2.imread(W+'/bake-normal.png');cv2.imwrite(W+'/gate-normal.png',cv2.resize(n,(1024,1024),interpolation=cv2.INTER_AREA))
bpy.ops.wm.open_mainfile(filepath=W+'/gate-low.blend');o=bpy.data.objects['gate'];b=bmesh.new();b.from_mesh(o.data);rn=b.loops.layers.uv['rune']
# Taller fire stands, so rocks and reeds in the realms do not hide the flames.
seen=set()
for v0 in b.verts:
    if v0 in seen:continue
    isl=[v0];seen.add(v0)
    for q in isl:
        for e in q.link_edges:
            w=e.other_vert(q)
            if w not in seen:seen.add(w);isl.append(w)
    xs=[v.co.x for v in isl];ys=[v.co.y for v in isl];zs=[v.co.z for v in isl]
    if abs(abs((min(xs)+max(xs))/2)-5.6)<.12 and abs((min(ys)+max(ys))/2+3.1)<.12 and max(xs)-min(xs)>1.2:
        bowl=max(zs)>1.;print('stand','bowl' if bowl else 'plinth',len(isl))
        for v in isl:
            if bowl or v.co.z>.4:v.co.z+=1.1
ring=[f for f in b.faces if all(l[rn].uv.y>-3 for l in f.loops)];d=bmesh.ops.duplicate(b,geom=ring)
for v in {v for f in d['geom'] if isinstance(f,bmesh.types.BMFace) for v in f.verts}:v.co.x*=-1;v.co.y=.38-v.co.y
bmesh.ops.triangulate(b,faces=b.faces);b.to_mesh(o.data);b.free()
m=bpy.data.materials.new('pootal-gate-stone');m.use_nodes=True;t=m.node_tree;p=next(x for x in t.nodes if x.type=='BSDF_PRINCIPLED');p.inputs['Roughness'].default_value=.88;p.inputs['Metallic'].default_value=0
def tex(f,cs,uv):
    x=t.nodes.new('ShaderNodeTexImage');x.image=bpy.data.images.load(W+'/'+f);x.image.colorspace_settings.name=cs;u=t.nodes.new('ShaderNodeUVMap');u.uv_map=uv;t.links.new(u.outputs[0],x.inputs[0]);return x.outputs[0]
t.links.new(tex('gate-color.png','sRGB','bake'),p.inputs['Base Color']);nm=t.nodes.new('ShaderNodeNormalMap');nm.uv_map='bake';t.links.new(tex('gate-normal.png','Non-Color','bake'),nm.inputs['Color']);t.links.new(nm.outputs[0],p.inputs['Normal'])
t.links.new(tex('runes-game.png','sRGB','rune'),p.inputs['Emission Color']);p.inputs['Emission Strength'].default_value=1
o.data.materials.clear();o.data.materials.append(m);o.data.uv_layers.active=o.data.uv_layers['bake'];o.data.uv_layers['bake'].active_render=True
for q in list(bpy.data.objects):
    if q is not o:bpy.data.objects.remove(q)
bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
bpy.ops.export_scene.gltf(filepath=OUT,export_format='GLB',use_selection=True,export_image_format='WEBP',export_image_quality=88,export_yup=True,export_animations=False,export_materials='EXPORT')
