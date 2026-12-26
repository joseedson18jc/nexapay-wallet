# NexaPay Intel System

Brazil ⇄ China B2B payments demo: an FX Intel report for the CEO, a USDT Wallet built on the new Pix → USDT flow, buyer app, 11-module operations console, risk analytics with an AI forecast, a client radar, escrow and trade-finance preview, and a GTM Strategy page for growing in Brazil with Banco BS2, NexaPay's strategic investor and infrastructure partner. Opens in the visitor's browser language (Portuguese, English or Chinese; Portuguese otherwise; `?lang=pt|en|zh` forces one) with a short tutorial; light theme by default.

**All companies, amounts, rates and events in the wallet are demo data. No transaction is real.** The client radar, the GTM Strategy page and the Events page are the exception: they use real companies, real events and public facts, each with its source (see below).

## What's here

| Path | What it is |
|---|---|
| `index.html` and `*.js` | The app: the overview is in `index.html`; the other pages and the AI library are the `*.js` files next to it, loaded on first visit. Publish them together |
| `jose-90-days.html` | José's first 90 days tracker (route, goals, director targets), shown by the "José's first 90 days" page (`#90-days`), whose "Built on" buttons open the GTM plan, FX Intel, USDT Wallet, Prospect radar and Risk analytics. Its goals follow those pages: the joint plan with BS2, the FX provider shortlist, the BCB 521 and 561 check, 10 pilot importers from the radar and the 90-day KPIs (updated 19 Dec 2026). On GitHub Pages progress is kept in the visitor's browser. The claude.ai copy of the app carries this file too (since 20 Dec 2026), so publish it there again when it changes; there it uses claude.ai's shared storage for director targets when the frame has it, otherwise the visitor's browser. The live board on claude.ai (the page's "Live board" button, claude.ai/artifact/CM5sz7QvmaZ2Hp5ZtUxEgK, private until José shares it) is its own copy with shared director targets, so bring it in line as well |
| `nexmagazine/locked.json` | NexMagazine News, NexaPay's company magazine, locked for the team because its photos and stories are of real people. The magazine with its photos inside is encrypted (AES-256-GCM, gzipped); each login (name and password) unlocks it in the reader's browser on the "NexMagazine News" page (`#nexmagazine`), and a wrong name or password opens nothing (on the closed GitHub Pages site it opens straight after the site login). No open pages or photos are published. Make the file with `node source/scripts/lock_magazine.mjs` (usage in its header) from the open magazine, which is in the live edition and in git history before 20 Dec 2026; the script writes the passwords to a logins file that stays out of the repo. The claude.ai copy of the app reads the same lock from its database (`nexmag/meta`, `nexmag/c0`…), written from the script's `--db` output. The live edition, with editing and reactions, is the private page claude.ai/artifact/Xg6aZRUy6WySzKZi5eUzGt (the page's "Live edition" button) |
| `audio/` | Recorded voice-overs (xAI Text to Speech, voice "lumen"; three Risk texts and the Central Bank rules in ElevenLabs voices) for the Listen buttons and the tutorial, in pt / en / zh; subtitles come from the same texts |
| `events/` | One photo per event for the Events page (WebP, from Wikimedia Commons under free licences; authors and licences are in `source/src/lib/events.ts` and at the foot of the page) |
| `api/claude.js` | Server function that lets visitors use Claude without exposing your API key |
| `source/` | React + TypeScript source (Tailwind, shadcn/ui). `pnpm install && NEXAPAY_AI_ENDPOINT=/api/claude ./build.sh` rebuilds `out/` (copy `out/NexaPay_Wallet_BR.html` as `index.html`, plus every `out/*.js`) |

## Closed platform on GitHub Pages (login for everything)

Since 20 Dec 2026 the GitHub Pages site (branch `gh-pages`) is closed: it shows only a login screen (pt / en / zh), and the whole app, the 90-day tracker, NexMagazine with its photos, the recordings and the video are encrypted. Nothing readable is published there besides the login page, `robots.txt` (no indexing) and `access/keyring.json`, which holds one locked entry per person and the encrypted people list.

