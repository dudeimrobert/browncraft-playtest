import {Vector3} from 'three';
import {ITEM_BY_ID} from './items.js';
import {bayouSnapshot,bayouTrade,BAYOU_TOUR_STALLS} from './bayou-market-adapter.js';
import {createBayouMarketUI} from './bayou-market-ui.js';
import {GULLET_CENTER,STILLWATER_PIER} from './bayou-boardwalk.js';
import './world3d.js?v=2.12.0';
const $=id=>document.getElementById(id);
const set=(el,value)=>{if(el.textContent!==value)el.textContent=value;};
const world=document.createElement('world-3d');
world.hubTour=true;world.hubTourZone='stillwater';
world.characterProfile={id:'bayou-trial',name:'Bayou Traveler',discipline:'knight',appearance:{frog:'toad'}};
world.characterGear={equipped:{},inventory:[]};
let wallet=760,inventory=[],receipts=null,ready=false,selected=null;
const level=10,context='Tour character: Level 10, one sample Fragment, and 760 Croaks to try a purchase. Nothing carries over.';
const read=()=>({level,fragments:1,croaks:wallet,inventory,receipts,slotsUsed:ids=>ids.length,capacity:8,context,demo:true});
function inventoryText(){
 set($('bayou-wallet'),wallet+' Croaks · demo');
 set($('bayou-bag'),inventory.length?'Tour bag: '+inventory.map(id=>ITEM_BY_ID[id]?.name||id).join(' · '):'Tour bag is empty. A purchase will appear here.');
}
const market=createBayouMarketUI({
 getSnapshot:stall=>bayouSnapshot(stall,read()),
 purchase:(stall,key,quote)=>bayouTrade(stall,key,read,quote,next=>{
   ({croaks:wallet,inventory,receipts}=next);
   inventoryText();
 }),
 onOpen:()=>world.setPaused(true),onClose:()=>world.setPaused(false),
});
const titles=new Map(BAYOU_TOUR_STALLS);
world.addEventListener('bayou-market-open',e=>market.open(e.detail));
world.addEventListener('hub-tour-error',()=>set($('bayou-load'),'Stillwater could not load. Reload to try again.'));
world.addEventListener('worldstate',({detail:s})=>{
 if(world.hubTourReady&&!ready){
   ready=true;$('bayou-load').hidden=true;
   const stop=new URLSearchParams(location.search).get('stop');
   if(titles.has(stop)||stop==='overview'||stop==='entry')go(stop);
   else{
    const p=world.playerObj.position;
    world.camera.position.copy(p).add(new Vector3(10,12,14));
    world.controls.target.copy(p).add(new Vector3(0,1.2,0));world.controls.update();
    world.say('Follow the pier lights to board the Gullet. Dock Register is the first stop.');
   }
   return;
 }
 if(!ready)return;
 set($('bayou-log'),s.log);
 const it=s.interact;const btn=$('bayou-interact');
 btn.hidden=!it||!(it.id.startsWith('bayou-')||it.id==='portal');
 if(!btn.hidden)set(btn,it.id==='portal'?'Inspect return Pootal':`${it.verb} ${it.name}`);
});
function go(stop){
 if(!ready)return;
 market.close();world.clearTarget();world.setMove(0,0);world.locoSpeed=0;
 const boat=world.worldPos(...GULLET_CENTER),entry=stop==='entry',overview=stop==='overview';
 const stall=world.bayouMarket?.stalls?.find(s=>s.id===stop);
 if(!entry&&!overview&&!stall)return;
 let target,stand,offset,msg;
 if(entry){
   stand=world.worldPos(...STILLWATER_PIER[0]);target=stand;offset=new Vector3(9,9,10);
   msg='The planks lead straight to the Gullet. Walk toward the lit boat house.';
 }else if(overview){
   stand=world.worldPos(24,15.7);target=boat;offset=new Vector3(-10,16,20);
   msg='The Gullet, viewed from the boarding end. The rare counter sits at the far end.';
 }else{
   stand=stall.obj.getWorldPosition(new Vector3());
   target=stand;
   offset=stall.id==='salvage'?new Vector3(3.8,6.2,-8.4):new Vector3(-3.1,5.6,8.3);
   msg=titles.get(stop)+'. Tap the prompt to open this counter.';
 }
 stand=stand.clone();stand.y=world.groundY(stand);
 if(!world.freeAt(stand.x,stand.z))return;
 world.playerObj.position.copy(stand);
 if(entry)world.faceObj(world.playerObj,boat);
 else if(stall)world.faceObj(world.playerObj,stand.clone().add(new Vector3(0,0,stall.id==='salvage'?1:-1)));
 selected=stop;
 for(const b of document.querySelectorAll('[data-visit]'))b.setAttribute('aria-pressed',String(b.dataset.visit===selected));
 set($('bayou-spot'),titles.get(stop)||(entry?'Lantern Pier':'The Gullet'));
 world.bayouTourOverlook=overview;
 world.camera.fov=overview?(world.camera.aspect<1.5?68:54):50;world.camera.updateProjectionMatrix();
 world.controls.minDistance=7;world.controls.maxDistance=overview?30:24;
 world.controls.target.copy(target).add(new Vector3(0,1.25,0));
 world.camera.position.copy(target).add(offset);
 world.controls.update();world.renderer.shadowMap.needsUpdate=true;world.updateInteract();world.say(msg);
}
for(const b of document.querySelectorAll('[data-visit]'))b.onclick=()=>go(b.dataset.visit);
$('bayou-interact').onclick=()=>world.act('interact');
const grade=$('bayou-grade'),pref=new URLSearchParams(location.search).get('render');
grade.value=['fine','chunky','off'].includes(pref)?pref:'off';world.setRetroMode(grade.value);grade.onchange=()=>world.setRetroMode(grade.value);
const pad=$('bayou-pad'),thumb=pad.querySelector('i');let moving=null;
function slide(e){const b=pad.getBoundingClientRect(),r=b.width*.33,x=(e.clientX-b.left-b.width/2)/r,y=(e.clientY-b.top-b.height/2)/r,s=Math.min(1,1/(Math.hypot(x,y)||1));world.setMove(x*s,y*s);thumb.style.transform=`translate(${x*s*r}px,${y*s*r}px)`;}
pad.onpointerdown=e=>{if(ready){moving=e.pointerId;pad.setPointerCapture(moving);slide(e);}};
pad.onpointermove=e=>{if(moving===e.pointerId)slide(e);};
pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{if(moving===e.pointerId){moving=null;world.setMove(0,0);thumb.style.transform='';}};
inventoryText();$('bayou-view').append(world);
