import {fieldFlags} from './field-art-flags.js';
import {expansionEnabled,GAUGE_YARD,GAUGE_SPAN,spanY,gaugeYardSolid} from './field-expansion.js';
// Authored Assfall field site. Rectangles are shared by scenery and collision.
export const GAUGE_SPAWN=[-17,13], GAUGE_POOTAL=[-17,9];
export const SILT=fieldFlags().get('fieldSiltworks')==='1';
export const deckT=z=>Math.max(0,Math.min(1,(-z-1.6)/9.4));
export const deckX=z=>.6+.72*Math.sin(Math.PI*deckT(z));
export const deckY=z=>1.5*deckT(z)-.32*Math.sin(Math.PI*deckT(z));
export const GAUGE_SURFACES=[
 {rect:[-21,-12,4,15],height:0,kind:'bank'},
 {rect:[-18,-9,-2,4],height:0,kind:'windbreak'},
 {rect:SILT?[-9,5,-1.6,4]:[-9,5,-5,4],height:0,kind:'terrace'},
 {rect:SILT?[-.4,2.32,-11,-1.6]:[-2,4,-11,-5],height:SILT?deckY:z=>-(z+5)/4,kind:'ascent'},
 {rect:[-2,17,-17,-11],height:1.5,kind:'upper'},
 {rect:[12,17,-11,6],height:z=>Math.max(0,Math.min(1.5,(-z+4)/8)),kind:'descent',shortcut:true},
 {rect:[-12,17,6,10],height:0,kind:'causeway',shortcut:true}
];
if(SILT)GAUGE_SURFACES.push({rect:[-8.5,-2,-16.64,-11.33],height:1.5,kind:"watch"},{rect:[-9,-1.28,-5,-1.6],height:0,kind:"pumprock"},{rect:[2.78,10.1,-11,-7.92],height:1.5,kind:'mill'});
// The Siltworks yard needs Pass 29 in place. Its bridge meets the upper terrace and nothing else.
export const YARD=SILT&&expansionEnabled();
const YARD_SURFACES=[{rect:GAUGE_YARD.rect,height:GAUGE_YARD.height,kind:'yard'},{rect:GAUGE_SPAN.rect,height:0,kind:'span'}];
if(YARD)GAUGE_SURFACES.push(...YARD_SURFACES);
export const GAUGE_SPOTS={
 lower:{at:[-13,1],name:'the windbreak sightline',verb:'Compare',radius:1.9},
 wheel:{at:[-4,-1],name:'the terrace relief wheel',verb:'Open',radius:1.8},
 upper:{at:[5,-14],name:'the upstream dial',verb:'Read',radius:1.8},
 board:{at:[10,-14],name:'the stonecutters’ board',verb:'Record',radius:1.8},
 latch:{at:[14,-13],name:'the return-ramp latch',verb:'Lift',radius:1.8}
};
export const GAUGE_RECORD='“The bench held steady once we opened the relief. The upstream needle kept climbing. Whatever is feeding the load, it isn’t this terrace.”';
const keys=Object.keys(GAUGE_SPOTS);
const inside=([x0,x1,z0,z1],x,z)=>x>=x0&&x<=x1&&z>=z0&&z<=z1;
export const GAUGE_FIXTURES=[[ -18,-12,-2,-1.6],[-5,-3,-2.9,-2.1],[4,6,-16.4,-15.5],[9,11,-16.4,-15.5]];
if(SILT)GAUGE_FIXTURES.push([-7.98,-5.88,-15.7,-12.07],[-5.88,-2.78,-15.7,-14.22],[-5.88,-5.19,-14.24,-13.24],[-3.68,-2.78,-14.27,-13.02],[2.33,3.85,-1.4,-.048],[3.85,4.56,-1.16,-.39],[-1.95,-1.15,-12.32,-11.64],[8.52,9.35,-16.44,-15.76],[-7.34,-5.23,-3.29,-2.05],[-7.16,-6.08,-5,-3],[4.41,7.44,-12.56,-9.81],[7.4,9.99,-12,-9.03],[5.38,6.5,-9.81,-8.9],[3.19,3.57,-12.47,-12.12],[-2.98,-1.54,-5,-2.48],[-5.37,-2.61,-3.08,-1.84]);
export function gaugeGround(x,z){
 if(YARD&&x>17)return x<25?spanY(x):GAUGE_YARD.height;
 const s=GAUGE_SURFACES.find(({rect})=>inside(rect,x,z));
 return typeof s?.height==='function'?s.height(z):s?.height??0;
}
export function normalizeGauge(raw){
 let valid=true;
 return Object.fromEntries(keys.map(key=>[key,valid=valid&&raw?.[key]===true]));
}
export function gaugeCanOccupy(x,z,raw,yard=YARD){
 if(!Number.isFinite(x)||!Number.isFinite(z))return false;
 const open=raw?.latch===true;
 return [[0,0],[.30,0],[-.30,0],[0,.30],[0,-.30]].every(([dx,dz])=>
  (yard&&!YARD?[...GAUGE_SURFACES,...YARD_SURFACES]:GAUGE_SURFACES).some(({rect,shortcut,kind})=>(!SILT||kind!=="ascent"||Math.abs(x+dx-deckX(z+dz))<=1)&&(!shortcut||open)&&inside(rect,x+dx,z+dz))&&!(yard&&gaugeYardSolid(x+dx,z+dz))&&
  !GAUGE_FIXTURES.some(r=>inside(r,x+dx,z+dz)));
}
export function gaugeUnlocked(atlas,keys,stage){
 const scraps=Array.isArray(atlas?.gauge)?atlas.gauge:[];
 return stage==='complete'&&(keys?.steppe===true||
  new Set(scraps.filter(v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,96}$/.test(v))).size>=2);
}
export function gaugeCard(atlas,keys,stage){
 return gaugeUnlocked(atlas,keys,stage)?{id:'gauge',name:'The Burden Gauge',icon:'terraces',
  subtitle:'Assfall Steppes · Permanent survey station',reason:'Fixed Pootal route · Follow the pressure marks',available:true}:null;
}
const objectives={
 lower:'Follow the ochre posts to the windbreak. Compare the local gauge and the upstream dial.',
 wheel:'Cross to the service terrace and open the relief wheel beside the copper pipe.',
 upper:'Take the switchback to the big dial. Check whether its needle fell.',
 board:'Read the stonecutters’ board beside the upstream dial.',
 latch:'Lift the latch at the end of the upper terrace to open the short way back.'
};
const messages={
 lower:'Two needles, two pipes. The little gauge shakes with the terrace. The big dial is fed from beyond the ridge.',
 wheel:'The local needle drops and the terrace goes still. Above you, the big dial is still moving.',
 upper:'The upstream needle has climbed another notch. The terrace is no longer shaking, so it cannot be feeding the rise.',
 board:GAUGE_RECORD,
 latch:'The gate swings clear. Follow the lower causeway back to the Pootal.'
};
export const gaugeObjective=raw=>objectives[keys.find(k=>!normalizeGauge(raw)[k])]??'Return to A’jol by the causeway with the stonecutters’ account.';
export function gaugeStep(raw,action){
 const state=normalizeGauge(raw);
 const next=keys.find(key=>!state[key]);
 if(!Object.hasOwn(messages,action))return {state,changed:false,text:''};
 if(state[action])return {state,changed:false,text:messages[action]};
 if(action!==next)return {state,changed:false,text:objectives[next]};
 return {state:{...state,[action]:true},changed:true,text:messages[action]};
}
export function gaugeArrival(raw){
 const s=normalizeGauge(raw);
 return s.latch?[14,-12.5]:s.board?[11.5,-14]:s.upper?[6.7,-14]:s.wheel?[-2,-1.5]:s.lower?[-12,1.5]:GAUGE_SPAWN;
}
export function gaugeMotion(time,state,reliefAge=Infinity){
 return {shake:state.wheel?0:Math.sin(time*23)*.027*Math.pow(Math.max(0,Math.sin(time*2)),3),
 lower:state.wheel?-.95:-.28+Math.sin(time*7)*.18,
 upper:state.wheel?-(.30+.59*Math.min(Math.max(0,reliefAge)/5,1)):-.29-Math.sin(time*.8)*.06};
}
