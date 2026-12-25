import {MAGE_TREE,MAGE_BY_ID,MAGE_TIER_REQ,mageSpent,mageBlock} from './assets/mage-talents.js';
import {atlasMarkup} from './assets/pootal-atlas.js?v=expand-1';
import {createAncestralAtlas} from './assets/ancestral-atlas.js?v=expand-1';
import {bayouPurseKey,readBayouPurse,writeBayouPurse} from './assets/bayou-purse.js?v=2.12.8';
import {createBayouMarketUI} from './assets/bayou-market-ui.js';
import {bayouSnapshot,bayouTrade} from './assets/bayou-market-adapter.js';
import {createAjolFieldbook,createFieldNotes} from './assets/ajol-fieldbook.js?v=2.12.8';
import {FLUSHED_LIBRARY_URL} from './assets/ajol-library-link.js';
import {createAjolCrayonMap} from './assets/ajol-crayon-map.js';
import {createAjolCooking} from './assets/ajol-cooking.js';
import {createTentWardrobe,createTentWardrobeAdapter} from './assets/tent-wardrobe.js';
import {normalizeRetro} from './assets/retro-world.js?v=retro-soft-2';
import {readCinematic,CINEMATIC_KEY} from './assets/cinematic-look.js';
import {renderMageTray} from './assets/mage-hotbar.js?v=2.12.7';
import {WORDS as MAGE_WORDS} from './assets/mage-combat.js';
import {ITEM_BY_ID,SLOTS,equip as equipItem,unequip as unequipItem,equipmentStats,stackRows,rollLoot,formatStats,itemDescription,occupiedSlots,sellValue,TIER_LABEL} from './assets/items.js?v=2.11.2';
import { rewardProfile } from './assets/realm-gen.js?v=2.11.2';
import { createSpeciesPreview } from './assets/species-preview.js?v=2.11.2';
import { createSwampFrogRig } from './assets/swamp-frog-rig.js?v=2.11.2';
import * as THREE from 'three';
import { KNIGHT_TREE, TALENT_BY_ID, TIER_REQ, spentIn, blockReason, PRESSURE_MAX } from './assets/knight-talents.js?v=2.11.2';
import { poseFrogRigIdle, poseFrogRigAttack, resetFrogRigPose, updateFrogRigSecondary } from './assets/frog-rig.js?v=2.11.2';

const q = s => document.querySelector(s);
const entry = q('#entry');
const characterSelect = q('#characterSelect');
const game = q('#game');
let cinematicChoice=null;const cinematicOn=()=>cinematicChoice??readCinematic();
let retroMode='off';try{const value=new URLSearchParams(location.search).get('render');retroMode=normalizeRetro(value??localStorage.getItem('browncraft-render-test'));}catch{}
const worldMount = q('#worldMount');
const menu = q('#menu');
const panel = q('#menuPanel');
const bag=q('#bag'), bagGrid=q('#bagGrid'), bagTooltip=q('#bagTooltip');
let bagSignature='';
// Brown Flask art follows remaining charges: full, four drain stages, then the empty cobwebbed flask.
const FLASK_ART=['empty','almost-empty','stage3','stage2','progress1','full'].map(n=>new URL(`./assets/ui/flask-${n}.webp`,import.meta.url).href);
function flaskArt(n=0,max=1){const f=max>0?Math.max(0,Math.min(1,n/max)):0;return FLASK_ART[f<=0?0:f>=1?5:f<.3?1:f<.5?2:f<.75?3:4];}
function renderFlaskButtons(s){document.querySelectorAll('[data-act="flask"]').forEach(btn=>{const url=flaskArt(s.flasks,s.flasksMax);let img=btn.querySelector('.flask-art');if(!img){img=document.createElement('img');img.className='flask-art';img.alt='';img.draggable=false;btn.prepend(img);btn.classList.add('has-flask-art');}if(img.dataset.src!==url){img.src=url;img.dataset.src=url;}btn.dataset.charges=`${s.flasks}`;btn.setAttribute('aria-label',`Brown Flask, ${s.flasks} of ${s.flasksMax} charges`);});}
// Same-named items share a bag slot, up to 20 per slot; the 21st starts a new slot.
const STACK_MAX=20;
let stackingRegistry=null;const stacking=()=>stackingRegistry||=new Proxy(GEAR,{get:(t,id)=>t[id]?{...t[id],stackable:true,max_stack:STACK_MAX}:undefined});
function stackLoot(rows){const out=[];for(const row of rows){const n=Math.max(1,row.amount||1);let left=n;while(left>0){const open=out.find(o=>o.name===row.name&&o.count<STACK_MAX);if(open){const add=Math.min(left,STACK_MAX-open.count);open.count+=add;left-=add;}else{const add=Math.min(left,STACK_MAX);out.push({...row,count:add});left-=add;}}}return out;}
// 2.8.0 — the bag has a slot budget. Starts at 12, grows through A'jol trader upgrades.
// The Brown Flask lives on the HUD and Fragments on the keyring, so neither uses a slot.
const BAG_START_SLOTS=12,BAG_MAX_SLOTS=40;
const bagSlotsKey=profile=>`browncraft-bag-slots-v1-${profile?.id||'guest'}`;
function bagCapacity(profile=selectedProfile()){const n=Number(localStorage.getItem(bagSlotsKey(profile)));return Number.isFinite(n)&&n>=BAG_START_SLOTS?Math.min(BAG_MAX_SLOTS,Math.floor(n)):BAG_START_SLOTS;}
function setBagCapacity(n,profile=selectedProfile()){localStorage.setItem(bagSlotsKey(profile),String(Math.max(BAG_START_SLOTS,Math.min(BAG_MAX_SLOTS,Math.floor(n)))));bagSignature='';if(!bag.hidden)renderBag();}
function bagSlotsUsed(gearData=getGear(selectedProfile()),loot=getCollectedLoot()){return stackLoot(loot).length+stackRows(gearData?.inventory||[],stacking()).length;}
// Would adding this corpse row push the bag past its budget? Stacking onto an open stack is always free.
function bagFits(row){const gear=getGear(selectedProfile());const before=bagSlotsUsed(gear),cap=bagCapacity();
  const after=ITEM_BY_ID[row.id]?bagSlotsUsed({...gear,inventory:[...(gear?.inventory||[]),row.id]}):bagSlotsUsed(gear,[...getCollectedLoot(),{...row}]);
  return after<=before||after<=cap;}
const bagFullMessage=()=>`Bag full (${bagCapacity()} slots). Discard something to make room.`;
// Discard mode: an explicit toggle, so a normal click can never throw gear away. Each tap removes the whole stack in that slot.
let bagDiscardMode=false;
// Take up to `count` of a bag stack out. Returns what was removed, so the trader can offer it back.
function removeBagItems(item,count=item?.count||1){if(!item)return null;const profile=selectedProfile();let left=Math.max(1,count);const taken=[];
  if(item.id&&GEAR[item.id]){const g=getGear(profile);g.inventory=g.inventory.filter(id=>{if(id===item.id&&left>0){left--;taken.push(id);return false;}return true;});saveGear(profile,g);return{kind:'gear',ids:taken};}
  const rows=getCollectedLoot(),out=[];for(const r of rows){if(left>0&&r.name===item.name){const n=Math.max(1,r.amount||1),take=Math.min(n,left);left-=take;taken.push({...r,amount:take});if(n>take)out.push({...r,amount:n-take});}else out.push(r);}saveCollectedLoot(out);return{kind:'loot',rows:taken};}
