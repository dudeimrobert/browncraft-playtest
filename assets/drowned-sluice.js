import {sluiceDamEnabled} from './sluice-power-v4.js';
import {normalizeGauge} from './burden-gauge.js';
import {normalizeWick} from './last-wick.js';
export const SLUICE_SPAWN={x:-15,z:12},SLUICE_PORTAL={x:-15,z:8};
export const SLUICE_SPOTS={watch:[-9,2,'the watch rail','Watch from',2.05],brace:[-5,2,'the iron brace','Seat',1.65],valve:[-7,7,'the bypass valve','Turn',1.9],gate:[-3.8,3.4,'the gate wheel','Work',1.65],ledger:[12,0,'the keeper’s ledger','Read',1.85],root:[14,6,'the living root','Check',1.95],latch:[6,10.5,'the service latch','Release',1.75]};
export const SLUICE_LEDGER='“The feed stopped before the gate moved. A’jol reported the same break. I marked both readings on the same line.”';
const R=['fords','steppe','ember'],CORE=[[-20,-8,-2,13],[-8,-3,0,5],[-10,-5,5,9],[5,19,-5,13]],SOLIDS=[[8.9,15.1,-4.95,-4.55],[8.85,9.2,-4.7,-.65],[14.8,15.15,-4.7,-.65],[10.8,13.2,-1.42,-.55]];
const rect=(x,z,[a,b,c,d])=>x>=a&&x<=b&&z>=c&&z<=d;
// Single-point floor and obstacle tests, for the expanded two-level site.
export const sluiceFloorAt=(a,b,s)=>CORE.some(r=>rect(a,b,r))||!!(s?.gate&&rect(a,b,[-3,5,1,4]))||!!(s?.latch&&rect(a,b,[-8,5,9,12])),sluiceSolidAt=(a,b)=>SOLIDS.some(r=>rect(a,b,r));
export function sluiceCanOccupy(x,z,s){if(!Number.isFinite(x)||!Number.isFinite(z))return false;const f=(a,b)=>CORE.some(r=>rect(a,b,r))||(s?.gate&&rect(a,b,[-3,5,1,4]))||(s?.latch&&rect(a,b,[-8,5,9,12]));return [[0,0],[.29,0],[-.29,0],[0,.29],[0,-.29]].every(([dx,dz])=>f(x+dx,z+dz)&&!SOLIDS.some(r=>rect(x+dx,z+dz,r)));}
export function normalizeSluice(s){const observed=s?.observed===true,brace=observed&&s?.brace===true,valve=brace&&s?.valve===true,gate=valve&&s?.gate===true,ready=valve&&(gate||s?.ready===true),ledger=gate&&s?.ledger===true,root=gate&&s?.root===true,latch=ledger&&root&&s?.latch===true;return {observed,brace,valve,ready,gate,ledger,root,latch};}
export function sluiceUnlocked(atlas,keys,stage){return stage==='complete'&&(keys?.fords===true||new Set((Array.isArray(atlas?.sluice)?atlas.sluice:[]).filter(x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,96}$/.test(x))).size>=2);}
export const missingMinuteReachTruths=(s,k,g,w)=>R.filter(id=>k?.[id]===true||(id==='fords'&&normalizeSluice(s).ledger)||(id==='steppe'&&normalizeGauge(g).board)||(id==='ember'&&normalizeWick(w).tally)),cisternLead=(s,k,g,w)=>missingMinuteReachTruths(s,k,g,w).length>=2;
export function sluicePootalCard(atlas,keys,stage){return sluiceUnlocked(atlas,keys,stage)?{id:'sluice',name:'The Drowned Sluice',icon:'willow',subtitle:'Weeping Fjarts · Permanent field station',reason:'Fixed Pootal route · Follow the stalled water',available:true}:null;}
const objectives=['Follow the bank to the watch rail. Watch the river and the gate.','Cross to the control deck and seat the iron brace.','Follow the shorter boardwalk to the bypass valve and turn it.','Let the local gauge settle, then return to the gate wheel.','Work the gate wheel while the gauge is still.','Cross to the far bank and read the ledger in the lantern hut.','Check the living root downstream. Did the repair change the river?','Release the service latch for a shortcut back to the Pootal.','Take the service crossing back to the Pootal. Return to A’jol with the keeper’s account.'];
const sequence=['observed','brace','valve','ready','gate','ledger','root','latch'];
export function sluiceObjective(raw){const s=normalizeSluice(raw),i=sequence.findIndex(k=>!s[k]);
 if(sluiceDamEnabled()&&i===2)return 'Turn the bypass valve to feed the waterwheel upstream of the closed gate.';
 if(sluiceDamEnabled()&&i===3)return 'Wait for moving water to charge the lifting interlock.';
 if(sluiceDamEnabled()&&i===4)return 'Release the powered gate wheel while the drive is turning.';
 return objectives[i<0?8:i];}
