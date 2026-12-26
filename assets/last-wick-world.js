import * as T from 'three';
import {buildLastWickScene} from './last-wick-scene.js';
import {buildLastWickArt,loadWickKit} from './last-wick-art.js';
import {expansionEnabled} from './field-expansion.js';
import {mountBellowsYard} from './expansion-scenes.js';
import {createLastWickAudio} from './last-wick-audio.js';
import {WICK_SPAWN,WICK_POOTAL,WICK_SPOTS,normalizeWick,wickObjective,wickStep,wickArrival,wickGround,wickCanOccupy,wickInLane,wickShelter,newHeat,stepHeat,heatView} from './last-wick.js';
import {missingMinuteReachTruths} from './drowned-sluice.js?v=expand-1';

const WATCH_TIME=3.2;
export const wickMethods={
 // ?wickArt=0 keeps the stock refuge, for comparison and for slow machines.
 fetchWickArt(){
  if(/[?&]wickArt=0\b/.test(globalThis.location?.search||''))return Promise.resolve(null);
  return loadWickKit(this.gltfLoader);
 },
 mountWickScene(){
  this.state.wick=normalizeWick(this.state.wick);
  this.wickView=this.wickKit?buildLastWickArt(this.wickKit):buildLastWickScene();this.zoneGroup.add(this.wickView.group);
  this.wickAudio=createLastWickAudio();
  this.wickRun={time:0,heat:newHeat(),watch:-1,carry:false,turned:0,safeX:WICK_SPAWN[0],shove:null,trayAt:-Infinity,lampAt:-Infinity,warned:-Infinity};
  if(!this.wickKit)this.dressWickRim();
  if(expansionEnabled())this.wickYard=mountBellowsYard(this.wickView.group);
  this.wickView.update(0,this.state.wick,heatView(this.wickRun.heat,this.state.wick));
 },
 // Ember caps already ship with Emberpood. They stay outside every walking line.
 dressWickRim(){
  this.wickCaps=[[0x6f3423,0x2a0d05],[0x4a3a30,0x120804]].map(([color,emissive])=>new T.MeshStandardMaterial({color,emissive,emissiveIntensity:.8,roughness:.92}));
  for(const [x,y,z,h,r] of [[-22.6,-1.4,1.2,4.6,.4],[-23.4,-1.6,8.5,3.4,2],[-20,-1.2,-7.4,3.8,1.1],[-9.4,-2.4,6.4,2.5,2.6],[2.2,-2.8,6.1,2.2,.9],[11.8,-2.6,6.9,2.3,4],[22.7,-1,-1.5,4.3,3.1],[22.4,-1,7.8,3.3,5],[-6,-2,16,3.1,1.8],[7.5,-2,16.2,3.7,.2]]){
   if(x>20&&expansionEnabled())continue;
   const m=this.cloneModelAsset?.('mushroom',h,{axis:'y'});if(!m)return;
   m.position.add(new T.Vector3(x,y,z));m.rotation.y=r;m.traverse(o=>{o.userData.modelAsset='mushroom';if(o.isMesh)o.material=this.wickCaps[/cap/i.test(o.name||'')?0:1];});this.zoneGroup.add(m);
  }
 },
 releaseWickScene(){this.wickYard?.dispose();this.wickYard=null;this.wickAudio?.dispose();this.wickView?.dispose?.();this.wickCaps?.forEach(m=>m.dispose());this.wickCaps=null;this.wickAudio=this.wickView=this.wickRun=null;},
 wireWickInteractions(){
  this.buildPootal(.2,.7,this.gridOf(...WICK_POOTAL));this.hearthPortal.scale.setScalar(.65);
  const portal=this.interactables.find(i=>i.id==='portal');
  if(portal){portal.verb='Use the return Pootal';portal.radius=5;}
  for(const [id,{at:[x,z],name,verb,radius}] of Object.entries(WICK_SPOTS)){
   const anchor=new T.Object3D();anchor.name='wick-anchor-'+id;anchor.position.set(x,wickGround(x,z),z);this.zoneGroup.add(anchor);
   this.addInteract('wick-'+id,name,verb,anchor,radius,()=>{
    if(this.zone.id!=='wick'||this.paused||this.state.mode!=='roam'||this.wickRun?.shove||this.playerObj.position.distanceTo(anchor.position)>=radius)return;
    this.handleWickAction(id==='tray'?'lift':id);
   });
  }
 },
 spawnWickPlayer(entering){
  const [x,z]=entering?WICK_SPAWN:wickArrival(this.state.wick);
  this.spawn=this.gridOf(x,z);this.playerObj.position.set(x,wickGround(x,z),z);this.playerObj.rotation.y=Math.PI;
  this.wickRun.safeX=x;
 },
 handleWickAction(action){
  const c=this.wickRun;if(!c)return;
  const r=wickStep(this.state.wick,action,{carry:c.carry,watching:c.watch>=0});
  if(r.cycle==='watch')c.watch=0;
  const picked=r.carry&&!c.carry;c.carry=r.carry;
  if(r.changed){
   this.state.wick=r.state;
   if(action==='vent')c.heat={phase:'breath',age:0};
   if(action==='shelf')c.trayAt=c.time;
   if(action==='lamp')c.lampAt=c.time;
   this.state.reachTruths=missingMinuteReachTruths(this.state.sluice,this.state.pootalKeys,this.state.gauge,r.state);
   this.saveProgress();
  }
  if(r.changed||picked)this.state.objective=wickObjective(this.state.wick,c.carry);
  if(r.text)this.say(r.text);
 },
 updateWick(dt){
  const c=this.wickRun;if(!c||!this.wickView||this.paused||this.state.loading)return;
  c.time+=dt;c.heat=stepHeat(c.heat,dt,this.state.wick,c.turned);
  const view=heatView(c.heat,this.state.wick),p=this.playerObj.position;
  if(c.watch>=0){
   const [x,z]=WICK_SPOTS.watch.at;
   if(Math.hypot(p.x-x,p.z-z)>3.4){c.watch=-1;this.say('Stay by the lamps to see the flames turn.');}
   else if((c.watch+=dt)>=WATCH_TIME){c.watch=-1;this.handleWickAction('watched');}
  }
  // Heat never wounds. It walks you back to the last shelter, tray and all.
  if(c.shove){
   const s=c.shove,left=s.x-p.x,step=11*dt;s.age+=dt;
   p.x=Math.abs(left)<=step||s.age>1?s.x:p.x+Math.sign(left)*step;
   if(p.z<-1.6)p.z=Math.min(-1.6,p.z+step);
   p.y=wickGround(p.x,p.z);this.locoSpeed=0;if(p.x===s.x&&p.z>=-1.6)c.shove=null;
  }else if(!wickInLane(p.x,p.z)){
   c.safeX=p.x;
  }else if(view.hot){
   this.dodging=null;c.shove={x:wickShelter(p.x,c.safeX),age:0};c.turned++;
   this.say(c.turned===1?'The surge turns you back, hot but whole. Wait for the lamps to stop leaning, then go.':c.carry?'Too hot. You keep the tray level and step back. The next breath feels longer.':'Too hot. You step back into shelter. The next breath feels longer.');
  }
  if(!this.state.wick.vent&&p.x>-7&&p.x<-5.5&&Math.abs(p.z)<3.4&&c.time-c.warned>7){c.warned=c.time;this.say('One long roar, end to end. There is no gap to cross while it lasts.');}
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  this.wickView.update(c.time,this.state.wick,view,{carry:c.carry,player:this.playerObj,reduced,trayAge:reduced?Infinity:c.time-c.trayAt,lampAge:reduced?Infinity:c.time-c.lampAt});
  this.wickYard?.update(c.time,view,reduced);
  this.wickAudio?.update({phase:view.phase,vent:this.state.wick.vent,tray:this.state.wick.tray,lamp:this.state.wick.lamp,near:p.x>9});
 },
 canOccupyWick(x,z){
  // The road stays shut until its shutters have actually dropped.
  const c=this.wickRun,s=this.state.wick,p=this.playerObj?.position;
  // From shelter, a surge is a wall. Only someone already in the lane gets turned back.
  if(s?.vent&&c&&p&&wickInLane(x,z)&&!wickInLane(p.x,p.z)&&heatView(c.heat,s).hot)return false;
  return wickCanOccupy(x,z,s?.lamp&&c&&c.time-c.lampAt<1.7?{...s,lamp:false}:s);
 }
};
