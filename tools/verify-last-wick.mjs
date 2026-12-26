import assert from 'node:assert/strict';
import fs from 'node:fs';
import {WICK_SPAWN,WICK_POOTAL,WICK_SPOTS,WICK_SURFACES,WICK_TALLY,WICK_RISE,HEAT,normalizeWick,wickArrival,wickGround,wickCanOccupy,wickInLane,wickShelter,wickUnlocked,wickCard,wickObjective,wickStep,wickBreath,newHeat,stepHeat,heatView} from '../assets/last-wick.js';
import {missingMinuteReachTruths,cisternLead} from '../assets/drowned-sluice.js';
import {atlasMarkup,collectScrap,stationNote,ATLAS_LOCALES} from '../assets/pootal-atlas.js';
import {buildLastWickScene} from '../assets/last-wick-scene.js';

// Order, checkpoints, corrupt saves.
const reload=s=>normalizeWick(JSON.parse(JSON.stringify(s)));
const blank=normalizeWick();
for(const raw of [null,'x',{tally:true,lamp:true},{watch:'true',vent:true},{watch:true,tray:true}])assert.equal(normalizeWick(raw).tally,false);
const flow=[['watched',{}],['vent',{}],['shelf',{carry:true}],['tally',{}],['lamp',{}]],states=[blank];
for(const [i,[action,opts]] of flow.entries()){
 const s=reload(states.at(-1));
 for(const [later,o] of flow.slice(i+1))assert.equal(wickStep(s,later,later==='shelf'?{}:o).changed,false,later+' out of order');
 const r=wickStep(s,action,opts);assert.equal(r.changed,true,action);assert.ok(r.text);
 assert.notEqual(wickObjective(r.state),wickObjective(s));states.push(reload(r.state));
 assert.equal(wickStep(r.state,action,opts).changed,false,'no repeat '+action);
}
const [,watched,vented,trayed,told,open]=states;
assert.equal(wickStep(blank,'lift').carry,false);assert.equal(wickStep(watched,'lift').carry,false);
assert.equal(wickStep(vented,'lift').carry,true);
assert.equal(wickStep(vented,'shelf',{carry:false}).changed,false,'An empty shelf is not progress');
assert.equal(wickStep(blank,'shelf',{carry:true}).changed,false,'A stray carry flag cannot skip the vent');
assert.notEqual(wickObjective(vented,true),wickObjective(vented));
assert.equal(wickStep(blank,'watch').cycle,'watch');
assert.ok(!wickStep(vented,'tally').text.includes(WICK_TALLY),'The tally stays hidden until the tray is safe');

// One reach, counted once, and never before the tally is read.
assert.deepEqual(missingMinuteReachTruths({},{},{},trayed),[]);
assert.deepEqual(missingMinuteReachTruths({},{},{},told),['ember']);
assert.equal(cisternLead({},{ember:true},{},told),false,'Emberpood does not count twice');
assert.equal(cisternLead({},{fords:true},{},told),true);
assert.equal(cisternLead({},{fords:true,steppe:true}),true,'The refuge is optional');
assert.equal(cisternLead({},{fords:true},{},{tally:true}),false,'Corrupt save is not a truth');

// Travel gate and Atlas.
for(const stage of ['none','faltered','evidence'])assert.equal(wickUnlocked({wick:['1','2']},{ember:true},stage),false);
assert.equal(wickUnlocked({wick:['1','1','',null,'<2>']},{},'complete'),false);
const a=collectScrap({},'ember','p1',true),b=collectScrap(a.state,'ember','p2',true);
assert.equal(wickCard(a.state,{},'complete'),null);assert.equal(wickCard(b.state,{},'complete').id,'wick');
assert.equal(wickCard({},{ember:true},'complete').id,'wick');assert.equal(wickCard({},{fords:true},'complete'),null);
const card=wickCard(b.state,{},'complete');
assert.match(atlasMarkup({atlas:b.state,choices:[card]}),/data-realm="wick"/);
assert.ok(!atlasMarkup({atlas:b.state,choices:[card]}).includes(WICK_TALLY));
assert.ok(atlasMarkup({atlas:b.state,wick:told}).includes(WICK_TALLY));
assert.match(atlasMarkup({from:'wick',atlas:b.state}),/Current location: <strong>Last Wick Refuge/);
const site=ATLAS_LOCALES.find(s=>s.id==='wick');assert.equal(stationNote(site,{},{},told),WICK_TALLY);assert.ok(site.fragment.includes(WICK_TALLY.slice(1,-1)),'Game and Atlas quote the same tally');

