import {fieldFlags} from './field-art-flags.js';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {populateOrganicField} from './field-organic-land.js';
export const backswampEnabled=()=>fieldFlags().get('fieldBackswampFoliage')==='1';
// Art-only companion planting for the Pass 12 authored backswamp banks.
// Slots are written in the bank mesh's local space, which shares the authored
// Sluice root's coordinates before the static terrain is batched.
const TAU=Math.PI*2;
const LAND=[[-20,-8,-2,13],[5,19,-5,13]];
const DECK=[[-8,-3,0,5],[-10,-5,5,9],[-3,5,1,4],[-8,5,9,12]];
export const backswampForbidden=Object.freeze([...LAND,...DECK]);
const fract=n=>n-Math.floor(n);
const h=(a,b=0)=>fract(Math.sin(a*35.723+b*17.347+2.9)*19362.233);
const distRect=(x,z,[a,b,c,d])=>Math.hypot(Math.max(a-x,0,x-b),Math.max(c-z,0,z-d));
const ALL=['reed-0','reed-1','reed-2','moss','fern'];
const WATER=-.55, MARGIN=.66;
const footprint=(k)=>k==='moss'?.49:.67;
const gridR=[.39,.62,.76,.50,.70,.29];
const directions=12;

/** Exact top hit of a local vertical ray. Bucket actual triangles once so
 * checking the full plant footprint does not rescan all 3,360 faces. */
function terrainHeight(bank){
 const pos=bank.geometry.getAttribute('position'),index=bank.geometry.index;
 if(!pos||!index)return ()=>null;
 const cell=1.8,bins=new Map(),key=(x,z)=>x+','+z,val=i=>[pos.getX(i),pos.getY(i),pos.getZ(i)];
 for(let i=0;i<index.count;i+=3){
   const [x,y,z]=val(index.getX(i)),[xx,yy,zz]=val(index.getX(i+1)),[xxx,yyy,zzz]=val(index.getX(i+2));
   const bx=xx-x,bz=zz-z,cx=xxx-x,cz=zzz-z,d=bx*cz-bz*cx;
   // Up-facing triangles only, as on actual FrontSide peat.
   if(d>=-1e-9)continue;
   const minX=Math.floor(Math.min(x,xx,xxx)/cell),maxX=Math.floor(Math.max(x,xx,xxx)/cell);
   const minZ=Math.floor(Math.min(z,zz,zzz)/cell),maxZ=Math.floor(Math.max(z,zz,zzz)/cell);
   const t=[x,y,z,bx,bz,cx,cz,1/d,yy-y,yyy-y];
   for(let x=minX;x<=maxX;x++)for(let z=minZ;z<=maxZ;z++){
      const k=key(x,z),bucket=bins.get(k);if(bucket)bucket.push(t);else bins.set(k,[t]);
   }
 }
 return (px,pz)=>{
    let highest=-Infinity;
    for(const [x,y,z,bx,bz,cx,cz,d,by,cy] of bins.get(key(Math.floor(px/cell),Math.floor(pz/cell)))||[]){
      const dx=px-x,dz=pz-z,u=(dx*cz-dz*cx)*d,v=(bx*dz-bz*dx)*d;
      if(u>=-1e-7&&v>=-1e-7&&u+v<=1+1e-7)highest=Math.max(highest,y+u*by+v*cy);
    }
    return highest===-Infinity?null:highest;
 };
}
export function sampleSluiceBackswamp(bank,islands,trees){
 if(!bank?.isMesh||!islands?.length)return [];
 const ground=terrainHeight(bank);
 const slots=[];
 for(const [i,{x,z,rLong,rShort,yaw}] of islands.entries()){
  const ca=Math.cos(yaw),sa=Math.sin(yaw);
  // Every island gets multiple reed pockets. Alternate islands gain a low accent.
  // Keep the camera readable: this texture lives below the root crowns.
  const count=(i%2===0||i>=11)?4:3;
  for(let j=0;j<count;j++){
   const k=(j===1&&i%3!==1)||(j===3&&i%2===0)?((i+j|0)%2===0?'moss':'fern'):ALL[(i+j*2)%3];
   const rad=footprint(k);
   for(let n=0;n<gridR.length*directions;n++){
    const a=(h(i,j)+n/ directions)*TAU, r=gridR[Math.floor(n/directions)];
    const u=Math.cos(a)*r*rLong,v=Math.sin(a)*r*rShort;
    const px=x+u*ca-v*sa,pz=z+u*sa+v*ca;
    if(backswampForbidden.some(q=>distRect(px,pz,q)<MARGIN+rad))continue;
    if(trees.some(([tx,tz,height])=>Math.hypot(tx-px,tz-pz)<rad+Math.max(.86,Math.min(1.75,height*.20))))continue;
    if(slots.some(s=>Math.hypot(s.x-px,s.z-pz)<footprint(s.k)+rad+.46))continue;
    const y=ground(px,pz);if(y===null||y<-.30||y>-.05)continue;
    // Require full conservative GLB footprint on dry peat, not just a center
    // that could leave the cluster's outer stems hanging over water.
    const edge=Array.from({length:32},(_,k)=>{const a=k*TAU/32;return ground(px+Math.cos(a)*rad,pz+Math.sin(a)*rad);});
    if(edge.some(v=>v===null||v<WATER+.19||Math.abs(v-y)>.13))continue;
    slots.push({x:px,z:pz,y:y-.027,s:k==='moss'?.18+h(i,j+4)*.07:k==='fern'?.29+h(i,j+4)*.11:.68+h(i,j+4)*.30,k,r:h(i,j+7)*TAU,island:i});
    break;
   }
  }
 }
 return slots;
}

