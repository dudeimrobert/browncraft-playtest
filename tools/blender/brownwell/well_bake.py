# The Brownwell and the Keeper's footing stone (J-030). Same stone as the Pootal gate, baked onto a game mesh.
# Second version, 2026-12-25. Rob asked for it wider, set into the ground and properly deep.
# Built in gate units (1 = 0.56 m) so the stone grain matches. South, toward the camera, is -Y.
import os,sys,time;exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'stone.py')).read())
import bmesh
W=os.environ.get('WELL_WORK','/home/claude/work');SIZE=int(os.environ.get('WELL_SIZE','2048'));AOS=int(os.environ.get('AOS','48'));U=1/.56
S.render.engine='CYCLES';S.cycles.device='CPU';S.cycles.use_denoising=False
HI=bpy.data.collections.new('high');LO=bpy.data.collections.new('low');VL=bpy.context.view_layer
_link=link
def link(o,c=None):
    _link(o,c)
    return tag(o) if c is LO else o
for c in (HI,LO):C.children.link(c)
ST=stone('stone',moss=.5,crack=.55);KST=stone('keeper stone',moss=.4,crack=.0);CO=stone('coping',((.060,.053,.044),(.20,.175,.14),(.33,.285,.225)),.28,crack=.32)
def plain(name,stops,scale,rough=.8,stretch=(1,1,1),bump=.4):
    k=N(name);p=k.n('NewGeometry').outputs['Position'];m=k.n('VectorMath',operation='MULTIPLY');k.l(p,m.inputs[0]);m.inputs[1].default_value=stretch;a=k.noise(scale,7,.65,m.outputs[0])
    k.l(k.ramp(a,stops),k.b.inputs['Base Color']);k.l(k.bump(a,bump,.04),k.b.inputs['Normal']);k.b.inputs['Roughness'].default_value=rough;return k.m
IRON=plain('iron',[(.3,(.030,.026,.024)),(.52,(.085,.066,.052)),(.72,(.20,.092,.040))],6)
WORN=plain('worn iron',[(.3,(.24,.20,.15)),(.7,(.42,.35,.25))],8)
SMOOTH=plain('polished',[(.3,(.235,.203,.158)),(.7,(.335,.292,.228))],1.6,.3,bump=.03)
WOOD=plain('wood',[(.3,(.050,.028,.014)),(.5,(.15,.085,.042)),(.7,(.25,.155,.082))],5,stretch=(1,1,1),bump=.8)
PALE=plain('cut',[(.3,(.010,.008,.007)),(.7,(.026,.020,.016))],4)
DARK=plain('shaft',[(.3,(.004,.004,.0035)),(.7,(.012,.011,.009))],3)
SPOON=plain('spoon',[(.3,(.22,.20,.17)),(.7,(.44,.41,.36))],7)
PART=[0]
def tag(o):
    a=o.data.attributes.new('part','INT','FACE');a.data.foreach_set('value',[PART[0]]*len(o.data.polygons));return o
def rough(m,amt,f,seed):
    for v in m.vertices:v.co+=v.normal*(noise.fractal(v.co*f+Vector((seed*7.3,seed*3.1,seed)),1.,2.1,4)*amt)
    m.update()
def put(b,name,mat,col,amt=0,seed=0,smooth=True):
    bmesh.ops.triangulate(b,faces=[f for f in b.faces if len(f.verts)>4]);b.normal_update();m=bpy.data.meshes.new(name);b.to_mesh(m);b.free();m.polygons.foreach_set('use_smooth',[smooth]*len(m.polygons));m.materials.append(mat)
    if amt:rough(m,amt,1.7,seed)
    return link(bpy.data.objects.new(name,m),col)
def box(b,sx,sy,sz,bev,hi,cuts,lim):
    bmesh.ops.create_cube(b,size=1);bmesh.ops.scale(b,vec=(sx,sy,sz),verts=b.verts)
    bmesh.ops.bevel(b,geom=b.edges[:],offset=bev*(1 if hi else 1.35),segments=2 if hi else 1,affect='EDGES')
    if cuts:bmesh.ops.subdivide_edges(b,edges=[e for e in b.edges if e.calc_length()>lim],cuts=cuts,use_grid_fill=True)
