# D03 remote delivery runbook

Prepared on 2026-11-26. This runbook separates technical delivery from Riot
authorization. Completing every technical check below does not mean Riot has
approved the application; authorization is still pending as recorded in
[LEGAL.md](LEGAL.md). Do not start phases E or F.

## Free-plan and access decision

Use a private GitHub repository on GitHub Free, one of the two available
Supabase Free projects (500 MB database per project), and Vercel Hobby only
while the assessment remains personal and non-commercial.
Before creating anything, the owner must confirm the current plan selection and
that no payment method or paid add-on will be enabled. GitHub-hosted Actions in
a private repository consume the Free allowance; monitor or disable Actions
before exceeding it. Supabase Free projects can pause after low activity, so
check and resume the project before evaluation. Vercel Hobby is subject to its
usage and fair-use limits.

Official plan references checked for this runbook:

- <https://docs.github.com/en/billing/concepts/product-billing/github-actions>
- <https://supabase.com/docs/guides/platform/billing-on-supabase>
- <https://supabase.com/pricing>
- <https://supabase.com/docs/guides/platform/free-project-pausing>
- <https://vercel.com/docs/plans/hobby>
- <https://vercel.com/docs/deployment-protection>

A restricted demonstration reduces casual exposure but is not legal
authorization. On Hobby, Vercel Authentication with Standard Protection can
protect preview/deployment URLs, but the production domain remains public;
password protection and protection of production domains are not free Hobby
features. Recommended assessment setup: keep GitHub private, do not promote a
production deployment, enable Standard Protection for previews, and grant the
evaluator only the minimum Vercel/share-link access actually available in the
dashboard. Verify the exact shared URL in an incognito session. If the
evaluator cannot access a protected preview without a paid feature, stop and
choose explicitly between a local screen-share and a time-boxed public preview;
do not label an unprotected URL as restricted. Application login alone does not
protect public pages or catalogue endpoints.

## Human authentication and authorization required

The owner must perform or explicitly authorize all external operations. Never
paste tokens, database passwords, demo passwords, Supabase status output or
secret keys into Git, issue text, Actions logs or this record.

1. Sign in to GitHub and authorize either `gh auth login` or repository creation
   in the web UI. Confirm the destination owner, private visibility and
   evaluator collaborator before the first push.
2. Sign in to Supabase, create a Free project in the intended region, retain the
   database password in a password manager, then authenticate the CLI with
   `supabase login`. Linking and pushing migrations require project-owner
   authorization.
3. Sign in to Vercel, select Hobby, and authorize its GitHub integration for
   only this private repository. Project creation, environment changes,
   protection settings, deployment and rollback require owner access.
4. Share demo credentials and any protected-preview access out of band. Use a
   dedicated evaluator account and synthetic deck content; never commit it.

## Ordered execution

### 1. GitHub and Actions

1. Confirm `git status --short` is empty, `git remote -v` has the intended
   destination only, and the approved D03 commit is checked out.
2. Create the private repository without a generated README, license or
   `.gitignore`; add it as `origin`, then push `main`. This is the first external
   publication and needs the owner's explicit confirmation.
3. In **Settings > Actions > General**, allow the actions used by
   `.github/workflows/ci.yml` and keep workflow permissions read-only. No
   repository secrets are required: CI uses an ephemeral local Supabase stack.
4. Run the workflow for the delivered commit. Inspect every step and the
   limited seven-day Playwright diagnostics on failure. Record the run URL and
   commit SHA only after lint, typecheck, unit tests, 49 pgTAP tests, both builds
   and both E2E matrices pass. Never claim remote CI green from a local run.

### 2. Supabase remote

1. Create exactly one Free project. Do not enable paid compute, custom domains,
   PITR or add-ons. Note its project reference, HTTPS project URL and publishable
   key; do not use `service_role` in the app.
2. Authenticate and link deliberately:

   ```powershell
   supabase login
   supabase link --project-ref <project-ref>
   supabase migration list
   supabase db push --dry-run
   supabase db push
   supabase migration list
   ```

   Review the dry run before the push. `supabase db reset` is local-only and
   must never target the remote project. Do not load `supabase/seed.sql` into
   production; it exists for isolated local tests.
3. In Supabase Auth URL configuration, set the Site URL to the exact protected
   preview being evaluated and add only the exact redirect URLs needed by the
   preview. Avoid broad wildcards. Keep email/password enabled and configure a
   viable evaluator confirmation/recovery route before claiming those flows.
4. Create two dedicated evaluator test accounts through the normal UI. Verify
   A/B isolation, registration/confirmation, login/logout/recovery, remote CRUD,
   reload and second-browser persistence. Delete test rows/accounts after the
   agreed evaluation window if retention is unnecessary.

### 3. Vercel protected preview

1. Create and link the Hobby project without connecting Git or triggering a
   production deployment. Keep the framework preset as Next.js and the
   repository root unchanged. Deploy the exact CI-green commit from an isolated
   clean worktree when Git import would create an unwanted production deploy.
