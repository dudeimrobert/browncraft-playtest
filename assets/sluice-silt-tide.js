// Art-only, localized sediment/soft contact tint on existing reflected water.
// No ground or collision changes, new scene geometry, new draws or animation.
import {fieldFlags} from './field-art-flags.js';
import * as T from 'three';

const enabled=()=>fieldFlags().get('fieldSluiceSiltTide')==='1';
const N=320, X0=-40, Z0=-38, W=80, D=82, REACH=1.6, WATER=-.55;
const attached=o=>{while(o.parent)o=o.parent;return o.isScene;};

// Slice the actual assembled terrain at the original water plane. The
// combined moss material on the embankment group is the authored island
// surfaces; the two continuous skirt meshes supply the walkable bank's
// underwater contour. Other objects (piers, stones, reeds) aren't included.
function contour(meshes){
 const segments=[];
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),p=new T.Vector3();
 for(const m of meshes){
  m.updateWorldMatrix(true,false);const geo=m.geometry,pos=geo.attributes.position,idx=geo.index;
  const v=i=>idx?idx.getX(i):i;
  const count=idx?.count??pos.count;
  for(let i=0;i<count;i+=3){
   a.fromBufferAttribute(pos,v(i)).applyMatrix4(m.matrixWorld);
   b.fromBufferAttribute(pos,v(i+1)).applyMatrix4(m.matrixWorld);
   c.fromBufferAttribute(pos,v(i+2)).applyMatrix4(m.matrixWorld);
   if(Math.min(a.y,b.y,c.y)>WATER||Math.max(a.y,b.y,c.y)<WATER)continue;
   const pts=[];
   for(const [u,w] of [[a,b],[b,c],[c,a]])if((u.y<WATER)!==(w.y<WATER)){
    p.copy(u).lerp(w,(WATER-u.y)/(w.y-u.y));pts.push(p.x,p.z);
   }
   if(pts.length===4&&Math.hypot(pts[2]-pts[0],pts[3]-pts[1])>.0001)segments.push(pts);
  }
 }
 return segments;
}
function bake(segments){
 // R8 texture, nearest distance within 1.6m, computed only in a narrow
 // axis-aligned bounding box around each actual section. Single world-
 // aligned sample from the existing water shader, 102,400 bytes raw.
 const data=new Uint8Array(N*N),dx=W/N,dz=D/N;
 for(const [a,b,c,d] of segments){
  const x0=Math.max(0,Math.floor((Math.min(a,c)-REACH-X0)/dx)),x1=Math.min(N-1,Math.ceil((Math.max(a,c)+REACH-X0)/dx)),
   z0=Math.max(0,Math.floor((Math.min(b,d)-REACH-Z0)/dz)),z1=Math.min(N-1,Math.ceil((Math.max(b,d)+REACH-Z0)/dz));
  const u=c-a,v=d-b,l=u*u+v*v;
  for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
   const x=X0+(i+.5)*dx,z=Z0+(j+.5)*dz,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/l)),dist=Math.hypot(x-a-u*t,z-b-v*t);
   if(dist<REACH){const k=j*N+i;data[k]=Math.max(data[k],Math.round(255*(1-dist/REACH)));}
  }
 }
 const tex=new T.DataTexture(data,N,N,T.RedFormat,T.UnsignedByteType);tex.magFilter=tex.minFilter=T.LinearFilter;tex.generateMipmaps=false;tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping;tex.colorSpace=T.NoColorSpace;tex.needsUpdate=true;
 return tex;
}
export function mountSluiceSiltTide(group,embankments,islandMaterial,shoreline){
 if(!enabled()||!shoreline||!group.userData.sluiceWater)return null;
 let disposed=false,timer=null,texture=null,material=null,original=null;
 const report={mode:'waiting',segments:0,bytes:0,draws:0,geometry:0,disposed:false};
 group.userData.sluiceSiltTide=report;
 function stop(reason){report.mode=reason;timer=null;}
 const install=()=>{
  if(disposed||!attached(group))return stop('detached');
  if(group.userData.sluiceWater.mode==='loading'){
   if(performance.now()>deadline)return stop('water unavailable');
   timer=setTimeout(safeInstall,100);return;
  }
  const mirror=group.getObjectByName('Sluice | mirrored current');
  if(!mirror||group.userData.sluiceWater.mode!=='reflection')return stop('stock fallback');
  material=mirror.material;original=material.fragmentShader;
  const target='vec3 outColor=mix(depth,reflected,fresnel);';
  if(!original.includes(target)||!original.includes('uniform sampler2D wash;'))return stop('incompatible shader');
  const meshes=embankments.children.filter(o=>o.isMesh&&o.material===islandMaterial);
  for(const o of group.children)if(o.isMesh&&o.name.startsWith('Continuous sculpted peat waterline '))meshes.push(o);
  const segments=contour(meshes);
  if(segments.length<8)return stop('no bank contours');
  texture=bake(segments);
  material.uniforms.siltTideMap={value:texture};material.uniforms.siltTideStrength={value:1};
  material.fragmentShader=original.replace('uniform sampler2D wash;', 'uniform sampler2D wash;\n uniform sampler2D siltTideMap;\n uniform float siltTideStrength;').replace(target, target+`
    // Shallow peaty water holds a little suspended ochre sediment and
    // darker contact at the cut-paper bank. Fade into untouched deep
    // teal/reflections; break the width gently rather than drawing rings.
    float tide=texture2D(siltTideMap,(vWorld.xz-vec2(-40.,-38.))/vec2(80.,82.)).r;
    float fibers=.92+.08*sin(vWorld.x*2.16+vWorld.z*1.41+sin(vWorld.z*.73));
    float shallows=smoothstep(.08,.90,tide)*fibers*siltTideStrength;
    float contact=smoothstep(.59,.94,tide)*siltTideStrength;
    vec3 muddy=outColor*vec3(1.08,.88,.71)+vec3(.013,.006,.0);
    outColor=mix(outColor,muddy,shallows*.67)*(1.0-contact*.16);
  `);
  material.needsUpdate=true;
  const data=texture.image.data,active=data.reduce((n,v)=>n+(v>0),0);
  Object.assign(report,{mode:'ready',segments:segments.length,meshes:meshes.length,bytes:data.byteLength,activePixels:active,max:data.reduce((a,b)=>Math.max(a,b),0),waterY:WATER,reach:REACH});
 };
 function safeInstall(){try{install();}catch(e){
  if(texture){texture.dispose();texture=null;}
  if(material&&original){material.fragmentShader=original;delete material.uniforms.siltTideMap;delete material.uniforms.siltTideStrength;material.needsUpdate=true;}
  stop('candidate failed');console.warn('Keeping original Sluice water',e);
 }}
 let deadline=0;
 shoreline.ready.then(([shoreOk])=>{if(disposed)return;if(!shoreOk)return stop('stock bank fallback');deadline=performance.now()+6000;safeInstall();});
 return {report,dispose(){
  if(disposed)return;disposed=true;report.disposed=true;clearTimeout(timer);
  if(texture){
   if(material&&original){material.fragmentShader=original;delete material.uniforms.siltTideMap;delete material.uniforms.siltTideStrength;material.needsUpdate=true;}
   texture.dispose();texture=null;
  }
 }};
}
