import {fieldFlags} from './field-art-flags.js';
// A visual-only planting and contour plan in procedural realm grid units.
import {GROUND,PATH,WATER,ROCK,AREA} from './realm-gen.js';
const TAU=Math.PI*2;
export function wantsFjartsRockNests(){
  const flags=fieldFlags();
  return flags.get('paperFjartsRocks')==='1'&&flags.get('paperFjartsFlora')==='1'&&flags.get('paperFjartsRockNests')==='1';
}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const fade=(a,b,v)=>{const q=clamp((v-a)/(b-a),0,1);return q*q*(3-2*q);};
const sq=(x,y)=>x*x+y*y;
const hash=(x,y,k=0)=>{
  let h=Math.imul(Math.round(x*100)+k*691,1597334677)^Math.imul(Math.round(y*100)+k*1171,3812015801);
  h=Math.imul(h^(h>>>16),0x7feb352d);return ((h^(h>>>15))>>>0)/4294967296;
};
export function fjartsRockNestPlan(realm,extraMarks=[]) {
  if (realm?.id!=='fords') return null;
  const {cols,rows,type}=realm;
  const tile=(x,y)=>{
    const i=Math.round(x),j=Math.round(y);
    return i<0||i>=cols||j<0||j>=rows?-1:type[j*cols+i];
  };
  const rocks=realm.props.filter(p=>p.k==='boulder');
  const older=realm.props.filter(p=>['root','reed','shroom','runestone','willow','willowLow'].includes(p.k));
  const marks=[realm.spawn,realm.pootal,realm.arena?.center,realm.arena,realm.seep,
    ...(realm.hazards||[]),...(realm.caches||[]),...extraMarks].filter(p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y));
  const protectedCell=(x,y)=>{
    const i=Math.round(y)*cols+Math.round(x), a=realm.area[i];
    return a===AREA.arena||a===AREA.landing||marks.some(p=>sq(p.x-x,p.y-y)<Math.pow(Math.max(2,(p.r||0)+.65),2));
  };
  const of=(t,x,y,radius=1.4)=>{
    let out=null, best=radius*radius;
    for(let j=Math.floor(y-radius);j<=Math.ceil(y+radius);j++)
      for(let i=Math.floor(x-radius);i<=Math.ceil(x+radius);i++){
        const d=sq(i-x,j-y);if(d<=best&&tile(i,j)===t){best=d;out={x:i,y:j,d:Math.sqrt(d)};}
      }
    return out;
  };
  const lips=[], plants=[];
  const sites=rocks.filter(p=>p.x>=2&&p.x<=cols-3&&p.y>=2&&p.y<=rows-3&&
    [GROUND,ROCK].includes(tile(p.x,p.y))&&!protectedCell(p.x,p.y)&&!of(PATH,p.x,p.y,1.15));
  const order=sites.map(p=>({p,w:of(WATER,p.x,p.y,2.5),key:hash(p.x,p.y,21)}));
  order.sort((a,b)=>(Number(!a.w)-Number(!b.w))||(a.key-b.key));
  const terrain=new Map();
  const put=(a)=>{
    const i=Math.floor(a.x),j=Math.floor(a.y);
    for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
      const key=(j+dy)*cols+i+dx;
      (terrain.get(key)||terrain.set(key,[]).get(key)).push(a);
    }
  };
  for(const {p,w,key} of order){
    if(lips.length>=66)break;
    if(lips.some(l=>sq(l.x-p.x,l.y-p.y)<1.34*1.34))continue;
    const r=clamp(p.s*.63+.25,.66,1.53);
    const lip={x:p.x,y:p.y,r,h:.09+key*.085,angle:w?Math.atan2(p.y-w.y,p.x-w.x):p.r,wet:!!w};
    lips.push(lip);put(lip);
    const waterAngle=w?Math.atan2(w.y-p.y,w.x-p.x):p.r;
    for(let g=0;g<(w?2:1)&&plants.length<88;g++){
      let placed=false;
      for(let a=0;a<12&&!placed;a++){
        const side=(a%2===0?1:-1), offset=(.35+Math.ceil(a/2)*.35)*side;
        const angle=waterAngle+(g?Math.PI:0)+offset;
        const distance=clamp(p.s*.53+.27,.56,1.43)+.085*(a%3);
        const x=p.x+Math.cos(angle)*distance,y=p.y+Math.sin(angle)*distance;
        if(tile(x,y)!==GROUND||protectedCell(x,y)||of(PATH,x,y,.92))continue;
        if(rocks.some(q=>q!==p&&sq(q.x-x,q.y-y)<Math.pow(.53*q.s+.10,2)))continue;
        if(older.some(q=>sq(q.x-x,q.y-y)<.53*.53)||plants.some(q=>sq(q.x-x,q.y-y)<.64*.64))continue;
        const u=hash(x,y,9),wet=!g&&!!of(WATER,x,y,1.52);
        const kind=wet?'reed':u<.38?'fern':u<.67?'moss':u<.86?'sedge':'rust';
        plants.push({x,y,kind,angle:TAU*u,scale:.68+hash(x,y,3)*.31,anchor:p});
        placed=true;
      }
    }
  }
  function liftAt(x,y){
    const items=terrain.get(Math.floor(y)*cols+Math.floor(x));
    if(!items?.length||![GROUND,ROCK].includes(tile(x,y))||protectedCell(x,y))return 0;
    const water=of(WATER,x,y,.94),path=of(PATH,x,y,1.19);
    if(path&&path.d<=.71||water&&water.d<=.63)return 0;
    const edge=(water?fade(.63,.94,water.d):1)*(path?fade(.71,1.19,path.d):1);
    let out=0;
    for(const a of items){
      const dx=x-a.x,dy=y-a.y,d=Math.hypot(dx,dy)/a.r;
      if(d>=1)continue;
      const swing=.56+.44*(.5+.5*Math.cos(Math.atan2(dy,dx)-a.angle));
      const skirt=fade(0,.19,d)*(1-fade(.26,1,d))*a.h;
      out=Math.max(out,edge*swing*skirt);
    }
    return out;
  }
  return {lips,plants,liftAt,tile};
}

