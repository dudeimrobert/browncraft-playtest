import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V = (x=0,y=0,z=0) => new THREE.Vector3(x,y,z);
const UP = V(0,1,0), TAU = Math.PI * 2;
const sRGB = c => new THREE.Color(c);
const seed = (initial) => { let n=initial>>>0; return () => ((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296); };
function weave(color, pattern='cloth') {
  const w=128, out=new Uint8Array(w*w*4), rng=seed(0xA70131);
  const rgb=sRGB(color).convertLinearToSRGB();
  for(let y=0;y<w;y++) for(let x=0;x<w;x++){
    let grain=.88+rng()*.17+((x%3===0||y%4===0) ? -.08:0);
    if(pattern==='wood') grain=.84+rng()*.16+.1*Math.sin(x*.85+Math.sin(y*.05)*.65)-.05*Math.cos(x*.46-y*.065);
    if(pattern==='blanket') grain=(x%26<5||y%28<4 ? .56 : .93)+rng()*.13;
    grain*=.96+.07*Math.sin(x*.071+y*.037);
    const i=(x+y*w)*4;
    for(let k=0;k<3;k++)out[i+k]=Math.max(0,Math.min(255,Math.round(255*[rgb.r,rgb.g,rgb.b][k]*grain)));
    out[i+3]=255;
  }
  const t=new THREE.DataTexture(out,w,w);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;
  return t;
}
function smokeMap() {
  const n=32, b=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++) for(let x=0;x<n;x++){
    const a=Math.pow(Math.max(0,1-Math.hypot((x+.5-n/2)/16,(y+.5-n/2)/16)),1.8);
    const i=(x+y*n)*4;b[i]=b[i+1]=b[i+2]=255;b[i+3]=Math.round(a*235);
  }
  const t=new THREE.DataTexture(b,n,n);t.needsUpdate=true;return t;
}
function patch(verts, indices, uv) {
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(verts.flat(),3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv.flat(),2));g.setIndex(indices);g.computeVertexNormals();
  return g;
}
function group(parent,name,p=V()) {const g=new THREE.Group();g.name=name;g.position.copy(p);parent.add(g);return g;}
function mesh(parent,geometry,material,x=0,y=0,z=0) {
  const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);m.receiveShadow=true;parent.add(m);return m;
}
const box=(g,m,w,h,d,x=0,y=0,z=0) => mesh(g,new THREE.BoxGeometry(w,h,d),m,x,y,z);
const lathe=(g,m,r1,r2,h,n,x=0,y=0,z=0) => mesh(g,new THREE.CylinderGeometry(r1,r2,h,n),m,x,y,z);
function pole(g,m,a,b,r=.032,r2=r,n=5) {
  const o=lathe(g,m,r,r2,a.distanceTo(b),n);o.position.copy(a).lerp(b,.5);
  o.quaternion.setFromUnitVectors(UP,b.clone().sub(a).normalize());return o;
}
function rivets(g,m,a,b,count,r=.013) {
  if(count<2)return;
  for(let i=0;i<count;i++){
    const p=a.clone().lerp(b,i/(count-1));
    mesh(g,new THREE.OctahedronGeometry(r),m,p.x,p.y,p.z);
  }
}
function bake(g) {
  // Preserve the cluster as one editor object, with one opaque draw per material.
  g.updateMatrixWorld(true);const inv=g.matrixWorld.clone().invert(), map=new Map();
  g.traverse(o=>{
    if(!o.isMesh || Array.isArray(o.material))return;
    const transform=inv.clone().multiply(o.matrixWorld);
    const geom=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
    geom.applyMatrix4(transform);
    const list=map.get(o.material)||[];list.push(geom);map.set(o.material,list);
    o.geometry.dispose();
  });
  g.clear();
  for(const [m,arr] of map){
    const geom=mergeGeometries(arr);
    arr.forEach(x=>x.dispose());
    if(geom)mesh(g,geom,m);
  }
}
function lantern(g,p,mat) {
  const h=group(g,'Tin and mica lantern',p);
  lathe(h,mat.iron,.125,.12,.075,7,0,.07,0);
  lathe(h,mat.lamp,.078,.092,.23,7,0,.20,0);
  lathe(h,mat.iron,.087,.136,.12,7,0,.36,0);
  for(let k=0;k<4;k++){const a=k*TAU/4+.35,x=Math.sin(a)*.093,z=Math.cos(a)*.093;pole(h,mat.iron,V(x,.10,z),V(x,.32,z),.012);}
  const loop=mesh(h,new THREE.TorusGeometry(.064,.012,4,9),mat.iron,0,.448,0);loop.rotation.y=.36;
  return h;
}
function crate(g,p,mat,w=.56,h=.48,d=.46) {
  const c=group(g,'Lidded supply chest',p);box(c,mat.dark,w,h,d,0,h/2,0);
  for(let k=0;k<3;k++){
    box(c,[mat.wood,mat.pale,mat.wood][k],w+.012,.044,d/3-.011,0,h+.014,-d/2+d*(k+.5)/3);
    box(c,k%2?mat.wood:mat.pale,w,.12,.027,0,.09+k*.14,d/2+.018);
  }
  for(const x of [-w*.37,w*.37]){box(c,mat.wood,.065,h+.08,.04,x,h/2,d/2+.039);box(c,mat.iron,.06,.034,d+.045,x,h+.048,0);}
  box(c,mat.iron,.064,.068,.03,0,h*.75,d/2+.049);return c;
}
function bedroll(g,p,mat) {
  const h=group(g,'Woven bedroll',p);
  box(h,mat.roll,.64,.075,1.46,0,.049,0);
  box(h,mat.throw,.67,.069,.94,0,.087,.18);
  const pillow=mesh(h,new THREE.SphereGeometry(.28,8,6),mat.pillow,0,.12,-.56);pillow.scale.set(1.10,.30,.67);
  const rolled=lathe(h,mat.throw,.112,.123,.64,9,0,.13,.69);rolled.rotation.z=Math.PI/2;
  for(const x of [-.185,.18]) {
    const binding=mesh(h,new THREE.TorusGeometry(.107,.012,4,10),mat.rope,x,.13,.69);binding.rotation.y=Math.PI/2;
  }
}
function tent(g,p,angle,scale,mat,small=false) {
  const frame=group(g,small?'Patched scout tent':'Canvas ridge tent',p);frame.rotation.y=angle;frame.scale.setScalar(scale);
  const x=1.43,z=1.68,y=2.30,hem=.15,apex=(t)=>y-.13*Math.sin(t*Math.PI);
  // Ground cloth and an actual open end, rather than a painted doorway.
  box(frame,mat.dark,2.89,.07,3.35,0,.065,0);
  for(let j=0;j<12;j++)box(frame,j%4===0?mat.pale:mat.wood,2.77,.06,.267,0,.11,-1.54+j*.28);
  for(const s of [-1,1]){
    for(let j=0;j<7;j++){
      const u=j/7,v=(j+1)/7,a=z*(2*u-1),b=z*(2*v-1);
      const sag=.17;
      mesh(frame,patch([
        [0,apex(u),a],[0,apex(v),b],[s*x*.54,apex(v)*.49+sag,b],[s*x*.54,apex(u)*.49+sag,a],
        [s*x,hem,b],[s*x,hem,a],
      ],[0,1,2,0,2,3,3,2,4,3,4,5],[[u*2,1],[v*2,1],[v*2,.49],[u*2,.49],[v*2,0],[u*2,0]]),j===2&&s<0?mat.canvasPanel:small?mat.canvasPanel:mat.canvas);
      if(j>0&&j%2===1) {
        const a1=V(0,apex(u)+.012,a),a2=V(s*x*.54,apex(u)*.49+sag+.012,a),a3=V(s*x,hem+.015,a);
        pole(frame,mat.seam,a1,a2,.014);pole(frame,mat.seam,a2,a3,.014);
      }
    }
    pole(frame,mat.seam,V(s*x,hem,-z),V(s*x,hem,z),.028);
    for(const edge of [-1,1]){
      const a=V(0,y,edge*z), b=V(s*x,hem,edge*z);
      pole(frame,mat.seam,a,b,.027);rivets(frame,mat.rope,a,b,10,.013);
      const peg=V(s*(x+.36),.02,edge*(z+.25));
      pole(frame,mat.rope,V(s*x*.8,.58,edge*z),peg,.018);
      pole(frame,mat.wood,peg,V(peg.x+s*.045,.18,peg.z),.027);
    }
    mesh(frame,patch([[s*x,hem,z],[0,y,z],[s*.44,1.39,z+.024],[s*.55,hem,z+.024]],[0,1,2,0,2,3],[[0,0],[.8,1],[.55,.6],[.3,0]]),small?mat.canvasPanel:mat.canvas);
    pole(frame,mat.seam,V(s*.45,1.40,z+.03),V(s*.56,hem,z+.03),.036);
    pole(frame,mat.rope,V(s*.47,.88,z+.022),V(s*.72,.81,z+.09),.024);
  }
  mesh(frame,patch([[-x,hem,-z],[0,y,-z],[x,hem,-z]],[0,1,2],[[0,0],[.5,1],[1,0]]),mat.canvasPanel);
  pole(frame,mat.wood,V(0,y-.08,-z-.15),V(0,y-.08,z+.16),.048);
  pole(frame,mat.wood,V(0,.08,-z+.10),V(0,y+.19,-z+.10),.048,.061);
  if(!small) {
    // Ridged porch flap, tied up to let the sleeping area read from the lane.
    const left=V(-.76,1.49,z+.63), right=V(.76,1.49,z+.63);
    mesh(frame,patch([[-.43,1.47,z-.015],[0,1.84,z+.045],[.43,1.47,z-.015],
      [right.x,right.y,right.z],[0,1.55,z+.65],[left.x,left.y,left.z]],[0,1,4,0,4,5,1,2,4,2,3,4],[[.04,0],[.50,.05],[.97,0],[1,1],[.5,1],[0,1]]),mat.awning);
    pole(frame,mat.seam,left,right,.026);
    for(const a of [left,right])pole(frame,mat.wood,V(a.x,.0,a.z),a,.033,.05);
    lantern(frame,V(.76,1.04,z+.57),mat);
    const flyGap=V(-.88,1.08,.57),flyEnd=V(-1.08,.74,.57);
    const warped=(p,dz)=>[p.x-.013,p.y+.022,p.z+dz];
    mesh(frame,patch([warped(flyGap,-.12),warped(flyGap,.18),warped(flyEnd,.18),warped(flyEnd,-.12)],[0,1,2,0,2,3],[[0,0],[1,0],[1,1],[0,1]]),mat.awning);
  }
  bedroll(frame,V(.09,.145,-.44),mat);
  if(!small)crate(frame,V(-.69,.145,-.92),mat,.38,.31,.52);
  return frame;
}

