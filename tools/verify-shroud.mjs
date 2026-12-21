import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createSwampFrogRig} from '../assets/swamp-frog-rig.js';
globalThis.self=globalThis;globalThis.ProgressEvent=class{constructor(t,i){Object.assign(this,i)}};
const loader=new GLTFLoader(),cache=new Map();
async function preload(file,url=new URL('../assets/models/'+file,import.meta.url)){
 const bytes=fs.readFileSync(url),size=bytes.readUInt32LE(12),j=JSON.parse(bytes.subarray(20,20+size)),binary=bytes.subarray(28+size);delete j.images;delete j.textures;delete j.samplers;j.materials=[{}];for(const m of j.meshes)for(const p of m.primitives)p.material=0;j.buffers[0].uri='data:application/octet-stream;base64,'+binary.toString('base64');cache.set(file,await loader.parseAsync(JSON.stringify(j),''));
}
// Exercise the Tree and explicit legacy fallback before making the fitted asset available.
for(const file of ['tree-frog.glb','swamp-frog.glb','shroud-raccoon-tree.glb','shroud-raccoon-toad.glb'])await preload(file);
const legacyProbe=new Error('Intentional fitted-body outage for legacy fallback test');
const warn=console.warn;let expectedFallbacks=0;
console.warn=(message,error,...rest)=>{
 if(error===legacyProbe){expectedFallbacks++;return;}
 warn(message,error,...rest);
};
GLTFLoader.prototype.loadAsync=async url=>{
 const file=url.split('/').at(-1);
 if(file==='swamp-toad-fit.glb'&&!cache.has(file))throw legacyProbe;
 assert(cache.has(file),file);return cache.get(file);
};
for(const species of ['tree','toad']){
 const rig=await createSwampFrogRig({species}),other=await createSwampFrogRig({species});const gear={equipped:{back:'BC-ARM-0041'}};assert.equal(rig.userData.modelSource,species==='tree'?'tree-frog.glb':'swamp-frog.glb');
 await rig.userData.syncGear(gear);await other.userData.syncGear(gear);const sh=rig.userData.shroud,mesh=sh.mesh;assert(mesh.visible);assert.equal(mesh.userData.itemId,'BC-ARM-0041');assert.notEqual(sh.cloth[0].bone,other.userData.shroud.cloth[0].bone);assert.equal(sh.skeleton.bones.find(b=>b.name==='head'),rig.userData.bones.head);
 const weights=mesh.geometry.attributes.skinWeight;for(let i=0;i<weights.count;i++){let sum=0;for(let k=0;k<4;k++)sum+=weights.getComponent(i,k);assert(Math.abs(sum-1)<1e-5)}
 const snapshots=[];const v=new THREE.Vector3();
 for(const name of ['Idle_Sword','Walk','Run_Anime','Sword_Attack_RM','Spell_Simple_Idle','Death_D'])for(const t of [0,.25,.5,.75]){
  rig.userData.poseNative(name,t);rig.updateMatrixWorld(true);let min=Infinity,max=-Infinity,minIndex=0;
  for(let i=0;i<mesh.geometry.attributes.position.count;i++){mesh.getVertexPosition(i,v);assert(v.toArray().every(Number.isFinite));assert(v.length()<6,`${species} ${name} unstable vertex`);v.applyMatrix4(mesh.matrixWorld);if(v.y<min){min=v.y;minIndex=i;}max=Math.max(max,v.y)}
  if(min<-.03&&!/Death/.test(name))console.log('LOW',species,name,t,minIndex,min,Array.from({length:4},(_,k)=>[mesh.skeleton.bones[mesh.geometry.attributes.skinIndex.getComponent(minIndex,k)].name,mesh.geometry.attributes.skinWeight.getComponent(minIndex,k)]));if(!/Death/.test(name))assert(min>-.03,`${species} ${name} hem below ground ${min}`);
  if(['Idle_Sword','Walk','Sword_Attack_RM'].includes(name)&&t===.25){const sample=m=>{const verts=[];for(let i=0;i<m.geometry.attributes.position.count;i+=3){m.getVertexPosition(i,v);v.applyMatrix4(m.matrixWorld);verts.push(v.toArray())}return verts};snapshots.push({name,body:sample(rig.userData.meshyMesh),armor:sample(mesh)});}
 }
 rig.userData.syncGear({equipped:{}});assert(!mesh.visible);rig.userData.syncGear(gear);assert(mesh.visible);rig.userData.syncGear({equipped:{back:'BC-ARM-0042'}});assert(!mesh.visible);
 const race=await createSwampFrogRig({species});const ready=race.userData.syncGear(gear);race.userData.syncGear({equipped:{}});await ready;assert(!race.userData.shroud.mesh.visible);
 fs.writeFileSync(new URL('../../'+species+'-armor-snapshots.json',import.meta.url),JSON.stringify(snapshots));
 console.log('PASS',species,': normalized weights, actual animations, planted hem, independent cloth, shared body bones, equip/unequip, other back item and async race');
}


