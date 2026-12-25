// Cinematic light, a test on the Drowned Sluice and Last Wick Refuge. The target is the approved intro film (J-020).
// Moonlight from behind, amber lamps, haze that the lamps light up, glow and a film grade.
// Each frame borrows the scene's lights and colours, draws, then puts every value back,
// so turning the look off, changing zone or entering the Keeper's House leaves nothing behind.
import * as T from 'three';
import {heatView} from './last-wick.js';

export const CINEMATIC_ZONES=new Set(['sluice','wick']);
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
 // The Keeper's House at the Sluice.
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

export function makeCinematicLook(){
 let pipe=null,kit=null,lastScan=-1e9,tier=cinematicTier(),slow=0;
 const undo=[],night=new T.Color(),col=new T.Color(),at=new T.Vector3();
 const set=(o,k,v)=>{if(!o)return;const old=o[k];undo.push(()=>{o[k]=old;});o[k]=v;};
 const tone=(c,hex)=>{if(!c?.isColor)return;const old=c.getHex(T.LinearSRGBColorSpace),r=c.r,g=c.g,b=c.b;void old;undo.push(()=>c.setRGB(r,g,b,T.LinearSRGBColorSpace));c.copy(hex.isColor?hex:col.set(hex));};
 const times=(c,k)=>{if(!c?.isColor)return;const r=c.r,g=c.g,b=c.b;undo.push(()=>c.setRGB(r,g,b,T.LinearSRGBColorSpace));c.multiplyScalar(k);};
 const place=(v,xyz)=>{const old=v.clone();undo.push(()=>v.copy(old));v.set(...xyz);};
 // Art loads in after the site does, so look for it again now and then.
 function scan(world,now){
  if(kit&&kit.group===world.zoneGroup&&now-lastScan<1500)return;lastScan=now;
  const k={group:world.zoneGroup,rays:[],mist:[],halo:[],marks:[],lampGlass:[],pools:[],signs:[],water:null,stock:null,lamps:[],flame:[],embers:[],throat:null};
  if(world.zone.id==='wick'){scanWick(world,k);kit=k;return;}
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
 const wants=world=>CINEMATIC_ZONES.has(world.zone?.id)&&world.zoneGroup&&!world.editorMode&&!world.hubTour;
 const heatOf=world=>Math.max(0,Math.min(1,world.wickRun?heatView(world.wickRun.heat,world.state?.wick).heat:0));
 function borrow(world,L,inside,time){
  const s=world.scene,hemi=s.children.find(o=>o.isHemisphereLight),sun=world.sun;
  if(sun){tone(sun.color,L.sun);set(sun,'intensity',L.sunI);if(L.sunAt)place(sun.position,L.sunAt);}
  if(hemi){tone(hemi.color,L.hemi);tone(hemi.groundColor,L.ground);set(hemi,'intensity',L.hemiI);}
  if(inside)return;
  if(s.fog){tone(s.fog.color,L.fog);set(s.fog,'near',L.near);set(s.fog,'far',L.far);}
  if(s.background?.isColor)tone(s.background,L.fog);else set(s,'background',night.set(L.fog));
  carry(world);
  if(world.zone.id==='wick')dressWick(world);else dressSluice(time);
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
   if(world.zone.id==='wick')wickLights(world,list,time);else for(const [x,y,z] of kit.lamps)list.push([x,y,z,.62,.052,.021,.0052]);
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
   const now=globalThis.performance?.now?.()??0,time=(world._t||0),inside=!!world.fieldInterior,L=inside?LOOKS.inside:LOOKS[world.zone.id],camera=world.camera,before=renderer.getRenderTarget();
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
  rest(){pipe?.dispose();pipe=null;kit=null;},
  dispose(){pipe?.dispose();pipe=null;kit=null;}
 };
}
