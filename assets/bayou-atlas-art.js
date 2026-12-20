// Two 2D cutaway survey plates. The illustration is not a collision map.
// Both sheets project +X east (right) and +Z toward the reader (down).
const W=820,H=370;
const ink='#4b3023',line='#76543a',cream='#f5dfae',red='#8c4933',sea='#416567';
const plates = {
 deck:{id:'deck',src:'./assets/bayou-deck-inkwash.webp?v=1',title:'THE GULLET',sub:'MARKET DECK · STILLWATER BASIN',
   bounds:'M133 179Q143 125 184 98Q212 86 264 87L668 87Q719 91 745 132Q754 150 762 181Q752 231 720 257Q703 269 667 274L235 275Q193 274 168 251Q146 226 133 179Z',
   inner:'M148 180Q157 132 191 106Q216 95 263 96L667 95Q710 98 734 136Q745 156 749 180Q738 226 713 248Q692 261 666 264L237 265Q194 263 179 245Q155 220 148 180Z',
   x:438,y:179,sx:20.15,sz:15.1},
 hold:{id:'hold',src:'./assets/bayou-hold-inkwash.webp?v=1',title:'THE LANTERN HOLD',sub:'LOWER DECK · CUTAWAY',
   bounds:'M101 119Q133 104 198 97L622 97Q686 100 722 112L733 133L731 242L717 255Q676 274 622 277L191 277Q128 270 101 254Z',
   inner:'M112 126Q151 111 198 107L620 107Q680 111 714 120L724 134L721 237L710 248Q671 263 618 267L192 267Q142 261 111 246Z',
   x:416,y:185,sx:23,sz:16.7},
};
const qp=(m,x,z)=>[+(m.x+x*m.sx).toFixed(2),+(m.y+z*m.sz).toFixed(2)];
const escape=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rnd=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
// Stops retain world positions; title callouts are nudged only in page space.
// Upper deck surveyed from BAYOU_STALL_LAYOUT plus GULLET_HATCH.
export const BAYOU_DECK_ATLAS_STOPS=Object.freeze([
 ['exchange','Dock Register',-10.2,-3.6,234,70],
 ['supplies','Towpath Provisions',-5.25,-3.52,345,58],
 ['salvage','Hook & Rivet',-.3,4.25,431,317],
 ['charms','Reed Reliquary',4.8,-3.58,526,58],
 ['ledger','The Silt Ledger',10.55,-3.52,658,60],
 ['stairs','Lantern Hold ↓',9.13,3.15,664,315],
].map(Object.freeze));
// Lower locations follow makeBayouBelowScene().anchors. Brindle and the Galley
// are distinct stops; both guest rooms are to port and starboard of the west wing.
export const BAYOU_HOLD_ATLAS_STOPS=Object.freeze([
 ['innkeeper','Brindle’s desk',1.85,-2.1,440,59],
 ['gather','The Long Table',-1.40,.81,390,317],
 ['roomA','Stillwater Room',-8.15,-1.9,222,61],
 ['roomB','Reed Room',-8.1,1.8,215,320],
 ['exit','Market stairs ↑',11.28,.12,678,318],
 ['tavern','Keel & Kettle',5.2,-1.4,573,58],
].map(Object.freeze));

