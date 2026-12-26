// Pass 37: deep paper swamp, using reduced meshes derived from approved
// mature willow plus two bespoke Blender-made abandoned structures.
// Pure scenery: no collision flags, quest state, or interaction anchors.
import {fieldFlags} from './field-art-flags.js';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {populateOrganicField,organicFieldEnabled} from './field-organic-land.js';
export const sluiceDepthV3Enabled=()=>fieldFlags().get('fieldSluiceDepthV3')==='1';
const reduced=()=>globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches??false;
const SCENERY_RECTS=[[-20,-8,-2,13],[-8,-3,0,5],[-10,-5,5,9],[5,19,-5,13],[-3,5,1,4],[-8,5,9,12]];
const rdist=(x,z,[a,b,c,d])=>Math.hypot(Math.max(a-x,0,x-b),Math.max(c-z,0,z-d));
const safe=(x,z,r)=>SCENERY_RECTS.every(rect=>rdist(x,z,rect)>r+.5);
const rand=(i,j)=>{const n=Math.sin(i*71.03+j*19.92)*47811.73;return n-Math.floor(n);};
// Forest beyond existing 22 outer willows: a second irregular back wall.
// Leave the west landing/approach open, and do not place tall trunks between
// the source camera and the gate. Depth accents emerge behind existing banks.
export function depthSlots(mobile=false){
 const forest=[
 [-34,-16,7.2],[-29,-26,8.2],[-19,-29,6.8],[-11,-32,9.2],[-2,-31,7.4],[7,-32.5,8.8],[16,-31.7,7.1],[25,-30,8.5],[34,-22,7.8],[35,-11,7.4],[35,4,8.7],[34,19,7.5],[26,27,8.8]
 ].filter((p,i)=>!mobile||i%3!==1);
 const dead=[[-25,-10,4.25],[-4,-14,3.7],[22,-13,4.2],[25,16,3.2]].filter((p,i)=>!mobile||i<3);
 const towers=[[-15,-20,.68,.39],[15,-23,.88,-.30],[30,-16,.55,-.74]].filter((p,i)=>!mobile||i<2);
 const trestles=[[-4,-25,.76,.1],[25,-24,.73,1.17]];
 // Near reeds in the nonwalkable flooded fringe, low-lying mushrooms and
 // moss on the existing side islands' crowns.
 const plants=[
 [-11.8,14.8,-.50,1.1,'reed-2',.6],[-9.5,15.6,-.52,1.2,'reed-1',2.2],[-21.3,13.9,-.48,1.3,'reed-0',1.6],
 [7.1,14.8,-.48,1.27,'reed-1',.7],[10.5,15.25,-.48,.99,'reed-0',2.8],[20.6,12.6,-.52,1.15,'reed-2',1.8],
 [-24.3,8.9,-.15,.36,'ochre',.5],[-23.6,10.1,-.15,.27,'moss',.8],[22.4,3.3,-.15,.36,'rust',1.7],[23.2,4.9,-.15,.34,'fern',.8]
 ].map(([x,z,y,s,k,r])=>({x,z,y,s,k,r})).filter(p=>safe(p.x,p.z,.75));
 const rocks=[[-23.3,8.7,-.18,.9,.25],[22.8,4.1,-.20,1.0,2.1]].map(([x,z,y,s,r])=>({x,z,y,s,r})).filter(p=>safe(p.x,p.z,.75));
 return {forest,dead,towers,trestles,plants,rocks};
}
const names=['depth-bark','depth-curtain','depth-flooded-gantry','depth-sunken-trestle'];
let pending;
function getKit(){
 if(!pending)pending=new GLTFLoader().loadAsync(new URL('./models/scenery/sluice-depth-v3.glb',import.meta.url).href).then(({scene})=>{
   scene.updateMatrixWorld(true);const pieces=new Map();
   scene.traverse(o=>{
    if(!o.isMesh||!names.includes(o.name))return;
    const geo=o.geometry.clone().applyMatrix4(o.matrixWorld);geo.computeBoundingBox();
    const box=geo.boundingBox.clone(),size=box.getSize(new T.Vector3());
    if(!size.toArray().every(Number.isFinite)||size.y<=0)throw Error('Invalid backdrop kit bounds');
    pieces.set(o.name,{geo,material:o.material,box,size});
   });
   if(names.some(n=>!pieces.has(n)))throw Error('Incomplete backdrop kit');
   const treeBounds=pieces.get(names[0]).box.clone().union(pieces.get(names[1]).box);
   const c=treeBounds.getCenter(new T.Vector3()),size=treeBounds.getSize(new T.Vector3());
   for(const name of names.slice(0,2)){
    const p=pieces.get(name);p.geo.translate(-c.x,-treeBounds.min.y,-c.z);p.geo.scale(1/size.y,1/size.y,1/size.y);p.geo.computeBoundingBox();
   }
   for(const name of names.slice(2)){
    const p=pieces.get(name);const c=p.box.getCenter(new T.Vector3());p.geo.translate(-c.x,0,-c.z);p.geo.computeBoundingBox();
   }
   return pieces;
 }).catch(e=>{pending=null;throw e});
 return pending;
}
const fogSlots=[[-23,-13,3.1],[-16,-22,3.9],[-4,-20,3.6],[7,-27,4.1],[19,-23,4.3],[29,-11,3.4],[29,6,3.5],[23,22,3.3],[-19,17,3.2]];
const fireflySlots=[[-21,-3],[-16,-6],[-9,-5],[20,-4],[23,2],[12,16],[6,17],[-10,17],[-22,13]];
function mist(root,mobile,own){
 const slots=mobile?fogSlots.filter((_,i)=>i%2===0):fogSlots,geo=new T.InstancedBufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));geo.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));geo.setIndex([0,1,2,0,2,3]);geo.instanceCount=slots.length;
 geo.setAttribute('loc',new T.InstancedBufferAttribute(new Float32Array(slots.flatMap(([x,z,w],i)=>[x,-.05+rand(i,1)*.42,z,w])),4));
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{clock:{value:0},ink:{value:new T.Color(0xaabdb0)}},
 vertexShader:`attribute vec4 loc;uniform float clock;varying vec2 tex;varying float fade;void main(){tex=uv;vec3 drift=vec3(.46*sin(clock*.19+loc.x),0.,.25*cos(clock*.13+loc.z));vec4 mv=modelViewMatrix*vec4(loc.xyz+drift,1.);float d=-mv.z;fade=smoothstep(7.,13.,d)*(1.-smoothstep(36.,56.,d));mv.xy+=position.xy*vec2(loc.w,.37+loc.w*.035);gl_Position=projectionMatrix*mv;}`,
 fragmentShader:`varying vec2 tex;varying float fade;uniform vec3 ink;uniform float clock;void main(){vec2 q=tex*2.-1.;float a=pow(max(0.,1.-dot(q,q)),1.5);float fleck=.65+.2*sin(q.x*12.+q.y*8.+clock*.13)+.15*sin(q.x*22.-q.y*9.-clock*.10);gl_FragColor=vec4(ink,a*fleck*fade*.19);#include <colorspace_fragment>}`.replace(';#include',';\n#include').replace('fragment>}','fragment>\n}')
 });
 const o=new T.Mesh(geo,material);o.frustumCulled=false;o.renderOrder=4;o.name='Depth V3 | mist beyond the paper banks';o.raycast=()=>{};root.add(o);own.push(geo,material);return {material,count:slots.length};
}
function fireflies(root,mobile,own){
 const n=mobile?13:27;const seeds=Array.from({length:n},(_,i)=>{const [x,z]=fireflySlots[i%fireflySlots.length];return [x+(rand(i,1)-.5)*2,.4+rand(i,2)*1.5,z+(rand(i,3)-.5)*2,rand(i,4)*6.283]});
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(seeds.flatMap(s=>s.slice(0,3)),3));geo.setAttribute('seed',new T.Float32BufferAttribute(seeds.map(s=>s[3]),1));
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{clock:{value:0}},vertexShader:`attribute float seed;uniform float clock;varying float fade;void main(){float t=seed+clock*.83;vec3 p=position+vec3(.24*sin(t),.18*cos(t*.69),.20*cos(t*.57));vec4 mv=modelViewMatrix*vec4(p,1.);float d=-mv.z;fade=smoothstep(3.,8.,d)*(1.-smoothstep(25.,44.,d))*(.36+.64*pow(.5+.5*sin(t*.75),2.));gl_Position=projectionMatrix*mv;gl_PointSize=clamp(20./max(3.,d),1.4,4.);}`,fragmentShader:`varying float fade;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-d),.78)*fade*.82;gl_FragColor=vec4(.99,.72,.25,a);}`});
 const o=new T.Points(geo,material);o.name='Depth V3 | intermittent lantern gnats';o.frustumCulled=false;o.renderOrder=6;o.raycast=()=>{};root.add(o);own.push(geo,material);return {material,count:n};
}
export function mountSluiceDepthV3(group){
 if(!sluiceDepthV3Enabled())return null;
 const mobile=(globalThis.innerWidth||1200)<700;
 const {forest,dead,towers,trestles,plants,rocks}=depthSlots(mobile);
 const root=new T.Group();root.name='Drowned Sluice | layered swamp beyond the works';group.add(root);
 const own=[],report={mode:'loading',forest:forest.length,deadwood:dead.length,towers:towers.length,trestles:trestles.length,plants:plants.length,rocks:rocks.length,instances:0,triangles:0,draws:0,mobile,fireflies:0,mist:0,reduced:reduced()};
 group.userData.sluiceDepthV3=report;let active=true,cloud,flies;
 function addBatch(geo,mat,slots,name,tree=false,deadwood=false){
  if(!slots.length)return;
  mat=mat.clone();mat.roughness=1;mat.metalness=0;mat.color.multiplyScalar(deadwood?.70:tree?.79:.67);own.push(mat);
  const o=new T.InstancedMesh(geo,mat,slots.length),mx=new T.Matrix4(),pos=new T.Vector3(),scale=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler();
  slots.forEach(([x,z,h,r],i)=>{
   const y=tree?(deadwood?-.75:-.56):-.24;
   pos.set(x,y,z);scale.set(tree?h*.85:h,h,tree?h*.85:h);
   e.set(deadwood?(i%2?.14:-.19):0,r??(i*2.399)%6.28,deadwood?(i%2?.23:-.17):0,'YXZ');q.setFromEuler(e);mx.compose(pos,q,scale);
   // Conservative transformed bounding radius checked against all native
   // walkable rectangles (including either locked crossing).
   o.setMatrixAt(i,mx);
  });
  o.name=name;o.castShadow=false;o.receiveShadow=false;o.raycast=()=>{};o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();root.add(o);
  report.instances+=slots.length;report.triangles+=(geo.index?.count??geo.attributes.position.count)/3*slots.length;report.draws++;
 }
 const connected=()=>{let p=group;while(p.parent)p=p.parent;return p.isScene;};
 const ready=getKit().then(async kit=>{
  if(!active||!connected())return false;
  const b=kit.get(names[0]),l=kit.get(names[1]),t=kit.get(names[2]),s=kit.get(names[3]);
  addBatch(b.geo,b.material,forest,'Depth V3 | receding cardboard stems',true);
  addBatch(l.geo,l.material,forest,'Depth V3 | receding willow curtains',true);
  addBatch(b.geo,b.material,dead,'Depth V3 | drowned broken willow trunks',true,true);
  addBatch(t.geo,t.material,towers,'Depth V3 | abandoned water-measuring gantries');
  addBatch(s.geo,s.material,trestles,'Depth V3 | broken maintenance trestles');
  cloud=mist(root,mobile,own);flies=fireflies(root,mobile,own);report.mist=cloud.count;report.fireflies=flies.count;report.draws+=2;
  report.triangles+=cloud.count*2;
  if(organicFieldEnabled()){
    const planting=new T.Group();planting.name='Depth V3 | approved reeds and island companion planting';root.add(planting);
    await populateOrganicField(planting,'sluice',rocks,plants);
    if(!active||!connected())return false;
    planting.traverse(o=>{if(o.isInstancedMesh){o.raycast=()=>{};o.castShadow=false;o.receiveShadow=false;report.instances+=o.count;report.triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*o.count;report.draws++;}});
  }
  report.mode='ready';return true;
 }).catch(e=>{if(active){console.warn('Keeping prior Sluice composition',e);dispose();report.mode='fallback';group.userData.sluiceDepthV3=report;}return false;});
 function update(t){const r=reduced();if(cloud)cloud.material.uniforms.clock.value=r?0:t;if(flies)flies.material.uniforms.clock.value=r?0:t;report.reduced=r;}
 function dispose(){active=false;root.traverse(o=>{if(o.isInstancedMesh)o.dispose();});root.removeFromParent();own.forEach(o=>o.dispose());own.length=0;root.clear();delete group.userData.sluiceDepthV3;}
 return {ready,update,dispose,report};
}
