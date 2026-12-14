// Set dressing only. Each vignette lives inside existing counter collision.
import * as T from 'three';

const box=(p,m,w,h,d,x,y,z)=>{
 const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.receiveShadow=true;p.add(o);return o;
};
function mesh(p,m,g,x,y,z,sx=1,sy=1,sz=1){
 const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.receiveShadow=true;p.add(o);return o;
}
const ball=(p,m,x,y,z,rx,ry,rz)=>mesh(p,m,new T.SphereGeometry(1,7,4),x,y,z,rx,ry,rz);
function line(p,m,points,r=.013){
 const path=new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a)));
 mesh(p,m,new T.TubeGeometry(path,Math.max(1,points.length-1)*2,r,3,false),0,0,0);
}
function ring(p,m,x,y,z,r,rot=0){
 const o=mesh(p,m,new T.TorusGeometry(r,.016,4,9),x,y,z);o.rotation.x=rot;return o;
}
function disc(p,m,x,y,z,r,h,n=8){
 return mesh(p,m,new T.CylinderGeometry(r,r,h,n),x,y,z);
}
function stripe(p,m,x,y,z,w,r=0){
 const o=box(p,m,w,.012,.006,x,y,z);o.rotation.z=r;return o;
}
function facing(p,m,x,y,z,points){
 const shape=new T.Shape(points.map(([a,b])=>new T.Vector2(a,b)));
 const o=mesh(p,m,new T.ShapeGeometry(shape),x,y,z);return o;
}
function placard(group,m,id) {
 const worlds={
  exchange:[-.73,.628,'register'],supplies:[-.58,.628,'supply'],
  salvage:[0,1.29,'salvage'],charms:[-.83,.628,'charms'],ledger:[.74,.628,'ledger']
 };
 const [x,z,mark]=worlds[id],y=id==='salvage'?.49:.58;
 // Salvage's label is centered along the counter, so its stamp is on its rack below.
 const px=id==='salvage'?-1.07:x,pz=id==='salvage'?.535:z;
 box(group,m.dark,.43,.41,.039,px,y,pz);
 box(group,m.brass,.38,.36,.027,px,y,pz+.022);
 box(group,m.trim,.332,.312,.013,px,y,pz+.039);
 for(const a of [-1,1])for(const b of [-1,1])ball(group,m.iron,px+a*.166,y+b*.152,pz+.046,.016,.016,.008);
 const p=pz+.048;
 if(mark==='register'){
   for(let k=0;k<3;k++)line(group,m.cream,[[px-.10,y-.06+k*.063,p],[px,y-.025+k*.063,p],[px+.10,y-.06+k*.063,p]],.011);
 }else if(mark==='supply'){
   line(group,m.cream,[[px,y-.12,p],[px,y+.10,p]]);
   for(const a of [-1,1])for(let k=0;k<3;k++)line(group,m.cream,[[px,y-.065+k*.055,p],[px+a*.047,y-.03+k*.056,p],[px+a*.085,y-.018+k*.052,p]]);
 }else if(mark==='salvage'){
   stripe(group,m.paper,px,y,p,.25,.8);stripe(group,m.paper,px,y,p,.25,-.8);
   ball(group,m.iron,px,y,p+.012,.031,.031,.014);
 }else if(mark==='charms'){
   facing(group,m.cream,px,y,p,[[0,.112],[.078,.015],[.017,-.12],[-.085,-.025]]);
   facing(group,m.jade,px,y,p+.004,[[0,.071],[.044,.006],[.012,-.074],[-.051,-.013]]);
 }else{
   ring(group,m.paper,px,y+.034,p,.060);
   facing(group,m.cream,px,y-.047,p,[[-.018,.037],[.018,.037],[.033,-.045],[-.033,-.045]]);
 }
}
function clerk(p,m) {
 // Ink blots, wax seals and rolled landing declarations.
 line(p,m.pigment,[[-1.546,1.030,.213],[-1.456,1.031,.191],[-1.31,1.031,.205]],.007);
 for(let k=0;k<3;k++){
  const x=.27+k*.17;
  disc(p,m.paper,x,1.06,.282,.069,.25,9).rotation.x=Math.PI/2+.10*k;
  disc(p,m.fruitRed,x,1.06,.283,.072,.044,9).rotation.x=Math.PI/2+.10*k;
 }
 disc(p,m.fruitRed,-1.42,1.047,.323,.036,.020);
 // Pinned rules board, its hand-drawn lines read as writing rather than fake labels.
 box(p,m.dark,.72,.86,.037,-1.10,1.84,-1.502);
 box(p,m.paper,.61,.75,.018,-1.10,1.83,-1.475);
 stripe(p,m.pigment,-1.10,2.081,-1.462,.39,.018);
 for(let i=0;i<5;i++)stripe(p,m.pigment,-1.225+i%2*.052,1.95-i*.092,-1.462,.25+(i%3)*.050,(i%3-1)*.024);
 for(const x of [-1.36,-.84])ball(p,m.metal,x,2.132,-1.459,.020,.021,.013);
}
function grocer(p,m) {
 // Weighted two-pan scale and fabric produce bags, not pickups.
 const x=-1.38,y=1,z=-.29;
 disc(p,m.iron,x,y+.036,z,.16,.061);
 disc(p,m.brass,x,y+.33,z,.024,.62);
 box(p,m.brass,.66,.037,.051,x,y+.52,z).rotation.z=.11;
 for(const s of [-1,1]){
   const a=x+s*.293,b=y+.355+s*.033;
   disc(p,m.brass,a,b,z,.15,.024);
   for(const dx of [-.124,.124])line(p,m.rope,[[a,y+.52+s*.033,z],[a+dx,b,z]],.010);
 }
 for(let i=0;i<3;i++){
  const a=-1.43+i*.56,b=-1.25+(i%2)*.09,h=.33+(i%2)*.06;
  ball(p,i%2?m.creamCloth:m.runner,a,h,b,.26,h,.25);
  ball(p,m.rope,a,h*1.75,b,.091,.084,.073);
  ring(p,m.rope,a,h*1.64,b,.101,Math.PI/2);
  for(let j=0;j<4;j++)stripe(p,m.gold,a-.08+j*.056,h+.025,b+.248,.025,Math.PI*.20);
 }
}
function mender(p,m) {
 // Hand tools, a stitched repair mat, and visible reclaimed insignia.
 box(p,m.siltShade,.91,.020,.45,.95,.886,.24).rotation.y=.062;
 for(let i=0;i<10;i++)box(p,m.paper,.034,.004,.013,.54+.09*i,.899,.43+(i%3)*.003);
 const a=disc(p,m.board,.89,.96,.20,.041,.47);a.rotation.set(Math.PI/2,0,.41);
 const b=box(p,m.iron,.30,.14,.101,.98,.96,.053);b.rotation.y=.25;
 for(let i=0;i<3;i++){
  const x=1.16+i*.088;
  ring(p,m.brass,x,.910,.343+(i%2)*.048,.032+i*.006,Math.PI/2);
 }
 box(p,m.trim,.35,.70,.062,-1.53,.74,-1.03);
 for(let i=0;i<3;i++)ring(p,m.metal,-1.53,.61+i*.183,-.969,.070);
}
function reliquary(p,m) {
 // Hanging talisman display on the arch, wax-dipped herbs in the rear corner.
 for(let i=0;i<5;i++){
  const x=-1.55+i*.264,z=-.44+i%2*.035,t=2.52-(i%3)*.125;
  line(p,m.rope,[[x,2.96,z],[x+.025,t+.082,z],[x,t,z]],.012);
  ring(p,m.brass,x,t,z,.062+i%2*.023);
  const o=mesh(p,i%2?m.vial:m.jade,new T.OctahedronGeometry(.070,0),x,t-.092,z,.61,1.28,.63);o.rotation.y=i*.71;
  ball(p,m.brass,x,t-.178,z,.020,.020,.019);
 }
 for(let i=0;i<6;i++){
  const x=1.31+i*.044,z=-.68+i%2*.038;
  line(p,m.rope,[[1.41,1.046,-.68],[x,1.25,z],[x+(i-2.5)*.025,1.50+i%3*.055,z]],.011);
  const o=ball(p,i%2?m.wax:m.apoth,x+(i-2.5)*.025,1.43+i%3*.053,z,.046,.070,.026);o.rotation.z=(i-2)*.16;
 }
 ring(p,m.paper,1.405,1.195,-.668,.087,Math.PI/2);
}
function pawnbroker(p,m) {
 // Old safe and open sample tray; static art does not suggest selectable inventory.
 const x=-1.24,z=-1.08;
 box(p,m.iron,.75,.73,.55,x,.365,z);
 box(p,m.dark,.65,.61,.051,x,.365,z+.287);
 box(p,m.metal,.56,.525,.032,x,.365,z+.324);
 for(const dx of [-.237,.237])for(const y of [.158,.572])ball(p,m.brass,x+dx,y,z+.35,.021,.021,.014);
 ring(p,m.brass,x,.365,z+.356,.107);
 for(let i=0;i<3;i++){
  const a=Math.PI*2*i/3;
  line(p,m.brass,[[x,.365,z+.373],[x+.078*Math.cos(a),.365+.078*Math.sin(a),z+.373]],.016);
 }
 box(p,m.siltShade,.81,.055,.39,-.04,1.017,-.265);
 for(const a of [-1,1]){
  box(p,m.brass,.78,.028,.033,-.04,1.051,-.265+a*.176);
  box(p,m.brass,.03,.028,.34,-.04+a*.376,1.051,-.265);
 }
 for(let i=0;i<3;i++){
  disc(p,m.brass,-.285+i*.132,1.071,-.271+(i%2)*.06,.040,.014,10);
  disc(p,m.iron,-.285+i*.132,1.080,-.271+(i%2)*.06,.020,.006,10);
 }
}
export function dressBayouStall(group,m,id) {
 placard(group,m,id);
 ({exchange:clerk,supplies:grocer,salvage:mender,charms:reliquary,ledger:pawnbroker})[id]?.(group,m);
}

