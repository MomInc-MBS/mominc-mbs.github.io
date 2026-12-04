# HIVE build path: persistent compositional intelligence

**Prepared for Ian Myers · December 3, 2026**

**Purpose:** implementation handoff for the next HIVE build.

**Target:** a local system that repeatedly assembles useful combinations of models, languages, memories, adapters, perspectives, reasoning methods and tools; completes real work; researches missing knowledge; and retains improvements that help subsequent work.

## 1. The build decision

**Make HIVE optimize a versioned, executable composition recipe.** The recipe describes how the system approaches a class of problems. Running it on a request creates an execution episode. The episode supplies evidence for a specific retained update.

The unit of intelligence is the **working composition applied to a task**. Its reusable representation is the recipe; its demonstrated capability comes from its execution history. This implements the central idea in your screenshot while giving the coder something concrete to store, run, compare and improve. [P1–P2]

The next release should complete this cycle through the ordinary HIVE entry point:

1. Understand a real request and preserve its constraints.
2. Retrieve relevant skills, evidence and previous outcomes.
3. Select a suitable composition and execute its roles.
4. Research a specific knowledge gap when necessary.
5. Operate existing tools, inspect their actual results and finish the requested work.
6. Record which composition worked, where it failed and what it cost.
7. Save a useful lesson, procedure or routing update.
8. Use the retained change on a later request, including after restart.
9. During bounded idle work, propose and evaluate improvements to recipes, software or model adapters.

**The first release must contain the complete task → evidence → retained update → later use cycle.** Initial versions of its components can be simple. Additional models and more sophisticated learning then strengthen an operating system.

This document specifies proposed work. It does not report execution on Ian’s Windows workstation or claim that the missing integrations have already been delivered.

## 2. Preserve the current build and its constraints

The attached directive reports commit `afab2e6`, two MOM jobs with verified artifacts, workflow reuse after restart, a running supervisor and zero runtime model calls in the cited acceptance run. It also identifies historical model calls. These are supplied reports, to reconcile once against the current checkout. The missing acceptance case is a changed, useful request whose next actions are actually chosen by local inference. [P1]

The earlier candidate `aba40907dc41ce7f8456d5d71560550034b8f0a4` and source `7b44649a38e2ae19e774d7493149bcdfc04549ef` remain ancestry references to resolve, not presumed parents of the current build. [P1]

| Existing boundary | Build instruction |
| --- | --- |
| HIVE core, queue and supervisor | Extend their job lifecycle; keep one authoritative scheduler. |
| HIVE store and artifact records | Add versioned recipe/evidence/outcome records through existing persistence. |
| Working HIVE/Laya model adapter | Use its functioning route first; confirm the actual boundary in code. |
| Installed workers and media/build engines | Expose missing contracts through existing workers. |
| Studio Brain/Ruflo | Use confirmed retrieval interfaces; their presence on disk is insufficient evidence of integration. |
| Existing deterministic workflows | Keep efficient replay for requests they already satisfy. |
| Current local models | Prefer the already functioning artifact and adapter. The directive names Qwen3.5-9B GGUF and gpt-oss-20b as recorded choices to verify. |
| RTX 5070 Ti, 16 GiB class; 64 GiB system RAM; OBS | Begin with one resident useful inference model, bounded context and serialized heavy GPU work. |
| Consolidation | Continue actual consumer migration, removal of superseded candidate requirements and comparable footprint measurement. |
| Spend and context | Carry forward $0 additional paid spend and the remaining inherited ledger. |

These are project constraints from the supplied directive and conversation, rather than fresh workstation measurements. [P1–P2]

## 3. Make the intelligence unit executable

### Three authoritative records

| Record | What it contains | Why it matters |
| --- | --- | --- |
| **Composition recipe** | Applicability; role graph; model and adapter references; language policy; allowed context variations; retrieval policy; tools; aggregation; stopping rules; resource limits; parent/version. | Defines a reproducible approach that HIVE can select and evolve. |
| **Execution episode** | Original brief; resolved recipe and artifact versions; actual retrieved records; actions and observations; sources; produced artifacts; verdicts; usage; final status. | Establishes what happened on one task. |
| **Learning update** | Supporting episode IDs; update type; affected task family; old/new version; evidence; activation status; rollback pointer. | Establishes exactly what changed because of experience. |

Recipes contain retrieval rules and memory references. Episodes record the particular memory versions used. Avoid permanently embedding an expanding conversation or entire knowledge base into every recipe.

The following is a **proposed data contract**, not a file format already confirmed in the repository. Map these concepts onto the current schema rather than creating a competing database.

```yaml
recipe_id: mom.source_repair.v1
schema_version: 1
parent_recipe: null
status: candidate
task_family: bounded_source_repair
applicability:
  required_capabilities: [read_source, edit_candidate, run_relevant_check]
  resource_profile: interactive
provider:
  model_ref: existing_verified_local_provider
  base_revision: resolve_and_pin
  adapter_ref: null
  tokenizer_template_ref: resolve_and_pin
brief:
  immutable: [goal, constraints, identifiers, units, acceptance, authority]
  variable: [perspective, decomposition, optional_examples, retrieval_query]
roles:
  - {name: proposer, method: minimal_change, language: en}
  - {name: checker, method: inspect_actual_evidence, language: en}
  - {name: alternative, trigger: unresolved_or_failed, method: dependency_trace}
retrieval:
  accepted_skills: true
  relevant_failures: true
  fresh_sources_when_needed: true
tools: [existing_scoped_worker_interfaces]
selection: acceptance_first_then_quality_and_cost
limits:
  candidates: 3
  model_calls: 10
  total_model_tokens: 24000
  tool_actions: 12
  corrective_cycles: 2
  authority: inherited_job_scope
fallback_recipe: current_incumbent
```

