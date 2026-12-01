# Continuous home panel frame

2026-11-24

The v115 top lip and CSS side gradients met geometrically but their bevels and corner tangents differed. Replace those layers and the independent white backing with one newly authored raster surface containing the blue tab, both gold bends, vertical rails and white interior.

The image uses a 200px top and 100px side nine-slice rendered at 64px / 32px. Both corner axes have the same .32 scale; only the straight center strip and sides stretch. The frame ends beneath the unchanged footer. Header counters keep their original shared backing. The restored gesture instruction and dock/camera inset logic are preserved.

Assets and generation prompts: `packages/assets/home-panel-v116/`.

Verification:

- TypeScript and the static Vite fixture build passed.
- Actual App/CSS with isolated mock APIs: 40 Playwright checks passed, no page errors. Tested collapsed/expanded states at 320×568, 390×844 and 430×932. Single-image frame, consistent corner scaling, instruction visibility, no horizontal overflow and fixed footer verified.
- Both upper bends inspected in 5× nearest-neighbor crops: `output/verification/home-panel-v116/left-corner.png` and `right-corner.png`.
- Browser screenshots and machine-readable results: `output/verification/home-panel-v116/`.
- No Worker deployment or native synchronization performed.