def wedge(name,r0,r1,a0,a1,z0,z1,mat,seed,bev=.05,amt=.04,tilt=0,cuts=1):
    """one ring stone. A box bent around the well, high and low."""
    out=[];rm=(r0+r1)/2;am=(a0+a1)/2;sx=(a1-a0)*rm-.045
    for hi in (1,0):
        b=bmesh.new();box(b,sx,r1-r0-.04,z1-z0,bev,hi,7 if hi else cuts,.2 if hi else .55)
        for v in b.verts:
            a=am-v.co.x/rm;r=rm+v.co.y;v.co=Vector((math.cos(a)*r,math.sin(a)*r,(z0+z1)/2+v.co.z+tilt*v.co.y))
        out.append(put(b,name,mat,HI if hi else LO,amt,seed))
    return out
def block(name,sx,sy,sz,loc,rot=(0,0,0),mat=None,bev=.05,sub=4,amt=.04,seed=0,cuts=0):
    out=[]
    for hi in (1,0):
        b=bmesh.new();box(b,sx,sy,sz,min(bev,min(sx,sy,sz)*.3),hi,sub if hi else cuts,.2 if hi else .5);o=put(b,name,mat or ST.m,HI if hi else LO,amt if hi else amt*.6,seed);o.location=loc;o.rotation_euler=rot;out.append(o)
    return out
def carve(o,cutter,mat=None):
    if mat:o.data.materials.append(mat);cutter.data.materials.clear();cutter.data.materials.append(mat)
    m=o.modifiers.new('cut','BOOLEAN');m.operation='DIFFERENCE';m.object=cutter;m.solver='EXACT';m.material_mode='TRANSFER';VL.objects.active=o
    with bpy.context.temp_override(object=o,active_object=o):bpy.ops.object.modifier_apply(modifier='cut')
def cutbox(sx,sy,sz,loc,rot,bev=.03,seg=3):
    b=bmesh.new();bmesh.ops.create_cube(b,size=1);bmesh.ops.scale(b,vec=(sx,sy,sz),verts=b.verts);bmesh.ops.bevel(b,geom=[e for e in b.edges if abs((e.verts[0].co-e.verts[1].co).z)>sz*.9],offset=bev,segments=seg,affect='EDGES')
    o=put(b,'cutter',PALE,C,smooth=False);o.location=loc;o.rotation_euler=rot;VL.update();return o
# ---- three kinds of work. First the old stone.
Z=lambda m:m*U
NO=26;OPEN,RIM=2.70,3.38
for i in range(NO):   # apron, nearly flush with the dirt, with a broken outer edge
    a=TAU*i/NO;h=.10+R.uniform(-.025,.02);out=4.42+R.uniform(-.26,.16);wedge('apron',Z(3.30),Z(out),a,a+TAU/NO,Z(-.40),Z(h),ST.m,i,bev=.06,amt=.06,tilt=R.uniform(-.055,-.015))
for i in range(13):   # strays, half buried, so the edge does not read as a clean circle
    a=TAU*(i+R.uniform(.1,.9))/13;q=R.uniform(4.62,5.05);s_=R.uniform(.28,.52);block('stray',Z(s_),Z(s_*R.uniform(.6,.9)),Z(.30),(math.cos(a)*Z(q),math.sin(a)*Z(q),Z(-.10+R.uniform(-.02,.03))),(R.uniform(-.12,.12),R.uniform(-.12,.12),a+R.uniform(-.5,.5)),bev=.09,amt=.07,seed=200+i)
for i in range(22):
    a=TAU*(i+.37)/22;wedge('wall',Z(2.76),Z(3.27),a,a+TAU/22,Z(-.10),Z(.45),ST.m,40+i,amt=.035,cuts=0)
