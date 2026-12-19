import {pointsForLevel} from './knight-talents.js?v=2.11.0';
const node=(id,tier,max,name,art,text)=>({id,tier,max,name,art,text});
export const MAGE_TIER_REQ=[0,2,4,6,8];
export const MAGE_TREE={name:'The Word-Weaver',blurb:'Bank Pressure, spend it in a burst, or become harder to catch.',branches:[
 {id:'pressure',name:'Pressure',title:'The Held Word',role:'Ward & setup',lore:'Make space to finish a sentence.',talents:[
  node('mSeal',1,2,'Wax Seal','rooted',r=>'Hold In absorbs '+6*r+' more damage.'),
  node('mGather',1,2,'Gathering Breath','reserve',r=>'Hold In costs '+2*r+' less Brown.'),
  node('mKeep',2,2,'Keep the Word','braced',r=>'Hold In ward lasts '+2*r+' s longer.'),
  node('mStore',3,2,'Bank the Spark','pent',r=>'Push In recharges '+.45*r+' s faster.'),
  node('mAnchor',4,2,'Anchored Syllable','grip',r=>'Hold Back snares for '+.5*r+' s longer.'),
  node('mDouble',5,1,'Double Meaning','control',()=> 'Hold In stores 2 Pressure instead of 1, up to the normal cap of 3.')
 ]},
 {id:'release',name:'Release',title:'The Spoken Word',role:'Burst & interrupt',lore:'The best blast is the one you saved for.',talents:[
  node('mForce',1,2,'Pop of Force','concussive',r=>'Push Out deals '+5*r+' more base damage.'),
  node('mSpark',1,2,'Quick Spark','brownwake',r=>'Push In deals '+4*r+' more base damage.'),
  node('mClean',2,2,'Clean Exit','recoil',r=>'Push Out costs '+2*r+' less Brown.'),
  node('mBreak',3,2,'Break the Line','quake',r=>'A successful Pull Out interrupt stuns '+.15*r+' s longer.'),
  node('mTempo',4,2,'Popping Rhythm','rhythm',r=>'Push Out recharges '+.2*r+' s faster.'),
  node('mSurge',5,1,'Full Sentence','unburden',()=> 'Push Out spending all 3 Pressure deals 20 more base damage.')
 ]},
 {id:'return',name:'Return',title:'The Recalled Word',role:'Mobility & control',lore:'Only the echo is where you were standing.',talents:[
  node('mStride',1,2,'Long Step','propulsion',r=>'Pull Back travels '+.46*r+' units farther.'),
  node('mWake',1,2,'Sticky Wake','mirehide',r=>'Pull Back’s slow lasts '+.4*r+' s longer.'),
  node('mNet',2,2,'Wider Wake','gassed',r=>'Pull Back’s slow radius grows by '+.5*r+' units.'),
  node('mRope',3,2,'Long Tether','willow',r=>'Hold Back can target from '+r+' units farther away.'),
  node('mLoop',4,2,'Read It Back','brownwake',r=>'Pull Back recharges '+.4*r+' s faster.'),
  node('mEcho',5,1,'Second Echo','lastrelease',()=> 'Pull Back also slows near your landing point; overlapping slows do not stack.')
 ]}
]};
export const MAGE_BY_ID=Object.fromEntries(MAGE_TREE.branches.flatMap(b=>b.talents.map(t=>[t.id,{...t,branch:b.id}])));
export const mageSpent=(r,b)=>MAGE_TREE.branches.find(x=>x.id===b)?.talents.reduce((n,t)=>n+(r[t.id]||0),0)||0;
export const mageFree=(r,l)=>Math.max(0,pointsForLevel(l)-Object.keys(MAGE_BY_ID).reduce((n,id)=>n+(r[id]||0),0));
export function mageBlock(r,l,id){
  const t=MAGE_BY_ID[id]; if(!t)return 'Unknown talent';
  if((r[id]||0)>=t.max)return 'Fully learned';
  if(!mageFree(r,l))return 'No Talent Points';
  const need=MAGE_TIER_REQ[t.tier-1];
  return mageSpent(r,t.branch)<need?'Needs '+need+' points in '+MAGE_TREE.branches.find(b=>b.id===t.branch).name:'';
}
export function sanitizeMageRanks(ranks,level){
  const out={};
  for(const t of Object.values(MAGE_BY_ID).sort((a,b)=>a.tier-b.tier)){
    const n=Number(ranks?.[t.id]);
    for(let i=0;i<(Number.isFinite(n)?Math.min(t.max,Math.floor(n)):0);i++){
      if(mageBlock(out,level,t.id))break;
      out[t.id]=(out[t.id]||0)+1;
    }
  }
  return out;
}
export function tuneMage(effect,cfg,r={}){
  const n=k=>r[k]||0;
  const e={...effect,...cfg};
  switch(e.name){
    case 'Hold In':
      e.cost-=2*n('mGather');e.ward+=6*n('mSeal');e.wardSeconds=8+2*n('mKeep');
      e.charge=Math.min(3,e.charge+n('mDouble'));break;
    case 'Push Out':
      e.cost-=2*n('mClean');e.cooldown-=200*n('mTempo');
      e.damage+=5*n('mForce')+(e.spent===3?20*n('mSurge'):0);break;
    case 'Push In': e.damage+=4*n('mSpark');e.cooldown-=450*n('mStore');break;
    case 'Pull Out': e.interruptSeconds=.65+.15*n('mBreak');break;
    case 'Hold Back': e.range+=n('mRope');e.snare+=500*n('mAnchor');break;
    case 'Pull Back':
      e.blinkSteps=16+2*n('mStride');e.slowRadius=6+.5*n('mNet');e.slowSeconds=2.8+.4*n('mWake');
      e.cooldown-=400*n('mLoop');e.landingSlow=!!n('mEcho');break;
  }
  return e;
}
