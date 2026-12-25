import assert from 'node:assert/strict';
import * as THREE from 'three';
import fs from 'node:fs';
import {emptyProject,validateProject,captureLevel,serializeEntry,syncEntry,applyProject} from '../assets/level-project.js';
function fixture(extraActors=false){const w={zone:{id:'hearth'},zoneGroup:new THREE.Group(),enemies:[],interactables:[],tileAt:p=>({x:Math.floor((p.x+34)/2),y:Math.floor((p.z+34)/2)})};const prop=new THREE.Group();prop.name='Root mound';prop.position.set(4,0,8);prop.add(new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial({color:0x779955})));w.zoneGroup.add(prop);if(extraActors){const a=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial());w.zoneGroup.add(a);w.enemies.push({name:'Extra actor',obj:a});}const portal=new THREE.Mesh(new THREE.BoxGeometry(2,4,1),new THREE.MeshBasicMaterial());portal.position.set(0,0,-20);w.zoneGroup.add(portal);w.hearthPortal=portal;w.interactables.push({id:'portal',obj:portal,name:'Pootal'});const companion=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial());companion.position.set(2,0,-20);portal.userData.editorCompanions=[companion];w.zoneGroup.add(companion);const batch=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial(),2);batch.name='ajol-tree-0';batch.setMatrixAt(0,new THREE.Matrix4().makeTranslation(6,0,7));batch.setMatrixAt(1,new THREE.Matrix4().makeTranslation(10,0,11));w.zoneGroup.add(batch);captureLevel(w);return w;}
const w=fixture(),portal=w.levelEntries.find(e=>e.id==='landmark:portal'),tree=w.levelEntries.find(e=>e.id==='tree:0');assert.equal(w.levelEntries.filter(e=>e.id.startsWith('tree:')).length,2);portal.obj.position.x=5;syncEntry(w,portal);assert.equal(portal.companions[0].position.x,7,'landmark assembly follows anchor');tree.obj.position.x=12;tree.color='#884422';syncEntry(w,tree);const mat=new THREE.Matrix4();tree.batches[0].getMatrixAt(1,mat);assert.equal(mat.elements[12],10,'other instances remain unchanged');tree.batches[0].getMatrixAt(0,mat);assert.equal(mat.elements[12],12);
const p=emptyProject();p.realms.hearth={objects:w.levelEntries.map(serializeEntry),collision:[[4,5,true],[5,5,false]]};validateProject(p);const restored=fixture(true);await applyProject(restored,JSON.parse(JSON.stringify(p)));assert.equal(restored.hearthPortal.position.x,5,'stable IDs survive extra actor insertion');assert.equal(restored.levelCollision.get('4,5'),true);assert.equal(restored.levelCollision.get('5,5'),false);const restoredTree=restored.levelEntries.find(e=>e.id==='tree:0');assert.equal(restoredTree.obj.position.x,12);assert.equal(restoredTree.color,'#884422');
assert.throws(()=>validateProject({...p,baseVersion:'wrong'}));const invalid=structuredClone(p);invalid.realms.hearth.objects[0].position=[NaN,0,0];assert.throws(()=>validateProject(invalid));
for(const guardian of ['willowmourn','vuldross','cindergut'])for(const form of ['corrupted','true']){const name=`${guardian}-${form}`;const data=fs.readFileSync(new URL(`../assets/models/guardians/${name}.glb`,import.meta.url));assert.equal(data.readUInt32LE(8),data.length,`${name} must be a complete GLB`);}
console.log('PASS: stable map IDs, landmark assemblies, individual instanced tree transforms and tint, export/import, collision overrides, invalid input rejection, complete Guardian assets.');

const {withShippedRealmRefinements,loadProject}=await import('../assets/level-project.js');
const stock=JSON.parse(fs.readFileSync(new URL('../assets/level-layout.json',import.meta.url),'utf8'));
const shipped=withShippedRealmRefinements(stock);
assert.equal(shipped.assets,stock.assets,'Do not duplicate bundled model assets');
assert.equal(shipped.realms.fords,stock.realms.fords,'Untouched procedural realm remains intact');
assert.deepEqual(shipped.realms.hearth.collision,stock.realms.hearth.collision);
assert.equal(shipped.realms.hearth.objects.find(o=>o.id==='landmark:anvil').position[0],15);
assert.equal(shipped.realms.hearth.objects.find(o=>o.id==='landmark:anvil').rotation[1],-Math.PI/6);
assert.deepEqual(shipped.realms.hearth.objects.find(o=>o.id==='instance:ajol-reeds:3').position.map(Math.round),[-9,0,-14]);
assert.deepEqual(shipped.realms.hearth.objects.find(o=>o.id==='tree:24').position.map(Math.round),[-18,3,15]);
assert.deepEqual(shipped.realms.stillwater.collision,[[24,8,true],[24,9,true],[25,8,true],[25,9,true]]);
assert.equal(shipped.realms.stillwater.objects.length,1,'Do not overwrite the Gullet or that biome’s generated scenery');
const refined=fixture();
const bridge=new THREE.Group();bridge.name='A’jol plank bridge 1';
bridge.position.set(-18.60,.300,-18.80);bridge.add(new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial()));
refined.zoneGroup.add(bridge);captureLevel(refined);
await applyProject(refined,{realms:{hearth:{objects:shipped.realms.hearth.objects.filter(o=>o.name===bridge.name)}}});
assert.deepEqual(bridge.position.toArray(),[-18,0,-18],'Resolve the Workshop edit despite a rasterized ground-height difference');
const custom=emptyProject();custom.realms.stillwater={objects:[],collision:[[24,8,false]]};
const priorFetch=globalThis.fetch,priorLocation=globalThis.location,priorSession=globalThis.sessionStorage;
try{
  globalThis.fetch=async()=>({ok:true,json:async()=>stock});
  globalThis.location={search:''};
  assert.deepEqual((await loadProject()).realms.stillwater.collision,shipped.realms.stillwater.collision);
  globalThis.sessionStorage={getItem:()=>JSON.stringify(custom)};
  globalThis.location={search:'?levelPreview=1'};
  assert.deepEqual((await loadProject()).realms.stillwater.collision,[[24,8,false]],'User drafts are not overwritten by the shipped edit');
}finally{
 globalThis.fetch=priorFetch;globalThis.location=priorLocation;globalThis.sessionStorage=priorSession;
}
console.log('PASS: scoped Workshop edits, cross-raster placement, and preserved custom previews.');
