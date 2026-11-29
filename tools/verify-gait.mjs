// Walk timing: the planted foot must stay planted. Measures foot slide for the 2.6 timing and the 2.7 distance-locked gait.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createSwampFrogRig} from '../assets/swamp-frog-rig.js';
import {poseFrogRigLocomotion} from '../assets/frog-rig.js';
globalThis.self=globalThis;globalThis.ProgressEvent=class{constructor(t,i){Object.assign(this,{type:t},i);}};
const world=await fs.promises.readFile(new URL('../assets/world3d.js',import.meta.url),'utf8');
const [,roam,fight]=world.match(/const ROAM_SPEED = ([\d.]+), FIGHT_SPEED = ([\d.]+)/).map(Number);
const report={};
for(const species of ['tree','toad']){
  const bytes=fs.readFileSync(new URL('../assets/models/'+(species==='tree'?'tree-frog.glb':'swamp-frog.glb'),import.meta.url));
  const size=bytes.readUInt32LE(12),data=JSON.parse(bytes.subarray(20,20+size).toString()),binary=bytes.subarray(28+size);
  delete data.images;delete data.textures;delete data.samplers;data.materials=[{}];for(const m of data.meshes)for(const p of m.primitives)p.material=0;
  data.buffers[0].uri='data:application/octet-stream;base64,'+binary.toString('base64');
  const asset=await new GLTFLoader().parseAsync(JSON.stringify(data),'');
  GLTFLoader.prototype.loadAsync=async()=>asset;
  const rig=await createSwampFrogRig({species}),SCALE=1.15,foot=rig.userData.bones.ball_l||rig.userData.bones.foot_l;
  rig.scale.setScalar(SCALE);
  const g=rig.userData.gait;assert(g.walk?.cycle>.5&&g.walk.cycle<3,'walk stride measured');assert(g.run?.cycle>1.5&&g.run.cycle<6,'run stride measured');assert(g.run.cycle>g.walk.cycle*1.5);
  // Fraction of the distance travelled that the planted foot skids across the ground.
  const slide=(speed,poseFn)=>{
    const dt=1/120,v=new THREE.Vector3(),samples=[];rig.position.set(0,0,0);
    for(let i=0,t=0;i<120*4;i++,t+=dt){rig.position.z+=speed*dt;poseFn(t,speed*dt);rig.updateMatrixWorld(true);foot.getWorldPosition(v);samples.push({y:v.y,z:v.z});}
    const tail=samples.slice(120),minY=Math.min(...tail.map(s=>s.y)),lift=Math.max(...tail.map(s=>s.y))-minY;let skid=0,planted=0;
    for(let i=1;i<tail.length;i++)if(tail[i].y-minY<lift*.2&&tail[i-1].y-minY<lift*.2){skid+=Math.abs(tail[i].z-tail[i-1].z);planted++;}
    return skid/(planted*speed*dt);
  };
  const row={walkCycle:+g.walk.cycle.toFixed(2),runCycle:+g.run.cycle.toFixed(2)};
  for(const [label,speed,old] of [['roam',roam,9],['fight',fight,6.2],['guard',fight*.4,6.2*.45]]){
    const before=slide(old,t=>rig.userData.poseNative('Walk',t,true));
    const after=slide(speed,(t,moved)=>poseFrogRigLocomotion(rig,{speed,moved,time:t,scale:SCALE}));
    row[label]={speed:+speed.toFixed(2),slideBefore:+before.toFixed(2),slideAfter:+after.toFixed(2),cadence:+(speed/(rig.userData.poseLocomotion({speed,moved:0,scale:SCALE}).cycle)).toFixed(2)};
    assert(after<.45,`${species} ${label}: planted foot skids ${(after*100).toFixed(0)}% of the distance`);
    assert(after<before*.5,`${species} ${label}: must at least halve the 2.6 foot slide`);
    assert(row[label].cadence<2.4,`${species} ${label}: ${row[label].cadence} steps cycles per second is frantic`);
  }
  // Standing still is the idle clip; a blocked body (no distance covered) does not pedal.
  const still=rig.userData.poseLocomotion({speed:0,moved:0,time:1,scale:SCALE});assert.equal(still.move,0);assert.equal(rig.userData.activeClip,'Idle_Sword');
  const a=rig.userData.poseLocomotion({speed:roam,moved:0,time:1,scale:SCALE}).phase,b=rig.userData.poseLocomotion({speed:roam,moved:0,time:2,scale:SCALE}).phase;assert.equal(a,b,'cycle advances only with distance');
  rig.userData.poseNative('Sword_Regular_A',.5);assert.match(rig.userData.activeClip,/Sword_Regular_A$/,'actions still take over the whole pose: '+rig.userData.activeClip);
  report[species]=row;
}
console.log('PASS: distance-locked gait — measured strides, planted feet, sane cadence, idle at rest, no pedalling against walls.',JSON.stringify(report));
