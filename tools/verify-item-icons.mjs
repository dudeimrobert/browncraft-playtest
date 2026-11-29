// Item art: every icon the game lists must exist, belong to a catalog item, and be a small transparent square.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CATALOG, ITEM_BY_ID } from '../assets/items.js';
import { ITEM_ICON_IDS } from '../assets/item-icons.js';
const dir = new URL('../assets/items/', import.meta.url);
const files = fs.readdirSync(dir).filter(f => f.endsWith('.webp'));
// Starter gear (BC-STR) and realm resin (BC-RSN) live outside the catalog but have their own art, named by ID (2.9.1).
const RESIN = new Set(['BC-RSN-0001','BC-RSN-0002','BC-RSN-0003']);
const STARTER = new Set(['BC-STR-0001','BC-STR-0002','BC-STR-0003','BC-STR-0004','BC-STR-0005','BC-STR-0006','BC-STR-0007','BC-STR-0008','BC-STR-0009','BC-STR-0010','BC-STR-0011']);
for (const id of STARTER) assert(ITEM_ICON_IDS.has(id), `starter ${id} has art`);
for (const id of ITEM_ICON_IDS) {
  assert(ITEM_BY_ID[id] || STARTER.has(id) || RESIN.has(id), `${id} is not a catalog, starter or resin item`);
  const bytes = fs.readFileSync(new URL(`${id}.webp`, dir));
  assert.equal(bytes.toString('ascii', 0, 4), 'RIFF'); assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
  assert(bytes.toString('ascii', 12, 16) === 'VP8X' && (bytes[20] & 0x10), `${id}.webp must carry transparency`);
  const w = 1 + bytes.readUIntLE(24, 3), h = 1 + bytes.readUIntLE(27, 3);
  assert(w === 256 && h === 256, `${id}.webp is ${w}x${h}`);
  assert(bytes.length < 80_000, `${id}.webp is ${bytes.length} bytes`);
  if (ITEM_BY_ID[id]) assert(ITEM_BY_ID[id].iconUrl?.endsWith(`/items/${id}.webp`), `${id} must expose its iconUrl`);
}
for (const f of files) { const id = f.replace(/(-alt)?\.webp$/, ''); assert(f.includes('-alt') ? ITEM_BY_ID[id] : ITEM_ICON_IDS.has(id), `${f} is not listed in item-icons.js`); }
const without = CATALOG.filter(i => !i.iconUrl);
for (const i of without) assert(i.icon && !i.iconUrl, 'items without art keep their symbol');
console.log(`PASS: item art — ${ITEM_ICON_IDS.size}/${CATALOG.length} catalog items have a 256px transparent WebP icon; ${without.length} still use their symbol.`);
