import assert from 'node:assert/strict';
import {GAUGE_SPAWN,GAUGE_POOTAL,GAUGE_SPOTS,GAUGE_RECORD,gaugeArrival,gaugeGround,gaugeCanOccupy,gaugeUnlocked,gaugeCard,gaugeObjective,gaugeStep,normalizeGauge,gaugeMotion} from '../assets/burden-gauge.js';
import {missingMinuteReachTruths,cisternLead} from '../assets/drowned-sluice.js';
import {atlasMarkup,collectScrap} from '../assets/pootal-atlas.js';

const steps=Object.keys(GAUGE_SPOTS),states=[normalizeGauge()];
const reload=s=>normalizeGauge(JSON.parse(JSON.stringify(s)));
assert.deepEqual(normalizeGauge({wheel:true,upper:true,board:true,latch:true}), states[0]);
assert.deepEqual(normalizeGauge({lower:'true',wheel:true}), states[0]);
for(let i=0;i<steps.length;i++){
 const s=reload(states.at(-1));
 for(const later of steps.slice(i+1))assert.equal(gaugeStep(s,later).changed,false);
 const r=gaugeStep(s,steps[i]);
 assert.equal(r.changed,true);assert.ok(r.text);assert.notEqual(gaugeObjective(r.state),gaugeObjective(s));
 states.push(reload(r.state));assert.equal(gaugeStep(r.state,steps[i]).changed,false);
}
const open=states.at(-1),recorded=states.at(-2);
assert.deepEqual(missingMinuteReachTruths({}, {}, recorded),['steppe']);
assert.equal(cisternLead({},{steppe:true},recorded),false,'Assfall does not count twice');
assert.equal(cisternLead({},{fords:true},recorded),true);
assert.equal(cisternLead({},{fords:true,ember:true}),true,'No field stations required');
assert.equal(cisternLead({},{fords:true},{board:true}),false,'Corrupt checkpoint is not a second truth');
const key={steppe:true};
for(const stage of ['none','faltered','evidence'])assert.equal(gaugeUnlocked({gauge:['1','2']},key,stage),false);
assert.equal(gaugeUnlocked({gauge:['1','1','',null,'<2>']},{},'complete'),false);
const a=collectScrap({},'steppe','crossing1',true), b=collectScrap(a.state,'steppe','crossing2',true);
assert.equal(gaugeCard(a.state,{},'complete'),null);
assert.equal(gaugeCard(b.state,{},'complete').id,'gauge');
assert.equal(gaugeCard({},key,'complete').id,'gauge');
assert.equal(gaugeCard({},{fords:true},'complete'),null);
for(const atlas of [b.state,{}]){
 const opts={atlas,choices:[gaugeCard(atlas,key,'complete')]};
 assert.match(atlasMarkup(opts),/data-realm="gauge"/);
 assert.ok(!atlasMarkup(opts).includes(GAUGE_RECORD));
}
assert.ok(atlasMarkup({atlas:b.state,choices:[],gauge:recorded}).includes(GAUGE_RECORD));
assert.equal(gaugeMotion(1,open).shake,0);
assert.ok(gaugeMotion(1,open,5).upper<gaugeMotion(1,open,1).upper);
assert.equal(gaugeMotion(1,open,5).lower,gaugeMotion(1,open,1).lower);

function scan(start,state){
 const nodes=[start.map(x=>Math.round(x*4))],seen=new Set();
 for(let i=0;i<nodes.length;i++){
  const [x,z]=nodes[i],key=x+','+z;
  if(seen.has(key)||!gaugeCanOccupy(x/4,z/4,state))continue;
  seen.add(key);nodes.push([x+1,z],[x-1,z],[x,z+1],[x,z-1]);
 }
 return {has:([x,z])=>seen.has(Math.round(x*4)+','+Math.round(z*4)),size:seen.size};
}
for(const s of states){
 const checkpoint=gaugeArrival(s);
 const view=scan(checkpoint,s);
 assert.ok(view.has(GAUGE_POOTAL));
 assert.ok(view.has(GAUGE_SPAWN));
 for(const {at} of Object.values(GAUGE_SPOTS))assert.ok(view.has(at),at.join(','));
 assert.equal(view.has([14,6]),s.latch);
 assert.equal(view.has([2,8]),s.latch);
 assert.ok(!view.has([15.75,1.2])||s.latch);
}
assert.equal(gaugeGround(3,-11),1.5);
assert.equal(gaugeGround(13,-8),1.5);
assert.equal(gaugeGround(13,4),0);
assert.equal(gaugeGround(0,-5),0);
assert.ok(!gaugeCanOccupy(NaN,0,open));
assert.ok(!gaugeCanOccupy(-4,-2.5,open),'base of relief tower is solid');
assert.ok(!gaugeCanOccupy(-13,10.8,open)||gaugeCanOccupy(-13,10.8,states[0]),'bank remains unchanged');
console.log('PASS: Gauge access, action order, relief cues, save/reload, spoiler visibility, distinct reach evidence, return ramp;',
 scan(GAUGE_SPAWN,states[0]).size,scan(GAUGE_SPAWN,open).size,'connected cells.');
