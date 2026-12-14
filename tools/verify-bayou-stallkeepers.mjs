import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from 'three';

const source=new URL('../assets/models/bayou-stallkeepers.glb',import.meta.url);
const file=await readFile(source),realFetch=globalThis.fetch;
assert.ok(file.length<1.30*1024*1024,'All five costumes and one shared frog bundle remain mobile sized.');
// Use the real GLTFLoader. Node has no canvas; the fake bitmap validates PNG
// headers and dimensions without claiming browser-raster QA.
globalThis.self=globalThis;
globalThis.createImageBitmap=async blob=>{
 const bytes=Buffer.from(await blob.arrayBuffer());
 assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 return {width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20),close(){}};
};
let downloads=0,fail=false;
globalThis.fetch=(request,options)=>{
 if(request?.url===source.href || request===source.href){
  downloads++;
  return Promise.resolve(fail?new Response(null,{status:404}):new Response(file,{headers:{'Content-Length':String(file.length)}}));
 }
 return realFetch(request,options);
};
if(typeof ProgressEvent==='undefined'){
 globalThis.ProgressEvent=class extends Event{constructor(name,payload){super(name);Object.assign(this,payload);}};
}
const {addBayouKeeper}=await import('../assets/bayou-stallkeepers.js');
const {BAYOU_STALL_LAYOUT}=await import('../assets/bayou-market-scene.js');
const actors=new T.Group();
function fallback(parent){const o=new T.Group();o.name='Carved fallback';parent.add(o);return o;}
const keepers=BAYOU_STALL_LAYOUT.map(l=>addBayouKeeper(actors,l,fallback));
assert.equal(downloads,1,'One download reused by all five concurrent fittings.');
assert.ok((await Promise.all(keepers.map(k=>k.ready))).every(Boolean));
actors.updateMatrixWorld(true);
let bodyGeometry,triangles=0;
keepers.forEach((keeper,i)=>{
 const l=BAYOU_STALL_LAYOUT[i],r=keeper.group;
 const body=r.getObjectByName('KeeperBody'),costume=r.getObjectByName('Outfit_'+l.id);
 assert.ok(body?.isMesh&&costume&&body.material.map.image.width===512);
 if(bodyGeometry)assert.equal(bodyGeometry,body.geometry);
 else bodyGeometry=body.geometry;
 assert.equal(r.children[0].visible,false,'Frog replaces fallback once body and costume have loaded.');
 const box=new T.Box3().setFromObject(r.children[1]),center=box.getCenter(new T.Vector3());
 assert.ok(box.min.y>-.004&&box.min.y<.004&&box.max.y<2.22,'Grounding and stall canopy clearance.');
 assert.ok(Math.abs(center.x-l.x)<.92&&Math.abs(center.z-l.z)<1.28,'Within the stall space.');
 const initial=r.rotation.y; keeper.update(1.1+i);
 r.updateMatrixWorld(true);
 assert.ok(Math.abs(r.rotation.y-initial)<=.023);
 assert.ok(Math.abs(new T.Box3().setFromObject(body).min.y)<.004);
 r.children[1].traverse(o=>{
  if(!o.isMesh)return;
  assert.equal(o.userData.modelAsset,'bayou-stallkeepers');
  triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;
 });
});
assert.ok(triangles<38000,'NPC geometry budget includes separate role outfits and five bodies.');
fail=true;
const bad=await import('../assets/bayou-stallkeepers.js?checked-missing-bundle');
const missing=bad.addBayouKeeper(actors,BAYOU_STALL_LAYOUT[0],fallback);
assert.equal(await missing.ready,false);assert.equal(missing.group.children[0].visible,true);
console.log(`PASS: 5 native-derived frogs, matching UV-mapped outfits, grounding/fit, 1 reused GLB and graceful fallback (${triangles} rendered triangles; ${(file.length/1024/1024).toFixed(2)} MiB bundle).`);