2. Add these non-secret values to Preview only:

   ```text
   NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable key>
   NEXT_PUBLIC_CARD_PROVIDER_ENABLED=true
   ```

   Public variables are embedded in the browser bundle. Do not add database
   passwords, `service_role`, JWT secrets or access tokens. The provider flag is
   a build-time value, so changing it requires redeployment.

   Do not configure an application-URL variable for Preview. Registration and
   recovery Server Actions derive their callback origin from the same incoming
   request: the application accepts only an HTTP(S) `Origin` whose normalized
   hostname and port exactly match `x-forwarded-host` (or `host` when the
   forwarded header is absent). Lists, credentials, control characters,
   unsupported protocols and mismatches are rejected before Supabase is called.
   This application check complements Next.js Server Actions' built-in CSRF
   comparison; it does not replace or bypass it. A valid explicit
   `NEXT_PUBLIC_APP_URL` remains available as an operator override, but is not
   needed for this Preview. The fixed `http://localhost:5173` fallback is
   development-only. Without an explicit override, production cookies remain
   `Secure`; an explicit HTTP override is reserved for local HTTP verification.
3. Enable Vercel Authentication with Standard Protection before sharing the
   preview URL. Confirm in incognito that an unauthenticated visitor gets the
   Vercel gate and that the evaluator's intended access works. Do not assign or
   share the production domain for this restricted-demo option.
4. Deploy the exact CI-green commit once as Preview, never with `--prod`.
   Record the immutable deployment URL and commit SHA, then configure Supabase
   Auth Site URL/redirects to that exact protected hostname before executing the
   authenticated verification matrix below.

## Deployed verification and evidence

Use fresh desktop and mobile-sized incognito contexts and synthetic data.
Record PASS/FAIL separately for:

- unofficial-project notice and pending-authorization wording;
- protected-preview gate and evaluator access;
- catalogue download, fixed detail endpoint, visible images and OCR assets;
- anonymous IndexedDB create/import/edit/duplicate/export/delete and reload;
- registration, confirmation, login/logout/recovery and private remote CRUD;
- A/B/anonymous isolation, selective transfer, local-data preservation and a
  second browser context;
- direct route reloads, browser Back/Forward, keyboard focus and responsive
  layouts;
- response/cache behavior, absence of secrets in browser bundles/logs, and
  Supabase RLS using only the publishable key;
- current GitHub Actions run, Supabase project health and Vercel deployment
  logs/usage staying inside free quotas.

Technical PASS may be recorded when this matrix and remote CI pass. Legal
status must still say **Riot authorization pending** until written authorization
or a valid app-specific key is independently verified.

## Withdrawal and rollback

If Riot requests withdrawal, immediately set
`NEXT_PUBLIC_CARD_PROVIDER_ENABLED=false` in every configured Vercel
environment and redeploy the same commit. Verify both `/api/catalog` and a
valid `/api/catalog/cards/<id>` return non-cacheable 503 responses, the UI says
the provider is disabled, no new card/image requests occur, and existing decks
still work. Then remove or disable shared deployment access if Riot asks for the
application itself to be withdrawn. Purging a Vercel cache or deployment does
not erase IndexedDB data already stored on visitors' devices.

For an application regression, use Vercel's rollback/redeploy of the last known
good commit. Database migrations have no automatic down migration: take the
platform backup/export appropriate to the Free plan before remote changes and
use a reviewed forward corrective migration. Never run a destructive remote
reset. Document timestamps, actor, deployment SHA and observed result.

## Delivery status recorded on 2026-11-27

This runbook has been partially executed:

- private repository: <https://github.com/Phsyquic/riftbound-deck-manage>;
- delivered commit: `5055b565550546d3eccd655d269d1611b72a8844`;
- GitHub Actions run `45993290937`: `completed/success`, with all required
  suites green;
- Supabase: `ACTIVE_HEALTHY`; four migrations, RLS/policies and both
  `SECURITY INVOKER` RPCs retained; one modern publishable key and no secret
  key in the application inventory;
- protected immutable Vercel Preview:
  <https://riftbound-deck-manage-rlmeurtko-phsyquics-projects.vercel.app>,
  deployment `dpl_9SXGT7yVipozM7HqeTpoo9Ljay8z`, `READY`, with no Production
  target, alias, bypass or Git integration.

The user has explicitly accepted registration, sign-in, sign-out, password
recovery and redirects. Do not rerun or change those flows. This acceptance
removes the owner-interaction Auth blocker but is not presented as a new
independent browser run.

Delivery is still blocked by the remaining non-Auth deployed matrix and by
evaluator access: the Preview is behind Vercel Authentication and no usable
evaluator share/access path is recorded. The local demo remains available for
screen sharing, but that is not equivalent to an evaluator-accessible remote
delivery. Riot written authorization or an app-specific key also remains
pending and must not be inferred from technical infrastructure status.