RC=2.99;LEN,WID,DEEP=.52,.20,.11
for i in range(20):
    a=TAU*(i-.5)/20;pair=wedge('coping',Z(2.60),Z(RIM),a,a+TAU/20,Z(.44),Z(.625+(0 if i%5==0 else R.uniform(-.008,.008))),CO.m,70+i,bev=.045,amt=.022 if i%5 else .012)
    am=TAU*i/20;at=(math.cos(am)*Z(RC),math.sin(am)*Z(RC))
    if i in (0,5,10):   # east, north, west take a Fragment each
        for o,seg in zip(pair,(4,1)):carve(o,cutbox(Z(LEN),Z(WID),Z(DEEP)*2,(*at,Z(.625)),(0,0,am),Z(.03),seg),PALE)
    if i==15:          # south is worn smooth and says nothing. It sits just below the stone around it.
        carve(pair[0],cutbox(Z(LEN),Z(WID),Z(.026),(*at,Z(.632)),(0,0,am),Z(.03),5),SMOOTH)
    if i==17:          # the chip the witness mentions
        for hi,o in zip((1,0),pair):
            b=bmesh.new();bmesh.ops.create_icosphere(b,subdivisions=4 if hi else 2,radius=Z(.17))
            for v in b.verts:v.co*=1+.25*noise.noise(v.co*2.4+Vector((3,1,7)))
            c=put(b,'chip',CO.m,C,smooth=False);c.location=(math.cos(am+.05)*Z(3.40),math.sin(am+.05)*Z(3.40),Z(.66));VL.update();carve(o,c,CO.m)
# The shaft. Real courses of stone on the high side, one plain cylinder on the low side.
PART[0]=1;GZ=-2.50;BOT=-8.6
SH=stone('shaft stone',((.040,.036,.030),(.135,.118,.094),(.235,.205,.162)),.75,crack=.25);k=SH
zz=k.n('SeparateXYZ');k.l(k.n('NewGeometry').outputs['Position'],zz.inputs[0]);fade=k.mr(zz.outputs[2],Z(-3.4),Z(-.6),.93,0)
old=k.b.inputs['Base Color'].links[0].from_socket;k.l(k.mix(fade,old,(.0025,.0025,.002)),k.b.inputs['Base Color'])
rows=9;ch=(.43+3.35)/rows
for j in range(rows):
    z1=.43-ch*j;n=19;off=R.random()
    for i in range(n):
        a=TAU*(i+off)/n;b_=TAU/n;ins=R.uniform(-.018,.022)
        am=a+b_/2;rm=Z(OPEN+.2);b=bmesh.new();box(b,b_*rm-.035,Z(.40),Z(ch)-.03,.06,1,6,.2)
        for v in b.verts:
            aa=am-v.co.x/rm;q=rm+v.co.y+Z(ins);v.co=Vector((math.cos(aa)*q,math.sin(aa)*q,Z(z1-ch/2)+v.co.z))
        put(b,'course',SH.m,HI,.045,300+j*20+i)
def pipe(name,r,zs,n,mat,col):
    v=[(math.cos(TAU*i/n)*Z(r),math.sin(TAU*i/n)*Z(r),Z(z)) for z in zs for i in range(n)]
    return link(bpy.data.objects.new(name,mesh(name,v,[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(len(zs)-1) for i in range(n)],mat)),col)
pipe('backing',OPEN+.12,(.42,-3.3),64,DARK,HI)
pipe('shaft low',OPEN,(.44,-.6,-1.7,-3.0),48,DARK,LO)
for col,n in ((HI,64),(LO,32)):
    pipe('deep',OPEN,(-3.0,BOT),n,DARK,col);b=bmesh.new();bmesh.ops.create_circle(b,cap_ends=True,cap_tris=True,segments=n,radius=Z(OPEN));put(b,'deep floor',DARK,col).location.z=Z(BOT)
PART[0]=0
for col,n in ((HI,64),(LO,26)):   # dark packing under the apron joints
    v=[(math.cos(TAU*i/n)*Z(r),math.sin(TAU*i/n)*Z(r),Z(-.02)) for i in range(n) for r in (3.1,4.12)];link(bpy.data.objects.new('packing',mesh('packing',v,[(i*2,i*2+1,((i+1)%n)*2+1,((i+1)%n)*2) for i in range(n)],DARK,False)),col)
# ---- then the Concordance iron. Straight, square and evenly riveted.
PART[0]=1;GR=2.60
for col,n,m in ((HI,96,10),(LO,40,4)):
    v=[];f=[]
    pr=[(GR-.16,GZ-.07),(GR-.16,GZ+.05),(GR+.09,GZ+.05),(GR+.09,GZ-.07)]
    for i in range(n):
        a=TAU*i/n;v+=[(math.cos(a)*Z(r),math.sin(a)*Z(r),Z(z)) for r,z in pr]
    f=[(i*4+j,((i+1)%n)*4+j,((i+1)%n)*4+j+1,i*4+j+1) for i in range(n) for j in range(3)]
    link(bpy.data.objects.new('hoop',mesh('hoop',v,f,IRON,False)),col)
