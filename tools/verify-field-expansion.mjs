// Walks every approved expansion on a quarter-metre grid, in every puzzle state, with the area on and off.
import assert from 'node:assert/strict';
import {WICK_YARD,GAUGE_SPAN,GAUGE_YARD,SLUICE_ARCH,BED_FLOOR,PUMP_ROOM,KEEPER_TABLE,bellowsTarget,spanY,rampY,sluiceLevel,sluiceGround,sluiceExpandedCanOccupy,pumpCanOccupy,keeperTableClear} from '../assets/field-expansion.js';
import {WICK_SPAWN,WICK_POOTAL,WICK_SPOTS,wickCanOccupy,wickGround,wickArrival,normalizeWick,newHeat,stepHeat,heatView} from '../assets/last-wick.js';
import {SLUICE_SPAWN,SLUICE_PORTAL,SLUICE_SPOTS,sluiceCanOccupy,sluiceFloorAt,sluiceSolidAt,normalizeSluice} from '../assets/drowned-sluice.js';
import {keeperCanOccupyV4} from '../assets/sluice-keeper-interior.js';
const flood=(start,ok)=>{const seen=new Set(),q=[start.map(v=>Math.round(v*4))];while(q.length){const [x,z]=q.pop(),k=x+','+z;if(seen.has(k)||!ok(x/4,z/4))continue;seen.add(k);q.push([x+1,z],[x-1,z],[x,z+1],[x,z-1]);}return {n:seen.size,has:(x,z)=>seen.has(Math.round(x*4)+','+Math.round(z*4))};};
const ladder=(keys,norm)=>[...keys.map((_,i)=>norm(Object.fromEntries(keys.slice(0,i).map(k=>[k,true])))),norm(Object.fromEntries(keys.map(k=>[k,true])))];
let checks=0;const yes=(v,m)=>{checks++;assert.ok(v,m);},no=(v,m)=>{checks++;assert.ok(!v,m);};

