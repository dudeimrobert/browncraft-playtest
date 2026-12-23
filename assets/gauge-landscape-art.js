// Optional Assfall field scenery. New geological shapes and dry variants of
// approved trees are kept outside every authored walk surface (including the
// locked shortcut). No changes to gaugeGround/collision/puzzle.
import * as T from 'three';
import {gaugeRoundedTerracesEnabled,roundedTerraceStrata} from './gauge-rounded-terraces.js';
import {gaugeEdgeRealismEnabled,scallopedTerraceStrata} from './gauge-edge-realism.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
export const gaugeLandscapeEnabled=()=>new URLSearchParams(globalThis.location?.search||'').get('fieldGaugeLandscape')==='1';
export const gaugeRefinedCliffsEnabled=()=>new URLSearchParams(globalThis.location?.search||'').get('fieldGaugeCliffsRefined')==='1';
let loader;const cache=new Map(),tau=Math.PI*2;
const hash=(i,k=0)=>{const n=Math.sin(i*127.1+k*311.7)*43758.5453;return n-Math.floor(n);};
const attached=g=>{let root=g;while(root.parent)root=root.parent;return root.isScene;};
function glb(name){
 if(!loader)loader=new GLTFLoader();
 if(!cache.has(name))cache.set(name,loader.loadAsync(new URL('./models/scenery/'+name+'.glb',import.meta.url).href).then(x=>{x.scene.updateMatrixWorld(true);return x.scene;}).catch(e=>{cache.delete(name);throw e;}));
 return cache.get(name);
}
function overlaps(rect,x,z,rx,rz,pad=0){return x+rx+pad>rect[0]&&x-rx-pad<rect[1]&&z+rz+pad>rect[2]&&z-rz-pad<rect[3];}
function footprint(width,depth,yaw){
 const c=Math.abs(Math.cos(yaw)),s=Math.abs(Math.sin(yaw));return [(width*c+depth*s)/2,(width*s+depth*c)/2];
}
function placement(surfaces,x,z,w,d,r,pad=.16){
 const [rx,rz]=footprint(w,d,r);
 return !surfaces.some(s=>overlaps(s.rect,x,z,rx,rz,pad));
}
function actualBounds(bounds,p){
 const c=Math.cos(p.r),s=Math.sin(p.r),xs=[],zs=[];
 for(const x of [bounds.min.x*p.w,bounds.max.x*p.w])for(const z of [bounds.min.z*p.d,bounds.max.z*p.d]){xs.push(p.x+x*c+z*s);zs.push(p.z-x*s+z*c);}
 return [Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)];
}
function clears(surfaces,bb,pad=.12){return !surfaces.some(({rect:r})=>bb[1]+pad>r[0]&&bb[0]-pad<r[1]&&bb[3]+pad>r[2]&&bb[2]-pad<r[3]);}
function batches(root,model,slots,label){
 if(!slots.length)return;
 model.updateWorldMatrix(true,true);const inv=model.matrixWorld.clone().invert(),meshParts=[];
 model.traverse(o=>{if(o.isMesh)meshParts.push({geo:o.geometry,m:o.material,mat:inv.clone().multiply(o.matrixWorld)});});
 const pos=new T.Vector3(),rotation=new T.Quaternion(),scale=new T.Vector3(),axis=new T.Vector3(0,1,0),local=new T.Matrix4();
 for(const [i,p] of meshParts.entries()){
  const b=new T.InstancedMesh(p.geo,p.m,slots.length);b.name=label+' | layer '+i;b.receiveShadow=true;b.castShadow=false;b.userData.modelAsset=label;
  for(const [j,s] of slots.entries()){
   pos.set(s.x,s.y,s.z);rotation.setFromAxisAngle(axis,s.r||0);scale.set(s.w,s.h,s.d);
   local.compose(pos,rotation,scale).multiply(p.mat);b.setMatrixAt(j,local);
  }
  b.instanceMatrix.needsUpdate=true;b.computeBoundingSphere();root.add(b);
 }
}
function ridges(surfaces){
 // Authored rows, not a ring of identical boulders. Darker, taller weathered
 // escarpments frame the north; shorter shelves ground the southern drop.
 const raw=[
  [-43,-25,13,9.6,9,-.21],[-32,-26,11,10.8,10,.13],[-23,-26.8,12,9.1,9,-.15],[-13.8,-27.5,12,12.3,9,.18],[-4,-28.5,13,10.1,10,-.14],[7,-29,14,12,10,.08],[18,-28.3,12,10.1,10,-.22],[29,-27.1,13,11.3,10,.19],[40,-27,14,8.6,10,.02],
  [-36,-17,10,7.1,10,.21],[-26,-18.5,10,8.3,7,-.12],[22.5,-21,9,7.5,7,.10],[34,-17.5,13,7.9,10,-.18],
  [-34,22,10,5.0,8,.12],[-22.8,22.4,9,4.2,8,-.22],[-12,24,12,4.7,8,.05],[0,22.1,11,4.3,7,-.15],[11.8,25,12,5.4,8,.16],[24,22.3,10,4.5,9,-.20],[35,23,12,5.3,10,.12],
  [-31,7,11,5.8,9,-.14],[28,0,10,6.6,9,.03],[28,11,10,5.2,9,.18]
 ];
 return raw.map(([x,z,w,h,d,r],i)=>({x,z,w,h,d,r,y:-3.72,v:i%3})).filter(p=>placement(surfaces,p.x,p.z,p.w,p.d,p.r,.3));
}
function cutbanks(surfaces){
 const out=[];let seed=0;
 for(const s of surfaces){
  const [x0,x1,z0,z1]=s.rect,at=z=>typeof s.height==='function'?s.height(z):s.height;
  for(const [x,z,X,Z,nx,nz] of [[x0,z0,x1,z0,0,-1],[x1,z0,x1,z1,1,0],[x1,z1,x0,z1,0,1],[x0,z1,x0,z0,-1,0]]){
   const length=Math.hypot(X-x,Z-z),count=Math.ceil(length/5.4);
   for(let j=0;j<count;j++){
    const q=(j+.5)/count,edgeX=x+(X-x)*q,edgeZ=z+(Z-z)*q;
    const w=length/count*(1.03+.16*hash(seed,1)),d=1.50+.72*hash(seed,2),r=Math.atan2(nx,nz);
    const centerX=edgeX+nx*(d/2+.055),centerZ=edgeZ+nz*(d/2+.055);
    const dz=(Math.abs(nz)>.5?0:w/2),top=Math.min(at(edgeZ-dz),at(edgeZ+dz))-.37-.24*hash(seed,3);
    const p={x:centerX,z:centerZ,w,d,h:Math.max(2.4,top+3.72),y:-3.72,r};seed++;
    if(!placement(surfaces,p.x,p.z,w,d,r,.015))continue;
    out.push(p);
   }
  }
 }
 return out;
}
// Continuous stepped clay face along the real terrace boundary. The lip
// stays below the authored ground and every extruded sample lies outside
// all other current/future route rectangles. Model cutbanks sit in front of
// the same layers, not as isolated columns pasted onto a flat wall.
function terraceStrata(root,surfaces,cutbank){
 const mats=new Map();cutbank.traverse(o=>{if(o.isMesh){const ms=Array.isArray(o.material)?o.material:[o.material];for(const m of ms)mats.set(m.name,m);}});
 const choose=(word,fallback)=>[...mats.entries()].find(([n])=>n.includes(word))?.[1]??fallback;
 const first=[...mats.values()][0];
 const palette=['Muted orange','Ochre kraft','Russet compression','Dust pale','Ochre kraft','Muted orange'].map(n=>choose(n,first));
 const rows=[0,.17,.205,.42,.46,.72,1],extr=[.012,.30,.34,.74,.77,1.13,1.51];
 const p=palette.map(()=>[]),uv=palette.map(()=>[]);let edges=0;
 for(const [si,s] of surfaces.entries()){
  const [x0,x1,z0,z1]=s.rect,at=z=>typeof s.height==='function'?s.height(z):s.height;
  for(const [ei,[x,z,X,Z,nx,nz]] of [[x0,z0,x1,z0,0,-1],[x1,z0,x1,z1,1,0],[x1,z1,x0,z1,0,1],[x0,z1,x0,z0,-1,0]].entries()){
   const len=Math.hypot(X-x,Z-z),n=Math.ceil(len/.72);
   const vertex=(i,j)=>{
    const t=i/n,bx=x+(X-x)*t,bz=z+(Z-z)*t,height=at(bz),k=si*17+ei*2;
    const r=extr[j]*(.82+.23*Math.sin(t*len*.85+k)+.10*Math.sin(t*len*2.25+k));
    const top=height-.025,bottom=-3.71,wig= Math.sin(t*len*1.17+k)*.075*Math.sin(rows[j]*Math.PI);
    return [bx+nx*r,top+(bottom-top)*rows[j]+wig,bz+nz*r];
   };
   for(let i=0;i<n;i++){
    const safe=Array.from({length:7},(_,j)=>[vertex(i,j),vertex(i+1,j)]).flat().every(([px,py,pz])=>!surfaces.some(o=>o!==s&&px>o.rect[0]+.01&&px<o.rect[1]-.01&&pz>o.rect[2]+.01&&pz<o.rect[3]-.01));
    if(!safe)continue;
    edges++;
    for(let j=0;j<6;j++){
     const A=vertex(i,j),B=vertex(i+1,j),C=vertex(i,j+1),D=vertex(i+1,j+1);
     for(const v of [A,B,C,B,D,C]){p[j].push(...v);uv[j].push((Math.abs(nx)>.5?v[2]:v[0])/5.0,v[1]/3.8);}
    }
   }
  }
 }
 for(let i=0;i<palette.length;i++){
  if(!p[i].length||!palette[i])continue;
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p[i],3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv[i],2));geo.computeVertexNormals();
  const m=palette[i].clone();m.side=T.DoubleSide;m.roughness=1;
  const o=new T.Mesh(geo,m);o.receiveShadow=true;o.name='Continuous eroded terrace strata '+i;root.add(o);
 }
 return edges;
}
// Curved eroded terrace face: same route surface and skirt-only footprint,
// but coherent sagging mineral strata with a continuous shaded clay skin.
// Shared vertices average normals instead of leaving faceted strip joints.
export function refinedTerraceStrata(root,surfaces,cutbank){
 const mats=new Map();cutbank.traverse(o=>{if(o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material])mats.set(m.name,m);});
 const base=[...mats.entries()].find(([n])=>n.includes('Ochre kraft'))?.[1]??[...mats.values()][0];
 const rows=[0,.13,.27,.291,.44,.60,.626,.81,1],extr=[.012,.16,.32,.34,.54,.79,.81,1.10,1.51],pos=[],uv=[],color=[],index=[],triOwners=[];
 let edges=0,unsafe=0,retained=0;
 for(const [si,s] of surfaces.entries()){
  const [x0,x1,z0,z1]=s.rect,at=z=>typeof s.height==='function'?s.height(z):s.height;
  for(const [ei,[x,z,X,Z,nx,nz]] of [[x0,z0,x1,z0,0,-1],[x1,z0,x1,z1,1,0],[x1,z1,x0,z1,0,1],[x0,z1,x0,z0,-1,0]].entries()){
   const len=Math.hypot(X-x,Z-z),n=Math.ceil(len/.65),k=si*17+ei*2,grid=[];
   for(let i=0;i<=n;i++){
    const t=i/n,bx=x+(X-x)*t,bz=z+(Z-z)*t,top=at(bz)-.025,bottom=-3.71;
    for(let j=0;j<rows.length;j++){
     const h=rows[j],sag=(.072*Math.sin(t*len*.49+k)+.038*Math.cos(t*len*1.18-k))*Math.sin(h*Math.PI);
     const row=THREEclamp(h+sag,0,1);
     // Coherent vertical runnels and irregular radial shoulders, no jagged
     // high-frequency shape jitter; width remains in original safe envelope.
     const flute=Math.pow(.5+.5*Math.cos(t*len*1.26+k+h*.8),5);
     const radial=extr[j]*(.82+.19*Math.sin(t*len*.72+k)+.09*Math.sin(t*len*2.05+k)-.17*flute*Math.sin(h*Math.PI));
     const px=bx+nx*radial,pz=bz+nz*radial,py=top+(bottom-top)*row;
     const seamStrength=.48+.43*Math.sin(t*len*.48+k+j*.7);
     const tint=1+.075*Math.sin(t*len*.39+k)+.064*Math.cos(t*len*1.29+k+h)-.10*flute;
     const tone=([1.12,1.04,1.11,.96-.20*Math.max(0,seamStrength),1.17,.98,1.0-.17*Math.max(0,seamStrength),1.12,.86][j])*tint;
     grid.push({p:[px,py,pz],uv:[(Math.abs(nx)>.5?pz:px)/5,py/3.8],c:[tone*(1.03+.025*Math.sin(h*9)),tone*(.98+.025*Math.cos(h*8)),tone*(.92+.055*Math.sin(h*7+k))]});
    }
   }
   const local=pos.length/3,cols=rows.length;
   for(const v of grid){pos.push(...v.p);uv.push(...v.uv);color.push(...v.c);}
   for(let i=0;i<n;i++){
    const span=grid.slice(i*cols,(i+2)*cols);
    const minX=Math.min(...span.map(v=>v.p[0])),maxX=Math.max(...span.map(v=>v.p[0])),minZ=Math.min(...span.map(v=>v.p[2])),maxZ=Math.max(...span.map(v=>v.p[2]));
    // Conservative continuous AABB check, not just vertex sampling, prevents
    // any triangle clipping the neighbouring route/ramp/locked shortcut.
    if(surfaces.some(o=>o!==s&&maxX>o.rect[0]+.01&&minX<o.rect[1]-.01&&maxZ>o.rect[2]+.01&&minZ<o.rect[3]-.01)){unsafe++;continue;}
    edges++;
    for(let j=0;j<cols-1;j++){const A=local+i*cols+j,B=A+cols,C=A+1,D=B+1;index.push(A,B,C,B,D,C);triOwners.push(si,si);retained+=2;}
   }
  }
 }
 if(index.length&&base){
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('color',new T.Float32BufferAttribute(color,3));geo.setIndex(index);geo.computeVertexNormals();
  const m=base.clone();m.side=T.DoubleSide;m.roughness=1;m.vertexColors=true;
  const mesh=new T.Mesh(geo,m);mesh.name='Continuous refined eroded terrace';mesh.receiveShadow=true;mesh.userData.triOwners=triOwners;root.add(mesh);
 }
 return {edges,triangles:retained,excludedSpans:unsafe,vertices:pos.length/3};
}
const THREEclamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function floraSlots(surfaces){
 const row=[
  [-24.4,12,4.4],[-24.8,5.3,5.2],[-21.8,.1,4.8],[-19.2,-5.7,5.7],[-12.3,-8.4,5.1],[-6.1,-9.5,4.4],
  [6.8,-8.4,5.3],[8.6,-4.8,4.7],[9.2,1.4,4.1],[20,-5.5,5.8],[20.8,1.4,4.3],[20.2,11.8,4.6],
  [9.3,14.7,4.1],[-1.4,14.4,4.7],[-8.1,14.8,3.9],[-24.8,17.5,5.5],[-21,-18.3,6.0],[-9.8,-19.8,5.3],[3.1,-20.1,5.5],[15.7,-21,5.7]
 ];
 const trees=[],scrub=[];
 for(const [i,[x,z,h]] of row.entries()){
  // Uniform whole model height; tree normalized width/depth fit checked after
  // extraction. Conservative footprint is 0.85 of height on both axes.
  const r=(hash(i,9)-.5)*1.1;
  if(!placement(surfaces,x,z,h*.85,h*.85,r,.35))continue;
  trees.push({x,z,y:-3.72,w:h,h,d:h,r,v:i%3});
  for(let j=0;j<4;j++){
   const a=(j/4+hash(i,j+10)*.15)*tau,dist=.85+hash(i,j+11)*1.05;
   const px=x+Math.cos(a)*dist,pz=z+Math.sin(a)*dist,s=.34+hash(i,j+12)*.54,rr=hash(i,j+14)*tau;
   if(placement(surfaces,px,pz,s*1.4,s*1.4,rr,.2))scrub.push({x:px,z:pz,y:-3.70,w:s,h:s,d:s,r:rr,v:(i+j)%3});
  }
 }
 // Smaller plants on existing unwalkable ravine floor, away from all routes.
 for(let i=0;i<65;i++){
  const x=-26+hash(i,51)*49,z=-19+hash(i,52)*37,s=.22+hash(i,53)*.44,r=hash(i,54)*tau;
  if(placement(surfaces,x,z,s*1.5,s*1.5,r,.26))scrub.push({x,z,y:-3.70,w:s,h:s,d:s,r,v:i%3});
 }
 return {trees,scrub};
}
export function mountGaugeLandscape(group,surfaces,horizonFallback){
 if(!gaugeLandscapeEnabled())return null;
 const rid=ridges(surfaces),banks=cutbanks(surfaces).filter(q=>!surfaces.some(s=>s.kind==="mill")||q.z< -9||q.z> -1||q.x< -9||q.x>11),plants=floraSlots(surfaces);
 const names=['gauge-ridge-a','gauge-ridge-b','gauge-ridge-c','gauge-cutbank'],requested=gaugeRefinedCliffsEnabled();
 // Refined four-part kit loads atomically. A missing or malformed single
 // part restores the already approved Pass07 art and original strata.
 const validate=models=>{
  for(const model of models){const bb=new T.Box3().setFromObject(model),expected=[-.5,0,-.5,.5,1,.5],actual=[...bb.min.toArray(),...bb.max.toArray()];if(actual.some((n,i)=>!Number.isFinite(n)||Math.abs(n-expected[i])>.0002))throw Error('Refined cliff bounds contract');}
  return models;
 };
 const previous=()=>Promise.all(names.map(glb)).then(models=>({models,refined:false}));
 const ready=requested?Promise.all(names.map(n=>glb(n+'-refined'))).then(validate).then(models=>({models,refined:true})).catch(e=>{console.warn('Refined cliff kit unavailable; retaining approved landscape',e);return previous();}):previous();
 const rock=ready.then(({models,refined})=>{
  if(!attached(group))return false;
  const layer=new T.Group();layer.name='Sculpted Assfall strata';group.add(layer);
  for(let i=0;i<3;i++)batches(layer,models[i],rid.filter(p=>p.v===i),'Assfall ridge '+i);
  const faceted=group.getObjectByName('Weathered folded terrace shoulders');
  const strataStats=refined?(gaugeRoundedTerracesEnabled()?roundedTerraceStrata(layer,surfaces,models[3]):null)??(gaugeEdgeRealismEnabled()?scallopedTerraceStrata(layer,surfaces,models[3]):null)??refinedTerraceStrata(layer,surfaces,models[3]):null;
  const strataEdges=strataStats?.edges??terraceStrata(layer,surfaces,models[3]);
  if(faceted&&strataEdges>0)faceted.visible=false;
  batches(layer,models[3],banks,'Assfall cutbank');
  horizonFallback.visible=false;
  group.userData.gaugeCliffs={ridge:rid.length,cutbanks:banks.length,strataEdges,requested,refined,strataStats,slots:[...rid,...banks]};
  return true;
 }).catch(e=>{console.warn('Keeping original Gauge horizon',e);return false;});
 const vegetation=glb('gauge-dry-flora').then(model=>{
  if(!attached(group))return false;
  for(const type of ['tree','scrub'])for(let i=0;i<3;i++)if(!model.getObjectByName('dry-'+type+'-'+i))throw Error('Missing dry '+type+' '+i);
  const layer=new T.Group();layer.name='Dry Assfall paper vegetation';group.add(layer);
  const kept={trees:0,scrub:0,slots:[]};
  for(const [type,slots] of [['tree',plants.trees],['scrub',plants.scrub]])for(let i=0;i<3;i++){
   const node=model.getObjectByName('dry-'+type+'-'+i);
   if(!node)throw Error('Missing dry '+type+' '+i);
   // Enforce actual variant footprint rather than assumed proportions.
   node.updateWorldMatrix(true,true);
   const bounds=new T.Box3().setFromObject(node),size=bounds.getSize(new T.Vector3());
   const q=slots.filter(p=>(!surfaces.some(s=>s.kind==="pumprock")||p.z< -12||p.z>1||p.x< -16||p.x>13)&&p.v===i&&clears(surfaces,actualBounds(bounds,p)));
   batches(layer,node,q,'Assfall dry '+type+' '+i);
   kept[type==='tree'?'trees':'scrub']+=q.length;kept.slots.push(...q.map(p=>({...p,actualBounds:actualBounds(bounds,p)})));
  }
  group.userData.gaugeFlora=kept;return true;
 }).catch(e=>{console.warn('Keeping existing dry Gauge understory',e);return false;});
 return {ready:Promise.all([rock,vegetation])};
}
