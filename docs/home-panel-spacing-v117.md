# Home action spacing and flat footer

2026-11-24

- Added 8px inner padding to the primary action row, giving both buttons equal 18px viewport-side margins and a clear gap inside the gold rails. Removed the former 2px row width overflow.
- Reduced action-row bottom padding from6px to2px and dock bottom padding from5px to2px; the button boxes now end4px above the footer.
- Added the active route attribute to HubNavigation. Only the home footer uses a solid square white backing at top0; its raster corner transparency and raised crown are disabled. Other pages retain the original three-part raster backing and top-16px positioning.
- The continuous gold panel frame and all navigation icons are unchanged.

Validation: TypeScript and static Vite build passed. Actual App/CSS with isolated mock APIs passed 45 Playwright checks at 320×568, 390×844, 430×932, collapsed and expanded. Verified equal side margins, reduced footer gap, no exposed gap between frame and footer, no horizontal overflow, other-page footer preservation, and home behavior after switching tabs. No runtime page errors.

Evidence: `output/verification/home-panel-v117/results.json` and viewport screenshots. No deployment/native synchronization performed.
