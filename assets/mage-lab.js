import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {fireMageFX,tickMageFX,clearMageFX} from './mage-effects.js';
import {recipes,spell} from './mage-recipes.js';
const $=id=>document.getElementById(id), host=$('scene');
const scene=new T.Scene();scene.background=new T.Color(0x30443b);scene.fog=new T.Fog(0x30443b,15,41);
const world={scene};let renderer;
try{renderer=new T.WebGLRenderer({antialias:true});}catch{const x=$('error');x.hidden=false;x.textContent='3D needs WebGL. Try opening this page in another browser.';throw Error('WebGL unavailable');}
renderer.setPixelRatio(Math.min(1.6,devicePixelRatio));renderer.outputColorSpace=T.SRGBColorSpace;
host.prepend(renderer.domElement);
const camera=new T.PerspectiveCamera(39,1,.1,60);
const controls=new OrbitControls(camera,renderer.domElement);
const angles=[[9,5.5,11],[5,10,-10],[1,3.5,14]];let angle=0;
function aim(){camera.position.fromArray(angles[angle]);controls.target.set(0,1.2,0);controls.update();}
aim();controls.minDistance=8;controls.maxDistance=20;controls.maxPolarAngle=Math.PI*.48;controls.enablePan=false;controls.enableDamping=true;
new ResizeObserver(()=>{const w=host.clientWidth,h=host.clientHeight;if(w&&h){renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();}}).observe(host);
scene.add(new T.HemisphereLight(0xffe4ad,0x586b62,2.15));const sun=new T.DirectionalLight(0xffe0ad,2.1);sun.position.set(-7,8,5);scene.add(sun);
const mat=(color)=>new T.MeshStandardMaterial({color,roughness:.9});
const ground=new T.Mesh(new T.CircleGeometry(34,96),mat(0x545c3c));ground.rotation.x=-Math.PI/2;scene.add(ground);
const moss=new T.Mesh(new T.CylinderGeometry(7,7,.12,48),mat(0x6e7247));moss.position.y=-.03;scene.add(moss);
for(let i=0;i<25;i++){
 const a=i/25*Math.PI*2,r=8.4+Math.sin(i*3.5)*2.6;
 const trunk=new T.Mesh(new T.CylinderGeometry(.12+i%4*.04,.35+i%3*.1,4+i%5,7),mat(0x4d4032));trunk.position.set(Math.sin(a)*r,2+i%5*.5,Math.cos(a)*r);scene.add(trunk);
 const crown=new T.Mesh(new T.IcosahedronGeometry(1.4+i%4*.34,1),mat(i%2?0x455f42:0x51674f));crown.position.copy(trunk.position);crown.position.y+=2+i%5*.68;scene.add(crown);
}
const p=new T.Vector3(-2.8,.035,0),target=new T.Vector3(3,.035,0);
const player=new T.Group();player.position.copy(p);scene.add(player);
const dummy=new T.Group();dummy.position.copy(target);scene.add(dummy);
const mud=mat(0x715340),wood=mat(0x8e6d48);
function part(group,geom,material,x,y,z){const m=new T.Mesh(geom,material);m.position.set(x,y,z);group.add(m);return m;}
part(dummy,new T.CylinderGeometry(.59,.73,1.48,12),mud,0,1.03,0);
part(dummy,new T.IcosahedronGeometry(.61,1),mud,0,1.98,0);
part(dummy,new T.CylinderGeometry(.13,.14,2.3,8),wood,0,1.42,.1).rotation.z=Math.PI/2;
part(dummy,new T.SphereGeometry(.09,8,8),mat(0xfbaf69),-.21,2.05,.53);
part(dummy,new T.SphereGeometry(.09,8,8),mat(0xfbaf69),.21,2.05,.53);
const fallback=part(player,new T.SphereGeometry(.64,16,10),mat(0x889b58),0,.64,0);fallback.scale.y=.72;
const gltf=new GLTFLoader();gltf.load('./assets/models/swamp-toad-fit.glb',g=>{
 const model=g.scene;const box=new T.Box3().setFromObject(model);const size=box.getSize(new T.Vector3()), c=box.getCenter(new T.Vector3());
 const k=2.05/Math.max(size.y,.1);model.scale.multiplyScalar(k);model.position.set(-c.x*k,-box.min.y*k,-c.z*k);
 const orient=new T.Group();orient.rotation.y=Math.PI/2;orient.add(model);player.add(orient);fallback.visible=false;
 $('status').textContent='Swamp Toad loaded · drag to orbit, pinch to zoom';
},undefined,()=>{$('status').textContent='Swamp Toad could not load; using a stand-in.';});
let time=performance.now(),react=null,timer=0,playing=false,phase=0;
const read={
 'Hold In':'Amber motes draw inward and seal into a ward.',
 'Push Out':'An ochre burst lands; extra rings show spent Pressure.',
 'Pull Back':'A mint afterimage marks the retreat.',
 'Push In':'A small shot lands and sends a charge spark back.',
 'Pull Out':'A mint tether snaps as the target’s attack is interrupted.',
 'Hold Back':'Amber pulls into a green root knot at the target’s feet.'};
function replay(name){
 const r=recipes.find(x=>x.name===name);if(!r)return;
 clearMageFX(world);player.position.copy(p);dummy.position.copy(target);
 const spec=spell(...r.words,name==='Push Out'?3:0,'');
 fireMageFX(world,spec,p,target,{interrupted:name==='Pull Out',snared:name==='Hold Back'});
 react=name;phase=0;
 $('readout').textContent=name+' · '+read[name];
 for(const b of $('effects').children)b.setAttribute('aria-current',String(b.dataset.spell===name));
}
function stop(){clearTimeout(timer);playing=false;$('sequence').textContent='Play sequence';}
for(const r of recipes){const b=document.createElement('button');b.type='button';b.textContent=r.name;b.dataset.spell=r.name;b.onclick=()=>{stop();replay(r.name);};$('effects').append(b);}
$('camera').onclick=()=>{angle=(angle+1)%angles.length;aim();};
$('sequence').onclick=()=>{
 if(playing){stop();return;}
 playing=true;$('sequence').textContent='Stop sequence';let i=0;
 const names=['Hold In','Push In','Push Out','Hold Back','Pull Out','Pull Back'];
 const step=()=>{if(!playing)return;if(i===names.length){stop();return;}replay(names[i++]);timer=setTimeout(step,1550);};step();
};
renderer.setAnimationLoop(now=>{
 const dt=Math.max(0,Math.min(.05,(now-time)/1000));time=now;tickMageFX(world,dt);phase+=dt;
 const k=Math.max(0,Math.min(1,(phase-.2)/.39));const wave=Math.sin(k*Math.PI);
 if(react==='Pull Back')player.position.x=p.x-1.1*wave;
 if(react==='Push Out')dummy.position.x=target.x+1.1*k;
 if(react==='Pull Out')dummy.rotation.z=.2*wave;else dummy.rotation.z=0;
 controls.update();renderer.render(scene,camera);
});