- **How it works.** Each person has a login name and a password. The password unlocks, in their browser, the site key that opens the files (RSA-OAEP 3072 + AES-256-GCM; the password is stretched with PBKDF2-SHA256, 600,000 rounds). Files are opened only as they are needed. "Manter conectado" keeps the session for 30 days on that device; otherwise it ends when the browser closes, or after 12 hours. The header shows who is signed in, with **Sair** (sign out).
- **Access manager.** Admins see **Gerenciar acessos** in that menu. There they give someone access (name, e-mail, login name, language of the e-mail, admin or not), make a new password, or remove access. Each change is saved to `access/keyring.json` on `gh-pages` through GitHub and works for everyone in 1 to 2 minutes. A removed person, or one with a new password, is signed out on their next visit.
- **Welcome e-mail.** After each new access or new password the manager shows a ready e-mail (address, login name, password, how to sign in) in pt, en or zh, to open in Gmail, Outlook or the mail app, or to copy. The password is shown only then and is not stored anywhere. Safer: send the e-mail without the password and the password through another channel.
- **One-time GitHub connection.** To save changes, an admin creates a fine-grained token at github.com → Settings → Developer settings → Fine-grained tokens, for this repository only, with **Contents: Read and write**, and pastes it into the manager (the link there opens the form already filled in). The token is kept in that browser, encrypted with the admin key, and is never needed by anyone else.
- **Limits.** Removing someone stops their access to new visits, not copies they already downloaded. Changing the site key itself means new passwords for everyone (`lock_site.mjs --init … --new-keys`).
- **Rebuild.** From `source/`, after building `out/`: `node scripts/lock_site.mjs --app <build dir> --repo .. --mag <open magazine dir> --site <out dir> --prev <current gh-pages checkout>` (usage in its header). `--prev` keeps the live keyring and reuses files that did not change, and no password or secret key is needed to rebuild. Publish the result as the whole content of `gh-pages`.

The rest of this repository (the files on `main`, the source and the git history) is not encrypted, and the claude.ai copy of the app is controlled by its own sharing setting on claude.ai.

## Hosted on Cloudflare (Workers)

Address: **https://nexapay-wallet.trustio.workers.dev**. The locked site on `gh-pages` is also served by a Cloudflare Worker named `nexapay-wallet`, which Cloudflare rebuilds from every push to `gh-pages` (Workers Builds), so access-manager changes reach it in a minute or two as well.

- **Files.** `scripts/lock_site.mjs` writes the Cloudflare files into the site from `source/cloudflare/`: `wrangler.jsonc`, `.assetsignore`, `_headers` and `_cf/worker.js`, plus `_cf/guard.js` copied from `api/guard.js`. GitHub Pages ignores them, and Cloudflare does not publish them.
- **Worker.** Only the login page (`/`), `/api/claude` and `/api/audit` run the Worker; every other file is a static asset, free and unmetered. `/api/claude` is the Vercel proxy ported to Workers, with the same request checks and rate limit.
- **Shared AI key (optional).** Cloudflare → Workers & Pages → `nexapay-wallet` → Settings → Variables and Secrets → add the secret `ANTHROPIC_API_KEY`. The login page then names `/api/claude`, so people need no key of their own. The proxy cannot see who is signed in, so anyone who finds the address could use it within the rate limit (`AI_RATE_LIMIT`, default 60 per address per 10 minutes): set a spend limit for that key in the Anthropic Console. Without the secret nothing changes: each person adds their own key in AI settings.
- **Private repository.** Cloudflare builds from private repositories, so this repository can be made private once the Cloudflare address works. GitHub Pages on a free account then stops serving it.

## Audit trail (who signed in, who is online, what they did)

Admins open it from their name at the top right → "Trilha de auditoria": each person's state (online, open in the background, offline), last time seen, every time they came in (typing the password, or returning while still signed in) with its time, device and place, wrong-password attempts, and a searchable list of what they did, with a CSV download.

- **Recorded:** sign-ins and sign-outs, pages, clicks, text entered in fields, downloads, copies, prints, files picked, external links, console actions, simulated payments and questions to the AI. The login screen says so in the three languages.
- **Never recorded:** passwords, API keys and tokens. Password fields are sent as `•••`, and anything that looks like a key is masked in every text (`source/src/lib/audit.ts`). Text typed in or copied from an area marked `data-secret` is `•••` too. A password typed into an ordinary field is masked only if it has the format this site generates.
- **How a person is known.** At sign-in the browser sends the key made from the password (never the password) to `/api/audit/login`. The Worker opens that login's entry in `access/keyring.json` with it, which proves who it is and whether they are an admin, then discards it and returns a session token. If the password changes or the login is removed, the session ends within about a minute.
- **No record, no entry.** If the audit server can't be reached, the login screen asks to try again. A copy of the site without the database (Vercel, a local file server) opens as before, without a trail; `*.github.io` sends people to www.nxpaylatam.app. Sessions kept from before the trail sign in once more.
- **Limits.** Actions are reported by the person's own browser, so someone technical could stop them being reported; sign-ins can't be faked for another person. A wrong-password attempt shows that someone tried that login, not who: anyone who knows the name can cause one (10 kept per login every 10 minutes). Coming back within 5 minutes counts as the same visit. "Online" means heard from in the last 75 seconds. Nothing is deleted automatically.
- **Where it lives.** Cloudflare D1 database `nexapay-audit`, binding `AUDIT` (`source/cloudflare/wrangler.jsonc`), tables in `source/cloudflare/schema.sql`, server in `source/cloudflare/audit.js`, screen in `source/src/components/app/Audit.tsx`. To try it locally: lock a test site with `--init`, run `npx wrangler d1 execute nexapay-audit --local --file source/cloudflare/schema.sql -c <site>/wrangler.jsonc`, then `npx wrangler dev -c <site>/wrangler.jsonc`.

