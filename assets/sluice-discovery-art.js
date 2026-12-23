// Pass 38: small read-only finds. Keep them outside the walking/collision routes;
// native interactions use nearby bank approach points, never the scenery meshes.
// No save, inventory, reach-truth, objective or reward mutations.
import {fieldFlags} from './field-art-flags.js';
import * as T from 'three';
import {sluiceGeneratedSignsEnabled,loadGeneratedDiscoveryTexture} from './sluice-generated-signs.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const dir='./models/scenery/sluice-discoveries/';
export const SLUICE_DISCOVERIES=Object.freeze([
 Object.freeze({key:'shift-record',name:'the old shift record',pos:[-19.24,0,3.40],anchor:[-18.25,0,3.40],yaw:Math.PI/2,w:1.01,h:1.02,y:1.10,radius:1.02,kind:'register',
  clue:'Gate pins: checked. Chain oil: checked. Feed cups: checked. Watch again: blank. The old water-level chart has an unmarked interval; a different ink mark sits farther along the sheet.'}),
 Object.freeze({key:'staff-tag',name:'the lost staff tag',pos:[-10.65,0,-1.52],anchor:[-10.65,0,-.48],yaw:0,w:.73,h:.84,y:.94,radius:.92,kind:'tag',
  clue:'Sluice staff, No. 047. On the back: “Leave the lamp on.” Below it, several watch tallies darken and crowd together. No dates remain.'}),
 Object.freeze({key:'family-drawing',name:'a child’s drawing',pos:[17.70,0,-3.10],anchor:[16.56,0,-3.10],yaw:-Math.PI/2,w:.88,h:.92,y:.97,radius:1.02,kind:'art',
  clue:'Three grubby little frogs stand beneath an intact sluice gate and an enormous orange sun. “Come back soon!” is written beneath them.'}),
 Object.freeze({key:'evacuation',name:'the evacuation notice',pos:[16.70,0,12.38],anchor:[16.70,0,11.33],yaw:Math.PI,w:1.04,h:.82,y:1.20,radius:1.02,kind:'notice',
  clue:'EVACUATE — WEST LANDING. Leave the service way clear. No waiting at the flood gate. The arrow has been drawn over several times.'})
]);
export const sluiceStoryV3Enabled=()=>fieldFlags().get('fieldSluiceStoryV3')==='1';