// The actual approved near-field originals are unchanged. Only distant
// island accents use the Blender-derived reduced meshes. The whole kit must
// validate before it appears; if unavailable, use existing full model assets.
let lodCache;
const mounted=root=>{let g=root;while(g.parent)g=g.parent;return g.isScene;};
function loadLod(){
 if(!lodCache)lodCache=new GLTFLoader().loadAsync(new URL('./models/scenery/sluice-backswamp-lod.glb', import.meta.url).href).then(({scene})=>{
  scene.updateMatrixWorld(true);const mapped=new Map();
  scene.traverse(o=>{
   if(!o.isMesh||!ALL.includes(o.name))return;
   const geo=o.geometry.clone().applyMatrix4(o.matrixWorld);geo.computeBoundingBox();
   const bb=geo.boundingBox,size=bb.getSize(new T.Vector3()),center=bb.getCenter(new T.Vector3());
   if(size.y<.001||!size.toArray().every(Number.isFinite))throw Error('Invalid reduced plant bounds');
   geo.translate(-center.x,-bb.min.y,-center.z);
   mapped.set(o.name,{geo,size,material:o.material});
  });
  if(ALL.some(k=>!mapped.has(k)))throw Error('Incomplete reduced plant set');
  return mapped;
 }).catch(e=>{lodCache=null;throw e;});
 return lodCache;
}
export async function mountSluiceBackswamp(root,slots){
 const report={mode:'loading',slots:slots.length,islands:new Set(slots.map(s=>s.island)).size,instances:0,batches:0,triangles:0};
 root.userData.backswampArt=report;root.userData.backswampSlots=slots;
 const check=()=>{
  for(const o of root.children)if(o.isInstancedMesh){
   report.instances+=o.count;report.batches++;report.triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*o.count;
  }
 };
 try{
  const models=await loadLod();if(!mounted(root))return false;
  const pos=new T.Vector3(),q=new T.Quaternion(),axis=new T.Vector3(0,1,0),scale=new T.Vector3(),matrix=new T.Matrix4();
  for(const k of ALL){
   const selected=slots.filter(s=>s.k===k);if(!selected.length)continue;
   const {geo,size,material}=models.get(k),b=new T.InstancedMesh(geo,material,selected.length);
   b.name='Distant paper LOD | '+k;b.receiveShadow=true;b.castShadow=false;b.userData.modelAsset='sluice-backdrop-lod';
   for(const [i,p] of selected.entries()){
    const s=Math.min(p.s/size.y,(k==='moss'?.68:.94)/Math.max(size.x,size.z));
    scale.setScalar(s);pos.set(p.x,p.y,p.z);q.setFromAxisAngle(axis,p.r||0);matrix.compose(pos,q,scale);b.setMatrixAt(i,matrix);
   }
   b.instanceMatrix.needsUpdate=true;b.computeBoundingSphere();root.add(b);
  }
  report.mode='reduced';check();return report.instances===slots.length;
 }catch(e){
  if(!mounted(root))return false;
  for(const o of [...root.children]){if(o.isInstancedMesh)o.dispose();root.remove(o);}
  // Keep fallback cost below the full-detail dense arrangement. Every
  // island retains one or two of its approved plants if the LOD is absent.
  const counts=new Map(),fallback=slots.filter(p=>{const c=counts.get(p.island)??0;if(c>=((p.island%2===0||p.island>=11)?2:1))return false;counts.set(p.island,c+1);return true;});
  root.userData.backswampSlots=fallback;report.renderSlots=fallback.length;
  await populateOrganicField(root,'sluice',[],fallback);
  if(!mounted(root))return false;
  check();report.mode=report.instances===fallback.length?'approved fallback':'unavailable';
  return report.instances===fallback.length;
 }
}
