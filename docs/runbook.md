# Operating guide

## Local service
Start Docker Desktop with Linux containers, then run the platform start script. First launch downloads images and packages. Keep .env with the database volume. If startup fails run docker compose ps and docker compose logs --tail 80 api db web. A 502 during startup usually means the API is initializing. If 8090 is busy add APP_PORT=8091 to .env and repeat startup. After recreating only the API, restart web to refresh Nginx DNS.

## Deployment plan
Build tagged images from backend and frontend. Deploy together on a private network using the Compose service names. Put HTTPS termination in front of the local web port. Use managed PostgreSQL with certificate verification and encrypted backups. Supply DB_URL, POSTGRES_PASSWORD and JWT_SECRET through secret storage and provision the interviewiq database role. For public hosting separate migrations from runtime writes, replace the development database superuser, set retention and deletion policy, add email verification and quotas, isolate PDF parsing, and review AI data terms with candidates. Set the AI endpoint only to a trusted HTTPS service. The Compose defaults are for local use.

## Monitor and respond
Probe /actuator/health every minute. Page an operator after three consecutive failures. Forward sanitized access logs and alert when 5xx exceeds 5% of at least 50 requests in ten minutes or when question_fallback or evaluation_fallback recurs. These are suggested external monitor settings. Do not collect tokens, raw answers or PDF text. Review negative ratings with consent. Use the history and feedback flow for manual reproduction on synthetic accounts.

- AI disruption. Clear AI_API_KEY in .env, recreate api and web, then run a synthetic demo. An existing AI session can fall back during evaluation. Check its label.
- Login disruption. Check database health and clock, then sign in again. Rotating JWT_SECRET invalidates existing sessions. Changing POSTGRES_PASSWORD in .env alone does not update an existing volume.
- Backups. Run the following from the project directory. Protect the dump as personal data.

```sh
docker compose exec -T db pg_dump -U interviewiq -Fc -f /tmp/iq.dump interviewiq
docker compose cp db:/tmp/iq.dump ./iq.dump
docker compose exec -T db createdb -U interviewiq iq_restore
docker compose exec -T db pg_restore -U interviewiq --exit-on-error -d iq_restore /tmp/iq.dump
docker compose exec -T db psql -U interviewiq -d iq_restore -c "select count(*) from practice"
```

Restore into an empty isolated database, compare row counts and verify a test login before cutting over. For rollback stop incoming writes, preserve current data and redeploy the previous compatible image pair. If migrations are incompatible switch to the verified pre-release restore and reconcile new writes before reopening. Never delete the volume to troubleshoot.

## Release gates
Before a public launch run the five-minute concurrency test, an external review of authentication and uploads, a backup restoration drill, a human-reviewed AI benchmark and a guest-data cleanup job. Guest identities are ordinary accounts with generated credentials. They persist after tab closure. Do not use real details for guest practice.