// Collision and reachability at every checkpoint.
function scan(start,state){
 const q=[start.map(n=>Math.round(n*4))],seen=new Set();
 for(let i=0;i<q.length;i++){const [x,z]=q[i],k=x+','+z;if(seen.has(k)||!wickCanOccupy(x/4,z/4,state))continue;seen.add(k);q.push([x+1,z],[x-1,z],[x,z+1],[x,z-1]);}
 return {has:([x,z])=>seen.has(Math.round(x*4)+','+Math.round(z*4)),size:seen.size};
}
const west=['watch','vent','tray'],east=['shelf','tally','lamp'];
for(const s of states){
 const v=scan(WICK_SPAWN,s);assert.ok(v.has(WICK_POOTAL));
 for(const id of west)assert.ok(v.has(WICK_SPOTS[id].at),id);
 for(const id of east)assert.equal(v.has(WICK_SPOTS[id].at),s.vent,id);
 const at=wickArrival(s);assert.ok(wickCanOccupy(...at,s),'arrival '+at);assert.ok(!wickInLane(...at));
 assert.ok(scan(at,s).has(WICK_POOTAL),'no softlock from '+at);
 assert.equal(v.has([3,11]),s.lamp,'road');
}
// With the lamp lit, the way home never touches a flue lane.
const noLanes=(()=>{const q=[[17,3.25].map(n=>n*4)],seen=new Set();let hit=false;for(let i=0;i<q.length;i++){const [x,z]=q[i],k=x+','+z;if(seen.has(k)||wickInLane(x/4,z/4)||!wickCanOccupy(x/4,z/4,open))continue;seen.add(k);if(x===-68&&z===36)hit=true;q.push([x+1,z],[x-1,z],[x,z+1],[x,z-1]);}return hit;})();
assert.ok(noLanes,'Cinder road is a dry way home');
assert.equal(wickGround(12,0),WICK_RISE);assert.equal(wickGround(0,0),0);assert.equal(wickGround(17,9),0);assert.ok(Math.abs(wickGround(17,4.01)-WICK_RISE)<.01);
assert.ok(!wickCanOccupy(NaN,0,open));
for(const x of [-6.6,-.6,1.6,7.4])for(const z of [-1.6,0,2.6]){assert.ok(!wickInLane(x,z));assert.ok(wickCanOccupy(x,z,vented),'shelter '+x+','+z);}
assert.equal(wickShelter(-3,-7),-6.6);assert.equal(wickShelter(-3,.5),-.6);assert.equal(wickShelter(4,.5),1.6);assert.equal(wickShelter(4,8),7.4);

// Heat cycle. No gap before the vent, a real one after, longer after each turn-back.
let c=newHeat();for(let t=0;t<30;t+=.05){c=stepHeat(c,.05,watched);const v=heatView(c,watched);assert.equal(v.hot,true);assert.ok(v.heat>.5);}
for(const turned of [0,1,3,40]){
 c={phase:'breath',age:0};let safe=0,run=0,sawDraw=false,prev=null;
 for(let t=0;t<60;t+=1/60){c=stepHeat(c,1/60,vented,turned);const v=heatView(c,vented);
  if(!v.hot){run+=1/60;safe=Math.max(safe,run);}else{if(prev&&!prev.hot)assert.ok(prev.phase==='surge'||prev.phase==='draw');run=0;}
  if(v.phase==='draw'){sawDraw=true;assert.ok(v.lean<=0);assert.equal(v.hot,false,'The warning itself is safe');}prev=v;}
 assert.ok(sawDraw);assert.ok(safe>=wickBreath(turned)+HEAT.draw-.1);
}
assert.ok(wickBreath(1)>wickBreath(0));assert.equal(wickBreath(3),wickBreath(99));
// Five units at the game's roam speed of 6.8 fits inside the warning plus breath four times over.
assert.ok(5.6/6.8*4<wickBreath(0)+HEAT.draw);
assert.deepEqual(stepHeat({phase:'breath',age:0},1e4,vented).phase.length>0,true);
c=stepHeat({phase:'nope',age:NaN},.1,vented);assert.ok(['breath','draw','surge'].includes(c.phase));

// Scene contract. Walls and props must sit where collision says they do.
const scene=buildLastWickScene();let meshes=0,tris=0;
for(const s of states)for(const carry of [false,true])for(const age of [0,.5,2,9,Infinity])scene.update(3,s,heatView(newHeat(),s),{carry,player:{position:{x:0,y:0,z:0},rotation:{y:0}},trayAge:age,lampAge:age,reduced:carry});
scene.group.traverse(o=>{if(o.isMesh){meshes++;tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;for(const v of [o.position.x,o.position.y,o.position.z,o.scale.x,o.scale.z])assert.ok(Number.isFinite(v),o.name);}});
assert.ok(tris<60000,'triangle budget '+tris);
assert.equal(WICK_SURFACES.filter(s=>s.lane).length,2);
// The Blender kit must carry every moving part with its saved pivot, and stay a sensible download.
const glb=fs.readFileSync(new URL('../assets/models/last-wick-kit.glb',import.meta.url)),kit=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)).toString());
const art=fs.readFileSync(new URL('../assets/last-wick-art.js',import.meta.url),'utf8'),moving=art.match(/const MOVING=\[([^\]]+)\]/)[1].match(/[A-Za-z_0-9]+/g);
for(const name of moving){const n=kit.nodes.find(o=>o.name===name);assert.ok(n,'kit part '+name);assert.equal(n.extras?.pivot?.length,3,'pivot '+name);}
assert.ok(moving.length>=30&&glb.length<10e6,'kit size '+glb.length);
assert.ok(fs.existsSync(new URL('../assets/vendor/three/examples/jsm/libs/meshopt_decoder.module.js',import.meta.url)));
console.log('PASS: Last Wick order, carry, saves, reach evidence, Atlas spoilers, safe shelters, heat timing, road home and scene;',scan(WICK_SPAWN,blank).size,'then',scan(WICK_SPAWN,open).size,'connected cells;',meshes,'meshes,',Math.round(tris),'triangles.');
