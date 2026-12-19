import assert from 'node:assert/strict';
import * as T from 'three';
import {GUARDIAN_PATTERNS as patterns, guardianStats, enemyChallenge} from '../assets/guardian-encounters.js';
import {knight,ranksAt,fight} from './knight-balance.mjs';
const custom=new Map();
globalThis.HTMLElement=class {};
globalThis.customElements={get:k=>custom.get(k),define:(k,c)=>custom.set(k,c)};
await import('../assets/world3d.js');
const World=custom.get('world-3d');
for(const [region,cfg] of Object.entries(patterns)){
 for(const phase of [1,3])for(const moveOut of [false,true]){
  const w=Object.create(World.prototype), obj=new T.Object3D();
  obj.userData={arm:new T.Object3D(),ring:{material:{}}};
  const {hp,damage}=guardianStats(0);
  const foe={obj,guardianPattern:cfg,boss:true,bossMove:'boughSweep',engaged:true,home:obj.position.clone(),ai:'chase',cool:0,at:.6,hp:hp*(phase===1?.9:.3),hpMax:hp,damage,attackCycle:phase===1?2:2};
  let blows=0, slow=0;
  Object.assign(w,{playerObj:new T.Object3D(),enemies:[foe],zoneGroup:new T.Group(),state:{hp:99,mode:'fight'},tellRing:new T.Mesh(),
   groundY:()=>0,mark(){},popup(){},foes:()=>[foe],hurtPlayer(){blows++;},applySlow(t){slow=t;}});
  w.playerObj.position.set(0,0,2.7);
  w.enemyAI(.01,0);
  assert.equal(foe.ai,'bombChannel');
  assert.match(w.state.bossHud.status,new RegExp(cfg.cast));
  assert.equal(foe.bombField.userData.zones.length,cfg.shape==='line'?(phase===3?5:4):cfg.shape==='heart'?1:(phase===3?7:5));
  for(const z of foe.bombField.userData.zones)assert.equal(z.edge.geometry.parameters.outerRadius,z.radius);
  if(moveOut)w.playerObj.position.set(cfg.shape==='line'?3:8,0,0);
  let recovery=false;
  for(let i=0;i<240;i++){
   w.enemyAI(.02,i*.02);
   if(foe.ai==='bombRecover') recovery=true;
   if(recovery&&foe.ai==='chase')break;
  }
  assert.equal(blows,moveOut?0:1);
  assert.equal(slow,!moveOut&&region==='fords'?cfg.slow:0);
  assert.equal(foe.bombField,null);
  assert(recovery);
 }
}
assert.deepEqual([0,1,2].map(f=>guardianStats(f).hp),[540,783,1026]);
assert.deepEqual(enemyChallenge(0,false,'trail'),{hp:1,damage:1});
assert(enemyChallenge(1,true,'pocket').hp>enemyChallenge(1,true,'gate').hp);
const balance=[1,7,14].flatMap(level=>[1,1.45].map(gear=>{
 const player=knight(level,ranksAt(level));player.ap*=gear;
 const g=guardianStats(0), enemy={hp:g.hp,dmg:g.damage.reduce((a,b)=>a+b)/2,period:3,big:true};
 const noRead=fight(player,enemy,{skill:0}).margin, reads=fight(player,enemy,{skill:.65}).margin;
 assert(reads>noRead);
 return {level,attackPowerMultiplier:gear,faceTankMargin:+noRead.toFixed(2),counterplayMargin:+reads.toFixed(2)};
}));
assert(balance[0].faceTankMargin<1);
console.table(balance);
console.log('PASS: three Guardian casts, early and desperate phases, frozen warnings, safe exits, one hit, recovery cleanup and relative difficulty.');
