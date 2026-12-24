// The second layer on each expansion: fixings, wear, stock and tools. It merges into the same batches, so it costs no extra draws
// for materials an area already uses. Nothing here is lettered, and nothing here can be used.
import * as T from 'three';
const HALF=Math.PI/2,TAU=Math.PI*2,DS={side:T.DoubleSide};
const arc=(n,f)=>Array.from({length:n},(_,i)=>f(i,i*TAU/n));

export function detailBellows(k,{Y,pleats,board,fire}){
 const {mat,box,cyl,ball,rock,ring,beam,tube,bolts,cloth,sack,rnd,put,into}=k,X=26,Z=-4.4;
 const iron=mat('rust',0x6a5a52),wood=mat('wood',0xb08a68),woodD=mat('wood',0x77563f),brick=mat('clay',0xa85a40),ash=mat('clay',0xb9ada0),dark=mat(null,0x140d0a),coal=mat(null,0x2a2523),cream=mat('kraft',0xf3e2bd),rope=mat('kraft',0xe6cf9f),red=mat('kraft',0xc25a3e),kraftD=mat('kraft',0xb08a62),sackM=mat('kraft',0xcaa06c);
 // Iron hoops with bolted joints.
 for(const [y,r] of [[.78,3.43],[2.05,3.31],[3.52,2.98]]){put(new T.TorusGeometry(r,.055,8,64),iron,X,Y+y,Z,HALF);bolts(iron,arc(18,(i,a)=>[X+Math.cos(a)*(r+.05),Y+y,Z+Math.sin(a)*(r+.05)]),.05);
  for(const a of [1.05,3.3]){box(iron,X+Math.cos(a)*(r+.05),Y+y,Z+Math.sin(a)*(r+.05),.16,.2,.34,-a);}}
 // Where the plaster has come away the brick courses show.
 for(const [a0,y0,rows,cols] of [[.62,.95,7,5],[2.35,1.1,6,6],[2.72,2.55,3,4],[4.2,.9,7,5],[5.5,1.15,5,4]])for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const e=Math.abs(i-(cols-1)/2)/(cols/2)+Math.abs(j-(rows-1)/2)/(rows/2);if(e>1.15||rnd()<.08)continue;const a=a0+(i+(j%2)*.5-cols/2)*.125,y=y0+j*.165,r=3.3-Math.max(0,y-.7)*.1-(y>2.5?(y-2.5)*.36:0);box(brick,X+Math.cos(a)*r,Y+y,Z+Math.sin(a)*r,.2+rnd()*.05,.14,.38,-a);}
 // Ladder to the shoulder.
 {const a=2.62,c=Math.cos(a),s=Math.sin(a),p=(r,y,o)=>[X+c*r-s*o,Y+y,Z+s*r+c*o];for(const o of [-.24,.24])beam(woodD,p(4.05,0,o),p(2.95,3.75,o),.05);for(let i=1;i<11;i++){const t=i/11;beam(wood,p(4.05-1.1*t,3.75*t,-.27),p(4.05-1.1*t,3.75*t,.27),.032);}}
 // Banding on the spines, and the soot that runs down from them.
 for(let i=0;i<6;i++){const a=i*TAU/6+.52,h=1.1+(i%3)*.34,x=X+Math.cos(a)*1.3,z=Z+Math.sin(a)*1.3;for(const t of [.3,.72])put(new T.TorusGeometry(.49-.08*t,.035,7,22),iron,x,Y+4.1+h*t,z,HALF);for(let j=0;j<5;j++){const b=rnd()*TAU;box(dark,x+Math.cos(b)*.43,Y+4+h-.22-rnd()*.16,z+Math.sin(b)*.43,.02,.3+rnd()*.25,.07,-b);}}
 // Hatch: brick arch, bars, a bed of coals and the ash raked out of it.
 for(let i=0;i<11;i++){const a=i*Math.PI/10;box(brick,X+Math.cos(a)*.86,Y+.98+Math.sin(a)*.6,Z+4.03,.24,.2,.16,0,0,a+HALF);}for(const s of [-1,1])for(let j=0;j<4;j++)box(brick,X+s*.86,Y+.18+j*.22,Z+4.03,.3,.19,.16);
 for(let i=0;i<6;i++)box(iron,X-.5+i*.2,Y+.62,Z+4.09,.045,.62,.045);box(iron,X,Y+.93,Z+4.09,1.24,.05,.06);
 for(let i=0;i<34;i++)rock(rnd()<.45?fire:coal,X-.62+rnd()*1.24,Y+.09+rnd()*.12,Z+4.12+rnd()*.3,.055+rnd()*.05,.8);
 for(let i=0;i<60;i++){const a=rnd()*Math.PI,q=.3+rnd()*2.1;rock(rnd()<.7?coal:ash,X+Math.cos(a)*q*1.1,Y+.012,Z+4.5+Math.sin(a)*q*.7,.018+rnd()*.045,.5);}
 // Pleats: red binding on the folds, laced down both sides.
 pleats.forEach((g,i)=>into(g,()=>{const t=i/10,h=1.7+t*1.55,d=(2.3+t*2.9)*(i%2?.9:1);for(const s of [-1,1]){box(red,0,s*h/2,0,.37,.07,d+.03);box(red,0,0,s*d/2,.37,h,.07);for(let j=0;j<7;j++)box(rope,0,-h/2+(j+.5)*h/7,s*(d/2+.045),.42,.035,.03,0,0,j%2?.5:-.5);}if(i%3===1){box(cream,.18,.2,d*.2,.02,.6,.7,0,.1);}}));
 into(board,()=>{for(let i=0;i<9;i++)box(wood,.11,0,-2.5+i*.625,.05,3.4,.57);bolts(iron,[-1.2,0,1.2].flatMap(y=>[-2.2,-1.1,0,1.1,2.2].map(z=>[.25,y,z])),.075,0,HALF);});
 // Frame fixings, block and tackle.
 for(const z of [-7.85,-1.35]){bolts(iron,[.35,1.4,2.6,3.7].map(y=>[35.33,Y+y,z]),.06,0,HALF);box(iron,35.15,Y+3.98,z,.42,.4,.42);beam(woodD,[35.15,Y+.3,z],[36.35,Y+.05,z],.09);}
 cyl(iron,35.4,Y+4.25,-1.35,.24,.14,.24,18,0,HALF);put(new T.TorusGeometry(.24,.05,8,20),rope,35.4,Y+4.25,-1.35,0,HALF);
 // Split fuel, sacks, a crate and a barrow of ash against the north edge.
 for(let j=0;j<4;j++)for(let i=0;i<11-j;i++){const x=29.75+i*.215+j*.107,r=.095+rnd()*.018;cyl(woodD,x,Y+.11+j*.185,-9.5,r,1,r,9,HALF);cyl(cream,x,Y+.11+j*.185,-8.985,r*.82,.02,r*.82,9,HALF);}
 for(const x of [29.6,32.25])box(woodD,x,Y+.42,-9.5,.09,.95,.9);
 for(const [x,z,s,a] of [[32.75,-9.55,.33,0],[33.3,-9.3,.3,2],[33,-9.35,.27,4]])sack(sackM,x,Y+(s<.29?.42:0),z,s,a);
 // Tools leaning on the coal box.
 beam(woodD,[21.98,Y,-2],[21.93,Y+1.55,-2.55],.03);box(iron,21.98,Y+.17,-1.97,.3,.36,.05,0,.3);beam(woodD,[22.3,Y,-1.96],[22.36,Y+1.6,-2.5],.028);for(let i=0;i<6;i++)beam(rope,[22.3,Y+.26,-2.04],[22.18+i*.05,Y,-1.9],.018,5);
 for(const s of [-1,1])for(const y of [.12,.46])box(iron,22.55+s*.61,Y+y,-2.6,.03,.06,.94);
 // New wicks hung to set from the doorway beam.
 for(let i=0;i<9;i++){const z=-.05+i*.262,l=.26+(i*7%4)*.045;beam(rope,[20.18,Y+2.44,z],[20.18,Y+2.3,z],.012,5);cyl(i%4===2?red:cream,20.18,Y+2.3-l/2,z,.042,l,.03,10);}
 bolts(iron,[[20.31,Y+2.55,-.2],[20.31,Y+2.55,2.2],[20.31,Y+2.3,-.2],[20.31,Y+2.3,2.2]],.045,0,HALF);
 // Low posts and slack chain along the drop.
 const run=(a,b,n)=>{for(let i=0;i<=n;i++){const t=i/n,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;box(iron,x,Y+.3,z,.13,.6,.13);cyl(iron,x,Y+.66,z,.1,.12,.03,8);if(i<n){const u=(i+1)/n,q=[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u];tube(iron,[[x,Y+.5,z],[(x+q[0])/2,Y+.24,(z+q[1])/2],[q[0],Y+.5,q[1]]],.028,14,6);}}};
 run([37.05,-9.9],[37.05,3.85],8);run([22,3.88],[37.05,3.88],8);run([22.2,-9.9],[28.9,-9.9],4);
 // A quilt over the rail, tools of a shift that ended early.
 cloth(mat('kraft',0xb65a42,DS),(u,v)=>[20.2+(v-.5)*.5*(Math.abs(v-.5)<.12?.5:.62),Y+.9-Math.max(0,Math.abs(v-.5)-.1)*1.55,-6.9+u*1.5+Math.sin(v*9)*.03],12,14);
 for(let i=0;i<3;i++)cyl(iron,33.5+i*.32,Y+.12,3.35,.13,.24,.15,12);
}

