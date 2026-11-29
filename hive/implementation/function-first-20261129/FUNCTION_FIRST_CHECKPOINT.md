# HIVE function-first checkpoint ? 29 November 2026

Status: **PARTIAL ? awaiting visual acceptance**. Function complete: **no**.
MOM task accepted: **no**. Learning gain: **not demonstrated**.
Parameter-learning gain: **not demonstrated**. Compounding: **not evaluated**.

Campaign `c5d-20261128`, policy amendment `A1-resource-leases` v2. Active checkout
`C:/hive-work/cmp`, branch `build/prototype`; runtime store
`C:/hive-work/demo/c5d`. Code commit `312dae344f564acb4a7c0c45b474acd50c5e7905`. This report and its fixture exports
are a subsequent documentation commit. The local repository has no public Git
remote; the public source snapshot manifest identifies its exact export commit.

The two Claude coders implemented separate runtime and learning lanes, then each
completed a corrective pass. Codex integrated, reviewed, corrected cross-lane
behavior, reconciled historical usage and ran focused checks. Runtime inference
remained local through LM Studio `openai/gpt-oss-20b`; no hosted runtime request
or model swap was used. These engineering changes are teacher-assisted work.

## Ten required connections

| Connection | Evidence and current limit |
| --- | --- |
| Useful MOM work | Two real Android source jobs produced patches, APKs and rollback packages. Both remain `AWAITING_CHECK` / `PROVISIONAL`; visual acceptance is missing. |
| Reliable preparation | Complete, hashed source packets and diagnostics; central role limits, no silent clipping; one corrected-gateway live call settled in canonical accounting. |
| Executable memory | Versioned procedures capture only grounded accepted jobs. The real jobs' prematurely captured skills were retired by append-only correction. Fresh fixture capture works. |
| Local reuse | A fresh process invoked a fixture skill on a new repository. Real related skill invocation is blocked until visual acceptance of its source job. |
| Persistence | Job/step/candidate/artifact/lease records survive process restart in the existing Store; no second memory database. |
| Recovery | A real supervisor was interrupted during the related job's Gradle check; it resumed the original job, preserved five finished steps and made no duplicate editing call. |
| Adaptation | The retained extractor partial candidate has eight hash-checked single-hunk variants. A live local diagnostic selected one for normal checking; no promotion or quality verdict. |
| Sleep and cleanup | Fixture maintenance generated and rejected bounded candidates; cleanup quarantined two disposable items (43 bytes), protecting 147 referenced artifacts. Real cleanup dry run found nothing eligible. |
| Parameter learning | A stub-only fixture specialist trained, saved parameters and matched predictions after fresh-process load. Real c5d has zero accepted examples and remains `COLLECTING_DATA`. |
| Usable operation | CLI launch/submit/status/recovery/visual/skill-run commands and scheduler script exist. CLI e2e passes. Supervisor is stopped; scheduler not registered, unattended launch not accepted. |

## 1. Commit, launch and submission

See [runtime runbook](RUNTIME_RUNBOOK.md). On the supported host:

```powershell
cd C:/hive-work/cmp
$env:PYTHONPATH = "$PWD/src"
python -m hive --store C:/hive-work/demo/c5d work status
python -m hive --store C:/hive-work/demo/c5d work resources
python -m hive --store C:/hive-work/demo/c5d work submit --contract path/to/job.json
python -m hive --store C:/hive-work/demo/c5d work run --job <printed-job-id>
```

`work start` uses the durable supervisor. Existing unattended launcher:
`build/campaign-5d/ops/run-supervisor.cmd`; scheduler installer:
`scripts/Register-HiveSupervisor.ps1`. Neither is running at this checkpoint.
The same canonical store, campaign and finite allocation are required for live
work. A source download is not a new campaign or an inference grant.

## 2. MOM artifact and behavior evidence

Source: `D:/Repos/mom-alarm-2048`, clean `main` at
`80eaa4bbc7e6e5b63879d9b60452b4d6eaced2a4`. The bust collapse and menu scroll work
were already shipped, so the nominated remaining defect was the update-offer
banner hidden under the Android status bar. Only isolated source snapshots were
edited; the original app checkout is untouched.

