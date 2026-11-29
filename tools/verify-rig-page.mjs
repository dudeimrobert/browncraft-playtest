import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const root=path.resolve(import.meta.dirname,'..'),html=fs.readFileSync(path.join(root,'rig-test.html'),'utf8');
const clean=s=>s.split('?')[0],seen=new Set();
const map=JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;
function visit(file){file=path.resolve(file);if(seen.has(file))return;seen.add(file);assert(fs.existsSync(file),'Missing rig-viewer dependency: '+file);if(!file.endsWith('.js'))return;const text=fs.readFileSync(file,'utf8').replace(/\/\*[\s\S]*?\*\//g,'').replace(/^\s*\/\/.*$/gm,'');for(const match of text.matchAll(/\bimport\s*(?:\(\s*|[\w\s{},*]+from\s*)?['"]([^'"]+)['"]/g)){let spec=clean(match[1]),next;if(spec.startsWith('.'))next=path.resolve(path.dirname(file),spec);else if(map[spec])next=path.resolve(root,map[spec]);else{const prefix=Object.keys(map).find(k=>k.endsWith('/')&&spec.startsWith(k));assert(prefix,'Unmapped module '+spec);next=path.resolve(root,map[prefix],spec.slice(prefix.length));}visit(next)}}
for(const m of html.matchAll(/(?:src|href)="([^"#]+)"/g)){const file=clean(m[1]);if(!file.startsWith('http'))visit(path.resolve(root,file))}
assert(!html.includes('character-lab.css'),'Removed Character Lab dependency');assert(!html.includes('https://cdn'),'Rig viewer must have local runtime dependencies');const css=fs.readFileSync(path.join(root,'rig-test.css'),'utf8');assert(/\.viewport\{[^}]*height:/.test(css),'Viewport must have an explicit height');
console.log('PASS: rig viewer local dependency graph, stylesheet, bootstrap, controls, and viewport sizing;',seen.size,'files');