export function buildAjolCamp(world,origin) {
  const root=new THREE.Group();root.name='Rest tent';root.position.copy(origin);
  const art=group(root,'A’jol wayfarer camp');
  const rng=seed(0xB0902);
  const std=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.91,...extra});
  const fabric=(color,pattern='cloth')=>std(0xffffff,{map:weave(color,pattern),side:THREE.DoubleSide});
  const mat={
    canvas:fabric(0xc7aa6d), canvasPanel:fabric(0x9d8656), awning:fabric(0x8e593f),
    seam:std(0x685234),rope:std(0xb89b64), wood:std(0xffffff,{map:weave(0x745336,'wood')}),
    pale:std(0xa28153),dark:std(0x37291d),iron:std(0x3c3b36,{metalness:.36}),
    throw:fabric(0x9e573a,'blanket'),pillow:std(0xae9c73),roll:std(0x5d6642),
    lamp:std(0xf0b75f,{emissive:0xe88f35,emissiveIntensity:1.2}),
    slate:std(0x6b695c,{flatShading:true}),stone:std(0x928171,{flatShading:true}),
    coal:std(0x29231d),ash:std(0x534236),water:std(0x455947,{roughness:.28,metalness:.13}),
  };
  // Camp turns toward the road. Only the dressing child turns: keep the authored landmark rotation intact.
  art.rotation.y=-.76;
  const on=(x,z,lift=0)=>{
    const p=V(x,0,z).applyAxisAngle(UP,art.rotation.y).add(origin);
    const h=world?.groundY?.(p);
    return V(x,(Number.isFinite(h)?h-origin.y:0)+lift,z);
  };
  const ft=group(art,'Weathered canvas shelters');
  tent(ft,on(.10,-.58),.08,1.10,mat);
  tent(ft,on(3.19,-1.33),-.27,.67,mat,true);

  const fore=group(art,'Camp supplies and seating');
  // Logs and benches leave a clear walk-in lane along local +Z, centered on x=0.
  function bench(x,z,dir,size=1){
    const b=group(fore,'Split log bench',on(x,z));b.rotation.y=dir;b.scale.setScalar(size);
    box(b,mat.wood,1.45,.12,.34,0,.46,0);
    box(b,mat.pale,1.37,.035,.27,0,.533,0);
    for(const x of [-.49,.50]){
      box(b,mat.dark,.13,.44,.20,x,.23,0);box(b,mat.wood,.35,.08,.28,x,.047,0);
    }
    return b;
  }
  bench(-3.07,2.35,.29);bench(-3.76,.08,1.25,.82);
  const cut=group(fore,'Chopping block and firewood',on(-4.03,-.85));
  lathe(cut,mat.dark,.35,.41,.38,8,0,.191,0);lathe(cut,mat.pale,.333,.36,.038,8,0,.398,0);
  for(let i=0;i<7;i++){
    const x=-.53+(i%3)*.22,z=-.58+(i%2)*.25;
    pole(cut,mat.wood,V(x,.13+Math.floor(i/3)*.15,z),V(x+.22,.15+Math.floor(i/3)*.15,z-.35),.10,.12,6);
  }
  crate(fore,on(2.12,.91),mat,.66,.4,.5).rotation.y=-.23;
  crate(fore,on(2.80,.77),mat,.53,.37,.47).rotation.y=.3;
  const barrel=group(fore,'Rain barrel and cups',on(2.88,1.44));
  lathe(barrel,mat.wood,.25,.3,.47,9,0,.245,0);
  for(const y of [.13,.38])lathe(barrel,mat.iron,.293,.293,.045,9,0,y,0);
  lathe(barrel,mat.water,.231,.231,.014,9,0,.489,0);
  const cup=lathe(barrel,mat.stone,.060,.050,.107,7,.11,.533,-.064);cup.rotation.z=.07;
  mesh(barrel,new THREE.TorusGeometry(.041,.013,4,8),mat.stone,.17,.54,-.064);
  const sack=mesh(fore,new THREE.SphereGeometry(.22,9,7),mat.canvasPanel,2.10,on(2.10,1.46).y+.22,1.46);sack.scale.set(1,.95,.8);

  const markers=group(art,'Lantern posts and track');
  for(const [x,z,side] of [[-1.29,3.27,-1],[1.41,3.18,1]]){
    const p=group(markers,'Trail lantern',on(x,z));
    pole(p,mat.wood,V(0,0,0),V(.032,1.53,0),.055,.075,6);
    pole(p,mat.wood,V(0,1.40,0),V(.36*side,1.42,0),.036);
    pole(p,mat.iron,V(.31*side,1.42,0),V(.31*side,1.21,0),.012);
    lantern(p,V(.31*side,.72,0),mat);
  }
  for(let i=0;i<9;i++){
    const x=(rng()-.5)*.92,z=2.79+i*.20;
    const s=mesh(markers,new THREE.IcosahedronGeometry(.13+rng()*.10,0),i%4?mat.stone:mat.slate,x,on(x,z).y+.03,z);
    s.scale.set(1.22,.27,.71);s.rotation.y=rng()*TAU;
  }

  const pit=group(art,'Cookfire with grill and ash bed',on(-2.59,1.03));
  const floor=mesh(pit,new THREE.CircleGeometry(.68,16),mat.ash,0,.023,0);floor.rotation.x=-Math.PI/2;
  for(let i=0;i<12;i++){
    const t=i/12*TAU, r=.66+(rng()-.5)*.07;
    const s=mesh(pit,new THREE.IcosahedronGeometry(.155+rng()*.11,0),i%3===0?mat.stone:mat.slate,Math.cos(t)*r,.09,Math.sin(t)*r);
    s.scale.set(1,.67,.77);s.rotation.y=t;
  }
  for(let i=0;i<6;i++){
    const t=i/6*TAU;
    pole(pit,i%2?mat.coal:mat.dark,V(Math.cos(t)*.40,.10,Math.sin(t)*.40),V(Math.cos(t+.76)*.23,.25,Math.sin(t+.76)*.23),.058,.077,6);
  }
  const fork=V(.11,1.23,-.09);
  for(const t of [.27,2.36,4.46])pole(pit,mat.wood,V(Math.cos(t)*.83,.02,Math.sin(t)*.83),fork,.048,.066,6);
  pole(pit,mat.iron,fork,V(.11,.73,-.09),.012);
  lathe(pit,mat.iron,.26,.19,.27,10,.11,.66,-.09);
  lathe(pit,mat.coal,.22,.22,.019,10,.11,.81,-.09);
  const handle=mesh(pit,new THREE.TorusGeometry(.21,.015,5,10,Math.PI),mat.iron,.11,.73,-.09);handle.rotation.y=.35;
  bake(ft);bake(fore);bake(markers);bake(pit);

  const live=group(art,'Live fire, smoke and drifting embers',pit.position.clone());
  const flameM=(color)=>new THREE.MeshBasicMaterial({color,transparent:true,depthWrite:false,side:THREE.DoubleSide});
  const flames=[];
  for(let i=0;i<6;i++){
    const a=i*2.399, x=Math.cos(a)*(.04+i*.04), z=Math.sin(a)*(.04+i*.04);
    const mat=flameM([0xfec671,0xff972e,0xef691e,0xffd991][i%4]);
    const h=.39+(i%3)*.084;
    const flame=lathe(live,mat,.010,.125,h,5,x,.25+h/2,z);
    flame.rotation.z=(i%2?1:-1)*.18;flame.renderOrder=2;
    flames.push({o:flame,phase:i*1.7,y:flame.position.y});
  }
  const light=new THREE.PointLight(0xffa65e,9.9,6.15,2);light.position.set(0,.52,0);live.add(light);
  const clouds=[], smoke=smokeMap();
  for(let i=0;i<4;i++){
    const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:smoke,color:0x948780,transparent:true,opacity:.16,depthWrite:false}));sp.renderOrder=4;live.add(sp);clouds.push(sp);
  }
  const coords=new Float32Array(8*3), dotG=new THREE.BufferGeometry();
  dotG.setAttribute('position',new THREE.BufferAttribute(coords,3).setUsage(THREE.DynamicDrawUsage));
  const embers=new THREE.Points(dotG,new THREE.PointsMaterial({color:0xffb55a,size:.035,transparent:true,opacity:.85,depthWrite:false,sizeAttenuation:true}));
  embers.frustumCulled=false;embers.renderOrder=3;live.add(embers);
  Object.defineProperty(root.userData,'ajolCamp',{value:{flames,light,clouds,embers,coords}});
  root.userData.setDressing='Wayfarer camp';
  // Solids in root-local space: the front of the main tent stays walkable.
  root.userData.hubSolids=[
    [.0,-1.73,1.04],[3.26,-1.81,.68],[-2.59,1.03,.74]
  ].map(([x,z,r])=>{
    const p=V(x,0,z).applyAxisAngle(UP,art.rotation.y);
    return {x:p.x,z:p.z,r};
  });
  updateAjolCamp(root,0);
  return root;
}

