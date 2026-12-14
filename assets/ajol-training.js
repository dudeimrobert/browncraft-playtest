/**
 * A'jol's public training yard: two passive, anchored targets with readable
 * silhouettes, fixed-world actor roots, and a replaceable yard dressing group.
 * Engine owns aggro/selection/reward policy; this module never dispatches any.
 */
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const vec = (x, y, z) => new T.Vector3(x, y, z);
const palette = {
  wood: 0x553d29, timber: 0x715638, endgrain: 0x94754c, char: 0x36312a,
  rope: 0xa58b59, straw: 0xc19a5b, strawDark: 0x98723f, stitch: 0x6d4830,
  cloth: 0x726a44, steel: 0x4c5552, iron: 0x292e2b, rivet: 0x7d7e69,
  ochre: 0xc69a60, umber: 0x875444, bull: 0x79382b, moss: 0x637250,
  dirt: 0x7d674b, dirtWarm: 0x8d7451, darkMud: 0x5f513e, paving: 0x6d6c56,
  amber: 0xe8ab4c
};
const flatted = new Set(['wood','timber','endgrain','char','straw','steel','iron','paving','dirt','dirtWarm','darkMud','moss']);
const metal = new Set(['steel','iron','rivet']);
function materials() {
  return Object.fromEntries(Object.entries(palette).map(([key,color]) => [key,new T.MeshStandardMaterial({
    color, roughness:metal.has(key)?.74:.95, metalness:metal.has(key)?.24:0,
    flatShading:flatted.has(key), emissive:key==='amber'?0xca6727:0x000000,
    emissiveIntensity:key==='amber'?1.8:0
  })]));
}
const state = {rot:new T.Euler(), quat:new T.Quaternion(), position:new T.Vector3(), matrix:new T.Matrix4()};
const unit = new T.Vector3(1,1,1);

// Collect small modeled details into one draw per surface material and rigid
// subassembly. Retain independent actor groups for target raycasting.
function forms(parent,mats,{casts=true}={}) {
  const byMat = new Map();
  function add(g,key,x=0,y=0,z=0,rx=0,ry=0,rz=0,s=null) {
    state.rot.set(rx,ry,rz);
    state.matrix.compose(state.position.set(x,y,z),state.quat.setFromEuler(state.rot),s||unit);
    g.applyMatrix4(state.matrix);
    if(g.index){const ng=g.toNonIndexed();g.dispose();g=ng;}
    if(!byMat.has(key)) byMat.set(key,[]);
    byMat.get(key).push(g);
  }
  const box=(key,w,h,d,x,y,z,rz=0,ry=0)=>add(new T.BoxGeometry(w,h,d),key,x,y,z,0,ry,rz);
  const cyl=(key,rt,rb,h,x,y,z,n=8,rx=0,rz=0)=>add(new T.CylinderGeometry(rt,rb,h,n),key,x,y,z,rx,0,rz);
  const stone=(key,r,x,y,z,sx,sy,sz)=>add(new T.DodecahedronGeometry(r,0),key,x,y,z,.12,.53,0,vec(sx,sy,sz));
  function link(key,a,b,r,n=6) {
    const m=a.clone().add(b).multiplyScalar(.5);
    const dir=b.clone().sub(a);
    const q=new T.Quaternion().setFromUnitVectors(vec(0,1,0),dir.clone().normalize());
    const e=new T.Euler().setFromQuaternion(q);
    add(new T.CylinderGeometry(r*.92,r,dir.length(),n),key,m.x,m.y,m.z,e.x,e.y,e.z);
  }
  function cord(key,a,b,sag=.1,thickness=.023) {
    const mid=a.clone().lerp(b,.5);mid.y-=sag;
    add(new T.TubeGeometry(new T.CatmullRomCurve3([a,mid,b]),9,thickness,5,false),key);
  }
  function loop(key,x,y,z,r,t=.022,rx=Math.PI/2,ry=0,rz=0) {
    add(new T.TorusGeometry(r,t,5,16),key,x,y,z,rx,ry,rz);
  }
  function end() {
    for(const [key,list] of byMat) {
      const g=list.length===1?list[0]:mergeGeometries(list);
      if(list.length>1)list.forEach(geo=>geo.dispose());
      if(!g)throw Error('Cannot batch A\'jol training surface '+key);
      const o=new T.Mesh(g,mats[key]);o.name=key;o.castShadow=casts;o.receiveShadow=true;parent.add(o);
    }
    byMat.clear();
  }
  return {add,box,cyl,stone,link,cord,loop,end};
}
const prng = seed => () => {
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;
};

