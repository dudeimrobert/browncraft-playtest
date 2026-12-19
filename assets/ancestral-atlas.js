import {SLUICE_LEDGER} from './drowned-sluice.js';
import {generateRealm,WATER,ROCK} from './realm-gen.js';
import {ATLAS_LOCALES,normalizeAtlas,surveyArt,iconArt} from './pootal-atlas.js';
const regions = {
 hearth:{name:'A’jol', x:16,y:44, title:'The wayfarer’s tent', note:'A crayon chart kept in the tent. The red cross marks home. Follow the blue trail toward the boat.', art:'./assets/ajol/wayfarer-map-crayon.webp'},
 stillwater:{name:'Bayou Bazaar', x:33,y:55, title:'The Gullet', note:'Board from the Stillwater pier. Five counters line the open deck. The stairs at the eastern rail descend to the Lantern Hold.'},
 fords:{name:'Weeping Fjarts', x:77,y:24, ink:'#507665', bank:'#baaf79', stone:'#6d7059', seed:23719},
 steppe:{name:'Assfall Steppes', x:83,y:51, ink:'#85764e', bank:'#c2a26c', stone:'#775945', seed:37027},
 ember:{name:'Emberpood', x:73,y:76, ink:'#a45435', bank:'#c39a70', stone:'#624d45', seed:51647}
};
const sampleCache=new Map();
const escAtlas=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function passageSheets(id,live,atlas){
 const site=ATLAS_LOCALES.find(s=>s.region===id);
 const saved=atlas[site.id].filter(s=>/^\d{1,10}$/.test(s)&&Number(s)<=4294967295).map(Number);
 const seeds=[...new Set([...(live?.id===id?[live.seed]:[]),...saved,...[0,1,2].map(i=>regions[id].seed+i*7919)])].slice(0,3);
 return seeds.map(seed=>{
  if(live?.id===id&&live.seed===seed)return live;
  const key=id+'-'+seed;
  if(!sampleCache.has(key)){
   if(sampleCache.size>=20)sampleCache.delete(sampleCache.keys().next().value);
   sampleCache.set(key,generateRealm(id,seed));
  }
  return sampleCache.get(key);
 });
}
// Project cell heights and shorelines onto a survey sheet. Small brush offsets are
// deterministic so a magnified impression and its regional thumbnail register.
function paintSurvey(canvas,r,selected){
 const unit=13, margin=21, cols=r.cols, rows=r.rows;
 canvas.width=cols*unit+margin*2;canvas.height=rows*unit+margin*2;
 const c=canvas.getContext('2d'),palette=regions[r.id];
 c.fillStyle='#cdb788';c.fillRect(0,0,canvas.width,canvas.height);
 c.translate(margin,margin);c.scale(unit,unit);
 const jitter=(x,y)=>{const v=Math.sin(x*127.1+y*311.7+r.seed*.001)*43758.5453;return v-Math.floor(v);};
 const stroke=(pts,ink,width)=>{c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=ink;c.lineWidth=width;c.stroke();};
 c.lineJoin='round';c.lineCap='round';
 c.fillStyle=palette.bank;c.fillRect(0,0,cols,rows);
 // Lay the pigment as a low-resolution wash, then soften cell boundaries
 // before scoring the individual reed, rock and elevation marks into it.
 const wash=document.createElement('canvas');wash.width=cols;wash.height=rows;
 const brush=wash.getContext('2d');
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
  const t=r.type[y*cols+x];brush.fillStyle=t===WATER?palette.ink:t===ROCK?palette.stone:palette.bank;brush.fillRect(x,y,1,1);
 }
 c.imageSmoothingEnabled=true;c.drawImage(wash,0,0,cols,rows);
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
  const k=y*cols+x,t=r.type[k],j=jitter(x,y);
  if(j>.58)stroke([[x+.06,y+.62],[x+.36,y+.52],[x+.77,y+.57]],t===WATER?'#efddb27a':'#594a3831',.07);
  if(j>.25)stroke([[x+.12,y+j],[x+.37+j*.2,y+j-.12]],'#e8c9985c',.06);
 }
 // Interpolated elevation contours follow the height field across cell boundaries.
 for(const level of [.25,.75,1.35,2.15,3.2,4.4,5.6]){
  c.beginPath();
  for(let y=0;y<rows-1;y++)for(let x=0;x<cols-1;x++){
   const k=y*cols+x,v=[r.height[k],r.height[k+1],r.height[k+cols+1],r.height[k+cols]];
   const ps=[[x+.5,y+.5],[x+1.5,y+.5],[x+1.5,y+1.5],[x+.5,y+1.5]],cross=[];
   for(let a=0;a<4;a++){const b=(a+1)%4;if((v[a]<level)===(v[b]<level))continue;
    const f=(level-v[a])/(v[b]-v[a]);cross.push(ps[a].map((n,d)=>n+(ps[b][d]-n)*f));}
   for(let i=1;i<cross.length;i+=2){c.moveTo(...cross[i-1]);c.lineTo(...cross[i]);}
  }
  c.strokeStyle='#51403488';c.lineWidth=.105;c.stroke();
 }
 for(const p of r.props.filter((_,i)=>i%7===0)){
  const {x,y}=p,s=.45+p.s*.28;
  if(/mesa|stone|spire|boulder|rock/.test(p.k)){
   stroke([[x-s,y+.3],[x-.1,y-s],[x+.15,y-s*.65],[x+s,y+.3],[x-s,y+.3]],'#554534',.115);
   stroke([[x-.1,y-s],[x+.03,y-.1],[x-.3,y+.16]],'#735a42',.09);
  }else{
   stroke([[x-.48*s,y-.25*s],[x,y+.24*s],[x-.15*s,y-.95*s],[x,y+.2*s],[x+.5*s,y-.52*s]],'#4b5942',.12);
  }
 }
 const trail=r.route.map(p=>[p.x+.5,p.y+.5]);stroke(trail,'#ead29c',.69);c.setLineDash([.58,.41]);stroke(trail,'#894329',.22);c.setLineDash([]);
 for(let x=0;x<=cols;x+=8)stroke([[x,0],[x,rows]],'#493b352b',.08);
 for(let y=0;y<=rows;y+=8)stroke([[0,y],[cols,y]],'#493b352b',.08);
 for(const [i,point] of [r.pootal,r.gate,r.arena].entries()){
  const x=point.x+.5,y=point.y+.5;
  c.beginPath();c.arc(x,y,selected===i?1.55:1.03,0,Math.PI*2);c.fillStyle=selected===i?'#743b26':'#4c382b';c.fill();
  c.fillStyle='#f7e4b8';c.font='bold 1.42px Georgia';c.textAlign='center';c.fillText(String(i+1),x,y+.46);
 }
 c.strokeStyle='#674d37';c.lineWidth=.14;c.strokeRect(0,0,cols,rows);
 c.fillStyle='#54452e';c.font='italic .83px Georgia';c.textAlign='center';
 for(let x=4;x<cols;x+=8)c.fillText(String.fromCharCode(65+Math.floor(x/8)),x,-.42);
 for(let y=4;y<rows;y+=8)c.fillText(String(1+Math.floor(y/8)),-.82,y);

}
const deckStops=[['Dock Register',110,73],['Towpath Provisions',212,78],['Hook &amp; Rivet',318,223],['Reed Reliquary',435,77],['The Silt Ledger',552,79],['Lantern Hold ↓',560,218]];
const holdStops=[['Brindle’s galley',163,96],['The long table',327,151],['Stillwater Room',173,216],['Reed Room',455,211],['Market stairs ↑',553,94]];
function boatPlan(below){
 const stops=below?holdStops:deckStops;
 return `<svg class="folio-boat" role="img" aria-label="${below?'Lantern Hold room sketch':'Gullet market deck sketch'}" viewBox="0 0 660 300">
 <defs><pattern id="folio-planks" width="100" height="15" patternUnits="userSpaceOnUse"><rect width="100" height="15" fill="#c39b69"/><path d="M0 14q50-2 100 0M63 0v13m-39-5q8-4 19 0" fill="none" stroke="#876543" stroke-width="1"/></pattern></defs>
 <path d="M18 155Q42 55 123 43L522 46Q609 56 643 146Q620 242 533 260L128 258Q55 247 18 155Z" fill="url(#folio-planks)" stroke="#453728" stroke-width="7"/>
 <path d="M35 154Q66 68 125 58L518 61Q594 67 626 147Q598 228 527 245L131 244Q75 232 35 154Z" fill="none" stroke="#624730" stroke-width="2"/>
 ${below?'<path d="M104 174h132v62m152 0v-62h127M128 114h73m282-5h57" stroke="#725031" fill="none" stroke-width="5"/>':'<path d="M22 156q282 16 594-7" fill="none" stroke="#6f4b31" stroke-dasharray="6 8"/>'}
 ${stops.map(([name,x,y],i)=>`<g transform="translate(${x} ${y})"><path d="m-19 4 1-13 18-7 18 6 2 13-39 1m0-13 19-9 21 9" stroke="#503d2a" fill="#d6bb87" stroke-width="2"/><text y="1" text-anchor="middle" font-size="11">${i+1}</text><text y="22" text-anchor="middle" font-size="13">${name}</text></g>`).join('')}</svg>`;
}

