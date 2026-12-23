import * as T from 'three';
import {buildDrownedSluiceScene} from './drowned-sluice-scene.js';
import {createDrownedSluiceAudio} from './drowned-sluice-audio.js';
import {SLUICE_SPOTS,SLUICE_PORTAL,SLUICE_SPAWN,normalizeSluice,sluiceObjective,sluiceCanOccupy,applySluiceAction,sluiceAnimation,cisternLead,missingMinuteReachTruths} from './drowned-sluice.js?v=wick-1';
export const sluiceMethods={
 mountSluiceScene(){
   this.state.sluice=normalizeSluice(this.state.sluice);
   this.sluiceView=buildDrownedSluiceScene();this.zoneGroup.add(this.sluiceView.group);
   this.sluiceAudio=createDrownedSluiceAudio();
   this.sluiceClock={watch:-1,balance:this.state.sluice.valve&&!this.state.sluice.ready?0:-1,opening:-1,latchOpening:-1,time:0};
   this.sluiceView.update(0,{...this.state.sluice,...sluiceAnimation(0)});
 },
 releaseSluiceScene(){
   this.sluiceAudio?.dispose();this.sluiceView?.dispose?.();
   this.sluiceView=this.sluiceAudio=this.sluiceClock=null;
 },
 spawnSluicePlayer(){
   this.spawn=this.gridOf(SLUICE_SPAWN.x,SLUICE_SPAWN.z);
   this.playerObj.position.set(SLUICE_SPAWN.x,0,SLUICE_SPAWN.z);this.playerObj.rotation.y=Math.PI/2;
 },
 wireSluiceInteractions(){
   this.buildPootal(.25,.7,this.gridOf(SLUICE_PORTAL.x,SLUICE_PORTAL.z));this.hearthPortal.scale.setScalar(.65);
   const portal=this.interactables.find(i=>i.id==='portal');
   if(portal){portal.verb='Use the return Pootal';portal.radius=6;}
   for(const [id,[x,z,name,verb,radius]] of Object.entries(SLUICE_SPOTS)){
     const obj=new T.Object3D();obj.name='sluice-anchor-'+id;obj.position.set(x,0,z);this.zoneGroup.add(obj);
     this.addInteract('sluice-'+id,name,verb,obj,radius,()=>this.handleSluiceAction(id));
   }
 },
 canOccupySluice(x,z){
   const s=this.state.sluice,c=this.sluiceClock;
   const gate=c?.opening>=0&&c.opening<.72,latch=c?.latchOpening>=0&&c.latchOpening<.54;
   return sluiceCanOccupy(x,z,gate||latch?{...s,...(gate?{gate:false}:{}),...(latch?{latch:false}:{})}:s);
 },
 handleSluiceAction(action){
   const c=this.sluiceClock;if(!c||this.zone.id!=='sluice'||this.paused||this.state.mode!=='roam')return;
   const result=applySluiceAction(this.state.sluice,action,{watching:c.watch>=0});
   if(result.cycle==='watch')c.watch=0;
   if(result.cycle==='balance')c.balance=0;
   if(result.changed){
     this.state.sluice=result.state;
     if(action==='gate')c.opening=0;
     if(action==='latch')c.latchOpening=0;
     this.state.objective=sluiceObjective(result.state);
     this.state.reachTruths=missingMinuteReachTruths(result.state,this.state.pootalKeys,this.state.gauge,this.state.wick);
     this.saveProgress();
   }
   if(result.text)this.say(result.text);
 },
 updateSluice(dt){
   const c=this.sluiceClock;if(!c||!this.sluiceView||this.paused||this.state.loading)return;
   c.time+=dt;
   if(c.opening>=0)c.opening=c.opening+dt>=.72?-1:c.opening+dt;
   if(c.latchOpening>=0)c.latchOpening=c.latchOpening+dt>=.54?-1:c.latchOpening+dt;
   if(c.watch>=0){
     const [x,z]=SLUICE_SPOTS.watch,p=this.playerObj.position;
     if(Math.hypot(p.x-x,p.z-z)>3.7){c.watch=-1;this.say('Stay at the watch rail to see the whole cycle.');}
     else if((c.watch+=dt)>=4.30){c.watch=-1;this.handleSluiceAction('observed');}
   }
   if(c.balance>=0&&(c.balance+=dt)>=2.6){c.balance=-1;this.handleSluiceAction('ready');}
   const state={...this.state.sluice,...sluiceAnimation(c.time,c.watch)};
   this.sluiceView.update(c.time,state);this.sluiceAudio?.update(state);
 },
 useSluiceReport(previous){
   if(this.zone.id!=='hearth'||this.storyMM().stage!=='complete')return;
   const s=this.state.sluice,keys=this.state.pootalKeys;
   if(cisternLead(s,keys,this.state.gauge,this.state.wick)){
     const all=missingMinuteReachTruths(s,keys,this.state.gauge,this.state.wick).length===3;
     this.state.objective=(all?'All three reaches':'Two reaches')+' point to the old Cistern beneath A’jol. Keep the Guardian Fragments; the entrance is not open.';
     if(previous&&previous.id!=='hearth')this.state.log=(all?'Trainer: Three reaches, one source.':'Trainer: Two reaches, one source.')+' The old Cistern sits below these stones.';
    }else if(this.state.wick?.tally){
     this.state.objective='Last Wick Refuge accounts for one reach. Look for an independent clue in another.';
     if(previous?.id==='wick')this.state.log='Trainer: You shut the vent and it answered anyway. Then it was never the vent. Keep looking beyond Emberpood.';
    }else if(this.state.gauge?.board){
     this.state.objective='The Burden Gauge accounts for one reach. Look for an independent clue in another.';
     if(previous?.id==='gauge')this.state.log='Trainer: The terrace settled, but the needle climbed. Keep looking beyond Assfall.';
   }else if(s?.ledger){
     this.state.objective='The Sluice accounts for one reach. Look for an independent clue in another.';
     if(previous?.id==='sluice')this.state.log='Trainer: The river stopped before the gate. That rules out the Sluice. Bring something from another reach.';
   }
 }
};
