import {fieldFlags} from './field-art-flags.js';
import * as T from 'three';
import {GROUND,WATER,AREA} from './realm-gen.js';

const TAU=Math.PI*2, W=2;
const h=(x,z,seed)=>((Math.imul(x+17,73856093)^Math.imul(z+29,19349663)^seed)>>>0)/4294967296;
export function planFjartsBankFog(r){
  const at=(x,z)=>z*r.cols+x,eligible=[];
  const marks=[r.pootal,r.spawn,r.gate,r.seep,...(r.caches||[]),...r.props.filter(p=>p.k==='runestone')].filter(Boolean);
  for(let z=3;z<r.rows-3;z++)for(let x=3;x<r.cols-3;x++){
    const k=at(x,z),type=r.type[k],d=r.trailDist[k],zone=r.area[k];
    if((type!==WATER&&type!==GROUND)||d<2.8||d>9||zone===AREA.arena||zone===AREA.landing)continue;
    if(marks.some(p=>Math.hypot(p.x-x,p.y-z)<4.75))continue;
    if((r.hazards||[]).some(p=>Math.hypot(p.x-x,p.y-z)<(p.r||.7)+1.75))continue;
    const shore=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1]].some(([dx,dz])=>r.type[at(x+dx,z+dz)]===(type===WATER?GROUND:WATER));
    if(!shore)continue;
    const q=h(x,z,r.seed);
    eligible.push({x,z,d,score:Math.abs(d-3.8)*.45+(type===WATER?0:.20)+q*.45,q});
  }
  const picked=[];
  for(let band=0;band<6;band++){
    const local=eligible.filter(p=>Math.floor(p.z/r.rows*6)===band).sort((a,b)=>a.score-b.score);
    let n=0;
    for(const p of local){
      if(n>=3)break;
      if(picked.some(q=>Math.hypot(p.x-q.x,p.z-q.z)<4.3))continue;
      picked.push(p);n++;
    }
  }
  return picked;
}

const vert=`
  uniform float uTime;
  uniform float uMotion;
  attribute vec3 aOrigin;
  attribute vec3 aForm;
  attribute vec3 aFlow;
  varying vec2 vLocal;
  varying vec3 vCloud;
  varying float vFade;
  void main(){
    float p=aFlow.x;
    vec3 local=aOrigin;
    local.x+=uMotion*sin(uTime*aFlow.y+p)*aFlow.z;
    local.z+=uMotion*cos(uTime*aFlow.y*.74+p)*aFlow.z*.56;
    local.y+=uMotion*sin(uTime*.27+p)*.095;
    vec4 center=(modelViewMatrix*vec4(local,1.0));
    float dst=length(center.xyz);
    vFade=smoothstep(2.8,7.6,dst)*(1.0-smoothstep(36.0,70.0,dst))*aForm.z;
    float breadth=aForm.x*(.96+uMotion*.04*sin(uTime*.23+p));
    center.x+=position.x*breadth;
    center.y+=position.y*aForm.y;
    gl_Position=projectionMatrix*center;
    vLocal=position.xy*2.0;
    vCloud=vec3(p,local.x,local.z);
  }`;
const frag=`
  uniform float uTime;
  uniform float uMotion;
  uniform vec3 uColor;
  varying vec2 vLocal;
  varying vec3 vCloud;
  varying float vFade;
  float hash(vec2 p){return fract(sin(dot(p,vec2(27.127,71.853)))*43758.5453);}
  float noise(vec2 p){
    vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
  }
  void main(){
    float t=uTime*uMotion;
    vec2 uv=vLocal;
    // This mask reaches zero before every edge, even under coarse retro sampling.
    float pad=(1.0-smoothstep(.72,.99,abs(uv.x)))*(1.0-smoothstep(.65,.99,abs(uv.y)));
    vec2 nPos=uv*vec2(2.7,1.5)+vCloud.yz*.16+vec2(-t*.105,t*.035);
    float n=noise(nPos)*.72+noise(nPos*2.03+2.5)*.28;
    float bend=.18*sin(uv.x*2.8+vCloud.x+t*.13)+.14*(n-.5);
    float shape=max(0.,1.-length(vec2(uv.x*.98,(uv.y-bend)*1.12)));
    float alpha=vFade*pad*pow(shape,1.52)*smoothstep(.14,.68,n);
    if(alpha<.003)discard;
    gl_FragColor=vec4(uColor*(.93+n*.12),alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
export function mountFjartsBankFog(world){
  const flags=fieldFlags();
  if(world.zone?.id!=='fords'||!world.realm||world.editorMode||world.levelPreview||flags.get('paperFjartsFog')!=='bank')return null;
  const r=world.realm,banks=planFjartsBankFog(r);
  if(!banks.length)return null;
  const old=new Map((world.mistFX||[]).map(m=>[m.sp,m.sp.visible]));
  const origin=[],form=[],flow=[];
  for(let i=0;i<banks.length;i++){
    const p=banks[i],point=world.worldPos(p.x,p.z),angle=(.14+p.q)*TAU;
    for(let k=0;k<2;k++){
      const side=k===0?1:-1;
      origin.push(point.x+side*.49,Math.max(-.42,point.y)+.47+k*.32,point.z- .18*k);
      const wide=Math.min(8.8+p.q*3.3,(p.d-1.35)*W*1.62);
      form.push(wide*(k ? .79 : 1),k?1.12:.82,(.21+p.q*.055)*(k ? .65 : 1));
      flow.push(angle+k*1.32,.19+p.q*.15,(1.12+p.q*.37)*(k ? .71 : 1));
    }
  }
  const plane=new T.PlaneGeometry(1,1);
  const geo=new T.InstancedBufferGeometry();
  geo.index=plane.index.clone();geo.setAttribute('position',plane.attributes.position.clone());plane.dispose();
  geo.setAttribute('aOrigin',new T.InstancedBufferAttribute(Float32Array.from(origin),3));
  geo.setAttribute('aForm',new T.InstancedBufferAttribute(Float32Array.from(form),3));
  geo.setAttribute('aFlow',new T.InstancedBufferAttribute(Float32Array.from(flow),3));
  geo.instanceCount=banks.length*2;
  const media=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const mat=new T.ShaderMaterial({uniforms:{uTime:{value:0},uMotion:{value:media?.matches?0:1},uColor:{value:new T.Color(0x869e91)}},
    vertexShader:vert,fragmentShader:frag,transparent:true,depthTest:true,depthWrite:false,side:T.FrontSide});
  const mesh=new T.Mesh(geo,mat);
  mesh.name='fjarts-bank-mist';mesh.frustumCulled=false;mesh.renderOrder=2;
  mesh.userData={banks:banks.length,wisps:geo.instanceCount};
  let disposed=false;
  const setEnabled=on=>{if(disposed)return;mesh.visible=!!on;for(const [sp,v] of old)sp.visible=on?false:v;};
  const update=t=>{
    mat.uniforms.uTime.value=Number.isFinite(t)?t:0;
    mat.uniforms.uMotion.value=media?.matches?0:1;
  };
  const dispose=()=>{if(disposed)return;setEnabled(false);disposed=true;mesh.removeFromParent();geo.dispose();mat.dispose();};
  world.zoneGroup.add(mesh);setEnabled(true);return {mesh,banks,setEnabled,update,dispose};
}
