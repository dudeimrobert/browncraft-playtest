// Authored mechanisms: native pointer and wheel transforms remain authoritative.
// V2 is an optional coherent upgrade; failed V2 downloads restore the existing V1 kit.
import {fieldFlags} from './field-art-flags.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
let cache, v2Cache;
const path=name=>new URL('./models/scenery/gauge-'+name+'.glb',import.meta.url).href;
const flags=()=>fieldFlags();
export const gaugeMachineryV2Enabled=()=>flags().get('fieldGaugeMachineryV2')==='1'&&flags().get('paperGaugeMechanisms')==='1'&&flags().get('fieldGaugeFixtures')==='1';
function load(name){
 return new GLTFLoader().loadAsync(path(name)).then(g=>{
  let count=0;g.scene.traverse(o=>{if(o.isMesh){count++;o.userData.modelAsset='paper-gauge-kit';o.castShadow=false;o.receiveShadow=true;}});
  if(!count)throw Error('Empty articulated Gauge kit '+name);return g.scene;
 });
}
// A single shared promise means both the moving mechanism and static body choose V2 or V1 together.
export function gaugeMachineryV2Ready(){
 if(!gaugeMachineryV2Enabled())return Promise.resolve(null);
 if(!v2Cache)v2Cache=Promise.all(['v2-relief-dial','v2-upstream-dial','v2-needle','v2-wheel','v2-low-fixed','v2-high-fixed'].map(load))
  .then(([relief,upstream,needle,wheel,lowFixed,highFixed])=>({relief,upstream,needle,wheel,lowFixed,highFixed}))
  .then(async kit=>{
   if(flags().get('fieldGaugeFoundry')!=='1')return kit;
   try{
    const [wheel,lowFixed,conduit]=await Promise.all(['foundry-wheel','foundry-fixed','conduit-fixed'].map(load));
    return {...kit,wheel,lowFixed,conduit,foundry:true};
   }catch(e){console.warn('Retaining Pass 22',e);return kit;}
  })
  .catch(e=>{console.warn('Retaining previous authored Gauge machinery',e);return null;});
 return v2Cache;
}
function prior(){
 if(!cache)cache=Promise.all(['dial_static','needle','wheel'].map(load)).catch(e=>{cache=null;throw e;});
 return cache;
}
export function dressGaugeMechanisms(group,low,high,wheel){
 if(flags().get('paperGaugeMechanisms')!=='1')return;
 const attached=()=>{let r=group;while(r.parent)r=r.parent;return r.isScene;};
 gaugeMachineryV2Ready().then(async v2=>{
  const [lowDial,highDial,needle,wr]=v2?[v2.relief,v2.upstream,v2.needle,v2.wheel]:await prior().then(([dial,needle,wr])=>[dial,dial,needle,wr]);
  if(!attached())return;
  const hideChildren=(o,except)=>o.children.forEach(c=>{if(c!==except)c.visible=false;});
  for(const [pointer,source] of [[low,lowDial],[high,highDial]]){
   const housing=pointer.parent;
   if(pointer===low&&v2?.foundry){housing.position.set(-4,3.19,-2.49);housing.scale.setScalar(1.14);group.userData.foundry=true;}
   hideChildren(housing,pointer);hideChildren(pointer);
   const d=source.clone();d.name=v2?(pointer===low?'Craftboard relief dial V2':'Craftboard upstream dial V2'):'Paper gauge dial';housing.add(d);
   const n=needle.clone();n.name=v2?'Native red gauge needle V2':'Paper gauge needle';pointer.add(n);
  }
  hideChildren(wheel);const wrClone=wr.clone();wrClone.name=v2?'Native relief handwheel V2':'Paper relief handwheel';wheel.add(wrClone);
  group.userData.gaugeMachineryVersion=v2?'v2':'v1';
 }).catch(e=>console.warn('Retaining stock Burden Gauge mechanisms',e));
}
