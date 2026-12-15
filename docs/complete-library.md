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
