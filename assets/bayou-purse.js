// The first Bazaar purchase or wardrobe transfer migrates the old values into
// one character record. A single replacement persists both sides of each move.
export const bayouPurseKey=id=>'browncraft-purse-gear-v2:'+encodeURIComponent(id);
export function readBayouPurse(storage,id){
  if(!id)return null;
  const raw=storage.getItem(bayouPurseKey(id));
  if(raw===null)return null;
  const v=JSON.parse(raw);
  if(v?.schema!==1||!Number.isSafeInteger(v.croaks)||v.croaks<0||!Array.isArray(v.gear?.inventory)||!v.gear.equipped)throw Error('Invalid purse record');
  return v;
}
export function writeBayouPurse(storage,id,{croaks,gear,receipts=null,loot,wardrobe}){
  if(!id||!Number.isSafeInteger(croaks)||croaks<0||!Array.isArray(gear?.inventory)||!gear.equipped)throw Error('Invalid market transaction');
  // Older market/purse writers only send the fields they know. They must not
  // erase carried loot or the wardrobe just because a character trades again.
  if(loot===undefined||wardrobe===undefined){
    let current;try{current=readBayouPurse(storage,id);}catch{}
    loot??=current?.loot;wardrobe??=current?.wardrobe;
  }
  storage.setItem(bayouPurseKey(id),JSON.stringify({schema:1,croaks,gear,receipts,loot,wardrobe}));
}