export function detailSiltworks(k,{Y}){
 const {mat,glow,box,cyl,ball,rock,beam,tube,bolts,cloth,sack,rnd,put}=k;
 const wood=mat('wood',0xc79a70),woodD=mat('wood',0x7d5638),iron=mat('rust',0x574a46),brick=mat('clay',0xb3583c),brickD=mat('clay',0x8c4331),stone=mat('clay',0xc9b392),cream=mat('kraft',0xf6e6c4),scarlet=mat('kraft',0xcf4f36),brass=mat('brass',0xe8b662),green=mat('moss',0xa9b45a),rope=mat('kraft',0xcaa876),band=mat('kraft',0xffa24e),teal=mat('jade',0x7fb3a6),reed=mat('kraft',0x7a4a2c),hot=glow(0xff8a2c,1.7),pane=glow(0xffb45a,.9),leaf=mat('moss',0xc4d070,DS);
 // Brick courses stand proud of the foundry front and side.
 for(let j=0;j<13;j++)for(let i=0;i<17;i++){const x=34.3+(i+(j%2)*.5)*.5,y=.16+j*.225;if(Math.abs(x-38.3)<1.75&&y<2.5||rnd()<.3||x>42.4)continue;if((Math.abs(x-35.2)<.62||Math.abs(x-41.4)<.62)&&y>1&&y<2.3)continue;box(rnd()<.35?brickD:brick,x,Y+y,-11.74,.46,.19,.07+rnd()*.06);}
 // Lit windows.
 for(const x of [35.2,41.4]){box(stone,x,Y+1.02,-11.66,1.2,.13,.3);box(woodD,x,Y+2.26,-11.68,1.24,.16,.2);for(const s of [-1,1])box(woodD,x+s*.55,Y+1.64,-11.7,.1,1.2,.16);box(pane,x,Y+1.64,-11.72,1,1.12,.03);box(iron,x,Y+1.64,-11.69,.04,1.12,.04);for(const y of [1.36,1.72,2.02])box(iron,x,Y+y,-11.69,1,.035,.04);}
 // Iron furniture round the mouth: lintel, hinged door swung open, a tray of cooling bars, a ladle on its hook.
 box(iron,38.3,Y+2.62,-11.5,3.1,.2,.24);bolts(brass,Array.from({length:9},(_,i)=>[37+i*.325,Y+2.62,-11.36]),.045,HALF);
 for(let i=0;i<4;i++)box(iron,39.95+i*.02,Y+1.05,-11.25+i*.27,.07,1.9,.25,.12);for(const y of [.5,1.6]){box(brass,40.02,Y+y,-10.85,.05,.1,1.15,.12);}
 for(let i=0;i<5;i++){box(iron,35.1+i*.42,Y+.08,-10.62,.38,.12,.62);box(i<2?band:hot,35.1+i*.42,Y+.16,-10.62,.22,.08,.46);}
 beam(iron,[36.9,Y+2.9,-11.7],[36.9,Y+3.05,-10.3],.07);tube(iron,[[36.9,Y+3,-10.35],[36.9,Y+2.75,-10.3],[36.9,Y+2.55,-10.35]],.03,10,6);cyl(iron,36.9,Y+2.22,-10.35,.24,.44,.31,18);put(new T.TorusGeometry(.31,.035,8,22),brass,36.9,Y+2.44,-10.35,HALF);
 // Roof: ridge vent, rolled seams, gutter and downpipe. Chimney rungs.
 for(let i=0;i<6;i++){const x=34.9+i*1.05;box(iron,x,Y+4.42,-13.95,.7,.34,.62);box(woodD,x,Y+4.63,-13.95,.84,.09,.86);}
 tube(iron,[[33.95,Y+2.72,-11.42],[42.6,Y+2.62,-11.42]],.085,20,8);tube(iron,[[42.62,Y+2.62,-11.42],[42.75,Y+2.3,-11.55],[42.75,Y+.2,-11.55]],.07,20,8);
 for(let i=0;i<13;i++)tube(iron,[[41.42,Y+3.9+i*.29,-14.2],[41.44,Y+3.92+i*.29,-14],[41.76,Y+3.92+i*.29,-14],[41.78,Y+3.9+i*.29,-14.2]],.022,8,5);
 // Lean-to in upright boards.
 for(let i=0;i<8;i++)box(i%3?wood:woodD,32.02+i*.275,Y+1.12,-12.66,.25,2.2-i*.0,.06);for(const y of [.5,1.7])box(iron,33,Y+y,-12.6,.86,.07,.04);cyl(brass,33.32,Y+1.05,-12.58,.05,.1,.05,10,HALF);
 for(let i=0;i<5;i++)box(iron,31.98,Y+.3+i*.42,-14.4,.05,.05,3.3);
 // Settling pools: gate wheels on posts, planks to walk the kerbs, cattail heads, lily pads and scum lines.
 const px=32.4,pz=-3.9;for(let i=0;i<2;i++)for(let j=0;j<2;j++){const x=px-1.51+i*3.02,z=pz-1.75+j*3.5;for(const s of [-1,1])box(woodD,x,Y+.72,z+s*.42,.12,.75,.12);box(wood,x,Y+1.1,z,.16,.12,1.05);cyl(brass,x,Y+.95,z,.03,.75,.03,8);put(new T.TorusGeometry(.2,.03,8,20),scarlet,x,Y+1.28,z,HALF);for(let q=0;q<3;q++)box(scarlet,x,Y+1.28,z,.38,.03,.035,q*Math.PI/3);}
 for(let i=0;i<54;i++){const x=px-1.2+rnd()*2.4,z=pz-3.05+rnd()*6.1,h=.62+rnd()*.7,lx=(rnd()-.5)*.3,lz=(rnd()-.5)*.3;if(Math.abs(z-pz)<.25)continue;beam(green,[x,Y+.2,z],[x+lx,Y+h,z+lz],.018,5);if(i%2)cyl(reed,x+lx,Y+h+.1,z+lz,.04,.24,.04,8);const a=rnd()*TAU;cloth(leaf,(u,v)=>[x+(u-.5)*.07*(1-v)+Math.cos(a)*v*v*.42,Y+.25+v*(h-.1)-v*v*v*.22,z+Math.sin(a)*v*v*.42],1,5);}
 for(let i=0;i<14;i++)put(new T.CylinderGeometry(1,1,.02,14,1,false,.4,5.6),leaf,px+1.75+rnd()*2.4,Y+.292,pz+(rnd()<.5?-1:1)*(.55+rnd()*2.4),0,rnd()*6,0,.13+rnd()*.12,1,.13+rnd()*.12);
 for(let i=0;i<40;i++)rock(rnd()<.5?reed:stone,px-4.2+rnd()*2.4,Y+.29,pz+(rnd()<.5?-1:1)*(.4+rnd()*2.7),.04+rnd()*.09,.35);
 // Sample jars in the order of the pools: brown, green, clear. A lamp, a scoop and a cloth on the bench.
 [0x6b451f,0x6f8a3a,0x5fb9bb].forEach((c,i)=>{const x=28.72+i*.24;cyl(mat(null,c,{roughness:.2}),x,Y+1,-9.75,.075,.2,.075,14);cyl(iron,x,Y+1.12,-9.75,.08,.04,.08,14);});
 cloth(mat('kraft',0xcf4f36,DS),(u,v)=>[30.55+u*.42,Y+(v<.55?.87:.87-(v-.55)*1.2)+.006*Math.sin(u*14),-9.45+Math.min(v,.55)*.75+(v>.55?.02+.02*Math.sin(u*11):0)],8,12);
 for(const [x,z,s,a] of [[28.75,-9.75,.24,1],[29.3,-9.4,.22,3]])sack(rope,x,Y,z,s,a);
 for(let i=0;i<16;i++)box(i%2?scarlet:cream,27.58+i*.28,Y+2.24-(i%2)*.015,-8.4,.27,.24+(i%2)*.05,.03,0,.08);
 // Stores by the foundry corner, a rope rail along the drop.
 for(const [x,z] of [[41.75,-10.3],[42.7,-10.4]]){cyl(wood,x,Y+.24,z,.31,.48,.38,18);cyl(wood,x,Y+.72,z,.38,.48,.31,18);for(const y of [.14,.48,.84])put(new T.TorusGeometry(y===.48?.385:.35,.025,6,26),iron,x,Y+y,z,HALF);cyl(woodD,x,Y+.95,z,.29,.03,.29,18);}
 box(wood,42.6,Y+.3,-9.55,.8,.6,.55,.14);for(const y of [.1,.3,.5])box(woodD,42.6,Y+y,-9.26,.84,.1,.03,.14);sack(rope,41.75,Y,-9.6,.28,2);
 for(let i=0,z=-9;z<1.8;z+=1.5,i++){box(woodD,43.15,Y+.45,z,.13,.9,.13);cyl(iron,43.15,Y+.93,z,.1,.08,.04,8);if(z<.2)for(const h of [.42,.78])tube(rope,[[43.15,Y+h,z],[43.15,Y+h-.14,z+.75],[43.15,Y+h,z+1.5]],.028,10,6);}
 // Pipe saddles, flanged joints and a pressure cock.
 for(const x of [29,31.6,34.4,37]){put(new T.TorusGeometry(.37,.04,8,22,Math.PI),iron,x,Y+.72,2.5,0,HALF);bolts(iron,[[x,Y+.46,2.14],[x,Y+.46,2.86]],.05);}
 for(const x of [30.2,35.6]){for(const s of [-1,1])cyl(iron,x+s*.05,Y+.72,2.5,.47,.07,.47,20,0,HALF);bolts(brass,arc(8,(i,a)=>[x+.12,Y+.72+Math.cos(a)*.41,2.5+Math.sin(a)*.41]),.035,0,HALF);}
 cyl(brass,36.4,Y+1.2,2.5,.05,.32,.05,8);cyl(brass,36.4,Y+1.45,2.5,.17,.08,.17,18,HALF);cyl(cream,36.4,Y+1.45,2.545,.14,.02,.14,18,HALF);box(scarlet,36.43,Y+1.48,2.57,.02,.12,.015,0,0,-.6);
}

