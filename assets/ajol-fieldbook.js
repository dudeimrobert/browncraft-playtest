export const NOTES_LIMIT=1200;
export const AJOL_FOLIOS=Object.freeze([
  {title:'The Brownwell',text:'Follow the roads to the center of A’jol. The Brownwell is where travelers return to grow stronger. Rest at the camp before the next crossing.'},
  {title:'Three movements of the Brown',text:'Pressure gathers. Release sends it out. Return brings it back into the cycle. A Mage who learns to hold, spend, and redirect that force has more than one answer to a fight.'},
  {title:'Through the Pootal',text:'The Pootal leads out of A’jol. A defeated guardian leaves a fragment behind. When the passage has worn you down, come back to the hub before moving on.'},
]);
export function createFieldNotes(profileId,storage=null) {
  const key=profileId==null?null:'browncraft-ajol-notes-v1:'+encodeURIComponent(profileId);
  let memory='';
  return {
    ephemeral:key==null||!storage,
    load:()=>key&&storage?String(storage.getItem(key)??'').slice(0,NOTES_LIMIT):memory,
    save:value=>{
      if(typeof value!=='string'||value.length>NOTES_LIMIT)throw new RangeError('These notes are too long.');
      if(key&&storage)storage.setItem(key,value);else memory=value;
    }
  };
}
export function createAjolFieldbook({notes,onOpen,onClose,doc=globalThis.document}={}){
  let dialog,active=false,focusBefore;
  const q=s=>dialog.querySelector(s);
  const status=t=>{q('.field-status').textContent=t;};
  function close(){
    if(!active)return;
    active=false;dialog.close();onClose?.();
    if(focusBefore?.isConnected&&!focusBefore.hidden)focusBefore.focus();
  }
  function initialize(){
    if(dialog)return;
    if(!doc.getElementById('ajol-fieldbook-css')){
      const css=doc.createElement('link');css.id='ajol-fieldbook-css';css.rel='stylesheet';css.href=new URL('./ajol-fieldbook.css',import.meta.url).href;doc.head.append(css);
    }
    dialog=doc.createElement('dialog');dialog.className='ajol-fieldbook';dialog.setAttribute('aria-labelledby','ajol-field-title');
    dialog.innerHTML=`<button type="button" class="field-close" aria-label="Close fieldbook">×</button>
      <p class="field-kicker">A’JOL · WAYFARER’S TENT</p><h2 id="ajol-field-title"></h2>
      <div class="field-shelf" hidden><nav aria-label="Field library volumes"></nav><article><h3></h3><p></p></article></div>
      <form class="field-desk" hidden><label for="ajol-journal">Journey notes</label>
      <p class="field-help"></p><textarea id="ajol-journal" aria-describedby="ajol-notes-help" maxlength="${NOTES_LIMIT}" rows="5"></textarea>
      <p id="ajol-notes-help">Closing discards unsaved edits.</p><button type="submit">Save notes</button></form>
      <p class="field-status" role="status" aria-live="polite"></p>`;
    q('.field-close').onclick=close;
    dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
    dialog.addEventListener('keydown',e=>e.stopPropagation());
    dialog.addEventListener('click',e=>{if(e.target===dialog)close();});
    const nav=q('nav');
    AJOL_FOLIOS.forEach((folio,i)=>{
      const b=doc.createElement('button');b.type='button';b.textContent=folio.title;b.onclick=()=>showFolio(i);nav.append(b);
    });
    q('textarea').oninput=()=>status('Not yet saved.');
    q('form').onsubmit=e=>{e.preventDefault();try{notes.save(q('textarea').value);status('Notes saved.');}catch{status('Could not save on this device. Your edits are still here.');}};
    doc.body.append(dialog);
  }
  function showFolio(i){
    const f=AJOL_FOLIOS[i];q('article h3').textContent=f.title;q('article p').textContent=f.text;
    [...q('nav').children].forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)));
  }
  function open(page){
    if(active||!['library','desk'].includes(page))return false;
    initialize();const desk=page==='desk';
    q('h2').textContent=desk?'The writing desk':'Field library';
    q('.field-desk').hidden=!desk;q('.field-shelf').hidden=desk;status('');
    if(desk){
      q('.field-help').textContent=notes.ephemeral?'Tour notes are kept only until you reload.':'Notes stay in this browser with this character.';
      try{q('textarea').value=notes.load();}catch{q('textarea').value='';status('Saved notes could not be loaded.');}
    }else showFolio(0);
    focusBefore=doc.activeElement;dialog.showModal();active=true;onOpen?.();q('.field-close').focus();return true;
  }
  return {open,close,destroy(){close();dialog?.remove();dialog=null;}};
}
