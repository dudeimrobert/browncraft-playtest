import support from './ground-support.js?v=2.11.0';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import {attachShroud,SHROUD_ITEM_ID} from './shroud-equipment.js?v=2.11.0';
import {createCatalogEquipment} from './catalog-equipment.js';
const sources=new Map();
const originalToad='swamp-frog.glb', fitToad='swamp-toad-fit.glb';
function loadBody(file){
  if(!sources.has(file))sources.set(file,new GLTFLoader().loadAsync('./assets/models/'+file).catch(e=>{sources.delete(file);throw e;}));
  return sources.get(file);
}

export async function createSwampFrogRig({ringColor=0xc9a15a,preview=false,species='tree'}={}) {
  species=species==='toad'?'toad':'tree';
  let file=species==='toad'?fitToad:'tree-frog.glb';
  const gltf=await loadBody(file).catch(error=>{
    if(file!==fitToad)throw error;
    console.warn('Fitted Swamp Toad unavailable; using the previous rig.',error);
    file=originalToad;return loadBody(file);
  });
  const body=clone(gltf.scene),root=new THREE.Group();
  const fitted=file===fitToad;
  root.name=species==='tree'?'tree_frog_hero':'swamp_frog_hero'; root.add(body);
  const bones={}; let mesh;
  body.traverse(o=>{if(o.isBone)bones[o.name]=o;if(o.isMesh){mesh ||= o;o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();}});
  if(!mesh?.isSkinnedMesh || !bones.hand_r || !bones.hand_l)throw new Error('Swamp Frog requires its supplied skin and hand bones');
  if(fitted){
    // The source was exported off-center on the DCC stage. Retain all local bind
    // data; offset its whole scene horizontally so it shares the gameplay origin.
    const placement=bones.root.position;
    body.position.x-=placement.x;body.position.z-=placement.z;
  }
  const mixer=new THREE.AnimationMixer(body), clips=new Map();
  for(const original of gltf.animations){const clip=original.clone();clip.tracks=clip.tracks.filter(t=>t.name!=='root.position');clips.set(clip.name,clip);}
  // Keep native clips where available; transferred clips extend the animation set.
  let catalog=null;
  const preferred=name=>clips.get(name)||clips.get('Tree_'+name);
  const aliases={Sword_Attack_RM:'Sword_Attack',Jump_2:'Jump_Start'};
  let active,shroud=null,shroudPromise=null,wantsShroud=false;
  const groundMeshes=[];const groundPoint=new THREE.Vector3(),toRoot=new THREE.Matrix4();
  const originalBodyY=body.position.y;let airborneOffset=0;
  body.traverse(o=>{if(!o.isSkinnedMesh)return;const indices=[],a=o.geometry.attributes;
    const cached=support[file];if(cached?.vertexCount===a.position.count&&!o.morphTargetInfluences){groundMeshes.push({mesh:o,indices:cached.ground,full:cached.full});return;}
    const feet=new Set(o.skeleton.bones.map((b,i)=>/^(calf|foot|ball)_/.test(b.name)?i:-1));
    for(let v=0;v<a.position.count;v++){let weight=0;for(let k=0;k<4;k++)if(feet.has(a.skinIndex.getComponent(v,k)))weight+=a.skinWeight.getComponent(v,k);if(weight>.1)indices.push(v);}
    groundMeshes.push({mesh:o,indices:indices.length?indices:Array.from({length:a.position.count},(_,i)=>i)});
  });
  function lowestFeet(full=false){let y=Infinity;root.updateMatrixWorld(true);toRoot.copy(root.matrixWorld).invert();
    for(const part of groundMeshes){const m=part.mesh;const matrix=new THREE.Matrix4().multiplyMatrices(toRoot,m.matrixWorld);const selected=full?part.full:part.indices;const count=selected?selected.length:m.geometry.attributes.position.count;
      for(let n=0;n<count;n++){m.getVertexPosition(selected?selected[n]:n,groundPoint);groundPoint.applyMatrix4(matrix);y=Math.min(y,groundPoint.y);}}
    return Number.isFinite(y)?y:0;
  }
  function ground(name){body.position.y=originalBodyY;const min=lowestFeet(/Death/i.test(name));
    const air=/Jump|jump/.test(name)&&!/Land/.test(name);
    body.position.y+=air?Math.max(airborneOffset,-min):-min;
    root.updateMatrixWorld(true);
  }
  // One or more clips at explicit times and weights. A single entry behaves exactly as the 2.6 pose().
  const playing=new Map();
  function applyClips(list){
    for(const [clip,action] of playing)if(!list.some(e=>e.clip===clip)){action.stop();playing.delete(clip);}
    let main=list[0];
    for(const e of list){let action=playing.get(e.clip);if(!action){action=mixer.clipAction(e.clip);action.play();playing.set(e.clip,action);}action.setEffectiveWeight(e.weight);action.time=e.time;if(e.weight>main.weight)main=e;}
    active=playing.get(main.clip);
    mixer.update(0);catalog?.update(main.clip.name,main.time);shroud?.update(main.clip.name,main.time);ground(main.clip.name);shroud?.ground(root);root.userData.activeClip=main.clip.name;
  }
  function pose(name,time,loop=false){const clip=preferred(name)||preferred(aliases[name])||preferred('Idle_Sword');if(!clip)return;
    applyClips([{clip,weight:1,time:loop?((time%clip.duration)+clip.duration)%clip.duration:THREE.MathUtils.clamp(time,0,1)*Math.max(0,clip.duration-.00001)}]);
  }
  // Alpha 2.7.0 walk timing. Each locomotion clip is measured once: how far the body travels per cycle
  // (from the planted foot's speed) and where in the cycle the left foot reaches furthest forward.
  // The world then advances the cycle by distance walked, so feet stay planted at any speed.
  const gait={};
  function measureGait(name,fallback){
    const clip=preferred(name);if(!clip)return null;
    const foot=bones.ball_l||bones.foot_l,N=48,pts=[],p=new THREE.Vector3(),action=mixer.clipAction(clip);
    if(!foot)return {clip,duration:clip.duration,cycle:fallback,offset:0};
    action.play();action.setEffectiveWeight(1);
    for(let i=0;i<N;i++){action.time=clip.duration*i/N;mixer.update(0);root.updateMatrixWorld(true);toRoot.copy(root.matrixWorld).invert();foot.getWorldPosition(p).applyMatrix4(toRoot);pts.push(p.clone());}
    action.stop();
    const span=a=>Math.max(...pts.map(v=>v[a]))-Math.min(...pts.map(v=>v[a])),ax=span('x')>span('z')?'x':'z';
    const minY=Math.min(...pts.map(v=>v.y)),lift=Math.max(...pts.map(v=>v.y))-minY,speeds=[];
    for(let i=0;i<N;i++)if(pts[i].y-minY<lift*.25)speeds.push(Math.abs(pts[(i+1)%N][ax]-pts[i][ax])*N/clip.duration);
    speeds.sort((a,b)=>a-b);const speed=speeds[speeds.length>>1];
    let lead=0;for(let i=1;i<N;i++)if(pts[i].z>pts[lead].z)lead=i;
    const cycle=speed*clip.duration;
    return {clip,duration:clip.duration,cycle:Number.isFinite(cycle)&&cycle>.2?cycle:fallback,offset:lead/N};
  }
  const smooth=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};
  let locoPhase=0;
  // speed and moved are world units; scale is the hero's world scale.
  function poseLocomotion({speed=0,moved=0,time=0,scale=1}={}){
    const walk=gait.walk,run=gait.run||gait.walk,idle=preferred('Idle_Sword');
    if(!walk||!idle)return pose(speed>.2?'Walk':'Idle_Sword',time,true);
    const v=speed/Math.max(.001,scale),move=smooth(.08,.75,v),runW=run===walk?0:smooth(.9,3.1,v);
    const cycle=(walk.cycle+(run.cycle-walk.cycle)*runW)*scale;
    locoPhase=(locoPhase+moved/Math.max(.05,cycle))%1;
    const at=g=>((locoPhase+g.offset)%1)*g.duration,list=[];
    if(move<.999)list.push({clip:idle,weight:1-move,time:((time%idle.duration)+idle.duration)%idle.duration});
    if(move>.001&&runW<.999)list.push({clip:walk.clip,weight:move*(1-runW),time:at(walk)});
    if(move>.001&&runW>.001)list.push({clip:run.clip,weight:move*runW,time:at(run)});
    applyClips(list);
    return {phase:locoPhase,cycle,run:runW,move};
  }
  const skeletonHelper=new THREE.SkeletonHelper(body);skeletonHelper.visible=false;root.add(skeletonHelper);
  const ring=new THREE.Mesh(new THREE.RingGeometry(.50,.62,36),new THREE.MeshBasicMaterial({color:ringColor,transparent:true,opacity:preview?.16:.34,side:THREE.DoubleSide,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.035;root.add(ring);
  const weapon=new THREE.Group(),shield=new THREE.Group();weapon.name='weapon_socket_r';shield.name='shield_socket_l';bones.hand_r.add(weapon);bones.hand_l.add(shield);
  const steel=new THREE.MeshStandardMaterial({color:0x8c8270,metalness:.65,roughness:.55}),wood=new THREE.MeshStandardMaterial({color:0x62432b,roughness:.85});
  const blade=new THREE.Mesh(new THREE.BoxGeometry(.07,.75,.035),steel);blade.position.y=.47;weapon.add(blade);
  const hilt=new THREE.Mesh(new THREE.BoxGeometry(.24,.035,.07),steel);hilt.position.y=.08;weapon.add(hilt);
  const grip=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.18,8),wood);grip.position.y=-.025;weapon.add(grip);
  const guard=new THREE.Mesh(new THREE.CylinderGeometry(.28,.28,.045,12),wood);guard.rotation.x=Math.PI/2;shield.add(guard);
  weapon.rotation.z=Math.PI/2;shield.position.set(0,0,.08);
  let gearNow=null;
  function placeholders(){
    const equipped=gearNow?.equipped;
    weapon.visible=!!equipped?.mainHand&&catalog?.status('mainHand')!=='ready';
    shield.visible=!!equipped?.offhand&&catalog?.status('offhand')!=='ready';
  }
  if(fitted)catalog=createCatalogEquipment({body,bones,onChange:placeholders});
  Object.assign(root.userData,{rig:true,importedMesh:true,nativeAnimations:true,bones,meshyMesh:mesh,skeleton:mesh.skeleton,skeletonHelper,poseRest(){
    for(const action of playing.values())action.stop();
    playing.clear();active=null;mesh.skeleton.pose();catalog?.update('rest',0);shroud?.update('rest',0);ground('rest');
  },ring,aura:ring,weapon,shield,customization:{overallScale:1},modelSource:file,poseNative:pose,poseLocomotion,gait,animationNames:[...clips.keys()],
  catalogEquipment:catalog,
  usesFittedStaff:()=>gearNow?.equipped?.mainHand==='BC-WPN-0076'&&catalog?.status('mainHand')==='ready'&&clips.has('Two-hand_Blast'),
  syncGear(gear){
    gearNow=gear;
    if(catalog){catalog.sync(gear);placeholders();return;}
    placeholders();wantsShroud=gear?.equipped?.back===SHROUD_ITEM_ID;if(shroud)shroud.mesh.visible=wantsShroud;if(wantsShroud&&!shroudPromise){root.userData.shroudStatus='loading';shroudPromise=attachShroud({body,bodyMesh:mesh,species}).then(result=>{shroud=result;root.userData.shroud=result;result.mesh.visible=wantsShroud;root.userData.shroudStatus='ready';return result;}).catch(error=>{shroudPromise=null;root.userData.shroudStatus='error';console.error('Shroud equipment failed',error);throw error;});root.userData.shroudReady=shroudPromise;shroudPromise.catch(()=>{});}
    return shroudPromise;
  }});
  gait.walk=measureGait('Walk',1.25);gait.run=measureGait('Run_Anime',3.2);
  pose('Idle_Sword',0,true);airborneOffset=body.position.y-originalBodyY;
  root.userData.grounding={lowestFeet:()=>lowestFeet(),body,footVertices:groundMeshes.reduce((n,p)=>n+p.indices.length,0)};
  return root;
}
