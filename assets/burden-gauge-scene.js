import {SILT} from './burden-gauge.js';
import {mountMill} from './siltworks.js';
import {foundryFeedback} from './gauge-foundry.js';
import {mountGaugeRecordWorkbench} from './gauge-record-workbench.js';
import {mountGaugePressureArt} from './gauge-pressure-feedback.js';
import {mountFieldWorksiteStory} from './field-worksite-story.js';
import {fieldPathArtEnabled,mountGaugeRouteArt} from './gauge-route-art.js';
import {mountGaugeFixtures} from './gauge-industrial-art.js';
import {gaugeLandscapeEnabled,mountGaugeLandscape} from './gauge-landscape-art.js';
import {mountFieldAtmosphere} from './field-site-atmosphere.js';
import {organicFieldEnabled,dressTerraceEdges,populateOrganicField} from './field-organic-land.js';
import {dressFieldMaterials} from './field-site-materials.js';
import {dressGaugeMechanisms} from './burden-gauge-mechanisms.js';
import * as T from 'three';
import {mountReliefSteam} from './gauge-relief-steam.js';
import {GAUGE_SURFACES,gaugeMotion} from './burden-gauge.js';

export function buildBurdenGaugeScene(){
 const group=new T.Group();group.name='Burden Gauge | Assfall Steppes';
 const material=(color,roughness=.92,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const stone=[0x54443d,0x634e43,0x795b49,0x8b6f57,0x967755].map(c=>material(c));
 const dust=[0xc4a27b,0x9f7e60,0xa1896b,0xac8e6f,0xa88968,0x997454,0xb7936b,0xc69862,0xbe9062,0xc29772,0xc49c68,0xc49c68].map(c=>material(c));
 const iron=material(0x343c3a,.7,.5), copper=material(0xa2663e,.54,.55), brass=material(0xe2a955,.48,.55);
 const paint=material(0xddb06a), wood=material(0x564335), marking=material(0x5f2a20);
 const lamp=new T.MeshStandardMaterial({color:0xffcf78,emissive:0xffa64b,emissiveIntensity:.57});
 const attach=(mesh,parent=group)=>{mesh.receiveShadow=true;parent.add(mesh);return mesh;};
 const box=(x,y,z,w,h,d,m,parent=group)=>{
  const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);return attach(o,parent);
 };
 const cylinder=(x,y,z,r,h,m,parent=group,sides=12)=>{
  const o=new T.Mesh(new T.CylinderGeometry(r,r,h,sides),m);o.position.set(x,y,z);return attach(o,parent);
 };
 const segment=(a,b,r,m,parent=group)=>{
  const A=new T.Vector3(...a),B=new T.Vector3(...b),M=A.clone().lerp(B,.5),D=B.clone().sub(A);
  const o=cylinder(M.x,M.y,M.z,r,D.length(),m,parent);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),D.normalize());return o;
 };
 const ring=(x,y,z,r,m,parent=group)=>{
  const o=new T.Mesh(new T.TorusGeometry(r,r*.10,6,28),m);o.position.set(x,y,z);return attach(o,parent);
 };
 let seed=4911;
 const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 // Tiny baked layers give the terraces a hand-worn surface without a texture download.
 if(typeof document!=='undefined'){
  const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d');
  if(ctx){
   ctx.fillStyle='#dfd8c9';ctx.fillRect(0,0,128,128);
   for(let i=0;i<990;i++){
    const x=rnd()*128,y=rnd()*128;
    ctx.fillStyle=rnd()<.56?'rgba(86,64,56,.14)':'rgba(255,246,211,.30)';
    ctx.fillRect(x,y,1+rnd()*4,.55+rnd()*1.15);
   }
   for(let i=0;i<14;i++){
    const y=rnd()*128;ctx.strokeStyle='rgba(88,63,48,.16)';ctx.beginPath();
    ctx.moveTo(0,y);ctx.bezierCurveTo(45,y+3,67,y-4,128,y);ctx.stroke();
   }
   const grain=new T.CanvasTexture(c);grain.colorSpace=T.SRGBColorSpace;
   grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.anisotropy=4;
   for(const m of [...dust,...stone])m.map=grain;
  }
 }
 const relief=new T.Group();group.add(relief);
 const routeStrips=fieldPathArtEnabled()?new T.Group():group;
 if(routeStrips!==group){routeStrips.name='Stock scattered Gauge ground bars';group.add(routeStrips);}
 const stock={};const begin=(p=group)=>p.children.length, capture=(from,p=group)=>p.children.slice(from);
 box(0,SILT?-8.2:-4.2,0,120,1,108,stone[0]);
 GAUGE_SURFACES.forEach(({rect:[a,b,c,d],height,kind},i)=>{
  if(SILT&&(kind==="ascent"||kind==="span"))return;const at=z=>typeof height==='function'?height(z):height;
  const verts=[],ids=[];
  const cuts=kind==='descent'?[c,-8,4,d]:[c,d];
  for(let j=0;j<cuts.length;j++){
   const z=cuts[j],y=at(z);verts.push(a,y,z,b,y,z,a,SILT?-7.7:-3.7,z,b,SILT?-7.7:-3.7,z);
   if(j) {
    const q=(j-1)*4,n=j*4;
    ids.push(q,n,q+1,q+1,n,n+1,q,q+2,n,n,q+2,n+2,q+1,n+1,q+3,n+1,n+3,q+3);
   }
  }
  ids.push(0,1,2,1,3,2);const last=(cuts.length-1)*4;ids.push(last,last+2,last+1,last+1,last+2,last+3);
  const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(verts,3));geom.setIndex(ids);geom.computeVertexNormals();
  // Separate tops and walls use the same geometry and a face split.
  const flat=geom.toNonIndexed();geom.dispose();flat.computeVertexNormals();
  const ps=flat.getAttribute('position'),uv=[];
  for(let p=0;p<ps.count;p+=3){
   const high=Math.abs(flat.getAttribute('normal').getY(p))>.45;
   const axis=Math.abs(flat.getAttribute('normal').getX(p))>.5?'getZ':'getX';
   for(let n=p;n<p+3;n++)uv.push(ps[high?'getX':axis](n)/4,ps[high?'getZ':'getY'](n)/4);
  }
  flat.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  for(let j=0;j<cuts.length-1;j++){flat.addGroup(j*18,6,0);flat.addGroup(j*18+6,12,1);}
  flat.addGroup((cuts.length-1)*18,12,1);
  attach(new T.Mesh(flat,[dust[i],stone[i%stone.length]]));
  for(let j=0;j<(SILT?0:8);j++){
   const x=a+.4+rnd()*(b-a-.8),z=c+.35+rnd()*(d-c-.7);
   box(x,at(z)+.008,z,.4+rnd()*1.3,.012,.06+rnd()*.18,stone[2+i%3],routeStrips).rotation.y=(rnd()-.5)*.6;
  }
 });
 const stockRocks=[],horizonRocks=[];const horizonFallback=new T.Group();horizonFallback.name="Prior Gauge horizon";group.add(horizonFallback);
 // Faceted talus and stratified retaining ledges soften the authored collision outline.
 const rubble=SILT?[]:[[-21,4,15,'w'],[-12,10,15,'w'],[-18,-2,4,'w'],[-2,-18,-9,'n'],[-5,-9,-2,'n'],[5,-5,4,'w'],[-2,-11,-5,'w'],[4,-11,-5,'w'],[-17,-2,17,'n'],[17,-16,-11,'w'],[16.8,-10,6,'w'],[10,-12,17,'n']];
 for(const [axis,start,end,side] of rubble){
  for(let j=start+.5;j<end;j+=.95+rnd()*.51){
   const x=side==='w'?axis:j,z=side==='w'?j:axis;
   if(!Number.isFinite(x+z))continue;
   const crest=z<-11?1.43:z<-5&&x<5?-(z+5)/4-.06:z<-5&&x>11?1.42:0;
   const o=new T.Mesh(new T.DodecahedronGeometry(1,0),stone[(rnd()*stone.length)|0]);
   o.position.set(x,-1.85+rnd()*.45+crest*.55,z);
   o.scale.set(.48+rnd()*.67,1.05+rnd()*.42,.66+rnd()*.54);o.rotation.y=rnd()*2;attach(o);stockRocks.push(o);
   if(j%3<1.55)box(x,-.43+crest,z,side==='w'?.48:1.66,.21,side==='w'?1.52:.46,stone[(rnd()*stone.length)|0]);
  }
 }
 // Ragged stone strata close off the ravine rather than surrounding the player with a flat plane.
 for(let i=0;i<32;i++){
  const x=-43+i*2.8,z=-22-rnd()*10,h=3+rnd()*8;
  const o=new T.Mesh(new T.DodecahedronGeometry(1,0),stone[i%5]);
  o.position.set(x,h*.14-.7,z);o.scale.set(2+rnd()*3,h*.75,1.7+rnd()*3);o.rotation.set(rnd()*.2,rnd()*3,rnd()*.25);attach(o,gaugeLandscapeEnabled()?horizonFallback:group);horizonRocks.push(o);
 }
 for(let i=0;i<36;i++){
  const x=-32+rnd()*65,z=17+rnd()*15;
  const o=new T.Mesh(new T.DodecahedronGeometry(1,0),stone[i%5]);o.position.set(x,-2+rnd(),z);
  o.scale.set(1+rnd()*2,1+rnd()*2,1+rnd()*2);o.rotation.y=rnd()*5;attach(o,gaugeLandscapeEnabled()?horizonFallback:group);horizonRocks.push(o);
 }
 // Chipped windbreak screens with ochre inlays. Keep all props out of the walking line.
 let start=begin();
 for(let i=0;i<7;i++)box(-17.55+i*.82,.62,-1.87,.78,1.2+(i%3)*.22,.38,stone[(i+1)%5]);
 stock.windbreak=capture(start);
 function post(x,y,z){
  box(x,y+.56,z,.15,1.12,.15,wood);box(x,y+1.04,z,.24,.19,.23,iron);
  box(x,y+1.12,z,.125,.15,.13,lamp);
 }
 const lampSpots=[[-19,0,5],[-13.2,0,3.6],[-7,0,3.55],...(SILT?[]:[[2.96,1.5,-8.29],[.2,1.5,-12]]),[8,1.5,-15.6],[15.9,1.5,-12.25],[16,0,7.4],[-11.7,0,8.95]];
 start=begin();for(const p of lampSpots)post(...p);stock.lamps=capture(start);
 // Pipes never cross the platform at foot height.
 start=begin();
 segment([-8.8,-.55,-3.5],[-2.15,-.55,-3.5],.26,copper);
 segment([-2.15,-.55,-3.5],[-2.15,1.9,-12],.23,iron);
 segment([-2.15,1.9,-12],[-2.15,1.9,-16.45],.24,copper);
 segment([-2.15,1.9,-16.45],[18,1.9,-16.45],.24,copper);
 for(let i=0;i<10;i++)box(-1.3+i*1.9,1.69,-16.44,.24,.41,.59,iron);
 stock.pipe=capture(start);
 // Relief tower and sprung brass wheel.
 start=begin(relief);
 box(-4,.48,-2.55,1.72,.96,.69,stone[1],relief);
 segment([-4,.45,-2.6],[-4,1.5,-2.6],.18,copper,relief);
 stock.relief=capture(start,relief);
 const wheel=new T.Group();wheel.position.set(-4,1.29,-2.10);relief.add(wheel);
 ring(0,0,0,.405,brass,wheel);
 for(let i=0;i<4;i++){const o=box(0,0,.01,.055,.77,.049,copper,wheel);o.rotation.z=i*Math.PI/4;}
 const wire=(x,y,z,scale,parent=group)=>{
  const d=new T.Group();d.position.set(x,y,z);d.scale.setScalar(scale);parent.add(d);
  const face=cylinder(0,0,0,.56,.14,iron,d,32);face.rotation.x=Math.PI/2;
  const disc=cylinder(0,0,.079,.49,.035,paint,d,32);disc.rotation.x=Math.PI/2;
  ring(0,0,.11,.53,brass,d);
  for(let j=0;j<11;j++){
   const a=(j-5)*.24,o=box(-Math.sin(a)*.397,Math.cos(a)*.397,.109,j%5===0?.028:.017,.092,.013,j>7?marking:iron,d);o.rotation.z=a;
  }
  const pointer=new T.Group();d.add(pointer);box(0,.14,.137,.047,.58,.019,marking,pointer);
  const pin=cylinder(0,0,.16,.053,.034,brass,d);pin.rotation.x=Math.PI/2;
  return pointer;
 };
 const low=wire(-4,2.01,-2.56,.63,relief);
 start=begin();box(5,2.31,-15.94,1.7,1.62,.48,stone[1]);stock.high=capture(start);
 const high=wire(5,3.57,-15.62,1.38);
 start=begin();box(10,2.47,-16,1.75,1.36,.24,wood);
 for(let i=0;i<5;i++)box(10+(i%2)*.14,2.86-i*.18,-15.86,1.22-i*.075,.014,.011,paint);
 stock.board=capture(start);
 // Iron return gate pivots away from the ramp after the player releases it.
 const gate=new T.Group();gate.position.set(12.12,1.54,-10.86);group.add(gate);
 box(2.36,.7,0,4.75,.095,.16,wood,gate);
 box(2.36,1.14,0,4.75,.095,.16,iron,gate);
 for(let i=0;i<7;i++)box(.18+i*.72,.71,0,.105,1.36,.15,iron,gate);
 stock.gate=gate.children.slice();
 const shoreGate=new T.Group();shoreGate.position.set(-12,.0,6.19);group.add(shoreGate);
 box(0,.79,1.83,.12,.12,3.63,wood,shoreGate);
 for(let i=0;i<6;i++)box(0,.62,.11+i*.67,.105,1.18,.13,iron,shoreGate);
 stock.shoreGate=shoreGate.children.slice();start=begin();
 const rails=[[12.12,-10.8],[16.85,-10.8]];
 for(const [x,z] of rails){
  for(const [zz,end] of [[z,-8],[-8,4],[4,6]])segment([x,(-zz>=8?1.5:Math.max(0,(4-zz)/8))+.47,zz],[x,(-end>=8?1.5:Math.max(0,(4-end)/8))+.47,end],.05,iron);
 }
 for(const z of [-10.8,-7,-2,3,6])for(const x of [12.12,16.85])box(x,Math.max(0,Math.min(1.5,(4-z)/8))+.29,z,.12,.65,.12,iron);
 stock.rails=capture(start);
 if(!SILT&&organicFieldEnabled()){
  const edges=dressTerraceEdges(group,GAUGE_SURFACES,stone[2])||[];
  const toSlots=rocks=>rocks.map(o=>({x:o.position.x,z:o.position.z,y:o.position.y-o.scale.y*.82,s:Math.max(o.scale.x,o.scale.z)*1.8,w:o.scale.x*1.75,d:o.scale.z*1.75,height:o.scale.y*1.72,r:o.rotation.y}));
  const scrub=edges.map((p,i)=>({...p,s:p.s*.78,k:i%4===0?'leaves':'sedge'}));
  if(gaugeLandscapeEnabled()){
   populateOrganicField(group,'gauge',toSlots(stockRocks),scrub,stockRocks);
   populateOrganicField(horizonFallback,'gauge',toSlots(horizonRocks),[],horizonRocks);
  }else populateOrganicField(group,'gauge',toSlots([...stockRocks,...horizonRocks]),scrub,[...stockRocks,...horizonRocks]);
 }
 dressGaugeMechanisms(group,low,high,wheel);
 dressFieldMaterials(group,[['gauge-dry-clay',stone,0xad9981],['gauge-swept-path',dust,0xffffff]]);
 const fieldAir=mountFieldAtmosphere(group,'gauge');
 const landscape=mountGaugeLandscape(group,SILT?GAUGE_SURFACES.filter(s=>s.kind!=="ascent"&&s.kind!=="span"):GAUGE_SURFACES,horizonFallback);
 const routeArt=SILT?null:mountGaugeRouteArt(group,GAUGE_SURFACES,routeStrips);
 const fixtures=mountGaugeFixtures(group,{relief,gate,shoreGate},stock,lampSpots);
 const worksiteStory=mountFieldWorksiteStory(group,"gauge",fixtures);
 const recordBench=mountGaugeRecordWorkbench(group,fixtures,worksiteStory);
 const foundry=foundryFeedback(group,wheel);
 const mill=SILT?mountMill(group,fixtures,stock):null;
 const pressureArt=mountGaugePressureArt(group);
 const steam=SILT?mountReliefSteam(group):null;
 return {group,mill,landscape,fixtures,routeArt,worksiteStory,recordBench,pressureArt,steam,dispose(){mill?.dispose();foundry.dispose();recordBench?.dispose();pressureArt?.dispose();steam?.dispose();},update(time,state,slow=false,reliefAge=Infinity){
  fieldAir?.update(time);mill?.update(time,state.wheel,reliefAge,slow);
  const m=gaugeMotion(time,state,reliefAge);relief.position.y=slow?0:m.shake;pressureArt?.update(time,state,reliefAge,m,slow);steam?.update(time,!!state.wheel,reliefAge,slow);
  // On the numbered relief face positive rotation moves toward zero.
  low.rotation.z=group.userData.foundry&&state.wheel?-m.lower:m.lower;high.rotation.z=m.upper;
  foundry.update(time,state.wheel,slow,reliefAge);gate.rotation.y=state.latch?-Math.PI*.5:0;shoreGate.rotation.y=state.latch?Math.PI*.5:0;
 }};
}
