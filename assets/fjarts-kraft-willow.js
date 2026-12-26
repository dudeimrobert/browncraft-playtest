import {fieldFlags} from './field-art-flags.js';
const URL_PATH=new URL('./models/scenery/fjarts-kraft-willow.glb',import.meta.url).href;
export const FJARTS_WILLOW_REVIEW={seed:20261221,bank:[9,51],legacy:[11.17,48.70]};
// One deterministic, local flora comparison. Never replace the existing batch.
export async function mountFjartsKraftWillow(world){
 const flags=fieldFlags();
 if(world.zone?.id!=='fords'||world.realm?.seed!==FJARTS_WILLOW_REVIEW.seed||
    world.editorMode||flags.get('paperFjartsWillow')!=='1')return null;
 const host=world.zoneGroup;
 const p=world.worldPos(...FJARTS_WILLOW_REVIEW.bank,-.04);
 if(!world.freeAt(p.x,p.z))return null;
 const {scene}=await world.gltfLoader.loadAsync(URL_PATH);
 let disposed=false;
 const gs=new Set(),ms=new Set(),ts=new Set(),images=new Set();
 scene.traverse(o=>{if(o.isMesh){gs.add(o.geometry);ms.add(o.material);o.castShadow=false;o.receiveShadow=true;}});
 const dispose=()=>{
  if(disposed)return;disposed=true;scene.removeFromParent();
  for(const g of gs)g.dispose();
  for(const m of ms){for(const t of Object.values(m))if(t?.isTexture)ts.add(t);m.dispose();}
  for(const t of ts){if(t.source?.data)images.add(t.source.data);t.dispose();}
  for(const im of images)im.close?.();
 };
 try{
  if(world.zoneGroup!==host||!host.parent||!world.isConnected){dispose();return null;}
  const bark=scene.getObjectByName('willow-bark'),leaves=scene.getObjectByName('willow-leaf-curtains');
  if(!bark?.isMesh||!leaves?.isMesh)throw new Error('Fjarts willow meshes not found');
  // Keep kraft edges, but mute the warmer A’jol brown and sage under Fjarts light.
  bark.material=bark.material.clone();leaves.material=leaves.material.clone();
  ms.add(bark.material);ms.add(leaves.material);
  bark.material.color.setHex(0xc2b8a3);leaves.material.color.setHex(0xb7c4a0);
  const ribbons=scene.getObjectByName('willow-broad-ribbons');if(ribbons?.isMesh)ribbons.material=leaves.material;
  for(const m of [bark.material,leaves.material]){
   m.customProgramCacheKey=()=> 'fjarts-kraft-willow-dusk-v2';
   m.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n totalEmissiveRadiance += 0.145 * diffuseColor.rgb;');
   };
  }
  scene.name='fjarts-kraft-willow';scene.position.copy(p);scene.rotation.y=Math.PI*.70;
  scene.scale.set(.91,.99,.91);host.add(scene);return {group:scene,dispose};
 }catch(e){dispose();throw e;}
}
