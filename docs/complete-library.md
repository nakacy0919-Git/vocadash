# VocaDash Complete Library — Phase 1
One user action downloads the complete approved public library. Internal immutable packs are limited to 24 MiB by default, so future iPad implementation can verify one bounded buffer at a time and resume without re-fetching completed packs. No exam-level selection.
 
## Scope of this commit
- Package existing public image and audio folders only; explicit image-folder allowlist, media extensions only. No raw draft corpus, school-specific databases, credentials, or student records. The public media list must be reviewed for distribution rights before upload.
- Existing Vite application and learning screens are unchanged. Vocabulary and public quiz data are currently compiled by Vite, not in these media packs. A later app-shell/approved curriculum build stage is required for complete offline learning.
- SHA-256 content deduplication, deterministic manifest and immutable pack names, file offset/length/type, 24 MiB default bounded packs. Identical bytes are stored once.
- A previous **published and verified** manifest allows additions and changed files to be packed without copying unchanged bytes. Old referenced packs must be retained on R2. Do not delete or overwrite them. Release manifest is published last, only after remote checksum verification.
- This tool performs no upload or network calls. It creates files outside public to avoid accidental Vercel deployment. Use a temporary directory outside the repository.
 
## Local commands
```sh
npm run test:library
npm run library:pack -- --out /tmp/vocadash-library
npm run library:pack -- --out /tmp/vocadash-next --previous /tmp/verified-published-manifest.json
```
The previous manifest must come from a trusted release. A fresh install may need both old and delta packs. Compact occasionally only after measuring storage/read tradeoffs. Delta stats count new pack bytes, not total fresh-install bytes.
 
## Next stages (not activated)
1. R2 pilot and explicit CORS allowlist. Immutable pack caching; verified publish-last workflow with bucket-scoped credentials outside frontend. Use r2.dev only for low-volume pilot, not production. No DNS edits in this phase.
2. Browser installer: one explicit user gesture; show actual manifest byte count and storage estimate; single-tab lock; SHA-256 verify whole pack and entries; local content-addressed IndexedDB/Cache Storage, checkpoint completed packs, preserve previous ready release on failure; no automatic full retry; use planMissingPacks only with confirmed locally available hashes. Store active manifest atomically after all entries are present. Handle quota/eviction and corruption. Never request all individual images from Vercel on failure.
3. Service worker media routing and app-shell cache, same-origin decoded path allowlist, correct MIME and audio Range support, no interception of APIs or classroom records. Use compatible release/version checks and test offline startup, updates, and stale clients. Existing audio recognition may still require network.
4. Integration with current performance branch; iPad Safari and desktop regression, actual network and R2 operation measurement, publish only approved resources. Monitor shared R2 free tier and budget; no unlimited free guarantee.

## Phase 2 browser pilot
- Access `/?completeLibrary=1`. Without `VITE_LIBRARY_ORIGIN`, the screen is disabled and makes no download request. When configured, a link appears on the dashboard. The origin must be HTTPS, separate from the app; set `VITE_LIBRARY_PILOT=true` only for low-volume r2.dev tests. Use the actual bucket custom domain for production; never proxy packs via Vercel. These settings are public URLs, not credentials.
- Explicit user action only; sequential bounded downloads, SHA-256 verification of manifest, pack and individual file slices, IndexedDB immutable pack blobs. Web Locks prevent concurrent installations; unsupported browsers fail closed. Active manifest commit checks all pack keys atomically. Cancel/resume skips verified complete packs; previously active release is preserved on error. Storage quota checks are estimates. No automatic retry or full download at startup.
- Installer currently retains obsolete packs for safety. Garbage collection and storage-eviction repair UI are follow-up work. It does not yet serve media from local packs, cache the app shell, or replace the existing online media path. Do not enable broadly until those features, license review, iPad testing, R2 CORS and verified upload are complete.

## Phase 3 — local media routing (pilot)
- User starts installation explicitly; register root-scoped module service worker first and wait for control. Existing unrelated workers must not be overwritten. Same-origin GET/HEAD only; only image/audio paths, exact decoded manifest match, no query or navigation. All existing root-relative image/audio URLs (including CSS and legacy screens) share this path without changing scoring or recognition. External URLs, new unlisted media, and API requests keep online behavior.
- Serve Blob slices directly from IndexedDB, correct MIME, byte length, HEAD and single audio ranges. Atomic version marker allows fast manifest reuse. A missing/corrupt-size known pack returns 503 and prompts repair rather than thousands of individual Vercel requests. A missing entire database falls back to normal online behavior.
- Disable via the library screen (unregister and navigate; existing tabs should reload). Data remains in IndexedDB. For production rollout also provide a server-hosted replacement worker that unregisters/claims on emergency rollback; never merely delete the worker URL.
- Known limitation: installed image revisions stay local until an explicit manifest update; release compatibility, automatic update checks, app-shell caching, actual Safari playback and network trace tests remain required. Not enabled in production. No R2 upload yet.

## Phase 4 — low-traffic foreground updates
- Package generation emits a tiny release.json and immutable manifests/<version>.json alongside packs. Publish packs (retain old references), verify all referenced remote bytes, then publish immutable manifest, finally release.json with a short cache TTL. Never publish the pointer before dependencies. manifest.json remains for compatibility; new clients use versioned manifests.
- Automatic detection is only for installed, controlled, foreground non-Classroom sessions, once per 24h per origin/device storage. Web Locks serialize manual and automatic operations across tabs. No polling interval, no full manifest fetch when the release is unchanged, no automatic repair of an evicted installation. Failed checks are throttled; manual update bypasses the interval.
- Default is notice only. Users may opt into automatic downloads up to 32 MiB of missing packs, respecting available data-saver/cellular indicators (not all browsers report these). Larger changes and repairs require explicit user action. No jobs after closing; cancellation preserves completed packs and the previous active manifest.
- R2 costs: with 100,000 installed daily visitors, at most approximately 3 million scheduled pointer reads per 30 days plus manual checks/retries and pack reads, before CDN hits. Other apps share allowance. Actual use depends on retention, cache and updates. No guarantee of zero charges.
- Still pending: R2 publishing/verification, app shell offline, stale release/garbage collection policy, real iPad/network tests, and integration of concurrent main and performance branches. Do not enable production yet.

