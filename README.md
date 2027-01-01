# ZAMBIA STORE

Online shop for customisable plain T-shirts (classic and oversize), built for the TECHUNIV test.

- Repository: https://github.com/davexstudio-dev/zambia-store
- Target hosting: Vercel with a Supabase project. **This repository does not show that anything is deployed or configured remotely.** See "Before going live".

## Stack

Next.js 16 (App Router, `cacheComponents`, `src/proxy.ts` for `fr`/`en`), TypeScript, Tailwind CSS 4, shadcn on Base UI, oRPC (contract first), Drizzle ORM on Supabase Postgres, Supabase Auth and Storage, Zustand, pdf-lib, Three.js, react-email with the Resend HTTP API, varlock, Vitest, Playwright, GitHub Actions and CodeQL.

Decisions are recorded in [`docs/adr/`](docs/adr/) (in French).

## Run it locally

Docker is required for the local Supabase stack.

```bash
pnpm install
pnpm db:start          # local Supabase, configured by supabase/config.jsonc
# Create .env.local from the names in .env.schema, with a random SETTINGS_ENCRYPTION_KEY
# (openssl rand -hex 32) and the local URLs and keys
# printed by: pnpm dlx supabase@3.8.0 status -o env
pnpm env:check
pnpm db:migrate
pnpm db:seed           # demo products, colours and blog articles; safe to repeat
pnpm dev
```

`db:migrate` and `db:seed` read `DATABASE_URL` from the shell environment.

The administrator is the single Supabase Auth user whose e-mail equals `ADMIN_EMAIL`. Create it by hand (Supabase dashboard or Auth admin API); public sign-up stays disabled.

## Checks

| Command | What it covers |
| --- | --- |
| `pnpm lint` | Biome |
| `pnpm env:check` | Environment schema |
| `pnpm typecheck` | Route types and TypeScript |
| `pnpm check:contrast` | WCAG contrast of the colour tokens |
| `pnpm test` | Unit and component tests, integration tests on in-memory Postgres (PGlite) |
| `pnpm build` | Production build |
| `pnpm test:e2e` | Playwright, desktop and mobile Chromium |

The customer and administrator journeys (`e2e/journeys.spec.ts`) and `tests/integration/supabase-local.test.ts` need the local stack and its variables; without them they are skipped. `E2E_REQUIRE_SUPABASE=1` turns that skip into a failure, and CI sets it.

`NEXT_PUBLIC_*` variables are read at build time: build with the same values you test with.

For recovery tests, `pnpm db:start` also starts the local Mailpit inbox at `http://127.0.0.1:54324`. Confirm Docker is running, start the stack, verify readiness (`http://127.0.0.1:54321/auth/v1/health` and `http://127.0.0.1:54324/api/v1/messages?limit=1` both return HTTP 200), supply only its local connection values and a disposable `ADMIN_EMAIL` to the shell, run migrations and seed, then build and run `E2E_REQUIRE_SUPABASE=1 pnpm exec playwright test --workers=1`. The recovery journey changes the local administrator password temporarily and restores the test password; use a disposable local stack and keep `--workers=1` so no other worker signs in or modifies that account concurrently. A missing Mailpit service fails the journey. On startup failures, inspect Docker and `pnpm dlx supabase@3.8.0 status` without publishing its credentials. The CI workflow shows the complete setup sequence.

With Kiri on Windows, check `kiri engine status --json` and use its named pipe (`DOCKER_HOST=npipe:////./pipe/kiri`). If image pulls fail because a Docker Desktop credential helper is configured but unavailable, use an empty temporary `DOCKER_CONFIG` for that shell and keep `DOCKER_HOST` set to Kiri's pipe; this leaves the user's Docker configuration untouched. Check available host memory before starting the stack alongside other workloads.

If Storage cannot start, the recovery journeys alone can use a disposable stack started with `pnpm dlx supabase@3.8.0 start -x studio,imgproxy,storage-api,realtime,edge-runtime,logflare,vector,supavisor,postgres-meta`, followed by `pnpm exec playwright test e2e/journeys.spec.ts --grep 'password recovery uses|expired recovery email' --workers=1` after the migrations and build. This narrower setup does not validate payment-proof journeys or Storage. Check that Auth, Kong, Mailpit and Postgres are actually running: an interrupted earlier start may leave only Postgres even if a later start reports success. To retry that isolated project, stop it without `--no-backup` or `--all`, then start it again.

## What is real, simulated, partial or missing

### Implemented and covered by tests on a local stack

