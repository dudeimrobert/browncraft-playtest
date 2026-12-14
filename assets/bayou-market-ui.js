// Shared by the live game and the no-save market playtest. Owns presentation,
// not wallet, stock or profile state. The adapter revalidates each purchase.
const META={
  tavern:{title:'The Keel & Kettle',tone:'tavern',subtitle:'The Lantern Hold galley',glyph:'M8 22h27l-3 13H12z M35 24h4q4 0 3 4t-9 3 M16 17q5-4 0-8m9 8q5-4 0-8'},
  provisions:{title:'Towpath Provisions',tone:'provisions',subtitle:'Food & supplies',description:'Stock up before the next crossing. Good food keeps a wanderer on their feet.',glyph:'M8 15h32m-28 0v19h24V15M15 15l3-6h12l3 6M18 23c3 5 9 5 12 0'},
  salvage:{title:'Hook & Rivet',tone:'salvage',subtitle:'Recovered equipment',description:'Dry wood, worked metal, and kit brought up from the mud. Look at the level requirement before you buy.',glyph:'M8 31h32m-25 0v7h18v-7M10 17h20l7 5-7 5H17l-7-5z M24 14v5'},
  apothecary:{title:'Reed & Remedy',tone:'apothecary',subtitle:'Tonics & remedies',description:'Prepared for the long way home. Read each bottle before you put it in your bag.',glyph:'M19 6h10m-8 0v11L12 32q-2 7 5 7h14q7 0 5-7L27 17V6M16 29l5-1 11 3'},
  charms:{title:'The Reed Reliquary',tone:'apothecary',subtitle:'Rings, charms & heirlooms',description:'Small things that have held the Brown for a long time. Check what each piece changes before you take it.',glyph:'M24 9l6 8-6 8-6-8z M24 25v4m5-1a10 10 0 1 1-10 0'},
  undertow:{title:'The Silt Ledger',tone:'undertow',subtitle:'Quiet consignments',description:'Sparse stock, marked prices, one of each rotating find. The seller never takes a bid or asks you to pay for a random draw.',glyph:'M11 10h26v28H11z M16 16h16m-16 6h10m-10 6h14 M34 12v24'},
  exchange:{title:'Stillwater Exchange',tone:'exchange',subtitle:'Dock register',description:'The register aboard the Gullet marks safe passage, where the stalls sit, and what to look for when you come back.',glyph:'M6 32q18 8 36 0l-5 6H11z M24 6v26m0-22q9 5 13 15H24m-4-8-6 8h6'},
};
const ALIAS={supplies:'provisions',ledger:'undertow'};
const TIERS={discarded:'Discarded',worn:'Worn',kept:'Kept',brownmarked:'Brownmarked',brownbound:'Brownbound',brownforged:'Brownforged',covenant:'Covenant',common:'Common',uncommon:'Uncommon',rare:'Rare',epic:'Epic',legendary:'Legendary'};
const baseSections=[
  {title:'Welcome aboard the Gullet',text:'Stillwater is neutral ground. Follow the boarding pier to and from the market deck.'},
  {title:'Find a stall',text:'Visit Provisions for the road, Salvage for equipment, or Charms for old keepsakes. Look for rotating rare finds at the Silt Ledger.'},
  {title:'Homeward passage',text:'Cross back to the bank and use the Pootal to return to A’jol. Prices here are in Croaks, the game’s currency.'},
];
const REASONS={
  listing:'That listing changed. Review the current stock before buying.',
  'sold-out':'Sold out for this tide.',
  level:'Your character does not meet the required level.',
  fragments:'You do not have enough Guardian fragments.',
  croaks:'Not enough Croaks.',
  'bag-full':'Your bag is full. Free a slot and try again.',
  invalid:'This purchase is not available.',
  'storage':'The purchase could not be saved. Nothing was charged.',
};
const cssPath=new URL('./bayou-market-ui.css',import.meta.url).href;
let instance=0;
const nFormat=new Intl.NumberFormat('en-US',{maximumFractionDigits:0});
const number=v=>typeof v==='number'&&Number.isFinite(v)?v:null;
const primitive=v=>typeof v==='string'?v:'';
const amount=v=>nFormat.format(Math.max(0,v));
const croaks=v=>`${amount(v)} Croaks`;
const reasonText=r=>REASONS[r]||primitive(r);
function deadline(value){
  if(number(value)!==null)return value;
  if(typeof value==='string'){const dt=Date.parse(value);return Number.isFinite(dt)?dt:null;}
  return null;
}
const humanClock=seconds=>{
  const min=Math.ceil(seconds/60);
  if(seconds<60)return '< 1 min';
  const h=Math.floor(min/60);
  return h>=24?`${Math.floor(h/24)}d ${h%24}h`:h?`${h}h ${min%60}m`:`${min}m`;
};
function normalize(stall,raw){
  const type=ALIAS[stall]||stall;
  const info=type==='exchange';
  const meta=META[type]||META.exchange;
  const details=raw??{};
  const wallet=number(details.wallet??details.croaks??details.balance);
  const offers=details.entries??details.offers??[];
  const rows=Array.isArray(offers)?offers.flatMap((row)=>{
    const item=row?.item??row;
    if(!item||typeof item.name!=='string')return [];
    const key=row.offerKey??row.id??item.id;
    if(typeof key!=='string'||!key)return [];
    const tier=item.tier??row.rarity??item.rarity;
    const price=number(row.price);
    const stock=number(row.stock??row.remaining);
    const sold=!!row.soldOut||stock===0;
    const level=number(row.requiredLevel??row.level??item.level_required);
    const fragments=number(row.requiredFragments);
    const why=sold?REASONS['sold-out']:reasonText(row.disabledReason)||((price!==null&&wallet!==null&&wallet<price)?REASONS.croaks:'');
    const benefit=primitive(row.stats??item.display_stats??item.stat);
    const description=primitive(row.description??item.description??item.flavor_text??item.flavor??item.visual_guidance);
    return [{key,name:item.name,description,benefit,tier,iconUrl:row.iconUrl??item.iconUrl,icon:row.icon??item.icon,
      price,stock,sold,level,fragments,why,enabled:!why&&price!==null&&price>=0,rotation:stock===null?null:row.rotation??details.rotation}];
  }):[];
  return {type,info,tone:meta.tone,title:details.title??details.label??meta.title,subtitle:details.subtitle??meta.subtitle,
    description:details.description??meta.description,context:details.context??'',glyph:meta.glyph,wallet,rows,
    emptyLabel:details.emptyLabel??'Nothing on the counter right now.',
    sections:Array.isArray(details.infoSections)?details.infoSections:baseSections,
    refreshAt:deadline(details.nextRotationAt??details.refreshAt),raw:details};
}
function sameQuote(a,b){return !!a&&!!b&&a.key===b.key&&a.price===b.price&&a.rotation===b.rotation;}

