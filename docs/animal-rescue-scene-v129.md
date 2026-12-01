# 동물 구출 원정 — supplied scene implementation

The weekly animal-rescue page now uses the supplied locked-cage and completed/open-cage designs. The original aspect ratio, framing, static Korean lettering, colors and button geometry are retained. Live time, remaining attempts, stage, prizes and action labels are separate DOM elements. Original reward illustrations are replaced with the game's actual reward icons and quantities.

Progress lights the next stepping stone after each server-confirmed stage. Ten confirmed completions switch to the supplied happy-panda/open-door composition. Fennec and red-panda rounds use matching new seated and greeting artwork in the same cabin; the closed gate is painted in front of the animal. The completion action opens the existing `garden-bag` route.

The existing start, retry, resume, legal-action replay and finish receipt flow is unchanged. Daily quotas and weekly availability stay authoritative. A saved attempt remains resumable after the daily quota is exhausted. The first-entry practice guide and manual information button are preserved. Pinball, water, the nonweekly expedition UI, footer and existing result modals retain their previous flows.

The scene fits within native safe areas without stretching; empty forest artwork fills the surrounding viewport. English and Japanese use cleared source sign surfaces and live translated type. UI art is emitted as lossless WebP; the decorative outer forest uses quality-90 WebP.

Validation artifacts are in `output/verification/rescue-scene-v129/`. The local fixture uses synthetic API responses and a rescue-week clock; it cannot write to a live account. Browser checks cover start, saved legal win replay → finish → open door, garden inventory navigation, progress, exhausted quota, guide practice, off-season gating, three animals, translated labels and 320/390/430px screens with safe areas. API/content tests separately verify existing weekly boundaries and rewards. Palette auditing compares source and runtime RGB outside mutable regions.

No Worker deployment, native sync, archive or store upload is part of this change. Native layout was checked with browser safe-area simulation, not an installed app.