for k in range(-7,8):
    x=k*.325;l=2*math.sqrt((GR-.10)**2-x*x)-.06;block('bar',Z(.095),Z(l),Z(.08),(Z(x),0,Z(GZ-.01)),mat=IRON,bev=.012,sub=0,amt=0)
block('plate',Z(4.72),Z(.86),Z(.06),(0,0,Z(GZ+.06)),mat=IRON,bev=.014,sub=2,amt=.004)
PT=GZ+.09
for k in range(-8,9):
    if abs(k)<2:continue
    for col,s in ((HI,3),(LO,1)):
        b=bmesh.new();bmesh.ops.create_icosphere(b,subdivisions=s,radius=Z(.055));bmesh.ops.delete(b,geom=[v for v in b.verts if v.co.z<-Z(.025)],context='VERTS');o=put(b,'rivet',IRON,col);o.location=(Z(k*.275),0,Z(PT));o.scale.z=.7
def tube(pts,r,name,mat,closed,cols=((HI,12),)):
    for col,n in cols:
        v=[];M=len(pts)
        for i,p in enumerate(pts):
            p=Vector(p);d=(Vector(pts[(i+1)%M])-Vector(pts[i-1])) if closed else Vector(pts[-1])-Vector(pts[0]);d.normalize();sd=d.cross(Vector((0,0,1)));v+=[p+sd*math.cos(TAU*j/n)*r+Vector((0,0,1))*math.sin(TAU*j/n)*r*.55 for j in range(n)]
        link(bpy.data.objects.new(name,mesh(name,v,[(i*n+j,((i+1)%M)*n+j,((i+1)%M)*n+(j+1)%n,i*n+(j+1)%n) for i in range(M if closed else M-1) for j in range(n)],mat)),col)
# The away mark, raised on the plate. Its line leaves the ring, toward the Pootal.
MR=.185;cy=-.10
tube([(Z(math.cos(TAU*i/64)*MR),Z(cy+math.sin(TAU*i/64)*MR),Z(PT)) for i in range(64)],Z(.028),'away ring',WORN,True)
tube([(0,Z(cy+MR),Z(PT)),(0,Z(cy+MR+.22),Z(PT))],Z(.028),'away line',WORN,False)
# Iron rungs down the wall that faces the camera. One was painted, as in The Return Address.
ra=1.08;cs,sn=math.cos(ra),math.sin(ra)
for j in range(7):
    z=.16-j*.40;m_=WORN if j==5 else IRON
    for x in (-.24,.24):block('rung arm',Z(.05),Z(.20),Z(.05),(cs*Z(2.62)-sn*Z(x),sn*Z(2.62)+cs*Z(x),Z(z)),(0,0,ra-HALF),m_,.012,0,0)
    block('rung',Z(.53),Z(.055),Z(.055),(cs*Z(2.53),sn*Z(2.53),Z(z)),(0,0,ra-HALF),m_,.014,3,.006,j)
PART[0]=0
# ---- last the camp's repairs. A loose plank and old spoons for shims.
pa=-.62;pr=3.92
for hi,o in zip((1,0),block('plank',Z(1.55),Z(.27),Z(.06),(math.cos(pa)*Z(pr),math.sin(pa)*Z(pr),Z(.135)),(.02,-.035,pa+1.43),WOOD,.012,6,.012,5,1)):pass
for k in (-.66,.66):
    for col,s in ((HI,3),(LO,1)):
        b=bmesh.new();bmesh.ops.create_icosphere(b,subdivisions=s,radius=Z(.016));o=put(b,'nail',IRON,col);q=pa+1.43;o.location=(math.cos(pa)*Z(pr)+math.cos(q)*Z(k),math.sin(pa)*Z(pr)+math.sin(q)*Z(k),Z(.166)+Z(k)*.035)
