# LD Realtime Debate Coach

LD Realtime Debate Coach is a Next.js 15 App Router prototype for practicing a full Lincoln-Douglas round against one AI debater over the OpenAI Realtime API.

## Features

- Full seven-stage LD round timeline.
- Human chooses Affirmative or Negative; the AI automatically takes the other side.
- Prep bank support with 3- or 4-minute settings per side.
- Secure server route for ephemeral Realtime session credentials.
- Browser WebRTC connection with microphone capture and model audio playback.
- Transcript grouped by stage with Markdown export.
- Flow notes that track framework, contentions, responses, turns, drops, and voters.

## Install

```bash
npm install
```

## Environment Variables

Copy `.env.example` to `.env.local` and set:

```bash
OPENAI_API_KEY=your_openai_api_key
OPENAI_REALTIME_MODEL=gpt-realtime
OPENAI_REALTIME_BASE_URL=https://api.openai.com/v1
```

- `OPENAI_API_KEY` is used only on the Next.js server.
- `OPENAI_REALTIME_MODEL` defaults to `gpt-realtime`.
- `OPENAI_REALTIME_BASE_URL` defaults to `https://api.openai.com/v1`.
- For providers that require a different GA host/path (for example `/openai/v1`), set `OPENAI_REALTIME_BASE_URL` accordingly.
- If `gpt-realtime` is unavailable in your account, change `OPENAI_REALTIME_MODEL` to another Realtime-compatible model.

## Run The App

```bash
npm run dev
```

Open `http://localhost:3000` in a Chromium-based browser or Safari with microphone access enabled.

## Microphone Requirements

- The browser must allow microphone access for WebRTC input audio.
- If microphone permission is denied, the Realtime connection will fail until permission is granted.
- Audio is streamed live to the Realtime API; raw audio is not stored by default.

## Data Handling

- Raw audio recording is disabled by default.
- Transcript turns and flow notes are stored in client-side app state for the active session.
- The browser receives only an ephemeral Realtime client secret from `app/api/realtime/session/route.ts`.
- `OPENAI_API_KEY` is never exposed to the browser.

## Project Structure

- `src/app/page.tsx`: main debate dashboard page.
- `src/app/api/realtime/session/route.ts`: secure ephemeral Realtime session route.
- `src/hooks/useRealtimeDebate.ts`: browser WebRTC + Realtime data channel hook.
- `src/lib/*`: typed debate model, LD stage helpers, state store, instructions builder, transcript export.
- `src/components/*`: dashboard, timers, timeline, transcript, CX, and flow notes UI.

## Notes

- This project is intended as a complete local prototype.
- The app records transcript and flow notes so the AI can respond to prior arguments across the round.
- For production deployment, verify your chosen Realtime model, voice settings, and account limits before shipping.