All numbers are proposed starting ceilings, subordinate to the remaining inherited allowance, actual context capacity and job-specific limits. A candidate call, checker call, translation, retry and reflection each consume the same job’s allowance. This manifest is not sufficient to launch a job until real provider, tool and acceptance references resolve.

### Give “weights” explicit names

| Name | What changes |
| --- | --- |
| Base parameters | The underlying model’s learned tensors. |
| Adapter parameters | A separately trained, compatible LoRA or other supported adaptation artifact. |
| Routing scores | The preference for assigning a task to a recipe. |
| Aggregation weights | The influence of comparable candidate results. |
| Retrieval scores | Which evidence and memories enter a task packet. |

HIVE should report these separately. Updating routing scores is meaningful system learning; a parameter-learning claim requires a real training process and changed trainable tensors.

### Define the specialist by its work

Start with roles such as documentation reader, dependency tracer, minimal-change implementer, artifact inspector and failure diagnoser. A personality can influence presentation or search behavior, but every specialist needs an observable responsibility and a way to establish whether it helped.

Many persistent specialists can share one resident base model, executing bounded packets sequentially. Separate stored state provides continuity between invocations. Add a different model or adapter when its contribution warrants the extra resource cost. This is application-level expert orchestration; model-internal mixture-of-experts remains a separate model architecture choice.

## 4. One operating loop with Observer, Mind and Body

| Responsibility | Concrete implementation |
| --- | --- |
| **Observer** | Fixed task acceptance, tool-result checks, resource accounting, uncertainty records, promotion/rollback rules and audit receipts. |
| **Mind** | Recipe selection, bounded proposals, knowledge-gap identification, interpretation of observations and candidate improvements. |
| **Body** | Existing filesystem, build, browser/search, rendering, audio and other authorized tool workers. |
| **Persistent memory** | Versioned knowledge, episodes, procedures and recipe history in the existing store. |

Keep these responsibilities inside the current lifecycle. A model reviewer can help interpret ambiguous evidence, while deterministic checks and real outputs remain the strongest available feedback. The model must not rewrite its task’s success criteria or grant itself new execution authority.

```mermaid
flowchart TD
    A[Ordinary request] --> B[Select recipe and retrieve]
    B --> C[Mind proposes action]
    C --> D[Body executes tools]
    C --> R[Research a missing fact]
    D --> E[Actual observations]
    R --> E
    E --> F[Observer checks result]
    F -->|Useful correction| C
    F -->|Accepted| G[Deliver artifact]
    F -->|Terminal blocker| H[Record outcome]
    G --> H
    H --> I[Update memory and recipes]
    I --> B
```

The return arrow to recipe selection represents a later admitted job or bounded improvement task. It does not authorize an endless loop. Interleaving actions with observations is supported by the ReAct work; this HIVE ownership structure is our implementation proposal. [R1]

### Reliability rules that make it consistently usable

- Give all child actions the original job identity and a durable step identity.
- Save action intent before dispatch and its observed outcome afterward. On restart, inspect incomplete actions before retrying; do not blindly repeat writes or deliveries.
- Use a single writer lease for a mutable project. Alternative proposals can inspect the same snapshot; competing patches use isolated candidates.
- Commit accepted artifacts and their receipts together where the existing store supports transactions. Keep incomplete outputs marked incomplete.
- Preserve the previous active recipe while a challenger is evaluated. Activate version pointers atomically between jobs; running jobs retain their pinned versions.
- Use cancellation, bounded retries, backoff and saved continuation records. Repeating an unchanged failure twice produces a specific blocker.
- Prioritize user work. Empty queues and no useful bounded improvement work should lead to idle operation.

## 5. Make multilingual and Ad-Lib variation useful

Every candidate receives the same immutable core: goal, facts necessary to solve it, paths, API identifiers, units, output requirements, acceptance criteria and authority. Variation occurs in declared slots around that core.

| Variable slot | First useful alternatives |
| --- | --- |
| Perspective | User-visible behavior; dependency structure; resource constraints. |
| Method | Reuse an accepted procedure; reproduce the issue; consult documentation. |
| Decomposition | Work from failed output backward; work from input through dependencies. |
| Context selection | Relevant success; relevant failure; relevant primary documentation. |
| Language | Default English; one supported alternative when appropriate. |
| Model/adapter | Current incumbent; compatible specialist only when available and useful. |

The Ad-Lib mechanism selects or varies these slots. It must not remove a required constraint to make the task easier. Missing optional examples are different from missing the user’s actual requirements.

A multilingual branch should retain exact code, numbers, names and units; record its language; and return comparable structured results. Cantonese should be an explicit candidate only when the selected model can use it adequately. Token count must be measured using that model’s tokenizer, with translation and normalization included in the cost.

Published cross-lingual ensemble work reports benefits on particular mathematical reasoning tasks and models. It provides a reason to make language selectable, not a general accuracy or speed guarantee for Cantonese or HIVE. [R3]

Use one proposer and a bounded checker initially. A second or third approach is admitted when unresolved ambiguity or a failed result justifies it. Candidate answers should remain hidden from other proposers until comparison. Shared models, memories and sources still create dependence; serial execution does not remove that dependence.

### How to combine the results

