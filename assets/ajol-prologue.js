export const PROLOGUE_STEPS=Object.freeze(['wake','portal','well','merchant','anvil','practice','return','reveal','done']);
export function readPrologue(raw,enrolled,stage){
  if(!enrolled)return null;
  if(stage!=='none')return 'done';
  return PROLOGUE_STEPS.includes(raw)&&raw!=='done'?raw:'wake';
}
const LESSON={
  wake:['Step outside the tent. Walk with WASD or the thumbstick; drag to look.','Radio: You awake? Blue flash through the canvas, then that hum. Step outside and tell me if you can still hear it.'],
  portal:['Follow the hum to the Pootal and inspect it.','Radio: Follow the light along the path. The arch has been dark since before your cot was put up.'],
  well:['Go to the Brownwell and interact with it.','Radio: That arch was here before the camp. Once you cross, a Pootal can bring you home. Leave this one alone for now.'],
  merchant:['Speak to the trader.','Trainer: The builders left long ago. Travelers stayed because the well ran and the crossing was worth watching. We found you a spare cot.'],
  anvil:['Speak to the blacksmith at the anvil.','Trader: Open your bag to see what you carry and what you’re wearing. No need to buy anything yet.'],
  practice:['Land a hit on a practice dummy.','Blacksmith: The dummies heal and don’t hit back. Go on, try your kit.'],
  return:['Return to the Brownwell and interact again.','Radio: Come back to the well. Do you hear how the water’s changed?'],
  reveal:['Watch the Brownwell.',''],
};
export const DRILLS=Object.freeze({
  mage:'Try Hold + In for a ward, then Push + Out at the dummy. Watch your Brown meter.',
  knight:'Target a dummy and land a Brown Strike. Guard and Dodge can keep you out of trouble.',
  caster:'Target a dummy and cast Brown Bolt. Use a Flask when your health runs low.',
  rogue:'Target a dummy and land a Heavy Strike. Dodge when a real enemy winds up.',
  shaman:'Target a dummy and cast Brown Bolt. Watch your Brown meter, and keep a Flask for low health.',
});
const NEXT={portal:'well',well:'merchant',merchant:'anvil',anvil:'practice',practice:'return'};
export const ajolPrologueMethods={
  isPrologue(){return !this.editorMode&&!this.levelPreview&&!this.hubTour&&Object.hasOwn(LESSON,this.state.prologue);},
  prologueCue(speak=true){
    if(!this.isPrologue())return;
    const step=this.state.prologue,[objective,line]=LESSON[step];
    this.state.objective=objective;
    if(speak&&line)this.say(step==='practice'?line+' '+(DRILLS[this.state.discipline]??DRILLS.knight):line);
    this.dispatchEvent(new CustomEvent('prologue-checkpoint',{detail:step}));
  },
  prologueAdvance(next){
    if(!this.isPrologue())return;
    this.state.prologue=next;this.saveProgress();this.prologueCue();this.emit();
  },
  prologueEntry(){
    if(!this.isPrologue())return;
    if(this.state.prologue==='wake'&&!this.ajolInterior){
      const tent=this.interactables.find(it=>it.id==='tent');
      if(tent){
        const home=this.playerObj.position.clone();
        const center=tent.obj.getWorldPosition(home.clone());
        const spot=[[0,2.05],[0,-2.05],[2.05,0],[-2.05,0]].map(([x,z])=>center.clone().add({x,y:0,z})).find(p=>this.freeAt(p.x,p.z));
        this.playerObj.position.copy(spot||center);
        this.playerObj.position.y=this.groundY(this.playerObj.position);
        this.recenter();
        if(this.enterAjolTent()){
          if(!spot)this.ajolTentReturn.position.copy(home);
        }else{
          this.playerObj.position.copy(home);this.recenter();
          this.prologueAdvance('portal');
        }
      }else{this.prologueAdvance('portal');}
    }
    if(this.state.prologue==='reveal'){
      const well=this.interactables.find(it=>it.id==='crystal');
      if(well&&this.playerObj.position.distanceTo(well.obj.position)>well.radius){
        const p=well.obj.getWorldPosition(this.playerObj.position.clone());
        const far=well.obj.userData.standOff||3;
        for(const [dx,dz] of [[0,far],[0,-far],[far,0],[-far,0]]){
          if(!this.freeAt(p.x+dx,p.z+dz))continue;
          this.playerObj.position.set(p.x+dx,0,p.z+dz);
          this.playerObj.position.y=this.groundY(this.playerObj.position);this.recenter();break;
        }
      }
      this.prologueCue(false);
      this._mmFx={kind:'falter',t:0,len:6.2,said:0};
    }else this.prologueCue();
  },
  prologueInteract(id){
    if(!this.isPrologue()||this.ajolInterior)return false;
    const step=this.state.prologue;
    if(id==='portal'){
      if(step==='portal')this.prologueAdvance(NEXT.portal);
      else this.say('Radio: Stay in camp until we’ve made the rounds.');
      return true;
    }
    if(id==='crystal'){
      if(step==='well')this.prologueAdvance(NEXT.well);
      else if(step==='return'){
        this.state.prologue='reveal';this.saveProgress();this.prologueCue(false);
        this._mmFx={kind:'falter',t:0,len:6.2,said:0};this.emit();
      }else if(step!=='reveal')this.prologueCue(false);
      return true;
    }
    if(id==='merchant'&&step==='merchant'){this.prologueAdvance(NEXT.merchant);return true;}
    if(id==='anvil'&&step==='anvil'){this.prologueAdvance(NEXT.anvil);return true;}
    return false;
  },
  completePrologue(){
    if(!this.isPrologue())return false;
    if(this.ajolInterior)this.leaveAjolTent({quiet:true});
    this.state.prologue='done';
    this.state.story={...this.state.story,missingMinute:{stage:'faltered',evidence:null}};
    this._mmFx=null;this.applyWellLook(false);this.storyObjective();this.saveProgress();
    this.say('Radio: That was not a dry well. Take a Pootal and bring back proof if the Brown stops out there, too.');
    this.dispatchEvent(new CustomEvent('prologue-checkpoint',{detail:'done'}));this.emit();return true;
  },
};
