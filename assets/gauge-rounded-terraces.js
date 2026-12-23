// Native route is unchanged. This art-only sculpted perimeter wraps the actual
// union of occupied surfaces in a descending rounded clay shoulder, with
// true curved outer corner arcs instead of intersecting rectangular strips.
import {fieldFlags} from './field-art-flags.js';
import * as T from 'three';
export const gaugeRoundedTerracesEnabled=()=>fieldFlags().get('fieldGaugeRoundedTerraces')==='1';
const at=(s,z)=>typeof s.height==='function'?s.height(z):s.height;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const eq=(a,b)=>a[0]===b[0]&&a[1]===b[1];
const key=p=>p.join(':');
const normal=(a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);return [dz/l,-dx/l];};
const overlap=(r,a,b,c,d)=>b>r[0]+.01001&&a<r[1]-.01001&&d>r[2]+.01001&&c<r[3]-.01001;
const inside=(r,x,z)=>x>=r[0]-1e-7&&x<=r[1]+1e-7&&z>=r[2]-1e-7&&z<=r[3]+1e-7;

// Exact rectilinear union boundary. Every wall edge corresponds to an actual
// occupied surface border, internal joins are never rounded or widened.
function terraceGrid(surfaces){
 const xs=[...new Set(surfaces.flatMap(s=>s.rect.slice(0,2)))].sort((a,b)=>a-b);
 const zs=[...new Set([...surfaces.flatMap(s=>s.rect.slice(2)), -8,4])].sort((a,b)=>a-b);
 const cols=xs.length-1,rows=zs.length-1,owner=(x,z)=>surfaces.findIndex(s=>inside(s.rect,x,z));
 const cells=Array.from({length:rows},(_,j)=>Array.from({length:cols},(_,i)=>owner((xs[i]+xs[i+1])/2,(zs[j]+zs[j+1])/2)));
 return {xs,zs,cols,rows,cells};
}
export function gaugeTerraceContours(surfaces){
 const {xs,zs,cols,rows,cells}=terraceGrid(surfaces);
 const cell=(i,j)=>cells[j]?.[i]??-1,edges=[];
 const push=(a,b,si)=>edges.push({a,b,si});
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const si=cell(i,j);if(si<0)continue;
  const a=[xs[i],zs[j]],b=[xs[i+1],zs[j]],c=[xs[i+1],zs[j+1]],d=[xs[i],zs[j+1]];
  if(cell(i,j-1)<0)push(a,b,si);
  if(cell(i+1,j)<0)push(b,c,si);
  if(cell(i,j+1)<0)push(c,d,si);
  if(cell(i-1,j)<0)push(d,a,si);
 }
 const loops=[],start=new Map(edges.map(e=>[key(e.a),e])),used=new Set();
 for(const e of edges){
  if(used.has(e))continue;
  const loop=[];let cur=e;
  do{
   if(!cur||used.has(cur))return [];
   used.add(cur);loop.push(cur);cur=start.get(key(cur.b));
  }while(cur!==e);
  if(loop.length>=4)loops.push(loop);
 }
 return loops;
}
function clearance(surfaces,bx,bz,v){
 // Preserve a visibly open gap between opposed terraces (even at the locked
 // causeway) and prevent the scenic skirt from ever extending over a route.
 let limit=Infinity;
 for(const s of surfaces){
  const r=s.rect;let lo=-Infinity,hi=Infinity;
  for(const [o,d,a,b] of [[bx,v[0],r[0],r[1]],[bz,v[1],r[2],r[3]]]){
   if(Math.abs(d)<1e-8){if(o<a-1e-7||o>b+1e-7){lo=1;hi=0;break;}continue;}
   const q=(a-o)/d,p=(b-o)/d;lo=Math.max(lo,Math.min(q,p));hi=Math.min(hi,Math.max(q,p));
  }
  if(hi>Math.max(lo,1e-5)+1e-7)limit=Math.min(limit,Math.max(0,lo));
 }
 return limit;
}
function buildSamples(loop,surfaces){
 let dist=0;const samples=[];
 for(let i=0;i<loop.length;i++){
  const edge=loop[i],prior=loop[(i+loop.length-1)%loop.length],next=loop[(i+1)%loop.length];
  const n=normal(edge.a,edge.b),pn=normal(prior.a,prior.b),nn=normal(next.a,next.b);
  const turn=pn[0]*n[1]-pn[1]*n[0],endTurn=n[0]*nn[1]-n[1]*nn[0];
  const len=Math.hypot(edge.b[0]-edge.a[0],edge.b[1]-edge.a[1]),segments=Math.ceil(len/.46);
  const add=(x,z,v,d)=>samples.push({x,z,v,d,si:edge.si,limit:clearance(surfaces,x,z,v)});
  // Convex corners use a true round joint. Previous edge endpoint is first
  // normal; the next arc starts just after it. A concave joint uses the
  // bisector miter to close the contour without overlapping two skirts.
  if(turn>0.5){
   const a=Math.atan2(pn[1],pn[0]);
   for(let k=1;k<=8;k++){
    const theta=a+k*Math.PI/16;
    add(edge.a[0],edge.a[1],[Math.cos(theta),Math.sin(theta)],dist);
   }
  }else if(!i){
   const v=turn<-.5?[pn[0]+n[0],pn[1]+n[1]]:n;
   add(edge.a[0],edge.a[1],v,dist);
  }
  for(let j=1;j<=segments;j++){
   const t=j/segments,bx=edge.a[0]+(edge.b[0]-edge.a[0])*t,bz=edge.a[1]+(edge.b[1]-edge.a[1])*t;
   const v=j===segments&&endTurn<-.5?[n[0]+nn[0],n[1]+nn[1]]:n;
   add(bx,bz,v,dist+t*len);
  }
  dist+=len;
 }
 // Close the seam explicitly. Remove duplicated collinear start/end if any.
 if(samples.length>1&&eq([samples[0].x,samples[0].z],[samples.at(-1).x,samples.at(-1).z])&&eq(samples[0].v,samples.at(-1).v))samples.pop();
 return samples;
}
function makeGeo(pos,uv,col,ind){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(ind);g.computeVertexNormals();return g;
}
function validTri(p,a,b,c,surfaces){
 const A=p.slice(a*3,a*3+3),B=p.slice(b*3,b*3+3),C=p.slice(c*3,c*3+3);
 const [ax,ay,az]=A,[bx,by,bz]=B,[cx,cy,cz]=C;
 const ux=bx-ax,uy=by-ay,uz=bz-az,vx=cx-ax,vy=cy-ay,vz=cz-az;
 if(Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)<1e-8)return 'degenerate';
 if(surfaces.some(s=>overlap(s.rect,Math.min(ax,bx,cx),Math.max(ax,bx,cx),Math.min(az,bz,cz),Math.max(az,bz,cz)))){
  // AABB alone overrejects the quarter-circle at corners. Confirm actual
  // projected triangle intersects native interior via clipping polygon.
  for(const s of surfaces){
   const [x0,x1,z0,z1]=s.rect;
   let polygon=[[ax,az],[bx,bz],[cx,cz]];
   const clip=(axis,bound,sign)=>{
    const out=[];for(let i=0;i<polygon.length;i++){
     const P=polygon[i],Q=polygon[(i+1)%polygon.length],f=(P[axis]-bound)*sign,g=(Q[axis]-bound)*sign;
     if(f>=0)out.push(P);if((f>=0)!==(g>=0)){const t=f/(f-g);out.push([P[0]+(Q[0]-P[0])*t,P[1]+(Q[1]-P[1])*t]);}
    }polygon=out;
   };
   clip(0,x0+.01001,1);clip(0,x1-.01001,-1);clip(1,z0+.01001,1);clip(1,z1-.01001,-1);
   let area=0;for(let i=0;i<polygon.length;i++)area+=polygon[i][0]*polygon[(i+1)%polygon.length][1]-polygon[(i+1)%polygon.length][0]*polygon[i][1];
   if(Math.abs(area)>1e-7)return 'route';
  }
 }
 return 'ok';
}
export function roundedTerraceStrata(root,surfaces,cutbank){
 const mats=new Map();cutbank.traverse(o=>{if(o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material])mats.set(m.name,m);});
 const base=[...mats.entries()].find(([n])=>n.includes('Ochre kraft'))?.[1]??[...mats.values()][0];
 const decks=root.parent?.children.filter(o=>o.isMesh&&Array.isArray(o.material)&&o.geometry?.groups?.length)??[];
 const floor=decks[0]?.material?.[0];
 const loops=gaugeTerraceContours(surfaces);
 // Only consolidate the native drawing surface when all approved floor
 // material maps really loaded and are identical; otherwise retain Pass21.
 if(!base||!floor?.userData.fieldPaper||!loops.length||decks.length!==surfaces.length||decks.some(o=>o.material[0].map!==floor.map||o.material[0].roughnessMap!==floor.roughnessMap||o.material[0].bumpMap!==floor.bumpMap))return null;
 // Rounded shoulder rises from under the exact deck's edge, then drops in a
 // smooth curve; narrow upper lip is visibly sloped and never a new walk deck.
 const topRows=[[0,0,1],[.16,-.007,.99],[.39,-.045,.94],[.61,-.125,.87],[.81,-.255,.81],[.98,-.40,.74]];
 const wallRows=[[.98,0,.98],[1.02,.08,1.12],[1.09,.16,.86],[1.15,.21,1.04],[1.10,.26,.77],[1.22,.36,1.02],[1.16,.40,.76],[1.30,.53,1.04],[1.26,.62,.82],[1.40,.75,1.0],[1.38,.80,.83],[1.48,1,.79]];
 const batch={top:{p:[],u:[],c:[],i:[]},wall:{p:[],u:[],c:[],i:[]}};
 const stats={loops:loops.length,samples:0,convexCorners:0,edges:0,triangles:0,capTriangles:0,excludedSpans:0,degenerate:0,routeRejected:0,capUsesFloor:!!floor.userData.fieldPaper,style:'union perimeter rounded shoulder and layered clay'};
 for(const loop of loops){
  for(let i=0;i<loop.length;i++){const p=loop[(i+loop.length-1)%loop.length],q=loop[i],a=normal(p.a,p.b),b=normal(q.a,q.b);if(a[0]*b[1]-a[1]*b[0]>.5)stats.convexCorners++;}
  const eroded=surfaces.some(q=>q.kind==='pumprock');
  const samples=buildSamples(loop,surfaces);stats.samples+=samples.length;
  const scope=(k,rows)=>{
   const b=batch[k],offset=b.p.length/3,n=rows.length;
   for(const s of samples){
    const height=at(surfaces[s.si],s.z),noise=.56*Math.sin(s.x*.72+s.z*.43)+.25*Math.cos(s.x*.35-s.z*1.17)+.19*Math.sin(s.x*1.89+s.z*1.46),slow=Math.sin(s.x*.31+s.z*.34),width=eroded?Math.max(.39,1.03+.4*slow+.42*noise+.19*Math.sin(2.16*s.x+1.55*s.z)+.095*Math.cos(2.66*s.z-.87*s.x)):1.1+.14*slow+.08*noise;
    // Keep the two approaches free of the visual shoulder, even below the bridge.
    const apron=eroded&&Math.abs(s.x-.6)<1.47&&(Math.abs(s.z+1.6)<.03||Math.abs(s.z+11)<.03);
    for(let j=0;j<n;j++){
     const [rad,row,tone]=rows[j];
     const max=Math.max(.0,Math.min(Infinity,s.limit*(k==='top'?.32:.39))),radius=Math.min(rad*(apron?.25:width)*(eroded&&k==="wall"?1+.085*Math.sin(13*row+noise)*Math.sin(row*3.14159):1),max);
     // Crest has the same limit on both sides of material split.
     const reach=k==='wall'&&j===0?Math.min(radius,s.limit*.32):radius;
     const x=s.x+s.v[0]*reach,z=s.z+s.v[1]*reach;
     // Continuous row elevations shared by top and wall; material seam sits
     // at the rounded crest, not the native rectangular outline.
     const span=Math.max(.38,height+(surfaces.some(q=>q.kind==="pumprock")?7.7:3.70)-.40),sag=k==='wall'?(eroded?.31:.05)*noise*Math.sin(Math.PI*row):0;
     const y=k==='top'?height+row:height-.40-span*row+sag;
     b.p.push(x,y,z);b.u.push(k==='top'?x/4:s.d/4,k==='top'?z/4:y/3.8);
     const t=tone*(1+(k==='wall'?(eroded?.154:.075):(eroded?.068:.026))*noise);
     if(k==='top'&&j===0)b.c.push(1,1,1);else b.c.push(t,t*(k==='top'?.99:.94),t*(k==='top'?.95:.86));
    }
   }
   for(let i=0;i<samples.length;i++)for(let j=0;j<n-1;j++){
    const a=offset+i*n+j,b0=offset+((i+1)%samples.length)*n+j,c=a+1,d=b0+1;
    for(const tri of [[a,b0,c],[b0,d,c]]){
     const valid=validTri(b.p,...tri,surfaces);
     if(valid==='ok')b.i.push(...tri);
     else if(valid==='route')stats.routeRejected++;
     else stats.degenerate++;
    }
   }
  };
  scope('top',topRows);scope('wall',wallRows);
 }
 if(!batch.top.i.length||!batch.wall.i.length)return null;
 // Weld shoulder vertices to a complete re-tessellation of the exact native
 // top surfaces. This avoids a tiny antialias/T-junction crack at the old
 // sharp rectangle edge, without trimming any of the navigable floor.
 const shoulderIndexCount=batch.top.i.length,originalVertices=batch.top.p.length/3;
 const b=batch.top,lookup=new Map(),weld={p:[],u:[],c:[],i:[]};
 const vertex=(x,y,z,r=1,g=1,bl=1)=>{
  const k=[x,y,z].map(v=>Math.round(v*1e6)).join(':');if(lookup.has(k))return lookup.get(k);
  const id=weld.p.length/3;lookup.set(k,id);weld.p.push(x,y,z);weld.u.push(x/4,z/4);weld.c.push(r,g,bl);return id;
 };
 const mapping=[];
 for(let i=0;i<originalVertices;i++)mapping.push(vertex(...b.p.slice(i*3,i*3+3),...b.c.slice(i*3,i*3+3)));
 for(let i=0;i<b.i.length;i+=3){const [a,c,d]=b.i.slice(i,i+3).map(j=>mapping[j]);if(a!==c&&c!==d&&d!==a)weld.i.push(a,c,d);}
 stats.shoulderTriangles=weld.i.length/3;
 const grid=terraceGrid(surfaces);
 for(let j=0;j<grid.rows;j++)for(let i=0;i<grid.cols;i++){
  const si=grid.cells[j][i];if(si<0)continue;
  const s=surfaces[si],x0=grid.xs[i],x1=grid.xs[i+1],z0=grid.zs[j],z1=grid.zs[j+1],
   perimeter=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]],mid=vertex((x0+x1)/2,at(s,(z0+z1)/2),(z0+z1)/2);
  for(let k=0;k<4;k++){
   const a=perimeter[k],c=perimeter[(k+1)%4],segments=Math.ceil(Math.hypot(c[0]-a[0],c[1]-a[1])/.46);
   let prev=vertex(a[0],at(s,a[1]),a[1]);
   for(let l=1;l<=segments;l++){const t=l/segments,x=a[0]+(c[0]-a[0])*t,z=a[1]+(c[1]-a[1])*t,id=vertex(x,at(s,z),z);
    weld.i.push(mid,id,prev);prev=id;
   }
  }
 }
 stats.nativeTopTriangles=weld.i.length/3-stats.shoulderTriangles;
 batch.top=weld;
 const tm=floor.clone();tm.side=T.DoubleSide;tm.vertexColors=true;tm.roughness=1;
 const wm=base.clone();wm.side=T.DoubleSide;wm.vertexColors=true;wm.roughness=1;
 // Use the original floor material's existing references if loaded, and
 // its procedural fallback otherwise. No additional texture download.
 for(const [k,b,m,name] of [['top',batch.top,tm,'Assfall | continuous rounded clay shoulder'],['wall',batch.wall,wm,'Assfall | rounded mineral strata']]){
  const g=makeGeo(b.p,b.u,b.c,b.i),mesh=new T.Mesh(g,m);mesh.name=name;mesh.receiveShadow=true;mesh.castShadow=false;mesh.raycast=()=>{};mesh.userData.artOnly=true;if(k==='top')mesh.userData.shoulderTriangles=stats.shoulderTriangles;root.add(mesh);
 }
 // Preserve native wall objects and native mesh raycasting; suppress only
 // the original top material draws, since the same exact-height playable
 // floor is now tiled into the continuous top mesh.
 for(const deck of decks){
  deck.material[0].visible=false;
  // Old vertical walls meet the top at an exact coplanar boundary; their
  // rasterized top edge leaves a dotted seam. Hide their draw only, retain
  // the unchanged mesh geometry and collision/raycast contract.
  const hiddenWall=deck.material[1].clone();hiddenWall.visible=false;deck.material=[deck.material[0],hiddenWall];
 }
 stats.hiddenNativeTops=decks.length;stats.hiddenNativeWalls=decks.length;stats.triangles=batch.wall.i.length/3;stats.capTriangles=stats.shoulderTriangles;stats.edges=stats.samples;
 root.userData.gaugeRoundedTerraces=stats;return stats;
}
