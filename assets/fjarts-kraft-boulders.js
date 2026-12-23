import {fieldFlags} from './field-art-flags.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

let loadKit;
const modelUrl = new URL('./models/scenery/fjarts-kraft-boulders.glb', import.meta.url);
function boulderKit() {
  if (!loadKit) loadKit = new GLTFLoader().loadAsync(modelUrl.href).then(({scene}) => {
    scene.updateMatrixWorld(true);
    const pieces=[];
    scene.traverse(o => {
      if (!o.isMesh) return;
      const geometry=o.geometry.clone().applyMatrix4(o.matrixWorld);
      geometry.computeBoundingBox();
      const box=geometry.boundingBox, center=box.getCenter(new THREE.Vector3());
      geometry.translate(-center.x,0,-center.z);
      const size=box.getSize(new THREE.Vector3());
      if (Math.min(size.x,size.y,size.z)<=0) throw new Error('Degenerate boulder');
      pieces.push({name:o.name,geometry,material:o.material,width:Math.max(size.x,size.z),height:size.y});
    });
    if (pieces.length!==6) throw new Error('Incomplete boulder family');
    return pieces.sort((a,b)=>a.name.localeCompare(b.name));
  }).catch(err=>{loadKit=null;throw err;});
  return loadKit;
}

export async function dressFjartsBoulders(world, stock, placements) {
  if (world.realm?.id!=='fords' || !stock || !placements.length ||
      fieldFlags().get('paperFjartsRocks')!=='1') return;
  const zone=world.zoneGroup;
  try {
    const kit=await boulderKit();
    if (world.zoneGroup!==zone || stock.parent!==zone || zone.userData.fjartsRockBatches) return;
    const by=kit.map(()=>[]);
    const nestled=new Set((world.fjartsRockNests?.lips||[]).map(p=>p.x+','+p.y));
    for(const p of placements) {
      const x=Math.round(p.x*100), y=Math.round(p.y*100);
      const h=(Math.imul(x,73856093)^Math.imul(y,19349663))>>>0;
      by[h%kit.length].push(p);
    }
    const matrix=new THREE.Matrix4(), spin=new THREE.Quaternion(), scale=new THREE.Vector3(), yAxis=new THREE.Vector3(0,1,0);
    const batches=[];
    by.forEach((items,i)=>{
      if(!items.length) return;
      const p=kit[i], batch=new THREE.InstancedMesh(p.geometry,p.material,items.length);
      // Global geometry and material are deliberately retained by the standard realm cleanup.
      batch.userData.modelAsset='fjarts-kraft-boulders';
      batch.name='realm-kraft-rock-'+p.name;
      batch.receiveShadow=true;
      items.forEach((item,slot)=>{
        // Fit the original site without widening silhouettes into the trail.
        const factor=item.s*2.06/p.width, yFactor=Math.min(factor,item.s*1.23/p.height);
        let sink=.09;
        if(nestled.has(item.x+','+item.y)){
          // Seat the base farther into sloped banks without changing its footprint.
          const center=world.hAt(item.x,item.y), radius=Math.min(.63,item.s*.32);
          let low=center;
          for(let j=0;j<8;j++){
            const a=j*Math.PI*.25;
            low=Math.min(low,world.hAt(item.x+Math.cos(a)*radius,item.y+Math.sin(a)*radius));
          }
          sink=.19+Math.min(.16,Math.max(0,center-low)*.42);
        }
        const pos=world.worldPos(item.x,item.y,-sink);
        spin.setFromAxisAngle(yAxis,item.r);
        scale.set(factor,yFactor,factor);
        matrix.compose(pos,spin,scale);
        batch.setMatrixAt(slot,matrix);
      });
      batch.instanceMatrix.needsUpdate=true;
      batch.computeBoundingSphere();
      batches.push(batch);
    });
    zone.add(...batches);
    zone.userData.fjartsRockBatches=batches;
    stock.visible=false;
  } catch(err) {
    console.warn('Weeping Fjarts boulders retained stock art:',err);
  }
}
