import assert from 'node:assert/strict';
import {AJOL_FOLIOS,createFieldNotes,NOTES_LIMIT} from '../assets/ajol-fieldbook.js';

const rows=new Map();
const storage={
  get length(){return rows.size;},
  key:i=>[...rows.keys()][i]??null,
  getItem:k=>rows.get(k)??null,
  setItem:(k,v)=>rows.set(k,v),
};
const legacyKey='browncraft-ajol-notes-v1:one';
const legacy='Find the Brownwell.\nBring a Mudcake.';
storage.setItem(legacyKey,legacy);
let time='2026-12-14T15:12:21.000Z', serial=0;
const clock={now:()=>new Date(time),uuid:()=>String(++serial)};
const a=createFieldNotes('one',storage,clock), b=createFieldNotes('one:two',storage,clock);
assert.ok(AJOL_FOLIOS.length===3&&AJOL_FOLIOS.every(f=>f.title&&f.text));
assert.equal(a.ephemeral,false);
assert.deepEqual(a.list(),[{id:'earlier-note',createdAt:null,text:legacy}]);
assert.equal(a.load(),legacy);
assert.deepEqual(b.list(),[]);

const first=a.save('A first dated entry.');
/* Save the identical string in the same millisecond; the first stays intact. */
const repeat=a.save(first.text);
assert.notEqual(repeat.id,first.id);
const aSecondTab=createFieldNotes('one',storage,clock);
time='2026-12-14T15:22:21.000Z';
const latest=aSecondTab.save('<b>Read as text</b>\nLine two.');
assert.deepEqual(a.list().map(e=>e.id),[latest.id,repeat.id,first.id,'earlier-note']);
assert.deepEqual(a.list().map(e=>e.createdAt),[time,first.createdAt,first.createdAt,null]);
assert.equal(createFieldNotes('one',storage).load(),latest.text);
assert.equal(storage.getItem(legacyKey),legacy);
assert.deepEqual(createFieldNotes('one:two',storage).list(),[]);
b.save('The other character keeps a separate journal.');
assert.equal(b.list().length,1);
assert.equal(a.list().length,4);

const rowsBeforeReject=rows.size;
assert.throws(()=>a.save('x'.repeat(NOTES_LIMIT+1)),RangeError);
assert.throws(()=>a.save('  \n  '),RangeError);
const blocked=Object.create(storage);
blocked.setItem=()=>{throw new Error('No space left');};
assert.throws(()=>createFieldNotes('one',blocked,clock).save('Cannot overwrite.'),/No space left/);
assert.equal(rows.size,rowsBeforeReject);
assert.equal(a.load(),latest.text);

const corrupt='browncraft-ajol-journal-v2:one:bad';
storage.setItem(corrupt,'not JSON');
assert.equal(a.list().length,4);
assert.equal(storage.getItem(corrupt),'not JSON');
const rowsBeforeTour=rows.size;
const tour=createFieldNotes(null,storage,clock);
assert.equal(tour.ephemeral,true);
tour.save('Tour notes');
const tourSecond=tour.save('Another tour entry');
assert.equal(tour.load(),tourSecond.text);
const copy=tour.list();
copy[0].text='Not saved';
assert.equal(tour.load(),tourSecond.text);
assert.equal(rows.size,rowsBeforeTour);
assert.deepEqual(createFieldNotes(null,storage).list(),[]);
const offline=createFieldNotes('temporary');
assert.equal(offline.ephemeral,true);
offline.save('Can still draft');
assert.equal(offline.load(),'Can still draft');
console.log('PASS: field library fallback, append-only dated notes, legacy archive, reload, second tab, isolated characters, failed writes and no-save tours.');
