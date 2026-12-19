import assert from 'node:assert/strict';
import {normalizeAtlas,pendingScrap,collectScrap,atlasMarkup,ATLAS_LOCALES} from '../assets/pootal-atlas.js';
import {pootalChoices} from '../assets/pootal-progression.js';
for(const site of ATLAS_LOCALES){
 const region=site.region;
 assert.equal(pendingScrap({},region,'432',false),null);
 const first=collectScrap({},region,'432',true);
 assert.equal(first.count,1);
 assert.equal(collectScrap(first.state,region,'432',true),null);
 const reload=normalizeAtlas(JSON.parse(JSON.stringify(first.state)));
 const end=collectScrap(reload,region,'4412',true);
 assert.equal(end.count,2);
 assert.equal(pendingScrap(end.state,region,'438',true),null);
 assert.notEqual(pendingScrap(end.state,ATLAS_LOCALES.find(s=>s!==site).region,'438',true),null);
 assert.match(atlasMarkup({atlas:end.state}),new RegExp(site.name));
 assert.ok(!atlasMarkup({atlas:first.state}).includes(site.name));
}
assert.equal(pendingScrap({},'hearth','123',true),null);
assert.equal(pendingScrap({},'stillwater','123',true),null);
assert.deepEqual(normalizeAtlas({sluice:['x','x',{},'y','z']}),{sluice:['x','y'],gauge:[],wick:[]});
for(const from of ['hearth','stillwater','ember','fords','steppe']){
 const choices=pootalChoices(from);
 const card=atlasMarkup({from,choices});
 assert.deepEqual([...card.matchAll(/data-realm="([^"]+)"/g)].map(m=>m[1]).sort(),choices.filter(c=>c.available).map(c=>c.id).sort());
}
assert.ok(!atlasMarkup({review:true,choices:pootalChoices('hearth')}).includes('data-realm='));
console.log('PASS: gated/capped discovery, repeat visits, save reload, hidden names and exact existing route permissions.');
import {atlasScrapTile} from '../assets/pootal-atlas.js';
import {generateRealm} from '../assets/realm-gen.js';
let layouts=0;
for(const id of ['fords','steppe','ember'])for(let seed=1;seed<=40;seed++){
 const realm=generateRealm(id, seed,{guardian:seed%2===0,level:seed%15+1});
 const walkable=(x,y)=>Boolean(realm.reach[y*realm.cols+x]);
 const tile=atlasScrapTile(realm,walkable);
 assert.ok(tile?.x>0&&tile?.y>0&&walkable(tile.x,tile.y),id+' '+seed);
 assert.deepEqual(atlasScrapTile(realm,walkable),tile);
 assert.ok(Math.hypot(tile.x-realm.pootal.x,tile.y-realm.pootal.y)>=4);
 layouts++;
}
console.log('PASS: '+layouts+' generated passages place the same reachable scrap on repeated seed.');
