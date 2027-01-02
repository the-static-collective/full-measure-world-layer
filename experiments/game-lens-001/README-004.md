# GAME LENS 004 — THE MULTIVERSE
January 1, 2027. Exact descendant of Game Lens 003 / Moonwalk. The public branch is a source-only review delta; the private recoverable source kit contains the frozen local packets and offline engine distributions.

## Play
Open GAME-LENS-004.html (or open RECLAMATION HOME 018, then Equip the Game Lens). Choose "Open the Multiverse". Bind two distinct source packets to The Two Skies, e.g. The Collective and Beacon Harbor (explicitly fictional, original tutorial). The departure seat must finish its two distinct source observations before the neighbor seat opens. On the second seat, charts require real connections in that seat's graph. The portals are recipe prerequisites, NOT relationships added to either graph. Check constructive route without earning a mark, then witness the source targets yourself. The source packets remain untouched.

Receive a recipe in a fresh profile and choose your own distinct local worlds. A private journey has exact binding identities and must replay in full before it is restored. A recipe does not carry source packets, world bindings, journey state, credentials or authority. Exporting a private journey is explicit. Imported worlds remain local; a source hash authenticates bytes/identity, not the real-world truth of the supplied claims. No automatic network service, account, cross-player sharing or repository action.

The composer combines 2–4 existing campaign recipes from the Campaign Forge/local shelf, sequentially or in parallel; each seat can carry up to 8 stage rules. Children retain parent identifiers. The core validates exact fields, content identities, campaign internals, unique seats, acyclic dependencies, local packet hashes, distinct bindings and replay state. The maximum log is 384 events. The constructive planner is a bounded witness, not a proof of impossibility. The old individual RPG, garden, space, strategy, Nursery, Campaign Forge and seed search remain available.

## New runtime bridges
| Engine | Exact published distribution | Executed integration |
|---|---|---|
| Phaser | 3.90.0 | Interactive starship scene, pointer travel to selected source portal |
| Rapier | @dimforge/rapier2d-compat 0.19.3 | Real inlined WebAssembly physics, fixed 1/60 s stepping; sensor intersection required for canvas travel |
| KAPLAY | 3001.0.19 | Interactive relic runner scene, native tween and pointer input |
| boardgame.io | 0.50.2 | Local actual reducer and turn progression; valid moves use the admitted expedition, no server |
| Wave Function Collapse | wavefunctioncollapse 2.1.0 | Real overlapping constraint solver, fixed seed and bounded original decorative tile patterns in all three cartridges |

These five runtimes are added to the three previously executed target families (browser, native Godot 4.8, Crisp Game Lib). The latter two keep their 003 single-world scopes; Godot and Crisp are NOT yet multiverse-aware. The new three cartridges all implement complete multiverse recipe replay through the same validated JavaScript core. Exported journeys can cross all three when the exact recipe and binding identities agree. WFC terrain is decorative only; it never creates source links or game objectives. Phaser's on-canvas route requires physics contact; its accessible HTML witness control uses the same validated core directly. Rendering/animation are not claimed to be cross-platform deterministic; the play log and bounded seeded WFC test are.

The registry remains 31 discovered seats/28 exact Git candidates. Those older source pins are not the same as the new npm release pins. 'runtimes' verifies included bundle and license hashes; 'tools fetch' continues source-only exact Git acquisition and never auto-installs upstream scripts. KAPLAY's package says MIT but its actual license contains additional ML/dataset restrictions: treat it as source-available and honor those restrictions. Rapier's official package omitted the license file, so its Apache-2.0 license was retrieved from the exact upstream package gitHead. The boardgame.io client is used offline; its server dependencies are not launched, and the package includes an old koa router dependency, so do not expose the server without a fresh security review. Notices preserved.

## CLI
```sh
python build.py
python gamebench.py runtimes
python gamebench.py tools list
python gamebench.py tools --home ./tool-cache fetch --all
python gamebench.py open /chosen/folder --output /somewhere/world.json
python gamebench.py multiverse starter data/collective-world.json data/beacon-world.json
python gamebench.py cartridge phaser starter data/collective-world.json data/beacon-world.json --output ../starship.html
python gamebench.py cartridge kaplay examples/TWO-SKIES-RECIPE.json data/collective-world.json data/beacon-world.json --output ../runner.html
python gamebench.py cartridge boardgame starter data/collective-world.json data/beacon-world.json --output ../table.html
```
Use one packet path per recipe seat, in order. Exported engine HTML embeds those exact packet objects; private packet-derived HTML stays private. The three supplied launch cartridges deliberately use only the public Collective snapshot and fictional tutorial. No runtime downloads are needed to launch any supplied HTML.

## Reconstruction and tests
```sh
python make_example.py
python build.py
npm install --ignore-scripts
npm test
python -m unittest test_gamebench test_toolbench
python -m unittest discover -s donors/free-graph/tests
python gamebench.py runtimes
```
The private full ZIP includes verified runtime bytes; public review branch omits the large generated bundles and local snapshots. To reconstruct the engines from official npm published package integrity pins (network required once), run `npm ci --ignore-scripts --prefix targets/expedition`, then `python targets/expedition/prepare_engines.py targets/expedition`. The script checks reconstructed hashes against ENGINE-LOCK.json; the exact Rapier license is already present. Cold HTML exports require only local Python and Node, never npm or network. For browser acceptance install Playwright and use CHROMIUM_PATH with a working Chromium binary, put the three exported files in ../deliver with names as supplied, then run `python expedition_browser_test.py`. HOME018_HTML optionally points to the deployed local Home HTML. Older inherited 003 full-world DOM tests need the private kit. See RECEIPT-004.json and verification logs.

No new APK is supplied: the compatible existing signer and Android SDK remain unavailable in this workspace. Do not uninstall a working Home 016 to bypass signatures. Real phone acceptance is still open. No public deployment, merge, or live multiplayer.
