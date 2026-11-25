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
| Free remote Supabase project operating | D03 | No remote project |
| Remote persistence beyond original browser context | Local | C03 second-context E2E; deployed-device check D03 |
| Ownership, isolation and negative RLS tests | Verified locally | [C04 matrix](agent-runs/C04.md), pgTAP/E2E |
| Client + server/database structural validation | Verified | Shared validation + SQL limits; legality is excluded |
| Private delivery of demo credentials | D03 | No remote credentials exist |
| Synthetic demo data/account | Local; remote D03 | [Demo](DEMO.md), `supabase/seed.sql` |
| Evaluator-accessible GitHub repository | D03 | Not published |
| No secrets in files/history/artifacts | Verified locally through D01 | [D01](agent-runs/D01.md); remote artifacts pending |
| Non-sensitive `.env.example` | Verified | `.env.example` |
| CI workflow locally reproduced | Local | `.github/workflows/ci.yml`, [D01](agent-runs/D01.md) |
| Remote CI green for delivered commit | D03 | No Actions run |
| Regression/E2E suites approved | Verified at D01 | 90 unit, 49 pgTAP, 18 auth E2E, 13 local + 5 skips |
| Import/export and local collection preservation | Verified | [C05](agent-runs/C05.md) and E2E |
| Professional README/architecture/demo | D02 implementation; independent review pending | [README](../README.md), [architecture](ARCHITECTURE.md), [demo](DEMO.md) |
| Real agent-flow documentation | D02 implementation; independent review pending | [Agent evidence](AGENT_EVIDENCE.md) |
| Free deployment and definitive URL | D03 | No deployment/URL |
| Incognito production access | D03 | Requires deployment |
| Production login/remote CRUD | D03 | Locally verified only |
| Production OCR/images | D03 | Verified with local `next start`, not deployed |
| Free database active before evaluation | D03 | Requires availability check |
| Final mobile/desktop/keyboard review | Later/final delivery | Desktop automation and selected accessibility exist; full review not claimed |
| Drafts not presented as legal decks | Verified | UI/docs preserve review status; legality validator remains future work |

## Executed, inspected, pending

- **Executed before D02 and reused as approved evidence:** D01 isolated installation, checks, 90 unit, 49 pgTAP, 18 authenticated E2E, 13 local E2E and five justified skips.
- **Inspected/updated during D02:** commands, routes/services/configuration, architecture boundaries, demo steps, agent configs/records, references and this mapping.
- **Pending D02 independent Testing:** follow README from an isolated copy, execute commands/demo, verify architecture, links and absence of secrets/PII, then issue PASS/FAIL/BLOCKED.
- **Pending D03:** GitHub publication, remote Actions, Supabase/Vercel, private demo credentials, public/incognito smoke tests and deployed-resource verification.
