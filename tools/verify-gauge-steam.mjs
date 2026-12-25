// Relief steam at the Siltworks: follows the wheel, blows away from the dial, stays off for reduced motion.
import assert from 'node:assert/strict';
import * as T from 'three';
globalThis.innerWidth=1280;
const {STEAM_JETS,STEAM_BURST,reliefSteam,mountReliefSteam}=await import('../assets/gauge-relief-steam.js');
const dial=[-3.95,2.6];
for(const {at,aim} of STEAM_JETS)assert(Math.sign(aim[0])===Math.sign(at[0]-dial[0]),'every jet blows away from the dial');
let spat=0;for(let t=0;t<7;t+=.05){const s=reliefSteam(t,false,Infinity);spat=Math.max(spat,s.spit);assert.equal(s.burst,0);}assert(spat>.9,'steam spits while the wheel is shut');
assert(reliefSteam(9,true,.3).burst>.9,'opening the wheel bursts');assert(reliefSteam(9,true,3).burst<reliefSteam(9,true,1).burst);
const done=reliefSteam(9,true,STEAM_BURST+1);assert.equal(done.burst,0);assert.equal(done.wisp,1);assert.deepEqual(reliefSteam(9,true,Infinity),done,'a restored save starts on the wisp, with no burst');
assert.deepEqual(reliefSteam(1,true,.3,true),{spit:0,burst:0,wisp:0});
const group=new T.Group(),steam=mountReliefSteam(group);assert.equal(group.children.length,1,'one draw');assert(steam.mesh.geometry.instanceCount<=80);
steam.update(3,true,.5);assert(steam.mesh.visible&&steam.uniforms.open.value===1);steam.update(3,true,.5,true);assert.equal(steam.mesh.visible,false);
globalThis.matchMedia=()=>({matches:true});steam.update(3,true,.5);assert.equal(steam.mesh.visible,false);delete globalThis.matchMedia;
steam.dispose();assert.equal(group.children.length,0);globalThis.innerWidth=390;const small=mountReliefSteam(group);assert(small.mesh.geometry.instanceCount<50,'phones draw less');small.dispose();
console.log('PASS: relief steam, spit, burst, wisp, clear of the dial, reduced motion.');
