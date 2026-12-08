# HIVE v4 deterministic package: installation and inspection

This is the corrected `hive-local` 0.4.0.dev1 engineering wheel. Python 3.11 and existing PyYAML 6.0.3 were used in its recorded installed acceptance. The scope is deterministic public fixtures on the tested Windows environment, with one process per disposable Store. Full runtime, portability, capability and learning qualification remain incomplete.

Download `hive_local-0.4.0.dev1-py3-none-any.whl` from the public HIVE downloads page, then run these PowerShell commands from the download directory. They create a new temporary venv and reuse your existing Python packages; the wheel install itself is offline. PyYAML must already be available to that Python. This is a public adaptation of the accepted local runbook, not a new 48-process acceptance run.

```powershell
$wheel = (Resolve-Path '.\hive_local-0.4.0.dev1-py3-none-any.whl').Path
$expected = '57a2eab03f77f337292a2d8d3204285ac997db450f52bf74b8febc745f0aa36c'
if ((Get-FileHash -LiteralPath $wheel -Algorithm SHA256).Hash.ToLowerInvariant() -ne $expected) { throw 'Wheel hash mismatch' }
py -3.11 -c "import yaml; assert yaml.__version__ == '6.0.3'"
if ($LASTEXITCODE -ne 0) { throw 'This recorded setup requires existing PyYAML 6.0.3' }
$trialRoot = Join-Path $env:TEMP ('hive-v4-' + [guid]::NewGuid().ToString('N'))
py -3.11 -B -m venv --system-site-packages "$trialRoot\venv"
if ($LASTEXITCODE -ne 0) { throw 'Venv creation failed' }
$hivePython = Join-Path $trialRoot 'venv\Scripts\python.exe'
& $hivePython -B -m pip install --no-index --no-deps $wheel
if ($LASTEXITCODE -ne 0) { throw 'Offline wheel installation failed' }
Set-Location $trialRoot
Remove-Item Env:PYTHONPATH -ErrorAction SilentlyContinue
$env:HIVE_RESOURCE_FIXTURE = '1'
$env:HIVE_RUNTIME_PROFILE = 'development'
$env:PYTHONDONTWRITEBYTECODE = '1'
$env:PYTHONIOENCODING = 'utf-8'
& $hivePython -B -m hive pantheon supported
& $hivePython -B -m hive pantheon registry
& $hivePython -B -m hive pantheon guide --edition edition.genie --level simple --pack starship
& $hivePython -B -m hive pantheon coverage
```

These query-only commands require no Store, model service or inference. Coverage should show 37 rows with readiness `UNKNOWN`, authority `NONE`, 338 catalog candidates and no eligible catalog model. A guide is not evidence of saved preferences or completed work. Keep fixture-mode settings limited to this disposable engineering session.

The wheel contains the exact accepted Python source and bundled public examples. The separate source ZIP contains the same 180 runtime payloads plus its README and manifest, without wheel metadata; use the wheel for installation. The package retains machine-specific constants in unrelated native adapters, which were not qualified by this deterministic acceptance. Do not treat those modules as automatically configured or authorized services.

Source identity remains a dirty shared overlay, pinned by file hashes. The installed identity is `installed_byte_snapshot`, with `git_commit: null` and `dirty: null`. The prior wheel beginning `5843ccac` lacks the coverage detachment fix; version text alone cannot distinguish them. Verify the full SHA-256 above.
