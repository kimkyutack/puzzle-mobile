# Guild response improvements — 2026-11-27

This is the first stage of the Durable Object migration. Chat/economy/moderation records remain authoritative in D1. The room's SQLite stores a bounded, durable index of delivered event IDs (no message text or player identifiers). This change does **not** move the entire chat database to SQLite.

- New clients request socket protocol 2. After a successful room handshake, newly committed chat messages are pushed directly, including garden invitations. Older clients continue receiving the existing refresh notification.
- D1 outbox entries reference message IDs. The room reads current membership, blocks and the visible committed message in one D1 batch, rather than one sequential membership query per socket. Removed messages and structural changes cause a filtered full refresh. Current membership and age visibility remain checked before delivery.
- SQLite deduplicates concurrent/retried room events across runtime eviction/restart, bounded to 256 IDs. Delivery remains best effort; reconnect, focus/visibility restoration and periodic reconciliation recover missed notifications.
- Guild snapshot reads use one membership read followed by one consistent nine-statement batch: two D1 round trips instead of ten for officers (nine for regular members).
- Chat acknowledgements include the initiating player without writing a new player version. This avoids the client's implicit `/me` refresh. The sender merges the committed message instead of loading the full guild again.
- Healthy protocol-2 connections reconcile every 60 seconds. Disconnected and older-server clients retain a five-second fallback. Reconnection obtains a fresh one-use ticket. Moderation invalidations clear pending deltas; only pushes newer than an in-flight snapshot are merged into it.

Verification:

`node --import tsx tools/api-guild-realtime-checks.ts` runs isolated workerd with actual D1, SQLite and WebSockets, all D1 migrations, a blocked recipient and an old client. It checks duplicate sends/events, deletion, membership revocation, restart persistence and the two-call snapshot contract. Results are in `output/verification/guild-realtime-checks.json`. Miniflare's client proxy did not surface the server close frame; revocation was verified by server socket removal and HTTP 403 on reconnect.

`tests/guild-realtime.test.ts` checks client deduplication, ordering, bounded history, snapshot races and blocked/deleted message reconciliation. Existing admin/moderation and garden-invitation tests remain applicable.

Local checks establish behavior and request counts, not production latency. The subsequent production deployment used the active bundle as its baseline and changed only guildView, chat, shareGardenInvite, socket and GuildRoom. Version `5fc8c20d-8dc9-4ad2-91be-5946804caecc` was applied at 100%; bindings, runtime/non-versioned settings, existing public/admin assets and game health data were preserved. See `output/deploy/guild-realtime-20261127/REPORT.md` and the raw before/after benchmark JSON. The same disposable accounts/guild were used for 12 reads and 6 chat sends per phase, then the accounts and local credentials were deleted. No native sync or store build is included; installed clients benefit from faster snapshot reads, while protocol-2 direct application and the 60-second reconciliation cadence require the updated client.

A later migration of authoritative chat history/writes must also migrate moderation, account erasure and report lookups; it is intentionally not hidden behind this latency change.