// Dedicated actor materials keep the yard dressing's palette untouched. These
// are world-lit surface maps, not decals or overlay filters, and need no fetch.
const actorMaterials=new WeakMap();
const clamp01=n=>Math.min(1,Math.max(0,n));
const hash=(x,y,seed)=>{
  const n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(seed,1446648777);
  return ((Math.imul(n^(n>>>13),1274126177)>>>0)%65536)/65535;
};
const smooth=t=>t*t*(3-2*t);
const blend=(a,b,t)=>a+(b-a)*t;
function cloud(u,v,sc,seed){
  const x=u*sc,y=v*sc,i=Math.floor(x),j=Math.floor(y),a=smooth(x-i),b=smooth(y-j);
  const h=(m,n)=> hash((m+sc)%sc,(n+sc)%sc,seed);
  return blend(blend(h(i,j),h(i+1,j),a),blend(h(i,j+1),h(i+1,j+1),a),b);
}
function surfaceMap(kind) {
  const side=64,buf=new Uint8Array(side*side*4),tau=2*Math.PI;
  for(let y=0;y<side;y++)for(let x=0;x<side;x++){
    const u=(x+.5)/side,v=(y+.5)/side,h=hash(x,y,19),broad=cloud(u,v,5,47),weathered=cloud(u,v,13,61);
    let light=.9,stain=0;
    if(kind==='burlap'){
      // A few thick threads survive a retro downsample; finer threads resolve close up.
      const warp=.5+.5*Math.cos(tau*(u*16+(weathered-.5)*.24));
      const weft=.5+.5*Math.cos(tau*(v*14+(broad-.5)*.31));
      const cross=(Math.floor(u*16)+Math.floor(v*14))%2;
      const aged=clamp01((broad-.55)*2.1)*(1-v*.62);
      light=.79+.13*(cross?warp:weft)+.07*(cross?weft:warp)+.07*(h-.5)-.23*aged;
      stain=aged*.08;
    }else if(kind==='timber'){
      const grain=.5+.5*Math.sin(tau*(u*8+Math.sin(v*tau)*.42+(broad-.5)*.71));
      const split=Math.pow(.5+.5*Math.sin(tau*(u*17+.58*weathered+Math.sin(v*tau*2)*.33)),12);
      light=.77+.15*grain+.105*broad-.16*split+.055*(h-.5);
      stain=.035*weathered;
    }else if(kind==='endgrain'){
      const du=u-.41,dv=v-.53,stretch=Math.hypot(du,dv*1.12);
      const annual=.5+.5*Math.cos(tau*(stretch*13+weathered*.48));
      light=.76+.19*annual+.10*broad+.052*(h-.5);
      stain=.032*weathered;
    }else if(kind==='iron'){
      const ding=Math.pow(weathered,3);
      const grind=hash(x,Math.floor(y/4),31)*Math.pow(.5+.5*Math.cos(v*tau*13),7);
      light=.78+.14*broad+.09*(1-ding)-.08*grind+.07*(h-.5);
      stain=(1-broad)*.028;
    }else if(kind==='rope'){
      const braid=.5+.5*Math.sin(tau*(u*12-v*4));
      const fibers=.5+.5*Math.sin(tau*(u*27+v*6));
      light=.75+braid*.20+fibers*.056+.048*(h-.5);
      stain=weathered*.025;
    }else{
      // Scuffed pigment: mipmaps carry the broad damage without a speckle crawl.
      light=.82+.12*broad+.06*h-.18*Math.pow(weathered,5);
      stain=weathered*.035;
    }
    const o=(y*side+x)*4;
    buf[o]=Math.round(255*clamp01(light+stain));buf[o+1]=Math.round(255*clamp01(light-stain*.18));
    buf[o+2]=Math.round(255*clamp01(light-stain));buf[o+3]=255;
  }
  const map=new T.DataTexture(buf,side,side);
  map.name='Practice target · '+kind;map.colorSpace=T.SRGBColorSpace;
  map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}