export function applySluiceAction(raw,action,{watching=false,dam=false,powered=true}={}){const state=normalizeSluice(raw),s=state,deny=(text='',cycle=null)=>({state,text,changed:false,cycle}),go=(text,cycle=null)=>({state:{...s,[action]:true},text,changed:true,cycle});switch(action){
case 'watch':return s.observed?deny('The current stopped first. The gate only shuddered after.'):watching?deny('Keep watching the feed and the gate.'):deny('Watch the pale water lines beside the gate.','watch');
case 'observed':return s.observed?deny():go('The river went still before the gate moved. The fault came from upstream.');
case 'brace':return !s.observed?deny('The brace is loose. Watch a full cycle at the rail before setting it.'):s.brace?deny('The brace is already holding.'):go('The iron brace seats into both notches. The frame stops rocking.');
case 'valve':return !s.brace?deny('The pipe would wrench the frame loose. Seat the brace first.'):s.valve?deny('The bypass is already feeding the shallow branch.'):go(dam?'Water enters the bypass and reaches the lifting wheel. Let moving water charge the interlock.':'Water finds the bypass. Let the local gauge settle.','balance');
case 'ready':return !s.valve||s.ready?deny():go(dam?'The waterwheel has charged the interlock. Release the gate while the feed is moving.':'The gauge settles. The gate wheel is free to turn.');
case 'gate':return s.gate?deny('The gate is braced open. The crossing stays clear.'):!s.brace?deny('The wheel jerks back against the pressure. Watch the feed and brace the frame.'):!s.valve?deny('The wheel is still loaded. Open the bypass first.'):!s.ready?deny(dam?'The waterwheel has not charged the interlock yet.':'The gauge needle has not settled yet. Give it a breath.'):dam&&!powered?deny('The feed has stopped. The lifting wheel has no power. Wait for the water to return.'):go(dam?'The interlock releases. The waterwheel raises the gate and the dry channel fills.':'The gate lifts and the crossing locks into place. The lantern hut is within reach.');
case 'ledger':return !s.gate?deny('The keeper’s hut is across the river.'):s.ledger?deny(SLUICE_LEDGER):go(SLUICE_LEDGER);
case 'root':{const t='A green tip lifts in the bypass. This branch lives again, but the main river still skips.';return !s.gate?deny('The living root is across the river.'):s.root?deny(t):go(t);}
case 'latch':return s.latch?deny('The service crossing is open in both directions.'):!s.ledger||!s.root?deny('Before leaving, read the keeper’s ledger and check the root fed by the bypass.'):go('The service crossing swings open. You can follow it straight back to the Pootal.');
default:return deny();}}
export function sluiceAnimation(time,watchT=-1){const t=watchT>=0?watchT:((time%8)+8)%8;return {flowing:t<1.65||t>=3.55,shudder:t>=2.15&&t<2.95,surge:t>=3.55&&t<4.22};}