## Phase 5 — offline public application shell
- The Vite production postbuild emits complete-library-shell.json with SHA-256 and byte lengths of index.html, app icons and generated assets, including lazy-loaded public vocabulary/quiz bundles. Never include raw source data directories, API responses or student records. The static build already exposes these files; review public curriculum rights before enabling bulk downloads.
- The same user action saves verified R2 media then the app shell from the application origin. Each shell file is bounded at 32 MiB; entire inventory at 256 MiB. Cache Storage keeps verified files, reuses exact prior bytes, and publishes a new active pointer only after the whole shell is saved. A failed shell save does not invalidate the installed media. Explicit update retries incomplete shell files.
- Same-origin static assets are cache-first. Normal online root navigation remains network-first (small HTML request); when offline or HTTP 5xx, root and the exact ?completeLibrary=1 route fall back to the saved HTML. Classroom, join, assignment, Copeak and other parameterized navigations, APIs and third-party requests are never cached or given the offline HTML fallback. Existing voice recognition, sync, and multiplayer implementations are unchanged.
- App bundles still arrive from Vercel on initial explicit install; they are much smaller than media but not zero traffic. Phase 6 should measure actual distribution and evaluate direct R2 app-shell packs as needed. The full shell uses an explicit install/update, while Phase 4 automatic updates only cover media. Previous shell caches are retained; bounded cleanup is pending, as are cache eviction recovery, service worker rollback and real browser/iPad tests. Offline support is not yet a production guarantee.

## Phase 6 — R2 direct delivery and reviewed publication
- The publisher is local/dry-run by default. No bucket, credentials or network are needed to validate generated files. The actual upload is restricted to vocadash-media and requires an explicit reviewed manifest version, expected existing release version (or none for the first release), account ID, distinct HTTPS public R2 and application origins, and AWS CLI v2 with conditional PUT support.
- Configure scoped R2 object read/write credentials directly in an AWS CLI profile or protected environment; never include access keys in VITE variables, GitHub code, logs, or chat. No DNS, bucket settings, other buckets or application deployments are changed by this script. Only previously public, distribution-approved media may be published.
- Existing objects are verified and reused, new immutable packs are conditionally created using If-None-Match. All referenced packs (including reused ones) and the versioned manifest are read back from the actual public origin, checked for CORS and verified by SHA-256 before release.json is conditionally replaced. The expected previous pointer guards against an accidental stale publish; concurrent updates are rejected by the conditional write. No deletes. A public pointer check failure after the write requires inspecting R2; do not automatically roll back.
- Cache immutable packs and manifests; bypass cache for release.json and disable negative caching during pilot/publication. R2 public development URLs are for small pilots only. Use a production custom domain for public rollout. Do not change existing Vercel nameservers without inventory and validation. Configure R2 CORS for the exact app origin(s), GET and HEAD; the client fetches anonymously with credentials omitted. Verify from a browser before rollout. The legacy local manifest.json is not uploaded; Phase 4+ clients read the versioned manifest.
- The budget command estimates origin Class B reads (initial install, daily pointer checks, updates, extras, other apps), Class A writes and shared Standard storage. This is not a hard spending limit or account telemetry. R2 transfer is free, but requests/storage may exceed the free tier. Account alerts and operational checks remain required. Default example is 100,000 new installs in a month, 100,000 daily installed users, 15 packs, no delta downloads or other usage: 4.7M reads. 100,000 NEW installs EVERY day is a different scenario and exceeds the allowance without substantial cache hits.
- Shell is currently fetched from the app origin (39.31 MB uncompressed in the Phase 5 preview). R2 shell packaging requires matching exact Vite build hashes to avoid serving executable mismatches; not enabled in this release. No bulk app shell proxy through R2/Workers has been configured. 
- Before upload, incorporate the latest main branch and other perf changes, check licenses and source files, and run the tests. The actual R2 bucket connection, secrets, public endpoint, CORS, upload and on-device verification have not been performed by this commit.

### Commands (local, reviewed working tree)
```sh
npm run test:library
npm run library:pack -- --out /tmp/vocadash-library
npm run library:r2 -- --dir /tmp/vocadash-library
npm run library:r2:budget
```
For a delta, use the exact previously published and verified versioned manifest with `library:pack -- --previous ...`. Use a fresh output directory. Review dry-run numbers and all included public assets. Once the R2 endpoint and CORS are confirmed, configure `R2_ACCOUNT_ID`, `R2_BUCKET=vocadash-media`, `R2_LIBRARY_ORIGIN`, `LIBRARY_APP_ORIGIN` and the scoped AWS profile locally. Then run:
```sh
npm run library:r2 -- --dir /tmp/vocadash-library --publish --approve <reviewed-version> --previous none --pilot
```
Replace `none` with the current remote version for updates. Use `--pilot` only with the test endpoint and test audience. For production remove `--pilot`, use the bucket custom domain and ensure distribution rights. Do not point VITE_LIBRARY_ORIGIN to the bucket before the verified release is available; test in preview first. Never run two release processes in parallel.