console.warn=warn;assert.equal(expectedFallbacks,3);

// The game prefers the fitted body, which mounts this item through the catalog,
// not the legacy cloth-bone implementation tested above.
const manifestURL=new URL('../assets/equipment-staged/manifest.json',import.meta.url);
const manifest=JSON.parse(fs.readFileSync(manifestURL,'utf8'));
const id='BC-ARM-0041', data=manifest.items[id];
assert.equal(data.parts.length,2);
await preload('swamp-toad-fit.glb');
for(const part of data.parts){const url=new URL(part.asset,manifestURL);await preload(url.pathname.split('/').at(-1),url);}
const fetchAsset=globalThis.fetch;
globalThis.fetch=(url,...args)=>String(url)===manifestURL.href?Promise.resolve(new Response(JSON.stringify(manifest))):fetchAsset(url,...args);
try{
  const rig=await createSwampFrogRig({species:'toad'}),other=await createSwampFrogRig({species:'toad'});
  assert.equal(rig.userData.modelSource,'swamp-toad-fit.glb');
  assert.equal(other.userData.modelSource,'swamp-toad-fit.glb');
  const mounted=root=>{const parts=[];root.traverse(o=>{if(o.userData.catalogId===id)parts.push(o);});return parts;};
  const gear={equipped:{back:id}}, empty={equipped:{}}, equipment=rig.userData.catalogEquipment;
  rig.userData.syncGear(gear);other.userData.syncGear(gear);
  await Promise.all([equipment.settled(),other.userData.catalogEquipment.settled()]);
  assert.equal(equipment.status('back'),'ready');
  const parts=mounted(rig);
  assert.equal(parts.length,2);
  data.parts.forEach(part=>assert.equal(parts.find(p=>p.name===part.socketNode)?.parent,rig.userData.bones[part.bone]));
  const cape=parts.find(p=>p.name==='New_Raccoon_Cape');assert(cape);
  const morphs=[];cape.traverse(o=>{if(o.isMesh&&o.morphTargetInfluences?.length)morphs.push(o);});
  assert(morphs.length);
  const otherParts=mounted(other);assert.equal(otherParts.length,2);assert(otherParts.every(p=>!parts.includes(p)));
  const v=new THREE.Vector3();
  for(const clip of ['Idle_Sword','Walk','Run_Anime','Sword_Attack_RM','Spell_Simple_Idle','Death_D']){
    const resolved=[clip,clip==='Sword_Attack_RM'?'Sword_Attack':clip].find(n=>rig.userData.animationNames.includes(n)||rig.userData.animationNames.includes('Tree_'+n));
    assert(resolved,'Missing native clip '+clip);
    const samples=new Set();
    for(const t of [0,.25,.5,.75]){
      rig.userData.poseNative(clip,t);rig.updateMatrixWorld(true);
      assert.equal(rig.userData.activeClip.replace(/^Tree_/,''),resolved);
      assert.equal(mounted(rig).length,2);
      const current=[];
      for(const mesh of morphs){
        assert(mesh.visible&&!mesh.frustumCulled);
        assert(mesh.morphTargetInfluences.every(Number.isFinite));
        current.push(...mesh.morphTargetInfluences);
        for(let j=0;j<mesh.geometry.attributes.position.count;j+=9){
          mesh.getVertexPosition(j,v).applyMatrix4(mesh.matrixWorld);
          assert(v.toArray().every(Number.isFinite)&&v.length()<6,'Unstable cape in '+clip);
        }
      }
      samples.add(JSON.stringify(current));
    }
    if(clip==='Walk')assert(samples.size>1,'Fitted cape should deform over the walk cycle.');
  }
  rig.userData.syncGear(empty);assert.equal(mounted(rig).length,0);assert.equal(mounted(other).length,2);
  rig.userData.syncGear(gear);const pending=equipment.settled();rig.userData.syncGear(empty);await pending;
  assert.equal(mounted(rig).length,0);
  console.log('PASS fitted toad : actual catalog hood and cape, correct sockets, native clips, morph sway, swing visibility, finite vertices, equip isolation and cancellation');
}finally{globalThis.fetch=fetchAsset;}
