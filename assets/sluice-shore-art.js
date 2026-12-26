// Optional continuous waterline faces and fitted cardboard plank variants.
// Floor rectangles, original slot dimensions, nail locations and puzzle
// collision stay exactly as authored. The old meshes are hidden only once
// their respective complete art kit has loaded.
import {fieldFlags} from './field-art-flags.js';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {sluiceBoardwalkV3Enabled,roundedSluiceBank,fittedPlank,mountUnderdeck} from './sluice-boardwalk-v3.js';
export const sluiceShoreEnabled=()=>fieldFlags().get('fieldShorelineArt')==='1';
const TAU=Math.PI*2;
const attached=g=>{let root=g;while(root.parent)root=root.parent;return root.isScene;};
let modelPromise,modelV3Promise;
const texturePath=name=>new URL('./models/scenery/field-textures/'+name+'.png',import.meta.url).href;
async function maps(name){
 const loader=new T.TextureLoader();
 const result=await Promise.allSettled(['albedo','roughness','height'].map((kind,i)=>loader.loadAsync(texturePath(name+'-'+kind)).then(m=>{
  m.colorSpace=i===0?T.SRGBColorSpace:T.NoColorSpace;m.wrapS=m.wrapT=T.RepeatWrapping;m.anisotropy=4;return m;
 })));
 if(result.some(r=>r.status==='rejected')){
  for(const r of result)if(r.status==='fulfilled')r.value.dispose();
  throw result.find(r=>r.status==='rejected').reason;
 }
 return result.map(r=>r.value);
}
function model(v3=false){
 if(v3){if(!modelV3Promise)modelV3Promise=new GLTFLoader().loadAsync(new URL('./models/scenery/sluice-plank-v3.glb',import.meta.url).href).then(g=>{g.scene.updateMatrixWorld(true);return g.scene;}).catch(e=>{modelV3Promise=null;throw e;});return modelV3Promise;}
 if(!modelPromise)modelPromise=new GLTFLoader().loadAsync(new URL('./models/scenery/sluice-boardwalk-planks.glb',import.meta.url).href).then(g=>{g.scene.updateMatrixWorld(true);return g.scene;}).catch(e=>{modelPromise=null;throw e;});
 return modelPromise;
}
// A single indexed, closed skirt per original rectangular walkable bank.
// Top contour exactly touches the authored outline; all organic variation
// slopes out and down rather than changing the legal standing surface.
function makeBank(rect,phase){
 const [x0,x1,z0,z1]=rect,dx=x1-x0,dz=z1-z0,total=2*(dx+dz),rings=[0,.12,.34,.61,1],height=[-.004,-.075,-.22,-.43,-.88],
    spread=[0,.32,.78,1.21,1.74],repeat=Math.round(total/3.5),pts=[],norm=[],dist=[];
 // Each corner has an averaged outward direction. First and last duplicate
 // the exact vertex to unwrap a periodic UV seam around the entire bank.
 const corners=[[x0,z0,-1,-1],[x1,z0,1,-1],[x1,z1,1,1],[x0,z1,-1,1]];
 const faces=[[0,-1],[1,0],[0,1],[-1,0]];
 let s=0;
 for(let i=0;i<4;i++){
  const [x,z,nx,nz]=corners[i],q=corners[(i+1)%4],length=Math.hypot(q[0]-x,q[1]-z),n=Math.ceil(length/.45);
  for(let j=0;j<n;j++){
   const t=j/n,corner=j===0,fx=faces[i][0],fz=faces[i][1];
   pts.push([x+(q[0]-x)*t,z+(q[1]-z)*t]);
   // A gradual rounded normal near corners avoids spikes in the lower rings.
   if(corner)norm.push([nx*Math.SQRT1_2,nz*Math.SQRT1_2]);
   else if(j===1){const b=.28;norm.push([fx*(1-b)+nx*Math.SQRT1_2*b,fz*(1-b)+nz*Math.SQRT1_2*b]);}
   else if(j===n-1){const b=.28;norm.push([fx*(1-b)+q[2]*Math.SQRT1_2*b,fz*(1-b)+q[3]*Math.SQRT1_2*b]);}
   else norm.push([fx,fz]);
   dist.push(s+t*length);
  }s+=length;
 }
 pts.push(pts[0]);norm.push(norm[0]);dist.push(total);
 const n=pts.length,verts=[],uv=[],color=[],indices=[];
 for(let k=0;k<rings.length;k++)for(let i=0;i<n;i++){
  const p=pts[i],nor=norm[i],t=dist[i]/total,a=TAU*t;
  const shape=.92+.20*Math.sin(7*a+phase)+.09*Math.sin(13*a-phase)+.045*Math.sin(23*a+phase);
  const wig=.035*Math.sin(11*a+phase)*Math.sin(Math.PI*rings[k]);
  const h=height[k]+wig;
  verts.push(p[0]+nor[0]*spread[k]*shape,h,p[1]+nor[1]*spread[k]*shape);
  uv.push(t*repeat,rings[k]*.84);
  const shade=[1.06,1.03,.95,.85,.77][k]*(1+.035*Math.sin(8*a+phase));
  color.push(shade,shade*(1.01-k*.008),shade*(.99+k*.01));
  if(k&&i){const A=(k-1)*n+i-1,B=A+1,C=k*n+i-1,D=C+1;indices.push(A,C,B,B,C,D);}
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('color',new T.Float32BufferAttribute(color,3));geo.setIndex(indices);geo.computeVertexNormals();
 // Duplicate seam normals averaged so that the texture and lighting agree.
 const normals=geo.attributes.normal;for(let k=0;k<rings.length;k++){const l=k*n,r=l+n-1;const v=new T.Vector3().fromBufferAttribute(normals,l).add(new T.Vector3().fromBufferAttribute(normals,r)).normalize();normals.setXYZ(l,v.x,v.y,v.z);normals.setXYZ(r,v.x,v.y,v.z);}
 return {geo,segments:n-1,vertices:verts.length/3,triangles:indices.length/3};
}
export function mountSluiceShore(group,stockBanks,stockPlanks,slots,rects){
 if(!sluiceShoreEnabled())return null;
 let active=true;const requestedV3=sluiceBoardwalkV3Enabled();let roundedCorners=0;const created=[],resources=[];function own(r){resources.push(r);return r;}
 let bankV3=requestedV3;
 const shore=(bankV3?maps('sluice-bank-v3').catch(e=>{bankV3=false;console.warn('Keeping approved v1 bank',e);return maps('sluice-bank-face');}):maps('sluice-bank-face')).then(t=>{
  if(!active||!attached(group)){t.forEach(x=>x.dispose());return false;}
  t.forEach(own);
  const m=own(new T.MeshStandardMaterial({map:t[0],roughnessMap:t[1],bumpMap:t[2],roughness:.98,bumpScale:.016,vertexColors:true,side:T.DoubleSide}));
  let segments=0,verts=0,tris=0;
  for(const [i,rect] of rects.entries()){
   const shape=bankV3?roundedSluiceBank(rect,.7+i*1.71):makeBank(rect,.7+i*1.71),o=new T.Mesh(own(shape.geo),m);roundedCorners+=shape.roundedCorners??0;
   o.name='Continuous sculpted peat waterline '+(i+1);o.receiveShadow=true;group.add(o);created.push(o);
   segments+=shape.segments;verts+=shape.vertices;tris+=shape.triangles;
  }
  stockBanks.visible=false;group.userData.sluiceShore={segments,verts,tris,rects:rects.length,...(requestedV3?{roundedCorners,version:bankV3?3:1}:{})};return true;
 }).catch(e=>{console.warn('Keeping stock shoreline',e);return false;});
 async function prepareDeck(v3){
  const [textures,meshes]=await Promise.allSettled([maps(v3?'sluice-plank-v3':'sluice-plank-grain'),model(v3)]);
  if(textures.status==='rejected'||meshes.status==='rejected'){if(textures.status==='fulfilled')textures.value.forEach(t=>t.dispose());throw (textures.status==='rejected'?textures:meshes).reason;}
  const t=textures.value,source=meshes.value;
  const nodes=Array.from({length:v3?6:4},(_,i)=>source.getObjectByName((v3?'deck-plank-v3-':'deck-plank-')+i));
  if(nodes.some(n=>!n||!n.isMesh)){t.forEach(x=>x.dispose());throw Error('Incomplete plank kit');}
  if(v3) {
   for(const n of nodes){n.geometry.computeBoundingBox();const b=n.geometry.boundingBox;if(!b||b.max.y>1e-6||b.min.y<-1.001||Math.max(Math.abs(b.min.x),Math.abs(b.max.x),Math.abs(b.min.z),Math.abs(b.max.z))>.5001){t.forEach(x=>x.dispose());throw Error('Invalid v3 plank bounds');}}
   for(const tx of t){tx.flipY=false;tx.needsUpdate=true;}
  }
  return {t,nodes,v3};
 }
 const deck=(requestedV3?prepareDeck(true).catch(e=>{console.warn('Keeping approved v1 boardwalk kit',e);return prepareDeck(false);}):prepareDeck(false)).then(({t,nodes,v3})=>{
  if(!active||!attached(group)){t.forEach(x=>x.dispose());return false;}
  t.forEach(own);
  const m=own(new T.MeshStandardMaterial({map:t[0],roughnessMap:t[1],bumpMap:t[2],roughness:.94,bumpScale:.012,side:T.DoubleSide}));
  const matrix=new T.Matrix4(),pos=new T.Vector3(),q=new T.Quaternion(),scale=new T.Vector3(),shade=new T.Color(),up=new T.Vector3(0,1,0);
  let count=0,batches=0,triangles=0,supportGeo=null,patched=0;
  const numbered=slots.map((s,index)=>({...s,index}));
  for(const [i,node] of nodes.entries()){
   const subset=numbered.filter(s=>s.index%nodes.length===i);if(!subset.length)continue;
   node.updateWorldMatrix(true,true);const inv=node.matrixWorld.clone().invert(),parts=[];
   node.traverse(o=>{if(o.isMesh)parts.push(o);});
   for(const piece of parts){
    const geo=own(piece.geometry.clone().applyMatrix4(inv.clone().multiply(piece.matrixWorld)));
    if(!supportGeo)supportGeo=geo;
    const uv=geo.attributes.uv;
    if(uv&&!v3){for(let k=0;k<uv.count;k++)uv.setXY(k,uv.getX(k)+i*.271,uv.getY(k)+i*.167);uv.needsUpdate=true;}
    const inst=new T.InstancedMesh(geo,m,subset.length);inst.name='Modeled Sluice boardwalk plank '+i;inst.receiveShadow=true;inst.castShadow=false;inst.userData.modelAsset=v3?'sluice-boardwalk-plank-v3':'sluice-boardwalk-plank-kit';
    subset.forEach((s,j)=>{
     const f=v3?fittedPlank(s,s.index):{w:s.w,h:.12,d:s.d,a:0};
     // The landward landing overlaps native bank floor at y=-.0005. A tiny visual lift avoids z-fighting; collision remains y=0.
     pos.set(s.x,v3?.018:0,s.z);scale.set(f.w,f.h,f.d);q.setFromAxisAngle(up,f.a);matrix.compose(pos,q,scale);inst.setMatrixAt(j,matrix);
     const tone=.88+.11*(.5+.5*Math.sin(s.x*2.63+s.z*4.91+i));
     const tint=s.kind===1?1.035:s.kind===2?.94:1;
     if(f.patch){patched++;shade.setRGB(tone*1.30,tone*1.19,tone*.99);}else shade.setRGB(tone*tint,tone*tint*.98,tone*tint*.95);inst.setColorAt(j,shade);
    });
    inst.instanceMatrix.needsUpdate=true;inst.instanceColor.needsUpdate=true;inst.computeBoundingSphere();group.add(inst);created.push(inst);batches++;
    triangles+=(geo.index?geo.index.count:geo.attributes.position.count)/3*subset.length;
   }
   count+=subset.length;
  }
  let structure={};if(v3&&supportGeo)structure=mountUnderdeck(group,supportGeo,m,own,created);
  stockPlanks.visible=false;group.userData.sluiceBoardwalk={count,batches,triangles,slots,...(requestedV3?{version:v3?3:1,patched,...structure}:{})};return true;
 }).catch(e=>{console.warn('Keeping original boardwalk planks',e);return false;});

 return {ready:Promise.all([shore,deck]),dispose(){active=false;for(const o of created)o.removeFromParent();for(const r of resources)r.dispose?.();}};
}
