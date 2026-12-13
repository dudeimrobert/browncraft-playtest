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
function weather(b,key,x,y,z,w,h,seed) {
  const rnd=prng(seed);
  for(let i=0;i<8;i++) {
    const yy=y+(rnd()-.5)*h;
    const xx=x+(rnd()-.5)*w;
    b.box(key,w*(.095+rnd()*.28),.011+rnd()*.012,.004,xx,yy,z,(rnd()-.5)*.14);
  }
}
function dartboard(b,x,y,z,r,{armored=false}={}) {
  b.cyl('char',r+.02,r*.93,.12,x,y,z,12,Math.PI/2);
  b.cyl(armored?'steel':'endgrain',r*.97,r*.97,.045,x,y,z+.068,14,Math.PI/2);
  b.cyl('bull',r*.68,r*.70,.012,x,y,z+.095,14,Math.PI/2);
  b.cyl('ochre',r*.47,r*.48,.013,x,y,z+.103,14,Math.PI/2);
  b.cyl('umber',r*.23,r*.24,.015,x,y,z+.111,12,Math.PI/2);
  for(let i=0;i<8;i++) {
    const a=i/8*Math.PI*2;
    b.cyl(armored?'rivet':'wood',.031,.037,.022,x+Math.cos(a)*r*.82,y+Math.sin(a)*r*.82,z+.104,6,Math.PI/2);
  }
  weather(b,armored?'iron':'stitch',x,y,z+.12,r*1.1,r*1.16,515);
}

