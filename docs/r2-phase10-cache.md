# Phase 10 — direct R2 CDN, free-tier first

## Production topology (not activated by this commit)
- Dedicated bucket vocadash-media, public and distribution-approved assets only. Audit every existing object before attaching a public domain; never publish classroom records, drafts or secrets.
- Bind vocadash-assets.pic-speak-story.com directly to R2. Do not put a Worker route in front of this hostname. Existing workers.dev delivery remains a low-volume pilot only. Do not change nameservers, other app DNS, billing plan, or production Vercel flags.
- Workers Free has 100,000 requests/day across the account; even a daily update check by 100,000 installed devices can exhaust it. Direct CDN requests do not invoke our Worker.
- In the existing zone's Cache Rules, add the two reviewed rules in cloudflare/r2-cache-rules.phase10.json in order (later matching rule wins). Do not overwrite other zone rules. Confirm Free plan rule slots. Bypass the whole assets host first; make only GET/HEAD immutable pack/manifest paths with no query eligible. Honor origin Cache-Control, bypass if absent; verify 404s are not cached. Keep release.json uncached to preserve compare-and-swap publication verification. Do not cache private APIs or use paid Cache Reserve.
- Existing publisher writes immutable objects with one-year cache headers and release.json with no-store. Reuse these verified objects; don't rewrite or delete content-addressed files. Worker pilot now also returns no-store for release.json.
- Set R2 CORS for exact approved app origins (production plus separately reviewed previews), GET/HEAD, expose ETag and Content-Length. No credentials. Check both production and preview Origin headers after cache HIT; preserve Cloudflare's default origin-sensitive cache key. Purge affected asset URLs after CORS changes if needed. Never broaden permissions to private data.
- Browser: versioned manifest and media pack requests use default HTTP cache; manual repair reloads missing media packs. Release pointer and legacy mutable manifest always bypass browser cache. Existing SHA-256, bounded reads, atomic activation and IndexedDB behavior retained. Shell packs already use default cache.

## Acceptance before enabling production
1. Verify domain Active, direct R2 binding and no Worker routes on asset hostname; check SSL and exact bucket inventory. Preserve current app host.
2. Using the approved app Origin, GET release.json twice; assert 200, no-store, correct CORS and current manifest version. For a known immutable object GET twice from the same location with ordinary browser-like requests; verify first MISS and later HIT (or already HIT), exact bytes/hash, one-year Cache-Control, correct CORS on both. Check a second permitted origin and disallowed origin. Check a missing object twice; never cache a 404. Check no traffic is routed via Vercel or Worker. Do not use a query parameter or cache-busting header for the HIT test.
3. Run npm run test:library and a full preview build (npm run build). Verify real iPad and PC download/resume, offline, automatic delta, recognition and Classroom regression. Build and publish the exact integrated shell inventory, not the old preview shell.
4. Measure actual CDN HIT rate, R2 Class A/B and storage shared with other apps; retain production gate. No guaranteed zero bill; do not enable paid services or bypass the gate.

## Forecast
npm run library:r2:budget -- --delivery
npm run library:r2:budget -- --delivery '{"dailyInstalled":100000,"dailyNew":1000,"immutableHitRate":0.9}'
Model assumes daily installed checks plus new-user checks and immutable pack/manifest requests; hit rate is a scenario, not observed data. Counts every Worker request in pilot mode conservatively. Keep existing storage/write budget too.

References:
- https://developers.cloudflare.com/workers/platform/limits/
- https://developers.cloudflare.com/cache/interaction-cloudflare-products/r2/
- https://developers.cloudflare.com/cache/how-to/cache-rules/settings/
