export const AJOL_CRAYON_MAP_URL = new URL('./ajol/wayfarer-map-crayon.webp', import.meta.url).href;
const STYLE_URL = new URL('./ajol-crayon-map.css', import.meta.url).href;
const ALT = 'A cardboard map drawn in crayon. A’jol and the Brownwell are marked home. A side route leads to Bayou Bazaar in Stillwater Basin. The sketch traces Weeping Fjarts, Assfall Steppes, and Emberpood beyond A’jol.';

export function createAjolCrayonMap({onOpen,onClose}={}){
  if(!document.querySelector('link[data-ajol-crayon-map]')){
    const style=document.createElement('link');
    style.rel='stylesheet';style.href=STYLE_URL;style.dataset.ajolCrayonMap='';
    document.head.append(style);
  }
  const dialog=document.createElement('dialog');
  dialog.className='ajol-crayon-map';
  dialog.setAttribute('aria-label','My Brown Map');
  dialog.innerHTML=`
    <header class="ajol-map-header">
      <div><p>WAYFARER TENT • A’JOL</p><h2>My Brown Map</h2></div>
      <button type="button" autofocus>Put map back</button>
    </header>
    <figure>
      <div class="ajol-map-art" role="region" aria-label="Map drawing"><img width="1230" height="848" decoding="async"></div>
      <figcaption><strong>You’re here: A’jol.</strong> The Brownwell and Bayou Bazaar are marked for the road home. This is a crayon sketch, not a travel menu.</figcaption>
      <button class="ajol-map-zoom" type="button" aria-pressed="false">Enlarge sketch</button>
    </figure>`;
  const map=dialog.querySelector('img'), frame=dialog.querySelector('.ajol-map-art');
  const dismiss=dialog.querySelector('header button'), zoom=dialog.querySelector('.ajol-map-zoom');
  map.src=AJOL_CRAYON_MAP_URL;map.alt=ALT;
  let opened=false,destroyed=false,previousFocus;
  function setZoom(large){
    frame.classList.toggle('is-zoomed',large);
    frame.tabIndex=large?0:-1;
    frame.scrollLeft=frame.scrollTop=0;
    frame.setAttribute('aria-label',large?'Enlarged map drawing; scroll to read all regions':'Map drawing');
    zoom.setAttribute('aria-pressed',String(large));
    zoom.textContent=large?'Fit sketch':'Enlarge sketch';
  }
  zoom.addEventListener('click',()=>setZoom(zoom.getAttribute('aria-pressed')!=='true'));
  function notifyClosed(){
    if(!opened)return;
    opened=false;
    setZoom(false);
    onClose?.();
    if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});
    previousFocus=undefined;
  }
  function close(){
    if(dialog.open)dialog.close();
    notifyClosed();
  }
  dismiss.addEventListener('click',close);
  // Keep game shortcuts behind the modal; native Escape still sends cancel.
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
  dialog.addEventListener('close',()=>{if(!dialog.open)notifyClosed();});
  dialog.addEventListener('click',e=>{if(e.target===dialog)close();});
  return Object.freeze({
    open(){
      if(destroyed||dialog.open)return false;
      if(!dialog.isConnected)document.body.append(dialog);
      previousFocus=document.activeElement;
      dialog.showModal();opened=true;onOpen?.();
      return true;
    },
    close,
    destroy(){if(!destroyed){destroyed=true;close();dialog.remove();}},
  });
}
