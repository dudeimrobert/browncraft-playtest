import * as THREE from 'three';
export const RETRO_MODES=['off','soft','fine','chunky'];
export const normalizeRetro=value=>RETRO_MODES.includes(value)?value:'off';
// Fine and Chunky retain their original look. Soft scales with CSS viewport
// size rather than the device's pixel ratio. The floor keeps Soft sharper
// than Fine in small windows, without ever supersampling the viewport.
const APPEARANCE={
 soft:{levels:48,dither:.16,blend:.66},
 fine:{levels:23,dither:.45,blend:0},
 chunky:{levels:12,dither:.78,blend:0}
};
export function retroSize(mode,w,h){
  const width=Math.max(1,Number(w)||1),height=Math.max(1,Number(h)||1);
  const longest=Math.max(width,height);
  if(mode==='off')return [Math.round(width),Math.round(height)];
  const long=mode==='soft'?Math.min(longest,2304,Math.max(456,longest*.60)):Math.min(longest,mode==='chunky'?256:416);
  return width>=height?[Math.round(long),Math.max(1,Math.round(long*height/width))]:[Math.max(1,Math.round(long*width/height)),Math.round(long)];
}
export function makeRetroPass(){
 const target=new THREE.WebGLRenderTarget(1,1,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:false,depthBuffer:true});
 const stage=new THREE.Scene(), camera=new THREE.OrthographicCamera(-1,1,1,-1,0,2);camera.position.z=1;
 const quad=new THREE.PlaneGeometry(2,2);
 const mat=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:{
   source:{value:target.texture},grid:{value:new THREE.Vector2(1,1)},amount:{value:.45},levels:{value:23},blend:{value:0},exposure:{value:1}
 },vertexShader:'varying vec2 at; void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`
   varying vec2 at; uniform sampler2D source;uniform vec2 grid;uniform float amount;uniform float levels;uniform float blend;uniform float exposure;
   float bayer(vec2 p){return mod(2.0*p.x+3.0*p.y,4.0);}
   void main(){
     vec2 cell=floor(at*grid);
     // Exact texel centers retain the original clean block edges. Soft
     // admits some neighboring color to tame diagonal stair steps.
     vec2 uv=mix((cell+.5)/grid,at,blend);
     vec3 c=max(vec3(0.0),texture2D(source,uv).rgb)*exposure;
     c=clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.0,1.0);
     c=pow(c,vec3(1.0/2.2));
     float lum=dot(c,vec3(.2126,.7152,.0722));
     c=clamp(mix(vec3(lum),c,.91)+vec3(.024,.009,-.014),0.,1.);
     float threshold=(4.0*bayer(mod(cell,2.0))+bayer(mod(floor(cell*.5),2.0)))/16.;
     gl_FragColor=vec4(clamp(floor(c*levels+.5+amount*(threshold-.5))/levels,0.0,1.0),1.0);
   }`});
 stage.add(new THREE.Mesh(quad,mat));
 return {
   draw(renderer,scene,view,mode,w,h){
     const [x,y]=retroSize(mode,w,h);
     if(target.width!==x||target.height!==y)target.setSize(x,y);
     const style=APPEARANCE[mode]||APPEARANCE.fine;
     mat.uniforms.grid.value.set(x,y);
     mat.uniforms.levels.value=style.levels;
     mat.uniforms.amount.value=style.dither;
     mat.uniforms.blend.value=style.blend;
     mat.uniforms.exposure.value=renderer.toneMappingExposure||1;
     const previous=renderer.getRenderTarget();
     try{renderer.setRenderTarget(target);renderer.render(scene,view);}
     finally{renderer.setRenderTarget(previous);}
     renderer.render(stage,camera);
   },
   dispose(){target.dispose();quad.dispose();mat.dispose();}
 };
}
