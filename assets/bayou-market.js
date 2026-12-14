// Stillwater sells existing Browncraft items. The Silt Ledger is a rotating
// first-come fixed-price list in a solo save, never a simulated live auction.
import {ITEM_BY_ID, sellValue} from './items.js';

export const BAYOU_TIDE_MS=6*60*60*1000;
export const BAYOU_STALLS=Object.freeze({
  tavern:Object.freeze({label:'The Keel & Kettle',description:'Sit down awhile or pack something for the road.'}),
  supplies:Object.freeze({label:'Towpath Provisions',description:'Pack food and practical remedies before you cross again.'}),
  salvage:Object.freeze({label:'Hook & Rivet',description:'Reclaimed tools, armor and offhands with plenty of road left in them.'}),
  charms:Object.freeze({label:'The Reed Reliquary',description:'Small, wearable curios rescued from the water.'}),
  ledger:Object.freeze({label:'The Silt Ledger',description:'Fixed-price rare salvage. One of each lot per traveler, until the next tide.'})
});
const ALIASES=Object.freeze({provisions:'supplies',apothecary:'charms',undertow:'ledger'});
const normalizeStall=stall=>Object.hasOwn(BAYOU_STALLS,stall)?stall:Object.hasOwn(ALIASES,stall)?ALIASES[stall]:null;
const ownNumber=(x,fallback=0)=>Number.isSafeInteger(x)&&x>=0?x:fallback;
const clockRotation=now=>Math.floor(ownNumber(now)/BAYOU_TIDE_MS);
const MAX_RECEIPTS=24;

const SUPPLIES=['BC-TRD-0001','BC-TRD-0002','BC-TRD-0003','BC-TRD-0004'];
const TONICS=['BC-TRD-0005','BC-TRD-0006'];
const SALVAGE_WEAR=['BC-ARM-0004','BC-ARM-0006','BC-ARM-0010','BC-ARM-0016','BC-ARM-0019','BC-ARM-0023','BC-ARM-0030','BC-ARM-0037','BC-ARM-0039','BC-ARM-0064'];
const SALVAGE_TOOLS=['BC-WPN-0070','BC-WPN-0071','BC-WPN-0073','BC-WPN-0077','BC-WPN-0078','BC-WPN-0080','BC-WPN-0082','BC-WPN-0084'];
const SALVAGE_GUARDS=['BC-OFF-0088','BC-OFF-0092','BC-OFF-0093','BC-WRN-0015'];
const CHARMS=['BC-ACC-0052','BC-ACC-0054','BC-ACC-0060','BC-WRN-0010','BC-WRN-0011'];
const LEDGER_WEAR=['BC-ARM-0011','BC-ARM-0013','BC-ARM-0022','BC-ARM-0026','BC-ARM-0029','BC-ARM-0042','BC-ARM-0046','BC-ARM-0065','BC-ARM-0066'];
const LEDGER_STEEL=['BC-WPN-0074','BC-WPN-0079','BC-OFF-0087','BC-OFF-0091','BC-OFF-0094'];
const LEDGER_CHARMS=['BC-ACC-0048','BC-ACC-0049','BC-ACC-0050','BC-ACC-0053','BC-ACC-0057'];
const LEDGER_PREMIUM=['BC-ARM-0007','BC-ARM-0012','BC-ARM-0034','BC-ARM-0062','BC-WPN-0081','BC-WPN-0083','BC-OFF-0086','BC-OFF-0089','BC-OFF-0090','BC-ACC-0051','BC-ACC-0055'];

function hash(s) {
  let h=2166136261;
  for(const ch of String(s))h=Math.imul(h^ch.charCodeAt(0),16777619);
  h=Math.imul(h^(h>>>16),0x7feb352d);
  h=Math.imul(h^(h>>>15),0x846ca68b);
  return (h^(h>>>16))>>>0;
}
// Seeded deck drawn in consecutive groups. Each card visits before the
// deck repeats, and the set always changes at a tide boundary. Decks do not
// depend on level, character, visiting order or page reloads.
function draw(pool,salt,rotation,count=1){
  if(!pool.length||count<1||count>pool.length) return [];
  const deck=[...pool].sort((a,b)=>hash(salt+'|'+a)-hash(salt+'|'+b)||a.localeCompare(b));
  const offset=(rotation*count)%deck.length;
  return Array.from({length:count},(_,i)=>deck[(offset+i)%deck.length]);
}
const offerKey=(stall,rotation,id)=>`${stall}:${rotation??'fixed'}:${id}`;
export const BAYOU_PURCHASE_REASON=Object.freeze({
  invalid:'The market could not read your bag or purse.',
  listing:'That listing has changed. Check the current stock.',
  'sold-out':'Already bought this tide.',
  level:'Your character level is too low.',
  fragments:'Needs a Guardian Fragment. It is not spent.',
  croaks:'Not enough Croaks.',
  'bag-full':'Your bag is full.'
});

