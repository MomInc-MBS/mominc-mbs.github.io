# HIVE: research, results and source downloads

Canonical website: https://mominc.online/hive/

HIVE is a framework for systems that assemble specialists, learn from verified experience, and improve how they work together. This is the public research and engineering record: findings, failures, source downloads and remaining work. It is not a production HIVE service or a claim of general learning gains.

This overview is published from the same repository as the website. If a reader cannot fetch mominc.online, use the GitHub reports and raw files linked here.

## Current status — 2026-12-08

### Latest accepted evidence: M2 accepted: a local model found two new effects

Historical accepted learning experiment retained; later engineering checks do not supersede it. Protocol m2-local-model-two-effects-v1 accepted 24 Nov (runtime 1799c58, protocol d4b71d2): R 60/60 vs 0/60, C 60/60 vs 30/60, reuse 20/20; synthetic data, tiny search space, no search-skill claim.

[Full report on GitHub](https://github.com/MomInc-MBS/mominc-mbs.github.io/blob/main/hive/updates/HIVE_M2_Accepted_2026-11-24.md) · [Plain-text report](https://raw.githubusercontent.com/MomInc-MBS/mominc-mbs.github.io/main/hive/updates/HIVE_M2_Accepted_2026-11-24.md) · [Website view](https://mominc.online/hive/notes/M2/)

### Latest packaged runtime: HIVE 0.4.0.dev1 — corrected deterministic wheel

8 Dec: corrected wheel 57a2eab0… accepted for public synthetic deterministic engineering: 48 installed processes, eight check blocks. Exact wheel and 180 packaged source/resource files downloadable. Dirty source overlay; full runtime, clean-release and second-device qualification remain open.

[Full report on GitHub](https://github.com/MomInc-MBS/mominc-mbs.github.io/blob/main/hive/updates/HIVE_Deterministic_Runtime_2026-12-08.md) · [Plain-text report](https://raw.githubusercontent.com/MomInc-MBS/mominc-mbs.github.io/main/hive/updates/HIVE_Deterministic_Runtime_2026-12-08.md) · [Website view](https://mominc.online/hive/notes/RUNTIMEV4/)

### Operational readiness: Scoped deterministic runtime; broader operations unqualified

Six operators, checkpoint/STOP/restart/explicit resume, read-only replay and fixture trials exercised in source and the corrected installed package. One process per Store. All 37 capability/system rows remain UNKNOWN/NONE; full safe mode, production operations and second device unverified. No runtime activation by publication.

[Full report on GitHub](https://github.com/MomInc-MBS/mominc-mbs.github.io/blob/main/hive/updates/HIVE_Deterministic_Runtime_2026-12-08.md) · [Plain-text report](https://raw.githubusercontent.com/MomInc-MBS/mominc-mbs.github.io/main/hive/updates/HIVE_Deterministic_Runtime_2026-12-08.md) · [Website view](https://mominc.online/hive/notes/RUNTIMEV4/)

### Latest engineering checkpoint: Deterministic runtime delivered; full v4 qualification remains open

8 Dec: retained-selection repair independently passed 21 checks; coverage repair passed 218 source checks, followed by the unchanged independent F1 check and installed probe. Corrected package passed 48 processes. Counts overlap and are not summed. U01–U27: 23 partial, 2 planned, 2 unknown; no new natural-learning acceptance.

[Full report on GitHub](https://github.com/MomInc-MBS/mominc-mbs.github.io/blob/main/hive/updates/HIVE_Deterministic_Runtime_2026-12-08.md) · [Plain-text report](https://raw.githubusercontent.com/MomInc-MBS/mominc-mbs.github.io/main/hive/updates/HIVE_Deterministic_Runtime_2026-12-08.md) · [Website view](https://mominc.online/hive/notes/RUNTIMEV4/)

## Supporting research

- [HIVE / Pantheon — integrated, still unmeasured](https://github.com/MomInc-MBS/mominc-mbs.github.io/blob/main/hive/updates/HIVE_Pantheon_Integration_2026-12-06.md)
- [48 capabilities, 15 principles and 12 objectives](https://github.com/MomInc-MBS/mominc-mbs.github.io/blob/main/hive/updates/HIVE_Capability_Inventory_2026-12-06.md)
- [Coder directions — revision 0.4](https://github.com/MomInc-MBS/mominc-mbs.github.io/blob/main/hive/updates/HIVE_Coder_Information_Packet_2026-11-20.md)
- [The proposed HIVE framework](https://github.com/MomInc-MBS/mominc-mbs.github.io/blob/main/hive/vault/01_Framework.md)
- [Evidence, disagreements, and research state](https://github.com/MomInc-MBS/mominc-mbs.github.io/blob/main/hive/vault/04_Evidence_and_Disagreement.md)

## Public files and downloads

- [Authoritative current status JSON](https://raw.githubusercontent.com/MomInc-MBS/mominc-mbs.github.io/main/hive/CURRENT_STATUS.json)
- [Full-text research index (330 pages)](https://raw.githubusercontent.com/MomInc-MBS/mominc-mbs.github.io/main/hive/search-index.json)
- [Agent reference and citation conventions](https://raw.githubusercontent.com/MomInc-MBS/mominc-mbs.github.io/main/hive/llms.txt)
- [Source and evidence downloads](https://github.com/MomInc-MBS/mominc-mbs.github.io/tree/main/hive/downloads)

- [Current engineering publication manifest](https://raw.githubusercontent.com/MomInc-MBS/mominc-mbs.github.io/main/hive/implementation/unified-v4-20261208-publication.json)
- [hive_local-0.4.0.dev1-py3-none-any.whl](https://raw.githubusercontent.com/MomInc-MBS/mominc-mbs.github.io/main/hive/downloads/hive_local-0.4.0.dev1-py3-none-any.whl)
- [HIVE_Runtime_Source_2026-12-08.zip](https://raw.githubusercontent.com/MomInc-MBS/mominc-mbs.github.io/main/hive/downloads/HIVE_Runtime_Source_2026-12-08.zip)
- [HIVE_Runtime_Findings_2026-12-08.zip](https://raw.githubusercontent.com/MomInc-MBS/mominc-mbs.github.io/main/hive/downloads/HIVE_Runtime_Findings_2026-12-08.zip)

## Reading the evidence

Keep the dates and scope of each report. Historical accepted experiments, later engineering checks, failed attempts and unmeasured proposals describe different things. Graph links provide context, not proof. The current status above does not turn earlier results into a broader claim.

Website-relative links in source reports begin at https://mominc.online. The direct raw-file links above are alternatives when that host is unavailable to a reader.

## Build and preservation notes

[Original publication and rebuild instructions](https://github.com/MomInc-MBS/mominc-mbs.github.io/blob/main/hive/BUILDING.md). This overview is generated by tools/build_hive.py from CURRENT_STATUS.json and the published source records.
