# Continuous home panel frame

Generated with the built-in imagegen tool on 2026-11-24. Original outputs retained in source/. Runtime export is a lossless WebP crop (left34, top52, width1592, height861).

## continuous-frame.png

Reference: home-progress-v106/runtime/dock-rim.webp.

Precise object edit. Extend the existing gold upper rim into an open-bottom inverted-U frame with both vertical side rails. Keep the shallow blue trapezoid center tab, blank without an arrow. Same golden yellow rounded glossy bevel along top, both smoothly bent upper corners and both straight sides. No seams, ledges, doubled borders or changes in thickness. Transparent inside and outside, no text or other objects. Fully visible frame with no bottom bar.

## continuous-panel.png

Reference: source/continuous-frame.png.

Keep frame, blue center tab, gold bevel and geometry. Fill only the interior below the top edge and between the rails with near-white #f7f9fc, following the rounded inner corners without gaps. Outside remains transparent. No bottom bar, text, arrows or icons.

## Runtime use

Nine-slice at top200 / sides100 / bottom0 source pixels, rendered at top64 / sides32 / bottom0 CSS pixels. Both axes preserve .32 scale at the corners and rails. The center top strip stretches horizontally; only the straight sides and interior stretch vertically. The blue tab, gold corners, side rails and white interior are one image and one DOM surface. There are no independent CSS side gradients or backing plates to align.
