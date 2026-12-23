import {fieldFlags} from './field-art-flags.js';
// Pass 39: the sound of stillness. Procedural sources, no downloads, no timers.
// The Sluice's existing state machine owns the timing. Nothing here can unlock a puzzle.
export const sluiceSoundLightEnabled=()=>fieldFlags().get('fieldSluiceSoundLightV3')==='1';
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const sites={
 river:[-1.0,2.5],runoff:[13.1,7.4],pressure:[-3.0,2.5],grove:[-15,-3],gate:[-3.4,2.5],latch:[6,10.5],drip:[12,0],timber:[-5.4,5.1],valve:[-7.1,7.8],brace:[-5,1.8]
};
function near(p,site,range){
 if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.z))return .6;
 return .13+.87*clamp(1-Math.hypot(p.x-site[0],p.z-site[1])/range)**1.35;
}
export function sluiceAcousticMix(state={},context={},enabled=true){
 const {position:p,inside=false,paused=false}=context;
 const live=enabled&&!paused&&state.flowing!==false;
 const atten=inside?.22:1;
 return {
   live,master:live?.72:0,
   river:atten*near(p,sites.river,30)*(state.surge?.34:state.gate?.22:.16)*(state.damV4&&!state.gate&&p?.x>-2.69?.18:1),
   runoff:atten*near(p,sites.runoff,17)*(state.damV4&&(!state.gate||state.openingProgress<.999)?0:state.valve?.12:state.damV4?0:.018),
   pressure:(inside?.12:1)*near(p,sites.pressure,13)*(state.gate?.012:state.surge?.11:.055),
   grove:(inside?.12:1)*near(p,sites.grove,30)*.035,
   timber:near(p,sites.timber,18)*(inside?.025:.033)
 };
}
export function createSluiceSoundV3(options={}){
 if(!sluiceSoundLightEnabled()&&!options.force)return null;
 const win=options.win??globalThis,doc=win.document,AC=options.AudioContext??win.AudioContext??win.webkitAudioContext;
 const debug={mode:'v3',ready:false,live:false,master:0,nodes:0,cues:0,disposed:false,silentTransitions:0,lastCue:null};
 if(!doc||!AC)return {update(){},dispose(){debug.disposed=true;},debug};
 const allowed=()=>{try{return win.localStorage.getItem('browncraft-sound-enabled')!=='0';}catch{return false;}};
 let ctx,bus,streams={},closed=false,opening=false,state={},spatial={},prev={},next={},seq=0,wasLive=false;
 const persistent=new Set(),voices=new Set();
 const own=n=>{persistent.add(n);return n;};
 const gain=(dest,v=0)=>{const g=own(ctx.createGain());g.gain.value=v;g.connect(dest);return g;};
 function target(p,n,t=.09){
  const now=ctx.currentTime;p.cancelScheduledValues(now);
  if(t===0)p.setValueAtTime(n,now);else p.setTargetAtTime(n,now,t);
 }
 function noiseStream(seed,type,freq,q,seconds){
  const b=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*seconds),ctx.sampleRate),p=b.getChannelData(0);
  let soft=0,previous=0;
  for(let i=0;i<p.length;i++){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;const w=seed/2147483648-1;
   soft=(soft+.065*w)*.965;const taper=Math.min(1,i/256,(p.length-i-1)/256);
   p[i]=(type==='lowpass'?soft*3:.58*w+.30*soft+.12*previous)*taper;previous=w;
  }
  // Start with muted channel; waveform is repeatable. Offset each stream to prevent lockstep.
  const src=own(ctx.createBufferSource()),f=own(ctx.createBiquadFilter()),g=gain(bus);
  f.type=type;f.frequency.value=freq;f.Q.value=q;src.buffer=b;src.loop=true;src.connect(f);f.connect(g);src.start();
  return {param:g.gain,last:0};
 }
 function oneShot(name,spec,site){
  // All transient signals are downstream of the same hard silence gate.
  if(!wasLive||closed||!ctx)return;
  const t=ctx.currentTime,where=(spatial.inside?.42:1)*near(spatial.position,sites[site]??sites.river,spec.range??20),duration=spec.duration;
  const osc=ctx.createOscillator(),g=ctx.createGain();let filter=null;
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.00011,where*spec.amp),t+Math.min(.045,duration*.25));g.gain.exponentialRampToValueAtTime(.0001,t+duration);
  osc.type=spec.wave??'sine';osc.frequency.setValueAtTime(spec.start,t);osc.frequency.exponentialRampToValueAtTime(Math.max(20,spec.end),t+duration);
  if(spec.filter){
   filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=spec.filter;osc.connect(filter);filter.connect(g);
  }else osc.connect(g);
  g.connect(bus);const voice={osc,g,filter};
  voices.add(voice);const cleanup=()=>{osc.disconnect();g.disconnect();filter?.disconnect();voices.delete(voice);};
  osc.onended=cleanup;osc.start(t);osc.stop(t+duration+.03);
  debug.cues++;debug.lastCue=name;
 }
 const cues={
  frog:{start:188,end:92,amp:.065,duration:.36,wave:'triangle',filter:360,range:28},
  drip:{start:750,end:285,amp:.030,duration:.12,range:12},
  chirp:{start:2510,end:2750,amp:.012,duration:.13,range:22},
  creak:{start:99,end:66,amp:.045,duration:.66,wave:'sawtooth',filter:170,range:17},
  chain:{start:390,end:230,amp:.038,duration:.14,wave:'triangle',filter:850,range:17},
  gate:{start:110,end:54,amp:.085,duration:.52,wave:'triangle',filter:280,range:18},
  valve:{start:260,end:155,amp:.06,duration:.27,wave:'triangle',filter:750,range:17},
  brace:{start:178,end:74,amp:.055,duration:.21,wave:'square',filter:250,range:16},
  latch:{start:510,end:310,amp:.045,duration:.18,wave:'triangle',filter:800,range:15}
 };
 function cue(name,site=name){oneShot(name,cues[name],site);}
 function period(a,b){const x=Math.sin(++seq*71.89+2.19)*31232.7;return a+(b-a)*(x-Math.floor(x));}
 function resetSchedule(){const t=ctx.currentTime;next={frog:t+period(.8,2.0),chirp:t+period(1.0,2.6),drip:t+period(.4,1.7),creak:t+period(2.1,4.2),chain:t+period(.13,.3)};}
 function stopVoices(){
  // On the missing beat, stop existing oscillators as well as muting all streams.
  for(const v of [...voices]){
   try{v.osc.stop(ctx.currentTime);}catch{}
   try{v.osc.disconnect();v.g.disconnect();v.filter?.disconnect();}catch{}
   voices.delete(v);
  }
 }
 function apply(noCue=false){
  if(!ctx||closed)return;
  const audible=allowed()&&!doc.hidden&&ctx.state==='running';
  const mix=sluiceAcousticMix(state,spatial,audible);
  if(mix.live!==wasLive){
   if(!mix.live){target(bus.gain,0,0);stopVoices();debug.silentTransitions++;}
   else {target(bus.gain,mix.master,.075);resetSchedule();}
   wasLive=mix.live;
  }
  debug.live=mix.live;debug.master=mix.master;
  for(const name of Object.keys(streams)){
   const s=streams[name],v=mix.live?mix[name]:0;
   if(Math.abs(s.last-v)>.003){s.last=v;target(s.param,v,mix.live?.14:0);}
  }
  if(mix.live&&!noCue){
   for(const [key,site] of [['brace','brace'],['valve','valve'],['latch','latch'],['gate','gate']]){
    if(state[key]&&!prev[key]){cue(key,site);if(key==='gate'||key==='valve')next.chain=ctx.currentTime+.18;}
   }
   const t=ctx.currentTime;
   for(const [name,site,a,b] of [['frog','grove',3.5,6.0],['chirp','grove',2.0,4.9],['drip','drip',1.1,3.2],['creak','timber',4,7.6]]){
    if(t>=next[name]){cue(name,site);next[name]=t+period(a,b);}
   }
   if(next.chain!==undefined&&t>=next.chain){
    if(state.gate&&!prev.gate||t<next.chain+.7)cue('chain','gate');
    delete next.chain;
   }
  }
  prev={brace:!!state.brace,valve:!!state.valve,gate:!!state.gate,latch:!!state.latch};
  debug.nodes=persistent.size+voices.size*2;
 }
 async function unlock(){
  if(closed||opening||!allowed()||ctx?.state==='running')return;
  opening=true;
  try{
   if(!ctx){
    ctx=new AC();bus=gain(ctx.destination,0);
    streams.river=noiseStream(34091,'lowpass',530,.6,4.73);
    streams.runoff=noiseStream(51077,'bandpass',1320,.54,3.65);
    streams.pressure=noiseStream(70011,'lowpass',145,.9,5.67);
    streams.grove=noiseStream(12003,'bandpass',2700,5.4,5.01);
    streams.timber=noiseStream(45101,'bandpass',220,2.1,4.39);
   }
   if(ctx.state!=='running')await ctx.resume();
   if(closed)return;
   debug.ready=ctx.state==='running';apply(true);
  }catch{}finally{opening=false;}
 }
 const refresh=()=>apply(true);
 // click bubbles after the game's preference button writes localStorage.
 // All sources exist only after a user gesture or a pre-activated browsing session.
 doc.addEventListener('pointerdown',unlock,true);doc.addEventListener('keydown',unlock,true);
 doc.addEventListener('click',unlock);doc.addEventListener('visibilitychange',refresh);
 win.addEventListener?.('storage',refresh);
 if(win.navigator?.userActivation?.isActive)void unlock();
 return {
  debug,
  update(s,context={}){state=s||{};spatial=context;apply();},
  dispose(){
   closed=true;doc.removeEventListener('pointerdown',unlock,true);doc.removeEventListener('keydown',unlock,true);doc.removeEventListener('click',unlock);doc.removeEventListener('visibilitychange',refresh);win.removeEventListener?.('storage',refresh);
   if(ctx&&ctx.state!=='closed'){target(bus.gain,0,0);stopVoices();for(const n of persistent){try{n.stop?.();}catch{}try{n.disconnect();}catch{}}ctx.close().catch(()=>{});}
   persistent.clear();debug.disposed=true;debug.live=false;debug.master=0;debug.nodes=0;
  }
 };
}
