// Deck-local stairwell shared by the floor cut, stair art, movement and prompt.
import * as T from 'three';
export const GULLET_HATCH=Object.freeze({x0:9.84,x1:13.38,z0:2.10,z1:4.20});
export const GULLET_STAIR_ID='gullet-stairs';
export const GULLET_STAIR_SPOTS=Object.freeze({
 [GULLET_STAIR_ID]:{name:'the Lantern Hold',verb:'Descend to',label:'Descend to the Lantern Hold'},
 'gullet-up':{name:'the market deck',verb:'Climb to',label:'Climb to the market deck'},
 'bayou-tavern':{name:'the galley menu',verb:'Read',label:'Read the galley menu'},
 'gullet-innkeeper':{name:'Brindle',verb:'Talk to',label:'Talk to Brindle'},
 'gullet-gather':{name:'the long table',verb:'Join',label:'Join the long table'},
 'gullet-rest-a':{name:'the Stillwater Room',verb:'Rest in',label:'Rest in the Stillwater Room'},
 'gullet-rest-b':{name:'the Reed Room',verb:'Rest in',label:'Rest in the Reed Room'},
});
// The deck is rectangular here but the waterline hull narrows under it. Reserve
// a real dry prism behind the well's boards: hull faces stop inside that prism
// and the transparent basin plane never draws above the lower treads.
const DRY_MARGIN=.031;
const dry=Object.freeze({
 x0:GULLET_HATCH.x0-DRY_MARGIN,x1:GULLET_HATCH.x1+DRY_MARGIN,
 z0:GULLET_HATCH.z0-DRY_MARGIN,z1:GULLET_HATCH.z1+DRY_MARGIN
});
export function makeGulletDryWaterGeometry(width,height,boatX,boatZ){
 const left=-width/2,right=width/2,top=-height/2,bottom=height/2;
 const x0=Math.max(left,boatX+dry.x0),x1=Math.min(right,boatX+dry.x1);
 const z0=Math.max(top,boatZ+dry.z0),z1=Math.min(bottom,boatZ+dry.z1);
 const positions=[],indices=[];
 const rect=(a,b,c,d)=>{
  if(a>=b||c>=d)return;
  const o=positions.length/3;
  positions.push(a,0,c,a,0,d,b,0,d,b,0,c);
  indices.push(o,o+1,o+2,o,o+2,o+3);
 };
 if(x0>=x1||z0>=z1)rect(left,right,top,bottom);
 else {
  rect(left,right,top,z0);rect(left,right,z1,bottom);
  rect(left,x0,z0,z1);rect(x1,right,z0,z1);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 g.setIndex(indices);g.computeVertexNormals();return g;
}

// Split triangles against the four vertical well planes. Keep each outside
// piece and discard only the remaining interior. This retains exterior
// strakes, grain UVs, normals and tint rather than hiding a whole bow wedge.
export function cutGulletDryWell(geometry){
 const attributes=Object.entries(geometry.attributes);
 const positions=geometry.attributes.position,idx=geometry.index;
 const count=idx?.count??positions.count;
 const result=attributes.map(()=>[]);
 const item=i=>attributes.map(([,a])=>Array.from({length:a.itemSize},(_,c)=>a.array[i*a.itemSize+c]));
 const push=(list)=>{
  if(list.length<3)return;
  for(let i=1;i<list.length-1;i++)for(const v of [list[0],list[i],list[i+1]])
   v.forEach((row,k)=>{for(const n of row)result[k].push(n);});
 };
 const posIndex=attributes.findIndex(([key])=>key==='position');
 const interpolate=(a,b,t)=>a.map((row,k)=>row.map((n,j)=>n+(b[k][j]-n)*t));
 const boundaries=[
  [0,dry.x0,1],[0,dry.x1,-1],[2,dry.z0,1],[2,dry.z1,-1]
 ];
 let changed=false;
 for(let i=0;i<count;i+=3){
  const triangle=[i,i+1,i+2].map(j=>idx?idx.getX(j):j);
  const xs=triangle.map(n=>positions.getX(n)),zs=triangle.map(n=>positions.getZ(n));
  let poly=triangle.map(item);
  if(Math.max(...xs)<=dry.x0||Math.min(...xs)>=dry.x1||Math.max(...zs)<=dry.z0||Math.min(...zs)>=dry.z1){push(poly);continue;}
  changed=true;
  for(const [axis,bound,sign] of boundaries){
   if(poly.length<3)break;
   const inside=[],outside=[];
   for(let j=0;j<poly.length;j++){
    const a=poly[j],b=poly[(j+1)%poly.length];
    const da=(a[posIndex][axis]-bound)*sign, db=(b[posIndex][axis]-bound)*sign;
    if(da>=0)inside.push(a);else outside.push(a);
    if(da===0){outside.push(a);continue;}
    if(da*db<0){
     const split=interpolate(a,b,da/(da-db));inside.push(split);outside.push(split);
    }
   }
   push(outside);poly=inside;
  }
 }
 if(!changed)return geometry;
 const clipped=new T.BufferGeometry();
 attributes.forEach(([name,a],k)=>clipped.setAttribute(name,new T.BufferAttribute(new a.array.constructor(result[k]),a.itemSize,a.normalized)));
 if(clipped.getAttribute('normal'))clipped.normalizeNormals();
 geometry.dispose();return clipped;
}
const V=(...xyz)=>new T.Vector3(...xyz);
export function buildGulletStairwell(parent,colliders){
 const {x0,x1,z0,z1}=GULLET_HATCH,mid=(z0+z1)/2,L=x1-x0;
 const root=new T.Group();root.name='Stairway to the Lantern Hold';parent.add(root);
 const mat=(color,opts)=>new T.MeshStandardMaterial({color,roughness:.88,...opts});
 const wood=mat(0x936640),alt=mat(0x7b5335),dark=mat(0x2d241f),wool=mat(0x3f5d52),iron=mat(0x494b45),brass=mat(0xb68a50),light=mat(0xf1c97b,{emissive:0xe99d49,emissiveIntensity:.68});
 const box=(m,w,h,d,x,y,z)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.receiveShadow=true;o.position.set(x,y,z);root.add(o);return o;};
 const rod=(m,a,b,r=.048)=>{const o=new T.Mesh(new T.CylinderGeometry(r,r,a.distanceTo(b),6),m);
   o.position.copy(a).lerp(b,.5);o.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize());root.add(o);return o;};
 // Opaque coamings and overlapping closed bulkheads meet the underside
 // of the deck. The small lower landing stays dry at any orbit angle.
 const lining=mat(0x3c2c23),black=mat(0x27221c);
 const width=z1-z0, panelTop=.005,panelBottom=-2.49,panelH=panelTop-panelBottom;
 const panelY=(panelBottom+panelTop)/2;
 box(black,L+.18,.13,width+.18,(x0+x1)/2,-2.43,mid);
 for(const x of [x0,x1]){
  box(lining,.16,panelH,width+.19,x,panelY,mid);
  box(dark,.22,.16,width+.20,x,-.062,mid);
 }
 for(const z of [z0,z1]){
  box(lining,L+.18,panelH,.16,(x0+x1)/2,panelY,z);
  box(dark,L+.20,.17,.20,(x0+x1)/2,.015,z);
  // Inside ribs follow the depth of the walk, without intruding on the treads.
  for(const f of [.20,.47,.74]){
   const x=x0+L*f,yy=-.44-f*.29;
   box(alt,.098,1.10,.052,x,yy,z+(z===z0?.084:-.084));
  }
  rod(alt,V(x0-.31,.74,z),V(x1,.74,z),.058);
  rod(iron,V(x0-.31,.40,z),V(x1,.40,z),.028);
  for(const x of [x0-.29,(x0+x1)/2,x1]){
   box(dark,.136,.81,.137,x,.40,z);
   box(brass,.184,.08,.177,x,.83,z);
   box(iron,.064,.195,.172,x,.16,z);
  }
  rod(wood,V(x0,.43,z+(z===z0?.12:-.12)),V(x1,-1.48,z+(z===z0?.12:-.12)),.043);
  for(const f of [.21,.45,.68,.91]){
   const x=x0+L*f,y=.43-1.91*f,o=z+(z===z0?.12:-.12);
   rod(iron,V(x,y-.42,o),V(x,y,o),.027);
  }
 }
 rod(alt,V(x1,.74,z0),V(x1,.74,z1),.058);
 rod(iron,V(x1,.39,z0),V(x1,.39,z1),.031);
 const step=L/10;
 for(let i=0;i<10;i++){
  const x=x0+(i+.5)*step,y=-.19*(i+1);
  box(i%3===1?alt:wood,step+.011,.18,z1-z0-.19,x,y-.08,mid);
  box(iron,.048,.024,z1-z0-.28,x-step*.47,y+.016,mid);
  box(wool,step-.041,.026,.94,x,y+.018,mid);
 }
 const doorX=x1-.102;
 box(black,.021,.95,1.18,doorX,-1.77,mid);
 for(const z of [mid-.61,mid+.61])box(alt,.060,.98,.075,doorX-.015,-1.77,z);
 box(alt,.065,.079,1.28,doorX-.016,-1.265,mid);
 box(brass,.062,.089,.088,doorX-.08,-1.65,mid+.43);
 for(const [x,z,f] of [[x0-.43,z1,.9],[x1-.22,z0,.65]]){
  const y=x<x0?.83:-.85;
  box(iron,.24*f,.068,.22*f,x,y,z);
  box(light,.16*f,.248*f,.14*f,x,y+.155*f,z);
  for(const i of [-1,1])for(const j of [-1,1])box(iron,.026*f,.25*f,.025*f,x+.079*i*f,y+.15*f,z+.071*j*f);
  box(iron,.247*f,.069,.236*f,x,y+.302*f,z);
 }
 const lamp=new T.PointLight(0xffb972,5.1,5.3,2);lamp.position.set(x1-.38,-.71,z0+.2);root.add(lamp);
 if(typeof document!=='undefined'){
  const c=document.createElement('canvas');c.width=416;c.height=152;
  const ctx=c.getContext('2d');
  if(ctx){
   ctx.fillStyle='#302b20';ctx.fillRect(0,0,416,152);
   ctx.strokeStyle='#a67a49';ctx.lineWidth=6;ctx.strokeRect(9,9,398,134);
   ctx.fillStyle='#efcd8b';ctx.textAlign='center';ctx.font='bold 44px Georgia';ctx.fillText('LANTERN HOLD',208,65);
   ctx.font='25px Georgia';ctx.fillText('TAVERN · INN',208,114);
   const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
   const sign=new T.Mesh(new T.BoxGeometry(.048,.60,1.64),new T.MeshBasicMaterial({map:tex}));
   // Face the aisle; fixed at the landside handrail without straddling the entry.
   sign.position.set(x0-.33,1.18,z0-.05);root.add(sign);
   box(dark,.13,1.43,.14,sign.position.x,.705,sign.position.z);
   colliders.push({x:sign.position.x,z:sign.position.z,w:.16,d:.16});
  }
 }
 // The lip is an interaction boundary. The visible staircase leads down,
 // but the body is sent to the separate room, never left walking on air.
 colliders.push({x:(x0+x1)/2,z:mid,w:L+.04,d:z1-z0+.13});
 const anchor=new T.Object3D();anchor.position.set(x0-.71,0,mid);root.add(anchor);
 return anchor;
}
