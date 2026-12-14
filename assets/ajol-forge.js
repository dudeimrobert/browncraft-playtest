import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Anvil remains at the world-space landmark. Workshop dressing is one movable assembly.
// Positive local Z is the open apron; the roof shades only the working bench and hearth.
const CUTOUT_URL = new URL('./ajol/blacksmith-cutout.webp?v=2.12.8', import.meta.url).href;
const IRON_SHAPE = [
  [-.69,.05],[-.20,.045],[-.13,.22],[-.20,.33],[-.77,.42],
  [-1.08,.61],[-1.05,.67],[-.43,.62],[.66,.62],[.65,.40],
  [.34,.33],[.24,.18],[.34,.05],[.70,.04],[.70,-.08],[-.68,-.08]
];
const SOLIDS = [
  {x:0,z:0,r:.61}, {x:-2.18,z:-2.03,r:1.12}, {x:1.47,z:-2.36,r:.52},
  {x:2.6,z:-2.36,r:.57}, {x:1.82,z:.39,r:.51}, {x:-3.24,z:-.38,r:.46},
  {x:-2.65,z:1.56,r:.48}, {x:3.45,z:-1.45,r:.26}, {x:-3.57,z:-3.46,r:.26},
  {x:3.46,z:-3.46,r:.26}
];
const clamp = (v,lo,hi) => Math.max(lo,Math.min(hi,v));
const frac = n => n - Math.floor(n);
const jitter = n => frac(Math.sin(n * 43.331 + 9.12) * 13758.5453);
const nudge = n => jitter(n)-.5;

