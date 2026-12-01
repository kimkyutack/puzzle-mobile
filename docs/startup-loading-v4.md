# Bounded artwork startup loading

2026-11-27. This change is limited to client startup loading and Debug-only iOS diagnostics. No Worker deployment, server data migration, account reset or Android build is part of this change.

## Investigation

The installed bundle counted 231 essential images, 140 animation frames and one final obstacle-preparation unit. Its displayed 99% corresponded to the final `obstacle_break` animation. The bundled files existed and all ten final-frame SHA-256 hashes matched the manifest.

The original hung process did not retain per-resource diagnostics. Relaunching the original web bundle with native diagnostics reached the garden, so the precise original pending operation could not be reproduced or proven. Do not describe a particular frame as corrupted or claim that cache/decode was conclusively the original cause.

The old implementation had unbounded CacheStorage operations, response reads and `Image.decode()` promises. It also started all essential images and all obstacle images concurrently. These could indefinitely gate startup without a useful error or retry.

## Implementation

- Image requests, body reads, integrity verification and image load events each have an eight-second deadline. Each file is attempted at most three times. Failed attempts use a fresh fetch, retaining SHA-256 verification.
- Images become usable after a successful `load` event and a positive natural width. Startup no longer depends on `decode()` settling.
- Bundled native artwork bypasses the redundant web cache. Remote artwork and browser builds retain verified cache support. Cache operations are optional, time out after 1.5 seconds and disable further cache work for that startup if unavailable. Cached responses are written from complete bytes rather than a tee'd native stream.
- At most six images load concurrently. Obstacle artwork and fonts participate in the progress count. Optional font loading has a four-second limit, followed by the normal fallback font.
- Exhausted retries display the failed phase and filename with the existing retry button. The button reloads the app without clearing account or save data.
- `window.gardenLoadingDiagnostics` holds pending work and the last 64 diagnostic events. No account data or credentials are recorded. Debug iOS builds forward events to `[GardenLoading]` native logs and record entry into the home or puzzle screen. Release builds do not include the native debug bridge.

## Verification

`tests/asset-loading.test.ts` exercises timeout/abort, three attempts, a hung `decode()` promise, failed image reload, hash mismatch, hung cache writes, a hanging response body, bounded concurrency and cancellation. Existing iOS poster-handoff and friend-update regression tests are also included in the focused run.

Simulator QA uses the same installed account and device without deleting data. The Debug-only opt-in `GARDEN_STARTUP_TEST=retry` environment flag stalls the first fetch of the last obstacle-break frame; `fail` stalls all its fetches. Normal launches have neither injection. These flags are absent from Release builds. Results and screenshots are saved under `output/verification/startup-loading-v4/`.

Verified on iPhone 17 Pro / iOS 26.2: the stalled file produced retry events at eight-second intervals and an actionable error after attempt three; the one-time stall recovered on attempt two and entered the garden; the final build entered the garden without retry/failure events on an ordinary launch. Typecheck, web build, iOS Debug simulator build and 19 focused tests passed. `checks.json` and the native logs record these assertions. The final simulator installation contains the corrected web bundle and no failure injection. This does not establish which native/cache operation caused the original transient stall.
