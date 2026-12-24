// Small builder for the expansion sites. Pieces are baked and merged per material, so an area costs a handful of draws.
// Texture sheets are the approved field-site ones. If a sheet fails to load the flat colour stays.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const SHEET={kraft:['sluice-v3-kraft.jpg',1.6],corrugation:['sluice-v3-corrugation.jpg',1.5],rust:['sluice-v3-rust.jpg',1.8],jade:['sluice-v3-jade.jpg',1.8],brass:['sluice-v3-brass.jpg',1.5],wood:['sluice-plank-v3-albedo.png',2.2],wet:['sluice-v3-waterlogged.jpg',2],moss:['sluice-v3-moss.jpg',1.6],peat:['sluice-v3-peat.jpg',4.2],clay:['gauge-dry-clay-albedo.png',2.6],path:['gauge-swept-path-albedo.png',3.6]};
const HALF=Math.PI/2;
// A box with softened edges. Face normals run into the bevel, so each edge catches light without a second material.
function softBox(w,h,d,b){
 const H=[w/2,h/2,d/2],pos=[],nor=[],v=(s,a)=>{const p=[0,0,0],n=[0,0,0];for(let i=0;i<3;i++)p[i]=s[i]*(H[i]-(i===a?0:b));n[a]=s[a];return [p,n];};
 const tri=(a,b,c)=>{const [p,q,r]=[a[0],b[0],c[0]],u=q.map((e,i)=>e-p[i]),t=r.map((e,i)=>e-p[i]),x=[u[1]*t[2]-u[2]*t[1],u[2]*t[0]-u[0]*t[2],u[0]*t[1]-u[1]*t[0]],m=a[1].map((e,i)=>e+b[1][i]+c[1][i]),k=x[0]*m[0]+x[1]*m[1]+x[2]*m[2]>0?[a,b,c]:[a,c,b];for(const [P,N] of k){pos.push(...P);nor.push(...N);}};
 for(let a=0;a<3;a++){const i=(a+1)%3,j=(a+2)%3;for(const s of [-1,1]){const c=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([m,n])=>{const q=[0,0,0];q[a]=s;q[i]=m;q[j]=n;return v(q,a);});tri(c[0],c[1],c[2]);tri(c[0],c[2],c[3]);}
  for(const m of [-1,1])for(const n of [-1,1]){const q=e=>{const z=[0,0,0];z[a]=e;z[i]=m;z[j]=n;return z;},A=v(q(-1),i),B=v(q(1),i),C=v(q(1),j),D=v(q(-1),j);tri(A,B,C);tri(A,C,D);}}
 for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1])tri(v([x,y,z],0),v([x,y,z],1),v([x,y,z],2));
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));return g;
}
// Contact shading, worked out once from a coarse occupancy grid of the site's own pieces and kept in vertex colour.
const DIRS=[];for(let x=-1;x<2;x++)for(let y=-1;y<2;y++)for(let z=-1;z<2;z++)if(x||y||z){const l=Math.hypot(x,y,z);DIRS.push([x/l,y/l,z/l]);}
function shadeContacts(geos,cell=.24){
 const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const g of geos){const p=g.attributes.position.array;for(let i=0;i<p.length;i++){const a=i%3;if(p[i]<lo[a])lo[a]=p[i];if(p[i]>hi[a])hi[a]=p[i];}}
 const n=lo.map((v,a)=>Math.ceil((hi[a]-v)/cell)+3);while(n[0]*n[1]*n[2]>6e6){cell*=1.25;for(let a=0;a<3;a++)n[a]=Math.ceil((hi[a]-lo[a])/cell)+3;}
 const grid=new Uint8Array(n[0]*n[1]*n[2]),at=(x,y,z)=>{const i=((x-lo[0])/cell|0)+1,j=((y-lo[1])/cell|0)+1,k=((z-lo[2])/cell|0)+1;return i<0||j<0||k<0||i>=n[0]||j>=n[1]||k>=n[2]?-1:i+n[0]*(j+n[1]*k);};
 for(const g of geos){const p=g.attributes.position.array;for(let i=0;i<p.length;i+=9){
  const ax=p[i],ay=p[i+1],az=p[i+2],ux=p[i+3]-ax,uy=p[i+4]-ay,uz=p[i+5]-az,vx=p[i+6]-ax,vy=p[i+7]-ay,vz=p[i+8]-az,m=Math.max(1,Math.ceil(Math.max(Math.hypot(ux,uy,uz),Math.hypot(vx,vy,vz))/cell*1.2));
  for(let a=0;a<=m;a++)for(let b=0;b<=m-a;b++){const c=at(ax+ux*a/m+vx*b/m,ay+uy*a/m+vy*b/m,az+uz*a/m+vz*b/m);if(c>=0)grid[c]=1;}}}
 for(const g of geos){const p=g.attributes.position.array,q=g.attributes.normal.array,c=g.attributes.color.array;
  for(let i=0;i<p.length;i+=3){const nx=q[i],ny=q[i+1],nz=q[i+2],x=p[i]+nx*cell*1.45,y=p[i+1]+ny*cell*1.45,z=p[i+2]+nz*cell*1.45;let hit=0,all=0;
   for(const [dx,dy,dz] of DIRS){const w=dx*nx+dy*ny+dz*nz;if(w<.15)continue;all+=w;for(let t=0;t<5;t++){const e=at(x+dx*cell*t,y+dy*cell*t,z+dz*cell*t);if(e>=0&&grid[e]){hit+=w*(1-t/6);break;}}}
   const v=1-.5*Math.min(1,hit/(all||1)*1.15);c[i]*=v;c[i+1]*=v*(.97+.03*v);c[i+2]*=v*(.93+.07*v);}}
}
export function createKit(name){
 const root=new T.Group();root.name=name;
 const owned=new Set(),batches=new Map(),mats=new Map();let dead=false,seed=7919,shade=3571;
 const own=o=>(owned.add(o),o);
 const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 // mat(sheet or null, colour). One material per pair.
 const mat=(sheet,color=0xffffff,extra={})=>{
  const id=[sheet,color,JSON.stringify(extra)].join();if(mats.has(id))return mats.get(id);
  const m=own(new T.MeshStandardMaterial({color,roughness:.94,metalness:0,vertexColors:true,...extra}));m.userData.scale=SHEET[sheet]?.[1]||2;mats.set(id,m);
  if(SHEET[sheet]&&typeof document!=='undefined')new T.TextureLoader().loadAsync(new URL('./models/scenery/field-textures/'+SHEET[sheet][0],import.meta.url).href).then(t=>{
   if(dead){t.dispose();return;}own(t);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;m.map=t;m.needsUpdate=true;
  }).catch(()=>{});
  return m;
 };
 const glow=(color,i=1)=>mat(null,color,{emissive:color,emissiveIntensity:i});
 const E=new T.Euler(),Q=new T.Quaternion(),P=new T.Vector3(),S=new T.Vector3(),M=new T.Matrix4();
 let target=root;
 const put=(g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>{
  g.applyMatrix4(M.compose(P.set(x,y,z),Q.setFromEuler(E.set(rx,ry,rz)),S.set(sx,sy,sz)));
  const flat=g.index?g.toNonIndexed():g;if(flat!==g)g.dispose();
  for(const k of Object.keys(flat.attributes))if(k!=='position'&&k!=='normal')flat.deleteAttribute(k);
  // Every piece is cut from a slightly different sheet.
  shade=(Math.imul(1664525,shade)+1013904223)>>>0;const v=.86+.24*shade/4294967296,h=((shade>>>8&255)/255-.5)*.07,c=new Float32Array(flat.attributes.position.count*3);for(let i=0;i<c.length;i+=3){c[i]=v*(1+h);c[i+1]=v;c[i+2]=v*(1-h);}flat.setAttribute('color',new T.BufferAttribute(c,3));
  if(!batches.has(target))batches.set(target,new Map());const b=batches.get(target);if(!b.has(m))b.set(m,[]);b.get(m).push(flat);
 };
 const box=(m,x,y,z,w,h,d,ry=0,rx=0,rz=0)=>{const lo=Math.min(w,h,d),hi=Math.max(w,h,d);put(lo<.045||hi<.3?new T.BoxGeometry(w,h,d):softBox(w,h,d,Math.min(.045,lo*.2)),m,x,y,z,rx,ry,rz);};
 const cyl=(m,x,y,z,r,h,r2=r,n=18,rx=0,rz=0)=>put(new T.CylinderGeometry(r2,r,h,n),m,x,y,z,rx,0,rz);
 const ball=(m,x,y,z,sx,sy=sx,sz=sx,n=8)=>put(new T.SphereGeometry(1,n,Math.max(4,n-2)),m,x,y,z,0,0,0,sx,sy,sz);
 const rock=(m,x,y,z,s,sy=1)=>put(new T.DodecahedronGeometry(1,1),m,x,y,z,rnd()*.3,rnd()*6,rnd()*.3,s*(.8+rnd()*.4),s*sy,s*(.8+rnd()*.4));
 const ring=(m,x,y,z,r,t,rx=0,ry=0)=>put(new T.TorusGeometry(r,t,8,26),m,x,y,z,rx,ry,0);
 const beam=(m,a,b,r=.07,n=8)=>{const A=new T.Vector3(...a),D=new T.Vector3(...b).sub(A),g=new T.CylinderGeometry(r,r,D.length(),n);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),D.clone().normalize()));put(g,m,A.x+D.x/2,A.y+D.y/2,A.z+D.z/2);};
 const curve=pts=>new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)),false,'catmullrom',.25);
 const tube=(m,pts,r,n=48,k=12)=>put(new T.TubeGeometry(curve(pts),n,r,k),m);
 const collars=(m,pts,r,count,w=.14)=>{const c=curve(pts);for(let i=1;i<count;i++){const p=c.getPoint(i/count),t=c.getTangent(i/count),g=new T.CylinderGeometry(r,r,w,14);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),t));put(g,m,p.x,p.y,p.z);}};
 const wheel=(m,x,y,z,r,rx=0,ry=0)=>{const g=new T.Group();g.position.set(x,y,z);g.rotation.set(rx,ry,0);root.add(g);into(g,()=>{ring(m,0,0,0,r,r*.12);for(let i=0;i<3;i++)box(m,0,0,0,r*1.9,r*.13,r*.12,0,0,i*Math.PI/3);cyl(m,0,0,0,r*.16,r*.3,r*.16,10,HALF);});return g;};
 // Uneven boards. dir 'x' runs the boards along x.
 const boards=(ms,[a,b,c,d],y,dir='x',w=.36,t=.1)=>{const L=dir==='x'?d-c:b-a,n=Math.ceil(L/w);for(let i=0;i<n;i++){const q=(i+.5)*L/n,m=ms[(rnd()*ms.length)|0],yy=y-t/2-rnd()*.012;if(dir==='x')box(m,(a+b)/2,yy,c+q,b-a-rnd()*.05,t,L/n-.025);else box(m,a+q,yy,(c+d)/2,L/n-.025,t,d-c-rnd()*.05);}};
 const table=(m,l,x,y,z,w,d,h=.8)=>{box(m,x,y+h,z,w,.1,d);box(m,x,y+h-.14,z,w-.2,.12,d-.2);for(const i of[-1,1])for(const j of[-1,1])box(l,x+i*(w/2-.14),y+h/2-.05,z+j*(d/2-.14),.12,h-.1,.12);};
 const lamp=(post,cage,fire,x,y,z,h=1.4)=>{box(post,x,y+h/2,z,.14,h,.14);box(cage,x,y+h+.02,z,.3,.06,.3);box(fire,x,y+h+.2,z,.2,.28,.2);cyl(cage,x,y+h+.42,z,.24,.16,.05,4);};
 const into=(g,fn)=>{const was=target;target=g;fn();target=was;return g;};
 const part=(x,y,z,fn,parent=root)=>{const g=new T.Group();g.position.set(x,y,z);parent.add(g);into(g,fn);return g;};
 // Bolt heads along a line or round a ring, a slack sheet of cloth, and a sack.
 const bolts=(m,pts,r=.035,rx=0,rz=0)=>{for(const [x,y,z] of pts)cyl(m,x,y,z,r,r*1.1,r*.8,6,rx,rz);};
 const cloth=(m,fn,nx=14,nz=6)=>{const g=new T.PlaneGeometry(1,1,nx,nz),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setXYZ(i,...fn(p.getX(i)+.5,p.getY(i)+.5));g.computeVertexNormals();put(g,m);};
 const sack=(m,x,y,z,s=.3,ry=0)=>{ball(m,x,y+s*.72,z,s,s*.78,s*.8,12);put(new T.ConeGeometry(s*.34,s*.5,10),m,x+Math.cos(ry)*s*.1,y+s*1.6,z,0,0,Math.PI);};
 const light=(c,i,d,x,y,z)=>{const l=new T.PointLight(c,i,d,1.8);l.position.set(x,y,z);root.add(l);return l;};
 function finish(){
  let tris=0,draws=0;const still=[...batches].filter(([g])=>g===root||g.userData.still).flatMap(([,b])=>[...b.values()].flat());if(still.length)shadeContacts(still);
  for(const [g,b] of batches)for(const [m,list] of b){
   const geo=own(mergeGeometries(list,false));list.forEach(o=>o.dispose());
   // Box-projected uvs in metres, so every piece shares one texture scale.
   const p=geo.attributes.position,n=geo.attributes.normal,uv=new Float32Array(p.count*2),s=m.userData.scale;
   for(let i=0;i<p.count;i++){const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)),az=Math.abs(n.getZ(i)),top=ay>=ax&&ay>=az;uv[i*2]=(top||az>ax?p.getX(i):p.getZ(i))/s;uv[i*2+1]=(top?p.getZ(i):p.getY(i))/s;}
   geo.setAttribute('uv',new T.BufferAttribute(uv,2));
   const o=new T.Mesh(geo,m);o.name=name+' | '+(m.userData.scale);o.castShadow=!m.transparent;o.receiveShadow=true;o.raycast=()=>{};g.add(o);tris+=p.count/3;draws++;
  }
  batches.clear();root.userData.expansion={tris,draws};return root;
 }
 return {root,own,rnd,mat,glow,put,box,cyl,ball,rock,ring,beam,tube,collars,wheel,boards,table,lamp,into,part,light,finish,curve,bolts,cloth,sack,dispose(){dead=true;root.removeFromParent();owned.forEach(o=>o.dispose());owned.clear();}};
}
// Existing scatter art keeps clear of new floors. Instances inside a rectangle are folded away for this visit.
export function clearInstances(group,rects,match){
 const m=new T.Matrix4(),w=new T.Vector3(),zero=new T.Matrix4().makeScale(0,0,0);let n=0;group.updateMatrixWorld(true);
 group.traverse(o=>{if(!o.isInstancedMesh||o.userData.cleared||!match(o))return;o.userData.cleared=true;let hit=false;
  for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);w.setFromMatrixPosition(m).applyMatrix4(o.matrixWorld);if(rects.some(([a,b,c,d])=>w.x>a&&w.x<b&&w.z>c&&w.z<d)){o.setMatrixAt(i,zero);hit=true;n++;}}
  if(hit)o.instanceMatrix.needsUpdate=true;});
 return n;
}
// Cuts triangles out of a merged mesh inside world-space boxes [x0,x1,y0,y1,z0,z1]. The source geometry is left alone.
export function carve(mesh,boxes){
 const g=mesh.geometry,p=g.attributes.position,ix=g.index;if(!ix)return null;
 mesh.updateWorldMatrix(true,false);const v=new T.Vector3(),hit=new Uint8Array(p.count);let any=false;
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);if(boxes.some(([a,b,c,d,e,f])=>v.x>a&&v.x<b&&v.y>c&&v.y<d&&v.z>e&&v.z<f)){hit[i]=1;any=true;}}
 if(!any)return null;
 const keep=[];for(let i=0;i<ix.count;i+=3){const a=ix.getX(i),b=ix.getX(i+1),c=ix.getX(i+2);if(hit[a]+hit[b]+hit[c]<2)keep.push(a,b,c);}
 const cut=new T.BufferGeometry();for(const k of Object.keys(g.attributes))cut.setAttribute(k,g.attributes[k]);cut.setIndex(keep);cut.boundingSphere=g.boundingSphere?.clone()||null;mesh.geometry=cut;return cut;
}
