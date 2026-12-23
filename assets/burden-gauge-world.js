import * as T from 'three';
import {buildBurdenGaugeScene} from './burden-gauge-scene.js';
import {GAUGE_SPAWN,GAUGE_POOTAL,GAUGE_SPOTS,gaugeGround,gaugeArrival,normalizeGauge,gaugeObjective,gaugeStep} from './burden-gauge.js';
import {missingMinuteReachTruths} from './drowned-sluice.js?v=wick-1';

export const gaugeMethods={
 mountGaugeScene(){
  this.state.gauge=normalizeGauge(this.state.gauge);
  this.gaugeView=buildBurdenGaugeScene();this.zoneGroup.add(this.gaugeView.group);
  this.gaugeTime=0;this.gaugeReliefTime=-Infinity;this.gaugeView.update(0,this.state.gauge);
 },
 wireGaugeInteractions(){
  this.buildPootal(.2,.7,this.gridOf(...GAUGE_POOTAL));this.hearthPortal.scale.setScalar(.65);
  const portal=this.interactables.find(i=>i.id==='portal');
  if(portal){portal.verb='Use the return Pootal';portal.radius=5;}
  for(const [id,{at:[x,z],name,verb,radius}] of Object.entries(GAUGE_SPOTS)){
   const anchor=new T.Object3D();anchor.name='gauge-anchor-'+id;
   anchor.position.set(x,gaugeGround(x,z),z);this.zoneGroup.add(anchor);
   this.addInteract('gauge-'+id,name,verb,anchor,radius,()=>{
    if(this.zone.id!=='gauge'||this.paused||this.state.mode!=='roam'||this.playerObj.position.distanceTo(anchor.position)>=radius)return;
    const r=gaugeStep(this.state.gauge,id);
    if(r.changed){
     this.state.gauge=r.state;
     if(id==='wheel')this.gaugeReliefTime=this.gaugeTime;
     this.state.objective=gaugeObjective(r.state);
     this.state.reachTruths=missingMinuteReachTruths(this.state.sluice,this.state.pootalKeys,r.state,this.state.wick);
     this.saveProgress();
    }
    if(r.text)this.say(r.text);
   });
  }
 },
 spawnGaugePlayer(entering){
  const [x,z]=entering?GAUGE_SPAWN:gaugeArrival(this.state.gauge);
  this.spawn=this.gridOf(x,z);this.playerObj.position.set(x,gaugeGround(x,z),z);
  this.playerObj.rotation.y=Math.PI;
 },
 updateGauge(dt){
  if(!this.gaugeView||this.paused||this.state.loading)return;
  this.gaugeTime+=dt;
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  this.gaugeView.update(this.gaugeTime,this.state.gauge,reduced,reduced?Infinity:this.gaugeTime-this.gaugeReliefTime);
 }
};
