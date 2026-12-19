import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const V=(...v)=>new T.Vector3(...v),up=V(0,1,0),tau=Math.PI*2;
const rgb=c=>[(c>>16)&255,(c>>8)&255,c&255];
const rand=(n=0x52a1ce)=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
function group(parent,name,x=0,y=0,z=0){const g=new T.Group();g.name=name;g.position.set(x,y,z);parent.add(g);return g;}
function mesh(p,geo,m,x=0,y=0,z=0){const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.receiveShadow=true;p.add(o);return o;}
const B=(p,m,w,h,d,x=0,y=0,z=0)=>mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z);
const C=(p,m,t,b,h,x=0,y=0,z=0,n=6)=>mesh(p,new T.CylinderGeometry(t,b,h,n),m,x,y,z);
function ico(p,m,w,h,d,x,y,z){const q=mesh(p,new T.IcosahedronGeometry(1,0),m,x,y,z);q.scale.set(w,h,d);return q;}
function beam(p,m,a,b,r=.065,s=r,n=5){const av=V(...a),bv=V(...b),q=C(p,m,s,r,av.distanceTo(bv),0,0,0,n);q.position.copy(av).lerp(bv,.5);q.quaternion.setFromUnitVectors(up,bv.sub(av).normalize());return q;}
const mat=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.93,...extra});
function texture(color,type){const w=128,h=64,b=new Uint8Array(w*h*4),r=rand(color^0x28192),base=rgb(color);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const coast=Math.sin(x*.096+y*.109)+.64*Math.cos(y*.47-x*.34),knot=Math.exp(-((x-61)**2/180+(y-20)**2/16));
  let f=type==='wood'? .94+.098*Math.sin(y*.95+.8*Math.cos(x*.08)+2*knot)+.05*Math.cos(y*2.05+.07*x)-.21*knot+r()*.19 : type==='metal'? .76+.14*coast+r()*.29 : .92+.10*coast+r()*.13;
  if(type==='wood'&&(x<4||x>w-6))f*=.82;
  if(type==='wood'&&((y+(x>>3))%13===0)&&x>34&&x<52)f*=.76;
  const i=(x+y*w)*4;for(let k=0;k<3;k++)b[i+k]=Math.max(0,Math.min(255,Math.round(base[k]*f)));b[i+3]=255;
 }
 const t=new T.DataTexture(b,w,h);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.anisotropy=2;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;return t;
}
function batch(st){st.updateMatrixWorld(true);const inv=st.matrixWorld.clone().invert(),map=new Map();st.traverse(o=>{if(!o.isMesh)return;const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(inv.clone().multiply(o.matrixWorld));const arr=map.get(o.material)||[];arr.push(g);map.set(o.material,arr);o.geometry.dispose();});st.clear();for(const [m,a] of map){const g=mergeGeometries(a);a.forEach(x=>x.dispose());if(!g)throw Error('Sluice incompatible mesh');mesh(st,g,m);}}
function planks(p,m,r,x0,x1,z0,z1){const n=Math.ceil((z1-z0)/.33),h=(z1-z0)/n;
 for(let j=0;j<n;j++){let x=x0;while(x<x1-.001){const nx=Math.min(x1,x+1.25+2.55*r());const z=z0+(j+.5)*h;
 B(p,r()<.23?m.worn:r()<.25?m.dark:m.wood,Math.max(.015,nx-x-.014),.12,h-.012,(x+nx)/2,-.06,z);
 if(nx-x>.59&&j%2===0)for(const f of [-1,1])C(p,m.iron,.027,.027,.01,x+.09,.003,z+f*h*.24,5);x=nx;
 }} }
