// The Pootal gate from the cinematic teaser, as the in-game Pootal in every realm.
// Built by tools/blender/pootal/. Add ?pootalGate=0 to the address to see the older rune Pootal.
import * as T from 'three';

const MODEL='assets/models/pootal-gate.glb?v=1',FLOW='assets/models/pootal-gate-flow.webp?v=1';
export const GATE={scale:.56,centre:4.35,opening:3.7,wake:15};
// Each realm tints the same stone a little, as the older Pootal did.
const TINT={hearth:0xffffff,fords:0xe2f2dc,steppe:0xffe9c8,ember:0xf2cdbc,stillwater:0xe4f2ea,gauge:0xffe9c8,sluice:0xe2f2dc,wick:0xf2cdbc};
export const gateEnabled=()=>!['0','off','false'].includes(new URLSearchParams(globalThis.location?.search||'').get('pootalGate'));
const still=()=>!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

// Resolves to the shared kit, or null when anything goes wrong. The older Pootal then stands in.
export async function loadPootalGate(loader){
 if(!gateEnabled())return null;
 try{
  const [gltf,flow]=await Promise.all([loader.loadAsync(MODEL),new T.TextureLoader().loadAsync(FLOW)]);
  let stone=null;gltf.scene.traverse(o=>{if(o.isMesh)stone=o;});
  if(!stone?.material.emissiveMap)throw new Error('Gate runes are missing');
  const runes=stone.material.emissiveMap;runes.wrapT=T.ClampToEdgeWrapping;runes.needsUpdate=true;
  flow.wrapS=flow.wrapT=T.ClampToEdgeWrapping;flow.generateMipmaps=true;flow.minFilter=T.LinearMipmapLinearFilter;
  for(const t of [stone.material.map,stone.material.normalMap,stone.material.emissiveMap])if(t)t.anisotropy=4;
  return {geometry:stone.geometry,material:stone.material,flow,disc:new T.CircleGeometry(GATE.opening+.05,64),flame:new T.PlaneGeometry(1.7,2.1).translate(0,.95,0)};
 }catch(error){console.warn('Pootal gate art unavailable, using the older Pootal.',error);return null;}
}

function stoneMaterial(kit,uni,tint){
 const m=kit.material.clone();m.name='pootal-gate-stone';m.color.setHex(tint);m.envMapIntensity=.55;m.emissive.setHex(0xffffff);m.emissiveIntensity=1;
 m.onBeforeCompile=s=>{
  s.uniforms.ignite=uni.ignite;s.uniforms.beat=uni.beat;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vGate;').replace('#include <begin_vertex>','#include <begin_vertex>\nvGate=position;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vGate;uniform float ignite;uniform float beat;')
   .replace('#include <emissivemap_fragment>',`
    // Runes catch from the foot of the ring up to the keystone, with a hot leading edge.
    float mask=texture2D(emissiveMap,vEmissiveMapUv).r*step(0.,vEmissiveMapUv.y)*step(vEmissiveMapUv.y,1.);
    float front=ignite*.62-abs(vEmissiveMapUv.x-.5);
    float lit=clamp(front*16.,0.,1.),edge=(1.-clamp(abs(front)*22.,0.,1.))*2.;
    totalEmissiveRadiance=vec3(1.,.27,.030)*mask*(.55+lit*(2.6+edge*1.5))*beat;
    // The opening throws its own light onto the stone around it.
    float r=length(vec2(vGate.x,vGate.y-${GATE.centre.toFixed(2)}));
    float spill=exp(-max(0.,r-${GATE.opening.toFixed(1)})*1.55)*step(${(GATE.opening-.6).toFixed(1)},r);
    float sill=(1.-smoothstep(.8,1.4,vGate.y))*exp(-abs(vGate.x)*.32)*exp(-max(0.,abs(vGate.z)-.4)*.55);
    totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.40,.09)*(spill*2.6+sill*1.7)*beat;`);
 };
 m.customProgramCacheKey=()=>'pootal-gate-stone';
 return m;
}

