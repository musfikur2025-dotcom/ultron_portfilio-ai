# Ultron AI

Voice-driven portfolio. Node/Express backend keeps API keys private; the browser handles mic input, audio visualization and command execution.

## Run
1. `npm install`
2. `cp .env.example .env` and add your Gemini and ElevenLabs keys plus an ElevenLabs voice ID
3. `npm start` then open http://localhost:3000

## How it works
- Browser speech recognition -> `POST /api/chat` (Gemini returns `{speech, action}` as JSON)
- `POST /api/tts` streams ElevenLabs MP3; Web Audio AnalyserNode drives the orb visualizer
- Actions: open_section, set_theme, set_timer, get_time, open_link (whitelisted in the client)

## Customize
Edit LINKS and the About/Projects content in `public/index.html`, and the persona and allowed actions in `SYSTEM` in `server.js`. To add a command, add it to `SYSTEM` and to `actions` in the page.

Voice input uses the Web Speech API (Chrome, Edge, Safari) and needs HTTPS or localhost.
