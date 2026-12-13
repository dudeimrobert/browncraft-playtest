import { ITEM_BY_ID } from './items.js';

export const AJOL_RECIPE = Object.freeze({
  ingredient: 'BC-MAT-0106',
  needed: 2,
  output: 'BC-TRD-0004'
});
const ingredient = ITEM_BY_ID[AJOL_RECIPE.ingredient];
const meal = ITEM_BY_ID[AJOL_RECIPE.output];
const STYLE = new URL('./ajol-cooking.css', import.meta.url).href;
const sameItems = (a,b) => Array.isArray(a) && Array.isArray(b)
  && a.length === b.length && a.every((item,i)=>item===b[i]);

// The bag is a list of item IDs, not rows. Test the bag after both sides of
// the swap: using the last crust can free a slot, and a Mudcake stack may fit it.
export function planAjolCooking(inventory, {slotsUsed,capacity}) {
  if (!Array.isArray(inventory)) return {ok:false,reason:'unavailable',owned:0};
  const pre = [...inventory];
  const owned = pre.reduce((n,id)=>n+(id===AJOL_RECIPE.ingredient?1:0),0);
  if (owned < AJOL_RECIPE.needed) return {ok:false,reason:'ingredients',owned};
  const next = [...pre];
  for (let i=0; i<AJOL_RECIPE.needed; i++) next.splice(next.lastIndexOf(AJOL_RECIPE.ingredient),1);
  next.push(AJOL_RECIPE.output);
  const fits = projectFits(next,slotsUsed,capacity);
  return fits ? {ok:true,owned,pre,next} : {ok:false,reason:'space',owned};
}

function projectFits(inventory,slotsUsed,capacity) {
  if (typeof slotsUsed!=='function') return false;
  const count = slotsUsed(inventory);
  return Number.isFinite(count) && Number.isFinite(capacity) && count <= capacity;
}

function writeChecked(commit,next,expected) {
  try {
    return commit(next,expected) === true ? {ok:true} : {ok:false,reason:'changed'};
  } catch {
    return {ok:false,reason:'write'};
  }
}

// Commit is synchronous and must compare the expected inventory at write time.
// The menu never consumes an ingredient before the new item is persisted.
export function cookAjolMeal(adapter) {
  const {readInventory,slotsUsed,capacity,commit} = adapter;
  const p = planAjolCooking(readInventory(),{slotsUsed,capacity:capacity()});
  if (!p.ok) return p;
  const write = writeChecked(commit,[...p.next],[...p.pre]);
  return write.ok ? {ok:true,undo:{before:p.pre,after:p.next}} : write;
}

export function undoAjolMeal(adapter,transaction) {
  if (!transaction) return {ok:false,reason:'changed'};
  const current = adapter.readInventory();
  if (!sameItems(current,transaction.after)) return {ok:false,reason:'changed'};
  if (!projectFits(transaction.before,adapter.slotsUsed,adapter.capacity())) return {ok:false,reason:'space'};
  return writeChecked(adapter.commit,[...transaction.before],[...transaction.after]);
}

const ERROR_TEXT = {
  unavailable: 'Your bag isn’t available right now.',
  ingredients: 'You need two pieces of the Crust of Ages. Look for them in enemy loot or crates.',
  space: 'No room in your bag. Free a slot and try again.',
  changed: 'Your bag changed. Nothing was spent.',
  write: 'Your bag couldn’t be saved. Nothing was spent.'
};

