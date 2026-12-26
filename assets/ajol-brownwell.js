// The rebuilt Brownwell and the Keeper's footing stone (J-030), approved by Rob on 2026-12-24.
// Widened to 9 m with a real shaft on 2026-12-25, at Rob's request.
// Built by tools/blender/brownwell/. Add ?brownwell=0 to the address to see the older fountain.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const MODEL='assets/models/brownwell.glb?v=3';
// solid is where the raised rim stops the player. The apron outside it is walkable.
export const WELL={water:-1.95,drained:-2.75,surge:2.1,radius:2.69,lid:.32,cut:2.99,solid:3.36,apron:4.4,step:.10,reach:5.4,standOff:4.1,wake:11};
// One cut for each Guardian realm. The fourth space, on the south side, is left plain on purpose.
export const CUTS=Object.freeze({fords:Math.PI,steppe:0,ember:-Math.PI/2});
export const KEEPER_STONE=Object.freeze({x:-3.2,z:2.55,turn:.16,sink:.12});
export const brownwellEnabled=()=>!['0','off','false'].includes(new URLSearchParams(globalThis.location?.search||'').get('brownwell'));
const still=()=>!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

// Resolves to the shared kit, or null when anything goes wrong. The older fountain then stands in.
export async function loadBrownwell(loader){
 if(!brownwellEnabled())return null;
 try{
  const {scene}=await loader.loadAsync(MODEL),kit={scene};
  scene.traverse(o=>{if(o.isMesh)kit[/Keeper/.test(o.name)?'keeper':/shaft/.test(o.name)?'shaft':'well']=o;});
  if(!kit.well||!kit.shaft||!kit.keeper)throw new Error('Brownwell parts are missing');
  for(const t of [kit.well.material.map,kit.well.material.normalMap])if(t)t.anisotropy=4;
  kit.well.material.envMapIntensity=.55;
  return kit;
 }catch(error){console.warn('Brownwell art unavailable, using the older fountain.',error);return null;}
}
function part(source,name){const o=new T.Mesh(source.geometry,source.material);o.name=name;o.receiveShadow=true;o.castShadow=true;o.userData.modelAsset='brownwell';return o;}

// Story code owns the water's colour, glow and opacity. This only adds slow rings and a dark edge.
function waterMaterial(uni){
 const m=new T.MeshPhysicalMaterial({color:0x557f83,emissive:0x244a50,emissiveIntensity:.58,opacity:.6,roughness:.14,clearcoat:.55,depthWrite:false,
  // Blended, but drawn with the solid objects, so it can go in before the lid closes the opening.
  transparent:false,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor});
 m.onBeforeCompile=s=>{
  s.uniforms.wellTime=uni.time;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vWell;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWell=position.xy;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vWell;uniform float wellTime;')
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    float wr=length(vWell);vec2 wd=vWell/max(wr,.001);
    float wave=cos(wr*9.-wellTime*1.7)*.055*smoothstep(.05,.5,wr)+sin(vWell.x*7.+wellTime*.9)*cos(vWell.y*6.-wellTime*.7)*.05;
    normal=normalize(normal+(viewMatrix*vec4(wd.x*wave,0.,-wd.y*wave,0.)).xyz);`)
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    float er=length(vWell);float glint=smoothstep(.72,1.,sin(er*9.-wellTime*1.7)*.5+.5)*(1.-smoothstep(1.4,2.5,er));
    totalEmissiveRadiance*=.72+glint*.5;totalEmissiveRadiance*=1.-.45*smoothstep(2.0,2.7,er);`);
 };
 m.customProgramCacheKey=()=>'brownwell-water';return m;
}
function shardGeometry(){
 const g=new T.OctahedronGeometry(1,0);g.scale(.232,.06,.08);return g;
}