function restoreBagItems(snap){if(!snap)return;const profile=selectedProfile();if(snap.kind==='gear'){const g=getGear(profile);g.inventory.push(...snap.ids);saveGear(profile,g);}else saveCollectedLoot([...getCollectedLoot(),...snap.rows]);}
function discardBagStack(item){if(!item)return;removeBagItems(item);world?.say?.(`Discarded ${item.name}${item.count>1?' ×'+item.count:''}.`);bagSignature='';renderBag();}
function carriedItems(s){
  const profile=selectedProfile(),gear=getGear(profile);
  const items=stackLoot(getCollectedLoot()).map(row=>({...row,iconUrl:row.iconUrl||TROPHY_ART[row.id]||null,type:'Loot material',details:row.description||'Recovered from a corpse.',flavor:'Scavenged from the realms.'}));
  for(const {id,count} of stackRows(gear?.inventory||[],stacking())){const item=GEAR[id];if(item)items.push({id,...item,count,type:item.rarity?`${item.rarity} · ${item.category}`:'Unequipped gear',details:itemDescription(item),flavor:consumableUse(item)?'Click to use.':item.slot&&item.slot!=='junk'?'Click to equip.':sellValue(item)?`Sells for ${sellValue(item)} Croaks in A'jol.`:'Carried item'});else items.push({id:null,name:id,icon:'◇',count,type:'Saved item',details:'Unrecognized saved item retained.',flavor:''});}
  return items;
}
function keyringItems(s){return [['fords','Fragment of Return','The first thread of the greater mystery.'],['steppe','Fragment of Pressure','A weight held inside the Brown.'],['ember','Fragment of Release','A spark awaiting its purpose.']].filter(([id])=>s?.pootalKeys?.[id]).map(([,name,flavor])=>({icon:'✦',name,type:'Quest item · keyring',details:'Recovered. Does not use a bag slot.',flavor}));}
function hideBagTooltip(){bagTooltip.hidden=true;tipArmed=null;}
// Slots show art only; the name lives in the tooltip. Mouse: hover to read, click to act.
// Touch has no hover, so the first tap shows the tooltip and a second tap on the same slot acts.
let tipArmed=null;
const itemTipArt=item=>item?.iconUrl?`<img class="tooltip-art" src="${esc(item.iconUrl)}" alt="">`:'';
function bindSlotTip(el,html,action){
  const show=e=>{bagTooltip.innerHTML=html;bagTooltip.hidden=false;const r=el.getBoundingClientRect();positionBagTooltip(e?.clientX===undefined?{clientX:r.right,clientY:r.top}:e);};
  el.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')show(e);});
  el.addEventListener('pointermove',e=>{if(e.pointerType!=='touch')positionBagTooltip(e);});
  el.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch')hideBagTooltip();});
  el.addEventListener('focus',()=>show());el.addEventListener('blur',hideBagTooltip);
  let touch=false;el.addEventListener('pointerdown',e=>{touch=e.pointerType==='touch';});
  el.addEventListener('click',e=>{
    if(touch&&tipArmed!==el){show({clientX:e.clientX,clientY:e.clientY});tipArmed=el;return;}
    hideBagTooltip();action?.();
  });
}
function positionBagTooltip(e){const x=Math.min(e.clientX+18,innerWidth-bagTooltip.offsetWidth-12),y=Math.min(e.clientY+18,innerHeight-bagTooltip.offsetHeight-12);bagTooltip.style.left=Math.max(8,x)+'px';bagTooltip.style.top=Math.max(8,y)+'px';}
const SLOT_ICON={shoulders:'♜',back:'▥',neck:'✦',ring_1:'◌',ring_2:'◌',belt:'═',head:'♜',chest:'▥',legs:'▤',hands:'✥',feet:'♧',accessory:'✦',mainHand:'⚔',offhand:'⬟'};
let equipmentViewer=null;
function createEquipmentViewer(){
  if(equipmentViewer)return equipmentViewer;
  const host=q('#equipmentCharacterViewer');
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(35,1,.1,50);
  camera.position.set(0,1.8,7.6);camera.lookAt(0,1.25,0);
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.setClearColor(0x000000,0);host.appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xb6c5a4,0x1b1a14,1.5));const lamp=new THREE.DirectionalLight(0xffd7a3,2.5);lamp.position.set(-3,6,5);scene.add(lamp);
  let model=buildPreviewFrog();scene.add(model);
  let viewerProfile;
  const speciesViewer=createSpeciesPreview({scene,initial:model,onChange(m){model=m;equipmentViewer?.sync(viewerProfile);}});
  let drag=false,last=0,spin=0.003;
  renderer.domElement.addEventListener('pointerdown',e=>{drag=true;last=e.clientX;renderer.domElement.setPointerCapture(e.pointerId)});
  renderer.domElement.addEventListener('pointermove',e=>{if(drag){const dx=e.clientX-last;last=e.clientX;model.rotation.y+=dx*.012;spin=dx*.001;}});
  renderer.domElement.addEventListener('pointerup',()=>drag=false);
  renderer.domElement.addEventListener('pointercancel',()=>drag=false);
  function resize(){const r=host.getBoundingClientRect();if(r.width&&r.height){renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix();}}
  new ResizeObserver(resize).observe(host);
  let time=0;function loop(){requestAnimationFrame(loop);if(!bag.hidden){time+=.016;if(!drag)model.rotation.y+=spin;resetFrogRigPose(model);poseFrogRigIdle(model,time,1,false);updateFrogRigSecondary(model,.016,{move:0,action:0,time});renderer.render(scene,camera);}}loop();
  equipmentViewer={sync(profile){viewerProfile=profile;speciesViewer.select(profile?.appearance?.frog).catch(e=>console.error('Swamp Toad equipment model failed',e));const f=FROGS[profile?.appearance?.frog==='toad'?'toad':'tree'];const a=profile?.appearance||{};const base=model.userData.customization?.overallScale||1;model.scale.set(base*1.12*f.scale*f.wide*(Number(a.build||100)/100),base*1.12*f.scale*(.93+.07*(Number(a.head||110)/110)),base*1.12*f.scale*(Number(a.build||100)/100));if(model.userData.materials?.frog?.color)model.userData.materials.frog.color.set(a.color||f.color);if(model.userData.materials?.belly?.color)model.userData.materials.belly.color.set(a.color||f.color).lerp(new THREE.Color('#d1c5a1'),.55);if(model.userData.nativeAnimations)model.userData.syncGear(getGear(profile));else applyPreviewStarterVisuals(model,profile?.discipline||'knight');resize();}};
  return equipmentViewer;
}
function renderBag(){
  if(bag.hidden||!state)return;
  const profile=selectedProfile(),gear=getGear(profile),items=carriedItems(state);
  const signature=JSON.stringify({items,gear,profile:profile?.id,croaks:getCroaks()});if(signature===bagSignature)return;bagSignature=signature;
  q('#equipmentCharacterLabel').textContent=`${profile?.name||'Wanderer'} · ${DISCIPLINES[profile?.discipline]?.label||'Knight'} · ${FROGS[profile?.appearance?.frog]?.label||'Tree Frog'}`;
  const slotMarkup=slot=>{const itemId=gear?.equipped?.[slot],item=GEAR[itemId];const reserved=slot==='offhand'&&occupiedSlots(GEAR[gear?.equipped?.mainHand]).length===2;return `<button class="equipment-slot${item?' filled':''}${reserved?' reserved':''}" data-unequip-slot="${slot}" data-gear-slot="${slot}" ${item?'':'aria-disabled="true"'} aria-label="${item?esc(GEAR_SLOTS[slot]+': '+item.name+'. Unequip'):esc(GEAR_SLOTS[slot]+': '+(reserved?'both hands occupied':'empty'))}"><span class="slot-icon${item?.iconUrl?' has-art':''}">${item?itemArt(item,SLOT_ICON[slot]):SLOT_ICON[slot]}</span></button>`};
  q('#equipmentSlotsLeft').innerHTML=['head','chest','legs','shoulders','back','belt'].map(slotMarkup).join('');
  q('#equipmentSlotsRight').innerHTML=['hands','feet','neck','ring_1','ring_2','accessory'].map(slotMarkup).join('');
  q('#equipmentWeapons').innerHTML=['mainHand','offhand'].map(slotMarkup).join('');
  bag.querySelectorAll('[data-unequip-slot]').forEach(btn=>{const slot=btn.dataset.unequipSlot,id=gear?.equipped?.[slot],item=GEAR[id],reserved=btn.classList.contains('reserved');
    const html=item?`${itemTipArt(item)}<strong>${esc(item.name)}</strong><small>${esc(GEAR_SLOTS[slot])}${item.rarity?' · '+esc(item.rarity):''}</small><p>${esc(item.category?itemDescription(item):item.stat||'')}</p><i>Click to unequip.</i>`:`<strong>${esc(GEAR_SLOTS[slot])}</strong><small>${reserved?'Both hands occupied':'Empty slot'}</small>`;
    bindSlotTip(btn,html,()=>{if(id)transferGear(selectedProfile(),id,'equipment',slot);});});
  const bonus=gearBonuses(profile);q('#equipmentBonusLine').textContent=`${formatStats(equipmentStats(gear,GEAR))} · Starter: Fiber +${bonus.vitality} · Pressure +${bonus.might} · Brown +${bonus.arcana} · Gut +${bonus.endurance}`;
  const cap=bagCapacity(),slots=Math.max(cap,items.length),keys=keyringItems(state);
  const capEl=q('#bagCapacity');if(capEl){capEl.textContent=`${items.length} / ${cap}`;capEl.classList.toggle('full',items.length>=cap);}
  bagGrid.innerHTML=Array.from({length:slots},(_,i)=>items[i]?`<button class="bag-slot filled${i>=cap?' over':''}" data-slot="${i}" data-rarity="${items[i].rarity||'common'}" data-tier="${items[i].tier||''}" aria-label="${esc(items[i].name)}"><span class="${items[i].iconUrl?'has-art':''}">${itemArt(items[i])}</span>${items[i].count>1?`<em>${items[i].count}</em>`:''}</button>`:'<div class="bag-slot empty" aria-hidden="true"></div>').join('');
  bagGrid.querySelectorAll('[data-slot]').forEach(slot=>{const item=items[Number(slot.dataset.slot)];
    bindSlotTip(slot,`${itemTipArt(item)}<strong>${esc(item.name)}${item.count>1?` <span class="tip-count">×${item.count}</span>`:''}</strong><small>${esc(item.type)}</small><p>${esc(item.details)}</p><i>${esc(item.flavor)}${Number(slot.dataset.slot)>=cap?' · Over capacity, kept from an older save.':''}</i>${bagDiscardMode?'<b class="tip-discard">Click to discard this stack.</b>':''}`,bagDiscardMode?()=>discardBagStack(item):item.id&&consumableUse(GEAR[item.id])?()=>useBagConsumable(item):item.id?()=>transferGear(selectedProfile(),item.id,'inventory'):null);});
  bagGrid.querySelectorAll('[data-slot]').forEach(slot=>{const item=items[Number(slot.dataset.slot)];if(item?.id&&consumableUse(GEAR[item.id])){slot.draggable=true;slot.addEventListener('dragstart',e=>{e.dataTransfer.setData('text/bc-item',item.id);e.dataTransfer.effectAllowed='copy';});}});
  bagGrid.classList.toggle('discarding',bagDiscardMode);const dt=q('#bagDiscardToggle');if(dt){dt.setAttribute('aria-pressed',String(bagDiscardMode));dt.textContent=bagDiscardMode?'Done':'Discard';}
  const ring=q('#bagKeyring');if(ring){ring.hidden=!keys.length;ring.innerHTML=keys.map((k,i)=>`<button class="keyring-item" data-key="${i}" aria-label="${esc(k.name)}">${esc(k.icon)}</button>`).join('');ring.querySelectorAll('[data-key]').forEach(b=>{const k=keys[Number(b.dataset.key)];bindSlotTip(b,`<strong>${esc(k.name)}</strong><small>${esc(k.type)}</small><p>${esc(k.details)}</p><i>${esc(k.flavor)}</i>`,null);});}
  renderWallet();
  createEquipmentViewer().sync(profile);
}
function openBag(){if(!world||game.hidden||state?.loading||state?.mode==='dead'||state?.pootalDialog)return;if(!menu.hidden)closeMenu();bag.hidden=false;world.setPaused?.(true);bagSignature='';renderBag();q('#bagClose').focus();}
function closeBag(){if(bag.hidden)return;bag.hidden=true;bagDiscardMode=false;hideBagTooltip();world?.setPaused?.(false);}
q('#bagClose').addEventListener('click',closeBag);
q('#bagDiscardToggle')?.addEventListener('click',()=>{bagDiscardMode=!bagDiscardMode;hideBagTooltip();bagSignature='';renderBag();});
// 2.6.5 — Croaks wallet and character-bound corpse rewards.
const croakKey=profile=>`browncraft-croaks-v1-${profile?.id||'guest'}`;
const lootBagKey=profile=>`browncraft-loot-items-v1-${profile?.id||'guest'}`;
const corpseRewards=new Map();
let openCorpseId=null;
function getCroaks(profile=selectedProfile()){
  let p=null;try{p=readBayouPurse(localStorage,profile?.id);}catch{}
  return p?.croaks??Math.max(0,Math.floor(Number(localStorage.getItem(croakKey(profile))||0)||0));
}
function writeCroaks(profile,total){
  const current=readBayouPurse(localStorage,profile?.id),croaks=Math.max(0,Math.round(total));
  if(current)writeBayouPurse(localStorage,profile.id,{...current,croaks});else localStorage.setItem(croakKey(profile),String(croaks));
}
const walletParts=amount=>({gold:Math.floor(amount/100),silver:Math.floor(amount%100/10),copper:amount%10});
// 2.9.1 · Old starter and keepsake IDs in saved data are renamed to their standard IDs on load.
const LEGACY_ID_MAP={"rusty_sword": "BC-STR-0001", "dull_dagger": "BC-STR-0002", "warped_wand": "BC-STR-0003", "branch_staff": "BC-STR-0004", "wooden_guard": "BC-STR-0005", "worn_tunic": "BC-STR-0006", "faded_robe": "BC-STR-0007", "patched_vest": "BC-STR-0008", "moss_wrap": "BC-STR-0009", "cracked_helm": "BC-STR-0010", "mossy_boots": "BC-STR-0011", "trophy-amber-resin": "BC-RSN-0001", "trophy-brownstone": "BC-RSN-0002", "trophy-spore-cinder": "BC-RSN-0003"};
const migrateId=id=>LEGACY_ID_MAP[id]||id;
const normalizeCollectedLoot=rows=>rows.map(r=>r&&LEGACY_ID_MAP[r.id]?{...r,id:LEGACY_ID_MAP[r.id],iconUrl:null}:r);
const legacyCollectedLoot=profile=>JSON.parse(localStorage.getItem(lootBagKey(profile))||'[]');
const getCollectedLoot=(profile=selectedProfile())=>{try{
  const stored=readBayouPurse(localStorage,profile?.id);
  return normalizeCollectedLoot(stored?.loot===undefined?legacyCollectedLoot(profile):stored.loot);
}catch{return[]}};
const saveCollectedLoot=(items,profile=selectedProfile())=>{
  const current=readBayouPurse(localStorage,profile?.id);
  if(current)writeBayouPurse(localStorage,profile.id,{...current,loot:items});
  else localStorage.setItem(lootBagKey(profile),JSON.stringify(items));
};
function renderWallet(){const el=q('#croaksWallet');if(!el)return;const c=walletParts(getCroaks());el.innerHTML=[['gold',c.gold],['silver',c.silver],['copper',c.copper]].map(([k,n])=>`<div class="croak-unit" title="${k} Croaks"><i class="croak-dot ${k}"></i><strong>${n.toLocaleString()}</strong><small>${k}</small></div>`).join('');}
// Picture when the item has art, otherwise its symbol.
const itemArt=(item,fallback='◈')=>item?.iconUrl?`<img class="item-art" src="${esc(item.iconUrl)}" alt="" loading="lazy" decoding="async" draggable="false">`:esc(item?.icon||fallback);
// Bad-luck protection, per character: a Covenant piece by the 25th Guardian kill without one, Brownforged by the 150th elite.
const PITY_COVENANT=25,PITY_FORGED=150;
const lootPityKey=profile=>`browncraft-loot-pity-v1-${profile?.id||'guest'}`;
function getLootPity(){try{const v=JSON.parse(localStorage.getItem(lootPityKey(selectedProfile()))||'{}');return{covenant:Number(v.covenant)||0,forged:Number(v.forged)||0};}catch{return{covenant:0,forged:0};}}
const saveLootPity=p=>localStorage.setItem(lootPityKey(selectedProfile()),JSON.stringify(p));
function makeCorpseRewards(info){
  // Roll once at death: reopening never re-rolls.
  // 2.7.0: realm, depth along the passage, elites, caches and the passage's Movement all shape the roll.
  const profile=rewardProfile(info),level=world?.state?.level||1;
  const [lo,hi]=profile.croaks,total=lo+Math.floor(Math.random()*(hi-lo+1));
  // 2.8.1: tier odds by source, realm-only items, Fragments held, Guardian floor and pity.
  const source=info.boss?'guardian':info.cache==='chest'?'chest':info.cache==='trash'?'trash':info.elite?'elite':'common';
  const base={level,realm:info.zone||null,fragments:Object.values(state?.pootalKeys||{}).filter(Boolean).length,luck:profile.luck,pools:profile.pools};
  const pity=getLootPity(),drops=[];
  if(source==='guardian'){
    const force=pity.covenant+1>=PITY_COVENANT?'covenant':null;
    const main=rollLoot({...base,source,floor:'brownmarked',force});drops.push(main);
    pity.covenant=main?.tier==='covenant'?0:pity.covenant+1;
  }else if(Math.random()<profile.itemChance){
    const force=source==='elite'&&pity.forged+1>=PITY_FORGED?'brownforged':null;
    const main=rollLoot({...base,source,force});drops.push(main);
    if(source==='elite')pity.forged=main?.tier==='brownforged'?0:pity.forged+1;
  }
  if(Math.random()<profile.bonusItemChance)drops.push(rollLoot({...base,source:source==='guardian'?'elite':source,luck:profile.luck+.5}));
  saveLootPity(pity);
  const rows=[{id:'croaks',kind:'currency',name:'Croaks',amount:total},...drops.filter(Boolean).map(item=>({id:item.id,kind:'item',name:item.name,tier:item.tier,rarity:item.rarity,icon:item.icon,iconUrl:item.iconUrl,description:itemDescription(item),amount:1}))];
  if(profile.trophy&&Math.random()<profile.trophy.chance){const [lo,hi]=profile.trophy.amount||[1,1];rows.push({id:profile.trophy.id,kind:'material',name:profile.trophy.name,icon:profile.trophy.icon,iconUrl:TROPHY_ART[profile.trophy.id]||null,description:profile.trophy.description,amount:lo+Math.floor(Math.random()*(hi-lo+1))});}
  corpseRewards.set(info.enemyId,{name:info.name,rows});
}
function croakVisual(amount){const p=walletParts(amount);const denomination=p.gold?'100':p.silver?'10':'1';const units=p.gold||p.silver||p.copper;const shape=units>=50?'Stack':units>=10?'LoosePile':'';return `assets/croaks/Croaks_${denomination}${shape?'_'+shape:''}.png`;}
function renderLoot(){
  const modal=q('#corpseLoot');if(modal.hidden||!openCorpseId)return;
  const corpse=corpseRewards.get(openCorpseId);if(!corpse){closeLoot();return;}
  q('#corpseLootName').textContent=corpse.name;
  q('#corpseLootRows').innerHTML=corpse.rows.map((entry,i)=>`<div class="corpse-loot-row" data-tier="${entry.tier||''}"><div class="corpse-loot-icon">${entry.kind==='currency'?`<img src="${croakVisual(entry.amount)}" alt="Croaks" loading="lazy">`:itemArt(entry)}</div><div class="corpse-loot-desc"><strong>${esc(entry.name)}</strong><small>${entry.kind==='currency'?esc(entry.amount+' Croaks · '+(walletParts(entry.amount).gold?'Gold':walletParts(entry.amount).silver?'Silver':'Copper')+' denomination'):esc(entry.description||'Loot item')}</small></div><button data-take="${i}" aria-label="Take ${esc(entry.name)}">Take</button></div>`).join('')||'<p class="corpse-empty">Nothing remains.</p>';
  modal.querySelectorAll('[data-take]').forEach(b=>b.onclick=()=>takeCorpseRow(Number(b.dataset.take)));
  q('#corpseLootAll').disabled=!corpse.rows.length;
  const full=q('#corpseLootFull');if(full)full.hidden=bagFits({id:'__probe',kind:'material',name:'__probe__'});
}
function takeCorpseRow(index){
  const corpse=corpseRewards.get(openCorpseId);if(!corpse)return;
  const row=corpse.rows[index];if(!row)return;
  if(row.kind!=='currency'&&!bagFits(row)){world?.say?.(bagFullMessage());const msg=q('#corpseLootFull');if(msg)msg.hidden=false;return false;}
  if(row.kind==='currency')writeCroaks(selectedProfile(),getCroaks()+row.amount);
  else if(ITEM_BY_ID[row.id]){const gear=getGear(selectedProfile());gear.inventory.push(row.id);saveGear(selectedProfile(),gear);}else {const items=getCollectedLoot();items.push({...row});saveCollectedLoot(items);}
  if(String(row.id).startsWith('BC-RSN-'))world?.storyEvidence?.('resin');
  corpse.rows.splice(index,1);bagSignature='';renderWallet();
  if(!bag.hidden)renderBag();
  if(!corpse.rows.length){world?.markCorpseLooted(openCorpseId);corpseRewards.delete(openCorpseId);closeLoot();}else renderLoot();
  return true;
}
function openLoot(info){
  if(game.hidden||state?.mode==='dead'||state?.loading)return;
  if(!corpseRewards.has(info.enemyId))makeCorpseRewards(info);
  if(!bag.hidden)closeBag();if(!menu.hidden)closeMenu();
  openCorpseId=info.enemyId;q('#corpseLoot').hidden=false;world?.setPaused?.(true);renderLoot();q('#corpseLootAll').focus();
}
function closeLoot(){const panel=q('#corpseLoot');if(panel.hidden)return;panel.hidden=true;openCorpseId=null;world?.setPaused?.(false);}
q('#corpseLootClose').onclick=closeLoot;
q('#corpseLootAll').onclick=()=>{const corpse=corpseRewards.get(openCorpseId);if(!corpse)return;let i=0;while(corpseRewards.has(openCorpseId)&&i<corpse.rows.length){if(takeCorpseRow(i)===false)i++;}};

const desktopControls = q('#desktopControls');
const mobileControls = q('#mobileControls');
const deathScreen = q('#deathScreen');
const guardianVictory=q('#guardianVictory');
let guardianVictoryTimer=null;
function hideGuardianVictory(){clearTimeout(guardianVictoryTimer);guardianVictory.classList.remove('visible');guardianVictory.hidden=true;}
function showGuardianVictory({name,access}){hideGuardianVictory();q('#guardianVictoryName').textContent=name;q('#guardianVictoryAccess').textContent='• Access to '+access+' obtained';guardianVictory.hidden=false;requestAnimationFrame(()=>guardianVictory.classList.add('visible'));guardianVictoryTimer=setTimeout(hideGuardianVictory,4200);}
const deathContinueBtn = q('#deathContinueBtn');
const deathQuitBtn = q('#deathQuitBtn');
const loginBgVideos = [q('#loginBgVideoA'), q('#loginBgVideoB')].filter(Boolean);
const LOGIN_BG_VIDEO = './assets/login-bg-video.mp4';

function initLoginBackgroundVideo(){
  if (loginBgVideos.length < 2) return;
  const overlap = 1.15;
  let activeIndex = 0;
  let swapping = false;

  async function crossfadeToNext(){
    if (swapping) return;
    swapping = true;
    const current = loginBgVideos[activeIndex];
    const next = loginBgVideos[1 - activeIndex];
    try {
      next.currentTime = 0;
      await next.play();
    } catch (_) {
      swapping = false;
      return;
    }
    next.classList.add('active');
    current.classList.remove('active');
    activeIndex = 1 - activeIndex;
    setTimeout(() => {
      current.pause();
      current.currentTime = 0;
      swapping = false;
    }, Math.max(500, overlap * 1000 + 120));
  }

  loginBgVideos.forEach((video, index) => {
    video.src = LOGIN_BG_VIDEO;
    video.loop = false;
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.setAttribute('webkit-playsinline', 'true');
    video.addEventListener('timeupdate', () => {
      if (index !== activeIndex || swapping) return;
      const duration = video.duration || 20;
      if (duration - video.currentTime <= overlap) crossfadeToNext();
    });
    video.addEventListener('ended', () => {
      if (index === activeIndex) crossfadeToNext();
    });
  });

  const kick = () => loginBgVideos[activeIndex]?.play().catch(() => {});
  loginBgVideos[0].addEventListener('canplay', kick, { once: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) loginBgVideos.forEach(v => v.pause());
    else kick();
  });
  entry.addEventListener('pointerdown', kick, { passive: true });
  entry.addEventListener('keydown', kick);
  kick();
}

initLoginBackgroundVideo();

