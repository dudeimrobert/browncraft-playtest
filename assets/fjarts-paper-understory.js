import {fieldFlags} from './field-art-flags.js';
import * as T from 'three';
import {GROUND,WATER,AREA} from './realm-gen.js';
const reedURL=new URL('./models/scenery/fjarts-paper-reeds.glb',import.meta.url).href;
const growthURL=new URL('./models/scenery/fjarts-paper-understory.glb',import.meta.url).href;
const SAMPLE='paperFjartsFlora', PHI=2.399963;
const PLANTS=['rust','ochre','fern','moss'];

const gridIndex=(r,x,z)=>Math.round(z)*r.cols+Math.round(x);
const cell=(r,x,z)=>r.type[gridIndex(r,x,z)];
const closest=(items,x,z)=>items.reduce((n,p)=>Math.min(n,Math.hypot(p.x-x,p.y-z)),Infinity);
const hash=(x,z)=>((Math.round(x*100)*73856093 ^ Math.round(z*100)*19349663)>>>0);
function nearWater(r,x,z){
  const i=Math.round(x),j=Math.round(z);
  return [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]].some(([a,b])=>cell(r,i+a,j+b)===WATER);
}

// Seeded dressing only. No writes to terrain, actor positions or gameplay state.
export function fjartsPaperFloraPlan(r){
  const reeds=r.props.filter(p=>p.k==='reed');
  const fungus=r.props.filter(p=>p.k==='shroom');
  const trees=r.props.filter(p=>p.k==='willow'||p.k==='willowLow');
  const marks=r.props.filter(p=>p.k==='runestone'||p.k==='ruin');
  const reserved=[r.pootal,r.spawn,r.seep,...(r.caches||[]),...marks].filter(Boolean);
  const eligible=(x,z,edge=1.2)=>{
    if(x<1||z<1||x>=r.cols-1||z>=r.rows-1||cell(r,x,z)!==GROUND)return false;
    const idx=gridIndex(r,x,z),zone=r.area[idx],dist=r.trailDist[idx];
    return zone!==AREA.landing&&zone!==AREA.arena&&dist>=edge&&
      closest(reserved,x,z)>1.45&&!(r.hazards||[]).some(p=>Math.hypot(p.x-x,p.y-z)<(p.r||.8)+.54);
  };
  // Preserve every original shore anchor. Distribute detailed clumps through
  // the route; lightweight folded silhouettes carry the distant banks.
  const hero=new Set();
  for(let slice=0;slice<6;slice++){
    const local=reeds.filter(p=>Math.min(5,Math.floor(p.y/r.rows*6))===slice);
    local.sort((a,b)=>{
      const score=p=>Math.abs(r.trailDist[gridIndex(r,p.x,p.y)]-3.4)+(hash(p.x,p.y)%100)*.004;
      return score(a)-score(b);
    });
    for(const p of local.slice(0,9))hero.add(p);
  }
  const reedSlots=reeds.map(p=>{
    const i=gridIndex(r,p.x,p.y),edge=r.trailDist[i];
    const danger=closest(reserved,p.x,p.y)<1.55||(r.hazards||[]).some(h=>Math.hypot(h.x-p.x,h.y-p.y)<(h.r||.8)+.52);
    return {...p,k:hero.has(p)?'reed-'+hash(p.x,p.y)%3:'reed-light',
      size:Math.min((edge<1.45||danger) ? .52 : 1.32,p.s*.87)};
  });
  const fungusSlots=fungus.map(p=>{
    const k=hash(p.x,p.y)%3===0?'ochre':'rust';
    const dist=r.trailDist[gridIndex(r,p.x,p.y)];
    const nearMark=closest(reserved,p.x,p.y)<1.45||(r.hazards||[]).some(h=>Math.hypot(h.x-p.x,h.y-p.y)<(h.r||.8)+.50);
    return {...p,k,size:Math.min(nearMark ? .66 : dist<1.35 ? .90 : 1.42,.52+p.s*.96)};
  });
  const details=[];
  // Small clusters around dry roots, not uniform scatter on the central walk.
  const ranked=trees.filter(p=>!p.arena).sort((a,b)=>hash(a.x,a.y)-hash(b.x,b.y));
  for(const p of ranked){
    if(details.length>=62)break;
    for(let k=0;k<4;k++){
      const angle=p.r+k*PHI,rr=1.0+.32*(k%2),x=p.x+Math.cos(angle)*rr,z=p.y+Math.sin(angle)*rr;
      if(!eligible(x,z)||closest(trees,x,z)<.64||closest(fungus,x,z)<.66||closest(details,x,z)<.72)continue;
      const key=['fern','moss','ochre','rust'][k];
      if((k===2||k===3)&&nearWater(r,x,z))continue;
      details.push({x,y:z,k:key,r:angle,size:[1.24,1.24,1.05,1.10][k]});
      if(details.length>=62)break;
    }
  }
  return {reedSlots,fungusSlots,details,hero:hero.size};
}

