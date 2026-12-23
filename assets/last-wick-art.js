// The Blender-built refuge. Same contract as last-wick-scene.js, which stays as the fallback.
import * as T from 'three';
import {WICK_RISE} from './last-wick.js';

const URL_KIT='assets/models/last-wick-kit.glb?v=1';
let pending=null;
// Resolves to the kit, or null when anything goes wrong. Travel never fails because of art.
export function loadWickKit(loader,wait=25000){
 if(!loader)return Promise.resolve(null);
 pending??=(async()=>{
  const {MeshoptDecoder}=await import('three/addons/libs/meshopt_decoder.module.js');
  await MeshoptDecoder.ready;loader.setMeshoptDecoder(MeshoptDecoder);
  return prepare((await loader.loadAsync(URL_KIT)).scene);
 })().catch(error=>{console.warn('Last Wick art unavailable, using the stock refuge.',error);pending=null;return null;});
 return Promise.race([pending,new Promise(r=>setTimeout(()=>r(null),wait))]);
}
const MOVING=['vent_glow','slat_0','slat_1','slat_2','slat_3','vent_wheel','tray','cap_0','cap_1','cap_2','cap_3','cap_4','cap_5','throat_0','throat_1','throat_2','throat_3','tally_stubs','tally_cover','shutter_0','shutter_1','ember_bed','flue_outer','flue_mid','flue_core','wick_outer','wick_core','smoke_0','smoke_1','smoke_2','Hut_roof'];
function prepare(root){
 root.updateMatrixWorld(true);
 const parts={},still=[];
 root.traverse(o=>{
  if(!o.isMesh)return;
  o.userData.modelAsset='lastWick';o.receiveShadow=true;
  const m=o.material;m.vertexColors=true;
  if(m.name==='M_glow')o.material=new T.MeshBasicMaterial({name:'wick-glow',vertexColors:true,side:T.DoubleSide});
  else if(m.name==='M_embers')o.material=new T.MeshBasicMaterial({name:'wick-embers',map:m.emissiveMap||m.map});
  else{m.side=T.FrontSide;m.envMapIntensity=.55;if(m.normalMap)m.normalScale.set(.85,.85);for(const t of [m.map,m.normalMap])if(t)t.anisotropy=4;}
 });
 // Compression moves each mesh's origin, so moving parts are re-hung on the pivot saved by Blender.
 for(const o of [...root.children]){
  const name=o.name;
  if(!MOVING.includes(name)){still.push(o);continue;}
  const [x,y,z]=o.userData.pivot||[0,0,0],hang=new T.Group();hang.name=name;hang.position.set(x,y,z);
  o.position.sub(hang.position);hang.add(o);parts[name]=hang;
 }
 if(MOVING.some(n=>!parts[n]))throw new Error('Kit is missing '+MOVING.filter(n=>!parts[n]).join());
 return {parts,still};
}

