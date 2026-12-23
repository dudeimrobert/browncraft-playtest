// Optional Pass 34 shell + enclosed facade validation. Both authored in Blender.
// No new collision/raycast sites or world anchor changes.
import {fieldFlags} from './field-art-flags.js';
import * as T from 'three';
const definitions={
 shell:{asset:'sluice-keeper-shell-v3',min:[-3.4671933651,-.0879999995,-4.5409998894],max:[3.4671933651,3.9142887592,.6549999714],triangles:16014,groups:10},
 front:{asset:'field-keeper-front-v3',min:[-2.9113790989,0,-.1049999967],max:[2.9049999714,2.7799999714,.4600000083],triangles:3032,groups:10}
};
export const keeperExteriorV3Enabled=()=>fieldFlags().get('fieldSluiceKeeperExteriorV3')==='1';
export function verifyKeeperExteriorV3(scene,kind){
 const d=definitions[kind];if(!d||!scene)throw new Error('Invalid keeper exterior V3 kind');
 scene.updateMatrixWorld(true);
 const box=new T.Box3().setFromObject(scene,true),actual=[box.min.toArray(),box.max.toArray()];
 if(actual.some((p,i)=>p.some((v,j)=>!Number.isFinite(v)||Math.abs(v-[d.min,d.max][i][j])>.0001)))throw new Error('Keeper exterior V3 bounds changed');
 let triangles=0;const groups=[];
 scene.traverse(o=>{if(!o.isMesh)return;
  const geo=o.geometry;triangles+=(geo.index?.count??geo.attributes.position.count)/3;
  for(const m of Array.isArray(o.material)?o.material:[o.material])groups.push(m.name);
  o.userData.modelAsset=d.asset;
 });
 if(triangles!==d.triangles||groups.length!==d.groups||new Set(groups).size!==groups.length||groups.some(m=>!m.startsWith('Keeper V3 | ')))throw new Error('Keeper exterior V3 triangle/material groups changed');
 return {actual,groups,triangles};
}
// Called after shell resolution. Falls back to the compatible older enclosed façade
// if either asset is unavailable. Legacy mode does not request the new GLB.
export async function loadKeeperFrontForShell(load,hut){
 if(keeperExteriorV3Enabled()&&hut?.userData?.paperShellStatus?.mode==='v3'){
  try{
   const model=await load('field-keeper-front-v3');
   const stats=verifyKeeperExteriorV3(model,'front');
   hut.userData.keeperFrontV3Status={mode:'v3',...stats};
   return model;
  }catch(e){console.warn('Keeper V3 facade unavailable; retaining approved facade',e);}
 }
 if(hut)hut.userData.keeperFrontV3Status={mode:'original'};
 return load('field-keeper-front');
}
