import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {AJOL_CRAYON_MAP_URL} from './ajol-crayon-map.js';

const vec=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const up=vec(0,1,0);
const group=(parent,name,x=0,y=0,z=0)=>{
  const g=new THREE.Group();g.name=name;g.position.set(x,y,z);parent.add(g);return g;
};
const M=(color,opts={})=>new THREE.MeshStandardMaterial({color,roughness:.88,...opts});
const mesh=(g,geom,m,x=0,y=0,z=0)=>{
  const o=new THREE.Mesh(geom,m);o.position.set(x,y,z);o.receiveShadow=true;g.add(o);return o;
};
const box=(g,m,w,h,d,x=0,y=0,z=0)=>mesh(g,new THREE.BoxGeometry(w,h,d),m,x,y,z);
const cyl=(g,m,r,R,h,x,y,z,n=8)=>mesh(g,new THREE.CylinderGeometry(r,R,h,n),m,x,y,z);
function beam(g,m,a,b,r=.06){
  const o=cyl(g,m,r,r,a.distanceTo(b),0,0,0,6);
  o.position.copy(a).lerp(b,.5);
  o.quaternion.setFromUnitVectors(up,b.clone().sub(a).normalize());return o;
}
function poly(g,m,points,indices,uv){
  const p=new THREE.BufferGeometry();
  p.setAttribute('position',new THREE.Float32BufferAttribute(points.flat(),3));
  p.setAttribute('uv',new THREE.Float32BufferAttribute(uv.flat(),2));p.setIndex(indices);p.computeVertexNormals();
  return mesh(g,p,m);
}
function seed(s){return ()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);}
function grain(color,kind='cloth'){
  const c=new THREE.Color(color).convertLinearToSRGB(),n=64,data=new Uint8Array(n*n*4),rnd=seed(12389+color);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const q=kind==='wood'
      ?.86+.10*Math.sin(y*.88+.6*Math.sin(x*.09))+.044*Math.cos(y*1.89+x*.073)+rnd()*.17
      :.89+rnd()*.16-(x%3===0||y%3===0?.075:0)+.029*Math.sin(x*.30+y*.17);
    const i=(y*n+x)*4;
    data[i]=Math.min(255,Math.max(0,c.r*255*q));
    data[i+1]=Math.min(255,Math.max(0,c.g*255*q));
    data[i+2]=Math.min(255,Math.max(0,c.b*255*q));data[i+3]=255;
  }
  const t=new THREE.DataTexture(data,n,n);
  t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;
  return t;
}
function mergeStatic(root){
  root.updateMatrixWorld(true);
  const by=new Map(), inv=root.matrixWorld.clone().invert();
  const originals=[];
  root.traverse(o=>{
    if(!o.isMesh)return;
    const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
    geo.applyMatrix4(inv.clone().multiply(o.matrixWorld));
    const items=by.get(o.material)||[];items.push(geo);by.set(o.material,items);
    originals.push(o.geometry);
  });
  const combined=[];
  for(const [m,items] of by){
    const geom=mergeGeometries(items);items.forEach(g=>g.dispose());
    if(!geom)throw new Error('Incompatible interior dressing geometry');
    combined.push([m,geom]);
  }
  root.clear();originals.forEach(g=>g.dispose());
  combined.forEach(([m,g])=>mesh(root,g,m));
}
function lamp(g,m,x,y,z,sz=1){
  const l=group(g,'Camp tin lantern',x,y,z);l.scale.setScalar(sz);
  cyl(l,m.iron,.12,.10,.06,0,0,0,8);
  cyl(l,m.warm,.072,.09,.19,0,.12,0,8);
  cyl(l,m.iron,.063,.11,.095,0,.26,0,8);
  for(let i=0;i<4;i++){
    const a=i*Math.PI*.5+.3;
    cyl(l,m.iron,.009,.009,.205,Math.sin(a)*.092,.13,Math.cos(a)*.092,5);
  }
  mesh(l,new THREE.TorusGeometry(.041,.01,4,8),m.iron,0,.336,0);
}
function quilt(g,m,x,y,z){
  const q=group(g,'Quilted blanket',x,y,z);
  const w=.94,L=1.56;
  for(let j=0;j<8;j++){
    const z=j*L/8, nz=(j+1)*L/8;
    for(let i=0;i<5;i++){
      const x=-w/2+i*w/5,nx=-w/2+(i+1)*w/5;
      const ly=(x,z)=>.027*Math.sin(4*x+5*z)+.017*Math.cos(8*x-5*z);
      const dye=j===0||j===7?m.rugBorder:(i+j)%4===0?m.rugLight:m.quilt;
      poly(q,dye,[[x,ly(x,z),z],[nx,ly(nx,z),z],[nx,ly(nx,nz),nz],[x,ly(x,nz),nz]],[0,2,1,0,3,2],[[0,0],[1,0],[1,1],[0,1]]);
    }
  }
  beam(q,m.rugBorder,vec(-w/2,.004,1.56),vec(w/2,.004,1.56),.026);
  poly(q,m.quilt,[[-w/2,.014,1.56],[w/2,.014,1.56],[w/2,-.15,1.61],[-w/2,-.18,1.61]],[0,1,2,0,2,3],[[0,1],[1,1],[1,0],[0,0]]);
}
const bounds=Object.freeze({minX:-4.53,maxX:4.53,minZ:-3.42,maxZ:3.55});
const footprints=Object.freeze([
  {id:'library',x:-2.91,z:-2.92,w:2.18,d:.6},
  {id:'wardrobe',x:2.86,z:-2.85,w:1.45,d:.82},
  {id:'bed',x:3.23,z:.62,w:1.37,d:2.35},
  {id:'desk',x:-3.58,z:.22,w:1.30,d:1.52},
  {id:'desk-stool',x:-2.71,z:.86,w:.43,d:.43},
  {id:'chest',x:3.97,z:2.65,w:.65,d:.46},
].map(Object.freeze));
const prompts=[
  ['exit','A’jol campground','Leave for',0,3.25,1.25,'onExit'],
  ['bed','the cot','Rest on',2.21,.45,1.13,'onRest'],
  ['library','the field library','Read from',-2.91,-2.12,1.12,'onLibrary'],
  ['desk','the writing desk','Sit at',-2.37,-.02,1.09,'onDesk'],
  ['wardrobe','the wardrobe','Open',2.86,-2.15,1.06,'onWardrobe'],
  ['map','the wall map','Inspect',.02,-2.52,1.10,'onMap'],
];

