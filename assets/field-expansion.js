// The five approved field-site expansions (Rob, 2026-12-23). Pure rules only, shared by scenery, collision and tests.
// Every area is optional. No puzzle step, order, save field or reward lives here.
// ?fieldExpansion=0 returns every site to r2.
import {fieldFlags} from './field-art-flags.js';
let on;
export const expansionEnabled=()=>on??=fieldFlags().get('fieldExpansion')==='1';
const inside=([a,b,c,d],x,z)=>x>=a&&x<=b&&z>=c&&z<=d;
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const PROBE=[[0,0],[.3,0],[-.3,0],[0,.3],[0,-.3]];
const near=(cx,cz,r,x,z)=>Math.hypot(x-cx,z-cz)<r;

// ---- Last Wick Refuge: the Great Bellows yard, beside the refuge.
export const WICK_YARD={rect:[20,37.2,-10,4],door:[-.1,2.1],kiln:[26,-4.4,3.45],
 // The wall either side of the doorway, hatch, coal box, bellows, hose, rope drum, courtyard table.
 solids:[[20,20.35,-10,-.1],[20,20.35,2.1,4],[24.8,27.2,-1.2,-.35],[21.9,23.2,-3.1,-2.1],[29.7,35.4,-7.9,-1.3],[29,34.9,-2.9,.75],[34.3,36.6,.75,2.25],[29.4,33.6,-10,-8.95],[11.6,14.4,.35,2.05]]};
export const wickYardFloor=(x,z)=>inside(WICK_YARD.rect,x,z);
export const wickYardSolid=(x,z)=>near(...WICK_YARD.kiln,x,z)||WICK_YARD.solids.some(r=>inside(r,x,z));
// How far the bellows stands open, 0 shut to 1 wide. It follows the heat clock that already runs the flues.
export function bellowsTarget(view){
 if(view.phase==='draw')return 1;
 if(view.phase==='surge')return .04;
 if(view.phase==='push')return clamp((.92-view.heat)/.34,.06,1);
 return .34;
}

// ---- Burden Gauge: the Siltworks yard across a second ravine.
export const GAUGE_YARD={rect:[25,43.5,-17,3],height:1.5};
export const GAUGE_SPAN={rect:[16.6,25.4,-15.2,-12.8]};
export const spanY=x=>1.5+.55*Math.sin(Math.PI*clamp((x-17)/8));
export const GAUGE_YARD_PUMP=[40.7,-4,.82];                                      // x, z, scale of the second pump tower
export const GAUGE_YARD_TANKS=[];                                                  // replaced by the pump tower
// Foundry, its shed and hopper, mould stack, pools, awning posts and bench, return pipe.
export const GAUGE_YARD_SOLIDS=[[41.2,43.5,-10.9,-9.3],[39.05,42.4,-6.5,-1.5],[33.8,42.8,-16.3,-10.85],[31.9,34.2,-16.2,-12.6],[35,36.9,-11,-10.3],[27.8,37,-7.5,-.3],[27.5,27.9,-10.8,-10.4],[31.6,32,-10.8,-10.4],[27.5,27.9,-8.9,-8.5],[31.6,32,-8.9,-8.5],[28.3,31.1,-10.1,-9.1],[25,40.8,2,3]];
export const gaugeYardSolid=(x,z)=>GAUGE_YARD_TANKS.some(t=>near(...t,x,z))||GAUGE_YARD_SOLIDS.some(r=>inside(r,x,z));

// ---- Drowned Sluice: a walkable dry tailrace. It lies east of the dam, so it is dry only while the gate is shut.
export const BED_FLOOR=-2.7;
export const SLUICE_BANKWAY=[[-9.6,-2,12.35,13.95],[-2.3,-.2,12.35,13.95]];      // plank walk over the headwater, landing on the levee
export const SLUICE_RAMP=[-1.7,-.2,13.6,18.2];                                     // steps down, along the levee
export const SLUICE_BED=[[-.2,12.6,15,22],[12.6,17.3,15,18],[-1.7,-.2,17.9,22],[-.2,2.5,4.9,15.2]];
export const SLUICE_BED_SOLIDS=[[15.8,17.3,15,16],[6.6,8.7,20.2,22],[5.3,9.9,17.7,20.1],[3.35,3.85,15.95,16.45]];      // skiff, flood marker
export const SLUICE_ARCH=[[10.4,6.3,.75],[17.1,8.2,.75]];                          // the root's two feet
export const RAMP_FLIP=16.2;
export const rampY=z=>BED_FLOOR*clamp((z-14)/(17.7-14));
export const onRamp=(x,z)=>inside(SLUICE_RAMP,x,z)&&z>=13.95;
export const sluiceBedFloor=(x,z)=>SLUICE_BED.some(r=>inside(r,x,z));
// The bed passes under the crossings, so the site has two levels. This says which one the player is standing on.
export const sluiceLevel=(x,z,bed)=>onRamp(x,z)?z>RAMP_FLIP:bed;
export const sluiceGround=(x,z,bed)=>onRamp(x,z)?rampY(z):bed?BED_FLOOR:0;
// `floor` is the original walkable test for a single point, `solid` the original obstacles.
export function sluiceExpandedCanOccupy(x,z,s,bed,floor,solid){
 if(!Number.isFinite(x)||!Number.isFinite(z))return false;
 const dry=!s?.gate&&!s?.flooding,ramp=(a,b)=>dry&&inside(SLUICE_RAMP,a,b);
 if(bed)return dry&&PROBE.every(([dx,dz])=>{const a=x+dx,b=z+dz;return (sluiceBedFloor(a,b)||ramp(a,b))&&!SLUICE_BED_SOLIDS.some(r=>inside(r,a,b));});
 return PROBE.every(([dx,dz])=>{const a=x+dx,b=z+dz;return (floor(a,b,s)||SLUICE_BANKWAY.some(r=>inside(r,a,b))||ramp(a,b))&&!solid(a,b)&&!SLUICE_ARCH.some(f=>near(...f,a,b));});
}

// ---- Keeper's House: the chart table and its stool.
export const KEEPER_TABLE=[[-3.5,-.8,1.65,3.05],[-2.4,-1.7,.9,1.6]];
export const keeperTableClear=(x,z)=>PROBE.every(([dx,dz])=>!KEEPER_TABLE.some(r=>inside(r,x+dx,z+dz)));

// ---- Pump House 03: a room of its own, entered from the hut.
export const PUMP_ROOM={half:[4.2,3.6],spawn:[0,2.35],exit:[0,3],receiver:[1.5,-1.75],door:[-4.42,-13.55],back:[-4.42,-12.55],
 // Manifold, pump and motor, desk, stool, bucket, box, kit chest, rope.
 solids:[[-4.1,-3.15,-3.3,2.6],[-3.3,-1.75,-3.2,-1.1],[-3.15,-1.25,-1.3,1.05],[-3,-1.4,.9,2.5],[1.2,4.1,-3.5,-2.15],[2.1,2.9,-1.9,-1.1],[3.2,3.9,-.15,.5],[3.2,3.95,.75,1.45],[2.65,3.95,2.4,3.3],[1.5,2.3,2.6,3.4]]};
export const pumpCanOccupy=(x,z)=>Number.isFinite(x)&&Number.isFinite(z)&&PROBE.every(([dx,dz])=>inside([-3.95,3.95,-3.4,3.4],x+dx,z+dz)&&!PUMP_ROOM.solids.some(r=>inside(r,x+dx,z+dz)));
