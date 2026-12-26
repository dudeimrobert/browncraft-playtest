import {fieldFlags} from './field-art-flags.js';
import * as T from 'three';
import {GROVE_DENSITY_TREES,wantsPaperDensity} from './ajol-paper-density.js';
const URL_PATH = new URL('./models/scenery/ajol-paper-trees.glb', import.meta.url).href;
const VARIANTS = 6;
export async function mountAjolPaperTrees(world) {
  if(world.zone?.id!=='hearth'||world.editorMode||world.levelPreview||fieldFlags().get('paperTrees')!=='1') return null;
  const host=world.zoneGroup, entries=(world.levelEntries||[]).filter(e=>/^tree:\d+$/.test(e.id));
  const spots=world.ajolPaperTreeSpots;
  if(!spots?.length||entries.length!==spots.length) return null;
  const legacy=new Map(entries.flatMap(e=>e.batches||[]).map(b=>[b,b.visible]));
  if(!legacy.size) return null;
  const {scene}=await world.gltfLoader.loadAsync(URL_PATH);
  const group=new T.Group(), batches=[];
  group.name='ajol-paper-trees';
  let disposed=false;
  const setEnabled=(on)=>{if(disposed)return;group.visible=!!on;for(const [b,was] of legacy)b.visible=on?false:was;};
  const dispose=()=>{
    if(disposed)return;setEnabled(false);disposed=true;group.removeFromParent();
    const gs=new Set(),ms=new Set(),ts=new Set(),sources=new Set();
    for(const b of batches)b.dispose();
    scene.traverse(o=>{if(o.geometry)gs.add(o.geometry);for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(m)ms.add(m);});
    for(const m of ms){for(const v of Object.values(m))if(v?.isTexture)ts.add(v);m.dispose();}
    for(const t of ts){if(t.source?.data)sources.add(t.source.data);t.dispose();}
    for(const src of sources)src.close?.();for(const g of gs)g.dispose();
  };
  try {
    if(world.zoneGroup!==host||!host.parent||!world.isConnected){dispose();return null;}
    scene.updateMatrixWorld(true);
    const models=Array.from({length:VARIANTS},(_,i)=>{
      const root=scene.getObjectByName('tree-'+i),pieces=[];
      if(!root)throw Error('Missing paper tree variant '+i);
      root.traverse(o=>{if(o.isMesh&&!o.isSkinnedMesh)pieces.push(o);});
      const box=new T.Box3().setFromObject(root,true),h=box.max.y-box.min.y;
      if(!pieces.length||!Number.isFinite(h)||h<=.001)throw Error('Empty paper tree variant '+i);
      const pivot=root.getWorldPosition(new T.Vector3());
      const normalize=new T.Matrix4().makeScale(1/h,1/h,1/h).multiply(new T.Matrix4().makeTranslation(-pivot.x,-box.min.y,-pivot.z));
      return {pieces:pieces.map(p=>({geometry:p.geometry,material:p.material,matrix:normalize.clone().multiply(p.matrixWorld)})), slots:[]};
    });
    const up=new T.Vector3(0,1,0),q=new T.Quaternion(),sc=new T.Vector3();
    for(const e of entries){
      const slot=Number(e.id.slice(5));
      if(e.visible===false)continue;
      const [x,z,r]=spots[slot];
      const h=Math.max(4.6,Math.min(8.7,4.6+(r-.72)/.69*4.1));
      const hash=(x*92821+z*68917+slot*811)>>>0;
      const yaw=((hash>>>3)%360)*Math.PI/180;
      const canonical=new T.Matrix4().compose(world.worldPos(x,z,.01),q.setFromAxisAngle(up,yaw),sc.set(.91*h,h,.91*h));
      e.obj.updateMatrix();
      const matrix=e.obj.matrix.clone().multiply(e.base.clone().invert()).multiply(canonical);
      models[(slot*5+Math.floor(slot/6))%VARIANTS].slots.push({matrix,color:e.color});
    }
    const baseCount=models.reduce((n,m)=>n+m.slots.length,0);
    for(const model of models)model.baseCount=model.slots.length;
    if(wantsPaperDensity()){
      const occupied=entries.filter(e=>e.visible!==false).map(e=>e.obj.position);
      for(const [x,z,variant,h,yaw,width] of GROVE_DENSITY_TREES){
        const pos=world.worldPos(x,z,-.06);
        // Reject deep water and avoid doubled trunks after an authored layout edit.
        if(pos.y<-.39||occupied.some(p=>Math.hypot(p.x-pos.x,p.z-pos.z)<1.55))continue;
        const matrix=new T.Matrix4().compose(pos,q.setFromAxisAngle(up,yaw*Math.PI/180),sc.set(h*width,h,h*width));
        models[variant].slots.push({matrix,color:undefined});
        occupied.push(pos);
      }
    }
    for(let i=0;i<models.length;i++){
      const {pieces,slots}=models[i];if(!slots.length)continue;
      pieces.forEach((p,j)=>{
        const b=new T.InstancedMesh(p.geometry,p.material,slots.length);
        b.name='paper-tree-'+i+'-'+j;b.castShadow=false;b.receiveShadow=true;
        for(let k=0;k<slots.length;k++){
          const {matrix,color}=slots[k];b.setMatrixAt(k,matrix.clone().multiply(p.matrix));
          if(color)b.setColorAt(k,new T.Color(color));
        }
        if(b.instanceColor)b.instanceColor.needsUpdate=true;b.instanceMatrix.needsUpdate=true;
        b.computeBoundingBox();b.computeBoundingSphere();b.userData.baseCount=models[i].baseCount;b.userData.fullCount=slots.length;batches.push(b);group.add(b);
      });
    }
    const fullCount=models.reduce((n,m)=>n+m.slots.length,0);
    const setDensity=on=>{
      if(disposed)return;
      for(const b of batches)b.count=on?b.userData.fullCount:b.userData.baseCount;
      group.userData.instanceCount=on?fullCount:baseCount;
    };
    group.userData.addedCount=fullCount-baseCount;
    setDensity(true);
    group.userData.variantCount=models.filter(m=>m.slots.length).length;
    group.userData.drawBatches=batches.length;
    host.add(group);setEnabled(true);return {group,dispose,setEnabled,setDensity};
  }catch(e){dispose();throw e;}
}
