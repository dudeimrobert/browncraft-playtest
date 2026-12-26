import bpy,math,random,sys,numpy as np
from mathutils import Vector,Matrix,Euler,noise
R=random.Random(11);HALF=math.pi/2;TAU=math.tau
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;C=S.collection
def link(o,c=None):(c or C).objects.link(o);return o
def mesh(name,v,f,mat=None,smooth=True,uv=None):
    m=bpy.data.meshes.new(name);m.from_pydata([tuple(x) for x in v],[],f);m.update()
    if smooth:m.polygons.foreach_set('use_smooth',[True]*len(m.polygons))
    if uv is not None:
        l=m.uv_layers.new(name='uv');vi=np.empty(len(m.loops),'i4');m.loops.foreach_get('vertex_index',vi);l.data.foreach_set('uv',np.asarray(uv,'f4')[vi].ravel())
    if mat:m.materials.append(mat)
    return m
class N:
    """tiny node helper"""
    def __init__(s,name):
        s.m=bpy.data.materials.new(name);s.m.use_nodes=True;s.t=s.m.node_tree;s.b=next(x for x in s.t.nodes if x.type=='BSDF_PRINCIPLED');s.o=next(x for x in s.t.nodes if x.type=='OUTPUT_MATERIAL')
    def n(s,ty,**k):
        x=s.t.nodes.new('ShaderNode'+ty)
        for a,b in k.items():
            if a.startswith('i_'):
                key=a[2:].replace('_',' ');x.inputs[int(key) if key.isdigit() else key].default_value=b
            else:setattr(x,a,b)
        return x
    def l(s,a,b):s.t.links.new(a,b)
    def noise(s,scale,detail=6,rough=.6,vec=None,dist=0):
        x=s.n('TexNoise');x.inputs['Scale'].default_value=scale;x.inputs['Detail'].default_value=detail;x.inputs['Roughness'].default_value=rough;x.inputs['Distortion'].default_value=dist
        if vec is not None:s.l(vec,x.inputs['Vector'])
        return x.outputs[0]
    def ramp(s,f,stops):
        x=s.n('ValToRGB');e=x.color_ramp.elements
        while len(e)<len(stops):e.new(.5)
        for q,(p,c) in zip(e,stops):q.position=p;q.color=(*c,1) if len(c)==3 else c
        s.l(f,x.inputs[0]);return x.outputs[0]
    def mix(s,f,a,b,t='MIX'):
        x=s.n('Mix',data_type='RGBA',blend_type=t)
        for v,i in ((f,0),(a,6),(b,7)):
            if hasattr(v,'links') or hasattr(v,'is_output'):s.l(v,x.inputs[i])
            else:x.inputs[i].default_value=v if i==0 else (*v,1)
        return x.outputs[2]
    def math(s,op,a,b=None,c=None,clamp=False):
        x=s.n('Math',operation=op,use_clamp=clamp)
        for i,v in enumerate((a,b,c)):
            if v is None:continue
            if hasattr(v,'is_output'):s.l(v,x.inputs[i])
            else:x.inputs[i].default_value=v
        return x.outputs[0]
    def mr(s,v,a,b,c=0,d=1):
        x=s.n('MapRange');s.l(v,x.inputs[0])
        for i,q in enumerate((a,b,c,d)):x.inputs[i+1].default_value=q
        return x.outputs[0]
    def bump(s,h,st=.5,d=.05,nrm=None):
        x=s.n('Bump');x.inputs['Strength'].default_value=st;x.inputs['Distance'].default_value=d;s.l(h,x.inputs['Height'])
        if nrm is not None:s.l(nrm,x.inputs['Normal'])
        return x.outputs[0]
