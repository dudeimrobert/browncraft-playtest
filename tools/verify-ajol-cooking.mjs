import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { Group, Vector3 } from 'three';
import { AJOL_RECIPE, planAjolCooking, cookAjolMeal, undoAjolMeal } from '../assets/ajol-cooking.js';
import { ITEM_BY_ID, stackRows, rollLoot } from '../assets/items.js';

const {ingredient:I,output:O,needed} = AJOL_RECIPE;
const OTHER='BC-MAT-0105';
const slotsUsed = ids=>stackRows(ids,ITEM_BY_ID).length;
assert.equal(needed,2);
assert.equal(ITEM_BY_ID[I].category,'material');
assert.equal(ITEM_BY_ID[O].category,'consumable');
for(const id of [I,O])assert(existsSync(new URL(ITEM_BY_ID[id].iconUrl)));

// Reachable from current loot tables without a new grant, vendor fee, or quest.
const dropped = Array.from({length:151},(_,i)=>rollLoot({
  level:1,realm:'stillwater',source:'common',force:'kept',rng:()=>i/151
})).some(row=>row?.id===I);
assert(dropped,'early enemy loot offers The Crust of Ages');

const setup=(initial,capacity,otherSlots=0)=>{
  let ids=[...initial], writes=0;
  const adapter={
    readInventory:()=>[...ids],
    capacity:()=>capacity,
    slotsUsed:a=>slotsUsed(a)+otherSlots,
    commit(next,expected) {
      assert.deepEqual(ids,expected,'stale snapshot must not be applied');
      writes++;ids=[...next];return true;
    }
  };
  return {adapter,get ids(){return [...ids];},get writes(){return writes;},change(a){ids=[...a];}};
};
const missing=setup([I,OTHER],2);
assert.equal(cookAjolMeal(missing.adapter).reason,'ingredients');
assert.deepEqual(missing.ids,[I,OTHER]);
assert.equal(missing.writes,0);

const bagFull=setup([I,I,I],2,1);
assert.equal(cookAjolMeal(bagFull.adapter).reason,'space');
assert.deepEqual(bagFull.ids,[I,I,I]);
assert.equal(bagFull.writes,0);

const replaceStack=setup([I,OTHER,I],3,1);
const p=planAjolCooking(replaceStack.ids,{slotsUsed:replaceStack.adapter.slotsUsed,capacity:replaceStack.adapter.capacity()});
assert(p.ok);
assert.deepEqual(p.next,[OTHER,O]);
const finished=cookAjolMeal(replaceStack.adapter);
assert(finished.ok);
assert.deepEqual(replaceStack.ids,[OTHER,O]);
assert.equal(replaceStack.writes,1);
assert(undoAjolMeal(replaceStack.adapter,finished.undo).ok);
assert.deepEqual(replaceStack.ids,[I,OTHER,I]);
assert.equal(replaceStack.writes,2);
assert.equal(undoAjolMeal(replaceStack.adapter,finished.undo).reason,'changed');

const existing=setup([O,I,I,I],2);
const second=cookAjolMeal(existing.adapter);
assert(second.ok);
assert.deepEqual(existing.ids,[O,I,O]);
existing.change([O,I]); // Ate one, sold one, or another external inventory change.
assert.equal(undoAjolMeal(existing.adapter,second.undo).reason,'changed');
assert.deepEqual(existing.ids,[O,I]);
assert.equal(existing.writes,1);

const writeFailure=setup([I,I],1);
assert.equal(cookAjolMeal({...writeFailure.adapter,commit:()=>false}).reason,'changed');
assert.equal(cookAjolMeal({...writeFailure.adapter,commit:()=>{throw Error('save failed');}}).reason,'write');
assert.deepEqual(writeFailure.ids,[I,I]);
assert.equal(writeFailure.writes,0);

// Exercise the game's actual existing food effect on the cooked output ID.
const registered = new Map();
globalThis.HTMLElement=class {};
globalThis.customElements={get:id=>registered.get(id),define:(id,c)=>registered.set(id,c)};
await import('../assets/world3d.js');
const proto=registered.get('world-3d').prototype;
const world=Object.assign(Object.create(proto),{
  state:{hp:20,hpMax:100,mode:'roam'},
  playerObj:{position:{}},
  popup(){},emit(){}
});
assert(world.useConsumable(ITEM_BY_ID[O].use, ITEM_BY_ID[O].name));
assert.equal(world.state.buffs[0].slot,'food');
assert.equal(world.state.buffs[0].name,'Mudcake');
assert.equal(world.state.buffs[0].left,90);
world.tickBuffs(1);
assert.equal(world.state.hp,22);
world.state.mode='dead';
assert.equal(world.useConsumable(ITEM_BY_ID[O].use, ITEM_BY_ID[O].name),false);
// The real interaction method must use the nested campfire's world position,
// not its local offset, and cannot open cooking during fights or other dialogs.
const camp=new Group(),fire=new Group();
camp.position.set(14,0,-15);
fire.position.set(-2.59,0,1.03);
camp.add(fire);
let opens=0;
const runtime=Object.assign(Object.create(proto), {
  interactables:[],playerObj:{position:new Vector3(11.41,0,-13)},
  state:{mode:'roam',interact:null},mark(){}
});
runtime.addInteract('campfire','at the campfire','Cook',fire,2.45,()=>opens++);
runtime.interactAt();
assert.equal(runtime.state.interact.verb,'Cook');
assert.equal(opens,1);
runtime.state.mode='fight';
runtime.interactAt();
assert.equal(opens,1);
runtime.state.mode='roam';
runtime.playerObj.position.set(-2.59,0,1.03);
runtime.interactAt();
assert.equal(runtime.state.interact,null);
assert.equal(opens,1);
console.log('PASS: A’jol cooking respects post-swap capacity, atomic write, missing ingredients, guarded same-visit undo, and the real Mudcake food buff.');