// The same spiral, colour ramp and slow churn as the film, read from one small noise texture.
function vortexMaterial(kit,uni){
 return new T.ShaderMaterial({name:'pootal-gate-vortex',side:T.DoubleSide,fog:false,
  uniforms:{flow:{value:kit.flow},time:uni.time,beat:uni.beat},
  vertexShader:'varying vec2 at;void main(){at=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`
   varying vec2 at;uniform sampler2D flow;uniform float time,beat;
   vec3 ramp(float v){
    vec3 c=mix(vec3(.010,.004,.001),vec3(.16,.055,.008),smoothstep(.10,.38,v));
    c=mix(c,vec3(.85,.34,.05),smoothstep(.38,.62,v));c=mix(c,vec3(1.,.70,.22),smoothstep(.62,.84,v));
    return mix(c,vec3(1.,.93,.62),smoothstep(.84,1.,v));}
   void main(){
    float r=length(at),rn=r/${GATE.opening.toFixed(1)};
    // Counterclockwise from either side, as in the trailer's second version.
    float a=atan(at.y,gl_FrontFacing?at.x:-at.x)+log(rn+.05)*1.5-time*.32;
    vec2 p=vec2(cos(a),sin(a))*(rn+.15)/1.2*.5+.5;
    vec4 n=textureGrad(flow,p,dFdx(at)*.12,dFdy(at)*.12);
    float ridge=mix(n.g,n.b,.5+.5*sin(time*.45+rn*3.));
    float body=smoothstep(.16,.86,n.r)*.92+ridge*.42;
    float v=body*.55+pow(min(rn,1.),5.)*.55+(1.-smoothstep(0.,2.2,r))*.32;
    gl_FragColor=vec4(ramp(clamp(v,0.,1.))*vec3(.92,.70,.52)*beat,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`});
}

// A fire that always faces the camera but stays upright.
function flameMaterial(uni,seed){
 return new T.ShaderMaterial({name:'pootal-gate-flame',transparent:true,depthWrite:false,uniforms:{time:uni.time,seed:{value:seed}},
  vertexShader:`varying vec2 at;void main(){at=uv;vec4 c=modelMatrix*vec4(0.,0.,0.,1.);float s=length(modelMatrix[0].xyz);
   vec3 side=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));c.xyz+=side*position.x*s+vec3(0.,position.y*s,0.);gl_Position=projectionMatrix*viewMatrix*c;}`,
  fragmentShader:`varying vec2 at;uniform float time,seed;
   void main(){
    float h=at.y,x=at.x-.5,t=time+seed*17.;
    x+=(sin(h*7.-t*5.)*.055+sin(h*15.-t*8.3)*.028)*h;
    float tongue=.5+.5*sin(at.x*19.+sin(t*3.1)*2.+t*2.);
    float w=.36*pow(max(0.,1.-h/(.80+.17*tongue)),.75)*smoothstep(-.10,.16,h);
    float d=abs(x)/max(w,.004),a=(1.-smoothstep(.55,1.,d))*step(.001,w);
    float heat=clamp((1.-d)*1.15*(1.-h*.75),0.,1.);
    vec3 c=mix(vec3(.75,.10,.008),vec3(1.,.36,.035),smoothstep(0.,.45,heat));c=mix(c,vec3(1.,.74,.25),smoothstep(.45,.95,heat));
    gl_FragColor=vec4(c*1.25,a*.93);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`});
}

export function buildPootalGate(kit,zone='hearth'){
 const group=new T.Group(),body=new T.Group();group.name='Pootal | teaser gate';body.scale.setScalar(GATE.scale);group.add(body);
 const uni={ignite:{value:0},beat:{value:1},time:{value:0}};
 const stone=new T.Mesh(kit.geometry,stoneMaterial(kit,uni,TINT[zone]||TINT.hearth));stone.name='Pootal gate stone';stone.receiveShadow=true;stone.userData.modelAsset='pootalGate';
 const vortex=new T.Mesh(kit.disc,vortexMaterial(kit,uni));vortex.name='Pootal gate opening';vortex.position.set(0,GATE.centre,-.19);vortex.userData.modelAsset='pootalGate';
 body.add(stone,vortex);
 const light=new T.PointLight(0xff9440,6,18,1.7);light.position.set(0,2.2,3.1);group.add(light);
 const flames=[-1,1].map(side=>{
  const f=new T.Mesh(kit.flame,flameMaterial(uni,side*.37+.5));f.position.set(side*5.6,2.25,3.1);f.name='Pootal gate flame';f.renderOrder=5;f.userData.modelAsset='pootalGate';body.add(f);return f;});
 let last=null;
 group.userData.isPootal=true;group.userData.gate={
  uniforms:uni,
  // near: how far the player is from the gate, in metres.
  update(time,near=0){
   const calm=still(),dt=last===null?0:Math.max(0,Math.min(.1,time-last));last=time;
   const goal=near<GATE.wake?1:0,speed=goal?.55:.35;
   uni.ignite.value=calm?goal:uni.ignite.value+Math.max(-speed*dt,Math.min(speed*dt,goal-uni.ignite.value));
   uni.time.value=calm?0:time;uni.beat.value=calm?1:1+Math.sin(time*1.6)*.07;
   light.intensity=6*uni.beat.value;
  },
  dispose(){stone.material.dispose();vortex.material.dispose();flames.forEach(f=>f.material.dispose());}
 };
 return group;
}
