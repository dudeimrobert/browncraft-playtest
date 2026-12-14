import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildMageTray} from '../assets/mage-hotbar.js';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const render=rail=>{const host={classList:{contains:key=>rail&&key==='mage-rail'}};buildMageTray(host);return host.innerHTML;};
for(const rail of [true,false]){
 const html=render(rail),words=[...html.matchAll(/data-word="([^"]+)"/g)].map(m=>m[1]);
 assert.deepEqual(words,['Hold','In','Push','Out','Pull','Back']);
 assert.equal([...html.matchAll(/class="mage-flask"/g)].length,1);
 assert.equal(html.includes('class="mage-footer"'),rail);
}
const css=read('assets/mage-hotbar.css'),app=read('app.js'),home=read('index.html');
for(const id of ['mageDesktop','mageMobile'])assert.match(home,new RegExp(`id="${id}" class="[^"]*mage-rail`));
assert.match(css,/body:has\(dialog\[open\]\)/);
assert.match(css,/#menu,#bag,#talents,#trader,#corpseLoot/);
assert.match(css,/visibility:hidden;pointer-events:none/);
assert.match(css,/\[data-act="dodge"\]/);
assert.match(css,/\[data-block\]/);
assert.match(app,/mage-hud-suspended.*s\.paused/);
console.log('PASS: six original words and one Flask, modal suppression, and mounted Mage utilities.');
assert.match(css,/\.desktop-controls\.hotbar-dock\{\s*left:50%;right:auto/);
assert.match(css,/\.mobile-tray\{\s*--mage-key:44px;[^}]+left:50%;right:auto;[^}]+translateX\(-50%\)/);
assert.match(css,/\.mage-rail \.mage-schools\{grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
assert.match(css,/\.mage-rail \.mage-words\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
assert.match(css,/\.objective-wrap\{bottom:var\(--mage-hud-top\)/);
console.log('PASS: centered horizontal desktop and touch layouts reserve space for interaction prompts.');
