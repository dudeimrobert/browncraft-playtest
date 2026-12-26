import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {WICK_SURFACES,WICK_RISE,wickGround} from './last-wick.js';

const clamp=n=>Math.max(0,Math.min(1,n)), ease=n=>{n=clamp(n);return n*n*(3-2*n);};

export function buildLastWickScene(){
 const group=new T.Group();group.name='Last Wick Refuge | Emberpood';
 const mat=(color,o={})=>new T.MeshStandardMaterial({color,roughness:.94,metalness:0,...o});
 const brick=[0x5b3a30,0x6c4435,0x7b5040,0x4a322c].map(c=>mat(c));
 const cinder=[0x6a5a50,0x75645a,0x5e5049].map(c=>mat(c)), clay=mat(0xa9805f), pale=mat(0xcbb08a), rut=mat(0x4b3f39);
 const scorch=mat(0x2c2220), char=mat(0x2a2422), kraft=mat(0x9a7650), kraftDark=mat(0x6d5036), wood=mat(0x5a4433);
 const iron=mat(0x3a3d3c,{roughness:.66,metalness:.5}), brass=mat(0xc99348,{roughness:.5,metalness:.5});
 const cloth=mat(0x7f8c74), chalk=mat(0xe9dcc3), slate=mat(0x36403f), ash=mat(0xb9ada0), cap=mat(0xf4ead6,{emissive:0x8a6b42,emissiveIntensity:.25});
 const paper=(color,opacity=1)=>new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:opacity<1,opacity,depthWrite:opacity===1});
 let seed=7331;const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);

 // Corrugated card grain and an ember bed, painted once on small canvases.
 const canvas=(size,draw,repeat=1)=>{
  if(typeof document==='undefined')return null;
  const c=document.createElement('canvas');c.width=c.height=size;const x=c.getContext?.('2d');if(!x)return null;
  draw(x,size);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.setScalar(repeat);t.anisotropy=4;return t;
 };
 const grain=canvas(128,(x,s)=>{
  x.fillStyle='#e4dccf';x.fillRect(0,0,s,s);
  for(let i=0;i<s;i+=8){x.fillStyle='rgba(70,48,38,.07)';x.fillRect(i,0,3,s);}
  for(let i=0;i<700;i++){x.fillStyle=rnd()<.6?'rgba(60,42,36,.15)':'rgba(255,244,222,.24)';x.fillRect(rnd()*s,rnd()*s,1+rnd()*4,.6+rnd());}
 });
 if(grain)for(const m of [...brick,...cinder,clay,pale,scorch,char,kraft,kraftDark])m.map=grain;
 const coals=canvas(512,(x,s)=>{
  x.fillStyle='#2b1d19';x.fillRect(0,0,s,s);
  for(let i=0;i<520;i++){x.fillStyle=rnd()<.5?'rgba(20,12,11,.34)':'rgba(92,62,52,.22)';x.beginPath();x.ellipse(rnd()*s,rnd()*s,4+rnd()*22,3+rnd()*12,rnd()*3,0,7);x.fill();}
  const cell=64,pt=(i,j)=>{const n=s/cell,a=((i%n)+n)%n,b=((j%n)+n)%n,h=Math.sin(a*127.1+b*311.7)*43758.5,k=Math.sin(a*269.5+b*183.3)*24634.6;return [(i+.2+.6*(h-Math.floor(h)))*cell,(j+.2+.6*(k-Math.floor(k)))*cell];};
  // Most cracks have gone cold. Only a few still carry fire.
  const live=(i,j,k)=>{const n=s/cell,h=Math.sin((((i%n)+n)%n)*41.3+(((j%n)+n)%n)*97.7+k*53.9)*9137.3;return h-Math.floor(h);};
  for(const [w,c,need] of [[7,'#1a100e',1],[6,'#4f2116',.42],[2.6,'#8f3a18',.3],[1.1,'#d9782f',.15]]){
   x.lineWidth=w;x.strokeStyle=c;x.lineJoin='round';
   for(let j=-1;j<=s/cell;j++)for(let i=-1;i<=s/cell;i++){
    const p=pt(i,j);for(const [k,q] of [pt(i+1,j),pt(i,j+1)].entries()){if(live(i,j,k)>need)continue;x.beginPath();x.moveTo(...p);x.quadraticCurveTo((p[0]+q[0])/2+(live(i,j,k+2)-.5)*26,(p[1]+q[1])/2+(live(i,j,k+4)-.5)*26,...q);x.stroke();}
   }
  }
 },9);

 // Static geometry is batched per material, so the whole refuge costs a handful of draws.
 const batches=new Map();
 const put=(geo,m,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{
  geo.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(1,1,1)));
  const g=geo.index?geo.toNonIndexed():geo;if(g!==geo)geo.dispose();
  if(!batches.has(m))batches.set(m,[]);batches.get(m).push(g);
 };
 const box=(x,y,z,w,h,d,m,ry=0,rz=0,rx=0)=>put(new T.BoxGeometry(w,h,d),m,x,y,z,rx,ry,rz);
 const tube=(x,y,z,r,h,m,rx=0,rz=0,r2=r)=>put(new T.CylinderGeometry(r2,r,h,10),m,x,y,z,rx,0,rz);
 const rock=(x,y,z,sx,sy,sz,m)=>{const g=new T.DodecahedronGeometry(1,0);g.scale(sx,sy,sz);put(g,m,x,y,z,0,rnd()*3,(rnd()-.5)*.2);};
 const mesh=(geo,m,x,y,z,parent=group)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.receiveShadow=true;parent.add(o);return o;};
 const node=(x,y,z,parent=group)=>{const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o;};

 // Ember bed far below the paths.
 const bed=mesh(new T.PlaneGeometry(130,120),new T.MeshBasicMaterial({color:coals?0xb99688:0x3a1c14,map:coals}),0,-3.6,-6);bed.rotation.x=-Math.PI/2;

 // Walkable ground. Tops follow the same height rule as collision.
 const topFor={landing:cinder[0],yard:cinder[1],laneA:scorch,lee:clay,laneB:scorch,steps:clay,refuge:pale,ramp:clay,road:cinder[2]};
 for(const {id,rect:[a,b,c,d]} of WICK_SURFACES){
  const g=new T.PlaneGeometry(b-a,d-c,Math.max(1,Math.round((b-a)*2)),Math.max(1,Math.round((d-c)*2)));g.rotateX(-Math.PI/2);g.translate((a+b)/2,0,(c+d)/2);
  const p=g.attributes.position,uv=g.attributes.uv,lift=id==='road'?.004:0;
  const slope=id==='ramp'?(x,z)=>WICK_RISE*clamp((9-z)/5):id==='refuge'?()=>WICK_RISE:id==='steps'?(x)=>WICK_RISE*clamp((x-7)/3):()=>0;
  for(let i=0;i<p.count;i++){p.setY(i,slope(p.getX(i),p.getZ(i))+lift);uv.setXY(i,p.getX(i)/3,p.getZ(i)/3);}
  g.computeVertexNormals();put(g,topFor[id]);
  // Torn-card strata under each platform.
  const hi=id==='refuge'?WICK_RISE:0;
  for(let k=0;k<4;k++){const o=k*.16;box((a+b)/2,hi-.42-k*.8-(id==='ramp'?.02:0),(c+d)/2,b-a+o+.02,.78,d-c+o+.02,brick[(k+id.length)%4]);}
  if(id==='ramp')for(let k=0;k<5;k++)box((a+b)/2,WICK_RISE*(1-(k+1)/5)-.02,4.5+k,b-a-.04,WICK_RISE/5*(5-k)*.2+.02,.98,clay);
  if(!/lane/.test(id))for(let k=0;k<(b-a)*(d-c)/7;k++){
   const x=a+.5+rnd()*(b-a-1),z=c+.4+rnd()*(d-c-.8);
   if(id!=='steps'&&id!=='ramp')box(x,hi+.012,z,.25+rnd()*.8,.014,.05+rnd()*.12,rut,(rnd()-.5)*.8);
  }
 }
 // Scorch strokes point straight out of the flues, so the danger lane reads without colour.
 for(const [x0,x1] of [[-6,-1],[2,7]])for(let i=0;i<16;i++)box(x0+.35+i*(x1-x0-.7)/15,.012,-2.5+rnd()*1.2+(i%3),.05+rnd()*.07,.012,1.6+rnd()*2.1,i%4?char:kraftDark,(rnd()-.5)*.09);
 // Chipped chalk line at every safe edge.
 for(const x of [-6.12,-.88,1.88,7.12])for(let i=0;i<7;i++)box(x,wickGround(x,0)+.02,-2.5+i*.83,.085,.016,.52,chalk,(rnd()-.5)*.07);

 // The furnace wall, laid in uneven courses.
 const course=(x0,x1,z,h,depth=1.1,base=0)=>{
  for(let row=0;row*.46<h;row++)for(let x=x0+(row%2?-.38:0);x<x1-.05;x+=.98){
   const l=Math.max(x,x0),r=Math.min(x+.94,x1);if(r-l>.1)box((l+r)/2,base+.22+row*.46,z-depth/2+(rnd()-.5)*.07,r-l,.42,depth,brick[(rnd()*4)|0]);
  }
 };
 course(-19.4,-6.05,-4.55,3.1);course(-6.5,8,-3.2,3.5,1.4);
 box(-6.3,1.6,-4.1,.55,3.2,1.9,brick[3]);
 for(let i=0;i<19;i++)box(-19+i*1.44,(i<9?3.42:3.86)+rnd()*.14,i<9?-5.1:-3.9,1.36,.24,1.5,kraftDark,(rnd()-.5)*.05);
 // Kilns and chimneys shoulder up behind it.
 for(const [x,z,s] of [[-15,-11,3.6],[-5.5,-11.5,5.2],[5,-11,4.1]]){
  for(let k=0;k<5;k++)tube(x,-1+s*(.2+k*.3),z,s*(1-k*.15),s*.31,brick[k%4],0,0,s*(.93-k*.15));
  tube(x,s*1.75,z,s*.2,s*.9,char);tube(x,s*2.2,z,s*.26,.22,iron);
 }
 // Hot throat of the big kiln, seen over the wall. It is the source the keeper could never reach.
 const throat=[[2.05,0x3a0f08],[1.7,0x8a2409],[1.25,0xd9570f],[.72,0xffa63a]].map(([r,c],k)=>{
  const pts=[];for(let i=0;i<22;i++){const a=i/22*Math.PI*2,q=r*(k?.86+rnd()*.24:1);pts.push(new T.Vector2(Math.cos(a)*q,Math.sin(a)*q));}
  const o=mesh(new T.ShapeGeometry(new T.Shape(pts)),new T.MeshBasicMaterial({color:c}),-5.5,5.3-k*.16,-7.4+k*.03);o.userData.tone=new T.Color(c);return o;
 });
 for(let i=0;i<13;i++){const a=i/13*Math.PI*2;box(-5.5+Math.cos(a)*2,5.3+Math.sin(a)*2,-7.2,.72,.5,.6,brick[i%4],0,a+Math.PI/2);}

 // Paper flames. A single tongue shape, cut in three tones.
 const tongue=(w,h)=>{const s=new T.Shape();s.moveTo(-w*.5,0);s.bezierCurveTo(-w*.72,h*.34,-w*.12,h*.42,-w*.2,h*.7);s.quadraticCurveTo(-w*.04,h*.62,w*.05,h);s.bezierCurveTo(w*.13,h*.7,w*.62,h*.45,w*.5,0);s.closePath();return new T.ShapeGeometry(s,7);};
 const hotMats=[paper(0xe4541c,.72),paper(0xffa02f,.86),paper(0xffe6a0,.94)], wickMats=[paper(0xf08a2c),paper(0xffe2a0)];
 const flues=[];
 for(const x of [-5,-3.5,-2,3,4.5,6]){
  tube(x,.72,-3.12,.52,.36,iron,Math.PI/2);tube(x,.72,-2.96,.6,.09,brass,Math.PI/2);tube(x,.72,-2.92,.42,.05,char,Math.PI/2);
  const f=node(x,.72,-2.86);
  hotMats.forEach((m,i)=>[0,1,2].forEach(k=>{
   const o=mesh(tongue(1.25-i*.33,5.7-i*1.35),m,0,0,0,f);o.rotation.set(Math.PI/2,0,0);o.renderOrder=3+i;
   const h=node(0,0,0,f);h.rotation.z=k*Math.PI/3;h.add(o);
  }));
  f.visible=false;flues.push(f);
 }
 const wick=(x,y,z,s=1,parent=group)=>{
  const g=node(x,y,z,parent);
  for(const [i,m] of wickMats.entries())for(const r of [0,Math.PI/2]){const o=mesh(tongue(.3-i*.13,.62-i*.24),m,0,.01,i*.012,g);o.rotation.y=r;}
  g.scale.setScalar(s);return g;
 };
 // Draught lamps. These four tell the player everything.
 const draught=[];
 for(let i=0;i<4;i++){const x=-17.5+i*1.4;box(x,1.36,-4.28,.09,.09,.7,iron);tube(x,1.42,-3.95,.17,.13,brass,0,0,.22);draught.push(wick(x,1.5,-3.95,1.35));}
 for(const [x,y,z] of [[-6.45,1.85,-2.95],[.5,2.72,-2.45],[8.1,2.25,-2.9]]){tube(x,y,z,.16,.13,brass,0,0,.21);box(x,y-.1,z-.35,.08,.08,.8,iron);draught.push(wick(x,y+.08,z,1.3));}

 // Vent stand: louvres, wheel, and a stamped plate (a ring, and a line leaving it).
 box(-11,.95,-4.45,1.9,1.9,.35,iron);
 const ventGlow=new T.MeshBasicMaterial({color:0xff9a3c});mesh(new T.PlaneGeometry(1.42,.98),ventGlow,-11,1.18,-4.262);
 const slats=[0,1,2,3].map(i=>mesh(new T.BoxGeometry(1.46,.27,.045),iron,-11,.8+i*.25,-4.2));
 const wheel=node(-11,.42,-4.05);mesh(new T.TorusGeometry(.33,.045,6,20),brass,0,0,0,wheel);
 for(let i=0;i<3;i++)mesh(new T.BoxGeometry(.05,.62,.04),brass,0,0,0,wheel).rotation.z=i*Math.PI/3;
 box(-11,2.18,-4.33,.62,.42,.05,brass);put(new T.TorusGeometry(.095,.018,5,18),char,-11.06,2.18,-4.295);box(-10.88,2.18,-4.295,.2,.026,.02,char);

 // Spore tray, its hot ledge, and three chalk outlines where it used to sit.
 box(-7.4,.36,-4.3,1.5,.72,.5,brick[2]);box(-7.4,.75,-4.24,1.62,.07,.66,iron);
 [-4,-3.1,-2.1].forEach((z,i)=>{const x=-9.05-i*.12;for(const s of [-1,1]){box(x+s*.5,.02,z,.045,.014,.62,chalk);box(x,.02,z+s*.31,1,.014,.045,chalk);}});
 function makeTray(){
  const g=new T.Group();mesh(new T.BoxGeometry(1.02,.09,.62),clay,0,.045,0,g);
  for(const [x,z,w,d] of [[0,.29,1.06,.07],[0,-.29,1.06,.07],[.5,0,.07,.6],[-.5,0,.07,.6]])mesh(new T.BoxGeometry(w,.17,d),clay,x,.09,z,g);
  const caps=[];
  for(let i=0;i<6;i++){
   const x=-.31+(i%3)*.31,z=i<3?-.13:.13;const heap=mesh(new T.ConeGeometry(.105,.12,8),ash,x,.14,z,g);heap.rotation.y=i;
   const c=node(x,.18,z,g);mesh(new T.CylinderGeometry(.022,.03,.17,6),cap,0,.085,0,c);mesh(new T.SphereGeometry(.095,10,6,0,Math.PI*2,0,Math.PI/2),cap,0,.16,0,c);c.scale.setScalar(.001);caps.push(c);
  }
  group.add(g);return {g,caps};
 }
 const tray=makeTray();

 // Lee stone: the one safe breath in the middle.
 rock(.5,.9,-2.75,1.25,1.75,.62,brick[1]);box(.5,2.5,-2.75,1.9,.2,1,kraftDark,.04);box(.1,.42,-2.16,1.1,.3,.35,brick[0]);
 for(const [i,h] of [.2,.34,.28,.2,.34,.16].entries())box(-.2+i*.12,1.35,-2.16,.026,h,.02,chalk,0,(i-2)*.05);

 // The refuge: patched lean-to, shelf, hearth, bench, cups.
 const Y=WICK_RISE;
 course(10,20.2,-9.15,2.7,.7,Y);
 for(const [x,z,h] of [[10.15,-6.9,2.6],[20,-6.9,2.6],[10.15,-9,3.3],[20,-9,3.3]])box(x,Y+h/2,z,.2,h,.2,wood);
 box(15.1,Y+2.62,-6.9,10.2,.17,.2,wood);
 for(let i=0;i<9;i++)box(10.62+i*1.13,Y+3.03+(i%2)*.035,-8.05,1.1,.075,2.65+(i%3)*.12,i%4===2?cloth:i%3?kraft:kraftDark,0,0,.27);
 for(const y of [.62,1.24]){box(11.5,Y+y,-8.4,2.5,.08,.82,wood);}
 for(const x of [10.35,12.65])box(x,Y+.75,-8.4,.1,1.5,.75,wood);
 for(const [x,y] of [[10.9,1.28],[12.1,.66],[10.95,.66]]){
  box(x,Y+y+.05,-8.36,.92,.13,.58,clay);
  for(let i=0;i<5;i++){const px=x-.3+i*.15,pz=-8.45+(i%2)*.2;tube(px,Y+y+.19,pz,.02,.15,cap);const g=new T.SphereGeometry(.075+rnd()*.04,8,5,0,Math.PI*2,0,Math.PI/2);put(g,cap,px,Y+y+.26,pz);}
 }
 for(let i=0;i<9;i++){const a=i/8*Math.PI;box(15.5+Math.cos(a)*1.02,Y+.72+Math.sin(a)*.92,-8.25,.44,.36,.95,brick[(i+1)%4],0,a+Math.PI/2);}
 box(15.5,Y+.09,-8,2.9,.18,1.4,brick[3]);for(const s of [-1,1])box(15.5+s*1.05,Y+.38,-8.25,.46,.76,.95,brick[1]);
 box(15.5,Y+2.35,-8.75,1,1.7,.7,brick[2]);tube(15.5,Y+3.9,-9,.32,1.7,char);
 mesh(new T.PlaneGeometry(1.6,1.45),new T.MeshBasicMaterial({color:0x5c2010}),15.5,Y+.88,-8.55);
 const hearth=node(15.5,Y+.2,-8.1);[[-.32,1],[.06,1.6],[.4,1.1]].forEach(([x,s])=>wick(x,0,0,s*1.05,hearth));
 for(let i=0;i<5;i++)tube(15.1+i*.2,Y+.25,-7.95,.06,.8,char,Math.PI/2,.3);
 // One glove on a nail, a row of cups, a rolled mat for anyone still out.
 box(13.55,Y+1.75,-8.72,.05,.05,.2,iron);box(13.55,Y+1.5,-8.62,.2,.36,.09,kraftDark);for(let i=0;i<4;i++)box(13.48+i*.05,Y+1.26,-8.62,.036,.16,.07,kraftDark);
 for(let i=0;i<4;i++)tube(17.45+i*.36,Y+.82,-8.5,.1,.19,i===2?clay:chalk);box(18,Y+.68,-8.5,1.9,.09,.55,wood);for(const x of [17.2,18.8])box(x,Y+.34,-8.5,.12,.68,.45,wood);
 tube(18.6,Y+.2,-7.55,.2,1.5,cloth,0,Math.PI/2);tube(13.05,Y+.2,-7.3,.19,.36,kraft);for(let i=0;i<9;i++)tube(12.97+(i%3)*.08,Y+.42,-7.38+((i/3)|0)*.08,.02,.14,chalk);
 // Tally slate. Its back faces out until the last tray is safe.
 box(19.55,Y+.9,-5.5,.14,1.8,.14,wood);
 const board=node(19.38,Y+1.62,-5.5);
 mesh(new T.BoxGeometry(.09,1.12,1.5),wood,0,0,0,board);mesh(new T.BoxGeometry(.03,.95,1.33),slate,-.055,0,0,board);
 for(let r=0;r<4;r++)for(let i=0;i<(r===3?3:6);i++)mesh(new T.BoxGeometry(.012,.13,.022),chalk,-.075,.33-r*.2,-.5+i*(r<2?.2:.12),board);
 for(const y of [.14,-.08])mesh(new T.BoxGeometry(.012,.022,.8),chalk,.05,y,0,board);
 // Edge rails keep the south side readable.
 for(let i=0;i<5;i++){box(10.2+i*1.15,Y+.4,3.85,.11,.8,.11,wood);if(i<4)box(10.78+i*1.15,Y+.68,3.85,1.15,.07,.07,wood,0,(rnd()-.5)*.05);}
 for(let i=0;i<5;i++)box(20.02,Y+.4,-3.4+i*1.7,.11,.8,.11,wood);box(20.02,Y+.68,0,.07,.07,7,wood);

 // The last wick, its tarred cord, and the two storm shutters it holds shut.
 box(18.55,Y+.75,2.65,.16,1.5,.16,wood);tube(18.55,Y+1.53,2.65,.24,.14,brass,0,0,.3);
 const last=wick(18.55,Y+1.6,2.65,1.9);
 const cord=[mesh(new T.BoxGeometry(.035,.035,1.75),char,18.55,Y+1.42,3.5),mesh(new T.BoxGeometry(3.5,.035,.035),char,16.85,Y+1.42,4.35)];
 const shutter=(x,y,z,len,ry)=>{const g=node(x,y,z);g.rotation.y=ry;for(let i=0;i<6;i++)mesh(new T.BoxGeometry(len/6-.05,1.25+(i%2)*.09,.12),i%3?kraft:kraftDark,-len/2+(i+.5)*len/6,.62,0,g);mesh(new T.BoxGeometry(len,.12,.17),iron,0,.95,0,g);return g;};
 const shutters=[shutter(17,Y,4.32,3.95,0),shutter(-11.86,0,11,3.95,Math.PI/2)];
 for(const [x,y,z] of [[14.94,Y,4.32],[19.06,Y,4.32],[-11.86,0,8.95],[-11.86,0,13.05]])box(x,y+.75,z,.2,1.5,.2,iron);
 const road=[];
 for(const [x,z] of [[14.6,9.25],[8.6,12.75],[2.6,9.25],[-3.4,12.75],[-9.4,9.25]]){box(x,.62,z,.13,1.24,.13,wood);tube(x,1.28,z,.18,.12,brass,0,0,.23);road.push(wick(x,1.34,z,1.45));}

 // Cinder mounds soften every authored edge. None reach into a walking line.
 for(const [ax,s,e,side] of [[-21.4,4,15,1],[-19.5,-4,4,1],[15.5,-21,-12,0],[4.7,-11,-7,0],[13.6,-11,19,0],[8.3,-10,14,0],[20.6,-8,4,1],[19.5,5,13,1],[3.8,-5.8,6.6,0],[4.7,10.5,14.6,0]])
  for(let j=s;j<=e;j+=1.05+rnd()*.5){const x=side?ax:j,z=side?j:ax,hi=x>=10&&z<5?Y:0;rock(x,hi-1.55-rnd()*.35,z,.55+rnd()*.5,1+rnd()*.4,.55+rnd()*.5,brick[(rnd()*4)|0]);}
 for(let i=0;i<30;i++){const x=-40+i*2.8,z=-19-rnd()*11,h=3+rnd()*7;rock(x,h*.12-1.5,z,2+rnd()*2.6,h*.72,1.7+rnd()*2.6,i%3?char:brick[3]);}
 for(let i=0;i<26;i++)rock(-34+rnd()*70,-3.3,17+rnd()*13,1+rnd()*2,1+rnd()*1.7,1+rnd()*2,i%2?char:brick[3]);

 for(const [m,list] of batches){const o=mesh(mergeGeometries(list,false),m,0,0,0);o.name='wick-static';list.forEach(g=>g.dispose());}
 batches.clear();

 // Three lights only: furnace, hearth, last wick.
 const light=(c,i,d,x,y,z)=>{const l=new T.PointLight(c,i,d,1.7);l.position.set(x,y,z);group.add(l);return l;};
 const glow=light(0xff7a2c,0,22,.5,2.4,.6), home=light(0xffb868,26,17,14.8,Y+2.3,-5.4), lampLight=light(0xffc46e,0,13,17.6,Y+2.5,2.4);
 light(0xffb45e,15,14,-14.8,2.6,-2.4);

 return {group,update(time,state,view,{carry=false,player=null,trayAge=Infinity,lampAge=Infinity,reduced=false}={}){
  const wob=(i,k=1)=>reduced?0:Math.sin(time*(5.2+i%3)+i*2.1)*.09*k, lean=view.lean;
  flues.forEach((f,i)=>{const h=view.heat;f.visible=h>.02;if(f.visible)f.scale.set(.75+h*.4,.6+h*.55+wob(i,.8),Math.max(.05,h)*(1.02+wob(i+3,.45)));});
  throat.forEach((o,k)=>{const b=Math.max(view.heat,lean<0?-lean*.75:0);o.material.color.copy(o.userData.tone).multiplyScalar(.38+b*.72);if(k)o.scale.setScalar(.72+b*.3+wob(k,.35));});
  draught.forEach((g,i)=>{const drawIn=Math.max(0,-lean);g.rotation.set(lean*1.12+wob(i,.5),0,wob(i+1));g.scale.y=g.scale.x*(1-Math.max(0,lean)*.25+drawIn*.4);});
  glow.intensity=view.heat*78;
  slats.forEach(s=>{s.rotation.x=state.vent?0:1.12;});wheel.rotation.z=state.vent?2.2:0;
  ventGlow.color.setHex(state.vent?0x1d1310:0xff9a3c);
  // Tray lives on the ledge, in the hands, or on the shelf.
  if(state.tray){tray.g.position.set(12.1,Y+1.28,-8.36);tray.g.rotation.set(0,0,0);}
  else if(carry&&player){const a=player.rotation.y;tray.g.position.set(player.position.x+Math.sin(a)*.62,player.position.y+1.02,player.position.z+Math.cos(a)*.62);tray.g.rotation.set(0,a,0);}
  else{tray.g.position.set(-7.4,.79,-4.22);tray.g.rotation.set(0,0,0);}
  tray.caps.forEach((c,i)=>c.scale.setScalar(state.tray?Math.max(.001,ease((trayAge-.5-[2,0,3,1,5,4][i]*.55)/1.3)*1.25):.001));
  board.rotation.y=state.tray?Math.PI*(1-ease((trayAge-.6)/.9)):Math.PI;
  hearth.children.forEach((g,i)=>g.rotation.set(0,0,wob(i,.7)));
  last.visible=state.lamp;last.rotation.z=wob(2,.6);lampLight.intensity=state.lamp?30*ease(lampAge/.7):0;
  cord.forEach((c,i)=>{const k=state.lamp?clamp(1-(lampAge-.25-i*.45)/.5):1;c.visible=k>.01;c.scale[i?'x':'z']=Math.max(.01,k);if(i)c.position.x=16.85-1.75*(1-k);else c.position.z=3.5+.87*(1-k);});
  shutters.forEach((g,i)=>{const k=state.lamp?ease((lampAge-1.1-i*.5)/.6):0;g.position.y=(i?0:Y)-k*1.62;g.visible=k<.99;});
  road.forEach((g,i)=>{g.visible=state.lamp&&lampAge>1.6+i*.42;g.rotation.z=wob(i,.8);});
 }};
}
