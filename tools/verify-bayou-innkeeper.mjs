import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeBayouBelowScene} from '../assets/bayou-below-scene.js';

const room=makeBayouBelowScene(),isFree=(x,z)=>room.canOccupy(x,z);
const {innkeeper,tavern,gather}=room.anchors;
assert.ok(innkeeper.distanceTo(tavern)>1.30+1.85,'Innkeeper and tavern prompts do not overlap');
assert.ok(innkeeper.distanceTo(gather)>1.30+1.75,'Innkeeper and table prompts do not overlap');
assert.deepEqual(innkeeper.toArray(),[1.85,0,-2.1]);
assert.equal(isFree(1.85,-3.61),false,'Cannot walk through the key desk');
assert.equal(isFree(1.75,-4.2),false,'Cannot walk through the card stand');
assert.ok(!room.colliders.some(x=>x.id==='table lamp cask'));
for(let x=-5.10;x<-3.24;x+=.1)for(let z=1.20;z<1.87;z+=.1)
  assert.ok(isFree(x,z),`Long Table side passage blocked at ${x}, ${z}`);

for(let x=-6.20;x<-3.24;x+=.1)
  assert.ok(isFree(x,1.76),`Clear route from the table to the south inn door at ${x}`);

// Sample connected collision cells from the actual player spawn. Each prompt
// must be reachable within .14 units, not merely "not in a piece of furniture."
const step=.13,spawn=room.spawn;
const grid=[[0,0]],id=(i,j)=>`${i},${j}`,visited=new Set([id(0,0)]);
for(let i=0;i<grid.length;i++){
  const [a,b]=grid[i];for(const [x,z] of [[a-1,b],[a+1,b],[a,b-1],[a,b+1]]){
    if(!visited.has(id(x,z))&&isFree(spawn.x+x*step,spawn.z+z*step)){
      visited.add(id(x,z));grid.push([x,z]);
    }
  }
}
for(const [key,p] of Object.entries(room.anchors)){
  assert.ok(isFree(p.x,p.z),key+' anchor is occupiable');
  assert.ok(grid.some(([a,b])=>Math.hypot(p.x-spawn.x-a*step,p.z-spawn.z-b*step)<.14),key+' anchor is reachable');
}

const asset=readFileSync(new URL('../assets/gullet/brindle-innkeeper.webp',import.meta.url));
assert.equal(asset.toString('ascii',0,4),'RIFF');
assert.equal(asset.toString('ascii',8,16),'WEBPVP8X');
assert.ok(asset[20]&0x10,'Transparent cutout preserves artwork silhouette');
assert.ok(asset.length<100_000,'Cutout stays lightweight');
room.dispose();
console.log(`PASS: Brindle art, distinct prompt, unobstructed former cask area and six reachable anchors (${grid.length} walkable samples).`);
