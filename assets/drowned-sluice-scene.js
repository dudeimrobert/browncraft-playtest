import {sluiceDamEnabled,liftEase} from './sluice-power-v4.js';
import {mountSluiceGateV3} from './sluice-gate-v3.js';
import {generatedSluiceSignMaterial,mountGeneratedKeeperLabel} from './sluice-generated-signs.js';
import {mountSluiceDamV4} from './sluice-dam-v4.js';
import {mountSluiceControlsV3} from './sluice-controls-v3.js';
import {mountSluiceDriveV4} from './sluice-drive-v4.js';
import {mountSluiceHydraulicsV3} from './sluice-hydraulics-v3.js';
import {mountSluiceDepthV3} from './sluice-depth-v3.js';
import {mountSluiceRunoffDroplets} from './sluice-runoff-droplets.js';
import {mountSluiceCurrentFeedback} from './sluice-current-feedback.js';
import {mountSluiceSiltTide} from './sluice-silt-tide.js';
import {mountFieldWorksiteStory} from './field-worksite-story.js';
import {mountSluiceHorizonBanks} from './field-horizon-art.js';
import {sampleSluiceBackswamp,mountSluiceBackswamp,backswampEnabled} from './sluice-backswamp-art.js';
import {fieldPathEnabled,mountSluicePaths,groundSluiceWaterline} from './sluice-route-art.js';
import {sluiceFixturesEnabled,mountSluiceFixtures} from './sluice-service-art.js';
import {sluiceShoreEnabled,mountSluiceShore} from './sluice-shore-art.js';
import {mountSluiceMechanisms} from './sluice-mechanism-art.js';
import {mountFieldAtmosphere} from './field-site-atmosphere.js';
import {mountSluiceLightV3} from './sluice-light-v3.js';
import {mountSluiceWater} from './sluice-reflective-water.js';
import {organicFieldEnabled,organicIsland,sluiceDressing,organicPath,populateOrganicField} from './field-organic-land.js';
import {dressSluiceWillows} from './sluice-paper-willows.js';
import {mountSluiceMaterialsV3} from './sluice-materials-v3.js';
import {dressFieldMaterials} from './field-site-materials.js';
import {mountKeeperInterior} from './sluice-keeper-interior.js';
import {dressKeeperShell} from './sluice-keeper-shell.js';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const V=(...v)=>new T.Vector3(...v),up=V(0,1,0),tau=Math.PI*2;
const rgb=c=>[(c>>16)&255,(c>>8)&255,c&255];
const rand=(n=0x52a1ce)=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
function group(parent,name,x=0,y=0,z=0){const g=new T.Group();g.name=name;g.position.set(x,y,z);parent.add(g);return g;}
function mesh(p,geo,m,x=0,y=0,z=0){const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.receiveShadow=true;p.add(o);return o;}
const B=(p,m,w,h,d,x=0,y=0,z=0)=>mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z);
const C=(p,m,t,b,h,x=0,y=0,z=0,n=6)=>mesh(p,new T.CylinderGeometry(t,b,h,n),m,x,y,z);
function ico(p,m,w,h,d,x,y,z){const q=mesh(p,new T.IcosahedronGeometry(1,0),m,x,y,z);q.scale.set(w,h,d);return q;}
function beam(p,m,a,b,r=.065,s=r,n=5){const av=V(...a),bv=V(...b),q=C(p,m,s,r,av.distanceTo(bv),0,0,0,n);q.position.copy(av).lerp(bv,.5);q.quaternion.setFromUnitVectors(up,bv.sub(av).normalize());return q;}
const mat=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.93,...extra});
function texture(color,type){const w=128,h=64,b=new Uint8Array(w*h*4),r=rand(color^0x28192),base=rgb(color);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const coast=Math.sin(x*.096+y*.109)+.64*Math.cos(y*.47-x*.34),knot=Math.exp(-((x-61)**2/180+(y-20)**2/16));
  let f=type==='wood'? .94+.098*Math.sin(y*.95+.8*Math.cos(x*.08)+2*knot)+.05*Math.cos(y*2.05+.07*x)-.21*knot+r()*.19 : type==='metal'? .76+.14*coast+r()*.29 : .92+.10*coast+r()*.13;
  if(type==='wood'&&(x<4||x>w-6))f*=.82;
  if(type==='wood'&&((y+(x>>3))%13===0)&&x>34&&x<52)f*=.76;
  const i=(x+y*w)*4;for(let k=0;k<3;k++)b[i+k]=Math.max(0,Math.min(255,Math.round(base[k]*f)));b[i+3]=255;
 }
 const t=new T.DataTexture(b,w,h);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.anisotropy=2;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;return t;
}
function batch(st){st.updateMatrixWorld(true);const inv=st.matrixWorld.clone().invert(),map=new Map();st.traverse(o=>{if(!o.isMesh)return;const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(inv.clone().multiply(o.matrixWorld));const arr=map.get(o.material)||[];arr.push(g);map.set(o.material,arr);o.geometry.dispose();});st.clear();for(const [m,a] of map){const g=mergeGeometries(a);a.forEach(x=>x.dispose());if(!g)throw Error('Sluice incompatible mesh');mesh(st,g,m);}}
function planks(p,m,r,x0,x1,z0,z1,record=null){const n=Math.ceil((z1-z0)/.33),h=(z1-z0)/n;
 for(let j=0;j<n;j++){let x=x0;while(x<x1-.001){const nx=Math.min(x1,x+1.25+2.55*r());const z=z0+(j+.5)*h;
 const timber=r()<.23?m.worn:r()<.25?m.dark:m.wood,w=Math.max(.015,nx-x-.014),d=h-.012,cx=(x+nx)/2;B(record?.stock??p,timber,w,.12,d,cx,-.06,z);if(record)record.slots.push({x:cx,z,w:Math.min(w,nx-x),d,kind:timber===m.worn?1:timber===m.dark?2:0});
 if(nx-x>.59&&j%2===0)for(const f of [-1,1])C(p,m.iron,.027,.027,.01,x+.09,.003,z+f*h*.24,5);x=nx;
 }} }
