# Browncraft overnight playtest · Dec. 21, 2026 ET

Staging only. Production remains Alpha 2.13.0. Each entry records tested scope, one concrete finding or clean result, and what remains to check.

## 12:55 a.m. · Pass 1: Render settings and small windows
- **Reproduction:** Launching Retro Soft in a narrow desktop window or short landscape viewport could make the 3D image lower-resolution than Retro Fine. The 60% target gave 341 × 240 at 568 × 400, below Fine’s 416 × 293. At 667 × 375 it gave 400 × 225, below Fine’s 416 × 234. Full-size desktop and typical portrait simulation did not reproduce the inversion.
- **Change:** Soft now preserves a modest resolution floor when space allows and never exceeds the actual viewport size. Fine and Chunky still keep their original limits; Standard is unchanged. The same 568 × 400 case now renders 456 × 321, and 667 × 375 renders 456 × 256. Soft stays at 1152 × 648 at 1920 × 1080 and 234 × 506 at 390 × 844.
- **Rule checks:** The ordering and native-size cap pass for every integer viewport width from 100 to 5,000 in the automated fixture. Existing A’jol hub render-target and interaction regression checks passed.
- **Browser evidence:** A seeded Guest Mage reached A’jol in Chromium. A separate real WebGL fixture compiled the pass and sampled visible output at compact landscape, desktop, and portrait sizes with no shader or WebGL errors. This is a desktop browser and phone-width emulation check, not a physical-device test or a performance benchmark.
- **Game menu retest:** The real Settings menu selected and stored all three modes at 568 × 400, and correctly applied Soft at 1024 × 640 and 390 × 844 with the text HUD present. The harness stepped the loaded browser world without continuous drawing; real WebGL sizing and sampled output were checked separately, not as an FPS test. Persistence across a later session and physical-phone legibility remain open.
