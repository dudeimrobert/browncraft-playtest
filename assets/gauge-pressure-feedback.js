// Optional localized dust shed by the shaking pressure tower. The existing
// Gauge state, needle animation and wheel are the sole sources of truth.
import {fieldFlags} from './field-art-flags.js';
import * as T from 'three';
export const gaugePressureArtEnabled=()=>fieldFlags().get('fieldGaugePressureArt')==='1';
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const fraction=x=>x-Math.floor(x);
const rand=(i,j)=>fraction(Math.sin((i+1)*42.671+j*17.236)*31111.923);
export function pressureVisualState(time,state,reliefAge,motion,slow){
 const reduced=!!slow || !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
 const amplitude=clamp(Math.abs(motion.shake)/.027);
 const pulse=state.wheel?0:reduced?.22:Math.pow(Math.max(0,Math.sin(time*2)),3);
 // A small final settling cloud follows the actual relief action, never plays
 // after a restored save (reliefAge === Infinity).
 const settling=state.wheel&&!reduced&&Number.isFinite(reliefAge)?Math.max(0,1-clamp(reliefAge/1.25))**2:0;
 return {reduced,shaking:!state.wheel,pulse,amplitude,dust:reduced?(state.wheel?0:.11):.09*(state.wheel?0:1)+pulse*.36+settling*.27,settling};
}
export function mountGaugePressureArt(parent){
 if(!gaugePressureArtEnabled()) return null;
 const group=new T.Group();group.name='Gauge | local paper dust and grit';parent.add(group);
 const geo=new T.InstancedBufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
 geo.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));geo.setIndex([0,1,2,0,2,3]);
 const sites=[],shapes=[];
 for(let i=0;i<20;i++){
  // Only dry ground outside the fixed housing, in ankle-height plumes.
  // The mechanism, toolroll and both dial faces are never obscured.
  const x=-4.88+(i/19)*1.76,z=-2.01+rand(i,2)*.18;
  sites.push(x,.045+rand(i,3)*.15,z);
  shapes.push(.075+rand(i,4)*.13,.045+rand(i,5)*.07,rand(i,6));
 }
 geo.setAttribute('site',new T.InstancedBufferAttribute(new Float32Array(sites),3));
 geo.setAttribute('shape',new T.InstancedBufferAttribute(new Float32Array(shapes),3));geo.instanceCount=20;
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,
 uniforms:{time:{value:0},amount:{value:0},settling:{value:0},tone:{value:new T.Color(0xba9270)}},
 vertexShader:`attribute vec3 site,shape;uniform float time,settling;varying vec2 vUv;varying float vSeed,vFade;
 void main(){vUv=uv;vSeed=shape.z;float t=fract(time*.76+shape.z);float fall=sin(t*3.14159);
 vec3 p=site+vec3((t-.5)*.17,fall*.16*(1.-.3*settling),t*.16);
 vec4 mv=modelViewMatrix*vec4(p,1.);vFade=sin(t*3.14159)*(1.-smoothstep(15.,27.,-mv.z));
 mv.xy+=position.xy*shape.xy*(.85+t*.55);gl_Position=projectionMatrix*mv;}`,
 fragmentShader:`uniform vec3 tone;uniform float amount;varying vec2 vUv;varying float vSeed,vFade;
 void main(){vec2 p=vUv*2.-1.;float r=dot(p,p);
 float a=pow(max(0.,1.-r),2.4)*(.86+.14*sin(p.x*4.+p.y*3.+vSeed*17.));
 gl_FragColor=vec4(tone,a*vFade*amount);
 #include <colorspace_fragment>
 }`});
 const dust=new T.Mesh(geo,mat);dust.name='Pressure shed | dry fiber dust';dust.renderOrder=7;dust.frustumCulled=false;group.add(dust);
 // Small irregular folded-paper clay fragments, rendered as one instanced draw.
 const chipGeo=new T.BufferGeometry();
 chipGeo.setAttribute('position',new T.Float32BufferAttribute([-.6,0,-.4,.4,0,-.45,.68,0,.16,.04,0,.58,-.52,0,.16,0,.24,.02],3));
 chipGeo.setIndex([0,5,1,1,5,2,2,5,3,3,5,4,4,5,0]);chipGeo.computeVertexNormals();
 const chipMat=new T.MeshStandardMaterial({color:0xffffff,roughness:1,metalness:0,side:T.DoubleSide});
 const chips=new T.InstancedMesh(chipGeo,chipMat,22);chips.name='Pressure shed | terra fibers';chips.receiveShadow=true;group.add(chips);
 const slots=Array.from({length:22},(_,i)=>({x:-4.89+rand(i,7)*1.78,z:-2.01+rand(i,8)*.14,s:.036+rand(i,9)*.061,yaw:rand(i,10)*Math.PI*2,seed:rand(i,11),i}));
 const dummy=new T.Object3D();
 slots.forEach(({i})=>chips.setColorAt(i,new T.Color(i%2?0x87664a:0xac8964)));
 chips.instanceColor.needsUpdate=true;
 let disposed=false;
 function update(time,state,reliefAge,motion,slow=false){
  if(disposed)return;
  const v=pressureVisualState(time,state,reliefAge,motion,slow);
  mat.uniforms.time.value=v.reduced?0:time;mat.uniforms.amount.value=v.dust;mat.uniforms.settling.value=v.settling;
  dust.visible=v.dust>0.001;
  for(const p of slots){
   const jump=v.reduced||state.wheel?0:Math.max(0,Math.sin(time*23+p.seed*4))*v.pulse*.018;
   dummy.position.set(p.x,.014+jump,p.z);dummy.rotation.set(0,p.yaw,0);dummy.scale.set(p.s, p.s*.55,p.s*.77);dummy.updateMatrix();chips.setMatrixAt(p.i,dummy.matrix);
  }
  chips.instanceMatrix.needsUpdate=true;
  parent.userData.gaugePressureArt={...v,time:v.reduced?0:time,particles:20,grit:22,draws:2};
 }
 update(0,{wheel:false},Infinity,{shake:0},false);
 return {group,update,dispose(){if(disposed)return;disposed=true;parent.userData.gaugePressureArt.disposed=true;group.removeFromParent();geo.dispose();mat.dispose();chips.dispose();chipGeo.dispose();chipMat.dispose();}};
}