for n,(a,r) in enumerate([(-1.208,4.05),(-2.175,3.98),(.242,4.02)]):
    for col,sg in ((HI,24),(LO,8)):
        b=bmesh.new();bmesh.ops.create_uvsphere(b,u_segments=sg,v_segments=sg//2,radius=1);o=put(b,'spoon',SPOON,col);o.scale=(Z(.075),Z(.045),Z(.018));o.location=(math.cos(a)*Z(r+.17),math.sin(a)*Z(r+.17),Z(.10));o.rotation_euler=(.25,.35,a)
    block('spoon stem',Z(.26),Z(.022),Z(.014),(math.cos(a)*Z(r),math.sin(a)*Z(r),Z(.125)),(0,.08,a),SPOON,.004,0,0)
# ---- The Keeper's footing stone, built off to one side and split out on export.
PART[0]=2;KX=16.;kw,kd,kh=.92,.50,.62;front=-Z(kd/2)
ks=block('keeper',Z(kw),Z(kd),Z(kh),(KX,0,Z(kh/2-.10)),mat=KST.m,bev=.07,sub=9,amt=.045,seed=131,cuts=1)
VL.update();mz=Z(.27);mr=Z(.125);gw=Z(.0125)
def groove(pts,closed,r):
    v=[];n=10;M=len(pts)
    for i,p in enumerate(pts):
        p=Vector(p);d=(Vector(pts[(i+1)%M])-Vector(pts[i-1])) if closed else Vector(pts[-1])-Vector(pts[0]);d.normalize();sd=d.cross(Vector((0,1,0)));v+=[p+sd*math.cos(TAU*j/n)*r*(1+.22*noise.noise(p*3))+Vector((0,1,0))*math.sin(TAU*j/n)*r*1.9 for j in range(n)]
    f=[(i*n+j,((i+1)%M)*n+j,((i+1)%M)*n+(j+1)%n,i*n+(j+1)%n) for i in range(M if closed else M-1) for j in range(n)]
    if not closed:f+=[tuple(range(n)),tuple(reversed(range((M-1)*n,M*n)))]
    m=mesh('groove',v,f,PALE,False);b=bmesh.new();b.from_mesh(m);bmesh.ops.recalc_face_normals(b,faces=b.faces);b.to_mesh(m);b.free();return link(bpy.data.objects.new('groove',m))
# find how far the roughened face sits at each point, so the cut has an even depth
dg=bpy.context.evaluated_depsgraph_get()
def face(x,z):
    ok,loc,_,_=ks[0].ray_cast(ks[0].matrix_world.inverted()@Vector((x,-3,z)),Vector((0,1,0)));return (ks[0].matrix_world@loc).y if ok else front
wob=lambda a:1+.028*math.sin(a*2+1)+.018*math.sin(a*5)
ring=[(KX+math.cos(a)*mr*wob(a),0,mz+math.sin(a)*mr*wob(a)) for a in (TAU*i/90 for i in range(90))];ring=[(x,face(x,z)+.004,z) for x,_,z in ring]
line=[(KX+.012*math.sin(t*4),0,mz+mr*(1-2*t)*1.0) for t in (i/24 for i in range(25))];line=[(x,face(x,z)+.004,z) for x,_,z in line]
g1,g2=groove(ring,True,gw),groove(line,False,gw);VL.update();CUT=stone('old cut',((.018,.016,.013),(.055,.048,.038),(.10,.088,.07)),.7).m
carve(ks[0],g1,CUT);carve(ks[0],g2,CUT)
for o in [o for o in C.objects]:bpy.data.objects.remove(o)
# ---- join the low parts, drop what nobody can see, unwrap
def only(objs,act):
    bpy.ops.object.select_all(action='DESELECT');[o.select_set(True) for o in objs];VL.objects.active=act
lows=list(LO.objects);only(lows,lows[0]);bpy.ops.object.transform_apply(location=True,rotation=True,scale=True);bpy.ops.object.join();low=VL.objects.active;low.name='brownwell'
b=bmesh.new();b.from_mesh(low.data);bmesh.ops.triangulate(b,faces=b.faces);bad=[]
for f in b.faces:
    c=f.calc_center_median();r=math.hypot(c.x,c.y);well=c.x<11;pt=b.faces.layers.int['part'];nr=(f.normal.x*c.x+f.normal.y*c.y)/max(r,.01)
    if f[pt]==1:hide=f.normal.z<-.8
    else:hide=f.normal.z<-.8 or max(v.co.z for v in f.verts)<Z(-.16) or (well and nr<-.6 and Z(3.26)<r<Z(3.4) and c.z<Z(.2)) or (well and nr<-.6 and Z(2.7)<r<Z(2.8) and c.z<Z(.45))
    if hide:bad.append(f)
bmesh.ops.delete(b,geom=bad,context='FACES');b.to_mesh(low.data);b.free()
for l in list(low.data.uv_layers):low.data.uv_layers.remove(l)
low.data.uv_layers.new(name='bake')
for a in list(low.data.attributes):
    if a.name.startswith('sharp') :low.data.attributes.remove(a)
low.data.polygons.foreach_set('use_smooth',[True]*len(low.data.polygons))
only([low],low);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=1.1,island_margin=.0);bpy.ops.object.mode_set(mode='OBJECT')
only([low],low);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.average_islands_scale();bpy.ops.object.mode_set(mode='OBJECT')
# coping, iron and the carved face get more pixels than the outer step. Scaled one UV island at a time.
b=bmesh.new();b.from_mesh(low.data);L=b.loops.layers.uv['bake'];seen=set();b.faces.ensure_lookup_table()
def weight(f):
    c=f.calc_center_median();r=math.hypot(c.x,c.y)
    if c.x>11:return 2.4 if f.normal.y<-.6 else .6
    if c.z<Z(-2.95) or f.normal.z>.99 and Z(3.1)<r and c.z<Z(-.01):return .05
    if f[b.faces.layers.int['part']]==1:return 1.25 if c.z<Z(GZ+.2) and r<Z(1.2) else .8
    if Z(2.55)<r<Z(3.45) and c.z>Z(.5):return 1.35
    return .75 if f.normal.z<.4 else .95
