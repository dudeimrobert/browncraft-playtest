import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const manifestURL=new URL('./equipment-staged/manifest.json',import.meta.url);
const loader=new GLTFLoader(), assetPromises=new Map();
let manifestPromise;
const cacheLoad=(map,key,factory)=>{
 if(!map.has(key))map.set(key,Promise.resolve().then(factory).catch(error=>{map.delete(key);throw error;}));
 return map.get(key);
};
const loadManifest=()=>manifestPromise??=(fetch(manifestURL).then(r=>{
 if(!r.ok)throw new Error('Equipment manifest HTTP '+r.status);
 return r.json();
}).catch(error=>{manifestPromise=undefined;throw error;}));
const loadAsset=url=>cacheLoad(assetPromises,url,()=>loader.loadAsync(url));
const clipKey=n=>n.replace(/^Tree_/,'');
const finiteArray=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(Number.isFinite);
const copyTRS=(o,p)=>{
 if(finiteArray(p.translation,3))o.position.fromArray(p.translation);
 if(finiteArray(p.rotation,4))o.quaternion.fromArray(p.rotation).normalize();
 if(finiteArray(p.scale,3))o.scale.fromArray(p.scale);
};
const trsKeys={position:'translations',quaternion:'rotations',scale:'scales',morphTargetInfluences:'weights'};
const rigAnimCache=new WeakMap();

function templateNode(gltf,part){
 if(part.node!==undefined){
  if(typeof part.node!=='string')throw new Error('Equipment node must be a name');
  // GLTFLoader sanitizes punctuation in track binding names.
  const name=THREE.PropertyBinding.sanitizeNodeName(part.node);
  if(gltf.scene.name===name)return gltf.scene;
  const node=gltf.scene.getObjectByName(name);
  if(!node)throw new Error('Equipment GLB missing node '+part.node);
  return node;
 }
 if(part.skin){
  const found=[];gltf.scene.traverse(o=>{if(o.isSkinnedMesh)found.push(o);});
  if(found.length!==1)throw new Error('Skinned overlay requires an explicit node when not the only skin');
  return found[0];
 }
 return gltf.scene;
}

function animationsFor(gltf,node,clone,top,part){
 let templates=rigAnimCache.get(gltf);if(!templates){templates=new Map();rigAnimCache.set(gltf,templates);}
 let found=templates.get(node);
 if(!found){
  const names=new Map(), refs=[];node.traverse(o=>{names.set(o.name,refs.length);names.set(o.uuid,refs.length);refs.push(o);});
  found=[];
  for(const clip of gltf.animations??[]){
   for(const track of clip.tracks){
    let t;try{t=THREE.PropertyBinding.parseTrackName(track.name);}catch{continue;}
    if(!(t.propertyName in trsKeys)||t.objectName||t.propertyIndex!=null)continue;
    const index=names.get(t.nodeName);if(index===undefined)continue;
    // A rigid part may contain several primitive meshes (each receives its own glTF weights track).
    found.push([clipKey(clip.name),index,t.propertyName,track]);
   }
  }
  templates.set(node,found);
 }
 const copies=[];clone.traverse(o=>copies.push(o));
 const explicit=part.motion??{};
 const legacyKeys={translations:'translation',rotations:'rotation',scales:'scale',weights:'weights'};
 const channels=new Map();
 const add=(o,k,clip,interpolant)=>{
  if(!o||!o[k])return;
  let map=channels.get(o);if(!map){map=new Map();channels.set(o,map);}
  let field=map.get(k);if(!field){
   field={rest:Array.isArray(o[k])?o[k].slice():o[k].toArray(),clips:new Map()};
   map.set(k,field);
  }
  field.clips.set(clipKey(clip),interpolant);
 };
 for(const [clip,i,k,t] of found){
  const field=trsKeys[k];if(explicit[clip]?.[field]||explicit[clip]?.[legacyKeys[field]])continue;
  const target=i===0&&k!=='morphTargetInfluences'&&part.bone?top:copies[i];
  add(target,k,clip,t.createInterpolant());
 }
 for(const [clip,seq] of Object.entries(explicit)){
  const times=seq.times??seq.seconds;
  if(!Array.isArray(times)||!times.length||times.some((t,i)=>!Number.isFinite(t)||(i>0&&t<=times[i-1])))continue;
  for(const [k,key] of Object.entries(trsKeys)){
   const values=seq[key]??seq[legacyKeys[key]];if(!Array.isArray(values)||values.length!==times.length)continue;
   const trackCtor=k==='quaternion'?THREE.QuaternionKeyframeTrack:k==='morphTargetInfluences'?THREE.NumberKeyframeTrack:THREE.VectorKeyframeTrack;
   const targets=k==='morphTargetInfluences'?copies.filter(o=>o.morphTargetInfluences?.length):[top];
   for(const target of targets){
    const n=k==='quaternion'?4:k==='morphTargetInfluences'?target[k].length:3;
    if(!values.every(v=>finiteArray(v,n)))continue;
    add(target,k,clip,new trackCtor('.'+k,times,values.flat()).createInterpolant());
   }
  }
 }
 let lastClip;
 return (name,time)=>{
  const clip=clipKey(name);
  for(const [o,map] of channels)for(const [k,field] of map){
   const track=field.clips.get(clip);
   if(!track&&clip===lastClip)continue;
   const v=track?track.evaluate(time):field.rest;
   if(Array.isArray(o[k])){for(let i=0;i<o[k].length;i++)o[k][i]=v[i]??0;}
   else {o[k].fromArray(v);if(k==='quaternion')o[k].normalize();}
  }
  lastClip=clip;
 };
}

