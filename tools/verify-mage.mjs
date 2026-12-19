import assert from 'node:assert/strict';
const elements=new Map();globalThis.HTMLElement=class {};globalThis.customElements={get:elements.get.bind(elements),define:elements.set.bind(elements)};
const T=await import('three');
const {WORDS,mageSpec}=await import('../assets/mage-combat.js');
const {books,recipes,recipeFor}=await import('../assets/mage-recipes.js');
const {fireMageFX,tickMageFX,clearMageFX}=await import('../assets/mage-effects.js');
await import('../assets/world3d.js');
const W=elements.get('world-3d');
const stubs={mark(){},emit(){},saveProgress(){},popup(){},faceObj(){},say(t){this.state.log=t;},slide(o,d,n){o.position.addScaledVector(d,n);},hurtFoe(f,h){f.hp-=h;},clearEnemyAttack(f){f.at=0;}};
function game(klass='mage'){
 const w=Object.assign(Object.create(W.prototype),stubs,{state:{discipline:klass,mode:'fight',zone:'hearth',hp:100,focus:100,magicPower:1},scene:new T.Scene(),playerObj:new T.Object3D()});
 w.lockOn={hp:100,obj:new T.Object3D(),ai:'chase'};w.lockOn.obj.position.x=5;w.resetMageCombat();return w;
}
assert.deepEqual(WORDS,['Hold','In','Push','Out','Pull','Back']);
assert.deepEqual(Object.values(books).map(b=>b.words.length),[2,2,2]);
for(const r of recipes){
 assert.ok(mageSpec[r.name]);assert.equal(recipeFor(...r.words.slice().reverse()).name,r.name);
 const w=game();if(r.name==='Pull Out')w.lockOn.ai='wind';
 if(r.name==='Push Out')w.state.magePressure=3;
 const before=w.state.focus;
 w.act('mage-word:'+r.words[0]);assert.equal(w.state.mageWord,r.words[0]);assert.equal(w.state.focus,before);
 w.act('mage-word:'+r.words[1]);assert.equal(w.state.mageWord,'');
 assert.equal(w.state.focus,before-mageSpec[r.name].cost);assert.equal(w.act_.mage.name,r.name);
 w.settleMageCast(w.act_);assert.ok(w.mageFX.length);assert.equal(w.state.hp,100);
 if(r.name==='Hold In'){assert.equal(w.state.mageWard,15);assert.equal(w.state.magePressure,1);}
 if(r.name==='Push Out'){assert.equal(w.lockOn.hp,38);assert.equal(w.state.magePressure,0);assert.ok(w.lockOn.obj.position.x>5);}
 if(r.name==='Pull Back'){assert.ok(w.playerObj.position.z<0);assert.ok(w.mageEvadeT>0);}
 if(r.name==='Push In'){assert.equal(w.lockOn.hp,82);assert.equal(w.state.magePressure,1);}
 if(r.name==='Pull Out'){assert.equal(w.lockOn.ai,'chase');assert.equal(w.lockOn.stunT,.65);}
 if(r.name==='Hold Back'){assert.equal(w.lockOn.mageRootT,4);}
 tickMageFX(w,2);assert.equal(w.scene.children.length,0);
}
const mag=game();mag.pickMageWord('Hold');assert.equal(mag.pickMageWord('Out'),false);assert.equal(mag.state.focus,100);
mag.pickMageWord('Hold');assert.equal(mag.state.mageWord,'');
mag.lockOn.obj.position.x=60;mag.pickMageWord('Push');assert.equal(mag.pickMageWord('Out'),false);assert.equal(mag.state.focus,100);
mag.lockOn.obj.position.x=5;mag.state.focus=1;assert.equal(mag.pickMageWord('Out'),false);
mag.state.mode='roam';assert.equal(mag.chooseMageSchool('return'),true);assert.equal(mag.state.mageSchool,'return');
assert.equal(mag.chooseMageSchool(''),true);
const other=game('caster');assert.equal(other.pickMageWord('Hold'),false);assert.equal(other.state.focus,100);
mag.cast();assert.equal(mag.act_,undefined);
const bg=game();bg.lockOn.boss=true;bg.lockOn.ai='wind';bg.pickMageWord('Pull');bg.pickMageWord('Out');bg.settleMageCast(bg.act_);assert.equal(bg.lockOn.ai,'wind');clearMageFX(bg);assert.equal(bg.scene.children.length,0);
console.log('PASS: six live World3D actions, costs/Pressure, 3D effect cleanup, class gate, invalid/range/mana rejection, and boss protection.');

