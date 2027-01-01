# TESSERA 007 — CHAMBER FOUNDRY
Open TESSERA-007.html offline. Tap an item and place it on the isometric board or switch to grid. Wire a switch/plate to a gate by choosing Wire, the sender, and then the receiver. Multiple inputs are all-required. Shape the room, adjust the title and original Director event lines, turn the camera, undo/redo. Build & play uses the same source, but mutable player/crate/switch state is separate. Move with directional keys/touch arrows or click an adjacent cell. Stand on a switch to toggle it. Push carrier onto plate, use paired fixed rifts or open gates. Editor drawing and play use a finite 2D grid rendered isometrically, not real 3D physics or Portal's proprietary game/runtime.
Check playability runs bounded exact finite search; returns SOLVED, NO_ROUTE_IN_MODEL or HOLD_BUDGET. Show solution or replay witnessed moves; preserve unsuccessful attempts as outcomes without manufacturing a win. Export chamber JSON or independently playable/ editable HTML; a recipient can modify and resend. The only external links are in RESEARCH.md, no runtime network requests. No arbitrary script import. The 2×2 wall shift uses an actual GRAFT-030 held generated finite move program, not a rewritten graphics routine: source exact blob 6a3731deaa6c715e5d32ffdcd36004cf01d54cdf at 0347c492c5e517788c0cbd87ee6f57aef3ce2a81, previously recovered in CARPSTEM 003. Three native variants, nine preserved native fixture checks, unique move, obstacle and boundary refusal. Static embedding changes only export syntax; no evaluation of imported user code.
GAME-LENS-007.html additionally retains previous Game Lens 006, Pocket Shrine and Mechanic Foundry. Outer parent identical apart from new chamber insertion; exporting a chamber from combined output returns only the standalone chamber. Home 021 adds a local page and signed update, no new network access. Physical handset and true graphical browser acceptance pending; browser-like JSDOM click replay tested.
## Rebuild
Python 3, Node 20+ (WebCrypto); jsdom 26.1.0 optional for DOM test.
```
node cultivate-stamp.mjs
python build.py
node --test core.test.cjs
python reference.py
node --test dom.test.cjs
```
Native build is offline; exact source pin checked before synthesizing. Three original chambers (plate/switch/rift) solved in 8/9/8 moves and independently replayed in Python. Six core check groups, two DOM groups, cold rebuild. No inference or live effects. Read RESEARCH.md for sources and engineering roadmap, not a claim of feature-parity with Portal 2.
