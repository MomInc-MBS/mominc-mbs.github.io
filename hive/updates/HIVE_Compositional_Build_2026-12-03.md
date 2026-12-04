---
id: HIVE-COMPOSITION-BUILD-2026-12-03
schema_version: "1.0"
title: "Compositional build: verified work, retained recipes and remaining blockers"
date: 2026-12-03
status: "partial engineering checkpoint; research correction and training blocked"
project: HIVE
artifact_type: evidence_report
---

# HIVE compositional build checkpoint — 3 December 2026

The existing candidate now runs model-directed work orders, persists recipes,
episodes and reusable procedures, and performs bounded recipe comparisons in
the same Store and supervisor. **This is a partial engineering checkpoint, not
completion of the integrated B1–B5 release.** Research fetched real evidence but
did not finish its task within the available allowance. Adapter training remains
blocked by explicit prerequisites.

The target remains `C:/hive-work/cmp`, branch `build/prototype`, based on
`afab2e6b26264c77b1523a9ba6b08600a0f718b7`, with canonical state in
`C:/hive-work/demo/c5d`. No alternate production runtime or model service was
created. The scheduled launcher is `HIVE-supervisor-c5d`.

## Observed operation

| Build increment | Result |
| --- | --- |
| B0 — reconcile | Original source, Store, model identity, ledger and explicit new allowance recorded. Historical usage preserved. |
| B1 — real local work | Coach and Gala audit/preview jobs verified using resident `openai/gpt-oss-20b`. The model saw rejected page audits and selected fuller CSS auditing. |
| B2 — persistent composition | Immutable recipe/episode/procedure artifacts, automatic family retrieval and later ordinary-request use verified across processes. |
| B3 — research | Real `gala.css` retrieval, hash and excerpts saved. Model selected an inadequate page audit; correction remains BLOCKED at the token reservation gate. Not accepted as a completed research-dependent task. |
| B4 — retained improvement | Original/changed-input deterministic comparisons passed with fewer calls/retries. A later ordinary request used the retained recipe with zero calls. Provisional, small-sample result; rollback exercised. |
| B5 — integrated operation | Same supervisor, durable checkpoint, resource admission, bounded idle work, status and rollback operate. Actual OBS profile ran alongside inference. Research completion and OpenGame native integration remain incomplete. |
| B6 — parameters | Four qualified examples from two input groups exported. Training not run: more independent data, a training environment, compatible trainable base/tokenizer/template, and serving/export support are required. Resolution tasks saved. |

Coach job `wo-ad237d1c0f915492` used seven model calls including one empty final
response, then delivered a verified audit and preview. It checkpointed at cursor
one; the completed step remained byte-for-byte and record-for-record unchanged
after scheduled supervisor restart. Gala `wo-89db87a1e7d696de` also verified.

Later request `wo-030ddb1c913e836d` used candidate recipe
`56d3c7ab85bc5ffeeea993e5243a6dac51d0069e616802609762b3c1fc40a32b`,
passed both observers and used zero inference calls. The request supplied no
internal recipe or skill ID. Its recipe was subsequently rolled back to the
preceding provisional version to verify recovery.

Research job `wo-0deb5bee1f306fa0` has source-supported evidence for `gala.css`,
SHA-256 `78b4a317385870d79c3c1493b04b1d9dcbb7b087c71c02a3136b2cb9d763c6ca`.
The live trials exposed empty final output, malformed research branches and a
hallucinated procedure citation. Schema-constrained output and semantic
validation now reject these before execution and preserve charged attempts.
Required research cannot be skipped; saved reads survive resume. This does not
turn the blocked research job into a success.

The preview ZIPs preserve supported files from the selected folders. Their
audits accurately report shared references outside those folders. They are not
claimed to be standalone offline sites or visually certified deployments.

## Resources and consolidation

Ian authorized 120,000 development tokens, up to 12 Codex worker dispatches,
30 minutes of local validation, at most 24,000 runtime tokens and $0 additional
paid API spend. Five Codex Sol dispatches were used; Ruflo's heuristic/default
recommendations and the authorized Codex substitution were recorded. Exact
development-token telemetry is unavailable and no remainder is invented.