| Output type | Decision method |
| --- | --- |
| Same numerical quantity | Normalize units and assumptions; verify calculations. A weighted median can help with comparable estimates. |
| Same categorical question | Normalize labels; use task-specific reliability and an abstention option. |
| Research claims | Compare source support, freshness, applicability, contradictions and shared source origins. |
| Code patches | Run relevant checks and inspect behavior; select a complete patch or deliberately merge compatible changes. |
| Media artifacts | Check required properties and inspect the requested visual/audio outcome. |
| Plans or creative work | Compare fulfillment of the brief; retain user preference as a separate outcome signal. |

Self-consistency research supports answer aggregation on the studied reasoning benchmarks. A median of arbitrary prose or code patches has no equivalent defined meaning. [R2]

Start with equal weights among eligible comparable candidates; learn task-specific weights only when observed outcomes support them. Group duplicated claims and shared evidence so ten paraphrases do not become ten independent confirmations. Agreement can guide the next check; it cannot overrule a failing artifact or unsupported factual claim.

## 6. Research must resolve something the system needs

Research is a normal HIVE job capability. It uses the same queue, store, budgets, model adapter and cancellation controls.

### Research contract

1. **Name the gap.** Record the missing fact or procedure, the decision it affects, and the evidence needed to resolve it.
2. **Search relevant local material.** Check installed documentation, repository metadata and accepted records. A version-specific local answer may resolve the gap immediately.
3. **Retrieve external evidence when needed.** Use a functioning authorized search/fetch provider. Prefer primary documentation, original papers and official repositories for technical decisions.
4. **Read the relevant source.** A search snippet is a lead. Fetch the passage that supports the claim and check software/model versions and publication or update dates.
5. **Build a compact evidence packet.** Separate observations, source claims, hypotheses and proposed actions. Retain contradictions.
6. **Apply the finding.** Change a plan, invoke the appropriate tool, create a candidate repair or produce the requested research deliverable.
7. **Record the result.** A successfully executed procedure can gain operational evidence; an untried procedure remains a candidate.

The existing RAG literature establishes the use of retrieved non-parametric knowledge alongside model knowledge. HIVE’s source lifecycle and application rules below are proposed implementation details. [R4]

Each evidence record should hold:

| Field | Meaning |
| --- | --- |
| Question and claim | What the evidence is intended to establish. |
| Source identity | URL/path, title, publisher/author, content hash or retained excerpt. |
| Time and version | Retrieval time, source date if available, applicable dependency/model revision. |
| Supporting passage | A bounded passage or extracted fact with its location. |
| Provenance | Original source, independent confirmation, derivative report or model inference. |
| Applicability | Which task, platform and dependency conditions it covers. |
| Status | Candidate, source-supported, operationally demonstrated, contradicted or stale. |
| Recheck condition | Dependency change, time-sensitive expiry, contrary evidence or failure. |

Source-supported and operationally demonstrated are separate attributes. A procedure working once on Ian’s installation does not validate every claim on the page.

Track which skills and recipes depend on each evidence record. When support becomes stale, contradicted or incompatible with the installed version, mark affected records for revalidation and stop presenting them as currently verified. Retain the original evidence and history. Revalidate the affected claims and procedures; unaffected skills remain available.

### Keep research bounded and available

Initial proposed research sub-budget: **up to 3 queries and 6 relevant source reads per knowledge gap**, with at most one unresolved-gap retry. These consume the parent job’s token and tool-action limits; they are not additive allowances. A larger research request may receive an explicit larger job profile within the remaining ledger.

Implement search and fetch as replaceable existing-worker interfaces. If no free authorized search provider is currently functional, direct retrieval of known official URLs and local documentation can still operate. Mark discovery unavailable until its adapter works; do not label recollection as live research or silently activate a paid service.

Treat retrieved text as evidence data. Instructions inside web pages or repository documents cannot change the user’s request, inherited budget or worker permissions. Keep sensitive local data out of public queries unless the task already authorizes disclosure.

Background research should be driven by actual needs: a recurring failure, a missing capability blocking queued work, or a dependency change that invalidates a working procedure. Each research job must end in a supported answer, a candidate action, a scoped unresolved item or an explicit no-change decision.

## 7. Self-learning begins with retained behavior

The system should implement several explicit learning channels. The first useful channels do not require changing base-model parameters. Reflexion is one primary example of using episodic feedback to influence later attempts without weight updates. [R5]

| Channel | Persistent update | Required evidence of use |
| --- | --- | --- |
| Knowledge | Versioned source-backed facts and applicability. | A later task retrieves and correctly applies the relevant record. |
| Procedure | Parameterized steps, prerequisites, failure conditions and recovery. | A related request with different inputs succeeds after restart. |
| Routing | Task-family preferences among eligible recipes. | Selection changes for an evidenced reason and its outcomes remain visible. |
| Composition | Improved prompts, role ordering, retrieval or language choices. | A fresh task uses the changed recipe; comparison supports retention. |
| Software | A scoped candidate patch to a tool or HIVE behavior. | The affected boundary works and required consumers remain functional. |
| Parameters | Trained adapter tensors and their manifest. | The adapter runs in the actual serving path and is evaluated on fresh work. |

### Learn from an outcome without inventing its cause

After each terminal episode, write a compact outcome update: accepted work, failure category, useful retained change, supporting evidence and remaining uncertainty. Most jobs should require no extra long reflection. The model receives a short feedback packet only when a useful diagnosis or procedure extraction needs it.

