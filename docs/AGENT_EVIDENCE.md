# AI agent workflow: verifiable evidence

This summarizes repository evidence; it is not a transcript and invents no conversations or executions. Detailed commands, participants, defects, reviews and commits remain in linked task records.

## Roles and configuration

| Role | Responsibility | Evidence |
| --- | --- | --- |
| Orchestrator | Scope, criteria, delegation, discrepancy resolution, closure after independent PASS | [`AGENTS.md`](../AGENTS.md) |
| Develop | Read both guides, implement delegated scope, run checks, report without self-approval | [instructions](agents/develop.md), [native config](../.codex/agents/develop.toml) |
| Testing | Inspect independently, execute checks, return PASS/FAIL/BLOCKED, never repair functional code | [instructions](agents/testing.md), [native config](../.codex/agents/testing.toml) |

The native configs contain distinct `RIFTBOUND_DEVELOP_V1` and `RIFTBOUND_TESTING_V1` markers. On FAIL, the defect returns to Develop and Testing reviews the new diff/affected checks. Agent-run records name real task paths and outcomes rather than inferring execution from files.

## A02: native loading

[`A02`](agent-runs/A02.md) first recorded BLOCKED because roles created during an active session were not retroactively loaded. In a new session, real native `/root/develop` and `/root/testing` roles each observed their marker and read required files. Testing checked Codex 0.153.0, stable `multi_agent`, configuration and clean Git before PASS.

Configuration commit: `0dd8612`. Approval-record commit: `b984ebd`. This proves loading/execution, not merely TOML presence.

## Concrete independent reviews

### C04: FAIL, correction, revalidation

[`C04`](agent-runs/C04.md) names initial Testing `/root/c04_testing`, Develop `/root/c04_develop` plus `/root/c04_develop_cache`, and final Testing `/root/c04_testing_final`.

Testing confirmed existing RLS, then returned FAIL for a reproducible authenticated cross-origin write plus insufficient defensive limits, an A→B request race and cookie-hardening gaps. Develop added origin/type/size guards, shared TypeScript/PostgreSQL limits, identity-bound cancellation, cookie controls and regressions. A later `Vary` concern was resolved by demonstrating Next App Router behavior while retaining effective `private, no-store`. Final Testing returned PASS with 86 unit, 44 pgTAP and 17 authenticated E2E tests.

Implementation: `38d06a9`; closure: `bf67d19`.

### C05: PASS without inventing a Testing failure

[`C05`](agent-runs/C05.md) names Develop `/root/c05_develop` and Testing `/root/c05_testing`. Develop corrected summary retention, timestamp-equivalent duplicate fingerprints and an ambiguous E2E selector before handoff. Testing found no additional reproducible defect and returned PASS after verifying selective transfer, no overwrite, rollback, identity changes, IndexedDB preservation, accessibility and both modes.

No FAIL→fix cycle is claimed because none occurred in Testing. Implementation: `8d8e542`; closure: `71f3a05`.

### D01: CI log credentials detected and fixed

[`D01`](agent-runs/D01.md) names Orchestrator `/root`, Develop `/root/d01_develop`, and Testing `/root/d01_testing`. Testing reproduced workflow commands in an isolated checkout and got green functional suites, but returned FAIL because `supabase start` printed ephemeral local `SERVICE_ROLE_KEY`, `JWT_SECRET` and `SECRET_KEY` into logs.

Develop changed `start/status/stop` to capture credential-bearing output in temporary files removed by traps; only the publishable key is extracted, validated and masked. Testing exercised success, failure, cleanup and synthetic secret-output failure, then returned PASS while justifiably reusing the unaffected functional run.

Initial implementation: `0b644e5`; correction: `b6d2a4d`; closure: `9fe9b92`. The record explicitly says remote GitHub Actions remains pending D03.

## Approval and evidence boundaries

A task closes only when required criteria have evidence, applicable checks pass, no critical/high defect remains, and independent Testing returns PASS. The Orchestrator—not Develop—updates progress and closure evidence. Failed/blocked reviews remain visible.

Directly checkable evidence includes role configuration/instructions, Git hashes/diffs, tests and `docs/agent-runs/`. At D02 there is no evidence for remote CI, deployment, a remote Supabase project or demo account; all remain pending D03.