const CHAR_KEY = 'browncraft-alpha11-characters';
const LEGACY_SAVE = 'browncraft-build05-progress';
const MAX_CHARACTERS = 8;
const DISCIPLINES = {
  knight: { label: 'Knight', blurb: 'Steel and steadfast guard', vitality: 2, might: 2, arcana: 2, endurance: 2, stamRegen: 1 },
  mage: { label: 'Mage', blurb: 'Pair words to shape Pressure, Release and Return', vitality: 1, might: 1, arcana: 4, endurance: 2, stamRegen: 1 },
  caster: { label: 'Warlock', blurb: 'Forbidden Brown arts', vitality: 1, might: 1, arcana: 4, endurance: 2, stamRegen: 1 },
  rogue: { label: 'Rogue', blurb: 'Speed and precision', vitality: 1, might: 2, arcana: 2, endurance: 3, stamRegen: 1.4 },
  shaman: { label: 'Shaman', blurb: 'Primal rites and renewal', vitality: 2, might: 1, arcana: 3, endurance: 2, stamRegen: 1.12 }
};
const FROGS = {
  tree:{label:'Tree Frog',scale:1,wide:.94,color:'#789c55'},
  bull:{label:'Bullfrog',scale:1.1,wide:1.12,color:'#6f8650'},
  dart:{label:'Dart Frog',scale:.89,wide:.94,color:'#389cbd'},
  horned:{label:'Horned Frog',scale:.98,wide:1.2,color:'#aaa054'},
  glass:{label:'Glass Frog',scale:.95,wide:.88,color:'#9bbc98'},
  toad:{label:'Swamp Toad',scale:1.04,wide:1.15,color:'#857050'}
};
const LEGACY_GEAR = {
  'BC-STR-0001':{name:'Rusty Sword',slot:'mainHand',stat:'Pressure +1',bonus:{might:1},icon:'⚔'},
  'BC-STR-0005':{name:'Wooden Guard',slot:'offhand',stat:'Fiber +1',bonus:{vitality:1},icon:'⬟'},
  'BC-STR-0006':{name:'Worn Tunic',slot:'chest',stat:'Fiber +1',bonus:{vitality:1},icon:'▤'},
  'BC-STR-0003':{name:'Warped Wand',slot:'mainHand',stat:'Brown +1',bonus:{arcana:1},icon:'✧'},
  'BC-STR-0007':{name:'Faded Robe',slot:'chest',stat:'Brown +1',bonus:{arcana:1},icon:'▥'},
  'BC-STR-0002':{name:'Dull Dagger',slot:'mainHand',stat:'Pressure +1',bonus:{might:1},icon:'⚔'},
  'BC-STR-0008':{name:'Patched Vest',slot:'chest',stat:'Gut +1',bonus:{endurance:1},icon:'▤'},
  'BC-STR-0004':{name:'Carved Branch',slot:'mainHand',stat:'Brown +1',bonus:{arcana:1},icon:'☘'},
  'BC-STR-0009':{name:'Mossbound Wrap',slot:'chest',stat:'Fiber +1',bonus:{vitality:1},icon:'▤'},
  'BC-STR-0010':{name:'Cracked Helm',slot:'head',stat:'Fiber +1',bonus:{vitality:1},icon:'♜'},
  'BC-STR-0011':{name:'Mossy Boots',slot:'feet',stat:'Gut +1',bonus:{endurance:1},icon:'♧'}
};
// Starter gear has its own art in assets/items, named by its ID (2.9.0). The generic UI art stays as a fallback.
const UI_ART=name=>new URL(`./assets/ui/${name}.webp`,import.meta.url).href;
const ITEM_ART=id=>new URL(`./assets/items/${id}.webp`,import.meta.url).href;
for(const id of Object.keys(LEGACY_GEAR))LEGACY_GEAR[id].iconUrl=ITEM_ART(id);
// Realm resin (the former keepsakes) uses BC-RSN IDs and lives in assets/items since 2.9.1. Final art since 2.9.3.
const TROPHY_ART={'BC-RSN-0001':ITEM_ART('BC-RSN-0001'),'BC-RSN-0002':ITEM_ART('BC-RSN-0002'),'BC-RSN-0003':ITEM_ART('BC-RSN-0003')};
const GEAR={...LEGACY_GEAR,...ITEM_BY_ID};
const GEAR_SLOTS=SLOTS;
const STARTER_GEAR={
  knight:{mainHand:'BC-STR-0001',offhand:'BC-STR-0005',chest:'BC-STR-0006'},
  mage:{mainHand:'BC-STR-0003',chest:'BC-STR-0007'},
  caster:{mainHand:'BC-STR-0003',chest:'BC-STR-0007'},
  rogue:{mainHand:'BC-STR-0002',chest:'BC-STR-0008'},
  shaman:{mainHand:'BC-STR-0004',chest:'BC-STR-0009'}
};
const gearKeyFor=id=>`browncraft-gear-v1:${id}`;
function getGear(profile){if(!profile)return null;let data;try{data=readBayouPurse(localStorage,profile.id)?.gear??JSON.parse(localStorage.getItem(gearKeyFor(profile.id))||'null')}catch{};if(data&&typeof data==='object'&&Array.isArray(data.inventory)&&data.equipped){data.inventory=data.inventory.map(migrateId);for(const k of Object.keys(data.equipped))data.equipped[k]=migrateId(data.equipped[k]);}return data&&typeof data==='object'&&Array.isArray(data.inventory)&&data.equipped?data:{equipped:{...STARTER_GEAR[profile.discipline]||STARTER_GEAR.knight},inventory:[]};}
function saveGear(profile,data){
 const current=readBayouPurse(localStorage,profile.id);
 if(current)writeBayouPurse(localStorage,profile.id,{...current,gear:data});else localStorage.setItem(gearKeyFor(profile.id),JSON.stringify(data));
}
function readWardrobeRecord(profile){
  const record=readBayouPurse(localStorage,profile.id);
  const loot=normalizeCollectedLoot(record?.loot===undefined?legacyCollectedLoot(profile):record.loot);
  return {...record,gear:getGear(profile),croaks:record?.croaks??getCroaks(profile),loot};
}
function transferGear(profile,itemId,source,slot){
 const data=getGear(profile),item=GEAR[itemId];if(!data||!item)return false;
 const level=state&&world?.profile?.id===profile.id?state.level:progressFor(profile).level;
 const usedBefore=bagSlotsUsed(data);
 const ok=source==='inventory'?equipItem(data,itemId,GEAR,level):unequipItem(data,itemId,slot||Object.keys(data.equipped).find(s=>data.equipped[s]===itemId));
 if(ok&&bagSlotsUsed(data)>Math.max(usedBefore,bagCapacity(profile))){world?.say?.(bagFullMessage());return false;}
 if(!ok){world?.say?.(item.slot?`Requires level ${item.level_required||1}.`:'This item is carried in your bag. Its effects are not active yet.');return false;}
 saveGear(profile,data);updateGearOnWorld(profile);return true;
}
function gearBonuses(profile){const bonuses={vitality:0,might:0,arcana:0,endurance:0};Object.values(getGear(profile)?.equipped||{}).forEach(id=>{Object.entries(GEAR[id]?.bonus||{}).forEach(([key,value])=>bonuses[key]+=value)});return bonuses;}
function updateGearOnWorld(profile){if(world&&profile?.id===selectedProfile()?.id){world.setFlaskBonus?.(getFlaskVessels(profile));world.characterGear=getGear(profile);world.playerObj?.userData.syncGear?.(world.characterGear);world.characterItemStats=equipmentStats(world.characterGear,GEAR);world.characterLegacyBonuses=gearBonuses(profile);world.applyDerivedStats(false);world.emit();world.dispatchEvent(new CustomEvent('character-gear-changed',{detail:world.characterGear}));}bagSignature='';if(!menu.hidden)renderMenu();if(!bag.hidden)renderBag();}


let world = null;
let state = null;
let currentTab = 'character';
let layout = localStorage.getItem('browncraft-control-layout') || (matchMedia('(max-width:760px)').matches ? 'mobile' : 'desktop');
let characters = loadCharacters();
let selectedCharacterId = characters[0]?.id || null;
let selectedDiscipline = 'knight';
let selectedFrog = 'tree';
let preview = null;
let authMode = 'guest';
let skeletonDebug = false;
let deathRevealTimer = null;

function hideDeathScreen(){
  clearTimeout(deathRevealTimer); deathRevealTimer = null;
  deathScreen.classList.remove('visible','ready');
  deathScreen.hidden = true;
  deathContinueBtn.disabled = false;
  deathQuitBtn.disabled = false;
}

function showDeathScreen(){
  if(!deathScreen.hidden) return;
  deathScreen.hidden = false;
  deathContinueBtn.disabled = true;
  deathQuitBtn.disabled = true;
  requestAnimationFrame(()=>requestAnimationFrame(()=>deathScreen.classList.add('visible')));
  deathRevealTimer = setTimeout(()=>{
    deathScreen.classList.add('ready');
    deathContinueBtn.disabled = false;
    deathQuitBtn.disabled = false;
    deathContinueBtn.focus();
  }, 1450);
}

const SOUND_KEY = 'browncraft-sound-enabled';
const titleMusic = new Audio('./assets/an-intro.mp3');
titleMusic.loop = true;
titleMusic.preload = 'auto';
titleMusic.volume = 0.0;
let soundEnabled = localStorage.getItem(SOUND_KEY) !== '0';
let audioUnlocked = false;
let audioFadeRaf = null;

const REALM_TRACK_PATHS = {
  hearth: './assets/music/ajol.mp3',
  fords: './assets/music/weeping-fjarts.mp3',
  steppe: './assets/music/assfall-steppe.mp3',
  ember: './assets/music/emberpood.mp3',
  stillwater: './assets/music/ol-mudds-melody.mp3',
  boss1: './assets/music/boss-battle-1.mp3',
  boss2: './assets/music/boss-battle-2.mp3'
};
const realmMusic = new Audio();
realmMusic.loop = true;
realmMusic.preload = 'none';
realmMusic.volume = 0;
let activeRealmTrack = null;
let realmAudioUnlocked = false;
let realmSwitchToken = 0;
let lastMusicState = { zone: null, boss: false };

function fadeRealmVolume(target, ms = 650){
  const token = ++realmSwitchToken;
  const start = realmMusic.volume;
  const t0 = performance.now();
  return new Promise(resolve => {
    const tick = now => {
      if(token !== realmSwitchToken){ resolve(false); return; }
      const k = Math.max(0, Math.min(1, (now - t0) / Math.max(1, ms)));
      realmMusic.volume = start + (target - start) * k;
      if(k < 1) requestAnimationFrame(tick);
      else { resolve(true); }
    };
    requestAnimationFrame(tick);
  });
}

async function primeRealmMusic(key = 'hearth'){
  if(!soundEnabled || !REALM_TRACK_PATHS[key]) return;
  const token = ++realmSwitchToken;
  try {
    activeRealmTrack = key;
    realmMusic.src = REALM_TRACK_PATHS[key];
    realmMusic.currentTime = 0;
    realmMusic.volume = 0.001;
    await realmMusic.play();
    if(token !== realmSwitchToken) return;
    realmAudioUnlocked = true;
  } catch (_) {
    realmAudioUnlocked = false;
  }
}

