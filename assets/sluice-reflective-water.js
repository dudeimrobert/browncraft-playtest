import {fieldFlags} from './field-art-flags.js';
import * as T from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';

// Reflection is a genuine clipped, mirrored scene render. The ink wash
// textures contain only color and direction fields, not baked surroundings.
const shader={
 name:'BrowncraftSluiceWater',
 uniforms:{...T.UniformsLib.fog,color:{value:null},tDiffuse:{value:null},textureMatrix:{value:null},
  ink:{value:null},wash:{value:null},flowDirection:{value:new T.Vector2(0,-1)},flowPhase:{value:0},moving:{value:1},surge:{value:0},reflectAmount:{value:.70},inkScale:{value:1}},
 vertexShader:`
  uniform mat4 textureMatrix;
  varying vec4 vRef;
  varying vec3 vWorld;
  #include <common>
  #include <logdepthbuf_pars_vertex>
  #include <fog_pars_vertex>
  void main(){
    vRef=textureMatrix*vec4(position,1.0);
    vWorld=(modelMatrix*vec4(position,1.0)).xyz;
    vec4 mvPosition=modelViewMatrix*vec4(position,1.0);
    gl_Position=projectionMatrix*mvPosition;
    #include <logdepthbuf_vertex>
    #include <fog_vertex>
  }
 `,
 fragmentShader:`
  uniform sampler2D tDiffuse;
  uniform sampler2D ink;
  uniform sampler2D wash;
  uniform float flowPhase,moving,surge,reflectAmount,inkScale;
  uniform vec2 flowDirection;
  varying vec4 vRef;
  varying vec3 vWorld;
  #include <common>
  #include <logdepthbuf_pars_fragment>
  #include <fog_pars_fragment>
  void main(){
    #include <logdepthbuf_fragment>
    vec2 tile=vWorld.xz/5.8+flowDirection*flowPhase*.032;
    vec3 a=texture2D(ink,tile).rgb;
    vec2 n=texture2D(wash,tile*vec2(1.25,.87)).rg*2.0-1.0;
    vec2 m=texture2D(wash,tile*vec2(.71,1.4)+vec2(.36,flowPhase*.009)).rg*2.0-1.0;
    // A still current reduces ripple amplitude but holds the same phase.
    float wobble=mix(.003,.011,moving)+surge*.004;
    vec2 uv=vRef.xy/max(vRef.w,0.0001);
    vec2 drift=(n*.64+m*.36)*wobble;
    vec2 proj=clamp(uv+drift,vec2(.004),vec2(.996));
    vec3 r=texture2D(tDiffuse,proj).rgb*.56;
    r+=texture2D(tDiffuse,clamp(proj+vec2(.0023,0.0),vec2(.004),vec2(.996))).rgb*.22;
    r+=texture2D(tDiffuse,clamp(proj-vec2(.0023,0.0),vec2(.004),vec2(.996))).rgb*.22;
    vec3 viewDir=normalize(cameraPosition-vWorld);
    float incidence=1.0-clamp(viewDir.y,0.0,1.0);
    float fresnel=reflectAmount*(.22+.62*pow(incidence,1.15));
    // Keep the old teal identity in overhead views, with strong grazing mirror silhouettes.
    vec3 depth=(a*vec3(.78,.92,.91)+vec3(.006,.014,.012))*inkScale;
    vec3 reflected=r*vec3(.82,.91,.88);
    vec3 outColor=mix(depth,reflected,fresnel);
    gl_FragColor=vec4(outColor,1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
 `
};
export function mountSluiceWater(group,stock,sourceTexture){
 const flags=fieldFlags();
 const enabled=flags.get('fieldReflectiveWater'),eastward=flags.get('fieldSluiceDamV4')==='1';
 if(enabled!=='1'&&enabled!=='texture')return null;
 let disposed=false,mirror=null,albedo=null,wash=null,mode='loading',phase=0,moving=1,surge=0;
 const report={mode,phase,moving,surge,draws:0,target:[0,0],error:null,disposed:false};
 group.userData.sluiceWater=report;
 const stockMaterial=stock.material,originalMap=stockMaterial.map,originalColor=stockMaterial.color.clone(),originalRough=stockMaterial.roughness,originalEmissive=stockMaterial.emissive.clone(),originalEmissiveIntensity=stockMaterial.emissiveIntensity;
 function fallback(reason=null){
   if(disposed)return;
   mode=report.mode='texture';report.error=reason;
   if(mirror)mirror.visible=false;
   stock.visible=true;
   if(albedo){stockMaterial.map=albedo;stockMaterial.color.setHex(0xffffff);stockMaterial.roughness=.78;stockMaterial.emissive.setHex(0x11332a);stockMaterial.emissiveIntensity=.10;stockMaterial.needsUpdate=true;}
 }
 const loader=new T.TextureLoader();
 const load=(name,srgb)=>loader.loadAsync(new URL('./models/scenery/field-textures/'+name+'.png',import.meta.url).href).then(t=>{
   t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=2;return t;
 });
 Promise.allSettled([load('sluice-current-albedo',true),load('sluice-current-normal-wash',false)]).then(results=>{
   albedo=results[0].status==='fulfilled'?results[0].value:null;wash=results[1].status==='fulfilled'?results[1].value:null;
   if(disposed){albedo?.dispose();wash?.dispose();return;}
   if(!albedo||!wash){if(albedo)fallback('wave texture unavailable');else {mode=report.mode='stock';report.error='water texture unavailable';}return;}
   albedo.repeat.set(80/5.8,82/5.8);
   if(enabled==='texture'){fallback();return;}
   const phone=(globalThis.innerWidth||1000)<=540;
   // Fixed, low-resolution target without MSAA or per-frame resize.
   const width=phone?256:512, height=phone?320:320;
   try {
     mirror=new Reflector(stock.geometry.clone(),{textureWidth:width,textureHeight:height,multisample:0,clipBias:.0018,shader});
     mirror.name='Sluice | mirrored current';mirror.position.copy(stock.position);mirror.rotation.copy(stock.rotation);mirror.scale.copy(stock.scale);
     mirror.material.fog=true;mirror.material.uniforms.ink.value=albedo;mirror.material.uniforms.wash.value=wash;mirror.material.uniforms.reflectAmount.value=.76;
     mirror.material.uniforms.flowDirection.value.set(eastward?-1:0,eastward?0:-1);
     mirror.material.uniforms.flowPhase.value=phase;mirror.material.uniforms.moving.value=moving;mirror.material.uniforms.surge.value=surge;
     // First render checks actual WebGL target support; update less often at phone width.
     const original=mirror.onBeforeRender, lastPos=new T.Vector3(Infinity,Infinity,Infinity),lastQ=new T.Quaternion();
     let lastTime=-Infinity, supported=null;
     mirror.onBeforeRender=function(renderer,scene,camera){
       if(disposed||mode!=='reflection')return;
       if(supported===null){supported=renderer.extensions.has('EXT_color_buffer_float');if(!supported){fallback('float reflection target unavailable');return;}}
       const now=performance.now(),position=camera.position,quat=camera.quaternion;
       const elapsed=now-lastTime, moved=lastPos.distanceToSquared(position)>.42**2||Math.abs(lastQ.dot(quat))<.9995;
       if(report.draws&&elapsed<(phone?105:45)&&!moved)return;
       if(report.draws&&elapsed<(phone?70:28))return;
       const target=renderer.getRenderTarget(),xr=renderer.xr.enabled,shadow=renderer.shadowMap.autoUpdate;
       try{original.call(this,renderer,scene,camera);report.draws++;lastTime=now;lastPos.copy(position);lastQ.copy(quat);}
       catch(e){
         renderer.xr.enabled=xr;renderer.shadowMap.autoUpdate=shadow;renderer.setRenderTarget(target);
         if(camera.viewport)renderer.state.viewport(camera.viewport);
         fallback('reflection render unavailable');
       }
     };
     group.add(mirror);stock.visible=false;mode=report.mode='reflection';report.target=[width,height];
   }catch(e){fallback('reflection creation unavailable');}
 });
 return {
  update(timePhase,state={}){
   phase=timePhase;moving=state.flowing===false?0:1;surge=state.surge?1:0;
   report.phase=phase;report.moving=moving;report.surge=surge;
   if(albedo&&mode==='texture')albedo.offset.set(eastward?-phase*.032:0,eastward?0:-phase*.032);
   if(mirror){const u=mirror.material.uniforms;u.flowPhase.value=phase;u.moving.value=moving;u.surge.value=surge;}
  },
  dispose(){
   if(disposed)return;disposed=true;report.disposed=true;
   if(mirror){mirror.removeFromParent();mirror.dispose();mirror.geometry.dispose();mirror=null;}
   stock.visible=true;stockMaterial.map=originalMap;stockMaterial.color.copy(originalColor);stockMaterial.roughness=originalRough;stockMaterial.emissive.copy(originalEmissive);stockMaterial.emissiveIntensity=originalEmissiveIntensity;
   albedo?.dispose();wash?.dispose();albedo=wash=null;
  }
 };
}
