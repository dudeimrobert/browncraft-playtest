// First-pass geometry for the approved expansions. Rivet's and Ochre's finals replace these builders one at a time.
// No lettering and no drawn art in here. Signs stay with ImageGen.
import * as T from 'three';
import {createKit,clearInstances,carve} from './expansion-kit.js';
import {asset} from './siltworks.js';
import {detailBellows,detailSiltworks,detailTailrace,detailPumpRoom,detailKeeperTable} from './expansion-details.js';
import {bellowsTarget,spanY,GAUGE_YARD,GAUGE_YARD_PUMP,BED_FLOOR,SLUICE_BED,rampY} from './field-expansion.js';
const HALF=Math.PI/2,TAU=Math.PI*2,clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),smooth=n=>{n=clamp(n);return n*n*(3-2*n);};

export function mountBellowsYard(group){
 const k=createKit('Last Wick | Great Bellows yard'),{mat,glow,box,cyl,rock,beam,tube,collars,rnd,part,put}=k,Y=.9;group.add(k.root);
 const ash=mat('clay',0xb9ada0),ashD=mat('clay',0x8a7f75),ashL=mat('clay',0xd8cdbd),flag=mat('clay',0xa08672),flagD=mat('clay',0x846c5c),brick=mat('clay',0x74402f),kraft=mat('kraft',0xffffff),kraftD=mat('kraft',0xb08a62),wood=mat('wood',0xb08a68),woodD=mat('wood',0x77563f),iron=mat('rust',0x6a5a52),hose=mat('corrugation',0xb7b2a6),dark=mat(null,0x140d0a),coal=mat(null,0x2a2523),red=mat('kraft',0xc25a3e),rope=mat('kraft',0xe6cf9f),cream=mat('kraft',0xf3e2bd);
 const own=[];
 // What the yard replaces: scatter east of the refuge, and the rail where the doorway goes.
 const cuts=[];group.traverse(o=>{if(o.isMesh&&/^static_(brick|card|plain|wood)$/.test(o.name)){const c=carve(o,[[20.55,38.4,-4,8,-11,5],[19.75,20.8,.93,6,-.05,2.05]]);if(c)cuts.push(c);}});
 // Floor in uneven flags, on the same stepped footing as the refuge.
 for(let z=-10;z<4;z+=1.4)for(let x=20.05;x<37.1;){const w=Math.min(1.5+rnd()*1.3,37.2-x),d=Math.min(1.4,4-z);box(rnd()<.35?flagD:flag,x+w/2,Y-.06+rnd()*.018-.018,z+d/2,w-.05,.12,d-.05);x+=w;}
 box(brick,28.6,Y-.55,-3,17.2,.86,13.98);box(brick,28.7,Y-1.6,-3,17.7,1.3,14.4);box(brick,28.8,Y-3,-3,18.2,1.7,14.8);
 for(const [a,s,e,side] of [[37.7,-10,4,1],[-10.6,20.6,37.4,0],[4.6,20.8,37.4,0]])for(let j=s;j<=e;j+=.9+rnd()*.4)rock(rnd()<.5?brick:flagD,side?a+rnd()*.3:j,Y-1-rnd()*.55,side?j:a+rnd()*.3,.5+rnd()*.42,.95);
 // Doorway through the east rail.
 for(const z of [-.2,2.2]){box(woodD,20.18,Y+1.25,z,.24,2.5,.24);box(iron,20.18,Y+.12,z,.34,.24,.34);}
 box(wood,20.18,Y+2.55,1,.28,.24,3);box(red,20.18,Y+2.72,1,.34,.09,1.3);
 for(const [a,b] of [[-9.8,-.3],[2.3,3.9]]){const n=Math.max(1,Math.round((b-a)/1.5));for(let i=0;i<=n;i++)box(woodD,20.2,Y+.45,a+(b-a)*i/n,.13,.9,.13);for(const y of [.42,.82])box(wood,20.2,Y+y,(a+b)/2,.08,.1,b-a);}
 // Kiln. Hand-slathered courses, six hollow spines, seven grille slots, a loading hatch.
 const X=26,Z=-4.4;
 cyl(ashD,X,Y+.35,Z,3.42,.7,3.36,30);cyl(ash,X,Y+1.5,Z,3.34,1.7,3.16,30);cyl(ashD,X,Y+2.42,Z,3.26,.2,3.2,30);cyl(ash,X,Y+3.05,Z,3.16,1.1,2.72,30);cyl(ashL,X,Y+3.85,Z,2.72,.55,2.05,30);
 for(let i=0;i<9;i++){const a=i*TAU/9+.2;box(ashL,X+Math.cos(a)*3.22,Y+1.35,Z+Math.sin(a)*3.22,.42,2.7,.42,-a);}
 for(let i=0;i<34;i++){const a=rnd()*TAU,h=.4+rnd()*2;k.ball(rnd()<.5?ash:ashL,X+Math.cos(a)*3.24,Y+h,Z+Math.sin(a)*3.24,.3+rnd()*.35,.1+rnd()*.12,.3+rnd()*.3,7);}
 const spines=[];for(let i=0;i<6;i++){const a=i*TAU/6+.52,h=1.1+(i%3)*.34,x=X+Math.cos(a)*1.3,z=Z+Math.sin(a)*1.3,l=(i%2?1:-1)*.07;cyl(ash,x,Y+4.1+h/2,z,.5,h,.4,14,l,-l);cyl(woodD,x,Y+4.05+h,z,.47,.16,.45,14);cyl(dark,x,Y+4.15+h,z,.33,.04,.33,14);spines.push([x,Y+4.3+h,z]);}
 const fire=glow(0xff7a22,.6);for(let i=0;i<7;i++){const a=HALF-.96+i*.32;box(dark,X+Math.cos(a)*2.94,Y+3.1,Z+Math.sin(a)*2.94,.2,.62,.36,-a);box(fire,X+Math.cos(a)*3.0,Y+3.1,Z+Math.sin(a)*3.0,.2,.46,.2,-a);}
 box(ashD,X,Y+.85,Z+3.5,2.3,1.7,.95);box(ashL,X,Y+1.78,Z+3.55,2.5,.2,1.1);box(fire,X,Y+.8,Z+3.99,1.3,1,.04);box(dark,X,Y+.36,Z+4,1.5,.1,.06);
 for(const s of [-1,1]){box(iron,X+s*.95,Y+.8,Z+4.05,.62,1.1,.07,s*.7);}
 for(let i=0;i<5;i++)cyl(woodD,X-.5+i*.25,Y+.14,Z+4.75,.09,.9,.09,8,HALF);
 box(woodD,22.55,Y+.3,-2.6,1.2,.6,.9);for(let i=0;i<11;i++)rock(coal,22.1+rnd()*.9,Y+.62,-2.9+rnd()*.6,.16);
 // Bellows. Eleven card pleats hang between a fixed throat and a moving board.
 const BZ=-4.6,x0=30.1;box(red,29.95,Y+1.45,BZ,.3,2,2.5);cyl(iron,29.6,Y+1.45,BZ,.7,.8,.7,16,0,HALF);
 const pleats=Array.from({length:11},(_,i)=>part(0,0,0,()=>{const t=i/10;box(i%2?kraftD:kraft,0,0,0,.34,1.7+t*1.55,(2.3+t*2.9)*(i%2?.9:1));}));
 const board=part(0,0,0,()=>{box(woodD,0,0,0,.2,3.5,5.7);for(const y of [-1.2,0,1.2])box(wood,.14,y,0,.12,.3,5.8);for(const z of [-2.2,0,2.2])box(iron,.2,0,z,.06,3.2,.16);});
 for(const z of [BZ-3.25,BZ+3.25]){box(woodD,35.15,Y+2.1,z,.32,4.2,.32);box(iron,35.15,Y+.15,z,.46,.3,.46);beam(woodD,[35.15,Y+3.2,z],[33.7,Y+4.2,z],.1);}
 box(woodD,35.15,Y+4.3,BZ,.36,.32,6.9);box(woodD,30.6,Y+3.4,BZ,.3,1.6,.3);
 const rocker=part(33,Y+4.62,BZ,()=>{box(wood,0,0,0,5.4,.3,.36);box(iron,0,0,0,.5,.42,.5);box(iron,-2.6,0,0,.18,.42,.44);box(iron,2.6,0,0,.18,.42,.44);});
 const link=part(0,0,0,()=>box(iron,0,0,0,.1,1,.12));
 // Hose to the low inlet.
 const h=[[34.3,Y+.75,-1.7],[33.5,Y+.52,-.1],[31.6,Y+.5,-.15],[30.3,Y+.5,-1.6],[29,Y+.6,-2.7]];tube(hose,h,.42,60,14);collars(iron,h,.5,24,.07);cyl(iron,28.75,Y+.62,-2.85,.62,.5,.62,16,0,HALF);
 // Rope drum. Nobody is standing at it.
 for(const x of [34.55,36.3]){box(woodD,x,Y+.65,1.5,.2,1.3,.9);box(iron,x,Y+1.28,1.5,.28,.14,.6);}
 const drum=part(35.42,Y+.95,1.5,()=>{cyl(wood,0,0,0,.42,1.5,.42,16,0,HALF);for(let i=0;i<9;i++)k.ring(rope,-.6+i*.15,0,0,.44,.07,0,HALF);box(iron,.86,.2,0,.08,.75,.12);box(woodD,1,.56,0,.4,.1,.1);});
 beam(rope,[35.4,Y+1.35,1.35],[35.4,Y+4.5,-1.35],.035);
 // The duct climbs out behind and joins the long pipe that already feeds the big kiln.
 const d=[[26,Y+2.3,-7.2],[26,Y+3,-9.8],[26,Y+4.6,-14.5],[26,6.1,-21]];tube(iron,d,.62,50,16);collars(woodD,d,.72,9,.22);cyl(ashD,26,Y+2.2,-7.35,.9,.7,.9,16,HALF);for(const [z,y] of [[-10.05,3.7],[-15.5,5.4]]){for(const s of [-1,1])beam(woodD,[26+s*.9,y-.4,z],[26+s*1.5,-3.4,z],.13);box(woodD,26,y-.62,z,2.3,.2,.3);}
 // Courtyard: a table laid for more people than came, benches, an awning let down along the south rail as a windbreak.
 k.table(wood,woodD,13,Y,1.2,2.8,1,.76);for(const z of [.52,1.88])box(wood,13,Y+.42,z,2.5,.08,.3);for(const z of [.52,1.88])for(const x of [12,14])box(woodD,x,Y+.2,z,.1,.4,.26);
 for(const [x,z] of [[12.1,1],[12.9,1.4],[13.6,.95],[14,1.4]])cyl(x===13.6?red:cream,x,Y+.92,z,.09,.18,.11,12);cyl(iron,13.2,Y+.94,1.15,.2,.2,.22,14);
 for(let i=0;i<8;i++)box(i%2?cream:red,10.55+i*.55,Y+.95,4.02,.54,1.1+(i%3)*.05,.05,0,-.16);for(const x of [10.25,14.7])box(woodD,x,Y+.8,3.93,.12,1.6,.12);box(wood,12.48,Y+1.55,3.93,4.6,.1,.1);
 // Lamps so the yard reads from the doorway.
 const wick=glow(0xffc25a,1.2);for(const [x,z] of [[21.2,3.2],[28.6,3.2],[36.5,3.3],[21.2,-9.2]])k.lamp(woodD,iron,wick,x,Y,z,1.5);
 const puffGeo=k.own(new T.IcosahedronGeometry(1,1)),puffMat=k.own(new T.MeshStandardMaterial({color:0x8a6540,roughness:1,transparent:true,opacity:.62,depthWrite:false})),N=30,puffs=new T.InstancedMesh(puffGeo,puffMat,N),O=new T.Object3D();puffs.frustumCulled=false;puffs.raycast=()=>{};puffs.name='The Brown, rising from the spines';k.root.add(puffs);
 const heat=k.light(0xff7a2c,8,13,26,Y+1.6,1.2);k.light(0xffb868,7,10,32,Y+3.4,2.6);
 detailBellows(k,{Y,pleats,board,fire});k.finish();
 let open=.34,last=null,plume=0;
 const pose=()=>{const L=1.5+open*3;for(let i=0;i<11;i++){const t=i/10,g=pleats[i];g.position.set(x0+.15+t*L,Y+1.45+t*.6,BZ);g.scale.x=L/10/.34*1.04;}
  const bx=x0+.4+L;board.position.set(bx,Y+2.05,BZ);rocker.rotation.z=-.16+open*.3;const tip=33+2.6*Math.cos(rocker.rotation.z);link.position.set((bx+.2+Math.min(tip,bx+.6))/2,Y+4.1,BZ);link.scale.y=1.1;drum.rotation.x=open*4.2;};
 pose();
 return {root:k.root,get open(){return open;},update(time,view,reduced){
  const dt=last===null?0:clamp(time-last,0,.1);last=time;const want=reduced?.34:bellowsTarget(view),rate=view.phase==='surge'?7:view.phase==='draw'?3.2:2;
  open+=(want-open)*(1-Math.exp(-dt*rate));pose();
  const hot=reduced?.35:Math.max(view.heat,view.phase==='breath'?.18:.08);fire.emissiveIntensity=.32+hot*.95;heat.intensity=4+hot*13;plume+=(hot-plume)*(1-Math.exp(-dt*2));
  puffs.visible=!reduced;if(!reduced){for(let i=0;i<N;i++){const [x,y,z]=spines[i%6],t=(time*(.13+(i%5)*.012)+i*.217)%1,s=(.16+t*.62)*(.35+plume*.95)*(1-t*.5);O.position.set(x+Math.sin(i*2.1+t*3)*.45*t,y+t*(2+plume*2.6),z-t*.7);O.scale.setScalar(Math.max(.001,s*smooth(t*8)*smooth((1-t)*3)));O.rotation.set(t*2,i,0);O.updateMatrix();puffs.setMatrixAt(i,O.matrix);}puffs.instanceMatrix.needsUpdate=true;}
 },dispose(){puffs.dispose();cuts.forEach(c=>c.dispose());k.dispose();}};
}