## Cloudflare Access in front of the site (planned, Dec 2026)

The Cloudflare address can get a second lock in front of the encrypted login: Cloudflare Access (Zero Trust, free for up to 50 people). Visitors type their e-mail and receive a one-time code, so there is no password to forget or reset; the access list is managed in Cloudflare. The encrypted login above stays as a second layer.

1. Make this repository private first (GitHub → Settings → General → Danger Zone → Change visibility). Cloudflare keeps building from it; the GitHub Pages copy stops being served on a free account.
2. Cloudflare dashboard → Zero Trust: create the team (free plan) the first time.
3. Workers & Pages → `nexapay-wallet` → Settings → Domains & Routes → `workers.dev` → turn on Cloudflare Access. Do the same for Preview URLs.
4. Zero Trust → Access → Applications → the new `nexapay-wallet` app → policy: Allow, rule "Emails" with the addresses of the people who may enter (or "Emails ending in" for a company domain). Login method: One-time PIN.
5. Test in a private window: the address should ask for an e-mail before the login screen.

## Verified leads (Phase 4) and partners (Phase 5)

The client radar page ends with "135 leads verificados (Fase 4)": the companies from NexaPay Commander's Phase 4 research (rounds 1 to 3 of 20 Dec 2026, 100 leads; round 4 of 21 Dec 2026, 35 leads in housewares, toys, tools, PPE, packaging, auto parts, textiles, fashion and beauty), each with logo, a picture from the company's own site when it has one, segment, location, CNPJ when found (and the registry check where one was done), public proof of trade with China with links, public decision makers, fit (a hypothesis), score or priority with the data's confidence, the suggested outreach wave, channel and hook, and the draft opening messages. Data: `source/src/lib/leads100.ts`; page: `source/src/components/app/Leads100.tsx`, loaded on its own when the radar opens. Sixteen of the leads are also radar accounts and open them; the radar's 74 accounts are unchanged. Logos and pictures load from each company's site (trademarks of their owners, for identification only); where none loads, the card shows initials or a brand panel. Nobody was contacted.

Below it, "47 parceiros e canais verificados (Fase 5)" lists the partner research: 26 organizations of Phase 5 (20 Dec 2026) and 21 of its second round (21 Dec 2026), filtered by type (tradings, freight forwarders, customs brokers, import consultancies, trade software, marketplaces and hubs, chambers and associations, events, FX and payments), round and priority. Each card opens what the organization is, its evidence with links, the partnership model, public leadership and a first-approach idea; competitors (Logcomex, Remessa Online, EBANX, XTransfer, Pagsmile, Liquido, JoomPro) are marked as such. Data: `source/src/lib/partners.ts`; page: `source/src/components/app/Partners.tsx`, loaded on its own. Nobody was contacted.

## Events

The **Events** page (`#events`, in the sidebar under GTM Strategy) lists 33 fairs, conferences and dinners of 2027 worth NexaPay's time, researched on 22 Dec 2026 from public sources. Four levels: must go, pick 3 to 5, small with good access, dinners and receptions. Each card has a photo, a summary, the date with how sure we are of it, the cost of going, and what we go for (sales, partnerships, networking, profit); cards of trade fairs also link the radar accounts of the same sectors. The nine must-go cards also say who goes and the next step. On top, a short list of what cannot wait (`TODO`; each item disappears after its last useful day). Filters by goal, a view by date, and a note when two events fall on the same days: a warning, or a hint when they go together (`pair`).

- The data is `source/src/lib/events.ts`: change texts in Portuguese, English and Simplified Chinese together, and set `conf` to `site` only when the 2027 date is on the organizer's own site. `CHECKED` is the date of the last check.
- To add an event, add its entry, its photo `events/<id>.webp` (720 × 405) and its credit in `PHOTOS`; `tests/events.test.ts` checks the three. The photos show the venue, the city or the subject, not the 2027 edition.
- `lock_site.mjs` encrypts `events/` with the recordings and the video.
- **Events plan** (signed in only): a panel at the top of the page with the events we would attend, who goes and the cost, and a notice while it waits for authorisation. Where it opens, the cards are split into "in the plan" and "reference" instead of the four levels; an item's `id` ties it to its card. All of its content is internal and not readable in this repository: it is in `source/private/event-plan.json.<site key id>.bin`, locked like the sales funnel. To change it, or to mark it authorised (`approved: true`), write the whole file again (fields in `EventPlan`, `source/src/lib/eventplan.ts`) outside the repository, run `scripts/lock_private.mjs` and rebuild.

