import * as THREE from 'three';
export const RETRO_MODES=['off','fine','chunky'];
export const normalizeRetro=value=>RETRO_MODES.includes(value)?value:'off';
export function retroSize(mode,w,h){
  const width=Math.max(1,Number(w)||1),height=Math.max(1,Number(h)||1);
  const long=Math.min(Math.max(width,height),mode==='chunky'?256:416);
  return width>=height?[Math.round(long),Math.max(1,Math.round(long*height/width))]:[Math.max(1,Math.round(long*width/height)),Math.round(long)];
}
export function makeRetroPass(){
 const target=new THREE.WebGLRenderTarget(1,1,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,generateMipmaps:false,depthBuffer:true});
 const stage=new THREE.Scene(), camera=new THREE.OrthographicCamera(-1,1,1,-1,0,2);camera.position.z=1;
 const quad=new THREE.PlaneGeometry(2,2);
 const mat=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:{
   source:{value:target.texture},grid:{value:new THREE.Vector2(1,1)},amount:{value:.45},levels:{value:23},exposure:{value:1}
 },vertexShader:'varying vec2 at; void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`
   varying vec2 at; uniform sampler2D source;uniform vec2 grid;uniform float amount;uniform float levels;uniform float exposure;
   float bayer(vec2 p){return mod(2.0*p.x+3.0*p.y,4.0);}
   void main(){
     vec2 cell=floor(at*grid);
     vec3 c=max(vec3(0.0),texture2D(source,(cell+.5)/grid).rgb)*exposure;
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
     mat.uniforms.grid.value.set(x,y);mat.uniforms.levels.value=mode==='chunky'?12:23;
     mat.uniforms.amount.value=mode==='chunky'?.78:.45;mat.uniforms.exposure.value=renderer.toneMappingExposure||1;
     const previous=renderer.getRenderTarget();
     try{renderer.setRenderTarget(target);renderer.render(scene,view);}
     finally{renderer.setRenderTarget(previous);}
     renderer.render(stage,camera);
   },
   dispose(){target.dispose();quad.dispose();mat.dispose();}
 };
}
