import {fieldFlags} from './field-art-flags.js';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {keeperExteriorV3Enabled,verifyKeeperExteriorV3} from './sluice-keeper-exterior-v3.js';
// Validate actual exported shell geometry without fetching both variants.
// Exact approved local-space bounds, seven material group names, and
// known triangle totals come from the independent GLB verifier.
const bounds=[[-3.5564308166503906,-.10000000149011612,-4.5450005531311035],[3.5564308166503906,3.919999599456787,.684999942779541]];
const materials=['Amber waxed window','Dry torn edge','Grey weathered carton','Oxidized brass marker','Painted folded green paper','Soggy dyed kraft','Tidewater ink on paper'];
const expected={lod:32172,original:48300};
const pending=new Map();
function verifyShell(scene,mode){
 if(mode==='v3')return verifyKeeperExteriorV3(scene,'shell');
 scene.updateMatrixWorld(true);
 const b=new T.Box3().setFromObject(scene,true),actual=[b.min.toArray(),b.max.toArray()];
 if(actual.some((p,i)=>p.some((v,j)=>!Number.isFinite(v)||Math.abs(v-bounds[i][j])>.0001)))throw Error('Keeper shell bounds changed');
 const groups=[];let triangles=0;
 scene.traverse(o=>{if(!o.isMesh)return;
  const geo=o.geometry;triangles+=(geo.index?.count??geo.attributes.position.count)/3;
  for(const m of Array.isArray(o.material)?o.material:[o.material])groups.push(m.name);
  o.userData.modelAsset='sluice-keeper-shell';
 });
 if(triangles!==expected[mode]||groups.length!==materials.length||[...groups].sort().some((n,i)=>n!==materials[i]))throw Error('Keeper shell material or triangle groups changed');
 return {actual,groups,triangles};
}
function loadShell(useLOD,useV3){
 const key=useV3?'v3-'+useLOD:useLOD;
 if(pending.has(key))return pending.get(key);
 const loader=new GLTFLoader();
 const load=async(mode)=>{const asset=mode==='v3'?'sluice-keeper-shell-v3':mode==='lod'?'sluice-keeper-shell-lod':'sluice-keeper-shell';
  const g=await loader.loadAsync(new URL('./models/scenery/'+asset+'.glb',import.meta.url).href);
  return {model:g.scene,mode,...verifyShell(g.scene,mode)};
 };
 const legacy=()=>useLOD?load('lod').catch(e=>{console.warn('Keeper shell LOD unavailable; retaining approved shell',e);return load('original');}):load('original');
 const task=(useV3?load('v3').catch(e=>{console.warn('Keeper shell V3 unavailable; retaining approved shell',e);return legacy();}):legacy()).catch(e=>{pending.delete(key);throw e;});
 pending.set(key,task);return task;
}
export function dressKeeperShell(hut,old){
 const flags=fieldFlags(),useLOD=flags.get('fieldKeeperShellLOD')==='1',useV3=keeperExteriorV3Enabled();
 if(flags.get('fieldPaperHut')!=='1'&&flags.get('fieldKeeperInterior')!=='1')return Promise.resolve(false);
 const report={state:'loading',mode:'stock',requestedLOD:useLOD,requestedV3:useV3};
 hut.userData.paperShellStatus=report;
 return loadShell(useLOD,useV3).then(({model,mode,actual,groups,triangles})=>{
  if(!hut.parent?.parent)return false;
  const o=model.clone();o.name='Keeper hut | corrugated shell';hut.add(o);
  old.visible=false;hut.userData.paperShell=true;
  Object.assign(report,{state:'ready',mode,triangles,bounds:actual,materials:groups,stockVisible:old.visible});return true;
 }).catch(e=>{Object.assign(report,{state:'stock',mode:'stock',stockVisible:old.visible});console.warn('Keeping original keeper shell',e);return false;});
}
