import assert from 'node:assert/strict';
import {ajolPrologueMethods,readPrologue,PROLOGUE_STEPS,DRILLS} from '../assets/ajol-prologue.js';
import {MM_TEXT,missingMinuteMethods} from '../assets/missing-minute.js';
globalThis.CustomEvent??=class {constructor(type,o){Object.assign(this,{type,detail:o?.detail})}};
function fake(step,story={missingMinute:{stage:'none',evidence:null}}){
  const w=Object.assign({},missingMinuteMethods,ajolPrologueMethods,{
    state:{prologue:step,story,discipline:'mage'},zone:{id:'hearth'},events:[],saves:[],lines:[],
    interactables:[],hearthCrystal:{userData:{}},buildWellMarks(){},applyWellLook(){},
    emit(){},saveProgress(){this.saves.push(structuredClone(this.state));},
    say(s){this.lines.push(s);},dispatchEvent(e){this.events.push(e.detail);},
  });
  return w;
}
assert.equal(readPrologue(null,true,'none'),'wake');
assert.equal(readPrologue('made-up',true,'none'),'wake');
assert.equal(readPrologue('done',true,'none'),'wake');
assert.equal(readPrologue('return',true,'none'),'return');
assert.equal(readPrologue('reveal',true,'faltered'),'done');
assert.equal(readPrologue('wake',false,'none'),null);
assert.equal(PROLOGUE_STEPS.length,9);
assert.deepEqual(Object.keys(DRILLS).sort(),['caster','knight','mage','rogue','shaman']);
const player=fake('portal');
player.storyAfterZone(player.zone);
assert.equal(player.storyMM().stage,'none');assert.equal(player._mmFx,null);
assert.equal(player.prologueInteract('anvil'),false);
assert.equal(player.prologueInteract('portal'),true);
assert.equal(player.state.prologue,'well');assert.equal(player.storyMM().stage,'none');
assert.equal(player.prologueInteract('crystal'),true);assert.equal(player.state.prologue,'merchant');
assert.equal(player.prologueInteract('merchant'),true);assert.equal(player.state.prologue,'anvil');
assert.equal(player.prologueInteract('anvil'),true);assert.equal(player.state.prologue,'practice');
assert.match(player.lines.at(-1),/Hold \+ In/);
player.prologueAdvance('return');
player.prologueInteract('crystal');
assert.equal(player.state.prologue,'reveal');assert.equal(player.saves.at(-1).story.missingMinute.stage,'none');
player.updateStory(3,3);assert.equal(player.storyMM().stage,'none');
const save=player.saves.at(-1);
const resumed=fake(readPrologue(save.prologue,true,save.story.missingMinute.stage),save.story);
resumed.storyAfterZone(resumed.zone);resumed.prologueEntry();
assert.equal(resumed._mmFx.t,0);
resumed.updateStory(5.8,5.8);assert.equal(resumed.storyMM().stage,'none');assert(!resumed.lines.includes(MM_TEXT.falterTrainer));
resumed.updateStory(.5,6.3);
assert.equal(resumed.storyMM().stage,'faltered');assert.equal(resumed.state.prologue,'done');assert.equal(resumed.saves.length,1);
assert.equal(resumed.completePrologue(),false);assert.equal(resumed.prologueInteract('portal'),false);
const skip=fake('wake');
skip.ajolInterior={};skip.leaveAjolTent=function({quiet}){assert(quiet);this.ajolInterior=null;};
assert.equal(skip.completePrologue(),true);assert.equal(skip.storyMM().stage,'faltered');assert.equal(skip.saves.length,1);
const old=fake(null,{missingMinute:{stage:'complete',evidence:'clue'}});
old.storyAfterZone(old.zone);assert.equal(old.storyMM().stage,'complete');assert.equal(old.saves.length,0);
console.log('PASS: first visit remains normal, class prompts, real Missing Minute effects, interrupted reveal replay, once-only handoff and skip, legacy save preserved.');
