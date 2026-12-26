// Pass 30 - independent removable visual upgrade. No collision or quest mutation.
// Use in conjunction with the existing Pass 22 Sluice mechanisms. If any GLB
// cannot load, keep that entire previous kit, including the original lift rod.
import {fieldFlags} from './field-art-flags.js';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const names=['sluice-v3-lift-frame','sluice-v3-lift-shutter','sluice-v3-lift-pulley','sluice-v3-lift-counterweight'];
const cache=new Map();let loader;
export const sluiceGateV3Enabled=()=>fieldFlags().get('fieldSluiceGateV3')==='1';
function get(name){
 if(!cache.has(name)){
  loader??=new GLTFLoader();
  cache.set(name,loader.loadAsync(new URL('./models/scenery/'+name+'.glb',import.meta.url).href).then(g=>{
   g.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.userData.modelAsset=name;o.raycast=()=>{};}});
   return g.scene;
  }).catch(e=>{cache.delete(name);throw e;}));
 }
 return cache.get(name);
}
export function mountSluiceGateV3(group,parts,previous){
 if(!sluiceGateV3Enabled())return null;
 let active=true,installed=false,asm=null,frame=null,door=null,pulleys=[],counter=null,chain=null,spindle=null,threads=null;
 const savedVis=[],owned=[],tmp=new T.Object3D();
 function hide(o){if(!o)return;savedVis.push([o,o.visible]);o.visible=false;}
 function visualMesh(geo,mat,name,parent){
  const o=new T.Mesh(geo,mat);o.name=name;o.castShadow=o.receiveShadow=true;o.raycast=()=>{};parent.add(o);return o;
 }
 function instances(geo,mat,capacity,name,parent){
  const o=new T.InstancedMesh(geo,mat,capacity);o.name=name;o.instanceMatrix.setUsage(T.DynamicDrawUsage);o.frustumCulled=false;o.castShadow=o.receiveShadow=true;o.raycast=()=>{};parent.add(o);return o;
 }
 function place(o,pos,name,parent){
  o.traverse(n=>{if(n.isMesh)n.raycast=()=>{};});
  o.name=name;o.position.set(...pos);parent.add(o);return o;
 }
 function chainLink(i,x,y,z,horizontal=false){
  tmp.position.set(x,y,z);tmp.scale.set(1,.62,1);
  // Local torus lies in XY: orient long axis along vertical or chain path;
  // alternate perpendicular link planes so interlocking links read in profile.
  if(horizontal)tmp.rotation.set(0,Math.PI/2+(i%2)*Math.PI/2,Math.PI/2);
  else tmp.rotation.set(0,i%2*Math.PI/2,0);
  tmp.scale.set(.68,1.24,1);tmp.updateMatrix();chain.setMatrixAt(i,tmp.matrix);
 }
 function update(){
  if(!installed)return;
  const travel=T.MathUtils.clamp(parts.shutter.position.y,0,2.04),shudder=parts.shutter.position.z-2.54;
  pulleys.forEach(p=>{p.rotation.x=parts.winch?.rotation.z??-travel*2.84;});
  counter.position.y=2.88-travel;
  // Continuous counterbalanced chain: as shutter rises, counterweight descends.
  // End points remain connected at 0..2.04 m and shudder follows native door.
  let k=0;
  const a=1.91+travel,b=counter.position.y+.80,top=4.29;
  const leg=(z,lo,zOffset=0)=>{
   const n=Math.max(1,Math.ceil((top-lo)/.105));
   for(let i=0;i<=n;i++){const f=i/n;chainLink(k++,-.36,lo+(top-lo)*f,z+zOffset*(1-f));}
  };
  leg(0,a,shudder);leg(2.58,b);
  for(let i=0;i<=23;i++)chainLink(k++,-.36,4.67,2.58*i/23,true);
  chain.count=k;chain.instanceMatrix.needsUpdate=true;
  const lo=1.90+travel,hi=4.18,len=Math.max(.02,hi-lo);
  spindle.position.set(.045,lo+len/2,shudder*.5);spindle.scale.y=len;
  const n=Math.floor(len/.112);
  for(let i=0;i<n;i++){
   tmp.position.set(.045,lo+.04+i*.112,shudder*(1-i/Math.max(1,n)));tmp.rotation.set(0,0,0);tmp.scale.set(1,1,1);tmp.updateMatrix();threads.setMatrixAt(i,tmp.matrix);
  }
  threads.count=n;threads.instanceMatrix.needsUpdate=true;
 }
 const ready=Promise.all([previous?.ready??null,...names.map(get)]).then(([,a,b,c,d])=>{
  if(!active||!group.parent)return false;
  // Only after prior kit has settled and all four new assets loaded.
  frame=a.clone();door=b.clone();
  // Prior kit's frame/shutter and native spindle remain untouched until success.
  const oldFrame=[...parts.gateFrame.children],oldDoor=[...parts.shutter.children];
  asm=place(new T.Group(),[-2.69,0,2.54],'Sluice V3 | liftworks assembly',group);
  place(frame,[-2.69,0,2.54],'Sluice V3 | laminated timber gantry',parts.gateFrame);
  place(door,[0,0,0],'Sluice V3 | moving reinforced shutter',parts.shutter);
  pulleys=[place(c.clone(),[-.36,4.37,0],'Sluice V3 | driven center gear',asm),place(c.clone(),[-.36,4.37,2.58],'Sluice V3 | counterweight gear',asm)];
  counter=place(d.clone(),[-.36,2.88,2.58],'Sluice V3 | stone counterweight',asm);
  const ink=new T.MeshStandardMaterial({color:0x4b4333,roughness:.90,metalness:.08});
  const brass=new T.MeshStandardMaterial({color:0xb18743,roughness:.86,metalness:.11});
  const linkG=new T.TorusGeometry(.059,.012,4,10),shaftG=new T.CylinderGeometry(.075,.075,1,12),threadG=new T.CylinderGeometry(.11,.11,.038,12);
  owned.push(ink,brass,linkG,shaftG,threadG);
  // Native sill is 3.00 m wide; tracks sit just outside the collision-free
  // lane and 2 cm off the shutter's ±1.56 m edge. Reuse GLB rust material.
  let rust;
  frame.traverse(n=>{if(n.isMesh&&n.material?.name?.includes('rust'))rust=n.material;});
  rust??=ink;
  function trackBox(pos,size,material,label){
   const geo=new T.BoxGeometry(...size);owned.push(geo);
   const o=visualMesh(geo,material,label,asm);o.position.set(...pos);return o;
  }
  for(const side of [-1,1]){
   trackBox([0,2.005,side*1.64],[.22,3.88,.12],rust,'Sluice V3 | folded sliding guide');
   trackBox([-.127,2.005,side*1.64],[.035,3.84,.074],brass,'Sluice V3 | replaceable guide paper liner');
   for(const h of [.42,2.80,3.68])
     trackBox([0,h,side*1.95],[.26,.12,.62],rust,'Sluice V3 | guide-to-post bracket');
  }
  chain=instances(linkG,ink,100,'Sluice V3 | moving interlocked chain',asm);
  spindle=visualMesh(shaftG,ink,'Sluice V3 | rising screw shaft',asm);
  threads=instances(threadG,brass,24,'Sluice V3 | visible thread ridges',asm);
  oldFrame.forEach(hide);oldDoor.forEach(hide);
  hide(group.getObjectByName('Modeled Sluice | sliding lift spindle'));
  installed=true;group.userData.sluiceGateV3={status:'ready',parts:4};
  update();return true;
 }).catch(e=>{console.warn('Sluice V3 incomplete; retaining previous liftworks',e);dispose();return false;});
 function dispose(){
  active=false;installed=false;
  savedVis.forEach(([o,v])=>{o.visible=v;});savedVis.length=0;
  frame?.removeFromParent();door?.removeFromParent();asm?.removeFromParent();owned.forEach(o=>o.dispose());
  delete group.userData.sluiceGateV3;
 }
 return {ready,update,dispose};
}
