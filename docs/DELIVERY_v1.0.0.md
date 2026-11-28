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

## Decisions requiring owner authorization before publication

The requested delivery calls for an evaluator-accessible Production URL in an
incognito browser, with no Vercel Authentication. This is a different posture
from the existing protected Preview and makes the application reachable by the
public internet. Choose and record all of the following before any publication:

1. **Repository access:** make the repository public, or keep it private and
   invite each named Speed Paradigm evaluator as a read-only collaborator. The
   latter is the least-public option; either one satisfies evaluator access
   only after the evaluator confirms it.
2. **Production deployment:** promote the exact CI-green v1.0.0 SHA to Vercel
   Production, remove/disable Vercel Authentication for the Production URL,
   and confirm that no other deployment-protection rule intercepts an
   incognito request. The existing protected Preview cannot satisfy this
   requirement.
3. **Card provider:** retain `NEXT_PUBLIC_CARD_PROVIDER_ENABLED=true` only if
   the owner accepts the recorded pending-Riot risk. Otherwise deploy with it
   set to `false`: the application and stored local decks remain usable, while
   new catalogue and image retrieval is disabled. This reversible switch is
   not a substitute for Riot authorization.
4. **Evaluation account:** authorize creation of one dedicated Supabase Auth
   account with a non-personal mailbox, a unique password, and synthetic decks
   only. Deliver its credentials through a password manager or another
   separately agreed secure channel, never through Git, Vercel variables,
   commits, CI logs, or this document.

## Pending owner actions — do not execute without authorization

1. **Repository access:** apply the recorded public-versus-private decision;
   if private, invite the named evaluator as a GitHub collaborator (least
   privilege), confirm acceptance, and provide the repository URL.
2. **Synthetic evaluation account:** provision a dedicated remote account only
   after confirming the approved Supabase project and evaluation window. Use a
   unique non-personal mailbox and synthetic decks; share credentials only out
   of band. No credentials, password, personal account, or evaluator account
   are recorded here.
3. **Definitive Vercel production:** follow the applicable production steps in
   the [D03 runbook](D03_DELIVERY.md), using the exact CI-green final SHA. It
   requires owner login, Production environment review, removal of Vercel
   Authentication for that production URL, and an incognito verification. It
   must not be done merely by sharing the current protected Preview.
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
3. the public Vercel Production URL for the final SHA, confirmation that it
   has no Vercel Authentication or other deployment gate, and a successful
   fresh-incognito check of the completed deployed matrix;
4. dedicated synthetic-account handoff channel and confirmation that the
   evaluator can sign in with it;
5. the continuing Riot-pending legal status.

A protected Preview or a local/demo route may support troubleshooting, but is
not a substitute for this definitive-delivery requirement.