export function createBayouMarketUI({getSnapshot,purchase,onOpen,onClose,doc=globalThis.document,now=Date.now}={}){
  let dialog,active=null,selected=null,snapshot=null,busy=false,trigger=null,timer=null;
  let availableOnly=false, generation=0, backdropDown=false;
  const uid=`bayou-${++instance}`;
  const q=s=>dialog.querySelector(s);
  const el=(tag,cls,txt)=>{
    const node=doc.createElement(tag);
    if(cls)node.className=cls;
    if(txt!==undefined)node.textContent=txt;
    return node;
  };
  const msg=(value,kind='info')=>{const node=q('.bm-status');node.dataset.tone=kind;node.textContent=value;node.hidden=!value;};
  function get(id){
    try{return normalize(id,getSnapshot?.(id));}
    catch{return normalize(id,{description:'The dock register could not load. Close the counter and try again.'});}
  }
  function initialize(){
    if(dialog)return;
    if(!doc.getElementById('bayou-market-style')){
      const css=el('link');css.rel='stylesheet';css.id='bayou-market-style';css.href=cssPath;doc.head.append(css);
    }
    dialog=el('dialog','bayou-market');
    dialog.setAttribute('aria-labelledby',uid+'-title');dialog.setAttribute('aria-describedby',uid+'-desc');
    dialog.innerHTML=`
      <div class="bm-shell">
        <div class="bm-mast">
          <div class="bm-seal" aria-hidden="true"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.15" stroke-linecap="round" stroke-linejoin="round"><path></path></svg></div>
          <div class="bm-head">
            <span class="bm-eyebrow">STILLWATER BASIN <span aria-hidden="true">/</span> THE GULLET</span>
            <h2 id="${uid}-title"></h2><p class="bm-subtitle"></p>
          </div>
          <button type="button" class="bm-close" aria-label="Close market"><span aria-hidden="true">×</span></button>
        </div>
        <div class="bm-meta">
          <div class="bm-wallet" hidden><span class="bm-coin" aria-hidden="true"></span><small>YOUR PURSE</small><strong></strong></div>
          <div class="bm-renew" hidden></div>
        </div>
        <div class="bm-body">
          <p id="${uid}-desc" class="bm-description"></p>
          <p class="bm-context" hidden></p>
          <div class="bm-inventory-head" hidden>
            <p class="bm-inventory-summary" role="status"></p>
            <button type="button" class="bm-filter" aria-pressed="false" aria-controls="${uid}-stock">Ready to buy only</button>
          </div>
          <ul class="bm-list" id="${uid}-stock" aria-label="Listings" hidden></ul>
          <div class="bm-info" hidden></div>
          <p class="bm-empty" hidden></p>
        </div>
        <div class="bm-footer">
          <p class="bm-status" role="status" aria-live="polite" hidden></p>
          <div class="bm-confirm" hidden>
            <div class="bm-quote" tabindex="-1" role="group" aria-labelledby="${uid}-selected" aria-describedby="${uid}-subtotal">
              <small>REVIEW YOUR PURCHASE</small><strong id="${uid}-selected"></strong>
              <span id="${uid}-subtotal"></span>
            </div>
            <div class="bm-confirm-actions"><button class="bm-back" type="button">Back</button><button class="bm-buy" type="button"></button></div>
          </div>
        </div>
      </div>`;
    q('.bm-close').addEventListener('click',()=>close());
    q('.bm-back').addEventListener('click',cancelQuote);
    q('.bm-buy').addEventListener('click',confirm);
    q('.bm-filter').addEventListener('click',()=>{
      if(busy||!active||!snapshot)return;
      availableOnly=!availableOnly;
      render(snapshot,true);
    });
    dialog.addEventListener('cancel',e=>{e.preventDefault();if(selected&&!busy)cancelQuote();else close();});
    // Game handles movement / menu on document-level keydown. Do not pass
    // those shortcuts through the dialog; native Tab and Enter still work.
    dialog.addEventListener('keydown',e=>e.stopPropagation());
    dialog.addEventListener('pointerdown',e=>{backdropDown=e.target===dialog;});
    dialog.addEventListener('click',e=>{if(backdropDown&&e.target===dialog)close();backdropDown=false;});
    dialog.addEventListener('close',()=>{if(!dialog.open)finish();});
    doc.body.append(dialog);
  }
  function updateClock(){
    if(!active||!snapshot)return;
    const node=q('.bm-renew'),at=snapshot.refreshAt;
    node.hidden=snapshot.info||at===null;
    if(node.hidden)return;
    const remaining=Math.max(0,(at-now())/1000);
    if(!remaining){
      node.textContent='A new tide has arrived.';
      const after=get(active);
      if(!busy&&after.refreshAt!==at&&(after.refreshAt===null||after.refreshAt>now()))render(after,true);
      return;
    }
    const line=`Stock turns in ${humanClock(remaining)}`;
    if(node.textContent!==line)node.textContent=line;
  }
  function render(next,carryQuote=false){
    const focused=doc.activeElement;
    const focusedKey=focused?.dataset?.key;
    const quoteFocused=focused===q('.bm-buy')||focused===q('.bm-back')||focused===q('.bm-quote');
    snapshot=next;
    if(carryQuote&&selected){
      const candidate=next.rows.find(row=>row.key===selected.key);
      if(!sameQuote(selected,candidate)||!candidate.enabled){
        selected=null;msg('That listing changed. Review the current stock before buying.');
      }else selected=candidate;
    }
    dialog.dataset.stall=next.tone;
    q('h2').textContent=next.title;
    q('.bm-subtitle').textContent=next.subtitle;
    q('.bm-description').textContent=next.description;
    q('.bm-context').textContent=next.context;q('.bm-context').hidden=!next.context;
    q('.bm-seal path').setAttribute('d',next.glyph);
    q('.bm-wallet').hidden=next.info||next.wallet===null;
    q('.bm-wallet strong').textContent=next.wallet===null?'':croaks(next.wallet);
    const list=q('.bm-list'),info=q('.bm-info'),empty=q('.bm-empty'),inventoryHead=q('.bm-inventory-head');
    const available=next.rows.filter(row=>row.enabled);
    const shown=availableOnly?available:next.rows;
    const sold=next.rows.filter(row=>row.sold).length;
    const summary=`${available.length} ready to buy${sold?` · ${sold} sold this tide`:''}`;
    const summaryEl=q('.bm-inventory-summary');
    if(summaryEl.textContent!==summary)summaryEl.textContent=summary;
    const filter=q('.bm-filter');
    filter.setAttribute('aria-pressed',String(availableOnly));
    filter.disabled=busy;
    inventoryHead.hidden=next.info||!next.rows.length;
    list.replaceChildren();info.replaceChildren();
    empty.textContent=availableOnly&&next.rows.length?'Nothing ready to buy. Turn off the filter to inspect every listing.':next.emptyLabel;
    list.hidden=next.info||!shown.length;info.hidden=!next.info;empty.hidden=next.info||shown.length>0;
    if(next.info)for(const s of next.sections){
      const section=el('section','bm-entry');section.append(el('h3','',s.title),el('p','',s.text));info.append(section);
    }else for(const row of shown)list.append(makeRow(row));
    quoteUI();
    updateClock();
    if(carryQuote&&(focusedKey||quoteFocused&&!selected))focusListing(focusedKey);
  }
  function makeRow(row){
    const entry=el('li','bm-row');
    entry.classList.toggle('is-sold',row.sold);
    entry.classList.toggle('is-locked',!row.enabled&&!row.sold);
    const media=el('div','bm-item-art');const icon=el('span','bm-fallback',row.icon||'◆');
    icon.setAttribute('aria-hidden','true');media.append(icon);
    if(row.iconUrl){
      const img=el('img');img.alt='';img.decoding='async';img.hidden=true;
      img.addEventListener('load',()=>{img.hidden=false;icon.hidden=true;});
      img.src=row.iconUrl;media.append(img);
    }
    const copy=el('div','bm-item-copy');
    copy.append(el('h3','',row.name));
    const tags=el('div','bm-tags');
    if(row.tier){
      const chip=el('span','bm-tier',TIERS[row.tier]??row.tier);
      if(Object.hasOwn(TIERS,row.tier))chip.dataset.tier=row.tier;tags.append(chip);
    }
    if(row.level!==null&&(row.level>1||row.tier&&!['common','uncommon','worn','discarded'].includes(row.tier)))tags.append(el('span','',`Level ${row.level}`));
    if(row.fragments>0)tags.append(el('span','',`${row.fragments} Guardian fragment${row.fragments===1?'':'s'}`));
    if(tags.childElementCount)copy.append(tags);
    if(row.benefit)copy.append(el('p','bm-benefit',row.benefit));
    if(row.description&&row.description!==row.benefit)copy.append(el('p','bm-item-desc',row.description));
    const sale=el('div','bm-sale');
    if(row.price!==null)sale.append(el('strong','bm-price',croaks(row.price)));
    if(row.sold)sale.append(el('span','bm-stock bm-sold-mark','Sold this tide'));
    else{
      if(row.stock!==null)sale.append(el('span','bm-stock',row.stock===1?'One this tide':`${amount(row.stock)} available`));
      const review=el('button','bm-review','Review');
      review.type='button';review.dataset.key=row.key;review.setAttribute('aria-label',`Review ${row.name}, ${croaks(row.price??0)}`);
      review.disabled=!row.enabled||busy;
      review.setAttribute('aria-pressed',String(selected?.key===row.key));
      review.addEventListener('click',()=>choose(row));sale.append(review);
      if(row.why)sale.append(el('span','bm-stock bm-why',row.why));
    }
    entry.append(media,copy,sale);return entry;
  }
  function quoteUI(){
    const box=q('.bm-confirm');
    box.hidden=!selected;
    q('.bm-shell').setAttribute('aria-busy',String(busy));
    q('.bm-close').disabled=busy;
    q('.bm-filter').disabled=busy;
    for(const b of q('.bm-list').querySelectorAll('.bm-review')){
      const row=snapshot?.rows.find(r=>r.key===b.dataset.key);
      b.setAttribute('aria-pressed',String(b.dataset.key===selected?.key));
      b.disabled=busy||!row?.enabled;
    }
    if(!selected)return;
    q('.bm-quote strong').textContent=selected.name;
    const balance=snapshot.wallet;
    q('.bm-quote span').textContent=balance!==null
      ? `${croaks(selected.price)} · ${croaks(balance-selected.price)} left`
      : `${croaks(selected.price)} · goes to your bag`;
    q('.bm-buy').textContent=busy?'Recording sale…':'Buy for '+croaks(selected.price);
    q('.bm-buy').disabled=busy;q('.bm-back').disabled=busy;
  }
  function choose(row){
    if(busy||!active||!row.enabled)return;
    const latest=get(active), live=latest.rows.find(r=>r.key===row.key);
    if(!sameQuote(row,live)||!live.enabled){
      render(latest,true);msg(live?.why||REASONS.listing);focusListing(row.key);return;
    }
    selected=live;msg('');render(latest,true);q('.bm-quote').focus({preventScroll:true});
  }
  function focusListing(key){
    const row=[...q('.bm-list').querySelectorAll('.bm-review')].find(b=>b.dataset.key===key&&!b.disabled);
    const filter=q('.bm-inventory-head').hidden?null:q('.bm-filter');
    (row||filter||q('.bm-close')).focus({preventScroll:!row});
  }
  function cancelQuote(){
    if(!selected||busy)return;
    const key=selected.key;selected=null;msg('');quoteUI();focusListing(key);
  }
  async function confirm(){
    if(!active||!selected||busy)return;
    const stall=active, chosen=selected, before=get(stall), started=generation;
    const live=before.rows.find(row=>row.key===chosen.key);
    if(!sameQuote(chosen,live)||!live.enabled){
      selected=null;render(before);msg(live?.why||REASONS.listing);focusListing(chosen.key);return;
    }
    busy=true;quoteUI();
    let result;
    try{result=await purchase?.(stall,chosen.key,before.raw);}
    catch{result={ok:false,message:'The sale was interrupted. Check your purse and bag before trying again.'};}
    if(active!==stall||generation!==started)return;
    busy=false;selected=null;render(get(stall));
    if(result===true||result?.ok)msg(result?.message??`Bought ${chosen.name}. It’s in your bag.`,'success');
    else msg(result?.message??(reasonText(result?.reason)||'The sale could not be completed.'),'failure');
    focusListing(chosen.key);
  }
  function close(){
    if(!active||busy)return false;
    dialog.close();finish();return true;
  }
  function finish(){
    if(!active)return;
    const id=active;active=null;selected=null;busy=false;snapshot=null;generation++;
    clearInterval(timer);timer=null;onClose?.(id);
    if(trigger?.isConnected&&!trigger.hidden)trigger.focus?.({preventScroll:true});
    trigger=null;
  }
  function open(stall){
    if(active||typeof stall!=='string'||!stall||!doc?.body)return false;
    initialize();
    trigger=doc.activeElement;
    active=stall;availableOnly=false;backdropDown=false;generation++;msg('');render(get(stall));q('.bm-body').scrollTop=0;
    try{dialog.showModal();}catch{active=null;return false;}
    onOpen?.(stall);q('.bm-close').focus({preventScroll:true});
    timer=setInterval(updateClock,1000);return true;
  }
  return {
    open,close,isOpen:()=>active!==null,
    refresh(){if(active&&!busy)render(get(active),true);},
    destroy(){finish();dialog?.remove();dialog=null;},
  };
}