const {MAGE_TREE,MAGE_BY_ID,mageBlock,mageFree,sanitizeMageRanks,tuneMage}=await import('../assets/mage-talents.js');
const {spell}=await import('../assets/mage-recipes.js');
assert.equal(Object.keys(MAGE_BY_ID).length,18);
assert.equal(Object.values(MAGE_BY_ID).reduce((n,t)=>n+t.max,0),33);
for(const {id,talents} of MAGE_TREE.branches){
 const ranks={};for(const talent of talents)while(!mageBlock(ranks,30,talent.id))ranks[talent.id]=(ranks[talent.id]||0)+1;
 assert.equal(Object.values(ranks).reduce((n,v)=>n+v,0),11,id);
 assert.deepEqual(sanitizeMageRanks(ranks,30),ranks);
}
assert.deepEqual(sanitizeMageRanks({mSeal:20,mDouble:1,soil:1},2),{mSeal:1});
const learner=game();learner.state.level=5;learner.state.talentRanks={};learner.refreshTalents=()=>{};
assert.ok(learner.learnTalent('mSeal'));
learner.atWell=true;
assert.ok(learner.learnTalent('mDouble'));
assert.equal(learner.learnTalent('mSeal'),'');
assert.equal(learner.learnTalent('mGather'),'');
assert.equal(learner.learnTalent('mKeep'),'');
assert.equal(mageFree(learner.state.talentRanks,5),1);
assert.equal(learner.talentInfo().free,1);
assert.equal(learner.resetTalents(),'');
assert.equal(learner.talentInfo().free,4);
const tuned=(r,rank,charge=0)=>tuneMage(spell(...recipeFor(...r).words,charge),mageSpec[recipeFor(...r).name],rank);
assert.equal(tuned(['Hold','In'],{mSeal:2,mDouble:1},2).charge,3);
assert.equal(tuned(['Hold','In'],{mSeal:2,mDouble:1},2).ward,27);
assert.equal(tuned(['Hold','Back'],{mAnchor:2,mRope:2}).snare,5000);
assert.equal(tuned(['Hold','Back'],{mAnchor:2,mRope:2}).range,18);
assert.equal(tuned(['Push','Out'],{mSurge:1},3).damage,82);
assert.equal(tuned(['Push','Out'],{mSurge:1},2).damage,52);
assert.equal(tuned(['Push','In'],{mStore:2}).cooldown,2400);
assert.equal(tuned(['Pull','Out'],{mBreak:2}).interruptSeconds,.95);
const back=(ranks={},blocked=false)=>{
 const w=game();w.state.talentRanks=ranks;
 const at=(x,z,bits={})=>{const obj=new T.Object3D();obj.position.set(x,0,z);return {hp:100,obj,...bits};};
 w.enemies=[at(4,0),at(8,0),at(3,0,{boss:true}),at(1,0,{training:true}),at(0,-9)];
 if(blocked)w.slide=(o,d,n)=>{if(o.position.clone().addScaledVector(d,n).z>=-1)o.position.addScaledVector(d,n);};
 w.pickMageWord('Pull');w.pickMageWord('Back');w.settleMageCast(w.act_);
 return w;
};
let retreat=back();
assert.ok(Math.abs(retreat.playerObj.position.z+3.68)<1e-7);
assert.deepEqual(retreat.enemies.map(e=>e.mageSlowT),[2.8,undefined,undefined,undefined,undefined]);
retreat=back({mStride:2,mEcho:1,mWake:2});
assert.ok(Math.abs(retreat.playerObj.position.z+4.60)<1e-7);
assert.ok(Math.abs(retreat.enemies[4].mageSlowT-3.6)<1e-7);
retreat=back({},true);assert.ok(retreat.playerObj.position.z>=-1);
console.log('PASS: Mage tree allocation, max/level gates, save sanitizing, tuned combos, collision-limited blink, departure/landing slow and boss immunity.');