export function buildAjolForge(origin, {groundAt} = {}) {
  const G = THREE;
  const root = new G.Group();
  root.name = 'Anvil';
  root.position.copy(origin);
  Object.defineProperty(root.userData,'anvil',{value:root});
  root.userData.hubSolids = SOLIDS.map(x=>({...x}));
  root.userData.approach = { x:0, z:1.75, r:1.04 };
  root.userData.footprint = {minX:-4.35,maxX:4.23,minZ:-3.95,maxZ:2.40};
  const byMat=new Map();
  const sample=(x,z)=>{
    const y=groundAt?.(origin.x+x,origin.z+z);
    return Number.isFinite(y) ? clamp(y-origin.y,-.65,.65) : 0;
  };
  const standard=(color,roughness=.93,metalness=0)=>new G.MeshStandardMaterial({color,roughness,metalness});
  const shades = cols => cols.map(c=>standard(c));
  const wood=shades([0x533b29,0x71513a,0x64432d,0x825d40]);
  const stone=shades([0x4b4a41,0x5d5a4d,0x6a6251,0x42413c,0x746958]);
  const shingle=shades([0x534936,0x67523d,0x5e4b39,0x604635]);
  const iron = standard(0x343c3d,.67,.47), wornIron=standard(0x555c54,.56,.42);
  const rust=standard(0x604639,.83,.20), black=standard(0x242520,.95,.10);
  const burlap = standard(0x9c8859,.97), hide = standard(0x844e34,.86);
  const water=standard(0x536a62,.23,.03);
  const coalGlow = new G.MeshStandardMaterial({color:0x9c431e,emissive:0xef4a15,emissiveIntensity:1.05,roughness:.95});
  const coalBlack = standard(0x322720,.98), embers = new G.MeshBasicMaterial({color:0xffa346});
  const cloth = standard(0x485244,.97);
  const euler=new G.Euler(), mat4=new G.Matrix4(), q=new G.Quaternion();
  const p=new G.Vector3(), scale=new G.Vector3(1,1,1);
  function staticGeo(g,m,x,y,z,rx=0,ry=0,rz=0){
    const geom = g.index ? g.toNonIndexed() : g;
    if(g!==geom) g.dispose();
    euler.set(rx,ry,rz);q.setFromEuler(euler);
    mat4.compose(p.set(x,y,z),q,scale);
    geom.applyMatrix4(mat4);
    if(!byMat.has(m))byMat.set(m,[]);
    byMat.get(m).push(geom);
  }
  const box=(m,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>staticGeo(new G.BoxGeometry(w,h,d),m,x,y,z,rx,ry,rz);
  const cyl=(m,x,y,z,a,b,h,n=9,rx=0,ry=0,rz=0)=>staticGeo(new G.CylinderGeometry(a,b,h,n),m,x,y,z,rx,ry,rz);
  const ring=(m,x,y,z,r,t,rx=0,ry=0,rz=0)=>staticGeo(new G.TorusGeometry(r,t,6,18),m,x,y,z,rx,ry,rz);
  function line(m,a,b,r=.035,r2=r,n=6){
    const av=new G.Vector3(...a),bv=new G.Vector3(...b),dir=bv.sub(av),len=dir.length();
    const source=new G.CylinderGeometry(r2,r,len,n);
    const geo=source.toNonIndexed();source.dispose();
    const quat = new G.Quaternion().setFromUnitVectors(new G.Vector3(0,1,0),dir.normalize());
    geo.applyQuaternion(quat).translate(a[0]+dir.x*len/2,a[1]+dir.y*len/2,a[2]+dir.z*len/2);
    if(!byMat.has(m))byMat.set(m,[]);
    byMat.get(m).push(geo);
  }
  function flush(){
    for(const [m,arr] of byMat){
      const geo=mergeGeometries(arr,false);
      if(!geo)throw Error('A’jol forge geometry merge failed');
      const mesh=new G.Mesh(geo,m);
      mesh.receiveShadow=true;
      // No additional dynamic shadow passes; use grounding below and existing scenery shadows.
      root.add(mesh);
      arr.forEach(x=>x.dispose());
    }
    byMat.clear();
  }
  function shape(points,depth,bevel=.025){
    const sh=new G.Shape();
    sh.moveTo(...points[0]); for(let i=1;i<points.length;i++)sh.lineTo(...points[i]);sh.closePath();
    return new G.ExtrudeGeometry(sh,{depth,steps:1,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:1});
  }
  function groundDisc(mat,x,z,rx,rz){
    const y=sample(x,z);
    const geo=new G.CircleGeometry(1,30);geo.rotateX(-Math.PI/2).scale(rx,1,rz);
    staticGeo(geo,mat,x,y+.017,z);
  }

  // Charcoal-scuffed apron and partly buried, hand-cut flags; no raised collision carpet.
  const smudge=new G.MeshBasicMaterial({color:0x252118,transparent:true,depthWrite:false,opacity:.24});
  groundDisc(smudge,-2.08,-1.72,1.63,1.39);groundDisc(smudge,.01,-.02,1.27,.87);
  for(let i=0;i<31;i++){
    const row=Math.floor(i/7), col=i%7;
    const x=(col-3)*.66+nudge(i+6)*.27, z=-2.72+row*.73+nudge(i+39)*.2;
    if((x>-.65&&x<.58&&z>-.42)||jitter(i+110)<.13)continue;
    const y=sample(x,z), w=.42+jitter(i+13)*.22,d=.39+jitter(i+23)*.24;
    const flag=shape([[-w*.46,-d*.50],[w*.34,-d*.47],[w*.49,-d*.21],[w*.47,d*.36],[w*.30,d*.51],[-w*.44,d*.41]],.049,.015);
    staticGeo(flag,stone[i%stone.length],x,y-.018,z,-Math.PI/2,0,nudge(i+5)*.29);
  }

  // Roof and frame. Buttresses are behind the anvil, well clear of the approach.
  for(const x of [-3.57,3.46])for(const [z,top] of [[-3.46,3.38],[-1.50,3.99]]){
    const y=sample(x,z);
    box(stone[1],x,y+.075,z,.53,.18,.51,0,.10);
    box(wood[0],x,(top+y)*.5,z,.24,top-y,.26,0,.03);
    box(wood[1],x+.085,(top+y)*.5,z+.078,.04,top-y,.047);
    for(let j=0;j<4;j++)cyl(iron,x+.11,1.09+j*.66,z+.141,.025,.025,.016,6,Math.PI/2);
  }
  for(const [z,y] of [[-3.46,3.30],[-1.50,3.89]])box(wood[0],-.055,y,z,7.50,.22,.25,0,.012);
  for(const x of [-3.57,3.46]){
    line(wood[1],[x,2.81,-3.33],[x,3.72,-1.56],.09,.085,5);
    line(wood[0],[x,3.02,-1.50],[x*.81,3.86,-1.51],.104,.075,4);
  }
  for(let i=0;i<13;i++){
    const x=-3.64+i*.60;
    box(wood[2],x,3.64,-2.50,.12,.16,2.59,-.277);
    for(let j=0;j<5;j++){
      const z=-3.66+j*.52;
      box(shingle[(i+j*2)%shingle.length],x+nudge(i*9+j+65)*.06,3.51+(z+3.66)*.283+j*.013,z,.66,.079,.67,-.302,0,nudge(i+j*13)*.035);
    }
  }
  box(wood[3],-.04,4.135,-1.36,7.79,.145,.17,-.13,.005);
  for(let i=0;i<9;i++)box(wood[(i+2)%4],-3.28+i*.81,2.11,-3.44,.72,1.84,.105,0,nudge(i+206)*.043);
  for(const y of [1.40,2.96])box(wood[0],-.01,y,-3.31,6.99,.115,.19);

  // Fieldstone firebox with a readable dark arch and chipped individual voussoirs.
  const hx=-2.18,hz=-2.11,hy=sample(hx,hz);
  box(stone[0],hx,hy+.12,hz,2.46,.23,1.74);
  box(stone[3],hx,hy+1.02,hz-.50,1.99,1.88,.34);
  for(let row=0;row<5;row++)for(const side of [-1,1]){
    const h=hy+.26+row*.34;
    for(let j=0;j<3;j++){
      const x=hx+side*(.76+row*.018)+nudge(row*4+j+2)*.13,z=hz-.50+j*.50;
      box(stone[(row*2+j+(side+1)*2)%stone.length],x,h,z,.47+jitter(j+row*11)*.14,.30,.47,0,nudge(row*11+j+8)*.11,nudge(j*3+row)*.052);
    }
  }
  for(let i=0;i<9;i++){
    const a=i*Math.PI/9+.013,b=(i+1)*Math.PI/9-.013;
    const inner=.57+jitter(i+430)*.024,outer=.94+jitter(i+506)*.058+(i===4?.058:0);
    const polar=(ang,r)=>[Math.cos(ang)*r,Math.sin(ang)*r];
    const voussoir=shape([polar(a,inner),polar(a,outer),polar(b,outer),polar(b,inner)],.45,.013);
    staticGeo(voussoir,stone[i===4?4:(i+2)%stone.length],hx,hy+1.20,hz+.358+nudge(i+23)*.034);
  }
  box(stone[1],hx,hy+2.00,hz,1.87,.28,1.37);
  box(stone[2],hx,hy+2.24,hz-.25,1.44,.26,1.07);
  for(let row=0;row<7;row++){
    const y=hy+2.52+row*.31, w=1.09-row*.038;
    box(stone[(row+2)%stone.length],hx,y,hz-.49,w,.28,.82,0,nudge(row+15)*.05);
    box(stone[(row+3)%stone.length],hx+nudge(row+43)*.06,y,hz-.057,.54,.24,.09);
  }
  box(stone[2],hx,hy+4.69,hz-.49,1.10,.20,1.04);box(black,hx,hy+4.80,hz-.49,.59,.045,.50);
  box(coalBlack,hx,hy+.43,hz+.24,1.25,.11,.86);
  for(let i=0;i<24;i++){
    const x=hx+nudge(i+4)*1.16,z=hz+.23+nudge(i+34)*.80, r=.07+jitter(i+75)*.13;
    staticGeo(new G.IcosahedronGeometry(r,0),i%4===0?coalBlack:coalGlow,x,hy+.49+jitter(i+95)*.12,z,nudge(i+12),nudge(i+24));
  }
  // Hearth tools for the visual work triangle; handles lean where a worker would leave them.
  const toolsY=sample(-3.29,-.65);
  line(iron,[-3.26,toolsY+.09,-.66],[-3.44,toolsY+1.81,-1.28],.044);
  box(iron,-3.28,toolsY+.11,-.66,.38,.052,.25,.21,.24);
  line(wood[1],[-3.05,toolsY+.04,-.49],[-3.38,toolsY+1.56,-1.06],.037,.052);
  ring(wornIron,-3.38,toolsY+1.56,-1.06,.065,.016,.36,0,.2);

  // Classic taper/horn/heel profile, chipped edges, hammered tabletop, split stump.
  const ay=sample(0,0);
  cyl(wood[0],0,ay+.40,0,.57,.67,.79,11,0,.21);
  cyl(wood[3],0,ay+.804,0,.56,.55,.039,10,0,.22);
  for(let i=0;i<11;i++){
    const a=i*Math.PI*2/11;
    line(wood[(i%2)+1],[Math.cos(a)*.568,ay+.11,Math.sin(a)*.592],[Math.cos(a)*.553,ay+.76,Math.sin(a)*.551],.017,.025,4);
  }
  for(const y of [.18,.61]) ring(rust,0,ay+y,0,.577+(y<.2?.041:0),.034,Math.PI/2);
  staticGeo(shape(IRON_SHAPE,.48,.034),iron,0,ay+.91,-.24,0,-.08);
  box(wornIron,.08,ay+1.551,.005,1.17,.075,.565,0,-.08);
  // Simplified heel sockets/deep scuffing, a warm bar and a well-used hammer.
  box(black,.522,ay+1.596,.029,.12,.007,.12,0,-.08);
  cyl(black,.325,ay+1.596,.022,.044,.044,.008,12);
  for(let i=0;i<7;i++)box(i%2?wornIron:black,nudge(i+7)*.76,ay+1.591,-.16+jitter(i+29)*.15,.07+jitter(i+18)*.13,.006,.01,0,.15+nudge(i+9)*.52);
  box(rust,-.28,ay+1.628,.137,.64,.075,.12,0,.24);
  box(coalGlow,-.53,ay+1.633,.20,.19,.075,.108,0,.24);
  line(wood[3],[.18,ay+.88,.35],[.70,ay+1.57,.52],.037,.051);
  box(iron,.70,ay+1.56,.52,.29,.15,.18,.12,-.1,-.26);

  // Staved quench barrel, low coal sledge, timber, bench, shoe rings and an oilcloth.
  const bx=1.82,bz=.39,by=sample(bx,bz);
  cyl(wood[2],bx,by+.45,bz,.52,.44,.90,13);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    line(wood[i%3],[bx+Math.cos(a)*.456,by+.06,bz+Math.sin(a)*.456],[bx+Math.cos(a)*.52,by+.91,bz+Math.sin(a)*.52],.042,.044,5);
  }
  for(const [y,r] of [[.17,.479],[.70,.511],[.891,.525]])ring(y===.891?wood[3]:iron,bx,by+y,bz,r,.035,Math.PI/2);
  cyl(water,bx,by+.91,bz,.48,.48,.025,18);
  ring(wornIron,bx-.36,by+.63,bz+.37,.11,.022,-.30,-.54);
  for(const [x,z] of [[-3.24,-.38],[-2.65,1.56]]){
    const y=sample(x,z);
    box(wood[0],x,y+.21,z,.76,.38,.68,0,-.14);box(wood[3],x,y+.426,z,.83,.084,.76,0,-.14);
    for(const ox of [-.22,.22])box(wood[1],x+ox,y+.22,z+.335,.082,.39,.065,0,-.14);
  }
  const tx=2.02,tz=-2.36,ty=sample(tx,tz);
  for(const dx of [-1.0,1.0])for(const dz of [-.39,.39])box(wood[0],tx+dx,ty+.53,tz+dz,.12,1.02,.14);
  for(let i=0;i<4;i++)box(wood[(i+1)%4],tx,ty+1.09,tz-.39+i*.26,2.49,.133,.244,0,nudge(i+50)*.021);
  box(wood[1],tx,ty+.38,tz,2.33,.083,.57);
  box(cloth,tx+.69,ty+1.166,tz+.036,.54,.03,.44,0,.1);
  box(cloth,tx+.74,ty+.97,tz+.56,.47,.43,.026,.035,.1,-.045);
  for(let i=0;i<4;i++){
    const x=tx-.7+i*.095;
    box(iron,x,ty+1.23,tz-.16,.48,.09,.117,0,.90+i*.14);
  }
  for(const [x,y] of [[.89,2.51],[1.72,2.44],[2.65,2.71]]){
    ring(rust,x,y,-3.13,.25,.045,0,0,0);
    box(wood[0],x,y+.25,-3.18,.12,.10,.29);
  }
  const fy=sample(.68,-3.25);
  for(let i=0;i<9;i++){
    const x=.73+(i%3)*.27,y=fy+.16+Math.floor(i/3)*.23,z=-3.14+nudge(i+95)*.13;
    cyl(wood[i%4],x,y,z,.126,.146,.7,7,Math.PI*.5,0,nudge(i+80)*.16);
    cyl(wood[3],x,y,z+.351,.104,.11,.014,7,Math.PI*.5);
  }
  // Bellows silhouette against the forge shoulder, canvas pouch and clustered warm lamps.
  const bellx=-.89,bellz=-2.72,belly=sample(bellx,bellz);
  for(let i=0;i<5;i++)box(i%2?hide:wood[0],bellx,belly+.24+i*.065,bellz,.56-i*.043,.075,.47-i*.048,0,.20);
  line(iron,[bellx-.21,belly+.38,bellz],[bellx-.83,belly+.45,bellz+.06],.062,.033);
  line(wood[3],[bellx+.06,belly+.51,bellz],[bellx+.72,belly+.68,bellz+.13],.051);
  staticGeo(new G.IcosahedronGeometry(.29,1),burlap,3.26,ty+.19,-2.86,.15,.37);
  for(const [x,y,z] of [[-3.42,2.69,-1.36],[3.42,2.51,-1.38]]){
    line(iron,[x,y+.28,z-.10],[x,y+.27,z+.18],.023);
    cyl(iron,x,y+.08,z+.13,.135,.146,.035,6);
    cyl(embers,x,y-.035,z+.13,.092,.109,.21,6);
    cyl(iron,x,y-.15,z+.13,.144,.138,.043,6);
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3;
      cyl(iron,x+Math.cos(a)*.109,y-.036,z+.13+Math.sin(a)*.109,.017,.018,.22,5);
    }
  }
  // Hanging anvil pictogram. The sign reads at chase camera distance, not just close up.
  for(const x of [2.86,3.66]) line(rust,[x,3.46,-.94],[x,3.08,-.94],.025);
  box(wood[0],3.28,2.87,-.94,1.09,.56,.102,0,-.09,.047);
  box(wood[3],3.28,2.87,-.877,.96,.44,.037,0,-.09,.047);
  const icon=shape(IRON_SHAPE.map(([x,y])=>[x*.39,(y-.32)*.35]),.012,0);
  staticGeo(icon,black,3.31,2.87,-.84,0,-.09,.047);

  flush();

  // Old trader treatment: front-facing printed board with a cut-out silhouette and shallow backing.
  const bx0=2.32,bz0=-.84,by0=sample(bx0,bz0);
  const cardboard = new G.Group();cardboard.name='A’jol smith cutout';cardboard.position.set(bx0,by0-.034,bz0);
  const height=3.30,width=height*584/620;
  if(typeof document!=='undefined'){
    const tex=new G.TextureLoader().load(CUTOUT_URL);
    tex.colorSpace=G.SRGBColorSpace;tex.anisotropy=2;
    const geom=new G.PlaneGeometry(width,height);
    const face=new G.MeshBasicMaterial({map:tex,alphaTest:.36,side:G.DoubleSide});
    const back=new G.MeshBasicMaterial({map:tex,color:0x5a4333,alphaTest:.36,side:G.DoubleSide});
    for(const [i,z] of [-.075,-.037,.009].entries()){
      const layer=new G.Mesh(geom,i===2?face:back);layer.position.set(i===0?-.036:0,height*.5,z);cardboard.add(layer);
    }
  }
  root.add(cardboard);
  const shadow = new G.Mesh(new G.CircleGeometry(.69,24),new G.MeshBasicMaterial({color:0x17150f,transparent:true,opacity:.28,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2;shadow.scale.set(1.45,.60,1);shadow.position.set(bx0,by0+.023,bz0);root.add(shadow);
  const light=new G.PointLight(0xffa34c,3.1,7.4,1.4);
  light.position.set(hx,hy+1.07,hz+.77);root.add(light);
  const sparks=new G.BufferGeometry(), sparkCount=18;
  const coords=new Float32Array(sparkCount*3);
  sparks.setAttribute('position',new G.BufferAttribute(coords,3).setUsage(G.DynamicDrawUsage));
  const bits=new G.Points(sparks,new G.PointsMaterial({color:0xff9a45,size:.09,transparent:true,opacity:.70,depthWrite:false,blending:G.AdditiveBlending}));
  bits.name='Forge embers';bits.frustumCulled=false;bits.position.set(hx,hy+.52,hz+.36);root.add(bits);
  Object.defineProperty(root.userData,'forgeFX',{value:{cardboard,light,bits,coords,cameraOrigin:new G.Vector3()}});
  return root;
}

export function tickAjolForge(root,camera,time=0){
  const f=root?.userData?.forgeFX;if(!f)return;
  if(camera?.position){
    const origin=f.cardboard.getWorldPosition(f.cameraOrigin);
    f.cardboard.rotation.y=Math.atan2(camera.position.x-origin.x,camera.position.z-origin.z)-root.rotation.y;
  }
  const t=Number.isFinite(time)?time:0;
  f.light.intensity=3.04+Math.sin(t*6.3)*.42+Math.sin(t*13.1)*.21;
  for(let i=0;i<f.coords.length/3;i++){
    const life=frac(t*(.26+.105*jitter(i+3))+jitter(i*2+5));
    f.coords[i*3]=nudge(i+72)*.62+Math.sin(t*2+i*2.1)*life*.35;
    f.coords[i*3+1]=life*(1.7+jitter(i+97)*.55);
    f.coords[i*3+2]=.20+nudge(i+34)*.52+life*.46;
  }
  f.bits.geometry.attributes.position.needsUpdate=true;
}