function rail(p,m,x,z,nx,nz,h=.91){for(const a of [.36,h])beam(p,a===h?m.wood:m.dark,[x,a,z],[nx,a,nz],a===h?.088:.049,a===h?.088:.049,4);const n=Math.ceil(Math.hypot(nx-x,nz-z)/1.83);for(let i=0;i<=n;i++){const q=i/n,u=x+q*(nx-x),v=z+q*(nz-z);B(p,m.dark,.16,h+.14,.16,u,h*.50,v);B(p,m.worn,.202,.062,.202,u,h+.095,v);}}
function lamp(p,m,x,y,z){B(p,m.iron,.26,.075,.24,x,y-.18,z);B(p,m.fire,.16,.25,.16,x,y,z);C(p,m.iron,.064,.19,.135,x,y+.18,z,4).rotation.y=tau/8;for(const j of [-1,1])for(const k of [-1,1])B(p,m.iron,.022,.27,.022,x+j*.097,y,z+k*.094);}
function sign(p,m,title,under,w,h,x,y,z){const g=group(p,title,x,y,z);B(g,m.dark,w,h,.11);B(g,m.wood,w-.075,h-.080,.05,0,0,.063);if(typeof document==='undefined')return;const generated=generatedSluiceSignMaterial(title);if(generated){mesh(g,new T.PlaneGeometry(w-.14,h-.10),generated,0,0,.095);return;}const c=document.createElement('canvas');c.width=512;c.height=128;const ctx=c.getContext('2d');if(!ctx)return;ctx.textAlign='center';ctx.fillStyle='#f4ce8e';ctx.font='bold 50px Georgia,serif';ctx.fillText(title,257,61,466);ctx.fillStyle='#cfad78';ctx.font='bold 24px Georgia,serif';ctx.fillText(under,252,99,452);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;mesh(g,new T.PlaneGeometry(w-.14,h-.10),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}),0,0,.095);}
function wheel(p,m,x,y,z,r,flat=false){const g=group(p,'copper handwheel',x,y,z);g.rotation.x=flat?-Math.PI/2:0;g.rotation.y=flat?0:Math.PI;const q=group(g,'wheel motion');mesh(q,new T.TorusGeometry(r,.057,7,22),m.copper);mesh(q,new T.TorusGeometry(r-.06,.019,6,22),m.jade,0,0,.047);for(let i=0;i<8;i++){const a=i*tau/8,dx=Math.cos(a)*r,dy=Math.sin(a)*r;beam(q,m.copper,[0,0,0],[dx,dy,0],.042,.027);ico(q,m.jade,.06,.06,.047,dx,dy,0);}return q;}
function reed(p,m,r,x,y,z,n=6){for(let j=0;j<n;j++){const ox=x+(r()-.5)*.57,oz=z+(r()-.5)*.53,dx=(r()-.5)*.38,dz=(r()-.5)*.33,h=.31+r()*.66;beam(p,m.reed,[ox,y,oz],[ox+dx,y+h,oz+dz],.025,.008,4);if(j%3===0)beam(p,m.yarrow,[ox+dx*.83,y+h*.76,oz+dz*.83],[ox+dx,y+h,oz+dz],.033,.022,4);}}
function tree(p,m,r,x,z,h){const dx=(r()-.5)*h*.36,dz=(r()-.5)*h*.40;beam(p,m.dark,[x,-.2,z],[x+dx*.4,h*.46,z+dz*.4],h*.093,h*.052,7);beam(p,m.dark,[x+dx*.4,h*.46,z+dz*.4],[x+dx,h*.90,z+dz],h*.058,h*.02,6);for(let i=0;i<5;i++){const a=tau*i/5+r(),u=Math.cos(a),v=Math.sin(a),bx=x+dx+u*h*.31,bz=z+dz+v*h*.31,by=h*(.65+r()*.3);beam(p,m.dark,[x,.62,z],[x+u*h*.32,-.22,z+v*h*.32],h*.043,.02);beam(p,m.dark,[x+dx*.5,h*.53,z+dz*.5],[bx,by,bz],.11,.027);ico(p,i%2?m.moss:m.deep,h*.29,h*.18,h*.22,bx,by,bz).rotation.y=r()*tau;for(let j=0;j<2;j++)beam(p,m.reed,[bx+(r()-.5)*.64,by,bz],[bx+(r()-.5)*.64,by-.43-r()*1.1,bz+.14],.018,.007,4);}}
function strip(p,m,ps,width,y){for(let i=1;i<ps.length;i++){const [x,z]=ps[i-1],[nx,nz]=ps[i];B(p,m,Math.hypot(nx-x,nz-z)+.032,.012,width,(x+nx)/2,y,(z+nz)/2).rotation.y=-Math.atan2(nz-z,nx-x);}}
function bank(p,m,r,x0,x1,z0,z1,stock=null,decor=null){B(p,m.peat,x1-x0,.039,z1-z0,(x0+x1)/2,-.02,(z0+z1)/2);const edges=[[[x0,z0],[x1,z0],[0,-1]],[[x1,z0],[x1,z1],[1,0]],[[x1,z1],[x0,z1],[0,1]],[[x0,z1],[x0,z0],[-1,0]]];
 for(const [[x,z],[nx,nz],[ex,ez]] of edges){const n=Math.ceil(Math.hypot(nx-x,nz-z)/.82);const studs=[];
  for(let i=0;i<=n;i++){const q=i/n,xx=x+(nx-x)*q,zz=z+(nz-z)*q,a=i===0||i===n?.16:(organicFieldEnabled()?.42: .25)+r()*(organicFieldEnabled()?1.17:.82),b=(organicFieldEnabled()?.42:.33)+r()*(organicFieldEnabled()?.49:.31);studs.push([[xx,-.002,zz],[xx+ex*a,-.09-r()*.11,zz+ez*a],[xx+ex*(a+b),-.57,zz+ez*(a+b)]]);}
  for(let i=1;i<=n;i++){const a=studs[i-1],b=studs[i];for(let level=0;level<2;level++){const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute([a[level],b[level],a[level+1],b[level+1]].flat(),3));geo.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,0,1,1,1],2));geo.setIndex([0,1,2,2,1,3]);geo.computeVertexNormals();mesh(stock??p,geo,level===1?(i%4?m.wet:m.stone):(i%4?m.peat:m.moss));}if(r()<.52){const [xx,,zz]=b[1];const rock=ico(decor?.stock??p,i%3?m.stone:m.wet,.23+r()*.21,.07+r()*.19,.14+r()*.22,xx,-.19,zz);rock.rotation.y=r()*tau;if(decor)decor.rocks.push({x:xx,z:zz,s:Math.max(rock.scale.x,rock.scale.z)*1.65,w:rock.scale.x*1.66,d:rock.scale.z*1.66,height:rock.scale.y*1.7,r:rock.rotation.y});if(i%2===0){reed(decor?.stock??p,m,r,xx+ex*.25,-.31,zz+ez*.25,4);if(decor)decor.plants.push({x:xx+ex*.25,z:zz+ez*.25,s:.55+.12*(i%3),k:'reed-'+i%3,r:i*.41});}}}
 }
}