function dummyMaterials(base) {
  if(actorMaterials.has(base))return actorMaterials.get(base);
  const m={...base},maps=new Map();
  const surface=(key,color,kind,{roughness=.88,metalness=0,emissive=0x000000,emissiveIntensity=0,flat=true}={})=>{
    if(kind&&!maps.has(kind))maps.set(kind,surfaceMap(kind));
    m[key]=new T.MeshStandardMaterial({color,flatShading:flat,roughness,metalness,emissive,emissiveIntensity,map:kind?maps.get(kind):null});
  };
  surface('wood',0x724b31,'timber');surface('timber',0x876144,'timber');surface('endgrain',0xab835c,'endgrain');
  surface('char',0x41362d,'timber');surface('rope',0xc0a275,'rope');surface('stitch',0x573c27,'rope');
  surface('straw',0xd2ac68,'burlap');surface('strawDark',0xa47c45,'burlap');surface('cloth',0x6d714e,'burlap');
  surface('strawLight',0xe4bd70,'burlap',{emissive:0x927543,emissiveIntensity:.065});
  surface('reeds',0xc7a047,'rope');surface('reedTips',0xe5bc6b,'rope');surface('patch',0x939265,'burlap');
  surface('steel',0x6c7f79,'iron',{roughness:.7,metalness:.24});
  surface('edge',0x969981,'iron',{roughness:.66,metalness:.2});
  surface('iron',0x353d37,'iron',{roughness:.74,metalness:.19});
  surface('rivet',0xb09d75,'iron',{roughness:.66,metalness:.21});
  surface('oxide',0x8c543d,'iron');
  // Large deliberately contrasted pigment bands carry the targets at game scale.
  surface('paintBone',0xe7c98d,'paint',{emissive:0xc29856,emissiveIntensity:.15});
  surface('paintRust',0x9b4129,'paint',{emissive:0x7e291c,emissiveIntensity:.11});
  surface('paintOchre',0xdfa450,'paint',{emissive:0xab7628,emissiveIntensity:.15});
  surface('paintDeep',0x4c332a,'paint');
  actorMaterials.set(base,m);return m;
}
function dartboard(b,x,y,z,r,{armored=false}={}) {
  const sides=armored?8:16;
  // The outer rim is structural; only the nested faces read as painted bands.
  b.cyl(armored?'iron':'char',r+.017,r*.965,.104,x,y,z,sides,Math.PI/2);
  b.cyl(armored?'edge':'endgrain',r*.98,r*.99,.027,x,y,z+.062,sides,Math.PI/2);
  b.cyl(armored?'paintOchre':'paintBone',r*.831,r*.835,.011,x,y,z+.078,sides,Math.PI/2);
  b.cyl(armored?'paintDeep':'paintRust',r*.610,r*.614,.008,x,y,z+.084,sides,Math.PI/2);
  b.cyl(armored?'paintBone':'paintOchre',r*.332,r*.337,.008,x,y,z+.090,sides,Math.PI/2);
  if(!armored)b.cyl('paintRust',r*.145,r*.150,.007,x,y,z+.095,sides,Math.PI/2);
  const bolts=armored?4:6;
  for(let i=0;i<bolts;i++) {
    const a=(i+(armored?.5:0))/bolts*Math.PI*2;
    b.cyl(armored?'rivet':'stitch',.023,.026,.019,x+Math.cos(a)*r*.904,y+Math.sin(a)*r*.904,z+.08,6,Math.PI/2);
  }
  for(const [dx,dy,w,d,h] of [[-.39,.52,.20,-.17,.011],[.43,-.29,.11,-.27,.012],[-.29,-.48,.16,.27,.007]])
    b.box(armored?'oxide':'strawDark',r*w,h,.002,x+r*dx,y+r*dy,z+.099,d);
}

function shaped(b,key,outline,z,depth,bevel=.018){
  const s=new T.Shape();outline.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();
  b.add(new T.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:1,steps:1}),key,0,0,z);
}

function lathed(b,key,profile,z,sx=1,sz=1,rz=0){
  const geo=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),12);
  b.add(geo,key,0,0,z,0,0,rz,vec(sx,1,sz));
}

function baseJoinery(b) {
  // Scarf-jointed sleepers on pinned black-iron feet, not a featureless plinth.
  b.box('char',.95,.103,.72,0,.053,0,.014,.035);
  b.box('wood',1.05,.169,.29,0,.145,0,.014,.035);
  b.box('timber',.273,.145,.93,0,.139,0,.018,.04);
  b.cyl('timber',.109,.149,1.24,0,.70,0,8);
  b.cyl('iron',.151,.152,.092,0,.284,0,8);
  b.cyl('iron',.13,.129,.091,0,.99,0,8);
  for(const [x,z] of [[-.395,0],[.40,0],[0,-.34],[0,.34]])b.cyl('rivet',.028,.034,.024,x,.235,z,6);
  for(const x of [-.42,.42]) {
    b.link('wood',vec(x,.263,.01),vec(0,.759,0),.065,5);
    b.box('edge',.093,.033,.108,x*.895,.261,.005,.014,.035);
    b.box('stitch',.068,.015,.011,x*.86,.161,.149,x*.19);
  }
}

