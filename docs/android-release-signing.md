# Android Google Play upload signing

Verified against the Play Console rejection message on 2026-11-25.

Use the existing upload key for Google Play AABs:

- Keystore: `~/.cloudgarden-signing/cloudgarden-upload.p12`
- Store type: PKCS12
- Alias: `cloudgarden-upload`
- SHA-1: `6D:2A:14:49:28:63:3F:B8:5D:AE:EF:9C:3C:69:50:5E:80:E9:E3:97`
- SHA-256: `66:42:B8:99:FD:BE:8B:52:55:2D:20:4F:B1:7D:96:E3:63:6B:28:E8:28:D2:EA:1B:CA:93:8B:68:58:30:E9:51`

The separate `~/.android-keys/cloud-garden-release.jks` key has SHA-1
`9C:6D:EF:EE:B7:62:7E:FE:D7:61:6B:6C:11:5A:E1:85:A0:16:A4:06`.
It signed the direct-distribution 1.27 APK but is not the registered Play upload key.
Matching that APK's certificate alone does not establish Play Console compatibility.

Before delivering a Play upload AAB, compare its certificate to the expected
upload fingerprint above and verify that every payload entry has exactly one
signer. If re-signing an already signed AAB, remove only its old JAR signature
metadata first; otherwise it can retain the previous signer. Preserve every app
payload entry and revalidate the bundle and manifest afterward.

The 1.29 (30) corrected bundle is
`output/native/cloud-garden-1.29-30-play-upload.aab`. Its local validation records
are in `output/verification/android-1.29-30-release/`.

The replacement 1.30 (31) bundle is
`output/native/cloud-garden-1.30-31-play-upload.aab`, with validation records in
`output/verification/android-1.30-31-release/`. It restores the explicit
`com.google.android.gms.permission.AD_ID` permission to match a Google Play
advertising-ID declaration of "Yes". The original `tools:node="remove"` rule
must not remain in the manifest for this release configuration.

Keep the private keystore outside Git and preserve it during disk cleanup.
Receive its password through a secure prompt; do not save or print it.
No upload-key reset was needed because the original key was recovered locally.
