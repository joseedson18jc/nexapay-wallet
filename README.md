# NexaPay Trading Wallet

Brazil ⇄ China B2B payments demo: buyer app, 11-module operations console, risk analytics with an AI forecast, a client radar, escrow and trade-finance preview. Opens in the visitor's browser language (Portuguese, English or Chinese; Portuguese otherwise; `?lang=pt|en|zh` forces one) with a short tutorial; light theme by default.

**All companies, amounts, rates and events in the wallet are demo data. No transaction is real.** The client radar is the exception: it lists real Brazilian companies from cited public sources (see below).

## What's here

| Path | What it is |
|---|---|
| `index.html` and `*.js` | The app: the overview is in `index.html`; the other pages and the AI library are the `*.js` files next to it, loaded on first visit. Publish them together |
| `audio/` | Recorded voice-overs (xAI voice) for the Listen buttons and the tutorial, in pt / en / zh |
| `api/claude.js` | Server function that lets visitors use Claude without exposing your API key |
| `source/` | React + TypeScript source (Tailwind, shadcn/ui). `pnpm install && NEXAPAY_AI_ENDPOINT=/api/claude ./build.sh` rebuilds `out/` (copy `out/NexaPay_Wallet_BR.html` as `index.html`, plus every `out/*.js`) |

## Deploy on Vercel

1. vercel.com → **Add New… → Project** → import this GitHub repo → **Deploy** (no build settings needed).
2. To turn on the AI: **Settings → Environment Variables** → add `ANTHROPIC_API_KEY`, mark it **Sensitive**, tick all environments, **Save** → **Deployments → ⋯ → Redeploy**.
   The key lives only on Vercel's server; the page calls `/api/claude`, which forwards to Claude.

Without the key the site works normally and the AI parts say "AI is not configured on this site yet".
Every push to `main` redeploys automatically.

Optional variables: `AI_RATE_LIMIT` (requests per visitor per 10 min, default 60), `ALLOWED_ORIGIN` (an extra site allowed to call `/api/claude`).

## AI features (Claude Opus 5.5 by default; Sonnet 5.5 or Haiku 5.5 in AI settings)

| Feature | Where | What it does |
|---|---|---|
| Assistant | `/` key, or Tools → Assistant | Answers from the live numbers on screen, searches the web with sources, and can act: set goals, create alerts and tasks, update prospects, open pages. Every action shows with an Undo button. |
| Autopilot | Overview → "Claude autopilot" | Every 30 min (adjustable) while the page is open, Claude reviews the KPIs and acts on its own: changes goals within safe limits, opens and closes alerts, adds tasks, sets the forecast's stress scenario. Modes: Off / Suggest (you approve each change) / Act on its own. Every change is in the audit trail and can be undone. |
| AI forecast | Risk analysis | Claude writes the risk forecast as structured data (scenarios, events, recommended buffer). |
| Client radar | Client radar page (key 6) | See below. "Find more with Claude" searches the web for new companies that fit the ICP; "Briefing with Claude" researches one account. |

Requests use adaptive thinking, prompt caching and server-side refusal fallbacks. The function only forwards requests whose model, tools and size are on its allowlist.

**Inside claude.ai** (the published artifact) the page has no internet access of its own, so neither an API key nor `/api/claude` can be reached there. The page then uses claude.ai's built-in Claude instead: the visitor taps **Allow use of Claude** once and it runs on their own claude.ai account. The assistant, account briefs, "Find more with Claude" and "Review now" work there with the app's tools; web search and the scheduled autopilot need the GitHub Pages or Vercel site. Companies Claude suggests on claude.ai are marked "without web search: check before reaching out".

## Client radar

**ICP:** a Brazilian company that imports US$2M–100M a year from China, pays dozens of Chinese suppliers every month in USD or CNY, and has no FX desk of its own. The page lists the four must-haves, what earns extra points, and who is out (individuals, companies in court-supervised restructuring, Chinese subsidiaries that pay their parent).

The radar lists 49 real companies:
- 32 Brazilian importers, distributors and trading companies in solar, auto parts, motorcycles, electronics, appliances, tools, lighting, home goods and trading;
- 2 importers of farm inputs from China: Nortox (crop chemical ingredients) and AgriConnection (ammonium sulfate);
- 9 exporters paid by Chinese buyers, in ores and stone (LHG Mining, Sigma Lithium, Verzu) and in food and perishables (Frisa, Bon-Mart, Frigol, C.Vale, Lar, Agrícola Famosa);
- 6 platforms and marketplaces that pay sellers in China for sales in Brazil: AliExpress, Shein, Temu, Shopee, Mercado Livre (cross-border) and TikTok Shop.

Exporters are the same corridor in the other direction: their volume is what they receive from China, marked "Exports to China" on the page and `export` in the CSV's `flow` column. Exporters usually sell their dollars to a bank in advance (export advances), so the take we can charge them may be lower than on import payments. The largest iron ore exporters (Vale, Anglo American, CSN Mineração) are in the "out" list: they trade FX with banks at very low spreads.

They are split into three tiers: core ICP, strategic accounts and channel partners (the platforms are channel partners). Each one has:
- a fit score from six weighted factors (the weights can be changed on the page);
- dated public signals with links;
- an estimated yearly payment volume to China, with its basis and a confidence level;
- the revenue it could bring NexaPay.

Revenue per account = estimated volume × share of that volume we aim for × our take per payment × USD/BRL rate.
- The take is 0.90% by default (fee plus FX spread). A link next to it sets the console's BRL→CNY spread instead.
- The share is 60% by default; strategic accounts count 40% of it and channel partners 60%.
- "Volume of each account" picks the low end, the middle or the top of each estimated range. The default is the top.
- The headline counts the 43 named importers and exporters. The strip under it adds the platforms and a long-tail estimate, and shows the total.
- Long tail = Brazil's imports from China (US$70.9 billion in 2025, MDIC) × the share bought by mid-sized firms not on the radar (15% by default) × the share of that we capture (3% by default) × our take × USD/BRL.
- All of these can be changed on the page, and the totals, the radar and the "where the money is" map update at once.
- The pipeline weights each account by the odds of its sales stage.

There is no public figure for what each platform pays sellers in China: their volumes are order-of-magnitude guesses with low confidence, and at the top of the range they are more than half of the total. Confirm them with each company before using the number.

The volumes are planning estimates from public figures, not company data: confirm them on the first call. None of these companies is a client and nothing was confirmed with them: check before contacting anyone, and use business channels only. The list is visible to anyone who can open the site. Companies Claude finds are marked "found by Claude". The CSV export includes volume, confidence, basis and revenue.

## Notes
- The tutorial opens on every new visit; visitors can skip it.
- Every Listen button and tutorial step has its own recording in `audio/<key>.<lang>.mp3` (pt, en, zh), with the exact text of the on-screen explanation. If a file is ever missing, that button falls back to the device's voice.
- The GitHub Pages copy has no server function, so its AI parts work only with a visitor's own key (AI settings).