export function updateAjolCamp(root,time) {
  const camp=root?.userData?.ajolCamp;
  if(!camp || !Number.isFinite(time))return;
  const {flames,light,clouds,embers,coords}=camp;
  light.intensity=9.45+1.0*Math.sin(time*13)+.32*Math.sin(time*19.4);
  for(const {o,phase,y} of flames){
    const s=Math.sin(time*8.3+phase), k=Math.sin(time*5.1+phase);
    o.scale.set(.93+.12*k,.93+.17*s,.93+.12*k);
    o.position.y=y+.025*s; o.rotation.z=.2*k;
    o.material.opacity=.73+.12*k;
  }
  for(let i=0;i<clouds.length;i++){
    const q=(time*.22+i/clouds.length)%1, sp=clouds[i];
    sp.position.set(q*q*.92+Math.sin(i*3+time)*q*.18,.60+q*2.34,.12+q*.3);
    sp.scale.setScalar(.37+.71*q);
    sp.material.opacity=.16*Math.sin(q*Math.PI);
  }
  for(let i=0;i<coords.length/3;i++){
    const q=(time*(.42+(i%3)*.07)+i*.127)%1, a=i*2.39+q*3.0;
    coords[i*3]=Math.cos(a)*(.09+q*.37)+q*.30;
    coords[i*3+1]=.44+q*1.68;
    coords[i*3+2]=Math.sin(a)*(.06+q*.23);
  }
  embers.geometry.attributes.position.needsUpdate=true;
}
