import {tuneMage} from './mage-talents.js';
import * as THREE from 'three';
import {books,recipes,recipeFor,spell} from './mage-recipes.js';
import {fireMageFX,tickMageFX,clearMageFX} from './mage-effects.js';
export const WORDS=Object.values(books).flatMap(b=>b.words);
export const mageSpec={
 'Hold In':{cost:9,cast:.23},
 'Push Out':{cost:16,cast:.29,range:18},
 'Pull Back':{cost:10,cast:.09},
 'Push In':{cost:11,cast:.25,range:16},
 'Pull Out':{cost:12,cast:.16,range:14},
 'Hold Back':{cost:12,cast:.22,range:16}
};
export const schools=Object.keys(books);
export const normalizeSchool=id=>schools.includes(id)?id:'';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const windup=ai=>['wind','boughWind','bombChannel'].includes(ai);
export {clearMageFX};
export const mageMethods={
  resetMageCombat(){
    if(this.state.discipline!=='mage')return;
    this.state.mageWord='';this.state.magePressure=0;this.state.mageWard=0;this.mageWardT=0;this.mageEvadeT=0;
    this.state.mageCooldowns={};this.mark();
  },
  chooseMageSchool(id){
    if(this.state.discipline!=='mage'||this.state.mode!=='roam'||this.state.zone!=='hearth')return false;
    const school=normalizeSchool(id);if(!school&&id!=='')return false;
    this.state.mageSchool=school;this.saveProgress();this.say('Mage focus: '+(school||'untrained')+'.');return true;
  },
  pickMageWord(word){
    const s=this.state;
    if(s.discipline!=='mage'||!WORDS.includes(word)||this.paused||this._travelling||s.loading||s.pootalDialog||s.bossDialog||s.hp<=0||!this.playerObj)return false;
    if(s.mageWord===word){s.mageWord='';this.emit();return true;}
    if(!s.mageWord){s.mageWord=word;this.emit();return true;}
    const r=recipeFor(s.mageWord,word);
    if(!r){this.say('Those words do not pair.');return false;}
    const conf=tuneMage(spell(...r.words,s.magePressure||0,s.mageSchool),mageSpec[r.name],s.talentRanks),target=conf.range?this.lockOn:null;
    if(this.act_||this.dodging||this.stagger){return false;}
    if((s.mageCooldowns?.[r.name]||0)>0){this.say(r.name+' is not ready.');return false;}
    if(conf.range){
      if(s.mode!=='fight'||!target||target.hp<=0){this.say('Select an enemy first.');return false;}
      if(distance(this.playerObj.position,target.obj.position)>conf.range){this.popup('Out of range','#ed8d6c',this.playerObj.position);this.say('Out of range');return false;}
    }
    if(s.focus<conf.cost){this.say('Your Brown Reserve is spent.');return false;}
    s.focus-=conf.cost;
    s.mageCooldowns={...s.mageCooldowns,[r.name]:conf.cooldown/1000};
    s.mageWord='';
    const effect=conf;
    this.act_={kind:'spell',t:0,done:false,spell:{key:'mage',cast:conf.cast},mage:effect,foe:target};
    if(target)this.faceObj(this.playerObj,target.obj.position);
    this.emit();return true;
  },
  settleMageCast(a){
    const s=this.state,r=a.mage,p=this.playerObj.position,foe=a.foe;
    if(foe&&foe.hp<=0)return;
    s.magePressure=r.charge;s.log=r.name+'.';
    const at=foe?.obj.position.clone(), tryInterrupt=foe?.hp>0&&r.interrupt&&windup(foe.ai)&&!foe.boss;
    const snare=foe?.hp>0&&r.snare&&distance(p,at)>3.3&&foe.ai==='chase'&&!foe.boss&&!foe.training;
    if(r.ward){s.mageWard=Math.max(s.mageWard||0,r.ward);this.mageWardT=r.wardSeconds||8;this.popup('Ward + Pressure','#f6d081',p);}
    const origin=p.clone();
    if(r.dodge){
      this.mageEvadeT=r.dodge/1000;
      const dir=this.playerObj.getWorldDirection(new THREE.Vector3()).multiplyScalar(-1).setY(0).normalize();
      for(let i=0;i<r.blinkSteps;i++)this.slide(this.playerObj,dir,.23);
      for(const mob of this.enemies??(this.lockOn?[this.lockOn]:[])){
        if(mob.hp<=0||mob.boss||mob.training)continue;
        const q=mob.obj.position;
        if(distance(origin,q)>r.slowRadius&&(!r.landingSlow||distance(p,q)>r.slowRadius))continue;
        mob.mageSlowT=Math.max(mob.mageSlowT||0,r.slowSeconds);
        this.popup('Slowed','#99e0cf',q);
      }
      this.popup('Backstep','#99e0cf',this.playerObj.position);
    }
    if(tryInterrupt){
      this.clearEnemyAttack(foe);foe.ai='chase';foe.stunT=Math.max(foe.stunT||0,r.interruptSeconds||.65);
      this.popup('Interrupted','#a4e7ce',at);
    }
    if(snare){
      foe.mageRootT=Math.max(foe.mageRootT||0,r.snare/1000);
      this.popup('Snared','#c3eba3',at);
    }
    fireMageFX(this,r,r.dodge?origin:p.clone(),at,{interrupted:tryInterrupt,snared:snare,landing:r.dodge?p.clone():null});
    if(foe&&r.damage) this.hurtFoe(foe,Math.round(r.damage*this.state.magicPower),'#ffd092',true);
    if(foe?.hp>0&&r.push&&!foe.boss&&!foe.training){
      const away=at.clone().sub(p).setY(0).normalize();
      for(let i=0;i<6;i++)this.slide(foe.obj,away,.19+.07*r.spent);
      this.popup('Knockback','#ffd092',foe.obj.position);
    }
    if(r.name==='Push In')this.popup('+1 Pressure','#f8cd82',p);
    this.mark();
  },
  tickMageCombat(dt){
    tickMageFX(this,dt);
    if(this.state.discipline!=='mage')return;
    const s=this.state;
    this.mageEvadeT=Math.max(0,(this.mageEvadeT||0)-dt);
    if(this.mageWardT>0){
      this.mageWardT=Math.max(0,this.mageWardT-dt);
      if(!this.mageWardT){s.mageWard=0;this.mark();}
    }
    const cd=s.mageCooldowns||{};
    if(recipes.some(r=>cd[r.name]>0)){
      s.mageCooldowns=Object.fromEntries(Object.entries(cd).map(([k,v])=>[k,Math.max(0,v-dt)]));this.mark();
    }
  }
};