- First job `sj-10b4b5a5cc5b`: top padding includes status-bar inset. Package:
  `D:/hive-source-jobs/sj-10b4b5a5cc5b/deliver/` (patch, reverse patch, final
  `MainActivity.kt`, APK, ordinary check evidence, manifest and README).
- Related development job `sj-206f16fc3b21`: side padding includes display-cutout
  inset. This is a derived development task. Its original run used the ordinary
  executor; it is not evidence of skill transfer. Package:
  `D:/hive-source-jobs/sj-206f16fc3b21/deliver/`.
- First APK SHA-256:
  `08279b06f73d7baff2edd061afe0e1ae4d7c2812b6fcb60468dd2bc525cbc44e`.
  Patch SHA-256:
  `8ff0c269002d556614edec1153c2a37ff5ff0e5399086d83e8ca43b0daebf380`.
- Real Gradle `--offline testDebugUnitTest assembleDebug`, allowed-file boundary,
  patch application to the pristine source and byte-exact rollback passed.
  Local evidence: `build/function-first/receipts/sj-10b4b5a5cc5b-evidence.json`
  and `sj-206f16fc3b21-evidence.json`.
- Visual outcome is unverified. The emulator is held by another thread's Device
  session. No unrelated session was reused or closed. A native banner probe was
  built under `build/function-first/qa/` but has not been installed or run.
  No screenshot is being represented as acceptance evidence.

The provisional artifact download is a review build, separate from the signed
app release feed. It has not been shipped as an accepted app update.

## 3. Executable skills and provenance

Real skills `sk-d5874fbcac51` and `sk-d08d72dae2a0` were retired pending visual
acceptance; original episodes and correction history remain. The source workflow
must pass the visual gate before producing a grounded trusted capture. The
related skill contract is
`build/function-first/jobs/alarm-banner-cutout-skill.contract.json`: original
revision plus a hash-bound base patch, with `after_jobs` dependency. The current
CLI refuses it without a model call while that dependency is provisional.

Fresh-process fixture invocation used `sk-8b0d07ed29a7` v1 in the explicitly
marked store `C:/hive-work/demo/b-learning-fixture-20261129T212748-ad467c`.
All editing calls in that demonstration were loopback stubs. Real, fixture,
stub, synthetic and bootstrap provenance remain distinct. Labels must be backed
by the Store's source-job/check records; infrastructure failures are not skill
faults, and ordinary-executor success does not establish a justified decline.

## 4. Restart and resume

`build/function-first/receipts/restart-demo.json` records the real interruption,
original job identity, completed steps, resumed check and continuous usage.
`build/function-first/receipts/cli-e2e/report.json` records the separate zero-model
CLI journey: queue, stop/resume, verification and byte restoration. Visual
reclassification is recorded in `A2-reclassify.json`; the old apparent VERIFIED
state in earlier receipts is superseded by the current provisional state.

## 5. Adaptation candidate

Existing experiment `d-ad51df7f5198b8d4f166` and improvement record
`skill/imp/cap-d-ad51df7f5198b8d4f166` are preserved in c5d. Eight single-hunk
variants compile and retain their hashes. The continuation hook
`discovery.open_improvement(..., continuation=...)` accepts only the stored,
validated lineage; it keeps the admitted incumbent as comparison baseline.

Operation `function-first:gateway-continuation-check:1` made one corrected-gateway
live curator call (1,038 input / 126 output tokens, 7.195 active seconds), selecting
`revert-hunk-3` as a proposal for the normal evaluator. Receipt:
`build/function-first/receipts/overseer-live-gateway.json`. Status remains
`AWAITING_CHECK`; no candidate was promoted. The existing discovery laboratory
budget remains exhausted and was not renewed. The older change-impact experiment
`d-6e355440f99eb3f8a626` remains `BUDGET_EXHAUSTED`, zero calls, with no duplicate.

## 6. Idle and cleanup

`build/function-first/receipts/B2_learning_demo_fixture.json` contains the actual
fixture maintenance and cleanup cycles. Candidates were rejected by their
regression gate; no promotion is claimed. The real store's cleanup dry run found
zero eligible items. Cleanup refuses active work/leases, rechecks reachability
under the write lock, restores newly referenced files and preserves active,
rollback and provenance chains. Fixture records are not real accepted work.

## 7. Dataset, specialist and load

