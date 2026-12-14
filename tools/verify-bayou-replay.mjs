import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inflateSync} from 'node:zlib';
import * as THREE from 'three';
import {bayouSnapshot,bayouTrade} from '../assets/bayou-market-adapter.js';
import {bayouPurseKey,readBayouPurse,writeBayouPurse} from '../assets/bayou-purse.js';
import {BAYOU_TIDE_MS} from '../assets/bayou-market.js';
import {ITEM_BY_ID,equip,stackRows} from '../assets/items.js';
import {withShippedRealmRefinements} from '../assets/level-project.js';
import {GULLET_STAIR_ID,GULLET_HATCH} from '../assets/bayou-stairwell.js';
import {GULLET_CENTER,STILLWATER_PIER} from '../assets/bayou-boardwalk.js';

const tags=new Map();
globalThis.HTMLElement=class extends EventTarget{};
globalThis.customElements={get:id=>tags.get(id),define:(id,type)=>tags.set(id,type)};
await import('../assets/world3d.js');
const W=tags.get('world-3d');

// Only asset I/O and WebGL-dependent dressing are stubbed. Decode the actual
// authored collision mask and feed its sampled RGB into World3D.buildGrid.
const png=readFileSync(new URL('../assets/mask-stillwater.png',import.meta.url));
const width=png.readUInt32BE(16),height=png.readUInt32BE(20),stride=width*3;
assert.deepEqual([...png.subarray(24,29)],[8,2,0,0,0],'Fixture uses standard RGB8 PNG');
const chunks=[];
for(let offset=8;offset<png.length;){
 const n=png.readUInt32BE(offset),type=png.toString('ascii',offset+4,offset+8);
 if(type==='IDAT')chunks.push(png.subarray(offset+8,offset+8+n));
 offset+=n+12;
}
const compressed=inflateSync(Buffer.concat(chunks)), pixels=Buffer.alloc(height*stride);
function paeth(a,b,c){
 const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);
 return pa<=pb&&pa<=pc?a:pb<=pc?b:c;
}
for(let y=0;y<height;y++){
 const filter=compressed[y*(stride+1)];
 assert.ok(filter>=0&&filter<=4);
 for(let x=0;x<stride;x++){
  const j=y*stride+x, a=x>=3?pixels[j-3]:0,b=y>0?pixels[j-stride]:0,c=y>0&&x>=3?pixels[j-stride-3]:0;
  const predictor=[0,a,b,(a+b)>>1,paeth(a,b,c)][filter];
  pixels[j]=compressed[y*(stride+1)+x+1]+predictor;
 }
}
const texLoad=THREE.TextureLoader.prototype.loadAsync;
THREE.TextureLoader.prototype.loadAsync=async function(path){return new THREE.Texture({path});};
function raster(mask,cols,rows){
 const rgba=new Uint8ClampedArray(cols*rows*4);
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
  const off=4*(y*cols+x);
  if(mask){
   const xx=Math.min(width-1,Math.floor((x+.5)*width/cols)),yy=Math.min(height-1,Math.floor((y+.5)*height/rows));
   for(let k=0;k<3;k++)rgba[off+k]=pixels[yy*stride+xx*3+k];
  }else rgba.set([108,98,40],off);
  rgba[off+3]=255;
 }
 return rgba;
}
const w=new W();
Object.assign(w,{
 scene:new THREE.Scene(),camera:new THREE.PerspectiveCamera(50,1.6,.1,100),controls:{target:new THREE.Vector3(),update(){}},renderer:{shadowMap:{},capabilities:{getMaxAnisotropy:()=>1}},
 state:{mode:'roam',discipline:'knight',level:10,hpMax:100,focusMax:60,stamMax:95,flasksMax:5,pootalKeys:{fords:true},bossKills:{}},
 levelProject:withShippedRealmRefinements(JSON.parse(readFileSync(new URL('../assets/level-layout.json',import.meta.url),'utf8'))),
 lockRing:{},tellRing:{material:{}},
 buildGrid(image){
   const doc=globalThis.document;
   globalThis.document={createElement:()=>({getContext:()=>({drawImage(){},getImageData:(_x,_y,c,r)=>({data:raster(image.path.endsWith('mask-stillwater.png'),c,r)})})})};
   try{W.prototype.buildGrid.call(this,image);}finally{if(doc)globalThis.document=doc;else delete globalThis.document;}
 },
 buildAjolTerrain(){},buildTerrain(){},buildWater(){},buildStillwaterWater(){},buildProps(){},buildRealmHorizon(){},
 buildRunePootal(){const g=new THREE.Group();const m=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial());g.add(m);return g;},
 refreshPootal(){},removeRealmMinimap(){},setMood(){},storyAfterZone(){},storyObjective(){},saveProgress(){},recenter(){},
 buildAjolDressing(){},buildHearthFeatures(){this.buildPootal(.23,.73);},
 async buildActors(){this.playerObj=new THREE.Group();this.zoneGroup.add(this.playerObj);this.enemies=[];},
});
try{
 await w.buildZone({id:'hearth',name:'A’jol',cols:34,rows:34,mask:'test-hearth.png'},'pootal');
 w.interactAt();
 assert.equal(w.state.pootalDialog?.from,'hearth');
 await w.traversePootal('stillwater');
 assert.equal(w.zone.id,'stillwater');
 assert.equal(w.paused,false);
 assert.equal(w.bayouMarket.group.parent,w.zoneGroup);
 const art=w.zoneGroup.getObjectByName('Stillwater · lantern approach');
 assert.ok(art&&art.children.length===6,'Pier art is batched into six material draws');
 const pierFaces=art.children.reduce((sum,o)=>sum+o.geometry.index.count/3,0);
 assert.ok(pierFaces>0&&pierFaces<3000,`Over-budget pier art: ${pierFaces}`);
 const box=new THREE.Box3().setFromObject(art);
 assert.ok(Number.isFinite(box.min.y)&&box.max.y>2,'Pier includes elevated lanterns');
 const bank=w.playerObj.position.clone();
 const pierStart=w.worldPos(...STILLWATER_PIER[0]),deck=w.worldPos(...GULLET_CENTER);
 assert.ok(bank.distanceTo(pierStart)<13&&deck.distanceTo(pierStart)>15);
 const deepWater=w.worldPos(20,10);
 assert.ok(!w.freeAt(deepWater.x,deepWater.z),'Mask still blocks deep water outside the boardwalk');
 assert.ok(w.hearthPortal.rotation.toArray().slice(0,3).every((v,i)=>Math.abs(v-[-Math.PI,Math.PI/6,-Math.PI][i])<1e-12),'Stillwater portal has the Workshop facing');
 for(const [x,z] of [[24,8],[24,9],[25,8],[25,9]]){
   const spot=w.worldPos(x,z);
   assert.equal(w.levelCollision.get(`${x},${z}`),true);
   assert.equal(w.walkable(x,z),false,'Workshop painting and preview agree');
   assert.equal(w.freeAt(spot.x,spot.z),false,'Actual Stillwater player respects authored land blockers');
 }


 const observed=[];
 w.addEventListener('bayou-market-open',e=>observed.push(e.detail));
 // Measure real player-step and closest-interaction behavior, not just the
 // geometric reachability of isolated anchors. A quarter-unit cardinal grid
 // is fine enough to include all intended walkable paths.
 const step=.25,key=(a,b)=>a+':'+b, dirs=[[1,0],[-1,0],[0,1],[0,-1]];
 function navigate(target, maxStep=Infinity){
   const start=w.playerObj.position.clone(), first={x:0,z:0,parent:null};
   const nodes=[first],visited=new Set([key(0,0)]);
   const setPosition=(a,b)=>{w.playerObj.position.set(start.x+a*step,0,start.z+b*step);w.playerObj.position.y=w.groundY(w.playerObj.position);};
   let accepted=null;
   for(let i=0;i<nodes.length&&i<85000;i++){
    const node=nodes[i];
    setPosition(node.x,node.z);w.updateInteract();
    if(w.state.interact?.id===target){accepted=node;break;}
    for(const [dx,dz] of dirs){
      const a=node.x+dx,b=node.z+dz,k=key(a,b);
      if(visited.has(k))continue;
      const x=start.x+a*step,z=start.z+b*step;
      if(w.freeAt(x,z)&&w.hubClearStep(w.playerObj,x,z)&&Math.abs(w.groundY({x,z})-w.playerObj.position.y)<=maxStep){
        visited.add(k);nodes.push({x:a,z:b,parent:node,dir:{x:dx,z:dz}});
      }
    }
   }
   assert.ok(accepted,`No playable path to ${target} from ${start.toArray()}`);
   const path=[];for(let n=accepted;n.parent;n=n.parent)path.push(n);
   w.playerObj.position.copy(start);
   let rise=0,overDeck=false,riseAt=null;
   for(const n of path.reverse()){
     const from=w.playerObj.position.toArray(),y=from[1];w.slide(w.playerObj,n.dir,step);w.playerObj.position.y=w.groundY(w.playerObj.position);
     assert.ok(Math.abs(w.playerObj.position.x-start.x-n.x*step)<1e-7&&Math.abs(w.playerObj.position.z-start.z-n.z*step)<1e-7,`Real slide blocked en route to ${target}`);
     const change=Math.abs(w.playerObj.position.y-y);if(change>rise){rise=change;riseAt={from,to:w.playerObj.position.toArray()};}overDeck||=Math.abs(w.playerObj.position.y-1.05)<1e-6;
   }
   w.updateInteract();assert.equal(w.state.interact?.id,target);
   return {steps:path.length,rise,overDeck,riseAt};
 }
 const stalls=['exchange','supplies','salvage','charms','ledger'];
 const direct=navigate('bayou-exchange');
 assert.ok(direct.rise<.45,`Unexpected vertical seam: ${JSON.stringify(direct.riseAt)}`);
 // Explicitly reject the previously found dry-mask/ramp side seam both ways.
 const seamA=new THREE.Vector3(-.5,0,6),seamB=new THREE.Vector3(-.5,0,5.75);
 for(const [from,to] of [[seamA,seamB],[seamB,seamA]]){
   w.playerObj.position.copy(from);w.playerObj.position.y=w.groundY(from);
   assert.ok(!w.hubClearStep(w.playerObj,to.x,to.z),'The high side of the ramp is not a boarding path');
 }
 w.playerObj.position.copy(bank);
 const boarding=navigate('bayou-exchange',.39);
 assert.ok(boarding.overDeck&&boarding.steps>30);
 assert.ok(boarding.rise<.45,`Boarding has an abrupt ${boarding.rise.toFixed(2)}-unit rise`);
 w.interactAt();
 for(const id of stalls.slice(1)){
  navigate('bayou-'+id);w.interactAt();
 }
 assert.deepEqual(observed,stalls);
 w.setPaused(true);w.interactAt();assert.deepEqual(observed,stalls,'A modal pause blocks reopening');
 w.setPaused(false);
 w.state.mode='fight';w.interactAt();assert.deepEqual(observed,stalls,'No shopping in combat');w.state.mode='roam';

 // Purchase through the same adapter and combined-record writer the app uses.
 // Realm visit and level/Fragments come from the actual world state.
 const records=new Map(),storage={getItem:k=>records.get(k)??null,setItem:(k,v)=>records.set(k,v)};
 const traveler='replay-frog';
 let now=BAYOU_TIDE_MS*104055;
 const starter={inventory:[],equipped:{mainHand:'BC-STR-0001'}};
 const slotsUsed=ids=>stackRows(ids,ITEM_BY_ID).length;
 const read=()=>{const r=readBayouPurse(storage,traveler);return {
   now,level:w.state.level,fragments:Object.values(w.state.pootalKeys).filter(Boolean).length,
   croaks:r?.croaks??800,inventory:r?.gear.inventory??starter.inventory,slotsUsed,capacity:12,receipts:r?.receipts
 };};
 const gear=()=>readBayouPurse(storage,traveler)?.gear??starter;
 const commit=next=>writeBayouPurse(storage,traveler,{croaks:next.croaks,gear:{...gear(),inventory:next.inventory},receipts:next.receipts});
 const initial=bayouSnapshot('ledger',read()),row=initial.entries.find(e=>e.stock===1&&!e.disabledReason);
 assert.ok(row);
 assert.equal(bayouTrade('ledger',row.offerKey,read,{entries:[{...row,price:row.price+1}]},commit).ok,false);
 assert.equal(records.size,0,'A changed quote spends nothing');
 assert.equal(bayouTrade('ledger',row.offerKey,read,initial,commit).ok,true);
 const bought=readBayouPurse(storage,traveler);
 assert.equal(bought.croaks,800-row.price);
 assert.equal(bought.gear.inventory[0],row.item.id);
 assert.equal(bought.receipts.bought[0],row.offerKey);
 assert.ok(equip(bought.gear,row.item.id,ITEM_BY_ID,w.state.level),'The item purchases into the real equipment registry');
 writeBayouPurse(storage,traveler,bought);
 assert.ok(Object.values(readBayouPurse(storage,traveler).gear.equipped).includes(row.item.id));
 assert.equal(bayouSnapshot('ledger',read()).entries.find(e=>e.offerKey===row.offerKey)?.stock,0);
 now+=BAYOU_TIDE_MS;
 assert.equal(bayouTrade('ledger',row.offerKey,read,initial,commit).ok,false);

 assert.equal(w.enterGulletHold(),false,'Cannot enter the instance from a market counter');
 navigate(GULLET_STAIR_ID);
 const deckReturn=w.playerObj.position.clone(),oldCam=w.camera.position.clone(),oldTarget=w.controls.target.clone();
 const {x0,x1,z0,z1}=GULLET_HATCH;
 assert.equal(w.hubClearStep(w.playerObj,deck.x+(x0+x1)/2,deck.z+(z0+z1)/2),false,'The hatch lip protects the open deck');
 w.state.mode='fight';w.interactAt();assert.equal(w.bayouBelow,undefined);w.state.mode='roam';
 const outside=w.interactables,actor=w.playerObj;
 w.interactAt();
 assert.equal(w.state.inGulletHold,true);assert.equal(w.zoneGroup.visible,false);
 assert.ok(w.bayouBelow&&actor.parent===w.bayouBelow.group&&w.playerObj===actor);
 assert.equal(w.groundY(actor.position),0);
 assert.ok(w.freeAt(actor.position.x,actor.position.z));
 assert.equal(w.freeAt(-50,0),false,'Indoor movement uses the hold floor rather than the basin mask');
 assert.equal(w.atPootal(),false);
 assert.equal(w.interactables.some(i=>i.id==='bayou-ledger'),false);
 assert.equal(w.enterGulletHold(),false);
 Object.assign(w.state,{hp:12,focus:3,stam:3,flasks:0});
 navigate('gullet-innkeeper');w.interactAt();
 assert.match(w.state.log,/Brindle.*Stillwater.*Reed/);
 navigate('gullet-gather');w.interactAt();
 assert.match(w.state.log,/seat|chalked|scrap/);
 w.act('rest');assert.equal(w.state.hp,12,'The table does not silently heal');
 navigate('bayou-tavern');w.interactAt();assert.equal(observed.at(-1),'tavern');
 const menu=bayouSnapshot('tavern',read()),snack=menu.entries.find(e=>e.name==='Mudcake');
 assert.equal(menu.nextRotationAt,null);assert.equal(menu.entries.length,2);assert.ok(snack&&snack.stock===null);
 const ledgerBefore={...read(),receipts:{rotation:Math.floor(now/BAYOU_TIDE_MS),bought:[]}},bagBefore=gear().inventory;
 assert.equal(bayouTrade('tavern',snack.offerKey,read,menu,commit).ok,true);
 assert.equal(read().croaks,ledgerBefore.croaks-snack.price);
 assert.deepEqual(gear().inventory,[...bagBefore,snack.item.id]);
 assert.deepEqual(read().receipts,ledgerBefore.receipts);
 for(const [id,room] of [['gullet-rest-a','Stillwater Room'],['gullet-rest-b','Reed Room']]){
   Object.assign(w.state,{hp:12,focus:3,stam:3,flasks:0});navigate(id);w.interactAt();
   assert.deepEqual([w.state.hp,w.state.focus,w.state.stam,w.state.flasks],[100,60,95,5]);
   assert.ok(w.state.log.includes(room));
 }
 navigate('gullet-up');const instance=w.bayouBelow.group;w.interactAt();
 assert.equal(w.state.inGulletHold,false);assert.equal(w.zoneGroup.visible,true);assert.equal(instance.parent,null);
 assert.ok(w.playerObj.position.equals(deckReturn)&&w.camera.position.equals(oldCam)&&w.controls.target.equals(oldTarget));
 assert.equal(w.interactables,outside);
 w.interactAt();assert.notEqual(w.bayouBelow.group,instance,'Revisiting creates a fresh interior');
 assert.equal(w.leaveGulletHold({quiet:true}),true);
 console.log('PASS: protected stair lip, separate Lantern Hold, galley trade, long-table interaction, both inn beds and exact upstairs return.');
 navigate('portal');
 w.interactAt();assert.equal(w.state.pootalDialog?.from,'stillwater');
 await w.traversePootal('hearth');
 assert.equal(w.zone.id,'hearth');assert.equal(w.bayouMarket,null);
 assert.equal(w.interactables.some(i=>i.id.startsWith('bayou-')),false);
 assert.deepEqual(w.state.pootalKeys,{fords:true});
 assert.equal(Object.keys(readBayouPurse(storage,traveler).gear.equipped).length>=1,true);
 assert.equal(records.has(bayouPurseKey(traveler)),true);
 console.log('PASS: real portal arrival → authored-mask boardwalk → five selectable stalls → paid and equipped Ledger purchase → sold/rollover → return to A’jol.');
}finally{THREE.TextureLoader.prototype.loadAsync=texLoad;}
