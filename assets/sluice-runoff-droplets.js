// A restrained valve-only paper droplet accent where the authored bypass outlet
// meets the shallow root channel. Uses the same native branchPhase as runoff.
// Art only: no interaction, collision, main channel flow, extra light or texture.
import {fieldFlags} from './field-art-flags.js';
import * as T from 'three';

export const runoffDropletsEnabled=()=>fieldFlags().get('fieldSluiceRunoffDroplets')==='1';
const count=6,fract=x=>x-Math.floor(x),tau=Math.PI*2;
const hash=(i,j)=>fract(Math.sin((i+1)*91.79+(j+2)*33.24)*34123.472);
function paperDrop(){
 // Three gently rounded faceted bands avoid sharp triangular leaf-like
 // flakes: the slight octagonal unevenness still belongs to Browncraft.
 const verts=[0,.69,0],indices=[],n=8;
 for(const [y,r] of [[.36,.21],[.01,.34],[-.28,.25]])for(let i=0;i<n;i++){
  const a=tau*i/n,k=1+.07*Math.sin(i*2.2+y*11);
  verts.push(Math.cos(a)*r*k,y,Math.sin(a)*r*k*.91);
 }
 const bottom=verts.length/3;
 verts.push(0,-.55,0);
 for(let i=0;i<n;i++){
  const k=1+i,j=1+(i+1)%n;indices.push(0,j,k,bottom,k+2*n,j+2*n);
  for(let row=0;row<2;row++){
   const a=k+n*row,b=j+n*row,c=a+n,d=b+n;indices.push(a,b,c,b,d,c);
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(indices);g.computeVertexNormals();return g;
}

export function mountSluiceRunoffDroplets(group){
 if(!runoffDropletsEnabled())return null;
 const geo=paperDrop(),mat=new T.MeshStandardMaterial({
   color:0xaac7b0,roughness:1,metalness:0,transparent:true,opacity:.76,depthWrite:false,
   flatShading:true,side:T.FrontSide
 });
 const mesh=new T.InstancedMesh(geo,mat,count);
 mesh.name='Sluice | paper bypass outlet droplets';mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 mesh.visible=false;mesh.frustumCulled=true;mesh.raycast=()=>{};
 // Conservative fixed sphere encloses every animated bead; don't force a
 // pointless submission when the outlet is offscreen or behind the camera.
 mesh.boundingSphere=new T.Sphere(new T.Vector3(11.44,.14,7.76),.43);
 group.add(mesh);
 const motion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
 const report={count,triangles:count*geo.index.count/3,draws:0,visible:false,reduced:false,phase:0,disposed:false};
 group.userData.sluiceRunoffDroplets=report;
 const slots=Array.from({length:count},(_,i)=>({
   offset:i/count+hash(i,1)*.046,len:.19+hash(i,2)*.23,
   drift:(hash(i,3)-.5)*.075,size:.057+hash(i,4)*.018,arc:.022+hash(i,5)*.045,
   speed:1
 }));
 const ob=new T.Object3D(),axis=new T.Vector3(0,1,0),dir=new T.Vector3();
 let disposed=false,lastPhase=NaN;
 function update(phase,state={}){
  if(disposed)return;
  const reduce=Boolean(motion?.matches);
  // The modeled pipe and its paper runoff water have resolved atomically.
  // Stock fallback and reduced-motion intentionally do not add droplets.
  const visible=Boolean(state.valve&&group.userData.paperRootKit===3&&group.userData.paperRunoffWater&&!reduce);
  mesh.visible=report.visible=visible;report.reduced=reduce;report.draws=visible?1:0;report.phase=reduce?0:phase;
  if(!visible){lastPhase=NaN;return;}
  if(phase===lastPhase)return;
  lastPhase=phase;
  for(let i=0;i<count;i++){
   const s=slots[i],t=fract(s.offset+phase*s.speed*1.72);
   // Outlet models occupy x10.54...11.23, z7.64...8.10. 
   // Splash stays in the open wet trough (centerline 11.18,7.81 ->12.27,7.60).
   const dx=.04+s.len*t,dy=.145*(1-t)+.047*t+Math.sin(Math.PI*t)*s.arc;
   ob.position.set(11.18+dx,dy,7.81-dx*.193+s.drift);
   dir.set(s.len, -.098+Math.PI*Math.cos(Math.PI*t)*s.arc,-s.len*.193).normalize();
   ob.quaternion.setFromUnitVectors(axis,dir);
   const fade=Math.sin(Math.PI*t)**.65;
   ob.scale.setScalar(Math.max(.0001,s.size*fade));
   ob.updateMatrix();mesh.setMatrixAt(i,ob.matrix);
  }
  mesh.instanceMatrix.needsUpdate=true;
 }
 return {update,dispose(){
  if(disposed)return;disposed=true;report.disposed=true;report.visible=false;report.draws=0;
  mesh.removeFromParent();mesh.dispose();geo.dispose();mat.dispose();
 }};
}