function rail(p,m,x,z,nx,nz,h=.91){for(const a of [.36,h])beam(p,a===h?m.wood:m.dark,[x,a,z],[nx,a,nz],a===h?.088:.049,a===h?.088:.049,4);const n=Math.ceil(Math.hypot(nx-x,nz-z)/1.83);for(let i=0;i<=n;i++){const q=i/n,u=x+q*(nx-x),v=z+q*(nz-z);B(p,m.dark,.16,h+.14,.16,u,h*.50,v);B(p,m.worn,.202,.062,.202,u,h+.095,v);}}
function lamp(p,m,x,y,z){B(p,m.iron,.26,.075,.24,x,y-.18,z);B(p,m.fire,.16,.25,.16,x,y,z);C(p,m.iron,.064,.19,.135,x,y+.18,z,4).rotation.y=tau/8;for(const j of [-1,1])for(const k of [-1,1])B(p,m.iron,.022,.27,.022,x+j*.097,y,z+k*.094);}
function sign(p,m,title,under,w,h,x,y,z){const g=group(p,title,x,y,z);B(g,m.dark,w,h,.11);B(g,m.wood,w-.075,h-.080,.05,0,0,.063);if(typeof document==='undefined')return;const c=document.createElement('canvas');c.width=512;c.height=128;const ctx=c.getContext('2d');if(!ctx)return;ctx.textAlign='center';ctx.fillStyle='#f4ce8e';ctx.font='bold 50px Georgia,serif';ctx.fillText(title,257,61,466);ctx.fillStyle='#cfad78';ctx.font='bold 24px Georgia,serif';ctx.fillText(under,252,99,452);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;mesh(g,new T.PlaneGeometry(w-.14,h-.10),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}),0,0,.095);}
function wheel(p,m,x,y,z,r,flat=false){const g=group(p,'copper handwheel',x,y,z);g.rotation.x=flat?-Math.PI/2:0;g.rotation.y=flat?0:Math.PI;const q=group(g,'wheel motion');mesh(q,new T.TorusGeometry(r,.057,7,22),m.copper);mesh(q,new T.TorusGeometry(r-.06,.019,6,22),m.jade,0,0,.047);for(let i=0;i<8;i++){const a=i*tau/8,dx=Math.cos(a)*r,dy=Math.sin(a)*r;beam(q,m.copper,[0,0,0],[dx,dy,0],.042,.027);ico(q,m.jade,.06,.06,.047,dx,dy,0);}return q;}
function reed(p,m,r,x,y,z,n=6){for(let j=0;j<n;j++){const ox=x+(r()-.5)*.57,oz=z+(r()-.5)*.53,dx=(r()-.5)*.38,dz=(r()-.5)*.33,h=.31+r()*.66;beam(p,m.reed,[ox,y,oz],[ox+dx,y+h,oz+dz],.025,.008,4);if(j%3===0)beam(p,m.yarrow,[ox+dx*.83,y+h*.76,oz+dz*.83],[ox+dx,y+h,oz+dz],.033,.022,4);}}
function tree(p,m,r,x,z,h){const dx=(r()-.5)*h*.36,dz=(r()-.5)*h*.40;beam(p,m.dark,[x,-.2,z],[x+dx*.4,h*.46,z+dz*.4],h*.093,h*.052,7);beam(p,m.dark,[x+dx*.4,h*.46,z+dz*.4],[x+dx,h*.90,z+dz],h*.058,h*.02,6);for(let i=0;i<5;i++){const a=tau*i/5+r(),u=Math.cos(a),v=Math.sin(a),bx=x+dx+u*h*.31,bz=z+dz+v*h*.31,by=h*(.65+r()*.3);beam(p,m.dark,[x,.62,z],[x+u*h*.32,-.22,z+v*h*.32],h*.043,.02);beam(p,m.dark,[x+dx*.5,h*.53,z+dz*.5],[bx,by,bz],.11,.027);ico(p,i%2?m.moss:m.deep,h*.29,h*.18,h*.22,bx,by,bz).rotation.y=r()*tau;for(let j=0;j<2;j++)beam(p,m.reed,[bx+(r()-.5)*.64,by,bz],[bx+(r()-.5)*.64,by-.43-r()*1.1,bz+.14],.018,.007,4);}}
function strip(p,m,ps,width,y){for(let i=1;i<ps.length;i++){const [x,z]=ps[i-1],[nx,nz]=ps[i];B(p,m,Math.hypot(nx-x,nz-z)+.032,.012,width,(x+nx)/2,y,(z+nz)/2).rotation.y=-Math.atan2(nz-z,nx-x);}}
function bank(p,m,r,x0,x1,z0,z1){B(p,m.peat,x1-x0,.039,z1-z0,(x0+x1)/2,-.02,(z0+z1)/2);const edges=[[[x0,z0],[x1,z0],[0,-1]],[[x1,z0],[x1,z1],[1,0]],[[x1,z1],[x0,z1],[0,1]],[[x0,z1],[x0,z0],[-1,0]]];
 for(const [[x,z],[nx,nz],[ex,ez]] of edges){const n=Math.ceil(Math.hypot(nx-x,nz-z)/.82);const studs=[];
  for(let i=0;i<=n;i++){const q=i/n,xx=x+(nx-x)*q,zz=z+(nz-z)*q,a=i===0||i===n?.16:.25+r()*.82,b=.33+r()*.31;studs.push([[xx,-.002,zz],[xx+ex*a,-.09-r()*.11,zz+ez*a],[xx+ex*(a+b),-.57,zz+ez*(a+b)]]);}
  for(let i=1;i<=n;i++){const a=studs[i-1],b=studs[i];for(let level=0;level<2;level++){const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute([a[level],b[level],a[level+1],b[level+1]].flat(),3));geo.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,0,1,1,1],2));geo.setIndex([0,1,2,2,1,3]);geo.computeVertexNormals();mesh(p,geo,level===1?(i%4?m.wet:m.stone):(i%4?m.peat:m.moss));}if(r()<.52){const [xx,,zz]=b[1];ico(p,i%3?m.stone:m.wet,.23+r()*.21,.07+r()*.19,.14+r()*.22,xx,-.19,zz).rotation.y=r()*tau;if(i%2===0)reed(p,m,r,xx+ex*.25,-.31,zz+ez*.25,4);}}
 }
}