function strawTarget(p) {
  // Bellied sack and peaked hood are full volumes; the coarse seam is modeled.
  lathed(p,'straw',[[0,.28],[.22,.30],[.305,.40],[.355,.57],[.397,.715],[.348,.838],[.23,.914],[.095,.936],[0,.938]],.012,1,.85,.035);
  p.link('stitch',vec(.18,.352,.256),vec(.26,.813,.217),.013,5);
  for(let i=0;i<5;i++){
    const y=.372+i*.108,x=.212+i*.012;
    p.link('strawLight',vec(x-.024,y-.011,y<.50?.255:.293),vec(x+.023,y+.016,y<.50?.264:.298),.009,5);
  }
  p.loop('rope',0,.335,.012,.263,.019);p.loop('rope',0,.364,.012,.288,.016);
  p.box('patch',.175,.154,.012,-.223,.434,.214,.21,-.28);
  for(const x of [-.255,-.198])for(const y of [.372,.488]) p.link('strawLight',vec(x-.008,y,.225),vec(x+.014,y+.019,.229),.008,4);

  // Splayed cut reeds give the sleeve bundles a recognizably hand-stuffed edge.
  for(const side of [-1,1]) {
    const y=side<0?.705:.817;
    p.link('timber',vec(side*.20,.75,-.022),vec(side*.733,y,-.039),.072,7);
    const r=prng(side<0?616:926);
    for(let i=0;i<15;i++){
      const a=i/15*Math.PI*2,sh=.009+r()*.015,dx=.55+r()*.075,tip=.706+r()*.133;
      const dy=Math.cos(a)*(.050+r()*.030),dz=Math.sin(a)*(.039+r()*.071);
      p.link(i%3?'reeds':'reedTips',vec(side*dx,y+dy,-.036+dz),vec(side*tip,y+dy*1.88+(r()-.5)*.065,-.028+dz*1.75),sh,4);
    }
    for(let i=0;i<3;i++)p.loop('rope',side*(.487+i*.038),y,-.034,.101,.020,0,Math.PI/2);
    p.cord('rope',vec(side*.565,y-.052,-.018),vec(side*.613,y-.203,.036),.035,.017);
  }
  for(let i=0;i<7;i++){
    const a=i/7*Math.PI*2;
    p.link(i%3?'reeds':'reedTips',vec(Math.cos(a)*.20,.363,Math.sin(a)*.19),vec(Math.cos(a)*.28,.252-(i%3)*.014,Math.sin(a)*.25),.018,4);
  }

  lathed(p,'strawLight',[[0,.958],[.124,.967],[.194,1.047],[.248,1.151],[.251,1.263],[.208,1.388],[.134,1.459],[.063,1.52],[.043,1.576],[0,1.594]],.013,1.02,.87,-.101);
  p.cyl('strawDark',.173,.149,.086,.007,.997,.017,9);
  for(let i=0;i<3;i++)p.loop('rope',.008,.964+i*.029,.015,.163+i*.005,.013);
  p.loop('rope',.149,1.523,.013,.053,.012,Math.PI/2,0,-.10);
  p.cord('rope',vec(.182,1.518,.018),vec(.253,1.434,.087),.036,.014);
  // Sewn marks explicitly signal a prop, not a person or decorative mannequin.
  for(const x of [-.06,.114]) {
    p.link('stitch',vec(x-.025,1.210,.213),vec(x+.026,1.266,.225),.016,5);
    p.link('stitch',vec(x-.029,1.260,.216),vec(x+.028,1.213,.223),.015,5);
  }
  p.link('stitch',vec(-.04,1.120,.206),vec(.086,1.122,.214),.010,5);
  for(let i=0;i<5;i++){
    const x=-.045+i*.029;
    p.link('stitch',vec(x,1.100+(i%2)*.008,.213),vec(x+.01,1.138,.217),.009,4);
  }
  dartboard(p,-.026,.612,.302,.304);
}

