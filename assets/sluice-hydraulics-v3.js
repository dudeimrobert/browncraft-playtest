// Drowned Sluice pass 32. Art-only hydraulic feedback, native state is authoritative.
// No changes to the water mirror, collision, interaction, lore flags, or save state.
// Drawn-paper wash, foam, debris and outlet curtain; one small deterministic texture
// per stroke kind and four bounded batches. No requests or extra reflection passes.
import {fieldFlags} from './field-art-flags.js';
import * as T from 'three';
export const sluiceHydraulicsV3Enabled=()=>fieldFlags().get('fieldSluiceHydraulicsV3')==='1';
const TAU=Math.PI*2,Y=-.535;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const frac=x=>x-Math.floor(x);
const hash=(i,j)=>frac(Math.sin((i+2)*91.71+(j+7)*33.27)*31987.21);
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const edge=(f,a=.09)=>smooth(0,a,f)*(1-smooth(1-a,1,f));

// Small unlit ink masks: irregular pigment, paper tooth and feathering.
// No actual image of water; broad wash strokes are mixed over existing water.
function inkMask(type){
 const w=64,h=128,pixels=new Uint8Array(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=(x+.5)/w*2-1,v=(y+.5)/h,noise=hash(x,y);
  const taper=Math.sin(Math.PI*v)**.54;
  const center=.11*Math.sin(v*10)+.055*Math.sin(v*29+.6);
  let a=0;
  if(type==='wash'){
   const width=.58*taper*(.85+.11*Math.sin(v*17));
   const body=Math.exp(-(((u-center)/Math.max(.01,width))**2)*2.6);
   const fibers=.27*Math.exp(-(((u-center-.32)/Math.max(.01,width*.42))**2)*3.5);
   a=(body+fibers)*edge(v,.10)*(.62+.26*Math.sin(v*44+u*9)+.12*noise);
  }else if(type==='wake'){
   // Three staggered crescent lines; stronger at the obstructing side.
   const arc=.18+.48*u*u+.065*Math.sin(u*9);
   const ridge=d=>Math.exp(-(d*d)*2850);
   a=(ridge(v-arc)+.66*ridge(v-arc-.16)+.27*ridge(v-arc-.31))*
       (1-smooth(.63,.99,Math.abs(u)))*(.64+.24*noise+.10*Math.sin(x*.7+y*.22));
  }else{
   const stripe=.49+.27*Math.sin(u*19+v*3)+.13*Math.sin(u*43+v*7);
   a=(.58+.22*noise)*stripe*(1-smooth(.82,1,Math.abs(u)))*(.65+.35*Math.sin(Math.PI*v));
  }
  const i=(y*w+x)*4;pixels[i]=pixels[i+1]=pixels[i+2]=255;pixels[i+3]=Math.round(clamp(a)*255);
 }
 const t=new T.DataTexture(pixels,w,h);
 t.magFilter=t.minFilter=T.LinearFilter;t.wrapS=T.ClampToEdgeWrapping;
 t.wrapT=type==='sheet'?T.RepeatWrapping:T.ClampToEdgeWrapping;
 t.needsUpdate=true;return t;
}
function leafGeometry(){
 // Torn folded scrap: asymmetric facets and raised seam, not glossy particles.
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute([
  -.50,.01,0, -.26,.015,-.41,.27,.00,-.35,.51,.025,.04,.18,.00,.39,-.29,.014,.30,0,.075,.0
 ],3));g.setIndex([0,6,1,1,6,2,2,6,3,3,6,4,4,6,5,5,6,0]);g.computeVertexNormals();return g;
}
function cascadeGeometry(){
 // The known bypass spout projects at x11.18,z7.81. Its small drop ends
 // inside the shallow native trough (toward x12.27,z7.60). Arc width .19.
 const positions=[],uv=[],indices=[],nx=6,ny=8;
 for(let j=0;j<=ny;j++){
  const t=j/ny;
  for(let i=0;i<=nx;i++){
   const q=i/nx-.5;
   positions.push(11.21+.31*t,-.012+.172*(1-t*t)+Math.sin(q*15+t*11)*.010,
       7.805-.065*t+q*(.14+.09*t)+.009*Math.sin(t*7+q*13));
   uv.push(i/nx,t);
   if(j<ny&&i<nx){const a=j*(nx+1)+i,b=a+nx+1;indices.push(a,b,a+1,b,b+1,a+1);}
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return g;
}
const noHit=()=>{};
function batch(parent,name,geometry,material,count,center,radius){
 const mesh=new T.InstancedMesh(geometry,material,count);mesh.name=name;
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.raycast=noHit;
 mesh.boundingSphere=new T.Sphere(new T.Vector3(...center),radius);
 mesh.castShadow=false;mesh.receiveShadow=false;parent.add(mesh);return mesh;
}
function colors(mesh,hexes){
 const c=new T.Color();
 for(let i=0;i<mesh.count;i++){c.set(hexes[Math.floor(hash(i,30)*hexes.length)]);mesh.setColorAt(i,c);}
 mesh.instanceColor.needsUpdate=true;
}
export function mountSluiceHydraulicsV3(group,stock,options={}){
 const dam=options.dam??null;
 if(!sluiceHydraulicsV3Enabled()&&!dam)return null;
 const holder=new T.Group();holder.name='Sluice | hand-drawn hydraulic feedback V3';
 const original=stock.visible;
 let disposed=false;
 const motion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
 const narrow=(globalThis.innerWidth||1000)<=540;
 const counts={wash:narrow?36:54,wake:narrow?12:20,debris:narrow?13:22};
 const plane=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
 const wash=inkMask('wash'),wake=inkMask('wake'),sheet=inkMask('sheet');
 const common={transparent:true,depthWrite:false,toneMapped:true,side:T.FrontSide};
 const washMat=new T.MeshBasicMaterial({...common,map:wash,color:0xffffff,opacity:.50});
 const wakeMat=new T.MeshBasicMaterial({...common,map:wake,color:0xffffff,opacity:.64});
 const leafMat=new T.MeshStandardMaterial({color:0xffffff,roughness:1,metalness:0,side:T.DoubleSide,flatShading:true});
 const sheetMat=new T.MeshBasicMaterial({...common,map:sheet,color:0xa2c3b3,opacity:.54,side:T.DoubleSide});
 const marks=batch(holder,'Sluice | two-tone ink-wash ribbons',plane,washMat,counts.wash,[-1.6,-.53,1],24.3);
 const eddies=batch(holder,'Sluice | gate pressure crescent wakes',plane,wakeMat,counts.wake,[-2.0,-.53,2.6],5.8);
 const leaves=batch(holder,'Sluice | floating folded paper flecks',leafGeometry(),leafMat,counts.debris,[-1.6,-.52,1],24.3);
 const curtain=new T.Mesh(cascadeGeometry(),sheetMat);curtain.name='Sluice | bypass outlet paper cascade';
 curtain.raycast=noHit;curtain.visible=false;holder.add(curtain);
 colors(marks,[0xa5c1ae,0xc0d4ba,0x89aa9e,0x9db6a7,0x66988a]);
 colors(eddies,[0xd6e0c5,0xb7cfc1,0x8aaea0]);
 colors(leaves,[0x7b7448,0x927e4e,0xaf925f,0x586d4d,0x796043]);
 const broad=Array.from({length:counts.wash},(_,i)=>({
  x:-5.6+hash(i,1)*8.5,f:hash(i,2),w:i%3===0?.78+hash(i,3)*.56:.20+hash(i,3)*.30,
  length:i%3===0?1.9+hash(i,4)*2.5:.80+hash(i,4)*1.55,yaw:(hash(i,5)-.5)*.16
 }));
 const wakes=Array.from({length:counts.wake},(_,i)=>({
  f:hash(i,2),offset:(hash(i,3)-.5)*.84,
  // closed-gate crescents wrap the upstream sides of both pier posts;
  // after opening, narrow wakes emerge downstream from the downstream post.
  pier:i%2,width:.48+hash(i,4)*.63,length:.34+hash(i,5)*.45
 }));
 const scraps=Array.from({length:counts.debris},(_,i)=>({
  x:-5.23+hash(i,1)*7.66,f:hash(i,2),size:.085+hash(i,3)*.16,
  yaw:hash(i,4)*TAU,spin:(hash(i,5)-.5)*.76
 }));
 const obj=new T.Object3D();
 let prevPhase=0,localPhase=0,prevLocalState='',prevReduced=null,prevGate=-1,prevPhaseDisplay=NaN,prevBranch=NaN,prevDamFill=-1;
 const report={version:3,counts:{...counts},registeredDraws:4,triangles:counts.wash*2+counts.wake*2+counts.debris*6+curtain.geometry.index.count/3,phase:0,localPhase:0,branchPhase:0,state:'running',gateFraction:0,opacity:0,closedPressure:true,curtain:false,motionReduced:false,disposed:false};
 group.userData.sluiceHydraulicsV3=report;
 const set=(mesh,i,x,y,z,w,h,d,ry,rx=0,rz=0)=>{
  obj.position.set(x,y,z);obj.rotation.set(rx,ry,rz);obj.scale.set(w,h,d);obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix);
 };
 const displayPhase=p=>motion?.matches?0:p;
 function update(phase,state={},branchPhase=0,gateFraction=state.gate?1:0){
  if(disposed)return;
  const reduced=Boolean(motion?.matches),still=state.flowing===false,surge=!still&&Boolean(state.surge);
  const stage=still?'still':surge?'surge':'running';
  const p=displayPhase(phase),gate=clamp(gateFraction);
  // Native phase already stops and runs 2.1x during the surge. A local
  // increment makes flow accelerate as the actual shutter visibly lifts.
  // The integral prevents phase jumps when the player releases the wheel.
  const advance=clamp(phase-prevPhase,0,.35);
  prevPhase=phase;localPhase+=still||reduced?0:advance*(.42+gate*1.64);
  const lp=reduced?0:localPhase;
  const safe=(x,z,rx,rz)=>!dam||dam.isWet(x,z,rx,rz);
  const bp=reduced?0:branchPhase;
  Object.assign(report,{phase:p,localPhase:lp,branchPhase:bp,state:stage,gateFraction:gate,closedPressure:gate<.5,motionReduced:reduced,...(dam?{flowAxis:'+X',downstreamWetArea:dam.report.downstreamWetArea}:{})});
  washMat.opacity=report.opacity=still?.19:surge?.76:.49;
  wakeMat.opacity=still?.08:surge?.88:.70;
  sheetMat.opacity=still?.13:surge?.70:.53;
  // Avoid rebuilding any paused pose; shapes stay put throughout native
  // stillness. An opacity shift creates the visual suspension, not a flash.
  if(p!==prevPhaseDisplay||gate!==prevGate||stage!==prevLocalState||reduced!==prevReduced||(dam&&dam.report.fill!==prevDamFill)){
   for(let i=0;i<broad.length;i++){
    const s=broad[i],f=frac(s.f+p*(i%3===0?.023:.045)),fade=edge(f,.06);
    if(dam){
     const downstream=i%3===0,x=downstream?-2.12+f*19:-24+f*20.55,z=-19+hash(i,6)*39+Math.sin(p*.32+i*2.1)*.10;
     const width=s.w*fade,len=s.length*fade,ok=safe(x,z,len*.55,width*.56);
     set(marks,i,x,ok?Y:-1.8,z,ok?Math.max(.001,width):.0001,1,ok?Math.max(.001,len):.0001,Math.PI*.5+s.yaw);
    }else set(marks,i,s.x+Math.sin(p*.31+i*2.1)*.11,Y,-20+f*42,
      Math.max(.001,s.w*fade),1,Math.max(.001,s.length*fade),s.yaw);
   }
   marks.instanceMatrix.needsUpdate=true;
   for(let i=0;i<wakes.length;i++){
    const s=wakes[i],f=frac(s.f+lp*(s.pier?.40:.28)),fade=edge(f,.13),open=smooth(.08,.92,gate);
    // North/upstream pressure curls before the closed gate; opening shifts
    // visual flow toward the south/downstream wake at z>5 (outside deck).
    const z=s.pier?4.99+.83*f+open*1.53:-1.72+1.31*f-open*.50;
    const x=-2.69+s.offset*(.63+open*.65)+(s.pier?open*.75:0);
    const width=s.width*(1-open*.42),length=s.length*(.77+open*1.5);
    if(dam){
     // Pressure lines face the dam in the upstream pool. After a powered
     // opening, some wakes peel off in the positive-X tailrace fan.
     const downstream=i%2===1&&dam.report.fill>.001;
     const xx=downstream?-2.0+f*(2.8+gate*2.4):-4.10+f*.96;
     const zz=2.54+(i%2?1:-1)*(1.45+s.offset)+Math.sin(f*6.28)*.16;
     const ok=safe(xx,zz,length*.68,width*.68);
     set(eddies,i,xx,ok?Y+.006:-1.8,zz,ok?Math.max(.001,width*fade):.0001,1,ok?Math.max(.001,length*fade):.0001,Math.PI*.5);
    }else set(eddies,i,x,Y+.006,z,Math.max(.001,width*fade),1,Math.max(.001,length*fade),s.pier?Math.PI+.19:.10);
   }
   eddies.instanceMatrix.needsUpdate=true;
   for(let i=0;i<scraps.length;i++){
    const s=scraps[i],f=frac(s.f+p*.034),fade=edge(f,.06),x=s.x+.19*Math.sin(p*.63+i*1.7);
    if(dam){
     const xx=i%3===0?-2.36+f*18:-23+f*19.6,zz=-17+hash(i,8)*36+.13*Math.sin(p*.63+i*1.7),ss=s.size*fade,ok=safe(xx,zz,ss,ss);
     set(leaves,i,xx,ok?Y+.013:-1.8,zz,ok?Math.max(.001,ss):.0001,ok?s.size*.74:.0001,
       ok?Math.max(.001,ss):.0001,s.yaw+p*s.spin,reduced?0:Math.sin(p*1.3+i)*.08,reduced?0:Math.cos(p*1.1+i)*.10);
    }else set(leaves,i,x,Y+.013,-20+42*f,Math.max(.001,s.size*fade),s.size*.74,
      Math.max(.001,s.size*fade),s.yaw+p*s.spin,reduced?0:Math.sin(p*1.3+i)*.08,reduced?0:Math.cos(p*1.1+i)*.10);
   }
   leaves.instanceMatrix.needsUpdate=true;
  }
  // The raised bypass is still visible and usable. The cascade is a tiny
  // wet paper curtain, not a second mirror and not an obstruction.
  const modeled=Boolean(group.userData.paperRootKit===3&&group.userData.paperRunoffWater);
  curtain.visible=report.curtain=Boolean(state.valve&&modeled);
  if(curtain.visible&&bp!==prevBranch){sheet.offset.y=-bp*.76;prevBranch=bp;}
  prevPhaseDisplay=p;prevGate=gate;prevLocalState=stage;prevReduced=reduced;prevDamFill=dam?.report.fill??-1;
 }
 group.add(holder);stock.visible=false;update(0,{});
 return {update,displayPhase,report,dispose(){
  if(disposed)return;disposed=true;report.disposed=true;stock.visible=original;
  holder.removeFromParent();for(const m of [marks,eddies,leaves])m.dispose();
  plane.dispose();leaves.geometry.dispose();curtain.geometry.dispose();
  for(const m of [washMat,wakeMat,leafMat,sheetMat])m.dispose();
  for(const t of [wash,wake,sheet])t.dispose();
 }};
}
