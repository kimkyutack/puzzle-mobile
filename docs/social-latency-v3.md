# Social and event latency improvements

Implemented on 2026-11-27. This phase is verified locally and **has not been deployed**. The earlier guild realtime rollout is separate. No database migration or storage migration is required.

## Changes

- Guild support requests batch membership, cooldown and mailbox reads. Donations batch membership/request reads and aggregate daily/duplicate checks; recipient reads run concurrently with independent checks.
- Friend heart requests batch friend eligibility, cooldown and mailbox reads. Donations aggregate limits and duplicate checks while validating the friendship. Existing player version guards and transactional assertions remain in place.
- Friend mutations return the updated player. The client uses the existing durable mutation queue, applies acknowledged friend/heart changes immediately, and performs one background friends reconciliation. It no longer waits for an extra `/me` request and a duplicate friends refresh. Failed mutations retain their error handling; responses from another account are ignored.
- Events and garden pass use one D1 batch for the active season, personal/guild progress, premium ownership, claims and earned guild vouchers. Guild progress still excludes rewards earned before joining.
- Chat batches membership and rate-history reads. An additional assertion in the commit transaction enforces the two-second rate limit even when distinct commands arrive concurrently. It adds no D1 round trip.

## Verification

Isolated real D1 with all project migrations, measured inside each API function (authentication middleware excluded):

| Operation | Previous D1 calls | Current D1 calls |
| --- | ---: | ---: |
| Guild heart request | 5 | 3 |
| Guild heart donation | 10 | 6 |
| Friend heart request | 5 | 3 |
| Friend heart donation | 10 | 7 |
| Active-season events/pass with guild membership | 7 | 1 |
| Chat | 4 | 3 |

These are call counts, not production latency measurements. D1 batches still execute multiple SQL statements. Benefits depend on network latency and query execution time.

`tools/api-social-latency-checks.ts` verifies idempotent retries, concurrent donation/chat handling, bound-item restrictions, mailbox capacity, cooldown, daily limits, blocks, season expiry, premium ownership and guild join boundaries. Evidence: `output/verification/social-latency-v3/checks.json`.

`tools/browser-friends-latency.mjs` verifies the actual FriendsMenu component in Chrome using a local mock API. With a 1.2-second mutation acknowledgement and a further 2.5-second list delay, acceptance and heart cooldown are visible while reconciliation is still pending. Each action makes one background `/friends` request and no `/me` request. This is a component integration check, not a production or installed-native measurement. Evidence: `output/verification/social-latency-v3/browser-checks.json`.

Typecheck, 41 focused tests across seven files, client production build and Worker dry-run passed. Client behavior requires a new client/native release; server changes require a Worker deployment. No production accounts or balances were changed by this phase's verification.
