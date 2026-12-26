import {fieldFlags} from './field-art-flags.js';
// A diverted head of water drives the interlocked lifting train.
// The native Missing Minute stops the feed before shaking the gate.
// No new persistent fields: an interrupted unfinished charge is safely
// restarted on return; a completed lift retains its original save bit.
export const sluiceDamEnabled=()=>fieldFlags().get('fieldSluiceDamV4')==='1';
const CYCLE=8,STOP=1.65,RESUME=3.55,PERIOD=CYCLE-(RESUME-STOP);
export const CHARGE_SECONDS=2.6, LIFT_SECONDS=.72;
function flowIntegral(time){
 const t=Math.max(0,Number.isFinite(time)?time:0),n=Math.floor(t/CYCLE),p=t-n*CYCLE;
 return n*PERIOD+Math.min(p,STOP)+Math.max(0,p-RESUME);
}
export const flowingSeconds=(from,to)=>Math.max(0,Math.min(Math.max(0,to-from),flowIntegral(to)-flowIntegral(from)));
const clamp=x=>Math.max(0,Math.min(1,x));
export function powerPresentation(s,clock,animation,poweredDelta=0){
 const enabled=sluiceDamEnabled();
 if(!enabled)return {...s,...animation};
 return {...s,...animation,damV4:true,powered:Boolean(s.valve&&animation.flowing),poweredDelta:s.valve?Math.max(0,poweredDelta):0,
  powerCharge:s.ready?1:s.valve&&clock.balance>=0?clamp(clock.balance/CHARGE_SECONDS):0,
  openingProgress:s.gate?(clock.opening>=0?clamp(clock.opening/LIFT_SECONDS):1):0};
}
// Geometry reaches the clear lane height at precisely the same progression
// that unlocks the walk mask. No interpolation lag after the interlock opens.
export const liftEase=p=>{const t=clamp(p);return t*t*(3-2*t);};