async function switchRealmMusic(key, { restart = false } = {}){
  if(!soundEnabled || !key || !REALM_TRACK_PATHS[key]) return;
  const same = activeRealmTrack === key && realmMusic.src.includes(REALM_TRACK_PATHS[key].split('/').pop());
  if(same && !realmMusic.paused){
    fadeRealmVolume(key.startsWith('boss') ? 0.5 : 0.38, 500);
    return;
  }
  const myToken = ++realmSwitchToken;
  if(!realmMusic.paused && realmMusic.volume > 0.01){
    const start = realmMusic.volume;
    const t0 = performance.now();
    await new Promise(resolve => {
      const tick = now => {
        if(myToken !== realmSwitchToken){ resolve(false); return; }
        const k = Math.max(0, Math.min(1, (now - t0) / 360));
        realmMusic.volume = start * (1 - k);
        if(k < 1) requestAnimationFrame(tick); else resolve(true);
      };
      requestAnimationFrame(tick);
    });
    if(myToken !== realmSwitchToken) return;
  }
  activeRealmTrack = key;
  realmMusic.src = REALM_TRACK_PATHS[key];
  if(restart) realmMusic.currentTime = 0;
  realmMusic.volume = 0.001;
  try {
    await realmMusic.play();
    realmAudioUnlocked = true;
    const target = key.startsWith('boss') ? 0.5 : 0.38;
    const start = realmMusic.volume;
    const t0 = performance.now();
    const token = realmSwitchToken;
    const tick = now => {
      if(token !== realmSwitchToken) return;
      const k = Math.max(0, Math.min(1, (now - t0) / 700));
      realmMusic.volume = start + (target - start) * k;
      if(k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  } catch (_) {
    realmAudioUnlocked = false;
  }
}

function stopRealmMusic(){
  const token = ++realmSwitchToken;
  activeRealmTrack = null;
  lastMusicState = { zone: null, boss: false };
  if(!realmMusic.paused){
    const start = realmMusic.volume;
    const t0 = performance.now();
    const tick = now => {
      if(token !== realmSwitchToken) return;
      const k = Math.max(0, Math.min(1, (now - t0) / 300));
      realmMusic.volume = start * (1 - k);
      if(k < 1) requestAnimationFrame(tick);
      else if(token === realmSwitchToken) { realmMusic.pause(); realmMusic.removeAttribute('src'); realmMusic.load(); }
    };
    requestAnimationFrame(tick);
  } else if(token === realmSwitchToken) {
    realmMusic.removeAttribute('src');
    realmMusic.load();
  }
}

function syncRealmMusic(s){
  if(!s || game.hidden || !soundEnabled) return;
  const boss = !!s.bossBattle;
  const zone = s.zone || 'hearth';
  const changed = zone !== lastMusicState.zone || boss !== lastMusicState.boss;
  if(!changed) return;
  const enteringBoss = boss && !lastMusicState.boss;
  lastMusicState = { zone, boss };
  if(['sluice','gauge','wick'].includes(zone)){stopRealmMusic();lastMusicState={zone,boss};return;}
  if(boss) switchRealmMusic('boss1', { restart: enteringBoss });
  else switchRealmMusic(zone);
}

function setMusicVolume(target, ms = 450, pauseAtEnd = false){
  cancelAnimationFrame(audioFadeRaf);
  const start = titleMusic.volume;
  const t0 = performance.now();
  const tick = now => {
    const k = Math.max(0, Math.min(1, (now - t0) / Math.max(1, ms)));
    titleMusic.volume = start + (target - start) * k;
    if(k < 1) audioFadeRaf = requestAnimationFrame(tick);
    else if(pauseAtEnd && target <= 0.001) titleMusic.pause();
  };
  audioFadeRaf = requestAnimationFrame(tick);
}

function updateSoundButton(){
  const btn = q('#soundBtn');
  if(!btn) return;
  btn.dataset.on = soundEnabled ? '1' : '0';
  btn.textContent = `Sound · ${soundEnabled ? 'On' : 'Off'}`;
}

async function startTitleMusic(){
  if(!soundEnabled) return;
  try {
    if(titleMusic.paused) await titleMusic.play();
    audioUnlocked = true;
    setMusicVolume(0.46, 650);
  } catch (_) {
    // Browsers may reject play() until a user gesture. unlockTitleAudio handles that path.
  }
}

function stopTitleMusic(){
  if(titleMusic.paused) return;
  setMusicVolume(0, 500, true);
}

function unlockTitleAudio(){
  if(audioUnlocked || !soundEnabled) return;
  startTitleMusic();
}

function toggleSound(){
  soundEnabled = !soundEnabled;
  localStorage.setItem(SOUND_KEY, soundEnabled ? '1' : '0');
  updateSoundButton();
  if(soundEnabled) {
    if(!entry.hidden || !characterSelect.hidden) startTitleMusic();
    else if(!game.hidden && state) { lastMusicState = { zone: null, boss: false }; if(realmMusic.paused) Promise.resolve(['sluice','gauge','wick'].includes(state.zone)?null:primeRealmMusic(state.bossBattle?'boss1':(state.zone||'hearth'))).then(()=>syncRealmMusic(state)); else syncRealmMusic(state); }
  } else {
    stopTitleMusic();
    stopRealmMusic();
  }
}

updateSoundButton();
entry.addEventListener('pointerdown', unlockTitleAudio, {passive:true});
entry.addEventListener('keydown', unlockTitleAudio);
characterSelect.addEventListener('pointerdown', unlockTitleAudio, {passive:true});
characterSelect.addEventListener('keydown', unlockTitleAudio);

const pct = (v,m) => `${Math.max(0,Math.min(100,m? v/m*100:0))}%`;
const saveKeyFor = id => `browncraft-alpha11-progress:${id}`;
const esc = s => String(s ?? '').replace(/[&<>'"]/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[ch]));

function loadCharacters(){
  try {
    let list = JSON.parse(localStorage.getItem(CHAR_KEY) || '[]');
    if (!Array.isArray(list)) list = [];
    if (!list.length) {
      const legacy = JSON.parse(localStorage.getItem(LEGACY_SAVE) || 'null');
      if (legacy) {
        const id = `wanderer-${Date.now()}`;
        const profile = { id, name:'The Wanderer', discipline:'knight', createdAt:Date.now() };
        list.push(profile);
        localStorage.setItem(CHAR_KEY, JSON.stringify(list));
        localStorage.setItem(saveKeyFor(id), JSON.stringify({...legacy, characterName:profile.name, discipline:'knight'}));
      }
    }
    return list.slice(0, MAX_CHARACTERS);
  } catch (_) { return []; }
}
function persistCharacters(){ localStorage.setItem(CHAR_KEY, JSON.stringify(characters)); }
function selectedProfile(){ return characters.find(c=>c.id===selectedCharacterId) || null; }
function progressFor(profile){
  if(!profile) return null;
  const d = DISCIPLINES[profile.discipline] || DISCIPLINES.knight;
  try {
    const s = JSON.parse(localStorage.getItem(saveKeyFor(profile.id)) || 'null');
    return {
      level:s?.level || 1, xp:s?.xp || 0,
      vitality:s?.vitality || d.vitality, might:s?.might || d.might,
      arcana:s?.arcana || d.arcana, endurance:s?.endurance || d.endurance,
      bossDefeated:!!s?.bossDefeated
    };
  } catch (_) { return {level:1,xp:0,vitality:d.vitality,might:d.might,arcana:d.arcana,endurance:d.endurance}; }
}

function showOnly(section){
  entry.hidden = section !== 'entry';
  characterSelect.hidden = section !== 'characters';
  game.hidden = section !== 'game';
  document.body.classList.toggle('in-game', section === 'game');
  if(section !== 'game') hideDeathScreen();
}
function openCharacterSelect(){
  stopRealmMusic();
  destroyWorld();
  showOnly('characters');
  renderRoster();
  ensurePreview();
  const prof=selectedProfile();preview?.setDiscipline(prof?.discipline||'knight');preview?.setFrog(prof?.appearance||{frog:'tree',head:110,build:100,color:FROGS.tree.color});
  if(soundEnabled && audioUnlocked) startTitleMusic();
}
function beginSession(mode){ authMode = mode; openCharacterSelect(); }
q('#guestBtn').addEventListener('click', ()=>beginSession('guest'));
q('#loginBtn').addEventListener('click', ()=>beginSession('account'));
q('#characterLogoutBtn').addEventListener('click', logout);
q('#soundBtn')?.addEventListener('click', e => {
  e.stopPropagation();
  toggleSound();
});
function logout(){
  stopRealmMusic();
  destroyWorld();
  showOnly('entry');
  if(soundEnabled && audioUnlocked) startTitleMusic();
}

function renderRoster(){
  const list = q('#characterList');
  q('#rosterCount').textContent = `${characters.length} / ${MAX_CHARACTERS}`;
  if (!characters.length) {
    list.innerHTML = `<button class="empty-character" id="emptyCreate" type="button"><strong>No wanderers yet</strong><small>Create a character to begin.</small></button>`;
    q('#emptyCreate').onclick = openCreator;
    selectedCharacterId = null;
  } else {
    if (!characters.some(c=>c.id===selectedCharacterId)) selectedCharacterId = characters[0].id;
    list.innerHTML = characters.map(c => {
      const p=progressFor(c), d=DISCIPLINES[c.discipline]||DISCIPLINES.knight;
      return `<button class="character-row ${c.id===selectedCharacterId?'active':''}" data-character="${c.id}" type="button"><span class="portrait-glyph">◈</span><span><strong>${esc(c.name)}</strong><small>Level ${p.level} · ${d.label}</small></span><em>${p.bossDefeated?'Warden Felled':'A’jol'}</em></button>`;
    }).join('');
    list.querySelectorAll('[data-character]').forEach(b=>b.addEventListener('click',()=>{ selectedCharacterId=b.dataset.character; renderRoster(); }));
    // 2.9.5 · Keep the selected wanderer visible when the list scrolls (phones show two rows).
    { const a=list.querySelector('.character-row.active'); if(a){ const lr=list.getBoundingClientRect(), ar=a.getBoundingClientRect(); if(ar.top<lr.top||ar.bottom>lr.bottom) list.scrollTop+=ar.top-lr.top-6; } }
  }
  const profile=selectedProfile();
  q('#enterRealmBtn').disabled=!profile;
  q('#deleteCharacterBtn').disabled=!profile;
  q('#newCharacterBtn').disabled=characters.length>=MAX_CHARACTERS;
  if(profile){
    const p=progressFor(profile), d=DISCIPLINES[profile.discipline]||DISCIPLINES.knight;
    q('#selectedCharacterName').textContent=profile.name;
    q('#selectedCharacterPath').textContent=`Level ${p.level} ${FROGS[profile.appearance?.frog]?.label||'Tree Frog'} ${d.label} · ${d.blurb}`;
    q('#selectedCharacterStats').innerHTML=`<span>Fiber <b>${p.vitality}</b></span><span>Pressure <b>${p.might}</b></span><span>Brown <b>${p.arcana}</b></span><span>Gut <b>${p.endurance}</b></span>`;
  } else {
    q('#selectedCharacterName').textContent='No Wanderer Selected';
    q('#selectedCharacterPath').textContent='Create a new character to begin.';
    q('#selectedCharacterStats').innerHTML='';
  }
  preview?.setDiscipline(profile?.discipline || 'knight');
  preview?.setFrog(profile?.appearance || {frog:'tree',head:110,build:100,color:FROGS.tree.color});
}

function openCreator(){
  if(characters.length>=MAX_CHARACTERS) return;
  selectedDiscipline='knight';
  selectedFrog='tree';
  q('#frogHead').value=110;q('#frogBuild').value=100;q('#frogColor').value=FROGS.tree.color;
  q('#frogHeadOut').textContent='110%';q('#frogBuildOut').textContent='100%';
  document.querySelectorAll('[data-frog]').forEach(b=>b.classList.toggle('active',b.dataset.frog==='tree'));
  preview?.setFrog(currentCreatorAppearance());preview?.setDiscipline('knight');
  q('#newCharacterModal').hidden=false;document.body.classList.add('creating');
  q('#creatorPreviewMount').appendChild(q('#characterPreview'));
  preview?.resize();updateCreatorPreviewLabel();
  q('#newCharacterName').value='';q('#creatorError').textContent='';
  document.querySelectorAll('[data-discipline]').forEach(b=>b.classList.toggle('active', b.dataset.discipline==='knight'));
  setTimeout(()=>q('#newCharacterName').focus(),50);
}
function closeCreator(){ q('#newCharacterModal').hidden=true;document.body.classList.remove('creating'); q('.character-stage').prepend(q('#characterPreview')); preview?.resize(); renderRoster(); }
function updateCreatorPreviewLabel(){const d=DISCIPLINES[selectedDiscipline]||DISCIPLINES.knight;q('#creatorPreviewLabel').textContent=`${FROGS[selectedFrog]?.label||'Tree Frog'} · ${d.label}`;q('#creatorSubmit').textContent=`Begin as ${d.label}`;renderClassDetail();renderSkinSwatches();}
// 2.10.0 · Creator helpers: class detail, skin presets, random names.
const CLASS_KIT={mage:['Hold In','Push Out','Pull Back','3 cross-school spells'],knight:['Fart Charge','Brown Strike','Brown Shield'],caster:['Brown Bolt','Heavy Strike','Brown Mend'],rogue:['Brown Bolt','Heavy Strike','Brown Mend'],shaman:['Brown Bolt','Heavy Strike','Brown Mend']};
function renderClassDetail(){const d=DISCIPLINES[selectedDiscipline]||DISCIPLINES.knight,gear=Object.values(STARTER_GEAR[selectedDiscipline]||{}).map(id=>LEGACY_GEAR[id]?.name).filter(Boolean);
  const stat=k=>`<span><b>${d[k]}</b>${{vitality:'Fiber',might:'Pressure',arcana:'Brown',endurance:'Gut'}[k]}</span>`;
  q('#classDetail').innerHTML=`<div class="cd-stats">${['vitality','might','arcana','endurance'].map(stat).join('')}</div><p><small>Abilities</small>${CLASS_KIT[selectedDiscipline].map((n,i)=>`<em>${i+1}</em> ${esc(n)}`).join(' · ')}</p><p><small>Starts with</small>${esc(gear.join(', '))}</p><p class="cd-tree ${selectedDiscipline==='knight'?'ready':''}">${selectedDiscipline==='knight'?'Talent tree: The Disciplined Vessel':'Talent tree coming soon. Points are banked.'}</p>`;}
const SKIN_PRESETS=['#789c55','#6f8650','#389cbd','#aaa054','#9bbc98','#857050','#a35a3a','#5b5f8a'];
function renderSkinSwatches(){const cur=q('#frogColor').value.toLowerCase();const box=q('#skinSwatches');const sig=cur;if(box.dataset.sig===sig)return;box.dataset.sig=sig;
  box.innerHTML=SKIN_PRESETS.map(c=>`<button type="button" data-skin="${c}" style="--sw:${c}" aria-label="Skin ${c}" class="${c===cur?'active':''}"></button>`).join('');
  box.querySelectorAll('[data-skin]').forEach(b=>b.addEventListener('click',()=>{q('#frogColor').value=b.dataset.skin;q('#frogColor').dispatchEvent(new Event('input'));}));}
const NAME_A=['Brann','Gulp','Mire','Ribbet','Sludge','Croak','Bog','Wort','Fen','Muck','Tad','Puddle'],NAME_B=['wick','belly','gut','son','well','hollow','bottom','wade','marsh','snout'],NAME_T=['','',' the Held',' of A’jol',' the Measured',' Mudborn'];
function randomName(){const p=a=>a[Math.floor(Math.random()*a.length)];let n=p(NAME_A)+p(NAME_B)+p(NAME_T);return n.slice(0,18);}
q('#randomNameBtn').addEventListener('click',()=>{q('#newCharacterName').value=randomName();q('#creatorError').textContent='';q('#newCharacterName').focus();});
q('#newCharacterName').addEventListener('input',()=>{q('#creatorError').textContent='';});
q('#newCharacterModal').addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();closeCreator();}});
q('#newCharacterBtn').addEventListener('click',openCreator);
q('#closeCreatorBtn').addEventListener('click',closeCreator);
document.querySelectorAll('[data-discipline]').forEach(b=>b.addEventListener('click',()=>{
  selectedDiscipline=b.dataset.discipline;
  document.querySelectorAll('[data-discipline]').forEach(x=>x.classList.toggle('active',x===b));
  preview?.setDiscipline(selectedDiscipline);updateCreatorPreviewLabel();
}));
function currentCreatorAppearance(){return {frog:selectedFrog,head:Number(q('#frogHead').value),build:Number(q('#frogBuild').value),color:q('#frogColor').value};}
document.querySelectorAll('[data-frog]').forEach(b=>b.addEventListener('click',()=>{selectedFrog=b.dataset.frog;document.querySelectorAll('[data-frog]').forEach(x=>x.classList.toggle('active',x===b));q('#frogColor').value=FROGS[selectedFrog].color;preview?.setFrog(currentCreatorAppearance());updateCreatorPreviewLabel();}));
['frogHead','frogBuild','frogColor'].forEach(id=>q('#'+id).addEventListener('input',()=>{q('#frogHeadOut').textContent=q('#frogHead').value+'%';q('#frogBuildOut').textContent=q('#frogBuild').value+'%';preview?.setFrog(currentCreatorAppearance());updateCreatorPreviewLabel();}));
q('#newCharacterForm').addEventListener('submit',e=>{
  e.preventDefault();
  const name=q('#newCharacterName').value.trim(); if(!name){q('#creatorError').textContent='Your wanderer needs a name. Type one or roll the die.';q('#newCharacterName').focus();return;}
  const id=`char-${Date.now()}-${Math.random().toString(36).slice(2,7)}`;
  const profile={id,name,prologueVersion:1,discipline:selectedDiscipline,appearance:{frog:selectedFrog,head:Number(q('#frogHead').value),build:Number(q('#frogBuild').value),color:q('#frogColor').value},createdAt:Date.now()};
  saveGear(profile,getGear(profile));
  characters.push(profile); persistCharacters(); selectedCharacterId=id;
  closeCreator(); renderRoster();
});
q('#deleteCharacterBtn').addEventListener('click',()=>{
  const p=selectedProfile(); if(!p) return;
  if(!confirm(`Delete ${p.name}? This removes this character's local progression.`)) return;
  characters=characters.filter(c=>c.id!==p.id); persistCharacters(); localStorage.removeItem(saveKeyFor(p.id)); localStorage.removeItem(gearKeyFor(p.id)); localStorage.removeItem(bayouPurseKey(p.id));
  selectedCharacterId=characters[0]?.id||null; renderRoster();
});
q('#enterRealmBtn').addEventListener('click',()=>{ const p=selectedProfile(); if(p) startGame(p); });

let ajolChart=null;
let cookSession=null,fieldbook=null,bayouMarketUI=null,tentWardrobe=null;
const campCooking=createAjolCooking({
  readInventory:()=>cookSession?getGear(cookSession.profile)?.inventory:null,
  slotsUsed:ids=>bagSlotsUsed({...getGear(cookSession.profile),inventory:ids}),
  capacity:()=>bagCapacity(cookSession.profile),
  commit:(next,expected)=>{
    if(!cookSession||world!==cookSession.world||world.zone?.id!=='hearth'||world.ajolInterior||world.state.interact?.id!=='campfire')return false;
    const p=cookSession.profile,gear=getGear(p);
    if(gear?.inventory.length!==expected.length||!gear.inventory.every((id,i)=>id===expected[i]))return false;
    saveGear(p,{...gear,inventory:next});
    world.characterGear={...gear,inventory:next};
    bagSignature='';
    return true;
  },
  onOpen:()=>cookSession?.world.setPaused(true),
  onClose:()=>{cookSession?.world.setPaused(false);cookSession=null;},
});
function startGame(profile){
  stopTitleMusic();
  stopRealmMusic();
  if(soundEnabled) primeRealmMusic('hearth');
  showOnly('game');
  hideDeathScreen();
  destroyWorld();
  world=document.createElement('world-3d');
  world.id='world';
  world.characterProfile={...profile, ...(DISCIPLINES[profile.discipline]||DISCIPLINES.knight)};
  world.characterGear=getGear(profile);
  world.characterItemStats=equipmentStats(world.characterGear,GEAR);
  world.setFlaskBonus?.(getFlaskVessels());
  world.addEventListener('campfire-open',()=>{
    if(!menu.hidden||!bag.hidden||campCooking.openNow)return;
    cookSession={profile,world};if(!campCooking.open())cookSession=null;
  });
  const ownerWorld=world;
  const skip=document.createElement('button');
  skip.type='button';skip.id='skipAjolPrologue';skip.hidden=true;skip.textContent='Skip prologue';
  q('.realm-status').append(skip);
  let woke=false;
  ownerWorld.addEventListener('prologue-checkpoint',e=>{
    skip.hidden=e.detail==='done';
    if(e.detail!=='wake'||woke)return;
    woke=true;const spill=document.createElement('div');
    spill.className='prologue-pootal-spill';spill.setAttribute('aria-hidden','true');game.append(spill);
    setTimeout(()=>spill.remove(),1700);
    if(soundEnabled&&audioUnlocked&&globalThis.AudioContext){
      try{
        const context=new AudioContext(),tone=context.createOscillator(),gain=context.createGain();
        tone.type='sine';tone.frequency.setValueAtTime(81,context.currentTime);
        tone.frequency.exponentialRampToValueAtTime(56,context.currentTime+1.1);
        gain.gain.setValueAtTime(0,context.currentTime);gain.gain.linearRampToValueAtTime(.07,context.currentTime+.17);gain.gain.linearRampToValueAtTime(0,context.currentTime+1.2);
        tone.connect(gain).connect(context.destination);tone.start();tone.stop(context.currentTime+1.25);
        tone.onended=()=>context.close().catch(()=>{});context.resume().catch(()=>context.close().catch(()=>{}));
      }catch{/* Radio captions carry the introduction without sound. */}
    }
  });
  skip.onclick=()=>{if(world===ownerWorld&&!ownerWorld.paused&&ownerWorld.isPrologue()&&confirm('Skip the introduction and begin the Missing Minute?'))ownerWorld.completePrologue();};
  const wardrobeAvailable=()=>world===ownerWorld&&selectedProfile()?.id===profile.id&&ownerWorld.zone?.id==='hearth'&&ownerWorld.ajolInterior&&ownerWorld.state.mode==='roam'&&ownerWorld.state.interact?.id==='wardrobe';
  tentWardrobe=createTentWardrobe({
    ...createTentWardrobeAdapter({
      readRecord:()=>readWardrobeRecord(profile),slotsUsed:bagSlotsUsed,capacity:()=>bagCapacity(profile),lookup:id=>GEAR[id],
      commit:(next,expected)=>{
        if(!wardrobeAvailable()||JSON.stringify(readWardrobeRecord(profile))!==JSON.stringify(expected))return false;
        writeBayouPurse(localStorage,profile.id,next);
        // Only carried inventory changed; the world keeps the same equipped slots.
        ownerWorld.characterGear=next.gear;bagSignature='';
        return true;
      },
    }),
    onOpen:()=>ownerWorld.setPaused(true),
    onClose:()=>{if(world===ownerWorld)ownerWorld.setPaused(false);},
  });
  world.addEventListener('tent-wardrobe',()=>{if(wardrobeAvailable()&&!ownerWorld.paused)tentWardrobe?.open();});
  fieldbook=createAjolFieldbook({
    notes:createFieldNotes(profile.id,localStorage),libraryUrl:FLUSHED_LIBRARY_URL,
    onOpen:()=>ownerWorld.setPaused(true),
    onClose:()=>ownerWorld.setPaused(false),
  });
  world.addEventListener('tent-fieldbook',e=>fieldbook?.open(e.detail));
  ajolChart=createAjolCrayonMap({onOpen:()=>ownerWorld.setPaused(true),onClose:()=>ownerWorld.setPaused(false)});
  world.addEventListener('tent-map',()=>ajolChart?.open());
  const marketSession=()=>({
    level:ownerWorld.state.level,fragments:fragmentsHeld(),croaks:getCroaks(profile),
    inventory:getGear(profile).inventory, capacity:bagCapacity(profile),
    receipts:readBayouPurse(localStorage,profile.id)?.receipts,
    slotsUsed:inventory=>bagSlotsUsed({...getGear(profile),inventory}),
  });
  bayouMarketUI=createBayouMarketUI({
    getSnapshot:stall=>bayouSnapshot(stall,marketSession()),
    purchase:(stall,key,quote)=>{
      if(world!==ownerWorld||world.zone?.id!=='stillwater'||world.state.mode!=='roam'||world.state.interact?.id!=='bayou-'+stall||((stall==='tavern')!==!!world.bayouBelow))return {ok:false,message:'Step back up to this counter to trade.'};
      return bayouTrade(stall,key,marketSession,quote,next=>{
        writeBayouPurse(localStorage,profile.id,{croaks:next.croaks,gear:{...getGear(profile),inventory:next.inventory},receipts:next.receipts});
        world.characterGear=getGear(profile);bagSignature=''; try{renderWallet();if(!bag.hidden)renderBag();}catch(error){console.warn('Market purchase saved; HUD refresh postponed',error);}
      });
    },
    onOpen:()=>ownerWorld.setPaused(true),
    onClose:()=>ownerWorld.setPaused(false),
  });
  world.addEventListener('bayou-market-open',e=>bayouMarketUI?.open(e.detail));
  world.addEventListener('merchant-open',e=>openTrader(e.detail));
  world.addEventListener('talents-open',e=>openTalents(e.detail));
  world.addEventListener('hotbar-key',e=>useHotbar(e.detail.index));
  world.characterLegacyBonuses=gearBonuses(profile);
  hideGuardianVictory();
  world.addEventListener('guardian-slay',e=>showGuardianVictory(e.detail));
  world.addEventListener('corpse-created',e=>makeCorpseRewards(e.detail));
  world.addEventListener('corpse-loot',e=>openLoot(e.detail));
  world.addEventListener('worldstate', e=>{ state=e.detail; renderHud(state); syncRealmMusic(state); });
  world.setRetroMode?.(retroMode);world.setCinematic?.(cinematicOn());
  worldMount.appendChild(world);
  q('#playerName').textContent=profile.name;
  requestAnimationFrame(()=>world.resize?.());
}
function destroyWorld(){
  tentWardrobe?.destroy();tentWardrobe=null;
  ajolChart?.destroy();ajolChart=null;
  campCooking.close();fieldbook?.destroy();fieldbook=null;bayouMarketUI?.destroy();bayouMarketUI=null;
  hideDeathScreen();
  closeLoot();corpseRewards.clear();
  q('#skipAjolPrologue')?.remove();
  if(world){ try{ world.setPaused?.(true); world.remove(); }catch(_){} world=null; state=null; }
  worldMount.innerHTML=''; menu.hidden=true;
}

function applyLayout(){
  const mobile = layout === 'mobile';
  desktopControls.hidden = mobile; mobileControls.hidden = !mobile;
  if (innerWidth <= 760) { desktopControls.hidden = true; mobileControls.hidden = false; }
}
applyLayout();

function renderTraverseVeil(s){
  const veil=q('#traverseVeil');if(!veil)return;
  veil.hidden=!s.loading;
  if(s.loading){q('#traverseName').textContent=s.loading.name||'';q('#traverseBlurb').textContent=s.loading.procedural?'The Brown is laying a new passage. No two crossings arrive in the same place.':(s.loading.blurb||'');}
}
function renderHud(s){
  renderPootalDialog(s);
  renderBossDialog(s);
  if(s.mode === 'dead') showDeathScreen();
  q('#levelLabel').textContent = `Lv ${s.level}`;
  q('#playerName').textContent = s.characterName || selectedProfile()?.name || 'The Wanderer';
  q('#hpBar').style.width = pct(s.hp,s.hpMax); q('#hpText').textContent = `${Math.ceil(s.hp)} / ${s.hpMax}`;
  q('#stamBar').style.width = pct(s.stam,s.stamMax); q('#stamText').textContent = `${Math.ceil(s.stam)} / ${s.stamMax}`;
  q('#brownBar').style.width = pct(s.focus,s.focusMax); q('#brownText').textContent = `${Math.ceil(s.focus)} / ${s.focusMax}`;
  q('#xpText').textContent = `${s.xp} / ${s.xpNext}`;
  renderFlaskButtons(s); renderBuffs(s); q('#regionName').textContent = s.zoneName || 'A’jol'; q('#passageLabel').textContent = s.passage ? `Passage ${s.passage.id} · ${s.passage.movement}` : ''; renderTraverseVeil(s); q('#modeLabel').textContent = String(s.mode || 'roam').toUpperCase();
  const objective=q('#objectiveText'), nextObjective=s.objective||'';
  if(objective.textContent!==nextObjective)objective.textContent=nextObjective;
  q('#logText').textContent = s.log || '';
  const th=q('#targetHud');
  if(s.target?.hpMax&&!s.bossHud){ th.hidden=false; q('#targetName').textContent=s.target.name||'Enemy'; q('#targetText').textContent=`${Math.ceil(s.target.hp)} / ${s.target.hpMax}`; q('#targetBar').style.width=pct(s.target.hp,s.target.hpMax); } else th.hidden=true;
  const bh=q('#bossHud');bh.hidden=!s.bossHud;game.classList.toggle('boss-active',!!s.bossHud);
  if(s.bossHud){q('#bossHudName').textContent=s.bossHud.name;q('#bossHudStatus').textContent=s.bossHud.status||'';q('#bossHudBar').style.width=pct(s.bossHud.hp,s.bossHud.hpMax);q('#bossHudText').textContent=`${Math.ceil(s.bossHud.hp)} / ${s.bossHud.hpMax}`;}
  game.classList.toggle('sluice-quiet',['sluice','gauge','wick'].includes(s.zone)&&s.mode==='roam'&&!s.target&&!s.bossHud&&!s.loading);
  renderKit(s);
  const ib=q('#interactBtn');
  ib.hidden=!s.interact;
  ib.textContent=s.interact?`${s.interact.verb||'Interact'} ${s.interact.name||''}`.trim():'Interact';
  ib.classList.toggle('pootal-cta',s.interact?.id==='portal');
  if(!menu.hidden) renderMenu();
  if(!bag.hidden) renderBag();
}

deathContinueBtn.addEventListener('click', async()=>{
  if(!world || state?.mode !== 'dead') return;
  deathContinueBtn.disabled = true; deathQuitBtn.disabled = true;
  deathContinueBtn.textContent = 'Returning to A’jol…';
  const returned = await world.respawnAtAjol?.();
  deathContinueBtn.textContent = 'Continue at A’jol';
  if(returned) hideDeathScreen();
  else { deathContinueBtn.disabled = false; deathQuitBtn.disabled = false; }
});
deathQuitBtn.addEventListener('click',()=>{
  if(state?.mode !== 'dead') return;
  openCharacterSelect();
});

function openMenu(){ if(!world||world.resting||state?.pootalDialog||state?.loading)return; closeBag();menu.hidden=false; world.setPaused?.(true); renderMenu(); }
function closeMenu(){ menu.hidden=true; world?.setPaused?.(false); }
q('#menuBtn').addEventListener('click',openMenu); q('#resumeBtn').addEventListener('click',closeMenu);
document.querySelectorAll('.tab').forEach(b=>b.addEventListener('click',()=>{ if(b.dataset.tab==='inventory'||b.dataset.tab==='equipment'){openBag();return;} currentTab=b.dataset.tab; document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('active',x===b)); renderMenu(); }));
function renderMenu(){
  if(!state){ panel.innerHTML='<h2>Loading</h2><div class="sub">The Brown is gathering…</div>'; return; }
  const label={vitality:'Fiber',might:'Pressure',arcana:'Brown',endurance:'Gut'};
  const d=DISCIPLINES[state.discipline]||DISCIPLINES.knight;
  if(currentTab==='character'){
    panel.innerHTML=`<h2>${esc(state.characterName||'Character')}</h2><div class="sub">${d.label} origin · Level ${state.level}</div><div class="menu-grid">
      <div class="menu-row"><div><span>Fiber</span><small>Health · resilience</small></div><strong>${state.vitality}</strong></div>
      <div class="menu-row"><div><span>Pressure</span><small>Weapon damage · stagger</small></div><strong>${state.might}</strong></div>
      <div class="menu-row"><div><span>Brown</span><small>Brown Reserve · abilities</small></div><strong>${state.arcana}</strong></div>
      <div class="menu-row"><div><span>Gut</span><small>Stamina · guard · dodge</small></div><strong>${state.endurance}</strong></div>
      <div class="menu-row"><div><span>Brown Essence</span><small>Current / next level</small></div><strong>${state.xp} / ${state.xpNext}</strong></div>
      <div class="menu-row"><div><span>Talent Points</span><small>Spend them at the Brownwell in A’jol</small></div><strong>${state.talentPoints||0}</strong></div>
    </div><div class="growth-buttons"><button data-open-talents>View talents · N</button></div>`;
    panel.querySelector('[data-open-talents]').addEventListener('click',()=>{menu.hidden=true;openTalents({atWell:false});});
  } else if(currentTab==='inventory') {
    const profile=selectedProfile(),g=getGear(profile);
    panel.innerHTML=`<h2>Inventory</h2><div class="sub">Items carried but not equipped</div><div class="menu-grid">${(g?.inventory||[]).map((id,i)=>GEAR[id]?`<div class="menu-row"><div><span>${esc(GEAR[id].name)}</span><small>${esc(itemDescription(GEAR[id]))} · ${esc(GEAR_SLOTS[GEAR[id].slot])}</small></div>${GEAR[id].slot?`<button class="equip-item-action" data-equip-idx="${i}">Equip</button>`:'<span>Carried</span>'}</div>`:'').join('')||'<div class="menu-row">Your bag is empty. Explore for equipment.</div>'}<div class="menu-row"><span>Brown Flask</span><strong>${state.flasks}</strong></div>${[['fords','Fragment of Return'],['steppe','Fragment of Pressure'],['ember','Fragment of Release']].map(([id,name])=>`<div class="menu-row"><span>${name}</span><strong>${state.pootalKeys?.[id]?'Recovered':'—'}</strong></div>`).join('')}</div>`;
    panel.querySelectorAll('[data-equip-idx]').forEach(btn=>btn.onclick=()=>transferGear(profile,g.inventory[Number(btn.dataset.equipIdx)],'inventory'));
  } else if(currentTab==='equipment') {
    const profile=selectedProfile(),g=getGear(profile),bonus=gearBonuses(profile);
    panel.innerHTML=`<h2>Equipment</h2><div class="sub">Worn and wielded · catalog equipment</div><div class="equipment-statline">Gear bonuses: Fiber +${bonus.vitality} · Pressure +${bonus.might} · Brown +${bonus.arcana} · Gut +${bonus.endurance} · ${formatStats(equipmentStats(g,GEAR))}</div><div class="menu-grid">${Object.entries(GEAR_SLOTS).map(([slot,label])=>{const id=g?.equipped?.[slot],item=GEAR[id];return `<div class="menu-row"><div><span>${label}</span><small>${item?esc(item.name)+' · '+esc(item.stat):'Empty'}</small></div>${item?`<button class="equip-item-action" data-unequip="${slot}">Unequip</button>`:''}</div>`}).join('')}</div>`;
    panel.querySelectorAll('[data-unequip]').forEach(btn=>btn.onclick=()=>transferGear(profile,g.equipped[btn.dataset.unequip],'equipment',btn.dataset.unequip));
  }
  else {
    panel.innerHTML=`<h2>Settings</h2><div class="sub">System and controls</div>
      <div class="setting-line"><div><strong>Control Layout</strong><small>Desktop keeps the screen clean; Mobile restores the movement wheel.</small></div><select id="layoutSelect"><option value="desktop">Desktop</option><option value="mobile">Mobile</option></select></div>
      <div class="setting-line"><div><strong>World render</strong><small>Retro affects the 3D scene only; text and controls stay sharp.</small></div><select id="retroSelect" aria-label="World render"><option value="off">Standard</option><option value="soft">Retro Soft</option><option value="fine">Retro · Fine</option><option value="chunky">Retro · Chunky</option></select></div>
      <div class="setting-line"><div><strong>Cinematic light (test)</strong><small>Drowned Sluice and Last Wick. Needs World render on Standard.</small></div><button id="cinematicBtn" class="system-action">${cinematicOn()?'On':'Off'}</button></div>
      <div class="setting-line"><div><strong>Music</strong><small>Area themes and battle music.</small></div><button id="musicToggleBtn" class="system-action">${soundEnabled?'On':'Off'}</button></div>
      <div class="setting-line"><div><strong>Targeting</strong><small>Click an enemy to lock on. Click it again or empty ground to release.</small></div><span>Manual</span></div>
      <div class="setting-line"><div><strong>Rig Debug</strong><small>Show the procedural Frog Knight bone hierarchy in the realm.</small></div><button id="rigDebugBtn" class="system-action">${skeletonDebug?'On':'Off'}</button></div>
      <div class="setting-line"><div><strong>Character</strong><small>Return to your roster without ending the session.</small></div><button id="switchCharacterBtn" class="system-action">Character Select</button></div>
      <div class="setting-line danger-line"><div><strong>Session</strong><small>Return to the Browncraft title screen.</small></div><button id="logoutMenuBtn" class="system-action">Log Out</button></div>`;
    const grade=panel.querySelector('#retroSelect');grade.value=retroMode;grade.addEventListener('change',()=>{retroMode=normalizeRetro(grade.value);world?.setRetroMode(retroMode);try{localStorage.setItem('browncraft-render-test',retroMode);}catch{}});
    panel.querySelector('#cinematicBtn').onclick=()=>{const next=!cinematicOn();world?.setCinematic?.(next);cinematicChoice=next;try{localStorage.setItem(CINEMATIC_KEY,next?'1':'0');}catch{} renderMenu();};
    const sel=panel.querySelector('#layoutSelect'); sel.value=layout; sel.addEventListener('change',()=>{layout=sel.value; localStorage.setItem('browncraft-control-layout',layout); applyLayout();});
    const musicBtn=panel.querySelector('#musicToggleBtn'); if(musicBtn) musicBtn.onclick=()=>{ toggleSound(); renderMenu(); };
    const rigBtn=panel.querySelector('#rigDebugBtn'); if(rigBtn) rigBtn.onclick=()=>{ skeletonDebug=!skeletonDebug; world?.setSkeletonDebug?.(skeletonDebug); renderMenu(); };
    panel.querySelector('#switchCharacterBtn').onclick=()=>{ closeMenu(); openCharacterSelect(); };
    panel.querySelector('#logoutMenuBtn').onclick=()=>{ closeMenu(); logout(); };
  }
}

