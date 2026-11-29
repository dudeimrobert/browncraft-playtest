# Alpha 2.7.3 — Brown Flask art

Built on Alpha 2.7.2. Confirm the title screen reads `Alpha 2.7.3 · ITEM ART`.

The Brown Flask now uses the generated flask art from the handoff's `Art/Items` folder. The picture follows your remaining charges, in the bag and on both flask buttons (desktop bar and phone controls):

| Charges left | Art |
| --- | --- |
| all | Flask_Yellow (full) |
| 75% or more | Flask_Progress_1 |
| 50% or more | Flask_Stage_2 |
| 30% or more | Flask_Stage_3 |
| some | Flask_Almost_Empty |
| none | Flask_Empty_Cobweb |

With the current 2 charges, that reads full, half (Stage 2), then empty. More charges later will use the in-between stages automatically. The phone button also shows the charge count in its corner.

Processed art is in `assets/ui/`. Flask_Stage_1 and Flask_Tiny_Sliver are processed too but unused, since they nearly duplicate Progress_1 and Almost_Empty. The Light and Dark cobweb variants are not included.

`npm test` passes. A headless Chrome check on desktop and phone confirmed the art changes at 2, 1 and 0 charges with no broken images or errors.
