import {fieldFlags} from './field-art-flags.js';
import * as T from 'three';
export function foundryFeedback(group,wheel){
 let previous,ctx;
 const opts=fieldFlags();
 const audio=opts.get('fieldGaugeSound')==='1';
 function unlock(){if(!audio||!group.parent||!window.AudioContext)return;ctx??=new AudioContext();if(ctx.state==='suspended')ctx.resume().catch(()=>{});}
 if(audio){window.addEventListener('pointerdown',unlock);window.addEventListener('keydown',unlock);}
 function release(){
  if(ctx?.state!=='running')return;
  for(const [delay,f,level,length] of [[0,86,.085,.52],[.14,139,.046,.42],[.76,58,.13,.63],[.77,288,.026,.32]]){
   const at=ctx.currentTime+delay,o=ctx.createOscillator(),g=ctx.createGain();
   o.type='triangle';o.frequency.setValueAtTime(f*1.22,at);o.frequency.exponentialRampToValueAtTime(f,at+.1);
   g.gain.setValueAtTime(.001,at);g.gain.linearRampToValueAtTime(level,at+.012);g.gain.exponentialRampToValueAtTime(.0001,at+length);
   o.connect(g).connect(ctx.destination);o.start(at);o.stop(at+length);
  }
  const b=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),d=b.getChannelData(0);
  for(let i=0;i<d.length;i++)d[i]=(Math.random()-.5)*Math.sin(Math.PI*i/d.length)**2*.14;
  const n=ctx.createBufferSource(),f=ctx.createBiquadFilter();n.buffer=b;f.type='bandpass';f.frequency.value=950;n.connect(f).connect(ctx.destination);n.start();
 }
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{t:{value:0},power:{value:0}},
 vertexShader:'varying vec2 v;uniform float t;void main(){v=uv;vec3 p=position;p.x+=sin(t*4.+uv.y*10.)*.054*uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
 fragmentShader:'varying vec2 v;uniform float t,power;void main(){float q=abs(v.x-.5+.08*sin(v.y*13.-t*4.));float a=(1.-smoothstep(.015,.11+.29*v.y,q))*(1.-v.y)*smoothstep(0.,.12,v.y);gl_FragColor=vec4(1.,.82,.55,a*power);}'});
 const shade=new T.Mesh(new T.PlaneGeometry(3.85,2.45),new T.ShaderMaterial({
 transparent:true,depthWrite:false,
 vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec2 v;void main(){vec2 a=abs(2.*v-1.);float d=length(a*a);gl_FragColor=vec4(.105,.047,.018,.61*(1.-smoothstep(.08,.94,d)));}'}));
 shade.rotation.x=-Math.PI/2;shade.position.set(-3.92,.017,-2.63);shade.visible=false;group.add(shade);
 const geo=new T.PlaneGeometry(.6,1.15,2,16),vents=new T.Group();group.add(vents);vents.visible=false;
 for(const s of [-1,1]){const v=new T.Mesh(geo,mat);v.position.set(-4+s*.788,4.55,-2.8);vents.add(v);}
 return {update(t,open,slow,age){
 const active=group.userData.foundry===true;
 shade.visible=active;const quiet=slow||window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const p=quiet||!active||!Number.isFinite(age)?1:Math.min(1,Math.max(0,age/.85));
 wheel.rotation.z=open?.76*p*p*(3-2*p):0;
 if(active&&previous===false&&open&&age<.4)release();
 previous=!!open;
 vents.visible=active&&!quiet&&(!open||age<1.2);
 mat.uniforms.t.value=t;mat.uniforms.power.value=open?.78*Math.max(0,1-age/1.2):.14+.06*Math.sin(t*4);
 },dispose(){window.removeEventListener('pointerdown',unlock);window.removeEventListener('keydown',unlock);ctx?.close();shade.removeFromParent();shade.geometry.dispose();shade.material.dispose();geo.dispose();mat.dispose();vents.removeFromParent();}};
}