## 2027 year calendar

The **2027 year calendar** page (`#calendar-2027`, under Events) shows the twelve months with the national, São Paulo state and São Paulo city holidays and the days José does not work. The rule adds the Monday before a Tuesday holiday and the Friday after a Thursday one; Carnival counts as days off; optional days are only marked. Data and rule: `source/src/lib/calendar2027.ts` (São Paulo city decree 65.814/26). The federal ordinance for 2027 was not out on 22 Dec 2026: when it is, check the optional days.

## FX Intel and USDT Wallet

The sidebar has four groups (Operation, Market, NexaPay, Tools); on a phone, a bar at the bottom opens Overview, Console, Risk and the full menu. Two pages have their own sub-menu (in the sidebar and as pills at the top of the page; every sub-page has a link such as `#fx-intel-providers` or `#usdt-funds`).

- **FX Intel**: the report for CEO Ms. Wei Duan on finding a reliable FX API provider with all major LatAm currencies (researched 17 Dec 2026). Sub-menus: summary and ranking (adjustable weights), charts, country risk, providers and people (profiles of each decision maker), compare criteria, flow and partners, 2026 Central Bank rules, questions to send, backup benches, live intel (Claude with web search), Wei's feedback (typed or dictated in Chinese, English or Portuguese, kept in the browser, sent by email or copy), codes and symbols, sources and method. José Edson's internal connections and his licence-risk call on Banco Genial are marked as such. Data: `source/src/lib/fxdata.ts`.
- **USDT Wallet**: the new model (BRL account at GOWD → BRL to USDT → one USDT balance per merchant at NexaPay Fintech LLC → payout through OwlTing or the China rail) with overview, the 8-step merchant simulator, the nine console modules and phases 2 and 3. Operating data is demo data in the browser; switch operator at the top to test roles and the two-person rule. Model: `source/src/lib/usdt.ts`.

**Update using AI.** Every data section has an *Update using AI* button (the provider and model set in AI settings). The AI searches the web for what changed, then proposes edits as JSON patches. Each patch is checked before anyone sees it (the path exists, the type and shape match, ids are untouched, values are in range, there is an http(s) source) and only the ones you tick are applied. Applied updates stay in that browser, show who made them and when, can be reset, and can be copied as JSON to publish for everyone (paste into `fxdata.ts` / `usdt.ts`). Rates applied to the USDT Wallet move every quote on the page. In Portuguese and Chinese, *Translate using AI* translates a section's English prose and caches it. *Update every section* runs them one after another. No API key is stored in the code: on GitHub Pages each visitor adds their own key in AI settings; on Vercel the page uses `/api/claude`.

## Working with the dashboards

- The header contains the appearance control and a menu of the current page's visible sections. Browser Back and Forward move between pages and console modules.
- Overview uses the scenario's rolling 24-hour window. Total payment requests, USD source principal and CNY payouts answer different questions. USD funding can be converted to CNY, so never add these amounts. The currency donut counts eligible CNY and USD payouts, excluding failures, cancellations and refunds. Background totals also include activity outside the itemized demo records.
- Activity offers bars, lines, a table and CSV for the same series. The scenario supplies seven USD observations. Counts, alerts and straight-through processing use up to 30 days of demo history. Yesterday’s payment count comes from the same baseline as the KPI. Use the priority chips to narrow the queue.
- The five money-route nodes lead to the related wallet, Pix, FX, liquidity and supplier screens. Escrow supports stage filtering. The radar and payment monitor clear stale details when their filters change.
- The market risk model uses real volatility: `source/src/lib/fxref.ts` holds the 30-trading-day daily volatility of USD/CNY and USD/BRL from the Federal Reserve's H.10 rates, with its date and source, shown in the panel. Refresh it with `node source/scripts/fx_ref.mjs` (downloads from FRED, or takes two FRED CSV files), then run the tests, update the three narrations named in the script, and rebuild. The panel's exchange rates themselves are demo values. VaR in the formula and in the Monte Carlo share the same volatility, confidence and horizon, and both measure the loss from today's value. The simulation's value is the official one everywhere (`officialVaR()` in `source/src/lib/forecast.ts`); the formula's appears only inside the open formula, as a cross-check.
- Risk analytics compares stress settings with neutral assumptions using the same seed. The volume shock scales payment counts and CNY outflows. The daily inspector shows the simulated median and central interval. The trend compares the first seven projected daily medians with the trailing week. The selected horizon controls the end point. The separate FX holding period controls locked-book losses.
- The rolling check fits ETS to earlier observations only, then compares the last seven one-day errors against using the previous week's corresponding day. MAE is measured in payments or percentage points. The fitted MAPE is descriptive. Neither test establishes real-world accuracy from a synthetic month. Live mode resamples simulations, it does not fetch market data.
- The GTM calculator shows annual results at 80%, 100% and 120% of the chosen monthly volume. Other inputs stay fixed. Its radar volume excludes lost opportunities and platforms.