document.querySelectorAll('[data-act]').forEach(b=>b.addEventListener('click',()=>world?.act?.(b.dataset.act)));
document.querySelectorAll('[data-block]').forEach(b=>{ b.addEventListener('pointerdown',()=>world?.setBlock?.(true)); ['pointerup','pointercancel','pointerleave'].forEach(ev=>b.addEventListener(ev,()=>world?.setBlock?.(false))); });
q('#interactBtn').addEventListener('click',()=>world?.act?.('interact'));
const pad=q('#movePad'), knob=q('#moveKnob'); let pid=null;
function moveFromEvent(e){ if(!world)return; const r=pad.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,dx=e.clientX-cx,dy=e.clientY-cy,max=r.width*.34,m=Math.hypot(dx,dy)||1,k=Math.min(1,max/m),x=dx/max*k,y=dy/max*k; knob.style.transform=`translate(${x*max}px,${y*max}px)`; world.setMove?.(x,y); }
pad.addEventListener('pointerdown',e=>{pid=e.pointerId;pad.setPointerCapture(pid);moveFromEvent(e)}); pad.addEventListener('pointermove',e=>{if(e.pointerId===pid)moveFromEvent(e)}); function endPad(e){if(pid!==null&&e.pointerId===pid){pid=null;knob.style.transform='';world?.setMove?.(0,0)}} pad.addEventListener('pointerup',endPad); pad.addEventListener('pointercancel',endPad);
addEventListener('resize',applyLayout);
addEventListener('keydown',e=>{if(world?.resting){e.preventDefault();return;}if(['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName))return;if(e.key==='Escape'&&!q('#hotbarPicker').hidden){e.preventDefault();closeHotbarPicker();return;}if(e.key==='Escape'&&!talentsEl.hidden){e.preventDefault();closeTalents();return;}if(e.key.toLowerCase()==='n'&&!game.hidden&&trader.hidden&&q('#corpseLoot').hidden&&bag.hidden){e.preventDefault();talentsEl.hidden?openTalents({atWell:false}):closeTalents();return;}if(e.key.toLowerCase()==='b'&&!game.hidden&&q('#corpseLoot').hidden&&trader.hidden){e.preventDefault();bag.hidden?openBag():closeBag();return;}if(e.key==='Escape'&&!q('#corpseLoot').hidden){e.preventDefault();closeLoot();return;}if(e.key==='Escape'&&!bag.hidden){e.preventDefault();closeBag();return;}if(e.key==='Escape'&&!trader.hidden){e.preventDefault();closeTrader();return;} if(e.key==='Escape'&&state?.pootalDialog){e.preventDefault();world?.act('pootal-close');return;} if(e.key==='Escape'&&!q('#newCharacterModal').hidden){closeCreator();return;} if(e.key==='Escape'&&!game.hidden){menu.hidden?openMenu():closeMenu();} });

function applyPreviewStarterVisuals(model,discipline){
  // Temporary, class-specific visual identifiers. Replace with rig-bound class armor GLBs later.
  const old=model.getObjectByName('placeholderClassGear');if(old){model.remove(old);old.traverse(o=>{o.geometry?.dispose?.();if(o.material?.dispose)o.material.dispose();});}
  const group=new THREE.Group();group.name='placeholderClassGear';
  const hues={knight:0xa79a7c,caster:0x715b8e,rogue:0x536751,shaman:0x807250};
  const mat=new THREE.MeshStandardMaterial({color:hues[discipline]||hues.knight,roughness:.9,metalness:discipline==='knight'?.3:0});
  const geometry=new THREE.TorusGeometry(.26,.047,8,20);const ring=new THREE.Mesh(geometry,mat);ring.rotation.x=Math.PI/2;ring.position.set(0,.16,0);group.add(ring);
  const gem=new THREE.Mesh(new THREE.OctahedronGeometry(.10),new THREE.MeshStandardMaterial({color:discipline==='caster'?0xb286ec:discipline==='shaman'?0x9ac97c:discipline==='rogue'?0x819e6b:0xc4b286,emissive:discipline==='caster'?0x302044:0x12100a}));gem.position.set(0,.16,.3);group.add(gem);
  model.add(group);
}
function ensurePreview(){
  if(preview) { preview.resize(); return; }
  const host=q('#characterPreview');
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(36,1,.1,50); camera.position.set(0,1.9,6.8); camera.lookAt(0,1.35,0);
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true}); renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.outputColorSpace=THREE.SRGBColorSpace; renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.05; host.appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xa8b0a0,0x1b1712,1.15)); const key=new THREE.DirectionalLight(0xffd7a0,2.3); key.position.set(-4,7,5); scene.add(key); const rim=new THREE.DirectionalLight(0x6ca9c3,1.1); rim.position.set(5,4,-4); scene.add(rim);
  // 2.9.5 · Soft contact shadow instead of an opaque floor disc, so the frog stands in the A'jol scene behind it.
  const shadowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(0,0,0,.62)');r.addColorStop(.45,'rgba(0,0,0,.38)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,128,128);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;})();
  const floor=new THREE.Mesh(new THREE.CircleGeometry(1.5,48),new THREE.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false})); floor.rotation.x=-Math.PI/2; floor.position.y=-.7; scene.add(floor);
  let model=buildPreviewFrog(); scene.add(model);
  let creatorAppearance={frog:'tree',head:110,build:100,color:FROGS.tree.color},creatorDiscipline='knight';
  const speciesCreator=createSpeciesPreview({scene,initial:model,onChange(m){model=m;applyFrog(creatorAppearance);preview?.setDiscipline(creatorDiscipline);}});
  let dragging=false,lastX=0,velocity=.002;
  renderer.domElement.addEventListener('pointerdown',e=>{dragging=true;lastX=e.clientX;renderer.domElement.setPointerCapture(e.pointerId)}); renderer.domElement.addEventListener('pointermove',e=>{if(!dragging)return; const dx=e.clientX-lastX;lastX=e.clientX;model.rotation.y+=dx*.01;velocity=dx*.001}); renderer.domElement.addEventListener('pointerup',()=>dragging=false);
  function resize(){const r=host.getBoundingClientRect(); if(!r.width||!r.height)return; renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix();}
  new ResizeObserver(resize).observe(host); resize();
  let t=0; function loop(){
    requestAnimationFrame(loop); t+=.016;
    if(!dragging){ model.rotation.y+=velocity; velocity*=.96; if(Math.abs(velocity)<.0012)velocity=.0012; }
    model.position.y=-.70; // Match the preview floor; animation supplies its own movement.
    resetFrogRigPose(model);
    const cycle=t%7.2;
    if(cycle>5.65 && cycle<6.45) poseFrogRigAttack(model,'light',(cycle-5.65)/.80);
    else poseFrogRigIdle(model,t,1,false);
    updateFrogRigSecondary(model,.016,{move:0,action:(cycle>5.65&&cycle<6.45)?1:0,time:t});
    renderer.render(scene,camera);
  } loop();
  function applyFrog(cfg){
    creatorAppearance=cfg||creatorAppearance;
    speciesCreator.select(creatorAppearance.frog).catch(e=>console.error('Swamp Toad creation model failed',e));
    const f=FROGS[cfg?.frog==='toad'?'toad':'tree'];
    const head=(Number(cfg?.head)||110)/110,build=(Number(cfg?.build)||100)/100;
    const base=model.userData.customization?.overallScale||1;
    model.scale.set(base*1.12*f.scale*f.wide*build,base*1.12*f.scale*(.93+.07*head),base*1.12*f.scale*build);
    const materials=model.userData.materials;
    if(materials?.frog?.color)materials.frog.color.set(cfg?.color||f.color);
    if(materials?.belly?.color)materials.belly.color.set(cfg?.color||f.color).lerp(new THREE.Color('#d1c5a1'),.55);
  }
  preview={resize,setDiscipline(k){creatorDiscipline=k;const aura=model.userData.aura;if(aura?.material?.color){aura.material.color.setHex(k==='caster'?0x6aaad3:k==='shaman'?0x8ab879:k==='rogue'?0x6e8557:0xc9a15a);aura.material.opacity=k==='knight'?.18:.28;}if(model.userData.nativeAnimations)model.userData.syncGear({equipped:{}});else applyPreviewStarterVisuals(model,k);},setFrog:applyFrog};
  applyFrog({frog:'tree',head:110,build:100,color:FROGS.tree.color});
}
function buildPreviewFrog(){
  const g = new THREE.Group(); // Empty only while the real model loads.
  g.scale.setScalar((g.userData.customization?.overallScale || 1) * 1.12);
  g.rotation.y = -0.12;
  return g;
}

