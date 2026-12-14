// Approach art only. The authored boardwalk's grades and occupancy live elsewhere.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

function pierWood() {
 const W=48,H=128,p=new Uint8Array(W*H*4);
 const warped=(x,y)=>Math.sin(x*.56+.42*Math.sin(y*.12))*.047+Math.sin(x*1.7+.12*Math.sin(y*.3))*.038;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const d=(Math.imul(x+5,1239743)^Math.imul(y+909,379723))>>>0;
  const knots=Math.max(0,1-Math.hypot((x-35)/8,(y-77)/23));
  const damp=(Math.max(0,1-y/15)+Math.max(0,(y-(H-15))/15))*.12;
  const l=.79+warped(x,y)+(d%59)/730-damp-knots*.22;
  const i=(y*W+x)*4;
  p.set([255*l,249*l,239*l,255],i);
 }
 const tex=new T.DataTexture(p,W,H,T.RGBAFormat);
 tex.colorSpace=T.SRGBColorSpace;
 tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
 tex.anisotropy=2;tex.needsUpdate=true;return tex;
}
export function buildBayouPierArt(coords,deckY){
 const root=new T.Group();root.name='Stillwater · lantern approach';
 const grain=pierWood();
 const mat=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.9,...extra});
 const wood=mat(0x8e6b49,{map:grain}),alt=mat(0x9d794e,{map:grain}),
  trim=mat(0x42362b,{map:grain}),metal=mat(0x463c30,{metalness:.2,roughness:.67}),
  moss=mat(0x4e5335),hot=new T.MeshBasicMaterial({color:0xffc47a});
 const parts=new Map(),q=new T.Quaternion(),e=new T.Euler(),scale=new T.Vector3(1,1,1),matrix=new T.Matrix4();
 const paint=(g,m,p,yaw=0,slope=0)=>{
  e.set(0,yaw,slope,'YXZ');q.setFromEuler(e);
  g.applyMatrix4(matrix.compose(p,q,scale));
  let list=parts.get(m);if(!list)parts.set(m,list=[]);list.push(g);
 };
 const box=(m,w,h,d,p,yaw=0,slope=0)=>paint(new T.BoxGeometry(w,h,d),m,p,yaw,slope);
 const cyl=(m,r1,r2,h,n,p)=>paint(new T.CylinderGeometry(r1,r2,h,n),m,p);
 const off=(p,x,y,z)=>new T.Vector3(p.x+x,p.y+y,p.z+z);
 const centers=[];
 for(let j=1;j<coords.length;j++){
  const a=coords[j-1],b=coords[j],dx=b.x-a.x,dz=b.z-a.z,dy=b.y-a.y;
  const L=Math.hypot(dx,dz),yaw=-Math.atan2(dz,dx),tilt=Math.atan2(dy,L);
  const count=Math.ceil(L/.35),length=Math.hypot(L,dy),sx=Math.sin(yaw),sz=Math.cos(yaw);
  const along=(f,edge=0,lift=0)=>new T.Vector3(a.x+dx*f+sx*edge,a.y+dy*f+lift,a.z+dz*f+sz*edge);
  for(let i=0;i<count;i++){
   const k=(j-1)*11+i,dist=(i+.5)/count,center=along(dist,0,-.074);
   box(k%7<4?wood:alt,length/count-.023,.15,3.34+Math.sin(k*19.1)*.063,center,yaw,tilt);
   // Paired dark pinheads and edge beam sit off the walking center.
   for(const s of [-1,1])paint(new T.PlaneGeometry(.064,.050).rotateX(-Math.PI/2),metal,along(dist,1.33*s,.006),yaw,tilt);
  }
  for(const s of [-1,1]){
   box(trim,length-.01,.20,.174,along(.5,1.48*s,-.121),yaw,tilt);
   for(const f of [.15,.85]){
    const p=along(f,1.41*s),base=-1.12,postTop=p.y+.11,post=postTop-base;
    box(trim,.22,post,.22,new T.Vector3(p.x,base+post*.5,p.z),yaw);
    box(moss,.232,.182,.232,new T.Vector3(p.x,-.34,p.z),yaw);
    box(metal,.25,.068,.25,off(p,0,-.021,0),yaw);
   }
  }
  if(j%2)centers.push({p:along(.19,1.47,.0),yaw});
  centers.push({p:along(.59,-1.47,.0),yaw});
 }
 for(const {p,yaw} of centers){
  box(trim,.127,1.02,.134,off(p,0,.498,0),yaw);
  box(metal,.224,.064,.222,off(p,0,1.012,0),yaw);
  cyl(hot,.075,.092,.173,8,off(p,0,1.111,0));
  for(const a of [-1,1])for(const b of [-1,1])box(metal,.017,.201,.019,off(p,a*.087,1.115,b*.087),yaw);
  cyl(metal,.047,.152,.091,8,off(p,0,1.249,0));
 }
 const end=coords.at(-1);
 box(alt,3.2,.14,3,new T.Vector3(end.x,deckY-.04,end.z));
 for(const z of [-1.16,1.16])box(metal,2.53,.014,.12,new T.Vector3(end.x,deckY+.042,end.z+z));
 for(const [m,list] of parts){
  const merged=mergeGeometries(list);
  for(const g of list)g.dispose();
  if(!merged)throw new Error('Incompatible lantern pier buffers.');
  const o=new T.Mesh(merged,m);o.receiveShadow=m!==hot;root.add(o);
 }
 return root;
}
