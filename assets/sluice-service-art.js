// Authored wet-timber fixtures. Keep stock visuals unless the corresponding
// complete GLB kit is attached; do not change movable native groups or colliders.
import {fieldFlags} from './field-art-flags.js';
import * as T from 'three';
import {sluiceGeneratedSignsEnabled} from './sluice-generated-signs.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
export const sluiceFixturesEnabled=()=>fieldFlags().get('fieldSluiceFixtures')==='1';
let loader;const cache=new Map();
const attached=g=>{let p=g;while(p.parent)p=p.parent;return p.isScene;};
function read(name){
 if(!loader)loader=new GLTFLoader();
 if(!cache.has(name))cache.set(name,loader.loadAsync(new URL('./models/scenery/'+name+'.glb',import.meta.url).href).then(v=>v.scene).catch(e=>{cache.delete(name);throw e;}));
 return cache.get(name);
}
function mount(parent,asset,name){
 const p=asset.clone(true);p.name=name;
 p.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true;}});
 parent.add(p);return p;
}
function lights(parent,source,spots){
 source.updateMatrixWorld(true);const inv=source.matrixWorld.clone().invert();
 const layer=new T.Group();layer.name='Modeled Sluice work lanterns';
 source.traverse(o=>{if(!o.isMesh)return;const b=new T.InstancedMesh(o.geometry,o.material,spots.length);b.name='Work lantern | '+o.name;b.receiveShadow=true;b.castShadow=false;
 const mat=inv.clone().multiply(o.matrixWorld);
 spots.forEach(([x,z],i)=>b.setMatrixAt(i,new T.Matrix4().makeTranslation(x,0,z).multiply(mat)));b.instanceMatrix.needsUpdate=true;b.computeBoundingSphere();layer.add(b);
 });parent.add(layer);return layer;
}
export function mountSluiceFixtures(group,anchors,stock,spots){
 if(!sluiceFixturesEnabled())return null;
 const tasks={};
 function kit(key,names,hide,show){
  tasks[key]=Promise.all(names.map(read)).then(models=>{
   if(!attached(group))return false;
   if(models.some(m=>{let n=0;m.traverse(o=>{if(o.isMesh)n++;});return n===0;}))throw Error('Empty asset');
   show(models);for(const o of hide)o.visible=false;return true;
  }).catch(e=>{console.warn('Keeping original Sluice '+key,e);return false;});
 }
 kit('rails',['sluice-service-rails'],[stock.rails],([a])=>mount(group,a,'Modeled Sluice boardwalk rails'));
 kit('service',['sluice-service-west','sluice-service-east','sluice-service-lever','sluice-service-pedestal'],[...stock.west,...stock.east,...stock.lever,stock.pedestal],([a,b,c,d])=>{
  mount(anchors.west,a,'Modeled Sluice west crossing bar');mount(anchors.east,b,'Modeled Sluice east crossing bar');mount(anchors.lever,c,'Modeled Sluice lever');mount(group,d,'Modeled Sluice lever stand');
 });
 if(sluiceGeneratedSignsEnabled()){
   const status={state:'loading',kind:'ImageGen'};group.userData.sluiceGeneratedWayfinding=status;
   tasks.signs=read('sluice-wayfinding-signs-generated-v4').then(a=>({a,generated:true})).catch(()=>read('sluice-wayfinding-signs').then(a=>({a,generated:false}))).then(({a,generated})=>{if(!attached(group))return false;mount(group,a,'Modeled Sluice wayfinding signs');stock.signs.visible=false;status.state=generated?'ready':'fallback';return true;}).catch(e=>{status.state='stock';console.warn('Keeping original Sluice signs',e);return false;});
 }else kit('signs',['sluice-wayfinding-signs'],[stock.signs],([a])=>mount(group,a,'Modeled Sluice wayfinding signs'));
 kit('lamps',['sluice-post-lantern'],[stock.lamps],([a])=>lights(group,a,spots));
 return {ready:Promise.all(Object.entries(tasks).map(async([k,v])=>[k,await v])).then(Object.fromEntries),anchors,stock};
}