export function buildDrownedSluiceScene(){
 const g=new T.Group();g.name='Drowned Sluice | Weeping Fjarts';const scene=group(g,'Embankments and sluice timber'),r=rand();
 const wood=c=>mat(0xffffff,{map:texture(c,'wood')}),silt=c=>mat(0xffffff,{map:texture(c,'dirt')}),metal=c=>mat(0xffffff,{map:texture(c,'metal'),metalness:.29,roughness:.76});
 const m={wood:wood(0x7f583d),worn:wood(0xac7850),dark:wood(0x453729),wet:silt(0x354b38),moss:silt(0x526344),peat:silt(0x514331),path:silt(0x85674a),deep:mat(0x354d36),reed:mat(0x697c48),lime:mat(0x9aaa54),yarrow:mat(0x7d5637),stone:silt(0x61746b),iron:metal(0x383f3a),jade:metal(0x528374),copper:metal(0xc2854c),cream:mat(0xc8ad7b),book:mat(0x654336),red:mat(0xa55335),fire:mat(0xffcf75,{emissive:0xffa83b,emissiveIntensity:1.9}),ink:mat(0x393329)};
 const wt=texture(0x446e61,'water');wt.repeat.set(8,10);const water=mesh(g,new T.PlaneGeometry(80,82),mat(0xaccaaf,{map:wt,roughness:.63,emissive:0x2c554d,emissiveIntensity:.35}),0,-.55,3);water.rotation.x=-tau/4;
 bank(scene,m,r,-20,-8,-2,13);bank(scene,m,r,5,19,-5,13);B(scene,m.moss,23,1.21,8,-16,-.61,-7.99);B(scene,m.moss,19,.93,8,14,-.52,-9.2);
 strip(scene,m.path,[[-15,12.72],[-15,5.52],[-12.3,2.64],[-8.06,2.64]],2.55,.004);
 strip(scene,m.path,[[5.08,2.56],[8.75,2.56],[12,1.41],[12,.19]],2.40,.004);
 strip(scene,m.path,[[12,1.46],[14,4.79],[14,7.8],[10.56,10.53],[5.04,10.53]],1.73,.004);
 strip(scene,m.path,[[-8.02,10.53],[-11.4,10.21],[-14.8,10.19]],1.75,.004);
 for(const [x0,x1,z0,z1] of [[-8,-3,0,5],[-10,-5,5,9],[-3,5,1,4],[-8,5,9,12]])planks(scene,m,r,x0,x1,z0,z1);
 for(const [x,z,nx,nz] of [[-8,0,-3,0],[-3,0,-3,1],[-3,4,-3,5],[-5,5,-5,9],[-8.2,8.98,-5,8.98],[-2.87,1.03,4.98,1.03],[-2.87,3.97,4.98,3.97],[-7.98,9.03,4.98,9.03],[-7.98,11.97,4.98,11.97]])rail(scene,m,x,z,nx,nz);
 for(const [xs,zs] of [[[-7.72,-4.40],[.17,4.82]],[[-2.35,1.35,4.34],[1.16,3.82]],[[-6.99,-3.62,-.47,2.8],[9.16,11.84]]])for(const x of xs)for(const z of zs){B(scene,m.dark,.26,1.20,.26,x,-.64,z);B(scene,m.jade,.27,.089,.27,x,-.47,z);}
 for(const z of [.14,4.90]){B(scene,m.wet,1.70,.84,1.18,-2.69,-.45,z);B(scene,m.stone,1.32,.69,1.03,-2.69,.25,z);B(scene,m.dark,.36,3.38,.38,-2.69,1.89,z);B(scene,m.worn,.52,.15,.53,-2.69,3.60,z);B(scene,m.jade,.39,.28,.41,-2.69,1.32,z);for(const x of [-3.02,-2.32])B(scene,m.iron,.08,3.00,.095,x,1.68,z+(z<2?.16:-.16));beam(scene,m.wood,[-2.68,.35,z],[-3.87,2.22,z],.096,.089,4);}
 B(scene,m.dark,.47,.32,5.28,-2.69,3.23,2.54);B(scene,m.worn,.58,.12,5.42,-2.69,3.45,2.54);B(scene,m.iron,.55,.16,.61,-2.69,3.57,2.54);beam(scene,m.copper,[-2.69,2.04,2.54],[-2.69,3.84,2.54],.062,.079,8);
 const shutter=group(g,'Counterweighted moving spillway gate',-2.69,0,2.54);
 for(let i=0;i<10;i++){const z=-1.50+(i+.5)*.30;B(shutter,i%3?m.dark:m.wood,.17,1.81,.287,0,.91,z);for(const y of [.22,1.58])B(shutter,i%3?m.iron:m.copper,.046,.059,.062,-.11,y,z);}
 for(const y of [.21,1.58])B(shutter,m.iron,.23,.13,3.12,0,y,0);beam(shutter,m.wood,[-.103,.23,-1.46],[-.103,1.59,1.46],.069,.070,4);B(shutter,m.copper,.27,.22,.34,0,1.83,0);batch(shutter);
 B(scene,m.dark,.37,1.30,.55,-3.61,.63,4.04);B(scene,m.jade,.57,.41,.56,-3.61,1.29,4.04);const winch=wheel(g,m,-3.61,1.30,3.70,.397);
 const brace=group(g,'seating timber brace',-4.97,.55,1.09);B(brace,m.worn,.155,1.12,.15,0,.23,0);B(brace,m.iron,.213,.13,.22,0,.76,0);B(scene,m.dark,.40,1.12,.40,-5.04,.51,1.01);
 beam(scene,m.jade,[-7.11,-.22,7.80],[-7.11,.91,7.80],.15,.10,8);beam(scene,m.jade,[-7.11,.14,7.8],[-5.30,.14,7.8],.146,.13,8);beam(scene,m.jade,[-5.29,-.26,7.8],[11.15,-.26,7.8],.104,.104,8);const sideWheel=wheel(g,m,-7.11,.95,7.8,.30,true);
 B(scene,m.iron,.27,1.10,.31,-7.51,.54,.52);B(scene,m.copper,.38,.65,.17,-7.51,1.24,.72);B(scene,m.cream,.29,.51,.027,-7.51,1.25,.83);for(let i=0;i<6;i++)B(scene,i>3?m.red:m.iron,.09,.022,.023,-7.55,1.057+i*.073,.845);const needle=group(g,'Feed pressure float',-7.51,1.112,.880);B(needle,m.red,.026,.285,.021,0,.139,0);
 for(const [x,z] of [[-8.20,.05],[-5.1,4.88],[4.90,1.12],[6.11,9.12],[-8.21,11.91]]){B(scene,m.dark,.16,2.22,.16,x,1.08,z);B(scene,m.wood,.43,.095,.14,x+.14,2.12,z);lamp(scene,m,x+.276,1.85,z);}
 sign(scene,m,'WATCH THE FEED','HEARTH ROAD  /  WEST BANK',1.47,.42,-9.24,1.10,.84);sign(scene,m,'BYPASS','LIVING ROOT',1.29,.416,-6.43,1.14,8.90);
 function bar(name,x){const p=group(g,name,x,0,9.05);B(p,m.dark,.17,.98,.19,0,.49,.05);B(p,m.worn,.16,.13,2.83,0,.74,1.47);B(p,m.dark,.13,.095,2.83,0,.40,1.47);for(let i=0;i<5;i++)B(p,m.wood,.085,.57,.14,0,.58,.34+i*.51);B(p,m.copper,.204,.21,.28,0,.74,2.70);batch(p);return p;}
 const west=bar('Service crossing west locked bar',-8.03),east=bar('Service crossing east locked bar',5.04);const lever=group(g,'Service release lever',6.08,.86,9.17);B(scene,m.dark,.24,1.14,.23,6.08,.55,9.08);B(lever,m.jade,.095,.36,.10,0,.11,0);ico(lever,m.copper,.083,.085,.083,0,.31,0);sign(scene,m,'SERVICE WALK','WEST RETURN',1.29,.38,6.88,1.06,9.19);
 const hut=group(scene,'Keeper’s hut | warm distant landmark',12,0,-.65);planks(hut,m,r,-2.97,2.97,-4.1,.33);
 for(const x of [-3,3])for(const z of [-4.05,-2.07,-.10]){B(hut,m.dark,.17,2.84,.17,x,1.39,z);B(hut,m.stone,.29,.24,.28,x,.075,z);}
 for(let i=0;i<6;i++){const y=(i+.5)*.445;B(hut,i%3?m.wood:m.worn,6,.428,.126,0,y,-4.08);for(const x of [-3,3]){if(i===2||i===3){B(hut,m.wood,.133,.428,1.24,x,y,-3.48);B(hut,m.wood,.133,.428,1.36,x,y,-.62);}else B(hut,i%3?m.wood:m.dark,.133,.426,4.14,x,y,-2.07);}}
 for(const x of [-3,3]){B(hut,m.fire,.058,.87,1.24,x,1.31,-2.06);for(const y of [.89,1.30,1.71])B(hut,m.dark,.17,.06,1.32,x,y,-2.06);B(hut,m.dark,.17,.91,.057,x,1.31,-2.06);}
 for(let i=0;i<10;i++){const x=-3.24+i*.72;B(hut,i%3?m.dark:m.wood,.71,.15,2.65,x,2.99,-3.10).rotation.x=.267;B(hut,i%3?m.wood:m.worn,.70,.16,.19,x,2.69,-1.76);}
 for(const x of [-3.14,3.14])beam(hut,m.worn,[x,3.39,-4.43],[x,2.63,-1.73],.11,.11,4);
 sign(hut,m,'KEEPER’S HUT','WEEPING FJARTS  /  FEED RECORDS',2.61,.48,0,2.63,-1.63);
 for(const x of [-2.41,2.41]){lamp(hut,m,x,1.96,-.14);beam(hut,m.worn,[x,2.22,-.55],[x,2.22,-.07],.057);}
 B(hut,m.dark,2.02,1.32,.156,.02,1.82,-3.94);B(hut,m.fire,1.82,1.14,.048,.02,1.82,-3.84);for(const x of [-.60,-.02,.61])B(hut,m.wood,.056,1.22,.075,x,1.82,-3.76);B(hut,m.dark,1.93,.069,.086,.01,1.82,-3.75);B(hut,m.worn,2.20,.10,.24,.01,1.22,-3.79);
 const desk=group(hut,'Waterkeeper’s evidence desk',0,0,-.48);B(desk,m.worn,2.32,.14,.68,0,.84,0);B(desk,m.wood,2.17,.14,.53,0,.72,0);for(const x of [-1,1])for(const z of [-.235,.235])B(desk,m.dark,.109,.76,.106,x,.37,z);B(desk,m.book,.861,.062,.515,-.21,.949,-.01);for(const j of [-1,1]){B(desk,m.cream,.367,.026,.457,-.21+j*.197,.998,-.014).rotation.z=j*.050;for(let i=0;i<5;i++)B(desk,i===3?m.red:m.ink,.215-i%2*.053,.004,.012,-.21+j*.197,1.023,-.15+i*.065);}C(desk,m.iron,.083,.098,.12,.64,.972,-.11,8);beam(desk,m.cream,[.64,1.015,-.115],[.78,1.21,-.14],.016,.008,4);
 B(hut,m.worn,4.18,.104,.42,0,1.10,-3.4);for(let i=0;i<13;i++)B(hut,[m.book,m.red,m.cream,m.wet][i%4],.14+r()*.09,.17+r()*.17,.24,-1.73+i*.28,1.26,-3.37).rotation.z=(r()-.5)*.14;
 const porch=new T.PointLight(0xffa24d,23,7.9,2);porch.position.set(12,2.28,-.55);g.add(porch);const windowPool=new T.PointLight(0xffb565,12,5.8,2);windowPool.position.set(12,1.94,-3.33);g.add(windowPool);
 const creek=[[11.18,7.81],[12.27,7.60],[13.26,7.15],[14.13,6.99],[14.65,6.82]],runoff=group(g,'Bypass runoff flows to living roots');strip(scene,m.wet,creek,.55,.013);strip(runoff,mat(0x346e60,{emissive:0x34816a,emissiveIntensity:.30,roughness:.52}),creek,.365,.029);
 const leaves=group(g,'Living root shoots',14.62,.06,6.81);for(let i=0;i<9;i++){const a=i*tau/9,dx=Math.cos(a),dz=Math.sin(a),b=.40+r()*.32;beam(scene,m.dark,[14.62,.35,6.81],[14.62+dx*b,.024,6.81+dz*b],.097,.025);beam(leaves,m.reed,[dx*.23,0,dz*.22],[dx*b,.17+(.62-b),dz*b],.031,.008,4);ico(leaves,m.lime,.089,.041,.068,dx*b,.17+(.62-b),dz*b).rotation.y=a;}
 for(const [x,z,h] of [[-20.8,10.6,5.1],[-23,4.7,6.6],[-19.4,-3.1,5.7],[-14.4,-4.8,6.7],[-9.7,-5.3,5.1],[-8.3,-8.4,6.3],[5.7,-7.3,6],[9.6,-8.4,5.8],[15.1,-7.7,6.4],[18.8,-6.7,5.8],[21,-2.2,5.8],[21.5,4.8,6.8],[20.8,10.4,5.3]])tree(scene,m,r,x,z,h);
 for(let i=0;i<22;i++){const a=i*tau/22;tree(scene,m,r,Math.cos(a)*(28+r()*5),3+Math.sin(a)*(22+r()*6),3+r()*3.5);}
 for(let i=0;i<32;i++){const x=i%2?-8.1+r()*.40:4.8-r()*.36,z=-9+r()*28;if(z>0&&z<5.1||z>8.7&&z<12.4)continue;reed(scene,m,r,x,-.42,z);ico(scene,m.stone,.21+r()*.37,.15+r()*.22,.19+r()*.32,x,-.41,z).rotation.y=r()*tau;}
 for(const [x,z] of [[-19.4,3.7],[-19.5,.2],[-12.8,-1.5],[-9.3,12.74],[17.9,9.4],[17.75,7.1],[18.3,11.1],[6.13,12.65],[7.0,-4.62]])for(let i=0;i<4;i++)reed(scene,m,r,x+(r()-.5)*1.15,-.002,z+(r()-.5)*.59,5);
 const foam=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:0xd0debb,transparent:true,opacity:.44,depthWrite:false}),39);foam.name='Main-channel surface marks';foam.frustumCulled=false;foam.instanceMatrix.setUsage(T.DynamicDrawUsage);g.add(foam);
 const glint=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:0xc1ecbc,transparent:true,opacity:.87,depthWrite:false}),12);glint.name='Moving bypass reflection';glint.frustumCulled=false;glint.instanceMatrix.setUsage(T.DynamicDrawUsage);g.add(glint);
 const trace=Array.from({length:foam.count},()=>[r(),-7.72+r()*12.0,.014+r()*.061,.24+r()*.64,(r()-.5)*.12]);const lens=new T.Object3D();let previous=0,phase=0,branchPhase=0;const lerp=(a,b,t)=>a+(b-a)*t;
 batch(scene);batch(leaves);batch(runoff);
 function update(time=0,state={}){const dt=Math.max(0,Math.min(.15,time-previous));previous=time;const ease=time===0?1:1-Math.exp(-dt*6);
  if(state.flowing!==false)phase+=dt*(state.surge?2.1:1);if(state.valve)branchPhase+=dt;
  wt.offset.set(Math.sin(phase*.12)*.01,-phase*.034);foam.material.opacity=state.surge?.60:state.flowing===false?.22:.42;
  shutter.position.y=lerp(shutter.position.y,state.gate?2.04:0,ease);shutter.position.z=2.54+(state.shudder&&!state.gate?Math.sin(time*29)*.026:0);
  winch.rotation.z=lerp(winch.rotation.z,state.gate?-tau*.92:state.ready?-.23:state.shudder?Math.sin(time*31)*.06:0,ease);sideWheel.rotation.z=lerp(sideWheel.rotation.z,state.valve?1.58:0,ease);brace.rotation.x=lerp(brace.rotation.x,state.brace?.13:-.49,ease);needle.rotation.z=lerp(needle.rotation.z,state.shudder?-.60:state.surge?-.81:state.ready?.57:state.flowing!==false?Math.sin(phase*1.6)*.17:.45,ease);
  west.rotation.y=lerp(west.rotation.y,state.latch?-tau/4:0,ease);east.rotation.y=lerp(east.rotation.y,state.latch?tau/4:0,ease);lever.rotation.x=lerp(lever.rotation.x,state.latch?-.59:.11,ease);
  for(let i=0;i<trace.length;i++){const [seed,x,w,d,y]=trace[i];lens.position.set(x+.10*Math.sin(phase*.60+seed*tau),-.539,-26+((seed+phase*.046)%1)*53);lens.scale.set(w,.007,d);lens.rotation.y=y;lens.updateMatrix();foam.setMatrixAt(i,lens.matrix);}foam.instanceMatrix.needsUpdate=true;
  runoff.visible=leaves.visible=glint.visible=Boolean(state.valve);
  if(glint.visible){for(let i=0;i<glint.count;i++){const t=((i/glint.count+branchPhase*.34)%1)*4,k=Math.floor(t),q=t-k,[x,z]=creek[k],[nx,nz]=creek[k+1];lens.position.set(lerp(x,nx,q),.043,lerp(z,nz,q)+.05*Math.sin(i*2.21));lens.rotation.y=-Math.atan2(nz-z,nx-x);lens.scale.set(i%3?.114:.21,.004,i%3?.035:.073);lens.updateMatrix();glint.setMatrixAt(i,lens.matrix);}glint.instanceMatrix.needsUpdate=true;} }
 update(0,{});return {group:g,update};
}
