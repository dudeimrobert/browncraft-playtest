// Art-only replacement of native Sluice hard rectangular current marks.
// Motion uses the native phase; no independent clock or story interpretation.
import {fieldFlags} from './field-art-flags.js';
import * as T from 'three';
export const currentFeedbackEnabled=()=>fieldFlags().get('fieldSluiceCurrentFeedback')==='1';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const fract=x=>x-Math.floor(x);
const hash=(i,j)=>fract(Math.sin(i*73.91+j*31.37+12.90)*19453.287);
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
function inkStroke(){
 const w=64,h=128,bytes=new Uint8Array(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=(x+.5)/w*2-1,v=(y+.5)/h;
  // Soft tapered edges, irregular center and two quieter flank fibers.
  const c=.14*Math.sin(v*8)+.09*Math.sin(v*19+1.3);
  const tap=Math.pow(Math.sin(Math.PI*v),.54);
  const width=.43*tap*(.86+.11*Math.sin(v*23));
  const body=Math.exp(-Math.pow((u-c)/Math.max(.012,width),2)*2.6);
  const flank=.18*Math.exp(-Math.pow((u-c-.26)/Math.max(.011,width*.45),2)*3);
  const grain=.68+.20*Math.sin(v*44+x*.19)+.12*hash(x,y);
  const fall=smooth(.01,.14,v)*(1-smooth(.81,.995,v))*(1-smooth(.78,.99,Math.abs(u)));
  const i=(y*w+x)*4;bytes[i]=bytes[i+1]=bytes[i+2]=255;
  bytes[i+3]=Math.round(255*clamp((body+flank)*grain*fall,0,1));
 }
 const t=new T.DataTexture(bytes,w,h);
 t.needsUpdate=true;t.magFilter=T.LinearFilter;t.minFilter=T.LinearFilter;
 return t;
}
export function mountSluiceCurrentFeedback(group,stock){
 if(!currentFeedbackEnabled())return null;
 const map=inkStroke(),geo=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
 const mat=new T.MeshBasicMaterial({map,color:0xd5debe,transparent:true,opacity:.52,depthWrite:false,side:T.FrontSide,toneMapped:true});
 const count=32, marks=new T.InstancedMesh(geo,mat,count);
 marks.name='Sluice | feathered river ink';marks.frustumCulled=false;
 marks.instanceMatrix.setUsage(T.DynamicDrawUsage);
 const original=stock.visible;
 const report={count,phase:0,state:'running',reduced:false,opacity:.52,disposed:false};
 group.userData.sluiceCurrentFeedback=report;
 const motion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
 // Native channel is between the two bank faces (x=-8 and 5).
 // Stay well off their long skirts, pass underneath native decks (depth test),
 // and leave the raised bypass water untouched. y=-.539 is only 11mm above the main river.
 const slots=Array.from({length:count},(_,i)=>({
  x:-5.40+hash(i,1)*7.68,z:hash(i,2),w:.17+hash(i,3)*.26,l:.65+hash(i,4)*1.16,
  yaw:(hash(i,5)-.5)*.16
 }));
 const ob=new T.Object3D();let disposed=false,lastPhase=NaN,lastStage='',lastReduced=null;
 function update(phase,state={}){
  if(disposed)return;
  // Stop takes precedence over shudder; shudder is not a separate cue.
  const stage=state.flowing===false?'still':state.surge?'surge':'running';
  const reduce=Boolean(motion?.matches);
  const p=reduce?0:phase;
  if(p===lastPhase&&stage===lastStage&&reduce===lastReduced)return;
  lastPhase=p;lastStage=stage;lastReduced=reduce;
  report.phase=p;report.state=stage;report.reduced=reduce;
  mat.opacity=report.opacity=stage==='still'?.25:stage==='surge'?.72:.52;
  for(let i=0;i<count;i++){
   const s=slots[i],f=fract(s.z+p*.046),edge=smooth(0,.07,f)*(1-smooth(.93,1,f));
   // No added moving current during the held beat, including static reduced-motion mode.
   // Surge changes apparent stroke length and strength without a strobe.
   const stretch=stage==='surge'?1.44:stage==='still'?.82:1;
   ob.position.set(s.x+Math.sin(p*.35+i*2.31)*.08,-.539,-22+f*43);
   ob.rotation.set(0,s.yaw,0);
   ob.scale.set(Math.max(.001,s.w*edge*(stage==='still'?.88:1)),1,Math.max(.001,s.l*edge*stretch));
   ob.updateMatrix();marks.setMatrixAt(i,ob.matrix);
  }
  marks.instanceMatrix.needsUpdate=true;
 }
 group.add(marks);stock.visible=false;update(0,{});
 return {update,dispose(){if(disposed)return;disposed=true;report.disposed=true;marks.removeFromParent();marks.dispose();geo.dispose();mat.dispose();map.dispose();stock.visible=original;}};
}
