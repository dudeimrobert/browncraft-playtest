import assert from 'node:assert/strict';
globalThis.location={search:'?fieldSiltworks=1'};
const {deckX,deckY,gaugeCanOccupy:ok,gaugeGround:y,gaugeStep:step,GAUGE_SPOTS:spots,gaugeArrival:arrival}=await import('../../assets/burden-gauge.js');
let state={},checks=0;
function path(...points){
 for(let i=1;i<points.length;i++){
 let [x,z]=points[i-1],[u,v]=points[i];
 for(let k=0;k<=120;k++){
 const X=x+(u-x)*k/120,Z=z+(v-z)*k/120;
 assert(ok(X,Z,state),'blocked '+X+' '+Z);checks++
 }
 }
}
assert(!step(state,'wheel').changed);
path([-17,13],[-16,2],[-13,1],[-4,1],[-4,-1],[.6,-1],...Array.from({length:35},(_,i)=>[deckX(-1.6-i*9.4/34),-1.6-i*9.4/34]),[.6,-11.8],[2.8,-11.8],[2.8,-14],[5,-14],[10,-14],[14,-13]);
path([.6,-11.8],[3.75,-11.8],[3.75,-8.48],[5.95,-8.48]);
for(let i=0;i<=100;i++){const z=-1.6-9.4*i/100;assert(Math.abs(y(deckX(z),z)-deckY(z))<1e-6);if(i>5&&i<95){assert(!ok(deckX(z)-1,z,{}));assert(!ok(deckX(z)+1,z,{}))}}
path([.6,-11.8],[.6,-12.86],[-2.39,-12.86],[-2.39,-12.52],[-4.42,-12.52],[-4.42,-13.86]);
assert(!ok(-4.55,-14.5,state));assert(!ok(-6.66,-13.1,state));
assert(!ok(14,0,state));
for(let action of Object.keys(spots)){
 const q=step(state,action);assert(q.changed);state=q.state;
 assert(ok(...arrival(state),state));assert(!step(state,action).changed)
}
path([14,-13],[14,8],[-17,8],[-17,9]);console.log(checks,'route checks passed. Ground, side clearance, order, saved arrivals, latch and return passed.');
globalThis.location.search='';const old=await import('../../assets/burden-gauge.js?legacy');assert(old.gaugeCanOccupy(3,-7,{}));assert(!old.gaugeCanOccupy(5.9,-8.5,{}));console.log('Legacy surface checks passed.')
