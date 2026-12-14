import { ITEM_BY_ID } from './items.js';

const STYLE = new URL('./tent-wardrobe.css', import.meta.url).href;
const EMPTY = () => ({inventory:[],loot:[]});
const looseCount = row => row.amount ?? 1;
const looseKey = row => row.id || row.name;
const validId = id => typeof id==='string' && !!id;
const validLoose = row => row&&validId(looseKey(row)) && Number.isSafeInteger(looseCount(row)) && looseCount(row)>0;
const checkedContents = value => {
  if (!Array.isArray(value?.inventory) || !value.inventory.every(validId) || !Array.isArray(value.loot) || !value.loot.every(validLoose)) {
    throw Error('Invalid carried or stashed items');
  }
  return value;
};
const contents = record => ({
  bag:checkedContents({inventory:record.gear?.inventory,loot:record.loot}),
  stash:checkedContents(record.wardrobe === undefined ? EMPTY() : record.wardrobe),
});

// Equipped slots, keyring, Croaks, and the HUD flask aren't bag inventory.
// Quest items that do occupy a real bag slot remain with the player.
function keptOnHand(id,definition={}) {
  return /^(?:BC-QST-|fragment[-_]|keyring$|croaks$)/i.test(id)
    || [definition.category, definition.rarity, definition.kind].some(value=>['quest','key','keyring','currency'].includes(value));
}

function summarize(place,lookup,exclude) {
  const byKey=new Map();
  function add(kind,id,count,def) {
    const key=`${kind}:${id}`;
    const protectedItem=exclude&&keptOnHand(id,def), existing=byKey.get(key);
    if (existing) { existing.count+=count;existing.protected||=protectedItem; }
    else byKey.set(key,{key,kind,id,count,name:def?.name||id,icon:def?.icon||'◇',iconUrl:def?.iconUrl||null,protected:protectedItem});
  }
  for (const id of place.inventory) add('item',id,1,lookup(id));
  for (const row of place.loot) add('loot',looseKey(row),looseCount(row),row);
  return [...byKey.values()].sort((a,b)=>a.name.localeCompare(b.name)||a.key.localeCompare(b.key));
}

export function planWardrobeTransfer(record,request,{lookup=id=>ITEM_BY_ID[id],slotsUsed,capacity}) {
  const {bag,stash}=contents(record);
  const {from,key,count,expectedCount}=request??{};
  if (!['bag','stash'].includes(from) || typeof key!=='string' || !Number.isSafeInteger(count) || count<1) return {ok:false,reason:'changed'};
  const source=from==='bag'?bag:stash, target=from==='bag'?stash:bag;
  const row=summarize(source,lookup,from==='bag').find(item=>item.key===key);
  if (!row || row.count!==expectedCount || count>row.count) return {ok:false,reason:'changed'};
  if (row.protected) return {ok:false,reason:'quest'};
  let remaining=count;
  const leaving={inventory:[],loot:[]}, joining={inventory:[...target.inventory],loot:[...target.loot]};
  for (const id of source.inventory) {
    if (remaining && row.kind==='item' && id===row.id) { joining.inventory.push(id); remaining--; }
    else leaving.inventory.push(id);
  }
  for (const item of source.loot) {
    if (!remaining || row.kind!=='loot' || looseKey(item)!==row.id) { leaving.loot.push(item); continue; }
    const n=looseCount(item), moving=Math.min(n,remaining);
    joining.loot.push(moving===n?item:{...item,amount:moving});
    if (n>moving) leaving.loot.push({...item,amount:n-moving});
    remaining-=moving;
  }
  if (remaining) return {ok:false,reason:'changed'};
  if (from==='stash') {
    const used=slotsUsed(record.gear,bag.loot), after=slotsUsed({...record.gear,inventory:joining.inventory},joining.loot);
    // Respect trader upgrades and grandfather an already-overfilled old save.
    // Adding to a stack is fine, but a withdrawal must not grow an overrun.
    if (![used,after,capacity].every(Number.isFinite) || after>Math.max(used,capacity)) return {ok:false,reason:'space'};
  }
  const nextBag=from==='bag'?leaving:joining;
  return {ok:true,name:row.name,count,next:{...record,gear:{...record.gear,inventory:nextBag.inventory},loot:nextBag.loot,wardrobe:from==='bag'?joining:leaving}};
}

// readRecord and commit use the same character. Only commit may write storage;
// its callback must persist both sides or neither, and reject a stale owner.
export function createTentWardrobeAdapter({readRecord,commit,slotsUsed,capacity,lookup=id=>ITEM_BY_ID[id]}) {
  return {
    read() {
      const record=readRecord(), {bag,stash}=contents(record);
      return {bag:summarize(bag,lookup,true),stash:summarize(stash,lookup,false),bagSlots:slotsUsed(record.gear,bag.loot),capacity:capacity()};
    },
    transfer(request) {
      let record,plan;
      try { record=readRecord(); plan=planWardrobeTransfer(record,request,{lookup,slotsUsed,capacity:capacity()}); }
      catch { return {ok:false,reason:'unavailable'}; }
      if (!plan.ok) return plan;
      try { if (commit(plan.next,record)!==true) return {ok:false,reason:'changed'}; }
      catch { return {ok:false,reason:'write'}; }
      return {ok:true,name:plan.name,count:plan.count};
    },
  };
}

