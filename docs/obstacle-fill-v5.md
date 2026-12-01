# Obstacle footprint artwork correction — 2026-11-27

The bell tower occupied multiple cells but its thin A-frame left most of those cells visually empty. The landmark renderer also fitted already cropped textures against original atlas bounds, and craft bodies used a separate aspect fit that reduced one axis.

- Cropped modern bodies now use the shared full-width/full-height footprint sizing. Waterworks bodies explicitly crop transparent atlas padding. Remaining physical ownership masks are preserved.
- Eighteen obstacle kinds use new dense artwork: bell tower/brace, garden lift/landing pad, magnetic crane/block, fan/parcel, turtle basin, river cap, tool bundle, cargo airship, sky basket, paper boat and four seasonal covers. Each has three body states and matching raster fragments. Original source sheets and generation prompts remain in `packages/assets/obstacle-fill-v5`.
- The fan retains a separate animated rotor on a dense motor housing. Gear machinery fills its lower owned row. Seasonal clock quadrants retain their original quarter shapes under separate component IDs; independent seasonal covers fill their whole cells.
- Sprite sources are deduplicated by canonical ID before async decoding so the replacement package wins deterministically. Gameplay, occupied cells, objectives, HP, moves and engine version remain unchanged.

Regenerate assets with `node tools/asset-pipeline/obstacle-fill-build.mjs`; check all 54 body states and debris with `node tools/level-validation/obstacle-fill-assets.mjs`.

Evidence is in `output/verification/obstacle-fill-20261127`. The initial audit scans physical shapes across 20,000 definitions for the 82 modern obstacle kinds. Its `oldCoverage` values are uniform-fit estimates, not measured rendered coverage for compound objects. Browser evidence uses the real CascadeBoard and mouse input with four streak gifts plus powered rainbow. The browser report distinguishes complete replays, hit/state checks and initial render checks. It does not imply all 20,000 stages were played.

No production deployment or native synchronization is included in this artwork change.
