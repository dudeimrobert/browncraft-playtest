// Mirrors the visible cue; no audio is required to solve the Sluice.
export function createDrownedSluiceAudio(){
 const win=globalThis,doc=win.document, AC=win.AudioContext||win.webkitAudioContext;
 if(!doc||!AC)return {update(){},dispose(){}};
 let ctx,bus,river,branch,closed=false,opening=false,prev={},state={},last='';
 const allowed=()=>{try{return localStorage.getItem('browncraft-sound-enabled')!=='0';}catch{return false;}};
 const gain=(dest,v=0)=>{const g=ctx.createGain();g.gain.value=v;g.connect(dest);return g;};
 const clear=(p,n,t=.06)=>{p.cancelScheduledValues(ctx.currentTime);p.setTargetAtTime(n,ctx.currentTime,t);};
 function creek(seed,filter,hz,seconds){
   const b=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*seconds),ctx.sampleRate),p=b.getChannelData(0);
   const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=gain(bus);let smooth=0;
   for(let i=0;i<p.length;i++){
     seed=(Math.imul(seed,1664525)+1013904223)>>>0;
     const w=seed/2147483648-1;smooth=(smooth+w*.065)*.964;
     p[i]=(filter==='lowpass'?smooth*3:w)*Math.min(1,i/128,(p.length-i-1)/128);
   }
   f.type=filter;f.frequency.value=hz;src.buffer=b;src.loop=true;src.connect(f);f.connect(g);src.start();return g.gain;
 }
 function knock(from,to,duration,intensity){
   const osc=ctx.createOscillator(),g=gain(bus,.0001),t=ctx.currentTime;
   osc.type='triangle';osc.frequency.setValueAtTime(from,t);
   osc.frequency.exponentialRampToValueAtTime(to,t+duration);
   g.gain.exponentialRampToValueAtTime(intensity,t+.023);
   g.gain.exponentialRampToValueAtTime(.0001,t+duration);
   osc.connect(g);osc.onended=()=>{osc.disconnect();g.disconnect();};osc.start(t);osc.stop(t+duration+.01);
 }
 function apply(noCue=false){
   if(!ctx||closed)return;
   const audible=allowed()&&!doc.hidden&&ctx.state==='running',flow=!!state.flowing;
   const sig=[audible,flow,!!state.surge,!!state.valve].join('/');
   if(sig!==last){
     last=sig;clear(bus.gain,audible?.78:0);
     clear(river,flow?(state.surge?.34:.19):0,flow?.20:.065);
     clear(branch,state.valve?.065:flow?.025:0,.14);
   }
   if(audible&&!noCue){
     if(state.shudder&&!prev.shudder)knock(132,64,.28,.035);
     if(state.gate&&!prev.gate)knock(93,57,.56,.026);
     if(state.latch&&!prev.latch)knock(480,260,.22,.018);
   }
   prev={shudder:state.shudder,gate:state.gate,latch:state.latch};
 }
 async function unlock(){
   if(closed||opening||!allowed()||ctx?.state==='running')return;
   opening=true;
   try {
     if(!ctx){ctx=new AC();bus=gain(ctx.destination);river=creek(34091,'lowpass',470,5.37);branch=creek(51077,'bandpass',1320,3.61);}
     if(ctx.state!=='running')await ctx.resume();
     apply(true);
   }catch{}finally{opening=false;}
 }
 const refresh=()=>apply(true);
 doc.addEventListener('pointerdown',unlock,true);doc.addEventListener('keydown',unlock,true);
 doc.addEventListener('visibilitychange',refresh);
 if(win.navigator?.userActivation?.isActive)void unlock();
 return {update(s){state=s||{};apply();},dispose(){closed=true;doc.removeEventListener('pointerdown',unlock,true);doc.removeEventListener('keydown',unlock,true);doc.removeEventListener('visibilitychange',refresh);if(ctx&&ctx.state!=='closed')ctx.close().catch(()=>{});}};
}
