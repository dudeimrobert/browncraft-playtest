// Measures how far each locomotion clip travels per cycle, from planted-foot motion.
import fs from 'node:fs';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createSwampFrogRig} from '../assets/swamp-frog-rig.js';
globalThis.self=globalThis;globalThis.ProgressEvent=class{constructor(t,i){Object.assign(this,{type:t},i);}};
const out={};
for(const species of ['tree','toad']){
  const bytes=fs.readFileSync(new URL('../assets/models/'+(species==='tree'?'tree-frog.glb':'swamp-frog.glb'),import.meta.url));
  const size=bytes.readUInt32LE(12),data=JSON.parse(bytes.subarray(20,20+size).toString()),binary=bytes.subarray(28+size);
  delete data.images;delete data.textures;delete data.samplers;data.materials=[{}];for(const m of data.meshes)for(const p of m.primitives)p.material=0;
  data.buffers[0].uri='data:application/octet-stream;base64,'+binary.toString('base64');
  const asset=await new GLTFLoader().parseAsync(JSON.stringify(data),'');
  GLTFLoader.prototype.loadAsync=async()=>asset;
  const rig=await createSwampFrogRig({species});
  const b=rig.userData.bones,foot=b.ball_l||b.foot_l,v=new THREE.Vector3();
  out[species]={};
  for(const name of ['Walk','Jog','Run_Anime']){
    if(!rig.userData.animationNames.some(n=>n===name||n==='Tree_'+name))continue;
    const N=240,pts=[];
    for(let i=0;i<N;i++){rig.userData.poseNative(name,i/N);rig.updateMatrixWorld(true);foot.getWorldPosition(v);pts.push(v.clone());}
    const dur=rig.userData.poseNative&&(()=>{rig.userData.poseNative(name,0);return [...asset.animations].find(a=>a.name===name||a.name==='Tree_'+name)?.duration;})();
    const minY=Math.min(...pts.map(p=>p.y)),maxY=Math.max(...pts.map(p=>p.y));
    // Planted-foot speed: median fore-aft speed over samples where the foot is in the lowest 25% of its lift.
    const axis=['x','z'].map(a=>Math.max(...pts.map(p=>p[a]))-Math.min(...pts.map(p=>p[a])));const ax=axis[0]>axis[1]?'x':'z';
    const vel=[];for(let i=0;i<N;i++){const p=pts[i],q=pts[(i+1)%N];if(p.y-minY<(maxY-minY)*.25)vel.push(Math.abs(q[ax]-p[ax])*N/dur);}
    vel.sort((x,y)=>x-y);const speed=vel[Math.floor(vel.length/2)],stance=vel.length/N,cycle=speed*dur;
    out[species][name]={duration:+dur.toFixed(3),axis:ax,range:+(axis[ax==='x'?0:1]).toFixed(3),stance:+stance.toFixed(2),cycleDistance:+cycle.toFixed(3),speed:+speed.toFixed(3)};
  }
  const box=new THREE.Box3().setFromObject(rig);out[species].height=+(box.max.y-box.min.y).toFixed(2);
}
console.log(JSON.stringify(out,null,1));