for f0 in b.faces:
    if f0.index in seen:continue
    isl=[f0];seen.add(f0.index)
    for f in isl:
        for l in f.loops:
            for m in l.edge.link_loops:
                g=m.face
                if g.index in seen:continue
                a={(round(x[L].uv.x,5),round(x[L].uv.y,5)) for x in (l,l.link_loop_next)};c={(round(x[L].uv.x,5),round(x[L].uv.y,5)) for x in (m,m.link_loop_next)}
                if a==c:seen.add(g.index);isl.append(g)
    k=sum(weight(f)*f.calc_area() for f in isl)/max(1e-9,sum(f.calc_area() for f in isl))
    for f in isl:
        for l in f.loops:l[L].uv=l[L].uv*k
b.to_mesh(low.data);b.free()
only([low],low);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.pack_islands(margin=.0022,rotate=True);bpy.ops.object.mode_set(mode='OBJECT')
print('tris',sum(len(p.vertices)-2 for p in low.data.polygons),'high',sum(len(o.data.polygons) for o in HI.objects),flush=True)
# ---- bake
bm=bpy.data.materials.new('bake target');bm.use_nodes=True;low.data.materials.clear();low.data.materials.append(bm)
low.data.polygons.foreach_set('material_index',[0]*len(low.data.polygons))
tn=bm.node_tree.nodes.new('ShaderNodeTexImage');bm.node_tree.nodes.active=tn
w=bpy.data.worlds.new('w');S.world=w;w.light_settings.distance=1.3
only(list(HI.objects)+[low],low)
def bake(kind,name,samples,size=SIZE,**k):
    t=time.time();im=bpy.data.images.new(name,size,size,float_buffer=False);im.colorspace_settings.name='sRGB' if kind=='DIFFUSE' else 'Non-Color';tn.image=im;S.cycles.samples=samples
    bpy.ops.object.bake(type=kind,use_selected_to_active=True,cage_extrusion=.07,max_ray_distance=.17,margin=8,use_clear=True,**k);im.filepath_raw=f'{W}/{name}.png';im.file_format='PNG';im.save();print(name,round(time.time()-t),'s',flush=True)
bake('DIFFUSE','well-color',4,pass_filter={'COLOR'});bake('NORMAL','well-normal',4);bake('AO','well-ao',AOS,SIZE//2)
bpy.ops.object.select_all(action='DESELECT')
for o in list(HI.objects):bpy.data.objects.remove(o)
for m in list(bpy.data.materials):
    if m is not bm:bpy.data.materials.remove(m)
bpy.ops.outliner.orphans_purge(do_recursive=True)
bpy.ops.wm.save_as_mainfile(filepath=W+'/brownwell-low.blend')
