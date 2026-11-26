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
| Free remote Supabase project operating | D03 pending external auth | Ordered setup and verification in [D03 delivery](D03_DELIVERY.md) |
| Remote persistence beyond original browser context | Local | C03 second-context E2E; deployed-device check D03 |
| Ownership, isolation and negative RLS tests | Verified locally | [C04 matrix](agent-runs/C04.md), pgTAP/E2E |
| Client + server/database structural validation | Verified | Shared validation + SQL limits; legality is excluded |
| Private delivery of demo credentials | D03 | No remote credentials exist |
| Synthetic demo data/account | Local; remote D03 | [Demo](DEMO.md), `supabase/seed.sql` |
| Evaluator-accessible GitHub repository | D03 pending external auth | Private GitHub Free setup prepared; not published |
| No secrets in files/history/artifacts | Verified locally through D01 | [D01](agent-runs/D01.md); remote artifacts pending |
| Non-sensitive `.env.example` | Verified | `.env.example` |
| CI workflow locally reproduced | Local | `.github/workflows/ci.yml`, [D01](agent-runs/D01.md) |
| Remote CI green for delivered commit | D03 | No Actions run |
| Regression/E2E suites approved | Verified at D01 | 90 unit, 49 pgTAP, 18 auth E2E, 13 local + 5 skips |
| Import/export and local collection preservation | Verified | [C05](agent-runs/C05.md) and E2E |
| Professional README/architecture/demo | Verified | [README](../README.md), [architecture](ARCHITECTURE.md), [demo](DEMO.md), [D02](agent-runs/D02.md) |
| Real agent-flow documentation | Verified | [Agent evidence](AGENT_EVIDENCE.md), [D02](agent-runs/D02.md) |
| Free deployment and definitive URL | D03 pending external auth | Protected-preview approach assessed; no deployment/URL yet |
| Incognito production access | D03 | Requires deployment |
| Production login/remote CRUD | D03 | Locally verified only |
| Production OCR/images | D03 | Verified with local `next start`, not deployed |
| Free database active before evaluation | D03 | Requires availability check |
| Final mobile/desktop/keyboard review | Later/final delivery | Desktop automation and selected accessibility exist; full review not claimed |
| Drafts not presented as legal decks | Verified | UI/docs preserve review status; legality validator remains future work |
| Riot license / app-specific API key | Pending, separate from technical delivery | None verified and no Riot approval claimed; see [legal status](LEGAL.md) |
| OCR third-party licenses | Local; D03 review pending | [Notices](../THIRD_PARTY_NOTICES.md) copied beside generated OCR resources |
| RiftHunt access terms | Local; D03 review pending | Fixed same-origin handlers, daily shared cache, identifying User-Agent and defensive limits |

## Executed, inspected, pending

- **Executed independently in D02:** isolated `npm ci`, lint, typecheck, 90 unit tests, two production builds, 49 pgTAP, 18 authenticated E2E, 13 local E2E and five justified skips.
- **Inspected and approved during D02:** commands, routes/services/configuration, architecture boundaries, demo steps, agent configs/records, references, links, hashes and absence of secrets/PII.
- **D03 local preparation:** history/privacy sanitation is approved; the provider-withdrawal switch and ordered remote runbook await independent review.
- **Pending external execution:** GitHub publication, remote Actions, Supabase/Vercel authentication and deployed checks require the owner's authenticated authorization. Riot authorization remains a separate pending legal status.
