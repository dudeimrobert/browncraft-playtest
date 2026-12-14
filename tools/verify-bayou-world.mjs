import {bayouPierLead} from '../assets/bayou-boardwalk.js';
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildBayouMarketScene,GULLET_PORT_RETURN,BAYOU_DECK} from '../assets/bayou-market-scene.js';
import {STILLWATER_PIER,bayouDeckHeight,bayouClearStep} from '../assets/bayou-boardwalk.js';
const center=new T.Vector3(15,1.05,-3);
const market=buildBayouMarketScene(center);market.group.updateMatrixWorld(true);
assert.deepEqual(market.stalls.map(f=>f.id),['exchange','supplies','salvage','charms','ledger']);
assert.ok(market.group.children.length>2);
const xyz=new T.Vector3();
for(const s of market.stalls){
  s.obj.getWorldPosition(xyz);
  const grid=[(xyz.x+33)/2,(xyz.z+33)/2];
  assert.equal(bayouDeckHeight(...grid),1.05,s.id);
  assert.ok(bayouClearStep(market,{x:-50,z:-50},xyz.x,xyz.z),s.id);
}
const deck=(x,z)=>bayouDeckHeight((x+33)/2,(z+33)/2)!==null;
const fresh={x:-60,z:-60};
const reachable=(x,z)=>deck(x,z)&&bayouClearStep(market,fresh,x,z);
const [[ax,az],[bx,bz]]=GULLET_PORT_RETURN;
assert.ok(market.colliders.some(c=>!c.segment&&c.z===bz&&Math.abs(c.x-c.w/2+.06-bx)<1e-8),'Port rope shares its end post');
assert.ok(!bayouClearStep(market,fresh,center.x+(ax+bx)/2,center.z+(az+bz)/2),'Return rail blocks its exact footprint');
assert.ok(bayouClearStep(market,fresh,center.x-14.10,center.z+5.70),'Obsolete rail no longer cuts through the pier approach');
const rugs=[];
market.group.traverse(o=>{if(o.material?.map?.name==='Gullet · stitched aisle weave')rugs.push(o);});
assert.equal(rugs.length,1);
rugs[0].geometry.computeBoundingBox();
const carpet=rugs[0].geometry.boundingBox;
assert.ok(carpet.max.x-carpet.min.x>(BAYOU_DECK.maxX-BAYOU_DECK.minX)*.83&&carpet.max.z-carpet.min.z>2.7);
assert.ok(carpet.min.x>BAYOU_DECK.minX&&carpet.max.x<BAYOU_DECK.maxX);
for(let x=carpet.min.x+.35;x<carpet.max.x;x+=.15){
 assert.ok(bayouClearStep(market,fresh,center.x+x,center.z+.55),'Runner center is unobstructed');
}
const delta=.20, start=new T.Vector3().setFromMatrixPosition(market.entry.matrixWorld);
const todo=[[0,0]],visited=new Set(['0,0']);
assert(reachable(start.x,start.z));
for(let i=0;i<todo.length;i++){
 const [x,z]=todo[i];
 for(const [dx,dz] of [[0,-1],[0,1],[1,0],[-1,0]]){
  const a=x+dx,b=z+dz,key=a+','+b;
  if(!visited.has(key)&&reachable(start.x+a*delta,start.z+b*delta)){visited.add(key);todo.push([a,b]);}
 }
}
for(const s of market.stalls){
 s.obj.getWorldPosition(xyz);
 assert(todo.some(([x,z])=>Math.hypot(start.x+x*delta-xyz.x,start.z+z*delta-xyz.z)<s.radius*.65),s.id+' is reachable');
}
const a=STILLWATER_PIER[0],b=STILLWATER_PIER.at(-1);
let last=0;
for(let i=0;i<=80;i++){
 const t=i/80,h=bayouDeckHeight(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t);
 assert(h!==null&&h>=last-1e-6);last=h;
}
assert.equal(last,1.05);
assert.equal(bayouDeckHeight(20,10),null);
let faces=0,meshes=0;
market.group.traverse(o=>{if(!o.isMesh)return;meshes++;const a=o.geometry.attributes.position;assert(Array.from(a.array).every(Number.isFinite));faces+=(o.geometry.index?.count||a.count)/3;});
assert(faces<56000&&meshes<85, `Market budget: ${faces} triangles and ${meshes} meshes`);
console.log(`PASS: continuous slope, five approachable counters, solid rail/counter footprints and finite geometry (${Math.round(faces)} tris, ${meshes} meshes).`);
// Exercise the real travel entry point, not only the destination selector.
const tags=new Map();
globalThis.HTMLElement=class extends EventTarget{};
globalThis.customElements={get:id=>tags.get(id),define:(id,c)=>tags.set(id,c)};
await import('../assets/world3d.js');
const W=tags.get('world-3d'),w=new W(),calls=[];
Object.assign(w,{zone:{id:'fords',name:'Weeping Fjarts'},state:{mode:'roam',pootalDialog:{},pootalKeys:{},bossKills:{}},
 atPootal:()=>true,setPaused(on){this.paused=on;},
 async buildZone(z,dir){this.zone=z;calls.push([z.id,dir]);},storyObjective(){},saveProgress(){}});
await w.traversePootal('stillwater');
assert.equal(w.zone.id,'stillwater');assert.deepEqual(calls,[['stillwater','pootal']]);assert.equal(w.paused,false);
w.state.pootalDialog={};
await w.traversePootal('hearth');
assert.equal(w.zone.id,'hearth');assert.deepEqual(calls,[['stillwater','pootal'],['hearth','pootal']]);
const booth=market.stalls.find(s=>s.id==='ledger');
w.state.pootalDialog=null;w.state.interact=null;w.zone={id:'stillwater'};w.interactables=[];
w.playerObj=new T.Object3D();w.playerObj.position.copy(booth.obj.getWorldPosition(new T.Vector3()));
w.addInteract('bayou-ledger',booth.name,'Browse',booth.obj,booth.radius,()=>calls.push('browsed'));
w.interactAt();assert.equal(calls.at(-1),'browsed');
w.playerObj.position.set(0,0,0);w.interactAt();assert.equal(w.state.interact,null);
console.log('PASS: actual world travel guard enters Stillwater and returns to A’jol; only nearby counter opens.');

const leadStart=bayouPierLead(11.2,22.5),leadMiddle=bayouPierLead(14.6,19.75);
assert.equal(leadStart,1);assert.equal(leadMiddle,1);
assert.ok(bayouPierLead(18,17)<.7);
assert.equal(bayouPierLead(24,15),0);
assert.equal(bayouPierLead(11.2,19),0);
let previous=1;
for(let i=51;i<=120;i++){
 const f=i/100,v=bayouPierLead(11.2+6.8*f,22.5-5.5*f);
 assert.ok(v<=previous+1e-9&&previous-v<.055);
 previous=v;
}
console.log('PASS: pier camera lead holds and tapers continuously without affecting land or deck.');