function plateTarget(p) {
  lathed(p,'cloth',[[0,.27],[.231,.315],[.301,.44],[.323,.712],[.373,.844],[.252,.941],[0,.958]],.023,1,.80);
  p.box('stitch',.60,.119,.107,0,.402,.232,-.07);
  p.box('edge',.15,.116,.065,-.185,.408,.277,-.07);
  p.box('iron',.099,.061,.07,-.185,.410,.286,-.07);
  shaped(p,'iron',[[-.381,.822],[-.264,.968],[.282,.951],[.390,.820],[.318,.505],[.14,.349],[-.122,.338],[-.318,.462]],.160,.102,.031);
  shaped(p,'steel',[[-.337,.815],[-.247,.922],[.26,.919],[.343,.816],[.286,.515],[.124,.386],[-.114,.376],[-.278,.486]],.264,.059,.020);
  shaped(p,'edge',[[-.316,.807],[-.245,.910],[.249,.900],[.325,.816],[.284,.777],[.223,.852],[-.213,.858],[-.285,.771]],.332,.022,.008);
  for(const s of [-1,1])for(const y of [.504,.795,.847])bRivet(s*(y>.6?.262:.227),y,.351,.027);
  function bRivet(x,y,z,r){p.cyl('rivet',r,r*.99,.027,x,y,z,7,Math.PI/2);}
  p.link('oxide',vec(.283,.708,.348),vec(.168,.757,.351),.013,4);
  p.link('edge',vec(-.219,.522,.347),vec(-.143,.551,.349),.013,4);

  // Uneven pauldron stacks (old forge offcuts) give the second target its own silhouette.
  for(const s of [-1,1]) {
    p.link('timber',vec(s*.202,.8,-.051),vec(s*.704,.68,-.059),.091,7);
    p.link('wood',vec(s*.603,.71,-.055),vec(s*.72,.432,.029),.062,7);
    const big=s===-1,k=big?1:.83,h=big?.028:-.054;
    p.link('wood',vec(s*.27,.805,.202),vec(s*.49,.787+h,.16),.052,4);
    p.box('oxide',.099,.071,.039,s*.362,.789+h*.45,.237,s*.13);
    const poly=(pts)=>pts.map(([x,y])=>[s*(.39+x*k),h+y]);
    shaped(p,'iron',poly([[-.04,.753],[.056,.985],[.210,1.043],[.369,.956],[.430,.730],[.295,.648],[.082,.669]]),-.095,.263,.025);
    shaped(p,'steel',poly([[-.011,.781],[.056,.943],[.198,1.014],[.343,.926],[.394,.768],[.280,.722],[.064,.733]]),.171,.042,.019);
    shaped(p,'edge',poly([[.022,.879],[.057,.947],[.203,1.014],[.341,.926],[.356,.88],[.197,.964],[.071,.903]]),.218,.016,.008);
    shaped(p,'steel',poly([[.049,.71],[.31,.736],[.352,.666],[.305,.597],[.113,.601],[.062,.617]]),.15,.053,.016);
    for(const [x,y] of [[.077,.839],[.298,.825],[.269,.661]])bRivet(s*(.39+x*k),y+h,.241,.025);
    p.box('oxide',.081,.024,.017,s*(.39+.249*k),.753+h,.235,s*.27);
  }
  // Capped helm, banded brow and slotted steel face over an obvious cloth filler.
  p.cyl('strawDark',.134,.124,.126,0,1.001,-.015,9);
  p.loop('rope',0,1.015,-.011,.142,.014);
  lathed(p,'steel',[[0,1.282],[.274,1.288],[.273,1.428],[.217,1.522],[.145,1.581],[.058,1.608],[0,1.611]],-.012,1,.91);
  p.cyl('strawDark',.230,.184,.299,0,1.137,-.014,9);
  p.add(new T.CylinderGeometry(.284,.302,.056,12), 'edge',0,1.300,-.012,0,0,-.015,vec(1,1,.92));
  p.box('iron',.414,.081,.105,0,1.241,.214,-.025);
  shaped(p,'steel',[[-.212,1.218],[-.087,1.207],[-.065,1.158],[.056,1.167],[.092,1.211],[.218,1.229],[.175,1.077],[.055,1.047],[-.064,1.046],[-.155,1.075]],.187,.056,.015);
  for (let i=0;i<3;i++)p.box('iron',.024,.063,.012,-.058+i*.053,1.115,.259,(1-i)*.12);
  for (const x of [-.174,.172])bRivet(x,1.292,.249,.024);
  p.box('edge',.045,.169,.058,0,1.386,.218,-.055);
  dartboard(p,0,.604,.358,.248,{armored:true});
}

function makeDummy(where,index,mats,face) {
  const obj = new T.Group();
  obj.name = index === 1 ? 'Armored Training Dummy' : index === 2 ? 'Rope-Lashed Training Dummy' : 'Straw Training Dummy';
  obj.position.copy(where);obj.rotation.y=face+(index===1?-.075:.08);
  const armored=index===1, palette=dummyMaterials(mats), b=forms(obj,palette);
  baseJoinery(b);
  const targetPivot=new T.Group();targetPivot.name='Spring-loaded assembly';targetPivot.position.y=1.02;obj.add(targetPivot);
  const p=forms(targetPivot,palette);
  // A visible spring sits on the joint; only the upper assembly rocks on impact.
  p.cyl('wood',.075,.098,1.142,0,.529,0,8);
  for(let i=0;i<3;i++)p.loop('iron',0,.072+i*.039,0,.127,.015);
  p.cyl('edge',.140,.140,.038,0,.206,0,8);
  if(armored)plateTarget(p);else strawTarget(p);
  p.end();b.end();

  const targetMark=new T.Mesh(new T.RingGeometry(.54,.58,26),
    new T.MeshBasicMaterial({color:0xd9af68,side:T.DoubleSide,transparent:true,opacity:.0,depthWrite:false}));
  targetMark.name='Training contact ring';targetMark.rotation.x=-Math.PI/2;targetMark.position.y=.035;targetMark.visible=false;obj.add(targetMark);
  const flashHalo=new T.Mesh(new T.RingGeometry(.20,.34,18),
    new T.MeshBasicMaterial({color:0xffcc79,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide}));
  flashHalo.name='Localized target impact';flashHalo.position.set(armored?0:-.026,.61,.525);flashHalo.visible=false;targetPivot.add(flashHalo);
  // Decorative planes are never aim targets, even during their visible phase.
  targetMark.raycast=flashHalo.raycast=()=>{};
  obj.userData.arm=targetPivot;obj.userData.ring=targetMark;
  const hpMax=armored?400:300;
  return {name:obj.name,obj,home:where.clone(),training:true,hpMax,hp:hpMax,baseScale:1,xp:0,lootable:false,
    boss:false,engaged:false,ai:'practice',at:0,flash:0,hitDone:false,cool:0,wander:0,dest:null,
    practice:{pivot:targetPivot,halo:flashHalo,ring:targetMark,impulse:0,regenDelay:0,regenCredit:0,t:8}};
}

