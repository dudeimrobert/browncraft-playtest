import assert from 'node:assert/strict';
import {ITEM_BY_ID,sellValue,stackRows} from '../assets/items.js';
import {BAYOU_TIDE_MS,listBayouMarket,planBayouPurchase} from '../assets/bayou-market.js';

const now=Date.UTC(2026,11,13,14,0,0);
const stalls=['supplies','salvage','charms','ledger'];
const stackableProxy=new Proxy(ITEM_BY_ID,{get:(defs,id)=>defs[id]?{...defs[id],stackable:true,max_stack:20}:undefined});
const shop={now,level:10,fragments:1,croaks:1200,inventory:[],slotsUsed:ids=>stackRows(ids,stackableProxy).length,capacity:12,receipts:null};
const at=(n,extra={})=>({...shop,now:now+n*BAYOU_TIDE_MS,...extra});
const shown=(stall,n=0,extra={})=>listBayouMarket({stall,...at(n,extra)});

const ledger=shown('ledger');
assert.equal(ledger.label,'The Silt Ledger');
assert.ok(ledger.refreshAt>now&&ledger.refreshAt-now<BAYOU_TIDE_MS);
assert.deepEqual(shown('ledger'),shown('undertow'));
assert.equal(shown('exchange').offers.length,0);
assert.equal(shown('toString').offers.length,0);
assert.deepEqual(shown('ledger',0,{now:ledger.refreshAt-1}).offers,ledger.offers);
assert.notDeepEqual(shown('ledger',0,{now:ledger.refreshAt}).offers,ledger.offers);

const coverage=new Map();
for(const stall of stalls){
 for(let n=0;n<96;n++){
   const a=shown(stall,n),b=shown(stall,n+1);
   const expectedOfferCount={supplies:5,salvage:4,charms:3,ledger:4};
   assert.equal(a.offers.length,expectedOfferCount[stall]);
   assert.ok(a.refreshAt!==b.refreshAt);
   assert.equal(new Set(a.offers.map(x=>x.id)).size,a.offers.length);
   assert.notDeepEqual(a.offers.map(x=>x.id).sort(),b.offers.map(x=>x.id).sort());
   for(const offer of a.offers){
     assert.equal(ITEM_BY_ID[offer.id],offer.item);
     assert.ok(offer.item.realm==null);
     assert.notEqual(offer.item.category,'quest');
     assert.ok(!offer.item.attune);
     assert.ok(offer.price>=sellValue(offer.item)*2);
     if(stall==='ledger')assert.ok(['brownmarked','brownbound'].includes(offer.item.tier));
     if(stall==='supplies')assert.equal(offer.price,offer.item.buy_price);
     (coverage.get(stall)??coverage.set(stall,new Set()).get(stall)).add(offer.id);
   }
 }
}
assert.ok(coverage.get('ledger').size>=25);
for(let n=0;n<8;n++){
 const a=shown('ledger',n), entry=a.offers[0],sealed=a.offers.at(-1);
 assert.equal(entry.item.tier,'brownmarked');assert.equal(entry.requiredLevel,4);
 assert.ok(entry.price>=145&&entry.price<=170);assert.equal(entry.requiredFragments,0);
 assert.equal(sealed.item.tier,'brownbound');assert.equal(sealed.requiredLevel,10);
 assert.ok(sealed.price>=480&&sealed.price<=550);assert.equal(sealed.requiredFragments,1);
}
const entry=ledger.offers[0],sealed=ledger.offers.at(-1);
const buy=(offer=entry,extra={})=>planBayouPurchase({...shop,stall:'ledger',offerKey:offer.offerKey,...extra});
assert.equal(buy(entry,{level:1}).reason,'level');
assert.equal(buy(sealed,{fragments:0}).reason,'fragments');
assert.equal(buy(entry,{croaks:entry.price-1}).reason,'croaks');
assert.equal(buy(entry,{inventory:['another'],capacity:1}).reason,'bag-full');
assert.equal(buy(entry,{inventory:[3]}).reason,'invalid');
assert.equal(buy(entry,{slotsUsed:()=>NaN}).reason,'invalid');
assert.equal(buy(entry,{slotsUsed:()=>{throw Error('unavailable')}}).reason,'invalid');
assert.equal(buy({...entry,offerKey:entry.id}).reason,'listing');
assert.equal(buy(entry,{now:ledger.refreshAt}).reason,'listing');
assert.equal(buy(entry,{stall:'salvage'}).reason,'listing');

const paid=buy(entry,{croaks:entry.price});
assert.equal(paid.ok,true);
assert.deepEqual(paid.next.inventory,[entry.id]);assert.deepEqual(shop.inventory,[]);
assert.equal(paid.next.croaks,0);
assert.deepEqual(paid.next.receipts,{rotation:ledger.rotation,bought:[entry.offerKey]});
assert.equal(buy(entry,paid.next).reason,'sold-out');
let stillHere=shown('ledger',0,{...paid.next,now:now-7*BAYOU_TIDE_MS});
assert.equal(stillHere.rotation,ledger.rotation,'rollback does not expose old tides');
assert.equal(stillHere.offers[0].remaining,0);
const newTide=shown('ledger',1,paid.next);
assert.notEqual(newTide.rotation,ledger.rotation);
assert.ok(newTide.offers.every(x=>x.remaining===1));
assert.ok(shown('ledger').offers.every(x=>x.remaining===1),'other character unaffected');

const repeat=shown('supplies').offers.find(o=>o.remaining===null);
const buyRepeat=extra=>planBayouPurchase({...shop,...extra,stall:'supplies',offerKey:repeat.offerKey});
const a=buyRepeat({capacity:1});
assert.equal(a.ok,true);
assert.deepEqual(a.next.receipts.bought,[]);
const b=buyRepeat({...a.next,now:now+BAYOU_TIDE_MS,capacity:1});
assert.equal(b.ok,true,'staple remains purchasable and stacks in the same slot across a tide');
assert.deepEqual(b.next.inventory,[repeat.id,repeat.id]);
assert.equal(buyRepeat({inventory:Array(20).fill(repeat.id),capacity:1}).reason,'bag-full');
console.log('PASS: four Bayou stalls, 96 deterministic tides, fair early stock, rollover & rollback, gated sealed lot, sold/reload, stack capacity, and equipment checkout plan.');
