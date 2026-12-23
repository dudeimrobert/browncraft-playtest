import {fieldFlags} from './field-art-flags.js';
import {mountFieldContactArt} from './field-contact-art.js';
// Small, noninteractive paper props tell the story of a once-working site.
// When a specific underlying fixture kit is unavailable, leave it bare.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const enabled=()=>fieldFlags().get('fieldWorksiteStory')==='1';
const cache=new Map();let loader;
function load(asset){
 loader??=new GLTFLoader();
 if(!cache.has(asset))cache.set(asset,loader.loadAsync(new URL('./models/scenery/'+asset+'.glb',import.meta.url).href).then(({scene})=>{
   let count=0;scene.traverse(o=>{if(o.isMesh)count++});if(!count)throw Error('Empty prop '+asset);return scene;
 }).catch(e=>{cache.delete(asset);throw e;}));
 return cache.get(asset);
}
const attached=g=>{let r=g;while(r.parent)r=r.parent;return r.isScene;};
const S=[{key:'repair',asset:'sluice-repair-wrap',pos:[-11.7,0,5.1],yaw:-.19},
 {key:'crate',asset:'sluice-keeper-crate',pos:[16.35,0,-1.2],yaw:.24}];
const G=[{key:'toolroll',asset:'gauge-relief-toolroll',pos:[-4.59,.96,-2.55],yaw:0,kit:'pressure',anchor:'relief'},
 {key:'tray',asset:'gauge-stonecutters-tray',pos:[10,1.5,-15.80],yaw:0,kit:'screens'}];
export function mountFieldWorksiteStory(group,region,fixtures){
 if(!enabled())return null;
 const list=region==='sluice'?S:region==='gauge'?G:[];
 const status={};const ready=Promise.all(list.map(async p=>{
   try{
      if(p.kit&&!(await fixtures?.ready)?.[p.kit])return [p.key,false];
      const source=await load(p.asset);
      if(!attached(group))return [p.key,false];
      const parent=p.anchor?fixtures.anchors[p.anchor]:group;
      if(!parent||!attached(parent))return [p.key,false];
      const prop=source.clone(true);prop.name='Worksite story | '+p.asset;
      prop.userData.asset=p.asset;prop.userData.storyScenic=true;
      prop.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true;}});
      // The relief pedestal shakes vertically during the native pressure cycle.
      // Author coordinates refer to its neutral position, so compensate for
      // the active shake on the point before converting to the mounted space.
      const v=new T.Vector3(...p.pos);
      if(p.anchor){v.y+=parent.position.y;group.updateWorldMatrix(true,true);parent.worldToLocal(group.localToWorld(v));}
      prop.position.copy(v);prop.rotation.y=p.yaw;
      parent.add(prop);mountFieldContactArt(prop);status[p.key]=prop;return [p.key,true];
   }catch(e){console.warn('Skipping scenic worksite prop '+p.asset,e);return [p.key,false];}
 })).then(Object.fromEntries);
 return {ready,status};
}