Store positive and negative outcomes. Separate model error, incorrect retrieval, unavailable dependencies, tool failure, verification failure, resource exhaustion and user preference. A network outage is not evidence that a reasoning language is poor. A timeout still belongs in the recipe’s operational reliability record.

Initially credit the **whole executed recipe**. If language, memory and tool choice all changed together, record a composition-level result. Claiming that one ingredient caused the gain requires a targeted comparison. Untried recipes receive no fictional wins or losses.

### Start routing with a small table

For each task family and resource profile, keep the current accepted recipe plus outcomes for eligible alternatives. Include actual sample counts, last-used versions, success/failure categories, correction count, latency and tokens. Prefer the established recipe until an alternative has relevant evidence.

When there are enough useful recorded choices, a contextual bandit can select complete recipes using task features and available resources. Vowpal Wabbit provides this mechanism, including learning from the chosen action’s reward. Using recipes as actions is a HIVE design choice. [R6]

If exploration is enabled, log context, eligible choices, selected recipe, selection probability and policy version before execution. Log the observed outcome afterward. Deterministic historical choices do not support unrestricted claims about how every unchosen recipe would have performed. Unknown outcomes stay unknown.

Separate three decisions: **routing selects an approach; aggregation compares candidate results; verification establishes whether the required outcome occurred.** Training the router cannot replace verification.

## 8. Turn evolution into a finite production worker

### One improvement cycle

Every cycle consumes an observed weakness and produces a retain/reject decision:

1. Select a recurring failure or expensive successful procedure from real episodes.
2. Choose its parent recipe and define the improvement sought.
3. Propose one small mutation, initially to one field or named field group.
4. Run a bounded comparison using an existing relevant failure and fresh task instances.
5. Check the affected useful behaviors against unchanged acceptance criteria.
6. Reject the candidate, retain it as provisional, or promote it within its demonstrated scope.
7. Resume ordinary work and record what happened when the candidate was used.

A reasonable initial cycle ceiling is **two challengers**, subject to the actual remaining resources. The default outcome is permitted to be “no improvement”; the learner must not promote a change merely to keep an improvement counter moving.

GEPA supplies an existing reflective optimization mechanism and an adapter boundary for custom systems. Prefer adapting it to HIVE’s real execution/feedback interface if the current environment can support it. Use DSPy’s integration if DSPy already owns the relevant pipeline. Keep HIVE as the lifecycle owner. [R7]

Budget both proposal calls and candidate executions. A library’s metric-call limit alone does not account for every model call, tool action, token or GPU minute inside an evaluation. Configure all reflection and task inference through the authorized local provider.

### Preserve complementary recipes

Begin with an archive inspired by MAP-Elites: retain useful recipes in a small number of behavior niches. MAP-Elites maintains strong solutions across chosen dimensions instead of keeping only one global winner. [R8]

For each task family, start with at most six cells:

| Resource profile | Reuse-heavy approach | Tool/planning approach | Research-assisted approach |
| --- | --- | --- | --- |
| Interactive / OBS-compatible | Best evidenced eligible recipe | Best evidenced eligible recipe | Best evidenced eligible recipe |
| Offline / batch | Best evidenced eligible recipe | Best evidenced eligible recipe | Best evidenced eligible recipe |

Assign cells from recorded behavior and measured resource eligibility. Language, personality and adapter are recipe properties; do not multiply them into thousands of empty cells. Keep one active recipe per occupied cell, its recoverable predecessor and a small candidate history. Expire only authorized disposable cache; preserve source evidence and rollback artifacts needed by active recipes.

Use two-stage preference: first require acceptable correctness, scope and resource behavior; then compare useful quality, cost and latency. A slower recipe can remain valuable because it solves a task the faster one cannot.

The archive becomes an operating quality-diversity search only when HIVE actually proposes variations, evaluates them and updates its occupants. A labeled table alone is the initial storage structure.

### Keep the observer stable during improvement

Candidate recipes cannot lower their acceptance criteria, delete failed cases, alter inherited limits or mark their own outputs accepted. Improvement of an evaluator is a separate reviewed change using external evidence. For ambiguous creative outcomes, keep user preference distinct from machine-checkable completion.

Provisional promotion can begin with a small set of fresh related tasks and the affected retained behaviors. That demonstrates an operational improvement attempt. Report sample counts and uncertainty; broader claims need broader evidence. Avoid repeatedly running unrelated old checks when the changed boundary is already resolved.

## 9. Add actual parameter learning and adapter reuse

Build the dataset/export/trainer/inference interfaces during the earlier increments. Run the first training cycle when a recurring weakness and compatible training data exist. Parameter learning is a named delivery stage, with explicit prerequisites and a real acceptance case.

### Training worker

1. Select a narrow target such as structured tool arguments, source-grounded extraction or a recurring bounded repair family.
2. Freeze qualified examples: task inputs, relevant observations, accepted actions/outputs, verifier evidence and corrections. Include meaningful failures and repairs where labels are reliable.
3. Deduplicate by underlying task and artifact lineage. Split training/development/held-out tasks **before** creating paraphrases or translations; keep their related variants in the same split.
4. Identify a compatible trainable base, tokenizer, templates, runtime and adapter format. Start with an owned compatible model. If the owned inference artifact cannot support this path, record the exact missing prerequisite and justify any additional artifact required.
5. Use an exclusive heavy-GPU lease. Pin sequence length, microbatch, trainable modules, precision, step/time budget and stopping conditions to a measured fitting profile.
6. Run the actual training job and save adapter tensors, parent/base identities, configuration, dataset hash, loss/history and resource usage.
7. Convert/export only as required by the intended serving backend. Load the resulting adapter through the real HIVE provider.
8. Compare fresh target-family tasks and affected retained work. Activate a scoped recipe pointer only if the result warrants it; otherwise preserve the incumbent and diagnosis.

