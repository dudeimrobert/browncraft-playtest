import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// The trader's counter, set on his far side and turned to the road, so it never hides him from the well. Local Z faces the customer.
// Same plain matte palette as the forge and camp. No lettering here, his sign already has it.
export const STALL_OFFSET=Object.freeze({x:-3.7,z:1.9});
const SOLIDS=[{x:-.85,z:0,r:.55},{x:0,z:0,r:.6},{x:.85,z:0,r:.55},{x:1.72,z:.35,r:.42}];
const wobble=n=>{const v=Math.sin(n*43.331+9.12)*13758.5453;return v-Math.floor(v)-.5;};

export function buildAjolStall(origin,{groundAt}={}){
 const root=new THREE.Group();root.name='Trader stall';root.position.copy(origin);
 root.userData.hubSolids=SOLIDS.map(s=>({...s}));
 const by=new Map(),mat=(color,roughness=.94,more={})=>new THREE.MeshStandardMaterial({color,roughness,...more});
 const wood=[0x71513a,0x825d40,0x64432d,0x7a573c].map(c=>mat(c)),dark=mat(0x4a3324),
  canvas=mat(0x9c8859,.98,{side:THREE.DoubleSide}),patch=mat(0x7d4c32,.98,{side:THREE.DoubleSide}),hide=mat(0x844e34,.88),burlap=mat(0xa08a5c,.98),
  clay=mat(0x9a5a38,.82),cork=mat(0xb08a58),iron=mat(0x343c3d,.67),
  brew=mat(0x7a4a1c,.35,{emissive:0x5a2c08,emissiveIntensity:.45}),lamp=mat(0xffd48a,.8,{emissive:0xffa94d,emissiveIntensity:1.5});
 const e=new THREE.Euler(),q=new THREE.Quaternion(),m4=new THREE.Matrix4(),one=new THREE.Vector3(1,1,1),v=new THREE.Vector3();
 const put=(geo,m,x,y,z,rx=0,ry=0,rz=0)=>{const g=geo.index?geo.toNonIndexed():geo;if(g!==geo)geo.dispose();g.applyMatrix4(m4.compose(v.set(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),one));if(!by.has(m))by.set(m,[]);by.get(m).push(g);};
 const box=(m,x,y,z,w,h,d,rx,ry,rz)=>put(new THREE.BoxGeometry(w,h,d),m,x,y,z,rx,ry,rz);
 const cyl=(m,x,y,z,a,b,h,n=9,rx,ry,rz)=>put(new THREE.CylinderGeometry(a,b,h,n),m,x,y,z,rx,ry,rz);
 const dip=(x,z)=>{const y=groundAt?.(origin.x+x,origin.z+z);return Number.isFinite(y)?Math.max(-.6,Math.min(.6,y-origin.y)):0;};
 // Counter front, uneven planks with gaps.
 for(let i=0;i<9;i++){const x=-1.2+i*.3;box(wood[i%4],x,.52+wobble(i)*.05,.46,.265,.98+wobble(i+20)*.08,.07,0,0,wobble(i+40)*.05);}
 for(let i=0;i<4;i++)box(wood[(i+1)%4],wobble(i)*.05,1.06,-.33+i*.235,2.86+wobble(i+5)*.12,.08,.215,0,wobble(i+9)*.015,0);
 box(dark,0,.3,.40,2.6,.09,.06);box(dark,0,.82,.40,2.6,.09,.06);
 // Corner posts reach the ground on the slope.
 for(const [x,z,h] of [[-1.38,.62,2.5],[1.38,.62,2.42],[-1.38,-.72,2.95],[1.38,-.72,2.9]]){const y=dip(x,z)-.12;cyl(dark,x,(h+y)/2,z,.055,.075,h-y,7,0,0,wobble(x+z)*.03);}
 cyl(dark,0,2.45,.62,.04,.045,3.05,7,0,0,Math.PI/2);cyl(dark,0,2.92,-.72,.04,.045,3.05,7,0,0,Math.PI/2);
 // Patched canvas awning that sags between its two poles, with a ragged front hem.
 const cloth=new THREE.PlaneGeometry(3.2,1.62,14,5),a=cloth.attributes.position;
 for(let i=0;i<a.count;i++){const x=a.getX(i),t=a.getY(i)/1.62;a.setZ(i,-.11*Math.cos(x*Math.PI/3.2)*(1-t*t*2)+wobble(i)*.018);if(t<-.49)a.setY(i,a.getY(i)-.10*Math.abs(Math.sin(x*4.7))-.03);}
 cloth.computeVertexNormals();put(cloth,canvas,0,2.70,-.05,-Math.PI/2+.34,0,0);
 for(const [x,z,w,h,r] of [[-.82,.18,.44,.36,.12],[.66,-.28,.36,.42,-.2],[1.05,.36,.28,.26,.3]])put(new THREE.PlaneGeometry(w,h),patch,x,2.765-z*.354-.06*Math.cos(x),z-.05,-Math.PI/2+.34,0,r);
 // Goods the trader really sells: flasks, a rolled hide, a strapped pack.
 for(const [x,z,s] of [[-1.05,.18,1],[-.78,.02,.82],[-.55,.24,.92]]){put(new THREE.IcosahedronGeometry(.13*s,1),brew,x,1.10+.12*s,z);cyl(clay,x,1.10+.27*s,z,.045*s,.06*s,.12*s,8);cyl(cork,x,1.10+.35*s,z,.04*s,.035*s,.06*s,7);}
 cyl(hide,.02,1.20,.02,.105,.105,.62,10,0,.35,Math.PI/2);cyl(burlap,.02,1.20,.02,.112,.112,.06,10,0,.35,Math.PI/2);
 box(hide,.72,1.29,.0,.42,.38,.26,0,-.25,0);box(dark,.72,1.40,.02,.44,.13,.29,0,-.25,0);box(cork,.72,1.33,.155,.07,.09,.03,0,-.25,0);
 // Sack and crate stand at the open end.
 {const y=dip(1.72,.35);box(wood[2],1.78,y+.24,.30,.56,.5,.5,0,.28,0);box(wood[1],1.78,y+.50,.30,.61,.06,.55,0,.28,0);}
 {const y=dip(-1.72,.35);put(new THREE.IcosahedronGeometry(.34,1),burlap,-1.78,y+.28,.30);cyl(burlap,-1.78,y+.64,.30,.13,.09,.16,8);cyl(hide,-1.78,y+.58,.30,.10,.10,.05,8);}
 // Lantern under the front pole. It glows on its own and adds no scene light.
 cyl(iron,1.02,2.32,.62,.012,.012,.22,5);cyl(iron,1.02,2.21,.62,.03,.12,.07,6);cyl(lamp,1.02,2.07,.62,.085,.085,.20,6);cyl(iron,1.02,1.95,.62,.11,.11,.04,6);
 for(const [m,list] of by){const g=mergeGeometries(list,false);list.forEach(o=>o.dispose());const o=new THREE.Mesh(g,m);o.receiveShadow=true;o.name='Trader stall '+m.color.getHexString();root.add(o);}
 return root;
}
