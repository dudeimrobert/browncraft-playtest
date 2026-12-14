import assert from 'node:assert/strict';
import {bayouPurseKey,readBayouPurse,writeBayouPurse} from '../assets/bayou-purse.js';
import {bayouSnapshot,bayouTrade} from '../assets/bayou-market-adapter.js';
import {BAYOU_TIDE_MS} from '../assets/bayou-market.js';

const alice='frog:a/one',bea='frog:b';
const snapshots=new Map();
let lastWriteCount=0,fail=false;
const storage={
 getItem(key){return snapshots.has(key)?snapshots.get(key):null;},
 setItem(key,value){lastWriteCount++;if(fail)throw new Error('quota');snapshots.set(key,value);}
};
assert.notEqual(bayouPurseKey(alice),bayouPurseKey(bea));
assert.ok(bayouPurseKey(alice).endsWith('frog%3Aa%2Fone'));
assert.equal(readBayouPurse(storage,alice),null,'Legacy purse/gear remain available to the caller before migration.');
assert.equal(readBayouPurse(storage,''),null);
const legacyWalletKey='browncraft-croaks-v1-'+alice,legacyGearKey='browncraft-gear-v1:'+alice;
const gear={equipped:{head:'keepsake'},inventory:['old','old']};
snapshots.set(legacyWalletKey,'400');
snapshots.set(legacyGearKey,JSON.stringify(gear));
const txn={croaks:220,gear:{...gear,inventory:[...gear.inventory,'rare-lot']},receipts:{'tide:slot':'sold'}};
writeBayouPurse(storage,alice,txn);
assert.equal(lastWriteCount,1,'Coin debit, bag item and receipt are written in one storage operation.');
assert.deepEqual(readBayouPurse(storage,alice),{schema:1,...txn});
assert.equal(readBayouPurse(storage,bea),null);
assert.equal(snapshots.get(legacyWalletKey),'400');
assert.deepEqual(JSON.parse(snapshots.get(legacyGearKey)),gear);
const before=readBayouPurse(storage,alice);
fail=true;
assert.throws(()=>writeBayouPurse(storage,alice,{...txn,croaks:40,receipts:{another:'sold'}}),/quota/);
fail=false;
assert.deepEqual(readBayouPurse(storage,alice),before,'A failed storage write leaves all three values intact.');

lastWriteCount=0;
for(const invalid of [null,undefined,-1,0.1,Number.POSITIVE_INFINITY,Number.MAX_SAFE_INTEGER+1])assert.throws(()=>writeBayouPurse(storage,alice,{...txn,croaks:invalid}),/Invalid/);
assert.throws(()=>writeBayouPurse(storage,alice,{...txn,gear:{inventory:[]}}),/Invalid/);
assert.throws(()=>writeBayouPurse(storage,'',txn),/Invalid/);
assert.equal(lastWriteCount,0);
snapshots.set(bayouPurseKey(bea),JSON.stringify({schema:0,...txn}));
assert.throws(()=>readBayouPurse(storage,bea),/Invalid/);
snapshots.set(bayouPurseKey(bea),'{"bad JSON');
assert.throws(()=>readBayouPurse(storage,bea),SyntaxError);
assert.deepEqual(readBayouPurse(storage,alice),before);

writeBayouPurse(storage,bea,{croaks:0,gear:{inventory:[],equipped:{}}});
assert.deepEqual(readBayouPurse(storage,bea),{schema:1,croaks:0,gear:{inventory:[],equipped:{}},receipts:null});
assert.deepEqual(readBayouPurse(storage,alice),before);
// Exercise the actual UI adapter against the storage boundary. Simulate an
// existing character before V2 migration, not a pre-seeded combined purse.
const traveler='legacy-player',oldGear={equipped:{mainHand:'starter'},inventory:['legacy-item']};
const now=BAYOU_TIDE_MS*101;
let time=now;
const read=()=>{
  const record=readBayouPurse(storage,traveler);
  return {
    now:time,level:24,fragments:1,croaks:record?.croaks??1500,
    inventory:record?.gear.inventory??oldGear.inventory,receipts:record?.receipts,
    slotsUsed:ids=>new Set(ids).size,capacity:12
  };
};
const commit=next=>writeBayouPurse(storage,traveler,{croaks:next.croaks,
  gear:{...oldGear,inventory:next.inventory},receipts:next.receipts});
const quote=bayouSnapshot('ledger',read()),offer=quote.entries.find(o=>!o.disabledReason);
assert.ok(offer);
fail=true;
assert.equal(bayouTrade('ledger',offer.offerKey,read,quote,commit).ok,false);
assert.equal(readBayouPurse(storage,traveler),null);
fail=false;
assert.equal(bayouTrade('ledger',offer.offerKey,read,quote,commit).ok,true);
assert.equal(read().croaks,1500-offer.price);
assert.deepEqual(read().inventory,['legacy-item',offer.item.id]);
assert.deepEqual(readBayouPurse(storage,traveler).gear.equipped,oldGear.equipped);
assert.equal(bayouTrade('ledger',offer.offerKey,read,quote,commit).ok,false,'Same offer is sold after reopening.');
const recordAtPurchase=readBayouPurse(storage,traveler);
time=now+BAYOU_TIDE_MS;
assert.equal(bayouTrade('ledger',offer.offerKey,read,quote,commit).ok,false,'An old tide quote cannot buy a replaced listing.');
assert.deepEqual(readBayouPurse(storage,traveler),recordAtPurchase);

console.log('PASS: Bazaar Croaks, bag and receipt commit together; character isolation, legacy retention, failed-write recovery and invalid-data rejection.');
