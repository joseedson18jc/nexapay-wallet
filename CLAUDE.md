# nexapay-wallet

React app behind NexaPay Intel System. `README.md` explains every feature; read only the section you need.

This repository is public. Never commit passwords, API keys, internal costs or anything that is not already public.

## Where a change goes live
- Edit `source/` in a branch and open a pull request. Merge and publish only when Zé says so.
- Live site: www.nxpaylatam.app, behind a login, served from the `gh-pages` branch. Merging to `main` does not update it. Build with `./build.sh` (no endpoint variable, about 15 s), then `source/scripts/lock_site.mjs` with `--prev` (README, "Rebuild").
- The root of `main` is a second, older copy without a login (last built 20 Dec 2026). Do not copy a new build there unless Zé asks; first tell him what would become public. That copy is built with `NEXAPAY_AI_ENDPOINT=/api/claude ./build.sh`, and hashed `*.js` files the new `index.html` no longer uses must go.
- After publishing you cannot sign in to look. Check that the public files match the `gh-pages` commit, say exactly that, and ask Zé for one look at the screen.
- `jose-90-days.html` and NexMagazine also have copies on claude.ai. Say which copies are now out of date.

## Content rules
- Interface text exists in Portuguese, English and Simplified Chinese. Change all three together.
- Brand: yellow, orange, black and white, minimal. Simplify without removing a KPI.
- Demo data stays labelled as demo. Real companies need a public source and a date.
- Leads and partners: append only. Never edit or delete existing entries unless asked.

## Testing
- The unit tests are fast: from `source/`, run `npx tsx --test tests/*.test.ts` once (about 6 s) and `npx tsc -b` once.
- Text, colour or image change: build, open the changed page once in the language you edited, deliver.
- Layout change: check 1440 and 390 px in the default theme, once.
- All languages and both themes: only for a new page or when asked. No random-click fuzzing for a small fix.
- Login, encryption (`lock_site.mjs`, `access.ts`) or the API proxy (`api/`): check as much as you need.

## Scope and review
- Do what was asked. List other ideas at the end and leave them alone.
- New page or redesign: run the `critico-fresco` subagent before asking for the merge, two rounds at most.
- These rules override skills that ask for TDD or extra verification.
