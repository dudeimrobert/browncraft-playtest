import {Vector3} from 'three';
import {ITEM_BY_ID} from './items.js';
import {bayouSnapshot,bayouTrade,BAYOU_TOUR_STALLS} from './bayou-market-adapter.js';
import {createBayouMarketUI} from './bayou-market-ui.js';
import {GULLET_CENTER,STILLWATER_PIER} from './bayou-boardwalk.js';
import './world3d.js?v=2.12.2';
const $=id=>document.getElementById(id);
const set=(el,value)=>{if(el.textContent!==value)el.textContent=value;};
const vec=(x,y,z)=>new Vector3(x,y,z);
const params=new URLSearchParams(location.search);
const touch=matchMedia('(pointer: coarse)'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
const stage=$('bayou-stage'), pad=$('bayou-pad'), thumb=pad.querySelector('i');
const world=document.createElement('world-3d');
world.hubTour=true;world.hubTourZone='stillwater';
world.characterProfile={id:'bayou-trial',name:'Bayou Traveler',discipline:'knight',appearance:{frog:'toad'}};
world.characterGear={equipped:{},inventory:[]};
let wallet=760,inventory=[],receipts=null,ready=false,selected=null,closer=false;
let moving=null,lastPhone=null;
const level=10,capacity=8,context='Tour character: Level 10, one sample Fragment, and 760 Croaks to try a purchase. Nothing carries over.';
function counts(ids){
 const found=new Map();
 for(const id of ids)found.set(id,(found.get(id)||0)+1);
 return found;
}
const slotsUsed=ids=>[...counts(ids).values()].reduce((n,v)=>n+Math.ceil(v/20),0);
const read=()=>({level,fragments:1,croaks:wallet,inventory,receipts,slotsUsed,capacity,context,demo:true});
function inventoryText(){
 set($('bayou-wallet'),wallet+' Croaks · demo');
 const rows=[...counts(inventory)].map(([id,n])=>`${ITEM_BY_ID[id]?.name||id}${n>1?' ×'+n:''}`);
 set($('bayou-bag'),rows.length?`Tour bag (${slotsUsed(inventory)}/${capacity}): ${rows.join(' · ')}`:'Tour bag is empty. A purchase will appear here.');
}
function stopMotion(){
 moving=null;thumb.style.transform='';world.setMove(0,0);world.locoSpeed=0;
}
const market=createBayouMarketUI({
 getSnapshot:stall=>bayouSnapshot(stall,read()),
 purchase:(stall,key,quote)=>{
   const result=bayouTrade(stall,key,read,quote,next=>{({croaks:wallet,inventory,receipts}=next);});
   if(result.ok)inventoryText();
   return result;
 },
 onOpen:()=>{stopMotion();world.setPaused(true);},
 onClose:()=>world.setPaused(false),
});
const titles=new Map(BAYOU_TOUR_STALLS);
titles.set('ledger','The Silt Ledger');
const marketIds=new Set(titles.keys());
const text={
 exchange:'Read the register for the route through the market and back to A’jol.',
 supplies:'Food and remedies for the next crossing.',
 salvage:'Recovered armor, tools and off-hands. Check the level before buying.',
 charms:'Rings and small wearable curios.',
 ledger:'Review a named find. Prices are posted, and new stock arrives each tide.',
};
world.addEventListener('bayou-market-open',e=>market.open(e.detail));
world.addEventListener('hub-tour-error',()=>set($('bayou-load'),'Stillwater could not load. Reload to try again.'));
world.addEventListener('worldstate',({detail:s})=>{
 if(world.hubTourReady&&!ready){
   ready=true;$('bayou-load').hidden=true;
   const stop=params.get('stop');
   go(marketIds.has(stop)||stop==='overview'||stop==='entry'?stop:'entry');
   return;
 }
 if(!ready)return;
 set($('bayou-log'),s.log||'Follow the lanterns aboard the Gullet.');
 const it=s.interact,btn=$('bayou-interact'), id=it?.id?.startsWith('bayou-')?it.id.slice(6):null;
 // The opening shot is for boarding. Once the player moves or inspects
 // the actual Pootal, the ordinary return prompt takes over.
 const boarding=selected==='entry'&&world.bayouTourOverlook;
 btn.hidden=!marketIds.has(id)&&(it?.id!=='portal'||boarding);
 if(!btn.hidden)set(btn,it.id==='portal'?'Inspect the return Pootal':id==='exchange'?'Read Dock Register':`Browse ${titles.get(id)}`);
 const p=world.playerObj.position,g=world.gridOf(p.x,p.z);
 let spot,route;
 if(marketIds.has(id)){spot=titles.get(id);route=id==='exchange'?'Aboard · start here':'Aboard · at the counter';}
 else if(it?.id==='portal'&&!boarding){spot='Stillwater bank';route='Return to A’jol';}
 else if(p.x>1&&world.bayouDeckAt(g.x,g.y)){spot='The Gullet';route='Aboard · find a counter';}
 else {spot='Lantern Pier';route='From the bank · follow the pier';}
 if(selected==='overview'&&world.bayouTourOverlook){spot='The Gullet';route='From rail to rail';}
 set($('bayou-spot'),spot);set($('bayou-route'),route);
});
const layout=()=>stage.clientWidth<560;
function updateProjection(){
 if(!ready)return;
 const phone=layout(),overview=selected==='overview'&&world.bayouTourOverlook;
 const arrival=selected==='entry'&&world.bayouTourOverlook;
 world.camera.zoom=closer?(arrival?1.11:phone?1.17:1.24):1;
 world.camera.fov=overview?(phone?67:55):arrival?(phone?62:56):(phone?56:50);
 world.camera.updateProjectionMatrix();
}
function safeSpot(p){
 if(!world.freeAt(p.x,p.z))return false;
 const market=world.bayouMarket, c=market?.group.position;
 if(!c)return true;
 return !market.colliders.some(b=>Math.abs(p.x-c.x-b.x)<b.w/2+.27&&Math.abs(p.z-c.z-b.z)<b.d/2+.27);
}
function go(stop,scroll=false){
 if(!ready||market.isOpen())return;
 world.clearTarget();stopMotion();world.keys={};
 const phone=layout(),boat=world.worldPos(...GULLET_CENTER),entry=stop==='entry',overview=stop==='overview';
 const stall=world.bayouMarket?.stalls?.find(s=>s.id===stop);
 if(!entry&&!overview&&!stall)return;
 let target,stand,offset,msg,face;
 if(entry){
   const pier=world.worldPos(...STILLWATER_PIER[0]),end=world.worldPos(...STILLWATER_PIER.at(-1));
   const forward=end.clone().sub(pier).setY(0).normalize();
   const bank=pier.clone().addScaledVector(forward,-.9);
   stand=safeSpot(bank)?bank:pier;
   target=stand.clone().addScaledVector(forward,phone?6.3:6.9);
   target.y+=1.37;
   // Back up rather than tilting further down; hold the frog, lamps and
   // boarding arch in one frame without changing WASD's forward vector.
   offset=forward.clone().multiplyScalar(phone?-14.0:-15.6).add(vec(0,phone?7.2:8.4,0));
   face=end;
   msg='Walk down the lantern pier. The Dock Register is your first stop aboard.';
 }else if(overview){
   stand=[world.worldPos(24,15.1),world.worldPos(23,15.0),world.worldPos(25,15.1)].find(safeSpot)||boat;
   target=boat.clone().add(vec(-.7,1.4,0));
   offset=phone?vec(-25,17,15):vec(-9,19,24);
   msg='The Gullet from rail to rail. The Silt Ledger sits at the far end.';
 }else{
   const anchor=stall.obj.getWorldPosition(new Vector3()),side=stall.id==='salvage'?-1:1;
   stand=[anchor.clone().add(vec(-.74,0,side*.28)),anchor,anchor.clone().add(vec(.69,0,side*.32))].find(safeSpot);
   if(!stand){world.say('The aisle here is tight. Walk up from the center of the boat.');return;}
   target=anchor.clone().add(vec(0,1.26,-side*1.0));
   offset=vec(phone?-2.0:-2.9,phone?3.65:4.6,side*(phone?6.65:7.7));
   face=anchor.clone().add(vec(0,0,-side*2.3));
   msg=text[stop]||`${titles.get(stop)}. Use the prompt to browse.`;
 }
 if(!safeSpot(stand))return;
 stand=stand.clone();stand.y=world.groundY(stand);
 world.playerObj.position.copy(stand);
 if(face)world.faceObj(world.playerObj,face);
 selected=stop;
 for(const b of document.querySelectorAll('[data-visit]'))b.setAttribute('aria-pressed',String(b.dataset.visit===selected));
 world.bayouTourOverlook=true;
 world.controls.minDistance=5.6;world.controls.maxDistance=overview?37:24;
 world.controls.target.copy(target);world.camera.position.copy(target).add(offset);
 updateProjection();
 world.controls.update();world.renderer.shadowMap.needsUpdate=true;
 world.updateInteract();world.say(msg);
 if(scroll&&phone)stage.scrollIntoView({block:'start',behavior:reduce.matches?'instant':'smooth'});
}
for(const b of document.querySelectorAll('[data-visit]'))b.onclick=()=>go(b.dataset.visit,marketIds.has(b.dataset.visit));
$('bayou-interact').onclick=()=>world.act('interact');
$('bayou-closer').onclick=()=>{
 if(!ready)return;
 closer=!closer;$('bayou-closer').setAttribute('aria-pressed',String(closer));
 set($('bayou-closer'),closer?'Wider view':'Closer view');updateProjection();
};
const grade=$('bayou-grade'),pref=params.get('render');
grade.value=['fine','chunky','off'].includes(pref)?pref:'off';world.setRetroMode(grade.value);grade.onchange=()=>world.setRetroMode(grade.value);
function slide(e){
 const b=pad.getBoundingClientRect(),r=b.width*.33,x=(e.clientX-b.left-b.width/2)/r,y=(e.clientY-b.top-b.height/2)/r,s=Math.min(1,1/(Math.hypot(x,y)||1));
 world.setMove(x*s,y*s);thumb.style.transform=`translate(${x*s*r}px,${y*s*r}px)`;
}
pad.onpointerdown=e=>{if(ready&&!market.isOpen()&&moving===null){moving=e.pointerId;pad.setPointerCapture(moving);slide(e);}};
pad.onpointermove=e=>{if(moving===e.pointerId)slide(e);};
pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{if(moving===e.pointerId)stopMotion();};
const showHelp=()=>set($('bayou-help'),touch.matches?'Use the thumb pad to walk, drag the scene to look around, and tap the highlighted prompt to interact.':'Use WASD to walk, drag the scene to look around, and press X or use the highlighted prompt to interact.');
touch.addEventListener('change',showHelp);showHelp();
const resize=new ResizeObserver(()=>{
 const phone=layout();
 // On rotation preserve where the player is and their chosen zoom. No teleport.
 if(phone!==lastPhone){lastPhone=phone;updateProjection();}
});
resize.observe(stage);
inventoryText();$('bayou-view').append(world);
