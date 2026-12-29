# Release evidence

Local Windows run with PostgreSQL 17, JDK 25 targeting Java 17, Node 22 and Python 3.14. All candidate records and answers used in testing were synthetic.

| Check | Observed result |
|---|---|
| Clean Maven package | Passed. Four JUnit tests covering extraction, abstention, fallback, simulated provider JSON and quote validation |
| Frontend | Two Vitest tests passed, including component rendering and null-safe score averaging. TypeScript and production bundle passed with a large JS chunk warning |
| REST integration | Registration, login, anonymous denial, invalid file rejection, real generated PDF, profile correction, ownership isolation, SQL prompt match, answer submission, abstention, feedback rating, deletion and logout passed |
| Headless Edge | Guest, setup, three answers, review, finish, dashboard, mobile overflow check, delete, logout passed |
| Compose | Configuration validated. Docker engine unavailable for container execution |
| Live AI | No paid requests. HTTP contract tested against a local simulated provider only |

## Performance and failures
The first 40 authenticated GET /api/home requests with five workers measured median 147.2 ms and p95 2582.0 ms during concurrent development activity. The repeat measured median 24.5 ms and p95 33.2 ms. No failures in these two runs. This sample used one completed interview per user. The large difference warrants a controlled longer test before capacity planning. The initial run exceeded the proposed 500 ms target. No production load claim.

A cold-start request can fail before Spring is ready. Wait for health before use. The local database had to run outside the isolated test shell. A running Java process also locked the old JAR on Windows. Rebuilding from a clean source copy succeeded.

## Reproducible trace
See acceptance.txt for the final test run. The harness performs the following sequence on disposable accounts.

1. GET home without authentication returns 401.
2. Create two users, log in, submit invalid bytes and a synthetic PDF.
3. Save SQL as the corrected skill. Verify the second account has no resume.
4. Create a three-question mixed session and verify the SQL prompt. A second user sees 404.
5. Submit only the first answer. Finish and confirm two abstentions. An edit after finalization returns 409.
6. Rate, read concurrently, delete and revoke. Reuse of the logged-out token returns 401.

## Interpretation
The demo can reward verbosity and keyword repetition. A correct short answer can score poorly. Technical correctness cannot be inferred from these rules. A rejected model quote triggers fallback for all answers. Even a valid quote cannot prove a model's conclusion. No labelled human study, live-provider comparison, sustained load run, accessibility audit or cloud deployment was performed. The Atlas file is a proposal with future targets.

## Next work
Prioritize guest expiry, privacy review, server-side history paging, independent model quality review, monitored staging and a restore drill. Expand the retrieval bank beyond its software focus and test nontechnical positions before enabling voice features.
The final clean-build check returned a 36.7 ms median and 1055.5 ms p95 across 40 reads with five workers. Two of three short runs exceeded the proposed p95 target.

## Face studio update
The production frontend build passed. Headless Edge with simulated camera, recognition, voice synthesis and API passed automatic question playback, dictation, navigation lock, permission denial, camera cleanup and mobile overflow checks. Run node face-check.mjs from frontend with APP_URL and BROWSER_PATH set. Physical hardware and actual speech quality require a user-device check.

## Hands-free revision
Six backend and two frontend tests passed. The browser test used the real local API and PostgreSQL with synthetic browser speech and camera input. It exercised two questions, number and team probes, automatic storage, review and scoring. The local 40-request check had a 1281.6 ms p95. See acceptance.txt. The live Azure stream, real device audio and paid AI remain unverified. The screenshot shows portrait mode.

## Portfolio edition
The clean backend package passed eight unit tests. Frontend build and two Vitest checks passed. The PostgreSQL API suite tested saved-field coverage, session ownership, rules, retry isolation and parent deletion. The browser suite exercised two completed attempts, score comparison, JSON download and print layout in addition to the simulated speech journey. The PDF print dialog itself was not automated.

The initial Role Lab fixture set passed 14 of 15 cases. A/B testing also matched generic testing. Longest-first matching fixed that false positive and an extra case confirmed that independent software testing still matches. All 16 hand-authored examples passed after correction. These regression examples are small and were used during development. They are not an independent estimate of accuracy on real job listings.

The final local smoke load run over 40 reads measured 105.8 ms median and 2745.3 ms p95. This missed the 500 ms goal. Reproduce under controlled CPU load and profile database access and history serialization before claiming scale. GitHub Actions has been prepared but has not run remotely. The Docker engine, live AI provider and Azure stream were not verified.

## Voice edition
Docker Compose rebuilt successfully and reported healthy. Edge with synthetic guest, simulated microphone and camera verified automatic questions, follow-ups, hidden typing box, automatic score, 45 topic cards and written accounting practice. Actual hardware, provider calls and lip synchronization quality remain unverified.
