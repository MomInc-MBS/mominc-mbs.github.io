# HIVE observed work orders

The existing operator now accepts ordered tool work as well as source-editing
contracts. Both queues live in the existing SQLite Store and are drained by the
same supervisor. An exhausted or blocked order keeps its evidence while the next
job proceeds. Existing Android/source jobs keep their resource and visual gates.

On this workstation, use `C:/hive-work/cmp` (`build/prototype`) and the existing
`C:/hive-work/demo/c5d` store. Set `PYTHONPATH` to the checkout's `src` directory.
The accepted M2 bundle must already be imported for the inventory step:

```powershell
$env:PYTHONPATH = 'C:\hive-work\cmp\src'
python -m hive --store C:/hive-work/demo/c5d operator import
.\scripts\hive-work.cmd configs/work-order.example.json C:/hive-work/demo/c5d
```

That launch submits the example and drains the queue. If the scheduled supervisor
already owns the store, it receives the queued job; the second worker exits with
the owner's PID. `work launch --contract FILE --watch` keeps a foreground worker
watching the queue. No service is registered by submission or launch.

```powershell
python -m hive --store C:/hive-work/demo/c5d work status
python -m hive --store C:/hive-work/demo/c5d work inspect JOB_ID
python -m hive --store C:/hive-work/demo/c5d work workflows
python -m hive --store C:/hive-work/demo/c5d work reuse mom-site-preview D:/another/public/site
python -m hive --store C:/hive-work/demo/c5d work start --max-idle-s 0
```

A work order has `goal`, `input`, `steps` and optional `save_as`. Each step names a
`capability`, optional `args`, an optional initial `action`, and an `attempts`
budget (default three, maximum eight). Inputs are fingerprinted when submitted;
an edited input requires a new submission. Repeating an identical order is
idempotent. Maximums are twelve steps, 1,200 goal characters, 2,048 UTF-8 bytes
of arguments per step, 8,192 bytes per dispatch packet, and 1,800 active wall
seconds (default 600). Inputs and outputs are bounded to 4,096 files / 128 MiB.

The first `site.audit` action checks `index.html`. If linked stylesheet coverage
is missing, the observer rejects it and the mind selects `styles`. The accepted
`audit.md` and `audit.json` explicitly report missing and out-of-scope references.
This is an audit, so a correctly reported missing asset is an accepted result.
Scope is the entry page, its inline CSS and one level of linked CSS `url()`;
there is no nested import, srcset, generated URL, external-site or visual check.

`hive.goal` calls the existing typed planner and signed/retained capability
registry. Its `args` include `deliverable` and optional relative `sources`
(default the input directory). The body writes `goal.json`. The observer checks
current admission eligibility, reopens the outputs and replays the goal through
the existing independent verifiers, within the order's remaining wall budget.
The example's inventory uses the existing retained M2 `convert` capability.

`site.preview` writes `preview.zip` from supported public web file types only.
The observer compares every archived path and byte with the selected input.
Hidden paths and links are refused/excluded; non-web files are excluded. Use an
already-public output directory, never a repository containing private data.
An archive's byte fidelity does not establish that the site is visually correct
or that references outside the selected directory will work when opened alone.

Each attempt has its own `output/workorders/JOB/step-N/attempt-N` directory.
The job records the goal, cursor, budget, compiled task packet, observer findings,
artifact pointers and hashes. A restart preserves accepted steps. An interrupted
attempt consumes its reserved time and attempt; it cannot silently replenish
either. Changed inputs, accepted artifacts or tool pins block the job.
Ordinary pause waits for the current bounded attempt; STOP prevents acceptance
of an interrupted adapter. `work retry JOB --reason TEXT` retains spent attempts
and completed steps; it does not reset a budget.

Only a fully accepted job retains its successful route. `save_as` makes that
sequence directly reusable after the first success. Two distinct successful
input manifests mark it `repeated-verified-sequence`. Without `save_as`, the
second success automatically creates a `workflow-<signature>` name. The next
input reuses the successful actions and undergoes all observers again. This
retains and parameterizes a working sequence; it does not generate new code or
claim model-weight learning.

## Operator-registered tools

Pass `--registry tools.json` to `work submit` or `work launch`. Each entry uses
the handoff's `file`, `expect`, `actions` (argument lists) and `verify` contract.
Commands run in the registry's directory; `{python}` resolves at registration.
The registry, referenced local files and resolved executable are hashed and
checked at dispatch. Built-in capabilities cannot be overridden. A verifier
returns `ok`, `discrepancy` and `facts` after reopening the declared artifact.

Body and verifier receive JSON on stdin with `goal`, `input`, `args`, `action`,
`expected`, `artifact`, `prior_artifacts`, `last_observation`, `previous_attempt`,
`attempt`, `remaining_attempts` and `remaining_s`. The last observation contains
the bounded discrepancy plus a pointer to full evidence. `can_revise: true`
allows the same action to revise its previous candidate. `repeat_safe: true`
declares that a crashed staged attempt can be retried; otherwise the job blocks
for inspection. `timeout_s` defaults to 60 and cannot exceed 300. Responses are
limited to 64 KiB. Process trees are terminated on time/output limits.

These are trusted operator tools with the local user's access, not a sandbox or
a way to admit model-generated code. Newly generated capabilities continue to
use `scripts/hive_admission.py` and its existing evaluation, signing, rollback
and revocation path. Adapters that invoke models must use HIVE's governed model
gateway and usage ledger. Opaque adapter costs are marked unknown; they are
never invented as zero. The built-in audit/inventory/ZIP path makes zero model
calls. `work status` reports accepted jobs and processed-token efficiency; the
ratio is undefined for zero-token runs.

For runtime updates, use the existing runbook's graceful pause, supervisor stop
and scheduled restart sequence. A submitted order does not hot-reload an already
running Python process.