The local window ran from 04:25:27 to 04:55:27 UTC on 4 December (3 December
Pacific). Recorded use is **27 provider calls, 22,960 tokens and 210.357 active
seconds**, including **10,425 tokens from older queued source jobs**. The
remaining 1,040 tokens could not cover the next complete reservation. Historical
usage was not reset. A failed pre-dispatch attempt was initially conservatively
charged; its released spend reservation and absent request log justified one
append-only reconciliation. That reservation was never sent to the model.

The day-five attempt slots were set within the unchanged 256-attempt campaign
ceiling; the independently enforced 24,000-token and 30-minute authorization did
not increase. New background source jobs retain their background classification
and are capped at a 10% share. Paid APIs remain blocked.

The actual “Bestiary Studio Part 2” OBS profile was loaded at 1920×1080/30fps,
with its existing scene/browser workload. The first admission sample measured
13,234/16,303 MiB GPU residency, 10,457 MiB available RAM and 3,730 MiB free disk.
No recording or streaming throughput test is claimed. The validation-owned OBS
process was closed afterward; the resident inference model was preserved.

Sprite and Tub Flight consumers now use canonical work orders through the new
staged consumer. Real exact-RGBA previews and a five-second editable HTML/MP4
capture passed reopened checks. The duplicate staged HIVE runtime requirement
was retired for those consumers. The measured dependency reduction is
1,722,645 bytes (0.186738%) including shared runtime dependencies; no files were
deleted and no reclaimed-space claim is made. Original staging and historical
evidence remain intact. OpenGame's native endpoint/project connection is still
unverified.

## Verification and next action

The final focused regression passed **149 tests, with one optional backend
test skipped**. Both final Tester Army CLI journeys passed. Their reports
accompany this checkpoint. CLI checks exercise checkpoint/resume, automatic comparison,
later use, rollback and the existing work-order journey. Simulated decisions in
unit tests remain separate from the real-provider evidence above.

Use [the runbook](/hive/implementation/composition-20261203/COMPOSITION_RUNBOOK.md) for normal requests and resource
status. The next runtime task is to resume the saved research correction under
a new explicitly authorized allowance. The current window never renews itself.
Training prerequisites remain queued. No parameter-learning improvement,
general intelligence gain, host reboot or physical-device result is claimed.

Implementation reference: LM Studio's documented
[schema-constrained response format](https://github.com/lmstudio-ai/docs/blob/main/1_developer/3_openai-compat/structured-output.md).
The local endpoint, response format and actual model artifact were tested here;
API documentation alone is not the acceptance evidence.

## Source and evidence

Source commit: `0c1dfbb2bfc9b15e79e1c46c6935912c4233cfcf`. The exported source passed 36 focused checks.

- [Source snapshot](/hive/downloads/HIVE_Composition_Source_0c1dfbb.zip) (42,764,500 bytes; SHA-256 `75f49397000ae8926d6565e524c00a2157916650a03f99bdac20cacb90584c7b`).
- [Publication manifest](/hive/implementation/composition-20261203-publication.json).
- [Acceptance evidence](/hive/implementation/composition-20261203/acceptance.json), [resource ledger](/hive/implementation/composition-20261203/resources.json), [consolidation evidence](/hive/implementation/composition-20261203/consolidation.json).
- [Final regression report](/hive/implementation/composition-20261203/checks.xml), [exported-source checks](/hive/implementation/composition-20261203/exported-checks.xml), [CLI journeys](/hive/implementation/composition-20261203/e2e-report.json).
- [Build brief](/hive/implementation/composition-20261203/HIVE_Compositional_Intelligence_Build_Path_2026-12-03.md), [operator runbook](/hive/implementation/composition-20261203/COMPOSITION_RUNBOOK.md).
- [Coach preview ZIP](/hive/downloads/HIVE_Composition_Coach_Preview_20261203.zip) and [audit](/hive/implementation/composition-20261203/coach-audit.md).
- [Gala preview ZIP](/hive/downloads/HIVE_Composition_Gala_Preview_20261203.zip) and [audit](/hive/implementation/composition-20261203/gala-audit.md).
- [Later preview ZIP](/hive/downloads/HIVE_Composition_Later_Preview_20261203.zip) and [audit](/hive/implementation/composition-20261203/later-audit.md).
