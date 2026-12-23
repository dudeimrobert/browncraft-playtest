// Pass 31 | Keeper's Controls. Art-only opt-in, retaining all native puzzle
// IDs, collision masks, motion parents, and save semantics.
// V1 kits settle first; each V3 kit swaps atomically after every file in the
// kit is present and valid. Partial/missing assets leave the prior kit intact.
import {fieldFlags} from './field-art-flags.js';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
export const sluiceControlsV3Enabled=()=>fieldFlags().get('fieldSluiceControlsV3')==='1';
let loader;
const cache=new Map();
const read=name=>{
 if(!loader)loader=new GLTFLoader();
 if(!cache.has(name))cache.set(name,loader.loadAsync(new URL('./models/scenery/'+name+'.glb',import.meta.url).href).then(g=>{
  let meshes=0;g.scene.traverse(o=>{if(o.isMesh){meshes++;o.userData.modelAsset=name;o.castShadow=false;o.receiveShadow=true;}});
  if(!meshes)throw Error('Empty Sluice Controls GLB '+name);return g.scene;
 }).catch(e=>{cache.delete(name);throw e;}));
 return cache.get(name);
};
function install(parent,model,name,offset){
 const a=model.clone(true);a.name='Keeper controls V3 | '+name;
 if(offset)a.position.set(...offset);
 parent.add(a);return a;
}
export function mountSluiceControlsV3(group,parts,machinery,fixtures){
 if(!sluiceControlsV3Enabled()||!machinery||!fixtures)return null;
 let active=true,floatArm,floatBuoy,rope,shoots,lastPhase=0,bobPhase=0;
 const mounted=[],hidden=[];
 const keys={};
 const attachOk=()=>active&&group.parent;
 const hide=o=>{if(!o)return;hidden.push([o,o.visible]);o.visible=false;};
 function put(model,name,p,replace=true,offset){
  if(replace)for(const o of p.children.slice())hide(o);
  const node=install(p,model,name,offset);mounted.push(node);return node;
 }
 const wait=Promise.all([machinery.ready,fixtures.ready]);
 function kit(key,names,commit){
  keys[key]=Promise.all([wait,Promise.all(names.map(read))]).then(([,models])=>{
   if(!attachOk())return false;
   commit(models);group.userData['sluiceControlsV3_'+key]=true;return true;
  }).catch(e=>{console.warn('Retaining prior Sluice Controls '+key,e);return false;});
 }
 kit('winch',['v3-sluice-winch-wheel','v3-sluice-winch-spool','v3-sluice-winch-base'],([wheel,spool,base])=>{
  put(wheel,'Winch crank',parts.winch,true);
  put(spool,'Ratcheted winding drum',parts.winch,false);
  put(base,'Fixed folded-paper bearing stand',parts.winchBase,true,[-3.61,0,4.04]);
 });
 kit('brace',['v3-sluice-brace','v3-sluice-brace-base'],([moving,base])=>{
  put(moving,'Notched locking fork',parts.brace,true);
  put(base,'Brace shoe and pins',parts.braceBase,true,[-5.04,0,1.01]);
 });
 kit('bypass',['v3-sluice-bypass-wheel','v3-sluice-bypass-pipe'],([wheel,pipe])=>{
  put(wheel,'Ochre bypass handwheel',parts.sideWheel,true);
  put(pipe,'Valve bonnet and continuous bypass',parts.pipe,true,[-7.11,0,7.8]);
 });
 kit('feed',['v3-sluice-feed-base','v3-sluice-feed-pointer','v3-sluice-float-arm','v3-sluice-float-buoy'],([base,indicator,arm,buoy])=>{
  put(base,'Graduated feed pressure instrument',parts.feedBase,true,[-7.51,1.112,.88]);
  put(indicator,'Crayon feed pointer',parts.needle,true);
  floatArm=put(arm,'Water-side float fulcrum',group,false,[-7.51,1.112,.88]);
  floatBuoy=put(buoy,'Floating kraft cork',group,false,[-7.51,-.49,-.34]);
  rope=new T.Mesh(new T.CylinderGeometry(.009,.009,1,5),new T.MeshStandardMaterial({color:0xb38e52,roughness:.99}));
  rope.name='Keeper controls V3 | weighted float tether';group.add(rope);update();
 });
 kit('service',['v3-sluice-service-lever','v3-sluice-service-stand'],([lever,stand])=>{
  put(lever,'Service release lever',parts.lever,true);
  hide(group.getObjectByName('Modeled Sluice lever stand'));hide(parts.stockPedestal);
  put(stand,'Latch linkage pedestal',group,false);
 });
 kit('root',['v3-sluice-runoff-trough','v3-sluice-root-bed','v3-sluice-root-shoots'],([trough,bed,leaves])=>{
  put(trough,'Layered folded runoff trough',parts.runoffBorder,true);
  put(bed,'Laminated living root',parts.rootBase,true);
  shoots=put(leaves,'Water-revived curled paper shoots',parts.leaves,true);
 });
 function update(phase=lastPhase,state={}){
  if(!active)return;
  const dt=Math.max(0,Math.min(.2,phase-lastPhase));lastPhase=phase;
  if(state.flowing!==false)bobPhase+=dt;
  if(floatArm&&floatBuoy&&rope){
   // Native gauge pointer is the single source of truth for the buoy
   // displacement. Subtle river movement freezes during the missing beat.
   const pressure=parts.needle.rotation.z;
   const ang=.08+pressure*.13;floatArm.rotation.x=ang;
   const y=1.112+1.22*Math.sin(ang),z=.88-1.22*Math.cos(ang);
   const by=-.50+pressure*.09+(state.flowing!==false?.011*Math.sin(bobPhase*2.2):0);
   floatBuoy.position.set(-7.51,by,z);
   rope.position.set(-7.51,(y+by+.186)*.5,z);
   rope.scale.y=Math.max(.02,y-by-.186);
  }
  if(shoots){
   // Base root remains dry until bypass state shows the native leaves group.
   // Scale only the V3 mesh child, never the native transform or interaction.
   const f=state.valve?Math.min(1,.72+phase*.12):.72;
   shoots.scale.set(f,f,f);shoots.rotation.y=state.flowing!==false?Math.sin(bobPhase*1.3)*.015:0;
  }
 }
 const ready=Promise.all(Object.entries(keys).map(async([k,v])=>[k,await v])).then(entries=>{
  const result=Object.fromEntries(entries);
  if(active&&Object.values(result).every(Boolean))group.userData.sluiceControlsVersion='v3';
  return result;
 });
 return {ready,update,dispose(){
  active=false;for(const a of mounted)a.removeFromParent();for(const [o,visible] of hidden)o.visible=visible;
  if(rope){rope.removeFromParent();rope.geometry.dispose();rope.material.dispose();rope=null;}
 }};
}
