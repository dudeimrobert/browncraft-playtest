# Field site expansions (J-012)

Branch staging/field-sites-expanded, on top of staging r2 c31b2ac. Not live. Add ?fieldExpansion=0 to the address to see r2 without the new areas.

## What was added
- Last Wick Refuge. Great Bellows yard east of the refuge, about 17 x 14 m, through a doorway in the east rail. The duct joins the long pipe that already feeds the big kiln in r2.
- Burden Gauge. A second lantern bridge crosses to a Siltworks yard with a foundry, settling pools and a pump. The pump tower, water wheel and valve wheel are clones of the Pass 29 models, at Rob's request on 2026-12-24. The original Pass 29 valve, pump and pipes are unchanged. The yard valve is scenery and has no prompt.
- Pump House 03. The hut can be entered. The receiver switch moved inside and still works the same screen.
- Drowned Sluice. A plank walk and steps lead down to the dry riverbed before the gate opens. It runs under the service crossing. It floods and closes when the gate opens. A root arch stands over the far path.
- Keeper's House. A chart table near the door.

## Changes from the approved plans
- The riverbed is about 104 square metres, not 395. The real r2 dam holds deep water on the Pootal side, so the dry side is smaller than the plan assumed.
- The two plain settling tanks in the Siltworks yard became one Pass 29 pump tower.
- A pale ring shows the player's position under the service crossing, because the deck hides them.

## New player text, needs Rob's approval
"Pump House 03", "Enter", "the doorway", "Leave", and the zone name "Burden Gauge · Pump House 03". There is no new sign lettering or illustration.

## Checked
- npm test passes, including the new tools/verify-field-expansion.mjs with 483 route and rule checks.
- Chrome with software rendering, 1280x760 and 390x844 touch with reduced motion. Full routes walked, both rooms entered and left, gate flooding, reload from the riverbed, travel between A'jol and all three sites, and the off switch on each site.

## Not checked
- A real phone, frame rate and sound.

## Known, already in r2
- Texture memory in A'jol grows with every trip between sites (31, 55, 157, 291 textures over four returns). The same numbers appear with the expansions turned off. Worth fixing before a live release.

## Left to do
- Rivet and Ochre replace the first-pass geometry in assets/expansion-scenes.js. Positions and collision are in assets/field-expansion.js.
