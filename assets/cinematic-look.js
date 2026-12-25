// Cinematic light, a test on the three field sites. The target is the approved intro film (J-020).
// Moonlight from behind, amber lamps, haze that the lamps light up, glow and a film grade.
// Each frame borrows the scene's lights and colours, draws, then puts every value back,
// so turning the look off, changing zone or entering the Keeper's House leaves nothing behind.
import * as T from 'three';
import {heatView} from './last-wick.js';

export const CINEMATIC_ZONES=new Set(['sluice','wick','gauge']);
export const CINEMATIC_KEY='browncraft-cinematic-test';
const OFF=new Set(['0','off','false']);
export function readCinematic(){
 let v=null;try{v=new URLSearchParams(globalThis.location?.search||'').get('cinematic')??globalThis.localStorage?.getItem(CINEMATIC_KEY);}catch{}
 return !OFF.has(String(v));
}
export function cinematicTier(){
 const q=(()=>{try{return new URLSearchParams(globalThis.location?.search||'').get('cinematicTier');}catch{return null;}})();
 if(q==='full'||q==='lite')return q;
 return (globalThis.innerWidth||1280)<760||globalThis.matchMedia?.('(pointer: coarse)')?.matches?'lite':'full';
}
export const TIERS={
 full:{samples:4,air:2,mips:5,lamps:10},
 lite:{samples:2,air:3,mips:4,lamps:6}
};
// One look for each realm. cool and warm tint the dark and bright ends of the picture.
// mistTop and mistLow are heights in metres. The mist is thickest at mistLow.
export const LOOKS={
 sluice:{exposure:1.52,sun:0xa4cbe8,sunI:2.15,sunAt:[17,25,-23],hemi:0x5f8596,ground:0x16150f,hemiI:.46,fog:0x1b2c33,near:19,far:60,
  haze:[.030,.052,.062],hazeDensity:.0090,mist:[.050,.080,.093],mistDensity:.026,mistTop:1.5,mistLow:-1.2,bloom:.50,vignette:.55,cool:[.86,1.02,1.10],warm:[1.06,1,.92]},
 // Cold ash light on the brick, and a red glow that hangs over the ember bed.
 wick:{exposure:1.38,sun:0x9db2d0,sunI:2.05,sunAt:[15,24,-21],hemi:0x5c6684,ground:0x4a1c0c,hemiI:1.18,fog:0x231719,near:24,far:74,
  haze:[.050,.031,.029],hazeDensity:.0090,mist:[.170,.046,.012],mistDensity:.034,mistTop:-.35,mistLow:-3.4,bloom:.40,vignette:.52,cool:[.92,.98,1.10],warm:[1.05,1,.93]},
 // Desert night. Indigo sky, moonlit sand that stays warm, violet dusk down in the ravine.
 gauge:{exposure:1.40,sun:0xe0b4a2,sunI:1.55,sunAt:[17,25,-21],hemi:0x7d689c,ground:0x6b3a20,hemiI:.72,fog:0x352c4c,near:24,far:82,
  haze:[.036,.030,.056],hazeDensity:.0080,mist:[.052,.036,.078],mistDensity:.040,mistTop:-.5,mistLow:-5.4,bloom:.46,vignette:.52,cool:[1.00,.95,1.09],warm:[1.08,.99,.88]},
 // The Keeper's House and Pump House 03.
 inside:{exposure:.98,sun:0x9cc0dc,sunI:.10,hemi:0xb08a68,ground:0x2a1c12,hemiI:.46,haze:[.02,.014,.008],hazeDensity:.002,mist:[0,0,0],mistDensity:0,mistTop:1.5,mistLow:-1.2,bloom:.24,vignette:.58,cool:[.86,1.02,1.10],warm:[1.06,1,.92]}
};
const ROAD=[[14.6,9.25],[8.6,12.75],[2.6,9.25],[-3.4,12.75],[-9.4,9.25]];
const MAX=TIERS.full.lamps;

const VERT='varying vec2 at;void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}';
const pass=(uniforms,fragmentShader,extra={})=>new T.ShaderMaterial({uniforms,vertexShader:VERT,fragmentShader,depthTest:false,depthWrite:false,toneMapped:false,...extra});