Regression tests live in `source/tests/`. From `source/` with dependencies installed, run `npx tsx --test tests/*.test.ts`.

## Deploy on Vercel

1. vercel.com → **Add New… → Project** → import this GitHub repo → **Deploy** (no build settings needed).
2. To turn on the AI: **Settings → Environment Variables** → add `ANTHROPIC_API_KEY`, mark it **Sensitive**, tick all environments, **Save** → **Deployments → ⋯ → Redeploy**.
   The key lives only on Vercel's server; the page calls `/api/claude`, which forwards to Claude.

Without the key the site works normally and the AI parts say "AI is not configured on this site yet".
Every push to `main` redeploys automatically.

Optional variables: `AI_RATE_LIMIT` (requests per visitor per 10 min, default 60), `ALLOWED_ORIGIN` (an extra site allowed to call `/api/claude`).

## AI features (Claude Opus 5.5 by default; any Anthropic or OpenAI-compatible key in AI settings)

**Which key.** AI settings takes an Anthropic key or a key from any OpenAI-compatible provider (OpenAI, OpenRouter, Google Gemini, xAI, Groq, DeepSeek, or any address you type). The key, the address and the model stay in that browser, the key goes only to the provider it was saved for, and changing provider without pasting a new key drops the old one. `source/src/lib/openai.ts` translates between the two formats, so every feature below runs with either. Calls go straight from the browser: a provider that refuses calls from web pages needs OpenRouter or a proxy in between. The site's shared key (`ANTHROPIC_API_KEY`) is still Anthropic only.

**Web search** needs a provider that runs it: Anthropic, OpenAI, OpenRouter or xAI. With any other, the page says so, and proposed updates start unticked. With a non-Anthropic key, texts that name Claude say "AI".

| Feature | Where | What it does |
|---|---|---|
| Assistant | `/` key, or Tools → Assistant | Answers from the live numbers on screen, searches the web with sources, and can act: set goals, create alerts and tasks, update prospects, open pages. Every action shows with an Undo button. |
| Autopilot | Overview → "Claude autopilot" | Every 30 min (adjustable) while the page is open, Claude reviews the KPIs and acts on its own: changes goals within safe limits, opens and closes alerts, adds tasks, sets the forecast's stress scenario. Modes: Off / Suggest (you approve each change) / Act on its own. Every change is in the audit trail and can be undone. |
| AI forecast | Risk analysis | Claude writes the risk forecast as structured data (scenarios, events, recommended buffer). |
| Client radar | Client radar page (key 6) | See below. "Find more with Claude" searches the web for new companies that fit the ICP; "Briefing with Claude" researches one account. |

Requests use adaptive thinking, prompt caching and server-side refusal fallbacks. The function only forwards requests whose model, tools and size are on its allowlist.

**Inside claude.ai** (the published artifact) the page has no internet access of its own, so neither an API key nor `/api/claude` can be reached there. The page then uses claude.ai's built-in Claude instead: the visitor taps **Allow use of Claude** once and it runs on their own claude.ai account. The assistant, account briefs, "Find more with Claude" and "Review now" work there with the app's tools; web search and the scheduled autopilot need the GitHub Pages or Vercel site. Companies Claude suggests on claude.ai are marked "without web search: check before reaching out".

## Sales acquisition funnel

The radar page opens with the sales acquisition funnel: from every importer to signed clients in 12 months, with the share of the ICP contacted (slider and two presets) and the ICP size (three scenarios) to change. It shows each stage against the plan, the three targets, the strategic indicators, the monthly and weekly pace, and clients by scenario. Page: `source/src/components/app/Funnel.tsx`; arithmetic: `source/src/lib/funnel.ts`.

- **The figures are internal and are not readable in this repository.** They are in `source/private/funnel.json.<site key id>.bin`, encrypted with the site's public key, and open only for someone signed in to the closed site. Copies without a login (the root of `main`, Vercel, claude.ai) do not show the section.
- **To change a figure,** write the whole file again (the fields are in `FunnelData`, `source/src/lib/funnel.ts`) outside the repository, run `node scripts/lock_private.mjs <funnel.json> --ring <gh-pages checkout>/access/keyring.json` from `source/`, then rebuild. New site keys (`--new-keys`) need the same step; `lock_site.mjs` stops with a message if it was forgotten.

