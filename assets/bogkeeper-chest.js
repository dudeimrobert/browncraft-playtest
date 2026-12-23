import {fieldFlags} from './field-art-flags.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const url=new URL('./models/scenery/bogkeeper-cardboard-v03.glb',import.meta.url);
let cached;
const requested=() => fieldFlags().get('paperFjartsChest')==='1';

function modelSource(){
  if(!cached){
    cached=new GLTFLoader().loadAsync(url.href).then(({scene,animations})=>{
      const track=animations.find(c=>c.name==='Cardboard Open')?.tracks.find(t=>t.name.endsWith('.quaternion'));
      let lid;
      scene.traverse(o=>{
        if(o.isMesh)o.userData.modelAsset='bogkeeper-cardboard-v03';
        if(o.name.includes('folded_lid'))lid=o;
      });
      if(!lid||!track||track.getValueSize()!==4||track.times.length<2)throw Error('Bogkeeper lid data incomplete');
      return {scene,track,lidName:lid.name};
    }).catch(error=>{cached=null;throw error;});
  }
  return cached;
}

export async function dressBogkeeperChests(world,realm,caches){
  if(realm.id!=='fords'||world.editorMode||!requested())return;
  const zone=world.zoneGroup;
  const chests=caches.filter(c=>c.kind==='chest');
  if(!chests.length)return;
  try{
    const {scene,track,lidName}=await modelSource();
    if(world.zoneGroup!==zone||world.realm!==realm||!world.isConnected)return;
    const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    for(const cache of chests){
      const root=cache.obj;
      if(root.parent!==zone||root.userData.bogkeeper)continue;
      const model=scene.clone();
      model.name='Bogkeeper’s Chest · cardboard v03';
      model.scale.setScalar(.62);
      model.position.y=.008;
      const lid=model.getObjectByName(lidName);
      const sampler=track.createInterpolant(), start=track.times[0], end=track.times[track.times.length-1];
      const pose=t=>lid.quaternion.fromArray(sampler.evaluate(t));
      let elapsed=0, playing=false;
      const anim={
        model,lid,
        open(){
          if(playing)return;
          if(reduced||cache.opened&&elapsed>=end-start){pose(end);return;}
          elapsed=0;playing=true;
        },
        tick(dt){
          if(!playing)return;
          elapsed=Math.min(end-start,elapsed+Math.max(0,dt));
          pose(start+elapsed);
          if(elapsed>=end-start)playing=false;
        }
      };
      if(cache.opened){elapsed=end-start;pose(end);}else pose(start);
      for(const part of root.children)part.visible=false;
      root.add(model);root.userData.bogkeeper=anim;
    }
  }catch(error){
    // Loading the art never gates spawning, interaction, or rewards.
    console.warn('Using original Fjarts chest art:',error);
  }
}
