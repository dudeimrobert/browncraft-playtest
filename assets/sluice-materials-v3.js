// Pass 36. Art-only Sluice materials; only touches stock material identities.
// The dedicated GLB materials (gate, controls, planks, house and foliage) are
// deliberately excluded. Material identity and collision geometry remain intact.
import {fieldFlags} from './field-art-flags.js';
import * as T from 'three';
export const sluiceMaterialV3Enabled=()=>{
 const f=fieldFlags();
 return f.get('fieldPaperMaterials')==='1'&&f.get('fieldSluiceMaterialsV3')==='1';
};
const attached=o=>{while(o.parent)o=o.parent;return !!o.isScene;};
const file=(name,ext='jpg')=>new URL('./models/scenery/field-textures/sluice-v3-'+name+'.'+ext,import.meta.url);
const defs=[
 ['peat','peat',0xffffff,.013,0],
 ['moss','moss',0xffffff,.013,0],
 ['wet','waterlogged',0xd0d9ce,.011,0],
 ['path','path',0xffffff,.008,0],
 ['wood','kraft',0xffffff,.011,0],
 ['worn','kraft',0xd9c6ab,.011,0],
 ['dark','waterlogged',0xac9d8c,.009,0],
 ['iron','rust',0xb7b3a5,.005,.03],
 ['jade','jade',0xffffff,.005,.03],
 ['copper','brass',0xdac49b,.005,.04]
];
export function mountSluiceMaterialsV3(group,scene,mats,legacyFallback,loader=new T.TextureLoader()){
 if(!sluiceMaterialV3Enabled())return null;
 let active=true,mounted=false,textures=[],saved=[],uvs=[],pathSaved=null,road=null;
 const meta={state:'loading',materials:0,path:'pending',textures:0,bytesEstimate:0,draws:0,geometry:0};
 group.userData.sluiceMaterialsV3=meta;
 const baseNames=[...new Set(defs.map(a=>a[1]))];
 const requests=[...baseNames,'paper-fiber'];
 const load=(k)=>loader.loadAsync(file(k,k==='paper-fiber'?'png':'jpg').href).then(t=>{
  t.colorSpace=k==='paper-fiber'?T.NoColorSpace:T.SRGBColorSpace;
  t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=2;
  return t;
 });
 function restore(){
  for(const r of saved){Object.assign(r.m,{map:r.map,bumpMap:r.bumpMap,bumpScale:r.bumpScale,roughnessMap:r.roughnessMap,roughness:r.roughness,metalness:r.metalness});
   r.m.color.copy(r.color);if(r.paper===undefined)delete r.m.userData.fieldPaper;else r.m.userData.fieldPaper=r.paper;
   if(r.v3===undefined)delete r.m.userData.sluiceV3;else r.m.userData.sluiceV3=r.v3;r.m.needsUpdate=true;}
  for(const {uv,arr} of uvs){uv.array.set(arr);uv.needsUpdate=true;}
  saved=[];uvs=[];
  if(pathSaved){Object.assign(pathSaved.m,{map:pathSaved.map,bumpMap:pathSaved.bumpMap,bumpScale:pathSaved.bumpScale});pathSaved.m.needsUpdate=true;pathSaved=null;}
 }
 function release(){textures.forEach(x=>x.dispose());textures=[];}
 function projectUV(){
  // Legacy scene geometry is authored in local world coordinates since the
  // old batching pass already bakes mesh transforms. Preserve prior projection
  // scale (3.8m); choose the primary surface plane to keep grain legible.
  const known=new Map(defs.map(d=>[mats[d[0]],d[1]]));
  scene.traverse(o=>{
   if(!o.isMesh||!known.has(o.material))return;
   const p=o.geometry.attributes.position,n=o.geometry.attributes.normal,uv=o.geometry.attributes.uv;
   if(!p||!n||!uv||uv.count!==p.count)return;
   uvs.push({uv,arr:uv.array.slice()});
   const k=known.get(o.material),timber=k==='kraft'||k==='waterlogged';
   for(let i=0;i<p.count;i++){
    const nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i));
    uv.setXY(i,(nx>.65&&!timber?p.getZ(i):p.getX(i))/3.8,(ny>.65?p.getZ(i):p.getY(i))/3.8);
   }
   uv.needsUpdate=true;
  });
 }
 const ready=Promise.allSettled(requests.map(load)).then(results=>{
  textures=results.filter(v=>v.status==='fulfilled').map(v=>v.value);
  if(!active||!attached(group)){release();meta.state='detached';return false;}
  if(results.some(v=>v.status==='rejected')){release();meta.state='fallback';legacyFallback?.();return false;}
  try{
   const maps=new Map(requests.map((k,i)=>[k,results[i].value]));
   for(const [key,k,color,amp,metal] of defs){
    const m=mats[key];if(!m)continue;
    saved.push({m,map:m.map,bumpMap:m.bumpMap,bumpScale:m.bumpScale,roughnessMap:m.roughnessMap,roughness:m.roughness,metalness:m.metalness,color:m.color.clone(),paper:m.userData.fieldPaper,v3:m.userData.sluiceV3});
    m.map=maps.get(k);m.bumpMap=maps.get('paper-fiber');m.bumpScale=amp;m.roughnessMap=null;
    m.roughness=.97;m.metalness=metal;m.color.setHex(color);
    m.userData.fieldPaper=true;m.userData.sluiceV3=k;m.needsUpdate=true;
   }
   projectUV();mounted=true;
   scene.userData.ochreMaterials=true;
   Object.assign(meta,{state:'ready',materials:saved.length,textures:textures.length,
    // RGBA decoded textures with complete mipmap chain: conservative bound.
    bytesEstimate:Math.ceil(textures.length*512*512*4*4/3)});
   if(road)bindRoad(road);
   return true;
  }catch(e){restore();release();meta.state='fallback';legacyFallback?.();return false;}
 });
 function bindRoad(routeArt){
  if(!routeArt?.ready){meta.path='stock';return;}
  routeArt.ready.then(ok=>{
   if(!ok||!mounted||!active||!attached(group)){meta.path='existing';return;}
   const mesh=group.getObjectByName('Feathered Sluice swept mud tracks');
   if(!mesh?.material||!mats.path?.map){meta.path='existing';return;}
   const mm=mesh.material;
   pathSaved={m:mm,map:mm.map,bumpMap:mm.bumpMap,bumpScale:mm.bumpScale};
   mm.map=mats.path.map;mm.bumpMap=mats.path.bumpMap;mm.bumpScale=.008;mm.needsUpdate=true;
   meta.path='ready';
  }).catch(()=>{meta.path='existing';});
 }
 return {ready,attachPath(routeArt){road=routeArt;if(mounted)bindRoad(road);},dispose(){
  if(!active)return;active=false;mounted=false;restore();release();meta.state='disposed';
 }};
}