// The yard's pump tower, water wheel and relief valve are Pass 29's own models, cloned. Clones share geometry and textures.
function dressYardWithPass29(k,group){
 const site=new T.Group();site.name='Siltworks yard | Pass 29 machinery';k.root.add(site);let rotor=null,dead=false;
 const [x,z,s]=GAUGE_YARD_PUMP,Y=GAUGE_YARD.height,pump=new T.Group();pump.position.set(x,Y,z);pump.rotation.y=-HALF;pump.scale.setScalar(s);site.add(pump);
 const local=new T.Group();local.position.set(-7.1,-Y,10.6);pump.add(local);
 const shadows=o=>o.traverse(m=>{if(m.isMesh){m.castShadow=m.receiveShadow=true;m.raycast=()=>{};}});
 const pour=k.own(new T.MeshStandardMaterial({color:0x8fd0d6,roughness:.3,emissive:0x1f4f55,emissiveIntensity:.5}));
 for(let i=0;i<3;i++){const c=new T.CatmullRomCurve3([[7.95+i*.62,4.12,-9.75],[7.95+i*.62,4.1,-9.25],[8+i*.6,3.7,-8.98],[8.05+i*.55,3.2,-8.94]].map(v=>new T.Vector3(...v)));local.add(new T.Mesh(k.own(new T.TubeGeometry(c,14,.085,7)),pour));}
 [0x8a4b26,0x7c9a35,0x35a3a5].forEach((c,i)=>{const d=new T.Mesh(k.own(new T.CircleGeometry(.344,32)),k.own(new T.MeshStandardMaterial({color:c,roughness:.4,emissive:c,emissiveIntensity:.35})));d.position.set(5.95,3.24+(2-i)*1.02,-9.606+(2-i)*.101);local.add(d);});
 Promise.all(['plant','rotor','gauge-foundry-wheel'].map(asset)).then(([plant,wheel,valve])=>{
  if(dead)return;[plant,wheel,valve].forEach(shadows);local.add(plant);wheel.position.set(8.6,2.81,-9.72);local.add(wheel);rotor=wheel;
  valve.name='Yard relief valve';valve.scale.setScalar(.62);valve.position.set(33,Y+1.62,2.62);valve.rotation.x=-.18;site.add(valve);site.userData.loaded=true;
 }).catch(e=>console.warn('Yard machinery unavailable',e));
 return {update(t){if(rotor)rotor.rotation.z=-t*.64;},dispose(){dead=true;site.removeFromParent();}};
}
export function mountSiltworksYard(group){
 const k=createKit('Burden Gauge | Siltworks yard'),{mat,glow,box,cyl,rock,beam,tube,collars,rnd,part,put}=k,Y=GAUGE_YARD.height;group.add(k.root);
 const wood=mat('wood',0xc79a70),woodD=mat('wood',0x7d5638),pale=mat('kraft',0xe9d1a4),iron=mat('rust',0x574a46),red=mat('corrugation',0xd8674a),redD=mat('corrugation',0xb24f38),teal=mat('jade',0x7fb3a6),brass=mat('brass',0xe8b662),brick=mat('clay',0xb3583c),stone=mat('clay',0xc9b392),stoneD=mat('clay',0x9d8568),cream=mat('kraft',0xf6e6c4),scarlet=mat('kraft',0xcf4f36),coal=mat(null,0x2b2523),green=mat('moss',0xa9b45a),rope=mat('kraft',0xcaa876);
 const lampFire=glow(0xffb54a,1.6),fire=glow(0xff7a22,1.5);
 // Bridge, 2.4 wide, with the same rope-and-lantern habit as the first one.
 for(let i=0;i<26;i++){const x=16.75+i*.335,y=spanY(x);box(i%6===2?pale:rnd()<.3?woodD:wood,x+.16,y-.06,-14,.31,.12,2.36+rnd()*.12,(rnd()-.5)*.02);}
 for(const s of [-1,1]){const z=-14+s*1.16,arc=[];for(let i=0;i<=8;i++){const x=17+i;arc.push([x,spanY(x)-.3,z]);}tube(woodD,arc,.13,40,8);
  for(let i=0;i<5;i++){const x=17.1+i*1.95,y=spanY(x);box(woodD,x,y+.42,z,.15,1.1,.15);if(i%2===0){box(iron,x,y+1,z,.3,.06,.3);box(lampFire,x,y+1.17,z,.19,.26,.19);cyl(iron,x,y+1.38,z,.23,.15,.05,4);}
   if(i<4){const x2=x+1.95,y2=spanY(x2);for(const h of [.45,.85])tube(rope,[[x,y+h,z],[x+.97,(y+y2)/2+h-.13,z],[x2,y2+h,z]],.03,10,5);}}
  for(const x of [18.2,20.6,23.4])beam(woodD,[x,spanY(x)-.4,z],[21+(x-21)*.55,-5.6,z*1.0+s*.5],.13);}
 for(let i=0;i<5;i++)beam(woodD,[18+i*1.5,spanY(18+i*1.5)-.35,-15.1],[18+i*1.5,spanY(18+i*1.5)-.35,-12.9],.08);
 // Foundry. Barrel roof in patched sheets, a chimney, an arched furnace mouth facing the yard.
 box(brick,38.3,Y+1.5,-13.95,8.5,3,4.4);box(stoneD,38.3,Y+.25,-13.95,8.8,.5,4.7);for(const x of [34.2,36.2,40.4,42.4])box(stoneD,x,Y+1.5,-11.72,.34,3,.2);
 for(let i=0;i<13;i++){const a=-1.32+i*.22;for(let j=0;j<6;j++)box((i*3+j*5)%7===0?teal:(i+j)%3?red:redD,34.75+j*1.42,Y+2.45+Math.cos(a)*1.75,-13.95+Math.sin(a)*2.55,1.45,.09,.62,0,a*.86,(rnd()-.5)*.02);}
 for(let j=0;j<7;j++)for(let i=0;i<8;i++){const a=-1.2+i*.34;box(iron,34.05+j*1.42,Y+2.52+Math.cos(a)*1.78,-13.95+Math.sin(a)*2.6,.1,.08,.9,0,a*.86);}
 cyl(brick,41.6,Y+4.6,-15,.85,5.6,.62,16);for(const y of [3.6,5.4,7.1])cyl(iron,41.6,Y+y,-15,.86-.03*y,.18,.86-.03*y,16);cyl(brick,41.6,Y+7.5,-15,.6,.4,.78,16);
 for(let i=0;i<9;i++){const a=i*Math.PI/8;box(stone,38.3+Math.cos(a)*1.25,Y+1.1+Math.sin(a)*1.15,-11.45,.5,.4,.75,0,0,a+HALF);}for(const s of [-1,1])box(stone,38.3+s*1.25,Y+.55,-11.45,.42,1.1,.75);box(fire,38.3,Y+1,-11.62,2.1,1.9,.05);box(iron,38.3,Y+.16,-11.1,2.5,.12,.5);
 box(stone,33,Y+1.1,-14.4,2,2.2,3.4);box(wood,33,Y+2.35,-14.4,2.5,.14,3.9,0,0,.12);box(woodD,33,Y+.9,-12.68,.9,1.8,.08);
 for(let i=0;i<3;i++)for(let j=0;j<2;j++)box(brass,35.3+i*.62,Y+.17+j*.28,-10.65,.54,.24,.5,(rnd()-.5)*.2);
 // Three-stage pools, brown to clear, in stone kerbs.
 const px=32.4,pz=-3.9,water=[0x5a3d1d,0x5f7238,0x3b8a8c].map(c=>mat(null,c,{roughness:.32,metalness:.05}));
 box(stoneD,px,Y-.02,pz,9.3,.12,7.3);for(let i=0;i<3;i++)for(let j=0;j<2;j++)box(water[i],px-3.02+i*3.02,Y+.2,pz-1.75+j*3.5,2.66,.16,3.1);
 for(let i=0;i<4;i++)for(let j=0;j<7;j++)box(j%3?stone:stoneD,px-4.53+i*3.02,Y+.22,pz-3.1+j*1.03,.36,.46+rnd()*.06,1.0);for(const z of [-3.5,0,3.5])for(let j=0;j<9;j++)box(j%4?stone:stoneD,px-4.1+j*1.03,Y+.22,pz+z,1,.46+rnd()*.06,.36);
 for(let i=0;i<2;i++)for(let j=0;j<2;j++)box(iron,px-1.51+i*3.02,Y+.5,pz-1.75+j*3.5,.5,.1,.9);
 for(let i=0;i<30;i++){const a=px-4.2+rnd()*2.4,z=pz-3+rnd()*6;box(mat(null,0x8b7134),a,Y+.295,z,.2+rnd()*.5,.012,.05,rnd()*3);}
 for(let i=0;i<26;i++){const x=px-1.1+rnd()*2.2,z=pz-3+rnd()*6;beam(green,[x,Y+.2,z],[x+(rnd()-.5)*.35,Y+.75+rnd()*.45,z+(rnd()-.5)*.35],.028,5);}
 // Pipes. Overhead from the foundry, low along the south edge, out over the cliff to the intake.
 // Red main with a thin green line beside it and orange bands, the way Pass 29 runs its pipe.
 const pipeR=mat('kraft',0xf0694a),pipeT=mat('kraft',0x5cc9b8),band=mat('kraft',0xffa24e);
 const over=[[36.6,Y+3.1,-11.7],[36.5,Y+3.6,-10.2],[38.2,Y+4.05,-8.6],[40.1,Y+4.05,-7.2],[40.75,Y+3.9,-5.5]],out=[[40.7,Y+.95,-1.9],[40.6,Y+.78,.6],[39.6,Y+.72,2.3],[37,Y+.72,2.5],[28,Y+.72,2.5],[25.6,Y+.6,2.3],[24.4,Y-.6,1.2],[24.1,Y-2.6,-.6],[24.2,-2.6,-2.2]];
 for(const [p,q,n] of [[over,.3,7],[out,.32,16]]){tube(pipeR,p,q,80,14);collars(band,p,q*1.32,n,.2);tube(pipeT,p.map(([x,y,z])=>[x,y+q+.17,z-.12]),.1,80,8);}
 cyl(band,33,Y+1.02,2.5,.16,.62,.13,12);cyl(band,33,Y+.72,2.5,.44,.62,.44,14,0,HALF);cyl(band,33,Y+1.5,2.5,.24,.5,.24,14,HALF);for(const x of [29,31.6,34.4,37])box(stoneD,x,Y+.2,2.5,.5,.42,.6);
 box(stone,24.75,-1.6,-3.6,.9,4.2,3.6);for(let i=0;i<8;i++)box(iron,24.24,-1.7,-5.1+i*.43,.1,3,.1);for(const y of [-3.1,-.3])box(iron,24.22,y,-3.6,.14,.16,3.4);
 // Awning, bench and what the last crew left.
 for(let i=0;i<8;i++)box(i%2?scarlet:cream,27.72+i*.56,Y+2.5-Math.abs(i-3.5)*.02,-9.65,.55,.05,2.5,0,.16);for(const x of [27.7,31.8])for(const z of [-10.6,-8.7])box(woodD,x,Y+1.2,z,.15,2.45,.15);k.table(wood,woodD,29.7,Y,-9.6,2.7,.85);for(const [x,z] of [[28.9,-9.5],[29.6,-9.8],[30.5,-9.55]])cyl(cream,x,Y+.93,z,.1,.17,.12,12);box(teal,30.1,Y+.95,-9.4,.42,.2,.26,.3);
 for(let z=-11.8,i=0;z<1.5;z+=1.65,i++){box(woodD,25.3,Y+.5,z,.14,1,.14);if(z<-.3)for(const h of [.45,.88])tube(rope,[[25.3,Y+h,z],[25.3,Y+h-.12,z+.82],[25.3,Y+h,z+1.65]],.03,8,5);}
 for(const [x,z] of [[26.1,-11.8],[31.4,-8.05],[42.6,-8.9],[26.6,1.3],[42.4,1.5]])k.lamp(woodD,iron,lampFire,x,Y,z,1.45);
 for(let i=0;i<44;i++){const x=25.8+rnd()*17,z=-16.4+rnd()*18.6;if(x>27.4&&x<37.2&&z>-7.8&&z<0||z<-10.4&&x>31.5)continue;rock(rnd()<.5?stone:stoneD,x,Y+.01,z,.07+rnd()*.13,.5);}
 for(let i=0;i<16;i++){const x=26+rnd()*17,z=i%2?1.55+rnd()*.3:-16.5+rnd()*.4;for(let j=0;j<5;j++)beam(green,[x,Y,z],[x+(rnd()-.5)*.5,Y+.35+rnd()*.35,z+(rnd()-.5)*.4],.022,4);}
 // Second stream, under the bridge.
 const uni={tm:{value:0},night:{value:1}},stream=k.own(new T.ShaderMaterial({uniforms:uni,vertexShader:'varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:'varying vec3 p;uniform float tm,night;void main(){float e=smoothstep(2.6,1.5,abs(p.x-21.+.35*sin(p.z*.35)));float w=sin(p.x*7.+sin(p.z*1.7-tm*2.)*1.4)+sin(p.z*2.1-tm*3.+p.x*2.);vec3 c=mix(vec3(.12,.17,.12),vec3(.17,.42,.44),e)+smoothstep(1.35,2.,w)*e*vec3(.10,.15,.14);gl_FragColor=vec4(c*night,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));
 const pl=new T.Mesh(k.own(new T.PlaneGeometry(6.4,46)),stream);pl.rotation.x=-HALF;pl.position.set(21,-5.6,-3);pl.raycast=()=>{};k.root.add(pl);
 for(let i=0;i<40;i++)rock(rnd()<.6?brick:stoneD,(i%2?18.6:23.6)+(rnd()-.5)*.7,-5.3+rnd()*.7,-25+rnd()*44,.4+rnd()*.5,.8);
 k.light(0xff8a3a,16,10,38.3,Y+1.6,-9.8);k.light(0xffb868,9,9,29.7,Y+2.1,-8.6);detailSiltworks(k,{Y});k.finish();k.root.userData.night=uni.night;const machines=dressYardWithPass29(k,group);
 // Ridges and scrub that stood on this ground fold away as their models arrive.
 const rects=[[17.4,48,-22,8]];let next=0;
 return {root:k.root,update(time){if(time>next&&next<30){next=time+.5;clearInstances(group,rects,o=>/^Assfall (ridge|dry|cutbank)/.test(o.name)&&(!/cutbank/.test(o.name)));}
   uni.tm.value=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches?0:time;fire.emissiveIntensity=1.35+Math.sin(time*5.1)*.12+Math.sin(time*8.7)*.08;machines.update(uni.tm.value);},dispose(){machines.dispose();k.dispose();}};
}

// Distance inside the dug-out floor, positive inside. Shared by the pit mesh and the cut in the dry bed.
const PIT=SLUICE_BED.map(([a,b,c,d])=>[a-.95,b+.95,c-.95,d+.95]);PIT.push([-1.75,.6,13.7,20]);
const inPit=(x,z)=>Math.max(...PIT.map(([a,b,c,d])=>Math.min(x-a,b-x,z-c,d-z)));
export function mountSluiceBed(group){
 const k=createKit('Drowned Sluice | dry tailrace'),{mat,glow,box,cyl,rock,beam,tube,rnd,part,put}=k;group.add(k.root);
 const dry=new T.Group();dry.name='Dry tailrace dressing';dry.userData.still=true;k.root.add(dry);
 const wood=mat('wood',0xffffff),woodD=mat('wood',0x9a7a60),wet=mat('wet',0xffffff),moss=mat('moss',0xffffff),bark=mat('wet',0xb58a64),barkD=mat('wet',0x86613f),iron=mat('rust',0x7a6a60),red=mat('kraft',0xc4553a),cream=mat('kraft',0xf3e4c0),stone=mat('clay',0x97a08f),stoneD=mat('clay',0x707a6c),rope=mat('kraft',0xcbb084),fire=glow(0xffc05a,1.4),mud=mat('peat',0xd9c19a,{side:T.DoubleSide,vertexColors:true}),reed=mat('moss',0xb7bf6b);
 // The pit. A finer sheet than the dam's bed, sinking to the walkable floor.
 const X0=-2,X1=18.6,Z0=3.6,Z1=23.4,nx=68,nz=66,pos=[],col=[],ix=[];
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=X0+(X1-X0)*i/nx,z=Z0+(Z1-Z0)*j/nz,s=smooth(inPit(x,z)/.95),flat=clamp(s*4-3);
  const n=Math.sin(x*1.3+z*.7)*.5+Math.sin(z*2.1-x*.6)*.5,y=-.84+(BED_FLOOR+.84)*s+(1-flat)*n*.07-flat*.03+flat*n*.018;pos.push(x,y,z);
  const crack=.5+.5*Math.sin(z*3.1+Math.sin(x*.55)*2.2),v=(.62+.38*s*.6+.1*n)*(.86+.2*crack);col.push(v*1.75,v*1.66,v*1.5);
  if(i&&j){const a=(j-1)*(nx+1)+i-1,b=a+1,c=a+nx+1,d=c+1;ix.push(a,c,b,b,c,d);}}
 const pit=k.own(new T.BufferGeometry());pit.setAttribute('position',new T.Float32BufferAttribute(pos,3));pit.setAttribute('color',new T.Float32BufferAttribute(col,3));pit.setIndex(ix);pit.computeVertexNormals();
 const uv=new Float32Array(pos.length/3*2);for(let i=0;i<pos.length/3;i++){uv[i*2]=pos[i*3]/4.2;uv[i*2+1]=pos[i*3+2]/4.2;}pit.setAttribute('uv',new T.BufferAttribute(uv,2));
 const sheet=new T.Mesh(pit,mud);sheet.name='Dry tailrace | dug floor';sheet.receiveShadow=true;sheet.raycast=()=>{};k.root.add(sheet);
 // Drop the dam's own bed under the pit, so nothing covers the hole. Its geometry belongs to this visit.
 const bed=group.getObjectByName('Dam V4 | exposed dry scored tailrace floor');
 if(bed){const p=bed.geometry.attributes.position;for(let i=0;i<p.count;i++)if(inPit(p.getX(i),p.getZ(i))>.05)p.setY(i,-4);p.needsUpdate=true;}
 for(const n of ['Dam V4 | dry erosion lines']){const o=group.getObjectByName(n);if(o){const p=o.geometry.attributes.position;for(let i=0;i<p.count;i++)if(inPit(p.getX(i),p.getZ(i))>-.6)p.setY(i,-5);p.needsUpdate=true;}}
 // Plank walk over the headwater and the landing on the levee.
 k.boards([wood,wood,woodD],[-9.7,-.15,12.3,14],.06,'z',.34,.1);for(const x of [-7.6,-5.4,-3.6])for(const z of [12.5,13.8])box(woodD,x,-.75,z,.2,1.5,.2);for(const z of [12.5,13.8])box(woodD,-4.9,-.08,z,9.5,.14,.16);
 for(const x of [-.3])for(const z of [12.42,13.85])box(woodD,x,-1.4,z,.22,2.9,.22);
 const rail=(pts)=>{for(let i=0;i<pts.length;i++){const [x,y,z]=pts[i];box(woodD,x,y+.45,z,.13,1.02,.13);if(i){const q=pts[i-1];for(const h of [.42,.86])tube(rope,[[q[0],q[1]+h,q[2]],[(q[0]+x)/2,(q[1]+y)/2+h-.1,(q[2]+z)/2],[x,y+h,z]],.032,10,5);}}};
 rail([[-8,.05,13.95],[-6.2,.05,13.95],[-4.4,.05,13.95],[-2.6,.05,13.95],[-1.85,.05,13.95]]);rail([[-7.6,.05,12.32],[-5.7,.05,12.32],[-3.8,.05,12.32],[-1.9,.05,12.32],[-.12,.05,12.32],[-.12,.05,13.9]]);
 k.lamp(woodD,iron,fire,-2.15,.05,14.2,1.35);
 // Steps down.
 k.into(dry,()=>{const n=11;for(let i=0;i<n;i++){const z=14.02+i*.355,y=rampY(z+.17);box(i%3?wood:woodD,-.95,y-.04,z+.17,1.62,.1,.36);}for(const x of [-1.72,-.18]){beam(woodD,[x,-.12,13.9],[x,BED_FLOOR-.05,17.9],.1);for(const z of [14.1,16,17.8])box(woodD,x,rampY(z)+.42,z,.12,1,.12);beam(rope,[x,.88,14.1],[x,rampY(17.8)+.88,17.8],.035);}
  const F=BED_FLOOR;
  // Skiff, on its side in the mud with one oar still in it.
  const sk=part(7.6,F+.12,18.9,()=>{const s=new T.Shape();s.moveTo(-2.3,0);s.quadraticCurveTo(-1.5,1,.5,.95);s.lineTo(2,.74);s.lineTo(2,-.74);s.lineTo(.5,-.95);s.quadraticCurveTo(-1.5,-1,-2.3,0);const hole=new T.Path();hole.moveTo(-1.8,0);hole.quadraticCurveTo(-1.2,.78,.5,.77);hole.lineTo(1.82,.6);hole.lineTo(1.82,-.6);hole.lineTo(.5,-.77);hole.quadraticCurveTo(-1.2,-.78,-1.8,0);const solid=s.clone();s.holes.push(hole);put(new T.ExtrudeGeometry(s,{depth:.62,bevelEnabled:false,curveSegments:10}),wet,0,.05,0,-HALF);put(new T.ExtrudeGeometry(solid,{depth:.08,bevelEnabled:false,curveSegments:10}),woodD,0,0,0,-HALF);for(const x of [-.8,.35,1.4])box(wood,x,.52,0,.3,.07,1.5);beam(wood,[-.4,.6,.2],[2.6,.75,-1.3],.045);box(wood,2.72,.76,-1.36,.5,.05,.2,.46);},dry);sk.rotation.set(.17,.42,-.06);
  // Flood marker. Bands only, no numerals.
  box(cream,3.6,F+1.45,16.2,.24,2.9,.24);for(let i=0;i<6;i++)box(i===4?red:woodD,3.6,F+.35+i*.45,16.2,.28,.07,.28);cyl(red,3.6,F+2.98,16.2,.24,.14,.05,8);
  for(let i=0;i<10;i++){const x=.8+i*1.12,z=21.35+Math.sin(i*1.3)*.3;put(new T.BoxGeometry(.14,.7+rnd()*.5,.14),woodD,x,F+.3,z,(rnd()-.5)*.7,0,(rnd()-.5)*.6);}
  for(let i=0;i<80;i++){const x=-1.5+rnd()*19,z=5+rnd()*17.5,q=inPit(x,z);if(q<.15)continue;const mid=q>1.1;if(mid&&(x<3||rnd()<.45))continue;rock(rnd()<.4?stoneD:stone,x,F+.02+(mid?0:.05),z,mid?.08+rnd()*.12:.2+rnd()*.3,.7);}
  for(let i=0;i<12;i++){const x=1+rnd()*15,z=15.6+rnd()*5.8;if(inPit(x,z)<1.2)continue;cyl(mat(null,0x4a3b2a,{roughness:.35}),x,F-.012,z,.3+rnd()*.5,.03,.3+rnd()*.5,12);}
  for(const x of [-1,3.05])for(const z of [9.3,11.7]){box(woodD,x,F/2-.1,z,.24,-F,.24);}for(const z of [9.3,11.7])beam(woodD,[-1,F+.5,z],[3.05,-.35,z],.07);
 });
 for(let i=0;i<46;i++){const t=rnd(),x=t<.5?rnd()*17:rnd()<.5?-1.2:18.1,z=t<.5?22.9+rnd()*.5:15+rnd()*7;if(Math.abs(inPit(x,z))>.75)continue;for(let j=0;j<4;j++)beam(reed,[x+(rnd()-.5)*.3,-.85,z+(rnd()-.5)*.3],[x+(rnd()-.5)*.7,.1+rnd()*.5,z+(rnd()-.5)*.6],.026,4);}
 // The living root, grown into an arch over the path at the root stop.
 const A=[[10.4,-.2,6.3],[10.7,1.5,6.45],[11.7,3.15,6.8],[13.7,3.85,7.25],[15.6,3.1,7.75],[16.7,1.5,8.05],[17.1,-.2,8.2]];tube(bark,A,.42,46,10);tube(barkD,A.map(([x,y,z],i)=>[x+.12*Math.sin(i*2),y+.28*Math.sin(i*.52),z+.42*Math.sin(i*1.3)]),.22,46,8);tube(barkD,A.map(([x,y,z],i)=>[x,y+.12,z-.42*Math.cos(i*1.1)]),.18,46,8);
 for(const [x,z] of [[10.4,6.3],[17.1,8.2]])for(let i=0;i<7;i++){const a=i*.9+.3,l=.75+rnd()*.5;tube(i%2?bark:barkD,[[x,.9,z],[x+Math.cos(a)*l*.6,.32,z+Math.sin(a)*l*.6],[x+Math.cos(a)*l*1.25,-.04,z+Math.sin(a)*l*1.25]],.13,12,7);}
 const c=k.curve(A);for(let i=0;i<40;i++){const p=c.getPoint(.1+rnd()*.8);k.ball(moss,p.x+(rnd()-.5)*.6,p.y+.32+rnd()*.12,p.z+(rnd()-.5)*.7,.16+rnd()*.2,.09+rnd()*.07,.16+rnd()*.2,6);}
 for(let i=0;i<12;i++){const p=c.getPoint(.22+i*.05);beam(reed,[p.x,p.y-.3,p.z+(rnd()-.5)*.5],[p.x+(rnd()-.5)*.2,p.y-.75-rnd()*.55,p.z+(rnd()-.5)*.6],.022,4);}
 k.light(0xffb964,8,8,-1.9,1.9,14.6);const bedLamp=k.light(0xffbd70,22,11,6.4,BED_FLOOR+2.3,17.6);detailTailrace(k,{F:BED_FLOOR,dry,inPit,arch:A});k.finish();
 // Under the service crossing the deck hides the player, so a ring shows through it.
 const ring=new T.Mesh(k.own(new T.RingGeometry(.5,.6,36)),k.own(new T.MeshBasicMaterial({color:0xffd489,transparent:true,opacity:0,depthTest:false,depthWrite:false,fog:false})));ring.name='Dry tailrace | position ring';ring.rotation.x=-Math.PI/2;ring.renderOrder=20;ring.visible=false;ring.raycast=()=>{};k.root.add(ring);
 let next=0;
 return {root:k.root,update(time,state,at,below){const shut=!state.gate;bedLamp.intensity=shut?22:0;
  const hid=!!(below&&at&&at.x<3.4&&at.z<14.6),o=ring.material.opacity+((hid?.85:0)-ring.material.opacity)*.12;ring.material.opacity=o;ring.visible=o>.02;if(at&&ring.visible)ring.position.set(at.x,BED_FLOOR+.06,at.z);
  const scraps=group.getObjectByName('Sluice | trapped waterline cardboard scraps');if(scraps)scraps.visible=!shut;
  if(time>=next&&next<30){next=time+.5;clearInstances(group,[[-9.9,-1.5,12.2,14.4]],o=>/^Organic field/.test(o.name));}
 },dispose(){k.dispose();}};
}

export function buildPumpRoom(mill){
 const k=createKit('Pump House 03 | interior'),{mat,glow,box,cyl,rock,beam,tube,collars,rnd,part,put}=k,W=4.2,D=3.6;
 const wood=mat('wood',0xe0b184),woodD=mat('wood',0x8a5f40),wall=mat('kraft',0xf0d3a2),wallD=mat('kraft',0xc79a68),red=mat('kraft',0xd0583c),teal=mat('jade',0x86c4b4),tealD=mat('jade',0x4f8f84),iron=mat('rust',0x564a46),brass=mat('brass',0xf0bd68),cream=mat('kraft',0xfff0cf),stone=mat('clay',0xd6bd98),coal=mat(null,0x1b1715),water=mat(null,0x2f7f88,{roughness:.25}),lamp=glow(0xffd27a,2.2);
 k.boards([wood,wood,woodD],[-W,W,-D,D],0,'x',.4,.12);box(woodD,0,-.3,0,W*2+.5,.36,D*2+.5);
 // Back and side walls stand full height. The near wall is cut low so the camera sees in.
 const wallRun=(x,z,w,d,h)=>{box(wall,x,h/2,z,w,h,d);box(red,x,h+.05,z,w+.08,.14,d+.08);};
 wallRun(-2.5,-D-.15,3.7,.3,2.7);wallRun(2.8,-D-.15,3.1,.3,2.7);box(wall,.3,2.15,-D-.15,1.95,1.1,.3);box(red,.3,2.75,-D-.15,2,.14,.38);wallRun(-W-.15,0,.3,7.8,2.7);wallRun(W+.15,0,.3,7.8,2.7);wallRun(-2.6,D+.15,3.5,.3,.5);wallRun(2.6,D+.15,3.5,.3,.5);
 for(const z of [-3.4,-1.2,1.1,3.4])for(const s of [-1,1])box(woodD,s*(W-.04),1.35,z,.14,2.7,.22);for(const x of [-4,-1.1,1.7,4])box(woodD,x,1.35,-D+.04,.22,2.7,.14);for(const s of [-1,1])box(wallD,s*(W-.03),.45,0,.08,.9,7.1);
 for(const [s,z,t] of [[-1,-2.2,0],[1,1.9,1],[-1,1.8,1]])box(t?teal:red,s*(W-.01),1.6,z,.06,.9,1.1,0,.06*s);
 // Intake: channel outside, grate in the wall, grille in the floor.
 box(stone,-.85,.05,-5.9,.4,.6,4.2);box(stone,1.45,.05,-5.9,.4,.6,4.2);box(water,.3,-.02,-5.9,1.9,.3,4.2);for(let i=0;i<9;i++)box(iron,-.46+i*.19,.8,-D-.14,.07,1.6,.12);for(const y of [.1,1.55])box(iron,.3,y,-D-.14,1.95,.12,.2);
 box(coal,.3,.01,-2.95,1.9,.03,1);for(let i=0;i<10;i++)box(iron,-.52+i*.183,.045,-2.95,.07,.05,1);for(const z of [-3.45,-2.45])box(iron,.3,.05,z,2,.07,.1);
 // Pump and manifold.
 const m1=[[-2.3,1.35,-2.5],[-2.8,1.5,-2.95],[-3.5,1.45,-2.5],[-3.62,1.35,-1],[-3.62,1.3,.8],[-3.5,1,2],[-2.9,.75,2.25]],m2=[[-2.3,1.35,-2.5],[-2.2,1.25,-1.7],[-2.2,1,-.8]];tube(teal,m1,.27,70,14);tube(tealD,m2,.24,24,14);collars(brass,m1,.35,9,.15);collars(brass,m2,.32,3,.13);
 cyl(teal,-2.2,.75,.1,.85,1.4,.85,24);cyl(brass,-2.2,1.5,.1,.9,.14,.9,24);cyl(tealD,-2.2,1.66,.1,.7,.2,.5,24);box(tealD,-2.2,.55,1.68,1.35,1,1.35);for(let i=0;i<7;i++)box(iron,-2.2,1.08,1.12+i*.18,1.05,.05,.07);box(iron,-2.35,.08,.7,2.1,.16,3.5);
 const spin=[k.wheel(red,-2.2,1.98,.1,.46,HALF),k.wheel(red,-3.62,1.78,-1.15,.28,HALF),k.wheel(red,-3.62,1.74,.35,.28,HALF)];
 cyl(brass,-1.55,1.62,-1.35,.28,.12,.28,18,HALF-.5);cyl(cream,-1.55,1.66,-1.27,.22,.05,.22,18,HALF-.5);box(red,-1.53,1.7,-1.22,.03,.2,.02,0,-.5,.6);beam(iron,[-1.55,1.5,-1.4],[-2.1,1.2,-1.4],.05);
 // Desk. Receiver, lamp, mug and lantern.
 k.table(wood,iron,2.65,0,-2.85,2.7,1.1,.82);box(wallD,1.95,1.32,-2.95,1.02,.86,.8);box(coal,1.86,1.34,-2.53,.74,.6,.04);for(const y of [1.5,1.25])cyl(red,2.34,y,-2.52,.07,.07,.07,12,HALF);for(let i=0;i<4;i++)box(iron,2.34,1.02+i*.05,-2.53,.16,.02,.03);
 cyl(iron,1.7,1.8,-3.05,.09,.1,.09,10);k.ball(lamp,1.7,1.98,-3.05,.13,.15,.13,10);cyl(cream,3.35,.96,-2.5,.1,.19,.11,14);cyl(iron,3.75,.92,-3.05,.17,.08,.17,12);cyl(lamp,3.75,1.1,-3.05,.12,.28,.12,12);cyl(iron,3.75,1.3,-3.05,.05,.12,.17,12);box(cream,2.85,.885,-2.55,.5,.02,.36,-.2);beam(red,[3.05,.9,-2.35],[2.78,.9,-2.3],.015);
 cyl(wood,2.5,.52,-1.5,.33,.09,.33,16);for(let i=0;i<3;i++){const a=i*2.1;beam(woodD,[2.5+Math.cos(a)*.2,.48,-1.5+Math.sin(a)*.2],[2.5+Math.cos(a)*.31,0,-1.5+Math.sin(a)*.31],.035);}
 // Three hooks, two tags. The approved log says why.
 box(teal,W-.06,1.75,-.55,.08,.75,1.7);for(let i=0;i<3;i++){const z=-1.1+i*.55;beam(iron,[W-.1,1.95,z],[W-.26,1.99,z],.025);if(i!==2)box(brass,W-.2,1.68,z,.05,.42,.24,0,.05);}
 // Bell, bucket, box, kit chest, coil of rope.
 box(woodD,-1.25,2.25,2.95,.1,.1,.9);cyl(brass,-1.25,1.9,2.6,.27,.42,.12,18);k.ball(iron,-1.25,1.66,2.6,.07);box(woodD,-1.25,1.2,3.38,.14,2.2,.14);
 cyl(iron,3.55,.24,.18,.27,.46,.31,16);box(wood,3.57,.28,1.1,.62,.56,.6,.08);box(teal,3.3,.33,2.85,1.2,.62,.76);box(brass,3.3,.67,2.85,1.24,.08,.8);box(iron,3.3,.52,2.46,.16,.2,.05);for(let i=0;i<4;i++)k.ring(cream,1.9,.08+i*.1,3,.28,.055,HALF);
 for(let i=0;i<9;i++)box(cream,-.9+rnd()*2.2,.012,.2+rnd()*2.6,.3,.012,.22,rnd()*3);
 // Threshold and the ledge outside.
 box(woodD,0,-.02,D+.2,1.7,.12,.7);box(mat('path',0xb89c78),0,-.2,D+1.3,5.4,.2,2.4);
 for(const [x,y,z,c,i,d] of [[0,3.3,-.6,0xffe2bd,26,10],[1.7,2.05,-2.8,0xffbe66,5,4],[3.7,1.5,-2.7,0xff9d42,4,3.4],[-2.6,2.8,-.4,0xd7f0e6,6,5],[0,2.8,3.4,0xfff0d2,8,6]])k.light(c,i,d,x,y,z);
 // The approved sheet, pinned over the desk. Blank paper if the file is missing.
 const paper=k.own(new T.MeshBasicMaterial({color:0xd3a566})),sheet=new T.Mesh(k.own(new T.PlaneGeometry(.935,1.17)),paper);sheet.position.set(3.0,1.78,-D+.03);sheet.name='Night shift log';k.root.add(sheet);
 let gone=false;new T.TextureLoader().loadAsync(new URL('./models/scenery/gauge-generated-signs/pump03-night-shift-log.jpg',import.meta.url).href).then(t=>{if(gone){t.dispose();return;}k.own(t);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;paper.map=t;paper.color.set(0xffffff);paper.needsUpdate=true;}).catch(()=>{});
 // The screen shows the hut receiver's own picture. One receiver, one switch.
 const panel=mill?.receiver,screen=panel?new T.Mesh(k.own(new T.PlaneGeometry(.678,.51)),panel.material):null;if(screen){screen.position.set(1.86,1.34,-2.505);k.root.add(screen);}
 detailPumpRoom(k);k.finish();
 return {group:k.root,screen,update(time){const s=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;spin[0].rotation.z=s?0:Math.sin(time*.4)*.06;mill?.tickReceiver?.(s);},dispose(){gone=true;k.dispose();}};
}

export function dressKeeperRoom(group){
 const k=createKit('Keeper house | chart table'),{mat,box,cyl,beam,tube,rnd,put}=k;group.add(k.root);
 const wood=mat('wood',0xffffff),woodD=mat('wood',0x8f6a4a),cream=mat('kraft',0xfff0cf),teal=mat('jade',0xffffff),red=mat('kraft',0xd2553b),blue=mat(null,0x5f97a0),reed=mat('moss',0xc2c974),water=mat(null,0x2e3d33,{transparent:true,opacity:.6,roughness:.12,depthWrite:false});
 k.table(wood,woodD,-2.15,0,2.35,2.5,1.2,.8);
 // A chart of the river: blank land, one blue line, a weight at each corner.
 box(cream,-2.2,.862,2.32,1.55,.014,.9,.1);tube(blue,[[-2.85,.876,2],[-2.45,.876,2.42],[-2.05,.876,2.2],[-1.6,.876,2.55]],.022,30,5);tube(blue,[[-2.45,.876,2.42],[-2.38,.876,2.66]],.016,10,5);box(cream,-3.05,.86,2.66,.42,.012,.3,-.35);
 cyl(red,-3.1,.93,2,.09,.16,.1,14);cyl(teal,-1.2,.94,2.72,.1,.18,.11,14);beam(red,[-1.55,.875,1.98],[-1.2,.875,2.2],.018);box(woodD,-1.4,.875,2.42,.62,.02,.07,.7);
 cyl(wood,-2.05,.5,1.25,.3,.09,.3,16);for(let i=0;i<3;i++){const a=i*2.1;beam(woodD,[-2.05+Math.cos(a)*.18,.46,1.25+Math.sin(a)*.18],[-2.05+Math.cos(a)*.29,0,1.25+Math.sin(a)*.29],.032);}
 // Flood water that never quite drains, and what grows in it.
 for(const [x,z,a,b] of [[2.1,3.15,1.5,.52],[1.1,3.5,1,.26],[3.2,2.7,.6,.3]])put(new T.CylinderGeometry(1,1,.012,28),water,x,.012,z,0,0,0,a,1,b);
 for(const [x,z] of [[4.35,3.35],[4.5,3],[3.9,3.6]])for(let i=0;i<6;i++)beam(reed,[x+(rnd()-.5)*.16,0,z+(rnd()-.5)*.16],[x+(rnd()-.5)*.55,.7+rnd()*.5,z+(rnd()-.5)*.5],.018,5);
 // Boardwalk outside the door.
 k.boards([wood,woodD],[-.95,.95,4.05,7.2],-.06,'x',.38,.1);for(const x of [-1.05,1.05])for(const z of [4.7,6.3])cyl(woodD,x,.18,z,.12,.9,.11,10);put(new T.PlaneGeometry(16,6),mat(null,0x263c36,{roughness:.3}),0,-.32,7.2,-HALF);
 detailKeeperTable(k);k.finish();return ()=>k.dispose();
}