renderRoster();

// Native modal dialogue: traps focus and keeps all game controls inert while open.
let atlasOwner=null;
const fieldAtlas=createAncestralAtlas({onClose:()=>{
 if(atlasOwner===world&&!state?.pootalDialog)world?.setPaused(false);
 atlasOwner=null;
}});
function openFieldAtlas(){
 if(!world||game.hidden||state?.loading||state?.mode==='dead'||fieldAtlas.opened)return;
 if(!state?.pootalDialog&&(world.paused||!menu.hidden||!bag.hidden||document.querySelector('dialog[open]')))return;
 atlasOwner=world;world.setPaused(true);
 fieldAtlas.open({from:state?.zone,atlas:state?.atlas,sluice:state?.sluice,gauge:state?.gauge,wick:state?.wick,pootalKeys:state?.pootalKeys,storyStage:state?.story?.missingMinute?.stage,live:world.realm});
}
q('#fieldAtlasBtn').addEventListener('click',openFieldAtlas);
addEventListener('keydown',e=>{
 if(e.metaKey||e.altKey||e.ctrlKey||e.repeat||['INPUT','SELECT','TEXTAREA'].includes(document.activeElement?.tagName))return;
 if(e.key.toLowerCase()==='m'&&!game.hidden){e.preventDefault();fieldAtlas.opened?fieldAtlas.close():openFieldAtlas();}
});
const pootalDialog=document.createElement('dialog');pootalDialog.className='pootal-dialog';
pootalDialog.setAttribute('aria-labelledby','pootalTitle');pootalDialog.setAttribute('aria-describedby','pootalMessage');
pootalDialog.innerHTML='<button class="pootal-close" aria-label="Close realm selection">×</button><p class="pootal-eyebrow">THE ANCIENT WAYPOINTS</p><h2 id="pootalTitle">Traverse the Brown</h2><p id="pootalMessage"></p><button type="button" class="folio-launch">Open ancestral atlas <kbd>M</kbd></button><div class="pootal-atlas"></div><div class="pootal-realms"></div><div class="pootal-attune" hidden></div><p class="pootal-footnote">No passage opens the same way twice. Fragments make every passage run deeper.</p>';
document.body.appendChild(pootalDialog);
pootalDialog.querySelector('.folio-launch').addEventListener('click',openFieldAtlas);
const realmIcon=kind=>{
 const paths={portal:'<circle cx="48" cy="43" r="27"/><circle cx="48" cy="43" r="19"/><path d="M20 75h56M27 67v8m42-8v8M48 16v8M21 43h8m38 0h8M48 62v8"/>',willow:'<path d="M48 78V30m0 14L31 29m17 12 18-14M19 61V38Q19 13 48 13t29 25v23M28 66V38q0-16 20-16t20 16v28M38 61V34m20 0v27M36 79h25"/>',terraces:'<path d="M12 76h72V64H69V52H54V40H39V28H24v12H12zM12 64h57M12 52h42M24 40h15M61 32q-8-7 0-14m13 24q-8-8 0-15"/>',bazaar:'<path d="M10 71h76M18 66V34h60v32M18 34l9-14h42l9 14M30 66V45h16v21M57 46h12v11H57zM25 77h46"/>',mushroom:'<path d="M14 48q3-26 34-26t34 26zM38 49l-5 29h30l-5-29M29 36l6-4m25 1 6 5M45 33h7M43 18q-7-7 1-14m12 14q-5-5 1-10"/>'};
 return `<svg viewBox="0 0 96 96" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${paths[kind]||paths.portal}</svg>`;
};
let pootalSignature='';
function renderPootalDialog(s){
 const data=s.pootalDialog;
 if(!data){if(pootalDialog.open)pootalDialog.close();pootalSignature='';return;}
 const signature=JSON.stringify(data);
 if(signature!==pootalSignature){
  pootalSignature=signature;pootalDialog.querySelector('#pootalMessage').textContent=data.message;renderPootalAttune(data);
  pootalDialog.querySelector('.pootal-footnote').textContent=['sluice','gauge','wick'].includes(data.from)?'The station stays where you left it.':'No wild passage opens the same way twice. Fragments make every wild passage run deeper.';
  pootalDialog.querySelector('.pootal-atlas').innerHTML=atlasMarkup(data);
  pootalDialog.querySelector('.pootal-realms').innerHTML=data.choices.map(r=>`<button class="realm-card ${r.available?'awakened':'sealed'}" data-realm="${r.id}" ${r.available?'':'disabled'}>${realmIcon(r.icon)}<strong>${esc(r.name)}</strong><small>${esc(r.subtitle)}</small><span>${esc(r.reason)}</span></button>`).join('');
 }
 if(!pootalDialog.open)pootalDialog.showModal();
}
pootalDialog.querySelector('.pootal-close').addEventListener('click',()=>world?.act('pootal-close'));
pootalDialog.addEventListener('cancel',e=>{e.preventDefault();world?.act('pootal-close');});
pootalDialog.addEventListener('click',e=>{const b=e.target.closest('[data-realm]');if(!b||b.disabled)return;if(b.dataset.realm==='brown')startBrownTraverse();else world?.act('pootal:'+b.dataset.realm);});

const bossDialog=document.createElement('dialog');bossDialog.className='boss-dialog';
bossDialog.innerHTML='<p class="boss-eyebrow">REALM GUARDIAN</p><h2></h2><blockquote></blockquote><button type="button">Face the Guardian</button>';
document.body.appendChild(bossDialog);
function renderBossDialog(s){
 const data=s.bossDialog;if(!data){if(bossDialog.open)bossDialog.close();return;}
 bossDialog.querySelector('h2').textContent=data.name;bossDialog.querySelector('blockquote').textContent=`“${data.line}”`;
 if(!bossDialog.open)bossDialog.showModal();
}
bossDialog.querySelector('button').addEventListener('click',()=>world?.act('boss-intro-close'));
bossDialog.addEventListener('cancel',e=>{e.preventDefault();world?.act('boss-intro-close');});

// ── 2.8.1 · A'jol trader ─────────────────────────────────────────────
const trader=q('#trader');
const BAG_UPGRADES=[{name:'Satchel strap',slots:16,price:150,frags:0},{name:'Wrapper pouch',slots:20,price:400,frags:0},{name:'Mudhide pack',slots:24,price:900,frags:1},{name:'Brownbound pack',slots:28,price:1800,frags:1},{name:'Bazaar trunk',slots:32,price:3500,frags:2},{name:'Covenant hold',slots:40,price:7000,frags:3}];
const TRADER_STOCK=['BC-TRD-0001','BC-TRD-0002','BC-TRD-0003','BC-TRD-0004','BC-TRD-0005','BC-TRD-0006'];
const FLASK_VESSEL={max:3,price:n=>600*2**n};
const FLASK_BASE_CHARGES=2; // World3D FLASK.max
const LOOT_SELL=4; // resin, trophies and other loose materials
// Function declarations: World setup can ask for these before this part of the module has run.
function flaskVesselKey(profile){return `browncraft-flask-vessels-v1-${profile?.id||'guest'}`;}
function getFlaskVessels(profile=selectedProfile()){return Math.max(0,Math.min(3,Number(localStorage.getItem(flaskVesselKey(profile)))||0));}
const setCroaks=n=>{writeCroaks(selectedProfile(),n);renderWallet();};
const fragmentsHeld=()=>Object.values(state?.pootalKeys||{}).filter(Boolean).length;
const priceOf=item=>item?.id&&GEAR[item.id]?sellValue(GEAR[item.id]):item?.id===null?0:LOOT_SELL;
const croakText=n=>{const p=walletParts(n);return [p.gold&&`${p.gold}g`,p.silver&&`${p.silver}s`,(p.copper||!n)&&`${p.copper}c`].filter(Boolean).join(' ');};
let traderTab='buy',traderPane='wares',traderPick=null,traderBuyback=[],traderVisit=null;

function consumableUse(item){if(!item||item.category!=='consumable')return null;if(item.use)return item.use;
  const fx=(item.effects||[]).join(' ');const hp=fx.match(/Restores (\d+) HP/),st=fx.match(/Restores (\d+) stamina/),br=fx.match(/Restores (\d+) BRC/);
  const use={};if(hp)use.hp=+hp[1];if(st)use.stam=+st[1];if(br)use.focus=+br[1];return Object.keys(use).length?use:null;}
function useBagConsumable(item){const def=GEAR[item.id],use=consumableUse(def);if(!use||!world)return;if(world.useConsumable(use,def.name)){removeBagItems(item,1);bagSignature='';renderBag();}}

function openTrader(detail={}){if(!world||state?.mode==='dead')return;if(detail.visit!==traderVisit){traderVisit=detail.visit;traderBuyback=[];}
  closeBag();trader.hidden=false;world.setPaused?.(true);traderPick=null;renderTrader();}
function closeTrader(){if(trader.hidden)return;trader.hidden=true;world?.setPaused?.(false);}
function traderSay(text){const n=q('#traderNote');n.textContent=text;}
function sellItems(item,count){const price=priceOf(item);if(!price)return 0;const snap=removeBagItems(item,count);const n=snap.kind==='gear'?snap.ids.length:snap.rows.reduce((a,r)=>a+Math.max(1,r.amount||1),0);if(!n)return 0;
  const total=price*n;setCroaks(getCroaks()+total);traderBuyback.unshift({name:item.name,iconUrl:item.iconUrl,icon:item.icon,count:n,total,snap});traderBuyback=traderBuyback.slice(0,10);bagSignature='';return total;}
