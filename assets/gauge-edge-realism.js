// Optional visual-only erosion treatment for the existing Assfall terrace
// edges. The authored decks, collision rectangles, terrain heights, puzzle
// props and shortcut geometry are not changed.
import {fieldFlags} from './field-art-flags.js';
import * as T from 'three';
export const gaugeEdgeRealismEnabled=()=>fieldFlags().get('fieldGaugeEdgeRealism')==='1';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const fn=(t,k)=>.50*Math.sin(t*.74+k*.47)+.31*Math.cos(t*1.68-k*.63)+.19*Math.sin(t*3.07+k*.81);
const low=(t,k)=>.57*Math.sin(t*.34+k*.22)+.43*Math.cos(t*.77-k*.49);
const overlaps=(r,a,b,c,d)=>b>r[0]+.01001&&a<r[1]-.01001&&d>r[2]+.01001&&c<r[3]-.01001;
const at=(s,z)=>typeof s.height==='function'?s.height(z):s.height;
function mesh(name,pos,uv,colors,idx,mat,colorSize=3){
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('color',new T.Float32BufferAttribute(colors,colorSize));geo.setIndex(idx);geo.computeVertexNormals();const m=new T.Mesh(geo,mat);m.name=name;m.receiveShadow=true;m.castShadow=false;return m;
}

