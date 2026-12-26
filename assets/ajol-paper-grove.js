import {fieldFlags} from './field-art-flags.js';
import * as T from 'three';
import {GROVE_DENSITY_CLUMPS,wantsPaperDensity} from './ajol-paper-density.js';
const URL_PATH = new URL('./models/scenery/ajol-paper-understory.glb', import.meta.url).href;
const KINDS = ['sedge','rust','ochre','fern','moss','leaves'];
const BANKS = [[15.22,7.25,-1],[18.96,7.53,1],[14.93,8.78,-1],[19.18,9.14,1],[15.35,10.34,-1],[18.86,10.87,1],[15.13,11.66,-1],[19.27,12.26,1],[15.18,12.91,-1]];
const DETAILS = [['sedge',.14,.07,1.28],['sedge',.46,-.19,.96],['fern',.39,.37,1.33],['moss',.09,-.24,1.05],['leaves',.29,.16,.92],['sedge',.69,.10,1.17]];
function freeGLTF(scene,batches){
  const gs=new Set(),ms=new Set(),ts=new Set();
  for(const b of batches)b.dispose();
  scene.traverse(o=>{if(o.geometry)gs.add(o.geometry);for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(m)ms.add(m);});
  for(const m of ms){for(const v of Object.values(m))if(v?.isTexture)ts.add(v);m.dispose();}
  for(const t of ts){t.dispose();t.source?.data?.close?.();} for(const g of gs)g.dispose();
}
export async function mountAjolPaperGrove(world){
  if(world.zone?.id!=='hearth'||world.editorMode||world.levelPreview||fieldFlags().get('paperGrove')!=='1')return null;
  const host=world.zoneGroup;
  const {scene}=await world.gltfLoader.loadAsync(URL_PATH);
  const group=new T.Group(), batches=[];
  group.name='ajol-paper-grove';
  let disposed=false;
  const dispose=()=>{if(disposed)return;disposed=true;group.removeFromParent();freeGLTF(scene,batches);};
  try{
    if(world.zoneGroup!==host||!host.parent||!world.isConnected){dispose();return null;}
    scene.updateMatrixWorld(true);
    const slots=new Map(KINDS.map(name=>[name,[]]));
    for(let i=0;i<BANKS.length;i++){
      const [x,z,sign]=BANKS[i];
      const details=[...DETAILS,[i%3===0?'ochre':'rust',.20,-.34,1.18+i%4*.05]];
      for(let j=0;j<details.length;j++){
        const [key,dx,dz,s]=details[j],p=world.worldPos(x+sign*dx,z+dz,.018);
        if(!world.freeAt(p.x,p.z))continue;
        slots.get(key).push([p,s,(i*1.701+j*2.233)%(Math.PI*2)]);
      }
    }
    const baseCounts=new Map([...slots].map(([name,positions])=>[name,positions.length]));
    if(wantsPaperDensity()) for(let i=0;i<GROVE_DENSITY_CLUMPS.length;i++){
      const [x,z,sign]=GROVE_DENSITY_CLUMPS[i];
      const seed=i*2.399;
      const additions=[
        ['sedge',.12,.04,1.51],['sedge',.49,-.28,1.38],['sedge',.73,.41,1.18],
        ['fern',.46,.31,1.53],['moss',.21,-.2,1.18],['leaves',.36,.08,1.02],
        [i%3===0?'rust':'ochre',.62,-.08,1.17]
      ];
      additions.forEach(([key,dx,dz,s],j)=>{
        const p=world.worldPos(x+sign*dx,z+dz,.018);
        if(!world.freeAt(p.x,p.z)||p.y<-.13) return;
        slots.get(key).push([p,s*(.93+.12*Math.sin(seed+j*2.38)),seed+j*1.79]);
      });
    }
    const mx=new T.Matrix4(),q=new T.Quaternion(),sc=new T.Vector3(),up=new T.Vector3(0,1,0);
    for(const [name,positions] of slots){
      const src=scene.getObjectByName(name);
      if(!src?.isMesh||src.isSkinnedMesh)throw new Error('Missing static paper grove mesh: '+name);
      if(!positions.length)continue;
      const b=new T.InstancedMesh(src.geometry,src.material,positions.length);
      batches.push(b);b.name='paper-grove-'+name;b.castShadow=false;b.receiveShadow=true;
      positions.forEach(([p,s,angle],i)=>{mx.compose(p,q.setFromAxisAngle(up,angle),sc.setScalar(s)).multiply(src.matrixWorld);b.setMatrixAt(i,mx);});
      b.instanceMatrix.needsUpdate=true;b.computeBoundingBox();b.computeBoundingSphere();b.userData.baseCount=baseCounts.get(name);b.userData.fullCount=positions.length;group.add(b);
    }
    const setDensity=on=>{
      if(disposed)return;
      for(const b of batches)b.count=on?b.userData.fullCount:b.userData.baseCount;
      group.userData.instanceCount=batches.reduce((n,b)=>n+b.count,0);
    };
    group.userData.addedCount=batches.reduce((n,b)=>n+b.userData.fullCount-b.userData.baseCount,0);
    setDensity(true);
    host.add(group);return {group,dispose,setDensity};
  }catch(e){dispose();throw e;}
}