function makePipeline(tier){
 const cfg=TIERS[tier],half={type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false,depthBuffer:false};
 const depth=new T.DepthTexture(1,1,T.UnsignedIntType);
 const main=new T.WebGLRenderTarget(1,1,{...half,depthBuffer:true,samples:cfg.samples,depthTexture:depth});
 const air=new T.WebGLRenderTarget(1,1,half),mips=Array.from({length:cfg.mips},()=>new T.WebGLRenderTarget(1,1,half));
 const stage=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,1),quad=new T.Mesh(new T.PlaneGeometry(2,2));quad.frustumCulled=false;stage.add(quad);
 const V2=()=>({value:new T.Vector2()});
 // Haze, low mist over the water, and the light each lamp scatters into the air along the view.
 const airMat=pass({depth:{value:depth},unproject:{value:new T.Matrix4()},eye:{value:new T.Vector3()},haze:{value:new T.Vector3()},mist:{value:new T.Vector3()},dens:V2(),level:V2(),
  lampAt:{value:Array.from({length:MAX},()=>new T.Vector4())},lampTone:{value:Array.from({length:MAX},()=>new T.Vector3())},count:{value:0},time:{value:0}},`
  varying vec2 at;uniform sampler2D depth;uniform mat4 unproject;uniform vec3 eye,haze,mist;uniform vec2 dens,level;uniform vec4 lampAt[${MAX}];uniform vec3 lampTone[${MAX}];uniform int count;uniform float time;
  void main(){
   vec4 p=unproject*vec4(at*2.-1.,texture2D(depth,at).r*2.-1.,1.);vec3 w=p.xyz/p.w,d=w-eye;float far=length(d);d/=far;float t=min(far,70.);
   float thin=exp(-dens.x*max(0.,t-9.));
   // Mist lies on the water and thins out by about head height. It drifts slowly.
   float drift=.72+.28*(1.-smoothstep(18.,38.,far))*sin(w.x*.23+time*.11+sin(w.z*.19-time*.07)*1.7);
   float top=level.x,low=level.y,run=clamp((top-w.y)/max(.18,-d.y),0.,min(t,16.))*step(d.y,-.01);
   float bank=(1.-exp(-dens.y*run*drift*smoothstep(top,low,w.y)))*(1.-smoothstep(28.,52.,far));
   vec3 glow=vec3(0.);
   for(int i=0;i<${cfg.lamps};i++){
    if(i>=count)break;
    vec3 v=lampAt[i].xyz-eye;float b=dot(v,d),h=sqrt(max(dot(v,v)-b*b,0.)+.10);
    float s=(atan((t-b)/h)+atan(b/h))/h;
    glow+=lampTone[i]*s*exp(-h*lampAt[i].w);
   }
   gl_FragColor=vec4(haze*(1.-thin)*(1.-bank)+mist*bank+glow,thin*(1.-bank));
  }`);
 const downMat=pass({source:{value:null},texel:V2(),knee:{value:0}},`
  varying vec2 at;uniform sampler2D source;uniform vec2 texel;uniform float knee;
  vec3 tap(vec2 o){vec3 c=min(texture2D(source,at+o*texel).rgb,vec3(24.));
   if(knee>0.){float m=max(c.r,max(c.g,c.b));c*=smoothstep(knee*.55,knee*1.9,m)/(1.+m*.18);}return max(c,vec3(0.));}
  void main(){gl_FragColor=vec4((tap(vec2(-1.,-1.))+tap(vec2(1.,-1.))+tap(vec2(-1.,1.))+tap(vec2(1.,1.)))*.1875+tap(vec2(0.))*.25,1.);}`);
 const upMat=pass({source:{value:null},texel:V2(),gain:{value:1}},`
  varying vec2 at;uniform sampler2D source;uniform vec2 texel;uniform float gain;
  void main(){vec2 t=texel;vec3 c=texture2D(source,at).rgb*4.;
   c+=(texture2D(source,at+vec2(t.x,0.)).rgb+texture2D(source,at-vec2(t.x,0.)).rgb+texture2D(source,at+vec2(0.,t.y)).rgb+texture2D(source,at-vec2(0.,t.y)).rgb)*2.;
   c+=texture2D(source,at+t).rgb+texture2D(source,at-t).rgb+texture2D(source,at+vec2(t.x,-t.y)).rgb+texture2D(source,at+vec2(-t.x,t.y)).rgb;
   gl_FragColor=vec4(c/16.*gain,1.);}`,{blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendEquation:T.AddEquation,transparent:true});
 const gradeMat=pass({source:{value:main.texture},air:{value:air.texture},glow:{value:mips[0].texture},exposure:{value:1},bloom:{value:.5},vignette:{value:.5},aspect:{value:1},cool:{value:new T.Vector3()},warm:{value:new T.Vector3()},time:{value:0}},`
  varying vec2 at;uniform sampler2D source,air,glow;uniform float exposure,bloom,vignette,aspect,time;uniform vec3 cool,warm;
  vec3 fit(vec3 v){vec3 a=v*(v+.0245786)-.000090537;vec3 b=v*(.983729*v+.4329510)+.238081;return a/b;}
  vec3 aces(vec3 c){c*=1./.6;
   c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=fit(c);
   return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);}
  void main(){
   vec4 a=texture2D(air,at);vec3 c=max(texture2D(source,at).rgb,vec3(0.))*a.a+a.rgb;
   c+=texture2D(glow,at).rgb*bloom;c=aces(c*exposure);
   // Cold in the shadows, amber in the lights, as in the film.
   float l=dot(c,vec3(.2126,.7152,.0722));
   c=mix(vec3(l),c,1.06);c*=mix(cool,warm,smoothstep(.02,.42,l));
   vec2 q=(at-.5)*vec2(mix(1.,aspect,.35),1.);c*=1.-vignette*smoothstep(.12,.74,dot(q,q)*2.);
   c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
   // Fine grain also hides banding in the dark haze.
   float g=fract(sin(dot(gl_FragCoord.xy+fract(time)*61.,vec2(12.9898,78.233)))*43758.5453)-.5;
   gl_FragColor=vec4(c+g*.016,1.);
  }`);
 const size=new T.Vector2(),run=(r,m,target)=>{quad.material=m;r.setRenderTarget(target);r.render(stage,eye);};
 return {tier,cfg,main,airMat,gradeMat,
  fit(r){r.getDrawingBufferSize(size);const w=Math.max(2,size.x),h=Math.max(2,size.y);
   if(main.width!==w||main.height!==h){main.setSize(w,h);air.setSize(Math.ceil(w/cfg.air),Math.ceil(h/cfg.air));let x=w,y=h;for(const m of mips){x=Math.max(2,x>>1);y=Math.max(2,y>>1);m.setSize(x,y);}}
   gradeMat.uniforms.aspect.value=w/h;},
  finish(r,out){
   const auto=r.autoClear,shadow=r.shadowMap.autoUpdate;r.shadowMap.autoUpdate=false;r.autoClear=true;
   try{
    run(r,airMat,air);
    let from=main;for(const [i,m] of mips.entries()){downMat.uniforms.source.value=from.texture;downMat.uniforms.texel.value.set(1/from.width,1/from.height);downMat.uniforms.knee.value=i?0:.62;run(r,downMat,m);from=m;}
    r.autoClear=false;
    for(let i=mips.length-1;i>0;i--){upMat.uniforms.source.value=mips[i].texture;upMat.uniforms.texel.value.set(1/mips[i].width,1/mips[i].height);upMat.uniforms.gain.value=.85;run(r,upMat,mips[i-1]);}
    r.autoClear=true;run(r,gradeMat,out);
   }finally{r.autoClear=auto;r.shadowMap.autoUpdate=shadow;}
  },
  dispose(){main.dispose();depth.dispose();air.dispose();mips.forEach(m=>m.dispose());[airMat,downMat,upMat,gradeMat].forEach(m=>m.dispose());quad.geometry.dispose();}
 };
}