// Shared silhouette for background clumps: creased blades and faceted seed
// heads use the same vertex-dyed palette without repeating the detailed mesh.
function lightReeds(){
  const positions=[],colors=[],uvs=[];
  const pal=[new T.Color('#6c7649'),new T.Color('#4f6847'),new T.Color('#a0925d'),new T.Color('#8e6d47')];
  const face=(a,b,c,col)=>{
    positions.push(...a,...b,...c);for(let i=0;i<3;i++)colors.push(col.r,col.g,col.b);
    uvs.push(0,0,1,0,.52,1);
  };
  for(let i=0;i<8;i++){
    const a=i*PHI,c=Math.cos(a),s=Math.sin(a),x=c*.20,z=s*.20,h=.65+(i%5)*.14,l=.20+(i%4)*.08,w=.044+(i%3)*.009;
    const at=(t,u)=>[x+c*l*t*t-s*u,h*t,z+s*l*t*t+c*u];
    for(let j=0;j<3;j++){
      const lo=j/3,hi=(j+1)/3;
      for(const sign of [-1,1]){
        const pa=at(lo,0),pb=at(lo,sign*w*(1-lo*.94)),pc=at(hi,0),pd=at(hi,sign*w*(1-hi*.94));
        face(pa,pb,pc,pal[sign<0?1:0]);if(j<2)face(pc,pb,pd,pal[sign<0?1:0]);
      }
    }
  }
  for(let i=0;i<3;i++){
    const x=(i-1)*.18,z=i%2*.18,h=1.24+i*.17,w=.011;
    face([x-w,0,z],[x+w,0,z],[x+w,h,z],pal[2]);face([x-w,0,z],[x+w,h,z],[x-w,h,z],pal[2]);
    for(const t of [0,1]){
      const e=(a,y)=>t?[x,y,z+a]:[x+a,y,z];
      face(e(-.04,h-.19),e(.04,h-.19),e(.03,h+.02),pal[3]);face(e(-.04,h-.19),e(.03,h+.02),e(-.03,h+.02),pal[3]);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
  return g;
}
export async function mountFjartsPaperFlora(world){
  const flags=fieldFlags();
  if(world.zone?.id!=='fords'||!world.realm||world.editorMode||flags.get(SAMPLE)!=='1')return null;
  const host=world.zoneGroup,realm=world.realm;
  const old=new Map(host.children.filter(o=>o.isInstancedMesh&&['realm-reeds','realm-shrooms'].includes(o.name)).map(o=>[o,o.visible]));
  if(!old.size)return null;
  const results=await Promise.allSettled([world.gltfLoader.loadAsync(reedURL),world.gltfLoader.loadAsync(growthURL)]);
  const scenes=results.map(x=>x.status==='fulfilled'?x.value.scene:null);
  const group=new T.Group(),batches=[];
  group.name='fjarts-paper-understory';
  const geometries=new Set(),materials=new Set(),textures=new Set(),images=new Set();
  for(const s of scenes)s?.traverse(o=>{if(o.isMesh){geometries.add(o.geometry);materials.add(o.material);}});
  let disposed=false;
  const setEnabled=on=>{if(disposed)return;group.visible=!!on;for(const [o,v] of old)o.visible=on?false:v;};
  function dispose(){
    if(disposed)return;setEnabled(false);disposed=true;group.removeFromParent();
    for(const b of batches)b.dispose();
    for(const g of geometries)g.dispose();
    for(const m of materials){for(const v of Object.values(m))if(v?.isTexture)textures.add(v);m.dispose();}
    for(const t of textures){if(t.source?.data)images.add(t.source.data);t.dispose();}
    for(const src of images)src.close?.();
  }
  try{
    if(scenes.some(s=>!s)||world.zoneGroup!==host||world.realm!==realm||!host.parent||!world.isConnected){dispose();return null;}
    const [reed,growth]=scenes;reed.updateMatrixWorld(true);growth.updateMatrixWorld(true);
    const plan=fjartsPaperFloraPlan(realm),normal=new T.Vector3(0,1,0);
    const assets=new Map();
    for(const [s,keys] of [[reed,['reed-0','reed-1','reed-2']],[growth,PLANTS]]){
      for(const k of keys){
        const m=s.getObjectByName(k);if(!m?.isMesh)throw Error('Missing paper flora mesh: '+k);
        m.material.roughness=1;m.material.metalness=0;
        assets.set(k,{geometry:m.geometry,material:m.material,matrix:m.matrixWorld});
      }
    }
    const lightGeo=lightReeds(),lightMat=new T.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:0,side:T.DoubleSide,map:assets.get('reed-0').material.map});
    geometries.add(lightGeo);materials.add(lightMat);
    assets.set('reed-light',{geometry:lightGeo,material:lightMat,matrix:new T.Matrix4()});
    for(const m of materials){
      m.customProgramCacheKey=()=> 'fjarts-paper-flora-dusk-1';
      m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n totalEmissiveRadiance += .15 * diffuseColor.rgb;');};
    }
    const nests=world.fjartsRockNests;
    const companions=(nests?.plants||[]).filter(p=>!plan.details.some(q=>Math.hypot(q.x-p.x,q.y-p.y)<.65))
      .map(p=>({...p,k:p.kind==='reed'?'reed-'+hash(p.x,p.y)%3:p.kind==='sedge'?'fern':p.kind,
        r:p.angle,size:p.scale*(p.kind==='reed'?1.09:p.kind==='moss'?1.12:.91),rockCompanion:true}));
    const slots=[...plan.reedSlots,...plan.fungusSlots,...plan.details,...companions];
    for(const [k,a] of assets){
      const pos=slots.filter(p=>p.k===k);if(!pos.length)continue;
      const b=new T.InstancedMesh(a.geometry,a.material,pos.length);
      b.name='fjarts-paper-'+k;b.castShadow=false;b.receiveShadow=true;
      const m=new T.Matrix4(),q=new T.Quaternion(),scale=new T.Vector3();
      pos.forEach((p,i)=>{
        const lift=nests?.liftAt(p.x,p.y)||0;
        b.setMatrixAt(i,m.compose(world.worldPos(p.x,p.y,.022+lift),q.setFromAxisAngle(normal,p.r),scale.setScalar(p.size)).multiply(a.matrix));
      });
      b.instanceMatrix.needsUpdate=true;b.computeBoundingBox();b.computeBoundingSphere();batches.push(b);group.add(b);
    }
    group.userData={reeds:plan.reedSlots.length,heroReeds:plan.hero,fungi:plan.fungusSlots.length,rootDetails:plan.details.length,rockCompanions:companions.length,rockReeds:companions.filter(p=>p.kind==='reed').length,batches:batches.length};
    host.add(group);setEnabled(true);return {group,dispose,setEnabled};
  }catch(e){dispose();throw e;}
}
