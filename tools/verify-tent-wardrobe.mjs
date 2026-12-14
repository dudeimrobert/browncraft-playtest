import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bayouPurseKey,readBayouPurse,writeBayouPurse} from '../assets/bayou-purse.js';
import {ITEM_BY_ID,stackRows} from '../assets/items.js';
import {createTentWardrobeAdapter,createWardrobeDemoAdapter,planWardrobeTransfer} from '../assets/tent-wardrobe.js';

const mud='BC-TRD-0004',crust='BC-MAT-0106',quest='BC-QST-0113',starter='BC-STR-0001';
const reed={id:'loose-reed',name:'Reed scraps',kind:'material',description:'From the pier',amount:19};
const otherReed={...reed,description:'From the bank',amount:4};
const slotsUsed=({inventory},loot)=>{
  const gear=Object.fromEntries([...Object.keys(ITEM_BY_ID),starter].map(id=>[id,{stackable:true,max_stack:20}]));
  const loose=new Map();for(const row of loot)loose.set(row.name,(loose.get(row.name)||0)+(row.amount??1));
  return stackRows(inventory,gear).length+[...loose.values()].reduce((sum,count)=>sum+Math.ceil(count/20),0);
};
const transfer=(from,key,count,expectedCount=count)=>({from,key,count,expectedCount});
const demo=createWardrobeDemoAdapter();
assert.equal(demo.read().stash.find(row=>row.id===mud).count,1);
assert.ok(demo.transfer(transfer('bag',`item:${crust}`,1,2)).ok);
assert.equal(demo.read().bag.find(row=>row.id===crust).count,1);
assert.equal(demo.read().stash.find(row=>row.id===crust).count,1);
assert.equal(createWardrobeDemoAdapter().read().stash.some(row=>row.id===crust),false,'The demo does not persist or share state.');

const frog='alpha:traveler',other='beta:traveler';
const records=new Map();let writes=0,quota=false,capacity=12,active=true;
const storage={getItem:key=>records.get(key)??null,setItem(key,value){if(quota)throw Error('quota');writes++;records.set(key,value);}};
const legacy={croaks:165,gear:{equipped:{mainHand:starter},inventory:[starter,crust,crust,quest]},loot:[reed,otherReed]};
records.set('legacy',JSON.stringify(legacy));
function adapterFor(id){
  return createTentWardrobeAdapter({
    readRecord:()=>({...JSON.parse(records.get('legacy')),...readBayouPurse(storage,id)}),
    commit:(next)=>{if(!active)return false;writeBayouPurse(storage,id,next);return true;},
    slotsUsed,capacity:()=>capacity,
  });
}
const adapter=adapterFor(frog);
assert.equal(adapter.read().bagSlots,5);
assert.equal(adapter.read().bag.find(row=>row.id===starter).count,1,'An equipped copy is not part of the bag count.');
assert.deepEqual(adapter.transfer(transfer('bag',`item:${quest}`,1)),{ok:false,reason:'quest'});
assert.deepEqual(adapter.transfer(transfer('bag',`item:${starter}`,2)),{ok:false,reason:'changed'});
assert.equal(writes,0);
quota=true;
assert.deepEqual(adapter.transfer(transfer('bag',`item:${crust}`,1,2)),{ok:false,reason:'write'});
assert.equal(readBayouPurse(storage,frog),null);
assert.deepEqual(JSON.parse(records.get('legacy')),legacy);
quota=false;
assert.deepEqual(adapter.transfer(transfer('bag',`item:${crust}`,1,2)),{ok:true,name:ITEM_BY_ID[crust].name,count:1});
assert.equal(writes,1,'Both sides of the move and the legacy migration were saved once.');
const afterFirst=readBayouPurse(storage,frog);
assert.equal(afterFirst.croaks,165);
assert.deepEqual(afterFirst.gear.inventory,[starter,crust,quest]);
assert.deepEqual(afterFirst.gear.equipped,legacy.gear.equipped);
assert.deepEqual(afterFirst.loot,legacy.loot);
assert.deepEqual(afterFirst.wardrobe,{inventory:[crust],loot:[]});
assert.deepEqual(JSON.parse(records.get('legacy')),legacy,'No legacy copy is rewritten or deleted by migration.');
assert.deepEqual(adapterFor(other).read().stash,[]);

