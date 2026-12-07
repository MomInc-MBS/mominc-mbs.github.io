# HIVE: research, results and source downloads

Canonical website: https://mominc.online/hive/

HIVE is a framework for systems that assemble specialists, learn from verified experience, and improve how they work together. This is the public research and engineering record: findings, failures, source downloads and remaining work. It is not a production HIVE service or a claim of general learning gains.

This overview is published from the same repository as the website. If a reader cannot fetch mominc.online, use the GitHub reports and raw files linked here.

## Current status — 2026-12-06

### Latest accepted evidence: M2 accepted: a local model found two new effects

Historical accepted learning experiment retained; later engineering checks do not supersede it. Protocol m2-local-model-two-effects-v1 accepted 24 Nov (runtime 1799c58, protocol d4b71d2): R 60/60 vs 0/60, C 60/60 vs 30/60, reuse 20/20; synthetic data, tiny search space, no search-skill claim.

[Full report on GitHub](https://github.com/MomInc-MBS/mominc-mbs.github.io/blob/main/hive/updates/HIVE_M2_Accepted_2026-11-24.md) · [Plain-text report](https://raw.githubusercontent.com/MomInc-MBS/mominc-mbs.github.io/main/hive/updates/HIVE_M2_Accepted_2026-11-24.md) · [Website view](https://mominc.online/hive/notes/M2/)

### Latest packaged runtime: HIVE prototype ee175b5

27 Nov: packaged HIVE_Prototype_ee175b5.zip. 7 of 12 real goals accepted (site link checks 3/4 and release diffs 4/4, all with 0 model calls); image workflow blocked (no open-source matcher passed the transparency-aware contract); improvement and rollback not shown. Product gate NOT met. Auto model choice is now the default, with one bounded fallback and store-scoped revocation.

[Full report on GitHub](https://github.com/MomInc-MBS/mominc-mbs.github.io/blob/main/hive/updates/HIVE_Prototype_Continuation_2026-11-27.md) · [Plain-text report](https://raw.githubusercontent.com/MomInc-MBS/mominc-mbs.github.io/main/hive/updates/HIVE_Prototype_Continuation_2026-11-27.md) · [Website view](https://mominc.online/hive/notes/PROTOFINAL/)

### Operational readiness: Trusted local runtime — paused and held

Persistent recovery and selected native/CPU paths were exercised. No active checkpoint; no useful specialist or full P09-P12 acceptance. Prior resource holds released. PA production adapters and measured learning remain open; this release publishes evidence, not a runtime deployment.

[Full report on GitHub](https://github.com/MomInc-MBS/mominc-mbs.github.io/blob/main/hive/updates/HIVE_Cohesive_Results_2026-12-06.md) · [Plain-text report](https://raw.githubusercontent.com/MomInc-MBS/mominc-mbs.github.io/main/hive/updates/HIVE_Cohesive_Results_2026-12-06.md) · [Website view](https://mominc.online/hive/notes/COHESIVE/)

### Latest engineering checkpoint: Cohesive results + PA integration: scoped engineering, learning still open

6 Dec: 1,779 affected-scope tests passed before PA; 280 landed PA tests plus a separate corrected query-only smoke. OBS capture accepted mechanically; its source job failed correctly. PA integrated with zero candidate evaluations and no learning-gain claim. All 48 capabilities, 15 principles and 12 objectives retained.

[Full report on GitHub](https://github.com/MomInc-MBS/mominc-mbs.github.io/blob/main/hive/updates/HIVE_Cohesive_Results_2026-12-06.md) · [Plain-text report](https://raw.githubusercontent.com/MomInc-MBS/mominc-mbs.github.io/main/hive/updates/HIVE_Cohesive_Results_2026-12-06.md) · [Website view](https://mominc.online/hive/notes/COHESIVE/)

## Supporting research

- [HIVE / Pantheon — integrated, still unmeasured](https://github.com/MomInc-MBS/mominc-mbs.github.io/blob/main/hive/updates/HIVE_Pantheon_Integration_2026-12-06.md)
- [48 capabilities, 15 principles and 12 objectives](https://github.com/MomInc-MBS/mominc-mbs.github.io/blob/main/hive/updates/HIVE_Capability_Inventory_2026-12-06.md)
- [Coder directions — revision 0.4](https://github.com/MomInc-MBS/mominc-mbs.github.io/blob/main/hive/updates/HIVE_Coder_Information_Packet_2026-11-20.md)
- [The proposed HIVE framework](https://github.com/MomInc-MBS/mominc-mbs.github.io/blob/main/hive/vault/01_Framework.md)
- [Evidence, disagreements, and research state](https://github.com/MomInc-MBS/mominc-mbs.github.io/blob/main/hive/vault/04_Evidence_and_Disagreement.md)

## Public files and downloads

- [Authoritative current status JSON](https://raw.githubusercontent.com/MomInc-MBS/mominc-mbs.github.io/main/hive/CURRENT_STATUS.json)
- [Full-text research index (329 pages)](https://raw.githubusercontent.com/MomInc-MBS/mominc-mbs.github.io/main/hive/search-index.json)
- [Agent reference and citation conventions](https://raw.githubusercontent.com/MomInc-MBS/mominc-mbs.github.io/main/hive/llms.txt)
- [Source and evidence downloads](https://github.com/MomInc-MBS/mominc-mbs.github.io/tree/main/hive/downloads)

- [Current engineering publication manifest](https://raw.githubusercontent.com/MomInc-MBS/mominc-mbs.github.io/main/hive/implementation/cohesive-20261206-publication.json)
- [HIVE_Findings_2026-12-06.zip](https://raw.githubusercontent.com/MomInc-MBS/mominc-mbs.github.io/main/hive/downloads/HIVE_Findings_2026-12-06.zip)
- [HIVE_Core_Source_2026-12-06.zip](https://raw.githubusercontent.com/MomInc-MBS/mominc-mbs.github.io/main/hive/downloads/HIVE_Core_Source_2026-12-06.zip)
- [obs-run004-video-only.mp4](https://raw.githubusercontent.com/MomInc-MBS/mominc-mbs.github.io/main/hive/implementation/cohesive-20261206/obs-run004-video-only.mp4)

## Reading the evidence

Keep the dates and scope of each report. Historical accepted experiments, later engineering checks, failed attempts and unmeasured proposals describe different things. Graph links provide context, not proof. The current status above does not turn earlier results into a broader claim.

Website-relative links in source reports begin at https://mominc.online. The direct raw-file links above are alternatives when that host is unavailable to a reader.

## Build and preservation notes

[Original publication and rebuild instructions](https://github.com/MomInc-MBS/mominc-mbs.github.io/blob/main/hive/BUILDING.md). This overview is generated by tools/build_hive.py from CURRENT_STATUS.json and the published source records.