export function createAncestralAtlas({onClose}={}){
 const dialog=document.createElement('dialog');dialog.className='folio-dialog';dialog.setAttribute('aria-labelledby','folio-heading');document.body.append(dialog);
 let station=false,region='',plate=-1,zoom=1,mark=-1,atlas={},live=null,from='hearth',below=false,previous=null,sluice={};
 const button=(key,value,label,attr='')=>`<button type="button" data-folio-${key}="${value}" ${attr}>${label}</button>`;
 const realmButton=(id,attr='')=>button('region',id,regions[id].name,attr);
 function draw(focus){
  const entry=regions[region],wild=entry?.seed,rs=wild?passageSheets(region,live,atlas):[],r=rs[plate];
  const site=ATLAS_LOCALES.find(s=>s.region===region),edges=site?atlas[site.id].length:0;
  let body='',controls='',note='';
  if(!entry){
   body=`<div class="folio-world atlas-chart">${surveyArt(atlas,false).replaceAll('id="survey-','id="folio-survey-').replaceAll('url(#survey-','url(#folio-survey-')}${Object.entries(regions).map(([id,e])=>realmButton(id,`class="folio-pin" style="left:${e.x}%;top:${e.y}%"`)).join('')}</div>`;
   controls=Object.keys(regions).map(id=>realmButton(id)).join('');note='Open a place on the chart. The faded margins continue beyond the last survey.';
  }else if(station){
   body=`<figure class="folio-station" style="width:${zoom*100}%"><img src="${iconArt[site.id]}" alt="${site.name}, keeper’s field sketch"><figcaption>${site.name}</figcaption></figure>`;
   note=site.lead;controls=button('zoom','-1','−',`aria-label="Zoom out" ${zoom<=1?'disabled':''}`)+`<output>${zoom*100}%</output>`+button('zoom','1','+',`aria-label="Zoom in" ${zoom>=3?'disabled':''}`);
  }else if(wild&&plate<0){
   body=`<div class="folio-triptych">${rs.map((p,i)=>button('plate',i,`<canvas aria-hidden="true"></canvas><b>${p===live?'Current passage':atlas[site.id].includes(String(p.seed))?'Recovered tracing':'Impression '+['I','II','III'][i]}</b><small>${p.passage} · ${p.movement.name}</small>`)).join('')}</div>`;
   if(edges===2)controls=button('station','',site.name+' · Field sketch');
   note='Three passages, traced side by side. Select an impression to read its terrain.';
  }else{
   if(wild){
    body='<canvas class="folio-large-survey" role="img" aria-label="Passage terrain, elevation contours and numbered trail landmarks"></canvas>';
    controls=['Pootal','Gate','Arena'].map((s,i)=>button('mark',i,`${i+1} · ${s}`,`aria-pressed="${mark===i}"`)).join('');
    note=mark<0?r.blurb:['The landing where this passage begins.','The gate on the surveyed trail.','The far clearing at the end of the passage.'][mark];
   }else if(region==='hearth'){body=`<img class="folio-hub" src="${entry.art}" alt="A’jol tent map drawn in crayon on cardboard">`;note=entry.note;}
   else{body=boatPlan(below);controls=button('deck','',below?'Climb to the market deck':'Descend to the Lantern Hold');note=below?'Brindle keeps the galley below deck. The long table stands between the guest rooms and the stairs.':entry.note;}
   body=`<div class="folio-enlargement" style="width:${zoom*100}%${wild?';max-width:calc(55dvh * '+((r.cols*13+42)/(r.rows*13+42))*zoom+')':''}">${body}</div>`;
   controls+=button('zoom','-1','−',`aria-label="Zoom out" ${zoom<=1?'disabled':''}`)+`<output>${zoom*100}%</output>`+button('zoom','1','+',`aria-label="Zoom in" ${zoom>=3?'disabled':''}`);
  }
  dialog.innerHTML=`<header><div><small>THE ANCESTRAL ATLAS</small><h2 id="folio-heading">${entry?.name||'Survey of the Brown'}</h2></div>${button('close','','Close <kbd>M</kbd>')}</header>
  <nav aria-label="Atlas pages">${entry?button('back','','← '+(plate>=0||station?'Regional survey':'World chart')):''}<i>${station?'Proposed field station':r?'Passage '+r.passage:region==='stillwater'?(below?'Lower deck · Lantern Hold':'Market deck · The Gullet'):entry?.title|| (wild?'Collected impressions':'World chart')}</i></nav>
  <div class="folio-frame" tabindex="0" aria-label="Scrollable map">${body}</div><div class="folio-controls">${controls}</div>
  <p class="folio-note">${escAtlas(note)}</p>${site?`<aside class="folio-marginalia">${edges===2?`<b>${site.name}</b> · ${escAtlas(site.purpose)} <blockquote>${escAtlas(site.id==='sluice'?(sluice.ledger?SLUICE_LEDGER:'Read the keeper’s ledger in the lantern hut.'):site.fragment)}</blockquote><i>${site.id==='sluice'?'Permanent field station.':'Charted site. Not yet traversable.'}</i>`:edges===1?'One torn inscription survives. A second edge will complete the station sketch.':'The field-station inscription is lost.'}</aside>`:''}
  <footer>Wayfarer’s collection <span>Current realm · ${regions[from]?.name||'The Brown'}</span></footer>`;
  if(wild)dialog.querySelectorAll('canvas').forEach((c,i)=>paintSurvey(c,r||rs[i],mark));
  if(focus)(dialog.querySelector(focus)||dialog.querySelector('nav button')||dialog.querySelector('header button')).focus({preventScroll:true});
 }
 dialog.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if('folioClose' in d){dialog.close();return;}
  let focus='nav button';const frame=dialog.querySelector('.folio-frame');
  const center=[(frame.scrollLeft+frame.clientWidth/2)/frame.scrollWidth,(frame.scrollTop+frame.clientHeight/2)/frame.scrollHeight];
  if('folioStation' in d){station=true;zoom=1;}
  else if('folioZoom' in d){zoom=Math.max(1,Math.min(3,zoom+Number(d.folioZoom)*.5));focus=`[data-folio-zoom="${d.folioZoom}"]:not(:disabled)`;}
  else if('folioMark' in d){mark=Number(d.folioMark);focus=`[data-folio-mark="${mark}"]`;}
  else if('folioDeck' in d){below=!below;zoom=1;focus='[data-folio-deck]';}
  else if('folioBack' in d){focus=plate>=0?`[data-folio-plate="${plate}"]`:`[data-folio-region="${region}"]`;if(station){station=false;focus='[data-folio-station]';}else if(plate>=0)plate=-1;else region='';zoom=1;mark=-1;below=false;}
  else if('folioPlate' in d){plate=Number(d.folioPlate);zoom=1;mark=-1;}
  else if('folioRegion' in d){region=d.folioRegion;plate=-1;zoom=1;mark=-1;}
  draw(focus);
  const pane=dialog.querySelector('.folio-frame');
  if('folioZoom' in d)pane.scrollTo(center[0]*pane.scrollWidth-pane.clientWidth/2,center[1]*pane.scrollHeight-pane.clientHeight/2);
  if('folioMark' in d){const r=passageSheets(region,live,atlas)[plate],p=[r.pootal,r.gate,r.arena][mark];const sheet=pane.querySelector('canvas'),bounds=sheet.getBoundingClientRect(),frame=pane.getBoundingClientRect();pane.scrollBy(bounds.left-frame.left+(p.x+2)/(r.cols+3)*bounds.width-pane.clientWidth/2,bounds.top-frame.top+(p.y+2)/(r.rows+3)*bounds.height-pane.clientHeight/2);}
 });
 dialog.addEventListener('close',()=>{dialog.replaceChildren();live=null;onClose?.();if(previous?.isConnected)previous.focus({preventScroll:true});});
 return {get opened(){return dialog.open;},close:()=>dialog.close(),open(data={}){
  if(dialog.open)return;previous=document.activeElement;atlas=normalizeAtlas(data.atlas);sluice=data.sluice||{};live=data.live;from=data.from||'hearth';region='';station=false;plate=-1;mark=-1;zoom=1;below=false;draw();dialog.showModal();
 }};
}
