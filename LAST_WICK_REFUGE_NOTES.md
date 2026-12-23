# Last Wick Refuge · staging notes (2026-12-22)

Third field site, in Emberpood. Built on production main `dbf065c`. No version bump, no live change.

## How a player gets there
Finish the first Missing Minute, then hold two Emberpood chart scraps or the Fragment of Release. A fixed route appears at the A'jol Pootal. The site stays optional.

## What the player does
1. Watch the draught lamps. The flames lean toward the wall before every surge.
2. Shut the hearth vent. The flues give back one good breath, then the fire answers anyway. That is the evidence.
3. Carry the last spore tray across two flue lanes, resting behind the lee stone, and set it on the nursery shelf.
4. Read the hearth tally. This records the Emberpood reach.
5. Light the last wick. It burns through the tarred cord, drops both storm shutters and lights the cinder road home.

The Sluice asks players to watch. The Gauge asks them to compare. The Refuge asks them to time it.

## Rules
- Heat never damages. A surge walks the player back to the last shelter and they keep the tray.
- A breath plus its warning lasts 4.7 seconds. One lane takes about 0.8 seconds at roam speed. Each turn-back adds 1.2 seconds, up to three times.
- Before the vent is shut there is no gap, so the lanes are closed.
- Every step saves per character. A reload while carrying puts the tray back on its ledge.
- The tally counts once for Emberpood, with or without the Fragment. With all three reaches the trainer says three reaches, one source.
- Sound is optional. Reduced motion stills the flicker and skips the staged reveals.

## Canon used
- The tally is the exact text already in the Atlas.
- The vent, the surging flame, the three tray positions and the wick ends come from Field Notes, Folio 6.
- The glove on a nail and the white cap come from The Return Address, A single breath of heat.
- The vent plate carries the away mark. Nothing on site explains it.

## New lines that need Rob's approval
All objectives, prompts and action text in `assets/last-wick.js`, plus the trainer lines in `assets/drowned-sluice-world.js`.

## Blender art pass (2026-12-23)
- The level is now modeled geometry. 92 named objects in 12 collections, 272k triangles, built and rendered in Blender 5.2 on Rob's PC.
- Contact shading is baked into the model. Materials are six tiling paper-craft maps baked from Blender node materials.
- New story detail. A wick maker's corner, nursery trays, the keeper's empty chair and rag rug, bedrolls, a lamp bench, a cinder cart with white caps growing in it, dead kilns on the horizon and one long pipe that leaves the big kiln and does not end in sight.
- The hearth tally is a board of spent wick ends on nails. A rag covers it until the tray is safe. The vent plate mark is raised metal. Nothing on site is drawn lettering or illustration, so no ImageGen art is needed for this version.
- The roof fades when the player steps under it.
- The model is 8.8 MB and starts loading when the Pootal map opens. If it fails or takes over 25 seconds, the first version of the level loads instead. `?wickArt=0` forces that version.
- New props have collision. None sit on a tested walking line.
- Source is in `tools/blender/last-wick`. `build.py` makes the kit, `present.py` lights and renders it, `opt.mjs` compresses the export for the game.
- The game model was exported after the PC build with one change, the roof split out so it can fade. It was built from the same scripts at the same bake quality, on the workspace instead of the PC. The PC `.blend` has the same shapes.

## Files
New: `assets/last-wick.js`, `assets/last-wick-art.js`, `assets/models/last-wick-kit.glb`, the vendored MIT `meshopt_decoder.module.js`, `tools/blender/last-wick`, `assets/last-wick-scene.js` (first version, now the fallback), `assets/last-wick-world.js`, `assets/last-wick-audio.js`, `tools/verify-last-wick.mjs`.
Edited: `world3d.js`, `app.js`, both Atlas modules, the Sluice and Gauge report code, page cache tags, the test script.

## Tested
- Full project suite passes, 39 commands including the new one.
- Chrome at 1280x760, and at 390x844 with reduced motion. Travel from A'jol, all five steps, one deliberate surge hit, the road home, save, reload, return and trainer report.
- Sluice and Gauge still load and report.
- 195 draw calls and 450k triangles in the measured view, characters included. The stock Gauge measures 553 and 161k.
- The first version still loads with `?wickArt=0`.

## Not tested
- A physical phone, real frame rate, or how the audio sounds.
- Merging with the field site art kit, now at Pass 41. The Pass 21 audit shows the same starting commit and two shared files, `world3d.js` and `drowned-sluice-world.js`. Pass 41 was too large to open here, so expect more overlap in the Sluice code.

## Next
- Then the Underwell finale. All three reaches can now lead there.
