import {fieldFlags} from './field-art-flags.js';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
let cache,lodCache;
const BARK='mature-willow-bark',LEAF='mature-willow-papercuts';
const NEAR=[[-20.8,10.6,5.1],[-23,4.7,6.6],[-19.4,-3.1,5.7],[-14.4,-4.8,6.7],[-9.7,-5.3,5.1],[-8.3,-8.4,6.3],[5.7,-7.3,6],[9.6,-8.4,5.8],[15.1,-7.7,6.4],[18.8,-6.7,5.8],[21,-2.2,5.8],[21.5,4.8,6.8],[20.8,10.4,5.3]];
const tri=g=>(g.index?.count??g.attributes.position?.count??0)/3;
const sameBounds=(a,b)=>a.min.distanceTo(b.min)<1e-5&&a.max.distanceTo(b.max)<1e-5;
function normalize(geometry,center,box,size){
 geometry.translate(-center.x,-box.min.y,-center.z);geometry.scale(1/size.y,1/size.y,1/size.y);
 return geometry;
}
function source(){
 if(!cache)cache=new GLTFLoader().loadAsync(new URL('./models/scenery/fjarts-mature-willow.glb',import.meta.url).href).then(({scene})=>{
  scene.updateMatrixWorld(true);const box=new T.Box3().setFromObject(scene);const size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
  if(!Number.isFinite(size.y)||size.y<.1)throw Error('invalid willow');
  const pieces=[];scene.traverse(o=>{if(o.isMesh){
    const geometry=o.geometry.clone().applyMatrix4(o.matrixWorld);
    geometry.computeBoundingBox();const bounds=geometry.boundingBox.clone();
    pieces.push({name:o.name,geo:normalize(geometry,center,box,size),mat:o.material,bounds});
  }});
  if(pieces.length<1)throw Error('empty willow');
  return {pieces,box,size,center};
 }).catch(e=>{cache=null;throw e;});
 return cache;
}
function disposeCandidate(scene){
 const geometries=new Set(),materials=new Set(),textures=new Set();
 scene.traverse(o=>{if(o.isMesh){geometries.add(o.geometry);for(const m of [].concat(o.material??[])){materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}}});
 for(const t of textures)t.dispose();
 for(const m of materials)m.dispose();
 for(const g of geometries)g.dispose();
}
function reducedLeaf(original){
 if(!lodCache)lodCache=new GLTFLoader().loadAsync(new URL('./models/scenery/sluice-mature-willow-distant-lod.glb',import.meta.url).href).then(({scene})=>{
  let leaf;try{
   const bark=original.pieces.find(p=>p.name===BARK),full=original.pieces.find(p=>p.name===LEAF);
   if(original.pieces.length!==2||!bark||!full||tri(bark.geo)!==2190||tri(full.geo)!==3422)throw Error('unrecognized willow original');
   scene.updateMatrixWorld(true);const pieces=[];
   scene.traverse(o=>{if(o.isMesh)pieces.push(o);});
   const cb=pieces.find(p=>p.name===BARK),cl=pieces.find(p=>p.name===LEAF);
   if(pieces.length!==2||!cb||!cl||tri(cb.geometry)!==2190||tri(cl.geometry)!==2276)throw Error('unrecognized distant willow kit');
   if(!sameBounds(new T.Box3().setFromObject(scene),original.box))throw Error('distant willow bounds differ');
   leaf=cl.geometry.clone().applyMatrix4(cl.matrixWorld);
   leaf.computeBoundingBox();
   if(!sameBounds(leaf.boundingBox,full.bounds))throw Error('distant leaf bounds differ');
   for(const key of ['position','normal','uv']){
    const a=leaf.getAttribute(key);
    if(!a||!a.array.every(Number.isFinite))throw Error('distant leaf attribute missing or invalid');
   }
   return normalize(leaf,original.center,original.box,original.size);
  }catch(e){leaf?.dispose();throw e;}finally{disposeCandidate(scene);}
 }).catch(e=>{lodCache=null;throw e;});
 return lodCache;
}
function nativeSlots(slots){
 // The scene authors thirteen foreground slots in this exact order, followed by
 // the twenty-two original seeded horizon slots. Never change or guess them.
 return slots.length===35&&NEAR.every((p,i)=>p.every((v,j)=>slots[i]?.[j]===v))&&slots.every(p=>p.length===3&&p.every(Number.isFinite));
}
export function dressSluiceWillows(root,old,slots){
 const flags=fieldFlags();
 if(flags.get('fieldPaperTrees')!=='1')return;
 const requestLOD=flags.get('fieldWillowLOD')==='1'&&nativeSlots(slots);
 return source().then(async original=>{
  const {pieces}=original;
  let distant;
  if(requestLOD){
   try{distant=await reducedLeaf(original);}catch(e){console.warn('Keeping full-quality Sluice willow leaves',e);}
  }
  let host=root;while(host.parent)host=host.parent;if(!host.isScene)return;
  const m=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion(),scale=new T.Vector3(),up=new T.Vector3(0,1,0);
  const all=slots.map((_,i)=>i);
  const add=(geo,mat,indices,part)=>{
   const batch=new T.InstancedMesh(geo,mat,indices.length);batch.name='Sluice | paper willow family';batch.receiveShadow=true;batch.userData.modelAsset='sluice-paper-willow';batch.userData.willowPart=part;batch.userData.willowSlots=indices;
   indices.forEach((i,j)=>{const [x,z,h]=slots[i];p.set(x,-.20,z);scale.set(h*.80,h,h*.80);q.setFromAxisAngle(up,(i*2.399)%6.28);m.compose(p,q,scale);batch.setMatrixAt(j,m);});batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();root.add(batch);
  };
  for(const {name,geo,mat} of pieces){
   if(distant&&name===LEAF){
    add(geo,mat,all.slice(0,13),'near-leaves');add(distant,mat,all.slice(13),'distant-leaves');
   }else add(geo,mat,all,name===BARK?'bark':'full-leaves');
  }
  old.visible=false;root.userData.paperWillows=slots.length;
  root.userData.willowLOD={requested:requestLOD,active:!!distant,near:distant?13:slots.length,distant:distant?22:0};
  return root.userData.willowLOD;
 }).catch(e=>console.warn('Keeping original Sluice willows',e));
}
