export const books = {
 pressure:{name:'First Words of the Bog',words:['Hold','In']},
 release:{name:'Pop-up Book',words:['Push','Out']},
 return:{name:'Come Back, Brown',words:['Pull','Back']}
};
export const recipes=[
 {name:'Hold In',words:['Hold','In'],schools:['pressure'],charge:1,ward:15,cooldown:3000,description:'Store 1 Pressure (up to 3) and absorb the next 15 damage.'},
 {name:'Push Out',words:['Push','Out'],schools:['release'],damage:32,spend:true,cooldown:1700,description:'Blast your target. Spend stored Pressure for extra damage and knockback.'},
 {name:'Pull Back',words:['Pull','Back'],schools:['return'],dodge:1150,cooldown:4000,description:'Blink back and slow nearby mobs by 40% for 2.8 s. Does not slow Guardians.'},
 {name:'Push In',words:['Push','In'],schools:['release','pressure'],damage:18,charge:1,cooldown:3300,description:'Fire a smaller shot and store 1 Pressure, but gain no ward.'},
 {name:'Pull Out',words:['Pull','Out'],schools:['return','release'],damage:12,interrupt:true,cooldown:4400,description:'Clip your target and interrupt a regular mob’s windup.'},
 {name:'Hold Back',words:['Hold','Back'],schools:['pressure','return'],snare:4000,cooldown:5500,description:'Snare a distant, chasing mob for 4 s. Does not stop a slam or affect Guardians.'}
];
const key=words=>[...words].sort().join(':');
const byWords=new Map(recipes.map(r=>[key(r.words),r]));
export const recipeFor=(a,b)=>byWords.get(key([a,b]));
export function spell(a,b,charge,talent){
 const r=recipeFor(a,b);
 if(!r)return null;
 const spent=r.spend?charge:0, trained=r.schools.length===1 && r.schools[0]===talent;
 return {...r,spent,
  damage:(r.damage||0)+spent*10+(trained&&talent==='release'?8:0),
  push:spent>0,
  charge:Math.min(3,charge-spent+(r.charge||0)),
  ward:(r.ward||0)+(trained&&talent==='pressure'?8:0),
  dodge:(r.dodge||0)+(trained&&talent==='return'?450:0)};
}
export function resolveSlam(ward,retreatUntil,now){
 if(now<retreatUntil)return {dodged:true,blocked:0,damage:0};
 const blocked=Math.min(19,ward);
 return {dodged:false,blocked,damage:19-blocked};
}
