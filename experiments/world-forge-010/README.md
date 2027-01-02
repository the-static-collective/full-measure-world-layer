# WORLD FORGE 010 — one grammar, many engines

An offline compiler and editor for original declarative games, and an adapter for the already-existing native Game Lens expedition format. No game execution grants real inventory, custody, money or field completion.

## Start

Open WORLD-FORGE-010.html in a modern browser (file URL, offline). The workbench contains pinned runtime bundles and two examples. Edit project JSON, validate / plan, choose a target, optionally choose an independent demonstration physics sidecar and WFC seed, then compile/download a self-contained cartridge. Open the downloaded HTML in the browser. Play, export a journey JSON, and import it into any matching project cartridge. The game ID is based on the project, not the engine/build profile. Browser downloads do not require network access. On Android, if a file viewer disables JavaScript or file-origin cryptography, open the HTML in a suitable browser rather than installing/uninstalling Home.

## Two grammars

* **Forge game v1:** one to sixteen named, one-shot nodes; typed action kinds; an acyclic set of prerequisite nodes; up to eight bounded nonnegative integer resources; explicit costs and gains; a conjunctive goal; deterministic transitions; a bounded constructive breadth-first search. Optional actions may lead to a dead end. The planner reports PLAYABLE / NO_ROUTE / SEARCH_LIMIT. It never awards progress or promises every choice succeeds.
* **Native Lens:** provide the original recipe and one exact source graph packet per seat. The independent legacy model admits both, then produces the original reclamation.multiverse/v1 journey unchanged. The Migrating Jig example is copied from the previously verified **synthetic** Witness 009 fixture. This is not a fresh signature verification of the original physical/economic source, and never issues real stock or custody. The native Godot adapter presently supports Forge grammar only.

The compiler accepts data, not arbitrary executable user programs. Imports replay bounded action histories rather than trusting derived counters. Identity is a hash, not proof of a person's identity or consent. Source references remain read-only. Engine visuals/physics are presentation and demonstrations, never independent authorities for changes in game or real state.

## Target registry

13 browser targets: Phaser + Rapier, KAPLAY, boardgame.io, PixiJS, Three.js, Matter.js, ROT.js, Kontra, Planck.js, LittleJS, Ink/inkjs, Excalibur, melonJS. Godot is a native project export with independent GDScript model. WFC runs on all browser targets. Matter/Planck provide actual fixed-step contact probes paired with Canvas presentation; Phaser uses a Rapier Wasm contact probe. Three.js uses actual raycast interaction. boardgame.io uses a real local move reducer; Ink compiles a fixed safe branching program from available intent counts and selects native story choices. The remaining scene targets exercise actual rendering and pointer paths. The KAPLAY pinned distribution has additional machine-learning restrictions in its actual license and should not be represented as unqualified MIT. See vendor locks and notices.

Extra physics systems can be combined with a renderer/narrative target independently. Three + Matter, Ink + Planck and Pixi + Rapier are demonstrated; terrain and contact receipt are independent of journey identity. These are **not** full arbitrary game-engine interoperability, automatic engine-to-engine translation, a physics-driven level editor, or multiplayer. Engine-specialized adapters are deliberately narrow.

## CLI and offline reconstruction

Requires Node.js (CLI), Python 3 (release helper), optional Godot 4.x (native project). No npm install required when the kit's pinned vendor bundles are present.

    node forge.cjs doctor
    node forge.cjs plan examples/garden.json
    node forge.cjs compile examples/garden.json three MY-WORLD.html --physics matter --seed 420
    node forge.cjs lens-project recipe.json seat1.json seat2.json NATIVE-PROJECT.json
    node forge.cjs workbench MY-WORKBENCH.html
    node forge.cjs godot examples/garden.json new-godot-project
    godot --path new-godot-project
    godot --headless --path new-godot-project --script test.gd

Paths and outputs must be new: compiler refuses overwrite. Run python build_release.py in a fresh extraction: it generates all 30 HTML files into sibling deliver/ and lens-cartridges/, plus godot-garden/. No network necessary. Build verification: node --test tests/core.test.cjs; optional Python Playwright and Chromium with CHROMIUM_PATH for tests/browser.py, tests/legacy_browser.py, tests/composition.py. The old Witness 009 reference cartridge is in private ancestors/; original Witness custody proof is in its own source kit rather than copied to this project.

To download/recover the ten new libraries from the exact npm lock (optional network):
    cd dependency-lock
    npm ci --ignore-scripts --no-audit --no-fund
    cd ..
    python prepare_vendors.py dependency-lock
    node forge.cjs doctor
The rebuild checks exact bundle hashes before replacing anything. The five inherited runtime bundles, their exact lock and notices are retained from Witness 009; use the original 004/009 recovery kit to reconstruct those independently. Never install arbitrary package scripts via an imported project. Browser compilation uses existing pinned bundles only; it does not fetch or install engines.

## Provenance / distribution

The full portable kit is private because the included native Lens example and exact ancestor cartridge contain the prior synthetic fixture. The GitHub draft receives only new adapter/source, public fictional garden sample, new dependency lock and docs, not the donor fixture, old archive, compiled binaries, or private data. See ANCESTRY.json and verification. No new Home APK, no live deployment, no network/multiplayer implementation. Physical phone hardware remains untested.
