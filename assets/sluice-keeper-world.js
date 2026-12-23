import * as T from 'three';
import {buildKeeperRoom,keeperExteriorClear} from './sluice-keeper-interior.js';

// Same scene-instance lifecycle as Wayfarer's Tent, but the actual Sluice
// story state remains active and saves through the original ledger action.
const ready=w=>w.zone?.id==='sluice'&&w.sluiceView?.keeper?.ready;
export function wireKeeperDoor(w,anchor){
 const view=w.sluiceView;
 if(!view?.keeper)return;
 view.keeper.promise.then(ok=>{
  if(!ok||w.sluiceView!==view||!anchor||!anchor.parent)return;
  const it=w.interactables.find(i=>i.obj===anchor);
  if(!it)return;
  it.id='sluice-keeper-door';it.name='the keeper’s house';it.verb='Enter';it.radius=1.85;
  it.action=()=>w.enterSluiceKeeper();
  anchor.position.set(12,0,.45);anchor.name='sluice-anchor-keeper-door';
  // If the asynchronous load finishes as the player enters the old open
  // porch, place them on the front path instead of stranding them in a wall.
  if(!keeperExteriorClear(w.playerObj.position.x,w.playerObj.position.z))w.playerObj.position.set(12,0,.7);
  w.state.interact=null;w.updateInteract();w.mark();
 });
}
export const keeperWorldMethods={
 enterSluiceKeeper(){
  if(!ready(this)||this.sluiceInterior||this.state.mode!=='roam'||this.paused||this._travelling||this.act_||this.dodging)return false;
  const door=this.interactables.find(i=>i.id==='sluice-keeper-door');
  if(!door||this.playerObj.position.distanceTo(door.obj.getWorldPosition(new T.Vector3()))>=door.radius)return false;
  if(!this.state.sluice.gate||this.sluiceClock?.opening>=0){this.say('The gate must be secured before entering the keeper’s house.');return false;}
  const room=buildKeeperRoom(this.sluiceView.keeper);
  if(!room)return false;
  const hemi=this.scene.children.find(o=>o.isHemisphereLight);
  this.sluiceKeeperReturn={camera:this.camera.position.clone(),target:this.controls.target.clone(),min:this.controls.minDistance,max:this.controls.maxDistance,fov:this.camera.fov,zoom:this.camera.zoom,rotate:this.controls.enableRotate,background:this.scene.background,fog:this.scene.fog,sun:this.sun?.intensity,hemi,hemiIntensity:hemi?.intensity,hemiColor:hemi?.color.clone(),hemiGround:hemi?.groundColor.clone(),interactables:this.interactables,zoneName:this.state.zoneName};
  this.clearTarget();this.act_=null;this.dodging=null;this.locoSpeed=0;this.setBlock(false);this.keys={};this.setMove(0,0);
  this.zoneGroup.visible=false;this.sluiceInterior=room;this._sluiceArrival=null;
  this.scene.add(room.group);room.group.add(this.playerObj);
  this.playerObj.position.copy(room.spawn);this.playerObj.rotation.set(0,Math.PI,0);
  this.scene.background=new T.Color(0x20221a);this.scene.fog=null;
  if(this.sun)this.sun.intensity=.48;
  if(hemi){hemi.intensity=1.12;hemi.color.setHex(0xffebd1);hemi.groundColor.setHex(0x88745d);}
  this.interactables=[];
  const add=(id,name,verb,position,radius,action)=>{
   const obj=new T.Object3D();obj.position.copy(position);room.group.add(obj);this.addInteract(id,name,verb,obj,radius,action);
  };
  add('sluice-keeper-exit','the doorway','Leave',room.exit,1.15,()=>this.leaveSluiceKeeper());
  add('sluice-ledger','the keeper’s ledger','Read',room.ledger,1.1,()=>this.handleSluiceAction('ledger'));
  if(room.drawerAnchor&&room.toggleDrawer)add('sluice-keeper-drawer','the keeper’s desk drawer','Inspect',room.drawerAnchor,.84,()=>{
   if(this.sluiceInterior!==room||this.paused||this.state.mode!=='roam'||this.playerObj.position.distanceTo(room.drawerAnchor)>=.84)return false;
   const opened=room.toggleDrawer();this.renderer.shadowMap.needsUpdate=true;
   this.say(opened?'A repair list lies inside: grease the spindle, mark the float, check the north bank. No fault found.':'You slide the little paper drawer shut.');
   return true;
  });
  this.state.zoneName='Drowned Sluice · Keeper’s House';this.state.inSluiceKeeper=true;this.state.interact=null;
  this.controls.minDistance=6;this.controls.maxDistance=17;this.controls.enableRotate=false;
  this.camera.zoom=1;this.camera.fov=this.clientWidth<560?65:55;this.camera.updateProjectionMatrix();
  this.recenterSluiceKeeper();this.renderer.shadowMap.needsUpdate=true;this.updateInteract();
  this.say('The little house creaks softly. The keeper’s ledger lies open beneath the lamp.');
  return true;
 },
 recenterSluiceKeeper(){
  this.controls.target.set(0,.5,-.1);
  this.camera.position.set(0,this.clientWidth<560?13.8:10.1,this.clientWidth<560?11.8:9.7);
  this.controls.update();
 },
 leaveSluiceKeeper({quiet=false}={}){
  const room=this.sluiceInterior,r=this.sluiceKeeperReturn;
  if(!room||!r)return false;
  if(!quiet&&(this.paused||this.state.mode!=='roam'||this.playerObj.position.distanceTo(room.exit)>=1.15))return false;
  this.zoneGroup.add(this.playerObj);this.zoneGroup.visible=true;
  this.playerObj.position.set(12,0,.7);this.playerObj.rotation.set(0,0,0);
  this.locoSpeed=0;this.setMove(0,0);this.keys={};this.sluiceInterior=null;this.sluiceKeeperReturn=null;
  room.dispose();
  this.scene.background=r.background;this.scene.fog=r.fog;
  if(this.sun)this.sun.intensity=r.sun;
  if(r.hemi){r.hemi.intensity=r.hemiIntensity;r.hemi.color.copy(r.hemiColor);r.hemi.groundColor.copy(r.hemiGround);}
  this.interactables=r.interactables;this.state.zoneName=r.zoneName;this.state.inSluiceKeeper=false;this.state.interact=null;
  this.controls.minDistance=r.min;this.controls.maxDistance=r.max;this.controls.enableRotate=r.rotate;
  this.camera.fov=r.fov;this.camera.zoom=r.zoom;this.camera.updateProjectionMatrix();
  // Saved camera may be near but not precisely at the doorstep; recenter
  // on the outdoor return point rather than dropping into the roof.
  this.recenter();this.renderer.shadowMap.needsUpdate=true;this.updateInteract();
  if(!quiet)this.say('Outside, the river still skips a beat.');
  return true;
 }
};