function makeDummy(where,index,mats,face) {
  const obj = new T.Group();
  obj.name = index === 1 ? 'Armored Training Dummy' : index === 2 ? 'Rope-Lashed Training Dummy' : 'Straw Training Dummy';
  obj.position.copy(where);obj.rotation.y=face+(index===1?-.075:.08);
  const armored=index===1, b=forms(obj,mats);
  // Bog sleepers form a four-point brace. Tie-down nails catch the light.
  b.box('char',.94,.10,.76,0,.056,0);
  b.box('wood',1.02,.16,.26,0,.146,0,.012);
  b.box('timber',.23,.15,.88,0,.146,0,.008,.03);
  b.cyl('timber',.104,.145,1.24,0,.69,0,8);
  b.cyl('iron',.148,.146,.09,0,.28,0,8);
  b.cyl('iron',.127,.126,.085,0,.99,0,8);
  for (const [x,z] of [[-.37,0],[.40,0],[0,-.33],[0,.33]]) b.cyl('rivet',.027,.035,.023,x,.229,z,7);
  for(const x of [-.42,.42])b.link('wood',vec(x,.27,0),vec(0,.76,0),.057);
  for(let i=0;i<3;i++) b.loop('rope',0,1.17+i*.032,0,.116,.021);
  const targetPivot=new T.Group();targetPivot.name='Spring-loaded assembly';targetPivot.position.y=1.02;obj.add(targetPivot);
  const p=forms(targetPivot,mats);
  // Body and arms are one rocking assembly so the feet stay planted when struck.
  p.cyl('wood',.071,.10,1.64,0,.73,0,8);
  p.cyl(armored?'char':'strawDark',.34,.29,.60,0,.57,0,9);
  p.cyl(armored?'cloth':'straw',.36,.32,.35,0,.61,.005,9);
  p.cyl('char',.351,.339,.074,0,.34,0,9);
  for(let n=0;n<3;n++){p.loop('rope',0,.76+n*.035,0,.355,.014);p.loop('rope',0,.38+n*.032,0,.33,.015);}
  for(const s of [-1,1]){
    p.link('timber',vec(s*.08,.78,.00),vec(s*.69,.68,-.055),.079,8);
    p.link('wood',vec(s*.58,.70,-.045),vec(s*.72,.49,.01),.058,7);
    for(let i=0;i<3;i++) p.loop('rope',s*(.42+i*.04),.72,-.035,.084,.017,0,Math.PI/2);
    p.cyl('endgrain',.078,.080,.022,s*.699,.68,-.055,7,0,Math.PI/2);
  }
  p.cyl('endgrain',.09,.108,.22,0,.96,0,8);
  if(armored){
    // Riveted salvaged breast and brow plates, painted with an ochre target.
    const jacket=new T.Shape();
    jacket.moveTo(-.34,.83);jacket.lineTo(-.24,.92);jacket.lineTo(.24,.92);jacket.lineTo(.35,.81);
    jacket.lineTo(.28,.45);jacket.lineTo(.10,.31);jacket.lineTo(-.11,.31);jacket.lineTo(-.29,.47);jacket.closePath();
    p.add(new T.ExtrudeGeometry(jacket,{depth:.060,bevelEnabled:true,bevelThickness:.027,bevelSize:.024,bevelSegments:1,steps:1}), 'steel',0,0,.22);
    for(const x of [-.238,.238]) for(const y of [.81,.48]) p.cyl('rivet',.025,.028,.032,x,y,.307,7,Math.PI/2);
    p.box('iron',.56,.045,.086,0,.414,.271,-.04);
    p.cyl('strawDark',.207,.197,.39,0,1.193,.011,10);
    p.cyl('steel',.23,.247,.24,0,1.335,.019,10);
    p.cyl('iron',.248,.258,.052,0,1.216,.024,10);
    p.add(new T.SphereGeometry(.225,10,6,0,2*Math.PI,0,Math.PI*.50),'steel',0,1.407,.020,0,0,0,vec(1,.50,1));
    p.box('iron',.366,.034,.102,0,1.252,.225);
    for(const x of [-.105,.105]) p.cyl('rivet',.023,.025,.025,x,1.329,.248,6,Math.PI/2);
    p.box('rivet',.034,.168,.073,0,1.376,.23,.04);
    dartboard(p,0,.628,.3,.246,{armored:true});
  } else {
    // A sewn hood filled with reeds and guarded by a salvage plank bullseye.
    p.add(new T.SphereGeometry(.261,11,8),'straw',0,1.205,.02,0,0,-.085,vec(.88,1.12,.79));
    p.cyl('strawDark',.15,.176,.085,0,.966,.016,9);
    for(let n=0;n<3;n++)p.loop('rope',0,.96+n*.023,.015,.158,.013);
    for(const x of [-.079,.082]){
      p.link('stitch',vec(x-.028,1.230,.204),vec(x+.027,1.281,.205),.014);
      p.link('stitch',vec(x-.029,1.275,.205),vec(x+.027,1.230,.205),.013);
    }
    for(let i=0;i<5;i++){
      const x=-.071+i*.034;
      p.link('stitch',vec(x,1.144-Math.cos(i)*.005,.206),vec(x+.012,1.166-Math.cos(i)*.006,.207),.007,4);
    }
    for(let i=0;i<9;i++){
      const theta=i/9*Math.PI*2;
      const x=Math.cos(theta)*.307,z=Math.sin(theta)*.287;
      p.link(i%3?'straw':'strawDark',vec(x,.45,z),vec(x*.97,.28,z*1.2),.014,4);
    }
    dartboard(p,0,.592,.3,.286);
  }
  p.end();b.end();

  const targetMark=new T.Mesh(new T.RingGeometry(.54,.58,26),
    new T.MeshBasicMaterial({color:0xd9af68,side:T.DoubleSide,transparent:true,opacity:.0,depthWrite:false}));
  targetMark.name='Training contact ring';targetMark.rotation.x=-Math.PI/2;targetMark.position.y=.035;targetMark.visible=false;obj.add(targetMark);
  const flashHalo=new T.Mesh(new T.RingGeometry(.20,.34,18),
    new T.MeshBasicMaterial({color:0xffcc79,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide}));
  flashHalo.name='Localized target impact';flashHalo.position.set(0,.61,.51);flashHalo.visible=false;targetPivot.add(flashHalo);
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

export function buildAjolTrainingYard(positions,{groundY,face=0}={}) {
  if(!Array.isArray(positions)||!positions.length)throw Error('Provide a ground position for each practice target.');
  // Nearest-walkable search can return the same tile for both preferred points.
  const distinct=[];
  for(const src of positions){
    const p=src.clone();
    if(!distinct.some(a=>Math.hypot(a.x-p.x,a.z-p.z)<1.2))distinct.push(p);
  }
  const sorted=distinct.slice(0,3).sort((a,b)=>a.x-b.x);
  const yard=new T.Group();yard.name='A’jol practice yard';yard.position.copy(sorted[0]).lerp(sorted[sorted.length-1],.5);
  const mats=materials();
  const dummies=sorted.map((v,i)=>makeDummy(v,i,mats,face));
  const localGround=(x,z)=>groundY ? groundY({x:yard.position.x+x,z:yard.position.z+z})-yard.position.y : 0;
  const range=Math.min(4.7,Math.max(3.15,1.95+(sorted.at(-1).x-sorted[0].x)/2));
  // Physics is deliberately local to objects with a substantial footprint.
  // Stepping stones and the open southern approach remain freely walkable.
  yard.userData.hubSolids=dummies.map(d=>({x:d.home.x-yard.position.x,z:d.home.z-yard.position.z,r:.41}));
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
  // Sample the underlying hillside in subdivisions so the surface doesn't bridge dunes.
  const w=2*(range+.23),d=4.3,zMid=.23,profile=new T.PlaneGeometry(w,d,10,8);
  profile.rotateX(-Math.PI/2);
  const xyz=profile.attributes.position,index=profile.index.array,colors=new Float32Array(xyz.count*3);
  const earth=new T.Color();
  for(let i=0;i<xyz.count;i++){
    const x=xyz.getX(i),z=xyz.getZ(i)+zMid;
    xyz.setY(i,g(x,z)+.039);xyz.setZ(i,z);
    earth.setHex((i%13<5)?0x7d674b:(i%17<6)?0x8d7451:0x746049);
    colors.set([earth.r,earth.g,earth.b],i*3);
  }
  const inside=(id)=>Math.pow(Math.abs(xyz.getX(id))/(w*.5),2.7)+Math.pow(Math.abs(xyz.getZ(id)-zMid)/(d*.5),2.2)<=1.13;
  const keep=[];
  for(let i=0;i<index.length;i+=3) if(inside(index[i])&&inside(index[i+1])&&inside(index[i+2]))keep.push(index[i],index[i+1],index[i+2]);
  profile.setIndex(keep);profile.setAttribute('color',new T.BufferAttribute(colors,3));profile.computeVertexNormals();
  const apron=new T.Mesh(profile,new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:1}));apron.name='Worn sparring ground';apron.receiveShadow=true;yard.add(apron);
  for(let i=0;i<22;i++){
    const x=(rnd()-.5)*(range*1.5),z=.2+(rnd()-.5)*3.25;
    groundPatch(x,z,.09+rnd()*.28,.065+rnd()*.13,.054,i%2?'dirtWarm':'darkMud',6);
  }
  // Uneven stepping stones fan towards the open southern approach, keeping
  // every obstacle out of the central lane between the player and target.
  for(let i=0;i<8;i++){
    const x=-.87+i%3*.48+Math.sin(i*7.1)*.14,z=1.48+(i/3|0)*.39;
    b.stone('paving',.25,x,g(x,z)+.01,z,1.20,.19,1.06);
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
