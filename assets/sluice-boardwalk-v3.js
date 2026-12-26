// Pass 33: material-aware rounded bank shoulders and hand-cut plank assembly.
// Only geometry below the unchanged y=0 walk plane is added. Native floor
// rectangles, collision, puzzle IDs, old support posts and stock fallbacks
// remain untouched.
import {fieldFlags} from './field-art-flags.js';
import * as T from 'three';
export const sluiceBoardwalkV3Enabled=()=>fieldFlags().get('fieldSluiceBoardwalkV3')==='1';
const TAU=Math.PI*2,fract=n=>n-Math.floor(n);
const random=(i,s)=>fract(Math.sin(i*127.1+s*311.7)*43758.5453123);
const noop=()=>{};
export function roundedSluiceBank(rect,phase=0) {
 const [x0,x1,z0,z1]=rect,dx=x1-x0,dz=z1-z0,perimeter=2*(dx+dz);
 const corners=[[x0,z0,-Math.PI,-Math.PI/2],[x1,z0,-Math.PI/2,0],[x1,z1,0,Math.PI/2],[x0,z1,Math.PI/2,Math.PI]];
 const pts=[];let travelled=0;
 for(let i=0;i<4;i++){
  const [x,z,a,b]=corners[i],next=corners[(i+1)%4],length=Math.hypot(next[0]-x,next[1]-z);
  // Top ring repeats the exact rectangle corner but every lower ring traces
  // a true quarter arc outside the native bank; no original floor cut away.
  for(let j=0;j<=6;j++){const angle=a+(b-a)*j/6;pts.push([x,z,Math.cos(angle),Math.sin(angle),travelled,travelled+(i+j/6)*1.08]);}
  const n=Math.ceil(length/.38);
  for(let j=1;j<n;j++){const t=j/n;pts.push([x+(next[0]-x)*t,z+(next[1]-z)*t,Math.cos(b),Math.sin(b),travelled+length*t,travelled+length*t+(i+1)*1.08]);}
  travelled+=length;
 }
 pts.push([...pts[0].slice(0,4),travelled,travelled+4*1.08]);
 const spread=[0,.15,.42,.49,.76,.95,1.04,1.40,1.66],height=[-.004,-.05,-.076,-.18,-.216,-.365,-.49,-.68,-.94];
 const shade=[1.04,.95,.84,.76,.96,.77,.86,.73,.69],verts=[],uv=[],colors=[],indices=[];
 const n=pts.length;
 for(let k=0;k<spread.length;k++)for(let i=0;i<n;i++){
  const [x,z,nx,nz,s,suv]=pts[i],t=s/perimeter,a=t*TAU;
  const wave=1+.145*Math.sin(a*7+phase)+.065*Math.sin(a*17-phase)+.035*Math.sin(a*26+phase);
  const wriggle=k===0?0:.015*Math.sin(a*13+phase)*Math.sin(k*.62);
  verts.push(x+nx*spread[k]*wave,height[k]+wriggle,z+nz*spread[k]*wave);
  // Microterraced top lips and wet lower cuts in the existing paper atlas;
  // relative UV across each terrace is repeated over several metres.
  uv.push(suv/(perimeter+4*1.08)*Math.round((perimeter+4*1.08)/3.2),k/(spread.length-1)*.84);
  const f=shade[k]*(1+.029*Math.sin(a*12+phase));colors.push(f,f*(1-k*.014),f*(1-k*.025));
 }
 let discarded=0;
 function tri(A,B,C){
  const a=A*3,b=B*3,c=C*3,u=[verts[b]-verts[a],verts[b+1]-verts[a+1],verts[b+2]-verts[a+2]],v=[verts[c]-verts[a],verts[c+1]-verts[a+1],verts[c+2]-verts[a+2]];
  const area=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]);
  if(area<1e-9){discarded++;return;}indices.push(A,B,C);
 }
 for(let k=1;k<spread.length;k++)for(let i=1;i<n;i++){const A=(k-1)*n+i-1,B=A+1,C=k*n+i-1,D=C+1;tri(A,C,B);tri(B,C,D);}
 // Top corner duplicates may leave split normals within the original
 // exact contour only; average co-located seam normals to prevent pinholes.
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();
 const normal=geo.attributes.normal,aggregate=new Map();
 for(let i=0;i<normal.count;i++){const key=verts.slice(i*3,i*3+3).map(x=>Math.round(x*1e6)).join(',');if(!aggregate.has(key))aggregate.set(key,{v:new T.Vector3(),indices:[]});const o=aggregate.get(key);o.v.add(new T.Vector3().fromBufferAttribute(normal,i));o.indices.push(i);}
 for(const {v,indices:i} of aggregate.values()){if(i.length>1){v.normalize();for(const k of i)normal.setXYZ(k,v.x,v.y,v.z);}}
 return {geo,segments:n-1,vertices:verts.length/3,triangles:indices.length/3,roundedCorners:4,discarded};
}
// Keep every rotated variant inside its native slot. All thickness variation
// is downward. The independently modelled corners round inward, not into
// adjacent boards. Patch tint highlights use the few existing worn slots.
export function fittedPlank(s,index){
 const a=(random(index,2)-.5)*Math.min(.008,.2*s.w/s.d,.2*s.d/s.w),q=Math.abs(Math.sin(a));
 const w=(s.w-q*s.d)*.999,d=(s.d-q*s.w)*.999;
 return {w,d,a,h:.105+.040*random(index,8),patch:s.kind===1&&index%3===0};
}
const deckRects=[[-8,-3,0,5],[-10,-5,5,9],[-3,5,1,4],[-8,5,9,12]];
export function mountUnderdeck(group,sourceGeo,mat,own,created) {
 const pieces=[];
 const vec=(x,y,z)=>new T.Vector3(x,y,z),xAxis=vec(1,0,0);
 function beam(a,b,w,h,shade,top=-.125){
  const A=vec(...a),B=vec(...b),delta=B.clone().sub(A),len=delta.length(),q=new T.Quaternion().setFromUnitVectors(xAxis,delta.normalize());
  // Source plank mesh extends DOWN from its top in local Y. Beam centre
  // adjusted by local +Y*half thickness, keeping max actual Y <= top.
  let p=A.clone().add(B).multiplyScalar(.5).add(vec(0,h*.5,0).applyQuaternion(q));
  const yExtent=.5*(Math.abs(delta.y)*len+Math.abs(vec(0,1,0).applyQuaternion(q).y)*h+Math.abs(vec(0,0,1).applyQuaternion(q).y)*w);
  p.y-=Math.max(0,(A.y+B.y)/2+yExtent-top);
  pieces.push({p,q,scale:vec(len,h,w),shade});
 }
 for(const [x0,x1,z0,z1] of deckRects){
  // Lengthwise, continuous joists beneath planks, aligned with existing
  // post pairs. Cross-ties repeat across each span without rising to floor.
  for(const z of [z0+.21,z1-.21])beam([x0+.02,-.24,z],[x1-.02,-.24,z],.16,.18,.65);
  const n=Math.max(2,Math.ceil((x1-x0)/2.1));
  for(let j=0;j<=n;j++){
   const x=x0+.24+(x1-x0-.48)*j/n;beam([x,-.32,z0+.11],[x,-.32,z1-.11],.15,.16,.57);
  }
 }
 // X-bracing between existing pier stations: bridge-side and lower,
 // partially submerged, never alters the rail or walking surface.
 for(const [xs,zs] of [[[-7.72,-4.40],[.17,4.82]],[[-2.35,1.35,4.34],[1.16,3.82]],[[-6.99,-3.62,-.47,2.8],[9.16,11.84]]]){
  for(const z of zs)for(let i=1;i<xs.length;i++){
    beam([xs[i-1],-.72,z],[xs[i],-.22,z],.12,.12,.60);
    beam([xs[i-1],-.22,z],[xs[i],-.72,z],.12,.12,.63);
  }
 }
 const deck=new T.InstancedMesh(own(sourceGeo.clone()),mat,pieces.length);deck.name='Sluice | folded cardboard underdeck joists and braces';deck.receiveShadow=true;deck.raycast=noop;
 const matrix=new T.Matrix4(),color=new T.Color();
 pieces.forEach(({p,q,scale,shade},i)=>{deck.setMatrixAt(i,matrix.compose(p,q,scale));deck.setColorAt(i,color.setRGB(shade,shade*.95,shade*.87));});
 deck.instanceMatrix.needsUpdate=true;deck.instanceColor.needsUpdate=true;deck.computeBoundingSphere();group.add(deck);created.push(deck);
 // Torn cardboard flotsam trapped beside the pier feet, visible just above
 // the water but never in the player walkway. A cheap static instancer.
 const scraps=[[-1.7,.69],[-1.21,.68],[-.64,.73],[2.2,4.27],[2.63,4.34],[-2.1,8.68],[-1.63,8.65],[.95,12.31],[1.37,12.39],[1.72,12.44]];
 const debris=new T.InstancedMesh(own(sourceGeo.clone()),mat,scraps.length);debris.name='Sluice | trapped waterline cardboard scraps';debris.raycast=noop;
 scraps.forEach(([x,z],i)=>{const angle=random(i,4)*TAU,p=vec(x,-.518+random(i,5)*.02,z),q=new T.Quaternion().setFromAxisAngle(vec(0,1,0),angle);debris.setMatrixAt(i,matrix.compose(p,q,vec(.23+random(i,3)*.34,.026,.07+random(i,2)*.06)));debris.setColorAt(i,color.setRGB(.57,.55,.4));});
 debris.instanceMatrix.needsUpdate=true;debris.instanceColor.needsUpdate=true;debris.computeBoundingSphere();group.add(debris);created.push(debris);
 return {supports:pieces.length,debris:scraps.length};
}