const path=(d,stroke=line,w=1,f='none',op=1)=>`<path d="${d}" fill="${f}" stroke="${stroke}" stroke-width="${w}" opacity="${op}"/>`;
const rect=(x,y,w,h,f,stroke=ink,sw=1.6,r=1)=>`<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="${r}" fill="${f}" stroke="${stroke}" stroke-width="${sw}"/>`;
const dot=(x,y,r,f,stroke=ink,w=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${stroke}" stroke-width="${w}"/>`;
const warp=(x,y,art)=>`<g transform="translate(${x} ${y})">${art}</g>`;

function deckGrain(m){
 let nodes='';
 const random=rnd(m.id==='deck'?41287:55619);
 // Offset board joins and tiny short nib strokes: pale tar wash underneath,
 // longer dry ink edge on top, drawn only within the authored hull silhouette.
 for(let row=0;row<29;row++){
  const y=92+row*6.6,j=random()-.5;
  nodes+=path(`M105 ${y+.8}Q337 ${y-.05} 500 ${y+.8}T769 ${y+.65}`,'#f3dcb1',1.2,'none',.48);
  nodes+=path(`M105 ${y}Q320 ${y+j*3} 517 ${y+j}T767 ${y-.35}`,'#654630',.9,'none',.53);
  for(let k=0;k<9;k++){
   const x=125+k*72+random()*40,y1=y+.54,le=8+random()*34;
   nodes+=path(`M${x} ${y1}q${le/2} -1.8 ${le} .1m-${le*.66} 2.2q${le*.14} -.5 ${le*.24} 0`,'#5b422e',.62,'none',.37);
   if(k%3===row%3)nodes+=path(`M${x+4} ${y-6}l.5 5.9m-3 -3h1m4 0h1`,'#64432c',1,'none',.62);
  }
 }
 return nodes;
}
function fallbackWater(){
 let strokes='';
 const random=rnd(497);
 for(let i=0;i<75;i++){
  const x=13+random()*786,y=69+random()*275,w=8+random()*25;
  if(x>129&&x<751&&y>87&&y<277)continue;
  strokes+=path(`M${x} ${y}q${w*.33} -2 ${w*.66} -.8t${w*.34} -.45`,'#516568',.65,'none',.31);
 }
 return strokes;
}
function reeds(x,y,scale=1){
 return `<g transform="translate(${x} ${y}) scale(${scale})">${[[-12,-24],[-6,-34],[2,-28],[11,-34],[15,-22]].map(([a,b],i)=>path(`M0 0q${a*.37} -9 ${a} ${b}m0 -1l-.8 -5M${a*.4} ${b*.4}q${a*.46} -2 ${a*.59} -10`,i%2?sea:'#506055',1.3)).join('')}${path('M-21 1q17-4 42 0m-37 4q16-2 28-.5',sea,.8,'none',.62)}</g>`;
}
function compass(x,y){
 return warp(x,y,
  dot(0,0,18,'#e6c892','#604432',.8)+path('M0-18 4-4 15 0 4 4 0 20-4 4-15 0-4-4Z',ink,1,'#d1aa70')+
  path('M0-18V0L-4-4ZM0 20V0l4 4Z',ink,.6,sea)+
  '<text y="-24" text-anchor="middle" class="bayou-atlas-fine">N</text>');
}
function coil(x,y,scale=1){
 return `<g transform="translate(${x} ${y}) scale(${scale})">${path('M-14 0Q-18-16 0-17q14 0 15 10T3 7q-11 1-11-6t8-6q6 0 6 5t-4 3m-16-3q0 5 5 7t-8 9',ink,3.4)}${path('M-14 0Q-18-16 0-17q14 0 15 10T3 7q-11 1-11-6t8-6q6 0 6 5t-4 3m-16-3q0 5 5 7t-8 9','#d0a670',1.3)}</g>`;
}
function barrel(x,y,s=1){
 return `<g transform="translate(${x} ${y}) scale(${s})">${dot(0,0,9,'#c18d60')}${dot(0,0,6.5,'#cc9f6a',line,.8)}${path('M-4-6v12m4-13v14m4-13v12','#6b4a35',.72)}</g>`;
}
function lantern(x,y){
 return warp(x,y, '<ellipse cx="0" cy="0" rx="17" ry="13" fill="#f8d98b" opacity=".45"/>'+
  path('M-6 4q0-2 2-4v-4l3-2V-9h2v3l3 2v4l2 4-2 3H-4Z',ink,1.1,'#bd804e')+
  path('M-3 3v-5h6v5Z',ink,.8,'#fae2a0'));
}
function cargo(x,y,w=17,inkFill='#a97954'){
 return warp(x,y,rect(0,0,w,w*.76,inkFill,ink,1.25)+path(`M${-w*.45} ${w*.32}l${w*.9} ${-w*.64}M${-w*.22} ${-w*.35}v${w*.7}m${w*.43} 0v${-w*.7}`,line,.85));
}
function rug(x,y,w,h,color){
 let d='',p='';
 for(const o of [-1,1]){
  d+=`M${x-w/2+3} ${y+o*(h/2-2.6)}h${w-6}`;
  for(let j=4;j<w-3;j+=8)p+=`M${x-w/2+j} ${y+o*h/2}v${o*3.2}`;
 }
 return rect(x,y,w,h,color,line,.85,2)+path(d,'#ddbe82',1.17,'none',.8)+path(p,'#bb995f',.77,'none',.63);
}
function stair(x,y,w,d,up){
 let lines='';
 for(let i=0;i<8;i++){
  const t=(i+1)/9,xx=x-w/2+t*w;
  lines+=path(`M${xx} ${y-d*.48}v${d*.96}`,i%3===1?'#aa8055':'#bc9968',1.5);
 }
 return rect(x,y,w,d,'#664831',ink,1.8,1.2)+lines+
 path(`M${x-8} ${y}h16m-7-4 7 4-7 4`,'#ede1b9',1.7)+path(`M${x-w/2+3} ${y-d/2-2}h${w-4}m${-w+4} ${d+4}h${w-4}`,line,1.6,'none',up?.78:1);
}
function pier(m){
 // Last section of the surveyed Stillwater pier, offset from GULLET_CENTER,
 // drawing up from the southwest to the cut in the port rail.
 const points=[[11.2,22.5],[12.5,21.4],[13.9,20.25],[15.3,19.1],[16.6,18],[18,17]].map(([x,z])=>qp(m,2*(x-24),2*(z-15)));
 const s=points.map(([x,y],i)=>`${i?'L':'M'}${x} ${y}`).join('');
 let boards='';
 const [a,b]=[points[0],points.at(-1)],d=Math.hypot(b[0]-a[0],b[1]-a[1]),tx=(b[0]-a[0])/d,ty=(b[1]-a[1])/d;
 for(let k=0;k<d;k+=8){
  const x=a[0]+k*tx,y=a[1]+k*ty;
  boards+=path(`M${x+ty*9} ${y-tx*9}L${x-ty*9} ${y+tx*9}`,line,.8,'none',.64);
 }
 return path(s,'#627775',35,'none',.2)+path(s,ink,25)+path(s,'#c79565',21)+boards+
  points.slice(2).map(([x,y],i)=>dot(x+ty*13,y-tx*13,3.4,sea)+dot(x-ty*13,y+tx*13,3.4,sea)+(i%2?lantern(x-ty*15,y+tx*15):'')).join('');
}

function stall(x,y,i,south){
 const dyes=['#9b8e58','#a85d43','#63807a','#547469','#64514f'];
 let cloth='';
 for(let j=-29;j<=30;j+=7)cloth+=path(`M${j} -10q1 7 ${j<0?1:-1} 19`,'#e2c086',Math.abs(j)%2?1.5:1,'none',.61);
 const cut='M-31 12q5 3 10 0 5 3 10 0 6 3 11 0 6 3 11 0 5 3 10 0 5 3 10 0';
 const face=dyes[i];
 const props=[
   rect(-12,-12,15,11,'#d8b786')+path('M-12-17v10m-4-8h3m2 0h4m-9 3h4m2 0h3',ink,.75)+lantern(20,-12),
   barrel(-22,-9,.6)+barrel(-9,-10,.5)+dot(13,-11,4,'#d4a05d')+dot(24,-11,3,'#c6aa70'),
   cargo(-26,-11,12)+cargo(-13,-11,9)+path('M8-15l6 6m-7 0 7-7m7 0 6 7m-6 0 6-7',ink,1.6),
   dot(-20,-10,5,'#cfac6d')+dot(-6,-10,4,'#d2b079')+dot(9,-10,4,'#b17b59')+lantern(21,-10),
   rect(-11,-12,22,11,'#745844')+path('M-20-13h19m-19 4h19','#c79764',.8)+lantern(19,-9),
 ][i];
 return warp(x,y,`<g transform="scale(1 ${south?-1:1})">${rect(1,1,73,40,'#573d2d',ink,1.6,2)}
 ${rect(0,0,66,35,'#d2aa74',ink,1.65,2)}${props}
 ${path('M-32-7Q-15-11 0-9t32 1l-.7 20q-9 4-14 1-7 3-15 0-8 3-14 0-7 4-21 0Z',ink,1.6,face)}
 ${cloth}${path(cut,'#f1d397',1.55)}${path('M-31-6Q0-12 30-7','#f5d9a4',1.25)}${dot(-30,14,1.9,cream)}${dot(30,13,1.9,cream)}</g>`);
}
function topFixtures(m){
 const stairs=stair(...qp(m,(9.84+13.38)/2,(2.10+4.20)/2),(13.38-9.84)*m.sx,(4.20-2.10)*m.sz,false);
 return rug(441,179,533,31,'#697264')+path('M177 175Q289 178 380 175L665 177m-479 5Q439 180 694 182','#c7a76a',1.1,'none',.74)+
 BAYOU_DECK_ATLAS_STOPS.slice(0,5).map(([,_,x,z],i)=>stall(...qp(m,x,z),i,i===2)).join('')+
 [196,293,435,569,710].map((x,i)=>lantern(x,i%2?258:100)).join('')+
 coil(180,233,.67)+coil(719,210,.69)+barrel(213,237,.68)+barrel(228,243,.44)+cargo(308,245,16)+cargo(322,245,12)+
 cargo(537,243,18)+barrel(553,250,.54)+cargo(569,240,13)+stairs;
}
function bed(x,y,w,h,bunk=false){
 return warp(x,y,rect(0,0,w,h,'#87634b',ink,1.8,2)+rect(-1,0,w-6,h-5,bunk?'#95634d':'#778481',line,.9)+
 rect(-w*.30,0,w*.26,h-8,'#e2c493',line,.85)+
 path(`M${-w*.095} ${-h*.38}v${h*.76}m5 ${-h*.76}v${h*.76}m5 ${-h*.76}v${h*.76}`,'#dcc999',.82,'none',.66)+
 (bunk?path(`M${w*.23} ${-h*.46}v${h*.98}m8 ${-h*.98}v${h*.98}m-8 ${-h*.7}h8m-8 7h8m-8 7h8`,ink,1.7):''));
}
function holdFixtures(m){
 const pos=(x,z)=>qp(m,x,z);
 const bulk=([x,a,b])=>{const [xx,y0]=pos(x,a),[,y1]=pos(x,b);return path(`M${xx} ${y0}v${y1-y0}`,ink,7)+path(`M${xx+.5} ${y0}v${y1-y0}`,'#b18152',2.6);};
 const [wallX,Y]=pos(-9.43,0),[barX,barY]=pos(5.52,-2.87),[barBackX,barBackY]=pos(5.90,-4.46);
 const [stoveX,stoveY]=pos(9.47,-3.58),[innX,innY]=pos(1.85,-3.61),[tableX,tableY]=pos(-.71,2.61);
 const [roomAX,roomAY]=pos(-9.48,-2.27),[roomBX,roomBY]=pos(-9.11,2.24);
 return rug(roomAX,roomAY,125,59,'#7d8980')+rug(roomBX,roomBY,125,59,'#858766')+
 path(`M${wallX-86} ${Y}h167`,ink,5)+path(`M${wallX-85} ${Y-1}h168`,'#c5a271',2.1)+
 [[-5.66,-4.88,-3.04],[-5.66,-1.26,1.19],[-5.66,2.98,4.88]].map(bulk).join('')+
 path('M281 134q-20 0-20 21m20 63q-22-3-23-20',line,1.1,'none',.74)+
 bed(...pos(-10.97,-3.12),62,23)+bed(...pos(-10.82,2.86),61,25,true)+cargo(...pos(-12.02,-1.78),18)+cargo(...pos(-11.81,1.35),17)+
 rect(...pos(-8.06,-4.10),34,9,'#bb8960')+rect(...pos(-2.71,-3.60),83,14,'#9d634b')+
 path('M323 126h65m-56 3h43','#d7b478',1.1)+
 rug(tableX,tableY-4,133,63,'#738580')+
 rect(tableX,tableY-16,98,9,'#9b704b')+rect(tableX,tableY+17,98,9,'#a17650')+
 rect(tableX,tableY,105,22,'#b48658')+path(`M${tableX-48} ${tableY+5}h95m-95-11h95`,'#e0b67f',1.1)+
 rect(tableX-7,tableY,25,15,'#d1ad73',ink,.8)+Array.from({length:8},(_,i)=>rect(tableX-16+(i%4)*6,tableY-3.5+Math.floor(i/4)*7,5,5,(i+Math.floor(i/4))%2?'#8a573a':'#e4bf84','none',0,0)).join('')+
 dot(tableX-39,tableY-1,3.3,cream)+dot(tableX+22,tableY+4,3,cream)+lantern(tableX+39,tableY-2)+
 rect(innX,innY,36,13,'#bf935e')+rect(innX-5,innY-1,13,11,'#edd29e')+
 path(`M${innX-5} ${innY-6}v10m-4-7h3m3 1h4m-4 2h4`,line,.8)+
 rect(barBackX,barBackY,104,12,'#8c694d')+
 Array.from({length:12},(_,i)=>dot(barBackX-47+i*8.5,barBackY+(i%2?1:-1),2.5,i%3===0?'#638079':'#b8905f',ink,.75)).join('')+
 rect(barX,barY,113,17,'#a7754f')+path(`M${barX-53} ${barY-4}h103m-102 9h103`,'#deb583',1.15)+
 lantern(barX-43,barY)+lantern(barX+45,barY)+
 rect(stoveX,stoveY,36,23,'#86634b')+dot(stoveX-2,stoveY-1,9,'#725c4a',ink,1.8)+dot(stoveX-2,stoveY-2,6,'#a97951',line,.8)+
 path(`M${stoveX-4} ${stoveY-10}q-9-7-1-12`,sea,.85,'none',.58)+
 barrel(...pos(.18,-3.88),.66)+barrel(...pos(-.60,-3.90),.63)+stair(...pos(12.35,.12),40,31,true);
}
function ribs(m){
 if(m.id==='deck'){
  const n=Array.from({length:17},(_,i)=>[182+i*32,95+i*.04]);
  const p=Array.from({length:14},(_,i)=>[270+i*35,265-i*.06]);
  return path('M182 96Q219 90 265 96L696 96M268 263Q475 266 726 256',line,2.7)+
  [...n,...p].map(([x,y],i)=>dot(x,y,2.4,i%4===0?'#8d6849':'#bd9a62',ink,.92)).join('');
 }
 return [132,163,197,236,275,311,350,387,426,464,498,535,574,610,646,681,711].map((x,i)=>
  path(`M${x} ${i<2?115:105}l-3 8m2 ${i<2?130:147} -4 6`,line,2.3,'none',.82)).join('');
}
function mapMarks(m,stops){
 return stops.map(([id,name,x,z,lx,ly],i)=>{
  const [px,py]=qp(m,x,z),sgn=ly<py?-1:1;
  const d=`M${px} ${py+sgn*10}Q${px} ${ly-sgn*13} ${lx} ${ly-sgn*10}`;
  return `<g data-map-stop="${id}">${path(d,'#eed5a1',3.2)}${path(d,line,.92,'none',.94)}
    ${dot(px,py,9.5,cream,ink,1.45)}<text class="bayou-atlas-index" text-anchor="middle" x="${px}" y="${py+3.9}">${i+1}</text>
    <text class="bayou-atlas-label" text-anchor="middle" x="${lx}" y="${ly+4}">${escape(name)}</text></g>`;
 }).join('');
}
function lowerPurl(m){
 return path('M105 285q164 17 312 12t292-11m-585 7q283 26 581 2m-531 8q68 8 130 9m205-3q111-1 163-10',sea,1.05,'none',.30);
}
export function bayouAtlasPlate(below){
 const m=below?plates.hold:plates.deck, p=`bayou-atlas-${m.id}`;
 const stops=below?BAYOU_HOLD_ATLAS_STOPS:BAYOU_DECK_ATLAS_STOPS;
 const accessible=below?'Lantern Hold cutaway chart. West: Stillwater and Reed Rooms. Center: the Long Table. East: Brindle, the Keel and Kettle, and the market stairs.':'The Gullet market deck chart. Board by the Lantern Pier from the southwest. The five counters surround an open central aisle; Lantern Hold stairs are at the southeast.';
 return `<svg class="folio-boat" role="img" aria-label="${accessible}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
 <title>${m.title} — ${m.sub}</title><desc>${accessible}</desc>
 <defs><clipPath id="${p}-floor"><path d="${m.inner}"/></clipPath>
 <linearGradient id="${p}-wood" x1="15%" y1="4%" x2="80%" y2="92%"><stop stop-color="#d4b17f"/><stop offset=".45" stop-color="${below?'#bf996d':'#caa16e'}"/><stop offset=".69" stop-color="#d6b682"/><stop offset="1" stop-color="#a98059"/></linearGradient>
 <radialGradient id="${p}-wash"><stop stop-color="#dfc394" stop-opacity="0"/><stop offset=".74" stop-color="#815b3b" stop-opacity=".07"/><stop offset="1" stop-color="#814b2d" stop-opacity=".27"/></radialGradient></defs>
 <rect width="${W}" height="${H}" fill="#e3c797"/>
 <image href="${m.src}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="none" aria-hidden="true"/>
 <rect width="${W}" height="${H}" fill="url(#${p}-wash)"/>
 <g stroke-linecap="round" stroke-linejoin="round">
 ${path('M8 11Q321 5 811 10L811 359Q424 365 9 359ZM15 17Q405 12 804 17L804 353Q411 357 16 352Z','#926a45',1.0,'none',.55)}
 ${below?lowerPurl(m):fallbackWater()+pier(m)+reeds(47,249,.91)+reeds(770,104,.64)+reeds(786,267,.55)}
 ${path(m.bounds,sea,14,'none',.21)}${path(m.bounds,ink,4.1,below?'#8b694d':'#936b46')}${path(m.inner,'#edc691',2.65,`url(#${p}-wood)`)}
 <g clip-path="url(#${p}-floor)">
  <svg x="97" y="86" width="671" height="193" viewBox="360 133 595 329" preserveAspectRatio="none" opacity=".38" style="mix-blend-mode:multiply" aria-hidden="true">
   <image href="${m.src}" x="0" y="0" width="1312" height="592"/>
  </svg>
  ${deckGrain(m)}${below?holdFixtures(m):topFixtures(m)}
 </g>
 ${path(m.inner,ink,1.55)}${ribs(m)}
 ${below?'':`${path('M190 242q4 7 14 10',cream,1.6)}${path('M63 328q23-9 33-20',line,1.35)}<text class="bayou-atlas-label bayou-atlas-pier-label" x="29" y="340" transform="rotate(-6 29 340)">Lantern Pier</text>`}
 ${coil(48,266,.65)}${compass(765,321)}
 <text class="bayou-atlas-title" x="33" y="36">${m.title}</text>
 <text class="bayou-atlas-fine" x="34" y="48">${m.sub}</text>
 <text class="bayou-atlas-fine" x="218" y="351">BAYOU BAZAAR  /  FIELD SURVEY  ${below?'II':'I'}</text>
 ${mapMarks(m,stops)}
 </g></svg>`;
}