// Tour only: its contents are deliberately discarded on reload. It never
// reads, writes, or points at a real character save.
export function createWardrobeDemoAdapter() {
  let record={gear:{equipped:{},inventory:['BC-MAT-0106','BC-MAT-0106','BC-TRD-0004']},loot:[],wardrobe:{inventory:['BC-TRD-0004'],loot:[]}};
  return createTentWardrobeAdapter({readRecord:()=>record,commit:next=>{record=next;return true;},capacity:()=>12,
    slotsUsed:(gear,loot)=>summarize({inventory:gear.inventory,loot},id=>ITEM_BY_ID[id],false).reduce((n,row)=>n+Math.ceil(row.count/20),0),
  });
}

const ERROR_TEXT={
  unavailable:'The wardrobe couldn’t read your bag. Nothing was moved.',
  quest:'That quest item stays in your bag.',
  changed:'Your items changed. Choose an item again. Nothing was moved.',
  space:'Not enough bag space. Take fewer or stow something first.',
  write:'Couldn’t save the transfer. Your bag and wardrobe are unchanged.',
};

export function createTentWardrobe({read,transfer,onOpen,onClose,demo=false,document:doc=globalThis.document}) {
  let dialog, list, status, footer, quantity, less, more, move, moveAll, selectedName, buttons, counts;
  let source='bag', pick=null, amount=1, quotedCount=0, visiting=false;
  const closeVisit=()=>{if(visiting){visiting=false;onClose?.();}};
  const close=()=>{if(dialog?.open)dialog.close();closeVisit();};
  const current=()=>{try{return read();}catch{return null;}};
  const showStatus=message=>{status.textContent=message;};
  function renderActions(row) {
    footer.hidden=!row;
    if (!row) return;
    selectedName.textContent=row.name;
    quantity.textContent=amount;
    less.disabled=amount<=1;
    more.disabled=amount>=row.count;
    moveAll.hidden=row.count<=1;
    moveAll.disabled=amount===row.count;
    move.textContent=`${source==='bag'?'Stow':'Take'} ${amount}`;
  }
  function render(message,{focus}={}) {
    const data=current();
    const rows=data?.[source]||[];
    const row=rows.find(r=>r.key===pick&&!r.protected);
    if (!row) pick=null;
    else amount=Math.min(amount,row.count);
    quotedCount=row?.count??0;
    buttons.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===0?source==='bag':source==='stash')));
    counts[0].textContent=data?`${data.bagSlots} / ${data.capacity} slots`:'Unavailable';
    const stored=data?.stash?.reduce((sum,row)=>sum+row.count,0);
    counts[1].textContent=stored===undefined?'Unavailable':`${stored} ${stored===1?'item':'items'}`;
    list.replaceChildren();
    let activeButton;
    for (const item of rows) {
      const li=doc.createElement('li'),btn=doc.createElement('button'),icon=doc.createElement('span'),label=doc.createElement('strong'),count=doc.createElement('small');
      btn.type='button';btn.disabled=item.protected;btn.setAttribute('aria-pressed',String(item.key===pick));
      icon.className='wardrobe-art';icon.setAttribute('aria-hidden','true');
      if (item.iconUrl) {const img=doc.createElement('img');img.alt='';img.loading='lazy';img.src=item.iconUrl;icon.append(img);}
      else icon.textContent=item.icon;
      label.textContent=item.name;count.textContent=item.protected?`Quest item · ×${item.count}`:`×${item.count}`;
      btn.append(icon,label,count);li.append(btn);list.append(li);
      if (item.key===pick) activeButton=btn;
      btn.addEventListener('click',()=>{pick=item.key;amount=1;render('',{focus:'row'});});
    }
    if (!rows.length) { const empty=doc.createElement('li');empty.className='wardrobe-empty';empty.textContent=!data?'Your items aren’t available right now.':source==='bag'?'There’s nothing in your bag.':'Nothing stowed yet. Pick an item from your bag to save it here.';list.append(empty); }
    renderActions(row);
    showStatus(message??(!data?ERROR_TEXT.unavailable:''));
    if (focus==='row') activeButton?.focus({preventScroll:true});
    if (focus==='move') (row?move:buttons[source==='bag'?0:1]).focus({preventScroll:true});
    return row;
  }
  function changeAmount(delta) {
    const row=current()?.[source]?.find(r=>r.key===pick&&!r.protected);
    if (!row || row.count!==quotedCount) {pick=null;render(ERROR_TEXT.changed,{focus:'move'});return;}
    amount=Math.max(1,Math.min(row.count,amount+delta));renderActions(row);
  }
  function initialize() {
    if (dialog || !doc?.body || !doc.head) return;
    if (!doc.getElementById('ajol-wardrobe-style')) {
      const css=doc.createElement('link');css.id='ajol-wardrobe-style';css.rel='stylesheet';css.href=STYLE;doc.head.append(css);
    }
    dialog=doc.createElement('dialog');dialog.className='tent-wardrobe';dialog.id='tent-wardrobe';
    dialog.setAttribute('aria-labelledby','tent-wardrobe-title');dialog.setAttribute('aria-describedby','tent-wardrobe-guide');
    dialog.innerHTML=`<div class="wardrobe-inner">
      <header class="wardrobe-head"><button class="wardrobe-close" type="button" aria-label="Close wardrobe" autofocus>×</button>
      <svg aria-hidden="true" viewBox="0 0 44 48" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M7 7Q22 2 37 7L38 38H6Z"/><path d="m10 39-1 5m25-5 1 5M22 10v25M10 11l1 23 8-1m15-22-1 23-8-1M17 22h1m8 0h1"/></svg>
      <div><p>A’JOL · WAYFARER’S TENT</p><h2 id="tent-wardrobe-title">Tent Wardrobe</h2></div></header>
      <p id="tent-wardrobe-guide" class="wardrobe-guide"></p>
      <div class="wardrobe-sources" role="group" aria-label="View stored or carried items">
        <button data-source="bag" type="button" aria-pressed="true" aria-controls="wardrobe-contents"><strong>Carried bag</strong><small></small></button>
        <button data-source="stash" type="button" aria-pressed="false" aria-controls="wardrobe-contents"><strong>Wardrobe</strong><small></small></button>
      </div>
      <ul id="wardrobe-contents" class="wardrobe-list" aria-label="Items"></ul>
      <div class="wardrobe-footer" hidden>
        <strong class="wardrobe-selected"></strong>
        <div class="wardrobe-controls">
          <div class="wardrobe-stepper" role="group" aria-label="Amount to move"><button type="button" class="wardrobe-less" aria-label="Move one fewer">−</button><output class="wardrobe-amount" aria-live="polite">1</output><button type="button" class="wardrobe-more" aria-label="Move one more">+</button></div>
          <button type="button" class="wardrobe-all">All</button>
          <button type="button" class="wardrobe-move"></button>
        </div>
      </div>
      <p class="wardrobe-status" role="status" aria-live="polite" aria-atomic="true"></p>
    </div>`;
    doc.body.append(dialog);
    const q=selector=>dialog.querySelector(selector);
    q('.wardrobe-guide').textContent=demo?'Tour only. Try stowing and taking items; samples reset when the tour reloads.':'Keep items here for this character. Equipped gear, Croaks and quest items stay with you.';
    buttons=[...dialog.querySelectorAll('[data-source]')];counts=buttons.map(b=>b.querySelector('small'));
    [list,status,footer,quantity,less,more,move,moveAll,selectedName]=['.wardrobe-list','.wardrobe-status','.wardrobe-footer','.wardrobe-amount','.wardrobe-less','.wardrobe-more','.wardrobe-move','.wardrobe-all','.wardrobe-selected'].map(q);
    q('.wardrobe-close').addEventListener('click',close);
    dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
    dialog.addEventListener('close',()=>{if(!dialog.open)closeVisit();});
    dialog.addEventListener('keydown',e=>e.stopPropagation());
    dialog.addEventListener('click',e=>{if(e.target===dialog)close();});
    for (const btn of buttons) btn.addEventListener('click',()=>{source=btn.dataset.source;pick=null;amount=1;render();list.scrollTop=0;});
    less.addEventListener('click',()=>changeAmount(-1));more.addEventListener('click',()=>changeAmount(1));
    moveAll.addEventListener('click',()=>{changeAmount(Infinity);move.focus();});
    move.addEventListener('click',()=>{
      const row=current()?.[source]?.find(r=>r.key===pick&&!r.protected);
      if (!row || row.count!==quotedCount || amount>row.count) {pick=null;render(ERROR_TEXT.changed,{focus:'move'});return;}
      const result=transfer({from:source,key:row.key,count:amount,expectedCount:quotedCount});
      if (!result.ok) render(ERROR_TEXT[result.reason]||ERROR_TEXT.unavailable,{focus:'move'});
      else {amount=1;render(`${source==='bag'?'Stowed':'Took'} ${result.count} × ${result.name}.`,{focus:'move'});}
    });
  }
  function open() {
    initialize();
    if (!dialog || dialog.open || typeof dialog.showModal!=='function') return false;
    source='bag';pick=null;amount=1;render();list.scrollTop=0;
    dialog.showModal();visiting=true;onOpen?.();
    return true;
  }
  return {open,close,destroy(){close();dialog?.remove();dialog=null;},get openNow(){return !!dialog?.open;}};
}
