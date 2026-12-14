import assert from 'node:assert/strict';
import * as T from 'three';
import {AJOL_TARGETS,AJOL_TREE_EDITS,AJOL_YARD,ajolToWorld,releaseAjolYard} from '../assets/ajol-layout.js';
import {buildAjolTrainingYard} from '../assets/ajol-training.js';
import {buildAjolTentInterior} from '../assets/ajol-tent.js';
const ce = new Map();
globalThis.HTMLElement=class extends EventTarget{};
globalThis.customElements={get:ce.get.bind(ce),define:ce.set.bind(ce)};
await import('../assets/world3d.js');
const W=ce.get('world-3d'),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const yAt=p=>p.x*.013+p.z*.024;
const v=Object.assign(new W(),{zone:{id:'hearth'},w:68,h:68,groundY:p=>v.ajolInterior?0:yAt(p),worldPos:(x,z)=>V(2*x-33,yAt({x:2*x-33,z:2*z-33}),2*z-33)});
const at=v.worldPos(AJOL_YARD.col,AJOL_YARD.row);
const samples=AJOL_TARGETS.map(([x,z])=>{const p=ajolToWorld(at,x,z,AJOL_YARD.face);return V(p.x,yAt(p),p.z);});
const yard=buildAjolTrainingYard(samples,{origin:at,face:AJOL_YARD.face,groundY:yAt});
assert.ok(yard.dummies[0].obj.position.distanceTo(yard.dummies[1].obj.position)>3);
assert.ok(yard.dummies.every(actor=>Math.cos(actor.obj.rotation.y)<.09&&Math.sin(actor.obj.rotation.y)>.98));
assert.equal(yard.group.children.filter(x=>x.name==='Sleeper contact').length,2);
assert.ok(yard.dummies[0].obj.children.some(a=>a.isMesh&&a.material.map));
const custom=new T.Object3D();custom.position.set(17,1,5);
const edits=AJOL_TREE_EDITS.map(t=>({id:t.id,obj:new T.Object3D()}));
edits.forEach((e,i)=>{const [x,z]=AJOL_TREE_EDITS[i].original;e.obj.position.set(x,3,z);});
const untouched={id:edits[0].id,obj:custom};
v.levelEntries=[...edits,untouched];const applied=new Map();
releaseAjolYard(v,(e,p)=>applied.set(e,p));
assert.equal(applied.size,3);assert.equal(applied.get(untouched),undefined);
for(const [e,p] of applied) assert.ok(Math.hypot(p.position[0]-e.obj.position.x,p.position[2]-e.obj.position.z)>3);
const room=buildAjolTentInterior();
assert.ok(room.canOccupy(room.spawn.x,room.spawn.z));
const steps=.16, queue=[[0,0]], seen=new Set(['0,0']);
for(let i=0;i<queue.length;i++){
 const [x,z]=queue[i];for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
  const k=[x+dx,z+dz],key=k.join(',');
  if(!seen.has(key)&&room.canOccupy(room.spawn.x+k[0]*steps,room.spawn.z+k[1]*steps)){seen.add(key);queue.push(k);}
 }
}
for(const f of room.features) assert.ok(queue.some(([x,z])=>Math.hypot(f.obj.position.x-room.spawn.x-x*steps,f.obj.position.z-room.spawn.z-z*steps)<f.radius));
room.dispose();
const place=V(13,.12,-13), camp=new T.Group(), scene=new T.Scene();scene.add(camp);camp.position.copy(place);
const outdoor=new T.Object3D();const actor=new T.Group();camp.add(outdoor,actor);actor.position.set(0,0,0);
Object.assign(v,{scene,zoneGroup:camp,playerObj:actor,controls:{target:V(),minDistance:7.5,maxDistance:24,update(){}},
 camera:{position:V(10,6,8)},renderer:{shadowMap:{}},clearTarget(){},mark(){},emit(){},say(msg){this.state.log=msg},
 state:{mode:'roam',zoneName:'A’jol',objective:'Road',hp:2,hpMax:80,stam:2,stamMax:90,focus:2,focusMax:100,flasks:0,flasksMax:2},
 interactables:[], enemies:[], resetMageCombat(){},move:{x:0,y:0}});
camp.position.set(0,0,0);outdoor.position.copy(place);actor.position.copy(place).add(V(0,0,2));
v.addInteract('tent','the tent','Enter',outdoor,3,()=>v.enterAjolTent());
const old=actor.position.clone();
v.interactAt();
assert.equal(v.state.inTent,true);assert.equal(v.ajolInterior.group.parent,scene);assert.equal(camp.visible,false);
assert.ok(v.freeAt(0,0));assert.equal(v.freeAt(100,100),false);assert.equal(v.groundY(actor.position),0);
const to=id=>actor.position.copy(v.interactables.find(f=>f.id===id).obj.getWorldPosition(V()));
to('bed');v.interactAt();assert.deepEqual(['hp','stam','focus','flasks'].map(k=>v.state[k]),[80,90,100,2]);
to('library');v.interactAt();assert.match(v.state.log,/Annals/);
to('desk');v.interactAt();assert.match(v.state.log,/quill/);
let mapOpened=0;v.addEventListener('tent-map',()=>mapOpened++);
to('map');v.interactAt();assert.equal(mapOpened,1);
let ward=0;v.addEventListener('tent-wardrobe',()=>ward++);
to('wardrobe');v.interactAt();assert.equal(ward,1);
to('exit');v.interactAt();assert.equal(v.ajolInterior,null);assert.equal(camp.visible,true);assert.ok(actor.position.equals(old));
console.log('PASS: 3 selective tree edits, oriented targets and contact geometry, reachable tent fixtures and map interaction, room entry/rest/inspection/wardrobe/return.');