const shapePts=[[-.5,-.44],[-.46,-.50],[-.34,-.46],[-.22,-.49],[-.09,-.45],[.07,-.5],[.21,-.47],[.36,-.49],[.5,-.42],[.47,-.28],[.5,-.15],[.46,.03],[.50,.17],[.46,.33],[.48,.46],[.32,.49],[.21,.46],[.04,.50],[-.12,.47],[-.28,.49],[-.44,.45],[-.5,.32],[-.47,.17],[-.5,.01],[-.46,-.18],[-.5,-.31]];
const tagPts=[[-.5,-.36],[-.36,-.5],[.34,-.5],[.5,-.36],[.5,.31],[.35,.47],[-.33,.47],[-.5,.3]];
function boardShape(s,w,h){const q=new T.Shape();s.forEach(([x,y],i)=>i?q.lineTo(x*w,y*h):q.moveTo(x*w,y*h));q.closePath();return q}
function mesh(geometry,material,parent,name){
 const o=new T.Mesh(geometry,material);o.name=name;o.receiveShadow=true;o.castShadow=false;o.raycast=()=>{};parent.add(o);return o;
}
function block(g,x,y,z,w,h,d,rx=0,ry=0,rz=0){const b=new T.BoxGeometry(w,h,d);b.rotateX(rx);b.rotateY(ry);b.rotateZ(rz);b.translate(x,y,z);g.push(b)}
function pin(g,x,y,z,r=.043){const b=new T.CylinderGeometry(r,r*.84,.033,8);b.rotateX(Math.PI/2);b.translate(x,y,z);g.push(b)}
function merged(items){const geos=items.map(g=>{const n=g.index?g.toNonIndexed():g.clone();g.dispose();return n});const result=mergeGeometries(geos,false);geos.forEach(g=>g.dispose());if(!result)throw Error('Empty prop material');return result}
export function createSluiceDiscovery(def,texture){
 const g=new T.Group();g.name='Sluice V3 | discovery | '+def.key;g.position.set(...def.pos);g.rotation.y=def.yaw;
 g.userData={storyDiscoverable:true,key:def.key,anchor:[...def.anchor],readOnly:true};
 const board=new T.Group();board.position.y=def.y;board.rotation.x=def.kind==='register'?-.15:-.055;g.add(board);
 const pts=def.kind==='tag'?tagPts:shapePts,sh=boardShape(pts,def.w,def.h);
 const backGeo=new T.ExtrudeGeometry(boardShape(pts,def.w+.115,def.h+.115),{steps:1,depth:.079,bevelEnabled:false,curveSegments:1});
 backGeo.translate(0,0,-.096);
 const backMat=new T.MeshStandardMaterial({color:0x96734a,roughness:1,metalness:0});
 mesh(backGeo,backMat,board,'Recycled carton backing, torn edges');
 const faceGeo=new T.ShapeGeometry(sh,1),p=faceGeo.attributes.position,uv=faceGeo.attributes.uv;
 for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/def.w+.5,p.getY(i)/def.h+.5);
 uv.needsUpdate=true;
 const faceMat=new T.MeshStandardMaterial({color:0xfff8e7,map:texture,roughness:1,metalness:0,side:T.DoubleSide});
 mesh(faceGeo,faceMat,board,'Hand drawn prop paper');
 const pieces=[],pins=[],w=def.w,h=def.h;
 // Dark edge strata; individual torn strips leave gaps at the corners.
 for(let i=0;i<12;i++){
  const x=-w*.46+i*w*.084;
  block(pieces,x,-h*.51,-.015,.024,.028,.052,0,0,(i%2?-.13:.16));
 }
 const generatedArt=texture.userData.imageGenKey===def.key;const fasteners=def.kind==='tag'?[[0,h*.36]]:generatedArt?[[-w*.49,h*.43],[w*.49,h*.43]]:[[-w*.39,h*.35],[w*.37,h*.36]];
 for(const [x,y] of fasteners)pin(pins,x,y,.025);
 const support=[], poleH=def.y+def.h*.28;
 if(def.kind==='register'){
  for(const side of [-1,1]){
    block(support,side*.38,poleH*.5,-.19,.10,poleH,.12,0,0,side*.045);
    block(support,side*.37,.077,-.17,.22,.12,.43);
  }
  block(support,0,.36,-.20,.89,.095,.12);
 }else{
  block(support,0,poleH*.5,-.12,.13,poleH,.14,.024,0,.06);
  block(support,0,.065,-.13,.31,.12,.35,0,.15);
 }
 if(def.kind==='tag'){
  const rope=new T.TorusGeometry(.16,.018,5,12);rope.scale(.64,1.12,1);rope.translate(.05,h*.60,.008);pieces.push(rope);
  // Slight curled-over lower corners.
  block(pieces,-w*.34,-h*.49,.012,.12,.052,.018,0,0,.15);
 }
 mesh(merged(pieces),new T.MeshStandardMaterial({color:0x57432e,roughness:1}),board,'Creased corrugated edge, twine');
 mesh(merged(support),new T.MeshStandardMaterial({color:0x886843,roughness:1}),g,'Folded kraft stand');
 mesh(merged(pins),new T.MeshStandardMaterial({color:0xc6a365,roughness:.92,metalness:.05}),board,'Paper rivets');
 return g;
}
function disposeProp(g){
 const geos=new Set(),materials=new Set(),maps=new Set();
 g.traverse(o=>{if(o.isMesh){geos.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material]){materials.add(m);if(m?.map)maps.add(m.map)}}});
 g.removeFromParent();g.clear();geos.forEach(o=>o.dispose());materials.forEach(o=>o.dispose());maps.forEach(o=>o.dispose());
}
export function mountSluiceStoryV3(world,{loadTexture}={}){
 if(!sluiceStoryV3Enabled())return null;
 const view=world.sluiceView,parent=view?.group;
 if(!parent)return null;
 const group=new T.Group();group.name='Sluice V3 | Keeper traces';parent.add(group);
 let active=true;const props=new Map(),ids=new Set(),anchors=new Map(),status={version:3,ready:false,count:0,failed:[],keys:[],readOnly:true};parent.userData.sluiceStoryV3=status;
 const legacy=(key)=>new T.TextureLoader().loadAsync(new URL(dir+key+'.jpg',import.meta.url).href);
 const load=loadTexture||((key)=>sluiceGeneratedSignsEnabled()?loadGeneratedDiscoveryTexture(key).then(t=>{t.userData.imageGenKey=key;return t;}).catch(()=>legacy(key)):legacy(key));
 const outsideList=()=>world.sluiceInterior?world.sluiceKeeperReturn?.interactables:world.interactables;
 const stillHere=()=>active&&world.sluiceView===view&&group.parent===parent&&world.zone?.id==='sluice';
 function removeIds(){
  const lists=new Set([world.interactables,world.sluiceKeeperReturn?.interactables]);for(const list of lists)if(list)for(let i=list.length-1;i>=0;i--)if(ids.has(list[i].id))list.splice(i,1);
 }
 const ready=Promise.all(SLUICE_DISCOVERIES.map(async def=>{
  let tex=null,prop=null;
  try{
   tex=await load(def.key);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2;
   if(!stillHere()){tex.dispose();return false}
   const list=outsideList();if(!list){tex.dispose();return false}
   prop=createSluiceDiscovery(def,tex);prop.userData.imageGenArt=tex.userData.imageGenKey===def.key;
   const obj=new T.Object3D();obj.name='Sluice V3 | inspect anchor | '+def.key;obj.position.set(...def.anchor);group.add(prop,obj);
   const id='sluice-discovery-'+def.key,action=()=>{
    // Native updateInteract already checked distance; verify independently
    // against the precise anchor to resist stale callbacks across scene changes.
    if(!stillHere()||world.sluiceInterior||world.paused||world.state?.mode!=='roam'||world.resting)return;
    if(!world.playerObj||world.playerObj.position.distanceTo(obj.getWorldPosition(new T.Vector3()))>=def.radius)return;
    world.say(prop.userData.imageGenArt?def.clue.replace('On the back:','Scrawled beneath:').replace('is written beneath them','is written on the paper'):def.clue);
   };
   ids.add(id);anchors.set(def.key,obj);props.set(def.key,prop);
   if(world.sluiceInterior)list.push({id,name:def.name,verb:'Inspect',obj,radius:def.radius,action,cool:0});
   else world.addInteract(id,def.name,'Inspect',obj,def.radius,action);
   return true;
  }catch(e){
   if(prop)disposeProp(prop);else tex?.dispose();
   status.failed.push(def.key);console.warn('Skipping optional Sluice discovery: '+def.key,e);
   return false;
  }
 })).then(result=>{
  if(active){status.count=result.filter(Boolean).length;status.keys=[...props.keys()];status.ready=true;
   if(!world.sluiceInterior&&stillHere()&&world.playerObj){world.updateInteract?.();world.mark?.();}
  }
  return {...status};
 });
 function dispose(){if(!active)return;active=false;removeIds();for(const prop of props.values())disposeProp(prop);
  props.clear();anchors.clear();group.removeFromParent();group.clear();delete parent.userData.sluiceStoryV3;
 }
 return {ready,dispose,group,status,props,anchors};
}