export function createAjolCooking(adapter) {
  const doc = adapter.document ?? globalThis.document;
  let dialog,owned,cook,undo,note,lastCook,visitOpen=false;
  const model = ()=>planAjolCooking(adapter.readInventory(),{slotsUsed:adapter.slotsUsed,capacity:adapter.capacity()});
  const say = message=>{ note.textContent=message; };
  function refresh(message) {
    const p=model();
    owned.textContent=`${p.owned} / ${AJOL_RECIPE.needed} in bag`;
    owned.dataset.ready=String(p.owned>=AJOL_RECIPE.needed);
    cook.disabled=!p.ok;
    undo.hidden=!lastCook;
    if (lastCook) undo.disabled=!sameItems(adapter.readInventory(),lastCook.after);
    say(message??(p.ok?'Nothing is spent until you cook.':ERROR_TEXT[p.reason]));
  }
  function endVisit() {
    if (!visitOpen)return;
    visitOpen=false;
    lastCook=null;
    adapter.onClose?.();
  }
  function close() {
    if (dialog?.open) dialog.close();
    endVisit();
  }
  function initialize() {
    if (dialog || !doc?.body || !doc.head) return;
    if (!doc.getElementById('ajol-cooking-style')) {
      const css=doc.createElement('link');
      css.id='ajol-cooking-style';
      css.rel='stylesheet';
      css.href=STYLE;
      doc.head.append(css);
    }
    dialog=doc.createElement('dialog');
    dialog.className='ajol-cooking';
    dialog.id='ajol-cooking';
    dialog.setAttribute('aria-labelledby','ajol-cooking-title');
    dialog.setAttribute('aria-describedby','ajol-cooking-guide');
    dialog.innerHTML=`<div class="cook-inner">
      <button class="cook-close" type="button" aria-label="Close cooking" autofocus>×</button>
      <p class="cook-kicker"><svg viewBox="0 0 36 36" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M6 27l24 6m0-6L6 33m12-8c-6 0-10-4-10-9 0-4 2-5 3-8 1 4 3 5 4 5 1-5 5-8 5-11 3 3 4 7 3 10 2 0 3-2 4-3 2 3 2 5 2 7 0 5-5 9-11 9Z"/><path d="M18 24c-3-3-3-5 0-8 1 3 4 4 2 8"/></svg>A’JOL CAMPFIRE</p>
      <h2 id="ajol-cooking-title">Cook by the fire</h2>
      <p id="ajol-cooking-guide">Turn scavenged ingredients into food for the road.</p>
      <div class="cook-recipe">
        <div class="cook-step"><span class="cook-art"><img class="cook-ingredient-art" alt=""></span><div><small>INGREDIENTS</small><strong class="cook-ingredient"></strong><span class="cook-owned"></span></div></div>
        <div class="cook-arrow" aria-hidden="true">→</div>
        <div class="cook-step"><span class="cook-art"><img class="cook-meal-art" alt=""></span><div><small>MAKES ONE</small><strong class="cook-meal"></strong><span class="cook-effect"></span></div></div>
      </div>
      <p class="cook-guide">Eat it from your bag when you need healing. Food effects don’t stack.</p>
      <div class="cook-actions"><button class="cook-confirm" type="button"></button><button class="cook-undo" type="button" hidden>Undo last batch</button></div>
      <p class="cook-note" role="status" aria-live="polite" aria-atomic="true"></p>
    </div>`;
    doc.body.append(dialog);
    const q=selector=>dialog.querySelector(selector);
    q('.cook-ingredient').textContent=`${AJOL_RECIPE.needed} × ${ingredient.name}`;
    q('.cook-meal').textContent=meal.name;
    q('.cook-effect').textContent=meal.display_stats;
    for (const [def,sel] of [[ingredient,'.cook-ingredient-art'],[meal,'.cook-meal-art']]) {
      const img=q(sel);
      if (def.iconUrl) img.src=def.iconUrl;
      else { img.hidden=true; img.parentElement.textContent=sel.includes('meal')?'◒':'❖'; }
    }
    [owned,cook,undo,note]=['.cook-owned','.cook-confirm','.cook-undo','.cook-note'].map(q);
    cook.textContent=`Cook ${meal.name}`;
    q('.cook-close').addEventListener('click',close);
    dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
    dialog.addEventListener('close',()=>{if(!dialog.open)endVisit();});
    dialog.addEventListener('keydown',e=>e.stopPropagation());
    dialog.addEventListener('click',e=>{if(e.target===dialog)close();});
    cook.addEventListener('click',()=>{
      const r=cookAjolMeal(adapter);
      if (r.ok) {
        lastCook=r.undo;
        refresh(`${meal.name} added to your bag.`);
        if (cook.disabled) undo.focus();
      } else refresh(ERROR_TEXT[r.reason]);
    });
    undo.addEventListener('click',()=>{
      const r=undoAjolMeal(adapter,lastCook);
      if (r.ok) {
        lastCook=null;
        refresh(`Batch undone. You recovered both pieces of ${ingredient.name}.`);
        cook.focus();
      } else {
        refresh(r.reason==='changed'?'Your bag changed, so this batch can’t be undone.':ERROR_TEXT[r.reason]);
      }
    });
  }
  function open() {
    initialize();
    if (!dialog || dialog.open || typeof dialog.showModal!=='function' || !Array.isArray(adapter.readInventory())) return false;
    lastCook=null;
    refresh();
    dialog.showModal();
    visitOpen=true;
    adapter.onOpen?.();
    return true;
  }
  return {open,close,get openNow(){ return !!dialog?.open; }};
}
