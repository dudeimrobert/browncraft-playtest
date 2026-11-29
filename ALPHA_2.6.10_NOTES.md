# Alpha 2.6.10 — Rig viewer repair

The rig-test page referenced a removed Character Lab stylesheet. It now has a dedicated responsive layout with an explicit viewer height. Its Three.js modules are bundled locally, so the inspection page does not require the CDN. Startup and model-loading errors are shown on screen.

Run `python3 launch_rig_test.py` from the extracted game folder. It opens the correct local URL. Keep Terminal running while testing. Direct file:// loading is detected with instructions.

The 2.6.9 shroud models and equipment behavior are retained. Browser visual QA remains unavailable in this environment. Local dependency checks and existing model/equipment tests are run for the release.
