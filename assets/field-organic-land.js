import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
export const organicFieldEnabled=()=>new URLSearchParams(globalThis.location?.search||'').get('fieldOrganicLand')==='1';
const tau=Math.PI*2,fract=n=>n-Math.floor(n),h=(i,k=0)=>fract(Math.sin(i*12.9898+k*78.233)*43758.5453);
function meshFrom(pts,indices,m,name){
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
 const uv=[];for(let i=0;i<pts.length;i+=3)uv.push(pts[i]/3.8,pts[i+2]/3.8);
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();
 const o=new T.Mesh(geo,m);o.name=name;o.receiveShadow=true;return o;
}
// Rounded irregular background peat island. This is scenery, not newly walkable ground.
export function organicIsland(parent,m,cx,cz,rx,rz,top,phase=0){
 const n=44,pts=[cx,top,cz],idx=[];
 for(let j=0;j<3;j++)for(let i=0;i<n;i++){
  const a=tau*i/n,k=1+.065*Math.sin(a*5+phase)+.045*Math.sin(a*9+phase*2);
  const scale=[.57,1,1.075][j],x=cx+Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**.58*rx*k*scale,z=cz+Math.sign(Math.sin(a))*Math.abs(Math.sin(a))**.58*rz*k*scale;
  const y=j===2?-1.03:top-(j===1?.055:0)+.075*Math.sin(a*3+phase);
  pts.push(x,y,z);
 }
 for(let i=0;i<n;i++){const k=(i+1)%n;idx.push(0,k+1,i+1);
 for(let j=0;j<2;j++){const A=1+j*n+i,B=1+j*n+k,C=A+n,D=B+n;
 idx.push(A,B,C,B,D,C);}}
 const o=meshFrom(pts,idx,m,'Weathered organic peat bank');parent.add(o);return o;
}
// Exposed terrace skirts start *below* the walk surface. Narrow sloping shoulders
// weather the geometric outline without implying extra collision-valid path.
export function dressTerraceEdges(parent,surfaces,stone){
 if(!organicFieldEnabled())return;
 const pts=[],idx=[],slots=[],inside=(x,z)=>surfaces.some(s=>x>s.rect[0]+.001&&x<s.rect[1]-.001&&z>s.rect[2]+.001&&z<s.rect[3]-.001);
 let k=0;
 for(const s of surfaces){
  const [x0,x1,z0,z1]=s.rect,at=z=>typeof s.height==='function'?s.height(z):s.height;
  const edges=[[x0,z0,x1,z0,0,-1],[x1,z0,x1,z1,1,0],[x1,z1,x0,z1,0,1],[x0,z1,x0,z0,-1,0]];
  for(const [x,z,X,Z,ox,oz] of edges){
   const n=Math.ceil(Math.hypot(X-x,Z-z)/1.15);
   for(let i=0;i<n;i++){
    const a=i/n,b=(i+1)/n,px=x+(X-x)*a,pz=z+(Z-z)*a,qx=x+(X-x)*b,qz=z+(Z-z)*b,mx=(px+qx)/2,mz=(pz+qz)/2;
    // Reject shoulders touching a neighbouring route at any sample,
    // including the ramp transition and the unopened shortcut.
    if([.08,.28,.50,.72,.92].some(t=>[.26,.60,1.02,1.48,1.98].some(d=>inside(px+(qx-px)*t+ox*d,pz+(qz-pz)*t+oz*d))))continue;
    const r0=.56+.86*h(i,k),r1=.56+.86*h(i+1,k);
    const y0=at(pz),y1=at(qz),base=pts.length/3;
    pts.push(px,y0-.035,pz,qx,y1-.035,qz,px+ox*r0,y0-.63-.24*h(i,k+1),pz+oz*r0,qx+ox*r1,y1-.63-.24*h(i+1,k+1),qz+oz*r1,px+ox*(r0+.52),y0-2.2,pz+oz*(r0+.52),qx+ox*(r1+.52),y1-2.2,qz+oz*(r1+.52));
    idx.push(base,base+2,base+1,base+1,base+2,base+3,base+2,base+4,base+3,base+3,base+4,base+5);
    if(i%3===1&&!inside(mx+ox*.94,mz+oz*.94))slots.push({x:mx+ox*.96,z:mz+oz*.96,y:at(mz)-.62,s:.42+h(i,k+2)*.28,r:h(i,k+3)*tau});
   }
   k++;
  }
 }
 if(pts.length){const m=stone;m.side=T.DoubleSide;const o=meshFrom(pts,idx,m,'Weathered folded terrace shoulders');parent.add(o);}
 parent.userData.organicEdgeSegments=idx.length/12;
 return slots;
}
let cache,gaugeRockLODCache;
const gaugeRockLODNames=['02_Willow_Shelf','03_Split_Kraft','06_Ferry_Skipper'];
const gaugeRockLODEnabled=()=>new URLSearchParams(globalThis.location?.search||'').get('fieldGaugeRockLOD')==='1';
const triCount=g=>(g.index?.count??g.getAttribute('position')?.count??0)/3;
const exactBounds=(a,b)=>a.min.distanceTo(b.min)<1e-5&&a.max.distanceTo(b.max)<1e-5;
function finiteAttribute(attr,count,size){
 if(!attr||attr.count!==count||attr.itemSize!==size)return false;
 for(let i=0;i<count;i++)if(!Number.isFinite(attr.getX(i))||!Number.isFinite(attr.getY(i))||size===3&&!Number.isFinite(attr.getZ(i)))return false;
 return true;
}
// Preserve the original entry, source size, material/atlas and normalization;
// only replace the three Gauge-only boulder meshes, never other realms.
function loadGaugeRockLOD(variants){
 if(!gaugeRockLODCache){
  gaugeRockLODCache=new GLTFLoader().loadAsync(new URL('./models/scenery/gauge-organic-rock-geometry.glb',import.meta.url).href).then(({scene})=>{
   const geos=new Set(),materials=new Set(),textures=new Set(),lod=new Map();
   scene.traverse(o=>{if(o.isMesh){
    geos.add(o.geometry);
    for(const m of [].concat(o.material??[])){materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}
   }});
   try{
    const originals=new Map(variants.map(a=>[a.name,a]));
    if(variants.length!==3||gaugeRockLODNames.some(n=>!originals.has(n)))throw Error('unrecognized Gauge rock variants');
    scene.updateMatrixWorld(true);let meshes=0;
    scene.traverse(o=>{if(o.isMesh){
     meshes++;
     const a=originals.get(o.name);
     if(!a||lod.has(o.name)||triCount(a.g)!==952||triCount(o.geometry)!==570)throw Error('invalid Gauge rock LOD mesh identity or triangle count');
     // Flatten exactly as the original loader does.
     const g=o.geometry.clone().applyMatrix4(o.matrixWorld);
     lod.set(o.name,g);g.computeBoundingBox();
     if(!exactBounds(g.boundingBox,a.rawBounds))throw Error('Gauge rock LOD bounds changed');
     const p=g.getAttribute('position'),uv=g.getAttribute('uv'),normal=g.getAttribute('normal');
     if(!p?.count||!finiteAttribute(p,p.count,3)||!finiteAttribute(uv,p.count,2)||!finiteAttribute(normal,p.count,3))throw Error('Gauge rock LOD attributes missing or invalid');
     for(let i=0;i<normal.count;i++){
      const n=Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i));
      if(!Number.isFinite(n)||Math.abs(n-1)>.025)throw Error('Gauge rock LOD normal invalid');
     }
     if(g.index&&Array.from(g.index.array).some(i=>!Number.isInteger(i)||i<0||i>=p.count))throw Error('Gauge rock LOD index invalid');
     // Use original bounds rather than candidate-derived size.
     const c=a.rawBounds.getCenter(new T.Vector3());
     g.translate(-c.x,-a.rawBounds.min.y,-c.z);g.computeBoundingBox();
     if(!exactBounds(g.boundingBox,a.g.boundingBox))throw Error('Gauge rock LOD normalized bounds changed');
    }});
    if(meshes!==3||lod.size!==3||gaugeRockLODNames.some(n=>!lod.has(n))||textures.size)throw Error('Gauge rock LOD candidate incomplete or unexpectedly textured');
    return lod;
   }catch(e){for(const g of lod.values())g.dispose();throw e;}
   finally{for(const t of textures)t.dispose();for(const m of materials)m.dispose();for(const g of geos)g.dispose();}
  }).catch(e=>{gaugeRockLODCache=null;throw e;});
 }
 return gaugeRockLODCache;
}
function load(){
 if(!cache){const l=new GLTFLoader();
 cache=Promise.all(['fjarts-kraft-boulders.glb','fjarts-paper-understory.glb','fjarts-paper-reeds.glb'].map(n=>l.loadAsync(new URL('./models/scenery/'+n,import.meta.url).href))).then(files=>{
  const arrays=files.map(({scene})=>{scene.updateMatrixWorld(true);const a=[];scene.traverse(o=>{if(o.isMesh){
   const g=o.geometry.clone().applyMatrix4(o.matrixWorld);g.computeBoundingBox();const box=g.boundingBox,center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());
   if(size.y<.001||Math.max(size.x,size.z)<.001)return;
   const rawBounds=box.clone();g.translate(-center.x,-box.min.y,-center.z);a.push({name:o.name,g,m:o.material,size,rawBounds});
  }});return a;});return {rocks:arrays[0],plants:[...arrays[1],...arrays[2]]};
 }).catch(e=>{cache=null;throw e;});}
 return cache;
}
export async function populateOrganicField(root,mode,rockSlots,plantSlots,legacyRockMeshes=[]){
 if(!organicFieldEnabled())return;
 const requested=mode==='gauge'&&gaugeRockLODEnabled();
 if(mode==='gauge')root.userData.gaugeRockLOD={state:'loading',requested,active:false,mode:'original'};
 try{
  const {rocks,plants}=await load();
  const rockVariants=mode==='gauge'?rocks.filter(a=>/02_|03_|06_/.test(a.name)):rocks;
  let lod=null;
  if(requested)try{lod=await loadGaugeRockLOD(rockVariants);}catch(e){console.warn('Keeping approved original Gauge rock geometry',e);}
  let top=root;while(top.parent)top=top.parent;if(!top.isScene)return;
  const dryPlantMaterials=new Map(),by=new Map();
  function push(key,a,p,fit){if(!by.has(key))by.set(key,{a,slots:[],fit});by.get(key).slots.push(p);}
  rockSlots.forEach((p,i)=>push('rock:'+i%rockVariants.length,rockVariants[i%rockVariants.length],p,'rock'));
  plantSlots.forEach((p,i)=>{
   const a=plants.find(o=>o.name===p.k);if(a)push('plant:'+a.name,a,p,'plant');
  });
  const mat=new T.Matrix4(),q=new T.Quaternion(),axis=new T.Vector3(0,1,0),pos=new T.Vector3(),scale=new T.Vector3();
  for(const [key,{a,slots,fit}] of by){
   let m=a.m;
   if(mode==='gauge'){
    m=a.m.clone();m.color.setHex(fit==='rock'?0xcaa16e:0xc0a276);m.roughness=1;
   }
   const g=fit==='rock'&&lod?lod.get(a.name):a.g;
   const batch=new T.InstancedMesh(g,m,slots.length);batch.name='Organic field '+key;batch.receiveShadow=true;batch.userData.modelAsset='field-organic-kit';if(mode==='gauge'){batch.userData.ajolTintMaterial=true;if(fit==='rock'){batch.userData.gaugeRockLOD=!!lod;batch.userData.gaugeRockVariant=a.name;}}
   slots.forEach((p,i)=>{
    const s=fit==='rock'?p.s/Math.max(a.size.x,a.size.z):Math.min(p.s/a.size.y,(p.k==='moss'?.68:.94)/Math.max(a.size.x,a.size.z));
    scale.set(p.w? p.w/a.size.x:s,p.height?p.height/a.size.y:fit==='rock'?Math.min(s,p.s*.82/a.size.y):s,p.d?p.d/a.size.z:s);
    pos.set(p.x,p.y-(fit==='rock'&&mode==='sluice'?.075:0),p.z);q.setFromAxisAngle(axis,p.r||0);mat.compose(pos,q,scale);batch.setMatrixAt(i,mat);
   });
   batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();root.add(batch);
  }
  legacyRockMeshes.forEach(o=>o.visible=false);
  root.userData.organicDressing={rocks:rockSlots.length,plants:plantSlots.length};
  if(mode==='gauge'){
   const variants=Array.from(by.values()).filter(v=>v.fit==='rock').map(({a,slots})=>({name:a.name,count:slots.length,triangles:triCount(lod?lod.get(a.name):a.g)}));
   root.userData.gaugeRockLOD={state:'ready',requested,active:!!lod,mode:lod?'lod':'original',instances:variants.reduce((n,v)=>n+v.count,0),triangles:variants.reduce((n,v)=>n+v.count*v.triangles,0),variants};
  }
 }catch(e){
  if(mode==='gauge')root.userData.gaugeRockLOD={state:'stock',requested,active:false,mode:'stock',instances:0,triangles:0,variants:[]};
  console.warn('Organic field art retained legacy scenery',e);
 }
}
// Clusters hug shorelines away from the crossing mouths, watch rail and house door.
export function sluiceDressing(root){
 if(!organicFieldEnabled())return;
 const rock=[],plant=[];
 const banks=[[-20,-8,-2,13],[5,19,-5,13]];
 for(const [bi,[x0,x1,z0,z1]] of banks.entries()){
  const ex=bi?1:-1,outer=bi?x1:x0;
  for(let i=0;i<8;i++){
   const z=z0+.65+(z1-z0-1.3)*i/7,x=outer-ex*(.62+h(i,bi)*.46);
   rock.push({x,z,y:-.18,s:1.0+h(i,bi+3)*.85,r:h(i,6)*tau});
   plant.push({x:x-ex*.7,z:z+.42,y:-.015,s:.85+h(i,7)*.34,k:'reed-'+i%3,r:h(i,8)*tau});
   plant.push({x:x-ex*.75,z:z-.55,y:-.015,s:.28+h(i,9)*.29,k:i%3?'fern':'rust',r:h(i,11)*tau});
  }
  for(let i=0;i<5;i++){
    const x=x0+.7+(x1-x0-1.4)*i/4,z=z0+.38;
    if(bi&&x>8.6&&x<15.6)continue; // hut footprint
    rock.push({x,z,y:-.19,s:1.25+h(i,bi+12)*.70,r:h(i,21)*tau});
    plant.push({x:x+.47,z:z+.56,y:.01,s:.29+h(i,22)*.24,k:i%2?'moss':'fern',r:h(i,23)*tau});
  }
  for(let i=0;i<4;i++){
    const x=x0+.8+(x1-x0-1.6)*i/3,z=z1-.42;
    if(!bi&&Math.abs(x+15)<1.5)continue; // landing path
    rock.push({x,z,y:-.18,s:.80+h(i,24)*.75,r:h(i,25)*tau});
    plant.push({x:x+.46,z:z-.48,y:.01,s:.31+h(i,26)*.35,k:i%2?'rust':'sedge',r:h(i,27)*tau});
  }
 }
 // Inner shores, clear of both actual bridges and the watch platform.
 for(const [x,z] of [[-8.7,-1.0],[-11.22,6.0],[-11.16,7.3],[-8.65,12.6],[5.65,-3.2],[5.65,-1.6],[5.65,5.7],[5.65,7.1],[5.65,12.6]]){
  const sx=x<0?-1:1;
  rock.push({x,z,y:-.22,s:1.1+h(z,30)*.54,r:h(z,31)*tau});
  plant.push({x:x+sx*.63,z:z+.31,y:.0,s:.76+h(z,32)*.25,k:'reed-'+Math.floor(h(z,33)*3),r:h(z,34)*tau});
 }
 populateOrganicField(root,'sluice',rock,plant);
}

// Smoothed walking tracks are a visual layer following existing route waypoints.
export function organicPath(parent,m,points,width,y){
 const curve=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,y,z)),false,'centripetal');
 const n=Math.max(10,Math.ceil(curve.getLength()*2.4)),pts=[],indices=[];
 for(let i=0;i<=n;i++){
  const t=i/n,p=curve.getPointAt(t),d=curve.getTangentAt(t),w=width*.5*(.96+.07*Math.sin(t*17)+.04*Math.sin(t*39));
  // Full-width track for continuity, chamfered at the very ends.
  const f=.82+.18*Math.min(1,i/2,(n-i)/2);
  for(const side of [-1,1])pts.push(p.x-d.z*w*f*side,p.y,p.z+d.x*w*f*side);
  if(i){const a=2*(i-1),b=2*i;indices.push(a,b,a+1,a+1,b,b+1);}
 }
 const o=meshFrom(pts,indices,m,'Worn swept winding track');m.side=T.DoubleSide;parent.add(o);return o;
}
