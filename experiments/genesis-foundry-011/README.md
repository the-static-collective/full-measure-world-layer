# GENESIS FOUNDRY 011 — Generating instruments for World Forge

This private, recoverable release adds five independently inspectable generating instruments to the unchanged World Forge 010 compiler. The generated **game** and the seed **capsule** have separate content-derived identities. A seed recipe with the pinned implementation reproduces the capsule; imported capsules are reconstructed and compared, rather than simply accepting a claimed digest. The complete 010 parent is retained under parent/ and checked against PARENT-LOCK.json. No user files or donor evidence are newly published.

## Use
Open GENESIS-FOUNDRY-011.html in a modern browser under a local file URL. Choose a name, uint32 seed, 5–8 sites, climate, mission, resource abundance, road topology and narrative tone. Generate a world, explore the road map, play its legal actions, inspect the fictional material ledger, rehearse a companion council and run the separate ecology lab. Export your seed, exact capsule, native Forge project or local journey. The same project can be imported in the unchanged 010 compiler. Choose a target and optional physics sidecar to compile a standalone cartridge; all thirteen HTML targets retain the generated map and material ledger as an overlay. Native Godot export is available in the CLI; it has the generated action/resource model, not the browser overlay.

### Instrument contract
* Geography: separate seed streams for elevation, moisture and point placement; simplex-noise and Delaunator generate 36 by 22 terrain and candidate roads; weighted minimum spanning tree + optional crosslinks; actual Graphology Dijkstra paths. Each visit prerequisite uses the selected path's preceding site. A tone change does not change geography.
* Ecology: assign three finite synthetic caches to different sites, select a distinct repair destination, and allocate explicit mission costs, harvest and reserve quantities. The compiled journey's conserved virtual material fold is birth stock = cache + carried + installed + optional ornament. A scarce detour can make the goal unreachable; a reserve may recover it. This is not a physical stock record.
* Narrative: location-grounded prologue, four chapters, three mission families (water, shelter, signal) and three tones. Native Forge actions carry generated labels, descriptions, prerequisites and costs. Ink's native choice runtime is an available compilation target, not a separate authorial inference service.
* Behavior: bounded constructive search from the actual local journey; three simulated capabilities, XState lifecycle for deliberation/proposal/decision. No LLM calls. It is a goal-directed planner for this generated action grammar, not a general AI character simulation.
* Collective: locally generated, content-hashed proposals bind capsule, game, base state, actor role and action. The recipient constructs Yjs replicas from validated JSON, merges local CRDT updates, then deterministically sorts and adjudicates against the native core. A merge does not authorize action. At most one accepted action per simulated role per round. Stale, locked and conflicting proposals are refused; identical proposals dedupe. No raw CRDT binary import, signing, network, real human identity, real-world authority, or full MMO.
* Seasonal ecology lab: separate fictional resource budget and transport model, 1–12 seasons, explicit finite outside reserve, capacity based on actual weighted road paths, demand, deliveries and unmet need. Seasonal inputs only transfer from an explicitly tracked source. It has a separate identity/receipt and never alters the game journey. It does not pretend to forecast actual ecology, people or inventory.

## Reproduce offline
Node.js and Python 3 are required for local compilation and recovery. The pinned executable bundles are already included; no network needed for normal build. Godot 4.x and Playwright/Chromium optional for those verification suites.

    node forge-011.cjs doctor
    node forge-011.cjs generate examples/juniper-seed.json NEW-CAPSULE.json NEW-PROJECT.json
    node forge-011.cjs compile NEW-CAPSULE.json three NEW-GAME.html --physics matter
    node forge-011.cjs rehearse NEW-CAPSULE.json NEW-COUNCIL.json
    node forge-011.cjs seasons NEW-CAPSULE.json 8 NEW-SEASONS.json
    node forge-011.cjs godot NEW-CAPSULE.json NEW-GODOT-DIR
    node forge-011.cjs workbench NEW-WORKBENCH.html

Outputs must be new files. Run python build_release.py in a fresh extraction to generate the workbench, 15 cartridges (13 default + 2 alternative worlds with physics), 3 capsules, 3 projects, 2 receipts and native Godot project. Run node --test tests/*.test.cjs, node tests/sweep.cjs, optional python tests/browser.py using CHROMIUM_PATH, and the native Godot headless test. The 010 regression suite remains runnable from parent. Preserve the exact parent independently. Browser use is verified in mobile-sized Chromium, not physical Android; no APK, live deployment or account actions.

To rebuild the six specialized packages from their exact lock if desired (network optional):
    cd dependency-lock
    npm ci --ignore-scripts --no-audit --no-fund
    cd ..
    python prepare_vendors.py dependency-lock
    node forge-011.cjs doctor
The instrument bundles and notices are verified before replacing pinned files. The prior engine family pins, including KAPLAY's additional license restrictions, are preserved in parent.

Public GitHub delivery is an additive source-only delta, not a full runnable distribution; the private kit includes the exact original 010 parent and its native synthetic Lens example. Do not distribute donor archives/data without separate authorization.