export function scallopedTerraceStrata(root,surfaces,cutbank){
 const mats=new Map();cutbank.traverse(o=>{if(o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material])mats.set(m.name,m);});
 const base=[...mats.entries()].find(([n])=>n.includes('Ochre kraft'))?.[1]??[...mats.values()][0];
 if(!base)return null;
 // Uneven layers: thin exposed cap; two staggered compressed-paper seams;
 // wider sediment folds; dark foot sunk in the native ravine floor.
 // The first point always touches the original vertical wall at y<ground.
 const rows=[0,.025,.075,.10,.19,.242,.264,.32,.47,.53,.55,.69,.77,.79,1];
 const ext=[.004,.12,.26,.21,.36,.48,.35,.45,.58,.82,.65,.85,1.04,.89,1.45];
 const color=[1.20,1.34,1.28,.91,1.13,1.16,.78,.99,1.12,1.1,.70,.98,1.08,.79,.78];
 const pos=[],uv=[],colors=[],idx=[],owners=[];
 const cp=[],cu=[],cc=[],ci=[];
 const stats={edges:0,triangles:0,excludedSpans:0,vertices:0,capTriangles:0,capBoundsViolations:0,wallBoundsViolations:0,minTopDrop:Infinity};
 const capRows=[0,.24,.57,1],capAlpha=[.74,.54,.19,0];
 for(const [si,s] of surfaces.entries()){
  const [x0,x1,z0,z1]=s.rect;
  for(const [ei,[x,z,X,Z,nx,nz]] of [[x0,z0,x1,z0,0,-1],[x1,z0,x1,z1,1,0],[x1,z1,x0,z1,0,1],[x0,z1,x0,z0,-1,0]].entries()){
   const len=Math.hypot(X-x,Z-z),n=Math.ceil(len/.51),k=si*7.61+ei*4.27,grid=[];
   // Native piecewise descent steps remain explicitly in the sample grid.
   const ts=[...new Set([...Array.from({length:n+1},(_,i)=>i/n),...[-8,4].map(b=>Z===z?-1:(b-z)/(Z-z)).filter(t=>t>0&&t<1)])].sort((a,b)=>a-b);
   const offsets=[];
   for(const t of ts){
    const d=t*len,bx=x+(X-x)*t,bz=z+(Z-z)*t,top=at(s,bz)-.018,style=fn(d,k),broad=low(d,k),cut=Math.pow(.5+.5*Math.cos(d*1.13+k),4);
    // Floor remains at existing ravine plane; slight variation along each
    // stratum is continuous, so no disconnected fragments can emerge.
    for(let j=0;j<rows.length;j++){
     const h=rows[j],sag=(.036*style+.062*broad)*Math.sin(h*Math.PI)+.037*Math.sin(h*Math.PI*2)*Math.sin(d*.67-k*.51);
     // A monotone warp varies each layer's tilt and thickness with distance,
     // avoiding the parallel, mechanically repeated contour of a staircase.
     const row=clamp(h+sag,0,1);
     const seamWear=.78+.27*Math.sin(d*.71+k+h*4.1)+.21*Math.cos(d*1.25-k*.7+h*9);
     const profile=h*1.45+(ext[j]-h*1.45)*seamWear;
     const flute=Math.pow(.5+.5*Math.cos(d*1.13+k+h*2.5),5);
     const radial=j===0?ext[j]:Math.max(.015,profile*(.75+.26*broad+.20*style-.21*flute*Math.sin(h*Math.PI)));
     const px=bx+nx*radial,pz=bz+nz*radial,py=top+(-3.73-top)*row;
     // Broad buff/ochre highlights and restrained russet compression lines.
     // Seam strength changes along the wall instead of identical stripes.
     const seam=[3,6,10,13].includes(j),tone=(seam?color[j]+.28*(.5+.5*Math.cos(d*.8+k+h*8)):color[j])*(1+.085*style-.13*flute*Math.sin(Math.PI*h));
     grid.push({p:[px,py,pz],uv:[(Math.abs(nx)>.5?pz:px)/4.2,py/3.8],c:[tone*(1.04+.01*broad),tone*(.99+.018*broad),tone*(.92+.045*style)]});
    }
    const width=.48+.35*style+.22*broad+.09*Math.sin(d*3.8+k);offsets.push({bx,bz,width:clamp(width,.23,.96),d,style,broad});
   }
   const local=pos.length/3,cols=rows.length;
   for(const v of grid){pos.push(...v.p);uv.push(...v.uv);colors.push(...v.c);}
   const capLocal=cp.length/3;
   for(const [i,o] of offsets.entries()){
    const fade=Math.min(1,ts[i]*len/.36,(1-ts[i])*len/.36);
    for(let c=0;c<capRows.length;c++){
     const px=o.bx-nx*capRows[c]*o.width,pz=o.bz-nz*capRows[c]*o.width,py=at(s,pz)+.006;
     cp.push(px,py,pz);cu.push(px/4.2,pz/4.2);const grain=fn(o.d*2.05+c*.22,k+1.7),edgeTone=.84+.09*o.style+.07*grain;
     const tint=1-(1-edgeTone)*(1-capRows[c]*.72);
     cc.push(tint*.96,tint*.88,tint*.77,capAlpha[c]*(.78+.22*fade)*(.76+.24*(.5+.5*grain)));
     if(px<x0-1e-6||px>x1+1e-6||pz<z0-1e-6||pz>z1+1e-6)stats.capBoundsViolations++;
    }
   }
   for(let i=0;i<ts.length-1;i++){
    const span=grid.slice(i*cols,(i+2)*cols),minX=Math.min(...span.map(v=>v.p[0])),maxX=Math.max(...span.map(v=>v.p[0])),minZ=Math.min(...span.map(v=>v.p[2])),maxZ=Math.max(...span.map(v=>v.p[2]));
    if(surfaces.some(o=>o!==s&&overlaps(o.rect,minX,maxX,minZ,maxZ))){stats.excludedSpans++;continue;}
    stats.edges++;
    for(let j=0;j<cols-1;j++){
     const A=local+i*cols+j,B=A+cols,C=A+1,D=B+1;
     // Orientation of the perimeter is clockwise in XZ. The top row
     // remains at the exact outer wall boundary or farther outward.
     idx.push(A,B,C,B,D,C);owners.push(si,si);stats.triangles+=2;
    }
    for(const v of span){stats.minTopDrop=Math.min(stats.minTopDrop,at(s,v.p[2])-v.p[1]);}
    // Exposed edge cap stays on the native platform and is transparent
    // toward the interior, so the original path reads uninterrupted.
    const c=capRows.length;
    for(let j=0;j<c-1;j++){const A=capLocal+i*c+j,B=A+c,C=A+1,D=B+1;ci.push(A,C,B,B,C,D);stats.capTriangles+=2;}
   }
  }
 }
 if(!idx.length||!ci.length||stats.capBoundsViolations)return null;
 const m=base.clone();m.side=T.DoubleSide;m.roughness=1;m.vertexColors=true;
 const cliff=mesh('Continuous refined eroded terrace',pos,uv,colors,idx,m);cliff.userData.triOwners=owners;root.add(cliff);
 // Share the native platform floor texture, not a second atlas or procedural
 // paint layer. If the async field maps have not resolved yet, use the
 // cliff base map for this optional cap with slightly reduced intensity.
 const floor=root.parent?.children.find(o=>o.isMesh&&Array.isArray(o.material)&&o.geometry?.groups?.length)?.material?.[0];
 const mc=base.clone();if(floor?.userData?.fieldPaper&&floor.map){mc.map=floor.map;mc.roughnessMap=floor.roughnessMap;mc.bumpMap=floor.bumpMap;mc.bumpScale=floor.bumpScale;stats.capUsesFloor=true;}
 else {stats.capUsesFloor=false;}
 mc.color.setHex(0xffffff);mc.roughness=1;mc.side=T.DoubleSide;mc.forceSinglePass=true;mc.transparent=true;mc.depthWrite=false;mc.vertexColors=true;mc.polygonOffset=true;mc.polygonOffsetFactor=-1;mc.polygonOffsetUnits=-1;
 const cap=mesh('Assfall | worn scalloped terrace rim',cp,cu,cc,ci,mc,4);cap.userData.artOnly=true;cap.raycast=()=>{};cap.renderOrder=1;root.add(cap);
 stats.vertices=pos.length/3;stats.capVertices=cp.length/3;
 root.userData.gaugeEdgeRealism=stats;return stats;
}
