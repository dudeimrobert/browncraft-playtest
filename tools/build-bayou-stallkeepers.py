"""Build the market NPC props: blender -b -t 2 -P tools/build-bayou-stallkeepers.py.

The stock Swamp Toad's Idle_A frame 24 is baked, grounded, decimated and retained as
one shared textured mesh. The apron, coat and sash panels are ray-fitted to that
pose; all five outfits use the same normalized 1.94-unit body coordinate frame.
These are stall NPC props, not new player equipment IDs.
"""
import bpy, math, os, random
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from math import sin, cos, pi, sqrt

ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=f'{ROOT}/assets/models/swamp-toad-fit.glb')
source=bpy.data.objects['Mesh_0']
rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
for track in list(rig.animation_data.nla_tracks):
    rig.animation_data.nla_tracks.remove(track)
rig.animation_data.action=next(a for a in bpy.data.actions if a.name.startswith('Idle_A_'))
bpy.context.scene.frame_set(24)
transform=source.matrix_world.copy()
dep=bpy.context.evaluated_depsgraph_get()
mesh=bpy.data.meshes.new_from_object(source.evaluated_get(dep))
verts=[transform@v.co for v in mesh.vertices]
mins=[min(v[i] for v in verts) for i in range(3)]; maxs=[max(v[i] for v in verts) for i in range(3)]
anchor=Vector(((mins[0]+maxs[0])/2,(mins[1]+maxs[1])/2,mins[2]))
scale=1.94/(maxs[2]-mins[2])
for v,p in zip(mesh.vertices,verts):
    v.co=(p-anchor)*scale
for ob in list(bpy.context.scene.objects):
    bpy.data.objects.remove(ob,do_unlink=True)
body=bpy.data.objects.new('KeeperBody',mesh);bpy.context.collection.objects.link(body)
bpy.context.view_layer.objects.active=body
body.select_set(True)
for p in mesh.polygons:p.use_smooth=True
dec=body.modifiers.new('Perceptual stall LOD, retain source UVs','DECIMATE')
dec.ratio=.061
bpy.ops.object.modifier_apply(modifier=dec.name)
mesh=body.data
skin=body.data.materials[0]
skin.name='Swamp Toad · baked market atlas'
shader=next(n for n in skin.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
for link in list(skin.node_tree.links):
    if link.to_node==shader and link.to_socket.name!='Base Color':
        skin.node_tree.links.remove(link)
shader.inputs['Metallic'].default_value=0
shader.inputs['Roughness'].default_value=.88
for link in skin.node_tree.links:
    if link.to_node==shader and link.to_socket.name=='Base Color':
        im=link.from_node.image
        im.scale(512,512);im.file_format='PNG';im.pack()
bvh=BVHTree.FromPolygons([v.co for v in mesh.vertices],[tuple(p.vertices) for p in mesh.polygons],all_triangles=True)

def material(name,rgb,texture=False,striped=False,metal=0):
    m=bpy.data.materials.new(name);m.use_nodes=True
    m.diffuse_color=(*rgb,1)
    nt=m.node_tree;p=nt.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*rgb,1)
    p.inputs['Roughness'].default_value=.87 if not metal else .64
    p.inputs['Metallic'].default_value=metal
    if texture:
        n=64; image=bpy.data.images.new(name+' · UV weave',n,n,alpha=False)
        rng=random.Random(842); pixels=[]
        for y in range(n):
            for x in range(n):
                f=.79+.15*rng.random()+.063*((x+y)%2==0)
                if x%16<2 or y%13==0:f*=.83
                if striped and (x%32 in range(4,11)):f*=1.65
                pixels.extend([min(v*f,1) for v in rgb]+[1])
        image.pixels.foreach_set(pixels)
        image.update();image.pack()
        node=nt.nodes.new('ShaderNodeTexImage');node.image=image
        nt.links.new(node.outputs['Color'],p.inputs['Base Color'])
    return m
