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
 if(r.name==='Hold Back'){assert.equal(w.lockOn.mageRootT,2.5);}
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
