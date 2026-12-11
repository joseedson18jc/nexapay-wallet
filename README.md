# NexaPay Trading Wallet

Brazil ⇄ China B2B payments demo: buyer app, 11-module operations console, risk analytics with an AI forecast, escrow and trade-finance preview. Opens in the visitor's browser language (Portuguese, English or Chinese; Portuguese otherwise; `?lang=pt|en|zh` forces one) with a short tutorial; light theme by default; Portuguese, English and Chinese.

**All companies, amounts, rates and events are demo data. No transaction is real.**

## What's here

| Path | What it is |
|---|---|
| `index.html` | The whole app, built into one file |
| `audio/` | Recorded voice-overs (xAI voice) for the Listen buttons and the tutorial, in pt / en / zh |
| `api/claude.js` | Server function that lets visitors ask Claude without exposing your API key |
| `source/` | React + TypeScript source (Tailwind, shadcn/ui). `npm install && ./build.sh` rebuilds `out/` |

## Deploy on Vercel

1. vercel.com → **Add New… → Project** → import this GitHub repo → **Deploy** (no build settings needed).
2. To turn on the AI assistant and Claude's forecast: **Settings → Environment Variables** → add `ANTHROPIC_API_KEY` (your new key) → **Redeploy**.
   The key lives only on Vercel's server; the page calls `/api/claude`.

Every push to `main` redeploys automatically.

## Notes
- The tutorial opens on every new visit; visitors can skip it.
- Every Listen button and tutorial step has its own recording in `audio/<key>.<lang>.mp3` (pt, en, zh), with the exact text of the on-screen explanation. If a file is ever missing, that button falls back to the device's voice.
