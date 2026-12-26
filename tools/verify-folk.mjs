// The Frog Trainer and Ol' Mudd (J-039). Real GLBs, real three.js, no canvas.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
globalThis.ProgressEvent=class{constructor(t,p){Object.assign(this,p);}};
const parser=new GLTFLoader();let fail=false,asked=[];
GLTFLoader.prototype.loadAsync=async function(url){
 asked.push(url);if(fail)throw new Error('offline');
 const data=await fs.readFile(new URL(url.split('?')[0])),n=data.readUInt32LE(12),doc=JSON.parse(data.subarray(20,20+n));
 doc.materials=[];delete doc.extensionsRequired;for(const m of doc.meshes)for(const p of m.primitives)delete p.material;
 doc.buffers[0].uri='data:application/octet-stream;base64,'+data.subarray(28+n).toString('base64');
 return parser.parseAsync(JSON.stringify(doc),'');
};
const {FolkActor,FOLK,folkMethods,speechTime}=await import('../assets/folk-actors.js');
const far={x:400,z:0},run=(a,s,o)=>{for(let i=0;i<s*20;i++)a.update(.05,o);};

const t=new FolkActor('trainer');assert.equal(t.solid(),null,'nothing blocks the player before he is visible');
assert(await t.ready);assert(t.solid());
for(const c of ['idle','talk','point','nod','teach'])assert(t.actions[c],'trainer clip '+c);
assert.equal(t.clip,'idle');t.update(.05,{player:far,line:'Radio: You awake?'});assert.equal(t.clip,'idle','only his own lines move his mouth');
const line='Trainer: When you come back, see if the well’s still doing that.';
t.update(.05,{player:far,line});assert.equal(t.clip,'talk');run(t,speechTime(line)+.3,{player:far,line});assert.equal(t.clip,'idle');
const by={x:2,z:2};t.lull=99;t.update(.05,{player:by,line});assert.equal(t.clip,'nod');run(t,4,{player:by,line});assert.equal(t.clip,'idle','one greeting per visit to him');
assert(Math.abs(t.object.rotation.y-t.home)<=.601);
t.lull=0;run(t,1,{player:by,line});assert.notEqual(t.clip,'teach','no sword lesson with someone beside him');
t.lull=0;t.update(.05,{player:far,line});assert.equal(t.clip,'teach');run(t,5,{player:far,line});assert.equal(t.clip,'idle');
let freed=0;t.object.traverse(o=>o.geometry?.addEventListener('dispose',()=>freed++));t.dispose();t.dispose();assert(freed>=3&&!t.live&&t.solid()===null);t.update(.05,{});

const m=new FolkActor('mudd');assert(await m.ready);for(const c of ['idle','talk','offer','play','sit_idle','sit_talk'])assert(m.actions[c],'mudd clip '+c);
const at=d=>({player:{x:0,z:d}});assert.equal(m.clip,'play');run(m,1,at(3));assert.equal(m.clip,'sit_idle','he stops playing to listen');run(m,1,at(3.6));assert.equal(m.clip,'sit_idle');run(m,1,at(6));assert.equal(m.clip,'play');m.dispose();

// Leaving before the download ends, and a failed download, both leave an empty walkable space.
const gone=new FolkActor('mudd'),parent=new T.Group();parent.add(gone.object);gone.dispose();assert.equal(await gone.ready,false);assert.equal(parent.children.length,0);
fail=true;const warn=console.warn;console.warn=()=>{};const none=new FolkActor('trainer');assert.equal(await none.ready,false);assert.equal(none.solid(),null);none.update(.05,{});none.dispose();console.warn=warn;fail=false;

// Placement. Clear of the well's apron, its plain south space and both roads.
const a=FOLK.trainer.at,d=Math.hypot(a.x,a.z);assert(d>4.4+.6&&d<6.5);assert(a.z<Math.abs(a.x),'not in front of the south space');
const {BAYOU_DECK,BAYOU_STALL_LAYOUT}=await import('../assets/bayou-market-scene.js'),b=FOLK.mudd.at;
assert(b.x>BAYOU_DECK.minX&&b.x<BAYOU_DECK.maxX&&b.z>BAYOU_DECK.minZ&&b.z<BAYOU_DECK.maxZ);
for(const s of BAYOU_STALL_LAYOUT){const z=s.z+s.side*(s.id==='salvage'?2.8:2.83);assert(Math.hypot(b.x-s.x,b.z-z)>s.radius,'he never stands in the way of '+s.id);}
const w={state:{log:''},editorMode:true,...folkMethods};assert.equal(w.addFolk('trainer',new T.Group(),{x:0,z:0},0),null,'the Realm Workshop is left alone');
const world=await fs.readFile(new URL('../assets/world3d.js',import.meta.url),'utf8');assert.equal(world.match(/this\.releaseFolk\(\)/g).length,2);assert.equal(world.match(/this\.updateFolk\(dt\)/g).length,1);
const src=await fs.readFile(new URL('../assets/folk-actors.js',import.meta.url),'utf8');assert(!/addInteract|\.say\(/.test(src),'no new prompts or player text without Rob');
console.log('PASS: Frog Trainer and Ol’ Mudd, clips, story lines, distance rules, placement, early exit, failed download, release');
