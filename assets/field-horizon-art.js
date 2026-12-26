import {fieldFlags} from './field-art-flags.js';
import * as T from 'three';
export const fieldHorizonEnabled=()=>fieldFlags().get('fieldHorizonArt')==='1';
const palette={sluice:{name:'sluice-mist',color:0x4e6b60,near:18,far:60},gauge:{name:'gauge-dust',color:0x846e53,near:19,far:64}};
export async function mountFieldHorizon(world,zoneGroup,kind){
 if(!fieldHorizonEnabled()||!palette[kind])return null;
 const p=palette[kind],scene=world.scene,originalBackground=scene.background,originalFog=scene.fog;
 const state={kind,ready:false,retired:false,mode:'stock'};zoneGroup.userData.fieldHorizon=state;
 let texture;
 try{
  texture=await new T.TextureLoader().loadAsync(new URL('./models/scenery/field-textures/'+p.name+'-sky.png',import.meta.url).href);
  if(world.zoneGroup!==zoneGroup||!zoneGroup.parent){texture.dispose();return null;}
  texture.mapping=T.EquirectangularReflectionMapping;texture.colorSpace=T.SRGBColorSpace;
  texture.wrapS=T.RepeatWrapping;texture.minFilter=T.LinearFilter;texture.magFilter=T.LinearFilter;
  // LDR skies are designed in display sRGB; Three's background color
  // conversion bypasses HDR tonemapping. Fog is blended to the same midpoint.
  const fog=new T.Fog(p.color,p.near,p.far);
  scene.background=texture;scene.fog=fog;
  state.ready=true;state.mode='paper sky';state.fog=p.color;state.size=[texture.image.width,texture.image.height];
  return {state,dispose(){
    if(state.retired)return;state.retired=true;
    if(scene.background===texture)scene.background=originalBackground;
    if(scene.fog===fog)scene.fog=originalFog;
    texture.dispose();
  }};
 }catch(e){
  texture?.dispose();state.mode='stock fallback';return null;
 }
}
// One continuous muddy island per pair of outer trees. Tops are below
// gameplay-grade ground, but above the water and meet both actual root bases.
// Terrain art is non-walkable: no authored route/collider is altered.
export function mountSluiceHorizonBanks(parent,material,slots){
 if(!fieldHorizonEnabled())return null;
 const coords=[],idx=[],uv=[],n=48,tau=Math.PI*2,report=[];
 function island(x,z,rLong,rShort,yaw,phase){
  const base=coords.length/3,cs=Math.cos(yaw),sn=Math.sin(yaw);
  coords.push(x,-.10,z);uv.push(x/3.8,z/3.8);
  for(let ring=0;ring<3;ring++)for(let j=0;j<n;j++){
   const a=j*tau/n,noise=1+.09*Math.sin(3*a+phase)+.06*Math.cos(5*a-phase)+.025*Math.sin(11*a+phase);
   const s=[.76,1,1.12][ring],u=Math.cos(a)*rLong*noise*s,v=Math.sin(a)*rShort*noise*s;
   const px=x+u*cs-v*sn,pz=z+u*sn+v*cs,py=[-.12,-.25,-.81][ring]+Math.sin(a*3+phase)*.035;
   coords.push(px,py,pz);uv.push(px/3.8,pz/3.8);
  }
  for(let i=0;i<n;i++){
   const j=(i+1)%n;idx.push(base,base+1+j,base+1+i);
   for(let ring=0;ring<2;ring++){const A=base+1+ring*n+i,B=base+1+ring*n+j;idx.push(A,B,A+n,B,B+n,A+n);}
  }
  report.push({x,z,rLong,rShort,yaw});
 }
 // The 22 distant tree positions are existing authored slots. Group pairs,
 // not equal round pots, to suggest a cut-paper backswamp behind the site.
 for(let i=13;i+1<slots.length;i+=2){
  const [a,b]=[slots[i],slots[i+1]],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
  island((a[0]+b[0])/2,(a[1]+b[1])/2,len*.59+1.70,2.7+.45*Math.sin(i*1.9),Math.atan2(dz,dx),i*.83);
 }
 // Near side margins visibly support the existing sentinel trees beyond the
 // west/east playable bank. Only very low peat joins the shoreline.
 island(-22.2,7.8,4.9,2.7,-1.34,1.1);
 island(21.3,4.3,7.5,2.7,1.6,2.4);
 island(-9.1,-6.8,3.2,2.1,1.1,3.2);
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
 const mesh=new T.Mesh(geo,material);mesh.name='Woven backswamp peat banks';mesh.receiveShadow=true;parent.add(mesh);
 // Quantify support at every existing distant stem, not just island center.
 mesh.updateMatrixWorld(true);
 const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);
 const support=slots.slice(13).map(([x,z])=>{ray.set(new T.Vector3(x,1,z),down);const hit=ray.intersectObject(mesh,false)[0];return hit?hit.point.y:null;});
 parent.userData.sluiceHorizonBanks={islands:report.length,triangles:idx.length/3,slots:report,support,unsupported:support.filter(y=>y===null||y<-.20).length};
 return mesh;
}
