# Compositional work on the existing HIVE runtime

The checkout remains `C:/hive-work/cmp`, branch `build/prototype`. State, queue,
artifacts, leases and resources remain in `C:/hive-work/demo/c5d`. There is no
second scheduler or model service. The serving model is the approved resident
`openai/gpt-oss-20b` in LM Studio. No hosted fallback is enabled.

Add `composition` to an ordinary work order:

```json
{
  "goal": "Audit the selected public site's CSS dependencies and deliver a faithful preview",
  "input": "D:/path/to/authorized/public/site",
  "composition": {"mode": "local"},
  "steps": [{"capability": "site.audit"}, {"capability": "site.preview"}]
}
```

```powershell
$env:PYTHONPATH = 'C:/hive-work/cmp/src'
python -m hive --store C:/hive-work/demo/c5d work launch --contract order.json
python -m hive --store C:/hive-work/demo/c5d work status
python -m hive --store C:/hive-work/demo/c5d work inspect JOB
python -m hive --store C:/hive-work/demo/c5d work recipes
```

`local` asks the real model to propose authorized actions and interpret actual
observer results. A deterministic observer still decides acceptance. Model
output cannot change the brief, input, arguments, observer, limits or registry.
Schema-constrained replies include only admitted actions and retrieved procedure
IDs. Invalid replies remain charged and allow at most two bounded repairs;
uncertain in-flight calls require reconciliation and are never redispatched.

Recipes are immutable artifacts. Each terminal episode names its recipe,
contract, observations, decisions, actual use and retained update. Retrieval is
limited to three verified records from the same capability/registry family.
Unsupported citations cannot become learning claims. `mode: replay` can reuse
an applicable verified procedure without inference and still runs the observers.
Explicit `local` requests retain inference even when a replay candidate is active.

Optional mutable slots are `perspective` (`minimal_change`, `dependency_trace`,
`inspect_evidence`), smaller `limits`, and `reply_tokens` (64..1024). Only English
is enabled. The maximum ordinary job is ten calls, 24,000 combined tokens,
twelve tool actions, six source reads and two corrective cycles. The common
resource gate can stop it earlier. Output caps include reasoning tokens as
reported by the provider. Complete input plus schema and maximum output are
reserved before dispatch.

## Research

Add `research_sources: ["gala.css"]` (relative to the frozen input) or explicit
public HTTPS source URLs. Add `composition.require_research: true` when a fetched
source is a prerequisite. The proposer must then select a source and state its
missing-fact question before any body action. A local read cannot escape the
input or traverse links; network reads reject private addresses and cross-host
redirects. Reads are bounded to 256 KiB and a 15-second socket timeout.

Evidence records contain the source, content hash, date, question, supporting
passages and applicability. Small passages enter context; full records remain
available by artifact reference. Completed reads are reused on job resume.
Evidence-dependent procedures retain their sources across generations and are
excluded when the source changes or falls outside the current authorization.
Network evidence requires a fresh retrieval. Search discovery is unavailable;
direct authorized retrieval is implemented. A source-supported statement is
not automatically an operationally demonstrated result.

## Improvement, recovery and resource operation

```powershell
python -m hive --store C:/hive-work/demo/c5d work run --job JOB --max-steps 1
python -m hive --store C:/hive-work/demo/c5d work start --once
python -m hive --store C:/hive-work/demo/c5d work improve --job VERIFIED_JOB --input D:/changed/public/site
python -m hive --store C:/hive-work/demo/c5d work recipe-rollback FAMILY --reason 'observed regression'
python -m hive --store C:/hive-work/demo/c5d work adapter-plan
```

An improvement compares a proven deterministic procedure on original and changed
inputs through the ordinary queue. Both must pass unchanged observers and the
original input must use fewer attempts or calls. Activation is provisional,
with the preceding recipe retained for rollback. This small comparison does
not establish general model improvement. Automatic comparison currently covers
built-in nonresearch workflows only, at most two challengers per origin.

The same supervisor consolidates duplicate procedure references, expires
comparisons and may queue one eligible comparison when idle. It keeps processed
episodes and pair claims to avoid repeated submissions. Interrupted proposal
claims require explicit reconciliation. New background source jobs preserve
their background classification when queued and draw on a 10% token share.

Live admission measures GPU residency, free RAM and canonical-store disk space.
It reserves an estimated 512 MiB incremental request headroom plus 1 GiB GPU,
2 GiB RAM and 512 MiB disk reserve. Existing model/desktop allocations are counted
once. OBS excludes concurrent training. There is one heavy resource lease and
no automatic model swapping. Measurements are admission samples, not a peak
memory guarantee or recording-throughput certification.

`work validation-window --authorization-id ID --seconds N --tokens N --authority TEXT`
records an explicitly approved finite window without resetting historical usage.
The same ID cannot renew itself. Existing overall campaign ceilings and per-call
limits remain active. `work resources` reports the balance, desktop sample and
unresolved leases. The 3 December authorization expires at **2026-12-04 04:55:27 UTC**.
It does not authorize paid APIs. Development service usage telemetry remains
unavailable, so no exact development-token remainder is asserted.

`adapter-plan` exports only actions with matching settled live inference receipts
and accepted fixed observations. It splits by input lineage before augmentation,
records prerequisites and queues their resolution. It has not trained an adapter.
The serving GGUF is not treated as a trainable PEFT base. Training/serving adapter
identity must bind the base, tokenizer/template, dataset, modules, trainer and
provider. Missing compatible artifacts, training packages and serving support
remain explicit blockers.

## Existing MOM consumers

`configs/mom-work-tools.example.json` exposes the pinned owned sprite and Tub
Flight capture workers. The staged `current_workorders.py` consumer routes both
through this checkout and rejects the old staged HIVE runtime dependency. Only
frozen recipe contracts are admitted. Sprite observers reopen exact RGBA bytes;
capture observers decode the MP4 and compare trace and editable-project frames.
Original staging assets and historical evidence remain preserved. OpenGame native
service/project integration is still unresolved; the editable output is owned HTML.

These are bounded engineering capabilities. See the checkpoint evidence for
which connected live paths passed and which remain blocked.
