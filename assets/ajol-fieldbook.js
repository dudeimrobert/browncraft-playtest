import {canReadSealedNote,fetchSealedNote,SEALED_NOTE} from './library-seal.js';
import {PUBLIC_FIELD_FOLIO} from './library-public-folio.js';
export const NOTES_LIMIT=1200;
export const AJOL_FOLIOS=Object.freeze([
  {title:'The Brownwell',text:'Follow the roads to the center of A’jol. The Brownwell is where travelers return to grow stronger. Rest at the camp before the next crossing.'},
  {title:'Three movements of the Brown',text:'Pressure gathers. Release sends it out. Return brings it back into the cycle. A Mage who learns to hold, spend, and redirect that force has more than one answer to a fight.'},
  {title:'Through the Pootal',text:'The Pootal leads out of A’jol. A defeated guardian leaves a fragment behind. When the passage has worn you down, come back to the hub before moving on.'},
]);
const LEGACY_ID='earlier-note';
const normalizeDate=value=>{
  const when=new Date(value);
  if(!Number.isFinite(when.getTime()))throw new RangeError('The entry could not be dated.');
  return when.toISOString();
};

// Each save gets its own record. A second browser tab can append without
// rewriting another tab's entries or risking the old single-note key.
export function createFieldNotes(profileId,storage=null,{now=()=>new Date(),uuid=()=>globalThis.crypto?.randomUUID?.()??(Date.now()+'-'+Math.random().toString(36).slice(2))}={}) {
  const encoded=profileId==null?null:encodeURIComponent(profileId);
  const ephemeral=encoded==null||!storage;
  const legacyKey='browncraft-ajol-notes-v1:'+encoded;
  const prefix='browncraft-ajol-journal-v2:'+encoded+':';
  let serial=0;
  const memory=[];
  function list(){
    if(ephemeral)return memory.slice().reverse().map(entry=>({...entry}));
    const entries=[];
    for(let i=0;i<storage.length;i++){
      const key=storage.key(i);
      if(!key?.startsWith(prefix))continue;
      const raw=storage.getItem(key);
      if(raw==null)continue; // Another tab might have cleared browser data.
      try{
        const record=JSON.parse(raw), id=key.slice(prefix.length);
        if(!record||record.id!==id||typeof record.text!=='string'||!record.text.trim()||record.text.length>NOTES_LIMIT||typeof record.createdAt!=='string')continue;
        entries.push({id,text:record.text,createdAt:normalizeDate(record.createdAt)});
      }catch{/* Leave malformed entries untouched. Good entries are still readable. */}
    }
    entries.sort((a,b)=>b.createdAt.localeCompare(a.createdAt)||b.id.localeCompare(a.id));
    const earlier=storage.getItem(legacyKey);
    if(earlier?.trim())entries.push({id:LEGACY_ID,text:earlier,createdAt:null});
    return entries;
  }
  return {
    ephemeral,
    list,
    load:()=>list()[0]?.text||'',
    save:value=>{
      if(typeof value!=='string'||value.length>NOTES_LIMIT)throw new RangeError('These notes are too long.');
      if(!value.trim())throw new RangeError('Write something before saving.');
      const createdAt=normalizeDate(now());
      // The suffix provides stable ordering on a single desk and independent
      // IDs in other tabs, including saves with the same timestamp.
      const order=String(++serial).padStart(12,'0');
      const unique=ephemeral?'tour':uuid();
      const entry={id:order+'-'+unique,createdAt,text:value};
      if(ephemeral)memory.push(entry);else{
        const key=prefix+entry.id;
        if(storage.getItem(key)!=null)throw new Error('This entry could not be saved without replacing another.');
        storage.setItem(key,JSON.stringify(entry));
      }
      return {...entry};
    },
  };
}
const journalDate=new Intl.DateTimeFormat(undefined,{dateStyle:'medium',timeStyle:'short'});
const entryLabel=entry=>entry.createdAt?journalDate.format(new Date(entry.createdAt)):'Earlier note (date unavailable)';
function safeLibraryUrl(value){
  try{
    const url=new URL(value);
    if(url.protocol==='https:'&&!url.username&&!url.password)return url.href;
  }catch{/* Keep the fallback folios if no valid library link was configured. */}
  return null;
}
export function createAjolFieldbook({notes,libraryUrl,getLibraryProgress,onOpen,onClose,doc=globalThis.document}={}){
  const libraryHref=safeLibraryUrl(libraryUrl);
  let dialog,active=false,focusBefore,draft='',selectedEntry=null,entries=[],readingSeal=null;
  const q=s=>dialog.querySelector(s);
  const status=t=>{q('.field-status').textContent=t;};
  function close(){
    if(!active)return;
    active=false;clearSeal();dialog.close();onClose?.();
    if(focusBefore?.isConnected&&!focusBefore.hidden)focusBefore.focus();
  }
  function initialize(){
    if(dialog)return;
    if(!doc.getElementById('ajol-fieldbook-css')){
      const css=doc.createElement('link');css.id='ajol-fieldbook-css';css.rel='stylesheet';css.href=new URL('./ajol-fieldbook.css?v=sealed-notes-1',import.meta.url).href;doc.head.append(css);
    }
    dialog=doc.createElement('dialog');dialog.className='ajol-fieldbook';dialog.setAttribute('aria-labelledby','ajol-field-title');
    dialog.innerHTML=`<button type="button" class="field-close" aria-label="Close fieldbook">×</button>
      <p class="field-kicker">A’JOL · WAYFARER’S TENT</p><h2 id="ajol-field-title"></h2>
      <div class="field-shelf" hidden><nav aria-label="Field library volumes"></nav><article><h3></h3><p></p></article></div>
      <section class="field-library" aria-label="The Flushed Library" hidden>
        <div class="field-codex" hidden>
          <article aria-labelledby="field-folio-title">
            <p class="field-kicker">FIELD NOTES FROM THE THREE REACHES · FOLIO 8</p>
            <h3 id="field-folio-title"></h3><div class="field-public-prose"></div>
            <aside class="field-seal" aria-label="Sealed note">
              <h4>Sealed note</h4><p class="field-seal-status" role="status"></p>
              <button class="field-unseal" type="button" hidden>Read sealed note</button>
              <p class="field-sealed-prose" hidden></p>
            </aside>
          </article>
        </div>
        <p>Read the Annals and browse the rest of the collection in the Flushed Library.</p>
        <a class="field-library-link" target="_blank" rel="noopener noreferrer" aria-describedby="ajol-library-tab">Open the Flushed Library</a>
        <p id="ajol-library-tab">Opens in a new tab. Your place in A’jol stays here.</p>
      </section>
      <section class="field-journal" aria-label="Journey journal" hidden>
        <p class="field-help"></p>
        <div class="field-journal-switch" aria-label="Journal views">
          <button type="button" class="field-write" aria-controls="ajol-entry-editor">New entry</button>
          <button type="button" class="field-history" aria-controls="ajol-entry-archive">Past entries</button>
        </div>
        <form id="ajol-entry-editor" class="field-desk">
          <label for="ajol-journal">Journey notes</label>
          <textarea id="ajol-journal" aria-describedby="ajol-notes-help" maxlength="${NOTES_LIMIT}" rows="5"></textarea>
          <p id="ajol-notes-help">Every save adds a dated entry. Past entries stay as written.</p>
          <button type="submit">Save entry</button>
        </form>
        <section id="ajol-entry-archive" class="field-archive" aria-label="Past journal entries" hidden>
          <p class="field-empty">No entries yet.</p>
          <ol class="field-entries" aria-label="Dated entries"></ol>
          <article class="field-entry" hidden><h3></h3><p></p></article>
        </section>
      </section>
      <p class="field-status" role="status" aria-live="polite"></p>`;
    q('.field-close').onclick=close;
    dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
    dialog.addEventListener('keydown',e=>e.stopPropagation());
    dialog.addEventListener('click',e=>{if(e.target===dialog)close();});
    if(getLibraryProgress){
      q('.field-codex').hidden=false;
      q('#field-folio-title').textContent=PUBLIC_FIELD_FOLIO.title;
      for(const text of PUBLIC_FIELD_FOLIO.p){
        const p=doc.createElement('p');p.textContent=text;q('.field-public-prose').append(p);
      }
      q('.field-unseal').onclick=unseal;
    }
    const nav=q('nav');
    if(libraryHref)q('.field-library-link').href=libraryHref;
    AJOL_FOLIOS.forEach((folio,i)=>{
      const b=doc.createElement('button');b.type='button';b.textContent=folio.title;b.onclick=()=>showFolio(i);nav.append(b);
    });
    q('.field-write').onclick=()=>showJournal('write',true);
    q('.field-history').onclick=()=>showJournal('history',true);
    const textarea=q('textarea');
    textarea.oninput=()=>{
      draft=textarea.value;
      status(draft.trim()?'Not yet saved.':'');
    };
    q('form').onsubmit=e=>{
      e.preventDefault();
      if(!textarea.value.trim()){
        status('Write something before saving.');
        textarea.focus();
        return;
      }
      try{
        const saved=notes.save(textarea.value);
        draft='';textarea.value='';
        selectedEntry=saved.id;
        // Keep a copy of the confirmed save visible even if a storage read fails.
        entries=[saved,...entries];
        loadEntries();
        status('Entry saved · '+entryLabel(saved)+'.');
      }catch{status('Could not save on this device. Your edits are still here.');}
    };
    doc.body.append(dialog);
  }
  function clearSeal(){
    readingSeal?.abort();readingSeal=null;
    const prose=q('.field-sealed-prose');prose.hidden=true;prose.textContent='';
  }
  function refreshSeal(){
    clearSeal();
    if(!getLibraryProgress)return;
    const unlocked=canReadSealedNote(SEALED_NOTE,getLibraryProgress());
    q('.field-seal-status').textContent=unlocked?'Your discoveries have lifted the seal.':'This note opens after your character brings back evidence from two different reaches.';
    const button=q('.field-unseal');button.hidden=!unlocked;button.disabled=false;
  }
  async function unseal(){
    const progress=getLibraryProgress();
    if(!canReadSealedNote(SEALED_NOTE,progress)||readingSeal)return;
    const controller=new AbortController();readingSeal=controller;
    const button=q('.field-unseal');button.disabled=true;
    q('.field-seal-status').textContent='Checking the archive…';
    const result=await fetchSealedNote({progress,signal:controller.signal});
    if(!active||readingSeal!==controller)return;
    readingSeal=null;button.disabled=false;
    if(result.status!=='open'||!canReadSealedNote(SEALED_NOTE,getLibraryProgress())){
      q('.field-seal-status').textContent='The sealed page isn’t available from the archive right now.';
      return;
    }
    const prose=q('.field-sealed-prose');
    prose.textContent=result.text;prose.hidden=false;
    q('.field-seal-status').textContent='Note unsealed.';
    button.hidden=true;
  }
  function showFolio(i){
    const f=AJOL_FOLIOS[i];q('.field-shelf article h3').textContent=f.title;q('.field-shelf article p').textContent=f.text;
    [...q('nav').children].forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)));
  }
  function loadEntries(){
    try{entries=notes.list();}catch{
      status('Saved entries could not be loaded.');
    }
    q('.field-history').textContent='Past entries'+(entries.length?' ('+entries.length+')':'');
  }
  function renderEntries(){
    const list=q('.field-entries'), detail=q('.field-entry');
    const current=entries.find(e=>e.id===selectedEntry)||entries[0];
    selectedEntry=current?.id??null;
    q('.field-empty').hidden=entries.length>0;
    detail.hidden=!current;
    list.replaceChildren();
    for(const entry of entries){
      const li=doc.createElement('li'),b=doc.createElement('button');
      const label=doc.createElement(entry.createdAt?'time':'span');
      const excerpt=doc.createElement('span');
      label.textContent=entryLabel(entry);
      if(entry.createdAt)label.dateTime=entry.createdAt;
      excerpt.className='field-excerpt';
      excerpt.textContent=entry.text.trim().split(/\s+/).join(' ').slice(0,90);
      b.type='button';b.dataset.entry=entry.id;
      b.setAttribute('aria-pressed',String(entry.id===selectedEntry));
      b.onclick=()=>{
        selectedEntry=entry.id;
        showEntry(entry);
        for(const el of list.querySelectorAll('button'))el.setAttribute('aria-pressed',String(el===b));
      };
      b.append(label,excerpt);li.append(b);list.append(li);
    }
    if(current)showEntry(current);
  }
  function showEntry(entry){
    q('.field-entry h3').textContent=entryLabel(entry);
    q('.field-entry p').textContent=entry.text;
  }
  function showJournal(view,refresh=false){
    const history=view==='history';
    q('.field-desk').hidden=history;q('.field-archive').hidden=!history;
    q('.field-write').setAttribute('aria-pressed',String(!history));
    q('.field-history').setAttribute('aria-pressed',String(history));
    if(history){if(refresh)loadEntries();renderEntries();}
  }
  function open(page){
    if(active||!['library','desk'].includes(page))return false;
    initialize();const desk=page==='desk';
    q('h2').textContent=desk?'The writing desk':getLibraryProgress?'The Flushed Library':'Field library';
    q('.field-journal').hidden=!desk;q('.field-shelf').hidden=desk||!!libraryHref;q('.field-library').hidden=desk||!libraryHref;status('');
    if(desk){
      q('.field-help').textContent=notes.ephemeral?'Tour entries disappear when you reload.':'Your journal stays in this browser with this character.';
      q('textarea').value=draft;showJournal('write');loadEntries();
    }else if(!libraryHref)showFolio(0);
    if(!desk)refreshSeal();
    focusBefore=doc.activeElement;dialog.showModal();active=true;onOpen?.();q('.field-close').focus();return true;
  }
  return {open,close,destroy(){close();dialog?.remove();dialog=null;}};
}
