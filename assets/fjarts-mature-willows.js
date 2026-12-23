import {fieldFlags} from './field-art-flags.js';
import * as T from 'three';
const URL_PATH=new URL('./models/scenery/fjarts-mature-willow.glb',import.meta.url).href;
export async function mountFjartsMatureWillows(world){
 const flags=fieldFlags();
 if(world.zone?.id!=='fords'||world.editorMode||flags.get('paperMatureWillows')!=='1')return null;
 const host=world.zoneGroup,realm=world.realm;
 const old=host.children.filter(o=>o.isInstancedMesh&&o.name.startsWith('realm-willow-'));
 const prior=new Map(old.map(o=>[o,o.visible]));
 const mature=realm.props.filter(p=>p.k==='willow'),junior=realm.props.filter(p=>p.k==='willowLow').map(p=>({...p,s:p.s*.72}));
 const slots=[...mature,...junior];if(!old.length||old.some(o=>o.count!==slots.length))return null;
 const {scene}=await world.gltfLoader.loadAsync(URL_PATH);
 const group=new T.Group(),batches=[];group.name='fjarts-mature-willows';
 const gs=new Set(),ms=new Set(),tx=new Set(),images=new Set();
 scene.traverse(o=>{if(o.isMesh){gs.add(o.geometry);ms.add(o.material);}});
 let disposed=false;
 const setEnabled=on=>{if(disposed)return;group.visible=!!on;for(const [o,v] of prior)o.visible=on?false:v;};
 const dispose=()=>{
  if(disposed)return;setEnabled(false);disposed=true;group.removeFromParent();
  for(const b of batches)b.dispose();
  for(const g of gs)g.dispose();
  for(const m of ms){for(const v of Object.values(m))if(v?.isTexture)tx.add(v);m.dispose();}
  for(const t of tx){if(t.source?.data)images.add(t.source.data);t.dispose();}
  for(const image of images)image.close?.();
 };
 try{
  if(world.zoneGroup!==host||world.realm!==realm||!host.parent||!world.isConnected){dispose();return null;}
  const pieces=['mature-willow-bark','mature-willow-papercuts'].map(name=>scene.getObjectByName(name));
  if(pieces.some(p=>!p?.isMesh))throw new Error('Incomplete mature willow');
  scene.updateMatrixWorld(true);
  const box=new T.Box3().setFromObject(scene,true),size=box.getSize(new T.Vector3());
  if(![size.x,size.y,size.z].every(n=>Number.isFinite(n)&&n>.01))throw new Error('Invalid mature willow bounds');
  // Preserve the model-space trunk pivot. Limit canopy breadth relative to the
  // legacy tree, so a larger-looking silhouette doesn't widen into the route.
  const normalize=new T.Matrix4().makeScale(Math.min(1/size.y,.89/size.x),1/size.y,Math.min(1/size.y,.99/size.z))
   .multiply(new T.Matrix4().makeTranslation(0,-box.min.y,0));
  pieces.forEach((p,i)=>{
   const mat=p.material.clone();ms.add(mat);
   mat.color.setHex(i===0?0xc2b8a3:0xb7c4a0);
   mat.customProgramCacheKey=()=> 'fjarts-mature-kraft-dusk-v2';
   mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n totalEmissiveRadiance += .165 * diffuseColor.rgb;');
   };
   const b=new T.InstancedMesh(p.geometry,mat,slots.length);
   b.name='mature-paper-'+i;b.castShadow=false;b.receiveShadow=true;
   const part=normalize.clone().multiply(p.matrixWorld),m=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0),s=new T.Vector3();
   slots.forEach((it,k)=>{
    const h=6.8*it.s,wob=.9+((k*37)%20)/100;
    m.compose(world.worldPos(it.x,it.y,.01),q.setFromAxisAngle(up,it.r),s.set(h*wob,h,h*(1.9-wob)));
    b.setMatrixAt(k,m.multiply(part));
   });
   b.instanceMatrix.needsUpdate=true;b.computeBoundingBox();b.computeBoundingSphere();batches.push(b);group.add(b);
  });
  group.userData={count:slots.length,mature:mature.length,lower:junior.length,batches:batches.length};
  host.add(group);setEnabled(true);return {group,dispose,setEnabled};
 }catch(e){dispose();throw e;}
}
