// A convenience lock for diagnostic pages, not authorization. Netlify team
// protection remains the access control, and the individual URLs still work.
export const ADMIN_SESSION='browncraft:admin:v1';
const PIN_SHA256='866cf6ce0c5209505ff73ec603df870e4b40a94b61b751b5b26adf6428991ce4';
export const TOOL_GROUPS=Object.freeze([
 ['World and places',[
   ['editor','Realm Editor','Edit maps and collision. Export JSON for handoff.','./level-editor.html'],
   ['ajol','A’jol','Camp, training yard, forge and Wayfarer’s Tent.','./ajol-tour.html'],
   ['bayou','Bayou Bazaar','The Gullet, market stalls and Lantern Hold.','./bayou-tour.html'],
 ]],
 ['Combat and characters',[
   ['mage','Mage Effects','Review the six word combos in 3D.','./mage-lab.html'],
   ['rig','Imported Rig','Check the frog rig, poses and animation.','./rig-test.html'],
 ]],
]);
export async function matchesPin(pin,crypto=globalThis.crypto){
 if(!/^\d{4}$/.test(pin))return false;
 if(!crypto?.subtle)throw Error('Open the workshop from HTTPS or localhost.');
 const bytes=new TextEncoder().encode(pin);
 const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
 return actual===PIN_SHA256;
}
function init(doc){
 const $=id=>doc.getElementById(id), gate=$('locked'), app=$('workspace'), form=$('pin-form'), pin=$('pin'), error=$('pin-error');
 const mount=$('tool-mount'), full=$('tool-full'), lock=$('lock'), choices=new Map();
 let active=null;
 const tool=(tag,content,cls)=>{const e=doc.createElement(tag);e.textContent=content;if(cls)e.className=cls;return e;};
 const persist=open=>{try{if(open)sessionStorage.setItem(ADMIN_SESSION,'open');else sessionStorage.removeItem(ADMIN_SESSION);}catch{/* tab storage may be unavailable */}};
 let unlocked=false;try{unlocked=sessionStorage.getItem(ADMIN_SESSION)==='open';}catch{}
 function renderAuth(focus=true){gate.hidden=unlocked;app.hidden=!unlocked;if(focus)(unlocked?choices.values().next().value:pin)?.focus();}
 function select(row,button){
  if(!unlocked||row[0]===active)return;
  active=row[0];const [,name,desc,url]=row;
  for(const [id,b] of choices)b.setAttribute('aria-pressed',String(id===active));
  $('tool-title').textContent=name;$('tool-desc').textContent=desc;
  full.href=url;full.hidden=false;
  const frame=doc.createElement('iframe');frame.title=name;frame.src=url;frame.allow='fullscreen';
  mount.replaceChildren(frame);
 }
 const groups=doc.createDocumentFragment();
 for(const [name,rows] of TOOL_GROUPS){
  const section=tool('section','','group');section.append(tool('h2',name));
  const buttons=tool('div','','choices');
  for(const row of rows){
    const b=tool('button','','choice');b.type='button';b.setAttribute('aria-pressed','false');
    b.append(tool('strong',row[1]),tool('small',row[2]));b.onclick=()=>select(row,b);
    choices.set(row[0],b);buttons.append(b);
  }
  section.append(buttons);groups.append(section);
 }
 $('tool-list').after(groups);
 form.addEventListener('submit',async e=>{
  e.preventDefault();const submit=form.querySelector('button');if(submit.disabled)return;
  submit.disabled=true;error.hidden=true;pin.removeAttribute('aria-invalid');
  try{
   if(await matchesPin(pin.value)){
    unlocked=true;persist(true);pin.value='';renderAuth();
   }else{
    error.textContent='That PIN didn’t match.';error.hidden=false;pin.setAttribute('aria-invalid','true');pin.select();
   }
  }catch(e){error.textContent=e.message;error.hidden=false;}
  finally{submit.disabled=false;}
 });
 lock.onclick=()=>{
  unlocked=false;persist(false);active=null;mount.replaceChildren();full.hidden=true;full.removeAttribute('href');
  $('tool-title').textContent='Nothing open';$('tool-desc').textContent='Choose a tool to begin.';
  for(const b of choices.values())b.setAttribute('aria-pressed','false');
  renderAuth();
 };
 renderAuth(false);
}
if(typeof document!=='undefined')init(document);