def stone(name,base=((.045,.040,.034),(.16,.14,.115),(.27,.235,.19)),moss=.55,scale=1.):
    k=N(name);p=k.n('NewGeometry');pos=p.outputs['Position'];sep=k.n('SeparateXYZ');k.l(pos,sep.inputs[0]);nz=k.n('SeparateXYZ');k.l(p.outputs['Normal'],nz.inputs[0])
    a=k.noise(1.1*scale,8,.62,pos);b=k.noise(9*scale,8,.7,pos);v=k.n('TexVoronoi',feature='DISTANCE_TO_EDGE');v.inputs['Scale'].default_value=1.7*scale;k.l(pos,v.inputs['Vector']);cr=k.mr(v.outputs[0],0,.035)
    col=k.ramp(k.math('ADD',k.math('MULTIPLY',a,.65),k.math('MULTIPLY',b,.35)),[(.32,base[0]),(.5,base[1]),(.7,base[2])]);col=k.mix(k.math('SUBTRACT',1.,cr),col,(.012,.010,.009))
    mm=k.math('MULTIPLY',k.mr(nz.outputs[2],.15,.85),k.mr(k.noise(2.6*scale,6,.7,pos),.42,.58));mm=k.math('MULTIPLY',mm,moss*1.6,clamp=True);g=k.mix(k.noise(30,3,.6,pos),(.020,.032,.008),(.10,.115,.028));col=k.mix(mm,col,g)
    wet=k.mr(sep.outputs[2],1.1,.05);col=k.mix(k.math('MULTIPLY',wet,.55),col,(.012,.011,.009))
    k.l(col,k.b.inputs['Base Color']);k.l(k.math('SUBTRACT',k.mr(b,.3,.7,.62,.92),k.math('MULTIPLY',wet,.45)),k.b.inputs['Roughness'])
    h=k.math('ADD',k.math('MULTIPLY',a,.8),k.math('ADD',k.math('MULTIPLY',b,.35),k.math('ADD',k.math('MULTIPLY',cr,.35),k.math('MULTIPLY',mm,.35))));k.nrm=k.bump(h,.75,.09);k.l(k.nrm,k.b.inputs['Normal']);k.h=h;k.col=col;return k
# ---- Browncraft Pootal gate. Rebuilds the teaser gate (J-017) and bakes it onto a game-weight mesh.
import bmesh,os,time
W=os.environ.get('GATE_WORK','/home/claude/work');SIZE=int(os.environ.get('GATE_SIZE','2048'));AOS=int(os.environ.get('AOS','32'))
S.render.engine='CYCLES';S.cycles.device='CPU';S.cycles.use_denoising=False
HI=bpy.data.collections.new('high');LO=bpy.data.collections.new('low')
for c in (HI,LO):C.children.link(c)
ST=stone('stone');STD=stone('stone dark',((.022,.020,.018),(.075,.066,.055),(.14,.12,.10)),.8)
CZ=4.35
def rough(m,amt,f,seed):
    co=np.empty(len(m.vertices)*3,'f4');m.vertices.foreach_get('co',co);nn=np.empty(len(m.vertices)*3,'f4');m.vertices.foreach_get('normal',nn);co=co.reshape(-1,3);nn=nn.reshape(-1,3)
    for i in range(len(co)):co[i]+=nn[i]*(noise.fractal(Vector(co[i])*f+Vector((seed*7.3,seed*3.1,seed)),1.,2.1,4)*amt)
    m.vertices.foreach_set('co',co.ravel());m.update()
def block(name,sx,sy,sz,loc,rot=(0,0,0),mat=None,bev=.05,sub=3,amt=.05,seed=0,cuts=0):
    for hi in (1,0):
        b=bmesh.new();bmesh.ops.create_cube(b,size=1);bmesh.ops.scale(b,vec=(sx,sy,sz),verts=b.verts)
        bmesh.ops.bevel(b,geom=b.edges[:],offset=min(bev*(1 if hi else 1.5),min(sx,sy,sz)*.3),segments=2 if hi else 1,affect='EDGES')
        n=sub*2 if hi else cuts
        if n:bmesh.ops.subdivide_edges(b,edges=[e for e in b.edges if e.calc_length()>(.25 if hi else .5)],cuts=n,use_grid_fill=True)
        bmesh.ops.triangulate(b,faces=[f for f in b.faces if len(f.verts)>4]);b.normal_update();m=bpy.data.meshes.new(name);b.to_mesh(m);b.free()
        m.polygons.foreach_set('use_smooth',[True]*len(m.polygons));m.materials.append(mat or ST.m);rough(m,amt,1.7,seed)
        o=link(bpy.data.objects.new(name,m),HI if hi else LO);o.location=loc;o.rotation_euler=rot
