# Garden pass · selected garden path

Visual target: `source/selected-garden-path.png` (853×1844), the third displayed concept selected by the user. Runtime assets are local, lossless WebP files under `runtime/`; `extract.mjs` reproduces the cuts and masks.

The original artwork supplies the Korean frame/title/close, hero, track labels, buttons, calendar, time label, check, lock, path, lawn, flowers and plinth exteriors. Live reward icons and quantities come from the existing pass catalogue. Only the painted content that must become live is removed with local repair patches. Do not replace the whole scene with a new rendering or use saturation/brightness filters to hide palette drift.

`source/clean-plate.png`, `current-plate.png`, and `time-chip-clean-plate.png` were edited with the built-in Image Gen tool. They provide the hidden face paint behind removed rewards, numbers and labels. `current-highlight.png` and `foreground-veil.png` are retained generation attempts; the production highlight/veil instead use original-paint masks/crops to preserve the selected palette.

## Generation prompt specifications

- Clean plate: edit the selected 853×1844 mock without reframing. Remove editable labels, quantities, rewards, stage numbers, locks/checks and the close mark; leave empty blue/gold plinths and their existing garden surroundings. Keep hero panda/compass and button materials. This provides repair paint only; production retains the original pixels outside repair areas.
- Current plate: retain the selected second-row yellow outline and halo while removing its rewards, quantity text, stage numeral and status marks. Do not change materials or object placement.
- Transparent current cutout attempt: extract only the second-row blue/gold plinths and centre badge with their golden halo; remove background/path. The generation shifted its canvas and was not used in production.
- Foreground veil attempt: transparent, softly painted grass-green bottom haze matching the selected list fade; no objects/text. Production uses the selected image's own bottom lawn strip instead.
- Time-chip clean plate: change only the hero's remaining-time chip. Remove its Korean text while retaining the original blue outline, white/sky-blue face, red calendar, geometry, shadows and all other UI. Production keeps original outer pixels, calendar and static Korean label, using the blank face only behind live text.

## Measured chip

Source chip: `(409,359,245,58)`. Calendar crop: `(432,369,38,43)`. Static Korean label: `(474,370,106,36)`; stop before the first time digit. At 390px, the live chip measured 112.02×26.52px and the calendar 17.38×19.66px. Colors remain in sRGB. Use lossless PNG browser captures for palette QA; compressed JPEG captures are unsuitable for judging saturation or fine typography.
