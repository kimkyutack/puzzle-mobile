# Animal rescue scene v129

The two user-supplied 852×1846 PNGs in `source/locked.png` and `source/complete.png` are the visual authority. Do not regenerate or recolor the assembled scene.

`extract.mjs` builds lossless WebP assets. Original RGB pixels remain unchanged outside the live-field masks in `manifest.json`. Generated clean plates supply only erased text/reward regions and the local empty-cabin patch needed for rotating animals. The supplied panda stays in the original artwork. Buttons, signs, progress stones, cabin, leaves and background inside the scene retain their original geometry.

Generated additions:

- `locked-clean.png`, `complete-clean.png`: clear live text/rewards and remove the main panda while preserving the cabin and its closed/open door.
- `fennec-poses.png`, `red-panda-poses.png`: transparent sad seated / happy greeting poses in the same soft 3D game style. These are display assets; actual garden rewards still use the existing exclusive animal registry.
- `titles-clean.png`: erase only the Korean lettering on the blue title sign and rewards plaque, retaining their painted gradients for English/Japanese.
- `forest-backdrop.png`: empty forest/sky/grass in the supplied palette, with no UI, cabin or animal; used only around the fitted scene in native safe areas and aspect-ratio gutters.

Regenerate runtime files with `node packages/assets/rescue-scene-v129/extract.mjs`. Run the palette audit after browser captures with `node output/verification/rescue-scene-v129/audit.mjs`.

This is page artwork, not a puzzle obstacle set; it has no hit/break fragments.