export function detailTailrace(k,{F,dry,inPit,arch}){
 const {mat,glow,box,cyl,ball,rock,beam,tube,bolts,cloth,sack,rnd,put,into}=k;
 const wood=mat('wood',0xffffff),woodD=mat('wood',0x9a7a60),wet=mat('wet',0xffffff),bark=mat('wet',0xb58a64),barkD=mat('wet',0x86613f),iron=mat('rust',0x7a6a60),moss=mat('moss',0xffffff),rope=mat('kraft',0xcbb084),cream=mat('kraft',0xf3e4c0),mudL=mat('peat',0xffe6b4),mudD=mat('peat',0xd2b080),shell=mat(null,0x40525a,{roughness:.35}),bone=mat(null,0xd8c9a6),pool=mat(null,0x4d6a5c,{roughness:.05,metalness:.25}),glass=mat(null,0x4f8f7a,{roughness:.12}),cap=mat('kraft',0xd98a4e),spot=glow(0xffc26a,.75),leaf=mat('moss',0xb9c86c,DS),lampFire=glow(0xffc05a,1.4);
 into(dry,()=>{
  // Dried mud lifting in plates.
  for(let i=0;i<420;i++){const x=-1.4+rnd()*18.4,z=5+rnd()*17.4;if(inPit(x,z)<.75)continue;const r=.08+rnd()*.17;put(new T.CylinderGeometry(r,r*.9,.02,5+(rnd()*3|0)),rnd()<.6?mudL:mudD,x,F+.004,z,(rnd()-.5)*.1,rnd()*6,(rnd()-.5)*.1);}
  // Standing water in the low places.
  for(const [x,z,a,b] of [[5.3,16.1,.75,.26],[9.4,16.2,.9,.3],[13.6,17,.7,.24],[2.4,19.9,.6,.34],[1.2,8.4,.34,.8]])for(let i=0;i<3;i++)put(new T.CylinderGeometry(1,1,.012,24),pool,x+(i-1)*a*.62,F+.03+i*.0015,z+(i%2)*b*.4,0,rnd()*3,0,a*(.55+rnd()*.3),1,b*(.6+rnd()*.3));
  // Roots breaking out of the bank under the far shore.
  for(let i=0;i<15;i++){const x=3.4+i*.92+rnd()*.4,z=14.35+rnd()*.25,l=.8+rnd()*1.1;tube(i%3?bark:barkD,[[x,-.55-rnd()*.3,z-.35],[x+.1,-1.1,z+.28],[x+(rnd()-.5)*.7,-1.9,z+.5+rnd()*.2],[x+(rnd()-.5)*l,F+.04,z+.75+rnd()*.5]],.05+rnd()*.06,18,7);if(i%2)tube(barkD,[[x+.1,-1.1,z+.28],[x+.5,-1.6,z+.55],[x+.65,-2.2,z+.5]],.03,10,6);}
  // Freshwater mussels on the posts and in the mud, a fish that ran out of river.
  for(let i=0;i<90;i++){const x=.5+rnd()*16,z=15.2+rnd()*6.6;if(inPit(x,z)<1)continue;ball(shell,x,F+.03,z,.05+rnd()*.03,.022,.03,6);}
  for(const x of [-1,3.05])for(const z of [9.3,11.7])for(let i=0;i<16;i++){const a=rnd()*TAU;ball(rnd()<.6?shell:moss,x+Math.cos(a)*.14,F+.15+rnd()*1.1,z+Math.sin(a)*.14,.045,.06,.04,6);}
  {const x=4.6,z=20.9;for(let i=0;i<9;i++){const t=i/9;box(bone,x+t*.85,F+.06,z+Math.sin(t*2)*.08,.03,.03,.3*(1-t)+.05,.3);}tube(bone,[[x-.1,F+.06,z],[x+.4,F+.075,z+.06],[x+.95,F+.05,z+.08]],.014,12,5);ball(bone,x-.2,F+.07,z,.13,.05,.09,8);}
  // Anchor and chain nobody came back for.
  {const x=7.7,z=21;beam(iron,[x-.55,F+.12,z+.25],[x+.55,F+.72,z-.15],.065);tube(iron,[[x-1.02,F+.4,z-.25],[x-.75,F+.08,z+.05],[x-.55,F+.06,z+.3],[x-.42,F+.1,z+.6],[x-.6,F+.45,z+.88]],.075,24,8);beam(woodD,[x+.4,F+.62,z-.62],[x+.42,F+.66,z+.38],.055);put(new T.TorusGeometry(.13,.032,8,18),iron,x+.66,F+.8,z-.19,.4,.6);
   let p=[x+.7,F+.7,z-.2];for(let i=0;i<30;i++){const t=i/29,q=[x+.7-t*3.2+Math.sin(t*9)*.25,F+.05+Math.max(0,.65-t*4),z-.3-Math.sin(t*4)*.4];put(new T.TorusGeometry(.06,.018,6,12),iron,q[0],q[1],q[2],i%2?HALF:.3,t*5);p=q;}}
  // Broken crate and a keg at the far end of the bed.
  {const x=16.4,z=15.5;box(wood,x,F+.26,z,.85,.08,.7,.3,.12);for(let i=0;i<4;i++)box(i%2?wood:woodD,x-.34+i*.22,F+.3,z+.3,.18,.52+rnd()*.12,.05,.3,-.1);for(let i=0;i<3;i++)box(woodD,x+.42,F+.24,z-.2+i*.2,.05,.46,.17,.3,0,.2);cyl(wood,x+.65,F+.27,z-.1,.26,.62,.26,16,HALF,.5);for(const s of [-.2,.2])put(new T.TorusGeometry(.27,.022,6,24),iron,x+.65,F+.27,z-.1+s,0,.15);}
  // Net over the skiff's stern, a lamp still hooked to it, bottles in the mud.
  for(let i=0;i<10;i++){const t=i/9;tube(rope,[[6.2+t*1.5,F+.95-.1*t,18.1],[6.1+t*1.6,F+.62,17.75],[6+t*1.75,F+.06,17.45+.1*Math.sin(i)]],.012,12,4);}for(let j=0;j<6;j++){const t=j/5;tube(rope,[[6.2-.2*t,F+.95-.85*t,18.1-.62*t],[6.9,F+.88-.86*t+.03,18.05-.62*t],[7.75,F+.85-.8*t,18.1-.62*t]],.012,14,4);}
  for(let i=0;i<9;i++)ball(cap,6+i*.2,F+.08,17.42+.1*Math.sin(i),.05,.05,.05,8);
  for(const [x,z,a] of [[8.3,16.7,.4],[8.55,16.95,2],[3.1,17.6,1.1],[13.2,15.5,2.6]]){cyl(glass,x,F+.07,z,.055,.24,.055,12,HALF,a);cyl(glass,x+Math.sin(a)*-.17,F+.07,z+.15*Math.cos(a),.022,.12,.022,8,HALF,a);}
  // The skiff's lamp, still lit.
  beam(woodD,[5.75,F+.3,18.6],[5.7,F+1.95,18.5],.045);beam(iron,[5.7,F+1.9,18.5],[6.05,F+1.98,18.4],.022);box(iron,6.05,F+1.9,18.4,.26,.05,.26);box(lampFire,6.05,F+1.72,18.4,.17,.26,.17);box(iron,6.05,F+1.56,18.4,.24,.05,.24);
  // Loose boards off the walk, stair fixings.
  for(const [x,z,r,l] of [[2.6,18.4,.5,1.6],[12.2,15.9,1.2,1.3],[9,21,.2,1.8],[1,12.9,1.4,1.5]])box(rnd()<.5?wood:woodD,x,F+.05,z,l,.05,.2,r,.03);
  bolts(iron,Array.from({length:11},(_,i)=>[-1.62,-.08-i*.236,14.2+i*.355]).concat(Array.from({length:11},(_,i)=>[-.28,-.08-i*.236,14.2+i*.355])),.035);
 });
 // Rail heads, coiled line and a mooring post on the landing.
 for(const [x,z] of [[-8,13.95],[-6.2,13.95],[-4.4,13.95],[-2.6,13.95],[-7.6,12.32],[-5.7,12.32],[-3.8,12.32],[-1.9,12.32],[-.12,12.32]]){box(iron,x,1.03,z,.17,.05,.17);cyl(rope,x,.5,z,.1,.12,.1,10);}
 for(let i=0;i<4;i++)put(new T.TorusGeometry(.2-.012*i,.035,8,20),rope,-.42,.1+i*.06,12.72,HALF);
 bolts(iron,Array.from({length:14},(_,i)=>[-9.2+i*.68,.07,12.52]).concat(Array.from({length:14},(_,i)=>[-9.2+i*.68,.07,13.78])),.03);
 // The arch: shelf fungus, ferns, trailing moss and small lit caps along the underside.
 const c=k.curve(arch);
 for(let i=0;i<46;i++){const t=.05+rnd()*.9,p=c.getPoint(t),a=rnd()*TAU,q=.42;put(new T.SphereGeometry(1,10,5,0,TAU,0,HALF),cap,p.x+Math.cos(a)*q*.4,p.y+(rnd()-.4)*.5,p.z+(rnd()<.5?-1:1)*q,0,0,0,.09+rnd()*.12,.05,.09+rnd()*.1);}
 for(let i=0;i<34;i++){const p=c.getPoint(.1+rnd()*.8),l=.35+rnd()*1,z=p.z+(rnd()-.5)*.5;tube(moss,[[p.x,p.y-.32,z],[p.x+.05*Math.sin(i),p.y-.32-l*.5,z+.04],[p.x+.1*Math.sin(i*2),p.y-.32-l,z]],.014,8,4);if(i%3===0)ball(spot,p.x+.1*Math.sin(i*2),p.y-.34-l,z,.04,.055,.04,8);}
 for(let i=0;i<20;i++){const p=c.getPoint(.12+rnd()*.76);for(let j=0;j<5;j++){const a=j*TAU/5+rnd(),l=.4+rnd()*.3;cloth(leaf,(u,v)=>[p.x+Math.cos(a)*v*l-Math.sin(a)*(u-.5)*.13*(1-v*v),p.y+.36+v*.3-v*v*.45,p.z+Math.sin(a)*v*l+Math.cos(a)*(u-.5)*.13*(1-v*v)],2,5);}}
 for(const [x,z] of [[10.4,6.3],[17.1,8.2]])for(let i=0;i<9;i++){const a=rnd()*TAU,q=.8+rnd()*.7,h=.1+rnd()*.16;cyl(cream,x+Math.cos(a)*q,h/2,z+Math.sin(a)*q,.025,h,.02,8);put(new T.SphereGeometry(1,10,5,0,TAU,0,HALF),cap,x+Math.cos(a)*q,h,z+Math.sin(a)*q,0,0,0,.08,.06,.08);}
}

