// Optional art-only swaps: native puzzle transform groups retain their motion.
// Independent complete component kits. Do not hide stock until every model in
// that kit has loaded, and do not attach a late model to a released scene.
import {fieldFlags} from './field-art-flags.js';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
let loader;
const caches=new Map();
const enabled=()=>fieldFlags().get('fieldSluiceMechanisms')==='1';
function fetchModel(name){
 if(!loader)loader=new GLTFLoader();
 if(!caches.has(name)){
  const p=loader.loadAsync(new URL('./models/scenery/'+name+'.glb',import.meta.url).href).then(g=>{
   g.scene.traverse(o=>{if(o.isMesh){o.userData.modelAsset=name;o.castShadow=true;o.receiveShadow=true;}});return g.scene;
  }).catch(e=>{caches.delete(name);throw e;});
  caches.set(name,p);
 }
 return caches.get(name);
}
export function mountSluiceMechanisms(group,parts){
 if(!enabled())return null;
 let active=true,lift=null,flowMap=null,glintGeo=null,glintTex=null,glintMat=null,flowMat=null;
 function kit(key,entries){
  return Promise.all(entries.map(([name])=>fetchModel(name))).then(models=>{
   if(!active||!group.parent)return false;
   for(let i=0;i<entries.length;i++){
    const [name,parent,replace,position]=entries[i],model=models[i].clone();
    if(replace)parent.children.forEach(c=>c.visible=false);
    model.name='Modeled Sluice | '+name;
    if(position)model.position.set(...position);
    parent.add(model);
   }
   group.userData[key]=entries.length;
   return true;
  }).catch(e=>{console.warn('Keeping original Sluice '+key,e);return false;});
 }
 const gate=kit('paperGateKit',[
  ['sluice-gate-static',parts.gateFrame,true,[-2.69,0,2.54]],
  ['sluice-gate-shutter',parts.shutter,true],
  ['sluice-gate-winch',parts.winch,true],
  ['sluice-winch-static',parts.winchBase,true,[-3.61,0,4.04]],
  ['sluice-brace',parts.brace,true],
  ['sluice-brace-static',parts.braceBase,true,[-5.04,0,1.01]],
  ['sluice-bypass-wheel',parts.sideWheel,true],
  ['sluice-bypass-static',parts.pipe,true,[-7.11,0,7.8]]
 ]);
 gate.then(ok=>{
  if(!ok||!active)return;
  const material=new T.MeshStandardMaterial({color:0x88704c,roughness:.89,metalness:.12});
  const geo=new T.CylinderGeometry(.042,.042,1,10);
  lift=new T.Mesh(geo,material);lift.name='Modeled Sluice | sliding lift spindle';
  lift.castShadow=true;lift.receiveShadow=true;group.add(lift);
  update();
 });
 function update(branchPhase=0){
  if(flowMap)flowMap.offset.x=branchPhase*.28;
  if(!lift)return;
  // The traveling pin stays attached to the moving shutter; the upper
  // saddle is fixed above the maximum raised gate. Short stroke remains
  // visible under the saddle as the shutter clears the bridge.
  const bottom=parts.shutter.position.y+1.91,top=4.03;
  lift.position.set(-2.69,(top+bottom)/2,parts.shutter.position.z);
  lift.scale.y=Math.max(.04,top-bottom);
 }
 const root=kit('paperRootKit',[
  ['sluice-runoff-banks',parts.runoffBorder,false],
  ['sluice-living-root-base',parts.rootBase,true],
  ['sluice-living-root-shoots',parts.leaves,true]
 ]);
 root.then(async ok=>{
  if(!ok||!active)return;
  // The shallow open trough shares the real river's ink-wash surface map.
  // Use directional scrolling and soft highlights, not a second mirror
  // render for this narrow raised trickle.
  try{
   const map=await new T.TextureLoader().loadAsync(new URL('./models/scenery/field-textures/sluice-current-albedo.png',import.meta.url).href);
   if(!active){map.dispose();return;}
   map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(.64,1);map.anisotropy=2;
   flowMap=map;
   flowMat=new T.MeshStandardMaterial({color:0x9db6a5,map,roughness:.30,metalness:.04,emissive:0x163a2f,emissiveIntensity:.11});
   parts.runoff.traverse(o=>{if(o.isMesh)o.material=flowMat;});
   // Feather the moving marks on the strip so they read as soft, narrow
   // ripples instead of dashed white paint. Native offsets still follow
   // the existing valve-driven branch phase.
   const N=32,rgba=new Uint8Array(N*N*4);
   for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const d=((x+.5-N/2)/(N*.49))**2+((y+.5-N/2)/(N*.48))**2;
    const i=(y*N+x)*4;rgba[i]=rgba[i+1]=rgba[i+2]=255;rgba[i+3]=Math.round(255*Math.max(0,1-d)**1.25);
   }
   glintTex=new T.DataTexture(rgba,N,N);glintTex.needsUpdate=true;glintTex.minFilter=T.LinearFilter;glintTex.magFilter=T.LinearFilter;
   glintGeo=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
   glintMat=new T.MeshBasicMaterial({color:0xc4d0b8,map:glintTex,transparent:true,opacity:.55,depthWrite:false,side:T.DoubleSide});
   parts.glint.geometry.dispose();parts.glint.material.dispose();
   parts.glint.geometry=glintGeo;parts.glint.material=glintMat;
   group.userData.paperRunoffWater=true;
  }catch(e){console.warn('Keeping stock runoff highlights',e);}
 });
 const dial=kit('paperFeedKit',[
  ['sluice-feed-housing',parts.feedBase,true,[-7.51,1.112,.880]],
  ['sluice-feed-pointer',parts.needle,true]
 ]);
 return {ready:Promise.all([gate,root,dial]),update,dispose(){active=false;if(lift){lift.geometry.dispose();lift.material.dispose();lift.removeFromParent();lift=null;}flowMap?.dispose();flowMat?.dispose();glintGeo?.dispose();glintTex?.dispose();glintMat?.dispose();}};
}
