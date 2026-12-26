// The Frog Trainer in A'jol and Ol' Mudd on the Gullet (J-039). Looks approved by Rob on 2026-12-25.
// They add no prompts and no player text. The Trainer acts out lines the story already gives him.
// Add ?folk=0 to the address to leave both out.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

export const FOLK=Object.freeze({
 // at is measured from the Brownwell. He stands by the fork on its rim, clear of the plain south space and the roads.
 trainer:Object.freeze({file:'frog-trainer.glb',at:Object.freeze({x:4.75,z:2.55}),yaw:.30,scale:1.12,solid:.6,glow:.34,once:['nod','point','teach']}),
 // at is measured from the centre of the Gullet deck, on the aft side between Provisions and the Reliquary.
 mudd:Object.freeze({file:'ol-mudd.glb',extra:'mudd-crate.glb',at:Object.freeze({x:-.25,z:-3.25}),yaw:0,scale:1.2,solid:.66,glow:.27,once:['offer']})
});
export const folkEnabled=()=>!['0','off','false'].includes(new URLSearchParams(globalThis.location?.search||'').get('folk'));
const calm=()=>!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
const base=new URL('./models/folk/',import.meta.url).href;
const isSeat=n=>n==='play'||n.startsWith('sit');
export const speechTime=line=>Math.min(8,Math.max(2.4,line.length*.055));