export function buildDrownedSluiceScene(){
 const g=new T.Group();g.name='Drowned Sluice | Weeping Fjarts';const scene=group(g,'Embankments and sluice timber'),r=rand();
 const usePaths=fieldPathEnabled(),stockPaths=group(g,'Stock hard-edged Sluice tracks'),pathTarget=usePaths?stockPaths:scene,deckRects=[[-8,-3,0,5],[-10,-5,5,9],[-3,5,1,4],[-8,5,9,12]];
 const useFixtures=sluiceFixturesEnabled(),stockRails=group(g,'Stock Sluice rails'),stockLamps=group(g,'Stock Sluice post lamps'),stockSigns=group(g,'Stock Sluice signs'),stockPedestal=group(g,'Stock Sluice service stand');
 const wood=c=>mat(0xffffff,{map:texture(c,'wood')}),silt=c=>mat(0xffffff,{map:texture(c,'dirt')}),metal=c=>mat(0xffffff,{map:texture(c,'metal'),metalness:.29,roughness:.76});
 const m={wood:wood(0x7f583d),worn:wood(0xac7850),dark:wood(0x453729),wet:silt(0x354b38),moss:silt(0x526344),peat:silt(0x514331),path:silt(0x85674a),deep:mat(0x354d36),reed:mat(0x697c48),lime:mat(0x9aaa54),yarrow:mat(0x7d5637),stone:silt(0x61746b),iron:metal(0x383f3a),jade:metal(0x528374),copper:metal(0xc2854c),cream:mat(0xc8ad7b),book:mat(0x654336),red:mat(0xa55335),fire:mat(0xffcf75,{emissive:0xffa83b,emissiveIntensity:1.9}),ink:mat(0x393329)};
 const wt=texture(0x446e61,'water');wt.repeat.set(8,10);const water=mesh(g,new T.PlaneGeometry(80,82),mat(0xaccaaf,{map:wt,roughness:.63,emissive:0x2c554d,emissiveIntensity:.35}),0,-.55,3);water.rotation.x=-tau/4;const paperWater=mountSluiceWater(g,water,wt);
 const shoreRectangles=[[-20,-8,-2,13],[5,19,-5,13]],stockBanks=group(g,"Stock segmented peat faces"),stockDeck=group(g,"Stock boardwalk planks"),deckSlots=[],stockShoreDecor=group(g,"Stock shoreline stones and reeds"),shoreDecor={stock:stockShoreDecor,rocks:[],plants:[]};
 for(const rect of shoreRectangles)bank(scene,m,r,...rect,sluiceShoreEnabled()?stockBanks:null,sluiceShoreEnabled()?shoreDecor:null);
 if(organicFieldEnabled()){
  organicIsland(scene,m.moss,-16,-7.99,11.5,4.25,-.012,.51);
  organicIsland(scene,m.moss,14,-9.2,9.65,4.26,-.052,2.9);
 }else{B(scene,m.moss,23,1.21,8,-16,-.61,-7.99);B(scene,m.moss,19,.93,8,14,-.52,-9.2);}
 (organicFieldEnabled()?organicPath:strip)(pathTarget,m.path,[[-15,12.72],[-15,5.52],[-12.3,2.64],[-8.06,2.64]],2.55,.004);
 (organicFieldEnabled()?organicPath:strip)(pathTarget,m.path,[[5.08,2.56],[8.75,2.56],[12,1.41],[12,.19]],2.40,.004);
 (organicFieldEnabled()?organicPath:strip)(pathTarget,m.path,[[12,1.46],[14,4.79],[14,7.8],[10.56,10.53],[5.04,10.53]],1.73,.004);
 (organicFieldEnabled()?organicPath:strip)(pathTarget,m.path,[[-8.02,10.53],[-11.4,10.21],[-14.8,10.19]],1.75,.004);
 for(const [x0,x1,z0,z1] of deckRects)planks(scene,m,r,x0,x1,z0,z1,sluiceShoreEnabled()?{stock:stockDeck,slots:deckSlots}:null);
 for(const [x,z,nx,nz] of [[-8,0,-3,0],[-3,0,-3,1],[-3,4,-3,5],[-5,5,-5,9],[-8.2,8.98,-5,8.98],[-2.87,1.03,4.98,1.03],[-2.87,3.97,4.98,3.97],[-7.98,9.03,4.98,9.03],[-7.98,11.97,4.98,11.97]])rail(useFixtures?stockRails:scene,m,x,z,nx,nz);
 for(const [xs,zs] of [[[-7.72,-4.40],[.17,4.82]],[[-2.35,1.35,4.34],[1.16,3.82]],[[-6.99,-3.62,-.47,2.8],[9.16,11.84]]])for(const x of xs)for(const z of zs){B(scene,m.dark,.26,1.20,.26,x,-.64,z);B(scene,m.jade,.27,.089,.27,x,-.47,z);}
 const gateFrame=group(g,'Stock gate supports');
 for(const z of [.14,4.90]){B(gateFrame,m.wet,1.70,.84,1.18,-2.69,-.45,z);B(gateFrame,m.stone,1.32,.69,1.03,-2.69,.25,z);B(gateFrame,m.dark,.36,3.38,.38,-2.69,1.89,z);B(gateFrame,m.worn,.52,.15,.53,-2.69,3.60,z);B(gateFrame,m.jade,.39,.28,.41,-2.69,1.32,z);for(const x of [-3.02,-2.32])B(gateFrame,m.iron,.08,3.00,.095,x,1.68,z+(z<2?.16:-.16));beam(gateFrame,m.wood,[-2.68,.35,z],[-3.87,2.22,z],.096,.089,4);}
 B(gateFrame,m.dark,.47,.32,5.28,-2.69,3.23,2.54);B(gateFrame,m.worn,.58,.12,5.42,-2.69,3.45,2.54);B(gateFrame,m.iron,.55,.16,.61,-2.69,3.57,2.54);beam(gateFrame,m.copper,[-2.69,2.04,2.54],[-2.69,3.84,2.54],.062,.079,8);
 const shutter=group(g,'Counterweighted moving spillway gate',-2.69,0,2.54);
 for(let i=0;i<10;i++){const z=-1.50+(i+.5)*.30;B(shutter,i%3?m.dark:m.wood,.17,1.81,.287,0,.91,z);for(const y of [.22,1.58])B(shutter,i%3?m.iron:m.copper,.046,.059,.062,-.11,y,z);}
 for(const y of [.21,1.58])B(shutter,m.iron,.23,.13,3.12,0,y,0);beam(shutter,m.wood,[-.103,.23,-1.46],[-.103,1.59,1.46],.069,.070,4);B(shutter,m.copper,.27,.22,.34,0,1.83,0);batch(shutter);
 const winchBase=group(g,'Stock gate winch pedestal'),braceBase=group(g,'Stock brace pedestal'),pipe=group(g,'Stock bypass pipe'),feedBase=group(g,'Stock feed instrument');
 B(winchBase,m.dark,.37,1.30,.55,-3.61,.63,4.04);B(winchBase,m.jade,.57,.41,.56,-3.61,1.29,4.04);const winch=wheel(g,m,-3.61,1.30,3.70,.397);
 const brace=group(g,'seating timber brace',-4.97,.55,1.09);B(brace,m.worn,.155,1.12,.15,0,.23,0);B(brace,m.iron,.213,.13,.22,0,.76,0);B(braceBase,m.dark,.40,1.12,.40,-5.04,.51,1.01);
 beam(pipe,m.jade,[-7.11,-.22,7.80],[-7.11,.91,7.80],.15,.10,8);beam(pipe,m.jade,[-7.11,.14,7.8],[-5.30,.14,7.8],.146,.13,8);beam(pipe,m.jade,[-5.29,-.26,7.8],[11.15,-.26,7.8],.104,.104,8);const sideWheel=wheel(g,m,-7.11,.95,7.8,.30,true);
 B(feedBase,m.iron,.27,1.10,.31,-7.51,.54,.52);B(feedBase,m.copper,.38,.65,.17,-7.51,1.24,.72);B(feedBase,m.cream,.29,.51,.027,-7.51,1.25,.83);for(let i=0;i<6;i++)B(feedBase,i>3?m.red:m.iron,.09,.022,.023,-7.55,1.057+i*.073,.845);const needle=group(g,'Feed pressure float',-7.51,1.112,.880);B(needle,m.red,.026,.285,.021,0,.139,0);
 const lampSpots=[[-8.20,.05],[-5.1,4.88],[4.90,1.12],[6.11,useFixtures?7.68:9.12],[-8.21,11.91]],lampTarget=useFixtures?stockLamps:scene,signTarget=useFixtures?stockSigns:scene;
 for(const [x,z] of lampSpots){B(lampTarget,m.dark,.16,2.22,.16,x,1.08,z);B(lampTarget,m.wood,.43,.095,.14,x+.14,2.12,z);lamp(lampTarget,m,x+.276,1.85,z);}
 sign(signTarget,m,'WATCH THE FEED','HEARTH ROAD  /  WEST BANK',1.47,.42,-9.24,1.10,.84);sign(signTarget,m,'BYPASS','LIVING ROOT',1.29,.416,-6.43,1.14,8.90);
 function bar(name,x){const p=group(g,name,x,0,9.05);B(p,m.dark,.17,.98,.19,0,.49,.05);B(p,m.worn,.16,.13,2.83,0,.74,1.47);B(p,m.dark,.13,.095,2.83,0,.40,1.47);for(let i=0;i<5;i++)B(p,m.wood,.085,.57,.14,0,.58,.34+i*.51);B(p,m.copper,.204,.21,.28,0,.74,2.70);batch(p);return p;}
 const west=bar('Service crossing west locked bar',-8.03),east=bar('Service crossing east locked bar',5.04);const lever=group(g,'Service release lever',6.08,.86,useFixtures?8.59:9.17);B(useFixtures?stockPedestal:scene,m.dark,.24,1.14,.23,6.08,.55,useFixtures?8.50:9.08);B(lever,m.jade,.095,.36,.10,0,.11,0);ico(lever,m.copper,.083,.085,.083,0,.31,0);sign(signTarget,m,'SERVICE WALK','WEST RETURN',1.29,.38,6.88,1.06,useFixtures?8.40:9.19);
 const hut=group(g,'Keeper’s hut | warm distant landmark',12,0,-.65), shell=group(hut,'Original shell'), furniture=group(hut,'Original furnishings');planks(shell,m,r,-2.97,2.97,-4.1,.33);
 for(const x of [-3,3])for(const z of [-4.05,-2.07,-.10]){B(shell,m.dark,.17,2.84,.17,x,1.39,z);B(shell,m.stone,.29,.24,.28,x,.075,z);}
 for(let i=0;i<6;i++){const y=(i+.5)*.445;B(shell,i%3?m.wood:m.worn,6,.428,.126,0,y,-4.08);for(const x of [-3,3]){if(i===2||i===3){B(shell,m.wood,.133,.428,1.24,x,y,-3.48);B(shell,m.wood,.133,.428,1.36,x,y,-.62);}else B(shell,i%3?m.wood:m.dark,.133,.426,4.14,x,y,-2.07);}}
 for(const x of [-3,3]){B(shell,m.fire,.058,.87,1.24,x,1.31,-2.06);for(const y of [.89,1.30,1.71])B(shell,m.dark,.17,.06,1.32,x,y,-2.06);B(shell,m.dark,.17,.91,.057,x,1.31,-2.06);}
 for(let i=0;i<10;i++){const x=-3.24+i*.72;B(shell,i%3?m.dark:m.wood,.71,.15,2.65,x,2.99,-3.10).rotation.x=.267;B(shell,i%3?m.wood:m.worn,.70,.16,.19,x,2.69,-1.76);}
 for(const x of [-3.14,3.14])beam(shell,m.worn,[x,3.39,-4.43],[x,2.63,-1.73],.11,.11,4);
 sign(furniture,m,'KEEPER’S HUT','WEEPING FJARTS  /  FEED RECORDS',2.61,.48,0,2.63,-1.63);
 for(const x of [-2.41,2.41]){lamp(shell,m,x,1.96,-.14);beam(shell,m.worn,[x,2.22,-.55],[x,2.22,-.07],.057);}
 B(shell,m.dark,2.02,1.32,.156,.02,1.82,-3.94);B(shell,m.fire,1.82,1.14,.048,.02,1.82,-3.84);for(const x of [-.60,-.02,.61])B(shell,m.wood,.056,1.22,.075,x,1.82,-3.76);B(shell,m.dark,1.93,.069,.086,.01,1.82,-3.75);B(shell,m.worn,2.20,.10,.24,.01,1.22,-3.79);
 const desk=group(furniture,'Waterkeeper’s evidence desk',0,0,-.48);B(desk,m.worn,2.32,.14,.68,0,.84,0);B(desk,m.wood,2.17,.14,.53,0,.72,0);for(const x of [-1,1])for(const z of [-.235,.235])B(desk,m.dark,.109,.76,.106,x,.37,z);B(desk,m.book,.861,.062,.515,-.21,.949,-.01);for(const j of [-1,1]){B(desk,m.cream,.367,.026,.457,-.21+j*.197,.998,-.014).rotation.z=j*.050;for(let i=0;i<5;i++)B(desk,i===3?m.red:m.ink,.215-i%2*.053,.004,.012,-.21+j*.197,1.023,-.15+i*.065);}C(desk,m.iron,.083,.098,.12,.64,.972,-.11,8);beam(desk,m.cream,[.64,1.015,-.115],[.78,1.21,-.14],.016,.008,4);
 B(furniture,m.worn,4.18,.104,.42,0,1.10,-3.4);for(let i=0;i<13;i++)B(furniture,[m.book,m.red,m.cream,m.wet][i%4],.14+r()*.09,.17+r()*.17,.24,-1.73+i*.28,1.26,-3.37).rotation.z=(r()-.5)*.14;
 const porch=new T.PointLight(0xffa24d,23,7.9,2);porch.position.set(12,2.28,-.55);g.add(porch);const windowPool=new T.PointLight(0xffb565,12,5.8,2);windowPool.position.set(12,1.94,-3.33);g.add(windowPool);
 const legacyTrees=group(g,'Original Sluice trees'),treeSlots=[];
 const plantTree=(x,z,h)=>{treeSlots.push([x,z,h]);tree(legacyTrees,m,r,x,z,h);};
 const creek=[[11.18,7.81],[12.27,7.60],[13.26,7.15],[14.13,6.99],[14.65,6.82]],runoff=group(g,'Bypass runoff flows to living roots');strip(scene,m.wet,creek,.55,.013);strip(runoff,mat(0x346e60,{emissive:0x34816a,emissiveIntensity:.30,roughness:.52}),creek,.365,.029);
 const rootBase=group(g,'Stock living root'),runoffBorder=group(g,'Modeled runoff bed');const leaves=group(g,'Living root shoots',14.62,.06,6.81);for(let i=0;i<9;i++){const a=i*tau/9,dx=Math.cos(a),dz=Math.sin(a),b=.40+r()*.32;beam(rootBase,m.dark,[14.62,.35,6.81],[14.62+dx*b,.024,6.81+dz*b],.097,.025);beam(leaves,m.reed,[dx*.23,0,dz*.22],[dx*b,.17+(.62-b),dz*b],.031,.008,4);ico(leaves,m.lime,.089,.041,.068,dx*b,.17+(.62-b),dz*b).rotation.y=a;}
 for(const [x,z,h] of [[-20.8,10.6,5.1],[-23,4.7,6.6],[-19.4,-3.1,5.7],[-14.4,-4.8,6.7],[-9.7,-5.3,5.1],[-8.3,-8.4,6.3],[5.7,-7.3,6],[9.6,-8.4,5.8],[15.1,-7.7,6.4],[18.8,-6.7,5.8],[21,-2.2,5.8],[21.5,4.8,6.8],[20.8,10.4,5.3]])plantTree(x,z,h);
 for(let i=0;i<22;i++){const a=i*tau/22;plantTree(Math.cos(a)*(28+r()*5),3+Math.sin(a)*(22+r()*6),3+r()*3.5);}
 const horizonBanks=mountSluiceHorizonBanks(scene,m.moss,treeSlots);
 const backswampSlots=horizonBanks&&organicFieldEnabled()&&backswampEnabled()?sampleSluiceBackswamp(horizonBanks,scene.userData.sluiceHorizonBanks.slots,treeSlots):[];
 for(let i=0;i<32;i++){const x=i%2?-8.1+r()*.40:4.8-r()*.36,z=-9+r()*28;if(z>0&&z<5.1||z>8.7&&z<12.4)continue;const p=sluiceShoreEnabled()?stockShoreDecor:scene;reed(p,m,r,x,-.42,z);const rock=ico(p,m.stone,.21+r()*.37,.15+r()*.22,.19+r()*.32,x,-.41,z);rock.rotation.y=r()*tau;if(sluiceShoreEnabled()){shoreDecor.rocks.push({x,z,s:Math.max(rock.scale.x,rock.scale.z)*1.65,w:rock.scale.x*1.66,d:rock.scale.z*1.66,height:rock.scale.y*1.7,r:rock.rotation.y});shoreDecor.plants.push({x,z,s:.66+i%4*.05,k:'reed-'+i%3,r:i*.39});}}
 for(const [x,z] of [[-19.4,3.7],[-19.5,.2],[-12.8,-1.5],[-9.3,12.74],[17.9,9.4],[17.75,7.1],[18.3,11.1],[6.13,12.65],[7.0,-4.62]])for(let i=0;i<4;i++)reed(scene,m,r,x+(r()-.5)*1.15,-.002,z+(r()-.5)*.59,5);
 const foam=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:0xd0debb,transparent:true,opacity:.44,depthWrite:false}),39);foam.name='Main-channel surface marks';foam.frustumCulled=false;foam.instanceMatrix.setUsage(T.DynamicDrawUsage);g.add(foam);
 const glint=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:0xc1ecbc,transparent:true,opacity:.87,depthWrite:false}),12);glint.name='Moving bypass reflection';glint.frustumCulled=false;glint.instanceMatrix.setUsage(T.DynamicDrawUsage);g.add(glint);
 const trace=Array.from({length:foam.count},()=>[r(),-7.72+r()*12.0,.014+r()*.061,.24+r()*.64,(r()-.5)*.12]);const lens=new T.Object3D();let previous=0,phase=0,branchPhase=0;const lerp=(a,b,t)=>a+(b-a)*t;
 batch(scene);for(const p of [gateFrame,winchBase,braceBase,pipe,feedBase,rootBase,stockBanks,stockDeck,stockShoreDecor,stockRails,stockLamps,stockSigns,stockPedestal,stockPaths]){batch(p);scene.add(p);}batch(shell);batch(furniture);batch(legacyTrees);batch(leaves);batch(runoff);
 const keeper=mountKeeperInterior(hut,furniture,dressKeeperShell(hut,shell));const generatedKeeperLabel=mountGeneratedKeeperLabel(g,hut,keeper);
 dressSluiceWillows(g,legacyTrees,treeSlots);
 sluiceDressing(g);
 if(backswampSlots.length){
  const accents=group(g,'Distant paper reed and fern pockets');
  mountSluiceBackswamp(accents,backswampSlots);
 }
 const legacyMaterials=()=>dressFieldMaterials(scene,[['sluice-silt',[m.peat,m.moss],0xffffff],['sluice-silt',[m.wet],0xa2b49e],['sluice-silt',[m.path],0xdcc8a0],['sluice-boardwalk',[m.wood,m.worn],0xffffff],['sluice-boardwalk',[m.dark],0x9d998e]],true);
 const sluiceMaterials=mountSluiceMaterialsV3(g,scene,m,legacyMaterials);if(!sluiceMaterials)legacyMaterials();
 const fieldAir=mountFieldAtmosphere(g,'sluice');const sluiceLightV3=mountSluiceLightV3(g,lampSpots);
 const depthV3=mountSluiceDepthV3(g);
 // Maintain the small pool beneath the moved scenic lantern. The service
 // latch's interaction anchor and all occupancy masks stay untouched.
 if(useFixtures)g.traverse(o=>{if(o.isPointLight&&o.name==='Field | local warm pool'&&Math.abs(o.position.x-6.26)<.01)o.position.z=7.70;});
 const shoreline=mountSluiceShore(g,stockBanks,stockDeck,deckSlots,shoreRectangles);
 const siltTide=mountSluiceSiltTide(g,scene,m.moss,shoreline);
 const routeArt=mountSluicePaths(g,stockPaths,shoreRectangles,deckRects);sluiceMaterials?.attachPath(routeArt);
 // Reuse the approved boulder/reed palette in place of crude shoreline
 // primitives. Preserve original scene RNG and exclude all deck mouths.
 if(shoreline&&organicFieldEnabled())shoreline.ready.then(async ([shoreOk])=>{
  if(!shoreOk||!g.parent?.parent)return;
  const decorated=group(g,'Approved waterline boulders and paper plants'),decks=[[-8,-3,0,5],[-10,-5,5,9],[-3,5,1,4],[-8,5,9,12]];
  const safe=(p)=>{const c=Math.abs(Math.cos(p.r||0)),s=Math.abs(Math.sin(p.r||0)),rx=p.w?(p.w*c+p.d*s)/2:Math.min(.47,p.s*.72),rz=p.d?(p.w*s+p.d*c)/2:Math.min(.47,p.s*.72);return !decks.some(([a,b,d,e])=>p.x+rx>a-.08&&p.x-rx<b+.08&&p.z+rz>d-.08&&p.z-rz<e+.08);};
  const dist=p=>Math.min(...shoreRectangles.map(([a,b,c,d])=>Math.hypot(Math.max(a-p.x,0,p.x-b),Math.max(c-p.z,0,p.z-d))));
  const grounded=usePaths?groundSluiceWaterline(g,shoreRectangles,deckRects,shoreDecor.rocks.filter(safe),shoreDecor.plants.filter(safe)):null;
  const rocks=grounded?.rocks??shoreDecor.rocks.filter(safe).map(p=>({...p,y:-Math.min(.57,dist(p)*.29)-.085}));
  const plants=grounded?.plants??shoreDecor.plants.filter(safe).map(p=>({...p,y:-Math.min(.57,dist(p)*.29)-.035}));
  await populateOrganicField(decorated,'sluice',rocks,plants,[stockShoreDecor]);
  if(decorated.userData.organicDressing)g.userData.sluiceShoreDecor=decorated.userData.organicDressing;
 });
 const fixtures=mountSluiceFixtures(g,{west,east,lever},{rails:stockRails,lamps:stockLamps,signs:stockSigns,pedestal:stockPedestal,west:west.children.slice(),east:east.children.slice(),lever:lever.children.slice()},lampSpots);
 const machinery=mountSluiceMechanisms(g,{gateFrame,shutter,winchBase,winch,braceBase,brace,pipe,sideWheel,feedBase,needle,rootBase,runoffBorder,leaves,runoff,glint});
 const gateV3=mountSluiceGateV3(g,{gateFrame,shutter,winch},machinery);
 const controlsV3=mountSluiceControlsV3(g,{winchBase,winch,braceBase,brace,pipe,sideWheel,feedBase,needle,rootBase,runoffBorder,leaves,lever,stockPedestal},machinery,fixtures);
 const driveV4=mountSluiceDriveV4(g,{shutter,winch},gateV3,controlsV3);
 const damV4=mountSluiceDamV4(g,water,shutter,m);
 const hydraulics=mountSluiceHydraulicsV3(g,foam,{dam:damV4});const currentFeedback=hydraulics?null:mountSluiceCurrentFeedback(g,foam);const droplets=mountSluiceRunoffDroplets(g);
 function update(time=0,state={}){const dt=Math.max(0,Math.min(.15,time-previous));previous=time;const ease=time===0?1:1-Math.exp(-dt*6);
  if(state.flowing!==false)phase+=dt*(state.surge?2.1:1);if(state.valve&&(!hydraulics||state.flowing!==false))branchPhase+=dt;
  currentFeedback?.update(phase,state);
  const waterPhase=hydraulics?.displayPhase(phase)??phase;
  wt.offset.set(damV4?-waterPhase*.034:Math.sin(waterPhase*.12)*.01,damV4?0:-waterPhase*.034);paperWater?.update(waterPhase,state);fieldAir?.update(time);sluiceLightV3?.update(time);depthV3?.update(time);foam.material.opacity=state.surge?.60:state.flowing===false?.22:.42;
  const lift=sluiceDamEnabled()?liftEase(state.openingProgress??(state.gate?1:0)):null;
  shutter.position.y=lift===null?lerp(shutter.position.y,state.gate?2.04:0,ease):2.04*lift;shutter.position.z=2.54+(state.shudder&&!state.gate?Math.sin(time*29)*.026:0);
  winch.rotation.z=lift!==null&&state.gate?lerp(-.23,-tau*.92,lift):lerp(winch.rotation.z,state.gate?-tau*.92:state.ready?-.23:state.shudder?Math.sin(time*31)*.06:0,ease);sideWheel.rotation.z=lerp(sideWheel.rotation.z,state.valve?1.58:0,ease);brace.rotation.x=lerp(brace.rotation.x,state.brace?.13:-.49,ease);needle.rotation.z=lerp(needle.rotation.z,state.shudder?-.60:state.surge?-.81:state.ready?.57:state.flowing!==false?Math.sin(phase*1.6)*.17:.45,ease);
  // The bypass is captive upstream until the lifting gate opens. The far-bank outlet stays visibly dry while the shutter is down.
  const branchVisual=damV4?{...state,valve:!!state.valve&&shutter.position.y>=2.039}:state;
  const displayBranch=hydraulics?.displayPhase(branchPhase)??branchPhase;
  machinery?.update(displayBranch);gateV3?.update();driveV4?.update(time,state);damV4?.update(phase,state,dt,time);hydraulics?.update(phase,branchVisual,displayBranch,shutter.position.y/2.04);
   west.rotation.y=lerp(west.rotation.y,state.latch?-tau/4:0,ease);east.rotation.y=lerp(east.rotation.y,state.latch?tau/4:0,ease);lever.rotation.x=lerp(lever.rotation.x,state.latch?-.59:.11,ease);
  if(!currentFeedback&&!hydraulics){for(let i=0;i<trace.length;i++){const [seed,x,w,d,y]=trace[i];lens.position.set(x+.10*Math.sin(phase*.60+seed*tau),-.539,-26+((seed+phase*.046)%1)*53);lens.scale.set(w,.007,d);lens.rotation.y=y;lens.updateMatrix();foam.setMatrixAt(i,lens.matrix);}foam.instanceMatrix.needsUpdate=true;}
  runoff.visible=leaves.visible=glint.visible=Boolean(branchVisual.valve);controlsV3?.update(displayBranch,state);droplets?.update(displayBranch,branchVisual);
  if(glint.visible){for(let i=0;i<glint.count;i++){const t=((i/glint.count+displayBranch*.34)%1)*4,k=Math.floor(t),q=t-k,[x,z]=creek[k],[nx,nz]=creek[k+1];lens.position.set(lerp(x,nx,q),.043,lerp(z,nz,q)+.05*Math.sin(i*2.21));lens.rotation.y=-Math.atan2(nz-z,nx-x);lens.scale.set(i%3?.114:.21,.004,i%3?.035:.073);lens.updateMatrix();glint.setMatrixAt(i,lens.matrix);}glint.instanceMatrix.needsUpdate=true;} }
 const worksiteStory=mountFieldWorksiteStory(g,"sluice");
 update(0,{});return {group:g,update,keeper,generatedKeeperLabel,machinery,shoreline,fixtures,routeArt,worksiteStory,depthV3,sluiceMaterials,gateV3,controlsV3,hydraulics,damV4,driveV4,dispose(){driveV4?.dispose();depthV3?.dispose();sluiceMaterials?.dispose();gateV3?.dispose();controlsV3?.dispose();hydraulics?.dispose();droplets?.dispose();siltTide?.dispose();currentFeedback?.dispose();routeArt?.dispose();shoreline?.dispose();machinery?.dispose();generatedKeeperLabel?.dispose();keeper?.dispose();paperWater?.dispose();damV4?.dispose();sluiceLightV3?.dispose();}};
}
