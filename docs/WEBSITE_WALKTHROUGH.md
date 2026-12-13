# HIVE website walkthrough: build notes

Live page: https://mominc.online/hive/walkthrough/ (source `hive/walkthrough/index.html`).
Entry point: one "Start the walkthrough" button on https://mominc.online/hive/.

This file covers the site and demo side only. Runtime instructions live in
`hive/implementation/unified-v4-20261208/INSTALL.md` and the published Release
evidence; this document links to them. The page reproduces only the recorded
installation and query commands.

## Rules

- Every claim maps to an evidence file published in the repository. Anything not proven is labelled **Planned**.
- Each step: one heading, at most two sentences, one code block or one real capture.
- Step IDs are theme-neutral: `web:walk:W01` to `web:walk:W05` (page `walk`, position `W0n`). The HTML anchor is the position (`#W01`) and `data-step-id` carries the full ID, so themed narration can be layered on later without rewriting a step.
- The page is hand-written static HTML. `tools/build_hive.py` preserves its content, refreshes its build stamp and resolves Release links; `tools/check_hive.py` link-checks it.

## Steps, claims and evidence

Evidence keys below are the original paths in the frozen v4 publication manifest.
The [release asset index](../hive/release-assets.json) maps relocated files to the
[v4 GitHub Release](https://github.com/MomInc-MBS/mominc-mbs.github.io/releases/tag/hive-v4-20261208)
with unchanged hashes; the site links directly to those assets. `INSTALL.md` and
the dated reading view remain on the site. No `FINAL_RUNTIME_HANDOFF.md` exists
in this checkout: [RUNTIMEV4](https://mominc.online/hive/notes/RUNTIMEV4/), its
published source report, INSTALL.md and the listed evidence are the public references.

| Step | Claim on the page | Evidence |
|---|---|---|
| W01 What HIVE is | Framework, not a model; ships no model weights | `implementation/unified-v4-20261208/results.json` (`publication_boundary`, `accounting`); wheel is 1.2 MB (`implementation/unified-v4-20261208-publication.json`) |
| W01 | Built-in recipes run on rules with zero models | `walkthrough/first-run-capture-20261208.json` (`supported.executable.models: 0`, topology `RULES`) |
| W01 | 338 public model candidates, none eligible | `installed-acceptance.json` check "catalog metadata remains unobserved and ineligible" |
| W02 Install | Exact commands; hash check; offline install into a new venv; needs Python 3.11 + PyYAML 6.0.3 | `INSTALL.md`; `publication-checks.json` (`fresh_install_smoke`); rerun in `first-run-capture-20261208.json` |
| W03 First run | Four query-only commands; no Store; no model calls | `publication-checks.json` (`no_store_created`, `new_hive_model_calls: 0`, 6 query processes) |
| W03 | Coverage: 37 rows, all `UNKNOWN`, authority `NONE` | `publication-checks.json` (`coverage_rows`, `authority`); `first-run-capture-20261208.json` |
| W04 What happens next | Seven controls and their support level; guide has not run a job or saved preferences | `first-run-capture-20261208.json` (`guide.controls`, `guide.progress`); `INSTALL.md` (query-only guide) |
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
- 12 Dec 2026 (13 Dec UTC), `python tools/check_hive_walkthrough.py --install`: the two page command blocks equal the complete INSTALL.md PowerShell block, and all four queries pass again. A supplemental venv with no system packages, freshly installed PyYAML 6.0.3 and the byte-pinned Release wheel also passes. [Receipt](../hive/walkthrough/install-check-20261212.json). Both tests used the same Windows host; the kickoff's fresh-machine acceptance remains unverified. No Store or model call was created.
- First-run commands omit terminal prompts and sample output so the entire block can be pasted into PowerShell. Step 1 is a historical output excerpt.

## Updating

When a new runtime release lands, re-run its INSTALL.md commands, write a new capture file, and change only the steps whose evidence moved. A step leaves Planned only when an evidence file proves it.

## Later, not now

- Themed narration as a swappable layer over the step IDs.
- Any interactive or game-style version of the walkthrough.

## Hosting

GitHub Pages publishes the `main` repository root via its legacy Pages Actions workflow, not Cloudflare. The 8 Dec `Deploy to GitHub Pages` step in [run 48124008239](https://github.com/MomInc-MBS/mominc-mbs.github.io/actions/runs/48124008239) lasted 10 minutes 34 seconds, stalled in `syncing_files`, and ended with `Canceled deployment with ID f75be7f52a36c374965a87ce11140ac6635c0fef`. Checkout and upload passed. Its log explicitly warns that the 1,566,126,734-byte artifact exceeds the allowed 1 GB.

The [GitHub incident history](https://www.githubstatus.com/api/v2/incidents.json), checked 12 Dec, covers 26 Oct–10 Dec and lists no incident overlapping the 8 Dec failure window. This does not rule out an unreported service fault. Two unchanged `a3216a2a` attempts already failed before `f75be7f5`; after the payload reduction, [550f631d deployed](https://github.com/MomInc-MBS/mominc-mbs.github.io/actions/runs/48155933280) and [d44fc71a deployed the walkthrough](https://github.com/MomInc-MBS/mominc-mbs.github.io/actions/runs/48157288820). No failed historical build was retried again after recovery.

[Payload inventory](../hive/walkthrough/pages-payload-inventory-20261212.json) records exact byte totals, file counts, 20 largest files and symlink checks for the successful 6 Dec source, failed 8 Dec source, first repair and current release base. Compressed Actions artifacts were 1,563,634,823 bytes for the earlier success, 1,566,126,734 for the failure, 1,037,826,066 for the repair and 999,083,070 for `107a9e5b`. The archived APK/video removal restored deployment; size pressure is the supported diagnosis, not a proven GitHub-internal cause. The earlier over-limit success means the threshold alone does not fully explain it.

The publication trees contain no symlinks. The managed pipeline checks out and archives the root (excluding `.git` and `.github`), uploads it and waits for Pages; there is no custom build or input prompt. The local generator uses no network. Release verification uses bounded downloads with hashes and timeouts outside the publication tree.

On 12 Dec, the remaining v4 wheel, source/findings ZIPs and eight raw evidence JSON files moved to the tagged v4 Release: 11 files, 2,886,134 bytes, identical after public redownload. The site retains docs, links and hashes. The original publication manifest is unchanged; `release-assets.json` resolves its original paths. Generated footers show the source base SHA and UTC build date. The walkthrough is included in the generated sitemap.

Content commit `92ce9b55` [deployed successfully](https://github.com/MomInc-MBS/mominc-mbs.github.io/actions/runs/49049579625); its uploaded artifact is 996,622,901 bytes. Six live resources byte-match that commit, the home-page walkthrough link works, and the live footer reads `Build 107a9e5b · 2026-12-13` (source base and UTC build date). The wheel link downloads the exact SHA-256 pinned above. See [BUILDING.md](../hive/BUILDING.md) for the ongoing hosting constraint and the [verification receipt](../hive/walkthrough/verification-20261212.json) for the full readback.

## Open items for the owner

- Fresh-machine acceptance remains open: the prepared GitHub-hosted Windows check could not be published because the current OAuth login lacks `workflow` scope. GitHub rejected that push before any fresh-runner test executed. The ready check is retained locally at commit `7ae8dcd`, branch `pending/hive-fresh-windows-check-20261212`; an authorized login with that scope is needed to run it. Existing checks passed on the same Windows host, including an isolated venv.
- The later themed/interactive H3XC0RTEX experience still needs the FWBO and waitlist/privacy inputs named in the WEB roadmap; it is outside this kickoff.
