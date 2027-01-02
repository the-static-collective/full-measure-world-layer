# HUNT FOUNDRY 008 — The Deep Archive

Four ideas: optional hunts reveal the next challenge; prioritized target/action gambits choose available work; equipment is a reusable computational instrument; endgame trials require intermediate equipment and prove that it travels. This is an original interface, not a reproduction of Final Fantasy assets or code.

## Play
Open HUNT-FOUNDRY-008.html offline, move rules up and down, switch maximum effort, and step through the witnessed rehearsal. "Open field proposals" reveals source-check, Shrine, HUMKIN, Mirage and First Fruit candidate hunts. These are proposals, not current confirmed state. Export a Guild world from Home's Quest Table, then import it here. A native Guild snapshot also works. Imported status is not verified or trusted as authority. Export HUNT-PARTY.json.

## Run
Python 3 stdlib. Node is needed only for parity test.
    python src/party.py trial fresh-output
    python src/party.py --policy HUNT-PARTY.json plan examples/field-world.json
    python -m unittest discover -s tests -v
    python donors/test_guild.py
    python build.py
Optional DOM test: set JSDOM_PATH to existing jsdom module and run node tests/dom.cjs.
Trial directory must not exist. It performs only fixed synthetic local operations. It uses the exact inherited Guild event ledger for join, claim, submit and review. Its witness role represents local fixture assertions, not independent human review. The output contains an executable portable verifier ZIP and Guild snapshot; no arbitrary action dispatch. The final field mark remains HUMAN, or BLOCKED if prior steps failed. Three party actors are local deterministic roles, not independently running LLMs. Real agents can read plan outputs, take separately admitted claims via original Guild, and independently submit receipts; this adapter does not send requests or execute arbitrary code.

## Research / design ancestry
- [Square Enix on FFXII gambits and hunts](https://www.square-enix-games.com/en_AU/news/whats-good-about-final-fantasy-xii): adjustable precise conditional tactics; different situations need different setups.
- [PlayStation on Zodiac Age gambit presets](https://blog.playstation.com/2020/04/24/final-fantasy-xii-the-zodiac-age-update-adds-license-resets-original-soundtrack-more/): three switchable configurations.
- [Square Enix on Yiazmat and prerequisite hunts](https://www.square-enix-games.com/en_GB/news/final-fantasy-bosses): cumulative capability checks and endurance.
- [Square Enix on FFX Omega](https://www.square-enix-games.com/pl_PL/news/5-fantastic-final-fantasy-weapons): optional endgame superboss.
- [Square Enix on Emerald Weapon](https://www.square-enix-games.com/en_GB/news/videogame-water-music): underwater optional encounter; [developer retrospective on Ruby](https://blog.playstation.com/archive/2020/02/26/reimagining-final-fantasy-viis-ruby-weapon-for-final-fantasy-xiv/). 
- User's FFX Celestial Weapon and FFX-2 dungeon memory informs recursive endgame reward design. X-2's Via Infinito is likely the remembered dungeon; not verified from a primary source in this pass.
No game assets, soundtrack or source reproduced.