teal=material('Clerk • waxed indigo',(.038,.153,.173),True)
brick=material('Galley • rust striped linen',(.38,.093,.04),True,True)
leather=material('Salvage • oil tan',(.194,.094,.041),True)
sage=material('Reliquary • green nettle cloth',(.153,.24,.112),True)
plum=material('Ledger • plum wool',(.118,.063,.145),True)
cream=material('Old cream stitching',(.69,.49,.24),True)
cord=material('Smoked canvas edge',(.063,.046,.031),True)
brass=material('Antique hardware',(.57,.31,.104),metal=.34)
iron=material('Hammered blued iron',(.115,.145,.15),metal=.45)
glass=material('Remedy sea-glass',(.082,.33,.275),metal=.21)
seal=material('Oxide sealing wax',(.43,.057,.03))
paper=material('Dock paper',(.54,.41,.23))

def assign(obj,m):
    obj.data.materials.append(m)
    for p in obj.data.polygons:p.use_smooth=True
    return obj
def ell(name,m,p,s,rx=0,ry=0,rz=0):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=14,ring_count=8,location=p)
    o=bpy.context.object;o.name=name;o.scale=s;o.rotation_euler=(rx,ry,rz)
    return assign(o,m)
def slab(name,m,p,s,rx=0,ry=0,rz=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=p)
    o=bpy.context.object;o.name=name;o.scale=s;o.rotation_euler=(rx,ry,rz)
    o.data.materials.append(m);return o
def node_mesh(name,m,verts,faces,uv):
    data=bpy.data.meshes.new(name);data.from_pydata(verts,[],faces);data.update()
    o=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(o)
    uv_layer=data.uv_layers.new(name='Weave')
    for p in data.polygons:
        for l in p.loop_indices:
            uv_layer.data[l].uv=uv[data.loops[l].vertex_index]
    return assign(o,m)
def thread(name,m,pts,r=.012):
    curve=bpy.data.curves.new(name,'CURVE');curve.dimensions='3D';curve.bevel_depth=r
    curve.resolution_u=1;curve.bevel_resolution=0
    spline=curve.splines.new('POLY');spline.points.add(len(pts)-1)
    for p,xyz in zip(spline.points,pts):p.co=(*xyz,1)
    ob=bpy.data.objects.new(name,curve);bpy.context.collection.objects.link(ob)
    bpy.ops.object.select_all(action='DESELECT');ob.select_set(True);bpy.context.view_layer.objects.active=ob
    bpy.ops.object.convert(target='MESH');ob=bpy.context.object;ob.data.materials.append(m);return ob
def surface(x,z,back=False,pad=.035):
    k=1 if back else -1
    v,_,_,_=bvh.ray_cast(Vector((x,k*1.35,z)),Vector((0,-k,0)))
    # A soft, rounded garment bridge where individual body rays miss (arm gaps,
    # elbows, open sides). Let cloth tension round across gaps instead of spiking.
    if back:
        base=.306-.10*abs(x)+.048*sin(z*3)
        return max(base, v.y if v else base)+pad
    f=max(0,min(1,(z-.66)/.76))
    base=-.331+.194*(f*f*(3-2*f))+.061*min(1,(abs(x)/.37)**1.5)
    return min(base, v.y if v else base)-pad