// Last Wick. Same reach as before inside the old site, plus the yard, and the yard is a dead end.
for(const s of ladder(['watch','vent','tray','tally','lamp'],normalizeWick)){
 const at=wickArrival(s),on=flood(at,(x,z)=>wickCanOccupy(x,z,s,true)),off=flood(at,(x,z)=>wickCanOccupy(x,z,s,false));
 for(const [id,{at:[x,z]}] of Object.entries(WICK_SPOTS))yes(on.has(x,z)===off.has(x,z),`wick ${id} reach unchanged`);
 yes(on.has(...WICK_POOTAL)===off.has(...WICK_POOTAL),'wick Pootal reach unchanged');yes(on.has(...WICK_SPAWN)===off.has(...WICK_SPAWN),'wick arrival reach unchanged');
 if(s.tray){for(const p of [[24,2.5],[28,2.9],[33,2.9],[36.8,-6],[23,-8.5],[36.8,3.2]])yes(on.has(...p),'bellows yard '+p);yes(on.has(20.2,1),'doorway');}
 for(const p of [[26,-4.4],[32,-4.5],[35.4,1.5],[20.2,-4],[20.2,3.2],[26,-.8]])no(wickCanOccupy(...p,s,true),'solid '+p);
 no(wickCanOccupy(24,2.5,s,false),'yard closed when off');
}
assert.equal(wickGround(30,0),.9);assert.equal(wickGround(20.2,1),.9);
{// The bellows follows the heat clock: wide on the draw, shut on the surge, never on its own beat.
 const s=normalizeWick({watch:true,vent:true});let c=newHeat(),seen={};for(let i=0;i<900;i++){c=stepHeat(c,1/60,s);const v=heatView(c,s);seen[v.phase]=bellowsTarget(v);}
 yes(seen.draw===1&&seen.surge<.1&&seen.breath>.1&&seen.breath<.6,'bellows phases');
 let lo=1,hi=0;c=newHeat();for(let i=0;i<400;i++){c=stepHeat(c,1/60,{});const t=bellowsTarget(heatView(c,{}));lo=Math.min(lo,t);hi=Math.max(hi,t);}yes(lo<.2&&hi>.6,'it pumps before the vent is shut');
}
// Sluice. Two levels.
const occ=(x,z,s,bed)=>sluiceExpandedCanOccupy(x,z,s,bed,sluiceFloorAt,sluiceSolidAt);
const walk=(start,s)=>{const seen=new Set(),q=[[Math.round(start[0]*4),Math.round(start[1]*4),false]];while(q.length){let [x,z,b]=q.pop();b=sluiceLevel(x/4,z/4,b);const k=[x,z,b].join();if(seen.has(k))continue;seen.add(k);for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]])if(occ((x+i)/4,(z+j)/4,s,b))q.push([x+i,z+j,b]);}return (x,z,b)=>seen.has([Math.round(x*4),Math.round(z*4),b].join());};
let bedCells=0;
for(const s of ladder(['observed','brace','valve','ready','gate','ledger','root','latch'],normalizeSluice)){
 const start=[SLUICE_SPAWN.x,SLUICE_SPAWN.z],has=walk(start,s),old=flood(start,(x,z)=>sluiceCanOccupy(x,z,s));
 for(const [id,[x,z]] of Object.entries(SLUICE_SPOTS))yes(has(x,z,false)===old.has(x,z),`sluice ${id} reach unchanged`);
 yes(has(SLUICE_PORTAL.x,SLUICE_PORTAL.z,false),'sluice Pootal');yes(has(-1,13,false),'levee landing always open');
 yes(has(-1,17.75,true)===!s.gate,'steps close with the flood');
 for(const p of [[4,16.75],[16,16.5],[1,20],[11.5,21],[1,10.5],[1,6]])yes(has(...p,true)===!s.gate,'bed '+p);
 no(has(7.5,19,true),'skiff is solid');no(has(1,2.5,true),'the bed stops at the gate sill');
 // The far bank is never reachable from the bed.
 if(!s.gate)for(const p of [[8,2],[12,2],[14,6],[7,11]])no(has(...p,false)||has(...p,true),'far bank stays shut '+p);
 if(s.gate)for(const p of [[13,4],[13.5,8.5],[9,10.5]])yes(has(...p,false),'path under the arch '+p);
 if(s.gate)for(const [x,z] of SLUICE_ARCH)no(has(x,z,false),'arch foot');
}
for(let x=-2;x<18;x+=.25)for(let z=4;z<23;z+=.25)if(occ(x,z,{},true))bedCells++;
assert.equal(rampY(13.95),-0);yes(Math.abs(rampY(18)-BED_FLOOR)<1e-9,'steps meet the floor');
for(let z=14,p=0;z<18.2;z+=.1){const y=sluiceGround(-1,z,z>16.2);yes(Math.abs(y-p)<.09,'no jumps on the steps');p=y;}
assert.equal(sluiceGround(1,10.5,true),BED_FLOOR);assert.equal(sluiceGround(1,10.5,false),0);
for(const s of [{},{gate:true,flooding:true}])if(s.gate)no(occ(-1,16,s,false),'steps shut while the gate is still lifting');
// Rooms.
const pump=flood(PUMP_ROOM.spawn,pumpCanOccupy);yes(pump.has(...PUMP_ROOM.exit),'pump house exit');yes(pump.has(...PUMP_ROOM.receiver),'pump house receiver');yes(pump.has(.3,-3),'intake grille');no(pump.has(-2.2,0),'pump is solid');no(pump.has(2.65,-2.85),'desk is solid');
const room=(x,z)=>keeperCanOccupyV4(x,z)&&keeperTableClear(x,z),house=flood([0,2.8],room);
for(const p of [[0,3.2],[0,-1.35],[-1.9,-2.37],[2.5,3.2]])yes(house.has(...p),'keeper house '+p);no(house.has(-2.2,2.3),'chart table is solid');yes(KEEPER_TABLE.length===2);
// The Gauge yard, when Pass 29 is on, is checked by the same rule module in tools/gauge/route.mjs style below.
globalThis.location={search:''};globalThis.document={createElement(){}};
const G=await import('../assets/burden-gauge.js?browser=1').catch(()=>null);
if(G?.YARD){
 for(const s of ladder(['lower','wheel','upper','board','latch'],G.normalizeGauge)){
  const at=G.gaugeArrival(s),on=flood(at,(x,z)=>G.gaugeCanOccupy(x,z,s));
  for(const p of [[21,-14],[26.5,-12.5],[37,-9],[38.4,-4],[30,1],[26.5,-3]])yes(on.has(...p),'siltworks yard '+p);
  for(const p of [[38,-14],[32,-4],[40.4,-6.2],[29.7,-9.6],[21,-10],[21,-17]])no(on.has(...p),'yard solid or drop '+p);
  yes(on.has(14,8)===s.latch,'the yard is no way round the ramp latch');for(const {at:[x,z]} of Object.values(G.GAUGE_SPOTS))yes(on.has(x,z),'gauge stop reach');
 }
 yes(Math.abs(G.gaugeGround(17,-14)-1.5)<.01&&Math.abs(G.gaugeGround(25,-14)-1.5)<.01&&G.gaugeGround(21,-14)>1.9,'bridge meets both decks');assert.equal(G.gaugeGround(35,0),GAUGE_YARD.height);yes(spanY(16.7)===1.5&&GAUGE_SPAN.rect[1]>25);
}else assert.fail('Siltworks yard rules did not load');
// The realm asks for clear ground while it loads, before the player exists. This once stopped the Sluice loading.
{const {sluiceMethods}=await import('../assets/drowned-sluice-world.js');const w={...sluiceMethods,sluiceBedView:{},sluiceBed:false,state:{sluice:normalizeSluice({})}};
 yes(w.canOccupySluice(SLUICE_SPAWN.x,SLUICE_SPAWN.z),'Sluice loads with no player yet');no(w.canOccupySluice(4,17),'no player, no bed');}
yes(WICK_YARD.solids.length===9);
console.log(`PASS: field expansion, ${checks} route and rule checks. Walkable dry bed ${Math.round(bedCells/16)} m2.`);
