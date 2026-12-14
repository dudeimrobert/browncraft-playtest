import assert from 'node:assert/strict';
import {playRestTransition,REST_TIMINGS} from '../assets/rest-transition.js';
function scene(reduce){
 let now=0,next=0;const callbacks=new Map();
 function el(tag){
   return {tag,children:[],dataset:{},style:{setProperty(){}},
     setAttribute(key,val){this[key]=val;},
     append(...kids){this.children.push(...kids);kids.forEach(k=>k.container=this);},
     remove(){if(this.container)this.container.children=this.container.children.filter(x=>x!==this);}};
 }
 const timer={
  setTimeout(fn,delay){callbacks.set(++next,{fn,t:now+delay});return next;},
  clearTimeout(id){callbacks.delete(id);},
  advance(t){
   assert.ok(t>=now);
   for(const [id,job] of [...callbacks])if(job.t<=t&&callbacks.delete(id)){now=job.t;job.fn();}
   now=t;
  }
 };
 const doc={createElement:el,defaultView:{matchMedia:()=>({matches:reduce})}};
 const host=el('host');host.ownerDocument=doc;
 return {host,timer};
}
for(const [kind,place,reduced] of [['tent','Wayfarer’s Tent',false],['inn','Reed Room',true]]){
 const {host,timer}=scene(reduced),times=REST_TIMINGS[reduced?'reduced':'standard'],seen=[];
 const r=playRestTransition(host,{kind,place,timer,apply:()=>seen.push('heal'),done:ok=>seen.push(ok)});
 assert.equal(r.node.role,'status');
 assert.equal(r.node.dataset.phase,'sleep');
 assert.equal(r.node.children[0].children[2].textContent,place);
 timer.advance(times.apply-1);assert.deepEqual(seen,[]);
 timer.advance(times.apply);assert.deepEqual(seen,['heal']);
 timer.advance(times.wake);assert.equal(r.node.dataset.phase,'wake');
 timer.advance(times.done);assert.deepEqual(seen,['heal',true]);assert.equal(host.children.length,0);
 r.cancel();assert.deepEqual(seen,['heal',true]);
}
{
 const {host,timer}=scene(false),seen=[];
 const r=playRestTransition(host,{kind:'inn',place:'Stillwater Room',timer,apply:()=>seen.push('heal'),done:ok=>seen.push(ok)});
 r.cancel();timer.advance(3000);
 assert.deepEqual(seen,[false]);assert.equal(host.children.length,0);
}
console.log('PASS: sheltered rest fades and applies once, reduced motion honors its timing, cancellation never heals.');
