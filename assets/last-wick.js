// Authored Emberpood field site. Pure rules, shared by scenery, collision and tests.
import {expansionEnabled,wickYardFloor,wickYardSolid} from './field-expansion.js';
export const WICK_SPAWN=[-17,13], WICK_POOTAL=[-17,9], WICK_RISE=.9;
const clamp=n=>Math.max(0,Math.min(1,n));
export const WICK_SURFACES=[
 {id:'landing',rect:[-21,-12,4,15]},
 {id:'yard',rect:[-19,-6,-5,4]},
 {id:'laneA',rect:[-6,-1,-3,3],lane:true},
 {id:'lee',rect:[-1,2,-3,3]},
 {id:'laneB',rect:[2,7,-3,3],lane:true},
 {id:'steps',rect:[7,10,-3,3]},
 {id:'refuge',rect:[10,20,-9,4]},
 {id:'ramp',rect:[15,19,4,9],road:true},
 {id:'road',rect:[-12,19,9,13],road:true}
];
// Furnace face, vent stand, lee stone, hearth, shelf, tally post, road lamp.
export const WICK_FIXTURES=[[-19,-6,-5.4,-4],[-11.7,-10.3,-4.6,-3.5],[-.55,1.55,-3.1,-2.1],[13.6,17.4,-9.1,-7.3],[10.2,12.8,-9.1,-7.9],[18.9,20,-6.6,-4.4],[18.25,18.85,2.35,2.95],
 // Bedrolls, dipping rack, the keeper's chair, a post, the wood stack, cart, crates and a landing lamp.
 [17.4,20,-9.1,-7.5],[10,11.25,-6.25,-4.25],[13.9,14.85,-7.3,-6.15],[17.05,17.35,-6.9,-6.55],[11.4,13.5,3,4],[-21,-18.9,12.8,14.7],[-19,-17.9,1.95,3.75],[-20.7,-20.1,4.7,5.3],
 // Lamp bench and stool, water barrel and trays, and the last cart on the road.
 [-19,-17.7,-3.65,-1.35],[-17.25,-16.75,-4,-2.95],[18.95,20,-3.05,-.25],[16.95,19,10,12.1]];
export const WICK_SPOTS={
 watch:{at:[-15.4,-2.2],name:'the draught lamps',verb:'Watch',radius:2.1},
 vent:{at:[-11,-2.7],name:'the hearth vent',verb:'Shut',radius:1.8},
 tray:{at:[-7.4,-3.6],name:'the spore tray',verb:'Lift',radius:1.7},
 shelf:{at:[11.5,-7.2],name:'the nursery shelf',verb:'Use',radius:1.8},
 tally:{at:[18.2,-5.5],name:'the hearth tally',verb:'Read',radius:1.8},
 lamp:{at:[17.6,2.2],name:'the last wick',verb:'Light',radius:1.7}
};
export const WICK_TALLY='“The vent was shut. It answered anyway. We had one good breath between surges until last night.”';
const keys=['watch','vent','tray','tally','lamp'];
const inside=([a,b,c,d],x,z)=>x>=a&&x<=b&&z>=c&&z<=d;
export function normalizeWick(raw){
 let ok=true;
 return Object.fromEntries(keys.map(k=>[k,ok=ok&&raw?.[k]===true]));
}
export function wickGround(x,z){
 if(z>4&&x>=15&&x<=19)return WICK_RISE*clamp((9-z)/5);
 if(x>=10&&z<=4)return WICK_RISE;
 return x>7&&z<=3?WICK_RISE*clamp((x-7)/3):0;
}
export const wickInLane=(x,z)=>WICK_SURFACES.some(s=>s.lane&&inside(s.rect,x,z)&&x>s.rect[0]&&x<s.rect[1]);
export function wickCanOccupy(x,z,raw,yard=expansionEnabled()){
 if(!Number.isFinite(x)||!Number.isFinite(z))return false;
 const s=normalizeWick(raw);
 return [[0,0],[.3,0],[-.3,0],[0,.3],[0,-.3]].every(([dx,dz])=>
  (WICK_SURFACES.some(f=>(!f.road||s.lamp)&&(!f.lane||s.vent)&&inside(f.rect,x+dx,z+dz))||yard&&wickYardFloor(x+dx,z+dz))&&
  !(yard&&wickYardSolid(x+dx,z+dz))&&!WICK_FIXTURES.some(r=>inside(r,x+dx,z+dz)));
}
export function wickUnlocked(atlas,pootalKeys,stage){
 const scraps=Array.isArray(atlas?.wick)?atlas.wick:[];
 return stage==='complete'&&(pootalKeys?.ember===true||
  new Set(scraps.filter(v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,96}$/.test(v))).size>=2);
}
export function wickCard(atlas,pootalKeys,stage){
 return wickUnlocked(atlas,pootalKeys,stage)?{id:'wick',name:'Last Wick Refuge',icon:'mushroom',
  subtitle:'Emberpood · Permanent keeper’s hearth',reason:'Fixed Pootal route · Follow the draught lamps',available:true}:null;
}

