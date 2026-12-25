import {deckX,deckY,YARD} from './burden-gauge.js';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const active=new Map();
// Shared with the Siltworks yard, so both sides of the stream use the same models.
export function asset(name){
 if(!active.has(name))active.set(name,new GLTFLoader().loadAsync(new URL('./models/scenery/'+name+'.glb',import.meta.url).href).then(r=>r.scene).catch(e=>{active.delete(name);throw e}));
 return active.get(name).then(o=>o.clone(true))
}
export function mountMill(parent,fixtures,stock){
 const root=new T.Group(),flow=new T.Group(),green=new T.Group(),steam=new T.Group();root.name='Siltworks';parent.add(root);root.add(flow,green,steam);let drive,wheel,dead=false;
 const trash=new Set(),keep=o=>(trash.add(o),o);
 function put(g,m,x,y,z,p=root){let o=new T.Mesh(keep(g),keep(m));o.position.set(x,y,z);o.receiveShadow=true;p.add(o);return o}
 const simple=color=>new T.MeshStandardMaterial({color,roughness:1});
 const plank=new T.Group();root.add(plank);
 const deckmat=simple(0x996341),step=new T.BoxGeometry(2.09,.12,.285);
 for(let i=0;i<34;i++){const z=-1.6-9.4*(i+.5)/34;put(step,deckmat,deckX(z),deckY(z)-.06,z,plank)}
function phosphor(ctx,time){
 const line=(p,c='#88ffc1',w=2,fill=null)=>{
  ctx.beginPath();p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
  ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke()
 };
 ctx.fillStyle='#061c1d';ctx.fillRect(0,0,512,384);
 if(time<0)return;
 if(time<1.1){
  for(let i=0;i<95;i++)line([[Math.random()*470,Math.random()*380],[256,193]],'#164436',1);
  line([[28,192],[484,192]],'#bcffd3',4);return
 }
 for(let i=16;i<512;i+=24)line([[i,12],[i,372]],'#123531',1);
 for(let j=16;j<384;j+=24)line([[12,j],[500,j]],'#123531',1);
 // Orthographic section of concentric stone courses, shaft and buried vessel.
 const spin=Math.sin(time*.58)*.47;
 const point=(r,h,a)=>[256+r*Math.sin(a+spin),h+.34*r*Math.cos(a+spin)];
 function course(ro,ri,y,h,n){
  let faces=[];
  for(let i=0;i<n;i++){
   let a=.85+i*4.58/n,b=a+4.58/n-.018;
   let q=[point(ro,y,a),point(ro,y,b),point(ri,y,b),point(ri,y,a)],v=q.map(([x,y])=>[x,y+h]);
   for(let k=0;k<4;k++){
    let j=(k+1)%4;faces.push([k,[q[k],q[j],v[j],v[k]],(q[k][1]+q[j][1])/2])
   }
   faces.push([4,q,500])
  }
  faces.sort((a,b)=>a[2]-b[2]).forEach(([k,p])=>line(p,'#86fabc',1.6,['#174338','#42805b','#102b29','#42805b','#28674b'][k]))
 }
 for(let i=0;i<4;i++)course(78-i*6,64-i*6,289-i*13,13,13);
 for(let i=0;i<5;i++)course(51,35,217-i*21,20,10);
 course(126,57,114,13,17);course(97,65,83,26,13);course(107,64,65,17,14);
 for(let j=0;j<4;j++){
  let y=278+j*8;line(Array.from({length:17},(_,i)=>[212+i*5.5,y+3*Math.sin(i+time)]),'#bfffc4',3)
 }
 line([[256,88],[256,271]],'#d2ff99',3);
 for(let [x,y,d] of [[22,50,1],[426,156,-1],[28,233,1],[416,304,-1]]){
  line([[x,y+25],[x+63,y+25],[x+30+d*86,y+25+d*19]],'#63bb94',2);
  for(let i=0;i<4;i++){let a=x+i*16,b=y+(i%2)*5;let k=(i+y)%5;line([[a,b+13],[a+3+k*2,b],[a+10,b+9],[a+2,b+7-k],[a+8,b+16-i*2]],'#91ffc2',2.5);if(k%2)line([[a+2,b+16],[a+11,b+16]],'#91ffc2',2)}
 }
 for(let y=0;y<384;y+=5){ctx.fillStyle='rgba(0,8,6,.23)';ctx.fillRect(0,y,512,2)}
}
let signal=null;
function installSignal(art){
 const c=document.createElement('canvas');c.width=512;c.height=384;
 const ctx=c.getContext('2d'),tex=keep(new T.CanvasTexture(c));tex.colorSpace=T.SRGBColorSpace;
 const panel=put(new T.PlaneGeometry(.678,.51),new T.MeshBasicMaterial({map:tex,toneMapped:false}),-5.445,2.81,-14.258);
 panel.name='Receiver';panel.castShadow=false;
 let bulb;
 art.traverse(o=>{if(o.isMesh&&o.material.name==='Beacon'){bulb=keep(o.material.clone());o.material=bulb;bulb.emissive.setHex(0xffbe46);bulb.emissiveIntensity=0}});
 const light=new T.PointLight(0xffac44,0,1.6);light.position.set(-5.37,3.42,-14.38);root.add(light);
 let live=false,epoch=0,last=-1;
 function paint(age){phosphor(ctx,age);tex.needsUpdate=true}
 paint(-1);
 signal={panel,get on(){return live},toggle(){
 live=!live;epoch=performance.now();last=-1;
 light.intensity=live?1.7:0;if(bulb)bulb.emissiveIntensity=live?3:0;
 paint(live?0:-1);return live
 },update(still){if(!live)return;let age=(performance.now()-epoch)/1000,frame=still?0:Math.floor(age*12);if(frame!==last){paint(still?2:age);last=frame}}};
}
 // Pump 03's night shift log is ImageGen art. This only mounts it; nothing is drawn over it.
 // If the file fails to load, the sheet stays as blank paper.
 function shiftLog(x,y,z,w,h){
  const m=keep(new T.MeshBasicMaterial({color:0xd3a566}));
  const o=put(new T.PlaneGeometry(w,h),m,x,y,z);o.name='Last inspection';o.castShadow=false;
  new T.TextureLoader().loadAsync(new URL('./models/scenery/gauge-generated-signs/pump03-night-shift-log.jpg',import.meta.url).href).then(t=>{
   if(dead){t.dispose();return}
   keep(t);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;m.map=t;m.color.set(0xffffff);m.needsUpdate=true;root.userData.watchRecord=t.image;
  }).catch(e=>console.warn('Night shift log unavailable',e));
 }
 function watchScene(art){
  art.traverse(o=>{if(!o.isMesh)return;const m=o.material;
   const pigment={Watch_lamp:0xffdb77};
   if(pigment[m.name])m.color.setHex(pigment[m.name]);
   if(m.name==='Watch_lamp'){m.emissive.setHex(0xffb636);m.emissiveIntensity=2.1}
  });
  shiftLog(-4.38,3.09,-15.229,.935,1.17);
  const lamp=new T.PointLight(0xff9b39,3.9,2.26,1.8);lamp.position.set(-3.56,2.74,-14.7);lamp.name='Pump House 03 | lamp left on';root.add(lamp);
  const shade=keep(new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 q;void main(){vec2 a=abs(2.*q-1.);gl_FragColor=vec4(.09,.036,.01,.58*(1.-smoothstep(.28,1.,length(a*a))));}'}));
  put(new T.PlaneGeometry(5.38,4.59),shade,-4.98,1.516,-14.37).rotation.x=-Math.PI/2;
 }

 const dressing=Promise.all(['outposts','drybank','remains','watch'].map(async n=>{
  const art=await asset(n);if(dead)return;
  art.name=n;if(n==='watch'){watchScene(art);installSignal(art)}
  art.traverse(m=>{if(m.isMesh){m.castShadow=m.receiveShadow=true;if(m.material.name==='shine'){m.material.emissive.setHex(0xff9d35);m.material.emissiveIntensity=2.5}}});
  root.add(art);if(n==='outposts')stock.lamps.forEach(o=>o.visible=false)
 })).catch(e=>console.warn('Site dressing unavailable',e));
 const ready=Promise.all(['bridge','mains','plant','rotor','intake','impeller'].map(asset)).then(async models=>{
  if(dead)return;drive=models[5];drive.position.set(-6.62,1.4,-2.168);wheel=models[3];wheel.position.set(8.6,2.81,-9.72);
  for(const o of models){
   o.traverse(m=>{if(m.isMesh){m.castShadow=m.receiveShadow=true;if(m.material.name==='shine'){m.material.emissive.setHex(0xff9d35);m.material.emissiveIntensity=2.5}}});root.add(o)
  }
  plank.visible=false;root.userData.loaded=true;
  await dressing;await fixtures?.ready;if(dead)return;
  const old=parent.getObjectByName('Modeled pressure conduit');if(old)old.visible=false;
  stock.pipe.forEach(o=>o.visible=false);return true
 }).catch(e=>{console.warn('Siltworks fallback deck',e);return false});
 let seed=542;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 // Stepped distant canyon walls behind the trade road.
 for(let i=0;i<37;i++){
  let a=i*2.3999,R=38+rand()*24,H=8+rand()*8,X=Math.cos(a)*R,Z=Math.sin(a)*R;
  const mw=4+rand()*6;
  // The yard stands where some of these walls did. They step back behind it.
  if(YARD&&X+mw*1.4>19&&X-mw*1.4<49&&Z+mw*1.4>-23&&Z-mw*1.4<9)X+=49-(X-mw*1.4)+rand()*4;
  for(let j=0;j<3;j++){
   const h=H*[.57,.19,.24][j],y=H*[.285,.665,.88][j]-6;
   let o=put(new T.CylinderGeometry(mw*[.86,.72,.49][j],mw*[1.35,.96,.72][j],h+.12,9),simple([0x995643,0xb06751,0xa45e4a][j]),X,y,Z);
   o.rotation.y=a
  }
 }
 const tm={value:0},wet={value:0},night={value:1};root.userData.night=night;
 const water=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{tm,wet,night},vertexShader:
 'varying vec2 v;varying vec3 wp;void main(){v=uv;wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}',
 fragmentShader:`varying vec2 v;varying vec3 wp;uniform float tm,wet,night;
 float hash(vec2 v){return fract(sin(dot(v,vec2(37.41,17.31)))*14631.27);}
 void main(){vec2 q=wp.xz;float w=sin(3.*q.x+sin(q.y*6.+tm))+sin(q.y*21.+tm+2.*sin(q.x*3.));
 float s=smoothstep(1.13,1.92,w);float bank=smoothstep(1.3,4.2,abs(q.y+7.65));float sun=exp(-.14*abs(q.x+4.+w*2.));
 vec2 delta=q-vec2(-6.62,-6.95);float r=length(delta);float rip=sin(23.*r+tm*6.+w*.34);float swirl=wet*(1.-smoothstep(.33,2.25,r));float scum=smoothstep(.38,.63,sin(q.x*2.3+sin(q.y*3.))*.32+.24*sin(q.x*4.+q.y*2.)+.19*w);
 vec3 c=mix(vec3(.205,.192,.082)+scum*vec3(.14,.135,.023),vec3(.17,.39,.39),smoothstep(-3.,8.,q.x)*(.23+wet*.71));c+=swirl*(.06*rip+.15*pow(max(0.,rip),9.));c=mix(c,vec3(.98,.6,.22),sun*.13);
 c+=s*(.048+.18*sun)+.021*w;gl_FragColor=vec4(c*(1.-.38*bank)*night,1.);}`});
 const river=put(new T.PlaneGeometry(100,68),water,0,-5.68,-6);river.rotation.x=-Math.PI/2;
 const pour=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,uniforms:{tm,night},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 v;uniform float tm,night;void main(){float a=sin(v.y*29.+sin(v.x*16.-tm*3.))+sin(v.y*47.+v.x*10.-tm*4.);float f=smoothstep(.45,1.95,a)+.3*smoothstep(.76,1.,v.y);gl_FragColor=vec4(mix(vec3(.32,.58,.6),vec3(1.,.96,.76),f)*night,.86);}`});
 function jet(arr,r){let path=new T.CatmullRomCurve3(arr.map(a=>new T.Vector3(...a)));put(new T.TubeGeometry(path,20,r,8,false),pour,0,0,0,flow)}
 for(let x of [8.04,8.61,9.18])jet([[x,4.31,-10.08],[x,4.28,-9.87],[x,4.13,-9.66],[x,3.6,-9.52]],.093);
 jet([[5.95,2.34,-9.27],[5.95,2.19,-9.24],[5.95,1.74,-9.24]],.048);
 const pool=put(new T.BoxGeometry(2.16,.047,1.53),water,8.57,1.59,-8.66,flow);
 for(let j=0;j<6;j++){
  let x=7.81+j*.277;jet([[x,1.58,-8.4],[x,1.57,-7.42],[x,1.23,-6.93],[x,.26,-6.57],[x+.13,-.24,-6.32],[x+.43,-.43,-5.96],[x+.54,-1.49,-5.52],[x+.64,-5.76,-4.89]],.14+rand()*.033)
 }
 const ports=[];for(let i=0;i<3;i++){
  const mat=new T.ShaderMaterial({uniforms:{tm,level:{value:0},tint:{value:new T.Color([0x63dfda,0xa3be74,0xab6635][i])}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform float tm,level;uniform vec3 tint;varying vec2 v;void main(){float d=v.y-.017*sin(v.x*11.+tm*4.)-.012*cos(v.x*18.-tm)-level;vec3 c=d>0.?vec3(.062,.092,.1):tint*(.7+v.y*.7);if(abs(d)<.014)c=vec3(.91,.92,.65);if(abs(v.x+v.y*.4-.57)<.04)c+=.14;gl_FragColor=vec4(c,1.);}`});
  ports.push(mat);put(new T.CircleGeometry(.344,40),mat,5.95,3.24+i*1.02,-9.606+i*.101);
 }
 const puff=new T.ShaderMaterial({uniforms:{night},transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform float night;void main(){gl_FragColor=vec4(vec3(1.,.91,.72)*night,.32*(1.-smoothstep(.06,.49,length(v-.5))));}'});
 for(let i=0;i<15;i++)put(new T.PlaneGeometry(1,1),puff,0,0,0,steam);
 // Angular folded sandstone and moss ledges flank the cascade.
 function cluster(n,geo,material,fn,p=root){
  let batch=new T.InstancedMesh(keep(geo),keep(material),n);let dummy=new T.Object3D();
  for(let i=0;i<n;i++){let [x,y,z,w,h,d,color,rot=0]=fn(i);dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(0,rand()*6.28,rot);dummy.updateMatrix();batch.setMatrixAt(i,dummy.matrix);batch.setColorAt(i,new T.Color(color))}
  batch.receiveShadow=true;batch.castShadow=true;p.add(batch);return batch
 }
 const rock=new T.IcosahedronGeometry(1,1),white=simple(0xffffff);
 cluster(18,rock,white,i=>[-14-rand()*10,-4.12+rand()*.82,-12+rand()*4,1+rand()*1.4,2.25+rand()*1.9,1.7+rand()*2,[0x884635,0xb5694b,0xb57954][i%3]]);
 cluster(96,rock,white,i=>[i%2?6.86+rand()*.98:9.81+rand()*.76,-1.69+rand()*2.42,-7.5+rand()*1.43,.25+rand()*.44,.3+rand()*.36,.46,[0x8c5239,0xb0784f,0x7c6434][i%3]]);
 cluster(52,rock,white,i=>{let x=(i%2?6.36:9.87)+rand()*.9,z=-7.84+rand()*1.62;return [x,-1.79+rand()*.74,z,.56+rand()*.71,1.09+rand()*.94,.58+rand()*.4,[0x996045,0x784535,0xb4724c,0xc68b55][i%4]]});
 cluster(220,rock,white,i=>{let x=(i%2?6.88:9.98)+rand()*1.06-.53,z=-7.92+rand()*2.18;return [x,.95+(z+7.9)*-1.36+rand()*.4,z,.58,.47,.51,[0x64752a,0x8d9c32,0x52713e][i%3]]},green);
 cluster(210,new T.ConeGeometry(1,1,4),white,i=>{let x=(i%2?6.96:9.79)+rand()*.86-.43;return [x,1.6+rand()*.26,-8.4+rand()*.55,.075,rand()*.94+.26,.089,[0x8c9f32,0xcbd25c,0x395d32][i%3],rand()-.5]},green);
 cluster(74,rock,white,i=>[7.8+rand()*2.5,-5.64+rand()*.18,-5.16+rand()*.98,.24,.12,.17,0xd5f6da],flow);
 // Pockets of rooting sedge in the spray zone.
 for(let j=0;j<8;j++){
  let x=[6.7,9.66,7.41,9.87,4.41,3.07,5.11,9.5][j],z=[-7.9,-7.91,-7.52,-7.48,-8.05,-8.28,-8.16,-6.97][j],y=[1.53,1.5,1.29,1.3,1.52,1.52,1.5,.47][j];
  cluster(39,new T.ConeGeometry(1,1,4),white,i=>[x+rand()*.84-.42,y+.035+rand()*.13,z+rand()*.39-.2,.063,.31+rand()*.69,.052,[0xbebc47,0x8ea23a,0x626720][i%3],rand()*1.9-.95],green)
 }
 cluster(120,rock,white,i=>{let x=3.23+rand()*4.43;return [x,1.41-rand()*.31,-7.88+rand()*.36,.16+rand()*.24,.1+rand()*.23,.19,[0x8d9839,0x849331,0x596828][i%3]]},green);
 cluster(190,rock,white,i=>{let side=i%2?1:-1;let x=side*rand()*2+.6;return [x,.013,-1.42+rand()*1.75,.012+rand()*.055,.008+rand()*.012,.018+rand()*.044,[0x97644c,0xc48e60,0xe5b884][i%3]]});
 for(let s of [-1,1])for(let i of [0,2,4,6,8,10]){
  const glow=new T.Sprite(new T.SpriteMaterial({map:null,transparent:true,opacity:.6,depthWrite:false}));
  let c=document.createElement('canvas');c.width=c.height=64;let ctx=c.getContext('2d'),grad=ctx.createRadialGradient(32,32,0,32,32,32);grad.addColorStop(0,'#fff8cb');grad.addColorStop(.21,'#ffa22399');grad.addColorStop(1,'#ff8c0000');ctx.fillStyle=grad;ctx.fillRect(0,0,64,64);
  glow.material.map=keep(new T.CanvasTexture(c));keep(glow.material);glow.position.set(deckX(-1.6-.94*i)+s*1.056,1.052+deckY(-1.6-.94*i),-1.475-.94*i);glow.scale.setScalar(.89);root.add(glow)
 }
 for(const [x,z,y,w,d] of [[5.97,-10.71,1.524,4.5,3.9],[8.63,-10.13,1.535,3.8,3.84],[.6,-1.6,.036,2.68,.68]]){
 const shade=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:puff.vertexShader,fragmentShader:'varying vec2 v;void main(){gl_FragColor=vec4(.083,.033,.009,.7*(1.-smoothstep(.19,.51,length(v-.5))));}'});
 put(new T.PlaneGeometry(w,d),shade,x,y,z).rotation.x=-Math.PI/2}
 // Silt, river weed and erosion shelves. Preserve clearance at the intake bell.
 const spray=new T.Group();flow.add(spray);
 const sprayGeo=new T.BufferGeometry(),pts=[],seeds=[];
 for(let i=0;i<240;i++){let high=i%3===0;pts.push(8.7+rand()*1.75,high?-.43:-5.65,high?-5.91:-4.87);seeds.push(rand(),rand(),rand())}
 sprayGeo.setAttribute('position',new T.Float32BufferAttribute(pts,3));sprayGeo.setAttribute('seed',new T.Float32BufferAttribute(seeds,3));
 const mistMat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{tm,night},vertexShader:`uniform float tm;attribute vec3 seed;varying float life;void main(){life=fract(seed.x+tm*(.67+seed.z*.59));vec3 p=position+vec3((seed.y-.5)*life*1.9,life*(1.-life)*(1.3+seed.z*3.),life*seed.z);vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp((22.+seed.z*72.)/(-v.z),1.,28.);}`,fragmentShader:'varying float life;uniform float night;void main(){gl_FragColor=vec4(vec3(.92,1.,.89)*night,(1.-life)*.71*(1.-smoothstep(0.,.49,length(gl_PointCoord-.5))));}'});
 spray.add(new T.Points(keep(sprayGeo),keep(mistMat)));
 cluster(96,new T.CylinderGeometry(1,1,.04,9),white,i=>{let a=i*2.4,r=1.12+rand()*2.47;return [-6.62+Math.cos(a)*r,-5.65,-6.95+Math.sin(a)*r,.04+rand()*.18,.27,.07+rand()*.12,[0x797e25,0x898438,0x454d22][i%3]]});
 for(const [x,z,y,w,d] of [[3.12,-.8,.019,2.37,1.59],[8.95,-16.1,1.518,1.07,.95],[-1.55,-11.98,1.52,1.09,.92]]){
 const shade=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:puff.vertexShader,fragmentShader:'varying vec2 v;void main(){gl_FragColor=vec4(.095,.042,.017,.67*(1.-smoothstep(.13,.5,length(v-.5))));}'});
 put(new T.PlaneGeometry(w,d),shade,x,y,z).rotation.x=-Math.PI/2}
 const vines=[],color=[];
 for(let j=0;j<48;j++){
  let x=3.16+rand()*4.48,h=.39+rand()*2.12;
  for(let i=0;i<h*8;i++){const t=i/(h*8),s=i%2?1:-1,y=1.5-i*.125,z=-7.87+.5*Math.sin(Math.min(1,t*5)*1.57)+.075*Math.sin(j+t*6),w=.07+.098*rand();
  const a=[x,y,z],b=[x+w*s,y-.105,z+.075],c=[x+w*.37*s,y-.276,z+.11],d=[x-.038*s,y-.092,z+.01];vines.push(...a,...b,...c,...a,...c,...d);let rgb=new T.Color([0xb7c54c,0x6c8826,0x41672b,0x9da438][i%4]);for(let k=0;k<6;k++)color.push(...rgb.toArray())}
 }
 const leaves=new T.BufferGeometry();leaves.setAttribute('position',new T.Float32BufferAttribute(vines,3));leaves.setAttribute('color',new T.Float32BufferAttribute(color,3));leaves.computeVertexNormals();put(leaves,new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true}),0,0,0,green);
 asset('shelf').then(model=>{
 if(dead)return;
 const rows=[];
 for(let i=0;i<48;i++){let h=i%6,b=Math.floor(i/6);rows.push([b<4?6.42+(b-2)*.56:10.31+(b-5)*.45,-5.44+h*1.07,-5.12-h*.41,.84+rand()*.47,.81,1+rand()*.36])}
 for(let i=0;i<42;i++){let h=i%6,b=Math.floor(i/6);rows.push([2.64+b*.65,-5.61+h*1.08,-6.14-h*.27,.84,.74,.9])}
 for(let i=0;i<30;i++){let h=i%5,b=Math.floor(i/5);rows.push([-4.96+b*.63,-5.3+h*1.07,-6.09+h*.2,.81,.76,.64])}
 model.traverse(o=>{if(!o.isMesh)return;const m=keep(o.material.clone());m.color.setHex(o.material.name==='copper'?0xc79a83:0xcf8463);
 let inst=new T.InstancedMesh(o.geometry,m,rows.length),temp=new T.Object3D();
 rows.forEach(([x,y,z,w,h,d],i)=>{temp.position.set(x,y,z);temp.scale.set(w,h,d);temp.rotation.set(.112*Math.sin(i*13),1.95*Math.sin(i*32),.167*Math.sin(i*1.64));temp.updateMatrix();inst.setMatrixAt(i,temp.matrix);inst.setColorAt(i,new T.Color().setScalar(.51+.42*(y+6)/7))});inst.receiveShadow=true;root.add(inst)});
 });
 return {ready,root,get receiver(){return signal?.panel},get receiverOn(){return !!signal?.on},toggleReceiver(){return signal?.toggle()},tickReceiver(still){signal?.update(still)},update(t,on,age,slow){
  const still=slow||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  signal?.update(still);tm.value=still?0:t;spray.visible=!!on&&!still;wet.value=on?1:0;
  let a=still||!Number.isFinite(age)?9:age;
  flow.visible=!!on&&a>1.46;green.visible=!!on&&a>2;steam.visible=flow.visible&&!still;
  if(drive)drive.rotation.z=on&&!still?-tm.value*3.4:0;
  if(wheel)wheel.rotation.z=!flow.visible||still?0:-tm.value*.64;
  ports.forEach((m,i)=>m.uniforms.level.value=on?Math.min(.65,Math.max(0,(a-.5-(2-i)*.27)*1.35)):.095);
  if(steam.visible)steam.children.forEach((o,i)=>{const b=(t*.32+i/15)%1;o.position.set(4.8-2.9*b,8.74+2.14*b+.1*Math.cos(i*4),-11);o.scale.setScalar((.26+1.5*Math.sin(b*Math.PI))*(1-b*.3))})
 },dispose(){dead=true;root.removeFromParent();trash.forEach(o=>o.dispose())}}
}