assert.equal(adapter.transfer(transfer('bag',`loot:${reed.id}`,21,23)).ok,true);
let moved=readBayouPurse(storage,frog);
assert.deepEqual(moved.loot,[{...otherReed,amount:2}]);
assert.deepEqual(moved.wardrobe.loot,[reed,{...otherReed,amount:2}]);
assert.deepEqual(adapter.transfer(transfer('bag',`loot:${reed.id}`,1,23)),{ok:false,reason:'changed'},'A stale count cannot transfer again.');
assert.equal(adapterFor(frog).read().stash.find(item=>item.id===reed.id).count,21,'A new dialog instance reads stored items.');

// Exact live market writer shape: it intentionally doesn't know about the wardrobe.
const receipts={'tide:1':'sold'};
writeBayouPurse(storage,frog,{croaks:90,gear:{...moved.gear,inventory:[...moved.gear.inventory,mud]},receipts});
const afterTrade=readBayouPurse(storage,frog);
assert.deepEqual(afterTrade.wardrobe,moved.wardrobe);
assert.deepEqual(afterTrade.loot,moved.loot);
assert.equal(adapter.transfer(transfer('stash',`item:${crust}`,1)).ok,true);
assert.equal(readBayouPurse(storage,frog).croaks,90);
assert.deepEqual(readBayouPurse(storage,frog).receipts,receipts);
assert.deepEqual(readBayouPurse(storage,frog).gear.equipped,legacy.gear.equipped);
active=false;
let checkpoint=records.get(bayouPurseKey(frog));
assert.deepEqual(adapter.transfer(transfer('stash',`loot:${reed.id}`,1,21)),{ok:false,reason:'changed'});
assert.equal(records.get(bayouPurseKey(frog)),checkpoint,'An inactive character or stale UI never saves.');
active=true;
quota=true;
assert.deepEqual(adapter.transfer(transfer('stash',`loot:${reed.id}`,1,21)),{ok:false,reason:'write'});
assert.equal(records.get(bayouPurseKey(frog)),checkpoint);
quota=false;

// Slot limit counts stack overflow for catalog and loose items, including at a
// wider bag capacity. Reject all-at-once before mutating any source objects.
const limited={...legacy,gear:{...legacy.gear,inventory:Array(19).fill(mud)},loot:[{...reed,amount:19}],wardrobe:{inventory:[mud,mud,crust],loot:[{...reed,amount:2}]}};
const options={slotsUsed,capacity:2};
const plan=(request,record=limited,cap=options)=>planWardrobeTransfer(record,request,cap);
assert.equal(plan(transfer('stash',`item:${mud}`,2)).reason,'space');
assert.equal(plan(transfer('stash',`item:${crust}`,1)).reason,'space');
assert.equal(plan(transfer('stash',`loot:${reed.id}`,2)).reason,'space');
assert.equal(plan(transfer('stash',`item:${mud}`,1,2)).ok,true);
assert.equal(plan(transfer('stash',`loot:${reed.id}`,1,2)).ok,true);
assert.equal(plan(transfer('stash',`item:${mud}`,1,2),limited,{...options,capacity:1}).ok,true,'Existing overrun may fill an open stack but may not add another slot.');
assert.equal(plan(transfer('stash',`loot:${reed.id}`,2),limited,{...options,capacity:3}).ok,true,'An upgrade permits the extra slot.');
assert.equal(limited.gear.inventory.length,19);
assert.deepEqual(limited.wardrobe,{inventory:[mud,mud,crust],loot:[{...reed,amount:2}]});

records.set(bayouPurseKey(other),JSON.stringify({schema:1,...legacy,wardrobe:{inventory:null,loot:[]}}));
checkpoint=records.get(bayouPurseKey(other));
assert.deepEqual(adapterFor(other).transfer(transfer('bag',`item:${crust}`,1,2)),{ok:false,reason:'unavailable'});
assert.equal(records.get(bayouPurseKey(other)),checkpoint,'Malformed storage is not emptied or replaced.');

const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
assert.match(app,/tent-wardrobe',\(\)=>\{if\(wardrobeAvailable/,'Use the physical tent furniture, not a replacement bag button.');
assert.match(app,/stored\?\.loot===undefined\?legacyCollectedLoot\(profile\):stored\.loot/,'Bag reads the transferred loot from the shared record.');
assert.match(app,/writeBayouPurse\(localStorage,profile\.id,next\)/,'Persist the transfer in one game save.');
console.log('PASS: tent wardrobe moves carried gear and loose loot atomically; preserves Croaks, equipped items, receipts, legacy saves, quest items and isolation; blocks stale, corrupt, full and failed writes.');
