import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),up=V(0,1,0);
const BRINDLE_ART=new URL('./gullet/brindle-innkeeper.webp?v=crayon-runtime-1',import.meta.url).href;
const seed=n=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
const M=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.9,...extra});
function G(p,name,x=0,y=0,z=0){
  const g=new T.Group();g.name=name;g.position.set(x,y,z);p.add(g);return g;
}
function mesh(p,geo,m,x=0,y=0,z=0){
  const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.receiveShadow=true;p.add(o);return o;
}
const B=(p,m,w,h,d,x=0,y=0,z=0)=>mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z);
const C=(p,m,r1,r2,h,x=0,y=0,z=0,n=10)=>mesh(p,new T.CylinderGeometry(r1,r2,h,n),m,x,y,z);
const D=(p,m,r,x,y,z)=>mesh(p,new T.CircleGeometry(r,20),m,x,y,z);
const torus=(p,m,r,d,x,y,z)=>mesh(p,new T.TorusGeometry(r,d,5,20),m,x,y,z);
function ellipsoid(p,m,x,y,z,w,h,d){
  mesh(p,new T.SphereGeometry(1,10,6),m,x,y,z).scale.set(w,h,d);
}
function rod(p,m,a,b,r=.053,n=6){
  const a1=a instanceof T.Vector3?a:V(...a),b1=b instanceof T.Vector3?b:V(...b);
  const o=C(p,m,r,r,a1.distanceTo(b1),0,0,0,n);o.position.copy(a1).lerp(b1,.5);
  o.quaternion.setFromUnitVectors(up,b1.clone().sub(a1).normalize());return o;
}
function wire(p,m,ps,r=.025,n=8){
  return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(ps.map(v=>V(...v))),n,r,5,false),m);
}
function quad(p,m,pts,uv=[[0,0],[1,0],[1,1],[0,1]]){
  const b=new T.BufferGeometry();b.setIndex([0,1,2,0,2,3]);
  b.setAttribute('position',new T.Float32BufferAttribute(pts.flat(),3));
  b.setAttribute('uv',new T.Float32BufferAttribute(uv.flat(),2));
  b.computeVertexNormals();const o=mesh(p,b,m);return o;
}
function texture(color,kind){
  const w=128,h=64,a=new Uint8Array(w*h*4),r=seed(color^0x93815);
  const rgb=[(color>>16)&255,(color>>8)&255,color&255];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const b=Math.sin(y*.69+.55*Math.sin(x*.061))+.40*Math.sin(y*1.71+.62*Math.cos(x*.14));
    const knot=Math.exp(-((x-37)**2/260+(y-34)**2/11))+.47*Math.exp(-((x-97)**2/155+(y-12)**2/16));
    let f=kind==='wood'?.94+.080*b+r()*.10-.19*knot+(x<6||x>w-7?-.055:0):
      .92+r()*.14-.09*((x%3===0)||(y%3===0))+.043*Math.sin(y*.17+x*.043);
    if(kind==='cloth'&&(y<4||y>h-5))f*=.68+(x%7>3?.25:0);
    const i=4*(x+y*w);a.set([...rgb.map(c=>Math.min(255,Math.max(0,f*c))),255],i);
  }
  const t=new T.DataTexture(a,w,h);t.colorSpace=T.SRGBColorSpace;
  t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;
  t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=2;t.needsUpdate=true;return t;
}
function palette(){
  const wood=(color)=>M(0xffffff,{map:texture(color,'wood')});
  const textile=(color)=>M(0xffffff,{map:texture(color,'cloth'),side:T.DoubleSide});
  return {floor:wood(0x8e674d),floorLight:wood(0xa37b56),floorPatch:wood(0x745945),
    wood:wood(0x80553d),oil:wood(0x5f4133),trim:wood(0x996b47),dark:M(0x3a2c27),
    iron:M(0x343737,{metalness:.27,roughness:.67}),brass:M(0xb38951,{metalness:.25,roughness:.53}),
    copper:M(0xbd794b,{metalness:.30,roughness:.57}),rope:M(0xac895c),cream:textile(0xd3ba90),
    slate:textile(0x395c62),rust:textile(0x96563d),sage:textile(0x627652),umber:textile(0x684c4c),
    dish:M(0xb8a98c),ink:M(0x403532),paper:M(0xd2ac72),green:M(0x697a56),jar:M(0x688578,{roughness:.35}),
    plum:M(0x946e77,{roughness:.48}),ale:M(0xa97639,{roughness:.45}),ember:M(0xf5a24f,{emissive:0xcc5524,emissiveIntensity:1.2}),
    fire:M(0xffd397,{emissive:0xff8234,emissiveIntensity:2.25}),glass:M(0x559d9f,{emissive:0x62b2a7,emissiveIntensity:.34}),
    water:M(0x285c64,{emissive:0x33726a,emissiveIntensity:.42}),
    wake:M(0x8ac7b0,{emissive:0x8ac7b0,emissiveIntensity:.41})};
}
function assemble(stage){
  stage.updateMatrixWorld(true);
  const inv=stage.matrixWorld.clone().invert(),sets=new Map();
  stage.traverse(o=>{
    if(!o.isMesh)return;
    const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
    geo.applyMatrix4(inv.clone().multiply(o.matrixWorld));
    const list=sets.get(o.material)||[];list.push(geo);sets.set(o.material,list);
    o.geometry.dispose();
  });
  stage.clear();
  for(const [mat,list] of sets){
    const geo=mergeGeometries(list);list.forEach(o=>o.dispose());
    if(!geo)throw Error('Incompatible below-deck geometry');
    mesh(stage,geo,mat);
  }
}
function sign(p,m,name,subtitle,w,h,x,y,z,yaw=0){
  const s=G(p,name,x,y,z);s.rotation.y=yaw;
  B(s,m.oil,w,h,.11);B(s,m.ink,w-.13,h-.11,.036,0,0,.063);
  for(const a of [-1,1])for(const b of [-1,1])
    C(s,m.brass,.026,.026,.018,a*(w*.5-.083),b*(h*.5-.07),.087,6).rotation.x=Math.PI*.5;
  if(typeof document!=='object')return;
  const c=document.createElement('canvas');c.width=512;c.height=144;
  const ctx=c.getContext('2d');if(!ctx)return;
  ctx.fillStyle='#fbe1af';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='bold 47px Georgia, serif';ctx.fillText(name,256,subtitle?56:72,462);
  if(subtitle){ctx.fillStyle='#cfad78';ctx.font='bold 23px Georgia, serif';ctx.fillText(subtitle,256,110,454);}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
  mesh(s,new T.PlaneGeometry(w-.14,h-.10),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}),0,0,.089);
}
const halfHull=x=>5.04-Math.max(0,Math.abs(x)-8.9)**2*.035;
const bounds=Object.freeze({minX:-12.80,maxX:12.80,minZ:-4.88,maxZ:4.88});
function hull(p,m){
  const q=G(p,'Open cutaway: lapstrake sides, hull frames and deck boards');
  const rng=seed(0x6d2a1),rows=25,delta=.39;
  for(let row=0;row<rows;row++){
    const z=(row-(rows-1)/2)*delta;
    const maxX=Math.abs(z)>.01?Math.min(13.04,8.9+Math.sqrt(Math.max(0,(5.04-Math.abs(z)-.11)/.035))):13.04;
    const ends=[-maxX];let c=-maxX+2.0+rng()*2.3;
    for(;c<maxX-1.1;c+=2.28+rng()*2.05)ends.push(c);
    ends.push(maxX);
    for(let i=1;i<ends.length;i++){
      const f=ends[i-1],l=ends[i]-f;
      B(q,rng()<.15?m.floorLight:rng()<.17?m.floorPatch:m.floor,l-.018,.07,delta-.014,f+l*.5,-.037,z);
      if((row+i)%3===0)for(const o of [-.118,.118])B(q,m.iron,.028,.008,.028,f+.09,.002,z+o);
    }
  }
  // Unpainted cut exposes the heavy hull skirt below the interior floor.
  for(const side of [-1,1]){
    const seg=20;
    for(let i=0;i<seg;i++){
      const a=-13.08+i*26.16/seg,b=-13.08+(i+1)*26.16/seg;
      const za=side*halfHull(a),zb=side*halfHull(b);
      const mid=(a+b)*.5,zm=(za+zb)*.5,ang=-Math.atan2(zb-za,b-a),l=Math.hypot(zb-za,b-a);
      B(q,m.dark,l+.026,.48,.29,mid,-.29,zm).rotation.y=ang;
      const rows=side<0?9:2;
      for(let j=0;j<rows;j++){
        const floor=.15+j*.328,zoff=side*(.023+.026*j-.0026*j*j);
        B(q,j%4===2?m.wood:m.oil,l+.02,.308,.15,mid,floor,zm+zoff).rotation.y=ang;
      }
      B(q,m.trim,l+.018,.13,.21,mid,side<0?2.98:.607,zm+side*.023).rotation.y=ang;
    }
    for(const x of [-12.14,-10.22,-7.64,-5.20,-2.42,.5,3.37,6.35,9.14,11.63]){
      const z=side*halfHull(x),nz=z-side*.155;
      if(side<0){
        wire(q,m.trim,[[x,.045,nz+.42],[x,.19,nz+.235],[x,.56,nz+.088],[x,1.32,nz],[x,2.95,nz]],.101,10);
        for(const y of [.25,1.28,2.77])C(q,m.iron,.039,.039,.026,x,y,nz+.10,7).rotation.x=Math.PI*.5;
      }else{
        B(q,m.oil,.24,.81,.245,x,.300,nz);B(q,m.trim,.275,.074,.28,x,.74,nz);
      }
    }
  }
  for(const x of [-13.08,13.08]){
    const high=x<0?1.20:2.44,l=halfHull(x)*2;
    B(q,m.oil,.31,high,l,x,high*.5-.04,0);
    B(q,m.trim,.40,.105,l+.047,x,high,0);
    for(let z=-l*.5+.2;z<l*.5;z+=.68)B(q,m.wood,.030,high*.97,.034,x+(x<0?.17:-.17),high*.49,z);
  }
}
function port(p,m,x,y,z,r=1){
  const f=G(p,'Brass waterline porthole',x,y,z);f.scale.setScalar(r);
  D(f,m.dark,.458,0,0,.014);D(f,m.glass,.338,0,0,.031);
  const points=[[-.329,-.081],[-.25,-.05],[-.11,-.085],[.07,-.061],[.22,-.082],[.326,-.059]];
  const bottom=[[-.23,-.245],[-.12,-.306],[.0,-.332],[.12,-.307],[.23,-.245]];
  // Dark tide half sits inside the blue-green glass, not on the wall.
  const sh=new T.Shape([...points,...bottom.reverse()].map(([x,y])=>new T.Vector2(x,y)));
  mesh(f,new T.ShapeGeometry(sh),m.water,0,0,.040);
  for(const [yy,dx] of [[-.112,0],[-.166,.08],[-.235,-.044]])
    wire(f,m.wake,[[-.21+dx,yy,.05],[-.05+dx,yy+.018,.05],[.14+dx,yy,.05]],.008,5);
  torus(f,m.copper,.374,.046,0,0,.087);torus(f,m.brass,.331,.019,0,0,.105);
  for(let i=0;i<10;i++){const a=i*Math.PI*.2;C(f,m.brass,.025,.025,.021,Math.cos(a)*.402,Math.sin(a)*.402,.091,6).rotation.x=Math.PI*.5;}
}
function lantern(p,m,x,y,z,s=.84){
  const g=G(p,'Caged wick lantern',x,y,z);g.scale.setScalar(s);
  C(g,m.iron,.139,.123,.066);C(g,m.ember,.092,.106,.225,0,.143,0);
  C(g,m.brass,.056,.132,.112,0,.288,0);torus(g,m.dark,.058,.012,0,.373,0);
  for(let i=0;i<5;i++){const a=i*Math.PI*.4;C(g,m.iron,.014,.020,.243,Math.cos(a)*.105,.155,Math.sin(a)*.105,5);}
  return g;
}
function keg(p,m,x,y,z,s=1){
  const o=G(p,'Coopered tide cask',x,y,z);o.scale.setScalar(s);
  const form=[V(.28,0),V(.322,.07),V(.376,.31),V(.374,.48),V(.315,.70),V(.285,.744)].map(v=>new T.Vector2(v.x,v.y));
  mesh(o,new T.LatheGeometry(form,12),m.wood);
  C(o,m.trim,.280,.284,.022,0,.750,0,12);
  for(const [cy,r] of [[.111,.335],[.352,.383],[.615,.339]]) C(o,m.iron,r,r,.036,0,cy,0,12);
  for(let j=-2;j<=2;j++)B(o,m.oil,Math.sqrt(.074-(j*.09)**2)*2,.004,.009,0,.763,j*.09);
  return o;
}
function bottle(p,m,glass,x,y,z,h,s=1){
  const g=G(p,'Bottle and cork',x,y,z);
  C(g,glass,.10*s,.113*s,h*.67,0,h*.35,0,9);C(g,glass,.044*s,.10*s,h*.16,0,h*.765,0,9);
  C(g,glass,.043*s,.050*s,h*.19,0,h*.91,0,9);C(g,m.rope,.037*s,.039*s,.054,0,h*1.023,0,7);
}
function mug(p,m,x,y,z,mat=m.copper,s=1){
  const g=G(p,'Dockside crock mug',x,y,z);g.scale.setScalar(s);
  C(g,mat,.072,.059,.123,0,.063,0,9);C(g,m.ink,.053,.053,.006,0,.127,0,9);
  torus(g,mat,.069,.012,0,.123,0).rotation.x=Math.PI*.5;
  torus(g,mat,.044,.012,.07,.069,0);return g;
}
function plankSeat(p,m,x,z,w=1.9){
  B(p,m.trim,w,.10,.47,x,.47,z);
  for(const h of [-1,1]){B(p,m.oil,.14,.44,.39,x+h*(w*.5-.19),.22,z);B(p,m.dark,.24,.055,.39,x+h*(w*.5-.19),.055,z);}
  B(p,m.wood,w-.32,.092,.095,x,.236,z);
}
function table(p,m,x,z,w,d){
  for(const side of [-1,1]){B(p,m.oil,.18,.82,d*.74,x+side*(w*.5-.40),.41,z);B(p,m.trim,.34,.07,d*.90,x+side*(w*.5-.40),.05,z);}
  B(p,m.wood,w-.45,.14,.14,x,.47,z);
  const n=5;
  for(let i=0;i<n;i++)B(p,i===2?m.trim:m.wood,w,.12,d/n-.009,x,.88,z+((i+.5)/n-.5)*d);
}
function tavern(p,m,block){
  const t=G(p,'The Keel & Kettle · counter and galley');
  const x=5.52,z=-2.87;
  B(t,m.oil,4.83,.87,.84,x,.437,z);
  B(t,m.trim,5.05,.125,1.00,x,.946,z);
  B(t,m.brass,5.02,.036,.054,x,.845,z+.469);
  for(let i=0;i<6;i++){
    const cx=x+(i-2.5)*.77;
    B(t,m.wood,.689,.62,.094,cx,.474,z+.414);
    B(t,m.trim,.545,.485,.022,cx,.48,z+.474);
    B(t,m.oil,.502,.45,.021,cx,.48,z+.488);
    for(const dx of [-.219,.219])C(t,m.brass,.023,.023,.009,cx+dx,.68,z+.50,6).rotation.x=Math.PI*.5;
  }
  for(const dx of [-2.18,2.18])B(t,m.iron,.088,.779,.046,x+dx,.47,z+.526);
  rod(t,m.copper,[x-2.37,.23,z+.53],[x+2.37,.23,z+.53],.046,10);
  block('tavern-counter',x,z,5.07,1.04);
  const cx=5.90,cz=-4.46;
  B(t,m.oil,4.38,2.34,.105,cx,1.18,cz-.21);
  for(const dx of [-2.18,2.18])B(t,m.trim,.167,2.48,.507,cx+dx,1.24,cz);
  for(const cy of [.18,.80,1.46,2.05,2.45])B(t,m.trim,4.46,.078,.58,cx,cy,cz);
  for(let j=0;j<3;j++)for(let i=0;i<9;i++){
    const bx=cx+(i-4)*.44, y=[.84,1.50,2.09][j];
    if((i+j*2)%5===4)continue;
    if((i+j)%4===0)mug(t,m,bx,y,cz+.037,m.dish,1.14);
    else bottle(t,m,[m.ale,m.jar,m.plum,m.jar][(i+j*3)%4],bx,y,cz+.039,.21+((i*7+j)%6)*.038,.88+(i%3)*.14);
  }
  for(const bx of [4.35,5.44,6.62,7.60])keg(t,m,bx,.24,cz,.65+(bx%1)*.16);
  sign(t,m,'THE KEEL & KETTLE','TAVERN · BERTHS',3.44,.65,cx,2.44,-4.125);
  lantern(t,m,3.56,1.015,-2.78,.89);lantern(t,m,7.69,1.015,-2.86,.72);
  for(let i=0;i<4;i++)mug(t,m,5+i*.32,1.013,-2.77,i%2?m.dish:m.copper);
  B(t,m.cream,.39,.016,.46,4.45,1.016,-2.81).rotation.y=.18;
  for(let i=0;i<5;i++)B(t,m.ink,.23+(i%3)*.028,.003,.006,4.44,1.027,-2.96+i*.062).rotation.y=.18;
  // Copper-banded stove, bellied soup pot, and short stack under the beams.
  const galley=G(t,'Copperpot galley',9.47,0,-3.58);
  B(galley,m.dark,1.71,.093,1.39,0,.052,0);
  B(galley,m.iron,1.59,.715,1.18,0,.464,0);
  B(galley,m.copper,1.73,.11,1.30,0,.866,0);
  B(galley,m.dark,.69,.443,.21,0,.482,.580);
  B(galley,m.ember,.47,.239,.012,0,.507,.692);
  for(let i=0;i<5;i++)B(galley,m.iron,.021,.341,.030,(i-2)*.096,.491,.704);
  rod(galley,m.copper,[.30,.59,.715],[.54,.59,.715],.032,7);
  C(galley,m.dark,.117,.128,2.07,.53,1.911,-.34);
  for(const y of [1.24,2.22,2.91])C(galley,m.copper,.139,.139,.058,.53,y,-.34,10);
  ellipsoid(galley,m.iron,-.245,1.138,.045,.428,.319,.411);
  C(galley,m.copper,.379,.379,.050,-.245,1.36,.045,12);
  C(galley,m.dark,.359,.261,.093,-.245,1.413,.045,12);
  torus(galley,m.copper,.096,.022,-.245,1.50,.045);
  for(const dx of [-.42,.42])torus(galley,m.brass,.088,.019,-.245+dx,1.240,.049);
  const steams=Array.from({length:3},(_,i)=>{
    const s=ellipsoidSteam(galley,i);s.userData.phase=i/3;return s;
  });
  const stack=G(t,'Tea and supplies',.49,0,-3.85);
  keg(stack,m,0,.015,0);keg(stack,m,-.65,.012,-.1,.79);
  bottle(stack,m,m.jar,0,.782,0,.29,1.04);
  block('tapped-casks',.18,-3.88,1.56,.87);
  block('stove',9.47,-3.58,1.75,1.41);
  block('bar-back',5.9,-4.46,4.54,.66);
  return steams;
}
function ellipsoidSteam(p,i){
  const m=new T.MeshBasicMaterial({color:0xe2ceb5,transparent:true,opacity:.12,depthWrite:false});
  return mesh(p,new T.SphereGeometry(.117,8,4),m,-.23,.46+i*.1,.044);
}
function communal(p,m,block){
  const g=G(p,'Gathering room · the long table and story berth');
  const x=-.71,z=2.61;
  B(g,m.slate,5.81,.023,3.77,x,.016,z-.24);
  for(const y of [-1,1])B(g,m.rope,5.72,.009,.071,x,.032,z-.24+y*1.758);
  for(const a of [-1,1])for(let i=0;i<18;i++)
    B(g,m.brass,.019,.010,.102,x+a*2.84,.036,z-1.96+i*.188).rotation.y=Math.PI*.5;
  table(g,m,x,z,4.63,1.43);
  plankSeat(g,m,x,z-1.015,4.36);plankSeat(g,m,x,z+.994,4.36);
  block('long table',x,z,4.65,1.43);
  for(const side of [-1,1])block('table bench',x,z+side*1.01,4.43,.50);
  // A worn resin-marked playing board is part of the furniture, not a separate game.
  B(g,m.rust,1.18,.016,.71,x-.33,.951,z-.02);
  for(let j=0;j<5;j++)for(let i=0;i<7;i++)B(g,(j+i)%2?m.oil:m.cream,.084,.008,.084,x-.325+(i-3)*.089,.963,z+(j-2)*.089);
  for(const [ax,az,dye] of [[-.47,.12,m.copper],[-.14,-.12,m.iron],[-.32,-.10,m.brass],[-.39,.094,m.copper]])
    C(g,dye,.037,.041,.022,x+ax,.98,z+az,7);
  for(const [dx,dz] of [[-1.86,.28],[1.57,-.48],[.92,.36]])mug(g,m,x+dx,.943,z+dz,m.dish,1.15);
  lantern(g,m,x+1.83,.946,z-.10,.93);
  C(g,m.dish,.20,.16,.061,x-1.43,.975,z-.12,11);
  for(let i=0;i<3;i++)ellipsoid(g,m.rope,x-1.55+i*.115,1.014,z-.12,.063,.034,.041);
  // Port portholes look over the instrument nook and sheltered story bench.
  const a=G(g,'Old fiddler’s berth',-2.71,0,-3.47);
  B(a,m.oil,3.66,.12,.73,0,.49,0); B(a,m.rust,3.40,.136,.61,0,.612,.009);
  B(a,m.wood,3.66,.70,.205,0,.71,-.36);B(a,m.trim,3.73,.086,.25,0,1.06,-.365);
  for(const px of [-1.71,1.71]){B(a,m.oil,.18,.49,.67,px,.245,0);B(a,m.trim,.19,.075,.44,px,.90,.12);}
  for(const xx of [-1.25,-.84,-.43,-.02,.39,.80,1.21])B(a,m.rope,.012,.012,.55,xx,.684,.008);
  const fiddle=G(a,'Retired reed lute',.93,.635,.05);fiddle.rotation.z=-.32;fiddle.rotation.x=-.23;
  ellipsoid(fiddle,m.wood,0,.23,0,.181,.235,.087);ellipsoid(fiddle,m.trim,0,.30,.028,.142,.175,.073);
  D(fiddle,m.ink,.056,0,.266,.104);B(fiddle,m.oil,.061,.375,.060,0,.507,.048);
  B(fiddle,m.trim,.097,.129,.059,0,.739,.041);
  for(const side of [-1,1]){
    rod(fiddle,m.cream,[side*.017,.098,.088],[side*.013,.703,.081],.005,5);
    B(fiddle,m.brass,.034,.025,.037,side*.053,.746,.043);
  }
  block('story bench',-2.71,-3.60,3.76,.93);
  // No floor cask in the route between the table and the inn rooms. Its
  // lamp lives on a high bulkhead shelf beside the story berth instead.
  B(g,m.trim,.47,.065,.38,-4.97,1.64,-4.65);
  rod(g,m.iron,[-4.97,1.38,-4.83],[-4.97,1.64,-4.47],.028);
  lantern(g,m,-4.97,1.675,-4.62,.77);
  sign(g,m,'LONG TABLE','TAKE A SEAT',1.78,.53,-2.54,1.70,-4.80);
}
function innkeeper(p,m,block){
  const x=1.85,z=-3.61;
  const station=G(p,'Brindle · room keys and guest register',x,0,z);
  B(station,m.oil,1.44,.79,.57,0,.395,0);
  B(station,m.trim,1.56,.10,.71,0,.823,0);
  B(station,m.wood,1.34,.47,.043,0,.451,.296);
  B(station,m.oil,1.19,.365,.022,0,.452,.327);
  for(const side of [-1,1]){
    B(station,m.iron,.058,.69,.059,side*.677,.40,.317);
    B(station,m.brass,.080,.056,.062,side*.677,.696,.327);
  }
  sign(station,m,'BRINDLE','INNKEEPER',1.12,.30,0,.505,.371);
  sign(station,m,'GUEST BERTHS','REST BELOW THE WATERLINE',1.79,.45,0,2.66,-1.10,.06);
  const ledger=G(station,'Open register · stitched spine',-.26,.881,.13);
  ledger.rotation.y=.13;
  B(ledger,m.slate,.64,.041,.40);
  for(const side of [-1,1]){
    const page=B(ledger,m.cream,.299,.026,.363,side*.152,.032,0);
    page.rotation.z=side*.062;
    for(let i=0;i<5;i++)
      B(ledger,m.ink,.188-((i+side+1)%3)*.027,.005,.008,side*.155,.052,-.117+i*.045);
  }
  rod(ledger,m.rope,[0,.039,-.18],[0,.043,.18],.009,5);
  const rack=G(station,'Bent brass key pegs',.33,1.02,-.09);
  B(rack,m.oil,.48,.08,.27,0,-.11,0);
  rod(rack,m.iron,[-.18,.061,0],[.18,.061,0],.016);
  for(const nx of [-.135,.131]){
    rod(rack,m.iron,[nx,.061,0],[nx,-.074,-.006],.014);
    torus(rack,m.brass,.048,.009,nx,.03,.025);
    rod(rack,m.brass,[nx,-.010,.025],[nx+.017,-.101,.027],.010);
    B(rack,m.brass,.029,.015,.026,nx+.025,-.090,.029);
  }
  // The one-piece, inked frog echoes the A’jol cut-outs. A prop brace and
  // deck shoe make the intentionally temporary cardboard actor feel physical.
  const prop=G(station,'Brindle · hand-painted cardboard innkeeper',-.10,0,-.49);
  prop.rotation.y=.21;
  B(prop,m.oil,.78,.071,.38,0,.035,-.09);
  B(prop,m.dark,.48,.087,.13,0,.079,.013);
  rod(prop,m.wood,[.05,.10,-.37],[.05,1.45,-.049],.036);
  rod(prop,m.iron,[-.24,.05,-.33],[.25,.05,-.33],.034);
  if(typeof document==='object'){
    // Invisible until the alpha mask is ready; loading a new room must not
    // flash a beige rectangle in place of the cutout on slower connections.
    const print=new T.MeshBasicMaterial({opacity:0,alphaTest:.36,side:T.DoubleSide,color:0xd7c2a1,toneMapped:false});
    const back=new T.MeshBasicMaterial({opacity:0,alphaTest:.36,side:T.BackSide,color:0x827050,toneMapped:false});
    const art=new T.TextureLoader().load(BRINDLE_ART,()=>{print.opacity=back.opacity=1;});
    art.colorSpace=T.SRGBColorSpace;art.anisotropy=2;print.map=back.map=art;
    mesh(prop,new T.PlaneGeometry(1.94*4/3,1.94),print,0,.996,.064);
    // A dark rear card plane sits behind the inked face.
    mesh(prop,new T.PlaneGeometry(1.94*4/3,1.94),back,0,.996,.014);
  }
  block('innkeeper register',x,z,1.58,.74);
  block('innkeeper card stand',x-.10,z-.59,.81,.42);
}
function bunk(p,m,x,z,w,d,yaw,upper){
  const o=G(p,upper?'Twin berth bunks':'Stillwater rope bed',x,0,z);o.rotation.y=yaw;
  const warm=upper?m.rust:m.slate;
  const max=upper?2:1;
  for(const a of [-1,1])for(const b of [-1,1]){
    const h=upper?1.93:b<0?.94:.59;
    B(o,m.oil,.131,h,.139,a*(w/2-.09),h*.5,b*(d/2-.079));
    B(o,m.trim,.148,.047,.158,a*(w/2-.09),h,b*(d/2-.079));
  }
  for(let level=0;level<max;level++){
    const y=.42+level*.98;
    B(o,m.wood,w,.167,d,0,y,0);
    B(o,m.cream,w-.16,.131,d-.159,0,y+.147,.001);
    B(o,m.trim,w-.08,.135,.102,0,y+.24,-d*.47);
    B(o,m.trim,w-.08,.121,.101,0,y+.192,d*.47);
    ellipsoid(o,m.cream,0,y+.231,-d*.303,w*.327,.075,.244);
    const z1=-d*.134,z2=d*.431;
    B(o,warm,w-.135,.064,z2-z1,0,y+.237,(z1+z2)*.5);
    for(const dz of [z1+.09,z2-.099])B(o,m.cream,w-.150,.012,.037,0,y+.277,dz);
    for(let i=0;i<4;i++)for(let j=0;j<3;j++){
      const k=B(o,(i+j)%3===0?m.umber:upper?m.slate:m.sage,w*.13,.009,d*.091,
        (j-1)*w*.232,y+.274,z1+.265+i*(z2-z1-.39)/3);
      k.rotation.y=Math.PI*.25;
    }
    for(const side of [-1,1])B(o,warm,.038,.118,z2-z1,side*(w*.5-.061),y+.177,(z1+z2)*.5);
  }
  if(upper){
    for(const z of [d*.09,d*.31])rod(o,m.trim,[w*.48,.088,z],[w*.405,1.67,z],.047);
    for(const y of [.30,.59,.88,1.17,1.46])rod(o,m.trim,[w*.463,y,d*.09],[w*.463,y,d*.31],.031);
    rod(o,m.rope,[-w*.45,1.76,-d*.40],[-w*.45,1.76,d*.40],.036);
  }
}
function trunk(p,m,x,z){
  B(p,m.oil,.84,.37,.514,x,.215,z);B(p,m.wood,.87,.101,.54,x,.449,z);
  for(const a of [-1,1])B(p,m.iron,.044,.041,.553,x+a*.247,.517,z);
  B(p,m.brass,.081,.089,.027,x,.402,z+.274);
}
function roomWing(p,m,block){
  const w=G(p,'Inn wing · separate Stillwater and Reed Rooms');
  // Lintels and leave-through doorways, with low foreground and partition
  // walls to preserve the room silhouette from the playtest camera.
  const wx=-5.66,spans=[[-4.88,-3.04],[-1.26,1.19],[2.98,4.88]];
  for(const [i,[a,b]] of spans.entries()){
    const z=(a+b)*.5,depth=b-a,h=i===0?2.31:i===1?1.27:.65;
    B(w,m.oil,.18,h,depth,wx,h*.5,z);
    B(w,m.trim,.25,.102,depth+.024,wx,h,z);
    for(let zz=a+.185;zz<b;zz+=.31)B(w,m.wood,.037,h*.99,.027,wx+.099,h*.50,zz);
    block('inn bulkhead',wx,z,.22,depth);
  }
  for(const [z,label,des] of [[-2.15,'STILLWATER ROOM','QUIET BERTH'],[2.085,'REED ROOM','TWIN BUNKS']]){
    for(const zz of [z-.88,z+.88]){
      B(w,m.oil,.228,2.28,.188,wx,1.14,zz);
      B(w,m.copper,.065,.067,.21,wx+.135,2.04,zz);
    }
    B(w,m.trim,.234,.12,1.96,wx,2.27,z); B(w,m.iron,.24,.03,1.76,wx,.019,z);
    sign(w,m,label,des,1.61,.44,wx+.135,2.46,z,Math.PI*.5);
  }
  B(w,m.oil,7.33,.62,.182,-9.43,.308,0);
  B(w,m.trim,7.34,.075,.216,-9.43,.637,0);
  for(let i=0;i<12;i++)B(w,m.wood,.057,.59,.196,-12.84+i*.615,.29,0);
  block('room divider',-9.43,0,7.37,.20);
  for(const [x,z,mat] of [[-9.48,-2.27,m.slate],[-9.11,2.24,m.sage]]){
    B(w,mat,5.68,.023,3.64,x,.014,z);
    for(const s of [-1,1])B(w,m.rope,5.58,.006,.068,x,.028,z+1.75*s);
  }
  bunk(w,m,-10.97,-3.12,1.38,2.72,Math.PI*.5,false);
  block('Stillwater bed',-10.97,-3.12,2.72,1.38);
  bunk(w,m,-10.82,2.86,1.52,2.63,Math.PI*.5,true);
  block('Reed bunks',-10.82,2.86,2.63,1.62);
  trunk(w,m,-12.02,-1.78);block('Stillwater trunk',-12.02,-1.78,.87,.54);
  trunk(w,m,-11.81,1.35);block('Reed chest',-11.81,1.35,.87,.54);
  // Different room identities: a stillwater route chart and letter desk on
  // one side, stacked traveling blankets and twin berths on the other.
  table(w,m,-8.06,-4.10,1.55,.58);
  block('room chart desk',-8.06,-4.10,1.60,.61);
  B(w,m.paper,.45,.019,.38,-8.21,.948,-4.08).rotation.y=-.087;
  for(let n=0;n<5;n++)B(w,m.ink,.30-(n%3)*.04,.004,.009,-8.22,.960,-4.221+n*.059);
  lantern(w,m,-7.53,.945,-4.10,.76); lantern(w,m,-11.80,.515,1.32,.85);
  const chart=G(w,'Painter’s tide chart',-8.23,1.80,-4.698);
  B(chart,m.cream,1.32,.86,.035);
  for(const side of [-1,1])rod(chart,m.wood,[-.70,side*.434,.027],[.70,side*.434,.027],.037,7);
  wire(chart,m.slate,[[-.56,-.25,.035],[-.21,-.20,.035],[-.06,.05,.035],[.22,.13,.035],[.52,.32,.035]],.037,11);
  for(const [x,y] of [[-.51,-.19],[-.19,-.16],[.02,.055],[.26,.19],[.49,.27]])D(chart,m.rust,.031,x,y,.058);
  for(let i=0;i<4;i++){
    B(w,i%2?m.rust:m.cream,.76-i*.043,.091,.39,-7.29,.073+i*.094,4.18).rotation.y=i*.046;
  }
  for(const z of [-2.15,2.09])lantern(w,m,wx+.008,2.376,z+.86,.54);
}
function stairwell(p,m,block){
  const st=G(p,'Stairwell to the upper market deck',11.42,0,.12);
  B(st,m.trim,1.38,.045,2.38,.075,.024,0);
  for(let i=0;i<7;i++){
    const x=.23+i*.218,y=.215+i*.289;
    B(st,m.oil,.25,y,1.65,x,y*.5,0);
    B(st,m.trim,.29,.101,1.76,x-.025,y,0);
    for(const z of [-.73,.73])B(st,m.brass,.040,.014,.040,x-.106,y+.054,z);
  }
  for(const z of [-.919,.919]){
    for(const [x,y] of [[.05,0],[.73,.75],[1.47,1.85]]){
      B(st,m.oil,.13,1.116,.14,x,y+.558,z);
      B(st,m.copper,.16,.085,.17,x,y+1.10,z);
    }
    rod(st,m.wood,[.052,1.006,z],[.72,1.70,z],.068);
    rod(st,m.wood,[.72,1.70,z],[1.48,2.92,z],.068);
  }
  for(const z of [-1.062,1.06])lantern(st,m,-.025,1.209,z,.64);
  const riser=B(st,m.iron,.079,.035,1.56,-.044,.047,0);
  riser.name='Stair threshold';
  sign(st,m,'UPPER DECK','LANTERN PIER · STALLS',2.34,.57,1.32,2.68,-.01,-Math.PI*.5);
  block('stair treads',12.43,.12,1.57,2.00);
}
function districtLights(root,fireMat,steam){
  const group=G(root,'Light rig and quiet stove steam');
  const amb=new T.HemisphereLight(0xffe4c6,0x66514d,1.12);group.add(amb);
  const key=new T.DirectionalLight(0xffe9d5,1.04);key.position.set(2,8,7);group.add(key);
  const lamps=[
    [0xffad66,12.8,9.8,6.28,2.53,-.86],
    [0xffc786,9.9,8.8,-.63,2.55,2.0],
    [0xf6af72,7.2,9.8,-8.78,2.67,.43],
    [0x8ed5c4,5.1,7.4,-2.75,2.57,-4.45],
    [0xffbd80,7.1,6.4,11.13,2.12,.10]
  ].map(([color,I,r,x,y,z])=>{
    const light=new T.PointLight(color,I,r,2);light.position.set(x,y,z);group.add(light);return {light,I};
  });
  for(const o of steam){o.removeFromParent();o.position.add(V(9.47,0,-3.58));group.add(o);}
  return t=>{
    if(!Number.isFinite(t))return;
    lamps.forEach(({light,I},i)=>{light.intensity=I+.25*Math.sin(t*(3.41+i*.42)+i)+.095*Math.sin(t*9.1+i);});
    fireMat.emissiveIntensity=1.72+.22*Math.sin(t*5.1)+.105*Math.cos(t*9.9);
    for(const [i,o] of steam.entries()){
      const f=(t*.36+o.userData.phase)%1;
      o.scale.set(1+f*1.42,.86+f*1.17,1+f*1.29);
      o.position.set(9.23+.15*f+.055*Math.sin(f*7+i),1.51+f*1.13,-3.57+.175*f);
      o.material.opacity=.23*Math.sin(f*Math.PI);
    }
  };
}
/** Isolated walkable lower Gullet. +X is the stairs; +Z is the camera cutaway. */
export function makeBayouBelowScene(){
  const root=new T.Group();root.name='The Gullet · Lantern Hold';
  const stage=G(root,'Batched below-deck woodwork'),m=palette(),colliders=[];
  const block=(id,x,z,w,d)=>colliders.push(Object.freeze({id,x,z,w,d}));
  hull(stage,m);
  for(const [x,s] of [[-11.1,.89],[-7.12,.95],[-3.26,1],[.18,.94],[3.21,.75],[10.90,.94]]){
    const z=-halfHull(x)+.165;
    port(stage,m,x,1.98,z,s);
  }
  const seq=G(stage,'Inner stringers and beam ends');
  for(const [x,z] of [[-3.26,-4.60],[.78,-4.79],[3.26,-4.7],[10.12,-4.57]])
    lantern(seq,m,x,2.55,z,.65);
  sign(stage,m,'LANTERN HOLD','A WARM BERTH IN STILLWATER',3.83,.604,10.80,2.59,-3.94,-.085);
  const steam=tavern(stage,m,block);
  innkeeper(stage,m,block);
  communal(stage,m,block);roomWing(stage,m,block);stairwell(stage,m,block);
  const update=districtLights(root,m.ember,steam);
  assemble(stage);
  const anchors=Object.freeze({exit:V(11.28,0,.12),tavern:V(5.2,0,-1.4),innkeeper:V(1.85,0,-2.1),gather:V(-1.40,0,.81),
    roomA:V(-8.15,0,-1.90),roomB:V(-8.10,0,1.80)});
  const spawn=V(10.1,0,.18);
  function canOccupy(x,z,r=.28){
    if(!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(r)||r<0)return false;
    if(x-r<bounds.minX||x+r>bounds.maxX||Math.abs(z)+r>Math.min(bounds.maxZ,halfHull(Math.abs(x)+r)-.18))return false;
    return !colliders.some(c=>{
      const dx=Math.max(Math.abs(x-c.x)-c.w*.5,0),dz=Math.max(Math.abs(z-c.z)-c.d*.5,0);
      return dx*dx+dz*dz<=r*r;
    });
  }
  let disposed=false;
  function dispose(){
    if(disposed)return;disposed=true;
    const materials=new Set();
    root.traverse(o=>{o.geometry?.dispose();if(o.material)materials.add(o.material);});
    const textures=new Set();
    for(const m of materials){if(m.map)textures.add(m.map);m.dispose();}
    for(const t of textures)t.dispose();
    root.removeFromParent();root.clear();
  }
  return {group:root,spawn,bounds,canOccupy,anchors,update,dispose,colliders:Object.freeze(colliders)};
}
