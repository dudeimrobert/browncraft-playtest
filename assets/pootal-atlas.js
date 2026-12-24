import {SLUICE_LEDGER} from './drowned-sluice.js?v=expand-1';
import {GAUGE_RECORD,normalizeGauge} from './burden-gauge.js';
import {WICK_TALLY,normalizeWick} from './last-wick.js';
export const stationNote=(site,sluice,gauge,wick)=>site.id==='sluice'?(sluice?.ledger?SLUICE_LEDGER:'Read the keeper’s ledger in the lantern hut.'):site.id==='gauge'?(normalizeGauge(gauge).board?GAUGE_RECORD:'Compare the two instruments at the survey station.'):(normalizeWick(wick).tally?WICK_TALLY:'Find the keeper’s hearth and read the tally left there.');
export const ATLAS_LOCALES=Object.freeze([
 {id:'sluice',region:'fords',name:'The Drowned Sluice',realm:'Weeping Fjarts',lead:'After the Brownwell answers, follow the stalled water to an abandoned keeper’s station.',hint:'Recover two torn edges in separate Weeping Fjarts passages.',purpose:'A permanent field station where a sluice keeper’s records carry the Missing Minute investigation onward.',fragment:'Keeper’s note: The feed stopped before the gate moved. A’jol reported the same break. I marked both readings on the same line.'},
 {id:'gauge',region:'steppe',name:'The Burden Gauge',realm:'Assfall Steppes',lead:'The survey strokes on the chart match old pressure marks cut into a terrace.',hint:'Recover two torn edges in separate Assfall Steppes passages.',purpose:'An abandoned survey station that tells how the terraces used to hold pressure, before Vuldross.',fragment:'A surveyor marked two dials and an old terrace relief.'},
 {id:'wick',region:'ember',name:'Last Wick Refuge',realm:'Emberpood',lead:'A hand-drawn wick points to a refuge off the old cinder road.',hint:'Recover two torn edges in separate Emberpood passages.',purpose:'A sheltered keeper’s hearth tracing what the last flame once protected.',fragment:'Hearth tally: The vent was shut. It answered anyway. We had one good breath between surges until last night.'},
]);
const key=/^[a-zA-Z0-9_-]{1,96}$/;
export function normalizeAtlas(raw){
 return Object.fromEntries(ATLAS_LOCALES.map(({id})=>[id,[...new Set((Array.isArray(raw?.[id])?raw[id]:[]).filter(s=>typeof s==='string'&&key.test(s)))].slice(0,2)]));
}
export function pendingScrap(raw,region,passage,storyComplete){
 const site=ATLAS_LOCALES.find(r=>r.region===region), state=normalizeAtlas(raw);
 if(!storyComplete||!site||typeof passage!=='string'||!key.test(passage)||state[site.id].includes(passage)||state[site.id].length===2)return null;
 return site;
}
export function collectScrap(raw,region,passage,storyComplete){
 const site=pendingScrap(raw,region,passage,storyComplete);
 if(!site)return null;
 const state=normalizeAtlas(raw);state[site.id].push(passage);
 return {state,site,count:state[site.id].length};
}
const html=s=>String(s).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
// Coordinates use the same survey sheet for terrain, routes and overlaid controls.
const terrainArt = './assets/pootal-quill.webp';
const essenceArt = './assets/pootal-essence.webp';
export const iconArt = {
 hearth:'./assets/pootal-quill/hearth.webp',
 market:'./assets/pootal-quill/market.webp',
 pootal:'./assets/pootal-quill/pootal.webp',
 sluice:'./assets/pootal-quill/sluice.webp',
 gauge:'./assets/pootal-quill/gauge.webp',
 wick:'./assets/pootal-quill/wick.webp'
};
export function surveyArt(state,showPlans){
 const depth=s=>showPlans?2:state[s.id].length;
 const stamp=(symbol,x,y,size)=>`<g transform="translate(${x} ${y})"><ellipse class="survey-pin-paper" rx="${size*.59}" ry="${size*.41}" fill="url(#survey-pin-paper)"/><image class="survey-mark" href="${iconArt[symbol]}" x="${-size/2}" y="${-size*.62}" width="${size}" height="${size}"/></g>`;
 const sites=[[777,95],[826,239],[723,363]];
 return `<svg class="survey-art" viewBox="0 0 1000 520" aria-hidden="true"><defs>
 <pattern id="survey-grid" width="100" height="100" patternUnits="userSpaceOnUse"><path d="M100 0H0V100" fill="none" stroke="#604d34" opacity=".29" stroke-width="1.15"/></pattern>
 <radialGradient id="survey-pin-paper"><stop offset="48%" stop-color="#f3d9a4" stop-opacity=".95"/><stop offset="82%" stop-color="#f3d9a4" stop-opacity=".65"/><stop offset="100%" stop-color="#f3d9a4" stop-opacity="0"/></radialGradient>
 <radialGradient id="survey-reveal"><stop offset="46%" stop-color="white"/><stop offset="72%" stop-color="white" stop-opacity=".83"/><stop offset="100%" stop-color="white" stop-opacity="0"/></radialGradient>
 <mask id="survey-revealed-terrain" maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="520" style="mask-type:alpha">
 <ellipse fill="url(#survey-reveal)" cx="151" cy="193" rx="156" ry="126"/><ellipse fill="url(#survey-reveal)" cx="253" cy="222" rx="107" ry="67"/><ellipse fill="url(#survey-reveal)" cx="330" cy="246" rx="120" ry="88"/>
 ${ATLAS_LOCALES.map((s,i)=>{const count=depth(s);const [x,y]=sites[i];return count?`<ellipse class="survey-reveal-patch edges-${count}" cx="${x}" cy="${y}" rx="${count===1?61:132}" ry="${count===1?46:93}" opacity="${count===1?.48:1}" fill="url(#survey-reveal)"/>`:''}).join('')}
 </mask>
 </defs><rect width="1000" height="520" fill="#d5b680"/>
 <image href="${essenceArt}" x="0" y="0" width="1000" height="520" preserveAspectRatio="none"/>
 <g class="survey-eddy" fill="none" stroke="#e6d29c" stroke-width="1.8" stroke-linecap="round" opacity=".46"><path d="M485 279c90-94 289-62 255 31-22 57-133 46-107-3 18-31 70-22 65 3M343 418c81-70 236-78 208-2-13 33-90 56-111 19-12-23 23-55 61-46M610 151c31-82 191-142 297-94 70 31 23 102-35 79"/></g>
 <image href="${terrainArt}" x="0" y="0" width="1000" height="520" preserveAspectRatio="none" mask="url(#survey-revealed-terrain)"/>
 <rect width="1000" height="520" fill="url(#survey-grid)"/>
 <g fill="none" stroke-linecap="round" class="survey-ink-routes"><path d="M157 201Q226 190 249 222T330 261" stroke="#43594c" stroke-width="3"/><path d="M333 262Q463 306 556 214" stroke="#87422e" stroke-dasharray="6 8" stroke-width="3"/></g>
 ${stamp('hearth',157,185,83)}${stamp('market',330,239,91)}${stamp('pootal',556,201,83)}
 ${ATLAS_LOCALES.map((s,i)=>{const count=depth(s);if(!count)return '';const [x,y]=sites[i];return `<g class="survey-find edges-${count}" transform="translate(${x} ${y})"><path class="survey-wash" d="M-48 1Q-54-17-30-19T4-26Q46-33 45-9t-8 25q-12 15-39 6T-48 1Z"/>${stamp(s.id,0,0,77)}</g>`;}).join('')}
 <g class="survey-coords">${Array.from({length:10},(_,i)=>`<text x="${50+i*100}" y="18">${String.fromCharCode(65+i)}</text>`).join('')}${[1,2,3,4,5].map((n,i)=>`<text x="12" y="${55+i*100}">0${n}</text>`).join('')}</g>
 <g class="survey-script"><text x="564" y="454" transform="rotate(-5 564 454)">Uncharted</text></g>
 <g transform="translate(925 421)" stroke="#544739"><path d="m0-30 7 24 17 6-18 4-6 23-5-23-19-4 18-6Z" fill="#dbcca4"/><path d="m0-30 1 30 6-6ZM0 27V0l-5 4Z" fill="#544739"/><text y="-35" text-anchor="middle" stroke="none" fill="#443829">N</text></g></svg>`;
}
export function atlasMarkup({from='hearth',choices=[],atlas={},sluice={},gauge={},wick={},review=false,showPlans=false}={}){
 const state=normalizeAtlas(atlas), chart=normalizeAtlas(atlas);
 for(const s of ATLAS_LOCALES)if((from===s.id||choices.some(r=>r.id===s.id&&r.available))&&chart[s.id].length<2)chart[s.id]=['route','open'];
 const nameFor=id=>({hearth:'A’jol',stillwater:'Bayou Bazaar',fords:'Weeping Fjarts',steppe:'Assfall Steppes',ember:'Emberpood',sluice:'The Drowned Sluice',gauge:'The Burden Gauge',wick:'Last Wick Refuge'})[id]||'The Brown';
 const action=(id,title,css)=>choices.some(r=>r.id===id&&r.available)
 ?`<button type="button" class="atlas-pin ${css}" ${review?`data-review-route="${id}"`:`data-realm="${id}"`}>${title}</button>`
 :`<span class="atlas-pin ${css}" ${from===id?'aria-current="location"':''}>${title}${from===id?'<small>You are here</small>':''}</span>`;
 return `<div class="atlas-sheet"><div class="atlas-title"><span>A WAYFARER’S CHART</span><i>Survey of the Brown</i></div>
 <div class="atlas-viewport" tabindex="0" role="region" aria-label="World map, scroll horizontally on narrow screens"><div class="atlas-chart">${surveyArt(chart,showPlans)}
 ${action('hearth','A’jol','atlas-home')}${action('stillwater','Bayou Bazaar','atlas-market')}${action('brown','Into the Brown','atlas-brown')}
 ${ATLAS_LOCALES.map(s=>{const count=chart[s.id].length;if(!count&&!showPlans)return '';const label=`<small>${s.realm}</small>${count===2||showPlans?html(s.name):'A torn inscription'}`;
 return review?`<button type="button" class="survey-label label-${s.id}" data-pin="${s.id}">${label}</button>`:choices.some(r=>r.id===s.id&&r.available)?`<button class="survey-label label-${s.id}" type="button" data-realm="${s.id}">${label}</button>`:`<span class="survey-label label-${s.id}">${label}</span>`;}).join('')}
 </div></div><div class="atlas-key">━ Permanent passage &nbsp; ┄ Random landing <span>Survey grid · A–J</span></div></div>
 <p class="atlas-location">Current location: <strong>${html(nameFor(from))}</strong></p>
 <details class="atlas-archive" ${review?'open':''}><summary>Torn chart · ${ATLAS_LOCALES.reduce((n,s)=>n+state[s.id].length,0)} / 6 edges</summary>
 <p>${review?'Review mode can reveal all three plans without unlocking anything in your game.':'After resolving the Brownwell’s first mystery, look for torn chart edges on expeditions. Charting a clue does not open a route to an unbuilt location.'}</p>
 <div class="atlas-archive-grid">${ATLAS_LOCALES.filter(s=>showPlans||state[s.id].length).map(s=>{const found=state[s.id].length;return `<article><small>${s.realm} · ${found}/2 edges</small><h3>${showPlans||found===2?s.name:'Uncharted waypoint'}</h3><p>${showPlans||found===2?s.lead:s.hint}</p>${showPlans||found===2?`<p>${s.purpose}</p><blockquote>${html(stationNote(s,sluice,gauge,wick))}</blockquote><strong>${review?'Proposed permanent locale':s.id==='wick'?'Permanent keeper’s hearth':'Permanent field station'}</strong>`:''}</article>`;}).join('')}</div></details>`;
}

/** Choose a reachable bank cell several tiles off the Pootal, stable for this passage. */
export function atlasScrapTile(realm,walkable){
 const p=realm.pootal, c=realm.cols, r=realm.rows;
 const excluded=[...realm.caches,...realm.hazards,...realm.packs.flatMap(pack=>pack.members)];
 const candidates=[];
 for(let y=p.y-10;y<=Math.min(r-2,p.y+5);y++)for(let x=p.x-8;x<=p.x+8;x++){
   const d=Math.hypot(x-p.x,y-p.y);
   if(d<4||d>10||x<=0||x>=c-1||y<=0||!realm.reach[y*c+x]||!walkable(x,y))continue;
   if(excluded.some(o=>Math.hypot(o.x-x,o.y-y)<1.6))continue;
   candidates.push({x,y});
 }
 const hash=[...String(realm.seed)].reduce((n,ch)=>(n*31+ch.charCodeAt(0))>>>0,0);
 // Deterministic, reachable fallback directly along the generator's guaranteed corridor.
 return candidates[hash%candidates.length] || realm.route.find(({x,y})=>Math.hypot(x-p.x,y-p.y)>=4 && realm.reach[y*c+x]&&walkable(x,y)) || null;
}
