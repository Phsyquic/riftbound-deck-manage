# Architecture

This is the D02 implementation baseline. Deck persistence is selected by verified authentication state; browser-local reference data remains available in both modes.

## Structure and responsibilities

```text
src/app/                  App Router pages, auth actions, private API routes
src/components/           Library, editor, importer, viewer, auth and transfer UI
src/lib/                  Server auth, request guards and Supabase clients
src/models/               Deck/card contracts and backup format
src/services/             Repositories, validation, parser, backup, OCR, catalogue, images
supabase/migrations/      Schema, RPCs, security limits and safe batch import
supabase/tests/           pgTAP schema, authorization and transaction tests
supabase/seed.sql         Synthetic local users/decks
tests/e2e/                Production-server browser scenarios
scripts/prepare-ocr.mjs   Generates public/ocr from locked dependencies
.github/workflows/ci.yml  Linux verification workflow
.codex/ + docs/agents/    Agent configuration and role instructions
docs/agent-runs/          Task evidence
```

`src/app/browser-app.tsx` is the client boundary for the interactive app. Stable pages sit under `src/app/`; `/api/decks`, `/api/decks/[id]`, and `/api/decks/import` are authenticated Route Handlers. `src/services/deck-repository.ts` defines the shared local/remote persistence contract.

## Runtime data flow

```mermaid
flowchart LR
    U[Browser UI] --> A[Next.js App Router]
    A --> S[Repository selector]
    S -->|verified anonymous| L[Dexie repository]
    S -->|verified user| R[Remote repository]
    S -->|auth error| B[Blocked + retry]
    L --> I[(IndexedDB)]
    U --> C[Catalogue / images / OCR]
    C --> I
    C --> O[Local /ocr assets]
    C -. catalogue .-> H[RiftHunt API]
    R --> P[Private Next API]
    P --> V[Claims + request validation]
    V --> Q[Supabase session client]
    Q --> D[(PostgreSQL + RLS)]
```

- Verified anonymous state uses only the existing Dexie deck table.
- Verified authenticated state uses only that user's remote collection.
- Indeterminate/failed auth clears private in-memory state and blocks operations; it never falls back to Dexie.
- Catalogue records, artwork blobs and OCR stay local in both modes.
- Login/logout never merges, uploads, rewrites or deletes local decks.

## Authentication, sessions and RLS

Supabase Auth uses PKCE and cookies. Browser/server clients are separate. `proxy.ts` refreshes applicable sessions and calls `getClaims()`; `src/lib/auth.ts` verifies claims at protected server boundaries. Browser-provided email, owner ID or session state is not authorization.

```mermaid
sequenceDiagram
    participant Browser
    participant Next as Next.js
    participant Auth as Supabase Auth
    participant DB as PostgreSQL + RLS
    Browser->>Next: request + HTTP-only cookie
    Next->>Auth: refresh / getClaims()
    Auth-->>Next: verified identity
    Browser->>Next: deck API request
    Next->>Next: claims, origin, type, size, schema
    Next->>DB: query/RPC with session client
    DB->>DB: owner_id = auth.uid()
    DB-->>Browser: private user's result via Next
```

Cookies are HTTP-only, `SameSite=Lax`, `Path=/`, and `Secure` on HTTPS. APIs use private no-store responses. Writes enforce same-origin, JSON where applicable, a 25 MiB body ceiling, and shared structural limits.

RLS protects `decks` and `deck_entries`; anonymous/public roles have no ordinary grants. Update policies use `USING` and `WITH CHECK`. RPCs are `SECURITY INVOKER`, use `search_path = ''`, accept no `owner_id`, derive identity from `auth.uid()`, and are granted only to `authenticated`. No ordinary path uses `service_role`.

## Persistence and transactions

The `DeckRepository` contract covers list/read/save/delete/duplicate, import/export, search and sort. Local and remote implementations share validation and preserve inherited text IDs, entry order/sections/quantities, optional card IDs, notes, source/original text and timestamps.

Dexie provides local transactions. Remote whole-deck writes call `save_deck` once, atomically replacing header and entries. Multi-deck import calls `import_decks(jsonb)` once; separate HTTP writes could leave partial success.

C05 transfer is explicit and one-way:

1. An authenticated user loads a preview directly from local Dexie on `/datos`.
2. New decks are selectable; ID collisions/content duplicates are disabled with a reason.
3. The user selects and confirms a batch.
4. The remote API validates it and calls `import_decks`.
5. PostgreSQL prevalidates existing/repeated IDs and commits all or none.
6. IndexedDB originals remain unchanged on success, failure, cancellation or logout.

Requests are bound to the expected user and aborted on identity change. RLS remains the final boundary even for direct authenticated access.

## OCR and catalogue

The parser accepts sectioned text and supported Markdown forms while preserving unresolved lines. It does not silently resolve ambiguity or claim legality. Tesseract.js runs in a browser Worker; `postinstall` copies the worker, English data and WASM engines to `public/ocr/`. Image byte/dimension/time limits and cancellation apply.

The RiftHunt bulk catalogue is validated and stored transactionally in IndexedDB; failed downloads preserve the prior cache. Artwork is fetched lazily with bounded concurrency and cached as blobs. These caches are independent from the selected deck repository.

## Testing and CI

| Layer | Purpose | Approved D01 baseline |
| --- | --- | --- |
| ESLint + TypeScript | App, tests, scripts, configuration | PASS |
| Vitest | Domain/services/auth/transfer regressions | 90/90 |
| pgTAP | Schema, constraints, RPCs, privileges, A/B/anonymous RLS | 49/49 |
| Playwright authenticated | Auth, remote CRUD/isolation/transfer, navigation | 18/18 |
| Playwright local | Dexie, import/export, OCR/resources, viewer/reload | 13/13 + 5 expected skips |

Playwright always launches `next start` on port 5173 with managed headless Chromium and temporary contexts. `.github/workflows/ci.yml` reproduces installation, checks, ephemeral Supabase, migrations/seed, pgTAP, authenticated build/E2E, then a clean local rebuild/E2E on Linux. Credential-bearing `supabase start/status/stop` output is captured and removed; only the publishable key is masked and passed onward.

The workflow was inspected and its commands reproduced locally in D01. No GitHub Actions run exists until D03 publishes the repository, so remote CI is pending, not green.