// Seeded fireflies, no per-frame allocations, no shadow or interaction meshes.
export function bayouFireflies(root) {
 const n=42,d=new Float32Array(n*3),base=new Float32Array(n*3);
 for(let i=0;i<n;i++){
  const a=(i*.6180339887)%1,b=(i*.383834883)%1,c=(i*.754877666)%1;
  base.set([-14+29*a,.38+4.21*b,i%3===0?6.73+c*2.38:-6.67+c*1.13],3*i);
 }
 d.set(base);const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(d,3));g.computeBoundingSphere();
 const m=new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{time:{value:0}},
  vertexShader:`
   uniform float time;
   varying float dim;
   void main(){
    float a=position.x*.89+position.y*17.31;
    vec3 p=position+vec3(sin(a+time*.71)*.41,cos(a*1.7+time*1.25)*.24,cos(a+time*.64)*.31);
    vec4 v=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*v;
    gl_PointSize=clamp(32./max(-v.z,1.),1.65,4.);
    dim=smoothstep(.05,.9,sin(a*.53+time*1.45)*.5+.5)*.47;
   }`,
  fragmentShader:`
   varying float dim;
   void main(){
    float r=length(gl_PointCoord-.5)*2.;
    gl_FragColor=vec4(.95,.69,.31,(1.-smoothstep(.08,1.,r))*dim);
   }`
 });
 const o=new T.Points(g,m);o.name='Drifting bayou fireflies';root.add(o);
 const reduce=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 return (t)=>{if(!reduce)m.uniforms.time.value=t%3600;};
}

