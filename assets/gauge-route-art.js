// Subtle feathered Assfall work trails. This is a visual-only overlay on the
// authored gauge terrain; no route, groundY, collision, or RNG state change.
import {fieldFlags} from './field-art-flags.js';
import * as T from 'three';

export const fieldPathArtEnabled=()=>fieldFlags().get('fieldPathArt')==='1';

// Work routes meet the actual path spots and run between the native surface
// transitions. The return path is not enabled as gameplay by this artwork.
const TRAILS=[
 // Portal and lower terrace
 [[-17,13],[-16.8,8.3],[-15.3,4],[-13,1],[-10,1.4],[-9,1.4],[-6,-.4],[-4,-1]],
 // Wheel approach and upper station ascent
 [[-4,-1],[-1.7,-2.2],[.8,-4.1],[.9,-5],[.95,-8],[.95,-11],[2.5,-13.25],[5,-14]],
 // Upper readings, worker record, return latch
 [[5,-14],[7.6,-13.7],[10,-14],[12.2,-13.6],[14,-13],[14.5,-11]],
 // Native locked descent and causeway
 [[14.5,-11],[14.6,-8],[14.65,-2],[14.6,4],[14.55,6],[13,7.8],[9.5,8],[1,8.15],[-6,8.0],[-12,8.1],[-16.8,9]]
];
const smooth=(a,b,x)=>{const t=T.MathUtils.clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const noise=(x,z)=>.51*Math.sin(x*1.67+z*.43)+.29*Math.cos(x*.94-z*2.38)+.20*Math.sin(x*4.37+z*3.07);
const segments=TRAILS.flatMap(route=>route.slice(1).map((b,i)=>[route[i],b]));

function sample(x,z){
 let best=Infinity;
 for(const [[ax,az],[bx,bz]] of segments){
  const dx=bx-ax,dz=bz-az,t=T.MathUtils.clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1);
  const d=Math.hypot(x-ax-t*dx,z-az-t*dz);if(d<best)best=d;
 }
 // Soft and slightly torn boundaries, not hard edged carpet. Modulate the
 // compressed floor lightly and let the old clay read through everywhere.
 const n=noise(x,z),width=1.16+.13*n;
 const alpha=(1-smooth(.32,width,best))*(.58+.060*n);
 const shade=.78+.045*Math.sin(x*1.7+z*1.1)+.020*Math.sin(z*8+x*5);
 return [shade,alpha];
}

function grid(min,max,step=.25,breaks=[]){
 const n=Math.ceil((max-min)/step),points=Array.from({length:n+1},(_,i)=>min+(max-min)*i/n);
 return [...new Set([...points,...breaks.filter(v=>v>min&&v<max)])].sort((a,b)=>a-b);
}

export function mountGaugeRouteArt(group,surfaces,oldStrips){
 if(!fieldPathArtEnabled())return null;
 const layer=new T.Group();layer.name='Assfall | worn work trails';
 const mat=new T.MeshStandardMaterial({color:0xffffff,roughness:1,metalness:0,transparent:true,
   opacity:1,vertexColors:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 const stats={surfaces:0,triangles:0,vertices:0,boundsViolations:0,hiddenStrips:0,maxAlpha:0,kind:'graded compressed-clay work trails'};
 try{
  for(const surface of surfaces){
   const [xmin,xmax,zmin,zmax]=surface.rect,at=z=>typeof surface.height==='function'?surface.height(z):surface.height;
   // Match the exact native piecewise descent breaks. Every indexed triangle
   // remains within the native rectangle, including the locked surfaces.
   const xs=grid(xmin,xmax),zs=grid(zmin,zmax,.25,[-8,4]);
   const pos=[],colors=[],uv=[],idx=[];const used=new Map();
   const sampled=zs.map(z=>xs.map(x=>sample(x,z)));
   function vertex(i,j){
    const key=j*xs.length+i;if(used.has(key))return used.get(key);
    const x=xs[i],z=zs[j],[shade,a]=sampled[j][i],n=pos.length/3;
    if(x<xmin-1e-6||x>xmax+1e-6||z<zmin-1e-6||z>zmax+1e-6)stats.boundsViolations++;
    pos.push(x,at(z)+.012,z);uv.push(x/3.6,z/3.6);colors.push(shade,shade,shade,a);stats.maxAlpha=Math.max(stats.maxAlpha,a);
    used.set(key,n);return n;
   }
   for(let j=0;j<zs.length-1;j++)for(let i=0;i<xs.length-1;i++){
    if(Math.max(sampled[j][i][1],sampled[j][i+1][1],sampled[j+1][i][1],sampled[j+1][i+1][1])<.002)continue;
    const a=vertex(i,j),b=vertex(i+1,j),c=vertex(i,j+1),d=vertex(i+1,j+1);
    idx.push(a,c,b,b,c,d);
   }
   if(!idx.length)continue;
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
   geo.setAttribute('color',new T.Float32BufferAttribute(colors,4));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
   const mesh=new T.Mesh(geo,mat);mesh.name='Graded Assfall trail | '+surface.kind;
   mesh.receiveShadow=true;mesh.castShadow=false;layer.add(mesh);
   stats.surfaces++;stats.triangles+=idx.length/3;stats.vertices+=pos.length/3;
  }
  if(!stats.triangles||stats.boundsViolations)throw Error('Invalid work trail geometry');
  const ready=new T.TextureLoader().loadAsync(new URL('./models/scenery/field-textures/gauge-worn-path-albedo.png',import.meta.url).href).then(tex=>{
   let root=group;while(root.parent)root=root.parent;
   if(!root.isScene){tex.dispose();throw Error('Gauge detached before trail load')}
   tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;
   mat.map=tex;mat.needsUpdate=true;
   group.add(layer);oldStrips.visible=false;stats.hiddenStrips=oldStrips.children.length;
   group.userData.gaugeRouteArt=stats;return true;
  }).catch(err=>{layer.traverse(o=>{if(o.isMesh)o.geometry.dispose()});mat.dispose();console.warn('Keeping native Gauge ground details',err);return false;});
  return {layer,stats,ready};
 }catch(err){layer.traverse(o=>{if(o.isMesh)o.geometry.dispose()});mat.dispose();console.warn('Keeping native Gauge ground details',err);return {ready:Promise.resolve(false)};}
}
