import {loadFieldPaperScenes} from './field-shared-kit.js';
import {dressBrazierFlame} from './field-site-atmosphere.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
let pending;
const get=()=>{
  if(!pending){const loader=new GLTFLoader();
    const base=n=>new URL('./models/scenery/'+n+'.glb',import.meta.url).href;
    const optIn=new URLSearchParams(globalThis.location?.search||'').get('fieldSharedKit')==='1';
    pending=loadFieldPaperScenes(loader,{shared:base('field-cardboard-shared-kit'),frame:base('field-cardboard-pootal'),brazier:base('field-cardboard-brazier')},optIn).then(scenes=>scenes.map(scene=>{
      scene.traverse(o=>{if(o.isMesh)o.userData.modelAsset='field-paper-props';});return scene;
    })).catch(e=>{pending=null;throw e;});}
  return pending;
};
export async function dressFieldPootal(world,group,body,legacy){
  if(!['gauge','sluice'].includes(world.zone?.id)||world.editorMode||
    new URLSearchParams(globalThis.location?.search||'').get('fieldPaperProps')!=='1')return;
  const host=world.zoneGroup;
  const report={state:"loading",stock:legacy.length};group.userData.fieldPaperPropsStatus=report;
  try{
    const [frame,brazier]=await get();
    if(world.zoneGroup!==host||group.parent!==host)return;
    const a=frame.clone();a.name='Field Pootal | laminated paper frame';
    const b=[-1,1].map(side=>{const o=brazier.clone();o.name='Field Pootal | tin-card brazier';o.position.set(side*3.9,0,2.3);return o;});
    body.add(a,...b);
    legacy.forEach(o=>o.visible=false);
    group.userData.flames?.forEach(dressBrazierFlame);
    report.state="ready";report.stock=legacy.filter(o=>o.visible).length;
  }catch(err){report.state="stock";console.warn('Field portal art unavailable, retaining stock:',err)}
}
