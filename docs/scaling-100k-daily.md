# VocaDash scaling plan — 100,000 daily visits

## Design envelope (assumptions, not measured capacity)
- 100,000 visits/day, 3,000,000 visits/30 days, 10,000 simultaneous learning sessions.
- 20,000 starts in a 10-minute school peak: 33.3 starts/s. Test 2x that arrival rate on authorized staging only.
- Static assets and public educational media are CDN-delivered; normal practice and scoring remain client-side. Speech recognition uses the existing browser provider; its quota/availability is separate.
- If all 10,000 concurrent sessions were Copeak assignments, 60–75s sync yields approximately 148 writes/s on average (up to ~167/s at 60s); completion/retry bursts need additional headroom. Validate Copeak Classroom independently, including auth, DB concurrency, durable acknowledgement and retries.

## Transfer budget
- 1 MB per visit = 100 GB/day = 3 TB/30 days (decimal units); 5 MB = 15 TB/30 days.
- 20 images at 50 KB each add 1 MB/visit; 20 images at 150 KB add 3 MB/visit. These are illustrative, not measured image sizes.
- 40 network requests/visit = 120M requests/month. 84 vocabulary batches alone would be 252M requests/month if every visit loaded them cold. A single consolidated module reduces this particular request count, not the full app request count or necessarily bytes.
- Browser cache avoids repeat requests while fresh. CDN cache alone does not eliminate billed Vercel delivery/requests. Keep HTML revalidatable; use immutable cache for content-hashed files only; mutable images must expire or use revisioned names.

## Target architecture
1. Vercel serves HTML and small application shell. No DB requests for anonymous practice. Load selected course, semantic graph and example assets only when required. Keep all authored records, correct answers, image mappings and existing scoring algorithms unchanged.
2. Move public high-volume images and optional public corpus packs to a dedicated object store/CDN (e.g. Cloudflare R2 with a custom domain); use content hashes or versioned object keys, exact original files, manifest checksums, staging parity checks, CORS where needed and controlled cache TTL. Retain same-origin fallback during rollout. Do not copy student records, tokens or private content. Do not route CDN media through Vercel proxies. R2 storage and requests still have costs.
3. Keep existing Copeak classroom delta synchronization and staggered retries; never publicly cache personalized responses. Use bounded batch sizes, idempotent acknowledgements, per-account and endpoint-aware rate limits (not a blanket per-school IP rule), DB indexes verified against real queries, and connection pooling if applicable. Apply on the Classroom backend only after inspecting it.
4. Observe origin and browser error rates, CDN request/byte counts, p95 latency, failed speech and sync, cache hit rates, DB write latency, and spend alerts. Separate ordinary practice, classroom and search/bot traffic. Do not change security policy or purchasing settings without explicit review.

## Release gates
- Existing regression tests and new transfer tests pass; compare all canonical data and ordering, including voice supplemental senses.
- Browser trace: first-time home does not request default corpus, normal study does not request semantic graph, voice and graph load on demand, returning learner resume/progress works, iPad microphone activation/repeated reading/accuracy unchanged, classroom reconnect and sync do not lose records.
- Confirm correct image paths and Cache-Control headers; compare cold/warm bytes and requests on representative devices.
- Authorized isolated staging load tests: gradual ramps 100/1,000/5,000/10,000 concurrent sessions, peak arrivals 33/67 per second, use synthetic accounts and data for classroom; never hammer production or real student data.
- Initial SLO targets: <1% request errors (excluding client cancellations), p95 static request <500 ms in target regions, p95 sync API <1 s under sustained peak, zero lost/duplicated acknowledged learning records, no regression in recognition/scoring. Test mobile networks separately. Set spend budget after actual usage baseline.
- No claim of 100k/day capacity until peak/stress tests, measured transfer budgets, external speech service capacity, and Classroom backend verification pass. Roll back on data integrity or availability regression.
