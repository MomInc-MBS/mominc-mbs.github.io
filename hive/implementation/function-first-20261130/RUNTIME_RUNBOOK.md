# HIVE useful-work runtime: operator runbook (function-first B0-B8)

Store: `C:/hive-work/demo/c5d` (campaign c5d-20261128). `$env:PYTHONPATH = "C:\hive-work\cmp\src"`; every command is `python -m hive --store <store> work <op>`.

Current acceptance and accounting: [30 November continuation](FUNCTION_FIRST_CHECKPOINT.md).
Task `HIVE-supervisor-c5d` is registered and running on the supported host. A
scheduled process start, graceful stop and fresh scheduled start were observed;
this is not a host-reboot test. The canonical queue, limits and prior versions
persist. The real specialist remains COLLECTING_DATA and candidate regression
is resource-blocked. Registration alone or a dry run is not this evidence.

| Operation | Command | Behaviour |
| --- | --- | --- |
| Start/resume | `work start` (= `supervisor run`) | Loads the durable queue; resumes interrupted jobs (completed steps kept); refuses with the owner's pid if another live supervisor holds the store. Prerequisite shown as a blocker: LM Studio with `openai/gpt-oss-20b` loaded on :1234. Unattended: `scripts/Register-HiveSupervisor.ps1 -Register` (Task Scheduler, same launcher as the campaign). |
| Submit | `work submit --contract job.json` | One typed contract (repository + revision, allowed files, regions, behaviour assertions, existing checks, artifact contract, limits). Same contract = same job id: no duplicate. |
| Run now | `work run --job <id>` | Drives one job in this process (fenced against the supervisor by the job lease). Without `--job` one supervisor step. |
| Status | `work status [job]` | Jobs, current step, blocker + next action, remaining resources. |
| Inspect | `work inspect <job>` | Patch, rollback patch, preview, evidence/episode refs, task directory. |
| Pause/resume | `work pause` / `work resume` | Checkpoints at the next step boundary (`PAUSED`); reservations, counters and completed steps persist. |
| Idle work | `work idle` | One maintenance cycle through the same lease gate; yields while a job is waiting. |
| Roll back | `work rollback <job> --reason ...` | Verifies the reverse patch restores the original bytes, marks `ROLLED_BACK`. (A skill/model rollback stays `operator rollback`.) |
| Resources | `work resources` / `work grant --authority ...` | Envelope, usage, live/unknown leases, throughput. Only an explicit grant raises a ceiling. |
| Visual gate | `work visual JOB` / `work visual JOB --receipt FILE` | A job whose contract REQUIRES a visual result stops at `AWAITING_CHECK` (outcome PROVISIONAL, nothing captured). `work visual JOB` prints what the receipt must bind (patch + APK + evidence hashes, receipt template); the parent files a receipt with real png/jpg screenshots from an emulator/device. PASS verifies the job and only then captures the episode; FAIL fails it (failure episode, never a VERIFIED capture). |
| Reclassify | `work reclassify JOB --by WHO --reason ...` | Append-only correction of a job wrongly marked VERIFIED without its visual result (correction record, skill retired pending the visual). |
| Skill transfer | `work skill-run --contract FILE [--skill ID]` | Retrieve + select + INVOKE a retained skill (`execute_skill`) for a current contract; refused (0 model calls) while a job named in `after_jobs`/`base_patch.from_job` is not VERIFIED. |
| Migrate accounting | `work resources-migrate [--import SCRATCH_STORE]` | One-time, idempotent: canonical store -> amendment v2, scratch usage imported (actual vs stub split). |

## Job states and the concrete next action
- `PREPARATION_REPAIRABLE`: missing file/asset/executable/revision, or the packet is over 4096 input tokens. Nothing was sent; the blocker lists the items. Repair, then `work run` again (preparation is re-checked). Never clipped.
- `BLOCKED` kinds: `resource` (envelope/lease: wait for the live lease or ask for a `work grant`), `model` (gateway refused / model not loaded: load it; no hosted fallback), `model-timeout` (lease settled at worst case; run again = new operation key + lease), `tool` / `tool-timeout` (executable missing / check exceeded the timeout bounded by the 30-minute work lease).
- `NEEDS_RECONCILIATION`: a step died mid-effect and neither receipt nor planned pre/post state identifies the result. Inspect the task directory, then `work reconcile <job> --step <s> --accept|--redo`.
- `FAILED`: unexpected error or no verified change after the repair attempts. `work retry <job> --reason ...` re-queues after an infrastructure fix; a contract that cannot succeed needs a new contract.
- `DELIVERED` (outcome `VERIFIED`) only after the project's existing checks, the behaviour assertions and the boundary check (only allowed files changed) passed and the patch applied to a pristine copy and rolled back byte for byte.

## Safe supervisor restart (the running loop keeps old code in memory)
1. `work pause`, wait for `work status` to show no RUNNING job; 2. `supervisor stop` (control flag; the loop exits and the launcher logs EXIT); 3. start `build\campaign-5d\ops\run-supervisor.cmd` (or the scheduled task). Never kill by image name.

Delivery lands in `<workdir_root>/<job>/deliver/` (change.patch, rollback.patch, final/, preview/, README.md, manifest.json). The source repository is never modified; only the overseer commits/applies.

## Accounting (A2)
All live leases (inference, training, maintenance) and every Model dispatch book in ONE store, C:/hive-work/demo/c5d (configs/resource_amendment.json `accounting`), whichever store the caller holds; copies/scratch stores never replenish. Calibration = <=900 active s AND <=32768 combined new tokens, never renewed; a grant is bounded by the campaign's carried token headroom and the wall-clock left in the window. Stub tests use explicit fixture accounting (HIVE_RESOURCE_FIXTURE=1 / fixture=True) on their own store; fixture mode refuses live LM Studio calls.

The separate campaign attempt ledger and other original limits remain in force.
The amendment replaces only the four-improvements-per-day and two-per-incumbent
quotas. No automatic grant or renewal is available. Paid runtime dispatch remains
blocked while invoice accounting is unknown.

## Related source work without modifying the original repository

Pin the original repository revision and set `base_patch` to the first job's
verified, hash-bound patch. Include that job in `after_jobs`. Submission and
`work skill-run --contract FILE` preserve those fields and refuse with zero
model calls until the prerequisite is VERIFIED. The current related contract is
`build/function-first/jobs/alarm-banner-cutout-skill.contract.json` on this host.
The two earlier source jobs are provisional; neither supplies trusted skill
evidence until its required visual receipt passes.

## Safe fixture demonstration

`python scripts/learning_demo.py` creates a unique disposable fixture store and
uses a loopback stub for every editing call. It refuses existing populated paths
and the campaign store. Its specialist checkpoint and shadow decisions are
demonstration data, excluded from real campaign learning claims. It does not
replace the visual acceptance and related skill invocation on the real jobs.
