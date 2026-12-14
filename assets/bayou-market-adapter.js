import {listBayouMarket,planBayouPurchase} from './bayou-market.js';
import {ITEM_BY_ID} from './items.js';
export const BAYOU_TOUR_STALLS=[
  ['exchange','Dock Register'],['supplies','Towpath Provisions'],['salvage','Hook & Rivet'],['charms','The Reed Reliquary'],['ledger','Silt Ledger']
];
const description={
  tavern:'Bayou Jerky and Mudcake from the galley. Orders go in your bag; either berth is free to rest in.',
  supplies:'Supplies for the crossing. Restock the things you use every run.',
  salvage:'Mended and recovered gear. Equip it through your bag once you meet its level requirement.',
  charms:'A quieter counter with charms and unusual supplies for the road.',
  ledger:'A short list of named rare lots. Prices are posted, not bid. Each lot can be bought once per character this tide.',
};
const keepers={supplies:'Fennel · Provisions cook',salvage:'Clink · Salvager',charms:'Rue · Apothecary',ledger:'Sable · Lot clerk'};
const reasons={
  sold:'That lot has sold out for this tide.', sold_out:'That lot has sold out for this tide.', 'sold-out':'That lot has sold out for this tide.',
  funds:'Not enough Croaks.', croaks:'Not enough Croaks.', 'not-enough-croaks':'Not enough Croaks.', insufficient:'Not enough Croaks.',
  capacity:'Your bag is full.', bag:'Your bag is full.', 'bag-full':'Your bag is full.',
  level:'Your character level is too low.', fragments:'Earn more Guardian Fragments first.',
  stale:'A new tide arrived. Check the new cargo before buying.', expired:'A new tide arrived. Check the new cargo before buying.',
  invalid:'This listing is no longer available.',
};
export function bayouSnapshot(stall,session){
  const {croaks,context,demo,now=Date.now()}=session;
  if(stall==='exchange')return {
    title:'The Dock Register',subtitle:'Mirewick · Dock clerk',wallet:croaks,entries:[],context,
    description:'Nothing is owned; all is borrowed. This board keeps track of who is trading on the Gullet.',
    infoSections:[
      {title:'From the pier',text:'Find Provisions and Salvage first, then the Apothecary and the Silt Ledger deeper aboard.'},
      {title:'Below deck',text:'The stairs past the Silt Ledger lead to the Lantern Hold: a galley, a long table, and two free berths.'},
      {title:'The next tide',text:'The Ledger’s rare finds refresh every six hours. Refreshing the game or leaving the boat does not restock a sold lot.'},
      {title:'Back to A’jol',text:demo?'Walk back down the lantern pier to see the return Pootal. This tour stays in Stillwater.':'Walk back down the lantern pier. The Pootal on the bank returns you to A’jol.'},
    ],
  };
  const raw=listBayouMarket({stall,now,level:session.level,fragments:session.fragments,receipts:session.receipts,croaks,inventory:session.inventory,slotsUsed:session.slotsUsed,capacity:session.capacity});
  return {...raw,title:raw.label||BAYOU_TOUR_STALLS.find(x=>x[0]===stall)?.[1],subtitle:stall==='tavern'?'The Gullet · Below Deck':keepers[stall]||'The Gullet · Stillwater Basin',description:description[stall],wallet:croaks,context,nextRotationAt:raw.refreshAt,
    entries:raw.offers.map(o=>{
      const item=o.item??ITEM_BY_ID[o.id];const n=o.remaining;
      const stats=item.use?(item.display_stats||item.stat):(item.stat||'');
      const flavor=item.visual_guidance||item.flavor||'';
      const description=[flavor,(!item.use&&item.effects?.length)?'Listed passive effects are not active in this build.':''].filter(Boolean).join(' ');
      const lock= o.soldOut?'Sold for this tide':o.requiredLevel>session.level?`Level ${o.requiredLevel} required`:o.requiredFragments>session.fragments?`${o.requiredFragments} Guardian Fragment required`:o.price>croaks?'Not enough Croaks':o.disabledReason;
      return {...o,id:o.offerKey,name:item.name,stats,description,rarity:item.rarity??item.tier,level:o.requiredLevel,iconUrl:item.iconUrl,
        stock:n==null||n===Infinity?null:n,disabledReason:lock};
    })
  };
}
export function bayouTrade(stall,offerKey,read,quote,commit){
  if(stall==='exchange')return {ok:false,message:'The Dock Register does not sell goods.'};
  try{
    const session=read(),now=session.now??Date.now();
    const available=bayouSnapshot(stall,{...session,now}).entries.find(o=>o.offerKey===offerKey);
    if(!available)return {ok:false,message:'This lot changed with the tide. Review the current cargo.'};
    if(available.disabledReason)return {ok:false,message:available.disabledReason};
    const quoted=quote?.entries?.find(o=>o.offerKey===offerKey);
    if(quoted&&quoted.price!==available.price)return {ok:false,message:'The price changed. Review it before buying.'};
    const result=planBayouPurchase({...session,stall,offerKey,now});
    if(!result.ok)return {ok:false,message:result.message||reasons[result.reason]||'That purchase is not available. Nothing was spent.'};
    commit(result.next);
    return {ok:true,message:`${available.name} packed. Paid ${available.price} Croaks.`};
  }catch{return {ok:false,message:'The purse could not be saved. Close the register and try again.'};}
}