export function detailPumpRoom(k){
 const {mat,glow,box,cyl,ball,beam,tube,bolts,cloth,sack,rnd,put,rock}=k,W=4.2,D=3.6;
 const wood=mat('wood',0xe0b184),woodD=mat('wood',0x8a5f40),wallD=mat('kraft',0xc79a68),red=mat('kraft',0xd0583c),teal=mat('jade',0x86c4b4),iron=mat('rust',0x564a46),brass=mat('brass',0xf0bd68),cream=mat('kraft',0xfff0cf),coal=mat(null,0x1b1715),lamp=glow(0xffd27a,2.2),oil=mat(null,0x120d0a,{roughness:.12}),sackM=mat('kraft',0xcaa06c);
 // Board and batten, a chair rail, pegs. The wall behind the approved log stays clear.
 for(let i=0;i<13;i++){const z=-3.35+i*.56;for(const s of [-1,1])if(!(Math.abs(z)<.01))box(wallD,s*(W-.015),1.75,z,.05,1.75,.05);}for(const s of [-1,1])box(woodD,s*(W-.05),.93,0,.09,.09,7.1);
 for(let i=0;i<16;i++){const x=-4+i*.53;if(x>-.8&&x<1.4||x>2.4&&x<3.6)continue;box(wallD,x,1.4,-D+.015,.05,2.5,.05);}box(woodD,-2.6,.93,-D+.05,3,.09,.09);
 // Flanges, bolts and brackets on the manifold.
 for(const [x,y,z,rx] of [[-3.62,1.35,-1.6,HALF],[-3.62,1.32,0,HALF],[-3.6,1.28,1.1,HALF],[-2.2,1.22,-1.55,HALF]]){for(const s of [-1,1])cyl(iron,x,y,z+s*.06,.39,.07,.39,20,rx);bolts(brass,arc(8,(i,a)=>[x+Math.cos(a)*.34,y+Math.sin(a)*.34,z+.12]),.032,HALF);}
 for(const z of [-2,.5]){beam(iron,[-4.15,1.05,z],[-3.45,1.05,z],.045);beam(iron,[-4.15,.55,z],[-3.55,1.02,z],.035);}
 for(const y of [.14,.6,1.05,1.36])put(new T.TorusGeometry(.86,.03,8,40),brass,-2.2,y,.1,HALF);bolts(brass,arc(14,(i,a)=>[-2.2+Math.cos(a)*.8,1.59,.1+Math.sin(a)*.8]),.04);
 for(const [x,z] of [[-3.2,-.8],[-1.45,-.8],[-3.2,2.2],[-1.5,2.2]])bolts(iron,[[x,.18,z]],.06);
 // Three pressure cocks on one board, each reading a little differently.
 box(woodD,-2.55,2.1,-D+.08,1.5,.62,.07);[-.9,.15,1.1].forEach((a,i)=>{const x=-3+i*.45;cyl(brass,x,2.13,-D+.16,.19,.09,.19,24,HALF);cyl(cream,x,2.13,-D+.215,.155,.02,.155,24,HALF);beam(red,[x,2.13,-D+.235],[x+Math.sin(a)*.12,2.13+Math.cos(a)*.12,-D+.235],.01);tube(brass,[[x,1.95,-D+.14],[x+.03,1.6,-D+.16],[x-.05,1.5,-D+.4]],.018,12,6);});
 // Shelf of jars between the posts.
 box(wood,-1.95,1.62,-D+.2,1.15,.06,.34);for(const x of [-2.4,-1.5])beam(iron,[x,1.59,-D+.34],[x,1.3,-D+.05],.018);[0x6b451f,0x5fb9bb,0x7f8a3a,0xb56a2c].forEach((c,i)=>{const x=-2.33+i*.24,h=.17+(i%2)*.07;cyl(mat(null,c,{roughness:.18}),x,1.65+h/2,-D+.2,.075,h,.075,14);cyl(iron,x,1.67+h,-D+.2,.08,.04,.08,14);});
 // Spanners and a hammer on the left panel, in size order.
 for(let i=0;i<4;i++){const z=1.42+i*.23,l=.34+i*.07;box(iron,-W+.08,1.62,z,.03,l,.05);put(new T.TorusGeometry(.05,.02,6,12,4.6),iron,-W+.08,1.62+l/2+.04,z,0,HALF,0);bolts(brass,[[-W+.08,1.62+l/2-.05,z]],.018,0,HALF);}
 // Receiver: vents, feet, an aerial, and a flex that runs up the wall to the hut roof.
 for(let i=0;i<7;i++)box(coal,1.52+i*.14,1.755,-3,.07,.012,.4);for(const x of [1.52,2.38])cyl(iron,x,.885,-2.65,.04,.05,.04,8);beam(iron,[2.2,1.75,-3.2],[1.95,2.6,-3.42],.012);ball(brass,1.95,2.6,-3.42,.03,.03,.03,8);
 tube(coal,[[1.95,1.2,-3.36],[1.3,1,-3.48],[1.5,1.9,-3.52],[1.55,2.75,-3.55]],.02,40,6);tube(coal,[[2.4,1,-3.35],[3.2,1.03,-3.5],[3.75,1.1,-3.5],[3.95,1.8,-3.5],[4.08,2.7,-3.3]],.018,40,6);
 // Desk clutter: papers squared off, pencils, a cloth, a second cup.
 for(let i=0;i<5;i++)box(cream,3.32+rnd()*.02,.876+i*.012,-2.95,.34,.01,.44,.05+rnd()*.08);cyl(teal,2.75,.95,-3.2,.06,.15,.07,12);for(let i=0;i<4;i++)beam(i%2?red:brass,[2.75,.95,-3.2],[2.72+i*.025,1.2,-3.22+i*.015],.009,6);
 box(woodD,2.65,.62,-2.36,.9,.16,.06);cyl(brass,2.65,.62,-2.31,.03,.05,.03,10,HALF);
 cloth(mat('kraft',0x4f8f84,DS),(u,v)=>[1.32+u*.3,(v<.4?.88:.88-(v-.4)*.75)+.008*Math.sin(u*16),-2.6+Math.min(v,.4)*.72+(v>.4?.03+.02*Math.sin(u*9+1):0)],8,10);
 // Mat inside the door, oil under the motor, a drain, sweepings and a broom.
 for(let i=0;i<11;i++)box(i%4===1?red:i%4===3?teal:cream,0,.014,1.35+i*.115,1.5,.018,.11);for(let i=0;i<12;i++)for(const s of [-1,1])box(cream,-.7+i*.127,.012,s>0?2.63:1.24,.03,.01,.1);
 for(const [x,z,r] of [[-1.25,1.3,.2],[-1.1,1.55,.12],[-1.32,.55,.09]])put(new T.CylinderGeometry(1,1,.006,20),oil,x,.006,z,0,0,0,r,1,r*.7);
 cyl(iron,1,.008,-.6,.16,.02,.16,18);for(let i=0;i<4;i++)box(coal,.91+i*.06,.02,-.6,.02,.01,.2);
 beam(woodD,[3.98,0,2.05],[4.1,1.5,1.95],.022);for(let i=0;i<8;i++)beam(sackM,[3.99,.28,2.05],[3.86+i*.03,0,1.95+i*.03],.016,5);
 // Lamp on a cord over the pump, strapped kit chest, spare sheaves, sacking.
 for(const s of [-1,1])box(iron,3.3+s*.4,.36,2.85,.07,.66,.8);bolts(brass,[[2.9,.5,2.45],[3.7,.5,2.45],[2.9,.2,2.45],[3.7,.2,2.45]],.03,HALF);
 sack(sackM,3.62,.56,1.05,.2,1);for(let i=0;i<3;i++)put(new T.TorusGeometry(.17,.045,8,20),i%2?red:brass,3.3,.76+i*.07,2.8,HALF);
 for(let i=0;i<5;i++)rock(coal,3.45+rnd()*.2,.45,.1+rnd()*.16,.05);
}

