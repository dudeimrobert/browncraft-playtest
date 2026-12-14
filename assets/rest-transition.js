// Shared, cancellable shelter transition. The world owns the actual rest action.
export const REST_TIMINGS=Object.freeze({
  standard:Object.freeze({apply:500,wake:970,done:1510}),
  reduced:Object.freeze({apply:70,wake:250,done:390})
});
const moods={
 tent:{kicker:'A’JOL CAMPGROUND',line:'Beyond the canvas, the swamp settles.',color:'#8f6238'},
 inn:{kicker:'THE LANTERN HOLD',line:'The lantern burns low below deck.',color:'#9b633f'}
};
export function playRestTransition(host,{kind,place,apply,done,doc=host.ownerDocument,timer=globalThis}){
 const theme=moods[kind]||moods.tent,reduce=doc.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const timing=reduce?REST_TIMINGS.reduced:REST_TIMINGS.standard;
 const node=doc.createElement('div');
 node.className='bc-rest-veil';node.dataset.phase='settling';
 node.style.setProperty('--rest-tint',theme.color);
 node.setAttribute('role','status');
 const card=doc.createElement('div');card.className='bc-rest-card';
 const icon=doc.createElement('div');icon.className='bc-rest-seal';icon.setAttribute('aria-hidden','true');
 icon.textContent=kind==='inn'?'✧':'☾';
 const kicker=doc.createElement('small');kicker.textContent=theme.kicker;
 const title=doc.createElement('strong');title.textContent=place;
 const caption=doc.createElement('span');caption.textContent=theme.line;
 card.append(icon,kicker,title,caption);node.append(card);host.append(node);
 let closed=false;
 const pending=[];
 const later=(ms,fn)=>pending.push(timer.setTimeout(()=>{if(!closed)fn();},ms));
 const finish=(completed=false)=>{
   if(closed)return;closed=true;
   for(const id of pending)timer.clearTimeout(id);
   node.remove();done?.(completed);
 };
 // Force one committed initial style so the transition also works on a fast frame.
 void node.offsetWidth;
 node.dataset.phase='sleep';
 later(timing.apply,()=>{try{apply();}catch(error){finish(false);throw error;}});
 later(timing.wake,()=>{caption.textContent='You wake rested.';node.dataset.phase='wake';});
 later(timing.done,()=>finish(true));
 return {cancel:()=>finish(false),node};
}
