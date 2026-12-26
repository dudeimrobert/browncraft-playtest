# The Pootal gate's own node helper and stone, copied from tools/blender/pootal/gate_bake.py, plus a crack strength.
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
def stone(name,base=((.045,.040,.034),(.16,.14,.115),(.27,.235,.19)),moss=.55,scale=1.,crack=1.):
    k=N(name);p=k.n('NewGeometry');pos=p.outputs['Position'];sep=k.n('SeparateXYZ');k.l(pos,sep.inputs[0]);nz=k.n('SeparateXYZ');k.l(p.outputs['Normal'],nz.inputs[0])
    a=k.noise(1.1*scale,8,.62,pos);b=k.noise(9*scale,8,.7,pos);v=k.n('TexVoronoi',feature='DISTANCE_TO_EDGE');v.inputs['Scale'].default_value=1.7*scale;k.l(pos,v.inputs['Vector']);cr=k.mr(v.outputs[0],0,.035,1-crack,1.)
    col=k.ramp(k.math('ADD',k.math('MULTIPLY',a,.65),k.math('MULTIPLY',b,.35)),[(.32,base[0]),(.5,base[1]),(.7,base[2])]);col=k.mix(k.math('SUBTRACT',1.,cr),col,(.012,.010,.009))
    mm=k.math('MULTIPLY',k.mr(nz.outputs[2],.15,.85),k.mr(k.noise(2.6*scale,6,.7,pos),.42,.58));mm=k.math('MULTIPLY',mm,moss*1.6,clamp=True);g=k.mix(k.noise(30,3,.6,pos),(.020,.032,.008),(.10,.115,.028));col=k.mix(mm,col,g)
    wet=k.mr(sep.outputs[2],1.1,.05);col=k.mix(k.math('MULTIPLY',wet,.55),col,(.012,.011,.009))
    k.l(col,k.b.inputs['Base Color']);k.l(k.math('SUBTRACT',k.mr(b,.3,.7,.62,.92),k.math('MULTIPLY',wet,.45)),k.b.inputs['Roughness'])
    h=k.math('ADD',k.math('MULTIPLY',a,.8),k.math('ADD',k.math('MULTIPLY',b,.35),k.math('ADD',k.math('MULTIPLY',cr,.35),k.math('MULTIPLY',mm,.35))));k.nrm=k.bump(h,.75,.09);k.l(k.nrm,k.b.inputs['Normal']);k.h=h;k.col=col;return k
