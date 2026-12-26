# Folds the contact shadow into the colour, splits the footing stone out, and writes the game file in metres.
import math,bpy,bmesh,numpy as np,cv2,os,sys
W=os.environ.get('WELL_WORK','/home/claude/work');OUT=sys.argv[-1]
c=cv2.imread(W+'/well-color.png').astype('f4')/255;ao=cv2.imread(W+'/well-ao.png',0);ao=cv2.bilateralFilter(ao,7,28,4);ao=cv2.resize(ao,c.shape[1::-1],interpolation=cv2.INTER_CUBIC).astype('f4')/255
lin=lambda x:np.where(x<=.04045,x/12.92,((x+.055)/1.055)**2.4);srgb=lambda x:np.where(x<=.0031308,x*12.92,1.055*np.clip(x,0,1)**(1/2.4)-.055)
bpy.ops.wm.open_mainfile(filepath=W+'/brownwell-low.blend');o=bpy.data.objects['brownwell']
# Loose strays read as dark lumps beside the painted stones, so they come out. The paving gets a lift.
b=bmesh.new();b.from_mesh(o.data);pt=b.faces.layers.int['part'];uv=b.loops.layers.uv['bake'];seen=set();drop=[];N_=c.shape[0];gain=np.ones((N_,N_),'f4')
for f0 in b.faces:
    if f0 in seen:continue
    isl=[f0];seen.add(f0)
    for f in isl:
        for e in f.edges:
            for g in e.link_faces:
                if g not in seen:seen.add(g);isl.append(g)
    if f0[pt]:continue
    m=sum((f.calc_center_median()*f.calc_area() for f in isl),f0.normal*0)/max(1e-9,sum(f.calc_area() for f in isl));r=math.hypot(m.x,m.y)*.56
    if r>4.5:drop+=isl
    elif r>3.42 and m.z*.56<.3:
        for f in isl:cv2.fillPoly(gain,[np.array([(l[uv].uv.x*N_,(1-l[uv].uv.y)*N_) for l in f.loops],'i4')],1.85)
bmesh.ops.delete(b,geom=drop,context='FACES');b.to_mesh(o.data);b.free();print('strays',len(drop))
gain=cv2.dilate(gain,np.ones((9,9)))[...,None]
L=lin(c)*float(os.environ.get('LIFT','1.6'))*(.22+.78*ao[...,None]**1.25)*gain
cv2.imwrite(W+'/wellgame-color.png',(np.clip(srgb(L),0,1)*255).astype('u1'));cv2.imwrite(W+'/wellgame-normal.png',cv2.resize(cv2.imread(W+'/well-normal.png'),(1024,1024),interpolation=cv2.INTER_AREA))
m=bpy.data.materials.new('brownwell-stone');m.use_nodes=True;t=m.node_tree;p=next(x for x in t.nodes if x.type=='BSDF_PRINCIPLED');p.inputs['Roughness'].default_value=.88;p.inputs['Metallic'].default_value=0
def tex(f,cs):
    x=t.nodes.new('ShaderNodeTexImage');x.image=bpy.data.images.load(W+'/'+f);x.image.colorspace_settings.name=cs;return x.outputs[0]
t.links.new(tex('wellgame-color.png','sRGB'),p.inputs['Base Color']);nm=t.nodes.new('ShaderNodeNormalMap');t.links.new(tex('wellgame-normal.png','Non-Color'),nm.inputs['Color']);t.links.new(nm.outputs[0],p.inputs['Normal'])
o.data.materials.clear();o.data.materials.append(m)
o.name='Brownwell rim';k=o.copy();k.data=o.data.copy();h=o.copy();h.data=o.data.copy();[bpy.context.scene.collection.objects.link(x) for x in (k,h)];h.name='Brownwell shaft';k.name='Keepers footing stone'
for ob,part in ((o,0),(h,1),(k,2)):
    b=bmesh.new();b.from_mesh(ob.data);l=b.faces.layers.int['part'];bmesh.ops.delete(b,geom=[f for f in b.faces if f[l]!=part],context='FACES')
    for v in b.verts:v.co.x-=16*(ob is k);v.co*=.56
    b.to_mesh(ob.data);b.free();ob.data.attributes.remove(ob.data.attributes['part']);print(ob.name,len(ob.data.polygons))
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=OUT,export_format='GLB',use_selection=True,export_image_format='WEBP',export_image_quality=88,export_yup=True,export_animations=False,export_materials='EXPORT')
