# Placement demo and GitHub checklist

## A three-minute walkthrough
1. Start in Try demo. Use synthetic information only. Open Role Lab and select Use example. Explain why the app shows no percentage without a resume.
2. Select Find practice topics. Expand a rubric. Choose one topic and launch a targeted round. Explain how the database narrows matches and how the application handles overlap.
3. Start hands-free or type. For a spoken demonstration, mention a number, pause and listen for a follow-up about evidence. Confirm the transcript.
4. Finish the interview. Discuss the difference between a writing cue and technical correctness. Show Retry same questions and answer again. Compare outcomes and open the print report.
5. Show tests/role_lab.py, the V2 migration, the GitHub workflow and docs/acceptance.txt. Explain the compound-term false positive and why a small synthetic fixture set is insufficient to establish real-world accuracy.

## Suggested résumé wording
Use only statements you can explain and verify in your own installation.

- Built a full-stack interview practice app using React, TypeScript, Spring Boot and PostgreSQL with resume parsing, hands-free follow-ups and repeatable practice sessions.
- Implemented PostgreSQL full-text retrieval over 20 curated technical rubrics and added Python regression tests for alias matching, authorization and session history.
- Integrated optional AI-generated questions and evidence-checked feedback with a labelled rule-based fallback.

Avoid claiming production usage, real hiring outcomes or verified live model quality. Describe how you used AI assistance honestly.

## Publish after local review
Choose a new empty repository in your own GitHub account. Start private if you want time to review. The folder containing compose.yaml should be the repo root. The ZIP contains a workflow under .github/workflows and a .gitignore. Keep both. Review every staged file before committing. Do not publish .env, private PDFs, exports, account data, database dumps or screenshots containing real names. Only the synthetic screenshots belong in the example docs.

```sh
git init -b main
git add .
git status --short
git diff --cached --stat
git check-ignore .env
```

After review, replace YOUR-USERNAME and run the following only when ready to publish.

```sh
git commit -m "Build InterviewIQ practice studio and role-based retrieval"
git remote add origin https://github.com/YOUR-USERNAME/InterviewIQ.git
git push -u origin main
```

Check the Actions tab for the verification job. Publishing source and deploying the application are separate actions. No deployment or publishing is performed by the startup scripts. Choose your own license before permitting public reuse.
