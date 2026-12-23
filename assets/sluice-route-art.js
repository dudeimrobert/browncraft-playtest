// Sluice-only swept mud path over the original bank tops. The geometry is
// clipped to bank rectangles and excludes every boardwalk footprint.
// Stock tracks stay visible until the new texture and mesh are ready.
import {fieldFlags} from './field-art-flags.js';
import * as T from 'three';
export const fieldPathEnabled=()=>fieldFlags().get('fieldPathArt')==='1';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const attached=g=>{let p=g;while(p.parent)p=p.parent;return p.isScene;};
const contains=(r,x,z)=>x>=r[0]&&x<=r[1]&&z>=r[2]&&z<=r[3];
const paths=[
 {w:2.55,ps:[[-15,12.72],[-15,5.52],[-12.3,2.64],[-8.06,2.64]]},
 {w:2.40,ps:[[5.08,2.56],[8.75,2.56],[12,1.41],[12,.19]]},
 {w:1.73,ps:[[12,1.46],[14,4.79],[14,7.8],[10.56,10.53],[5.04,10.53]]},
 {w:1.75,ps:[[-8.02,10.53],[-11.4,10.21],[-14.8,10.19],[-15,8]]}
];
function curveSamples({w,ps}){
 const c=new T.CatmullRomCurve3(ps.map(([x,z])=>new T.Vector3(x,0,z)),false,'centripetal');
 const n=Math.ceil(c.getLength()/.17),samples=c.getSpacedPoints(n);
 return samples.slice(1).map((b,i)=>{const a=samples[i];return {x:a.x,z:a.z,dx:b.x-a.x,dz:b.z-a.z,w,t:i/n};});
}
const segments=paths.flatMap(curveSamples);
function field(x,z){
 let opacity=0;
 for(const s of segments){
  const t=clamp(((x-s.x)*s.dx+(z-s.z)*s.dz)/(s.dx*s.dx+s.dz*s.dz),0,1),d=Math.hypot(x-s.x-t*s.dx,z-s.z-t*s.dz);
  const width=s.w*(.95+.095*Math.sin(s.t*17)+.043*Math.sin(s.t*39)),half=width*.5;
  if(d>half*1.36)continue;
  // Blended, slightly ragged edge, broad center. No straight repeating bands.
  const edge=half*(1.14+.085*Math.sin(x*2.6+z*1.5)+.047*Math.sin(z*5.1-x*4.1));
  const strength=.78+.06*Math.sin(x*.87+z*.52)+.035*Math.sin(z*2.1-x*1.3);
  opacity=Math.max(opacity,(1-smooth(half*.46,edge,d))*strength);
 }
 return clamp(opacity,0,.86);
}
function axis(a,b,special){
 const n=Math.ceil((b-a)/.25),xs=Array.from({length:n+1},(_,i)=>a+(b-a)*i/n);
 for(const x of special)if(x>a&&x<b)xs.push(x);
 return [...new Set(xs.map(x=>Math.round(x*1e5)/1e5))].sort((a,b)=>a-b);
}
export function sluicePathGeometry(rects,decks){
 const pos=[],color=[],uv=[];let cells=0,peak=0;
 const dv=(x,z)=>[x,.008,z,field(x,z)];
 function vert(v){pos.push(v[0],v[1],v[2]);color.push(1,1,1,v[3]);uv.push(v[0]/3.1,v[2]/3.1);peak=Math.max(peak,v[3]);}
 for(const [a,b,c,d] of rects){
  const xs=axis(a,b,decks.flatMap(r=>r.slice(0,2))),zs=axis(c,d,decks.flatMap(r=>r.slice(2)));
  for(let j=1;j<zs.length;j++)for(let i=1;i<xs.length;i++){
   const x=xs[i-1],X=xs[i],z=zs[j-1],Z=zs[j];
   if(decks.some(r=>contains(r,(x+X)/2,(z+Z)/2)))continue;
   const A=dv(x,z),B=dv(X,z),C=dv(x,Z),D=dv(X,Z);
   if(Math.max(A[3],B[3],C[3],D[3])<.002)continue;
   for(const v of [A,C,B,B,C,D])vert(v);cells++;
  }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(color,4));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
 return {geo,cells,triangles:cells*2,peak};
}
export function mountSluicePaths(group,stockPaths,rects,decks){
 if(!fieldPathEnabled())return null;
 let active=true,mesh=null,texture=null;
 const ready=new T.TextureLoader().loadAsync(new URL('./models/scenery/field-textures/sluice-worn-path-albedo.png',import.meta.url).href).then(t=>{
  if(!active||!attached(group)){t.dispose();return false;}
  texture=t;t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;
  const {geo,cells,triangles,peak}=sluicePathGeometry(rects,decks);
  const m=new T.MeshStandardMaterial({map:t,roughness:1,metalness:0,vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  mesh=new T.Mesh(geo,m);mesh.name='Feathered Sluice swept mud tracks';mesh.receiveShadow=true;mesh.renderOrder=1;group.add(mesh);
  stockPaths.visible=false;group.userData.sluicePathArt={cells,triangles,peak,rects:rects.length};
  return true;
 }).catch(e=>{console.warn('Keeping original Sluice walking tracks',e);return false;});
 return {ready,dispose(){active=false;if(mesh){mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();}texture?.dispose();}};
}
// Sample the ACTUAL continuous peat skirt geometry, not a distance guess.
// Every new waterline rock has center and corner support sampled; plant bases
// hug the shallow slope rather than suspending over the river.
export function groundSluiceWaterline(group,rects,decks,rockSlots,plantSlots){
 const skirts=group.children.filter(o=>o.isMesh&&o.name.startsWith('Continuous sculpted peat waterline'));
 if(!skirts.length)return null;
 for(const s of skirts)s.updateMatrixWorld(true);
 const ray=new T.Raycaster(),from=new T.Vector3(),down=new T.Vector3(0,-1,0);
 function surface(x,z){
  if(rects.some(r=>contains(r,x,z)))return -.0005;
  from.set(x,2,z);ray.set(from,down);
  const hits=ray.intersectObjects(skirts,false);return hits.length?hits[0].point.y:null;
 }
 const stats={originalRocks:rockSlots.length,originalPlants:plantSlots.length,rocks:0,plants:0,moved:0,omitted:0,lowestBase:1,worstBaseAbove:0,slots:[]};
 function footprint(p,rock){
  const c=Math.cos(p.r||0),s=Math.sin(p.r||0),hx=rock?(p.w||p.s)*.5:Math.min(.43,p.s*.46),hz=rock?(p.d||p.s)*.5:Math.min(.43,p.s*.46);
  return {hx,hz,rx:hx*Math.abs(c)+hz*Math.abs(s),rz:hx*Math.abs(s)+hz*Math.abs(c),c,s};
 }
 function clear(x,z,f){
  return !decks.some(([a,b,c,d])=>x+f.rx>a-.07&&x-f.rx<b+.07&&z+f.rz>c-.07&&z-f.rz<d+.07);
 }
 function support(p,rock){
  const f=footprint(p,rock),nearest=rects.map(r=>({x:clamp(p.x,r[0]+.43,r[1]-.43),z:clamp(p.z,r[2]+.43,r[3]-.43)})).sort((a,b)=>Math.hypot(p.x-a.x,p.z-a.z)-Math.hypot(p.x-b.x,p.z-b.z))[0];
  for(let i=0;i<=12;i++){
   const t=i/12,x=p.x+(nearest.x-p.x)*t,z=p.z+(nearest.z-p.z)*t;
   if(!clear(x,z,f))continue;
   const samples=[[0,0],[-f.hx,-f.hz],[-f.hx,f.hz],[f.hx,-f.hz],[f.hx,f.hz]].map(([a,b])=>surface(x+a*f.c+b*f.s,z-a*f.s+b*f.c));
   if(samples.some(y=>y===null))continue;
   const actual=rock?Math.min(...samples):samples[0];
   // Keep low reeds in the visible, very shallow damp ring. Deep rock
   // foundations may be submerged, but their cap must still emerge.
   if(actual < (rock?Math.max(-.53,-.55-(p.height||p.s*.52)+.18):-.40))continue;
   const base=rock?actual-.03:actual-.018;
   if(t>0)stats.moved++;
   stats.lowestBase=Math.min(stats.lowestBase,base);stats.worstBaseAbove=Math.max(stats.worstBaseAbove,base-actual);
   stats.slots.push({kind:rock?'rock':'plant',x,z,base,support:actual});return {...p,x,z,y:base+(rock?.075:0)};
  }
  stats.omitted++;return null;
 }
 const rocks=rockSlots.map(p=>support(p,true)).filter(Boolean),plants=plantSlots.map(p=>support(p,false)).filter(Boolean);
 stats.rocks=rocks.length;stats.plants=plants.length;group.userData.sluiceGrounding=stats;
 return {rocks,plants};
}
