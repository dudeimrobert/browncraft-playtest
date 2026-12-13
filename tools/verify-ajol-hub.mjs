import assert from 'node:assert/strict';
import * as T from 'three';
import {buildAjolCamp,updateAjolCamp} from '../assets/ajol-camp.js';
import {buildAjolForge,tickAjolForge} from '../assets/ajol-forge.js';
import {buildAjolTrainingYard,hitAjolTrainingDummy,tickAjolTrainingDummy} from '../assets/ajol-training.js';
import {retroSize,normalizeRetro,makeRetroPass} from '../assets/retro-world.js';
const registry=new Map();
globalThis.HTMLElement=class{};globalThis.customElements={get:registry.get.bind(registry),define:registry.set.bind(registry)};
await import('../assets/world3d.js');
const W=registry.get('world-3d'), p=new T.Vector3();
const w=Object.assign(Object.create(W.prototype),{groundY:({x,z})=>.03*x+.015*z,zone:{id:'hearth'},playerObj:new T.Object3D()});
const camp=buildAjolCamp(w,p),forge=buildAjolForge(p,{groundAt:(x,z)=>w.groundY({x,z})});
assert.equal(forge.userData.anvil,forge);
updateAjolCamp(camp,.3);tickAjolForge(forge,new T.PerspectiveCamera(),.4);
const reset=()=>{};w.ajolCamp=camp;
for(const group of [camp,forge]){
 assert.ok(group.userData.hubSolids.length>=3);
 for(const b of group.userData.hubSolids)assert.ok([b.x,b.z,b.r].every(Number.isFinite));
 const box=new T.Box3().setFromObject(group);assert.ok(box.getSize(new T.Vector3()).y>2);
 assert.ok(JSON.stringify(group.userData).length>2);
}
const gs=camp.userData.hubSolids[0];w.playerObj.position.set(gs.x+gs.r+.9,0,gs.z);
assert.equal(w.hubClearStep(w.playerObj,gs.x,gs.z),false);
w.playerObj.position.set(gs.x,0,gs.z);assert.equal(w.hubClearStep(w.playerObj,gs.x+gs.r+.9,gs.z),true);
const {group,dummies}=buildAjolTrainingYard([new T.Vector3(-17,.1,17),new T.Vector3(-15,.11,17)],{groundY:p=>w.groundY(p)});
assert.equal(dummies.length,2);assert.ok(group.userData.hubSolids.length>=2);
w.state={mode:'roam',target:null};w.controls={};w.lockRing={};w.enemies=dummies;
w.playerObj.position.set(-17,0,20);
Object.assign(w,{talentDmg:(_,n)=>n,popup:reset,mark:reset,emit:reset});
w.selectTarget(dummies[0]);assert.equal(w.state.mode,'fight');assert.equal(w.lockOn,dummies[0]);
for(const d of dummies){
 const old=d.obj.position.clone();w.hurtFoe(d,9999,'#fff');assert.equal(d.hp,1);
 for(let i=0;i<36;i++)tickAjolTrainingDummy(d,1/60);
 assert.equal(d.hp,d.hpMax);assert.ok(d.obj.position.equals(old));assert.equal(d.lootable,false);
}
w.clearTarget();assert.equal(w.state.mode,'roam');assert.equal(w.lockOn,null);
assert.deepEqual(retroSize('fine',900,450),[416,208]);assert.deepEqual(retroSize('chunky',300,600),[128,256]);assert.equal(normalizeRetro('invalid'),'off');
const pass=makeRetroPass(), trace=[], defaultTarget={};const renderer={getRenderTarget:()=>defaultTarget,setRenderTarget:t=>trace.push(t),render:(s,c)=>trace.push([s,c])};
const scene=new T.Scene(), camera=new T.PerspectiveCamera();pass.draw(renderer,scene,camera,'fine',900,450);
assert.deepEqual([trace[0].width,trace[0].height],[416,208]);assert.equal(trace[2],defaultTarget);assert.notEqual(trace[3][0],scene);pass.dispose();
console.log('PASS: camp/forge geometry and footprints, two real dummy attack/regen/lock paths, and aspect-preserving reversible render targets.');
