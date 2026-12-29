# InterviewIQ architecture

One API handles identity, ownership, interview state and scoring. Python drives tests separately so the deployed app needs only three containers.

```mermaid
flowchart LR
 Browser[React + TypeScript] --> N[Nginx]
 N -->|/api| A[Spring Security and MVC]
 A --> R[PDFBox and field extraction]
 A --> I[Interview service]
 I --> Q[Keyword retrieval from authored prompts]
 Q --> G[Optional chat completions service]
 I --> E[Evaluation and evidence validation]
 E --> G
 E --> B[Local rule baseline]
 R --> J[JPA]
 I --> J
 A --> J
 J --> D[(PostgreSQL)]
 T[Python acceptance tests] --> A
```

## Storage
```mermaid
erDiagram
 ACCOUNT ||--o| PROFILE : owns
 ACCOUNT ||--o{ PRACTICE : conducts
 PRACTICE ||--o| RATING : receives
 ACCOUNT {
 uuid id PK
 varchar email UK
 varchar hash
 bigint epoch
 }
 PROFILE {
 uuid id PK,FK
 bytea pdf
 text source
 text fields
 }
 PRACTICE {
 uuid id PK
 uuid owner FK
 text items
 bigint revision
 integer score
 timestamptz created
 timestamptz finished
 }
 RATING {
 uuid session_id FK,UK
 boolean helpful
 }
```

Flyway creates the schema. Read backend/src/main/resources/db/migration/V1__schema.sql for every column. A practice row stores a JSON array of up to six prompt, answer and review objects. One version field detects competing edits. This trades SQL reporting flexibility for simple, atomic finalization. The React app derives charts from the authenticated home response. It paginates locally. Move history paging and aggregation into PostgreSQL for large accounts.

## Interface
See [OpenAPI](openapi.json) exported from the running test server. Override the server URL for your environment. Public POST /api/register and /api/login return a token and display name. Other application endpoints require Authorization with a Bearer JWT. Use an isolated API with DOCS_ENABLED=true for /swagger-ui/index.html. The Compose web proxy excludes Swagger.

| Operation | Request |
|---|---|
| Summary and saved sessions | GET /api/home |
| Upload, read, correct or erase | POST multipart field file, GET, PUT fields JSON or DELETE /api/resume |
| Generate | POST /api/sessions with role, level, category, difficulty, count, description, resume, ai |
| Resume or remove | GET or DELETE /api/sessions/{id} |
| Save | PUT /api/sessions/{id}/{zeroBasedIndex} with answer |
| Lock and review | POST /api/sessions/{id}/finish |
| Rate | PUT /api/sessions/{id}/rating?helpful=true |
| Revoke all account tokens | POST /api/logout |

Invalid credentials return 401. Missing or non-owned sessions return 404. Closed session edits return 409. Upload size, type and extraction errors use 413, 415 and 422.

## Boundaries
- BCrypt protects passwords. The client stores the four-hour JWT in tab session storage and attaches it explicitly. No cross-origin API access or cookie login is configured. XSS could expose the token. The Nginx policy restricts scripts to the same origin.
- Files stay in PostgreSQL, never under the web root. Extraction uses a 5 MiB request file limit, 10 pages and 40,000 extracted characters. The parser runs in the API process. Use a sandboxed worker with hard resource limits for public uploads. OCR is outside this release.
- The AI option sends job context and optional saved fields, then question and answer data, to the server-configured endpoint. No original PDF is sent. Text is untrusted. The model gets no tools. Reviewers should check claims against the displayed source and actual answer.
- Retrieval ranks a small in-code question bank by substring overlap, with random tie breaks. Behavioral and HR stems rotate. The optional model adapts these prompts. There is no vector index. Each call has a 35 second timeout and output budget. Provider failure switches to labelled rules. Check evidence quotes before accepting AI scores. This does not prove factual correctness.
- Blank answers have no grade. Demo relevance counts matching cue words. Communication uses length, clarity uses reasoning and outcome markers. Technical accuracy stays null. Each answer averages available dimensions, and the session averages scored answers. Repeating keywords can inflate results. Keep demo and AI comparisons separate.

## Portfolio extension
Flyway V2 adds a self-reference from practice.previous_id to practice.id. The foreign key uses ON DELETE SET NULL. Retrying a completed owned session copies the exact main prompts into an independent row with blank answers. The previous score and answers remain unchanged. The report reads both attempts and suppresses differences for incompatible scoring modes or skipped items.

Role Lab uses a separate retrieval path from the general setup form. PostgreSQL stores 20 authored technical rubrics and a generated tsvector indexed with GIN. A parameterized query retrieves candidate rubrics from job text and ranks candidates with ts_rank. Java validates exact aliases at Unicode word boundaries and resolves overlaps in favor of longer phrases. Corrected profile fields are checked separately. Coverage counts supported job topics also mentioned in the saved fields. The denominator excludes unsupported requirements. It is possible to miss synonyms or match a negated requirement.

POST /api/role-fit takes role and description and returns topic matches, coverage, example questions and guidance. POST /api/drills retrieves up to six selected topics by key. In AI mode the server passes the stored rubric passages and seed prompts into generation and checks the returned skill names. Demo mode uses the original questions. POST /api/sessions/{id}/retry starts a linked attempt. Existing AI retries reuse the original AI scoring setting and may send new answers to the configured provider. The new JSON and print exports are private user data.
