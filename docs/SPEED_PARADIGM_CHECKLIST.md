# Speed Paradigm delivery checklist

Status: **verified** means an approved record contains independent evidence; **local** means locally reproduced but remote delivery remains; **D03** requires authorized publication/infrastructure; **later** is outside this delivery phase. This maps `AUDITORIA_Y_PLAN_RIFTBOUND.txt`, not an unseen external brief.

| Requirement | Status | Evidence / boundary |
| --- | --- | --- |
| Next.js application and production build | Verified | [B01](agent-runs/B01.md), [D01](agent-runs/D01.md) |
| Node/npm versions pinned/documented | Verified | `package.json`, [README](../README.md) |
| Orchestrator, separate Develop/Testing instructions | Verified | [`AGENTS.md`](../AGENTS.md), [role docs](agents/) |
| Native roles loaded; real delegation/review | Verified | [A02](agent-runs/A02.md), [agent evidence](AGENT_EVIDENCE.md) |
| FAIL → correction → revalidation | Verified | [C04](agent-runs/C04.md), [D01](agent-runs/D01.md) |
| Testing does not repair reviewed functional code | Verified in records | Role rules and participants/diffs |
| Local Supabase from reproducible migrations | Verified | [Supabase](SUPABASE.md), 49 pgTAP |
| Free remote Supabase project operating | Verified | `ACTIVE_HEALTHY`; migrations, RLS, policies, RPC and key inventory independently inspected in [D03](agent-runs/D03.md) |
| Remote persistence beyond original browser context | Local; deployed matrix pending | C03 second-context E2E approved; no equivalent browser run recorded against the current Preview |
| Ownership, isolation and negative RLS tests | Verified locally | [C04 matrix](agent-runs/C04.md), pgTAP/E2E |
| Client + server/database structural validation | Verified | Shared validation + SQL limits; legality is excluded |
| Private delivery of demo credentials | Blocked | No evaluator credential/access channel is recorded; owner credentials must not be shared |
| Synthetic demo data/account | Local; remote access limited | [Demo](DEMO.md), `supabase/seed.sql`; remote account exists but is not an evaluator handoff |
| Evaluator-accessible GitHub repository | Limited | Repository is private and published; no evaluator collaborator/access confirmation is recorded |
| No secrets in files/history/artifacts | Verified | Local sanitation plus Actions and Vercel log inspection in [D03](agent-runs/D03.md) |
| Non-sensitive `.env.example` | Verified | `.env.example` |
| CI workflow locally reproduced | Local | `.github/workflows/ci.yml`, [D01](agent-runs/D01.md) |
| Remote CI green for final v1.0.0 commit | Pending | Historical evidence only: run `45993290937` SUCCESS for `5055b565550546d3eccd655d269d1611b72a8844`; the CI run for the final v1.0.0 SHA is still required before delivery. |
| Regression/E2E suites approved | Verified, with version-separated scope | D01 delivery baseline: 90 unit, 49 pgTAP, 18 auth E2E, 13 local + 5 skips. E06: 158 unit tests and focused legality tests; Auth/E2E were intentionally not repeated. |
| Import/export and local collection preservation | Verified | [C05](agent-runs/C05.md) and E2E |
| Professional README/architecture/demo | Verified | [README](../README.md), [architecture](ARCHITECTURE.md), [demo](DEMO.md), [D02](agent-runs/D02.md) |
| Real agent-flow documentation | Verified | [Agent evidence](AGENT_EVIDENCE.md), [D02](agent-runs/D02.md) |
| Free deployment and definitive URL | Verified with access limit | Protected Preview `https://riftbound-deck-manage-rlmeurtko-phsyquics-projects.vercel.app`, `READY`, no Production/alias/bypass |
| Incognito production access | Limited | Anonymous request reaches the Vercel SSO gate; evaluator access is not confirmed and no Production deployment exists |
| Production login/remote CRUD | Partial | Auth is approved by the user and excluded from retest; deployed remote CRUD matrix remains unrecorded |
| Production OCR/images | Pending deployed matrix | Locally approved; not exercised through the current protected Preview |
| Free database active before evaluation | Verified | Supabase reported `ACTIVE_HEALTHY` during independent read-only review |
| Final mobile/desktop/keyboard review | Later/final delivery | Desktop automation and selected accessibility exist; full review not claimed |
| Drafts not presented as legal decks | Verified | UI/docs preserve review status; legality validator remains future work |
| Riot license / app-specific API key | Pending, separate from technical delivery | None verified and no Riot approval claimed; see [legal status](LEGAL.md) |
| OCR third-party licenses | Verified | [Notices](../THIRD_PARTY_NOTICES.md), 20/20 resources and notices approved during D03 sanitation |
| RiftHunt access terms | Verified technically; Riot pending | Fixed same-origin handlers, daily shared cache, identifying User-Agent and defensive limits approved; no Riot authorization inferred |

## Executed, inspected, pending

- **Executed independently in D02:** isolated `npm ci`, lint, typecheck, 90 unit tests, two production builds, 49 pgTAP, 18 authenticated E2E, 13 local E2E and five justified skips.
- **Inspected and approved during D02:** commands, routes/services/configuration, architecture boundaries, demo steps, agent configs/records, references, links, hashes and absence of secrets/PII.
- **D03 remote infrastructure:** GitHub private, Actions run `45993290937`, Supabase and the protected Vercel Preview are independently verified for commit `5055b565550546d3eccd655d269d1611b72a8844`.
- **Auth boundary:** the user approves registration, login, logout, recovery and redirects; these flows must not be repeated or modified. This is a user acceptance, not a newly executed Testing run.
- **Blocking delivery remainder:** the non-Auth deployed matrix and a workable evaluator-access/demo route remain unverified. Riot authorization remains a separate pending legal status. D03 and Phase D stay open. Phase E is closed and approved; F is not authorized.
