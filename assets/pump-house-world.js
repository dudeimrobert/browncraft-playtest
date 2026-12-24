import * as T from 'three';
import {PUMP_ROOM,pumpCanOccupy} from './field-expansion.js';
import {buildPumpRoom} from './expansion-scenes.js';
import {gaugeGround} from './burden-gauge.js';

// Pump House 03 as a room. Same lifecycle as the keeper's house. It never touches quests, gear or saves.
// The receiver is the hut's own, so the picture on the screen is one picture.
const V=([x,z])=>new T.Vector3(x,0,z);
export const pumpHouseMethods={
 wirePumpHouse(){
  const view=this.gaugeView,mill=view?.mill;if(!mill)return;
  mill.ready.then(ok=>{
   if(!ok||this.gaugeView!==view||this.zone.id!=='gauge')return;
   const [x,z]=PUMP_ROOM.door,anchor=new T.Object3D();anchor.name='gauge-anchor-pump-house';
   anchor.position.set(x,gaugeGround(x,z),z);this.zoneGroup.add(anchor);
   const list=this.gaugeInterior?this.pumpHouseReturn.interactables:this.interactables;if(list!==this.interactables)return;
   this.addInteract('gauge-pump-house','Pump House 03','Enter',anchor,1.6,()=>this.enterPumpHouse());
   this.updateInteract();this.mark?.();
  });
 },
 enterPumpHouse(){
  if(this.zone?.id!=='gauge'||this.gaugeInterior||this.state.mode!=='roam'||this.paused||this._travelling||this.act_||this.dodging)return false;
  const door=this.interactables.find(i=>i.id==='gauge-pump-house');
  if(!door||this.playerObj.position.distanceTo(door.obj.getWorldPosition(new T.Vector3()))>=door.radius)return false;
  const mill=this.gaugeView.mill,built=buildPumpRoom(mill),room={...built,spawn:V(PUMP_ROOM.spawn),exit:V(PUMP_ROOM.exit),canOccupy:pumpCanOccupy};
  const hemi=this.scene.children.find(o=>o.isHemisphereLight);
  this.pumpHouseReturn={min:this.controls.minDistance,max:this.controls.maxDistance,fov:this.camera.fov,zoom:this.camera.zoom,rotate:this.controls.enableRotate,background:this.scene.background,fog:this.scene.fog,sun:this.sun?.intensity,hemi,hemiIntensity:hemi?.intensity,hemiColor:hemi?.color.clone(),hemiGround:hemi?.groundColor.clone(),interactables:this.interactables,zoneName:this.state.zoneName};
  this.clearTarget();this.act_=null;this.dodging=null;this.locoSpeed=0;this.setBlock(false);this.keys={};this.setMove(0,0);
  this.zoneGroup.visible=false;this.gaugeInterior=room;
  this.scene.add(room.group);room.group.add(this.playerObj);
  this.playerObj.position.copy(room.spawn);this.playerObj.rotation.set(0,Math.PI,0);
  this.scene.background=new T.Color(0x2a1a12);this.scene.fog=null;
  if(this.sun)this.sun.intensity=.5;
  if(hemi){hemi.intensity=1.15;hemi.color.setHex(0xffe8cc);hemi.groundColor.setHex(0x8a6a50);}
  this.interactables=[];
  const add=(id,name,verb,at,radius,action)=>{const o=new T.Object3D();o.position.copy(V(at));room.group.add(o);this.addInteract(id,name,verb,o,radius,action);};
  add('pump-house-exit','the doorway','Leave',PUMP_ROOM.exit,1.15,()=>this.leavePumpHouse());
  if(mill.receiver)add('gauge-receiver','the pump house receiver',mill.receiverOn?'Switch off':'Switch on',PUMP_ROOM.receiver,1.1,()=>{
   if(this.gaugeInterior!==room||this.paused||this.state.mode!=='roam')return;
   const on=mill.toggleReceiver(),it=this.interactables.find(i=>i.id==='gauge-receiver');
   if(it)it.verb=on?'Switch off':'Switch on';
   this.state.interact=null;this.updateInteract();
   this.say(on?'The receiver hums. A green drawing settles on the screen.':'The drawing shrinks to a dot and goes dark.');
  });
  this.state.zoneName='Burden Gauge · Pump House 03';this.state.interact=null;
  this.controls.minDistance=6;this.controls.maxDistance=17;this.controls.enableRotate=false;
  this.camera.zoom=1;this.camera.fov=this.clientWidth<560?65:55;this.camera.updateProjectionMatrix();
  this.recenterSluiceKeeper();this.renderer.shadowMap.needsUpdate=true;this.updateInteract();this.mark?.();
  return true;
 },
 leavePumpHouse({quiet=false}={}){
  const room=this.gaugeInterior,r=this.pumpHouseReturn;if(!room||!r)return false;
  if(!quiet&&(this.paused||this.state.mode!=='roam'||this.playerObj.position.distanceTo(room.exit)>=1.15))return false;
  this.zoneGroup.add(this.playerObj);this.zoneGroup.visible=true;
  const [x,z]=PUMP_ROOM.back;this.playerObj.position.set(x,gaugeGround(x,z),z);this.playerObj.rotation.set(0,0,0);
  this.locoSpeed=0;this.setMove(0,0);this.keys={};this.gaugeInterior=null;this.pumpHouseReturn=null;room.dispose();
  this.scene.background=r.background;this.scene.fog=r.fog;if(this.sun)this.sun.intensity=r.sun;
  if(r.hemi){r.hemi.intensity=r.hemiIntensity;r.hemi.color.copy(r.hemiColor);r.hemi.groundColor.copy(r.hemiGround);}
  this.interactables=r.interactables;this.state.zoneName=r.zoneName;this.state.interact=null;
  this.controls.minDistance=r.min;this.controls.maxDistance=r.max;this.controls.enableRotate=r.rotate;
  this.camera.fov=r.fov;this.camera.zoom=r.zoom;this.camera.updateProjectionMatrix();
  this.recenter();this.renderer.shadowMap.needsUpdate=true;this.updateInteract();this.mark?.();
  return true;
 }
};
