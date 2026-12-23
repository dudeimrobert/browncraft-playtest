// Pass 41: actual hydraulic partition. The gate stands in the YZ plane,
// so headwater approaches from negative X and discharge travels positive X.
// Geometry (not alpha or a painted dry-looking water texture) clips BOTH
// stock and mirrored water to the same wet footprint. All native occupancy,
// interactions and moving shutter parent remain unchanged.
import {fieldFlags} from './field-art-flags.js';
import * as T from 'three';
export const sluiceDamV4Enabled=()=>fieldFlags().get('fieldSluiceDamV4')==='1';
export const DAM_X=-2.69, WATER_Y=-.55, GATE_Z=2.54;
const XMIN=-40,XMAX=40,ZMIN=-38,ZMAX=44,HALF=1.53;
const rows=83;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
const rand=(i,j)=>{const x=Math.sin(i*133.17+j*39.42)*37212.781;return x-Math.floor(x)};
const noHit=()=>{};
export function wetFront(z,f){
 if(f<=0)return DAM_X;
 if(f>=.99999)return XMAX;
 const lateral=Math.abs(z-GATE_Z),reach=HALF+40.3*smooth(f);
 const feather=clamp((reach-lateral)/Math.max(.35,reach*.22));
 // At early fill a narrow jet expands in a fan, then water backs up
 // against the dry side of both wings. The last stage reaches all banks.
 const ripple=.42*Math.sin(z*.67)+.17*Math.sin(z*1.69);
 return DAM_X+Math.max(0,(XMAX-DAM_X)*f*feather+ripple*feather*Math.sin(Math.PI*f));
}
export function wetAt(x,z,f){
 return z>=ZMIN&&z<=ZMAX&&x>=XMIN&&(x<=DAM_X||f>0&&x<=wetFront(z,f));
}
export function damFootprint(f) {
 let downstream=0;
 for(let i=0;i<rows-1;i++) {
  const za=ZMIN+i,zb=za+1;
  downstream+=(wetFront(za,f)+wetFront(zb,f)-2*DAM_X)*.5;
 }
 return {upstream:(DAM_X-XMIN)*(ZMAX-ZMIN),downstream,total:(DAM_X-XMIN)*(ZMAX-ZMIN)+downstream};
}
function wetGeometry() {
 // Local XY coordinates match PlaneGeometry(80,82) under rotation -PI/2,
 // translation z=3. Same UV mapping preserves the approved texture wash.
 const vertices=new Float32Array((4+rows*2)*3), uv=new Float32Array((4+rows*2)*2),indices=[0,2,1,1,2,3];
 for(let i=0;i<rows-1;i++){const a=4+i*2,b=a+1,c=a+2,d=a+3;indices.push(a,c,b,b,c,d);}
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(vertices,3).setUsage(T.DynamicDrawUsage));
 geo.setAttribute('uv',new T.BufferAttribute(uv,2).setUsage(T.DynamicDrawUsage));
 const normals=new Float32Array(vertices.length);for(let i=2;i<normals.length;i+=3)normals[i]=1;
 geo.setAttribute('normal',new T.BufferAttribute(normals,3));geo.setIndex(indices);
 geo.boundingBox=new T.Box3(new T.Vector3(XMIN,-41,0),new T.Vector3(XMAX,41,0));
 geo.boundingSphere=new T.Sphere(new T.Vector3(0,0,0),58);
 setWetGeometry(geo,0);
 return geo;
}
export function setWetGeometry(geo,f){
 const p=geo.attributes.position,u=geo.attributes.uv;
 const set=(i,x,z)=>{p.setXYZ(i,x,3-z,0);u.setXY(i,(x-XMIN)/(XMAX-XMIN),(ZMAX-z)/(ZMAX-ZMIN));};
 // normal +Z in local space; after plane rotation this is world +Y.
 // Ordering of vertices spans the rect positively in local XY.
 set(0,XMIN,ZMAX);set(1,XMIN,ZMIN);set(2,DAM_X,ZMAX);set(3,DAM_X,ZMIN);
 for(let i=0;i<rows;i++){const z=ZMIN+i;set(4+2*i,DAM_X,z);set(5+2*i,wetFront(z,f),z);}
 p.needsUpdate=u.needsUpdate=true;
 // No downstream triangles are submitted while shut; the fallback stock
 // surface uses precisely the same geometry as the actual mirror.
 geo.setDrawRange(0,f<=0?6:6+(rows-1)*6);
}
function terrainGeometry(xa,xb,za,zb,nx,nz,fn){
 const pos=[],uv=[],color=[],index=[];
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
  const x=xa+(xb-xa)*i/nx,z=za+(zb-za)*j/nz;
  const [y,c]=fn(x,z,i,j);
  pos.push(x,y,z);uv.push(x/4.2,z/4.2);color.push(...c);
  if(i&&j){const a=(j-1)*(nx+1)+i-1,b=a+1,c=a+nx+1,d=c+1;index.push(a,c,b,b,c,d);}
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(color,3));g.setIndex(index);g.computeVertexNormals();return g;
}
function bedY(x,z,i,j){
 const channel=Math.exp(-Math.pow((z-GATE_Z)/4.8,2))*Math.exp(-Math.max(0,x-DAM_X)/22);
 const t=rand(i,j);
 const bars=.075*Math.sin(x*.31+z*.42)+.045*Math.sin(x*.17-z*.65);
 return Math.min(-.585,-.76-.15*channel+bars+.040*Math.sin(x*.76+z*.65)+.038*Math.sin(z*1.35-x*.25)+.014*(t-.5));
}
function bermGeometry(za,zb){
 let pos=[],uv=[],color=[],index=[];
 const n=Math.ceil((zb-za)/.65);
 // Six overlapping cardstock strata run along the dam. Broader clay
 // shoulders are constrained near the hydraulic drive (x <= -3.15).
 const levels=[[-1.06,.96],[-.82,.81],[-.53,.67],[-.25,.50],[-.06,.35],[.18,.24]];
 for(let i=0;i<=n;i++){
  const z=za+(zb-za)*i/n;
  // Keep the raised route at z9..12, and the native deck at z0..1/4..5,
  // visually free. The levee remains continuous underneath both decks.
  const underService=smooth((z-8.65)/.35)*(1-smooth((z-12)/.35));
  const underDeck=z>=-.15&&z<1.05||z>4.03&&z<5.12?1:0;
  const nearDrive=smooth((z-5.05)/.38)*(1-smooth((z-8.3)/.38));
  const top=.15+.05*Math.sin(z*.84)-(Math.max(underService,underDeck))*.31;
  const c=DAM_X+.035*Math.sin(z*.68),wetWest=1-nearDrive*.67;
  const profile=[];
  for(let j=0;j<levels.length;j++){
   const [y,w]=levels[j],yy=j===levels.length-1?top:Math.min(y,top-.018*(levels.length-j-1));
   profile.push([c-w*wetWest*(1+.07*Math.sin(z*1.41+j)),yy,j]);
  }
  for(let j=levels.length-1;j>=0;j--){
   const [y,w]=levels[j],yy=j===levels.length-1?top:Math.min(y,top-.018*(levels.length-j-1));
   profile.push([c+w*(1+.04*Math.sin(z*1.2+j)),yy,j]);
  }
  for(let j=0;j<profile.length;j++){
   const [x,y,k]=profile[j];
   pos.push(x,y,z);uv.push(z/2.4,(y+1.12)/1.30);
   const tone=[.66,.73,.79,.86,.94,1.02][k]*(1+.045*Math.sin(z*1.07+k*.61));
   color.push(tone,tone*.98,tone*.92);
   if(i&&j){const p=(i-1)*profile.length+j-1,a=p+1,b=p+profile.length,d=b+1;index.push(p,b,a,a,b,d);}
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(color,3));g.setIndex(index);g.computeVertexNormals();return g;
}
export function mountSluiceDamV4(group,stock,shutter,rawMaterials){
 if(!sluiceDamV4Enabled())return null;
 const root=new T.Group();root.name='Sluice V4 | dry tailrace and continuous weir';group.add(root);
 const owned=[],own=o=>(owned.push(o),o),make=(geo,mat,name,parent=root)=>{
  const o=new T.Mesh(own(geo),mat);o.name=name;o.raycast=noHit;o.receiveShadow=true;parent.add(o);return o;
 };
 const original=stock.geometry;
 const waterGeo=own(wetGeometry());stock.geometry=waterGeo;
 const bedMat=own(new T.MeshStandardMaterial({color:0xab987a,map:rawMaterials?.peat?.map??null,vertexColors:true,roughness:1,metalness:0,side:T.DoubleSide}));
 const wallMat=own(new T.MeshStandardMaterial({color:0xc09a72,map:rawMaterials?.wet?.map??null,vertexColors:true,roughness:.99,metalness:0,side:T.DoubleSide}));
 // Broad downstream floor stays a dry sculpted peat bed (rather than a
 // brown water shader) even if texture loading fails.
 const dry=make(terrainGeometry(DAM_X,XMAX,ZMIN,ZMAX,48,82,(x,z,i,j)=>{
  const channel=Math.exp(-Math.pow((z-GATE_Z)/5.3,2))*Math.exp(-Math.max(0,x-DAM_X)/25);
  const v=.86+.105*Math.sin(z*.71+x*.95)+.05*Math.sin(z*1.6-x*.65)-.16*channel;
  return [bedY(x,z,i,j),[v,v*.965,v*(.89-.06*channel)]];
 }),bedMat,'Dam V4 | exposed dry scored tailrace floor');
 // Both abutments extend from the real shutter opening to the distant
 // bank. Only the native gate span interrupts the continuous embankment.
 make(bermGeometry(ZMIN,GATE_Z-HALF),wallMat,'Dam V4 | north folded clay abutment');
 make(bermGeometry(GATE_Z+HALF,ZMAX),wallMat,'Dam V4 | south folded clay abutment');
 // Near the historic works, each earth wing is faced with reclaimed folded
 // planks/rust-stained paper retaining courses and mismatched pile posts.
 // Distant wings stay low peat embankments; this is not a giant wooden wall.
 const cutMat=own(new T.MeshStandardMaterial({color:0xb99b6d,map:rawMaterials?.wood?.map??null,roughness:.97,metalness:0}));
 const rimMat=own(new T.MeshStandardMaterial({color:0x967353,map:rawMaterials?.dark?.map??null,roughness:.93}));
 const stainMat=own(new T.MeshStandardMaterial({color:0x63513b,roughness:.98}));
 const retaining=[],piles=[],floodline=[];
 for(const [a,b] of [[-5.3,.96],[4.13,8.55]]){
  for(let z=a,k=0;z<b-.001;k++){
   const span=Math.min(b-z,.72+rand(k,a+8)*.62);
   for(let j=0;j<3;j++){
    const xx=[-1.83,-2.01,-2.21][j]+.027*Math.sin(z*1.2+j);
    const yy=[-.73,-.47,-.21][j]+.014*Math.sin(z*2.7);
    retaining.push({x:xx,y:yy,z:z+span*.5,w:.27,h:.245,d:span-.034,c:.89+.16*rand(k,j)});
   }
   floodline.push({x:-1.864,y:-.563,z:z+span*.5,w:.09,h:.045,d:span-.018,c:.85+.18*rand(k,21)});
   if(k%2===0){
    const pz=z+.10+span*.14,underDeck=pz>=-.18&&pz<1.05||pz>4.03&&pz<5.15;
    const top=underDeck?-.16:.18+.07*rand(k,19),h=top+.94;
    piles.push({x:-1.78+.055*Math.sin(k),y:-.94+h*.5,z:pz,w:.19,h,d:.20,c:.86+.14*rand(k,31)});
   }
   z+=span;
  }
 }
 function boxes(entries,mat,name){
  const batch=new T.InstancedMesh(own(new T.BoxGeometry(1,1,1)),mat,entries.length),o=new T.Object3D(),color=new T.Color();
  batch.name=name;batch.raycast=noHit;batch.receiveShadow=true;
  entries.forEach((e,i)=>{o.position.set(e.x,e.y,e.z);o.scale.set(e.w,e.h,e.d);o.updateMatrix();batch.setMatrixAt(i,o.matrix);color.setRGB(e.c,e.c*.97,e.c*.92);batch.setColorAt(i,color);});
  batch.instanceMatrix.needsUpdate=true;batch.instanceColor.needsUpdate=true;root.add(batch);return batch;
 }
 const courses=boxes(retaining,cutMat,'Dam V4 | close retaining courses, layered cut cardboard');
 const posts=boxes(piles,rimMat,'Dam V4 | irregular waterlogged retaining posts');
 const stains=boxes(floodline,stainMat,'Dam V4 | old flood mark at water level');

 // A subtly color-varied mud texture from the approved material family.
 let bedTexture=null;
 const pending=new T.TextureLoader().loadAsync(new URL('./models/scenery/field-textures/sluice-v3-peat.jpg',import.meta.url).href).then(t=>{
  if(dead){t.dispose();return false;}t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=2;
  bedTexture=t;bedMat.map=t;bedMat.color.setHex(0xe0caa0);bedMat.needsUpdate=true;wallMat.map=t;wallMat.color.setHex(0xaf8058);wallMat.needsUpdate=true;
  return true;
 }).catch(()=>false);
 // A dark laminated skirt telescopes into the lower shutter when rising.
 // Closed reaches below the actual water surface and dry clay floor;
 // raised has no apron blocking the player's original clearance.
 const apron=new T.Group();apron.name='Dam V4 | linked telescoping flood seal';root.add(apron);
 const sealMat=own(new T.MeshStandardMaterial({color:0x573f28,map:rawMaterials?.dark?.map??null,roughness:.95,metalness:.02}));
 const strapMat=own(new T.MeshStandardMaterial({color:0x755b41,roughness:.81,metalness:.10}));
 const brassMat=own(new T.MeshStandardMaterial({color:0xb49158,roughness:.86,metalness:.09}));
 const sill=make(new T.BoxGeometry(.235,.95,HALF*2+.015),sealMat,'Dam V4 | laminated moving hydraulic apron',apron);sill.position.y=-.475;
 for(const y of [-.12,-.43,-.83]) {
  const band=make(new T.BoxGeometry(.249,.072,HALF*2+.027),strapMat,'Dam V4 | seal interlocking horizontal strap',apron);band.position.y=y;
 }
 const bolts=new T.InstancedMesh(own(new T.SphereGeometry(.045,6,4)),brassMat,20);
 bolts.name='Dam V4 | folded seal rivets';bolts.raycast=noHit;const ob=new T.Object3D();
 let id=0;for(const y of [-.12,-.83])for(let i=0;i<10;i++){ob.position.set(-.145,y,-1.34+.298*i);ob.updateMatrix();bolts.setMatrixAt(id++,ob.matrix);}
 apron.add(bolts);
 // Exposed dry channel has thin, hand-cut ribbons along flow axis to read
 // as eroded sediment. Depth checks avoid any obstruction/gap in the deck.
 const grooves=own(new T.BufferGeometry()),p=[],ids=[];
 for(let i=0;i<68;i++){
  const z=GATE_Z+(rand(i,3)-.5)*18,x=DAM_X+.65+rand(i,2)*(XMAX-DAM_X-4),len=.4+rand(i,4)*1.8,w=.025+.07*rand(i,5);
  const a=p.length/3;for(const [xx,zz] of [[x,z],[x+len*.22,z-w],[x+len,z+w*.20],[x+len*.62,z+w]])p.push(xx,bedY(xx,zz,0,0)+.012,zz);
  ids.push(a,a+3,a+1,a+1,a+3,a+2);
 }
 grooves.setAttribute('position',new T.Float32BufferAttribute(p,3));grooves.setIndex(ids);grooves.computeVertexNormals();
 const grooveMat=own(new T.MeshStandardMaterial({color:0x554432,roughness:1,side:T.DoubleSide}));
 const groove=new T.Mesh(grooves,grooveMat);groove.name='Dam V4 | dry erosion lines';groove.raycast=noHit;root.add(groove);
 let dead=false,fill=0,lastFill=-1,mirrored=null,wet=damFootprint(0);const report={version:4,axis:'+X',gatePlaneX:DAM_X,apertureZ:[GATE_Z-HALF,GATE_Z+HALF],fill,downstreamWetArea:0,sealBottom:-.95,wetGeometry:true,mode:'closed',flowing:true,mirrorSynchronized:false,retainingCourses:retaining.length,retainingPosts:piles.length,disposed:false};
 group.userData.sluiceDamV4=report;
 function update(phase,state={},dt=0,time=0){
  if(dead)return;
  const lift=clamp(shutter.position.y/2.04),extended=1-lift;
  apron.position.set(shutter.position.x,shutter.position.y+.018,shutter.position.z);
  apron.scale.y=Math.max(.0001,extended);apron.visible=lift<.999;
  const bottom=shutter.position.y+.018-.95*extended;
  const gap=bottom-WATER_Y;
  if(!state.gate||gap<=.018)fill=0;
  else if(time===0&&lift>.99)fill=1; // loaded already-open state
  else if(state.flowing!==false){
   // Charge/lock are already enforced by the world. Fill starts only
   // after the actual telescoping seal clears the waterline.
   const speed=.34+clamp(gap/.62)*.53;
   fill=clamp(fill+Math.min(.15,Math.max(0,dt))*speed);
  }
  const mirror=mirrored??(group.userData.sluiceWater?.mode==='loading'?null:group.getObjectByName('Sluice | mirrored current'));
  if(fill!==lastFill){setWetGeometry(waterGeo,fill);lastFill=fill;wet=damFootprint(fill);}
  if(mirror){
   if(mirrored!==mirror||mirror.geometry.userData.damFill!==fill) {
    setWetGeometry(mirror.geometry,fill);mirror.geometry.userData.damFill=fill;mirrored=mirror;
   }
  }
  Object.assign(report,{fill,downstreamWetArea:wet.downstream,upstreamWetArea:wet.upstream,sealBottom:bottom,gateLift:lift,
   mode:fill===0?'closed':fill===1?'full':'refilling',flowing:state.flowing!==false,mirrorSynchronized:!!mirror&&mirror.geometry.userData.damFill===fill,drawRange:waterGeo.drawRange.count});
 }
 function isWet(x,z,rx=0,rz=0){
  return [x-rx,x+rx].every(a=>[z-rz,z+rz].every(b=>wetAt(a,b,fill)));
 }
 return {ready:pending,report,update,isWet,dispose(){
  dead=true;report.disposed=true;root.removeFromParent();stock.geometry=original;bedTexture?.dispose();
  bolts.dispose();courses.dispose();posts.dispose();stains.dispose();for(const o of owned)o.dispose?.();
  delete group.userData.sluiceDamV4;
 }};
}
