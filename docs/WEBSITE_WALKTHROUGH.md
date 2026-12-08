# HIVE website walkthrough: build notes

Live page: https://mominc.online/hive/walkthrough/ (source `hive/walkthrough/index.html`).
Entry point: one "Start the walkthrough" button on https://mominc.online/hive/.

This file covers the site and demo side only. Runtime instructions live in
`hive/implementation/unified-v4-20261208/INSTALL.md` and the evidence files next
to it; the walkthrough links to them and never restates them.

## Rules

- Every claim maps to an evidence file published in the repository. Anything not proven is labelled **Planned**.
- Each step: one heading, at most two sentences, one code block or one real capture.
- Step IDs are theme-neutral: `web:walk:W01` to `web:walk:W05` (page `walk`, position `W0n`). The HTML anchor is the position (`#W01`) and `data-step-id` carries the full ID, so themed narration can be layered on later without rewriting a step.
- The page is hand-written static HTML. `tools/build_hive.py` does not generate or delete it; `tools/check_hive.py` link-checks it.

## Steps, claims and evidence

Evidence paths are relative to `hive/`.

| Step | Claim on the page | Evidence |
|---|---|---|
| W01 What HIVE is | Framework, not a model; ships no model weights | `implementation/unified-v4-20261208/results.json` (`publication_boundary`, `accounting`); wheel is 1.2 MB (`implementation/unified-v4-20261208-publication.json`) |
| W01 | Built-in recipes run on rules with zero models | `walkthrough/first-run-capture-20261208.json` (`supported.executable.models: 0`, topology `RULES`) |
| W01 | 338 public model candidates, none eligible | `installed-acceptance.json` check "catalog metadata remains unobserved and ineligible" |
| W02 Install | Exact commands; hash check; offline install into a new venv; needs Python 3.11 + PyYAML 6.0.3 | `INSTALL.md`; `publication-checks.json` (`fresh_install_smoke`); rerun in `first-run-capture-20261208.json` |
| W03 First run | Four query-only commands; no Store; no model calls | `publication-checks.json` (`no_store_created`, `new_hive_model_calls: 0`, 6 query processes) |
| W03 | Coverage: 37 rows, all `UNKNOWN`, authority `NONE` | `publication-checks.json` (`coverage_rows`, `authority`); `first-run-capture-20261208.json` |
| W04 What happens next | Seven controls and their support level | `first-run-capture-20261208.json` (`guide.controls`) |
| W04 | Six operators submit, pause, resume, checkpoint, run, inspect, replay on public fixtures, zero model calls | `installed-acceptance.json` check "six installed operators ..."; `results.json` (`accounting`) |
| W05 Where to go next | Downloads pinned by SHA-256 | `implementation/unified-v4-20261208-publication.json` |

## Marked Planned

- Connecting a model you bring (no catalog model is eligible).
- Learning from real work (`natural_learning_acceptance: false`).
- A graphical app.
- Running across a second device.

Source: `results.json` `remaining_gates`.

## Install verification

- 8 Dec 2026, `fresh_install_smoke` in `publication-checks.json`: passed (previous session).
- 8 Dec 2026, rerun of the INSTALL.md commands verbatim: all four commands exit 0. Recorded in `hive/walkthrough/first-run-capture-20261208.json`. Limit: same Windows machine as the original acceptance in a new venv, not a clean machine. Raw stdout is kept local because the guide output contains local paths; digests are published.

## Updating

When a new runtime release lands, re-run its INSTALL.md commands, write a new capture file, and change only the steps whose evidence moved. A step leaves Planned only when an evidence file proves it.

## Later, not now

- Themed narration as a swappable layer over the step IDs.
- Any interactive or game-style version of the walkthrough.

## Hosting

GitHub Pages rejects artifacts over 1 GB; see `hive/BUILDING.md` ("Hosting limit").
