# Teacher Word List delivery
The active vocabulary database is emitted as one content-addressed JSON file under
`/vocabulary-packs/<sha256>.json`. The build embeds the exact hash, byte length and
record count, so there is no manifest request. Browser Cache Storage saves only
the verified pack. An unchanged pack survives page reloads; a changed pack
replaces the previous one after successful verification. This is version-based
replacement of the vocabulary pack, not a binary delta or an automatic download
of all images/audio.

Guests receive a `?battleRoom=<six digits>` URL. It mounts the battle directly,
without loading the normal application or vocabulary database. Selecting a
category to host, or selecting face-to-face play, loads the data on demand.
PeerJS signaling is unchanged.

## R2 integration (not switched on automatically)
The earlier R2 media pilot lives on a separate branch. Do not replace its
existing media manifests or overwrite any existing release or bucket setting.
The new text pack is independent and can be uploaded as a public object after
reviewing redistribution rights. Generate the exact pack:
```sh
node tools/vocabulary-pack.mjs dist
```
Use the reported key and file. Publish to the existing `vocadash-media` bucket
with Content-Type application/json and Cache-Control public,max-age=31536000,immutable.
For raw JSON the CDN may compress responses; an additional gzip-only object must
not be substituted for the hashed JSON. Use an authorized Cloudflare upload tool
or the existing R2 credentials, never commit credentials. Ensure the existing
custom domain serves the exact object, and that its CORS policy permits GET
from the application origin (preserve other allowed origins). If the existing
Worker is in front of the bucket, extend its explicit public-key allowlist for
`vocabulary-packs/[a-f0-9]{64}.json` without exposing arbitrary object keys.
Test the exact URL, CORS, uncompressed byte length and SHA-256 before adding
`VITE_VOCAB_PACK_ORIGIN=https://vocadash-assets.pic-speak-story.com` to the build.
The runtime accepts only that origin and falls back to the application's
versioned local JSON if remote delivery fails. Same-origin delivery is the
default; no Cloudflare configuration or production deployment is made by this PR.

## Protected publication workflow
`vocadash-vocabulary-r2.yml` prepares and tests the exact hash recorded in
`docs/r2-vocabulary-pack-approval.json` without credentials. The publish job
reuses the existing `vocadash-r2-pilot` environment and its R2 access keys.
Approve the environment only after reviewing the exact public data and free-tier
storage usage. The job adds the object only if absent; existing objects must
match the exact hash. It then verifies the stored object and separately checks
the custom hostname with the application Origin header. If custom hostname
verification fails, the object may still be successfully stored in R2; do not
enable the remote origin in Vercel until the hostname and CORS checks pass.
The workflow never modifies DNS, bucket policies, release pointers or deployments.