def tabard(name,m,rows,bias=0,back=False):
    vs=[]; uv=[];ix=[]; cells=12; strips=(len(rows)-1)*3
    for j in range(strips+1):
        z0,w0=rows[min(j//3,len(rows)-2)];z1,w1=rows[min(j//3+1,len(rows)-1)]
        t=j/3-min(j//3,len(rows)-2); z=z0+(z1-z0)*t
        for i in range(cells+1):
            u=i/cells; x=(u*2-1)*(w0+(w1-w0)*t)+bias
            zz=z+(.038*cos(pi*(u-.5)) if j==0 else 0)
            vs.append((x,surface(x,zz,back,.042),zz))
            uv.append((u,j/strips))
            if j and i:
                a=len(vs)-1;b=a-1;c=b-cells-1;d=c+1
                ix.append((c,d,a,b) if not back else (b,a,d,c))
    # Hold the original fit but suppress single-ray dimples in the cloth.
    for _ in range(2):
        smoothed=vs.copy()
        for j in range(1,strips):
            for i in range(1,cells):
                a=j*(cells+1)+i;x,y,z=vs[a]
                avg=(vs[a-1][1]+vs[a+1][1]+vs[a-cells-1][1]+vs[a+cells+1][1])*.25
                y0=surface(x,z,back,.042)
                y1=(y+avg)*.5
                smoothed[a]=(x,max(y0,y1) if back else min(y0,y1),z)
        vs=smoothed
    ob=node_mesh(name,m,vs,ix,uv)
    bpy.ops.object.select_all(action='DESELECT');ob.select_set(True);bpy.context.view_layer.objects.active=ob
    solid=ob.modifiers.new('Substantial woven cloth edges','SOLIDIFY');solid.thickness=.021
    bpy.ops.object.modifier_apply(modifier=solid.name)
    for indexes in ([i*(cells+1) for i in range(strips+1)],[(i+1)*(cells+1)-1 for i in range(strips+1)],list(range(cells+1))):
        thread('Bound garment piping',cream,[(x,y+(.008 if back else -.008),z) for x,y,z in (vs[i] for i in indexes)],.011)
    return ob
def diagonal(m,xa,za,xb,zb,w=.072):
    v=[];u=[];p=[]
    for j in range(17):
        t=j/16;x=xa+(xb-xa)*t;z=za+(zb-za)*t
        for i in [-1,1]:
            xx=x+i*w*.5;v.append((xx,surface(xx,z,False,.091),z));u.append(((i+1)/2,t))
        if j:p.append((j*2-2,j*2-1,j*2+1,j*2))
    node_mesh('Chest strap',m,v,p,u)
def badge(m,x,z,s):
    ell('Stamped cuff or pin',m,(x,surface(x,z,False,.106),z),(s,.023,s),0,.15)
def hood(m,edging,span=1.0,top=2.055):
    # Front stays open over the eyes. Curved perimeter follows the brow and cheek line.
    v=[];u=[];ix=[]
    for j in range(13):
        f=j/12; h=1.52+(top-1.52)*sin(f*pi*.5)
        a=.458*span*cos(f*pi*.49);d=.425*cos(f*pi*.495)
        for i in range(21):
            t=-2.0+4*i/20
            v.append((-.038+a*sin(t),-.046+d*cos(t),h+.035*sin(i*pi/20)))
            u.append((i/20,f))
            if i and j:
                b=len(v)-1; ix.append((b-21,b-22,b-1,b))
    node_mesh('Open-face tailored hood',m,v,ix,u)
    for edge in [0,20]:
        thread('Hood selvage',edging,[v[j*21+edge] for j in range(13)],.023)
    thread('Raised brow cord',edging,[v[210+i] for i in range(21)],.016)
def cap(m):
    ell('Waxed cap crown',m,(-.035,-.040,1.94),(.405,.262,.125),0,-.10,.08)
    ell('Short cap visor',cord,(-.04,-.240,1.905),(.378,.279,.026),-.07,0)
    ell('Dock button',brass,(-.06,-.304,1.966),(.049,.026,.049))

def apron(color):
    tabard('Bound apron outer',color,[(.42,.32),(.56,.36),(.74,.32),(.97,.27),(1.21,.22),(1.28,.17)])
    for s in [-1,1]:
        diagonal(cream,s*.17,1.20,s*.215,1.43,.055)
        badge(brass,s*.125,1.18,.026)

before=set(bpy.context.scene.objects)
tabard('Officer tunic front',teal,[(.48,.27),(.62,.34),(.88,.31),(1.12,.29),(1.35,.295),(1.41,.24)])
diagonal(cream,-.24,1.38,.22,.65,.10);cap(teal)
badge(brass,-.11,1.23,.070)
slab('Manifest pocket',cord,(.205,-.222,.962),(.18,.052,.20))
slab('Dog-eared dock card',paper,(.205,-.260,1.025),(.125,.024,.16),0,.08,-.04)
badge(seal,.19,1.018,.035)

def outfit(name):
    global before
    objs=[o for o in bpy.context.scene.objects if o not in before and o.type=='MESH']
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]
    bpy.ops.object.join()
    o=bpy.context.object;o.name=name
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    before=set(bpy.context.scene.objects)
    return o
outfit('Outfit_exchange')

apron(brick)
ell('Tied cook head wrap',brick,(-.06,-.007,1.923),(.380,.271,.118),.06,-.14)
ell('Rounded bandana knot',cream,(.268,.098,1.897),(.11,.074,.058),.07,.27)
ell('Loose bandana tail',brick,(.335,.132,1.814),(.062,.037,.107),.33,-.50)
slab('Folded service towel',cream,(-.23,-.407,.652),(.155,.031,.35),.10,.025,.04)
for j in range(2):slab('Towel red stripe',brick,(-.225,-.426,.541+j*.049),(.147,.034,.025),.10,.025,.04)
outfit('Outfit_supplies')

tabard('Riveted left-and-right leather bib',leather,[(.43,.24),(.57,.31),(.77,.33),(.97,.31),(1.23,.26),(1.35,.23)])
diagonal(cord,-.24,1.36,-.20,.61,.11); diagonal(cord,.25,1.35,.20,.59,.11)
for s in [-1,1]:
    for h in [.63,.76,.89,1.03,1.15]:badge(brass,s*.19,h,.030)
    ell('Work goggle rim',iron,(s*.146-.03,-.221,1.958),(.143,.061,.109),-.11,0,0)
    ell('Tinted work lens',glass,(s*.146-.03,-.276,1.963),(.098,.019,.077),-.10,0,0)
ell('Oilskin skull cap',leather,(-.04,-.022,1.935),(.392,.235,.12),0,.06)
thread('Goggles leather bridge',cord,[(-.12,-.233,1.954),(-.033,-.27,1.981),(.053,-.233,1.954)],.021)
outfit('Outfit_salvage')

tabard('Nettle cloth mantle',sage,[(.48,.25),(.63,.34),(.88,.32),(1.18,.31),(1.41,.292)])
tabard('Nettle cloak back',sage,[(.38,.27),(.59,.34),(.83,.36),(1.16,.33),(1.43,.31)],back=True)
hood(sage,cream,1.02,2.035);diagonal(cream,.23,1.36,-.18,.74,.11);badge(brass,.245,1.37,.073)
for x,z in [(-.13,.88),(-.22,.81)]:
    y=surface(x,z,False,.15)
    ell('Bottle in carrying sash',glass,(x,y,z),(.059,.037,.082))
    ell('Bottle cork',leather,(x,y,z+.081),(.025,.021,.025))
outfit('Outfit_charms')

tabard('Ledger velvet jacket',plum,[(.48,.25),(.66,.31),(.88,.31),(1.18,.29),(1.38,.26)])
tabard('Long cloak back',plum,[(.32,.31),(.54,.35),(.88,.35),(1.16,.32),(1.42,.31)],back=True)
hood(plum,cord,1.05,2.137)
diagonal(brass,-.19,1.35,.13,1.08,.033);diagonal(brass,.23,1.39,.13,1.08,.033)
badge(brass,.125,1.08,.069);badge(seal,.125,1.074,.046)
slab('Locked catalog pouch',cord,(-.185,-.383,.675),(.23,.11,.25),.04,-.14,.10)
slab('Ledger pouch clasp',brass,(-.188,-.447,.736),(.093,.021,.048),.04,-.14,.10)
outfit('Outfit_ledger')

bpy.ops.export_scene.gltf(filepath=f'{ROOT}/assets/models/bayou-stallkeepers.glb', export_format='GLB', export_animations=False, export_skins=False, export_yup=True)
