# Alpha 2.7.0 — Procedural Pootals

Built on Alpha 2.6.11 (Soft Shroud). Run `python3 launch.py` from this folder and confirm the title screen reads `Alpha 2.7.0 · PROCEDURAL POOTALS`.

## What changed

### Every traverse lays the realm out again
Weeping Fjarts, Assfall Steppes and Emberpood are no longer fixed 34×34 maps. Each time you step through a Pootal the realm is generated from a new seed, about 42 tiles wide and 64 to 78 long. A'jol and the Bayou Bazaar stay authored.

- The Pootal landing is always at the near end. The Guardian arena is always at the far end, in the same place, with one mouth in its stone ring.
- A winding trail links 4 to 6 clearings. Side pockets branch off it and one or two detours loop back.
- Water and stone now block movement in these realms. The old painted masks are gone from play.
- A passage map sits under the realm name. It fills in as you explore. Tap it to shrink it.
- The HUD shows the passage code and its Movement, for example `Passage 9A2F · Release`.
- To replay a layout while testing, add `?realm=fords&seed=1234` to the address. `&movement=pressure` forces a Movement.

### Lore decides the look
| Realm | Principle | Layout | Hazard |
| --- | --- | --- | --- |
| Weeping Fjarts | Return | A third of the map is water. Two or three channels cross it and must be forded. Willows, root mounds, reeds, lily pads. | Weeping resin slows you and decays health to 1. It never lands the killing blow. |
| Assfall Steppes | Pressure | Seven terraces climb toward Vuldross. Stone risers, mesa pillars, bronze mineral pools. | Pressure vents telegraph for 1.4 seconds, then burst. |
| Emberpood | Release | Fissures, charred spires, ember-caps from sprout to 12-unit giants. | Ember vents, same telegraph, harder hit. |

Vent bursts also damage engaged enemies, so a fight can be dragged onto one. Vuldross and Cindergut each share their arena with four vents. Rune stones mark each clearing and glow in the colour of the passage's Movement.

### The Movement
Each passage leans toward Pressure, Release or Return. A realm leans toward its own Guardian's principle half the time.

- **Pressure**: smaller packs, +28% health, +12% damage, more elites, best loot luck.
- **Release**: larger packs, −16% health, 45% more hazards on a faster cycle, +35% Croaks.
- **Return**: 30% of ordinary foes rise once at 40% health before they stay down.

### Enemies, difficulty and drops
The roster is the same twelve names, now with four fighting styles.

- Standard: Ash Revenant, Cinder Warden, Coalwright.
- Skirmisher (fast, light, short windup): Mire Stalker, Pale Drifter, Smouldering Hound.
- Bruiser (slow, heavy, long windup, only deeper in): Hollow Warden, Ash-Choked Knight, The Long Ember.
- Suppliant (weak, never alone): Bone Suppliant, Kiln Thrall, Root Suppliant.

Elites carry the realm's corruption: **Returned** rise again, **Burdened** cannot be staggered or pushed, **Venting** burst when they fall. A pack fights together.

Health and damage rise with realm (88 / 110 / 128 base), with depth along the passage (+35% health and +25% damage at the Guardian's gate), and by 6% per character level above the realm's expected level (1 / 3 / 5). A passage holds about 9 to 12 enemies, never fewer than 5.

Loot now knows where it came from. Realm, depth, elite status, source and Movement set Croaks, drop chance, loot pool and a luck value that tilts rarity. Cardboard chests in side pockets draw from the catalog's `chest` pool. Trash piles draw from `trash_pile` and `crate`. Each realm also drops a keepsake: Amber Resin Bead, Brownstone Condensate, Emberpood Spore Cinder.

One Brown seep rises about halfway in. It refills flasks and 35% health, once.

After a Guardian falls its realm stays generated, with no Guardian and under half the hazards.

### Walk timing
In 2.6 the hero moved 9 units a second while playing the Walk clip in real time. The planted foot skidded across about 90% of the distance covered.

- The rig measures the stride of the supplied Walk and Run clips when it loads.
- Idle, Walk and Run blend by ground speed. The step cycle advances by distance actually covered, so feet stay planted and a wall stops the legs too.
- Speed ramps up and down instead of snapping, and the turn is eased.
- Roam speed is 6.8 (was 9). Fight speed is 5.0 (was 6.2). Guarding is 40% of that.
- Measured skid is now 35 to 37% at a run and 13 to 18% at a guarded walk. The remainder is in the Run clip itself.

### A'jol
The approved layout in `assets/level-layout.json` is untouched. New pieces are added around it, placed from the Swamp Meadow Crossroads Tile, the Marsh Entrance painting and the Stitched Preview.

- Both painted streams get bank stones, reeds, lily pads, a waterfall and a plank bridge.
- Ruin pillars frame the west, east and south road ends.
- Four lantern stones stand at the corners of the Brownwell plaza.
- Weeping willows with amber sap fill open spots on the rim, clear of your placed trees.

Every new piece is a named object, so the Realm Workshop can move, tint or hide it.

### The Pootal
All five Pootals are rebuilt to match the lore bible and the title art: a ring of carved blocks, gold runes on both faces, a stepped dais, two braziers and a turning brown-gold surface. The stone is tinted per realm.

## Files
- New: `assets/realm-gen.js` (layout, enemies, hazards, rewards; no rendering), `assets/realm-build.js` (scene construction, Pootal, A'jol dressing), `tools/verify-realm-gen.mjs`, `tools/verify-gait.mjs`, `tools/measure-gait.mjs`, `assets/vendor/three/` (restored for the rig viewer).
- Changed: `assets/world3d.js`, `assets/swamp-frog-rig.js`, `assets/frog-rig.js`, `assets/items.js`, `app.js`, `index.html`, `styles.css`, `package.json`, `launch.py`.

## Validation
`npm ci` then `npm test`. The 2.6.11 suite passes unchanged. Two suites are new.

- `verify-realm-gen.mjs` generates 160 passages per realm and checks same-seed determinism, unique layouts, the fixed single-mouth arena, reachability of the Pootal, arena, caches, seep and every enemy, a hazard-free and enemy-free landing, lore rosters, scaling, Movement effects and loot pools.
- `verify-gait.mjs` measures foot skid on both frog bodies before and after.

A headless Chrome pass on desktop and phone sizes covered A'jol, all three realms, the Pootal dialog, a chest, the seep, pack aggro, a Returned foe, the Mournwillow intro, a cleared realm and death back to A'jol, with no page errors.

## Not verified
- Frame rate on a real phone. The headless run uses software rendering. Draw calls per realm are about 285, the same as 2.6 A'jol.
- How the walk reads to the eye at full frame rate. The numbers are measured; the feel needs your review.
- Combat balance over a full passage. Enemy counts and scaling are first values.

## Known limits
- The Realm Workshop still opens the authored 2.6 versions of the three Guardian realms. Your Weeping Fjarts layout is kept in the file but is not used in play.
- Vuldross and Cindergut still use the generic attack. Only Mournwillow has signature moves.
- Enemies are still the cardboard revenant, recoloured per realm. The Froglin family is not in the runtime.
- Scenery has no collision of its own, as before.