# ring: same carved profile, closed at the middle so the back can carry the same face
prof=[(3.70,.81),(3.70,.16),(3.73,.05),(3.80,.0),(3.88,.02),(3.92,.08),(3.96,.16),(4.0,.19),(4.82,.19),(4.86,.16),(4.90,.08),(4.95,.03),(5.02,.02),(5.08,.06),(5.10,.16),(5.10,.81)]
P=[]
for (r0,d0),(r1,d1) in zip(prof,prof[1:]):
    n=26 if r0==4.0 else max(1,int(math.hypot(r1-r0,d1-d0)/.05));P+=[(r0+(r1-r0)*i/n,d0+(d1-d0)*i/n) for i in range(n)]
P.append(prof[-1]);v=[];uv=[];f=[];NA=1080
for i in range(NA+1):
    a=TAU*i/NA;s,c=math.sin(a),math.cos(a);gap=max(0,1-abs(((a/TAU*30)%1)-.5)/.012)
    for (r,d) in P:
        w=noise.fractal(Vector((s*r*1.3,c*r*1.3,d*2)),1.,2.,5)*.035+noise.noise(Vector((s*r*7,c*r*7,d*5)))*.008
        if gap>0 and 3.72<r<5.09:w+=.05*gap
        rr=r+(w*.6 if d>.1 and r in(3.7,5.1) else 0);v.append((s*rr,-.62+d+(w if d<.7 else 0),c*rr));uv.append((a/TAU,(r-3.98)/(4.84-3.98)))
m=len(P);f=[(i*m+j,(i+1)*m+j,(i+1)*m+j+1,i*m+j+1) for i in range(NA) for j in range(m-1)]
k=RG=stone('gate stone',moss=.35)
uvn=k.n('UVMap',uv_map='uv');im=k.n('TexImage',extension='CLIP');im.image=bpy.data.images.load(W+'/runes-film.png');im.image.colorspace_settings.name='Non-Color';su=k.n('SeparateXYZ');k.l(uvn.outputs[0],su.inputs[0]);fl=k.n('CombineXYZ');k.l(su.outputs[0],fl.inputs[0]);k.l(k.math('SUBTRACT',1.,su.outputs[1]),fl.inputs[1]);k.l(fl.outputs[0],im.inputs[0]);mask=im.outputs[0]
k.l(k.bump(k.math('SUBTRACT',0.,mask),1.,.05,k.nrm),k.b.inputs['Normal']);k.l(k.mix(k.math('MULTIPLY',mask,.75),k.col,(.012,.009,.007)),k.b.inputs['Base Color'])
o=link(bpy.data.objects.new('ring',mesh('ring',v,f,RG.m,True,uv)),HI);o.location=(0,0,CZ)
NL=96;PL=[(3.70,.81),(3.70,.14),(3.80,.0),(3.90,.05),(3.99,.18),(4.83,.18),(4.92,.05),(5.02,.02),(5.10,.14),(5.10,.81)];v=[];f=[];lu=[];ru=[]
per=[0];[per.append(per[-1]+math.hypot(b[0]-a[0],b[1]-a[1])) for a,b in zip(PL,PL[1:])]
for i in range(NL+1):
    a=TAU*i/NL;v+=[(math.sin(a)*r,-.62+d,math.cos(a)*r) for r,d in PL]
