import assert from 'node:assert/strict';
import * as T from 'three';
import {sluiceArrivalShot,advanceSluiceArrival,previousSluiceShot} from '../assets/drowned-sluice-camera.js';
import {buildDrownedSluiceScene} from '../assets/drowned-sluice-scene.js';
import {readFileSync} from 'node:fs';
const points={
 frog:[-15,.45,12],path:[-15,.07,5.52],rail:[-9,.95,2],
 gate:[-2.69,3.57,2.54],hutRoof:[12,3.39,-4.5],hutLantern:[9.59,1.95,-.8]
};
const ndc=(shot,w,h,[x,y,z])=>{
 const c=new T.PerspectiveCamera(50,w/h,.5,400);c.position.set(...shot.eye);
 c.lookAt(new T.Vector3(...shot.target));c.updateMatrixWorld(true);
 return new T.Vector3(x,y,z).project(c);
};
for(const [w,h] of [[1440,900],[960,620],[768,800],[390,744],[360,780]]){
 const frame=sluiceArrivalShot(w,h);
 const radius=new T.Vector3(...frame.eye).distanceTo(new T.Vector3(...frame.target));
 assert.ok(radius<24,'within existing orbit limit');
 for(const [name,p] of Object.entries(points)){
   const q=ndc(frame,w,h,p);
   assert.ok(Math.abs(q.x)<.98&&Math.abs(q.y)<.94,name+' visible at '+w+'×'+h+' '+q.toArray());
 }
}
assert.ok(ndc(previousSluiceShot,390,744,points.hutLantern).x>1,'baseline clipped keeper lantern in portrait');
const track={x:-15,z:12,age:0};
assert.equal(advanceSluiceArrival(track,{x:-15,z:12},.05,false).hold,true);
assert.equal(advanceSluiceArrival(track,{x:-14,z:12},.05,true).hold,true);
let cur=advanceSluiceArrival(track,{x:-14.75,z:12},.05,false);
assert.ok(cur.blend>0&&cur.blend<.23);
for(let i=0;i<24;i++)cur=advanceSluiceArrival(cur.next,{x:-14.75,z:12},.05,false);
assert.equal(cur.next,null);
const scene=buildDrownedSluiceScene(),shutter=scene.group.getObjectByName('Counterweighted moving spillway gate');
const foam=scene.group.getObjectByName('Main-channel surface marks'),glint=scene.group.getObjectByName('Moving bypass reflection');
assert.ok(shutter&&foam&&glint);
scene.update(0,{flowing:false});assert.ok(!glint.visible&&shutter.position.y===0);
scene.update(0,{gate:true,latch:true,valve:true,flowing:false});
assert.ok(glint.visible&&Math.abs(shutter.position.y-2.04)<.001);
const a=Array.from(foam.instanceMatrix.array),b=Array.from(glint.instanceMatrix.array);
scene.update(.13,{gate:true,latch:true,valve:true,flowing:false});
assert.deepEqual(Array.from(foam.instanceMatrix.array),a);
assert.notDeepEqual(Array.from(glint.instanceMatrix.array),b);
const css=readFileSync(new URL('../assets/drowned-sluice-hud.css',import.meta.url),'utf8');
assert.ok(css.includes('min-height:44px')&&css.includes('prefers-reduced-motion'));
assert.ok(!/move-pad.*opacity/.test(css));
console.log('PASS: previous portrait clipping corrected at five viewports; smooth handoff and independent visible bypass current; quiet HUD touch target.');
