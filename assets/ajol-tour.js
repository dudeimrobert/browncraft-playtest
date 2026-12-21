import {normalizeRetro} from './retro-world.js?v=retro-soft-2';
import {createAjolFieldbook,createFieldNotes} from './ajol-fieldbook.js?v=2.12.8';
import {FLUSHED_LIBRARY_URL} from './ajol-library-link.js';
import {createAjolCrayonMap} from './ajol-crayon-map.js';
import {AJOL_RECIPE,createAjolCooking} from './ajol-cooking.js';
import {ITEM_BY_ID,stackRows} from './items.js';
import {createTentWardrobe,createTentWardrobeAdapter} from './tent-wardrobe.js';
import {Vector3} from 'three';
import {renderMageTray} from './mage-hotbar.js';
import {WORDS} from './mage-combat.js';
import './world3d.js?v=retro-soft-2';
const $=id=>document.getElementById(id);
const world=document.createElement('world-3d');
world.hubTour=true;
world.characterProfile={id:'ajol-tour-temp',name:'Tour Mage',discipline:'mage',vitality:2,might:2,arcana:4,endurance:2,appearance:{frog:'toad',head:100,build:100}};
world.characterGear={equipped:{},inventory:[]};
let active='camp',ready=false, demoBag=[AJOL_RECIPE.ingredient,AJOL_RECIPE.ingredient];
const stopping={camp:'The tent is open. Step inside to rest.',fire:'Cook at the fire. Your tour bag has ingredients for one Mudcake.',training:'Both targets face the road. Try Push + Out, then switch targets.',forge:'Forge · crayon blacksmith, tools, and anvil.'};
const hits=new Map();
const fieldbook=createAjolFieldbook({notes:createFieldNotes(null),libraryUrl:FLUSHED_LIBRARY_URL,onOpen:()=>world.setPaused(true),onClose:()=>world.setPaused(false)});
world.addEventListener('tent-fieldbook',e=>fieldbook.open(e.detail));
const chart=createAjolCrayonMap({onOpen:()=>world.setPaused(true),onClose:()=>world.setPaused(false)});
world.addEventListener('tent-map',()=>chart.open());
world.addEventListener('ajol-practice-hit',({detail:d})=>{
 const best=Math.max(d.damage,hits.get(d.name)?.best||0);
 hits.set(d.name,{last:d.damage,best});
});
const set=(e,t)=>{if(e.textContent!==t)e.textContent=t;};
const syncFood=()=>{
 const count=demoBag.filter(id=>id===AJOL_RECIPE.output).length;
 $('tourFood').hidden=!count;
 set($('tourFoodCount'),count?count+' in your tour bag':'');
};
const cooking=createAjolCooking({
 readInventory:()=>demoBag,slotsUsed:ids=>new Set(ids).size,capacity:()=>6,
 commit:(ids,expected)=>{if(demoBag.length!==expected.length||!demoBag.every((id,i)=>id===expected[i]))return false;demoBag=ids;syncFood();return true;},
 onOpen:()=>world.setPaused(true),onClose:()=>world.setPaused(false),
});
world.addEventListener('campfire-open',()=>cooking.open());
let demoStash={inventory:[AJOL_RECIPE.output],loot:[]};
const wardrobe=createTentWardrobe({...createTentWardrobeAdapter({
 readRecord:()=>({gear:{equipped:{},inventory:demoBag},loot:[],wardrobe:demoStash}),
 commit:next=>{demoBag=next.gear.inventory;demoStash=next.wardrobe;syncFood();return true;},
 slotsUsed:gear=>stackRows(gear.inventory,ITEM_BY_ID).length,capacity:()=>6,
}),demo:true,onOpen:()=>world.setPaused(true),onClose:()=>world.setPaused(false)});
world.addEventListener('tent-wardrobe',()=>wardrobe.open());
$('tourEat').onclick=()=>{
 const at=demoBag.indexOf(AJOL_RECIPE.output),item=ITEM_BY_ID[AJOL_RECIPE.output];
 if(at>=0&&world.useConsumable(item.use,item.name)){demoBag.splice(at,1);syncFood();world.say('You eat the Mudcake. Its Food effect restores health over time.');}
};
const visibleActions=new Set(['tent','campfire','anvil','exit','bed','library','desk','wardrobe','map']);
world.addEventListener('worldstate',({detail:s})=>{
 if(world.hubTourReady&&!ready){ready=true;$('tourLoading').hidden=true;go(new URLSearchParams(location.search).get('stop')||'camp');return;}
 if(!ready)return;
 set($('tourStatus'),s.log||stopping[active]);set($('tourHp'),'HP '+Math.ceil(s.hp)+'/'+s.hpMax);set($('tourMana'),'Brown '+Math.ceil(s.focus)+'/'+s.focusMax);
 $('tourTarget').hidden=!s.target;
 if(s.target){set($('tourTargetName'),s.target.name);$('tourHealth').max=s.target.hpMax;$('tourHealth').value=s.target.hp;}
 $('tourHome').hidden=!s.inTent;
 $('tourTraining').hidden=active!=='training'||s.inTent;
 if(active==='training'&&!s.inTent){
  const current=world.lockOn, list=world.enemies.filter(d=>d.training);
  for(const b of document.querySelectorAll('[data-target]'))b.setAttribute('aria-pressed',String(list[Number(b.dataset.target)]===current));
  const record=hits.get(current?.name);
  set($('tourPractice'),record?`Last hit ${record.last} · Best ${record.best} on this dummy`:current?'Try Push + Out. Hits stay here after health resets.':'Pick a target, then try Push + Out.');
  renderMageTray($('tourMage'),s);
 }
 const btn=$('tourInteract');btn.hidden=!s.interact||!visibleActions.has(s.interact.id)||s.mode!=='roam';
 if(!btn.hidden)set(btn,[s.interact.verb,s.interact.name].join(' ').trim());
});
world.addEventListener('hub-tour-error',()=>{set($('tourLoading'),'A’jol could not load. Reload to try again.');});
$('tourMount').append(world);
const render=$('tourRender');const mode=new URLSearchParams(location.search).get('render');render.value=normalizeRetro(mode);
world.setRetroMode(render.value);
render.onchange=()=>world.setRetroMode(render.value);
let closer=false;
$('tourCloser').onclick=()=>{
 if(!ready)return;
 closer=!closer;world.camera.zoom=closer?1.27:1;world.camera.updateProjectionMatrix();
 $('tourCloser').setAttribute('aria-pressed',String(closer));set($('tourCloser'),closer?'Wider view':'Closer view');
};
function go(name){
 if(!ready||world.resting)return;
 if(!stopping[name])name='camp';
 cooking.close();fieldbook.close();chart.close();wardrobe.close();if(world.ajolInterior)world.leaveAjolTent({quiet:true});
 active=name;
 for(const b of document.querySelectorAll('[data-stop]'))b.setAttribute('aria-pressed',String(b.dataset.stop===name));
 world.clearTarget();
 const item=({camp:'tent',fire:'campfire',forge:'anvil'})[name];
 const group=item?world.interactables.find(i=>i.id===item)?.obj:world.ajolTraining;
 if(!group)return;
 const anchor=group.getWorldPosition(new Vector3());
 world.controls.minDistance=7.5;
 world.renderer.shadowMap.needsUpdate=true;
 const spot=anchor.clone();
 const offsets=({training:[[3.7,0],[3.3,.6],[2.9,0]],camp:[[.2,2.5],[.8,2.45],[-.3,2.3]],fire:[[.1,1.75],[1.2,1.24],[1.55,.4]],forge:[[.8,3.2],[1.6,2.8],[0,3.2],[-1.5,2.8]]})[name];
 const openSpot=offsets.find(([dx,dz])=>world.freeAt(anchor.x+dx,anchor.z+dz)&&world.hubClearStep(world.playerObj,anchor.x+dx,anchor.z+dz));
 if(openSpot){spot.x+=openSpot[0];spot.z+=openSpot[1];}
 spot.y=world.groundY(spot);world.playerObj.position.copy(spot);world.faceObj(world.playerObj,anchor);
 const cam=({training:[7.45,4.8,1.5],camp:[-5.1,4.7,7.1],fire:[-4.0,4.35,6.5],forge:[-3.9,4.5,8.3]})[name];
 world.controls.target.copy(anchor).add(new Vector3(name==='training'?1:0,1.2,0));
 world.camera.position.copy(anchor).add(new Vector3(...cam));
 world.controls.update();world.updateInteract();world.say(name==='fire'&&!demoBag.includes(AJOL_RECIPE.ingredient)?'The cookfire is still warm. Reload the tour if you’d like to try another batch.':stopping[name]);
}
for(const b of document.querySelectorAll('[data-room]'))b.onclick=()=>{
 const f=world.interactables.find(a=>a.id===b.dataset.room);
 if(!world.ajolInterior||!f||world.resting)return;
 // Only the no-save tour offers these shortcuts; in the game you walk to the prop.
 world.playerObj.position.copy(f.obj.getWorldPosition(new Vector3()));
 world.updateInteract();world.interactAt();
};
for(const b of document.querySelectorAll('[data-stop]'))b.onclick=()=>go(b.dataset.stop);
$('tourMage').onclick=e=>{
 const b=e.target.closest('button');if(!b||!ready)return;
 if(b.dataset.word)world.act('mage-word:'+b.dataset.word);
 else if(b.classList.contains('mage-flask')) world.act('flask');
};
for(const b of document.querySelectorAll('[data-target]'))b.onclick=()=>{
 if(!ready||active!=='training'||world.ajolInterior)return;
 const d=world.enemies.filter(e=>e.training)[Number(b.dataset.target)];
 if(d&&d!==world.lockOn)world.selectTarget(d);
};
$('tourClearTarget').onclick=()=>{if(ready)world.clearTarget();};
world.addEventListener('hotbar-key',e=>{const word=WORDS[e.detail.index];if(ready&&active==='training'&&word)world.act('mage-word:'+word);});

$('tourInteract').onclick=()=>world.act('interact');
const pad=$('tourPad'), thumb=pad.querySelector('i');let moving=null;
function move(e){const r=pad.getBoundingClientRect(),d=r.width*.33,x=(e.clientX-r.left-r.width/2)/d,y=(e.clientY-r.top-r.height/2)/d,k=Math.min(1,1/(Math.hypot(x,y)||1));world.setMove(x*k,y*k);thumb.style.transform=`translate(${x*k*d}px,${y*k*d}px)`;}
pad.onpointerdown=e=>{if(ready){moving=e.pointerId;pad.setPointerCapture(moving);move(e);}};
pad.onpointermove=e=>{if(moving===e.pointerId)move(e);};
pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{if(moving===e.pointerId){moving=null;thumb.style.transform='';world.setMove(0,0);}};