export function detailKeeperTable(k){
 const {mat,glow,box,cyl,ball,beam,tube,bolts,cloth,put,rnd}=k,H=.875;
 const wood=mat('wood',0xffffff),woodD=mat('wood',0x8f6a4a),cream=mat('kraft',0xfff0cf),teal=mat('jade',0xffffff),red=mat('kraft',0xd2553b),brass=mat('brass',0xf0bd68),iron=mat('rust',0x6a5a52),flame=glow(0xffcf7a,1.6),ink=mat(null,0x16211f,{roughness:.2}),green=mat(null,0x6f8d5a);
 // Dividers walked along the blue line, a rule, a lens.
 for(const s of [-1,1])beam(brass,[-2.12,H+.3,2.3],[-2.12+s*.1,H+.005,2.33+s*.03],.012,8);ball(brass,-2.12,H+.31,2.3,.026,.026,.026,8);
 put(new T.TorusGeometry(.1,.014,8,26),brass,-1.68,H+.02,2.3,HALF);beam(woodD,[-1.59,H+.02,2.36],[-1.42,H+.02,2.5],.016);
 for(let i=0;i<9;i++)box(woodD,-1.66+i*.058,H+.013,2.42+.0*i,.006,.006,.03,.7);
 // Candle stub in a dish, ink, rolled charts tied with red, a stack of closed notebooks.
 cyl(brass,-3.12,H+.01,2.98,.13,.02,.15,20);cyl(cream,-3.12,H+.09,2.98,.05,.15,.045,14);for(let i=0;i<5;i++)ball(cream,-3.12+Math.cos(i*1.3)*.05,H+.03+i*.02,2.98+Math.sin(i*1.3)*.05,.018,.03,.018,6);ball(flame,-3.12,H+.21,2.98,.018,.045,.018,8);
 cyl(ink,-1.12,H+.05,2.05,.055,.09,.05,12);beam(cream,[-1.12,H+.08,2.05],[-1.02,H+.36,1.98],.012,6);
 for(let i=0;i<3;i++){const z=2.9+i*.09,y=H+.045+(i===1?.075:0);cyl(cream,-2.25,y,2.87+(i===1?.045:i*.045),.042,.95-i*.1,.042,14,0,HALF);put(new T.TorusGeometry(.046,.01,6,16),red,-2.4+i*.2,y,2.87+(i===1?.045:i*.045),0,HALF);}
 [[red,.34,.24],[teal,.3,.22],[woodD,.32,.2]].forEach(([m,w,d],i)=>{box(m,-1.35,H+.03+i*.055,2.86,w,.045,d,.1+i*.22);box(cream,-1.35,H+.03+i*.055,2.868,w-.02,.034,d,.1+i*.22);});
 // Contour bands, pins and thread. Blank land otherwise.
 for(const [r,x,z] of [[.16,-2.72,2.58],[.1,-2.72,2.58],[.13,-1.78,2.08],[.08,-1.78,2.08]])put(new T.TorusGeometry(r,.0035,5,30),green,x,H-.003,z,HALF,0,0,1,.7,1);
 const pins=[[-2.85,2.02],[-2.45,2.42],[-1.62,2.55]];pins.forEach(([x,z])=>{beam(iron,[x,H,z],[x,H+.06,z],.005,5);ball(red,x,H+.066,z,.017,.017,.017,8);});for(let i=0;i<2;i++)beam(red,[pins[i][0],H+.05,pins[i][1]],[pins[i+1][0],H+.05,pins[i+1][1]],.004,5);
 // Under the table: a lidded crate and a pair of boots left to dry.
 box(wood,-2.75,.2,2.35,.7,.38,.5);for(const x of [-3.02,-2.48])box(iron,x,.2,2.35,.05,.4,.53);box(woodD,-2.75,.41,2.35,.74,.05,.54);
 for(const x of [-1.72,-1.5]){box(ink,x,.05,2.42,.13,.09,.34);cyl(ink,x,.24,2.32,.075,.34,.085,12);}
 bolts(iron,[[-3.3,.86,1.85],[-1,.86,1.85],[-3.3,.86,2.95],[-1,.86,2.95]],.022);
}
