// Pass 41. Captive water-powered bypass and interlocking gate drive.
// Decorative runtime only: the native world owns charge, gate motion,
// reach truths, and traversal. No new collision or interaction IDs.
import {fieldFlags} from './field-art-flags.js';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
export const sluiceDriveV4Enabled=()=>fieldFlags().get('fieldSluiceDamV4')==='1';
const files=['v4-sluice-drive-fixed','v4-sluice-drive-rotor','v4-sluice-drive-sprocket','v4-sluice-drive-clutch'];
const cache=new Map();let loader;
const get=name=>{
 if(!loader)loader=new GLTFLoader();
 if(!cache.has(name))cache.set(name,loader.loadAsync(new URL('./models/scenery/'+name+'.glb',import.meta.url).href).then(g=>{
  let meshes=0;g.scene.traverse(o=>{if(o.isMesh){meshes++;o.userData.modelAsset=name;o.raycast=()=>{};o.castShadow=false;o.receiveShadow=true;}});
  if(!meshes)throw Error('Incomplete V4 turbine asset '+name);return g.scene;
 }).catch(e=>{cache.delete(name);throw e;}));
 return cache.get(name);
};
export const SLUICE_DRIVE_BOUNDS={
 rotor:[-3.98,.27,6.34], radius:.83, drivePlane:5.86,
 lower:[-3.98,.27,5.86], upper:[-3.98,4.15,5.86],
 outlet:[-3.06,-.26,7.80], gatePlane:-2.69
};
// Pure testable clock: water only turns input when bypass open AND flow present.
// Clutch transmits only after native water charge/release. Native gate state is
// authoritative; this doesn't synthesize gate motion or advance any state.
export function sluiceDriveState(old={time:null,angle:0,output:0,progress:0},time=0,state={},actualTravel=0){
 const dt=old.time==null||!Number.isFinite(time)?0:Math.max(0,Math.min(.15,time-old.time));
 const powered=!!state.valve&&state.flowing!==false&&state.powered!==false;
 const charge=Math.min(1,Math.max(0,Number.isFinite(state.powerCharge)?state.powerCharge:(state.ready?1:0)));
 const p=Math.min(1,Math.max(0,Number.isFinite(state.openingProgress)?state.openingProgress:actualTravel/2.04));
 const readyToRelease=powered&&!!state.ready&&charge>=.999&&!state.gate;
 const engaged=powered&&!!state.ready&&charge>=.999&&!!state.gate&&p<.999;
 const powerDt=Number.isFinite(state.poweredDelta)?(state.valve?Math.max(0,state.poweredDelta):0):(powered?dt:0);
 const angle=old.angle+powerDt*(state.surge?5.0:3.4);
 // World gate progress is authoritative even on a tick ending at a missing
 // beat boundary, after powered movement in a preceding part of that tick.
 // Older fixtures with no explicit progress use native travel and hold.
 const progress=Number.isFinite(state.openingProgress)||old.time==null||powered?p:old.progress;
 const visualProgress=Number.isFinite(state.poweredDelta)&&Number.isFinite(actualTravel)?Math.min(1,Math.max(0,actualTravel/2.04)):progress;
 const output=-Math.PI*2*.92*visualProgress;
 return {time,angle,output,progress,visualProgress,powered,charge,readyToRelease,engaged,locked:!engaged,wet:!!state.valve};
}
export function mountSluiceDriveV4(group,parts,gateV3,controlsV3){
 if(!sluiceDriveV4Enabled()||!gateV3||!controlsV3)return null;
 let active=true,installed=false,root,rotor,inputLo,inputHi,outputGear,clutchInput,clutchOutput,chain,water,jet,stateNow={time:null,angle:0,output:0,progress:0},last={time:0,state:{},travel:0};
 const owned=[],tmp=new T.Object3D(),r=.217,lo=.27,hi=4.15,H=hi-lo,arc=Math.PI*r,total=2*H+2*arc,linkCount=82;
 const own=o=>{owned.push(o);return o;};
 function place(model,position,name){const obj=model.clone(true);obj.name=name;obj.position.set(...position);root.add(obj);return obj;}
 function spinX(obj,theta){obj.rotation.set(0,Math.PI/2,0);obj.rotateZ(theta);}
 function chainAt(q){
  q=((q%total)+total)%total;
  if(q<H)return [r,lo+q,Math.PI/2];
  q-=H;if(q<arc){const a=q/r;return [Math.cos(a)*r,hi+Math.sin(a)*r,a+Math.PI/2];}
  q-=arc;if(q<H)return [-r,hi-q,-Math.PI/2];
  q-=H;const a=Math.PI+q/r;return [Math.cos(a)*r,lo+Math.sin(a)*r,a+Math.PI/2];
 }
 function apply(){
  if(!installed)return;
  const s=stateNow,theta=s.angle;
  rotor.rotation.z=theta;inputLo.rotation.z=theta;inputHi.rotation.z=theta;
  spinX(outputGear,s.output);spinX(clutchInput,theta);clutchOutput.rotation.set(0,-Math.PI/2,0);clutchOutput.rotateZ(-s.output);
  // Disengaged sleeves retain a very visible jaw gap. The ready state only releases the brake;
  // the dog collar slides home during actual gate opening, not before.
  clutchOutput.position.x=s.engaged?-3.69:-3.54;
  for(let i=0;i<linkCount;i++){
   const [x,y,t]=chainAt(i*total/linkCount+theta*r);
   tmp.position.set(-3.98+x,y,5.94);tmp.rotation.set(0,0,t-Math.PI/2);tmp.rotateY(i%2*Math.PI/2);tmp.scale.set(.68,1.16,1);tmp.updateMatrix();chain.setMatrixAt(i,tmp.matrix);
  }
  chain.instanceMatrix.needsUpdate=true;
  water.visible=jet.visible=s.wet;
  water.material.color.setHex(s.powered?0x427f72:0x355d54);
  jet.material.opacity=s.powered?.58:.14;
  for(let i=0;i<13;i++){
   const a=((i/13+theta*.086)%1+1)%1;
   tmp.position.set(-4.72+a*1.40,-.317,6.34+Math.sin(i*3.1)*.29);
   tmp.rotation.set(0,0,0);tmp.scale.set(.09+.08*Math.sin(i*2.07)**2,.005,.013+.014*Math.cos(i)**2);tmp.updateMatrix();jet.setMatrixAt(i,tmp.matrix);
  }
  jet.instanceMatrix.needsUpdate=true;
  Object.assign(group.userData.sluiceDriveV4,{powered:s.powered,charge:s.charge,readyToRelease:s.readyToRelease,engaged:s.engaged,locked:s.locked,wet:s.wet,angle:theta,output:s.output,progress:s.progress,visualProgress:s.visualProgress});
 }
 const ready=Promise.all([gateV3.ready,controlsV3.ready,...files.map(get)]).then(([gate,controls,fixed,wheel,sprocket,clutch])=>{
  if(!active||!group.parent||!gate||!controls?.winch||!controls?.bypass)return false;
  root=new T.Group();root.name='Sluice V4 | Captive upstream turbine and lock';group.add(root);
  place(fixed,[0,0,0],'Sluice V4 | Sealed bypass race and drive tower');
  rotor=place(wheel,SLUICE_DRIVE_BOUNDS.rotor,'Sluice V4 | Twelve paddle water wheel');
  inputLo=place(sprocket,SLUICE_DRIVE_BOUNDS.lower,'Sluice V4 | Input sprocket');
  inputHi=place(sprocket,SLUICE_DRIVE_BOUNDS.upper,'Sluice V4 | Upper reduction sprocket');
  outputGear=place(sprocket,[-3.25,4.37,5.12],'Sluice V4 | Released gate output gear');
  clutchInput=place(clutch,[-3.93,4.37,5.12],'Sluice V4 | Input dog coupling');
  clutchOutput=place(clutch,[-3.54,4.37,5.12],'Sluice V4 | Interlocked release collar');
  const cg=own(new T.TorusGeometry(.056,.011,4,10)),cm=own(new T.MeshStandardMaterial({color:0x674c32,roughness:.92,metalness:.05}));
  chain=new T.InstancedMesh(cg,cm,linkCount);chain.name='Sluice V4 | Captive drive chain';chain.frustumCulled=false;chain.raycast=()=>{};chain.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(chain);
  // Only the private sealed diversion race is wet before the main dam lifts.
  // Thin water surface/foam are wholly upstream of the dam axis.
  const wg=own(new T.PlaneGeometry(1.48,.77)),wm=own(new T.MeshStandardMaterial({color:0x427f72,roughness:.58,metalness:0,transparent:true,opacity:.83,depthWrite:false}));
  water=new T.Mesh(wg,wm);water.rotation.x=-Math.PI/2;water.position.set(-3.98,-.325,6.34);water.name='Sluice V4 | Captive bypass only';water.raycast=()=>{};root.add(water);
  const jg=own(new T.BoxGeometry()),jm=own(new T.MeshBasicMaterial({color:0xcbd9b2,transparent:true,opacity:.58,depthWrite:false}));
  jet=new T.InstancedMesh(jg,jm,13);jet.name='Sluice V4 | Inlet flow east';jet.frustumCulled=false;jet.raycast=()=>{};root.add(jet);
  installed=true;
  group.userData.sluiceDriveV4={status:'ready',version:4,rotorPaddles:12,chainLinks:linkCount,gatePlane:-2.69,upstreamOnly:true};
  // The native state may already be restored when async models become ready.
  stateNow=sluiceDriveState({time:null,angle:stateNow.angle,progress:stateNow.progress},last.time,last.state,last.travel);apply();
  return true;
 }).catch(e=>{console.warn('Keeping previous Sluice drive appearance',e);dispose();return false;});
 function update(time=0,state={}){
  last={time,state,travel:parts.shutter?.position.y??0};
  stateNow=sluiceDriveState(stateNow,time,state,last.travel);
  apply();
 }
 function dispose(){active=false;installed=false;root?.removeFromParent();owned.forEach(o=>o.dispose());delete group.userData.sluiceDriveV4;}
 return {ready,update,dispose};
}