function boardLettering(yard, ground, x, y, z) {
  const c=globalThis.document?.createElement?.('canvas');
  const ctx=c?.getContext?.('2d');
  if(!ctx)return;
  c.width=512;c.height=128;
  ctx.clearRect(0,0,512,128);
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='bold 57px Georgia, serif';ctx.lineWidth=6;ctx.strokeStyle='#241c16';ctx.fillStyle='#e4c590';
  ctx.strokeText('PRACTICE',256,63);ctx.fillText('PRACTICE',256,63);
  ctx.strokeStyle='#ba955e';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(62,106);ctx.lineTo(450,106);ctx.stroke();
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const lettering=new T.Mesh(new T.PlaneGeometry(1.63,.4),new T.MeshStandardMaterial({
    map, color:0xffeac7, transparent:true,alphaTest:.32,roughness:.96,depthWrite:false}));
  lettering.position.set(x,ground(x,z)+y,z+.109);lettering.name='Practice-yard sign lettering';yard.add(lettering);
}

export function buildAjolTrainingYard(positions,{groundY,face=0,origin=null}={}) {
  if(!Array.isArray(positions)||!positions.length)throw Error('Provide a ground position for each practice target.');
  // Nearest-walkable search can return the same tile for both preferred points.
  const distinct=[];
  for(const src of positions){
    const p=src.clone();
    if(!distinct.some(a=>Math.hypot(a.x-p.x,a.z-p.z)<1.2))distinct.push(p);
  }
  const c=Math.cos(face),sn=Math.sin(face);
  const localX=p=>p.x*c-p.z*sn;
  const sorted=distinct.slice(0,3).sort((a,b)=>localX(a)-localX(b));
  const yard=new T.Group();yard.name='A’jol practice yard';
  yard.position.copy(origin||sorted[0].clone().lerp(sorted.at(-1),.5));yard.rotation.y=face;
  const toLocal=p=>{const x=p.x-yard.position.x,z=p.z-yard.position.z;return [x*c-z*sn,x*sn+z*c];};
  const mats=materials();
  const dummies=sorted.map((v,i)=>makeDummy(v,i,mats,face));
  const localGround=(x,z)=>groundY ? groundY({x:yard.position.x+x*c+z*sn,z:yard.position.z-x*sn+z*c})-yard.position.y : 0;
  const range=Math.min(4.7,Math.max(3.15,1.95+(localX(sorted.at(-1))-localX(sorted[0]))/2));
  // Footings are local to the oriented yard; the entrance stays open.
  yard.userData.hubSolids=dummies.map(d=>{const [x,z]=toLocal(d.home);return {x,z,r:.51};});
  yard.userData.approach=yard.position.clone().add(vec(2.9*sn,0,2.9*c));
  yard.userData.lookAt=yard.position.clone().add(vec(.85*sn,1.2,.85*c));
  const solid=(x,z,r)=>yard.userData.hubSolids.push({x,z,r});
  const b=forms(yard,mats,{casts:false});
  const g=(x,z)=>localGround(x,z);
  const rnd=prng(761018);
  // A shallow, irregular circular apron follows the authored ground, with
  // subtle mottled spots rather than a floating rectangular platform.
  const groundPatch=(x,z,rx,rz,yLift,key,n=13)=>{
    const y=g(x,z)+yLift,v=[x,y,z],uv=[.5,.5],ix=[];
    for(let i=0;i<n;i++){
      const a=(i/n)*Math.PI*2,warp=.88+rnd()*.2,px=x+Math.cos(a)*rx*warp,pz=z+Math.sin(a)*rz*warp;
      v.push(px,g(px,pz)+yLift,pz);uv.push((Math.cos(a)+1)*.5,(Math.sin(a)+1)*.5);
      ix.push(0,(i+1)%n+1,i+1);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(ix);geo.computeVertexNormals();b.add(geo,key);
  };
  // An irregular, feathered mud apron sits on the ground instead of looking
  // like a raised platform. Packed hoof/chip marks only sit along the dry lane.
  const segments=32,rings=9,v=[0,g(0,.34)+.037,.34],col=[],alpha=[.94],ind=[];
  const earth=new T.Color();earth.setHex(0x776448);col.push(earth.r,earth.g,earth.b);
  for(let ring=1;ring<=rings;ring++)for(let i=0;i<segments;i++){
    const a=i/segments*Math.PI*2,r=ring/rings;
    const contour=1+Math.sin(a*3+.6)*.09+Math.cos(a*7)*.035;
    const x=Math.cos(a)*(range+.14)*r*contour,z=.34+Math.sin(a)*2.4*r*contour;
    v.push(x,g(x,z)+.035,z);
    earth.setHex(i%9<3?0x7a6650:i%7<2?0x6f5e49:0x7d6a50).multiplyScalar(.91+rnd()*.16);
    col.push(earth.r,earth.g,earth.b);
    alpha.push(r>.76?(1-r)/.24:.9);
    const j=1+(ring-1)*segments+i,k=1+(ring-1)*segments+(i+1)%segments;
    if(ring===1)ind.push(0,k,j); else ind.push(j-segments,k,j,j-segments,k-segments,k);
  }
  const profile=new T.BufferGeometry();profile.setIndex(ind);
  profile.setAttribute('position',new T.Float32BufferAttribute(v,3));
  profile.setAttribute('color',new T.Float32BufferAttribute(col.flatMap((n,i)=>i%3===2?[n,alpha[(i-2)/3]]:[n]),4));
  profile.computeVertexNormals();
  const apron=new T.Mesh(profile,new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,transparent:true,depthWrite:false,roughness:1}));
  apron.name='Feathered sparring ground';apron.receiveShadow=true;apron.renderOrder=-1;yard.add(apron);
  for(let i=0;i<32;i++){
    const x=(rnd()-.5)*(range*1.46),z=.16+(rnd()-.5)*2.74;
    if(i<20)groundPatch(x,z,.075+rnd()*.20,.05+rnd()*.12,.050,i%3?'dirtWarm':'darkMud',7);
    else b.stone(i%3?'paving':'darkMud',.046+rnd()*.045,x,g(x,z)+.049,z,1.25,.27,1);
  }
  // Each sleeper gets a ground-hugging contact shadow, reinforced with flat
  // stones that seat the cross-brace into mud on both sides of the slope.
  const contact=new T.MeshBasicMaterial({color:0x211916,vertexColors:true,transparent:true,depthWrite:false});
  for(const d of dummies){
    const [x,z]=toLocal(d.home),pos=[x,g(x,z)+.069,z],rgba=[1,1,1,.73],ix=[];
    for(let j=0;j<16;j++){
      const a=j/16*Math.PI*2,px=x+Math.cos(a)*.69,pz=z+Math.sin(a)*.58;
      pos.push(px,g(px,pz)+.065,pz);rgba.push(1,1,1,0);ix.push(0,(j+1)%16+1,j+1);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(rgba,4));geo.setIndex(ix);
    const shadow=new T.Mesh(geo,contact);shadow.name='Sleeper contact';shadow.renderOrder=1;yard.add(shadow);
    for(const [dx,dz,r] of [[-.36,-.24,.21],[.41,-.16,.22],[-.30,.26,.19],[.34,.27,.21]])
      b.stone('paving',r,x+dx,g(x+dx,z+dz)+.023,z+dz,1.2,.35,.89);
  }
  // Stagger the path stones into the bare approach; low enough to walk over.
  for(let i=0;i<8;i++){
    const x=-.42+(i%2)*.71+Math.sin(i*7.1)*.19,z=1.48+(i/2|0)*.46;
    b.stone('paving',.22+i%3*.04,x,g(x,z)+.035,z,1.20,.16,1.06);
  }
  for(const s of [-1,1]) {
    const x=s*range;
    for(const z of [-1.85,-.32,.96]){
      const y=g(x,z);
      solid(x,z,.15);
      b.cyl('timber',.078,.125,1.05,x,y+.51,z,7);
      b.cyl('endgrain',.088,.087,.045,x,y+1.052,z,7);
      b.cyl('iron',.102,.101,.032,x,y+.78,z,8);
      for(let i=0;i<3;i++) b.loop('rope',x,y+.68+i*.026,z,.101,.015);
    }
    for(const [z0,z1] of [[-1.85,-.32],[-.32,.96]]) b.cord('rope',vec(x,g(x,z0)+.736,z0),vec(x,g(x,z1)+.736,z1),.12);
    // Wood and brass covered lanterns aimed toward the open training lane.
    const z=.89,y=g(x+.05,z);
    b.link('iron',vec(x,y+1.03,z),vec(x-s*.22,y+1.25,z),.022);
    const X=x-s*.22,Y=y+.99;
    b.box('amber',.126,.215,.125,X,Y,z);
    b.box('iron',.205,.05,.202,X,Y-.134,z);
    b.cyl('iron',.047,.158,.122,X,Y+.151,z,4);
    for(const i of [-1,1])for(const j of [-1,1])b.box('iron',.023,.237,.022,X+i*.077,Y,z+j*.078);
    b.stone('moss',.2,x+.10,y+.035,z-.16,1.25,.42,1.15);
  }
  // A repaired split-rail back: slight variations in feet/angles instead of
  // uniformly placed palisades. Props group doesn't cast costly hub shadows.
  for(let i=0;i<8;i++){
    const x=-range+i/7*(2*range),z=-1.95+.05*Math.cos(i*1.2),y=g(x,z);
    solid(x,z,.20);
    if(i<7)solid(x+range/7,z,.20);
    b.cyl(i%3?'wood':'timber',.062,.103,1.13,x,y+.53,z,7,0,Math.sin(i*5)*.038);
    if(i<7){
      const dx=2*range/7;
      for(let j=0;j<2;j++)b.link(i%2?'wood':'timber',vec(x,y+.42+j*.41,z),vec(x+dx,g(x+dx,z)+.36+j*.41,z),.057,5);
    }
  }
  // Yard supplies: replacement canvases, barrel and a low rack of practice staves.
  const bx=-(range-.55),bz=-1.25,by=g(bx,bz);
  solid(bx,bz,.33);
  b.cyl('wood',.30,.30,.79,bx,by+.43,bz,10);
  b.cyl('timber',.318,.32,.45,bx,by+.45,bz,10);
  for(const y of [.19,.68]) b.cyl('iron',.327,.329,.06,bx,by+y,bz,10);
  b.cyl('endgrain',.285,.28,.053,bx,by+.83,bz,11);
  for(let i=0;i<6;i++){
    const x=bx+Math.sin(i/6*Math.PI*2)*.27,z=bz+Math.cos(i/6*Math.PI*2)*.27;
    b.link('char',vec(x,by+.12,z),vec(x*.98+bx*.02,by+.79,z*.98+bz*.02),.010,4);
  }
  const tx=range-.76,tz=-1.28,ty=g(tx,tz);
  solid(tx-.27,tz,.24);solid(tx+.27,tz,.24);
  b.box('timber',1.03,.095,.40,tx,ty+.46,tz,0,-.08);
  b.box('wood',.12,.46,.29,tx-.40,ty+.225,tz,0,.05);b.box('wood',.12,.46,.29,tx+.40,ty+.225,tz,0,-.07);
  for(let i=0;i<4;i++){
    const x=tx-.35+i*.23;
    b.link(i%2?'endgrain':'timber',vec(x,ty+.09,tz+.27),vec(x+.098,ty+1.22+i%3*.17,tz-.05),.032);
    b.loop('rope',x+.064,ty+.92,tz+.058,.036,.009);
  }
  b.box('cloth',.34,.10,.28,tx+.09,ty+.548,tz,.03,.17);
  b.box('rope',.32,.021,.26,tx+.09,ty+.612,tz,.03,.14);
  const sx=0,sz=-1.72,sy=g(sx,sz);
  for(const x of [-.60,.60])b.cyl('timber',.074,.097,1.52,sx+x,sy+.73,sz,7);
  b.box('wood',1.75,.424,.19,sx,sy+1.21,sz,.018);
  b.box('endgrain',1.63,.055,.207,sx,sy+1.425,sz,.018);
  for (let i=0;i<2;i++) for (const x of [-.733,.738]) b.cyl('rivet',.033,.033,.023,sx+x,sy+1.08+i*.22,sz+.106,7,Math.PI/2);
  b.end();
  const laneLight=new T.PointLight(0xffc682,6.0,5.1,2);laneLight.name='Warm light over the practice lane';laneLight.position.set(.16,1.75,1.6);yard.add(laneLight);
  boardLettering(yard,g,sx,1.24,sz);
  return {group:yard,dummies};
}

