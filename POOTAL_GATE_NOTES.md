# Teaser gate as the in-game Pootal (J-019)

Branch staging/pootal-gate, on top of the field site expansions 1bd282b. Not live. Add ?pootalGate=0 to the address to see the older Pootal.

## What changed
- Every Pootal is now the gate from the cinematic teaser (J-017): A'jol, the Bayou Bazaar, all three procedural realms and all three field sites.
- The gate was rebuilt from the teaser's own build script and baked onto a game mesh. About 10,000 triangles in 4 meshes. The older Pootal was 1,720 triangles in 104 meshes.
- The opening uses the film's spiral and colours. It turns counterclockwise from both sides, matching trailer v2 (J-017). The runes are the glyphs from the login art.
- The runes rest dim, then light from the foot of the ring to the keystone when the player comes within 15 m. The opening is always lit, so it still works as a landmark.
- Travel, prompts, reach, position and arrival points are unchanged. The gate is not solid, same as before.

## Differences from the film
- The back carries the same runes and keystone as the front, because players can walk behind it. The film gate had a plain back.
- Broken glyphs beside the keystone and at the lower right were replaced with whole glyphs from the same ring.
- The fire stands are taller and lit.
- The standing stones and swamp around the film gate are set dressing and are not included.
- The shape that passes behind the opening in the film is not in the game.

## Replaced art
- The laminated paper Pootal frame and tin-card braziers at the Burden Gauge and Drowned Sluice. Their files are still in the build and return with ?pootalGate=0.

## Checked
- npm test, including the new tools/verify-pootal-gate.mjs.
- Chrome with software rendering at 1100x720 in A'jol, Bayou Bazaar, Weeping Fjarts, Assfall Steppes, Emberpood, Burden Gauge and Drowned Sluice, and at 390x844 in Last Wick. No page errors.
- Eight trips between A'jol and the Bazaar. Texture growth is the same with the gate on or off (J-015).

## Not checked
- A real phone and frame rate.

## Files
- assets/pootal-gate.js, assets/models/pootal-gate.glb, assets/models/pootal-gate-flow.webp
- To rebuild: tools/blender/pootal. Run runes_extract, runes_fix, gate_bake, gate_export and flow, in that order. Needs the bpy 5.3 Python package.
