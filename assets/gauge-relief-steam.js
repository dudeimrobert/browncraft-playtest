// Steam at the Siltworks relief wheel (J-033). Trapped steam spits with each shake, bursts when the
// wheel opens, then thins to a wisp. It reads the same relief timer as the dials and changes no rules.
import * as T from 'three';
const fract=x=>x-Math.floor(x),rnd=(i,j)=>fract(Math.sin((i+1)*91.37+j*47.13)*43758.5453);
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
// Two joints beside the wheel and the cap on the pump. All of them blow away from the dial face.
export const STEAM_JETS=[{at:[-5.02,1.02,-1.95],aim:[-.62,1,.34]},{at:[-2.96,1.02,-1.95],aim:[.62,1,.34]},{at:[-6.75,1.95,-2.45],aim:[-.34,1,.10]}];
export const STEAM_BURST=5.5;
// How hard each part is blowing. age is seconds since the wheel opened, Infinity on a restored save.
export function reliefSteam(time,wheel,age,still=false){
 if(still)return {spit:0,burst:0,wisp:0};
 if(!wheel)return {spit:Math.pow(Math.max(0,Math.sin(time*2)),3),burst:0,wisp:0};
 const a=Number.isFinite(age)?Math.max(0,age):1e3;
 return {spit:0,burst:a<STEAM_BURST?clamp(a/.12)*Math.pow(1-a/STEAM_BURST,.8):0,wisp:clamp((a-2)/2)};
}
export function mountReliefSteam(parent,count=(globalThis.innerWidth||1280)<760?44:78){
 const geo=new T.InstancedBufferGeometry(),jet=[],aim=[],seed=[];
 geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));geo.setIndex([0,1,2,0,2,3]);
 for(let i=0;i<count;i++){const j=STEAM_JETS[i%7===6?2:i%2];jet.push(...j.at);aim.push(...j.aim);seed.push(rnd(i,1),rnd(i,2),rnd(i,3),rnd(i,4));}
 geo.setAttribute('jet',new T.InstancedBufferAttribute(new Float32Array(jet),3));geo.setAttribute('aim',new T.InstancedBufferAttribute(new Float32Array(aim),3));geo.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(seed),4));geo.instanceCount=count;
 const uniforms={time:{value:0},age:{value:1e3},spit:{value:0},wisp:{value:0},open:{value:0},low:{value:new T.Color(0xf3d9b4)},high:{value:new T.Color(0xe6dccb)}};
 const mat=new T.ShaderMaterial({name:'gauge-relief-steam',transparent:true,depthWrite:false,uniforms,
  vertexShader:`attribute vec3 jet,aim;attribute vec4 seed;uniform float time,age,spit,wisp,open;varying vec2 at;varying float dense,rise,roll;
   void main(){
    at=position.xy;roll=seed.w*40.;
    float life=mix(1.5,3.1,seed.y),a,force,size;
    if(open<.5){                                   // spits with the shake
     float t=fract(time/3.14159265+.25+seed.x*.10);a=t*1.15;life=.9;force=1.25;size=.55;dense=step(seed.z,.42)*spit*.55;
    }else{
     float born=seed.x*seed.x*4.2;a=age-born;force=mix(5.6,1.7,smoothstep(0.,4.2,born));size=1.;dense=step(0.,a)*mix(.62,.30,smoothstep(0.,4.2,born));
     if(a>life&&seed.z<.16){float t=fract(time*.16+seed.x);a=t*4.4;life=4.4;force=.75;size=.62;dense=.17*wisp;}
    }
    float k=clamp(a/life,0.,1.);dense*=smoothstep(0.,.06,k)*(1.-smoothstep(.30,1.,k));
    vec3 dir=normalize(aim+vec3(seed.y-.5,0.,seed.w-.5)*.42);
    vec3 p=jet+dir*force*(1.-exp(-1.9*max(a,0.)))/1.9+vec3(.16,.34,-.05)*a*a*.42;
    p.x+=sin(a*2.1+seed.w*9.)*.10*a;rise=clamp((p.y-1.)/3.2,0.,1.);
    float s=(.10+.52*pow(k,.62))*size*(.75+seed.z*.6);
    float r=seed.w*6.283+a*(seed.y-.5)*1.1;vec2 q=mat2(cos(r),sin(r),-sin(r),cos(r))*position.xy*s*step(.002,dense);
    vec4 v=modelViewMatrix*vec4(p,1.);v.xy+=q;gl_Position=projectionMatrix*v;
   }`,
  fragmentShader:`uniform vec3 low,high;varying vec2 at;varying float dense,rise,roll;
   float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
   void main(){
    float d=length(at),c=n(at*2.1+roll)*.62+n(at*4.7-roll)*.38;
    float a=smoothstep(1.,.12,d+(.52-c)*.85)*dense;if(a<.004)discard;
    gl_FragColor=vec4(mix(low,high,rise)*(.78+.40*c+.14*at.y),a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`});
 const mesh=new T.Mesh(geo,mat);mesh.name='Relief wheel | steam';mesh.frustumCulled=false;mesh.renderOrder=6;parent.add(mesh);
 return {mesh,uniforms,update(time,wheel,age,slow=false){
  const still=slow||!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches,s=reliefSteam(time,wheel,age,still);
  mesh.visible=!still;uniforms.time.value=time;uniforms.open.value=wheel?1:0;uniforms.age.value=Number.isFinite(age)?Math.max(0,age):1e3;uniforms.spit.value=s.spit;uniforms.wisp.value=s.wisp;
 },dispose(){mesh.removeFromParent();geo.dispose();mat.dispose();}};
}