function createPart(gltf,part,{body,bones}){
 const original=templateNode(gltf,part);
 const skin=Boolean(part.skin||part.type==='rigged-overlay'||original.isSkinnedMesh&&!part.bone);
 const parent=skin?body:bones[part.bone];
 if(!parent)throw new Error('Equipment rig missing socket '+part.bone);
 const obj=original.clone(true),top=new THREE.Group(),skins=[];
 top.name=part.socketNode??part.socket??part.node??part.bone??'equipment_overlay';
 if(skin){
  const originals=[],copies=[];
  original.traverse(o=>{if(o.isSkinnedMesh)originals.push(o);});
  obj.traverse(o=>{if(o.isSkinnedMesh)copies.push(o);});
  if(!originals.length||originals.length!==copies.length)throw new Error('Expected a skinned equipment subtree');
  const aliases=part.jointAliases??part.binding?.jointNameAliases??{};
  try{
   originals.forEach((mesh,i)=>{
    const mapped=mesh.skeleton.bones.map(b=>{
     const match=bones[aliases[b.name]??b.name];
     if(!match)throw new Error('Equipment skin missing body joint '+b.name);
     return match;
    });
    const skeleton=new THREE.Skeleton(mapped,mesh.skeleton.boneInverses.map(m=>m.clone()));
    copies[i].bind(skeleton,mesh.bindMatrix);skins.push(skeleton);
   });
  }catch(error){skins.forEach(s=>s.dispose());throw error;}
 }else{
  if(!part.bone)throw new Error('Rigid equipment requires a bone socket');
  if(part.node!==undefined){obj.position.set(0,0,0);obj.quaternion.identity();obj.scale.set(1,1,1);}
  copyTRS(top,part);
 }
 obj.traverse(o=>{
  if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;}
 });
 top.add(obj);
 return {parent,top,skins,update:animationsFor(gltf,original,obj,top,part)};
}

export function createCatalogEquipment({body,bones,onChange=()=>{},manifest=loadManifest,model=loadAsset,baseURL=manifestURL,warn=(...msg)=>console.warn(...msg)}){
 const entries=new Map();
 const gameSlot=s=>({'main hand':'mainHand',main_hand:'mainHand','two-handed':'mainHand',two_hand:'mainHand','off hand':'offhand',off_hand:'offhand','dual wield':'mainHand',dual_wield:'mainHand'}[s.toLowerCase()]??s.toLowerCase());
 let gearKey='',desired={},clip='rest',time=0;
 const status=slot=>entries.get(slot)?.state??'empty';
 const returnStatus=()=>Object.fromEntries([...entries].map(([slot,e])=>[slot,{itemId:e.itemId,state:e.state}]));
 const clear=e=>{
  for(const p of e.parts??[]){
   p.top.removeFromParent();
   for(const sk of p.skins)sk.dispose();
  }
 };
 async function populate(slot,e){
  const created=[];
  try{
   const rows=await manifest();
   if(entries.get(slot)!==e)return;
   const item=(rows.items??rows)[e.itemId];
   if(!item||item.enabled===false){e.state='unmapped';onChange(slot,e.state,e.itemId);return;}
   const rowSlot=item.slot?gameSlot(item.slot):slot;
   if(rowSlot!==slot&&!(rowSlot==='ring'&&/^ring_[12]$/.test(slot)))throw new Error('Equipment slot mismatch: '+slot+' / '+item.slot);
   if(!item.parts?.length)throw new Error('Equipment manifest has no render parts');
   const assets=await Promise.all(item.parts.map(p=>model(new URL(p.asset,baseURL).href)));
   if(entries.get(slot)!==e)return;
   assets.forEach((gltf,i)=>created.push(createPart(gltf,item.parts[i],{body,bones})));
   for(const p of created){Object.assign(p.top.userData,{catalogId:e.itemId,equipmentSlot:slot});p.update(clip,time);p.parent.add(p.top);}
   e.parts=created;e.state='ready';onChange(slot,e.state,e.itemId);
  }catch(error){
   clear({parts:created});
   if(entries.get(slot)!==e)return;
   e.state='error';onChange(slot,e.state,e.itemId);warn('Browncraft catalog equipment:',e.itemId,error);
  }
 }
 return {
  sync(gear){
   const incoming=gear?.equipped??null;
   const signature=JSON.stringify(incoming??{});
   if(signature===gearKey)return;
   gearKey=signature;desired=incoming??{};
   for(const [slot,e] of entries)if(e.itemId!==desired[slot]){clear(e);entries.delete(slot);}
   for(const [slot,itemId] of Object.entries(desired)){
    if(typeof itemId!=='string'||!itemId||entries.has(slot))continue;
    const e={itemId,state:'loading',parts:[]};
    entries.set(slot,e);e.pending=populate(slot,e);
   }
  },
  update(name,t){clip=name;time=t;for(const e of entries.values())for(const p of e.parts)p.update(name,t);},
  settled(){return Promise.all([...entries.values()].map(e=>e.pending));},
  status,
  diagnostics:returnStatus,
  dispose(){for(const e of entries.values())clear(e);entries.clear();gearKey='';desired={};}
 };
}