export function buildBrownwell(kit){
 const group=new T.Group(),uni={time:{value:0}};group.add(part(kit.well,'Brownwell rim'));
 // The ground, the water table and the base of the map all lie under the well. Rather than cut a hole in each,
 // the shaft is drawn first, then an unseen lid closes the opening in depth only, so nothing below can cover it.
 const shaft=part(kit.shaft,'Brownwell shaft');shaft.castShadow=false;shaft.renderOrder=-12;group.add(shaft);
 const lid=new T.Mesh(new T.CircleGeometry(WELL.radius,48),new T.MeshBasicMaterial({colorWrite:false}));lid.name='Brownwell opening';lid.rotation.x=-Math.PI/2;lid.position.y=WELL.lid;lid.renderOrder=-9;group.add(lid);
 const water=new T.Mesh(new T.CircleGeometry(WELL.radius,48),waterMaterial(uni));water.name='Brownwell water';water.rotation.x=-Math.PI/2;water.position.y=WELL.water;water.renderOrder=-10;group.add(water);
 const glow=new T.PointLight(0x73c8d2,1.55,10);glow.position.y=-.35;group.add(glow);
 const cuts={};
 for(const [realm,a] of Object.entries(CUTS)){
  const m=new T.MeshStandardMaterial({color:0x7a3f14,emissive:0xffa238,emissiveIntensity:0,roughness:.35,transparent:true,opacity:0});
  const shard=new T.Mesh(shardGeometry(),m);shard.name='Brownwell cut | '+realm;shard.position.set(Math.cos(a)*WELL.cut,.600,Math.sin(a)*WELL.cut);shard.rotation.y=-a;shard.visible=false;group.add(shard);
  const halo=new T.Mesh(new T.PlaneGeometry(1.5,1.15),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{level:{value:0}},
   vertexShader:'varying vec2 at;void main(){at=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 at;uniform float level;void main(){float d=1.-smoothstep(.0,1.,length(at));vec2 q=abs(at*vec2(.75,.575));float slot=(1.-smoothstep(.215,.255,q.x))*(1.-smoothstep(.07,.098,q.y));gl_FragColor=vec4((vec3(1.,.36,.07)*d*d*.85+vec3(1.,.52,.14)*slot*1.1)*level,1.);}'}));
  halo.rotation.x=-Math.PI/2;halo.position.y=.048;halo.renderOrder=3;shard.add(halo);cuts[realm]={shard,halo,level:0};
 }
 let last=null;
 Object.assign(group.userData,{waterGlow:water,glow,hubSolids:[{x:0,z:0,r:WELL.solid}],standOff:WELL.standOff,reach:WELL.reach,
  forkSpot:{x:2.66,y:.655,z:1.42,turn:.95},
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
   // level 1 is full, 0 is drained below the grate. A surge climbs the shaft but stays under the rim.
   fill(level,spike=0){water.position.y=WELL.drained+(WELL.water-WELL.drained)*level+spike*WELL.surge;water.material.opacity=.62*Math.max(level,spike);water.visible=level>.01||spike>.01;}
  }});
 return group;
}
// Low mats of moss and a few blades, gathered where the stone meets the dirt. One mesh, vertex colours.
function keeperMoss(){
 let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
 const parts=[],shade=[0x56652a,0x6b7a34,0x43522a,0x7f8a3e].map(c=>new T.Color(c));
 const add=(g,c,lift)=>{const n=g.attributes.position.count,k=new Float32Array(n*3),q=new T.Color();for(let i=0;i<n;i++){q.copy(c).multiplyScalar(.72+lift*g.attributes.position.getY(i)+rnd()*.16);q.toArray(k,i*3);}g.setAttribute('color',new T.BufferAttribute(k,3));g.deleteAttribute('uv');parts.push(g);};
 const mat=(x,z,w,h,d)=>{const g=new T.IcosahedronGeometry(1,2),p=g.attributes.position,v=new T.Vector3();
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const n=1+.16*Math.sin(v.x*5+x*9)*Math.cos(v.z*6+z*7)+.09*Math.sin(v.y*9+v.x*8);p.setXYZ(i,v.x*w*n,v.y*h*n,v.z*d*n);}
  g.computeVertexNormals();g.rotateY(rnd()*.6-.3);g.translate(x,.0,z);add(g,shade[Math.floor(rnd()*4)],2.2);};
 // Front edge stays low so the whole mark can be read. The sides and corners climb a little.
 for(const [x,z,w,h,d] of [[-.40,.27,.19,.085,.10],[-.17,.30,.17,.045,.085],[.06,.29,.15,.04,.075],[.27,.30,.17,.05,.09],[.45,.25,.17,.11,.11],[-.52,.10,.11,.15,.17],[-.51,-.12,.10,.12,.15],[.52,.04,.10,.17,.17],[.50,-.17,.10,.11,.14],[-.62,.30,.13,.04,.10],[.66,.22,.12,.035,.10],[-.05,.43,.12,.025,.07]])mat(x,z,w,h,d);
 for(const [x,z] of [[-.55,.27],[-.50,.33],[.55,.29],[.60,.20],[.50,.35],[-.60,.16]])for(let i=0;i<4;i++){
  const h=.13+rnd()*.13,g=new T.ConeGeometry(.010,h,3,1).toNonIndexed();g.translate(0,h/2,0);g.rotateZ(rnd()*.8-.4);g.rotateX(rnd()*.7-.2);g.translate(x+rnd()*.07-.035,0,z+rnd()*.07-.035);add(g,shade[1],1.6);}
 const geo=mergeGeometries(parts,false);parts.forEach(g=>g.dispose());
 const o=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:1}));o.name='Footing stone moss';o.receiveShadow=true;return o;
}
// The stone sits deep, with the foot of the mark just clear of the moss.
export function buildKeeperStone(kit,gate,groundAt){
 const root=new T.Group(),o=part(kit.keeper,'Footing stone');root.name='Keeper footing stone';
 root.position.set(gate.x+KEEPER_STONE.x,0,gate.z+KEEPER_STONE.z);root.position.y=groundAt(root.position)+.055;root.rotation.y=KEEPER_STONE.turn;
 o.position.y=-KEEPER_STONE.sink;o.rotation.set(-.07,0,.05);root.add(o,keeperMoss());return root;
}
// How far the apron lifts the player above the dirt.
export function brownwellStep(well,v){
 if(!well?.userData.brownwell)return 0;
 const d=Math.hypot(v.x-well.position.x,v.z-well.position.z);return WELL.step*(1-T.MathUtils.smoothstep(d,WELL.apron-.35,WELL.apron));
}