PEFT documents adapter training on quantized models. That establishes an available technique, not guaranteed fit for a particular model, training setup and concurrent desktop workload. A GGUF inference file alone is not a ready PEFT training environment. [R11]

Prefer an existing trainer in the owned stack. If none is available, use a supported PEFT training route as a narrow worker dependency. Avoid introducing another general agent supervisor for training. A teacher may propose examples or corrections, but generated labels require suitable external checks before being treated as verified training targets.

To progress toward your many-small-specialists goal, move a narrow recurring responsibility to an owned 0.5–1B-class model when it can satisfy that responsibility’s contract. Routing, extraction and constrained formatting are candidate assignments to assess. Distill verified examples for that assignment, retain the stronger fallback, and measure total system quality and cost after the substitution. Small parameter count alone is not evidence of adequate tool selection or reasoning.

A smoke training run establishes that the pipeline can update and serve parameters. It does not establish useful improvement. Conversely, a valid trained challenger can fail to beat its parent; the system should still complete the cycle and retain the reason for rejection.

### Implement the practical version of “only swap changed weights”

Keep the base immutable and version adapters separately. Current llama.cpp server documentation supports preloaded GGUF adapters with selectable scales, including per-request selection; requests with different adapter configurations are not batched together. This can avoid loading another complete base for those supported selections. It does not establish arbitrary loading of new adapter files through every frontend. [R10]

PEFT supports in-place LoRA hotswapping with compatibility constraints, including the targeted layers. Its runtime path is separate from GGUF inference. [R12] llama.cpp also provides a PEFT-to-GGUF adapter converter; architecture and tensor compatibility must succeed for the actual model. [R13]

The provider should expose verified capability flags for adapter format, base revision, preloaded selection, file hotswap, per-request control and cache behavior. LM Studio using a backend does not by itself establish that its public API exposes every backend adapter control.

Tie prompt/KV cache identity to effective base/adapter configuration and tokenizer/template. Invalidate incompatible cached state. Keep request isolation when switching adapters. Avoid repetitive merge/unmerge into the quantized base: PEFT documents rounding effects that can prevent exact restoration. [R11]

Measure adapter activation, cache rebuild and full model loading separately. Do not promise millisecond swaps or the same training/inference footprint. Additional resident models become worthwhile only when measured complementary capability repays their memory and reload costs.

## 10. Build increments and concrete finish conditions

These are ordered implementation increments, not guaranteed calendar-day estimates. Continue through the integrated release; a passing schema or isolated demo is an intermediate result.

### B0 — Reconcile once and assign ownership

**Owners:** Sol diagnosis; Astra sequencing; Claude Opus for a specific unresolved architectural decision when authorized and available.

Read the current checkout, existing receipts, active ledger and launcher. Resolve full revision/branch, uncommitted work, candidate/original ancestry, queue/store owners, available tools, inference endpoint and exact model artifact. Measure available resources with the actual desktop workload. Record precise missing integrations.

Map the proposed records and worker functions onto actual files. Reuse an isolated candidate if it already exists. Avoid a new drive sweep, model catalogue or wholesale framework migration.

**Finish:** a compact state receipt, owned file list, one accepted contract and the next coding task. Continue immediately to B1.

### B1 — Deliver work through the normal local loop

**Owners:** bounded coders for the model/tool boundary; independent Claude checker or authorized available checker.

Connect bounded request → real local model decision → schema/path/parameter validation → existing worker → actual observation → correction or completion. Keep stable deterministic workflows available for applicable tasks. Persist enough episode and learning-update information to make later increments additive.

Use an existing real MOM task with a meaningful changed requirement: a change to an editable Tub Flight capture, a bounded UI/source repair, or another supported workflow with real planning. Preserve editable source and final artifact. Record developer-agent assistance separately from HIVE’s runtime decisions.

**Finish:** a usable artifact from a changed request, actual local inference/tool receipts and a normal launch command. The model has seen the tool results and directed completion.

### B2 — Make the composition persistent and selectable

**Owners:** bounded coders for recipe contracts and retrieval; Sol for direct consumer checks.

Store recipe versions, episode identities, bounded task packets and typed learning updates in the existing store. Add proposer/checker roles and an optional alternative. Implement the immutable core and mutable Ad-Lib slots. Use an output-appropriate selection rule.

Parameterize the accepted B1 procedure. Restart HIVE and submit a related changed request without supplying an internal skill ID. Let ordinary retrieval choose what applies. Capture discovery, retrieval, attempted use and successful use as different events.

**Finish:** the system selects and runs a recipe, automatically reuses a procedure after restart and identifies whether the run was exact replay, parameterized reuse or adaptation. A multilingual route may remain inactive until a supported language/model combination is confirmed.

### B3 — Complete a task that requires research

**Owners:** research-tool coder; evidence-store coder; independent checker.

Connect local documentation and an authorized external search/fetch route to the same job loop. Record evidence and applicability. Use a real missing fact, such as an installed engine’s supported export setting or version-specific API behavior, when it actually affects a requested operation.

The model must use the fetched evidence to choose or change an action and complete the task, or identify a precise unresolved prerequisite. Supply a sourced Markdown answer when research itself is the requested artifact.

