import assert from 'node:assert/strict';
import * as T from 'three';
import {buildBayouMarketScene} from '../assets/bayou-market-scene.js';
import {bayouClearStep,bayouDeckHeight} from '../assets/bayou-boardwalk.js';
import {buildGulletStairwell,GULLET_HATCH,makeGulletDryWaterGeometry} from '../assets/bayou-stairwell.js';

const center=new T.Vector3(15,1.05,-3);
const market=buildBayouMarketScene(center);
const {x0,x1,z0,z1}=GULLET_HATCH;
const ray=new T.Raycaster();
const DOWN=new T.Vector3(0,-1,0);
const upAt=(x,y,z)=>new T.Vector3(center.x+x,center.y+y,center.z+z);
market.group.updateMatrixWorld(true);
const samples=(margin=.12)=>Array.from({length:151},(_,i)=>[
  x0+margin+((i*73)%151)/150*(x1-x0-2*margin),
  z0+margin+((i*113)%151)/150*(z1-z0-2*margin)
]);
// Test the actual merged deck and hull meshes without any stairwell inserted.
// No hull strake, railing, deck repair, or underside may intrude in the well.
for(const [x,z] of samples(.096)){
 ray.set(upAt(x,.125,z),DOWN);ray.near=0;ray.far=2.68;
 assert.deepEqual(ray.intersectObject(market.group,true).map(o=>o.point.toArray()),[],
   `Structural intrusion into stairwell at ${x.toFixed(3)},${z.toFixed(3)}`);
}
const angleClearance=[];
for(const [x,z] of samples(.05)){
 const steps=[new T.Vector3(.08,-1,0),new T.Vector3(-.23,-1,.09),new T.Vector3(.09,-1,-.23)];
 // Cast from varying hillside viewpoints toward the dry-volume midheight.
 for (const v of steps) {
  const lift=1.47;
  const from=upAt(x-v.x*lift,0,z-v.z*lift);
  const to=upAt(x,-lift,z);
  v.normalize();ray.set(from,v);ray.near=.015;ray.far=from.distanceTo(to);
  angleClearance.push(!ray.intersectObject(market.group,true).some(hit=>{
   const p=hit.point.clone().sub(center);
   return p.x>x0+.001&&p.x<x1-.001&&p.z>z0+.001&&p.z<z1-.001;
  }));
 }
}
assert(angleClearance.every(Boolean),'No hull crosses the internal hatch at oblique camera angles');

const water=new T.Mesh(makeGulletDryWaterGeometry(68,68,center.x,center.z),new T.MeshBasicMaterial({side:T.DoubleSide}));
water.position.y=-.42;water.updateMatrixWorld(true);
const waterHit=(x,z)=>{
 ray.set(upAt(x,4,z),DOWN);ray.near=0;ray.far=10;
 return ray.intersectObject(water).length;
};
for(const [x,z] of samples(.002))assert.equal(waterHit(x,z),0,'No water at any sampled point inside the opening');
const midX=(x0+x1)/2,midZ=(z0+z1)/2;
for(const [x,z] of [[x0-.14,midZ],[x1+.14,midZ],[midX,z0-.14],[midX,z1+.14],[-30,-15],[0,15]]){
 assert(waterHit(x,z)>0,'Exterior water plane stays intact');
}

const anchor=buildGulletStairwell(market.group,market.colliders);
market.group.updateMatrixWorld(true);
const prompt=anchor.getWorldPosition(new T.Vector3()),fresh={x:-60,z:-60};
assert.equal(bayouDeckHeight((prompt.x+33)/2,(prompt.z+33)/2),center.y);
assert(bayouClearStep(market,fresh,prompt.x,prompt.z),'The stair trigger stands on the clear upper landing');
for(const [x,z] of samples())assert(!bayouClearStep(market,fresh,center.x+x,center.z+z),'Lip collider covers the entire cutout');
for(const [x,z] of samples()){
 ray.set(upAt(x,.08,z),DOWN);ray.near=0;ray.far=2.6;
 const hit=ray.intersectObject(anchor.parent,true)[0];
 assert(hit,'Visible stair or landing closes the floor beneath every point in the opening');
 assert(hit.point.y>center.y-2.5,'Liner bottom caps the well');
}
const front=new T.Vector3(-60,1,-60);
for(let x=6;x<13.27;x+=.13){
 assert(bayouClearStep(market,front,center.x+x,center.z+.55),'The runner stays an unobstructed route beside the new well');
}
console.log('PASS: dry stairwell structure at overhead and oblique angles, waterline hole sealed on all sides, solid lower lining, clear approach and runner.');