/** Independent, cutaway tent room. Positions and collider coordinates are local to group. */
export function buildAjolTentInterior(origin=vec()){
  const root=new THREE.Group();root.name='A’jol wayfarer tent';root.position.copy(origin);
  let disposed=false;
  const stat=group(root,'Batched tent interior');
  const room=group(stat,'Canvas shell, floor and doorway');
  const props=group(stat,'Furnishings');
  const makes=(color,type='cloth')=>M(0xffffff,{map:grain(color,type),side:THREE.DoubleSide});
  const m={
    wood:makes(0x795634,'wood'), hickory:M(0x8c6742), deep:M(0x402918),
    bark:M(0x5d3c28), beam:M(0x5a412c), brass:M(0xb28b50,{metalness:.32}),
    iron:M(0x494543,{metalness:.25}), hide:makes(0xb89660), panel:makes(0x9d7750), flap:makes(0xa6704d),
    rope:M(0xbb9c69), wallTrim:M(0x875536),
    linen:makes(0xd3b586), quilt:makes(0x567461), pillow:M(0xc9b78a),
    rug:makes(0x874d37), rugBorder:M(0x703b2e), rugLight:M(0xbc9a61),
    paper:M(0xe5cca2), feather:M(0xe2cba5), ink:M(0x49444c), warm:M(0xf0c477,{emissive:0xffa35b,emissiveIntensity:1.05}),
    books:[0x5e7448,0x9b5840,0x535777,0x9b7d4d,0x3f605a,0x74434a].map(c=>M(c)),
  };
  // Dark floor skirt below the walk plane makes the cutaway read against any backdrop.
  box(room,m.deep,9.36,.22,7.10,0,-.127,0);
  const rng=seed(0xB0800);
  for(let iz=0;iz<20;iz++)for(let ix=0;ix<3;ix++){
    const off=iz%2*.27, end=[-4.62,-1.79+off,1.69-off,4.62];
    const z=-3.355+iz*.353;
    box(room,(iz+ix*3)%8===0?m.hickory:(iz+ix)%13===0?m.bark:m.wood,end[ix+1]-end[ix]-.014,.046,.340,(end[ix+1]+end[ix])*.5,-.023,z);
    if(iz%3===0&&ix<2)for(const t of [-.12,.12])box(room,m.iron,.026,.007,.026,end[ix+1]-.072,.003,z+t);
  }
  // Rear canvas rises to the ridge; side cloth stays low on the camera side.
  for(let i=0;i<8;i++){
    const x=-4.58+i*1.145,nx=x+1.145,y=(x)=>3.48-Math.abs(x)*.275;
    poly(room,i%3===1?m.panel:m.hide,[[x,.15,-3.49],[nx,.15,-3.49],[nx,y(nx),-3.47],[x,y(x),-3.47]],[0,1,2,0,2,3],[[0,0],[1,0],[1,2],[0,2]]);
    if(i>0)beam(room,m.wallTrim,vec(x,.14,-3.451),vec(x,y(x),-3.451),.019);
  }
  for(const side of [-1,1]){
    const x=side*4.58;
    for(let i=0;i<8;i++){
      const a=-3.47+i*.86,b=a+.86,h=z=>z<-.07?1.85-.224*(z+3.47):1.1-.14*(z+.07);
      poly(room,i%3===1?m.panel:m.hide,[[x,.15,a],[x,.15,b],[x,h(b),b],[x,h(a),a]],[0,1,2,0,2,3],[[0,0],[1,0],[1,1],[0,1]]);
      beam(room,m.wallTrim,vec(x-.013*side,h(a),a),vec(x-.013*side,h(b),b),.025);
      if(i>0)beam(room,m.wallTrim,vec(x-.013*side,.10,a),vec(x-.013*side,h(a),a),.013);
    }
    box(room,m.beam,.11,.15,6.96,x,.075,0);
    beam(room,m.beam,vec(x,0,-3.46),vec(x,2.37,-3.46),.075);
    beam(room,m.beam,vec(x,2.25,-3.461),vec(0,3.62,-3.461),.068);
    beam(room,m.bark,vec(side*.79,0,3.32),vec(side*.79,2.24,3.32),.055);
    poly(room,m.flap,[[side*.80,2.17,3.33],[side*1.42,1.80,3.33],[side*1.57,.12,3.35],[side*.86,.12,3.38],[side*1.05,1.04,3.28]],[0,1,4,1,2,4,2,3,4],[[0,1],[1,1],[1,0],[0,0],[.42,.53]]);
    beam(room,m.rope,vec(side*.85,1.05,3.24),vec(side*1.37,1.05,3.24),.024);
  }
  beam(room,m.beam,vec(-.82,2.24,3.33),vec(.82,2.24,3.33),.065);
  box(room,m.bark,1.57,.056,.30,0,.025,3.31);
  box(room,m.hickory,4.67,.18,.12,-2.31,.09,-3.48);
  box(room,m.hickory,4.67,.18,.12,2.31,.09,-3.48);
  // Woven path runner, wide enough not to read as a collision barrier.
  box(room,m.rug,1.8,.027,4.64,0,.018,.80);
  for(const side of [-1,1])box(room,m.rugBorder,.102,.011,4.64,side*.847,.036,.80);
  for(let j=0;j<13;j++){
    const z=-1.285+j*.345;
    for(const side of [-1,1]){
      const o=box(room,m.rugLight,.17,.008,.17,side*.55,.035,z);o.rotation.y=Math.PI*.25;
    }
  }
  for(const z of [-1.48,3.07])for(let j=0;j<12;j++)
    box(room,m.rope,.025,.018,.15,-.8+j*.145,.019,z);
  // Reading corner: books, binding bands, tall folios and a bottom field trunk.
  const lib=group(props,'Field library',-2.91,0,-2.92);
  box(lib,m.deep,2.2,2.29,.08,0,1.19,-.277);
  for(const x of [-1.06,1.06])box(lib,m.wood,.12,2.32,.55,x,1.16,0);
  for(const y of [.17,.62,1.19,1.76,2.32])box(lib,m.wood,2.21,.081,.61,0,y,0);
  for(let s=0;s<3;s++){
    const y=.664+s*.57;let x=-.94;
    for(let j=0;j<10;j++){
      const w=.114+rng()*.076,h=.23+rng()*.19,d=.215+rng()*.07,z=.07+rng()*.064;
      const b=group(lib,'Field folio',x+w*.5,y,z);
      if(j===3||j===8)b.rotation.z=(j===3?.1:-.08);
      box(b,m.books[(s*2+j)%m.books.length],w,h,d,0,h*.5,0);
      box(b,m.paper,w*.82,h*.78,d*.18,0,h*.51,-d*.49);
      for(const band of [.18,.77])box(b,m.brass,w*.92,.011,.012,0,h*band,d*.51);
      x+=w+.017+(j===5?.07:0);
      if(x> .74)break;
    }
  }
  box(lib,m.iron,.37,.24,.39,.57,.319,.063);
  box(lib,m.bark,.41,.048,.43,.57,.462,.063);
  box(lib,m.brass,.048,.054,.016,.57,.356,.281);
  beam(lib,m.wallTrim,vec(-.76,2.37,-.11),vec(.76,2.37,-.11),.037);
  lamp(lib,m,.76,2.4,.03,.78);
  // Desk faces the runner: compass, quill, open journal and a loose page.
  const desk=group(props,'Writing desk',-3.58,0,.22);desk.rotation.y=Math.PI/2;
  for(const x of [-.62,.62])for(const z of [-.48,.48])box(desk,m.deep,.113,.77,.113,x,.388,z);
  box(desk,m.wood,1.49,.129,1.11,0,.84,0);
  box(desk,m.bark,.89,.24,.053,0,.699,.50);
  box(desk,m.hickory,.69,.144,.036,0,.71,.548);
  beam(desk,m.brass,vec(-.11,.71,.58),vec(.11,.71,.58),.022);
  const book=group(desk,'Open field journal',-.29,.92,.048);book.rotation.y=-.12;
  for(const side of [-1,1]){
    const leaf=box(book,m.paper,.229,.033,.35,side*.119,.019,0);leaf.rotation.z=side*.086;
    for(let j=0;j<5;j++)box(book,m.bark,.135+(j%2)*.026,.001,.006,side*.12,.043,-.113+j*.05);
  }
  box(book,m.books[5],.49,.017,.374,0,.002,0);
  const scr=box(desk,m.linen,.23,.009,.31,-.26,.916,-.29);scr.rotation.y=.22;
  const well=cyl(desk,m.ink,.050,.065,.080,.47,.951,.006,8);
  beam(desk,m.feather,well.position.clone().add(vec(0,.023,0)),vec(.52,1.24,-.066),.01);
  const vane=mesh(desk,new THREE.IcosahedronGeometry(.082,0),m.feather,.512,1.172,-.049);vane.scale.set(.28,1.5,.55);vane.rotation.z=-.21;
  cyl(desk,m.brass,.074,.074,.023,.22,.920,.25,11);
  cyl(desk,m.ink,.059,.059,.008,.22,.934,.25,11);
  box(desk,m.warm,.009,.005,.079,.22,.941,.25).rotation.y=.22;
  lamp(desk,m,.49,.912,-.35,.88);
  const radio=group(desk,'Old camp radio',.15,.919,-.32);
  box(radio,m.deep,.37,.23,.19,0,.12,0);
  box(radio,m.hickory,.35,.20,.023,0,.12,.101);
  for(let j=0;j<4;j++)box(radio,m.ink,.16,.01,.015,-.068,.082+j*.027,.116);
  box(radio,m.warm,.075,.038,.017,.102,.161,.117);
  cyl(radio,m.brass,.023,.023,.022,.1,.083,.114,8).rotation.x=Math.PI/2;
  beam(radio,m.brass,vec(.13,.235,-.045),vec(.19,.43,-.08),.008);
  const stool=group(props,'Carved stool',-2.71,0,.86);
  cyl(stool,m.hickory,.213,.225,.075,0,.449,0,9);
  for(let i=0;i<3;i++){
    const a=i*2.094;
    beam(stool,m.bark,vec(Math.cos(a)*.12,.43,Math.sin(a)*.12),vec(Math.cos(a)*.185,.035,Math.sin(a)*.185),.034);
  }
  // A cardboard crayon sketch clipped to the rear canvas. The exact same
  // art appears in the readable, modal close-up, rather than a different map.
  const chart=group(props,'Wax crayon map on cardboard',.03,1.65,-3.36);
  chart.rotation.z=-.027;
  box(chart,m.bark,2.22,1.53,.030,0,0,0);
  const chartFace=M(0xc6a276,{emissive:0x63503c,emissiveIntensity:.36});
  mesh(chart,new THREE.PlaneGeometry(2.22,1.53),chartFace,0,0,.018);
  if(typeof document!=='undefined'){
    new THREE.TextureLoader().load(AJOL_CRAYON_MAP_URL,texture=>{
      if(disposed){texture.dispose();return;}
      texture.colorSpace=THREE.SRGBColorSpace;
      texture.anisotropy=4;
      chartFace.color.setHex(0xffffff);chartFace.emissive.setHex(0xffffff);
      chartFace.map=texture;chartFace.emissiveMap=texture;chartFace.needsUpdate=true;
    },undefined,()=>{ /* The cardboard fallback stays in place if art cannot load. */ });
  }
  for(const x of [-.90,.90]){
    const clip=box(chart,m.wood,.14,.19,.06,x,.735,.041);
    clip.rotation.z=x*.09;
    box(chart,m.brass,.078,.036,.012,x,.693,.078);
    beam(chart,m.rope,vec(x,.768,.026),vec(.02,1.0,-.027),.014);
  }
  cyl(chart,m.brass,.044,.052,.036,.02,1.0,-.025,8).rotateX(Math.PI/2);
  // Raised cot with patchwork blanket, folded pillow and bed rails.
  const bed=group(props,'Raised sleeping cot',3.23,0,.62);
  for(const x of [-.61,.61])for(const z of [-1.08,1.08])
    box(bed,m.bark,.14,z<0?.86:.49,.14,x,z<0?.43:.243,z);
  box(bed,m.wood,1.32,.16,2.20,0,.36,0);
  box(bed,m.pillow,1.18,.14,2.03,0,.474,0);
  box(bed,m.wood,1.25,.24,.096,0,.65,-1.10);
  beam(bed,m.rope,vec(-.60,.745,-1.04),vec(.60,.745,-1.04),.019);
  const pillow=mesh(bed,new THREE.SphereGeometry(.31,12,6),m.linen,0,.578,-.724);pillow.scale.set(1.51,.27,.65);
  quilt(bed,m,0,.575,-.48);
  const bag=group(props,'Storage and folded canvas',3.97,0,2.65);
  box(bag,m.bark,.64,.33,.45,0,.185,0);box(bag,m.wood,.68,.073,.48,0,.378,0);
  for(const x of [-.22,.22])box(bag,m.iron,.040,.030,.47,x,.42,0);
  box(bag,m.brass,.058,.07,.025,0,.31,.24);
  // Double-door wardrobe. Leave the front clear for equipment management later.
  const ward=group(props,'Wayfarer wardrobe',2.86,0,-2.85);
  box(ward,m.deep,1.415,2.4,.81,0,1.205,0);
  box(ward,m.wood,1.47,.10,.87,0,2.45,0);
  box(ward,m.hickory,1.48,.13,.88,0,.094,0);
  for(const x of [-.356,.356]){
    box(ward,m.wood,.687,2.20,.072,x,1.29,.429);
    box(ward,m.beam,.52,1.72,.016,x,1.34,.468);
    box(ward,m.hickory,.465,1.62,.019,x,1.34,.479);
    box(ward,m.wood,.369,1.48,.009,x,1.34,.493);
    for(const y of [.54,2.03])box(ward,m.iron,.112,.086,.025,x*1.71,y,.49);
    const ring=mesh(ward,new THREE.TorusGeometry(.047,.009,4,9),m.brass,x*.37,1.34,.516);
    ring.rotation.y=Math.PI*.04;
  }
  const folded=group(ward,'Folded spare canvas',-.25,2.51,.006);
  for(let i=0;i<3;i++){const f=box(folded,i%2?m.flap:m.hide,.60-i*.048,.073,.36,0,.035+i*.062,0);f.rotation.y=.025+i*.035;}
  // Entrance lamps and raised lookout light beside the cot.
  for(const x of [-1.10,1.03])lamp(room,m,x,.09,2.90,.91);
  lamp(ward,m,.50,2.51,.08,.89);
  mergeStatic(stat);

  const live=group(root,'Tent lighting');
  const key=new THREE.PointLight(0xffbd81,8.2,8.2,1.83);key.position.set(-1.94,2.31,.48);live.add(key);
  const fill=new THREE.PointLight(0xffd7a6,6.0,6.8,2);fill.position.set(2.92,1.93,-.80);live.add(fill);
  const area=new THREE.HemisphereLight(0xffedce,0x564333,.58);live.add(area);
  const anchors=group(root,'Interaction anchors');
  const features=prompts.map(([id,name,verb,x,z,radius,hook])=>({
    id,name,verb,radius,hook,obj:group(anchors,id,x,0,z),
  }));
  const spawn=vec(0,0,2.38),exit=vec(0,0,3.25);
  function canOccupy(x,z,r=.28){
    if(!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(r)||r<0)return false;
    if(x-r<bounds.minX||x+r>bounds.maxX||z-r<bounds.minZ||z+r>bounds.maxZ)return false;
    return !footprints.some(c=>{
      const dx=Math.max(Math.abs(x-c.x)-c.w*.5,0),dz=Math.max(Math.abs(z-c.z)-c.d*.5,0);
      return dx*dx+dz*dz<=r*r;
    });
  }
  function activate(id,hooks={}){
    const f=features.find(o=>o.id===id);
    return f&&typeof hooks[f.hook]==='function'?hooks[f.hook](f):false;
  }
  function update(time){
    if(!Number.isFinite(time))return;
    key.intensity=8.2+.28*Math.sin(time*4.1)+.13*Math.sin(time*12.6);
    fill.intensity=6.0+.21*Math.sin(time*3.1+.4);
    m.warm.emissiveIntensity=1.05+.072*Math.sin(time*4.1);
  }
  function dispose(){
    if(disposed)return;disposed=true;
    const materials=new Set(),textures=new Set();
    root.traverse(o=>{
      o.geometry?.dispose();
      if(o.material)materials.add(o.material);
    });
    materials.forEach(m=>{if(m.map)textures.add(m.map);m.dispose();});
    textures.forEach(t=>t.dispose());
    root.removeFromParent();root.clear();
  }
  return {group:root,spawn,exit,bounds,colliders:footprints,features,canOccupy,activate,update,dispose};
}
