import {addBayouKeeper} from './bayou-stallkeepers.js';
import {dressBayouStall,bayouFireflies,bayouLightPools,bayouWaterGlints} from './bayou-atelier.js';
import * as T from 'three';
import {cutGulletDryWell,GULLET_HATCH} from './bayou-stairwell.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// The Gullet shares the authored Stillwater boarding deck. Model dimensions
// are world units relative to the deck surface at grid (24,15), y=1.05.
export const BAYOU_DECK=Object.freeze({minX:-14.65,maxX:14.65,minZ:-6.16,maxZ:6.14});
export const BAYOU_STALL_LAYOUT=Object.freeze([
  {id:'exchange',name:'Dock Register', sign:'DOCK REGISTER', plaque:'THE EXCHANGE', x:-10.2,z:-3.6,side:1,radius:2.65},
  {id:'supplies',name:'Towpath Provisions', sign:'TOWPATH',plaque:'PROVISIONS',x:-5.25,z:-3.52,side:1,radius:2.62},
  {id:'salvage',name:'Hook & Rivet', sign:'HOOK & RIVET',plaque:'SALVAGE',x:-.3,z:4.25,side:-1,radius:2.47},
  {id:'charms',name:'Reed Reliquary', sign:'REED RELIQUARY',plaque:'CHARMS & TONICS',x:4.8,z:-3.58,side:1,radius:2.57},
  {id:'ledger',name:'The Silt Ledger', sign:'SILT LEDGER',plaque:'RARE LOTS',x:10.55,z:-3.52,side:1,radius:2.60}
].map(Object.freeze));
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const up=V(0,1,0),tau=Math.PI*2;
const group=(p,name,x=0,y=0,z=0)=>{
 const g=new T.Group();g.name=name;g.position.set(x,y,z);p.add(g);return g;
};
const M=(color,o={})=>new T.MeshStandardMaterial({color,roughness:.89,...o});
const mark=(c,o={})=>new T.MeshBasicMaterial({color:c,...o});
const seeded=(seed)=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
function swatch(color,type) {
 const c=new T.Color(color).convertLinearToSRGB(), n=64, d=new Uint8Array(n*n*4),r=seeded(color^0xB0A7);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  // Interrupted lengthwise grain, with fiber curving around one dark knot.
  // No world-space random flicker: every copy of the material is repeatable.
  const dx=x-23,dy=y-36,knot=Math.exp(-(dx*dx/107+dy*dy/22));
  const fold=.90*Math.sin(x*.078)+.27*Math.sin(x*.23+.54*Math.sin(y*.13))+knot*3.1;
  const drift=Math.sin(y*.72+fold),scratch=Math.sin(y*1.63+fold*.81);
  const rift=Math.sin(y*.28+fold*.38)>.92&&Math.sin(x*.14+y*.09)>.15?.044:0;
  let k;
  if(type==='wood'||type==='deck')k=.92+drift*.054+scratch*.027+r()*.08-rift-knot*.077;
  else if(type==='hull')k=.84+drift*.050+scratch*.023+r()*.12-knot*.046+.055*Math.sin(y*.22);
  else if(type==='metal')k=.88+.105*r()+.09*Math.sin(x*.09+y*.23)+(y%14===0?.12:0);
  else if(type==='cloth'||type==='awning'){
   k=.90+r()*.095-(x%3===1||y%3===1?.048:0);
   if(type==='awning'){
     // Selvedge, broken stitch, and faded rain trails on UV-aligned fabric.
     const edge=Math.min(x,n-1-x),front=n-1-y;
     const seam=(edge===2&&y%6<4)||(front===3&&x%6<4);
     const runoff=Math.pow(Math.max(0,Math.sin(x*.373+.21*Math.sin(y*.13))),6);
     k+=.067*Math.sin(x*.159+y*.074)-.115*runoff*Math.sqrt(y/(n-1));
     k+=seam?.128:edge<2||front<2?-.14:0;
   }
 }
  else k=.89+r()*.17;
  const i=(y*n+x)*4;
  d[i]=Math.min(255,c.r*255*k);d[i+1]=Math.min(255,c.g*255*k);d[i+2]=Math.min(255,c.b*255*k);d[i+3]=255;
 }
 const t=new T.DataTexture(d,n,n);
 t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;t.anisotropy=2;
 return t;
}
function geo(pos,ix,uv){
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos.flat(),3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv?.flat()||pos.flatMap(([x,y,z])=>[x*.22+y*.16,z*.24+y*.22]),2));
 if(ix)g.setIndex(ix);g.computeVertexNormals();return g;
}
const mesh=(p,g,m,x=0,y=0,z=0)=>{
 const o=new T.Mesh(g,m);o.position.set(x,y,z);o.receiveShadow=true;
 p.add(o);return o;
};
const box=(p,m,w,h,d,x=0,y=0,z=0)=>mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z);
const cyl=(p,m,r1,r2,h,x,y,z,n=8)=>mesh(p,new T.CylinderGeometry(r1,r2,h,n),m,x,y,z);
const sphere=(p,m,r,x,y,z,sx=1,sy=1,sz=1,n=10)=>{
 let o=mesh(p,new T.SphereGeometry(r,n,6),m,x,y,z);o.scale.set(sx,sy,sz);return o;
};
const rod=(p,m,a,b,r=.05,n=7)=>{
 const dir=b.clone().sub(a),c=a.clone().lerp(b,.5),o=cyl(p,m,r,r,dir.length(),c.x,c.y,c.z,n);
 o.quaternion.setFromUnitVectors(up,dir.normalize());return o;
};
const arc=(p,m,v,r=.035,n=15)=>mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(v),n,r,5,false),m);
function batch(p){
 p.updateMatrixWorld(true);const map=new Map(),inv=p.matrixWorld.clone().invert(),orig=[];
 p.traverse(o=>{if(!o.isMesh)return;const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(inv.clone().multiply(o.matrixWorld));orig.push(o.geometry);const arr=map.get(o.material)||[];arr.push(g);map.set(o.material,arr);});
 p.clear();orig.forEach(x=>x.dispose());
 for(const [m,a] of map){const r=mergeGeometries(a);a.forEach(x=>x.dispose());if(!r)throw Error('Gullet material batch mismatch');mesh(p,r,m);}
}
function pennant(p,m,x,y,z,l=.35){
 mesh(p,geo([[x-.135,y,z],[x+.135,y,z],[x-.015,y-l,z+.05]],[0,1,2],[[0,1],[1,1],[.45,0]]),m);
}
function cloth(p,m,w,z0,z1,y0,y1,x=0,slump=.13){
 const v=[],u=[],ix=[],r=13,cols=9;
 for(let j=0;j<=r;j++)for(let i=0;i<=cols;i++){
  const t=i/cols,s=j/r;
  v.push([x+(t-.5)*w,y0+(y1-y0)*s-Math.sin(t*Math.PI)*Math.sin(s*Math.PI)*slump+Math.sin(t*Math.PI*8)*.032*s,z0+(z1-z0)*s]);
  u.push([t,s]);
  if(i<cols&&j<r){const a=j*(cols+1)+i;ix.push(a,a+1,a+cols+2,a,a+cols+2,a+cols+1);}
 }
 mesh(p,geo(v,ix,u),m);
}
function apron(p,m,w,base,z,x=0,span=12){
 // Folded, scalloped edge forms real silhouettes, with no collision.
 const points=[],uv=[],ix=[];
 for(let i=0;i<=span;i++){
  const u=i/span,sag=Math.abs(Math.sin(u*Math.PI*4));
  const offset=Math.sin(u*Math.PI*8);
  points.push([x+w*(u-.5),base,z],[x+w*(u-.5),base-.085-.090*sag,z+.026+offset*.029]);
  uv.push([u,.76],[u,.985]);
  if(i<span){const a=i*2;ix.push(a,a+1,a+2,a+2,a+1,a+3);}
 }
 mesh(p,geo(points,ix,uv),m);
}