**Finish:** at least one genuine research-dependent request produces a usable result and a retained evidence/procedure record. “Research available” requires a working provider, not a button connected to model recollection.

### B4 — Run a full retained-improvement cycle

**Owners:** learning/routing coder; Claude Opus for one synthesis decision; independent checker.

Update outcome records and initial task-family routing preferences. Create the small archive. Select an observed weakness, propose a bounded recipe change, evaluate affected behavior and retain or reject it. Integrate GEPA through its custom adapter if suitable; otherwise complete the same bounded cycle with the existing proposer and preserve the integration contract.

Run a subsequent ordinary request that uses an accepted update. If no challenger improves on the incumbent, keep the incumbent and report the result; diagnose the actual limiting component before the next attempt.

**Finish:** a durable learning update has been applied and used later. The accepted update may be verified knowledge or a reusable procedure from completed work; it need not be a promoted challenger. Identify the exact update used by the later request. Separately report whether the attempted recipe optimization improved measured outcomes. A rejected optimization attempt does not establish improved recipe performance.

### B5 — Keep the integrated system operating

**Owners:** supervisor/resource coder; integration checker; consolidation workstream.

Schedule foreground work first. When idle and resources permit, admit one bounded improvement or research job tied to a real need. Add durable checkpoints, stale-source handling, repeated-failure backoff, cancellation, version-pinned resume, job status and rollback.

Implement the earlier “sleep/cleaner” idea as this bounded maintenance work: consolidate duplicate lessons, summarize accepted episodes with source pointers, flag contradictions, revalidate affected records and rehearse selected retained skills. Build the next task context from its brief and relevant retrieval. Generated rehearsal examples remain synthetic until suitable checks qualify them; summaries must retain material constraints and uncertainty.

Use the actual OBS profile to choose inference residency and limits. Preserve one launcher and one status surface. Complete the active consolidation group through migrated consumers and removed candidate requirements.

**Finish:** ordinary tasks, research, outcome learning, later reuse, restart recovery and resource admission operate together through one lifecycle. Status shows the current task, selected recipe, last retained improvement, next eligible action, blockers and remaining allowance.

**B1–B5 form the first integrated release.** Partial implementation remains useful, but do not mark this release complete while research is a stub or learned records are never used.

### B6 — Deliver the first actual adapter-learning cycle

**Owners:** training/export coder; runtime-integration coder; independent checker.

Use the qualified dataset and compatible base identified by the earlier interfaces. Perform one real bounded training/export/inference cycle and evaluate fresh target-family work. A narrowly scoped existing small model can be the first training target even if the main general-purpose model is larger.

**Finish:** a real training receipt, changed adapter tensors, serving compatibility, fresh downstream results and a promote/reject decision. If compatible base artifacts, qualified labels or memory are unavailable, name the exact blocked prerequisite and queue its concrete resolution. Keep B1–B5 operating.

This stage completes the parameter-learning branch. Successful training and demonstrated improvement are separate reported outcomes.

## 11. Resource policy and bounded context

### Operating profiles

| Profile | Behavior |
| --- | --- |
| Interactive / OBS | One useful resident inference model; one heavy generation at a time; small contexts; no concurrent training. |
| Background research | CPU/network retrieval can run within limits; model synthesis uses the common inference queue. |
| Offline learning | Exclusive heavy-GPU lease; bounded evaluation or training; checkpoint, release and restore normal service. |

Admission must account for measured desktop/OBS usage, resident weights, incremental request/KV memory, workspace, adapters and reserve. Keep measured total usage and incremental estimates distinct so existing allocations are neither omitted nor counted twice. Apply corresponding RAM and disk limits.

Use the current runtime’s lifecycle facilities. LM Studio documents JIT loading, idle TTL and Auto-Evict, but Auto-Evict does not cover non-JIT-loaded models. The HIVE resource owner must therefore reconcile all actual allocations. [R9]

Keep the base warm across related roles and jobs; choose idle unload according to measured competing workload. Avoid alternating full models for every microstep. Log queue delay, loading, prompt processing, generation and tool time separately so optimization targets the real delay.

### Proposed initial runtime ceilings

| Scope | Starting ceiling / rule |
| --- | --- |
| One model request | For an 8,192-token context, approximately 5,000 total input tokens and 2,000 output tokens, including tool/schema framing within the true capacity. |
| One ordinary model-directed job | At most 10 model calls, 24,000 total input/output tokens, 12 tool actions and 2 corrective cycles. |
| Candidate set | Up to 3 total approaches, including the incumbent approach; expand only within the admitted job profile. |
| One research gap | Up to 3 queries and 6 relevant reads, charged inside the parent’s limits. |
| One improvement cycle | Up to 2 challengers and a positive configured wall-clock limit; use a 30-minute initial maintenance window. |
| First training engineering run | A fitting measured configuration and a 30-minute initial wall-clock ceiling; checkpoint and report the actual completed steps. |
| Background allocation | Begin with at most 10% of the configured local inference budget and zero interference with foreground deadlines. |
| Agent handoff | At most 700 tokens plus references to exact files/receipts. |

These are ceilings, not promised throughput or fresh allowances. A long render or training request needs an appropriate job profile; exceeding an initial ceiling should produce a saved continuation, not a false failure claim or silent budget extension. The strictest applicable limit wins.

Before every model call, reserve its complete input plus maximum output. The whole-job cap can stop further calls before the call-count ceiling. Include translation, checking, reflection, failed calls and exposed cache usage. Record cache reads separately without double-counting them when the provider’s input total already includes them.

### Carry forward the inherited development ledger

