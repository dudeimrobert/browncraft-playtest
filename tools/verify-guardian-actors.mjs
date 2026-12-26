import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {GuardianActor,releaseGuardian,GUARDIANS} from '../assets/guardian-actor.js';
globalThis.ProgressEvent=class{constructor(type,props){Object.assign(this,props);}};
const original=GLTFLoader.prototype.loadAsync;
const loader=new GLTFLoader(),requests=[];
GLTFLoader.prototype.loadAsync=async function(url){
 requests.push(url);
 const data=await fs.readFile(new URL(url)),length=data.readUInt32LE(12),doc=JSON.parse(data.subarray(20,20+length));
 doc.materials=[];for(const m of doc.meshes)for(const p of m.primitives)delete p.material;
 doc.buffers[0].uri='data:application/octet-stream;base64,'+data.subarray(28+length).toString('base64');
 return loader.parseAsync(JSON.stringify(doc),'');
};
const custom=new Map();
globalThis.HTMLElement=class {};
globalThis.customElements={get:k=>custom.get(k),define:(k,c)=>custom.set(k,c)};
await import('../assets/world3d.js');
const World=custom.get('world-3d');
for(const [key,id] of Object.entries({guardianFords:'willowmourn',guardianSteppe:'vuldross',guardianEmber:'cindergut'})){
 const w=Object.create(World.prototype),camera=new THREE.PerspectiveCamera();camera.position.set(0,3,60);
 Object.assign(w,{zoneGroup:new THREE.Group(),camera,groundY:()=>0,mark(){},popup(){},say(){},closeCache:()=>false,playerObj:new THREE.Group(),
   state:{mode:'roam',hp:100},tellRing:new THREE.Mesh(),foes:()=>[],disengage(){},lockOn:null});
 const obj=w.buildGuardianRig(key);w.zoneGroup.add(obj);obj.scale.setScalar(1.72);
 const actor=obj.userData.guardianActor,lod=obj.userData.lod;
 const e={name:id,obj,boss:true,bossMove:'boughSweep',hp:100,hpMax:100,home:new THREE.Vector3(),engaged:true,ai:'chase',at:0,cool:0,wander:1,flash:0,lootable:true,lootId:id};
 w.enemies=[e];assert(lod.proxy.visible&&!lod.ready);assert(await obj.userData.guardianReady);await obj.userData.guardianTrueReady;
 assert(actor.forms.corrupted.root!==actor.forms.true.root);
 assert(lod.proxy.visible);w.updateModelLod(1000);assert(actor.object.visible===false);
 camera.position.set(0,3,8);w.updateModelLod(1500);assert(actor.object.visible&&!lod.proxy.visible);
 w.updateGuardianActor(e,.1,true);assert.equal(actor.clip,'walk');
 e.ai='boughWind';w.updateGuardianActor(e,.1,false);assert.equal(actor.clip,'attack');
 const attackT=actor.action.time;
 e.ai='boughStrike';w.updateGuardianActor(e,.1,false);assert(actor.action.time>attackT,'sweep clip must not restart');
 e.ai='bombChannel';e.channelDuration=2.5;w.updateGuardianActor(e,.1,false);assert.equal(actor.clip,'cast');assert.equal(actor.action.timeScale,GUARDIANS[id].castRelease/2.5);
 const castT=actor.action.time;e.ai='bombDrop';w.updateGuardianActor(e,.1,false);assert(actor.action.time>castT);
 e.ai='chase';e.guardianHitPending=true;w.updateGuardianActor(e,.1,false);assert.equal(actor.clip,'hit');
 e.hp=0;e.engaged=false;w.enemyAI(.1,0);assert.equal(actor.clip,'relieved');assert.equal(actor.form,'corrupted');
 // Looting early must not hide the healing transition or enable another loot.
 w.markCorpseLooted(id);assert(e.obj.visible);assert(!e.lootable&&e.looted);
 for(let i=0;i<60;i++)w.enemyAI(.1,i*.1);
 assert.equal(actor.form,'true');assert.equal(actor.clip,'relieved_idle');
 assert.equal(obj.rotation.z,0);assert.equal(obj.scale.x,1.72);assert.equal(obj.position.y,0);
 w.resetGuardianActor(e);assert.equal(actor.form,'corrupted');assert.equal(actor.clip,'idle');
 const actionT=actor.action.time;camera.position.set(0,0,60);w.updateModelLod(2000);w.updateGuardianActor(e,.25,false);
 assert.equal(actor.action.time,actionT);assert(!actor.puffs.mesh.visible);
 w.releaseGuardianActors();assert(actor.dead&&!actor.object.parent&&!actor.puffs.mesh.parent);
 await releaseGuardian(id);
 assert(requests.some(u=>u.endsWith(id+'-corrupted.glb'))&&requests.some(u=>u.endsWith(id+'-true.glb')));
 console.log('PASS:',id,'native clips, cast timing, continuous healing after loot, reset, LOD, dispose');
}
assert.equal(requests.length,6);assert(GUARDIANS.cindergut.height<GUARDIANS.vuldross.height&&GUARDIANS.cindergut.height<GUARDIANS.willowmourn.height);
// Delayed true form: retain the relieved corrupted pose until the second rig is ready.
const late=new GuardianActor('willowmourn');await late.prepare('corrupted');late.show('corrupted');late.play('relieved');
for(let i=0;i<60;i++)late.update(.1);
assert.equal(late.form,'corrupted');assert.equal(late.clip,'relieved');
await late.prepare('true');late.update(.1);assert.equal(late.form,'true');
for(let i=0;i<5;i++)late.update(.1);
assert.equal(late.clip,'relieved_idle');late.dispose();await releaseGuardian('willowmourn');
console.log('PASS: late true-model healing handoff');

GLTFLoader.prototype.loadAsync=original;
