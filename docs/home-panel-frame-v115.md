# Home panel frame and map hint

2026-11-24

- Restored the home-only drag/pinch instruction outside the collapsible extras, positioned above the fold handle. Its measured bounds participate in the garden's visible camera inset and follow dock height changes.
- Kept the existing gold rim artwork and blue handle. Continued both raster endpoints (dock y=12) with side rails matching the lip's 9px bevel, then inset the white face beneath the lip. Shared footer and modal surfaces are unchanged.
- At short viewport heights, the expanded instruction occupies the clear space left of the package shortcuts.
- Added English/Japanese translations for explicit zoom in/out instruction.

Verification uses the actual App and CSS with isolated, mocked API data. No production deployment or native sync was performed.

- TypeScript: passed.
- Static Vite build: passed.
- `vitest run tests/garden-world.test.ts`: 19 passed.
- Playwright: 69 checks passed, no page errors. Collapsed and expanded at 390×844, 320×568, 430×932 (Korean) and 320×640 (English/Japanese). Verified hint clearance, frame endpoint alignment, footer stability, actual drag and two-finger zoom in/out.
- Evidence: `output/verification/home-panel-v115/results.json`, viewport screenshots, and enlarged `left-join.png` / `right-join.png` crops.
