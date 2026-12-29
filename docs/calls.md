## Voice edition
Start voice interview begins automatic speech, listening, follow-ups and scoring. Allow microphone access and use headphones. Camera preview stays local. Turn-taking requires a supported browser. Use Written for manual review. The camera and browser recognition are optional. The default host uses a local Three.js mesh synchronized approximately to speech.

## Two separate services
- **Interview intelligence** uses the existing server AI configuration and the per-session opt-in. The submitted transcript, role and current question are sent for a model-generated probe. In demo mode, or after an invalid response, a local rule picks an evidence, ownership or trade-off question using the answer. No paid service is required for that flow.
- **Video rendering** is optional and independent. The local interviewer is animated. Browser synthesis reads the text. The optional Azure integration uses a different stock human avatar with streamed audio and video, not the portrait. It sends interviewer prompts to Azure. Those prompts can contain parts of the answer. Check provider terms and usage costs first.

## Enable the optional talking video
Use a private installation with a trusted account. Start the app and register that account first. Use a separate Azure Speech resource supporting real-time avatars, with a spending limit or budget alert. See [Microsoft's avatar guide](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/text-to-speech-avatar/real-time-synthesis-avatar). To find the registered account UUID on a local Compose deployment, run the following, replacing the address with yours.

```sh
docker compose exec db psql -U interviewiq -d interviewiq -c "select id from account where email='you@example.org'"
```

Set AVATAR_ACCOUNT_ID to that UUID, AVATAR_REGION to your resource region code and AVATAR_KEY to its Speech resource key in .env. Keep .env private. Rebuild with `docker compose up -d --build --force-recreate api web`. Sign in as that user and check **Live Azure video** before starting a call. The browser needs WebRTC and network access to the Azure relay. If the checkbox is missing, check the configured UUID, region and key. If video fails, the portrait and local playback remain available.

The resource key stays server-side. The enabled browser gets short-lived Speech access and relay credentials. Treat that browser as trusted. Do not use this prototype token endpoint for an unrestricted public deployment. Add service quotas, abuse monitoring, token renewal and a provider-specific retention review first. Clear the three AVATAR variables and recreate the services to disable streaming.

## Integration points
- GET /api/avatar returns the availability flag for the authenticated user.
- POST /api/avatar provides a short-lived ticket only for the configured account.
- POST /api/sessions/{id}/{index}/follow-up accepts JSON with an answer string. Ownership and open session are required.
- The usual PUT answer route stores the exchange. Local scoring strips the follow-up line before counting words and cues.
- Run frontend/face-check.mjs with Node, APP_URL and BROWSER_PATH against a disposable database. It uses simulated browser devices and creates a test guest. It does not use a paid video stream.


