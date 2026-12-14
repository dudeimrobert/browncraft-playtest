import {books,recipeFor} from './mage-recipes.js';
import {wordArt} from './mage-word-art.js';
let index=0;
const markup=Object.entries(books).map(([school,book])=>`<section class="mage-school" data-school="${school}" aria-label="${school}"><div class="mage-tab">${school}</div><div class="mage-words">${book.words.map(w=>`<button type="button" data-word="${w}" aria-pressed="false"><span class="mage-icon">${wordArt(w)}</span><strong>${w}</strong><kbd>${++index}</kbd></button>`).join('')}</div></section>`).join('');
export function buildMageTray(host){
  const note='<div class="mage-note" aria-live="polite"></div>';
  const flask='<button type="button" class="mage-flask">Flask <span>0</span></button>';
  const rail=host.classList.contains('mage-rail');
  host.innerHTML='<div class="mage-shell"><div class="mage-handle" aria-hidden="true"></div><div class="mage-spine" aria-hidden="true"></div><div class="mage-deck"><div class="mage-caption"><b>First Words of the Bog</b><span class="mage-pressure"></span></div><div class="mage-schools">'+markup+'</div>'+(rail?'<div class="mage-footer">'+note+flask+'</div>':note)+'</div><div class="mage-grille" aria-hidden="true"></div></div>'+(rail?'':flask);
}
const write=(el,s)=>{if(el.textContent!==s)el.textContent=s;};
export function renderMageTray(host,s){
  if(!host.firstElementChild)buildMageTray(host);
  const first=s.mageWord||'', pressure=s.magePressure||0, ward=s.mageWard||0;
  write(host.querySelector('.mage-pressure'),'●'.repeat(pressure)+'○'.repeat(3-pressure)+(ward?' · Ward '+ward:''));
  host.querySelector('.mage-pressure').setAttribute('aria-label',pressure+' of 3 Pressure'+(ward?', ward '+ward:''));
  write(host.querySelector('.mage-note'),first?first+' + …':host.classList.contains('mage-rail')?'Pick two words':'Pick two words to cast');
  const flask=host.querySelector('.mage-flask');
  write(flask.querySelector('span'),String(s.flasks??0));flask.disabled=!s.flasks||s.hp<=0;
  for(const b of host.querySelectorAll('[data-word]')){
    const w=b.dataset.word,r=first?recipeFor(first,w):null,cd=r?(s.mageCooldowns?.[r.name]||0):0;
    b.disabled=s.hp<=0||!!(first&&w!==first&&!r);
    b.setAttribute('aria-pressed',String(first===w));b.classList.toggle('pair',!!r);b.classList.toggle('mage-cooling',cd>0);
    b.title=r?r.name+(cd>0?' · '+Math.ceil(cd)+'s':'')+', '+r.description:w;
  }
}
