import {fieldFlags} from './field-art-flags.js';
import * as T from 'three';
export const fieldAtmosphereEnabled=()=>fieldFlags().get('fieldAtmosphere')==='1';
const reduce=()=>globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches??false;
const rnd=(i,j=0)=>{const n=Math.sin(i*91.231+j*21.781)*42398.158;return n-Math.floor(n);};
function cloudField(parent,items,kind){
 const geo=new T.InstancedBufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
 geo.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));geo.setIndex([0,1,2,0,2,3]);
 const sites=[],shapes=[];
 items.forEach(p=>{sites.push(p[0],p[1],p[2]);shapes.push(p[3],p[4],p[5]);});
 geo.setAttribute('site',new T.InstancedBufferAttribute(new Float32Array(sites),3));geo.setAttribute('shape',new T.InstancedBufferAttribute(new Float32Array(shapes),3));geo.instanceCount=items.length;
 const material=new T.ShaderMaterial({
  uniforms:{time:{value:0},mist:{value:kind==='mist'?1:0},tone:{value:new T.Color(kind==='mist'?0x90c0b0:0xd9ac73)}},transparent:true,depthWrite:false,depthTest:true,
  vertexShader:`
  attribute vec3 site,shape;uniform float time,mist;varying vec2 vUv;varying float vSeed,vFade;
  void main(){
   vUv=uv;vSeed=shape.z;
   float t=time*(mist>.5?.12:.29)+shape.z*6.283;
   vec3 p=site+vec3(sin(t)*mix(.36,.62,mist),sin(t*.57+vSeed)*mix(.30,.055,mist),cos(t*.87)*mix(.27,.49,mist));
   vec4 mv=modelViewMatrix*vec4(p,1.);
   float d=-mv.z;vFade=smoothstep(2.0,5.5,d)*(1.-smoothstep(21.,48.,d));
   mv.xy+=position.xy*shape.xy;gl_Position=projectionMatrix*mv;
  }`,
  fragmentShader:`
  uniform vec3 tone;uniform float time,mist;varying vec2 vUv;varying float vSeed,vFade;
  void main(){
   vec2 q=vUv*2.-1.;float r=dot(q,q);
   float fade=1.-smoothstep(.12,1.,r);
   float ripple=.48+.23*sin(q.x*9.+q.y*5.+vSeed*19.+time*.08)+.18*sin(q.x*17.-q.y*8.+vSeed*9.-time*.05);
   float alpha=mist>.5?fade*ripple*.30:pow(fade,2.5)*(.20+.12*sin(time*.7+vSeed*13.));
   gl_FragColor=vec4(tone,alpha*vFade);
   #include <colorspace_fragment>
  }`
 });
 const mesh=new T.Mesh(geo,material);mesh.name=kind==='mist'?'Paper atmosphere | low channel mist':'Paper atmosphere | dusty air';mesh.frustumCulled=false;mesh.renderOrder=kind==='mist'?5:6;parent.add(mesh);
 return {mesh,update(t){material.uniforms.time.value=reduce()?0:t;}};
}
export function mountFieldAtmosphere(parent,kind){
 if(!fieldAtmosphereEnabled())return null;
 let items=[],lights=[];
 if(kind==='sluice'){
  // Mostly water or remote shores; no fog banks blocking the handwheels or crossings.
  const anchors=[[-23,-3],[-18,-12],[-10,-10],[-5,-7],[.2,-9],[2,-4],[10,-13],[21,-4],[23,6],[-22,8],[-10,16],[-1,16],[9,17],[19,14],[-4,-3],[3,5],[-12,-4],[-7,-2],[6,-6],[20,3]];
  items=anchors.map(([x,z],i)=>[x,-.02+rnd(i,4)*.26,z,1.6+rnd(i,1)*1.6,.20+rnd(i,2)*.25,rnd(i,3)]);
  lights=[[-8.02,1.7,.20,3.9],[-4.86,1.7,4.87,3.1],[5.0,1.7,1.18,3.2],[6.26,1.65,9.14,2.7]];
 }else{
  for(let i=0;i<54;i++){
    const x=-19+rnd(i,1)*37,z=-16+rnd(i,2)*29,y=.5+rnd(i,3)*3.3;
    items.push([x,y,z,.025+rnd(i,4)*.036,.025+rnd(i,4)*.036,rnd(i,5)]);
  }
  // Small fill pools on the front of the two working instruments and at the lamp posts.
  lights=[[-4,2.4,-.66,7.5],[5,3.8,-13.7,9],[-12.9,1.35,2.9,2.2],[7.6,2.9,-14.5,2.5]];
 }
 for(const [x,y,z,strength] of lights){
  const l=new T.PointLight(kind==='sluice'?0xffbb77:0xffce93,strength,kind==='sluice'?4.2:4.4,2);
  l.name='Field | local warm pool';l.position.set(x,y,z);l.castShadow=false;parent.add(l);
 }
 const field=cloudField(parent,items,kind==='sluice'?'mist':'dust');parent.userData.fieldAtmosphere={kind,count:items.length,lights:lights.length,reduced:reduce(),time:0};
 return {update(t){field.update(t);parent.userData.fieldAtmosphere.reduced=reduce();parent.userData.fieldAtmosphere.time=field.mesh.material.uniforms.time.value;}};
}
export function dressBrazierFlame(original){
 if(!fieldAtmosphereEnabled())return;
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,depthTest:true,blending:T.NormalBlending,
  uniforms:{time:{value:0},seed:{value:rnd(original.id,3)}},
  vertexShader:`
   varying vec2 vUv;void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.);
    float sx=length(modelMatrix[0].xyz),sy=sx;
    mv.xy+=position.xy*vec2(sx,sy);gl_Position=projectionMatrix*mv;}
  `,
  fragmentShader:`
   uniform float time,seed;varying vec2 vUv;
   void main(){
    float h=vUv.y,xx=vUv.x-.5;
    float bend=(.045*sin(h*8.+time*4.+seed*9.)+.045*sin(h*14.-time*3.))*h*h;
    float breadth=.40*pow(max(0.,1.-h),.70)*smoothstep(0.,.12,h);
    float edge=(1.-smoothstep(.62,1.0,abs(xx-bend)/max(.006,breadth)));
    float taper=1.-smoothstep(.73,.99,h);
    float a=edge*taper*smoothstep(.0,.045,h);
    float core=1.-smoothstep(.0,.45,abs(xx-bend)/max(.006,breadth));
    vec3 c=mix(vec3(1.,.19,.025),vec3(1.,.80,.29),core*(1.-.52*h));
    c=mix(c,vec3(.93,.98,.66),core*(1.-h)*.48);
    gl_FragColor=vec4(c,a*.91);
    #include <colorspace_fragment>
   }`
 });
 const flame=new T.Mesh(new T.PlaneGeometry(.99,1.08),material);flame.position.y=0;flame.name='Brazier | soft flickering flame';flame.renderOrder=5;flame.frustumCulled=false;
 flame.onBeforeRender=()=>{material.uniforms.time.value=reduce()?0:performance.now()*.001;};
 original.material.visible=false;original.add(flame);
}
