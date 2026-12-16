# Phase 11 — verification before production cutover
No production release, DNS change, billing change, upload or private-data access is authorized by this verification commit.

## Automated checks
- Integration workflow: full npm build (includes app + library regression tests), build inventory and conservative R2 forecast; separate Chromium and WebKit synthetic worker/IndexedDB smoke tests.
- Public delivery probe: at most 5 ordinary requests against the dedicated production asset hostname (two pointers, two versioned manifests, one pack HEAD). Verify exact CORS, uncached pointer, SHA-256 manifest, immutable cache headers, observed CDN HIT, pack size. No large pack downloads or load test.
- A failed public probe is a production blocker, not an indication the current app is down. CI WebKit is not real iPad Safari. A successful probe does not verify the full release or real account traffic.

## Required live settings and device acceptance
1. In Cloudflare, audit public-only bucket inventory; bind the dedicated hostname directly to R2 (not a Worker route); apply only the reviewed host-scoped rules in r2-cache-rules.phase10.json, confirm CORS/SSL and free rule slots. Do not modify other domains or billing. Record actual R2 storage, Class A/B, Workers daily requests and cache statistics, excluding secrets.
2. Use the preview build with approved delivery origin. Rebuild exact shell inventory for final production before publishing immutable objects; preserve prior versions and run the production gate.
3. On PC Chrome/Edge and actual iPad Safari, test fresh install, interrupt/resume, repeat learning with network disabled, audio playback, VocaSheet and Universe, online speech recognition, Classroom with synthetic test account only, battle with synthetic users, update with a small approved delta, two tabs and repair.
4. Capture DevTools/remote Web Inspector request counts and transfer sizes (do not export student records, tokens or auth headers). Compare initial install, repeat session, update. Verify installed media generates zero origin requests; inspect real CDN HIT and R2 operations separately. No uncontrolled mass traffic.
5. Record device/browser, exact commit/deployment, date, bytes/requests, pass/fail and blockers. No production flag until full test, actual iPad and delivery/usage validation pass.

## Current production rollback reference
Vercel production observed READY before Phase 11: dpl_56tDBtvJfrTfeyjCy5VvK21VmrN2; main fdca12be5cb57b40da6bdc3901675f74b6e656e9. Recheck current production before any future release.
