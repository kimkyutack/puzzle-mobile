# Campaign concepts 11–20 raster assets

Ten newly generated main atlases and two additional ivory-vessel material atlases. The accepted B/C/D campaign concept sheets supplied the style references. `generation.json`, `support-generation.json` and `provenance.json` retain the exact prompts and original paths.

Run `node tools/asset-pipeline/waterworks-build.mjs` to extract and normalize the sprites. Main sheets use three columns by four rows: three main states, three secondary states, one moving prop, four material fragments and a small burst. Additional material sheets use three columns by two rows.

Dome, window and wheel fragments come from one continuous full-size structure. Their transparent canvas coordinates must be preserved in the renderer; trimming each fragment independently breaks their joints. The wheel's fixed hub/stand covers its four occupied cells, with five visible ice paddles around it. Ice and glass remain visible in the damaged state until the corresponding gameplay phase is actually finished.

Every game obstacle routes to its newly authored fragments. Floor water, specimen pots and ivory light receivers have separate water/ceramic/soil materials. No procedural line or frame substitutes for obstacle or projectile artwork.