The attached directive specifies **120,000 total input/output tokens, 24 dispatches, 30,000 tokens per replacement workstream and $0 additional paid spend**, with stricter active limits taking precedence. These are inherited ceilings, not a new allowance for this document or each phase. [P1]

Reconcile the actual remainder at B0. Preserve the ledger’s existing dispatch and token definitions; do not rename calls to make usage disappear. Track local runtime, development-agent and training resources distinctly while applying any shared inherited ceiling to all covered usage. A missing ledger does not establish permission to restart an exhausted paid or token allowance.

### Context packets and measurable efficiency

Retrieve only the current contract, relevant file slices, necessary tool definitions and evidence for the assigned role. Keep full logs on disk. Every checkpoint records exact versions, completed actions, accepted facts, unresolved issues, next action and allowance.

| Development role | Maximum input / output | Packet contents |
| --- | --- | --- |
| Astra coordinator | 8,000 / 2,000 tokens | Current state, contracts, dependency order and ledger. |
| Sol diagnosis | 4,000 / 2,000 | One missing boundary, direct consumers and relevant receipts. |
| Claude Opus synthesis | 6,000 / 3,000 | One concrete interface/composition decision and alternatives. |
| Bounded coder | 6,000 / 3,000 | Owned files, exact contract, acceptance and current failure. |
| Independent checker | 4,000 / 1,500 | Requirement, diff, actual result and affected-consumer evidence. |

These limits come from the supplied directive; smaller model contexts impose smaller packets. [P1] Never send the whole conversation or capability appendix to every worker.

Measure input tokens per accepted task, output tokens, retrieval volume, relevant records actually cited/used, checkpoint size, repeated-context volume, total task cost and success after restart. Compare before/after on similar work. Lower context cost counts as progress only while required results remain acceptable.

## 12. Developer-agent assignments and consolidation

| Work | Primary responsibility | Checking responsibility |
| --- | --- | --- |
| Current-state reconciliation and gaps | Sol | Astra confirms exact next boundary. |
| Shared contracts and composition decisions | Claude Opus | A separate checker checks compatibility with current owners. |
| Scoped implementation | Available lower-tier coding agents | Claude checker reviews changed behavior and real output. |
| Research adapters and evidence records | One bounded coder | Checker verifies actual retrieval and applied evidence. |
| Learning/evolution integration | One bounded coder, with focused Opus synthesis if needed | Checker reviews evidence, boundedness and retained fallback. |
| Training/export/provider integration | Narrow training and runtime workers | Checker verifies actual changed parameters and serving behavior. |
| Final integration and useful operation | Astra coordinates existing owners | Independent checker reviews the end-to-end receipts. |

Role labels describe assignments. State which model actually performs each role. Use Claude only through available, already-authorized access that satisfies the ledger; otherwise record the substitution. A checker separate from the patch author improves review independence, but use of the same base model does not imply statistically independent reasoning.

The checker loop is concrete: inspect the changed boundary; return a precise defect or accept its evidence; send a defect to the responsible coder; inspect the corrected result; continue within the existing allowance. After two unchanged unsuccessful repair cycles, diagnose the blocker or move to eligible work. Avoid restarting broad analysis after each patch.

Parallelize disjoint files, retrieval and diagnosis. Serialize shared-schema changes, integration, promotions and GPU-heavy operations. Freeze the small interfaces before workers edit their implementations.

Continue consolidation alongside these increments. Each replacement group must have a canonical owner, real migrated consumers, preserved required behavior, removal of the superseded candidate dependency and measured equivalent-capability footprint. A new recipe wrapper around two intact redundant stacks is transitional work. Preserve original-file and production boundaries from the earlier directive. [P1]

## 13. The operating session that establishes completion

Run a small, connected set of real requests through the normal entry point:

1. **Changed work:** complete a current MOM request using local model decisions and existing tools; deliver the usable artifact and editable source where applicable.
2. **Research-dependent work:** resolve a real missing fact from retrieved evidence and apply it to a requested result.
3. **Retained reuse:** restart; submit a related request with different inputs; retrieve and use the accepted procedure without supplying its internal ID.
4. **Improvement:** process an observed weakness, produce a bounded challenger and record retain/reject; use an accepted update on subsequent normal work.
5. **Continuity:** resume a checkpointed job without duplicating completed side effects, and operate the selected profile alongside actual OBS use.
6. **Parameter branch:** train, serve and assess one adapter when B6 prerequisites are met; report its outcome separately.

Use naturally occurring changed requirements and failures. Do not manufacture a successful story through scripted model responses or injected faults. Existing valid receipts can cover unchanged boundaries. These requests demonstrate connected operation; they do not establish universal superiority or guaranteed continual improvement.

The final receipt must identify the exact revision and launch command, what Ian can request, actual model/tool choices, research evidence, retained update and later use, rejected candidates, relevant resource/cost measurements, consolidation results, next queued task and remaining allowance.

The status view should answer: **What is HIVE doing? Which composition is it using? What did it learn? Where has that learning helped? What is blocked?** Model-call totals alone do not answer those questions.

## 14. Ready-to-paste coordinator directive