// Indigo overhead, dusty violet at the horizon to meet the fog, and stars. Drawn once.
function nightSky(){
 if(typeof document==='undefined')return null;
 const c=document.createElement('canvas');c.width=2048;c.height=1024;const x=c.getContext('2d');if(!x)return null;
 const g=x.createLinearGradient(0,0,0,1024);[[0,'#0a0d28'],[.26,'#121538'],[.40,'#231f48'],[.485,'#352c4c'],[1,'#352c4c']].forEach(([s,v])=>g.addColorStop(s,v));x.fillStyle=g;x.fillRect(0,0,2048,1024);
 let s=77;const r=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
 for(let i=0;i<1500;i++){const y=r()*r()*470+8,band=Math.exp(-Math.pow((y-(250+120*Math.sin(i))) /90,2)),a=(.25+r()*.75)*(1-y/520)*(.7+band*.4),q=r()<.05?1.7:.55+r()*.6;x.fillStyle=`rgba(${r()<.3?'255,224,196':'214,224,255'},${a.toFixed(3)})`;x.beginPath();x.arc(r()*2048,y,q,0,6.3);x.fill();}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.mapping=T.EquirectangularReflectionMapping;t.wrapS=T.RepeatWrapping;t.generateMipmaps=false;t.minFilter=T.LinearFilter;return t;
}