function typeSign(p,text,sub,ink,w,h,x,y,z){
 const g=group(p,text,x,y,z);
 const c=typeof document==='object'?document.createElement('canvas'):null;
 if(!c)return g;
 c.width=512;c.height=256;const ctx=c.getContext('2d');
 ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.strokeStyle='#2d2118';ctx.lineWidth=7;ctx.fillStyle=ink;
 ctx.font='bold 67px Georgia, serif';ctx.strokeText(text,256,sub?106:128,465);ctx.fillText(text,256,sub?106:128,465);
 if(sub){
   ctx.font='800 34px sans-serif';ctx.lineWidth=5;
   ctx.strokeText(sub,256,183,465);ctx.fillText(sub,256,183,465);
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=2;
 const lit=mark(0xffffff,{map,transparent:true,alphaTest:.28,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
 mesh(g,new T.PlaneGeometry(w,h),lit);return g;
}
function label(p,m,labels,d,ink,width,w,h,x,y,z){
 box(p,m.dark,w,h,.15,x,y,z);
 box(p,m.trim,w-.09,.05,.06,x,y+h*.415,z+.08);
 box(p,m.trim,w-.09,.05,.06,x,y-h*.415,z+.08);
 for(const s of [-1,1])sphere(p,m.brass,.047,x+s*(w*.437),y,z+.10,1,1,.7,7);
 const s=typeSign(labels,d.sign,d.plaque,ink,width||w-.08,h,x,y,z+.089);
 return s;
}
function barrel(p,m,x,y,z,s=1,band=m.metal){
 const b=group(p,'Banded cargo cask',x,y,z);b.scale.setScalar(s);
 const profile=[[0,.02],[.33,.02],[.38,.15],[.416,.37],[.412,.68],[.36,.86],[.34,.91],[0,.91]].map(([r,h])=>new T.Vector2(r,h));
 mesh(b,new T.LatheGeometry(profile,11),m.board);
 for(const h of [.22,.69])cyl(b,band,.420,.418,.065,0,h,0,11);
 cyl(b,m.dark,.32,.32,.024,0,.916,0,11);
 for(let i=0;i<11;i++){const a=i/11*tau;
  rod(b,m.dark,V(Math.cos(a)*.362,.091,Math.sin(a)*.362),V(Math.cos(a)*.343,.905,Math.sin(a)*.343),.012,4);
 }
 cyl(b,m.brass,.058,.058,.025,.13,.94,.10,7);return b;
}
function crate(p,m,x,y,z,w=.65,h=.58,d=.58,a=.05){
 const g=group(p,'Slatted shipping crate',x,y,z);g.rotation.y=a;
 box(g,m.board,w,h,d,0,h/2);
 for(const s of [-1,1]){
  for(const f of [-1,1])box(g,m.trim,.075,h,.026,s*w*.44,h*.5,f*d*.5);
  for(const yy of [.12,h-.08])box(g,m.trough,w,.074,.038,0,yy,s*d*.511);
 }
 const l=box(g,m.dark,w*.9,.055,.058,0,h*.53,d*.526);l.rotation.z=-.47;
 return g;
}
function ropeCoil(p,m,x,y,z,s=1){
 const g=group(p,'Coiled rope',x,y,z);g.scale.setScalar(s);
 for(let i=0;i<3;i++){const o=mesh(g,new T.TorusGeometry(.19+i*.044,.038,5,15),m.rope,0,i*.017,0);o.rotation.x=Math.PI*.5;o.rotation.z=.12*i;}
 const e=mesh(g,new T.TorusGeometry(.123,.031,5,14,Math.PI*1.48),m.rope,.117,.04,.16);e.rotation.x=Math.PI*.5;e.rotation.z=.8;
}
function jar(p,m,x,y,z,r,h,mat,wide=false){
 const pts=[[0,0],[r*.76,0],[r,.13*h],[r,.53*h],[r*.79,.76*h],[r*(wide?.82:.42),.90*h],[r*(wide?.83:.44),h],[0,h]].map(a=>new T.Vector2(...a));
 mesh(p,new T.LatheGeometry(pts,8),mat,x,y,z);
 cyl(p,m.cork,r*(wide?.86:.49),r*(wide?.89:.52),.071,x,y+h+.014,z,8);
 const paper=box(p,m.paper,r*.87,h*.24,.017,x,y+h*.43,z+r*.97);paper.rotation.z=.05;
 box(p,m.pigment,r*.47,.022,.007,x,y+h*.51,z+r*.989);return paper;
}
function lantern(p,m,x,y,z,s=1){
 const g=group(p,'Caged boat oil lamp',x,y,z);g.scale.setScalar(s);
 cyl(g,m.metal,.174,.141,.073,0,0,0,8);
 cyl(g,m.glow,.111,.128,.225,0,.14,0,8);
 for(let i=0;i<6;i++){const a=i/6*tau;cyl(g,m.metal,.014,.014,.243,Math.cos(a)*.141,.156,Math.sin(a)*.141,6);}
 cyl(g,m.metal,.064,.166,.115,0,.307,0,8);
 const o=mesh(g,new T.TorusGeometry(.043,.011,5,9),m.brass,0,.390,0);o.rotation.y=.44;
}
function basket(p,m,x,y,z,s=1){
 const g=group(p,'Woven market basket',x,y,z);g.scale.setScalar(s);
 const c=cyl(g,m.rope,.33,.23,.265,0,.132,0,11);c.material=m.rope;
 cyl(g,m.trough,.327,.327,.029,0,.266,0,11);
 for(const h of [.08,.146,.21]){
  const o=mesh(g,new T.TorusGeometry(.242+h*.28,.018,5,12),m.gold,0,h,0);o.rotation.x=Math.PI*.5;
 }
 return g;
}
function olive(p,m,x,y,z,s=1,skin=m.green,vest=m.fern,hat='cap'){
 const g=group(p,'Carved reed-folk vendor',x,y,z);g.scale.setScalar(s);
 sphere(g,vest,.45,0,.67,-.02,.95,1.4,.8);
 sphere(g,m.cream,.30,0,.70,.245,.85,1.42,.5);
 for(const s of [-1,1]){
  const o=sphere(g,vest,.16,s*.40,.75,.09,.87,1.72,1.01);o.rotation.z=s*.42;
  sphere(g,skin,.12,s*.48,.59,.18,1.2,.78,1);
 }
 sphere(g,skin,.42,0,1.27,.09,1.26,.76,.97);
 sphere(g,m.belly,.28,0,1.15,.309,1.30,.48,.61);
 for(const s of [-1,1]){
  sphere(g,skin,.206,s*.30,1.48,.095,1.03,1.04,.96);
  sphere(g,m.eye,.108,s*.316,1.503,.256,1.02,.99,.63);
  sphere(g,m.dark,.049,s*.306,1.496,.319,1,.95,.4,8);
 }
 arc(g,m.dark,[V(-.28,1.203,.350),V(0,1.185,.466),V(.27,1.215,.345)],.013,11);
 box(g,m.gold,.14,.10,.046,0,.86,.456).rotation.z=.1;
 if(hat==='cap'){
   cyl(g,m.dark,.505,.474,.06,0,1.50,.06,12);
   const c=cyl(g,vest,.256,.367,.182,0,1.625,.005,10);c.rotation.z=-.145;
 }else if(hat==='hood'){
   sphere(g,vest,.436,0,1.345,-.053,1.015,1.13,.87);
   box(g,m.gold,.21,.04,.026,0,1.795,.009).rotation.z=.10;
 }else if(hat==='wrap'){
   sphere(g,vest,.37,0,1.58,.018,1.25,.48,.97);
   sphere(g,m.gold,.073,.42,1.49,.06,1,1.02,1);
 }
 return g;
}
function fish(p,m,x,y,z,s=1,dye=m.silver){
 const g=group(p,'Preserved bayou fish',x,y,z);g.scale.setScalar(s);
 sphere(g,dye,.32,0,0,0,1.13,.46,.49,9);
 mesh(g,geo([[-.272,0,.0],[-.52,.16,0],[-.48,0,0],[-.52,-.16,0],[-.272,0,.012]],[0,1,2,0,2,3],[[1,.5],[0,1],[.2,.5],[0,0],[1,.5]]),m.fins);
 sphere(g,m.cream,.034,.20,.025,.134,1,1,.54,7);
 sphere(g,m.dark,.016,.207,.027,.153,1,1,.52,7);
 for(let i=0;i<3;i++)box(g,m.silver,.019,.079,.016,-.17+i*.072,0,.145).rotation.z=.30;
 return g;
}
function shield(p,m,x,y,z,s=1,a=.12){
 const g=group(p,'Secondhand shield',x,y,z);g.scale.setScalar(s);g.rotation.y=a;
 const w=.53;
 const v=[[-w,.38],[w,.38],[.464,-.105],[.326,-.327],[0,-.57],[-.326,-.327],[-.464,-.105]];
 const sh=new T.Shape(v.map(([x,y])=>new T.Vector2(x,y)));
 mesh(g,new T.ExtrudeGeometry(sh,{depth:.10,bevelEnabled:true,bevelSegments:1,bevelSize:.045,bevelThickness:.025}),m.iron);
 const panel=new T.Shape(v.map(([x,y])=>new T.Vector2(.865*x,.87*y)));
 mesh(g,new T.ExtrudeGeometry(panel,{depth:.016,bevelEnabled:false}),m.salvageFace,0,0,.106);
 v.forEach(([px,py])=>sphere(g,m.brass,.037,px*.864,py*.863,.130,1,1,.49,6));
 sphere(g,m.metal,.132,0,-.02,.126,1,1,.38,9);return g;
}
function salvageBlade(p,m,x,y,z,s=1){
 const g=group(p,'Salvaged blade model',x,y,z);g.rotation.z=-.34;g.scale.setScalar(s);
 box(g,m.metal,.119,.73,.037,0,.38,0);
 mesh(g,geo([[-.06,.74,0],[.055,.74,0],[.025,.88,0]],[0,1,2]),m.metal);
 box(g,m.brass,.27,.057,.06,0,.036,0);box(g,m.dark,.057,.20,.045,0,-.10,0);sphere(g,m.brass,.05,0,-.23,0);
}
// One long, tacked textile: visible warp/weft, stitched borders and repeated
// lozenges keep the aisle legible without a scatter of unrelated floor props.
function marketRunnerTexture(){
 const w=1024,h=128,rgba=new Uint8Array(w*h*4),random=seeded(0xB40D);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const edge=Math.min(y,h-1-y),end=Math.min(x,w-1-x),hem=Math.min(edge,end*.8);
  const tile=Math.abs((x-42+940)%94-47),axis=Math.abs(y-63.5),diamond=tile/29+axis/24;
  let c=[77,107,98];
  if(hem<4)c=[54,56,48];
  else if(hem<9)c=(x+y)%8<5?[191,157,98]:[120,96,62];
  else if(hem<14)c=[111,69,54];
  else if(hem<17)c=[160,119,75];
  else if(hem<20)c=[54,79,75];
  else if(end>46&&diamond>.87&&diamond<1.06)c=[162,133,81];
  else if(end>46&&diamond<.36)c=[126,86,67];
  else if(axis<1.1)c=[97,119,105];
  else if(end>46&&axis>32&&axis<35)c=[108,125,105];
  const fade=.94+.097*random()-.072*((x+y)%3===0)+.037*Math.sin(x*.013+y*.043);
  const i=(y*w+x)*4;rgba.set([c[0]*fade,c[1]*fade,c[2]*fade,255],i);
 }
 const tex=new T.DataTexture(rgba,w,h,T.RGBAFormat);
 tex.colorSpace=T.SRGBColorSpace;tex.generateMipmaps=true;
 tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.anisotropy=4;
 tex.name='Gullet · stitched aisle weave';tex.needsUpdate=true;return tex;
}
function marketRunner(p,m){
 const w=24.95,d=2.8,x=.86,y=.019,z=.55;
 // Plane stays above the highest boards and below the player/counter geometry.
 const rug=mesh(p,new T.PlaneGeometry(w,d).rotateX(-Math.PI/2),m.runner,x,y,z);
 for(const xEnd of [x-w/2+.10,x+w/2-.10])for(const dz of [-1.27,-.43,.43,1.27])
  nailhead(p,m.gold,.067,.064,xEnd,y+.003,z+dz,.25);
 return rug;
}
function nailhead(p,m,w,d,x,y,z,a=.25){
 const o=mesh(p,new T.PlaneGeometry(w,d),m,x,y,z);o.rotation.set(-Math.PI/2,0,a);return o;
}
function deckBoards(p,m){
 // Lay the oak down the vessel rather than in a regular checkerboard.
 // Gaps reveal tarred caulking; soft end color marks cut timber.
 const r=seeded(0x64A381),brown=new T.Color();
 const count=27,tx=14.65,tz=6.12;
 for(let i=0;i<count;i++){
  const z=(i+.5)/count*tz*2-tz,w=tz*2/count-.016;
  const [zLow,zHigh]=[z-w*.5,z+w*.5];
  const cut=[-tx];
  let at=-tx+1.15+r()*3.0;
  while(at<tx-1.45){cut.push(at);at+=2.15+r()*2.3;}
  cut.push(tx);
  for(let j=1;j<cut.length;j++){
   const x0=cut[j-1]+.008,x1=cut[j]-.008;
   const top=-.009+r()*.007,value=.84+r()*.19+(i%8===0?.055:0),phase=r()*4;
   const {x0:h0,x1:h1,z0:g0,z1:g1}=GULLET_HATCH;
   // Slice the intersecting boards at the exact hatch rim rather than
   // overlaying a black fake hole. The grain seed for every other board stays fixed.
   const span=(lo,hi,zl,zh)=>{
    if(hi-lo<.013||zh-zl<.013)return;
    const a=box(p,m.oak,hi-lo,.047,zh-zl,(lo+hi)*.5,top-.024,(zl+zh)*.5);
    const v=a.geometry.attributes.position,u=a.geometry.attributes.uv,arr=[];
    const edge=Math.pow(Math.abs(z)/tz,3);
    brown.setRGB(value*(1-.067*edge),value*(1-.12*edge),value*(1-.15*edge));
    for(let k=0;k<v.count;k++){
     u.setXY(k,(v.getX(k)+(lo+hi-x0-x1)*.5)*.34+phase,(v.getZ(k)+(zl+zh)*.5-z)*1.80+v.getY(k)*2.1+phase*.37);
     const end=1-.035*(v.getX(k)>.001?1:.35),side=v.getY(k)>0?1:.86;
     arr.push(brown.r*end*side,brown.g*end*side,brown.b*end*side);
    }
    a.geometry.setAttribute('color',new T.Float32BufferAttribute(arr,3));
   };
   if(x1<=h0||x0>=h1||zHigh<=g0||zLow>=g1)span(x0,x1,zLow,zHigh);
   else{
    span(x0,Math.min(x1,h0),zLow,zHigh);span(Math.max(x0,h1),x1,zLow,zHigh);
    span(Math.max(x0,h0),Math.min(x1,h1),zLow,Math.min(zHigh,g0));
    span(Math.max(x0,h0),Math.min(x1,h1),Math.max(zLow,g1),zHigh);
   }
   if(i%2===0&&j<cut.length-1)for(const x of [x1-.067,x1+.085]){
    const nz=z+(i%4===0?.095:-.10);
    if(x<h0||x>h1||nz<g0||nz>g1)nailhead(p,m.iron,.033,.031,x,top+.004,nz);
   }
  }
 }
 for(const [x,z,a] of [[-12.0,3.79,-.29],[6.8,-.57,.05],[-6.9,.96,-.035]]){
  // Iron butterflies over old splits sit flat enough for shoes to pass.
  const s=group(p,'Butterfly repair on weathered deck',x,.004,z);s.rotation.y=a;
  box(s,m.iron,.32,.013,.047,0,0,0);box(s,m.iron,.051,.013,.112,-.124,0,0);box(s,m.iron,.052,.013,.112,.124,0,0);
  for(const x of [-.123,.123])nailhead(s,m.brass,.030,.030,x,.008,0);
 }
}
function hull(p,m){
 const cols=28;
 // Lofted boards stack with narrow, proud upper edges instead of painted lines.
 // Per-vertex stain gives the lower hull a mottled algae band and dries toward the gunwale.
 const planks=[[.105,6.04],[-.172,5.94],[-.43,5.78],[-.73,5.56],[-1.02,5.18],[-1.32,4.28],[-1.51,2.92],[-1.64,1.21]];
 const point=(t,h,w,k,out=0)=>{
   const a=t*tau,q=Math.cos(a),s=Math.sin(a);
   return [q*(14.74-k*.094+out),h+.33*Math.pow(Math.abs(q),5),s*(w+out)*(.94+.06*s*s)];
 };
 const color=(wave,k,y,u)=>{
   const green=y<-.76&&y>-1.47?Math.max(0,.16+.17*Math.sin(u*11.0)+.16*Math.cos(u*41.5))*(1-.43*Math.abs(y+1.09)):.0;
   const light=.93+wave+.05*Math.sin(k*11.1);
   return [light*(1-green*.65),light*(1+green*.06),light*(1+green*.18)];
 };
 for(let k=0;k<planks.length-1;k++){
  const [h0,w0]=planks[k],[h1,w1]=planks[k+1], v=[],uv=[],idx=[],rgb=[];
  for(let j=0;j<=cols;j++){
   const t=j/cols,u=t*12,wave=.048*Math.sin(j*4.06+k)+.027*Math.sin(j*1.67-k);
   // upper edge is a slight bevel: lip, face top, face lower and hidden seam below.
   for(const [h,w,f,o,c] of [[h0+.013,w0,0,.015,.94],[h0-.035,w0,.18,.056,1.03],
    [h1+.020,w1,.84,.049,.96],[h1-.010,w1,1,.007,.75]]){
    const a=point(t,h,w,k,o);v.push(a);uv.push([u,f]);rgb.push(...color(wave,k,a[1],u).map(v=>v*c));
   }
   if(j<cols)for(let l=0;l<3;l++){const s=j*4+l;idx.push(s,s+4,s+5,s,s+5,s+1);}
  }
  const g=geo(v,idx,uv);g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  mesh(p,cutGulletDryWell(g),m.lapstrake);
 }
 const bottom=Array.from({length:cols},(_,j)=>point(j/cols,...planks.at(-1),planks.length-2));
 const lowIdx=[];for(let j=1;j<cols-1;j++)lowIdx.push(0,j,j+1);mesh(p,cutGulletDryWell(geo(bottom,lowIdx)),m.hull);
 // Outer rubbing rails and forged straps at approaches take the visible dock wear.
 for(const side of [-1,1]){
  for(const [hy,width,r] of [[-.105,6.02,.085],[-.42,5.81,.073],[-.81,5.50,.048]]){
   const path=[];for(let k=0;k<=22;k++){const a=Math.PI-k/22*Math.PI;path.push(V(14.57*Math.cos(a),hy+.31*Math.pow(Math.abs(Math.cos(a)),5),side*width*Math.sin(a)));}
   const rail=arc(p,hy>-.4?m.trim:m.dark,path,r,35);
   if(side===1)rail.geometry=cutGulletDryWell(rail.geometry);
  }
  for(const x of [-8.76,-4.23,.21,4.63,8.86]){
   const sag=Math.sqrt(1-(x/14.7)**2),z=side*(5.94*sag);
   const strap=box(p,m.iron,.125,.615,.061,x,-.359,z-side*.023);
   strap.rotation.x=side*.21;strap.rotation.y=-side*x*.029;
   for(const y of [-.18,-.56])box(p,m.brass,.054,.054,.031,x,y,z+side*.005).rotation.y=strap.rotation.y;
  }
 }
 // Parallel outriggers are visible below the hull, not additional walking surfaces.
 for(const z of [-5.15,5.20]){
  box(p,m.dark,26.5,.64,1.30,0,-1.16,z);
  for(const x of [-9.3,0,9.3])box(p,m.metal,.12,.72,1.37,x,-1.16,z);
 }
 const cuts=GULLET_HATCH, shell=14.655, rim=6.14;
 const under=(a,b,c,d)=>box(p,m.dark,b-a,.215,d-c,(a+b)*.5,-.125,(c+d)*.5);
 under(-shell,cuts.x0,-rim,rim);under(cuts.x1,shell,-rim,rim);
 under(cuts.x0,cuts.x1,-rim,cuts.z0);under(cuts.x0,cuts.x1,cuts.z1,rim);
 deckBoards(p,m);
 for(const z of [-5.99,5.95]){
  box(p,m.trim,28.9,.17,.19,0,-.020,z);
  for(let k=0;k<27;k++)nailhead(p,m.brass,.047,.046,-13.95+k*1.06,.071,z,.28);
 }
}
// The port rail flares at the apron on the water side of the gangway.
export const GULLET_PORT_RETURN=Object.freeze([Object.freeze([-11.48,5.49]),Object.freeze([-8.95,5.82])]);
function railing(p,m,rects){
 const post=(x,z)=>{
  box(p,m.dark,.143,1.14,.139,x,.55,z);cyl(p,m.brass,.115,.115,.12,x,1.112,z,7);
 };
 const span=(ax,az,bx,bz)=>{
  const x=(ax+bx)/2,z=(az+bz)/2;
  arc(p,m.rope,[V(ax,.88,az),V(x,.75,z),V(bx,.88,bz)],.039,6);
  arc(p,m.trough,[V(ax,.49,az),V(x,.38,z),V(bx,.49,bz)],.036,5);
 };
 const rail=(x0,x1,z)=>{
  const count=Math.max(1,Math.ceil(Math.abs(x1-x0)/2.9));
  for(let i=0;i<=count;i++){
   const x=x0+i/count*(x1-x0);post(x,z);
   if(i)span(x-(x1-x0)/count,z,x,z);
  }
  rects.push({x:(x0+x1)/2,z,w:x1-x0+.12,d:.18});
 };
 const [[ax,az],[bx,bz]]=GULLET_PORT_RETURN;
 rail(-14.11,14.0,-5.81);rail(bx,14.02,bz);
 // Omit the disconnected short segment across the angled approach. The new
 // ropes share the first port stanchion, with no extra post in the walk lane.
 post(ax,az);span(ax,az,bx,bz);
 rects.push({segment:GULLET_PORT_RETURN,width:.09});
 for(const x of [14.13,-14.12]){
  const zs=x<0?[-5.81,-3.55,-1.10,1.95,3.32]:[-5.81,-3.0,0,3.0,5.82];
  zs.forEach(z=>post(x,z));
  for(let i=1;i<zs.length;i++)arc(p,m.rope,[V(x,.88,zs[i-1]),V(x,.76,(zs[i]+zs[i-1])*.5),V(x,.88,zs[i])],.041,7);
  rects.push({x,z:(zs[0]+zs.at(-1))/2,w:.17,d:zs.at(-1)-zs[0]+.12});
 }
}
function counter(p,m,w=3.48,o={}){
 const d=o.d??1.16,y=o.y??.93;
 box(p,m.dark,w-.14,.21,d-.08,0,.109,0);
 for(const [x,z] of [[-1,-1],[-1,1],[1,-1],[1,1]])box(p,m.dark,.139,y,.143,x*(w*.455),y*.49,z*(d*.426));
 box(p,m.board2,w,.132,d,0,y,0);box(p,m.trim,w-.07,.057,.115,0,y-.094,d*.487);
 if(o.front){
  const W=w/10;for(let i=0;i<10;i++)box(p,i%3===0?m.board2:m.board,W*.94,y*.67,.059,(i-4.5)*W,y*.51,d*.436);
 }
 return y+.07;
}
function posts(p,m,w,h,za,zb){
 for(const x of [-w*.48,w*.48]){
  for(const z of [za,zb]){
   const ht=z===za?h+.41:h;
   box(p,m.dark,.143,ht,.132,x,ht*.50,z);
   box(p,m.trim,.21,.22,.20,x,ht-.052,z);
   rod(p,m.dark,V(x,ht-.55,z),V(x*.76,ht,z),.049);
  }
  rod(p,m.trim,V(x,h+.41,za),V(x,h,zb),.068);
 }
 for(const [z,y] of [[za,h+.41],[zb,h]])rod(p,m.trim,V(-w*.51,y,z),V(w*.51,y,z),.066);
}
function makeStall(p,labels,m,layout,rects,actors,keepers){
 const {id,x,z,side}=layout;
 const g=group(p,layout.name,x,0,z),q=group(labels,layout.name+' signs',x,0,z);
 if(side<0)g.rotation.y=q.rotation.y=Math.PI;
 const block=(lx,lz,w,d)=>rects.push({x:x+lx*side,z:z+lz*side,w,d});
 const back=(w,h,z,material)=>{box(g,material,w,h,.11,0,h*.5+.2,z);for(const d of [-1,1])box(g,m.trim,.072,h,.078,w*.485*d,h*.51+.18,z+.058);};
 if(id==='exchange'){
  const y=counter(g,m,3.72,{front:true});
  back(3.50,2.58,-1.57,m.exchange);
  posts(g,m,3.83,2.77,-1.68,.72);
  cloth(g,m.exchange,3.95,-1.75,.79,3.25,2.82);apron(g,m.exchange,3.95,2.817,.792);
  label(g,m,q,layout,'#f3dfae',null,3.39,.69,0,2.68,.854);
  const book=group(g,'Open dock manifest',-.73,y+.035,.20);book.rotation.y=-.14;
  box(book,m.exchange,.81,.064,.52,0,0,0);
  for(const n of [-1,1]){
   box(book,m.paper,.37,.044,.48,n*.193,.04,0).rotation.z=n*.05;
   for(let i=0;i<4;i++)box(book,m.pigment,.25,.003,.013,n*.192,.071,-.14+i*.082);
  }
  box(g,m.cream,.30,.035,.41,-1.43,y+.02,.19).rotation.y=-.12;
  jar(g,m,-.10,y,-.09,.095,.135,m.iron);
  rod(g,m.paper,V(.0,y,.28),V(.23,y+.42,.21),.015);
  lantern(g,m,1.52,y,.34,.62);
  crate(g,m,-1.70,0,-.85,.55,.41,.62,-.15);
  rects.push({x,z:z-.53,w:3.67,d:2.22});
 }else if(id==='supplies'){
  const y=counter(g,m,3.65,{front:true});
  posts(g,m,3.95,2.92,-1.62,.72);
  for(let i=0;i<8;i++){const mtl=i%2?m.creamCloth:m.galley,x=(i-3.5)*.515;cloth(g,mtl,.515,-1.68,.79,3.40,2.98,x,.117);apron(g,mtl,.515,2.976,.792,x,4);}
  label(g,m,q,layout,'#f7d28b',null,2.77,.69,0,2.85,.86);
  for(const [a,b] of [[-.92,-.16],[-.27,.29],[1.32,.17]])basket(g,m,a,y,b,.86);
  for(let i=0;i<6;i++){const a=-1.03+(i%3)*.113,b=-.10+(i/3|0)*.15;const p=sphere(g,i%3===0?m.fruitRed:m.fruit,.104,a,y+.31,b,1,.81,1,7);p.rotation.y=i*.26;}
  // Individual smoked fish hang from the upper beam, not the camera edge.
  for(let i=0;i<3;i++){
   const x=-1.22+i*.35;
   rod(g,m.rope,V(x,2.83,-1.29),V(x,2.26+(i%2)*.10,-1.29),.014);
   const f=fish(g,m,x,2.15+(i%2)*.10,-1.29,.68,i===1?m.smoke:m.silver);f.rotation.z=-Math.PI*.50;
  }
  barrel(g,m,1.59,0,-1.12,.76);
  cyl(g,m.iron,.32,.29,.31,1.12,y+.16,-.40,9);
  cyl(g,m.galley,.338,.338,.038,1.12,y+.331,-.40,9);
  for(const d of [-1,1])rod(g,m.metal,V(1.12+d*.29,y+.26,-.42),V(1.12+d*.40,y+.24,-.42),.042);
  block(0,-.54,3.56,2.18);
 }else if(id==='salvage'){
  const y=counter(g,m,3.55,{y:.80});
  // Open south stall: low rack, no awning between camera and far aisle.
  box(g,m.salvage,3.24,.60,.073,0,.46,.459);
  label(g,m,q,layout,'#eacba2',null,2.79,.49,0,.47,.49);
  for(const s of [-1,1]){
   box(g,m.dark,.118,1.54,.123,s*1.55,.77,-.82);
   rod(g,m.trim,V(s*1.55,.18,-.82),V(s*1.23,1.29,-1.25),.049);
  }
  rod(g,m.trim,V(-1.56,1.53,-.82),V(1.56,1.53,-.82),.057);
  for(const [a,b] of [[-1.4,.54],[-.88,.25],[1.49,.34]]){
   const aa=shield(g,m,a,y+b,-.49,.62,a>0?-.2:.2);
   aa.rotation.x=-.13;
  }
  salvageBlade(g,m,-.27,y+.15,.04,.62);
  salvageBlade(g,m,.32,y+.19,-.25,.74);
  crate(g,m,1.54,0,-1.11,.51,.44,.59,.2);
  ropeCoil(g,m,-.98,y+.021,.16,.74);
  block(0,-.4,3.48,2.04);
 }else if(id==='charms'){
  const y=counter(g,m,3.65,{front:true});
  back(3.64,2.58,-1.62,m.apoth);posts(g,m,3.83,3.0,-1.71,.73);
  cloth(g,m.apoth,3.97,-1.81,.81,3.50,3.02);apron(g,m.apoth,3.97,3.016,.812);
  // Dye bands frame three scalloped curtain spans.
  for(let j=0;j<12;j++)pennant(g,j%3?m.apoth:m.gold,-1.71+j*.31,3.0,.81,.23+(j%3)*.066);
  label(g,m,q,layout,'#d1efd0',null,3.01,.62,0,2.70,.93);
  for(const h of [1.13,1.77,2.36])box(g,m.trim,3.47,.070,.32,0,h,-1.42);
  const reds=[m.vial,m.jade,m.fruitRed,m.clay];
  for(let j=0;j<11;j++){
   const x=(j%6)*.50-1.33,z=-1.33,h=1.18+(j/6|0)*.63;
   jar(g,m,x,h,z,.105+(j%3)*.012,.21+(j%4)*.057,reds[j%reds.length],j%5===0);
  }
  for(const [i,a] of [[0,-1.27],[1,-.94],[2,-.57],[3,.96],[4,1.32]])
   jar(g,m,a,y,.31,.09+(i%3)*.012,.26+(i%3)*.089,reds[i%reds.length],i===3);
  for(const x of [-1.21,1.25])arc(g,m.rope,[V(x,2.91,-.24),V(x+.13,2.62,-.24),V(x,2.45,-.26)],.017,10);
  block(0,-.54,3.57,2.26);
 }else{
  // Tucked behind a battered partition instead of treating illicit lots as a public auction.
  const y=counter(g,m,3.52,{front:true});
  back(3.67,2.83,-1.62,m.slate);
  posts(g,m,3.78,2.81,-1.71,.67);cloth(g,m.silt,3.99,-1.70,.74,3.30,2.90);apron(g,m.silt,3.99,2.896,.742);
  for(const s of [-1,1]){
   cloth(g,m.silt,.83,-.86,.67,2.88,2.73,s*1.39,.07);
   // Panels drape onto the short side; the counter stays openly approachable.
   for(let i=0;i<7;i++)box(g,i%2?m.silt:m.siltShade,.104,1.43+i*.043,.093,s*(1.42+(i-3)*.107),1.93,.403);
   box(g,m.gold,.63,.049,.083,s*1.42,1.41,.476);
  }
  label(g,m,q,layout,'#e9cd97',null,2.74,.56,0,2.64,.804);
  box(g,m.siltShade,2.34,.051,.80,-.02,y-.014,.055);
  for(const x of [-1.01,.88]){
   const c=crate(g,m,x,y,-.02,.61,.25,.56,x*.10);
   box(c,m.metal,.28,.074,.063,0,.161,.295);
   box(c,m.paper,.19,.096,.013,.10,.164,.333).rotation.z=-.10;
   cyl(c,m.fruitRed,.035,.034,.021,.17,.145,.344,8).rotation.x=Math.PI*.5;
  }
  const ring=mesh(g,new T.TorusGeometry(.107,.029,6,13),m.brass,-.13,y+.087,.23);ring.rotation.x=1.0;ring.rotation.y=.31;
  const gem=mesh(g,new T.OctahedronGeometry(.13,0),m.vial,.50,y+.165,.19);gem.scale.set(.65,1.14,.65);gem.rotation.y=.44;
  lantern(g,m,1.46,y+.01,.29,.70);
  block(0,-.50,3.65,2.24);
 }
 const fallback={
  exchange:[.79,-.87,1.03,m.green,m.exchange,'cap'],
  supplies:[.58,-.90,1.06,m.belly,m.galley,'wrap'],
  salvage:[.50,-1.22,.80,m.bronzeGreen,m.salvage,'cap'],
  charms:[.41,-.83,1.05,m.green,m.apoth,'wrap'],
  ledger:[.32,-.93,1.02,m.bronzeGreen,m.silt,'hood'],
 }[id];
 const [fx,fz,scale,skin,vest,hat]=fallback;
 if(typeof document==='object'){
  const keeper=addBayouKeeper(actors,layout,parent=>{
   const substitute=olive(parent,m,0,0,0,scale,skin,vest,hat);
   batch(substitute);return substitute;
  });
  if(keeper)keepers.push(keeper);
 }else olive(g,m,fx,0,fz,scale,skin,vest,hat);
 dressBayouStall(g,m,id);
}
function cabin(p,labels,m,rects){
 // Framed rear service shell, with pivoted louvers and patch-board panels.
 for(const [panel,w,bay] of [[-8.50,6.55,'dock'],[3.80,6.60,'dry'],[10.50,5.60,'rare']]){
  const g=group(p,'Braced rear workwall '+bay,panel,0,-5.50);
  const openings=bay==='dock'?[-.58,1.40]:bay==='dry'?[-.91,1.47]:[.32];
  const width=.86;
  const isOpen=x=>openings.some(q=>Math.abs(x-q)<width*.5);
  const n=Math.floor(w/.286);
  for(let j=0;j<n;j++){
   const x=(j+.5)*w/n-w*.5, pw=w/n-.013;
   const mat=j%11===3?m.board2:j%5===2?m.board:m.hull;
   if(isOpen(x)){
    box(g,mat,pw,.83,.103,x,.435,-.014);
    box(g,mat,pw,.823,.102,x,2.58,-.014);
   }else{
    box(g,mat,pw,2.89,.113,x,1.465,-.014);
    if(j%10===6)box(g,m.roof,pw,.55,.012,x,.774,.056);
   }
  }
  for(const y of [.325,2.112,2.99])box(g,m.trim,w,.126,.166,0,y,.025);
  for(const x of [-w*.478,0,w*.478]){
   box(g,m.dark,.168,2.91,.176,x,1.477,.038);
   box(g,m.metal,.224,.073,.184,x,2.13,.056);box(g,m.metal,.22,.07,.190,x,.413,.056);
  }
  for(const x of openings){
   const slot=group(g,'Copper-framed vented work window',x,1.48,.047);
   box(slot,bay==='rare'?m.vial:m.deepAmber,.851,1.28,.027,0,0,-.058);
   for(const s of [-1,1]){
    box(slot,m.trim,.076,1.39,.159,s*.453,0,.016);box(slot,m.trim,1.00,.081,.155,0,s*.652,.016);
    const brace=box(slot,m.hull,.23,1.13,.061,s*.573,0,.071);brace.rotation.y=s*.31;
   }
   for(let k=0;k<6;k++){
    const slat=box(slot,m.hull,.84,.081,.085,0,-.50+k*.19,.064);slat.rotation.x=-.49;
    for(const s of [-1,1])mesh(slot,new T.PlaneGeometry(.036,.037),m.gold,s*.392,-.50+k*.19,.112);
   }
  }
  // Knee braces land on existing framing, never in the main aisle.
  for(const x of [-w*.444,w*.444]){
   const s=Math.sign(x);
   rod(g,m.dark,V(x,2.50,.075),V(x-s*.57,2.98,.075),.073,6);
  }
  cloth(g,m.backRoof,w+.22,-.17,.85,3.39,3.13,0,.051);
 }
 // The high roof is visibly assembled of three overlapping courses and bent
 // repair tin; the camera-side arcade remains cut away.
 const roof=group(p,'Aft shingle roof and vent',1.42,0,-4.91);
 const ridge=4.45,near=1.08,far=-.93,down=3.30,R=11.75;
 for(const end of [near,far])for(let course=0;course<3;course++){
  const zs=(course)/3,ze=(course+1)/3,ym=ridge+(down-ridge)*(zs+ze)*.5;
  const sd=end*(ze-zs),drop=(down-ridge)*(ze-zs),h=Math.hypot(drop,sd),ang=-Math.atan2(drop,sd);
  const row=course%2?23:22;
  for(let i=0;i<row;i++){
   const x=(i+.5)/row*R-R*.5,shade=(i*17+course*11)%13,dye=shade===0?m.trim:shade<4?m.hull:m.roof;
   const lip=.011*(2-course),sheet=box(roof,dye,R/row+.008,.087,h+.088,x,ym+lip,end*(zs+ze)*.50);
   sheet.rotation.x=ang;
  }
 }
 for(const [y,z] of [[ridge,0],[down,near],[down,far]])rod(roof,m.dark,V(-R*.502,y+.022,z),V(R*.502,y+.022,z),.103,8);
 for(let j=0;j<8;j++){
  const x=(j+.5)/8*R-R*.5;box(roof,j%2===0?m.tin:m.dark,R/8*.89,.075,.149,x,ridge+.066,.017);
 }
 const patched=group(roof,'Folded tin rain patch',-3.28,3.800,.642);
 patched.rotation.x=Math.atan2(ridge-down,near);
 box(patched,m.tin,1.16,.061,.62,0,0,0);
 for(const x of [-.55,-.27,.02,.29,.55])box(patched,m.iron,.025,.03,.592,x,.040,.02);
 for(const x of [-R*.5,R*.5]){
  for(const z of [near,far])rod(roof,m.dark,V(x,ridge+.049,0),V(x,down+.044,z),.096,8);
  const end=[[x,down,far],[x,ridge,0],[x,down,near]];
  mesh(roof,geo(end,[0,1,2]),m.hull);
 }
 rod(roof,m.metal,V(-R*.50,down-.04,near+.047),V(R*.50,down-.071,near+.047),.034,8);
 const drainX=R*.496;
 arc(roof,m.metal,[V(drainX-.21,down-.07,near+.046),V(drainX,down-.15,near+.06),V(drainX+.10,down-.38,near+.105)],.049,8);
 const stem=group(roof,'Warm aft vent and spark guard',3.40,4.18,-.13);
 box(stem,m.hull,.57,1.30,.62,0,.54,0);
 for(let i=0;i<5;i++)box(stem,m.trim,.63,.039,.653,0,.17+i*.197,0);
 for(const x of [-.11,.11])box(stem,m.glow,.072,.24,.025,x,.82,.33);
 for(const x of [-.17,.17])box(stem,m.metal,.029,.335,.045,x,.82,.352);
 box(stem,m.iron,.80,.074,.79,0,1.26,0);
 const cap=cyl(stem,m.metal,.24,.47,.223,0,1.37,0,6);cap.rotation.y=Math.PI/6;
 const front=group(p,'The Gullet boarding bark',-11.3,0,3.75);front.rotation.y=-.32;
 for(const x of [-1.38,1.38]){
  box(front,m.hull,.21,3.26,.23,x,1.60,0);
  box(front,m.trim,.27,.49,.27,x,.48,0);
  rod(front,m.trim,V(x,2.53,.01),V(x*.65,3.19,.01),.071);
 }
 box(front,m.dark,3.14,.16,.26,0,3.16,0);
 box(front,m.board2,2.23,.66,.146,0,2.93,.045);
 box(front,m.brass,1.84,.044,.060,0,2.68,.133);
 const words=group(labels,'The Gullet title',-11.3,0,3.75);words.rotation.y=-.32;
 typeSign(words,'THE GULLET','BAYOU BAZAAR','#f5dcaa',2.09,.69,0,2.93,.127);
 lantern(front,m,-1.37,2.18,.22,.66);lantern(front,m,1.37,2.18,.22,.66);
 rects.push({x:-12.61,z:3.31,w:.23,d:.25},{x:-9.99,z:4.19,w:.23,d:.25});
 const sign=group(p,'Boarding aisle marker',-10.5,0,2.25);sign.rotation.y=-.20;
 box(sign,m.hull,.12,1.12,.14,0,.56,0);box(sign,m.gold,.48,.26,.072,0,1.04,.054);
 for(let i=0;i<7;i++)box(sign,m.dark,.021,.029,.014,-.185+.06*i,1.03+.038*(i%2),.098);
 rects.push({x:-10.5,z:2.25,w:.17,d:.17});
 // Stepped mast and navigation flags are a readable silhouette from the basin.
 const z=-5.16,mt=3.28;
 cyl(p,m.dark,.096,.174,6.40,mt,3.19,z,10);
 cyl(p,m.trim,.107,.106,.111,mt,5.94,z,10);
 rod(p,m.trim,V(mt-1.5,4.98,z),V(mt+1.63,5.39,z),.058,8);
 cloth(p,m.galley,1.72,z-.059,z+.54,5.16,4.58,mt+.76,.062);
 arc(p,m.rope,[V(mt-4.2,.34,-5.65),V(mt-2.23,2.94,-5.50),V(mt,6.0,z)],.035,15);
 arc(p,m.rope,[V(mt+4.35,.35,-5.77),V(mt+2.2,2.78,-5.44),V(mt,6.0,z)],.035,15);
 for(const side of [-1,1]){
  const k=side<0?-9.27:13.32,ys=side<0?4.30:-3.91;
  lantern(p,m,k,.92,ys,.7);
  barrel(p,m,k+.49,0,ys,.70);
  ropeCoil(p,m,k-.39,.022,ys+.27,.82);
 }
}
function harborCleat(p,m,x,z,a=0){
 const g=group(p,'Dock tie and bronze fairlead',x,.01,z);g.rotation.y=a;
 box(g,m.iron,.37,.045,.142,0,.024,0);
 for(const s of [-1,1]){
  rod(g,m.metal,V(s*.118,.05,0),V(s*.144,.124,0),.033,6);
  box(g,m.brass,.041,.023,.042,s*.133,.055,0);
 }
 rod(g,m.metal,V(-.218,.118,0),V(.218,.118,0),.036,7);
 return g;
}
function landing(p,m){
 const deck=group(p,'Laced pier threshold and dockside bumpers');
 // The threshold reads as a repaired seam; remains below the walking origin.
 for(const [x,z,a] of [[-13.32,4.49,-.64],[-12.63,4.00,-.64],[-11.94,3.52,-.64]]){
  const g=group(deck,'Worn iron ramp strap',x,.002,z);g.rotation.y=a;
  box(g,m.iron,.062,.014,2.78);
  for(let i=0;i<6;i++)nailhead(g,m.gold,.044,.045,0,.01,(i-2.5)*.439,0);
 }
 for(const [x,z,rot] of [[-10.73,5.83,.12],[-8.80,5.73,.08],[3.08,5.65,.12],[6.77,5.67,.03],[13.04,-5.69,.05]])
  harborCleat(deck,m,x,z,rot);
 for(const x of [-8.65,-6.7,3.18,6.61,10.46]){
  const z=6.117;
  // Each fender rides outside the rail where it cannot obstruct players.
  arc(deck,m.rope,[V(x-.085,.27,z-.102),V(x,.058,z+.071),V(x,-.47,z+.130)],.037,8);
  const c=cyl(deck,m.rope,.21,.15,.51,x,-.477,z+.114,8);c.rotation.z=.10+.06*Math.sin(x*5.3);
  for(const y of [-.32,-.46,-.62])cyl(deck,m.trough,.221,.215,.050,x,y,z+.118,8);
 }
 arc(deck,m.rope,[V(3.08,.122,5.65),V(3.53,-.431,6.56),V(2.67,-.684,7.11)],.035,14);
 arc(deck,m.rope,[V(6.77,.122,5.67),V(6.45,-.402,6.61),V(6.22,-.683,7.29)],.033,14);
}
function skiff(p,m,x,z){
 const sk=group(p,'Tied reed skiff exterior',x,-1.03,z);sk.rotation.y=.09;
 const a=3.26,w=.98,p1=[],ix=[];
 for(let j=0;j<2;j++)for(let k=0;k<24;k++){
  const q=k/24*tau;p1.push([a*Math.cos(q)*(j?.9:1),j?-.295:.30,w*Math.sin(q)*(j?.63:1)]);
  if(j===0)ix.push(k,(k+1)%24,(k+1)%24+24,k,(k+1)%24+24,k+24);
 }
 mesh(sk,geo(p1,ix),m.hull);
 const surf=Array.from({length:24},(_,k)=>V(a*Math.cos(k/24*tau),.30,w*Math.sin(k/24*tau)));surf.push(surf[0].clone().add(V(0,0,.004)));
 arc(sk,m.trim,surf,.068,28);
 for(const x of [-1.7,-.2,1.31])box(sk,m.board2,.30,.12,1.62-.22*Math.abs(x),x,.17);
 // Interior sole and stained knees ground the two actual painter-ropes.
 for(let i=0;i<6;i++){
  const x=(i-2.5)*.69,w=1.23-.115*Math.abs(x);
  box(sk,i%2?m.board:m.board2,.675,.079,w,x,-.185);
 }
 for(const x of [-2.12,1.95]){
  harborCleat(sk,m,x,0,.25);
  for(const s of [-1,1])rod(sk,m.dark,V(x,-.13,s*.52),V(x,.246,s*.71),.041,6);
 }
 rod(sk,m.dark,V(-2.3,.136,.33),V(1.83,.27,.81),.052);
 box(sk,m.board,.43,.071,.25,-2.40,.146,.32).rotation.y=-.15;
}
export function buildBayouMarketScene(origin=V()){
 const root=new T.Group();root.name='The Gullet · Bayou Bazaar market';root.position.copy(origin);
 const stage=group(root,'Batched boat-house market'),letters=group(root,'Market lettering and wayfinding');
 const gizmos=group(root,'Walk-up stall positions');
 const actors=group(root,'The five Gullet stallkeepers'),keepers=[];
 const palette={
  board:M(0xffffff,{map:swatch(0x805b3f,'wood')}), board2:M(0xffffff,{map:swatch(0x9f754b,'wood')}),
  hull:M(0xffffff,{map:swatch(0x50392d,'hull'),side:T.DoubleSide}),
  lapstrake:M(0xffffff,{map:swatch(0x61453b,'hull'),vertexColors:true,side:T.DoubleSide}),
  oak:M(0xffffff,{map:swatch(0x947355,'deck'),vertexColors:true,roughness:.96}),
  tin:M(0xffffff,{map:swatch(0x71706a,'metal'),metalness:.24,roughness:.69}),
  deepAmber:M(0x8c5541,{emissive:0x7e3f18,emissiveIntensity:.36}),
  trim:M(0x9d7450),dark:M(0x30251d),trough:M(0x65452a),gold:M(0xac884f),cork:M(0xb48757),
  metal:M(0x536064,{roughness:.64,metalness:.18}),iron:M(0x363f40,{roughness:.64,metalness:.21}),brass:M(0xc39756,{metalness:.18,roughness:.67}),
  rope:M(0xa78459),paper:M(0xecce95),cream:M(0xd2b488),pigment:M(0x69433a),ink:M(0x39313b),
  glow:M(0xf0bb62,{emissive:0xffa23c,emissiveIntensity:1.35}),
  exchange:M(0xffffff,{map:swatch(0x42656a,'awning'),side:T.DoubleSide}),
  galley:M(0xffffff,{map:swatch(0xa65d3e,'awning'),side:T.DoubleSide}),
  creamCloth:M(0xffffff,{map:swatch(0xd5b279,'awning'),side:T.DoubleSide}),
  apoth:M(0xffffff,{map:swatch(0x647958,'awning'),side:T.DoubleSide}),
  silt:M(0xffffff,{map:swatch(0x5c455d,'awning'),side:T.DoubleSide}),siltShade:M(0x544455),
  wax:M(0x7a8d74),roof:M(0xffffff,{map:swatch(0x755947,'wood')}),backRoof:M(0x574d3b,{side:T.DoubleSide}),runner:M(0xffffff,{map:marketRunnerTexture(),roughness:1}),slate:M(0x414044),
  salvage:M(0x5a656b),salvageFace:M(0x7d7661),vial:M(0x826c9b,{emissive:0x342340,emissiveIntensity:.24,roughness:.41}),
  jade:M(0x508d74,{roughness:.53}),clay:M(0xb46b53),fruitRed:M(0xab5842),fruit:M(0xb19051),
  silver:M(0xa2ad91,{roughness:.65}),smoke:M(0xaa7454),fins:M(0x856d55,{side:T.DoubleSide}),
  green:M(0x789052),fern:M(0x566346),bronzeGreen:M(0x928756),eye:M(0xebd493),belly:M(0xa0a15d)
 };
 const colliders=[];hull(stage,palette);
 railing(stage,palette,colliders);cabin(stage,letters,palette,colliders);
 for(const l of BAYOU_STALL_LAYOUT)makeStall(stage,letters,palette,l,colliders,actors,keepers);
 skiff(stage,palette,4.32,7.39);landing(stage,palette);
 marketRunner(stage,palette);
 const pennants=group(stage,'Pennants secured to aft eave');
 // Fixed bronze tabs on the real fascia. The line stays at the cabin,
 // not between the browsing camera and the painted stall names.
 const iv=[V(-4.16,3.22,-3.71),V(-1.49,2.94,-3.69),V(1.44,3.18,-3.71),V(4.17,2.96,-3.69),V(6.94,3.22,-3.71)];
 for(const i of [0,2,4]){
  const {x,y,z}=iv[i];
  box(pennants,palette.metal,.12,.19,.21,x,y+.095,z-.081);
  box(pennants,palette.brass,.09,.073,.099,x,y+.011,z-.021);
 }
 arc(pennants,palette.rope,iv,.022,20);
 const sat=new T.CatmullRomCurve3(iv);
 for(let i=1;i<14;i++){
  if(i===7)continue;
  const q=sat.getPoint(i/14);
  pennant(pennants,[palette.exchange,palette.galley,palette.creamCloth,palette.apoth][i%4],q.x,q.y,q.z,.15+i%3*.060);
 }
 batch(stage);
 bayouWaterGlints(root);
 const deckLighting=group(root,'Deck lighting outside the hatch');bayouLightPools(deckLighting);
 for(const o of deckLighting.children)o.geometry=cutGulletDryWell(o.geometry);
 const drift=bayouFireflies(root);
 const lightgroup=group(root,'Market lantern glow');
 const ll=new T.PointLight(0xffcb86,8.0,7.0,2);ll.position.set(-7.5,2.8,-.25);lightgroup.add(ll);
 const lr=new T.PointLight(0xffb875,8.1,7.0,2);lr.position.set(8.35,2.60,-.72);lightgroup.add(lr);
 // Near-side salvage counter faces away from the basin key. A small amber
 // fill keeps the keeper’s goggles and apron readable from the aisle.
 const salvageFill=new T.PointLight(0xffd3a2,7.0,4.6,2);salvageFill.position.set(-.55,2.68,2.72);lightgroup.add(salvageFill);
 const entry=group(gizmos,'Gullet boarding landing',-11.87,.03,3.87);
 const stalls=BAYOU_STALL_LAYOUT.map(l=>{
  const z=l.z+l.side*(l.id==='salvage'?2.8:2.83),obj=group(gizmos,l.id+' counter approach',l.x,0,z);
  return Object.freeze({id:l.id,name:l.name,obj,radius:l.radius});
 });
 const update=t=>{
  if(!Number.isFinite(t))return;drift(t);for(const k of keepers)k.update(t);ll.intensity=8+.23*Math.sin(t*7)+.18*Math.sin(t*2.3);
  lr.intensity=8.1+.21*Math.sin(t*5+.2)+.11*Math.cos(t*4.23);palette.glow.emissiveIntensity=1.34+.07*Math.sin(t*5.5);
 };
 return {group:root,stalls,colliders,entry,keepers,update};
}
