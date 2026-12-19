// Local to this safe realm. Preserve player-relative orbit and scroll zoom
// after the arrival; no timed cutscene or forced camera during exploration.
const desktop={eye:[-23.50,12.90,17.30],target:[-7.30,1.30,6.50]};
const portrait={eye:[-25.70,12.90,17.25],target:[-8.70,1.30,6.85]};
export const previousSluiceShot={eye:[-21.5,13.8,25.5],target:[-10.6,1.3,9.9]};
export function sluiceArrivalShot(width,height){
  const n=Math.max(0,Math.min(1,((width/Math.max(1,height))-.80)/.47));
  const edge=[-.37*(1-n),0,-.60*(1-n)]; // keep the west-bank turn inside the portrait frame
  const mix=(a,b)=>a.map((x,i)=>x+n*(b[i]-x)+edge[i]);
  return {eye:mix(portrait.eye,desktop.eye),target:mix(portrait.target,desktop.target)};
}
export function advanceSluiceArrival(track,player,dt,paused){
  if(!track)return {next:null,hold:false};
  if(paused||(!track.age&&Math.hypot(player.x-track.x,player.z-track.z)<.18))return {next:track,hold:true};
  const next={...track,age:track.age+dt};
  return {next:next.age>=1.12?null:next,hold:false,blend:1-Math.exp(-3.8*dt)};
}
