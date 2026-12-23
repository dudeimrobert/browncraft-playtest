// Assfall authored worksite replacements. Leave the native dial, wheel, gate,
// relief shake and collider ownership unchanged. Every group fails closed to
// the corresponding original artwork without a partial kit.
import {fieldFlags} from './field-art-flags.js';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {gaugeMachineryV2Ready} from './burden-gauge-mechanisms.js';
export const gaugeFixturesEnabled=()=>fieldFlags().get('fieldGaugeFixtures')==='1';
const cache=new Map();let loader;
function model(name){
 if(!loader)loader=new GLTFLoader();
 if(!cache.has(name))cache.set(name,loader.loadAsync(new URL('./models/scenery/'+name+'.glb',import.meta.url).href).then(v=>v.scene).catch(e=>{cache.delete(name);throw e;}));
 return cache.get(name);
}
const attached=g=>{let r=g;while(r.parent)r=r.parent;return r.isScene;};
function install(parent,source,name){
 const g=source.clone(true);g.name=name;
 g.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true;}});
 parent.add(g);return g;
}
function lanternInstances(parent,source,spots){
 const root=new T.Group();root.name='Assfall modeled paper lanterns';
 source.updateMatrixWorld(true);const inv=source.matrixWorld.clone().invert();
 source.traverse(o=>{if(!o.isMesh)return;const local=inv.clone().multiply(o.matrixWorld),batch=new T.InstancedMesh(o.geometry,o.material,spots.length);batch.name='Lantern | '+o.name;batch.receiveShadow=true;batch.castShadow=false;
 spots.forEach(([x,y,z],i)=>batch.setMatrixAt(i,new T.Matrix4().makeTranslation(x,y,z).multiply(local)));batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();root.add(batch);
 });parent.add(root);return root;
}
export function mountGaugeFixtures(group,anchors,stock,spots){
 if(!gaugeFixturesEnabled())return null;
 const ready={};
 function kit(key,names,old,make){
  ready[key]=Promise.all(names.map(model)).then(scenes=>{
   if(!attached(group))return false;
   // Refuse invalid empty exports before hiding stock.
   if(scenes.some(s=>{let n=0;s.traverse(o=>{if(o.isMesh)n++;});return n===0;}))throw Error('Empty model kit');
   make(scenes);old.forEach(o=>o.visible=false);return true;
  }).catch(e=>{console.warn('Keeping native Gauge '+key,e);return false;});
 }
 ready.pressure=gaugeMachineryV2Ready().then(async v2=>{
  const [a,b,c]=v2?[v2.lowFixed,v2.highFixed,v2.conduit||await model('gauge-conduit-fixed')]:await Promise.all(['gauge-low-fixed','gauge-high-fixed','gauge-conduit-fixed'].map(model));
  if(!attached(group))return false;
  for(const x of [a,b,c]){let n=0;x.traverse(o=>{if(o.isMesh)n++;});if(!n)throw Error('Empty pressure kit');}
  install(anchors.relief,a,'Modeled relief housing');install(group,b,'Modeled upper pressure pedestal');install(group,c,'Modeled pressure conduit');
  [...stock.relief,...stock.high,...stock.pipe].forEach(o=>o.visible=false);
  group.userData.gaugeMachineryBodyVersion=v2?'v2':'v1';return true;
 }).catch(e=>{console.warn('Keeping native Gauge pressure',e);return false;});
 kit('screens',['gauge-windbreak','gauge-worker-board'],[...stock.windbreak,...stock.board],([a,b])=>{install(group,a,'Modeled windbreak');install(group,b,'Modeled worker record board');});
 kit('return',['gauge-return-gate','gauge-shore-gate','gauge-return-rails'],[...stock.gate,...stock.shoreGate,...stock.rails],([a,b,c])=>{
  install(anchors.gate,a,'Modeled upper return gate');install(anchors.shoreGate,b,'Modeled shore gate');install(group,c,'Modeled return rails');
 });
 if(new URLSearchParams(globalThis.location?.search||'').get('fieldSiltworks')!=='1')kit('lanterns',['gauge-paper-lantern'],stock.lamps,([a])=>lanternInstances(group,a,spots));
 return {ready:Promise.all(Object.entries(ready).map(async([k,v])=>[k,await v])).then(Object.fromEntries),stock,anchors};
}