export function hitAjolTrainingDummy(dummy, damage) {
  if(!dummy?.training||!Number.isFinite(damage)||damage<=0)return false;
  const p=dummy.practice;
  dummy.hp=Math.max(1,dummy.hp-damage);
  p.regenDelay=.29;
  p.regenCredit=0;
  p.t=0;
  p.impulse=Math.min(.19,.085+damage*.0012);
  p.halo.visible=true;p.halo.material.opacity=.48;
  return true;
}

export function tickAjolTrainingDummy(dummy, dt) {
  if(!dummy?.training||!Number.isFinite(dt)||dt<0)return false;
  const p=dummy.practice,pre=dummy.hp;
  p.t+=dt;
  if(p.t<.42){
    p.pivot.rotation.x=-Math.sin(p.t*18)*Math.exp(-p.t*10)*p.impulse*1.31;
    p.pivot.rotation.z=Math.sin(p.t*23)*Math.exp(-p.t*11)*p.impulse*.4;
    p.halo.visible=true;p.halo.scale.setScalar(.71+p.t*1.3);p.halo.material.opacity=.54*Math.max(0,1-p.t/.22);
  }else{p.pivot.rotation.x=0;p.pivot.rotation.z=0;p.halo.visible=false;}
  const regenTime=Math.max(0,dt-p.regenDelay);
  p.regenDelay=Math.max(0,p.regenDelay-dt);
  if(regenTime>0&&dummy.hp<dummy.hpMax){
    p.regenCredit+=dummy.hpMax*3.8*regenTime;
    const whole=Math.floor(p.regenCredit);
    p.regenCredit-=whole;
    dummy.hp=Math.min(dummy.hpMax,dummy.hp+whole);
  }
  const opacity=dummy.engaged ? .67 : 0;
  p.ring.visible=opacity>0;
  p.ring.material.opacity=opacity;
  return dummy.hp!==pre;
}
