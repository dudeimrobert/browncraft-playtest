import {Vector3} from 'three';
import {renderMageTray} from './mage-hotbar.js';
import {WORDS} from './mage-combat.js';
import './world3d.js?v=2.11.4';
const $=id=>document.getElementById(id);
const world=document.createElement('world-3d');
world.hubTour=true;
world.characterProfile={id:'ajol-tour-temp',name:'Tour Mage',discipline:'mage',vitality:2,might:2,arcana:4,endurance:2,appearance:{frog:'toad',head:100,build:100}};
world.characterGear={equipped:{},inventory:[]};
let active='camp',ready=false;
const stopping={camp:'Rest camp · open canvas, a fire ring and room to sit.',training:'Practice yard · target a dummy. It never fights back.',forge:'Forge · workshop and anvil, with a blacksmith cutout.'};
const set=(e,t)=>{if(e.textContent!==t)e.textContent=t;};
world.addEventListener('worldstate',({detail:s})=>{
 if(world.hubTourReady&&!ready){ready=true;$('tourLoading').hidden=true;go('camp');return;}
 if(!ready)return;
 set($('tourStatus'),s.log||stopping[active]);set($('tourHp'),'HP '+Math.ceil(s.hp)+'/'+s.hpMax);set($('tourMana'),'Brown '+Math.ceil(s.focus)+'/'+s.focusMax);
 $('tourTarget').hidden=!s.target;
 if(s.target){set($('tourTargetName'),s.target.name);$('tourHealth').max=s.target.hpMax;$('tourHealth').value=s.target.hp;}
 if(active==='training')renderMageTray($('tourMage'),s);
 const interact=$('tourInteract');interact.hidden=!s.interact||!['tent','anvil'].includes(s.interact.id)||s.mode!=='roam';if(!interact.hidden)set(interact,s.interact.id==='tent'?'Rest':'Work anvil');
});
world.addEventListener('hub-tour-error',()=>{set($('tourLoading'),'A’jol could not load. Reload to try again.');});
$('tourMount').append(world);
const render=$('tourRender');const mode=new URLSearchParams(location.search).get('render');render.value=['off','fine','chunky'].includes(mode)?mode:'off';
world.setRetroMode(render.value);
render.onchange=()=>world.setRetroMode(render.value);
function go(name){
 if(!ready)return;
 active=name;
 for(const b of document.querySelectorAll('[data-stop]'))b.setAttribute('aria-pressed',String(b.dataset.stop===name));
 $('tourTraining').hidden=name!=='training';world.clearTarget();
 const item=name==='camp'?'tent':name==='forge'?'anvil':null;
 const anchor=item?world.interactables.find(i=>i.id===item)?.obj.position:world.enemies.find(e=>e.training)?.obj.position;
 if(!anchor)return;
 world.controls.minDistance=7.5;
 world.renderer.shadowMap.needsUpdate=true;
 const spot=anchor.clone();const offsets=name==='training'?[[0,4],[0,5],[-2,4],[3,4]]:[[.8,3.2],[1.6,2.8],[0,3.2],[-1.5,2.8]];
 for(const [x,z] of offsets){if(world.freeAt(anchor.x+x,anchor.z+z)){spot.x+=x;spot.z+=z;break;}}
 spot.y=world.groundY(spot);world.playerObj.position.copy(spot);world.faceObj(world.playerObj,anchor);
 world.controls.target.copy(anchor).add(new Vector3(0,1.35,0));
 world.camera.position.copy(anchor).add(name==='training'?new Vector3(-3.8,5.0,8.1):name==='camp'?new Vector3(-5.4,4.4,7.4):new Vector3(-3.9,4.5,8.3));
 world.controls.update();world.say(stopping[name]);
}
for(const b of document.querySelectorAll('[data-stop]'))b.onclick=()=>go(b.dataset.stop);
$('tourMage').onclick=e=>{
 const b=e.target.closest('button');if(!b||!ready)return;
 if(b.dataset.word)world.act('mage-word:'+b.dataset.word);
 else if(b.classList.contains('mage-flask')) world.act('flask');
};
$('tourTargetBtn').onclick=()=>{
 if(!ready)return;
 const dummies=world.enemies.filter(d=>d.training), at=dummies.indexOf(world.lockOn);
 if(dummies.length)world.selectTarget(dummies[(at+1)%dummies.length]);
};
$('tourClearTarget').onclick=()=>{if(ready)world.clearTarget();};
world.addEventListener('hotbar-key',e=>{const word=WORDS[e.detail.index];if(ready&&active==='training'&&word)world.act('mage-word:'+word);});

$('tourInteract').onclick=()=>world.act('interact');
const pad=$('tourPad'), thumb=pad.querySelector('i');let moving=null;
function move(e){const r=pad.getBoundingClientRect(),d=r.width*.33,x=(e.clientX-r.left-r.width/2)/d,y=(e.clientY-r.top-r.height/2)/d,k=Math.min(1,1/(Math.hypot(x,y)||1));world.setMove(x*k,y*k);thumb.style.transform=`translate(${x*k*d}px,${y*k*d}px)`;}
pad.onpointerdown=e=>{if(ready){moving=e.pointerId;pad.setPointerCapture(moving);move(e);}};
pad.onpointermove=e=>{if(moving===e.pointerId)move(e);};
pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{if(moving===e.pointerId){moving=null;thumb.style.transform='';world.setMove(0,0);}};
