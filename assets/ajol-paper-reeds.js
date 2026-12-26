import {fieldFlags} from './field-art-flags.js';
import * as T from 'three';
const URL_PATH = new URL('./models/scenery/ajol-paper-reeds.glb', import.meta.url).href;
// A few irregular clusters complement the established shore sites on the north approach.
const BANKS = [
  [10.15,7.55,0,1.24],[11.74,7.32,2,.99],[12.74,7.58,1,1.1],
  [13.45,8.1,0,1.10],[14.12,8.64,2,.82],[13.12,9.46,1,.95],
  [12.02,10.31,0,.91],[14.13,11.72,2,.79],
  [24.7,7.25,1,1.08],[25.29,7.68,0,1.03],[26.14,8.18,2,.96],
];
export async function mountAjolPaperReeds(world){
  if(world.zone?.id!=='hearth'||world.editorMode||world.levelPreview||fieldFlags().get('paperReeds')!=='1')return null;
  const host=world.zoneGroup, owns=e=>e.obj?.parent===host;
  const entries=world.levelEntries.filter(owns);
  const oldReeds=entries.filter(e=>/^scenery:Reeds:/.test(e.id)&&e.obj.visible);
  const oldProps=entries.filter(e=>/^scenery:(Root mound|Mushrooms):/.test(e.id)&&e.obj.visible);
  const prior=new Map([...oldReeds,...oldProps].map(e=>[e.obj,e.obj.visible]));
  const {scene}=await world.gltfLoader.loadAsync(URL_PATH);
  const group=new T.Group(),batches=[];
  group.name='ajol-paper-reeds';
  let disposed=false;
  function setEnabled(on){
    if(disposed)return;
    group.visible=!!on;
    for(const [o,visible] of prior)o.visible=on?false:visible;
  }
  function dispose(){
    if(disposed)return;
    setEnabled(false);disposed=true;group.removeFromParent();
    const gs=new Set(),ms=new Set(),ts=new Set(),images=new Set();
    for(const b of batches)b.dispose();
    scene.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material)ms.add(o.material);});
    for(const m of ms){for(const t of Object.values(m))if(t?.isTexture)ts.add(t);m.dispose();}
    for(const t of ts){if(t.source?.data)images.add(t.source.data);t.dispose();}
    for(const im of images)im.close?.();
    for(const g of gs)g.dispose();
  }
  try{
    if(world.zoneGroup!==host||!host.parent||!world.isConnected){dispose();return null;}
    scene.updateMatrixWorld(true);
    // A soft reflected-light floor keeps the folded undersides legible in dusk.
    // Use each face’s dyed-paper albedo, not a flat or colored glow.
    const lit=new Set();
    const models=Array.from({length:3},(_,i)=>{
      const m=scene.getObjectByName('reed-'+i);
      if(!m?.isMesh||!m.geometry.attributes.color)throw new Error('Missing folded-paper reed '+i);
      if(!lit.has(m.material)){
        m.material.customProgramCacheKey=()=> 'ajol-reed-dusk-fill-v1';
        m.material.onBeforeCompile=shader=>{
          shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
            '#include <emissivemap_fragment>\n totalEmissiveRadiance += 0.22 * diffuseColor.rgb;');
        };
        lit.add(m.material);
      }
      return {m,slots:[]};
    });
    const up=new T.Vector3(0,1,0),q=new T.Quaternion(),scale=new T.Vector3(),positions=[];
    oldReeds.forEach((e,i)=>{
      e.obj.updateMatrix();
      const v=new T.Vector3().setFromMatrixPosition(e.obj.matrix);
      positions.push(v.clone());
      models[i%3].slots.push(e.obj.matrix.clone().multiply(new T.Matrix4().makeRotationY(i*2.399)));
    });
    let added=0;
    BANKS.forEach(([x,z,k,s],i)=>{
      const p=world.worldPos(x,z,.008);
      if(p.y<-.34||positions.some(o=>Math.hypot(p.x-o.x,p.z-o.z)<.82))return;
      positions.push(p.clone());added++;
      models[k].slots.push(new T.Matrix4().compose(p,q.setFromAxisAngle(up,.45+i*2.399),scale.setScalar(s)));
    });
    for(let i=0;i<models.length;i++){
      const {m,slots}=models[i];if(!slots.length)continue;
      const b=new T.InstancedMesh(m.geometry,m.material,slots.length);
      b.name='folded-paper-reed-'+i;b.castShadow=false;b.receiveShadow=true;
      slots.forEach((matrix,k)=>b.setMatrixAt(k,matrix.multiply(m.matrixWorld)));
      b.instanceMatrix.needsUpdate=true;b.computeBoundingBox();b.computeBoundingSphere();batches.push(b);group.add(b);
    }
    group.userData={clumps:oldReeds.length+added,replaced:oldReeds.length,added,hiddenProps:oldProps.length,batches:batches.length};
    host.add(group);setEnabled(true);return {group,dispose,setEnabled};
  }catch(error){dispose();throw error;}
}
