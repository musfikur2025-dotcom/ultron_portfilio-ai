# Ultron AI (Vercel)

Static site in `public/`, serverless functions in `api/` (`/api/chat` -> Gemini, `/api/tts` -> ElevenLabs).

## Local
`npm i -g vercel` then `vercel dev` (reads env vars from Vercel or a local `.env`; see `.env.example`).

## Deploy
1. `vercel login`
2. `vercel env add GEMINI_API_KEY` (also ELEVENLABS_API_KEY, ELEVENLABS_VOICE_ID; optional GEMINI_MODEL, ELEVENLABS_MODEL)
3. `vercel deploy --prod`

Note: the old per-IP rate limit was removed. Add Vercel Firewall rate limiting for /api/* to protect your API credits.
