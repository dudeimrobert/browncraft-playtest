# Alpha 2.7.1 — Item Art

Built on Alpha 2.7.0 (Procedural Pootals). Confirm the title screen reads `Alpha 2.7.1 · ITEM ART`.

## What changed
Item artwork from the handoff's `Items/Icons` folder now appears in four places:

- bag slots
- equipment slots around the character
- the hover tooltip, at a larger size
- the Search Remains window for corpses, chests and trash piles

Each icon is cut out from its white backdrop, trimmed, centred and saved at 256 × 256 as a transparent WebP of about 26 KB. They live in `assets/items/<ITEM-ID>.webp`, named by catalog ID.

**All 114 catalog items have art.**

The six handoff files saved without a name are matched to their items:

| Handoff file | Item |
| --- | --- |
| `image-gen-6(10).png` | The Fourth Wrapper |
| `image-gen-1(20261014-183608).png` | The Endless Receipt |
| `image-gen-2(20261014-183611).png` | Dust of the Ancient Dryer |
| `image-gen-5(10).png` | The Lost Key |
| `image-gen-4(20261014-183615).png` | Condensed Brown |
| `image-gen-3(20261014-183613).png` | The Crust of Ages |

`Grasp of the Greaseborn - Alternate` is kept as `BC-ARM-0018-alt.webp`. The game uses the main version.

## Re-importing icons
If you change or add icon art, run this from the build folder and then `npm test`:

```bash
pip3 install pillow            # once, if you don't have it
python3 tools/import_item_icons.py "/path/to/Browncraft_Handoff/03 Project Files/Browncraft/Items/Icons"
```

The script matches files by item name, rewrites `assets/item-icons.js`, and reports any catalog item still without an icon.

## Not changed
- The catalog's `asset_icon` field in `item-data.js` is still null. The game reads the icon list instead, so the catalog file stays identical to the handoff's.
- Starter gear (Rusty Sword, Wooden Guard and the other class kits) is not in the 114-item catalog and keeps its symbols.
- No 3D item models.

## Files
- New: `assets/items/` (115 icons, including the Greaseborn alternate), `assets/item-icons.js`, `tools/import_item_icons.py`, `tools/verify-item-icons.mjs`
- Changed: `assets/items.js`, `app.js`, `styles.css`, `index.html`, `package.json`, version strings

## Validation
`npm test` passes, including the new `verify-item-icons.mjs`. It checks that every listed icon is a catalog item and a 256 px transparent WebP under 80 KB, and that items without art keep a symbol. A headless Chrome pass opened the bag, equipped items and opened a chest's loot window, with no broken images and no page errors.