## Dictation

The assistant, the console's customer messages, the GTM notes (new, edit, reply) and Wei's feedback accept speech: `source/src/lib/dictation.ts` (logic, tested in `tests/dictation.test.ts`) and `source/src/components/app/Dictation.tsx` (button and panel). It uses the browser's own speech recognition (Chrome, Edge, Safari), which may send the audio to the browser maker's speech service. Nothing is sent until the person presses Send, Add or Save.

## Client radar

**ICP:** a Brazilian company that imports US$2M–100M a year from China, pays dozens of Chinese suppliers every month in USD or CNY, and has no FX desk of its own. Also: an exporter that sells US$5M–300M a year to China (ores, stone, meat, grains, coffee, fruit) and gets paid in USD or CNY. The page lists the must-haves, what earns extra points, and who is out (individuals, companies in court-supervised restructuring, giant commodity exporters, Chinese subsidiaries that pay their parent).

**Global ICP map.** 29 Brazil⇄China trade segments, split by who pays. In 12, Brazil pays China: solar; electronics, appliances and lighting; machinery and tools; auto parts and motorcycles; home goods; apparel and fabrics; fertilizer and crop chemicals; steel; pharma ingredients and chemicals; farm drones; cross-border e-commerce; trading companies. In 17, China pays Brazil: iron ore; manganese, nickel and lithium; rare earths; ornamental stone; gemstones; beef; chicken and pork; fish; soy; corn DDG, sorghum and sesame; sugar; cotton; coffee; fruit; tobacco; leather; pulp. Each row shows a public trade figure with its source and how NexaPay plays the segment, plus the radar accounts and revenue it holds. Rows outside the radar list real companies, each linked to a public source that ties it to China. Giants such as Suzano and COFCO are tagged as a reference, not a target; large Brazilian exporters with a proven China flow (Amaggi, Minerva, Aurora, Tereos, SLC, Eldorado) are strategic accounts. Every segment now has at least one radar account; each row also says where to look for more: MDIC's importer/exporter list by NCM chapter, Mapa's list of cleared plants, trade fairs. A closing note names what is out on purpose: crude oil, and the iron-ore and commodity giants. Tapping a row filters the radar to its companies.

**Order of the page.** Funnel (signed in only), live radar with the ranked list, "Where the money is" with the pipeline, global ICP map with the weights and market size, the chosen company's file, revenue potential and how it is calculated, company news, ICP, verified leads, partners.

The radar lists 74 real companies:
- 34 importers, distributors and trading companies in solar, auto parts, motorcycles, electronics, appliances, tools, lighting and home goods;
- 5 importers of farm inputs, drones and pharma ingredients from China: Nortox, AgriConnection, GoHobby, GeoAG and Biomm;
- 1 steel importer: Vaio Comercial, a coil trader at the port of São Francisco do Sul (SC);
- 1 fashion group buying in China: Grupo Soma (Azzas 2154: Farm, Animale, Hering), with a sourcing and quality office in Shanghai;
- 27 exporters paid by Chinese buyers: ores, stone, gems and rare earths (LHG Mining, Sigma Lithium, Verzu, Serra Verde, Magban, Decolores, Belmont Mineração), meat, fish and fruit (Minerva, Frisa, Bon-Mart, Frigol, Aurora, C.Vale, Lar, Copacol, Netuno, Agrícola Famosa), grains, coffee, sugar and cotton (Amaggi, Inpasa, FS, Tereos, SLC Agrícola, Cooxupé, Expocacer), tobacco, leather and pulp (China Brasil Tabacos, JBS Couros, Eldorado Brasil). Netuno is flagged: its registry name says it is in court-supervised restructuring, which the ICP rules out until the case is confirmed closed;
- 6 platforms and marketplaces that pay sellers in China for sales in Brazil: AliExpress, Shein, Temu, Shopee, Mercado Livre (cross-border) and TikTok Shop.

Each company has its logo (taken from its own website, or supplied by NexaPay for Fortlev Solar, AgriConnection, Lojasmel and Positivo; fourteen have none, or none we could confirm, and show their initials). Logos are trademarks of their owners, shown only to identify the companies; they imply no partnership.