- Catalogue in French and English with filters (category, validated colour, cut, fabric, maximum price), sorting by price and reset.
- Visitor consent: before it, only the public catalogue (home, catalogue, product, blog) is usable and nothing is stored on the device ([ADR 0006](docs/adr/0006-consentement-visiteur-catalogue-public.md)).
- Consent can be withdrawn from any public page; this erases the cart, favourites, tracking codes and offline copy, in every open tab.
- Offline reading of already loaded public pages and saved orders, with an "Offline" / "Connection lost" badge and a minimal web app manifest ([ADR 0007](docs/adr/0007-tanstack-query-et-cache-hors-ligne.md)).
- Client data through TanStack Query and oRPC; French/English error pages.
- Content Security Policy, HSTS, canonical-origin check on every mutation, rate limits per client and per account or file number, bounded request bodies, server-side session check on every back-office page.
- Forgotten administrator password: a reset link by e-mail (same answer whether the account exists or not), then a new password page; only the `ADMIN_EMAIL` account can be reset.
- Product page, configurator (single order, or a group order with its own colour, fabric, cut, size and quantity on each line), cart kept on the device, guest checkout.
- Product views from front, back, side and detail, and an on-demand 3D view (simplified model) that turns and zooms; its thickness follows the fabric weight.
- Order confirmation with a secret tracking code, bilingual PDF receipt, payment instructions.
- Payment proof upload (PDF, PNG, JPEG, WEBP up to 5 MB) to a private Supabase bucket, checked by content.
- Order tracking; the administrator views the proof, accepts or rejects it, validates and ships. An order cannot be validated without an accepted proof.
- After-sales requests and replies.
- Administration: products, colour names and their history, settings, job queue, e-mail log with retry, survey results, a dashboard with real counters and the e-mail mode, and the payment numbers (encrypted at rest, masked, audited).
- Job queue with retries, data retention and anonymisation, run after requests and by a daily cron.
- Row level security on every table, with no public access through the Supabase Data API.
- Congratulations card after every order (personalised when an occasion is chosen) and an optional survey that needs no occasion, blog, muted-by-default background music.

### Simulated (labelled SIMULÉ in the interface)

- Print-on-demand designs and the photo animation in the studio.
- Social post scheduling: nothing is sent to any social network.

### Demonstration data (labelled DÉMO)

- Seeded products, prices and colours are fictitious.
- Payment numbers and the IBAN are fictitious until they are entered in the back office.

### Partial or not done

- No online payment: transfers are made outside the site and checked by hand.
- E-mails are only sent when Resend is configured. In `sandbox` mode, or without a verified domain, they do not reach customers; the log says why.
- The demo products offer every validated colour, so the colour filter narrows the list only once a product is restricted in the back office.
- The client's sketches were not provided.
- Offline, nothing can be ordered or sent, and prices may be out of date.
- The CSP keeps `'unsafe-inline'` for scripts, which Next.js needs on prerendered pages ([ADR 0008](docs/adr/0008-csp-sans-nonce.md)).
- Outside Vercel, client addresses are read only with `TRUSTED_PROXY=1`, behind a proxy that overwrites them; otherwise every visitor shares one rate limit.
- No dark theme.
- No product photos are supplied: the views are drawings. To add one, put the file in `public/` and enter its path (for example `/produits/tee-face.webp`) in the product form; remote image addresses are refused.
- The two music tracks are short loops synthesised in the browser (author: this project, CC0 1.0). The owner has not yet listened to and approved them.
- E-mail delivery through the real Resend service and the Vercel cron have not been exercised.

## Before going live

These are owner actions on remote services; none of them is done by merging code. The full list (in French) is [`docs/production-checklist.md`](docs/production-checklist.md).

1. Apply all migrations in `drizzle/` to the Supabase project, then run `pnpm db:seed` if demo content is wanted. Until this is done, do not treat the remote data as protected.
2. In Supabase Auth, disable public sign-up, require e-mail confirmation, and create the confirmed administrator account.
3. Check that the `payment-proofs` bucket exists, is private and is limited to 5 MB.
4. Set the Vercel variables: `ADMIN_EMAIL`, `DATABASE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`, `SITE_URL` (the exact address visitors use), `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_MODE`, and `SETTINGS_ENCRYPTION_KEY` (64 hexadecimal characters; the server will not start without it). Then enter the payment numbers in `/admin/parametres`.
5. Verify the sending domain in Resend before using `EMAIL_MODE=live`.

## Third-party assets

The PDF receipt embeds DejaVu Sans; its licence is in [`assets/fonts/DejaVu-LICENSE.txt`](assets/fonts/DejaVu-LICENSE.txt).
