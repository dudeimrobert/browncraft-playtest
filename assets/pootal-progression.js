export const REALMS = [
  {id:'hearth',name:"A’jol",icon:'portal',subtitle:'Where all life began'},
  {id:'fords',name:'Weeping Fjarts',icon:'willow',boss:'Mournwillow, the Weeping Warden',model:'guardianFords',hp:360,damage:[18,24],key:'Fragment of Return',subtitle:'The drowned woodland',dialogue:'Turn back. You are not yet ready to be returned.'},
  {id:'steppe',name:'Assfall Steppes',icon:'terraces',boss:'Vuldross the Burdened',model:'guardianSteppe',hp:520,damage:[22,30],key:'Fragment of Pressure',subtitle:'The steaming terraces',dialogue:'Leave now. The pressure beneath you has already begun to rise.'},
  {id:'stillwater',name:'Bayou Bazaar',icon:'bazaar',subtitle:'Stillwater Basin · Neutral sanctuary',neutral:true},
  {id:'ember',name:'Emberpood',icon:'mushroom',boss:'Cindergut, Keeper of the Last Flame',model:'guardianEmber',hp:700,damage:[26,35],key:'Fragment of Release',subtitle:'The burning fungal wilds',dialogue:'Too late. Turn back while there is still a world behind you.'}
];
export const realmInfo=id=>REALMS.find(r=>r.id===id);
export function normalizeProgress(data={}){
 const bossKills={},pootalKeys={};
 for(const r of REALMS.filter(r=>r.boss)){bossKills[r.id]=data.bossKills?.[r.id]===true;pootalKeys[r.id]=bossKills[r.id]&&data.pootalKeys?.[r.id]===true;}
 // Migrate the earlier single-boss save format without losing earned progress.
 if(!data.bossKills && data.bossDefeated){bossKills.fords=true;pootalKeys.fords=true;}
 return {bossKills,pootalKeys};
}
// 2.9.0: there is no fixed realm order any more. Every Guardian realm is reachable, but only by chance (see rollTraverse).
export function realmUnlocked(id,keys={}){return id==='stillwater'||['hearth','fords','steppe','ember'].includes(id);}
export function canTraverse(from,to,keys={}){
 return from!==to&&realmUnlocked(from,keys)&&realmUnlocked(to,keys)&&(from==='hearth'||to==='hearth'||to==='stillwater');
}
export function realmChoices(from,keys={}){return REALMS.map(r=>({...r,available:canTraverse(from,r.id,keys),reason:r.id===from?'You are here':!realmUnlocked(r.id,keys)?`Requires ${r.id==='steppe'?'Fragment of Return':'Fragment of Pressure'}`:from!=='hearth'&&r.id!=='hearth'&&!r.neutral?'Travel through A’jol':r.id==='hearth'?'Return waypoint ready':r.neutral?'Neutral sanctuary · Open passage':'Waypoint ready'}));}

// ── 2.9.0 · Traverse the Brown ──────────────────────────────────────────
// A traverse from A'jol lands somewhere random. Attunement items bend the odds; a Lodestone also picks the Guardian.
export const GUARDIAN_REALMS=['fords','steppe','ember'];
export const TRAVERSE={base:0.05,shard:0.10,lodestone:0.50,pity:10,pull:0.5,blend:0.4};
export const fragmentsHeld=keys=>GUARDIAN_REALMS.filter(id=>keys?.[id]).length;
/** Guardian chance for one traverse. attune: {kind:'shard'|'lodestone', realm} or null. */
export function guardianChance(attune=null,pity=0){
 if(pity>=TRAVERSE.pity)return 1;
 return Math.min(1,TRAVERSE.base+(attune?.kind==='lodestone'?TRAVERSE.lodestone:attune?.kind==='shard'?TRAVERSE.shard:0));
}
/** Roll where a traverse lands. Returns {realm, guardian, blend, chance, pity}. pity is the new counter to save. */
export function rollTraverse({attune=null,pity=0,rng=Math.random}={}){
 const chance=guardianChance(attune,pity);
 const guardian=pity>=TRAVERSE.pity||rng()<chance;
 const pick=()=>GUARDIAN_REALMS[Math.floor(rng()*GUARDIAN_REALMS.length)%GUARDIAN_REALMS.length];
 let realm;
 if(attune&&GUARDIAN_REALMS.includes(attune.realm)&&((guardian&&attune.kind==='lodestone')||rng()<TRAVERSE.pull))realm=attune.realm;
 else realm=pick();
 // Guardian domains stay pure. Wild landings often bleed a second realm's creatures and resin into the first.
 let blend=null;
 if(!guardian&&rng()<TRAVERSE.blend){const others=GUARDIAN_REALMS.filter(r=>r!==realm);blend=others[Math.floor(rng()*others.length)%others.length];}
 return {realm,guardian,blend,chance,pity:guardian?0:pity+1};
}
/** Cards for the Pootal dialog. The Brown card only appears in A'jol. */
export function pootalChoices(from){
 const card=(id,o)=>({id,icon:'portal',available:true,...o});
 const out=[];
 if(from==='hearth')out.push(card('brown',{name:'Traverse the Brown',icon:'portal',subtitle:'A random passage. Never the same twice.',reason:'Attune below to seek a Guardian'}));
 if(from!=='hearth')out.push(card('hearth',{name:"A’jol",icon:'portal',subtitle:'Where all life began',reason:'Return waypoint ready'}));
 if(from!=='stillwater')out.push(card('stillwater',{name:'Bayou Bazaar',icon:'bazaar',subtitle:'Stillwater Basin · Neutral sanctuary',reason:'Open passage'}));
 return out;
}
