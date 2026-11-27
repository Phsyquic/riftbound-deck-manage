# Reproducible local demo

Use only synthetic names, `example.invalid` email addresses, and local Supabase/Mailpit. Do not reuse a personal password. Manual product steps and automated verification are separated below.

## Prepare

1. From a fresh copy, follow [README installation](../README.md#prerequisites-and-clean-installation) using a disposable browser profile.
2. Start Docker; run `supabase start`, `supabase db reset`, and `supabase test db`.
3. Copy `.env.example` to `.env.local`; replace only the publishable-key placeholder from `supabase status`. Never copy secret/service-role values.
4. Run `npm run build`, `npm run start`, and open `http://localhost:5173`.
5. Keep local Mailpit (`http://127.0.0.1:54324`) available for confirmation links.

## Manual walkthrough

### Local CRUD, import/export and persistence

Stay signed out and open `/biblioteca` (local mode).

1. Choose **Crear manualmente**, add a Main Deck card, name it `D02 local original`, explicitly accept unresolved entries if prompted, and **Guardar mazo**.
2. Reload and confirm persistence. Open it, rename it `D02 local edited`, and save.
3. Duplicate it; verify `(copia)`, then delete only the copy through the confirmation dialog.
4. Open `/importar`, paste the synthetic list below, choose **Revisar importación**, accept unresolved names, and save as `D02 imported text`.

   ```text
   Legend
   1 D02 Demo Legend

   Main Deck
   3 D02 Demo Card

   Rune Pool
   6 D02 Demo Rune
   ```

5. Open `/datos`, choose **Exportar colección JSON**, retain the test file temporarily, then import it and confirm the preview. Local ID collisions create non-overwriting imported copies.

Synthetic names deliberately remain unresolved: this proves review/preservation, not legality.

### Authentication and remote persistence

1. Open `/cuenta` → **Crear cuenta**. Register `d02-a-<timestamp>@example.invalid` with a new throwaway password of at least eight characters.
2. Follow the newest Mailpit confirmation link.
3. Visit `/cuenta/seguridad`; confirm **Identidad verificada en servidor**.
4. Open `/biblioteca`: remote mode must not mix in `D02 local edited`.
5. Create `D02 remote A`, reload, and confirm it persists.
6. Sign out: local decks return and `D02 remote A` disappears. Sign in again: the inverse occurs.

### Selective local transfer

As user A, open `/datos` and **Transferir colección local a esta cuenta**. Load the preview, keep `D02 local edited` selected, unselect another eligible deck, choose **Transferir 1 mazos**, review, then **Importar 1 mazos**. Confirm the remote deck exists. Sign out and confirm both local originals remain. On a later preview, the transferred ID/content is omitted or disabled, never overwritten.

### A/B isolation

Sign out; register and confirm `d02-b-<timestamp>@example.invalid`. User B must not see A's remote decks. Create/reload `D02 remote B`; then sign back in as A and verify only A's remote collection returns. The manual UI demonstrates the boundary; pgTAP/E2E additionally attempt direct cross-user access and rollback cases.

## Automated equivalent

With local Supabase and `.env.local` configured:

```powershell
supabase db reset
supabase test db
npm run build
$env:PLAYWRIGHT_PRODUCTION = '1'
npm run test:e2e
```

Approved baseline: 49/49 pgTAP and 18/18 authenticated E2E. `auth.spec.ts` covers registration/confirmation/login/logout/recovery. `remote-decks.spec.ts` covers remote CRUD, import/export, reload, second context, transfer, local preservation, API controls and A/B isolation. Run the README's local-mode rebuild for 13/13 with five Supabase-only skips.

## Cleanup

Stop Next with Ctrl+C, delete the synthetic download, run `supabase stop --no-backup`, remove `.env.local` in a disposable copy, and delete only the disposable browser profile. Never clear a normal profile containing a real local collection.

## Remote demo status

D03 now has a private GitHub repository, an active remote Supabase project and
a protected immutable Vercel Preview at
<https://riftbound-deck-manage-rlmeurtko-phsyquics-projects.vercel.app> for
commit `5055b565550546d3eccd655d269d1611b72a8844`. The URL reaches Vercel
Authentication when opened anonymously; no evaluator access path or private
demo-credential handoff is recorded. Do not share owner credentials.

The user has approved all Auth flows and they must not be repeated or changed.
The remaining deployed product matrix has not been recorded against this
Preview, so the local synthetic-data walkthrough above remains the supported
demonstration fallback. Riot authorization remains pending; neither the remote
infrastructure nor a screen share implies Riot approval.
