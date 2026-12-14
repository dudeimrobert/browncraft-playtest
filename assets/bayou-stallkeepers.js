import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const asset=new URL('./models/bayou-stallkeepers.glb',import.meta.url).href;
const poses=Object.freeze({
 exchange:{name:'Mirewick · dock clerk', x:.73,z:-.99,s:.99,yaw:-.11},
 supplies:{name:'Fennel · provisions cook',x:.50,z:-.97,s:.985,yaw:.10},
 salvage:{name:'Clink · yard salvager',x:.45,z:-1.14,s:.82,yaw:.11},
 charms:{name:'Rue · reed apothecary',x:.32,z:-.94,s:.955,yaw:-.11},
 ledger:{name:'Sable · lot clerk',x:.31,z:-.95,s:.965,yaw:.05}
});
let sourcePromise;
function modelParts(){
 return sourcePromise??=new GLTFLoader().loadAsync(asset).then(g=>{
  const skin=g.scene.getObjectByName('KeeperBody');
  if(!skin)throw new Error('Market model is missing its shared Swamp Toad.');
  const costumes=new Map();
  for(const id of Object.keys(poses)){
   const part=g.scene.getObjectByName('Outfit_'+id);
   if(!part)throw new Error('Market model is missing outfit '+id);
   costumes.set(id,part);
  }
  // Geometry/materials are reused on every return to Stillwater. This matches
  // the world disposer's convention for cached reusable model assets.
  g.scene.traverse(o=>{if(o.isMesh){o.receiveShadow=true;o.castShadow=false;o.userData.modelAsset='bayou-stallkeepers';}});
  return {skin,costumes};
 });
}
export function addBayouKeeper(group,layout,fallback){
 const pose=poses[layout.id];
 if(!pose)return null;
 const stall=new T.Group();stall.name=pose.name;
 stall.position.set(layout.x+pose.x*layout.side,0,layout.z+pose.z*layout.side);
 const yaw=(layout.side<0?Math.PI:0)+pose.yaw;
 stall.rotation.y=yaw;
 group.add(stall);
 const silhouette=fallback(stall);
 const k=pose.s;
 const model=new T.Group();model.scale.setScalar(k);model.name='Fitted stall outfit';
 stall.add(model);
 const ready=modelParts().then(({skin,costumes})=>{
  model.add(skin.clone(true),costumes.get(layout.id).clone(true));
  silhouette.visible=false;
  stall.userData.outfitReady=true;
  return true;
 }).catch(()=>{
  // The stall remains functional if its decorative bundle cannot be fetched.
  stall.userData.outfitReady=false;return false;
 });
 return {group:stall,ready,update(t){
  if(!stall.userData.outfitReady)return;
  // Both feet stay on the deck; body and outfit move together.
  stall.rotation.y=yaw+.022*Math.sin(t*.78+layout.x);
  model.scale.y=k*(1+.010*Math.sin(t*1.44+layout.x));
 }};
}
