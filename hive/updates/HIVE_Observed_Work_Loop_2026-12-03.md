---
id: HIVE-OBSERVED-WORK-LOOP-2026-12-03
schema_version: "1.0"
title: "Observed work loop: real MOM delivery and workflow reuse after restart"
date: 2026-12-03
status: "real work loop verified; retained sequence reuse; no model-learning gain claim"
project: HIVE
artifact_type: evidence_report
---

# Observed work loop - 3 December 2026

**HIVE now accepts ordered tool jobs through its existing operator and supervisor. Two real MOM folders produced verified audits, inventories and preview ZIPs, with a scheduled Windows process restart between jobs.** The second job immediately reused the successful audit route. Both jobs used zero model calls.

This implements the next-build acceptance condition in the supplied prototype handoff. It continues the [function-first checkpoint](/hive/notes/FUNCTIONFIRST2/) in `C:/hive-work/cmp`, branch `build/prototype`, and the existing `c5d` Store. Source commit: `afab2e6b26264c77b1523a9ba6b08600a0f718b7`.

## The real deliveries

| Public input folder | Observed audit actions | Admitted inventory | Verified preview |
| --- | --- | --- | --- |
| coach-setup | `page` rejected for incomplete stylesheet coverage; `styles` accepted | 11 rows | 10 web files |
| gala | remembered `styles` accepted on the first attempt | 32 rows | 32 web files |

The inventory step calls the existing typed goal runner and admitted M2 `convert` capability. Its observer revalidates the current plan, reopens the outputs and replays their independent checks. The preview observer compares every ZIP path and byte with the selected folder. A separate acceptance read repeated the comparisons and checked each inventory row's path and size.

- Coach setup: [audit](/hive/implementation/work-loop-20261203/coach-setup-audit.md), [inventory](/hive/implementation/work-loop-20261203/coach-setup-inventory.json), [preview ZIP](/hive/downloads/MOM_coach_setup_Preview_20261203.zip).
- Gala: [audit](/hive/implementation/work-loop-20261203/gala-audit.md), [inventory](/hive/implementation/work-loop-20261203/gala-inventory.json), [preview ZIP](/hive/downloads/MOM_gala_Preview_20261203.zip).
- [Acceptance evidence](/hive/implementation/work-loop-20261203/acceptance.json): job IDs, actions, hashes, process IDs, workflow provenance and resource state.

These are folder exports. Both audits report references to shared assets outside the selected folder; Gala has several. Accurate missing-asset reporting completes an audit. Byte fidelity does not establish that a ZIP is a standalone offline site or visually correct. No MOM production assets were edited by these jobs.

## Recovery and retained automation

Jobs, attempts, observations and output hashes live in the existing SQLite Store. The observer's discrepancy and prior artifact become the next bounded attempt's inputs. A successful step survives worker rotation; changed inputs, accepted artifacts or registered tool pins block execution. Exhausted jobs keep their traces and allow the remaining queue to proceed.

The first scheduled worker used PID 30772. After a graceful stop and scheduled restart, PID 30788 processed the second input from the same Store. The `mom-site-preview` workflow now has two distinct successful inputs and `repeated-verified-sequence` provenance. A sequence without an operator-supplied name automatically receives a reusable workflow name after the second successful distinct input. Subsequent jobs use the remembered actions and still undergo the observers.

The initial `compare` folder lacked `index.html` and remains BLOCKED. Later jobs proceeded. Its generic missing-artifact error prompted a correction so final code preserves the observer's more specific missing-entry-page finding. This failure is included in the evidence.

Registered trusted adapters also support same-action rework. A subprocess fixture reopened its previous draft, consumed the discrepancy, revised the artifact and passed its verifier. That is a fixture result, separate from the two real MOM jobs. Executables and local scripts are pinned; process time, output size, attempt count and task packets are bounded. Interrupted opaque adapters retain unknown usage and interruption evidence.

## Run it

Use the existing state folder and checkout. The inventory step requires the already-admitted M2 bundle. Submission either starts a queue-draining worker or hands the job to the supervisor that already owns the Store.

```powershell
$env:PYTHONPATH = 'C:\hive-work\cmp\src'
.\scripts\hive-work.cmd configs/work-order.example.json C:/hive-work/demo/c5d
python -m hive --store C:/hive-work/demo/c5d work workflows
python -m hive --store C:/hive-work/demo/c5d work reuse mom-site-preview D:/another/public/site
```

The [work-order runbook](/hive/implementation/work-loop-20261203/WORK_ORDER_RUNBOOK.md) covers watch mode, adapter contracts, budgets, evidence and restart behavior. The scheduled supervisor has been restarted onto the final implementation and remains running.

## Verification and limits

The existing supervisor, source workflow and goal-runner regression run passed **85 checks**, including the initial new checks. Final work-order/site-tool checks passed **20**, and the exported source passed the same **20**. These overlap and are not added together. Tester Army 0.21.1 passed **two CLI journeys**, with zero model calls. [Focused results](/hive/implementation/work-loop-20261203/checks.xml), [exported-source results](/hive/implementation/work-loop-20261203/exported-checks.xml), [CLI report](/hive/implementation/work-loop-20261203/e2e-report.json).

The six prior source jobs retain their outcomes and visual gates. The resource envelope still has 3,249 calibration tokens and 374.521 active inference seconds, with no live or unknown leases. No grant, reset, new paid inference or capability admission occurred. Coding/review service costs are outside the zero-runtime-inference claim and remain unknown. With zero processed model tokens, accepted deliverables per 10,000 tokens has no defined value.

The mind is rule based. This checkpoint demonstrates execution, bounded recovery, route retention and parameterized workflow reuse. It does not demonstrate model-weight improvement, generated adapters, arbitrary-request planning or model-directed action selection. Audits cover the entry page and one level of CSS URL references; no `srcset`, nested imports, generated URLs, browser rendering, physical-phone test or host reboot is claimed.

## Source and provenance

[Download the public source checkpoint](/hive/downloads/HIVE_Work_Loop_Source_afab2e6.zip) (42,486,762 bytes, 1,376 tracked public files). SHA-256: `b571d1e916209b8ae4629bf950cf251ea354f53981d757b3fbdd9fbde05fec91`.

[Snapshot manifest](/hive/implementation/work-loop-20261203/SOURCE_SNAPSHOT_MANIFEST.json) and [publication manifest](/hive/implementation/work-loop-20261203-publication.json) bind the source, evidence and download bytes. Stores, private evaluator data and signing keys are excluded. The source export's established allowlist omits some historical laboratory assets; it is a source checkpoint, not a replacement general runtime release. Earlier accepted evidence and packaged-runtime pointers retain their original scope.