Each company also has:
- a fit score from six weighted factors (the weights can be changed on the page);
- dated public signals with links, last refreshed on 23 December 2026 (42 newer items at 37 companies; no newer public news was added for the other 37). Losses and disputes show the date in the source only, so the first messages never quote them;
- an estimated yearly flow with China, with its basis and a confidence level;
- the revenue it could bring NexaPay;
- **decision makers**: 99 people named in public news or in the federal company registry (partners and administrators, read through third-party sites), with the source and its date, at 72 of the 74 companies; LinkedIn people searches by name and by role (CFO, foreign trade, treasury, exports...), which open in the visitor's own browser and LinkedIn session; and, where the AI has web search (Vercel, or GitHub Pages with a key), a "Current decision makers with Claude" button that searches the web and keeps the answer with its sources. The dashboard never fetches or stores LinkedIn data, and shows professional information only (Brazil's LGPD). Titles change: confirm before reaching out.
- **contacts and first messages** for each decision maker (and for people the visitor adds from LinkedIn): email, phone with a WhatsApp link, LinkedIn profile and notes, kept only in the visitor's browser, apart from the shared state and never sent to the AI. With the visitor's own Hunter.io key (stored in that browser only), "Find email (Hunter)" looks up the address, its verification status, the title on file and the LinkedIn profile. Ready first messages (email, WhatsApp, and a LinkedIn note within 300 characters) in Portuguese, English or Chinese use the person's first name, the account's latest public signal and its pitch; buttons copy them or open them in email, WhatsApp or LinkedIn. Contacts export to and import from CSV. No photos: people show as initials.

**How we calculate revenue** (also shown on the page, with live numbers):
- Revenue per year = flow with China × share × take × USD/BRL + payments × fixed fee.
- Flow: the low end, middle (default) or top of each estimated range.
- Share: 25% by default; strategic accounts count 0.4 of it, channel partners 0.6, platforms 0.2.
- Take: the console's BRL→USD + USD→CNY spreads (~0.70%) by default; platforms pay 0.45 of it.
- Payments = flow × share ÷ average payment (US$50k by default); each earns the console's fixed fees (R$100 + US$25).
- Per month = per year ÷ 12.
- Conversion rate by stage (the odds used for the weighted pipeline): New 5%, Research 10%, Contacted 15%, Meeting 30%, Pilot 60%, Won 100%, Lost 0%.
- Long tail = Brazil's imports from China (US$70.9 billion in 2025) × the share bought by mid-sized firms off the radar (15%) × the share we capture (3%) × take × USD/BRL.
- The page shows the totals per year and per month (named accounts, weighted pipeline, platforms, long tail, total) and a worked example for the largest account. Every assumption can be changed on the page.

There is no public figure for what each platform pays sellers in China: their volumes are order-of-magnitude guesses with low confidence. The volumes are planning estimates from public figures, not company data: confirm them on the first call. None of these companies is a client and nothing was confirmed with them: check before contacting anyone, and use business channels only. The list is visible to anyone who can open the site. Companies Claude finds are marked "found by Claude". The CSV export includes volume, confidence, basis and revenue.

**Live information.** On Vercel, or on GitHub Pages with the visitor's key, Claude searches the web for new companies, account briefs and decision makers. Inside claude.ai the page has no internet access, so those answers come from the radar's own sources and Claude's knowledge, and the page says so; the decision-maker lookup there points to the online version instead.

## GTM Strategy

The last menu item (`#gtm`, shortcut 8) is NexaPay's plan to grow in the Brazilian market with Banco BS2:

- **Thesis and insights** with sources: the new eFX rule (Resolution BCB 561, in force 01/10/2026; providers without authorization must apply by 31/05/2027), demand (40,059 importers from China, MDIC), the yuan rails in Brazil (ICBC do Brasil clearing, Bocom BBM on CIPS) and the competitors arriving (XTransfer with Ouribank, Airwallex).
- **Market and ICP, live from the radar**: accounts, potential and weighted revenue by account type, and the ten best core importers as pilot candidates (each opens in the radar).
- **Regulation**: what Res. BCB 561 changes, our reading (to confirm with counsel; not legal advice) and the three paths: grow with BS2 (in place), own payment-institution authorization, or both.
- **Banco BS2 partnership**: the public facts of BS2's strategic investment in NexaPay (agreement signed in September 2026, announced on 7–8 October 2026, amount not disclosed; BS2 supports NexaPay's FX interface and core Brazilian collection and payment infrastructure, while GOWD is the BaaS partner), the executives' quotes from the announcement, NexaPay's road from incorporation to the deal, the bank's profile (CNPJ, leadership, 2025 IFRS figures), its cross-border rails (Easy Pay, MoneyGram, the Abrão Filho white-label FX, VoucherPay, the Pix QR API, the FX partner portal), what each side brings, the payment flow for the import corridor, the agenda for the next meeting with BS2, and five ways to extend the partnership.
- **Target markets and ICP (BS2 × NexaPay)**: the two sides of the corridor (BS2 serves Brazil-domiciled companies, and its international PJ account is only for them; NexaPay serves Asian companies selling into Brazil and Latin America), who does what among the NexaPay entities, BS2 and GOWD, BS2's first-half 2026 figures and credit book by sector ([1H26 statements](https://www.bancobs2.com.br/wp-content/uploads/2026/09/Demonstracoes-Financeiras-BS2-1-Semestre-2026.pdf)), BS2's ICP and what it means for NexaPay, NexaPay's four client profiles from its product pages, a side-by-side comparison, and a check of an external research report: what was confirmed, what differs from the primary source, and what could not be found.
- **Calculator**: yearly spread, the bank's share, NexaPay's result after payout and fixed costs, and the break-even volume. Every input is an assumption and stays in the browser.
- **Plan, channels, competition, risks and KPIs**, each open to comments.
- **Managers' board**: notes, comments, decisions, questions, actions and risks, tied to a section, with replies, status, filters, Markdown/JSON export and JSON import. Claude can suggest an insight from the plan, which can be saved to the board. On claude.ai the board is shared through the page's storage and is readable and writable only by people the owner invites as Contributor or above, never by visitors on the public link; elsewhere, notes stay in the visitor's browser.

