import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
import {TOOL_GROUPS,matchesPin} from '../assets/admin.js';
const home=await readFile(new URL('../index.html',import.meta.url),'utf8');
const admin=await readFile(new URL('../admin.html',import.meta.url),'utf8');
const tools=TOOL_GROUPS.flatMap(([,rows])=>rows);
assert.equal(TOOL_GROUPS.length,2);
assert.equal(tools.length,5);
assert.equal(new Set(tools.map(([id])=>id)).size,tools.length);
assert.match(home,/href="\.\/admin\.html"[^>]*>Admin<\/a>/);
assert.match(home,/id="guestBtn"/);
for(const [,name,,path] of tools){
 assert.ok(!home.includes(path)&&!home.includes(`href="${path.slice(2)}"`),name+' is no longer advertised on login');
 await access(new URL('../'+path.slice(2),import.meta.url));
}
assert.match(admin,/id="workspace"[^>]*hidden/);
assert.doesNotMatch(admin,/<iframe\b/);
assert.equal(await matchesPin('0000'),false);
assert.equal(await matchesPin('x000'),false);
assert.equal(await matchesPin('00000'),false);
await assert.rejects(matchesPin('0000',{}),/HTTPS or localhost/);
console.log('PASS: single Admin entry, five existing tool destinations, locked startup, and PIN validation.');
