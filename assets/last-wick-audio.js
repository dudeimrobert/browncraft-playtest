// Mirrors the lamps and flues. Nothing at the refuge needs sound to be solved.
export function createLastWickAudio(){
 const win=globalThis,doc=win.document,AC=win.AudioContext||win.webkitAudioContext;
 if(!doc||!AC)return {update(){},dispose(){}};
 let ctx,bus,roar,draw,hearth,closed=false,opening=false,prev=null,cur=null;
 const allowed=()=>{try{return localStorage.getItem('browncraft-sound-enabled')!=='0';}catch{return false;}};
 const to=(p,n,t=.09)=>{p.cancelScheduledValues(ctx.currentTime);p.setTargetAtTime(n,ctx.currentTime,t);};
 function bed(seed,type,hz,q,seconds){
  const b=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*seconds),ctx.sampleRate),p=b.getChannelData(0);let s=0;
  for(let i=0;i<p.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;s=(s+(seed/2147483648-1)*.07)*.965;p[i]=s*3*Math.min(1,i/256,(p.length-i-1)/256);}
  const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();
  f.type=type;f.frequency.value=hz;f.Q.value=q;g.gain.value=0;src.buffer=b;src.loop=true;src.connect(f);f.connect(g);g.connect(bus);src.start();return g.gain;
 }
 function knock(from,dest,len,vol){
  const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;o.type='triangle';
  o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(dest,t+len);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+len);
  o.connect(g);g.connect(bus);o.onended=()=>{o.disconnect();g.disconnect();};o.start(t);o.stop(t+len+.01);
 }
 function apply(quiet=false){
  if(!ctx||closed||!cur)return;
  const on=allowed()&&!doc.hidden&&ctx.state==='running';
  const sig=[on,cur.phase,cur.near].join('/');
  if(sig!==prev?.sig){
   to(bus.gain,on?.75:0,.05);
   to(roar,cur.phase==='surge'?.34:cur.phase==='push'?.23:.02,cur.phase==='surge'?.07:.2);
   to(draw,cur.phase==='draw'?.24:0,cur.phase==='draw'?.3:.05);to(hearth,cur.near?.05:.012,.4);
  }
  if(on&&!quiet&&prev){
   if(cur.vent&&!prev.vent)knock(150,58,.42,.05);
   if(cur.tray&&!prev.tray)knock(360,240,.16,.03);
   if(cur.lamp&&!prev.lamp){knock(520,780,.3,.022);knock(96,52,.6,.035);}
  }
  prev={...cur,sig};
 }
 async function unlock(){
  if(closed||opening||!allowed()||ctx?.state==='running')return;opening=true;
  try{
   if(!ctx){ctx=new AC();bus=ctx.createGain();bus.gain.value=0;bus.connect(ctx.destination);roar=bed(9127,'lowpass',310,.4,5.1);draw=bed(4421,'bandpass',760,1.6,3.7);hearth=bed(771,'bandpass',1900,.8,4.3);}
   if(ctx.state!=='running')await ctx.resume();if(closed){ctx.close().catch(()=>{});return;}apply(true);
  }catch{}finally{opening=false;}
 }
 const refresh=()=>apply(true);
 doc.addEventListener('pointerdown',unlock,true);doc.addEventListener('keydown',unlock,true);doc.addEventListener('visibilitychange',refresh);
 if(win.navigator?.userActivation?.isActive)void unlock();
 return {update(s){cur=s;apply();},dispose(){closed=true;doc.removeEventListener('pointerdown',unlock,true);doc.removeEventListener('keydown',unlock,true);doc.removeEventListener('visibilitychange',refresh);if(ctx&&ctx.state!=='closed')ctx.close().catch(()=>{});}};
}
