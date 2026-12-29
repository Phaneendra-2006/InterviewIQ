# Project Atlas proposal
1. **Frame.** Students practicing for placements need actionable evidence after each attempt. Never use results for hiring decisions. Target a first completed practice session within ten minutes for four of five consenting usability participants.
2. **Evidence.** Start with original synthetic cases in evaluation/cases.json. Expand to 40 held-out answers balanced across categories and levels. Deduplicate fixtures and check rubric labels with two reviewers. Exclude real resumes from evaluation and source control.
3. **Baseline.** Rank authored prompts by skill overlap, rotate unused IDs and report concept matches and structure cues. Label demo output. A keyword hit cannot establish correctness.
4. **Design.** Review the API and schema in architecture.md. Test isolation between two accounts, PDF rejection and deletion.
5. **Advanced.** Retrieve three relevant rubric entries using PostgreSQL text ranking. Ask for evidence quotes, missing concepts, a rewrite and scores. Verify quotes against the submitted text. Reject unsupported evidence and record abstentions.
6. **Validation.** Compare both paths on identical cases. Target at least 85% relevant prompts in the top three, zero invented quotes, 100% abstention on blank answers and 10% lower mean absolute score error against reviewer consensus. Report coverage alongside error. Run 20 concurrent synthetic clients for five minutes targeting p95 below 500 ms on history reads. Record failures by category. These are targets only.
7. **Operations.** Track request IDs, latency, provider failures, fallback rate and flags. Alert at over 5% failures across at least 50 calls in ten minutes. Disable provider calls, check demo labels, roll back the image and verify a synthetic session. Rehearse database restore in isolation before release.
8. **Package.** Include a recorded walkthrough, redacted traces, measured report, limitations and recovery drill in the final release. Prioritize voice accessibility after text feedback quality is validated.

## Suggested nine-week schedule
Weeks 1–2 cover design and baseline. Weeks 3–4 cover accounts and resumes. Weeks 5–6 cover interviews and scoring. Week 7 covers analytics. Weeks 8–9 cover evaluation, deployment and demo. Split UI and API ownership across two students with shared test review. A third student can own evaluation and operations.