function currentReceipts(raw,now){
  const maxRotation=Math.floor(Number.MAX_SAFE_INTEGER/BAYOU_TIDE_MS)-1;
  const prior=typeof raw?.rotation==='number'&&raw.rotation<=maxRotation?ownNumber(raw.rotation):0;
  const tide=Math.min(clockRotation(now),maxRotation);
  const rotation=Math.max(prior,tide);
  const prefix=new RegExp(`^(supplies|salvage|charms|ledger):${rotation}:BC-[A-Z]{3}-\\d{4}$`);
  const bought=prior===rotation&&Array.isArray(raw?.bought)?[...new Set(raw.bought.filter(k=>typeof k==='string'&&prefix.test(k)))].slice(0,MAX_RECEIPTS):[];
  return {rotation,bought};
}
function addRow(stall,receipt,id,{price,repeatable=false,requiredFragments=0}={}){
  const item=ITEM_BY_ID[id];
  if(!item)return null;
  const key=offerKey(stall,repeatable?null:receipt.rotation,id);
  const soldOut=!repeatable&&receipt.bought.includes(key);
  const cost=Math.max(price??0,sellValue(item)*2,item.buy_price??0);
  return {id,item,offerKey:key,price:cost,soldOut,remaining:repeatable?null:soldOut?0:1,requiredLevel:item.level_required||1,requiredFragments};
}
function rows(stall,receipt){
  const {rotation:r}=receipt, result=[];
  const price=(id,base,spread)=>base+5*(hash(`${r}:${id}`)%spread);
  const push=(id,opts)=>result.push(addRow(stall,receipt,id,opts));
  if(stall==='tavern')SUPPLIES.slice(2).forEach(id=>push(id,{repeatable:true}));
  if(stall==='supplies'){
    SUPPLIES.forEach(id=>push(id,{repeatable:true}));
    draw(TONICS,'supply tonic',r).forEach(id=>push(id));
  }
  if(stall==='salvage') {
    draw(SALVAGE_WEAR,'dock leathers',r,2).forEach(id=>push(id,{price:price(id,48,5)}));
    draw(SALVAGE_TOOLS,'dock tools',r).forEach(id=>push(id,{price:price(id,56,5)}));
    draw(SALVAGE_GUARDS,'offhand rack',r).forEach(id=>push(id,{price:price(id,47,5)}));
  }
  if(stall==='charms')draw(CHARMS,'reed curios',r,3).forEach(id=>push(id,{price:price(id,39,5)}));
  if(stall==='ledger'){
    draw(LEDGER_WEAR,'ledger cloth',r).forEach(id=>push(id,{price:price(id,145,6)}));
    draw(LEDGER_STEEL,'ledger steel',r).forEach(id=>push(id,{price:price(id,160,7)}));
    draw(LEDGER_CHARMS,'ledger pearls',r).forEach(id=>push(id,{price:price(id,155,7)}));
    draw(LEDGER_PREMIUM,'ledger sealed',r).forEach(id=>push(id,{price:price(id,480,15),requiredFragments:1}));
  }
  return result.filter(Boolean);
}
function blockReason(row,{level,fragments,croaks,inventory,slotsUsed,capacity}={}){
  if(row.soldOut)return 'sold-out';
  if(ownNumber(level,1)<row.requiredLevel)return 'level';
  if(ownNumber(fragments)<row.requiredFragments)return 'fragments';
  if(Number.isSafeInteger(croaks)&&croaks<row.price)return 'croaks';
  if(Array.isArray(inventory)&&typeof slotsUsed==='function'&&Number.isSafeInteger(capacity)){
    try{
      const used=slotsUsed([...inventory,row.id]);
      if(!Number.isSafeInteger(used)||used<0)return 'invalid';
      if(used>capacity)return 'bag-full';
    }catch{return 'invalid';}
  }
  return null;
}
function disabledText(row,reason){
  if(reason==='level')return `Requires level ${row.requiredLevel}.`;
  if(reason==='fragments')return 'Requires 1 Guardian Fragment. It won’t be spent.';
  return reason?BAYOU_PURCHASE_REASON[reason]:'';
}
export function listBayouMarket({stall:which,now=Date.now(),level=1,fragments=0,receipts=null,croaks,inventory,slotsUsed,capacity}={}){
  const stall=normalizeStall(which), receipt=currentReceipts(receipts,now);
  const label=stall?BAYOU_STALLS[stall].label:'Stillwater Exchange';
  const description=stall?BAYOU_STALLS[stall].description:'Check the dock register for market directions.';
  const offers=(stall?rows(stall,receipt):[]).map(row=>{
    const reason=blockReason(row,{level,fragments,croaks,inventory,slotsUsed,capacity});
    return {...row,reason,disabledReason:disabledText(row,reason)};
  });
  return {stall,label,description,rotation:receipt.rotation,refreshAt:stall==='tavern'?null:(receipt.rotation+1)*BAYOU_TIDE_MS,offers};
}
// This is a pure plan, not a write. Pass fresh authoritative state immediately
// before the app commits wallet, gear and receipts together. The fragment is a
// gate only: it never appears in the planned mutation.
export function planBayouPurchase({stall:which,offerKey:key,now=Date.now(),level=1,fragments=0,receipts=null,croaks,inventory,slotsUsed,capacity}={}){
  const stall=normalizeStall(which), receipt=currentReceipts(receipts,now);
  if(!Number.isSafeInteger(croaks)||croaks<0||!Array.isArray(inventory)||!inventory.every(i=>typeof i==='string')||!Number.isSafeInteger(capacity)||capacity<0||typeof slotsUsed!=='function'){
    return {ok:false,reason:'invalid',message:BAYOU_PURCHASE_REASON.invalid};
  }
  const row=stall&&rows(stall,receipt).find(l=>l.offerKey===key);
  if(!row)return {ok:false,reason:'listing',message:BAYOU_PURCHASE_REASON.listing};
  const reason=blockReason(row,{level,fragments,croaks,inventory,slotsUsed,capacity});
  if(reason)return {ok:false,reason,offer:row,message:disabledText(row,reason)};
  if(row.remaining!==null&&receipt.bought.length>=MAX_RECEIPTS)return {ok:false,reason:'invalid',message:BAYOU_PURCHASE_REASON.invalid};
  const next={croaks:croaks-row.price,inventory:[...inventory,row.id],receipts:{rotation:receipt.rotation,bought:row.remaining===null?receipt.bought:[...receipt.bought,row.offerKey]}};
  return {ok:true,offer:row,next,message:`Bought ${row.item.name} for ${row.price} Croaks.`};
}
