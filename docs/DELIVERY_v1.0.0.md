# Delivery summary — v1.0.0

Prepared for the Speed Paradigm technical assessment. This document prepares a
handoff; it does not publish, share, change visibility, create accounts, or
deploy anything.

## Release identity and approved scope

- Package version: `1.0.0`.
- Reference commit containing the approved application state: `413cf2bbb63e3fe8bc0b8790e2b0965cb8408e80`.
- The final delivery SHA must be recorded after committing this metadata and
  documentation-only preparation. No application code, dependency, migration,
  local data, or remote resource is changed by this preparation.
- Phases A, B, C, D01, D02 and E are approved. D03 infrastructure is partly
  verified but its evaluator-access and non-Auth deployed matrix remain open.
  Phase F is not authorized.

## Evaluator materials

- Repository: <https://github.com/Phsyquic/riftbound-deck-manage> (private).
- Existing protected Vercel Preview: <https://riftbound-deck-manage-rlmeurtko-phsyquics-projects.vercel.app>.
  It is not an evaluator-accessible production URL: it has Vercel
  Authentication, no Production target, alias, bypass, or confirmed evaluator
  route.
- Local installation, production build, test commands and limitations:
  [README](../README.md).
- Demo with synthetic content: [local demo](DEMO.md).
- Architecture: [ARCHITECTURE](ARCHITECTURE.md); Supabase schema and security:
  [SUPABASE](SUPABASE.md).
- Original requirements audit: [AUDITORIA_Y_PLAN_RIFTBOUND.txt](../AUDITORIA_Y_PLAN_RIFTBOUND.txt).
- Requirement status: [Speed Paradigm checklist](SPEED_PARADIGM_CHECKLIST.md).

The three requested agent Markdown files are:

- [AGENTS.md](../AGENTS.md) — Orchestrator;
- [docs/agents/develop.md](agents/develop.md) — Develop;
- [docs/agents/testing.md](agents/testing.md) — Testing.

Supporting evidence is indexed in [agent workflow evidence](AGENT_EVIDENCE.md)
and `docs/agent-runs/`.

## CI and testing status

The GitHub Actions workflow is [`.github/workflows/ci.yml`](../.github/workflows/ci.yml).
The latest recorded remote-success evidence is Actions run `45993290937` for
commit `5055b565550546d3eccd655d269d1611b72a8844`: 123 unit tests, 49 pgTAP,
18 authenticated E2E, and 13 local E2E with five expected Supabase-only skips.
It is evidence for that commit, not a claim that CI has already run for the
future v1.0.0 delivery SHA.

Approved evidence is version-separated: D01 records the full delivery matrix
(90 unit, 49 pgTAP, 18 authenticated E2E, 13 local E2E plus five expected
skips); E06 records 158/158 unit tests and 18/18 focused legality tests. Auth
flows must not be repeated or modified: their acceptance was supplied by the
owner. Before sending the assessment, the owner must confirm a successful CI
run for the final committed v1.0.0 SHA; no test has been run by this document
preparation.

## Pending owner actions — do not execute without authorization

1. **Private-repository access:** invite the named evaluator as a GitHub
   collaborator (least privilege), confirm acceptance, and provide the
   repository URL. Do not make the repository public without explicit owner
   authorization.
2. **Synthetic evaluation account:** provision a dedicated remote account only
   after confirming the approved Supabase project and evaluation window. Use a
   unique non-personal mailbox and synthetic decks; share credentials only out
   of band. No credentials, password, personal account, or evaluator account
   are recorded here.
3. **Definitive Vercel production:** follow the prepared
   [D03 runbook](D03_DELIVERY.md), using the exact CI-green final SHA. This
   requires owner login, Preview/Production environment review, deployment
   decision, and a confirmed evaluator access path. It must not be done merely
   by sharing the current protected Preview.
4. **Visibility/publication:** any public repository, public deployment,
   Production alias/custom domain, protection change, bypass link, evaluator
   invitation, or external credential sharing requires owner authorization.

## Riot status

**Pending.** No written Riot license, application-specific Riot API key, or
Riot approval has been verified. Technical CI or deployment does not grant
that authorization. Keep the notice and withdrawal procedure visible; see
[LEGAL.md](LEGAL.md) and the runbook's rollback section.

## Handoff checklist

Before the owner sends the assessment, record in the delivery message:

1. final v1.0.0 commit SHA and its successful CI run URL;
2. repository access confirmation for the named evaluator;
3. either confirmed protected-preview access plus the completed deployed
   matrix, or the agreed local/demo route and its limitation;
4. dedicated synthetic-account handoff channel, if remote login is required;
5. the continuing Riot-pending legal status.
