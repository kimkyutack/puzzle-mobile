# First ten kinetic modes: campaign pressure

This revision balances the ten modes introduced at levels 1901–3601. It does not implement the remaining 31 proposed modes.

Only the first introduction is softened. The following two stages use the normal campaign load. Returning stages gain load at levels 3000, 5000, 8000, 12000 and 16000; hard and super grades add one and two load steps. Layouts retain top, bottom, sides, center, both six-tile corners, steps and rooms.

Load grows the occupied area, durable inner layers (up to eight), machine count and independent target groups. The same mode and layout never loses occupied area or total layers at a higher load, including when a machine replaces several bank pieces. Opening frontier cells remain breakable so ordinary triples can expose real refill routes. Side banks retain three playable middle columns and bottom banks retain two supply rows, instead of creating a deadlocked single line. Compact openings use four colors; low-load six-tile corners use three. All objectives still accept ordinary matches of three or more and power-up hits. There are no four-match, alternating-color or chain-only objective requirements.

Sandcastle groups shrink to a support and one castle at higher load, increasing independent work rather than letting one support erase a whole column. Bridges and dominoes retain short linked groups with durable pieces. Honey cart lanes have light bumpable stones and layered honey, so the cart can advance while cleanup remains a separate task. Existing image stages and debris are used for visible damage; honey changes artwork as layers decrease.

Starting gifts do not change obstacles, goals, layers or move allowance. Certification covers no inventory and stage-three streak gifts plus powered rainbow. All certificates use swaps and taps, no purchased or in-game inventory tools, and no reshuffle. A separate calibration pass compares alternate policies and stronger sample paths so a needlessly long greedy route does not inflate the move budget. The final allowance covers both verified conditions plus a small margin, with a minimum of 20. These deterministic policies establish playable paths, not human win rates or an optimal minimum number of turns.

Simulation version 1.37 publishes these profiles. Version 1.36 definitions and saved replay semantics remain supported. Runtime publication reads the recipe table and never runs an authoring solver.

Verification tools:

- `tools/level-validation/foundry-pressure-build.ts`: checkpointed profile certification.
- `tools/level-validation/foundry-pressure-cases.ts`: stronger all-legal-action sample policies and browser fixtures.
- `tools/level-validation/foundry-pressure-audit.ts`: scan of all applicable published stages through 20000.
- `tools/level-validation/foundry-pressure-record.mjs`: real browser pointer input with production CascadeBoard; every input and final state hash are checked.
- `tools/level-validation/foundry-pressure-export.mjs`: full recordings, short excerpts and ten-mode overview.

Evidence is written under `output/verification/foundry-pressure-v2`, `output/playwright/foundry-pressure-v2`, and `output/deliveries/foundry-pressure-20261126`.