const clamp=n=>Math.max(0,Math.min(1,n)),ease=n=>{n=clamp(n);return n*n*(3-2*n);};
const FLUES=[-5,-3.5,-2,3,4.5,6],Y=WICK_RISE;
export function buildLastWickArt(kit){
 const group=new T.Group();group.name='Last Wick Refuge | Emberpood';
 const own=[];                                     // materials cloned for this visit
 const put=(src,parent=group)=>{const o=src.clone(true);parent.add(o);return o;};
 const node=(x,y,z,parent=group)=>{const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o;};
 const tint=o=>{let m;o.traverse(q=>{if(q.isMesh){m=q.material=q.material.clone();own.push(m);}});return m;};
 kit.still.forEach(o=>put(o));
 const p=Object.fromEntries(['vent_glow','slat_0','slat_1','slat_2','slat_3','vent_wheel','tray','throat_0','throat_1','throat_2','throat_3','tally_stubs','tally_cover','shutter_0','shutter_1','ember_bed','Hut_roof'].map(n=>[n,put(kit.parts[n])]));
 const slats=[0,1,2,3].map(i=>p['slat_'+i]),throat=[0,1,2,3].map(i=>p['throat_'+i]),shutters=[p.shutter_0,p.shutter_1];
 const ventMat=tint(p.vent_glow),bedMat=tint(p.ember_bed),throatMats=throat.map(tint),roofMat=tint(p.Hut_roof);
 let roof=1;
 const trayHome=p.tray.position.clone(),coverHome=p.tally_cover.position.clone();
 const caps=[0,1,2,3,4,5].map(i=>{const src=kit.parts['cap_'+i],c=put(src,p.tray);c.position.copy(src.position).sub(trayHome);return c;});

 // Fire is folded paper: three sheets for a flue, two for a wick.
 const sheets=(names,parent)=>names.map(n=>{const o=put(kit.parts[n],parent);o.position.set(0,0,0);return o;});
 const flues=FLUES.map(x=>{const g=node(x,.72,-3.05);g.userData.sheets=sheets(['flue_outer','flue_mid','flue_core'],g);g.visible=false;return g;});
 const wick=(x,y,z,s=1,parent=group)=>{const g=node(x,y,z,parent),lay=node(0,0,0,g);lay.rotation.x=-Math.PI/2;g.userData.sheets=sheets(['wick_outer','wick_core'],lay);g.scale.setScalar(s);return g;};
 const draught=[[-17.5,1.53,-3.95,1.3],[-16.1,1.53,-3.95,1.3],[-14.7,1.53,-3.95,1.3],[-13.3,1.53,-3.95,1.3],[-6.45,1.93,-2.62,1.15],[.5,2.8,-2.3,1.15],[8.1,2.33,-2.62,1.15]].map(a=>wick(...a));
 const hearth=node(15.5,Y+.24,-8.12);[[-.36,1.15],[-.08,1.85],[.22,1.5],[.45,1]].forEach(([x,s],i)=>wick(x,0,(i%2)*.1,s,hearth));
 const still=[[-20.4,.86,5,.85],[-11.55,.86,5.3,.85]].map(a=>wick(...a));
 const last=wick(18.55,Y+1.72,2.65,1.9);
 const road=[[14.6,9.25],[8.6,12.75],[2.6,9.25],[-3.4,12.75],[-9.4,9.25]].map(([x,z])=>wick(x,1.35,z,1.12));
 const smoke=[[-15.4,9.6,-11.4,1.05],[-5.5,13.3,-12.6,1.3],[5.6,10.6,-11.6,1.1],[15.5,Y+5.1,-8.72,.4]].map(([x,y,z,s],i)=>{const o=put(kit.parts['smoke_'+i%3]);o.position.set(x,y,z);o.scale.setScalar(s);return o;});
 const tar=new T.MeshStandardMaterial({color:0x2a201b,roughness:.8});own.push(tar);
 const line=(x,y,z,w,d)=>{const o=new T.Mesh(new T.CylinderGeometry(.022,.022,1,6),tar);o.position.set(x,y,z);o.rotation.set(d?Math.PI/2:0,0,w?Math.PI/2:0);o.scale.y=w||d;group.add(o);return o;};
 const cord=[line(18.55,Y+1.42,3.5,0,1.75),line(16.85,Y+1.42,4.42,3.5,0)];

 // Loose embers. They rise with the bed and are thrown when the flues open.
 const N=150,pos=new Float32Array(N*3),col=new Float32Array(N*3),seed=Array.from({length:N},(_,i)=>{const r=k=>{const h=Math.sin(i*127.1+k*311.7)*43758.5;return h-Math.floor(h);};return [r(1),r(2),r(3),r(4)];});
 const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(pos,3));pg.setAttribute('color',new T.BufferAttribute(col,3));
 const pm=new T.PointsMaterial({size:.065,vertexColors:true,transparent:true,opacity:.95,depthWrite:false,blending:T.AdditiveBlending});own.push(pm);
 const sparks=new T.Points(pg,pm);sparks.frustumCulled=false;group.add(sparks);
 const drift=(time,heat)=>{
  for(let i=0;i<N;i++){
   const [a,b,c,d]=seed[i],k=i*3;let fade;
   if(i<88){const t=(time*(.05+.05*c)+d)%1;pos[k]=-28+a*56+Math.sin(time*.6+i)*.7;pos[k+1]=-3.3+t*(5+4*c);pos[k+2]=-9+b*30+Math.cos(time*.5+i*2)*.6;fade=Math.sin(t*Math.PI)*.8;}
   else{const f=FLUES[i%6],t=(time*(.75+.5*c)+d)%1;pos[k]=f+(a-.5)*(.4+t*2.1);pos[k+1]=.5+b*.9+t*t*1.5+Math.sin(time*6+i)*.06;pos[k+2]=-2.7+t*7.2;fade=heat*(1-t)*1.5;}
   col[k]=fade;col[k+1]=fade*(.34+.3*c);col[k+2]=fade*.07;
  }
  pg.attributes.position.needsUpdate=pg.attributes.color.needsUpdate=true;
 };
 const light=(c,i,d,x,y,z)=>{const l=new T.PointLight(c,i,d,1.7);l.position.set(x,y,z);group.add(l);return l;};
 const glow=light(0xff7a2c,0,22,.5,2.4,.6),home=light(0xffb468,30,17,15.2,Y+2.0,-5.9),lampLight=light(0xffc46e,0,13,17.6,Y+2.5,2.4);
 light(0xffae58,20,15,-14.8,2.7,-2.2);

 return {group,dispose(){own.forEach(m=>m.dispose());pg.dispose();cord.forEach(c=>c.geometry.dispose());},update(time,state,view,{carry=false,player=null,trayAge=Infinity,lampAge=Infinity,reduced=false}={}){
  const wob=(i,k=1)=>reduced?0:(Math.sin(time*(5.2+i%3)+i*2.1)*.65+Math.sin(time*(9.1+i%2)+i*1.3)*.35)*.1*k,lean=view.lean,heat=view.heat;
  const breath=Math.max(heat,lean<0?-lean*.75:0);
  flues.forEach((g,i)=>{
   g.visible=heat>.02;if(!g.visible)return;
   g.userData.sheets.forEach((s,k)=>{s.scale.set(.72+heat*.42+wob(i+k,.7),.72+heat*.42+wob(i+k+2,.7),Math.max(.05,heat)*(1.02+wob(i*2+k,.8)));s.rotation.z=i*.9+k*.5+(reduced?0:Math.sin(time*(2.4+k)+i*1.7)*.22);});
  });
  const flicker=(g,i)=>g.userData.sheets?.forEach((s,k)=>{s.rotation.z=reduced?0:Math.sin(time*(3+k*2)+i*1.9)*.4;s.scale.z=1+wob(i+k*3,1.2);});
  draught.forEach((g,i)=>{const pull=Math.max(0,-lean);g.rotation.set(lean*1.12+wob(i,.5),0,wob(i+1));g.scale.y=g.scale.x*(1-Math.max(0,lean)*.25+pull*.4);flicker(g,i);});
  hearth.children.forEach((g,i)=>{g.rotation.z=wob(i,.7);flicker(g,i+4);});still.forEach((g,i)=>flicker(g,i+7));road.forEach((g,i)=>flicker(g,i+9));flicker(last,3);
  throat.forEach((o,k)=>{throatMats[k].color.setScalar(.34+breath*.85);if(k){o.scale.setScalar(.78+breath*.24+wob(k,.3));o.rotation.z=reduced?0:Math.sin(time*(.5+k*.2)+k)*.14;}});
  bedMat.color.setScalar(.62+.42*breath+(reduced?0:.07*Math.sin(time*.8)));
  glow.intensity=heat*80;home.intensity=30+wob(1,18);
  slats.forEach(s=>{s.rotation.x=state.vent?0:1.12;});p.vent_wheel.rotation.z=state.vent?2.2:0;ventMat.color.setScalar(state.vent?.035:1);
  if(state.tray){p.tray.position.set(12.12,Y+1.28,-8.36);p.tray.rotation.set(0,0,0);}
  else if(carry&&player){const a=player.rotation.y;p.tray.position.set(player.position.x+Math.sin(a)*.62,player.position.y+1.02,player.position.z+Math.cos(a)*.62);p.tray.rotation.set(0,a,0);}
  else{p.tray.position.copy(trayHome);p.tray.rotation.set(0,0,0);}
  caps.forEach((c,i)=>c.scale.setScalar(state.tray?Math.max(.001,ease((trayAge-.5-[2,0,3,1,5,4][i]*.55)/1.3)*1.15):.001));
  // Step under the eaves and the roof thins out, so the shelf, hearth and tally are never hidden.
  const under=player&&player.position.x>9.6&&player.position.z<-3.4,want=under?.1:1,dt=Math.min(.1,Math.max(0,time-(roofMat.userData.at??time)));roofMat.userData.at=time;
  roof=reduced?want:roof+(want-roof)*(1-Math.exp(-dt*7));if(Math.abs(want-roof)<.01)roof=want;
  const thin=roof<1;if(roofMat.transparent!==thin){roofMat.transparent=thin;roofMat.depthWrite=!thin;roofMat.needsUpdate=true;}roofMat.opacity=roof;
  // The rag slips off the tally once the last tray is safe.
  const slip=state.tray?ease((trayAge-1.2)/.8):0;p.tally_cover.position.copy(coverHome);p.tally_cover.position.y-=slip*1.45;p.tally_cover.position.x-=slip*.22;p.tally_cover.scale.y=1-slip*.86;p.tally_cover.rotation.z=slip*.18;
  last.visible=state.lamp;last.rotation.z=wob(2,.6);lampLight.intensity=state.lamp?32*ease(lampAge/.7):0;
  cord.forEach((c,i)=>{const k=state.lamp?clamp(1-(lampAge-.25-i*.45)/.5):1;c.visible=k>.01;c.scale.y=(i?3.5:1.75)*Math.max(.01,k);if(i)c.position.x=16.85-1.75*(1-k);else c.position.z=3.5+.87*(1-k);});
  shutters.forEach((g,i)=>{const k=state.lamp?ease((lampAge-1.1-i*.5)/.6):0;g.position.y=(i?0:Y)-k*1.75;g.visible=k<.99;});
  road.forEach((g,i)=>{g.visible=state.lamp&&lampAge>1.6+i*.42;g.rotation.z=wob(i,.8);});
  smoke[3].visible=roof>.6;smoke.forEach((o,i)=>{o.rotation.y=reduced?i:time*(.16+i*.03)+i*1.4;});
  sparks.visible=!reduced;if(!reduced)drift(time,heat);
 }};
}
