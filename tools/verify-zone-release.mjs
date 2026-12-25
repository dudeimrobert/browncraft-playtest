import assert from 'node:assert/strict';
import * as T from 'three';
import {zoneArt,releaseZoneArt} from '../assets/zone-release.js';
import {buildAjolStall} from '../assets/ajol-stall.js';
const freed=new Set(),watch=(o,n)=>{o.addEventListener('dispose',()=>freed.add(n));return o;};
const tex=n=>watch(new T.Texture(),n),geo=n=>watch(new T.BoxGeometry(),n);
const mesh=(g,m)=>{const o=new T.Mesh(g,m);o.userData.modelAsset='x';return o;};
const shared=mesh(geo('shared geo'),new T.MeshStandardMaterial({map:tex('shared map')}));
const scene=new T.Scene(),zone=new T.Group(),sky=mesh(geo('sky geo'),new T.MeshBasicMaterial({map:tex('sky map')}));
zone.add(mesh(geo('site geo'),new T.MeshStandardMaterial({map:tex('site map'),normalMap:tex('site normal')})),
 mesh(shared.geometry,new T.MeshStandardMaterial({map:shared.material.map})),
 mesh(geo('water geo'),new T.ShaderMaterial({uniforms:{ink:{value:tex('uniform map')}}})));
scene.add(zone,sky);const before=zoneArt([scene]);scene.remove(zone);releaseZoneArt(before,[scene,shared]);
assert.deepEqual([...freed].sort(),['site geo','site map','site normal','uniform map','water geo']);
const stall=buildAjolStall(new T.Vector3(),{groundAt:()=>0}),size=new T.Box3().setFromObject(stall).getSize(new T.Vector3());
assert.ok(size.x<4.6&&size.y<3.3&&size.z<2.6);assert.ok(stall.children.length<=14);assert.ok(stall.userData.hubSolids.length>=3);
let light=0,tri=0;stall.traverse(o=>{if(o.isLight)light++;if(o.isMesh)tri+=o.geometry.attributes.position.count/3;});assert.equal(light,0);
console.log(`PASS: realm art is freed on exit and shared art is kept. Trader stall ${tri} triangles, no lights.`);
