// Optional paper field-station interior. Both models must load before the
// exterior changes or the existing outdoor ledger is replaced.
import {fieldFlags} from './field-art-flags.js';
import * as T from 'three';
import {expansionEnabled,keeperTableClear} from './field-expansion.js';
import {dressKeeperRoom} from './expansion-scenes.js';
import {loadKeeperFrontForShell} from './sluice-keeper-exterior-v3.js';
import {mountKeeperWindowSpill} from './keeper-window-spill.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const enabled=()=>fieldFlags().get('fieldKeeperInterior')==='1';
const refined=()=>fieldFlags().get('fieldSluiceKeeperInteriorV4')==='1';
const advanced=()=>fieldFlags().get('fieldSluiceKeeperInteriorV3')==='1';
let models;
function fetchModels(hut,shellPromise){
 if(!models){
  const loader=new GLTFLoader(),load=name=>loader.loadAsync(new URL('./models/scenery/'+name+'.glb',import.meta.url).href).then(g=>{
   g.scene.traverse(o=>{if(o.isMesh){o.userData.modelAsset=name;o.castShadow=o.receiveShadow=true;}});
   return g.scene;
  });
  // V3: use the detailed room and separate sliding drawer as an atomic kit.
  // Missing V3 assets fall back to the original enclosed room, not outdoors.
  // V4 is the Pass 46 house. It needs the meshopt decoder and steps down to V3, then V1.
  const houseV4=async()=>{
   const {MeshoptDecoder}=await import('three/addons/libs/meshopt_decoder.module.js');
   await MeshoptDecoder.ready;loader.setMeshoptDecoder(MeshoptDecoder);
   const model=await load('field-keeper-interior-v4');
   for(const o of model.children)if(/Reeds|Silt_line/.test(o.name))o.traverse(m=>{m.castShadow=false;});
   return {model,drawer:null,version:'v4'};
  };
  const older=()=>advanced()
   ?Promise.all([load('field-keeper-interior-v3'),load('field-keeper-drawer-v3')]).then(([model,drawer])=>({model,drawer,version:'v3'})).catch(e=>{console.warn('Keeping original enclosed keeper room',e);return load('field-keeper-interior').then(model=>({model,drawer:null,version:'v1'}));})
   :load('field-keeper-interior').then(model=>({model,drawer:null,version:'v1'}));
  const room=refined()?houseV4().catch(e=>{console.warn('Keeping the earlier keeper room',e);return older();}):older();
  models=Promise.all([Promise.resolve(shellPromise).then(()=>loadKeeperFrontForShell(load,hut)),room]).catch(e=>{models=null;throw e;});
 }
 return models;
}
export function mountKeeperInterior(hut,furniture,shellPromise){
 if(!enabled())return null;
 const keeper={ready:false,active:true,roomModel:null,front:null};
 keeper.promise=Promise.all([fetchModels(hut,shellPromise),shellPromise]).then(([[front,room],shellReady])=>{
  if(!keeper.active||!hut.parent?.parent||!shellReady)return false;
  keeper.front=front.clone();
  keeper.front.name='Enclosed keeper house facade';
  hut.add(keeper.front);
  const spill=mountKeeperWindowSpill(hut);
  hut.userData.keeperWindowSpillStatus={mounted:!!spill,triangles:spill?.geometry.index.count/3||0};
  // The outdoor sign and ledger belong to the open-porch fallback, not to
  // the enclosed instance; the new model provides its own sign/door.
  furniture.visible=false;keeper.roomModel=room.model;keeper.drawerModel=room.drawer;keeper.roomVersion=room.version;keeper.ready=true;
  return true;
 }).catch(e=>{console.warn('Keeping open keeper porch',e);return false;});
 keeper.dispose=()=>{keeper.active=false;keeper.ready=false;};
 return keeper;
}

