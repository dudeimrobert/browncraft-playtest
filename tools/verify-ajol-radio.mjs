import assert from 'node:assert/strict';
import {advanceIntro,restoreIntro,lessonHit,hint} from '../assets/ajol-radio-intro.js';
for(const path of ['knight','mage','rogue']){
 let step=restoreIntro(true,null);
 for(const e of ['radio','exit','portal','crystal','merchant','anvil','practice','report']){
   assert.equal(step,e);assert.ok(hint(step,path));assert.equal(advanceIntro(step,'wrong'),step);
   step=restoreIntro(true,JSON.parse(JSON.stringify(advanceIntro(step,e))),'none');
 }
 assert.equal(step,'done');assert.equal(hint(step,path),'');
}
assert.equal(restoreIntro(false,null),'done');
assert.equal(restoreIntro(true,'radio','evidence'),'done');
assert.equal(lessonHit('knight',false,undefined),false);
assert.equal(lessonHit('knight',false,'#cfa974'),true);
assert.equal(lessonHit('mage',false),false);assert.equal(lessonHit('mage',true),true);
console.log('Fresh starts, ordered lessons, all checkpoints, combat filters and legacy bypass passed.');
