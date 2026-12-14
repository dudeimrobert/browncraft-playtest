// The Bazaar's first purchase migrates the existing purse and gear into a
// single character record. One replacement writes the item, Croaks and receipt
// together, so quota/write failures cannot charge without handing over the lot.
export const bayouPurseKey=id=>'browncraft-purse-gear-v2:'+encodeURIComponent(id);
export function readBayouPurse(storage,id){
  if(!id)return null;
  const raw=storage.getItem(bayouPurseKey(id));
  if(raw===null)return null;
  const v=JSON.parse(raw);
  if(v?.schema!==1||!Number.isSafeInteger(v.croaks)||v.croaks<0||!Array.isArray(v.gear?.inventory)||!v.gear.equipped)throw Error('Invalid purse record');
  return v;
}
export function writeBayouPurse(storage,id,{croaks,gear,receipts=null}){
  if(!id||!Number.isSafeInteger(croaks)||croaks<0||!Array.isArray(gear?.inventory)||!gear.equipped)throw Error('Invalid market transaction');
  storage.setItem(bayouPurseKey(id),JSON.stringify({schema:1,croaks,gear,receipts}));
}
