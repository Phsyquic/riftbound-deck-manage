# Riftbound Deck Manager

Riftbound Deck Manager is a Next.js application for importing, reviewing, organizing, and backing up Riftbound TCG decklists. It supports an account-free collection in IndexedDB and, after sign-in, a private Supabase collection protected by server-side identity checks and PostgreSQL Row Level Security (RLS).

This technical-assessment repository demonstrates a reproducible production build, local-first browser features, private remote persistence, automated tests, and a real multi-agent workflow. A protected Vercel Preview exists, but evaluator access and the remaining deployed matrix are not approved, so remote delivery is not closed. The application does not claim to validate competitive deck legality.

## Features

- Create, inspect, edit, duplicate, search, sort, export, and delete decks.
- Import decklists from text, supported Markdown forms, images, or backup JSON.
- Run English OCR locally with Tesseract.js assets served from `/ocr/`.
- Cache the card catalogue and artwork in IndexedDB.
- Work without an account using Dexie, or sign in to use a private remote collection.
- Register, confirm, sign in/out, and recover accounts through local Supabase and Mailpit.
- Selectively copy eligible local decks to the remote collection without changing the originals.

The approved D01 delivery baseline is 90 unit tests, 49 pgTAP tests, 18 authenticated E2E scenarios, and 13 local-mode E2E scenarios with five expected Supabase-only skips. Subsequent approved phase-E work raised the unit suite to 158 tests; its focused E06 evidence is in `docs/agent-runs/E06.md`. Run the commands below only when a fresh verification is required.

## Stack and architecture

Node.js 24, npm 11, TypeScript 5.9, Next.js 16 App Router, React 19, Supabase Auth/PostgreSQL/RLS, Dexie/IndexedDB, Tesseract.js, Vitest, pgTAP, and Playwright with managed Chromium.

The browser uses exactly one deck repository after authentication is verified: anonymous uses IndexedDB; authenticated uses only that user's remote rows; indeterminate auth blocks deck operations. Catalogue, image cache, and OCR stay local in both modes. See [Architecture](docs/ARCHITECTURE.md) and [Supabase design](docs/SUPABASE.md).

## Prerequisites and clean installation

- Node.js `>=24.22.3 <25` and npm `>=11.19.1 <12`.
- Docker Engine/Desktop and Supabase CLI 3.4.0 for authenticated flows.
- Internet access for initial installation; Chromium installed through Playwright.

From a fresh repository copy:

```powershell
node --version
npm --version
npm ci
npx playwright install chromium
```

On clean Linux use `npx playwright install --with-deps chromium`. `npm ci` runs `postinstall`, which prepares ignored OCR assets under `public/ocr/`; if scripts were disabled, run `node scripts/prepare-ocr.mjs`.

The app uses `http://localhost:5173`. A different profile, host, scheme, or port has different IndexedDB storage.

## Environment and local Supabase

Local mode needs no environment variables. For Supabase:

```powershell
supabase --version
supabase start
Copy-Item .env.example .env.local
supabase db reset
supabase test db
```

Replace only the placeholder in `.env.local` with the local `PUBLISHABLE_KEY` reported by `supabase status`:

```text
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<local publishable key>
NEXT_PUBLIC_APP_URL=http://localhost:5173
```

All `NEXT_PUBLIC_*` values enter browser code. Never place a secret/service-role key, database password, JWT secret, token, or real password there. Do not commit `.env.local` or paste complete `supabase status` output into logs; it contains other local credentials.

`supabase db reset` is destructive only to this repository's local Docker database: it applies versioned migrations and the synthetic `supabase/seed.sql`. Do not run it against a remote project. Expected current pgTAP result: 49 passing tests. Mailpit is at `http://127.0.0.1:54324`. Finish with `supabase stop --no-backup`. Do not run `supabase init`; configuration already exists.

## Development and production

```powershell
npm run dev
```

Or run the production artifact:

```powershell
npm run build
npm run start
```

Open `http://localhost:5173`. Stop one server before starting another because both use port 5173. Useful routes: `/biblioteca`, `/importar`, `/mazos/nuevo`, `/datos`, `/cuenta`, `/cuenta/seguridad`, and `/mazos/<id>` with its edit route.

## Tests and CI

```powershell
npm run lint
npm run typecheck
npm test
npm run build
```

Expected approved baseline: 90/90 unit tests. Authenticated production E2E requires running Supabase and `.env.local` configured with public local values:

```powershell
supabase db reset
supabase test db
npm run build
$env:PLAYWRIGHT_PRODUCTION = '1'
npm run test:e2e
```

Expected: 49/49 pgTAP and 18/18 E2E, no skips. Playwright always launches `next start`, never development or an existing server.

For local mode after that run, temporarily move the environment file, remove only the generated build, and rebuild:

```powershell
Move-Item .env.local .env.local.supabase
Remove-Item -Recurse -Force -LiteralPath .next
npm run build
$env:PLAYWRIGHT_PRODUCTION = '1'
npm run test:e2e
Move-Item .env.local.supabase .env.local
```

Expected: 13/13 E2E and exactly five Supabase-only skips. Tests use temporary Chromium contexts and synthetic `example.invalid` users, never a normal browser profile or personal data.

`.github/workflows/ci.yml` automates this on Linux with Node 24.22.3, Supabase CLI 3.4.0, explicit Chromium installation, two builds, and credential-bearing Supabase output suppressed. D01 reproduced its commands locally; D03 later verified GitHub Actions run `45993290937` as successful for commit `5055b565550546d3eccd655d269d1611b72a8844`.

## Product demo

Follow [Local demo](docs/DEMO.md) for local CRUD/import/export, authentication, remote persistence, selective transfer, and A/B isolation using synthetic data. A minimal import is:

```text
Legend
1 Demo Legend

Main Deck
3 Demo Card

Rune Pool
6 Demo Rune
```

Unknown synthetic cards remain reviewable rather than being silently replaced; this is not a legal-deck claim.

## Security and technical decisions

- Server boundaries verify claims; browser-supplied identity is never trusted.
- Writes require authenticated, same-origin, bounded, structurally valid input.
- RLS and restricted grants enforce ownership even on direct database access.
- `save_deck` and `import_decks` derive `auth.uid()` ownership and commit or roll back atomically.
- Auth cookies are HTTP-only and private responses are non-cacheable.
- Ordinary paths never use `service_role`; login/logout/transfer never delete IndexedDB decks.
- Dexie remains first-class to avoid forced accounts or automatic migration.
- One repository is selected per verified auth state; errors never fall back unsafely.
- PostgreSQL RPCs provide transaction boundaries that separate HTTP calls cannot.

## AI-agent evidence

`AGENTS.md` defines Orchestrator delegation/approval, `.codex/agents/` configures native Develop and Testing roles, `docs/agents/` contains separate instructions, and `docs/agent-runs/` records real participants, commands, defects, corrections, reviews, and commits. Testing reviews independently and does not repair functional code. See [Agent workflow evidence](docs/AGENT_EVIDENCE.md).

## Limitations and roadmap

- D03 has a private GitHub repository, green remote CI, an active Supabase project and a Vercel Hobby Preview protected by Vercel Authentication. Its immutable URL is <https://riftbound-deck-manage-rlmeurtko-phsyquics-projects.vercel.app>; evaluator access and the remaining deployed product matrix are not yet approved.
- Riot authorization is still pending: no written license, app-specific Riot API key or Riot approval has been verified. A technically successful assessment deployment does not change that status, and RiftHunt API permission does not replace Riot authorization.
- If removal is requested, `NEXT_PUBLIC_CARD_PROVIDER_ENABLED=false` plus a redeploy fails closed for new catalogue and image requests while preserving local decks; see the [D03 delivery runbook](docs/D03_DELIVERY.md).
- Remote infrastructure availability is verified for D03, but the documented local stack remains the reproducible evaluator path until protected-Preview access and the remaining deployed matrix are approved.
- There is no bidirectional/offline sync. Transfer is explicit, selective, one-way, and non-destructive.
- There is no complete sourced competitive-legality validator.
- OCR targets clear English list text, not card artwork.
- Automated UI coverage uses headless Chromium and synthetic data; full device, visual, and deployed-production review remain pending.

See the status-separated [Speed Paradigm checklist](docs/SPEED_PARADIGM_CHECKLIST.md) and the [v1.0.0 delivery summary](docs/DELIVERY_v1.0.0.md). Product-quality phase E is closed and approved; optional phase F is not authorized.

See [legal and publication status](docs/LEGAL.md) and
[third-party notices](THIRD_PARTY_NOTICES.md). Riftbound Deck Manager was
created under Riot Games' "Legal Jibber Jabber" policy using assets owned by
Riot Games. Riot Games does not endorse or sponsor this project.