**Banco BS2 is a strategic investor in NexaPay and its banking and FX infrastructure partner** ([NexaPay announcement](https://b2b-nexapay.com/en/news/banco-bs2-strategic-investment-nexapay.html), [Valor Econômico, 07/10/2026](https://valor.globo.com/financas/noticia/2026/10/07/bs2-investe-na-fintech-nexapay-para-ampliar-atuao-em-pagamentos-entre-sia-e-amrica-latina.ghtml)). The amount and terms of the agreement are not public and are not shown; revenue shares, targets and calculator inputs on the page are NexaPay's own assumptions. The Banco BS2 and NexaPay logos are trademarks of their owners.

## Notes
- The tutorial opens on every new visit; visitors can skip it.
- Every page, section, console module and tutorial step has a **Listen** button (130 narrations, 390 recordings in `audio/<key>.<lang>.mp3`, xAI Text to Speech, voice "lumen", pt / en / zh). Each recording has the exact text of the on-screen explanation; `source/src/lib/audioIndex.ts` lists them with their length (regenerate with `python3 source/scripts/audio_index.py` after recording). `x-var`, `x-quote` and `r-fx` (new volatility) and `fx-rules` (BCB 589) were re-recorded on 22 Dec 2026 with ElevenLabs (model `eleven_v4`): Guilherme (pt, `CS07DI8x8kLXeSktyWLG`), Steven (en, `8Ilp640GtgxrL0NkxiUv`) and Enko (zh, `uiCkyiO15nk3p99w8tqB`), at the loudness and format of the others (24 kHz mono, 128 kbit/s, about -25 LUFS). Use the same voices when those four change again. If a file is ever missing, that button falls back to the Claude voice on claude.ai, else the device's voice.
- The narrations teach with worked examples taken from the page's own demo numbers (for example BRL 50,000 − BRL 100 fee ÷ 5.42 = USD 9,206.64, or a KYB score of 20 + 25 + 10 + 8 + 8 = 71), plus an everyday comparison, and end with what to do on screen. Each risk chart's narration ends with one such example. Subtitles break at sentence ends, but not after a title such as "Ms.", inside a number or before the comma after a quoted question (`source/src/lib/captions.ts`, tested in `source/tests/captions.test.ts`).
- On Risk analytics (and in the same panels inside each console module), every chart has its own Listen button that explains it in plain, child-simple words: risk temperature, trends and fan charts, event odds, Monte Carlo, the China partner safety line, scenarios, outliers, alert rate, the risk matrix, the KYB model, market risk (sensitivity, VaR, rates, Pix quote window), limit usage, exceptions and liquidity.
- FX Intel (all 13 modules) and USDT Wallet (all 12 modules) have a Listen button on each module heading, and Prospect Radar has one for "How we calculate revenue" and for the company file that opens when you pick an account.
- Every page header also has **Listen to the whole page**: it plays each section in reading order and scrolls to it; on a page with a module menu (FX Intel, USDT Wallet) it then opens the next module and carries on. The player bar shows the position and has Previous / Next (Next also moves to the next module).
- While a narration plays, a player bar at the bottom of the screen shows the section, progress (tap to jump where the host allows it), time, speed (1×, 1.25×, 1.5×, 0.75×) and **subtitles**: the narration text line by line, in time with the voice, in three sizes. Subtitles are on by default; the choice, size and speed are remembered in the browser.
- The GitHub Pages copy has no server function, so its AI parts work only with a visitor's own key (AI settings).
