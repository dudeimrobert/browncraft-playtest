// Hand-cut-light look, not a fog wall. Two small additive meshes, no extra
// real lights: the existing sun and local lantern pools provide actual illumination.
import * as T from 'three';
import {sluiceSoundLightEnabled} from './sluice-sound-v3.js';
const reduced=()=>globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches??false;
export const shafts=[
 // endpoint x,y,z, length, width, seed; parallel to native [-16,29,8] sun.
 [-18.6,.18,-4.5,8.6,.62,.17],
 [-12.9,.03,-7.8,8.3,.43,.37],
 [-6.3,-.32,-7.6,10.1,.88,.72],
 [7.3,-.31,-9.8,9.1,.57,.24],
 [18.4,.10,4.6,9.6,.72,.83],
 [20.8,-.18,13.9,8.0,.46,.58]
];
const color=new T.Color(0xffdca0),axis=new T.Vector3(-16,29,8).normalize();
function shaftMesh(){
 const vertices=[],uv=[],seeds=[],idx=[];
 // Two crossed vertical sheets per shaft rather than double-counting transparent cylinders.
 const p=new T.Vector3(),top=new T.Vector3(),a=new T.Vector3(0,0,1),b=new T.Vector3(1,0,0);
 for(const [x,y,z,h,w,seed] of shafts){
  p.set(x,y,z);top.copy(p).addScaledVector(axis,h);
  for(const s of [a,b]){
   const width=s.clone().addScaledVector(axis,-s.dot(axis)).normalize().multiplyScalar(w);
   const start=vertices.length/3;
   const q=[p.clone().addScaledVector(width,-1),p.clone().addScaledVector(width,1),top.clone().addScaledVector(width,.36),top.clone().addScaledVector(width,-.36)];
   q.forEach(v=>vertices.push(v.x,v.y,v.z));
   uv.push(0,0,1,0,1,1,0,1);seeds.push(seed,seed,seed,seed);idx.push(start,start+1,start+2,start,start+2,start+3);
  }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('seed',new T.Float32BufferAttribute(seeds,1));geo.setIndex(idx);geo.computeBoundingSphere();
 const mat=new T.ShaderMaterial({name:'Sluice V3 | warm paper canopy ray',uniforms:{tone:{value:color},time:{value:0}},transparent:true,side:T.DoubleSide,depthWrite:false,depthTest:true,blending:T.AdditiveBlending,
 vertexShader:`attribute float seed;varying vec2 vUv;varying float vSeed,vDist;void main(){vUv=uv;vSeed=seed;vec4 mv=modelViewMatrix*vec4(position,1.);vDist=-mv.z;gl_Position=projectionMatrix*mv;}`,
 fragmentShader:`uniform vec3 tone;uniform float time;varying vec2 vUv;varying float vSeed,vDist;
 void main(){float s=abs(vUv.x-.5)*2.;float width=(1.-smoothstep(.12,1.,s));
 float end=smoothstep(0.,.16,vUv.y)*(1.-smoothstep(.72,1.,vUv.y));
 float dust=.78+.10*sin(vUv.y*33.+vSeed*11.)+.07*sin(vUv.y*72.+vSeed*17.+time*.15);
 float f=smoothstep(2.8,7.0,vDist)*(1.-smoothstep(36.,62.,vDist));
 gl_FragColor=vec4(tone,width*width*end*dust*f*.075);
 #include <colorspace_fragment>
 }`});
 const o=new T.Mesh(geo,mat);o.name='Sluice V3 | six canopy light shafts';o.renderOrder=6;o.raycast=()=>{};o.castShadow=o.receiveShadow=false;
 return o;
}
function lanternGlow(lampSpots){
 const seeds=lampSpots.map(([x,z],i)=>[x+.276,1.85,z,.52,.68,i*.141]);
 // A soft porch glow lit by the already-authored house's own local point light.
 seeds.push([12,2.28,-.55,.57,.56,.88]);
 const geo=new T.InstancedBufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
 geo.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));geo.setIndex([0,1,2,0,2,3]);
 const anchors=[],shape=[];seeds.forEach(p=>{anchors.push(...p.slice(0,3));shape.push(...p.slice(3))});
 geo.setAttribute('anchor',new T.InstancedBufferAttribute(new Float32Array(anchors),3));geo.setAttribute('sizeSeed',new T.InstancedBufferAttribute(new Float32Array(shape),3));geo.instanceCount=seeds.length;
 const m=new T.ShaderMaterial({name:'Sluice V3 | lantern paper halo',transparent:true,depthTest:true,depthWrite:false,blending:T.AdditiveBlending,
 uniforms:{time:{value:0},tone:{value:new T.Color(0xffb560)}},
 vertexShader:`attribute vec3 anchor,sizeSeed;varying vec2 vUv;varying float vSeed,vDist;void main(){vUv=uv;vSeed=sizeSeed.z;vec4 mv=modelViewMatrix*vec4(anchor,1.);vDist=-mv.z;mv.xy+=position.xy*sizeSeed.xy;gl_Position=projectionMatrix*mv;}`,
 fragmentShader:`uniform float time;uniform vec3 tone;varying vec2 vUv;varying float vSeed,vDist;
 void main(){vec2 p=vUv*2.-1.;float radius=dot(p,p);float edge=1.-smoothstep(.08,1.,radius);
 float flicker=.96+.025*sin(time*4.4+vSeed*5.2)+.014*sin(time*8.+vSeed*7.);
 float d=smoothstep(2.,4.6,vDist)*(1.-smoothstep(33.,60.,vDist));
 gl_FragColor=vec4(tone,pow(edge,3.6)*flicker*d*.16);
 #include <colorspace_fragment>
 }`});
 const o=new T.Mesh(geo,m);o.name='Sluice V3 | warm work-lantern haloes';o.renderOrder=8;o.frustumCulled=false;o.raycast=()=>{};o.castShadow=o.receiveShadow=false;
 return o;
}
export function mountSluiceLightV3(group,lampSpots=[]){
 if(!sluiceSoundLightEnabled())return null;
 const rays=shaftMesh(),halo=lanternGlow(lampSpots),owned=[rays,halo];group.add(...owned);
 const debug={mode:'v3',shafts:shafts.length,lanternHalos:halo.geometry.instanceCount,shadowCasters:0,extraPointLights:0,triangles:rays.geometry.index.count/3+halo.geometry.index.count/3*halo.geometry.instanceCount,draws:2,time:0,reduced:reduced(),disposed:false};
 group.userData.sluiceLightV3=debug;let disposed=false;
 return {debug,update(time=0){if(disposed)return;debug.reduced=reduced();debug.time=debug.reduced?0:time;rays.material.uniforms.time.value=halo.material.uniforms.time.value=debug.time;},
 dispose(){if(disposed)return;disposed=true;owned.forEach(o=>{o.removeFromParent();o.geometry.dispose();o.material.dispose()});debug.disposed=true;debug.draws=0;delete group.userData.sluiceLightV3;}};
}