// The furnace. Before the vent is shut there is no gap. After, one good breath comes back.
export const HEAT={breath:3.6,draw:1.1,surge:1.9,push:3.4};
const order=['breath','draw','surge'];
export const newHeat=()=>({phase:'surge',age:0});
// Each turn-back lengthens the next breath, up to double. Nobody is locked out by reflexes.
export const wickBreath=turned=>HEAT.breath+Math.min(3,Math.max(0,turned|0))*1.2;
export function stepHeat(clock,dt,raw,turned=0){
 let phase=order.includes(clock?.phase)?clock.phase:'surge',age=(clock?.age||0)+Math.max(0,dt||0);
 const len=p=>p==='breath'?wickBreath(turned):HEAT[p];
 if(normalizeWick(raw).vent){for(let i=0;i<9&&age>=len(phase);i++){age-=len(phase);phase=order[(order.indexOf(phase)+1)%3];}}
 else{phase='surge';age%=HEAT.push;}
 return {phase,age};
}
export function heatView(clock,raw){
 const {phase,age}=clock;
 if(!normalizeWick(raw).vent){
  // One long push. It sags, but it never lets go.
  const dip=Math.pow(Math.sin(age/HEAT.push*Math.PI),6);
  return {phase:'push',heat:.9-.28*dip,lean:.75-1.5*dip,hot:true};
 }
 if(phase==='draw')return {phase,heat:0,lean:-clamp(age/.45),hot:false};
 if(phase==='surge')return {phase,heat:clamp(age/.22)*clamp((HEAT.surge-age)/.4),lean:1,hot:age>.12&&age<HEAT.surge-.25};
 return {phase:'breath',heat:0,lean:.12*Math.max(0,1-age),hot:false};
}
// The edge of whichever safe pad the player last stood on.
export const wickShelter=(x,safeX)=>x<.5?(safeX>-3.5?-.6:-6.6):(safeX>4.5?7.4:1.6);

const objectives={
 watch:'Follow the cinder wall to the draught lamps. Watch which way the flames lean.',
 vent:'Shut the hearth vent beside the lamps. See if the fire behind the wall listens.',
 tray:'Lift the spore tray from the hot wall. Cross while the flues are quiet and set it on the nursery shelf.',
 tally:'Read the hearth tally on the far side of the refuge.',
 lamp:'Light the last wick at the head of the cinder road.'
};
const carrying='Carry the tray across on the quiet breath. Rest behind the lee stone, then cross again to the nursery shelf.';
const messages={
 watch:'The flames lean toward the wall, hold, then blow flat. Something behind it is breathing, and it isn’t resting.',
 vent:'The vent drops and latches. The flues go quiet for one good breath. Then the fire answers anyway.',
 tray:'You set the tray on the cool shelf. One white cap lifts out of the ash.',
 tally:WICK_TALLY,
 lamp:'The wick takes. Its flame runs along the tarred cord and both storm shutters drop. Down the cinder road, the lamps wake one by one.'
};
const nudges={
 vent:'The wheel is hot and the draught is pulling hard. Watch the lamps first.',
 tray:'The flues are roaring from end to end. There is no gap to carry anything through yet.',
 tally:'A rag is pinned over the board. The keeper’s rule was trays first, counting after.',
 lamp:'A cold wick, a tarred cord and a closed road. Read the keeper’s tally before you leave.'
};
export const wickObjective=(raw,carry=false)=>{
 const next=keys.find(k=>!normalizeWick(raw)[k]);
 return next==='tray'&&carry?carrying:objectives[next]??'Follow the lit cinder road back to the Pootal. Return to A’jol with the keeper’s tally.';
};
export function wickStep(raw,action,{carry=false,watching=false}={}){
 const state=normalizeWick(raw),next=keys.find(k=>!state[k]);
 const stay=(text='',extra={})=>({state,carry,changed:false,text,...extra});
 const done=k=>({state:{...state,[k]:true},carry:false,changed:true,text:messages[k]});
 if(action==='watch')return state.watch?stay(state.vent?'Lean, breath, roar. The gap is short, but it is there.':messages.watch):watching?stay('Keep watching the flames.'):stay('Watch the four flames against the wall.',{cycle:'watch'});
 if(action==='watched')return state.watch?stay():done('watch');
 if(action==='lift'){
  if(state.tray)return stay('Three chalk outlines, each further from the wall. The tray is safe on its shelf now.');
  if(next!=='tray')return stay(next==='watch'?nudges.vent:nudges.tray);
  return carry?stay('You already have the tray.'):{state,carry:true,changed:false,text:'Six little heaps of ash, evenly spaced. The rim is hot. Three chalk outlines show where it has already been moved.'};
 }
 if(action==='shelf'){
  if(state.tray)return stay('The white cap is still there. So is the one beside it.');
  return carry&&next==='tray'?done('tray'):stay('A cool shelf, swept clean. Someone meant to bring the last tray here.');
 }
 if(!keys.includes(action)||action==='tray')return stay();
 if(state[action])return stay(action==='vent'?'The vent is shut tight. The roar never came from here.':action==='lamp'?'The last wick burns steady. Anyone still out can find the road.':messages[action]);
 return action===next?done(action):stay(nudges[action]);
}
export function wickArrival(raw){
 const s=normalizeWick(raw);
 return s.lamp?[17,3.2]:s.tally?[16.8,-4.6]:s.tray?[12.6,-5.8]:s.vent?[-11,-1.6]:s.watch?[-14.4,-1.2]:WICK_SPAWN;
}