function sellAllJunk(){const items=carriedItems(state).filter(i=>i.id&&GEAR[i.id]?.tier==='discarded');let total=0,n=0;for(const it of items){total+=sellItems(it,it.count);n+=it.count;}return{total,n};}
// 2.10.0 · Two-sided shop: the trader's wares on the left, your bag (with sell prices) on the right.
const TRADER_TAB_HINT={buy:'Supplies for the road. Food and tonics stack in your bag.',upgrades:'Permanent upgrades. Some need Guardian Fragments.',attune:'Realm resin binds into Attunement Shards. Five shards of one realm press into a Resonant Lodestone.',buyback:'What you sold this visit. It goes back on the cart when you leave A’jol.'};
function stockRow(r){return `<div class="trader-row${r.ok?'':' locked'}"><span class="trader-row-art ${r.hasArt?'has-art':''}">${r.art}</span><div class="trader-row-text"><strong>${esc(r.name)}</strong><span>${esc(r.line)}</span>${r.why||r.note?`<small class="${r.why?'why':''}">${esc(r.why||r.note)}</small>`:''}</div><button class="trader-buy" ${r.attr} ${r.ok?'':'disabled'}>${r.label}</button></div>`;}
function renderTrader(){
  const wallet=q('#traderWallet');const w=walletParts(getCroaks());wallet.innerHTML=[['gold',w.gold],['silver',w.silver],['copper',w.copper]].map(([k,n])=>`<span class="croak-unit" title="${k} Croaks"><i class="croak-dot ${k}"></i><strong>${n}</strong></span>`).join('');
  if(traderTab==='sell')traderTab='buy';
  trader.querySelectorAll('[data-trader-tab]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.traderTab===traderTab)));
  trader.querySelectorAll('[data-trader-pane]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.traderPane===traderPane)));
  trader.dataset.pane=traderPane;
  q('#traderTabHint').textContent=TRADER_TAB_HINT[traderTab]||'';
  q('#traderBuybackCount').textContent=traderBuyback.length?String(traderBuyback.length):'';
  traderTab==='buy'?renderTraderBuy():traderTab==='upgrades'?renderTraderUpgrades():traderTab==='attune'?renderTraderAttune():renderTraderBuyback();
  renderTraderBag();
  q('#traderSlots').textContent=`${bagSlotsUsed()} of ${bagCapacity()} slots`;q('#traderBagCount').textContent=`${bagSlotsUsed()}/${bagCapacity()}`;
}
function renderTraderBag(){
  const items=carriedItems(state).map(i=>({...i,tier:i.id?GEAR[i.id]?.tier:null,price:priceOf(i)}));
  // Only junk can be sold in bulk. Gear is always sold by hand.
  const junk=items.filter(i=>i.tier==='discarded');const sum=a=>a.reduce((t,i)=>t+i.price*i.count,0),cnt=a=>a.reduce((t,i)=>t+i.count,0);
  const jb=q('#sellJunk');jb.disabled=!junk.length;jb.innerHTML=junk.length?`Sell all junk <b>${cnt(junk)} · ${croakText(sum(junk))}</b>`:'No junk to sell';
  const grid=q('#traderSellGrid');
  grid.classList.toggle('empty',!items.length);
  grid.innerHTML=items.length?items.map((it,i)=>`<button class="trader-slot${traderPick===i?' picked':''}${it.price?'':' unsellable'}" data-pick="${i}" data-tier="${it.tier||''}" aria-label="${esc(it.name)}${it.price?`, sells for ${it.price} each`:', not for sale'}"><span class="${it.iconUrl?'has-art':''}">${itemArt(it)}</span>${it.count>1?`<em>${it.count}</em>`:''}<small>${it.price?croakText(it.price*it.count):'—'}</small></button>`).join(''):'<p class="trader-empty">Your bag is empty. Loot from the realms sells here.</p>';
  grid.querySelectorAll('[data-pick]').forEach(b=>b.addEventListener('click',()=>{const n=Number(b.dataset.pick);traderPick=traderPick===n?null:n;renderTrader();}));
  const pick=items[traderPick],panel=q('#traderPick');
  if(!pick){panel.innerHTML=`<p class="trader-hint">${items.length?'Pick an item to sell it. Equipped gear is never for sale.':''}</p>`;return;}
  panel.innerHTML=`<div class="trader-pick-art ${pick.iconUrl?'has-art':''}" data-tier="${pick.tier||''}">${itemArt(pick)}</div><div class="trader-pick-text"><strong>${esc(pick.name)}${pick.count>1?` ×${pick.count}`:''}</strong><small>${pick.tier?esc(TIER_LABEL[pick.tier]):esc(pick.type||'Material')}</small><span>${pick.price?`${croakText(pick.price)} each`:'The trader won’t take this.'}</span></div><div class="trader-pick-actions">${pick.price?`<button data-sell="1">Sell 1 · ${croakText(pick.price)}</button>${pick.count>1?`<button data-sell="all">Sell ${pick.count} · ${croakText(pick.price*pick.count)}</button>`:''}`:''}</div>`;
  panel.querySelectorAll('[data-sell]').forEach(b=>b.addEventListener('click',()=>{const n=b.dataset.sell==='all'?pick.count:1;const got=sellItems(pick,n);traderSay(`Sold ${pick.name}${n>1?' ×'+n:''} for ${croakText(got)}.`);if(n>=pick.count)traderPick=null;renderTrader();}));
}
function renderTraderBuyback(){
  const box=q('#traderStock');
  box.innerHTML=traderBuyback.length?traderBuyback.map((r,i)=>stockRow({art:itemArt(r),hasArt:!!r.iconUrl,name:r.name+(r.count>1?` ×${r.count}`:''),line:'Sold this visit',price:r.total,ok:getCroaks()>=r.total,why:getCroaks()<r.total?'Not enough Croaks':'',attr:`data-bb="${i}"`,label:croakText(r.total)})).join(''):'<p class="trader-empty">Nothing sold yet this visit.</p>';
  box.querySelectorAll('[data-bb]').forEach(b=>b.addEventListener('click',()=>{const r=traderBuyback[Number(b.dataset.bb)];if(!r)return;if(getCroaks()<r.total){traderSay('Not enough Croaks to buy that back.');return;}
    const probe=r.snap.kind==='gear'?{id:r.snap.ids[0]}:{...r.snap.rows[0]};if(!bagFits(probe)){traderSay(bagFullMessage());return;}
    setCroaks(getCroaks()-r.total);restoreBagItems(r.snap);traderBuyback.splice(Number(b.dataset.bb),1);bagSignature='';traderSay(`Bought back ${r.name}.`);renderTrader();}));
}
function renderTraderBuy(){
  const croaks=getCroaks();
  const rows=TRADER_STOCK.map(id=>{const it=GEAR[id];const have=gearCount(id);return{art:itemArt(it),hasArt:!!it.iconUrl,name:it.name,line:it.display_stats,note:have?`You carry ${have}`:`Stacks of ${it.max_stack}`,ok:croaks>=it.buy_price,why:croaks<it.buy_price?'Not enough Croaks':'',attr:`data-buy="${id}"`,label:croakText(it.buy_price)};});
  q('#traderStock').innerHTML=rows.map(stockRow).join('');
  q('#traderStock').querySelectorAll('[data-buy]').forEach(b=>b.addEventListener('click',()=>buyFromTrader(b.dataset.buy)));
}
function renderTraderUpgrades(){
  const croaks=getCroaks(),frags=fragmentsHeld(),cap=bagCapacity(),vessels=getFlaskVessels();const rows=[];
  const up=BAG_UPGRADES.find(u=>u.slots>cap);
  if(up)rows.push({art:'▦',name:up.name,line:`Bag ${cap} → ${up.slots} slots`,note:up.frags?`Needs ${up.frags} Fragment${up.frags>1?'s':''}`:'Permanent',ok:croaks>=up.price&&frags>=up.frags,why:frags<up.frags?`Needs ${up.frags} Fragment${up.frags>1?'s':''} (you hold ${frags})`:croaks<up.price?'Not enough Croaks':'',attr:'data-buy="bag"',label:croakText(up.price)});
  else rows.push({art:'▦',name:'Bag upgrades',line:`Your bag is at the full ${cap} slots`,ok:false,why:'Fully upgraded',attr:'',label:'—'});
  if(vessels<FLASK_VESSEL.max){const p=FLASK_VESSEL.price(vessels);rows.push({art:`<img class="item-art" src="${esc(flaskArt(1,1))}" alt="">`,hasArt:true,name:'Flask Vessel',line:`+1 Brown Flask charge (${FLASK_BASE_CHARGES+vessels} → ${FLASK_BASE_CHARGES+vessels+1})`,note:`${FLASK_VESSEL.max-vessels} left · permanent`,ok:croaks>=p,why:croaks<p?'Not enough Croaks':'',attr:'data-buy="vessel"',label:croakText(p)});}
  else rows.push({art:`<img class="item-art" src="${esc(flaskArt(1,1))}" alt="">`,hasArt:true,name:'Flask Vessel',line:`The Brown Flask holds ${FLASK_BASE_CHARGES+vessels} charges`,ok:false,why:'Fully upgraded',attr:'',label:'—'});
  q('#traderStock').innerHTML=rows.map(stockRow).join('');
  q('#traderStock').querySelectorAll('[data-buy]').forEach(b=>b.addEventListener('click',()=>buyFromTrader(b.dataset.buy)));
}
function buyFromTrader(key){const profile=selectedProfile(),croaks=getCroaks();
  if(key==='bag'){const up=BAG_UPGRADES.find(u=>u.slots>bagCapacity());if(!up||croaks<up.price||fragmentsHeld()<up.frags)return;setCroaks(croaks-up.price);setBagCapacity(up.slots);traderSay(`${up.name} fitted. Your bag holds ${up.slots}.`);}
  else if(key==='vessel'){const v=getFlaskVessels(),p=FLASK_VESSEL.price(v);if(v>=FLASK_VESSEL.max||croaks<p)return;setCroaks(croaks-p);localStorage.setItem(flaskVesselKey(profile),String(v+1));world?.setFlaskBonus?.(v+1);traderSay(`Flask Vessel bought. The Brown Flask now holds ${FLASK_BASE_CHARGES+v+1} charges.`);}
  else{const it=GEAR[key];if(!it||croaks<it.buy_price)return;if(!bagFits({id:key})){traderSay(bagFullMessage());return;}setCroaks(croaks-it.buy_price);const g=getGear(profile);g.inventory.push(key);saveGear(profile,g);bagSignature='';traderSay(`Bought ${it.name}.`);}
  renderTrader();}
function renderBuffs(s){const el=q('#buffBar');if(!el)return;const b=s.buffs||[];const sig=b.map(x=>x.slot+x.left).join();if(el.dataset.sig===sig)return;el.dataset.sig=sig;el.hidden=!b.length;
  el.innerHTML=b.map(x=>`<span class="buff-chip ${x.kind}" title="${esc(x.name)}"><i style="--f:${x.frac}"></i>${esc(x.kind==='atk'?'DMG +':x.kind==='def'?'DEF +':x.slot==='poultice'?'Poultice':'Food')} ${x.left}s</span>`).join('');}
q('#traderClose').addEventListener('click',closeTrader);
trader.querySelectorAll('[data-trader-tab]').forEach(b=>b.addEventListener('click',()=>{traderTab=b.dataset.traderTab;q('#traderNote').textContent='';renderTrader();}));
trader.querySelectorAll('[data-trader-pane]').forEach(b=>b.addEventListener('click',()=>{traderPane=b.dataset.traderPane;renderTrader();}));
trader.addEventListener('click',e=>{if(e.target===trader)closeTrader();});
q('#sellJunk').addEventListener('click',()=>{const r=sellAllJunk();traderPick=null;traderSay(r.n?`Sold ${r.n} junk for ${croakText(r.total)}.`:'');renderTrader();});

// ── 2.10.0 · Ability bar ─────────────────────────────────────────────
// One button per ability, keyed 1-5. Cooldowns sweep as a conic fill; Pressure shows as five pips.
const KIT_ICON={
  charge:'<path d="m43 5-12 36-7-14-14-7L43 5Z"/><path class="accent" d="m24 27 9-9M9 31l-5 5M15 35l-5 8"/>',
  strike:'<path d="M38 6 18 26l4 4L42 10V6h-4Z"/><path d="m14 30 4 4-6 6-4-4 6-6Z"/><path class="accent" d="M12 22l14 14"/>',
  guard:'<path d="M24 5 8 11v11c0 10 7 17 16 21 9-4 16-11 16-21V11L24 5Z"/><path class="accent" d="M24 14v20M17 22h14"/>',
  quake:'<path d="M6 36h36"/><path d="m24 34-4-9 6-4-3-9"/><path class="accent" d="M10 30l-4-8M38 30l4-8M16 26l-2-10M32 26l2-10"/>',
  soil:'<path d="M24 42V22"/><path d="M24 26c-8 0-12-6-12-12 8 0 12 5 12 12Z"/><path class="accent" d="M24 22c0-7 5-12 13-12 0 7-5 12-13 12ZM10 42h28"/>',
  bolt:'<path d="m43 5-12 36-7-14-14-7L43 5Z"/>',heavy:'<path d="M38 6 18 26l4 4L42 10V6h-4Z"/><path d="m14 30 4 4-6 6-4-4 6-6Z"/>',
  mend:'<path d="M12 27v-9a3 3 0 0 1 6 0v7-12a3 3 0 0 1 6 0v12-9a3 3 0 0 1 6 0v10-6a3 3 0 0 1 6 0v11c0 8-5 13-13 13h-2c-5 0-9-3-12-7l-4-6a3 3 0 0 1 5-4l2 2Z"/>'
};
// 2.10.0 · Painted talent icons by the art lead (assets/talents/<talent id>.webp). Brownquake and Return to Soil reuse theirs on keys 4 and 5.
const TALENT_ART=id=>`./assets/talents/${id}.webp?v=2.11.2`;
const KIT_ART={quake:'quake',soil:'soil'};
const SPELL_ART={charge:'fart-charge',strike:'brown-strike',guard:'brown-shield'};
const kitSvg=k=>KIT_ART[k]?`<img class="kit-art" src="${TALENT_ART(KIT_ART[k])}" alt="" draggable="false">`:SPELL_ART[k]?`<img class="kit-art" src="./assets/abilities/${SPELL_ART[k]}.svg?v=2.11.2" alt="" draggable="false">`:`<svg viewBox="0 0 48 48" aria-hidden="true">${KIT_ICON[k]||KIT_ICON.charge}</svg>`;
// ── 2.10.1 · Action bar: 8 slots on keys 1-8, per character ─────────────────────────
// A slot holds an ability, a usable item from the bag, or the Brown Flask. Defaults fill it so no one starts empty.
const HOTBAR_SIZE=8;
const hotbarKey=()=>`browncraft-hotbar-v1:${selectedCharacterId||'guest'}`;
function hotbarDefaults(disc){return disc==='knight'?[{t:'skill',k:'charge'},{t:'skill',k:'strike'},{t:'skill',k:'guard'},{t:'skill',k:'quake'},{t:'skill',k:'soil'},null,null,{t:'flask'}]
  :[{t:'skill',k:'bolt'},{t:'skill',k:'heavy'},{t:'skill',k:'mend'},null,null,null,null,{t:'flask'}];}
const SKILL_NAME={charge:'Fart Charge',strike:'Brown Strike',guard:'Brown Shield',quake:'Brownquake',soil:'Return to Soil',bolt:'Brown Bolt',heavy:'Heavy Strike',mend:'Brown Mend'};
const DISC_SKILLS={knight:['charge','strike','guard','quake','soil']};
const discSkills=d=>DISC_SKILLS[d]||['bolt','heavy','mend'];
function cleanSlot(e,disc){if(!e||typeof e!=='object')return null;if(e.t==='flask')return{t:'flask'};
  if(e.t==='skill'&&discSkills(disc).includes(e.k))return{t:'skill',k:e.k};if(e.t==='item'&&GEAR[e.id]&&consumableUse(GEAR[e.id]))return{t:'item',id:e.id};return null;}
function getHotbar(){const disc=state?.discipline||'knight';let v=null;try{v=JSON.parse(localStorage.getItem(hotbarKey())||'null');}catch{}
  if(!Array.isArray(v)||v.length!==HOTBAR_SIZE||v.disc!==undefined)return hotbarDefaults(disc);return v.map(e=>cleanSlot(e,disc));}
function setHotbar(bar){try{localStorage.setItem(hotbarKey(),JSON.stringify(bar.map(e=>cleanSlot(e,state?.discipline||'knight'))));}catch{}hotbarSig='';renderHotbar(state);}
function bagRowFor(id){return carriedItems(state).find(r=>r.id===id)||null;}
function slotView(e,s){
  if(!e)return{empty:true};
  if(e.t==='flask')return{key:'flask',name:'Brown Flask',art:`<img class="kit-art flask" src="${esc(flaskArt(s.flasks,s.flasksMax))}" alt="">`,count:String(s.flasks??0),ready:(s.flasks||0)>0,cd:0,cdMax:0};
  if(e.t==='item'){const it=GEAR[e.id];const n=gearCount(e.id);return{key:'item:'+e.id,name:it?.name||'Item',art:itemArt(it||{}),count:String(n),ready:n>0,empty0:n<=0,cd:0,cdMax:0};}
  const k=(s.kit||[]).find(x=>x.key===e.k);const learned=!!k&&k.learned!==false;
  return{key:e.k,name:SKILL_NAME[e.k]||e.k,art:kitSvg(e.k),skill:true,locked:!learned,cd:k?.cd||0,cdMax:k?.cdMax||0,cost:k?.cost||0,ready:!!k?.ready,free:!!k?.free,charges:k?.charges};
}
let hotbarSig='',hotbarPress=null;
function renderHotbar(s){
  if(!s)return;
  const mage=s.discipline==='mage';
  game.classList.toggle('mage-active',mage);
  game.classList.toggle('mage-hud-suspended',mage&&!!(s.paused||s.loading||s.inTent||s.inGulletHold||s.mode==='dead'));
  for(const id of ['#mageDesktop','#mageMobile']){
    const host=q(id);host.hidden=!mage;if(mage)renderMageTray(host,s);
  }
  for(const id of ['#hotbar','#mobileHotbar'])q(id).hidden=mage;
  for(const box of document.querySelectorAll('.mage-focus')){
    box.hidden=!mage||s.mode!=='roam'||s.zone!=='hearth';
    if(box.querySelector('select').value!==(s.mageSchool||''))box.querySelector('select').value=s.mageSchool||'';
  }
  if(mage){hotbarSig='';q('#pressureRow').hidden=true;return;}
  const bar=getHotbar();const views=bar.map(e=>slotView(e,s));
  const sig=bar.map(e=>e?(e.t+(e.k||e.id||'')):'-').join()+'|'+views.map(v=>v.locked?1:0).join('')+'|'+(s.discipline||'');
  const hosts=[q('#hotbar'),q('#mobileHotbar')];
  if(sig!==hotbarSig){hotbarSig=sig;
    for(const host of hosts){const mobile=host.id==='mobileHotbar';
      host.innerHTML=views.map((v,i)=>v.empty?`<button class="hb-slot kit-btn empty" data-hb="${i}" aria-label="Empty slot ${i+1}. Tap to fill."><em class="kit-key">${i+1}</em><span class="hb-plus">+</span></button>`
        :`<button class="hb-slot kit-btn${v.locked?' unlearned':''}" data-hb="${i}" data-k="${esc(v.key)}" draggable="${mobile?'false':'true'}" aria-label="${esc(v.name)}, key ${i+1}${v.locked?', not learned yet':''}"><span class="kit-icon">${v.art}</span><i class="kit-cd"></i><em class="kit-key">${i+1}</em>${mobile?'':`<span class="kit-name">${esc(v.name)}</span>`}<small class="kit-cost"></small><b class="kit-charges"></b>${v.locked?'<span class="hb-lock" aria-hidden="true">\u{1F512}</span>':''}</button>`).join('');}}
  for(const host of hosts)host.querySelectorAll('[data-hb]').forEach(el=>{const v=views[+el.dataset.hb];if(!v||v.empty)return;
    const frac=v.cdMax?Math.min(1,v.cd/v.cdMax):0;el.style.setProperty('--cd',frac.toFixed(3));
    el.classList.toggle('cooling',v.cd>0);el.classList.toggle('starved',!v.locked&&v.cd<=0&&!v.ready);el.classList.toggle('free',!!v.free);el.classList.toggle('none-left',!!v.empty0);
    const c=el.querySelector('.kit-cost');const txt=v.locked?'':v.skill?(v.cd>0?(v.cd>=1?Math.ceil(v.cd)+'s':v.cd.toFixed(1)):v.free?'free':v.cost?String(v.cost):''):'';if(c&&c.textContent!==txt)c.textContent=txt;
    const ch=el.querySelector('.kit-charges');const ct=v.skill?(v.charges!=null?String(v.charges):''):v.count;if(ch&&ch.textContent!==ct)ch.textContent=ct;
    if(v.key==='flask'){const img=el.querySelector('img.flask');const url=flaskArt(s.flasks,s.flasksMax);if(img&&img.getAttribute('src')!==url)img.src=url;}});
  const knight=s.discipline==='knight';q('#pressureRow').hidden=!knight;
  const pips=q('#pressurePips'),pv=s.pressure||0;if(pips.dataset.v!==String(pv)){pips.dataset.v=String(pv);pips.innerHTML=Array.from({length:PRESSURE_MAX},(_,i)=>`<i class="${i<pv?'on':''}${pv>=PRESSURE_MAX?' full':''}"></i>`).join('');}
  const auto=!!s.autoAttack;q('#autoDot').className=auto?'on':'';const at=auto?'Auto-attack on':s.mode==='fight'?'Select a foe to start swinging':'Auto-attack ready';if(q('#autoText').textContent!==at)q('#autoText').textContent=at;
}
const renderKit=renderHotbar;
function useHotbar(i){if(!world||!state)return;
  if(state.discipline==='mage'){if(MAGE_WORDS[i])world.act('mage-word:'+MAGE_WORDS[i]);else if(i===7)world.act('flask');return;}
  const e=getHotbar()[i];if(!e){openHotbarPicker(i);return;}
  if(e.t==='flask'){world.act('flask');return;}
  if(e.t==='skill'){world.act('skill:'+e.k);return;}
  const row=bagRowFor(e.id);if(!row){world.say?.(`No ${GEAR[e.id]?.name||'item'} left in your bag.`);return;}useBagConsumable(row);hotbarSig='';renderHotbar(state);}
// Picker: every ability this class has, every usable item in the bag, the flask, or clear.
function openHotbarPicker(i){if(!state)return;const pick=q('#hotbarPicker');const bar=getHotbar(),cur=bar[i];
  const skills=discSkills(state.discipline).map(k=>{const kk=(state.kit||[]).find(x=>x.key===k);return{e:{t:'skill',k},name:SKILL_NAME[k],art:kitSvg(k),note:kk&&kk.learned!==false?(kk.cost?`${kk.cost} Brown`:'Stamina'):'Learn it at the Brownwell'};});
  const seen=new Set(),items=carriedItems(state).filter(r=>r.id&&consumableUse(GEAR[r.id])&&!seen.has(r.id)&&seen.add(r.id)).map(r=>({e:{t:'item',id:r.id},name:r.name,art:itemArt(r),note:`${gearCount(r.id)} in bag`}));
  const opt=(o,g)=>{const same=cur&&JSON.stringify(cur)===JSON.stringify(o.e);return `<button class="hbp-opt${same?' current':''}" data-pick='${esc(JSON.stringify(o.e))}'><span class="hbp-art">${o.art}</span><span><strong>${esc(o.name)}</strong><small>${esc(o.note)}</small></span></button>`;};
  pick.innerHTML=`<header><strong>Slot ${i+1}</strong><button class="hbp-x" data-close aria-label="Close">×</button></header>
    <section><small>Abilities</small>${skills.map(opt).join('')}</section>
    <section><small>Items</small>${items.length?items.map(opt).join(''):'<p class="hbp-none">No usable items in your bag. Food and tonics from the trader go here.</p>'}${opt({e:{t:'flask'},name:'Brown Flask',art:`<img class="item-art" src="${esc(flaskArt(state.flasks,state.flasksMax))}" alt="">`,note:'Also on F'})}</section>
    ${cur?'<footer><button class="hbp-clear" data-clear>Clear slot</button></footer>':''}`;
  pick.dataset.slot=String(i);pick.hidden=false;
  const anchor=document.querySelector(`#${innerWidth<=760?'mobileHotbar':'hotbar'} [data-hb="${i}"]`);
  if(anchor&&innerWidth>760){const r=anchor.getBoundingClientRect();pick.style.left=Math.max(8,Math.min(innerWidth-308,r.left+r.width/2-150))+'px';pick.style.bottom=(innerHeight-r.top+10)+'px';}else{pick.style.left='';pick.style.bottom='';}
  pick.querySelectorAll('[data-pick]').forEach(b=>b.addEventListener('click',()=>{const e=JSON.parse(b.dataset.pick);const nb=getHotbar();
    // One home per thing: placing it here clears its old slot.
    const old=nb.findIndex(x=>x&&JSON.stringify(x)===JSON.stringify(e));if(old>=0&&old!==i)nb[old]=nb[i];nb[i]=e;setHotbar(nb);closeHotbarPicker();}));
  pick.querySelector('[data-clear]')?.addEventListener('click',()=>{const nb=getHotbar();nb[i]=null;setHotbar(nb);closeHotbarPicker();});
  pick.querySelector('[data-close]').addEventListener('click',closeHotbarPicker);}
function closeHotbarPicker(){q('#hotbarPicker').hidden=true;}
addEventListener('pointerdown',e=>{const p=q('#hotbarPicker');if(!p.hidden&&!p.contains(e.target)&&!e.target.closest('[data-hb]'))closeHotbarPicker();},true);
for(const sel of ['#hotbar','#mobileHotbar']){const host=q(sel);
  host.addEventListener('click',e=>{const b=e.target.closest('[data-hb]');if(!b)return;if(hotbarPress?.fired){hotbarPress=null;return;}useHotbar(+b.dataset.hb);});
  host.addEventListener('contextmenu',e=>{const b=e.target.closest('[data-hb]');if(!b)return;e.preventDefault();openHotbarPicker(+b.dataset.hb);});
  // Long-press opens the picker on touch screens.
  host.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-hb]');if(!b||e.pointerType==='mouse')return;hotbarPress={fired:false,t:setTimeout(()=>{hotbarPress.fired=true;openHotbarPicker(+b.dataset.hb);navigator.vibrate?.(12);},480)};});
  for(const ev of ['pointerup','pointercancel','pointerleave'])host.addEventListener(ev,()=>{if(hotbarPress&&!hotbarPress.fired){clearTimeout(hotbarPress.t);hotbarPress=null;}});
  // Drag between slots swaps them; drag a consumable from the bag onto a slot to place it.
  host.addEventListener('dragstart',e=>{const b=e.target.closest('[data-hb]');if(!b)return;e.dataTransfer.setData('text/bc-slot',b.dataset.hb);e.dataTransfer.effectAllowed='move';});
  host.addEventListener('dragover',e=>{const b=e.target.closest('[data-hb]');if(!b)return;e.preventDefault();b.classList.add('drop');});
  host.addEventListener('dragleave',e=>{e.target.closest('[data-hb]')?.classList.remove('drop');});
  host.addEventListener('drop',e=>{const b=e.target.closest('[data-hb]');if(!b)return;e.preventDefault();b.classList.remove('drop');const to=+b.dataset.hb,nb=getHotbar();
    const from=e.dataTransfer.getData('text/bc-slot'),item=e.dataTransfer.getData('text/bc-item');
    if(from!==''){const f=+from;[nb[f],nb[to]]=[nb[to],nb[f]];setHotbar(nb);}
    else if(item&&GEAR[item]&&consumableUse(GEAR[item])){const old=nb.findIndex(x=>x?.t==='item'&&x.id===item);if(old>=0)nb[old]=null;nb[to]={t:'item',id:item};setHotbar(nb);}});}

// ── 2.10.0 · Talents ─────────────────────────────────────────────────
// Opened by the Brownwell (learning allowed) or with N / the menu (read only).
const talentsEl=q('#talents');let talentPick=null,talentBranch='pressure',talentsAtWell=false;
function openTalents(detail={}){if(!world)return;talentsAtWell=!!detail.atWell;if(!talentsAtWell)world.atWell=false;closeBag?.();talentsEl.hidden=false;world.setPaused?.(true);renderTalents();}
function closeTalents(){if(talentsEl.hidden)return;talentsEl.hidden=true;if(world)world.atWell=false;world?.setPaused?.(false);}
function talentLine(t,r){return t.text(Math.max(1,r));}
function renderTalents(){
  const info=world?.talentInfo?.();if(!info)return;
  const {knight,mage}=info,d=DISCIPLINES[state?.discipline]||DISCIPLINES.knight;
  const model=mage?MAGE_TREE:KNIGHT_TREE,byId=mage?MAGE_BY_ID:TALENT_BY_ID,req=mage?MAGE_TIER_REQ:TIER_REQ,spentFor=mage?mageSpent:spentIn,whyFor=mage?mageBlock:blockReason;
  if(!byId[talentPick])talentPick=null;
  q('#talentsWhere').textContent=info.atWell?'A’JOL · THE BROWNWELL':'TALENTS · VIEW ONLY';
  q('#talentsTitle').textContent=(knight||mage)?model.name:`${d.label} talents`;
  q('#talentsBlurb').textContent=(knight||mage)?(info.atWell?model.blurb:'Visit the Brownwell in A’jol to spend Talent Points.'):`The ${d.label} tree is still being written. Your points are banked and will be waiting.`;
  q('#talentsFree').textContent=info.free;q('#talentsLevel').textContent=`Level ${info.level}`;
  talentsEl.classList.toggle('view-only',!info.atWell);
  const tabs=q('#talentsTabs'),tree=q('#talentsTree');
  if(!knight&&!mage){tabs.innerHTML='';tree.innerHTML='<p class="talents-empty">This discipline’s tree is still being written.</p>';q('#talentsDetail').innerHTML='';q('#talentsReset').hidden=true;return;}
  q('#talentsReset').hidden=!info.atWell;q('#talentsReset').disabled=!Object.keys(info.ranks).length;
  tabs.innerHTML=model.branches.map(b=>`<button role="tab" data-branch="${b.id}" aria-selected="${b.id===talentBranch}">${esc(b.name)} <small>${spentFor(info.ranks,b.id)}</small></button>`).join('');
  tree.innerHTML=model.branches.map(b=>{
    const spent=spentFor(info.ranks,b.id);
    const tiers=[1,2,3,4,5].map(tier=>{
      const open=spent>=req[tier-1];
      const nodes=b.talents.filter(t=>t.tier===tier).map(t=>{const r=info.ranks[t.id]||0,why=whyFor(info.ranks,info.level,t.id),can=info.atWell&&!why;
        return `<button class="talent-node${r?' learned':''}${r>=t.max?' maxed':''}${can?' can':''}${open?'':' locked'}${t.active?' active-skill':''}${talentPick===t.id?' picked':''}" data-talent="${t.id}" aria-label="${esc(t.name)}, rank ${r} of ${t.max}"><img class="tn-art" src="${TALENT_ART(t.art||t.id)}" alt="" draggable="false"><span class="tn-name">${esc(t.name)}</span><span class="tn-rank">${r}/${t.max}</span>${t.active?`<span class="tn-key">${t.active==='quake'?4:5}</span>`:''}</button>`;}).join('');
      return `<div class="talent-tier${open?'':' locked'}"><span class="tier-req">${tier===1?'':open?'':`${req[tier-1]} pts`}</span><div class="tier-nodes">${nodes}</div></div>`;}).join('');
    return `<section class="talent-branch${b.id===talentBranch?' current':''}" data-branch-col="${b.id}"><header><small>${esc(b.role)}</small><h3>${esc(b.name)}</h3><em>${esc(b.title)}</em><p>${esc(b.lore)}</p><span class="branch-spent">${spent} spent</span></header>${tiers}</section>`;}).join('');
  tabs.querySelectorAll('[data-branch]').forEach(b=>b.addEventListener('click',()=>{talentBranch=b.dataset.branch;renderTalents();}));
  tree.querySelectorAll('[data-talent]').forEach(b=>b.addEventListener('click',()=>{talentPick=b.dataset.talent;talentBranch=byId[talentPick].branch;renderTalents();}));
  renderTalentDetail(info,model,byId,whyFor);
}
function renderTalentDetail(info,model,byId,whyFor){
  const box=q('#talentsDetail'),t=byId[talentPick];
  if(!t){box.innerHTML=`<p class="talents-hint">${info.atWell?(info.free?`Pick a talent to learn. You have ${info.free} point${info.free>1?'s':''} to spend.`:'No points to spend. You earn one every level.'):'Pick a talent to read it. Learning happens at the Brownwell.'}</p>`;return;}
  const r=info.ranks[t.id]||0,why=whyFor(info.ranks,info.level,t.id),can=info.atWell&&!why;
  box.innerHTML=`<img class="td-art" src="${TALENT_ART(t.art||t.id)}" alt=""><div class="td-text"><small>${esc(model.branches.find(b=>b.id===t.branch).name)} · Tier ${t.tier}${t.active?' · Ability':''}</small><strong>${esc(t.name)} <span>${r} / ${t.max}</span></strong>
    ${r?`<p><b>Now:</b> ${esc(talentLine(t,r))}</p>`:''}${r<t.max?`<p><b>${r?'Next rank':'Learn'}:</b> ${esc(talentLine(t,r+1))}</p>`:''}
    ${!can&&r<t.max?`<p class="td-why">${esc(info.atWell?why:'Learned at the Brownwell in A’jol.')}</p>`:''}</div>
    ${info.atWell&&r<t.max?`<button class="td-learn" data-learn="${t.id}" ${can?'':'disabled'}>Learn · 1 point</button>`:''}`;
  box.querySelector('[data-learn]')?.addEventListener('click',()=>{const err=world.learnTalent(t.id);if(err){box.querySelector('.td-why')?.remove();box.querySelector('.td-text').insertAdjacentHTML('beforeend',`<p class="td-why">${esc(err)}</p>`);return;}renderTalents();});
}
q('#talentsClose').addEventListener('click',closeTalents);
q('#talentsReset').addEventListener('click',()=>{const err=world?.resetTalents?.();talentPick=null;if(!err)renderTalents();});
talentsEl.addEventListener('click',e=>{if(e.target===talentsEl)closeTalents();});

// ── 2.9.0 · Attunement ───────────────────────────────────────────────
// Recipes run in A’jol: 10 realm resin → 1 Attunement Shard; 5 shards of one realm → 1 Resonant Lodestone.
const ATTUNE_REALMS=[{realm:'fords',name:'Weeping Fjarts',resin:'BC-RSN-0001',resinName:'Amber Resin Bead',shard:'BC-ATN-0001',lodestone:'BC-ATN-0002'},
 {realm:'steppe',name:'Assfall Steppes',resin:'BC-RSN-0002',resinName:'Brownstone Condensate',shard:'BC-ATN-0003',lodestone:'BC-ATN-0004'},
 {realm:'ember',name:'Emberpood',resin:'BC-RSN-0003',resinName:'Emberpood Spore Cinder',shard:'BC-ATN-0005',lodestone:'BC-ATN-0006'}];
const RESIN_PER_SHARD=10,SHARDS_PER_LODESTONE=5;
const resinCount=id=>getCollectedLoot().filter(r=>r.id===id).reduce((n,r)=>n+Math.max(1,r.amount||1),0);
const gearCount=id=>(getGear(selectedProfile())?.inventory||[]).filter(x=>x===id).length;
function craftAttunement(realm,kind){const r=ATTUNE_REALMS.find(x=>x.realm===realm);if(!r)return;
  const out=kind==='shard'?r.shard:r.lodestone,need=kind==='shard'?RESIN_PER_SHARD:SHARDS_PER_LODESTONE,have=kind==='shard'?resinCount(r.resin):gearCount(r.shard);
  if(have<need){traderSay(`You need ${need} ${kind==='shard'?r.resinName:GEAR[r.shard].name}.`);return;}
  const g=getGear(selectedProfile());
  const before=bagSlotsUsed(g);
  if(kind==='shard'){const snap=removeBagItems({name:r.resinName,count:need},need);const g2=getGear(selectedProfile());g2.inventory.push(out);
    if(bagSlotsUsed(g2)>Math.max(before,bagCapacity())){restoreBagItems(snap);traderSay(bagFullMessage());return;}saveGear(selectedProfile(),g2);}
  else{let left=need;g.inventory=g.inventory.filter(x=>!(x===r.shard&&left-->0));g.inventory.push(out);saveGear(selectedProfile(),g);}
  bagSignature='';traderSay(`${GEAR[out].name} crafted.`);renderTrader();}
function renderTraderAttune(){
  const rows=[];
  for(const r of ATTUNE_REALMS){
    const resin=resinCount(r.resin),shards=gearCount(r.shard),S=GEAR[r.shard],L=GEAR[r.lodestone];
    rows.push(`<div class="trader-row${resin>=RESIN_PER_SHARD?'':' locked'}"><span class="trader-row-art has-art">${itemArt(S)}</span><div class="trader-row-text"><strong>${esc(S.name)}</strong><span>+10% Guardian chance · pulls toward ${esc(r.name)}</span><small>${RESIN_PER_SHARD} ${esc(r.resinName)} · you have ${resin}</small></div><button data-craft="${r.realm}:shard" ${resin>=RESIN_PER_SHARD?'':'disabled'}>Craft</button></div>`);
    rows.push(`<div class="trader-row${shards>=SHARDS_PER_LODESTONE?'':' locked'}"><span class="trader-row-art has-art">${itemArt(L)}</span><div class="trader-row-text"><strong>${esc(L.name)}</strong><span>+50% Guardian chance · always the ${esc(r.name)} Guardian</span><small>${SHARDS_PER_LODESTONE} shards · you have ${shards}</small></div><button data-craft="${r.realm}:lodestone" ${shards>=SHARDS_PER_LODESTONE?'':'disabled'}>Craft</button></div>`);
  }
  q('#traderStock').innerHTML=rows.join('');
  q('#traderStock').querySelectorAll('[data-craft]').forEach(b=>b.addEventListener('click',()=>{const [realm,kind]=b.dataset.craft.split(':');craftAttunement(realm,kind);}));
}
// Pootal dialog: pick at most one attunement item to spend on the next traverse.
let pootalAttune='';
function attuneOptions(){const out=[];for(const r of ATTUNE_REALMS)for(const kind of ['lodestone','shard']){const id=kind==='shard'?r.shard:r.lodestone,n=gearCount(id);if(n)out.push({id,kind,realm:r.realm,n,name:GEAR[id].name});}return out;}
function renderPootalAttune(data){
  const box=pootalDialog.querySelector('.pootal-attune');
  if(data.from!=='hearth'){box.hidden=true;return;}
  const opts=attuneOptions();if(pootalAttune&&!opts.some(o=>o.id===pootalAttune))pootalAttune='';
  const pick=opts.find(o=>o.id===pootalAttune)||null;
  const chance=pityChance(pick,data.pity);
  box.hidden=false;
  box.innerHTML=`<p class="pootal-odds">Guardian chance <strong>${Math.round(chance*100)}%</strong>${data.pity>=10?' · the Brown owes you a Guardian':` · ${10-data.pity} passage${10-data.pity===1?'':'s'} until one is certain`} · Fragments ${data.fragments} of 3</p>`+
   `<div class="pootal-attune-list"><button type="button" data-attune="" class="${pick?'':'picked'}">No attunement</button>${opts.map(o=>`<button type="button" data-attune="${o.id}" class="${o.id===pootalAttune?'picked':''}"><span class="has-art">${itemArt(GEAR[o.id])}</span>${esc(o.name)} ×${o.n}</button>`).join('')}</div>`+
   (opts.length?'':'<p class="pootal-attune-empty">Gather realm resin and craft shards at the A’jol trader to seek a Guardian.</p>');
  box.querySelectorAll('[data-attune]').forEach(b=>b.addEventListener('click',()=>{pootalAttune=b.dataset.attune;renderPootalAttune(data);}));
}
const pityChance=(pick,pity)=>pity>=10?1:Math.min(1,0.05+(pick?.kind==='lodestone'?0.5:pick?.kind==='shard'?0.1:0));
async function startBrownTraverse(){
  const pick=attuneOptions().find(o=>o.id===pootalAttune)||null;
  if(pick){const g=getGear(selectedProfile());const i=g.inventory.indexOf(pick.id);if(i>=0){g.inventory.splice(i,1);saveGear(selectedProfile(),g);bagSignature='';}}
  pootalAttune='';
  const roll=await world?.traverseBrown(pick?{kind:pick.kind,realm:pick.realm}:null);
  if(roll&&pick)world?.say?.(`${GEAR[pick.id].name} spent. ${roll.guardian?'A Guardian answers.':'No Guardian answered this time.'}`);
}

for(const host of document.querySelectorAll('.mage-tray'))host.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.word)world?.act('mage-word:'+b.dataset.word);else if(b.classList.contains('mage-flask'))world?.act('flask');});
for(const el of document.querySelectorAll('.mage-focus select'))el.addEventListener('change',()=>world?.act('mage-school:'+el.value));