export function makeCinematicLook(){
 let pipe=null,kit=null,sky=null,lastScan=-1e9,tier=cinematicTier(),slow=0;
 const undo=[],night=new T.Color(),col=new T.Color(),at=new T.Vector3();
 const set=(o,k,v)=>{if(!o)return;const old=o[k];undo.push(()=>{o[k]=old;});o[k]=v;};
 const tone=(c,hex)=>{if(!c?.isColor)return;const old=c.getHex(T.LinearSRGBColorSpace),r=c.r,g=c.g,b=c.b;void old;undo.push(()=>c.setRGB(r,g,b,T.LinearSRGBColorSpace));c.copy(hex.isColor?hex:col.set(hex));};
 const times=(c,k)=>{if(!c?.isColor)return;const r=c.r,g=c.g,b=c.b;undo.push(()=>c.setRGB(r,g,b,T.LinearSRGBColorSpace));c.multiplyScalar(k);};
 const grade=(c,x,y,z)=>{const r=c.r,g=c.g,b=c.b;undo.push(()=>c.setRGB(r,g,b,T.LinearSRGBColorSpace));c.setRGB(r*x,g*y,b*z,T.LinearSRGBColorSpace);};
 const place=(v,xyz)=>{const old=v.clone();undo.push(()=>v.copy(old));v.set(...xyz);};
 // Art loads in after the site does, so look for it again now and then.
 function scan(world,now){
  if(kit&&kit.group===world.zoneGroup&&now-lastScan<1500)return;lastScan=now;
  const k={group:world.zoneGroup,rays:[],mist:[],halo:[],marks:[],lampGlass:[],pools:[],signs:[],water:null,stock:null,lamps:[],flame:[],embers:[],throat:null};
  if(world.zone.id==='wick'){scanWick(world,k);kit=k;return;}
  if(world.zone.id==='gauge'){scanGauge(world,k);kit=k;return;}
  world.zoneGroup.traverse(o=>{
   if(o.isPointLight){k.pools.push(o);return;}
   if(!o.isMesh)return;
   if(/canopy light shafts/.test(o.name))k.rays.push(o);
   else if(/Paper atmosphere|mist beyond/.test(o.name))k.mist.push(o);
   else if(/lantern haloes/.test(o.name)){k.halo.push(o);const a=o.geometry.attributes.anchor;for(let i=0;i<a.count;i++)k.lamps.push([a.getX(i),a.getY(i),a.getZ(i)]);}
   else if(o.name==='Sluice | mirrored current')k.water=o;
   else if(o.geometry.parameters?.width===80&&o.geometry.parameters?.height===82)k.stock=o;
   else for(const m of [].concat(o.material)){
    if(m.isMeshBasicMaterial&&/ribbon|wakes|cascade|surface marks|bypass reflection/.test(o.name))k.marks.push(m);
    else if(m.name==='Golden parchment lantern panels'||(m.emissive?.getHex()===0xffa83b))k.lampGlass.push(m);
    else if(/^Hand painted|stock label/.test(m.name||''))k.signs.push(m);
   }
  });
  for(const key of ['marks','lampGlass','signs'])k[key]=[...new Set(k[key])];
  kit=k;
 }
 function scanWick(world,k){
  const flame=new Set(),embers=new Set();
  world.zoneGroup.traverse(o=>{
   if(o.name==='throat_0'&&!o.isMesh)k.throat=o.getWorldPosition(new T.Vector3());
   if(!o.isMesh)return;
   for(const m of [].concat(o.material)){if(m.name==='wick-glow')flame.add(m);else if(m.name==='wick-embers')embers.add(m);}
   if(/Great Bellows yard/.test(o.name))for(const m of [].concat(o.material))if(m.emissiveIntensity>=1)k.lampGlass.push(m);
  });
  k.lampGlass=[...new Set(k.lampGlass)];k.flame=[...flame];k.embers=[...embers];
 }
 function scanGauge(world,k){
  const shine=new Set(),paper=new Set(),teal=new Set();k.watch=[];k.foundry=[];k.sprites=[];k.yard=[];k.nights=[];
  world.zoneGroup.traverse(o=>{
   if(o.isPointLight){
    if(o.name==='Field | local warm pool')k.pools.push(o);
    else if(o.name==='Pump House 03 | lamp left on')k.watch.push(o);
    else if(o.position.x>25&&o.distance>=9)k.foundry.push(o);
    return;
   }
   if(o.isSprite){k.sprites.push(o.material);return;}
   if(o.userData.night)k.nights.push(o.userData.night);
   if(o.name==='Relief wheel | steam')k.steam=o.material.uniforms;
   if(!o.isMesh)return;
   if(/dusty air/.test(o.name))k.mist.push(o);
   if(o.name==='Last inspection')paper.add(o.material);
   for(const m of [].concat(o.material)){if(m.name==='Watch_lamp')k.lampGlass.push(m);else if(m.name==='shine')shine.add(m);else if(m.name==='teal')teal.add(m);else if(/Siltworks yard/.test(o.name)&&m.emissiveIntensity>=.85)k.yard.push(m);}
  });
  k.shine=[...shine];k.teal=[...teal];k.signs=[...paper];k.lampGlass=[...new Set(k.lampGlass)];k.yard=[...new Set(k.yard)];
 }
 const wants=world=>CINEMATIC_ZONES.has(world.zone?.id)&&world.zoneGroup&&!world.editorMode&&!world.hubTour;
 const heatOf=world=>Math.max(0,Math.min(1,world.wickRun?heatView(world.wickRun.heat,world.state?.wick).heat:0));
 function borrow(world,L,inside,time){
  const s=world.scene,hemi=s.children.find(o=>o.isHemisphereLight),sun=world.sun;
  if(sun){tone(sun.color,L.sun);set(sun,'intensity',L.sunI);if(L.sunAt)place(sun.position,L.sunAt);}
  if(hemi){tone(hemi.color,L.hemi);tone(hemi.groundColor,L.ground);set(hemi,'intensity',L.hemiI);}
  if(inside)return;
  if(s.fog){tone(s.fog.color,L.fog);set(s.fog,'near',L.near);set(s.fog,'far',L.far);}
  if(s.background?.isColor)tone(s.background,L.fog);else set(s,'background',world.zone.id==='gauge'?(sky||=nightSky())||night.set(L.fog):night.set(L.fog));
  carry(world);
  if(world.zone.id==='wick')dressWick(world);else if(world.zone.id==='gauge')dressGauge(world);else dressSluice(time);
 }
 function carry(world){
  // The wanderer carries a little light, so the player always reads from above. It uses the
  // spell light while that is idle, because adding a light would rebuild every material.
  const hero=world.playerObj,spell=world.boltLight;
  if(hero&&spell&&spell.intensity===0){hero.getWorldPosition(at);tone(spell.color,0xc6d6da);set(spell,'intensity',7.5);set(spell,'distance',6);place(spell.position,[at.x-.9,at.y+2.9,at.z+1.5]);}
 }
 // Fire gets brighter than white so it glows, and the brick around it stays dark.
 // Cold light means safe to cross. It drains away as the furnace heats, so a surge never looks calm.
 function dressWick(world){
  const k=kit;if(world.sun)set(world.sun,'intensity',world.sun.intensity*(1-.78*heatOf(world)));
  k.flame.forEach(m=>times(m.color,1.12));k.embers.forEach(m=>times(m.color,.92));
  k.lampGlass.forEach(m=>set(m,'emissiveIntensity',m.emissiveIntensity*1.8));
 }
 // Lamp flicker stays near two beats a second, slow enough to be safe for light sensitive players.
 // What the two dials are saying. The terrace shakes until the relief opens, then the upstream needle climbs alone.
 function pressure(world){
  const state=world.state?.gauge||{},t=world.gaugeTime||0,age=t-(world.gaugeReliefTime??-Infinity),still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const jolt=still||state.wheel?0:Math.pow(Math.max(0,Math.sin(t*2)),3),rise=state.wheel?Math.min(1,Math.max(0,age)/5):0;
  return {jolt,rise,flutter:1-.40*jolt*(.6+.4*Math.sin(t*12)),burst:state.wheel&&age<5.5?Math.pow(1-age/5.5,.8):0};
 }
 function dressGauge(world){
  const k=kit,p=pressure(world),fill=world.boltLight;
  // The pipes hang low here, so the carried light sits lower, warmer and dimmer.
  if(fill?.intensity===7.5){set(fill,'intensity',2.6);tone(fill.color,0xe6bd96);const h=fill.position;place(h,[h.x,h.y-.9,h.z]);}
  k.teal.forEach(m=>grade(m.color,1.1,1.42,.86));
  k.mist.forEach(o=>tone(o.material.uniforms.tone?.value,0x4a3f5e));
  k.nights.forEach(n=>set(n,'value',.17));
  if(k.steam){tone(k.steam.low.value,0xc98a52);tone(k.steam.high.value,0x7f86b0);}
  k.shine.forEach(m=>{tone(m.emissive,0xff9636);set(m,'emissiveIntensity',2.9);});
  k.sprites.forEach(m=>{set(m,'opacity',.30);tone(m.color,0xffa866);});k.signs.forEach(m=>times(m.color,.62));
  k.lampGlass.forEach(m=>set(m,'emissiveIntensity',3.6));
  // The furnace is a workplace, not the answer to the puzzle, so it stays below the dials.
  k.yard.forEach(m=>set(m,'emissiveIntensity',m.emissiveIntensity*1.15));k.foundry.forEach(l=>set(l,'intensity',l.intensity*.72));
  k.watch.forEach(l=>{set(l,'intensity',6);set(l,'distance',4.6);});
  for(const l of k.pools){
   const x=l.position.x,z=l.position.z;tone(l.color,0xffa45a);
   if(z<-10&&x<7){l.color.lerp(col.set(0xff5a2c),p.rise);set(l,'intensity',l.intensity*(.72+.40*p.rise));set(l,'distance',6.5);}       // upstream dial
   else if(z>-3){set(l,'intensity',l.intensity*(x>-8?1.25:3.6)*p.flutter);set(l,'distance',x>-8?6.8:7.5);}                            // terrace
   else{set(l,'intensity',l.intensity*2.6);set(l,'distance',6);}
  }
 }
 function gaugeLights(world,list){
  const p=pressure(world),f=p.flutter,r=p.rise;
  for(const [x,z] of [[-19,5],[-13.2,3.6],[-7,3.55],[-11.7,8.95]])list.push([x,1.12,z,.66,.050*f,.020*f,.0052*f]);
  list.push([-4,2.5,-1.4,.70,.022*f+.034*p.burst,.009*f+.016*p.burst,.0024*f+.006*p.burst]);
  list.push([5,3.4,-16.5,.60,.034+.040*r,.013-.002*r,.0032-.0012*r]); // behind the dial, so it halos and never fogs the needle
  list.push([-3.7,2.7,-13.9,.58,.052,.021,.0055],[.8,1.7,-5.2,.50,.030,.012,.003],[.8,2.4,-9.4,.50,.030,.012,.003]);
  list.push([29.9,3,-6.8,.70,.030,.012,.003],[38.3,2.4,-10.9,.62,.040,.013,.0026]);
 }
 function dressSluice(time){
  const k=kit,flick=1+Math.sin(time*7.1)*.025+Math.sin(time*12.7)*.018;
  k.rays.forEach(o=>set(o,'visible',false));
  k.halo.forEach(o=>set(o,'visible',false));
  k.mist.forEach(o=>tone(o.material.uniforms.tone?.value,0x24363c));
  k.marks.forEach(m=>tone(m.color,0xb4d6dc));
  k.lampGlass.forEach(m=>{tone(m.emissive,0xff9a3c);set(m,'emissiveIntensity',4.2*flick);});
  k.signs.forEach(m=>set(m,'emissiveIntensity',m.emissiveIntensity*.55));
  for(const p of k.pools){
   if(p.name!=='Field | local warm pool')continue;
   tone(p.color,0xffa558);set(p,'intensity',p.intensity*3.6*flick);set(p,'distance',7.5);
  }
  if(k.water){const u=k.water.material.uniforms;if(u.inkScale)set(u.inkScale,'value',.50);set(u.reflectAmount,'value',1.12);}
  // Phones use the painted river. Make it dark and glossy so the lamps still catch on it.
  if(k.stock?.visible){const m=k.stock.material;tone(m.color,0x86b4ba);set(m,'emissiveIntensity',.12);set(m,'roughness',.30);}
 }
 // Each entry is x, y, z, how fast the glow fades with distance, then its colour.
 function lights(world,inside,u,time){
  const list=[],eye=world.camera.position,gate=world.hearthPortal;
  if(!inside){
   if(world.zone.id==='wick')wickLights(world,list,time);else if(world.zone.id==='gauge')gaugeLights(world,list);else for(const [x,y,z] of kit.lamps)list.push([x,y,z,.62,.052,.021,.0052]);
   if(gate){const b=gate.userData.gate?.uniforms.beat.value??1,s=gate.scale.x;list.push([gate.position.x,gate.position.y+2.44*s,gate.position.z+.3,.34,.050*b,.019*b,.0042*b]);}
  }
  list.sort((a,b)=>eye.distanceToSquared(at.set(a[0],a[1],a[2]))-eye.distanceToSquared(at.set(b[0],b[1],b[2])));
  const n=Math.min(list.length,pipe.cfg.lamps);u.count.value=n;
  for(let i=0;i<n;i++){const l=list[i];u.lampAt.value[i].set(l[0],l[1],l[2],l[3]);u.lampTone.value[i].set(l[4],l[5],l[6]);}
 }
 // The furnace breathes into the air. Between surges the haze over the lanes is almost gone.
 function wickLights(world,list,time){
  const h=heatOf(world),w=world.state?.wick||{},f=1+Math.sin(time*7.3)*.05+Math.sin(time*11.9)*.04,t=kit.throat;
  for(const x of [-3.5,4.5])list.push([x,1.25,-1.5,.42,.105*h*f,.034*h*f,.006*h*f]);
  if(t)list.push([t.x,t.y,t.z+.6,.30,.030+.060*h,.0085+.017*h,.0012+.0025*h]);
  list.push([15.5,1.9,-7.4,.60,.050*f,.020*f,.005*f],[-15.4,2,-3.7,.80,.020*f,.008*f,.002*f],[26,1.9,1,.55,.040*f,.013*f,.0024*f]);
  if(!w.lamp)return;
  list.push([18.55,2.95,2.65,.45,.070*f,.032*f,.009*f]);
  // The road home. Each wick glows as it catches.
  const lit=world.wickRun?world.wickRun.time-world.wickRun.lampAt:Infinity;
  ROAD.forEach(([x,z],i)=>{if(lit>1.6+i*.42)list.push([x,1.75,z,.50,.046*f,.019*f,.0048*f]);});
 }
 return {
  wants,get tier(){return tier;},get kit(){return kit;},
  // A machine that cannot keep up drops to the lighter version and stays there.
  pace(fps){if(tier==='full'&&fps<34){if(++slow>=3){tier='lite';pipe?.dispose();pipe=null;}}else slow=0;},
  draw(renderer,scene,world){
   const now=globalThis.performance?.now?.()??0,time=(world._t||0),inside=!!(world.fieldInterior||world.gaugeInterior),L=inside?LOOKS.inside:LOOKS[world.zone.id],camera=world.camera,before=renderer.getRenderTarget();
   pipe??=makePipeline(tier);pipe.fit(renderer);scan(world,now);
   try{
    borrow(world,L,inside,time);
    renderer.setRenderTarget(pipe.main);renderer.render(scene,camera);
    const u=pipe.airMat.uniforms;u.unproject.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse);u.eye.value.setFromMatrixPosition(camera.matrixWorld);
    u.haze.value.set(...L.haze);u.mist.value.set(...L.mist);u.dens.value.set(L.hazeDensity,L.mistDensity);u.level.value.set(L.mistTop,L.mistLow);
    const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;u.time.value=still?0:time;lights(world,inside,u,time);
    const g=pipe.gradeMat.uniforms;g.exposure.value=L.exposure;g.bloom.value=L.bloom;g.vignette.value=L.vignette;g.cool.value.set(...L.cool);g.warm.value.set(...L.warm);g.time.value=still?0:time;
    pipe.finish(renderer,before);
   }finally{while(undo.length)undo.pop()();renderer.setRenderTarget(before);}
  },
  rest(){pipe?.dispose();sky?.dispose();pipe=null;kit=null;sky=null;},
  dispose(){this.rest();}
 };
}
