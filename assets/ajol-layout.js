// Hand-placed on the dry west shoulder of the Brownwell road, north of the stream.
export const AJOL_YARD = Object.freeze({ col: 11.12, row: 20.04, face: Math.PI/2 });
export const AJOL_TARGETS = Object.freeze([[-1.56,-.26],[1.54,-.02]]);
// These are narrow corrections to the shipped placement map, not a replacement
// for it. If a Workshop project has repositioned one of these trees, keep it.
export const AJOL_TREE_EDITS = [
  {id:'tree:21',original:[-7.38,10.50],grid:[8.02,19.46],scale:.89},
  {id:'tree:24',original:[-3.04,12.64],grid:[9.18,23.68],scale:.84},
  {id:'tree:25',original:[-23.98,17.70],grid:[3.85,26.75],scale:1},
];
export function ajolToWorld(origin,x,z,face){
  const c=Math.cos(face),s=Math.sin(face);
  return {x:origin.x+x*c+z*s,z:origin.z-x*s+z*c};
}
export function releaseAjolYard(view, apply){
  for(const e of view.levelEntries){
    const p=e.obj.position, edit=AJOL_TREE_EDITS.find(t=>t.id===e.id);
    if(edit && Math.hypot(p.x-edit.original[0],p.z-edit.original[1])<.3){
      const dest=view.worldPos(...edit.grid);
      // Tree editor transforms are centered vertically; retain the original
      // ground-relative center when scaling so roots still sit on terrain.
      const rel=p.y-view.groundY(p);
      apply(e,{position:[dest.x,dest.y+rel*edit.scale,dest.z],scale:e.obj.scale.toArray().map(v=>v*edit.scale)});
    }
    if(e.id==='scenery:Root mound:-11.000,-0.039,5.000:0'&&Math.hypot(p.x+11,p.z-5)<.3)
      apply(e,{hidden:true});
  }
}
