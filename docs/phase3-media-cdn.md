# Phase 3 — public media CDN migration
Status: application integration ready for testing; R2 upload and activation not performed.

## Security and correctness
- Only existing public/images raster assets are eligible. Never upload records, authentication data, source code, PDFs or private classroom data. Symlinks are skipped.
- Existing curriculum image mappings are untouched. SHA-256 content-addressed keys deduplicate identical images and allow one-year immutable caching. Only byte-verified objects are recorded in the manifest.
- An empty manifest, missing entry, or CDN image failure uses the original same-origin image. Existing error handling runs only after the origin image also fails. Do not delete local images.
- A prebuild guard rejects stale manifest entries when local images change; remove the affected entry or run migration again. New unlisted images use Vercel until verified.
- No runtime CDN proxy through Vercel. Public image GETs go directly to the custom domain. Never put R2 credentials in VITE_* variables, source files or logs.

## Activation checklist
1. In Cloudflare R2, create a dedicated public-educational-media bucket (standard storage). Connect an HTTPS custom domain you control, e.g. assets-vocadash.pic-speak-story.com if the DNS zone permits. Do not use r2.dev for production. Configure CDN cache with zero negative-cache TTL for 404 while migrating, and preserve original image bytes (disable image transformations for this domain).
2. Create scoped R2 object read/write credentials for this bucket only. Configure AWS CLI credentials locally or via protected CI environment, plus R2_ACCOUNT_ID, R2_BUCKET and MEDIA_CDN_ORIGIN. AWS CLI region auto. Do not share credentials in chat. Review the public image inventory before uploading.
3. Run npm run media:plan from the repository root for dry-run counts, unique objects and total bytes.
4. Run npm run media:migrate from the same reviewed commit. Six bounded workers reuse already byte-verified objects, upload missing assets, then verify via the custom domain. No deletion. The manifest is written only after successful verification of all unique objects. Commit the generated manifest after review. Set a storage budget; upload and verification incur operations and bandwidth from the build runner.
5. Build and test on preview. Inspect representative word, sentence, book and Universe images, correct mapping, referrer behavior, CDN headers, fallback, iPad, audio and Classroom. Measure Vercel bytes and requests. Do not promote if parity fails.
6. Release only after review. Roll back by deploying with the empty manifest or reverting the manifest commit. Keep the previous origin assets.

## Remaining scope
Initial integration covers VocaDash learning cards, exam vocabulary, reading practice, VocaSheet/RedSheet, Universe thumbnails/profiles, gallery, and voice results. Audit CSS background images, other screens, and any direct audio/grammar/PDF assets separately; no change to those routes in this phase. Content-addressed corpus packs and large-load tests are later work.
