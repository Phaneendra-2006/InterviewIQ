# InterviewIQ · Portfolio edition

[Deploy a demo on Render](https://render.com/deploy?repo=https://github.com/Phaneendra-2006/InterviewIQ) · [Free plan limits](https://render.com/docs/free)

Use fictional data for public demos. Free PostgreSQL expires after 30 days. The demo uses local rules and browser speech by default. The root Dockerfile serves both React and the API. Local Compose uses separate containers.

Practise a job interview, hear a follow-up about your own answer, then repeat the same round to see what changed.

**React · TypeScript · Spring Boot · PostgreSQL · Python · Docker**

[Local setup](#quick-start-for-windows) · [Placement demo and GitHub guide](docs/portfolio.md) · [Architecture](docs/architecture.md) · [Test evidence](docs/acceptance.txt)

![3D interviewer](docs/host3d.png)

## What makes this version different

- **Role Lab** retrieves from 45 practice rubrics with PostgreSQL full-text search. Compare a job description with corrected resume fields and select up to six topics for a targeted round.
- **Hands-free practice** switches between spoken prompts and microphone input, asks one follow-up per answer and scores automatically.
- **Repeat and compare** preserves the original round and reruns its main questions. See score changes only when the scoring mode and answered questions match. Export private session JSON or print a PDF report.
- **Optional AI** adapts prompts from retrieved rubrics and checks that feedback quotes occur in submitted text. Local rules work without a key. Never use practice scores for hiring.

![Job description to targeted practice](docs/role-lab.png)

## Quick start for Windows
1. Install Docker Desktop if needed. Start its Linux engine and wait until it is running.
2. Extract the complete archive. Open the InterviewIQ folder and double-click **START-WINDOWS.cmd**. The first build downloads dependencies and creates .env with random local secrets. Never share that file.
3. Wait for the services to start, then open [InterviewIQ](http://localhost:8090). Choose Try demo → Start demo → Role Lab → Use example → Find practice topics.
4. Choose a topic and start a targeted round. You can type or start hands-free. Try a second attempt from the report to see the comparison.

If you prefer a terminal, run the following in the extracted folder.
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\start.ps1
```

Choose **Try demo** with fictional details or **Get started** for a personal account. Demo mode needs no AI key.
Stop with `docker compose down`. Start again with `docker compose up -d --wait`. Keep the database volume and .env together.

On macOS or Linux use `sh start.sh` with Docker Compose and OpenSSL installed. If scripts are unavailable, copy .env.example to .env, fill both secret fields with independent random values (at least 32 characters), then run `docker compose up -d --build --wait`.

## Three practice modes
- Spoken. Start voice interview begins playback immediately. Permit microphone access. When Listening appears, answer aloud. A 3.5 second pause ends your turn. After one follow-up per question, scoring runs automatically. Answers are saved as text. Review them on the report.
- Written. Type and edit each answer before confirming final scoring. No microphone required.
- Topics. Search 45 topics across technology, business, operations and other careers. Open the notes, or choose Speak or Write for a single practice round. This is a starter collection with one seed per topic.

Choose Arun or Mira on the Spoken page. Three.js renders a stylized 3D host locally. Speech events drive approximate mouth poses with estimated timing between words. Use Audio only to hide the host or Full screen for focus. WebGL is required for 3D. Browser voices vary. If playback is blocked, select Start call. If speech recognition is unavailable, switch to writing. Browser speech may process audio online. AI provider access remains optional. See [voice services](docs/calls.md).
## Optional AI
The default experience is local, rule-based coaching. To use a compatible chat completions endpoint, edit .env and set AI_API_KEY, AI_MODEL and optionally AI_URL. Defaults are shown in .env.example. Run `docker compose up -d --force-recreate api web`. Use a registered account and opt in on the setup page. The provider may charge for requests and process submitted text. Only use a trusted endpoint. Never put a key in frontend code. Provider failures display demo labels. A local mock verifies the integration contract. No live AI quality claim is made.

## Developer route without Docker
Use PostgreSQL 17, JDK 17 or compatible, Maven 3.9, Node 22 and Python 3.10+. Create a local database named interviewiq owned by a role named interviewiq. Set POSTGRES_PASSWORD and JWT_SECRET in the backend terminal. Spring does not automatically load .env outside Compose. DB_URL defaults to jdbc:postgresql://localhost:5432/interviewiq. Flyway creates tables on startup.

| Folder | Commands |
|---|---|
| backend | `mvn test` then `mvn spring-boot:run` |
| frontend in a second terminal | `npm ci`, `npm test`, `npm run dev` |
| root, test database only | `python tests/acceptance.py http://localhost:8080` |
| frontend production bundle | `npm run build` |

Open http://localhost:5173 for development. Use DOCS_ENABLED=true in the backend terminal for Swagger. Run `python tests/check.py` to validate the package. Use `python tests/role_lab.py` with a running disposable backend to check retrieval and retry behavior.

## Screenshots from the local test
![Attempt comparison](docs/comparison.png)
![Dashboard using a synthetic interview](docs/dashboard.png)

[Mobile dashboard](docs/mobile.png) · [Interview feedback](docs/report.png)

## Engineering evidence
- [Architecture, schema, API and scoring](docs/architecture.md)
- [OpenAPI export](docs/openapi.json)
- [Atlas proposal and evaluation goals](docs/atlas.md)
- [Test results and limitations](docs/results.md)
- [Deployment, monitoring and recovery](docs/runbook.md)
- [Synthetic cases](evaluation/cases.json)

This is a local portfolio release. Review the deployment gates before accepting public traffic or real applicant data.