export class FolkActor{
 // Each visit loads its own copy and frees it on the way out, so nothing stays on the graphics card.
 constructor(id,{shadows=true,loader=new GLTFLoader()}={}){
  this.id=id;this.info=FOLK[id];this.object=new T.Group();this.object.name=id==='trainer'?'Frog Trainer':'Ol’ Mudd';
  this.object.scale.setScalar(this.info.scale);this.home=this.info.yaw;this.object.rotation.y=this.home;
  this.live=false;this.dead=false;this.clip=null;this.actions={};this.speaking=0;this.heard=null;this.met=false;this.near=false;this.lull=14;
  this.ready=this.load(loader,shadows).catch(error=>{if(!this.dead)console.warn(this.object.name+' could not load, the space stays empty.',error);return false;});
 }
 async load(loader,shadows){
  const files=[this.info.file,this.info.extra].filter(Boolean),got=await Promise.allSettled(files.map(f=>loader.loadAsync(base+f+'?v=1')));
  const scenes=got.filter(r=>r.status==='fulfilled').map(r=>r.value.scene),bad=got.find(r=>r.status==='rejected');
  if(this.dead||bad){scenes.forEach(freeArt);if(bad)throw bad.reason;return false;}
  const model=got[0].value;this.art=scenes;
  for(const s of scenes){this.object.add(s);s.traverse(o=>{if(!o.isMesh)return;
   o.receiveShadow=true;o.castShadow=shadows;o.userData.modelAsset='folk-'+this.id;
   // A little of their own colour lifts them out of the night light, at no cost. The scenes have no
   // reflections, so full metal would turn black.
   for(const m of [].concat(o.material)){if(m.userData.folk)continue;m.userData.folk=true;m.emissive.set(0xffe2c4);m.emissiveMap=m.map;m.emissiveIntensity=this.info.glow;m.metalness=.35;}
   // The skeleton moves the mesh, so culling needs a sphere that covers every pose, sword included.
   if(o.isSkinnedMesh)o.boundingSphere=new T.Sphere(new T.Vector3(0,1.1,0),3);});}
  if(scenes[1])scenes[1].position.z=-.075;
  const disc=new T.CircleGeometry(.72,24),tint=new Float32Array(disc.attributes.position.count*4);tint[3]=.5;disc.setAttribute('color',new T.BufferAttribute(tint,4));
  const shade=new T.Mesh(disc,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}));
  shade.name='Contact shade';shade.rotation.x=-Math.PI/2;shade.position.y=.022;this.object.add(shade);this.shade=shade;
  this.mixer=new T.AnimationMixer(model.scene);
  for(const c of model.animations){const a=this.actions[c.name]=this.mixer.clipAction(c);if(this.info.once.includes(c.name)){a.setLoop(T.LoopOnce);a.clampWhenFinished=true;}}
  this.done=()=>this.play(this.rest());this.mixer.addEventListener('finished',this.done);
  this.live=true;this.play(this.rest());this.mixer.update(0);return true;
 }
 rest(){return this.id==='trainer'?(this.speaking>0?'talk':'idle'):(this.near?'sit_idle':'play');}
 play(name,fade=.35){
  const next=this.actions[name],last=this.actions[this.clip];if(!next||name===this.clip)return false;
  next.reset().setEffectiveWeight(1).play();
  if(last){if(isSeat(name)!==isSeat(this.clip))last.stop();else next.crossFadeFrom(last,fade);}
  this.clip=name;return true;
 }
 // Stops the player walking through them. Null until the model is really there.
 solid(){return this.live?{x:this.object.position.x,z:this.object.position.z,r:this.info.solid}:null;}
 update(dt,{player,camera,line}={}){
  if(!this.live||this.dead)return;
  const p=this.object.position,away=player?Math.hypot(player.x-p.x,player.z-p.z):Infinity,busy=this.info.once.includes(this.clip);
  if(this.id==='trainer'){
   if(line!==this.heard){this.heard=line;this.speaking=line?.startsWith('Trainer:')?speechTime(line):0;if(this.speaking||this.clip==='talk')this.play(this.rest());}
   else if(this.speaking>0){this.speaking-=dt;if(this.speaking<=0&&this.clip==='talk')this.play('idle');}
   if(away>9)this.met=false;
   else if(away<4.2&&!this.met&&this.speaking<=0&&!busy){this.met=true;this.play('nod');}
   // Now and then he runs through the lesson cut, only while nobody is close to the blade.
   if(this.clip==='idle'&&away>5.5&&!calm()){this.lull-=dt;if(this.lull<=0){this.lull=24;this.play('teach');}}
   // A small turn toward whoever is near. The sword stays planted, so he never spins on the spot.
   let turn=0;if(away<8&&!busy){const want=Math.atan2(player.x-p.x,player.z-p.z)-this.home;turn=Math.max(-.6,Math.min(.6,Math.atan2(Math.sin(want),Math.cos(want))));}
   this.object.rotation.y+=(this.home+turn-this.object.rotation.y)*(1-Math.exp(-dt*1.6));
  }else{
   const near=away<(this.near?4.0:3.1);
   if(near!==this.near){this.near=near;this.play(this.rest(),.5);}
  }
  // Far away or out of view the pose holds, which costs nothing.
  if(camera&&camera.position.distanceTo(p)>46)return;
  this.mixer.update(dt);
 }
 dispose(){
  if(this.dead)return;this.dead=true;this.live=false;this.object.removeFromParent();
  if(this.mixer){this.mixer.removeEventListener('finished',this.done);this.mixer.stopAllAction();for(const s of this.art)this.mixer.uncacheRoot(s);}
  this.art?.forEach(freeArt);if(this.shade){this.shade.geometry.dispose();this.shade.material.dispose();}
 }
}
function freeArt(root){
 const seen=new Set(),free=v=>{if(v&&!seen.has(v)){seen.add(v);v.dispose();}};
 root.traverse(o=>{if(!o.isMesh)return;free(o.geometry);if(o.skeleton)free(o.skeleton);
  for(const m of [].concat(o.material)){for(const v of Object.values(m))if(v?.isTexture){free(v);v.source?.data?.close?.();}free(m);}});
}
// Mixed into the world element.
export const folkMethods={
 addFolk(id,parent,origin,y){
  if(this.editorMode||!folkEnabled())return null;
  const narrow=(this.clientWidth||globalThis.innerWidth||1024)<700,actor=new FolkActor(id,{shadows:!narrow});
  // The saved level layout can move a landmark after it is built, so the spot is read again on the first frame.
  actor.place=()=>{const {at}=actor.info,p=actor.object.position;p.set(origin.x+at.x,0,origin.z+at.z);p.y=typeof y==='function'?y(p):y;};
  actor.place();
  parent.add(actor.object);(this.folk||=[]).push(actor);
  // The market keeps its own list of solid boxes, measured from the deck.
  actor.ready.then(ok=>{if(ok&&this.renderer)this.renderer.shadowMap.needsUpdate=true;});
  return actor;
 },
 updateFolk(dt){
  if(!this.folk?.length)return;const o={player:this.playerObj?.position,camera:this.camera,line:this.state.log};
  for(const a of this.folk){
   if(a.live&&!a.placed){a.placed=true;a.place();}
   // Mudd sits inside the market group, so the player is measured from that same group.
   const g=a.object.parent;a.update(dt,g&&g!==this.zoneGroup&&o.player?{...o,camera:null,player:{x:o.player.x-g.position.x,z:o.player.z-g.position.z}}:o);
  }
 },
 releaseFolk(){for(const a of this.folk||[])a.dispose();this.folk=[];}
};
