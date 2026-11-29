import data from './item-data.js';
import worn from './item-data-281.js';
import traderGoods from './item-data-trader.js';
import attunement from './item-data-attune.js';
import { ITEM_ICON_IDS } from './item-icons.js?v=2.11.0';
// Item art from the handoff Icons folder, processed by tools/import_item_icons.py. Items without art keep their symbol.
export const itemIconUrl=id=>ITEM_ICON_IDS.has(id)?new URL(`./items/${id}.webp`,import.meta.url).href:null;
export const STAT_KEYS=['DEF','ATK','BRC','HP','STA','EVA','CRIT'];
export const SLOTS={head:'Head',chest:'Chest',legs:'Legs',hands:'Hands',feet:'Feet',shoulders:'Shoulders',back:'Back',neck:'Neck',ring_1:'Ring I',ring_2:'Ring II',belt:'Belt',mainHand:'Main Hand',offhand:'Offhand',accessory:'Legacy Accessory'};
const ICON={armor:'♜',weapon:'⚔',offhand:'⬟',accessory:'✦',consumable:'◒',material:'❖',junk:'◇',quest:'✧'};
const slotName=s=>s==='main_hand'?'mainHand':s==='off_hand'?'offhand':s;
export const CATALOG=[...data.items,...worn.items,...traderGoods.items,...attunement.items].map(row=>({...row,slot:slotName(row.equip_slot),icon:ICON[row.category]||'◇',iconUrl:itemIconUrl(row.id),stat:STAT_KEYS.filter(k=>row.stats[k]).map(k=>`${row.stats[k]>0?'+':''}${row.stats[k]} ${k}`).join(', ')||'No flat stat bonus'}));
export const ITEM_BY_ID=Object.fromEntries(CATALOG.map(i=>[i.id,i]));
export function occupiedSlots(item,slot=item?.slot){if(!item||!slot)return[];if(['two_hand','dual_wield'].includes(item.slot))return['mainHand','offhand'];return[slot];}
export function equip(data,itemId,registry,level=1,preferredSlot){
 const item=registry[itemId],index=data.inventory.indexOf(itemId);if(!item?.slot||index<0||level<(item.level_required||1))return false;
 let slot=item.slot;if(slot==='ring')slot=preferredSlot==='ring_2'?'ring_2':!data.equipped.ring_1?'ring_1':!data.equipped.ring_2?'ring_2':'ring_1';if(['two_hand','dual_wield'].includes(slot))slot='mainHand';if(!SLOTS[slot])return false;
 const incoming=occupiedSlots(item,slot);data.inventory.splice(index,1);
 for(const [oldSlot,id]of Object.entries(data.equipped)){if(occupiedSlots(registry[id],oldSlot).some(s=>incoming.includes(s))){data.inventory.push(id);delete data.equipped[oldSlot];}}
 data.equipped[slot]=itemId;return true;
}
export function unequip(data,itemId,slot){if(data.equipped[slot]!==itemId)return false;delete data.equipped[slot];data.inventory.push(itemId);return true;}
export function equipmentStats(data,registry){const stats=Object.fromEntries(STAT_KEYS.map(k=>[k,0]));for(const id of Object.values(data?.equipped||{}))for(const k of STAT_KEYS)stats[k]+=Number(registry[id]?.stats?.[k]||0);return stats;}
export function stackRows(ids,registry){const rows=[];for(const id of ids){const item=registry[id];if(!item){rows.push({id,count:1});continue;}const row=item.stackable&&rows.find(r=>r.id===id&&r.count<(item.max_stack||1));if(row)row.count++;else rows.push({id,count:1});}return rows;}
// 2.8.1 — lore tiers. Rarity measures how much the Brown has soaked into an object.
export const TIERS=['discarded','worn','kept','brownmarked','brownbound','brownforged','covenant'];
export const TIER_LABEL={discarded:'Discarded',worn:'Worn',kept:'Kept',brownmarked:'Brownmarked',brownbound:'Brownbound',brownforged:'Brownforged',covenant:'Covenant'};
const ACTIVE_SETS=new Set(['SET-THE-FORGOTTEN-FEAST','SET-THE-DISHBOUND-ORDER','SET-THE-SCRAPYARD-SOVEREIGN']);
export function tierOf(item){if(!item||item.rarity==='quest'||item.category==='quest'||item.buy_price||item.attune)return null;if(item.category==='junk')return'discarded';if(item.set_id&&ACTIVE_SETS.has(item.set_id)&&item.equip_slot)return'covenant';return{common:'worn',uncommon:'kept',rare:'brownmarked',epic:'brownbound',legendary:'brownforged'}[item.rarity]||'kept';}
for(const i of CATALOG)i.tier=tierOf(i);
// Tier odds per drop source, in percent: discarded, worn, kept, brownmarked, brownbound, brownforged, covenant.
// Trader pays by lore tier (Croaks), +5% per item level above 1. Trader goods sell back at a quarter of their price.
export const SELL_BY_TIER={discarded:3,worn:8,kept:20,brownmarked:60,brownbound:150,brownforged:400,covenant:250};
export function sellValue(item){if(!item)return 0;if(item.buy_price)return Math.max(1,Math.floor(item.buy_price/4));const base=SELL_BY_TIER[item.tier];if(!base)return 0;return Math.round(base*(1+Math.max(0,(item.level_required||1)-1)*.05));}
export const TIER_ODDS={
 trash:   [70,25,5,0,0,0,0],
 common:  [40,42,15,2.7,.3,0,0],
 elite:   [15,40,30,12,2.7,.3,0],
 chest:   [10,35,35,16,3.5,.5,0],
 guardian:[0,0,0,75,20,4.8,.2]
};
const sourceFromPools=(pools,elite)=>pools?.includes('trash_pile')?'trash':pools?.includes('chest')?'chest':elite||pools?.includes('elite_enemy')?'elite':'common';
// Final weights for one roll. Fragments held move 2 points each from Worn into Kept and Brownmarked.
// Luck tilts toward Brownmarked and up; Brownforged can at most double. Covenant odds are never tilted.
export function tierWeights({source='common',fragments=0,luck=0}={}){
 const w=[...(TIER_ODDS[source]||TIER_ODDS.common)];const shift=Math.min(w[1],2*Math.max(0,fragments|0));w[1]-=shift;w[2]+=shift/2;w[3]+=shift/2;
 const k=Math.max(0,Number(luck)||0);if(k){w[0]/=1+k*.5;w[1]/=1+k*.25;w[3]*=1+k*.6;w[4]*=1+k*.9;w[5]*=Math.min(2,1+k);}
 return Object.fromEntries(TIERS.map((t,i)=>[t,w[i]]));
}
// realm: the zone id; items with a realm only drop there. force: 'covenant' or 'brownforged' (pity).
// floor: lowest tier allowed (Guardians never drop below Brownmarked).
export function rollLoot({level=1,elite=false,rng=Math.random,pools:poolOverride=null,luck=0,source=null,realm=null,fragments=0,force=null,floor=null}={}){
 const pools=Array.isArray(poolOverride)&&poolOverride.length?poolOverride:elite?['elite_enemy','enemy','common_enemy']:['common_enemy','enemy'];
 const src=source||sourceFromPools(poolOverride,elite);
 // Guardians pay out at least one Brownmarked item, so their roll reaches level-4 gear even for a new character.
 const reach=src==='guardian'?Math.max(level,4):level;
 const eligible=CATALOG.filter(i=>i.tier&&i.level_required<=reach&&(!i.realm||i.realm===realm));
 const inTier=t=>{const all=eligible.filter(i=>i.tier===t);const pooled=all.filter(i=>i.loot_pools.some(p=>pools.includes(p)));return pooled.length?pooled:all;};
 const floorIx=floor?TIERS.indexOf(floor):0;
 let tier=force;
 // Roll over the real odds, empty tiers included, so an empty tier never inflates the others.
 if(!tier){const w=tierWeights({source:src,fragments,luck});const live=TIERS.filter((t,i)=>i>=floorIx&&w[t]>0);const total=live.reduce((a,t)=>a+w[t],0);if(!total)return null;let r=rng()*total;tier=live.at(-1);for(const t of live){r-=w[t];if(r<0){tier=t;break;}}}
 let choices=inTier(tier);
 // Nothing at that tier for this level or realm: step down (not below the floor), then up. Covenant is only ever rolled or forced, never stepped into.
 const cov=TIERS.indexOf('covenant');
 for(let i=Math.min(TIERS.indexOf(tier),cov)-1;!choices.length&&i>=floorIx;i--)choices=inTier(TIERS[i]);
 for(let i=TIERS.indexOf(tier)+1;!choices.length&&i<cov;i++)choices=inTier(TIERS[i]);
 return choices.length?choices[Math.min(choices.length-1,Math.floor(rng()*choices.length))]:null;
}
export const formatStats=stats=>STAT_KEYS.filter(k=>stats[k]).map(k=>`${k} ${stats[k]>0?'+':''}${stats[k]}`).join(' · ')||'No flat bonuses';
export function itemDescription(item){return `${item.tier?TIER_LABEL[item.tier]+' · ':''}${item.stat||''}${item.level_required?' · Level '+item.level_required:''}${item.effects?.length?' · Planned effects (inactive): '+item.effects.join('; '):''}`;}