Public fixture exports are linked here: [dataset manifest and examples](fixture-dataset.json),
[parameter checkpoint](fixture-checkpoint.json),
[training, reload and shadow receipt](fixture-training-receipt.json).
Dataset `6fe150b1b273b926` contains 16 stub examples (8 positive, 8 negative,
5 groups, no bootstrap). It was recovered from retained invocation records,
excluding post-training invocations; its version hash matches the original
checkpoint. Loss changed from 0.693147 to 0.208580, and fresh-process predictions
matched exactly. This is a mechanism demonstration, not a campaign gain.

The five later shadow receipts include four labelled cases: ranker **0/4**,
deterministic prior **4/4**, one unlabelled. Fixture grouped validation is not an
untouched held-out gain. Real c5d has zero accepted examples, no specialist
checkpoint, and needs 12 labels including four positives, four negatives and
three source groups. The deterministic prior remains authoritative.

The overseer also fixed activation ordering: future training saves the exact
versioned dataset and activates a new checkpoint only after its fresh-process
reload succeeds within the deadline. Reload mismatch/timeout keeps the prior.
Focused checks: 42 passed, one symlink-privilege skip.

## 8. Resources, spending and assistance

Current machine-readable aggregate: [checkpoint.json](checkpoint.json).
Raw local receipts: `build/function-first/receipts/overseer-current-status.json`,
`older-scratch-reconciliation.applied.json`, `B2_scratch_call_reconciliation.json`
and `build/function-first/CODING_USAGE.json`.

- Authorized campaign ceiling $500; protected verification allocation $125 and
  recovery allocation $50 preserved. Known Claude configured list-price estimate
  is $130.7223 (prior c5d $105.95 plus four implementation/correction sessions).
  **Invoice cost is unknown**; Codex overseer cost is not exposed and is not
  treated as zero. Paid runtime dispatch stays blocked. No settled dollar balance
  or billed cost per accepted task can be claimed.
- Canonical settled input/output: **189,429 / 36,104 tokens**, 474.189 active
  seconds against the new 900-second calibration; inherited historical usage is
  retained separately. Remaining calibration: **10,128 combined new tokens and
  425.811 active seconds**. Outer 8M input / 1M output ceilings remain.
- Zero live leases, unknown leases and outstanding reservations. No grants or
  renewals. Window ends `2026-12-02T19:48:24Z`.
- The intact campaign ledger has **76/256** dispatches used. Day 1 has **63/64**
  used: one dispatch remains that day. Future day caps and other limits remain.
- Deleted scratch-store history was not ignored: 42 surviving earlier source
  call receipts (9,534 input / 2,657 output tokens) were booked conservatively at
  340.207 seconds. Five earlier gateway-bypass calls were appended once to the
  existing hash-chained attempt ledger. No new inference or allowance resulted.
  Stub counters remain separate from actual local usage.
- The two Claude coders, two corrective passes and Codex integration are teacher
  assistance. Initial demo deletion and four direct scratch calls were corrected;
  the safe demo now refuses populated stores and uses stubs only. Packet hashes,
  actual/estimated counts and diagnostics are retained, but no efficiency gain or
  fully settled billed-context metric is claimed.

## 9. Verification and formal evaluation

Focused integration checks: **99 passed, 1 skipped**. After the training
activation fix, affected specialist/evidence/maintenance checks: **42 passed,
1 skipped**. These runs overlap and are not added together. The exact historical
G2 regression passed, and the adjacent continuation/qualification checks passed
46 tests. CLI e2e passed one journey, zero model calls. Local JUnit receipts:
`build/function-first/receipts/overseer-integrated-checks.xml` and
`overseer-training-activation.xml`. The skip requires Windows file-symlink
privilege. No formal learning comparison, full regression campaign, soak or
frontier-gain evaluation was started: the functional milestone is incomplete.

## 10. Next missing connection

Release the Android emulator from the other thread's Device session; install and
inspect the first job's APK, exercise the banner's visible tap target, and bind
real screenshots/measurements to the job's expected hashes. File the result with
`work visual sj-10b4b5a5cc5b --receipt FILE`. Only a passing visual receipt permits
trusted skill capture. Then run the related contract through `work skill-run`
in a fresh process under the same remaining allocation. Real varied episodes
are still required before c5d specialist training; a scheduler dry run and a
fixture checkpoint do not close those connections.