const inside=(x,z,a)=>x>=a[0]&&x<=a[1]&&z>=a[2]&&z<=a[3];
// Actual Blender furniture footprints plus a half-width buffer for the frog.
const solids=[[-1.40,1.40,-3.35,-2.05],[-4.65,-2.5,-3.85,-2.99],[2.5,4.65,-3.85,-2.99],[-4.9,-3.55,.84,2.26],[3.55,4.9,.84,2.26],[-4.73,-3.61,-1.45,-.15],[3.61,4.73,-1.45,-.15]];
// Loose props that only exist in the V4 room: waders, stool, bail bucket and rope, sandbags.
const solidsV4=[[-2.34,-1.52,-3.85,-3.2],[1.64,2.22,-2.8,-2.2],[-4.75,-3.86,-.15,.84],[3.88,4.9,-.15,.84]];
export const keeperCanOccupyV4=(x,z)=>keeperCanOccupy(x,z)&&[[0,0],[.29,0],[-.29,0],[0,.29],[0,-.29]].every(([dx,dz])=>!solidsV4.some(r=>inside(x+dx,z+dz,r)));
export function keeperCanOccupy(x,z){
 return Number.isFinite(x)&&Number.isFinite(z)&&[[0,0],[.29,0],[-.29,0],[0,.29],[0,-.29]].every(([dx,dz])=>inside(x+dx,z+dz,[-4.7,4.7,-3.8,3.8])&&!solids.some(r=>inside(x+dx,z+dz,r)));
}
export function keeperExteriorClear(x,z){
 // Block the footprint, including the new closed front. Access is only
 // through the threshold's interaction, never through the outdoor walls.
 return [[0,0],[.29,0],[-.29,0],[0,.29],[0,-.29]].every(([dx,dz])=>!inside(x+dx,z+dz,[8.8,15.2,-4.8,-.33]));
}
export function buildKeeperRoom(keeper){
 if(!keeper?.ready||!keeper.roomModel)return null;
 const group=new T.Group();group.name='Keeper house | isolated room';
 const shell=keeper.roomModel.clone();group.add(shell);
 const v4=keeper.roomVersion==='v4';
 const v3=keeper.roomVersion==='v3'&&keeper.drawerModel;
 const drawer=v3?keeper.drawerModel.clone():v4?shell.children.find(o=>/^Sliding[_ ]drawer$/.test(o.name))||null:null;
 const drawerZ=drawer?.position.z||0,travel=v4?.16:.30;
 if(drawer&&v3){drawer.name='Keeper | opening paper desk drawer';group.add(drawer);}
 group.userData.keeperInteriorVersion=v4?'v4':v3?'v3':'v1';
 // The sliding drawer is entirely inside the native desk collision even when open.
 // Inspection is one deliberate side approach, never a substitute for the ledger.
 const drawerAnchor=drawer?new T.Vector3(-1.90,0,-2.37):null;
 let drawerOpen=false;
 const toggleDrawer=drawer?()=>{drawerOpen=!drawerOpen;drawer.position.z=drawerZ+(drawerOpen?travel:0);drawer.userData.open=drawerOpen;return drawerOpen;}:null;
 // The bright old room was uniformly lit. V3 keeps lower fill and puts a
 // small concentrated amber pool on the actual writing desk, while keeping
 // the diagram and paths readable at phone size. No flashing lights.
 // V4 follows the props: the west lantern burns, the east one is out, and the windows spill amber.
 const lights=v4?[[0,3.4,-1.4,0xffe0bc,14,8],[-4.05,1.35,1.56,0xffa040,5,4.5],[-3.9,2,-.6,0xffb768,4,4.5],[3.9,2,-.6,0xffb768,4,4.5],[0,3.25,3.5,0xfff1d4,10,7],[-.6,1.75,-2.75,0xffbe76,3,3.2]]:v3?[[0,3.4,-1.6,0xffd7ad,13,7],[-3.4,2.2,.8,0xffb566,6,5],[3.3,2.25,-1.7,0xffd8a1,5,5],[0,3.25,3.5,0xfff1d4,10,7],[-.42,1.72,-2.88,0xffbe76,1.0,2.8]]:[[0,3.4,-1.6,0xffc886,25,7],[-3.4,2.2,.8,0xffb566,13,5],[3.3,2.25,-1.7,0xffd8a1,12,5],[0,3.25,3.5,0xfff1d4,21,7]];
 for(const [x,y,z,c,i,d] of lights){
  const lamp=new T.PointLight(c,i,d,2);lamp.position.set(x,y,z);group.add(lamp);
 }
 const undress=v4&&expansionEnabled()?dressKeeperRoom(group):null,native=v4?keeperCanOccupyV4:keeperCanOccupy;
 return {group,drawer,drawerAnchor,toggleDrawer,spawn:new T.Vector3(0,0,2.8),ledger:new T.Vector3(0,0,-1.35),exit:new T.Vector3(0,0,3.2),canOccupy:undress?(x,z)=>native(x,z)&&keeperTableClear(x,z):native,dispose(){undress?.();group.removeFromParent();group.clear();}};
}
