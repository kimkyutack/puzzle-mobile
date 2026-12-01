# Strategic campaign maps — 2026-11-27

The forty recent mechanics previously reused a full 9×9 board and eight shared obstacle-bank templates. Their behavior differed, but their starting spaces and progression often looked interchangeable.

The new catalogue changes 4,811 non-introduction stages across those forty mechanics. It contains 399 certified combinations of mechanic, geometry and physical load, with 93 board silhouettes and 163 distinct starting spaces. The three spatial plans are entrance expansion, linked courts and opening a supply passage. The first introduction of each mechanic remains unchanged. Levels below this catalogue and coin-only bonus stages retain their own rules.

Each plan preserves complete machines, paths, work pads, contained rewards and mechanical references. It reshapes the playable ground, connects a real starting inlet to an approachable target and places the remaining visible obstacle bank around that route. Single-cell bank pieces may move; connected machinery is never cut apart. Domino and bridge paths are rebuilt as actual adjacent paths. Covered columns cannot create hidden tiles. Normal triples and ordinary item hits retain their existing meaning.

Load bands increase physical obstacle work; difficulty does not depend on collecting a rarer tile color. Starting borders are approachable while deeper pieces retain extra layers. Both ordinary play and streak-three plus powered-rainbow play have an authored route without inventory tools or reshuffles. Move allowances retain a minimum of twenty and cover both routes. The publication cache stores at most 192 immutable templates and clones each returned definition.

The geometry exposed a pre-existing earned-item collision: a moving machine could enter a match's creation cell before the earned power was spawned. Engine 1.43 consumes the actual matched tile at its displaced location and creates the earned power in a real free match cell, with a nearby empty-cell fallback. It never places the power inside a solid obstacle or overwrites another power. Engine 1.42 and older saved simulations and published content remain available for compatibility.

The approved obstacle artwork and matching fragments are reused. No decorative obstacle frames or new procedural artwork were added. The new strategy sentences have Korean, English and Japanese translations.

Reproduction:

1. `node --import tsx tools/level-validation/strategic-topology-build.ts` authors/revalidates all ordinary and earned-power routes and atomically publishes recipes after complete coverage.
2. `node --import tsx tools/level-validation/strategic-topology-audit.ts` checks every actual cascade snapshot for ownership, hidden/mismatched goals, tiles in cutouts and forbidden inventory/shuffle actions.
3. `node --import tsx tools/level-validation/strategic-topology-seal.ts` stamps source signatures only after matching every route to the full frame audit.
4. `node --import tsx tools/level-validation/strategic-topology-cases.ts --regression` prepares six real-board comparison cases and the moving-machine regression. The `--regression` case is an internal fixture, not a published stage.
5. `strategic-topology-record.mjs` records two complete browser replays; `strategic-topology-latest-record.mjs` records current-rule input samples and the entire collision reproduction. Both drive the actual CascadeBoard with mouse input.

Evidence: `output/verification/strategic-topology/publication-audit.json`, `frame-audit.json`, `summary.json`, and `latest/browser-checks.json`. The first full geometry-preview videos used 1.42; their routes were revalidated on 1.43. The `latest` captures use 1.43 and include the collision fix. Automated authoring success is not a measured human win rate.

No production deployment, native synchronization or store build is included.