// Lightweight baked lighting, isolated to the deck. Vertex alpha falls to zero
// before a halo reaches the water; no layered billboard squares or extra lights.
export function bayouLightPools(root) {
 const stamps=[
  [-11.18,3.70,2.18,1.71,0xe4a752,.24],[-7.48,-.40,2.89,1.58,0xca8e53,.18],
  [-5.25,-2.44,2.89,1.62,0xe7a054,.22],[-.35,3.45,2.65,1.63,0xaeb59c,.13],
  [4.85,-2.49,2.80,1.72,0xb5ba76,.22],[10.65,-2.36,2.69,1.76,0xe6a150,.22],
  [12.98,2.30,2.00,1.66,0x8893a8,.12]
 ];
 const place=(p,outer)=>{
  const pos=[],uv=[],col=[],ix=[],rings=1,div=20;
  for(const [x,z,sx,sz,hex,gain] of stamps){
   const at=pos.length/3,clr=new T.Color(hex);
   for(let j=0;j<=rings;j++)for(let k=0;k<div;k++){
    const q=j/rings,a=k/div*Math.PI*2,u=Math.cos(a)*q,v=Math.sin(a)*q;
    pos.push(x+u*sx*(outer?1.18:1),outer?.012:.017,z+v*sz*(outer?1.12:1));
    uv.push(u,v);col.push(clr.r,clr.g,clr.b,gain);
    if(j<rings){
      const m=at+j*div+k,n=at+j*div+(k+1)%div;ix.push(m,m+div,n,n,m+div,n+div);
    }
   }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('tint',new T.Float32BufferAttribute(col,4));g.setIndex(ix);
  const m=new T.ShaderMaterial({
    depthWrite:false,transparent:true,side:T.DoubleSide,
    uniforms:{shadow:{value:outer?1:0}},
    blending:outer?T.NormalBlending:T.AdditiveBlending,
    vertexShader:`
     attribute vec4 tint;
     varying vec4 paint;
     varying vec2 local;
     void main(){
      local=uv; paint=tint; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
    fragmentShader:`
     varying vec4 paint;
     varying vec2 local;
     uniform float shadow;
     void main(){
      float r=length(local);
      float strength=1.-smoothstep(.075,1.,r);
      vec3 pigment=mix(paint.rgb,vec3(.08,.045,.028),shadow);
      gl_FragColor=vec4(pigment,strength*paint.a*(1.-.63*shadow));
      #include <colorspace_fragment>
     }`
   });
  const o=new T.Mesh(g,m);o.name=outer?'Soft counter contact shading':'Warm pools under market lamps';o.renderOrder=outer?1:2;p.add(o);
 };
 place(root,true);place(root,false);
}

// Flat broken dashes at the Stillwater plane, not reflections of nonexistent lights.
// Kept close to the working hull and fading away from each hand-placed anchor.
export function bayouWaterGlints(root) {
 const pos=[],colors=[],index=[];
 const anchors=[[-11.78,6.64,0xc49a58],[-6.95,6.56,0xb98a43],[4.4,6.48,0x8bb2a7],[10.23,6.51,0xc99a57]];
 for(let k=0;k<anchors.length;k++){
  const [x,z,hex]=anchors[k],c=new T.Color(hex);
  for(let j=0;j<14;j++){
   const a=k*107+j*31.17,spread=.16+j*.053,b=x+Math.sin(a)*spread,e=z+j*.149;
   const r=.034+(j%4)*.029+j*.013,w=.015+(j%3)*.007,i=pos.length/3;
   pos.push(b-r,-1.455,e,b+r,-1.455,e-w,b+r*.84,-1.455,e+w,b-r*.35,-1.455,e+w*.85);
   const alpha=(.15-j*.006)*(j%3===0?.85:1);
   for(let q=0;q<4;q++)colors.push(c.r,c.g,c.b,alpha);
   index.push(i,i+2,i+1,i,i+3,i+2);
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,4));g.setIndex(index);
 const m=new T.MeshBasicMaterial({vertexColors:true,depthWrite:false,transparent:true,side:T.DoubleSide});
 const o=new T.Mesh(g,m);o.name='Broken lantern reflections';o.renderOrder=3;root.add(o);
}
