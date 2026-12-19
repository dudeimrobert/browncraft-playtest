import assert from 'node:assert/strict';
import {applySluiceAction as act,cisternLead,missingMinuteReachTruths as truths,normalizeSluice as clean,
  sluiceAnimation as animation,sluiceCanOccupy as walkable,sluicePootalCard as card,
  sluiceUnlocked as unlocked,SLUICE_LEDGER,SLUICE_SPOTS,SLUICE_SPAWN,SLUICE_PORTAL} from '../assets/drowned-sluice.js';
import {atlasMarkup,collectScrap} from '../assets/pootal-atlas.js';

const empty=clean();
assert.deepEqual(clean({brace:true,valve:true,ready:true,gate:true,ledger:true,root:true,latch:true}),empty);
assert.deepEqual(clean({observed:'yes',gate:1,ledger:1}),empty);
for(const a of ['brace','valve','gate','ledger','root','latch','ready'])assert.deepEqual(act(empty,a).state,empty,a+' skips prerequisites');
assert.equal(act(empty,'watch').cycle,'watch');
assert.equal(act(empty,'watch',{watching:true}).cycle,null);
for(const t of [0,1,1.64])assert.deepEqual(animation(100,t),{flowing:true,shudder:false,surge:false});
assert.deepEqual(animation(100,1.8),{flowing:false,shudder:false,surge:false},'feed quiet precedes shudder');
assert.deepEqual(animation(100,2.2),{flowing:false,shudder:true,surge:false},'shudder occurs while feed is stalled');
assert.deepEqual(animation(100,3.6),{flowing:true,shudder:false,surge:true},'surge follows shudder');
assert.deepEqual(animation(10.2),animation(100,2.2),'main river loops after local repair');

const states=[empty], normalizeReload=s=>clean(JSON.parse(JSON.stringify(s)));
for(const a of ['observed','brace','valve','ready','gate','ledger','root','latch']){
  const updated=act(normalizeReload(states.at(-1)),a);
  assert.equal(updated.changed,true,a);assert.equal(updated.state[a],true,a);
  states.push(normalizeReload(updated.state));assert.equal(act(states.at(-1),a).changed,false,'repeat '+a);
}
const done=states.at(-1);
assert.equal(act(states[6],'latch').changed,false,'ledger without root');
assert.equal(act(act(states[5],'root').state,'latch').changed,false,'root without ledger');
assert.deepEqual(truths(done,{}),['fords']);
assert.deepEqual(truths(done,{fords:true,hearth:true,blend:'ember',sluice:true}),['fords']);
assert.equal(cisternLead(done,{fords:true}),false);
assert.deepEqual(truths(done,{steppe:true}),['fords','steppe']);
assert.equal(cisternLead(done,{ember:true}),true);
assert.equal(cisternLead(empty,{steppe:true,ember:true}),true,'Sluice optional');
assert.equal(cisternLead(empty,{fords:true,blend:'ember'}),false,'secondary blend is not authored evidence');
assert.equal(cisternLead(clean({ledger:true}),{fords:true}),false,'malformed save cannot invent truth');

for(const stage of ['none','faltered','evidence']){
  assert.equal(unlocked({sluice:['a','b']},{fords:true},stage),false);
  assert.equal(card({sluice:['a','b']},{fords:true},stage),null);
}
const one=collectScrap({},'fords','seed_a',true);
assert.equal(unlocked(one.state,{},'complete'),false);
assert.equal(collectScrap(one.state,'fords','seed_a',true),null);
const mixed=collectScrap(one.state,'ember','seed_b',true);
assert.equal(unlocked(mixed.state,{},'complete'),false);
const two=collectScrap(mixed.state,'fords','seed_c',true);
assert.equal(card(two.state,{},'complete').id,'sluice');
assert.equal(unlocked({sluice:['a','a','']},{},'complete'),false);
assert.equal(unlocked({},{fords:true},'complete'),true);
assert.equal(unlocked({},{ember:true,steppe:true},'complete'),false);
const choices=[card(two.state,{},'complete')];
const before=atlasMarkup({from:'hearth',atlas:two.state,choices,sluice:empty});
const after=atlasMarkup({from:'hearth',atlas:two.state,choices,sluice:done});
assert.match(before,/data-realm="sluice"/);
assert.ok(!before.includes('The feed stopped before the gate moved.'));
assert.ok(after.includes(SLUICE_LEDGER));

const step=.25,P=([x,z])=>[Math.round(x/step),Math.round(z/step)],key=(x,z)=>x+','+z;
function explored(state){
  const seen=new Set(),todo=[P([SLUICE_SPAWN.x,SLUICE_SPAWN.z])];
  for(let i=0;i<todo.length;i++){
    const [x,z]=todo[i];
    if(seen.has(key(x,z))||!walkable(x*step,z*step,state))continue;
    seen.add(key(x,z));
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])todo.push([x+dx,z+dz]);
  }
  return seen;
}
function near(seen,[ax,az,_,__,radius]){
  for(let x=ax-radius;x<=ax+radius;x+=step)for(let z=az-radius;z<=az+radius;z+=step){
    const [cx,cz]=P([x,z]);
    if(Math.hypot(cx*step-ax,cz*step-az)<radius*.85&&seen.has(key(cx,cz)))return true;
  }
  return false;
}
const closed=explored(empty),bridge=explored(states[5]),shortcut=explored(done);
assert.ok(closed.has(key(...P([SLUICE_PORTAL.x,SLUICE_PORTAL.z]))),'portal accessible before puzzle');
for(const a of ['watch','brace','valve','gate'])assert.ok(near(closed,SLUICE_SPOTS[a]),a+' unreachable before opening');
for(const a of ['ledger','root','latch']){
  assert.equal(near(closed,SLUICE_SPOTS[a]),false,a+' reachable across closed gate');
  assert.equal(near(bridge,SLUICE_SPOTS[a]),true,a+' unreachable across open gate');
}
assert.ok(!walkable(0,2,empty)&&walkable(0,2,states[5]));
assert.ok(!walkable(0,10,states[5])&&walkable(0,10,done));
assert.equal(walkable(0,0,done),false);
assert.equal(walkable(12,-1,done),false);
assert.equal(walkable(9,-3,done),false);
assert.ok(shortcut.size>bridge.size&&bridge.size>closed.size);
console.log(`PASS: access, evidence dedup, atlas spoiler guard, old/malformed saves, all checkpoints and visual cue order; relevant connected nav cells ${closed.size}/${bridge.size}/${shortcut.size}.`);