q=len(PL);me=bpy.data.meshes.new('ring low');f=[(i*q+j,(i+1)*q+j,(i+1)*q+j+1,i*q+j+1) for i in range(NL) for j in range(q-1)];me.from_pydata(v,[],f);me.update();me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
bk=me.uv_layers.new(name='bake');rn=me.uv_layers.new(name='rune')
for p in me.polygons:
    arc=(p.index//(q-1))//12
    for li in p.loop_indices:
        vi=me.loops[li].vertex_index;i,j=divmod(vi,q);bk.data[li].uv=((i-arc*12)/NL*TAU*4.4*.1+(arc%2)*4,per[j]*.1+(arc//2)*1);rn.data[li].uv=(i/NL,1-(PL[j][0]-3.98)/.86)
ringlow=link(bpy.data.objects.new('ring low',me),LO);ringlow.location=(0,0,CZ);me.materials.append(ST.m)
# crown, same stones and the same gaps. Centred on the ring so both faces are framed.
for i in range(46):
    a=TAU*(i+.5)/46
    if i in(7,8,19,33,38):continue
    h=.42+R.random()*.34;r=5.08+h/2;w_,d_,y_=.62+R.random()*.1,1.35+R.random()*.35,.12+R.random()*.1;t_=R.uniform(-.04,.04)
    z=CZ+math.cos(a)*r
    if z<-.35:continue
    block('crown',w_,d_,h,(math.sin(a)*r,y_,z),(0,a+t_,0),amt=.09,seed=i,cuts=1)
KS=stone('keystone',((.03,.028,.026),(.10,.092,.08),(.2,.18,.15)),.1);q=[(0,1.55),(.78,.25),(0,-1.45),(-.78,.25)]
for face in (0,1):
    for col in (HI,LO):
        v=[]
        for y,sc in ((-.98,.72),(-.86,1.),(.2,1.)):v+=[(x*sc,y,z*sc) for x,z in q]
        f=[(0,1,2,3)]+[(a*4+i,a*4+(i+1)%4,a*4+4+(i+1)%4,a*4+4+i) for a in (0,1) for i in range(4)]
        o=link(bpy.data.objects.new('keystone',mesh('ks',v,f,KS.m,False)),col);o.location=(0,.38*face,CZ+4.75);o.rotation_euler=(0,0,math.pi*face)
for i in range(7):
    w=6.4+i*.55
    for j in range(5):block('step',w/5-.03,.62,.34,(-w/2+w/5*(j+.5)+R.uniform(-.02,.02),-1.15-i*.52,.78-i*.2+R.uniform(-.015,.015)),(R.uniform(-.012,.012),R.uniform(-.012,.012),R.uniform(-.012,.012)),amt=.045,seed=i*9+j,bev=.06)
block('threshold',7.2,2.6,.7,(0,.2,.6),amt=.05,cuts=3)
for j in range(5):block('back step',7.6/5-.03,.7,.5,(-3.8+7.6/5*(j+.5),1.75,.3),amt=.045,seed=80+j,bev=.06)
def boulder(x,y,z,s,seed):
    sc=(s,s*R.uniform(.7,1.),s*R.uniform(.55,.9));rt=(R.uniform(-.3,.3),R.uniform(-.3,.3),R.random()*6)
    for hi in (1,0):
        b=bmesh.new();bmesh.ops.create_icosphere(b,subdivisions=5 if hi else 2,radius=1);m=bpy.data.meshes.new('b');b.to_mesh(m);b.free();m.polygons.foreach_set('use_smooth',[True]*len(m.polygons));m.materials.append(ST.m)
        for vv in m.vertices:
            p=Vector(vv.co);qq=p*1.1+Vector((seed*5.1,seed,0));vv.co=p*(1+.34*noise.fractal(qq,1.,2.,5)+(.05*noise.noise(qq*2.8) if hi else 0))
        m.update();o=link(bpy.data.objects.new('boulder',m),HI if hi else LO);o.location=(x,y,z);o.scale=sc;o.rotation_euler=rt
for i in range(34):
    s=R.choice([-1,1]);x=s*(3.5+R.random()*2.4);y=-4.4+R.random()*5.6
    boulder(x,y,-.05+R.random()*.35,.28+R.random()*.62,i)
for s in(-1,1):
    pr=[(.0,.55),(.55,.55),(.62,.8),(.95,1.02),(1.0,1.2),(.86,1.2),(.74,1.06),(0,1.0)]
    for col,n in ((HI,64),(LO,18)):
        v=[];wob=lambda a:1+.03*math.sin(a*9)*(col is HI)
        for i in range(n+1):
            a=TAU*i/n;v+=[(math.cos(a)*r*wob(a),math.sin(a)*r*wob(a),z) for r,z in pr]
        f=[(i*8+j,(i+1)*8+j,(i+1)*8+j+1,i*8+j+1) for i in range(n) for j in range(7)]
        o=link(bpy.data.objects.new('brazier',mesh('br',v,f,STD.m)),col);o.location=(s*5.6,-3.1,.1)
    block('plinth',1.35,1.35,.9,(s*5.6,-3.1,.28),amt=.05,mat=STD.m,cuts=0)
# ---- join the low parts, drop faces nobody can see, unwrap
VL=bpy.context.view_layer
def only(objs,act):
    bpy.ops.object.select_all(action='DESELECT');[o.select_set(True) for o in objs];VL.objects.active=act
lows=[o for o in LO.objects if o is not ringlow]
for o in lows:
    for n in ('uv','bake','rune'):
        l=o.data.uv_layers.get(n)
        if n=='uv' and l:o.data.uv_layers.remove(l)
        elif n!='uv' and not l:o.data.uv_layers.new(name=n)
    for d in o.data.uv_layers['rune'].data:d.uv=(.0,-4)
only(lows,lows[0]);bpy.ops.object.transform_apply(location=True,rotation=True,scale=True);bpy.ops.object.join();rest=VL.objects.active
only([ringlow],ringlow);bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
for o in (rest,ringlow):
    b=bmesh.new();b.from_mesh(o.data);bad=[]
    for fc in b.faces:
        c=fc.calc_center_median();r=math.hypot(c.x,c.z-CZ)
        inside=3.78<r<5.04 and -.4<c.y<.8
        if max(v.co.z for v in fc.verts)<-.02 or (o is rest and inside) or (o is rest and fc.normal.z<-.85 and c.z<1.0):bad.append(fc)
    bmesh.ops.delete(b,geom=bad,context='FACES');b.to_mesh(o.data);b.free()
rest.data.uv_layers.active=rest.data.uv_layers['bake'];only([rest],rest);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=1.1,island_margin=.0);bpy.ops.object.mode_set(mode='OBJECT')
ringlow.data.uv_layers.active=ringlow.data.uv_layers['bake']
only([rest,ringlow],rest);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.average_islands_scale();bpy.ops.object.mode_set(mode='OBJECT')
# the carved ring gets more pixels than the rubble
for d in ringlow.data.uv_layers['bake'].data:d.uv=d.uv*1.6
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.pack_islands(margin=.0025,rotate=True);bpy.ops.object.mode_set(mode='OBJECT')
print('tris',sum(len(p.vertices)-2 for o in (rest,ringlow) for p in o.data.polygons),'high',sum(len(o.data.polygons) for o in HI.objects),flush=True)
# ---- bake
only([ringlow,rest],rest);bpy.ops.object.join();low=rest;low.name='gate'
bm=bpy.data.materials.new('bake target');bm.use_nodes=True;low.data.materials.clear();low.data.materials.append(bm)
for p in low.data.polygons:p.material_index=0
tn=bm.node_tree.nodes.new('ShaderNodeTexImage');bm.node_tree.nodes.active=tn
w=bpy.data.worlds.new('w');S.world=w;w.light_settings.distance=1.6
only(list(HI.objects)+[low],low)
def bake(kind,name,samples,size=SIZE,**k):
    t=time.time();im=bpy.data.images.new(name,size,size,float_buffer=False);im.colorspace_settings.name='sRGB' if kind=='DIFFUSE' else 'Non-Color';tn.image=im;S.cycles.samples=samples
    bpy.ops.object.bake(type=kind,use_selected_to_active=True,cage_extrusion=.09,max_ray_distance=.22,margin=8,use_clear=True,**k);im.filepath_raw=f'{W}/{name}.png';im.file_format='PNG';im.save();print(name,round(time.time()-t),'s',flush=True)
bake('DIFFUSE','bake-color',4,pass_filter={'COLOR'});bake('NORMAL','bake-normal',4);bake('AO','bake-ao',AOS,SIZE//2)
bpy.ops.object.select_all(action='DESELECT')
for o in list(HI.objects):bpy.data.objects.remove(o)
bpy.ops.wm.save_as_mainfile(filepath=W+'/gate-low.blend')