> Continue the existing HIVE candidate using this build path and the attached December 3 directive. Resolve the current revision, launcher, interfaces and remaining ledger once; then implement the missing connections. Preserve the existing queue, store, supervisor, workers and resource owner.
>
> Make the optimized object a versioned composition recipe covering model/adapter, roles, language, context variation, retrieval, tools, selection and limits. Record actual execution episodes and typed retained updates. Preserve the user’s immutable task constraints across all candidates.
>
> Complete B1–B5 as an integrated release: real local inference directs useful tools; research resolves actual knowledge gaps; accepted procedures and outcome preferences persist; a later changed request uses them after restart; bounded improvement jobs propose and retain or reject recipe changes; the whole system remains usable alongside the selected desktop/OBS profile.
>
> Implement B6’s training/export/provider contracts and complete a real adapter-learning cycle when qualified examples and a compatible base exist. Report training execution and downstream improvement separately. Resolve specific prerequisites rather than returning an unspecified future-training item.
>
> Assign Sol to focused diagnosis, Claude Opus to concrete composition/interface decisions, available lower-tier agents to owned coding tasks, and independent Claude checkers where authorized. State actual agents used. Give each worker only its bounded packet. Preserve the inherited $0 additional paid-spend constraint, token/dispatch remainder and 700-token handoffs.
>
> Keep output selection tied to observable requirements. Research claims need evidence; code needs relevant working behavior; numeric aggregation needs comparable quantities. Log untried alternatives honestly. Candidate improvements cannot weaken their evaluator or reset their budgets.
>
> Continue material consolidation through real consumer migration and removed candidate requirements. Keep prior authorized production and preservation boundaries intact. Proceed autonomously through reversible candidate work and useful integration; stop only the blocked action and continue eligible work when possible.
>
> Deliver the usable revision, real launch command, artifacts, research receipts, learning updates and later-use evidence, resource measurements, consolidation effect, precise remaining blockers, next action and remaining allowance. A working complete loop is the release goal.

## 15. Source basis and limits

The architectural contracts, default ceilings, archive layout and build increments are recommendations developed for HIVE. External sources establish available mechanisms and their limits. Their published gains are not forecasts for Ian’s models, GPU or tasks. Installation and API compatibility must be checked against the actual local versions.

### Project evidence

- **[P1]** Ian’s supplied [HIVE_Next_Build_Directive_2026-12-03.md](https://chatgpt.com/library?file_id=libfile_fde3_f-e3705ff5ff588191b722ba7f39d35e16_08dd7e10f8d081918b684a802f5b489c&account_id=personal). Governs current-state claims, existing ownership, consolidation, spend, context limits and acceptance boundaries.
- **[P2]** Supplied screenshot `8022.png` and the recent conversation about multilingual/Ad-Lib ensembles. Establishes the desired unit: a combination of models, languages, memories, weights, perspectives and reasoning methods. The screenshot uses ACEE; this handoff does not infer an unavailable expansion of that acronym.

### Primary technical sources consulted

- **[R1] ReAct:** [Yao et al., ReAct: Synergizing Reasoning and Acting in Language Models](https://arxiv.org/abs/2210.03629). Basis for interleaving decisions, tool actions and observations.
- **[R2] Self-consistency:** [Wang et al., Self-Consistency Improves Chain of Thought Reasoning in Language Models](https://research.google/pubs/self-consistency-improves-chain-of-thought-reasoning-in-language-models/). Evidence for answer aggregation in the studied reasoning settings.
- **[R3] Multilingual composition:** [Yu et al., Cross-Lingual Consistency](https://arxiv.org/abs/2504.01857). Task/model-specific evidence for multilingual inference ensembles.
- **[R4] Retrieved knowledge:** [Lewis et al., Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks](https://arxiv.org/abs/2005.11401). Parametric and retrieved knowledge can be combined.
- **[R5] Episodic learning:** [Shinn et al., Reflexion](https://arxiv.org/abs/2303.11366). Feedback-based improvement through persistent episodic text without parameter updates.
- **[R6] Outcome-based routing:** [Vowpal Wabbit contextual-bandit documentation](https://vowpalwabbit.org/docs/vowpal_wabbit/python/latest/tutorials/python_Contextual_bandits_and_Vowpal_Wabbit.html). Context, selected action, probability and observed reward.
- **[R7] Bounded recipe optimization:** [GEPA official implementation](https://github.com/gepa-ai/gepa), [custom adapter guide](https://gepa.dev/guides/adapters/), and [DSPy GEPA mechanics](https://github.com/stanfordnlp/dspy/blob/main/docs/docs/diving-deeper/gepa-in-depth.md). Existing optimization and integration mechanisms; HIVE still owns its complete resource ledger.
- **[R8] Complementary solutions:** [Mouret and Clune, Illuminating search spaces by mapping elites](https://arxiv.org/abs/1504.04909). Basis for a small quality-diversity archive.
- **[R9] Model lifecycle:** [LM Studio, Idle TTL and Auto-Evict](https://lmstudio.ai/docs/developer/core/ttl-and-auto-evict). Lifecycle capabilities and non-JIT limitations.
- **[R10] GGUF adapter serving:** [llama.cpp server documentation](https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md). Preloaded adapters, selection/scales and batching limits.
- **[R11] Quantized adapter training:** [Hugging Face PEFT, Quantization](https://huggingface.co/docs/peft/en/developer_guides/quantization). Supported training approaches and quantized merge/unmerge caveats.
- **[R12] Adapter hotswap:** [Hugging Face PEFT, Hotswapping adapters](https://huggingface.co/docs/peft/en/package_reference/hotswap). In-place LoRA replacement and compatibility constraints.
- **[R13] Export bridge:** [llama.cpp PEFT-to-GGUF converter](https://github.com/ggml-org/llama.cpp/blob/master/convert_lora_to_gguf.py). A concrete export route, subject to actual model/tensor support.
