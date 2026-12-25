// The rebuilt Brownwell and the Keeper's footing stone (J-030), approved by Rob on 2026-12-24.
// Built by tools/blender/brownwell/. Add ?brownwell=0 to the address to see the older fountain.
import * as T from 'three';

const MODEL='assets/models/brownwell.glb?v=1';
export const WELL={water:.42,drained:.07,radius:1.5,cut:1.80,wake:9};
// One cut for each Guardian realm. The fourth space, on the south side, is left plain on purpose.
export const CUTS=Object.freeze({fords:Math.PI,steppe:0,ember:-Math.PI/2});
export const KEEPER_STONE=Object.freeze({x:-3.2,z:2.55,turn:.16});
export const brownwellEnabled=()=>!['0','off','false'].includes(new URLSearchParams(globalThis.location?.search||'').get('brownwell'));
const still=()=>!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

// Resolves to the shared kit, or null when anything goes wrong. The older fountain then stands in.
export async function loadBrownwell(loader){
 if(!brownwellEnabled())return null;
 try{
  const {scene}=await loader.loadAsync(MODEL),kit={scene};
  scene.traverse(o=>{if(o.isMesh)kit[/Keeper/.test(o.name)?'keeper':'well']=o;});
  if(!kit.well||!kit.keeper)throw new Error('Brownwell parts are missing');
  for(const t of [kit.well.material.map,kit.well.material.normalMap])if(t)t.anisotropy=4;
  kit.well.material.envMapIntensity=.55;
  return kit;
 }catch(error){console.warn('Brownwell art unavailable, using the older fountain.',error);return null;}
}
function part(source,name){const o=new T.Mesh(source.geometry,source.material);o.name=name;o.receiveShadow=true;o.castShadow=true;o.userData.modelAsset='brownwell';return o;}

// Story code owns the water's colour, glow and opacity. This only adds slow rings and a dark edge.
function waterMaterial(uni){
 const m=new T.MeshPhysicalMaterial({color:0x557f83,emissive:0x244a50,emissiveIntensity:.58,transparent:true,opacity:.6,roughness:.14,clearcoat:.55,depthWrite:false});
 m.onBeforeCompile=s=>{
  s.uniforms.wellTime=uni.time;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vWell;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWell=position.xy;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vWell;uniform float wellTime;')
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    float wr=length(vWell);vec2 wd=vWell/max(wr,.001);
    float wave=cos(wr*17.-wellTime*2.1)*.055*smoothstep(.05,.5,wr)+sin(vWell.x*7.+wellTime*.9)*cos(vWell.y*6.-wellTime*.7)*.05;
    normal=normalize(normal+(viewMatrix*vec4(wd.x*wave,0.,-wd.y*wave,0.)).xyz);`)
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    float er=length(vWell);float glint=smoothstep(.72,1.,sin(er*17.-wellTime*2.1)*.5+.5)*(1.-smoothstep(.9,1.45,er));
    totalEmissiveRadiance*=.72+glint*.5;totalEmissiveRadiance*=1.-.45*smoothstep(1.2,1.5,er);`);
 };
 m.customProgramCacheKey=()=>'brownwell-water';return m;
}
function shardGeometry(){
 const g=new T.OctahedronGeometry(1,0);g.scale(.205,.055,.066);return g;
}

export function buildBrownwell(kit){
 const group=new T.Group(),uni={time:{value:0}};group.add(part(kit.well,'Brownwell stone and iron'));
 const water=new T.Mesh(new T.CircleGeometry(WELL.radius,40),waterMaterial(uni));water.name='Brownwell water';water.rotation.x=-Math.PI/2;water.position.y=WELL.water;group.add(water);
 const glow=new T.PointLight(0x73c8d2,1.55,9);glow.position.y=1.35;group.add(glow);
 const cuts={};
 for(const [realm,a] of Object.entries(CUTS)){
  const m=new T.MeshStandardMaterial({color:0x7a3f14,emissive:0xffa238,emissiveIntensity:0,roughness:.35,transparent:true,opacity:0});
  const shard=new T.Mesh(shardGeometry(),m);shard.name='Brownwell cut | '+realm;shard.position.set(Math.cos(a)*WELL.cut,.600,Math.sin(a)*WELL.cut);shard.rotation.y=-a;shard.visible=false;group.add(shard);
  const halo=new T.Mesh(new T.PlaneGeometry(1.5,1.15),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{level:{value:0}},
   vertexShader:'varying vec2 at;void main(){at=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 at;uniform float level;void main(){float d=1.-smoothstep(.0,1.,length(at));vec2 q=abs(at*vec2(.75,.575));float slot=(1.-smoothstep(.185,.225,q.x))*(1.-smoothstep(.055,.082,q.y));gl_FragColor=vec4((vec3(1.,.36,.07)*d*d*.85+vec3(1.,.52,.14)*slot*1.1)*level,1.);}'}));
  halo.rotation.x=-Math.PI/2;halo.position.y=.048;halo.renderOrder=3;shard.add(halo);cuts[realm]={shard,halo,level:0};
 }
 let last=null;
 Object.assign(group.userData,{waterGlow:water,glow,hubSolids:[{x:0,z:0,r:2.62}],
  forkSpot:{x:1.66,y:.655,z:.72,turn:.95},
  brownwell:{cuts,
   // held is the save's Fragment list. Each cut wakes as the player comes near, like the gate's runes.
   update(time,held={},near=0){
    const calm=still(),dt=last===null?0:Math.max(0,Math.min(.1,time-last));last=time;uni.time.value=calm?0:time;
    for(const [realm,c] of Object.entries(cuts)){
     const goal=held?.[realm]?(near<WELL.wake?1:.35):0;
     c.level=calm?goal:c.level+Math.max(-dt*.6,Math.min(dt*.6,goal-c.level));
     const v=c.level*(calm?1:1+Math.sin(time*1.6+CUTS[realm])*.08);
     c.shard.visible=c.level>.002;c.shard.material.opacity=Math.min(1,c.level*3);c.shard.material.emissiveIntensity=v*2.6;c.halo.material.uniforms.level.value=v;
    }
   },
   // level 1 is full, 0 is drained below the grate.
   fill(level,spike=0){water.position.y=WELL.drained+(WELL.water-WELL.drained)*level+spike*.10;water.material.opacity=.52*Math.max(level,spike)+(level<.02?0:.04);water.visible=level>.01||spike>.01;}
  }});
 return group;
}
export function buildKeeperStone(kit,gate,groundAt){
 const o=part(kit.keeper,'Footing stone');o.position.set(gate.x+KEEPER_STONE.x,0,gate.z+KEEPER_STONE.z);o.position.y=groundAt(o.position)+.05;o.rotation.set(-.045,KEEPER_STONE.turn,.035);return o;
}
