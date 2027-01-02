# The PeTI lesson — an original, portable chamber editor
January 1, 2027 · not an attempt to acquire or reproduce Valve's proprietary source, textures, story or dialogue. User specifically praised Portal 2's level editor, narrative experience, and character/dialogue design. The goal is to recover its construction ideas, create original equivalents, prepare interoperability with user-owned puzzle files later.

## What the sources reveal
1. [Valve's 2012 Perpetual Testing Initiative announcement](https://store.steampowered.com/oldnews/?enddate=1583049600&feed=portal2_blog): author geometries and puzzles without the full game-development toolchain, test them, and share via the workshop. The important learning is an integrated short editing-to-play loop, not a replica of the UI.
2. [BEE2.4 architecture](https://github.com/BEEmod/BEE2.4/blob/73905e4f1a6c36081f21a4fd5a3a5682226daeeb/architecture.md), exact observed commit 73905e4f1a6c36081f21a4fd5a3a5682226daeeb: configuration, item package discovery, compilation, typed connections, occupancy, condition transforms, seeded layout randomness, and error reporting are separated. BEE2.4 reconfigures an existing Portal install; it is not itself a standalone editor. License not established in this pass, no code imported.
3. [Portal2.Puzzle C# library](https://github.com/Kyle0654/Portal2.Puzzle/tree/346e00d6f0056d0f4ceedb78f81e917a26779d9c), MIT listed, exact observed commit 346e00d6f0056d0f4ceedb78f81e917a26779d9c. Separates voxel occupancy, placed items, and their input/output connections; face orientation is more intuitive than raw transforms. Author identifies incomplete placement validation and complex deletion. Candidate for user-owned P2C data translation, not installed or executed or assumed compatible. Valve Developer Community P2C wiki could not be reached via search access; no exact format claims beyond the library's own document.
4. Portal 2 narrative design teaches a rule, then uses pacing/character reaction to invert a player's expectation. The editor's first original Director organ triggers user-editable lines on entry, refusal, signal, rift and completion. No borrowed script, setting, characters, voices or likenesses. Later connect Bark Tree's original troupe with Haunted Lemon, Story Weaver, and GRAFT.

## The decomposition
| Function | PeTI's transferable principle | Tessera 007 |
|---|---|---|
| Shape | Spatial editing, occupancy, palette | Bounded single-floor grid, isometric cutaway and accessible orthographic view, resize, rotate camera |
| Place | Visible item classes and configurations | 11 typed tiles, placement limits, preview |
| Connect | Input/output wiring visible in scene | Explicit connections from plate/switch to gate, AND semantics |
| Compose | Use held verified editing/manufacturing abilities | Actual GRAFT-030 finite raster synthesis selects move from three candidates, 2×2 wall-stamp shifts |
| Build | Same source compiles for play | Strict typed validation; playable snapshot separate from edits |
| Play | Immediate traversal/control feedback | Original movement, pushing, switch toggling, paired fixed rifts, win check |
| Inspect | Useful error reports and revision | Undo/redo, refusal for disconnected ports, unpaired rifts, bad geometry, unsafe packet and unsolved model |
| Verify | Test actual authored puzzles | Bounded state search plus independent Python replay; no false claim of all puzzles solvable |
| Export | Share portable reproducible body | Content-addressed JSON and standalone self-containing editable/playable HTML; no repository or hosted service necessary |
| Author experience | Story response and pacing | Editable event-based narrator lines, no generated music/speech |

## Next gates
1. True 3D voxel rooms, multi-layer floors and walls, face-mounted items, visible rotation/resize handles; retain a simple assembly language. A clearly separate continuous-physics runtime can use our Phaser/Rapier and Godot donors, with an explicit translation contract from this finite grid; a flat solver cannot certify a continuous physics route.
2. Extensible typed palette: independently verify new components, preserve item authority and effects, draw actual wire causality, support latency/latches/timers/logic and multiwire controls.
3. Scene cartridge: reusable subchambers, campaign transitions and portable co-op rooms; require actual cooperative replay, no fictional third-party consent.
4. P2C interoperability only if Lu supplies or authorizes actual access to their authored P2C files on a connected machine. Read-only initial parse, retain all unknown fields, independently test a new copy. No commercial game source, protected maps/assets or game-install modifications.
5. Story Director: beats, alternate outcomes, character viewpoints, Bark Tree performance and audio originals. No copied commercial audio or dialogue.
