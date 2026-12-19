// No gear-score scaling: equipment stays meaningful. Fragments pace the three trials.
export const GUARDIAN_BASE = Object.freeze({hp: 540, dmg: Object.freeze([24,30])});
export const guardianPhase = (hp, max) => hp <= max*.35 ? 3 : hp <= max*.7 ? 2 : 1;
export const guardianStats = fragments => {
  const f = Math.max(0, Math.min(3, Number(fragments)||0));
  return {hp: Math.round(GUARDIAN_BASE.hp*(1+.45*f)), damage: GUARDIAN_BASE.dmg.map(n=>Math.round(n*(1+.24*f)))};
};
export const GUARDIAN_PATTERNS = Object.freeze({
  fords: Object.freeze({sweep:'Bough Sweep', cast:'Weeping Fall', hint:'Leave the circles', shape:'scatter', radius:1.62, windup:2.3, slow:1.5, color:0xffb35d}),
  steppe: Object.freeze({sweep:'Stonebreaker Sweep', cast:'Riven Causeway', hint:'Step sideways out of the line', shape:'line', radius:1.75, windup:1.7, slow:0, color:0xf0c995}),
  ember: Object.freeze({sweep:'Cinder Sweep', cast:'Furnace Heart', hint:'Retreat beyond the inner ring', shape:'heart', radius:4.45, windup:1.8, slow:0, color:0xff7942})
});
export function guardianStrikePattern(index, phase){
  if(index < 2) return 'sweep';
  if(phase===1) return index%3===0?'cast':'sweep';
  if(phase===2) return index%2===0?'cast':'sweep';
  return index%3===2?'sweep':'cast';
}
export function guardianPatternPoints(shape, origin, player, phase) {
  const dx=player.x-origin.x,dz=player.z-origin.z,len=Math.hypot(dx,dz)||1;
  const x=dx/len||0,z=dz/len||(dx?0:1);
  const at=(forward,side=0)=>({x:origin.x+x*forward-z*side,z:origin.z+z*forward+x*side});
  if(shape==='heart') return [at(0)];
  if(shape==='line') return Array.from({length:phase===3?5:4},(_,i)=>at((i+1)*2.55));
  const center={x:player.x,z:player.z};
  const count=phase===3?6:4;
  return [center,...Array.from({length:count},(_,i)=>at(4.7+Math.cos(i*2*Math.PI/count)*4,Math.sin(i*2*Math.PI/count)*4))];
}
export function insideGuardianZones(point,zones) {
  return zones.some(z=>Math.hypot(point.x-z.point.x,point.z-z.point.z)<=z.radius);
}
export function enemyChallenge(depth, elite, kind) {
  if(elite) return kind==='pocket'?{hp:2.5,damage:1.55}:{hp:2.08,damage:1.38};
  const deep=Math.max(0,(depth-.55)/.45);
  return {hp:1+.12*deep,damage:1+.15*deep};
}
