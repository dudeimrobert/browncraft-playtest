import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BAYOU_DECK_ATLAS_STOPS,BAYOU_HOLD_ATLAS_STOPS,bayouAtlasPlate} from '../assets/bayou-atlas-art.js';
const source=name=>readFileSync(new URL('../assets/'+name,import.meta.url),'utf8');
const deck=Array.from(source('bayou-market-scene.js').matchAll(/\{id:'([a-z]+)',name:'[^']+', sign:'[^']+',\s*plaque:'[^']+',\s*x:([-.\d]+),z:([-.\d]+),side:/g),r=>[r[1],+r[2],+r[3]]);
assert.deepEqual(BAYOU_DECK_ATLAS_STOPS.slice(0,5).map(([id,_,x,z])=>[id,x,z]),deck);
const [,,xh,zh]=BAYOU_DECK_ATLAS_STOPS[5];
const hatch=source('bayou-stairwell.js').match(/GULLET_HATCH=Object\.freeze\(\{x0:([-.\d]+),x1:([-.\d]+),z0:([-.\d]+),z1:([-.\d]+)/);
assert.ok(Math.abs(+hatch[1]-.71-xh)<1e-9);
assert.ok(Math.abs((+hatch[3]+(+hatch[4]))/2-zh)<1e-9);
const holdSource=source('bayou-below-scene.js').split('const anchors=Object.freeze({')[1].split('});')[0];
const hold=new Map(Array.from(holdSource.matchAll(/(\w+):V\(([-.\d]+),0,([-.\d]+)\)/g),r=>[r[1],[+r[2],+r[3]]]));
for(const [id,_,x,z] of BAYOU_HOLD_ATLAS_STOPS)assert.deepEqual([x,z],hold.get(id),id);
for(const below of [false,true]){
 const plate=bayouAtlasPlate(below);
 assert.equal([...plate.matchAll(/data-map-stop=/g)].length,6);
 assert.equal([...plate.matchAll(/bayou-atlas-label/g)].length,6+Number(!below));
 assert.match(plate,/viewBox="0 0 820 370"/);
 assert.match(plate,/role="img" aria-label="/);
 assert.match(plate,below?/bayou-hold-inkwash\.webp/:/bayou-deck-inkwash\.webp/);
}
console.log('PASS: 5 market counter coordinates, hatch interaction, all 6 Lantern Hold room/fixture anchors, both labelled plates.');
