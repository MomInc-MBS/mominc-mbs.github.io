"""Check walkthrough links/commands; --install reruns the published Windows setup.

No model calls. --install also checks an isolated venv with pinned PyYAML from PyPI;
this is dependency isolation on the current machine, not second-device qualification.
"""
from pathlib import Path
import argparse
import hashlib
import html
import json
import os
import re
import shutil
import subprocess
import tempfile
from datetime import datetime, timezone
from hive_release_assets import ASSETS, asset_path

ROOT = Path(__file__).resolve().parents[1]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--install', action='store_true')
    parser.add_argument('--report', type=Path)
    args = parser.parse_args()
    page = (ROOT / 'hive/walkthrough/index.html').read_text(encoding='utf-8')
    steps = re.findall(r'<section class="walk-step"[^>]+id="(W\d+)".*?</section>', page, re.S)
    assert steps == ['W01', 'W02', 'W03', 'W04', 'W05'], steps
    blocks = {}
    for step in steps:
        section = re.search(r'<section class="walk-step"[^>]+id="' + step + r'".*?</section>', page, re.S)[0]
        assert section.count('<h2 ') == 1 and section.count('<pre>') == 1, step
        blocks[step] = html.unescape(re.search(r'<pre><code>(.*?)</code></pre>', section, re.S)[1])
    install = (ROOT / 'hive/implementation/unified-v4-20261208/INSTALL.md').read_text(encoding='utf-8')
    recorded = re.search(r'```powershell\n(.*?)\n```', install, re.S)[1]
    assert blocks['W02'] + '\n' + blocks['W03'] == recorded, 'Page commands drift from recorded INSTALL.md'
    assert 'PS>' not in blocks['W03'] and '…' not in blocks['W03'], 'Commands must paste cleanly'
    assert page.count('class="build-stamp"') == 1
    assert (ROOT / 'hive/index.html').read_text(encoding='utf-8').count('Start the walkthrough') == 1
    assert '/hive/walkthrough/' in (ROOT / 'hive/sitemap.xml').read_text(encoding='utf-8')
    publication = json.loads((ROOT / 'hive/implementation/unified-v4-20261208-publication.json').read_text(encoding='utf-8'))
    for relative, entry in ASSETS.items():
        assert {k:entry[k] for k in ('sha256', 'bytes')} == publication['files'][relative]
        assert not (ROOT / 'hive' / relative).exists(), 'Release asset remains in Pages: ' + relative
        assert '/hive/' + relative not in page, 'Old link on walkthrough: ' + relative
    report = dict(schema='hive-walkthrough-check-v1', as_of=datetime.now(timezone.utc).isoformat(),
                  static=True, commands_match_install=True, steps=steps,
                  release_assets=len(ASSETS), new_hive_model_calls=0)
    if args.install:
        env = dict(os.environ)
        env.pop('PYTHONPATH', None)
        env.update(HIVE_RESOURCE_FIXTURE='1', HIVE_RUNTIME_PROFILE='development',
                   PYTHONDONTWRITEBYTECODE='1', PYTHONIOENCODING='utf-8')
        trial = Path(tempfile.mkdtemp(prefix='hive-walkthrough-'))
        wheel = asset_path(publication['download'])
        shutil.copyfile(wheel, trial / wheel.name)
        # Preserve the exact pasted commands; only redirect query stdout for inspection.
        script = blocks['W02'] + '\n'
        for index, command in enumerate(blocks['W03'].splitlines()):
            dest = (trial / f'query-{index}.json').as_posix().replace("'", "''")
            script += command + f" | Out-File -LiteralPath '{dest}' -Encoding utf8\n"
            script += "if ($LASTEXITCODE -ne 0) { throw 'Query failed' }\n"
        script += "& $hivePython -B -c \"import hive,yaml,json; print(json.dumps({'hive':hive.__file__,'yaml':yaml.__version__}))\""
        script += f" | Out-File -LiteralPath '{(trial / 'identity.json').as_posix()}' -Encoding utf8\n"
        script += f"$trialRoot | Out-File -LiteralPath '{(trial / 'installed-root.txt').as_posix()}' -Encoding utf8\n"
        ps = trial / 'published-commands.ps1'
        ps.write_text(script, encoding='utf-8')
        subprocess.run(['powershell.exe', '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', str(ps)],
                       cwd=trial, env=env, check=True, capture_output=True, timeout=120)
        installed_root = Path((trial / 'installed-root.txt').read_text(encoding='utf-8-sig').strip())
        identity = json.loads((trial / 'identity.json').read_text(encoding='utf-8-sig'))
        assert Path(identity['hive']).resolve().is_relative_to((installed_root / 'venv').resolve())
        assert identity['yaml'] == '6.0.3'
        assert {p.name for p in installed_root.iterdir()} == {'venv'}, 'Query setup created unexpected state'
        outputs = [json.loads((trial / f'query-{i}.json').read_text(encoding='utf-8-sig')) for i in range(4)]
        assert outputs[0]['executable']['models'] == 0 and outputs[0]['executable']['topology'] == 'RULES'
        assert len(outputs[3]['coverage_rows']) == 37 and outputs[3]['authority'] == 'NONE'
        assert all(r['readiness'] == 'UNKNOWN' for r in outputs[3]['coverage_rows'])
        assert outputs[3]['catalog']['eligible_count'] == 0
        report['published_setup'] = dict(ok=True, python='3.11', pyyaml=identity['yaml'], query_processes=4,
                                         system_site_packages=True, installed_import=True, no_store_created=True,
                                         stdout_sha256=[hashlib.sha256((trial / f'query-{i}.json').read_bytes()).hexdigest() for i in range(4)])
        clean = trial / 'isolated'
        subprocess.run(['py', '-3.11', '-B', '-m', 'venv', str(clean)], check=True, env=env, capture_output=True)
        python = clean / 'Scripts/python.exe'
        subprocess.run([str(python), '-B', '-m', 'pip', 'install', '--disable-pip-version-check', '--no-input',
                        '--no-cache-dir', '--only-binary=:all:', 'PyYAML==6.0.3'], check=True, env=env, capture_output=True, timeout=120)
        subprocess.run([str(python), '-B', '-m', 'pip', 'install', '--no-index', '--no-deps', str(wheel)],
                       check=True, env=env, capture_output=True, timeout=60)
        clean_cwd = trial / 'clean-cwd'
        clean_cwd.mkdir()
        isolated = []
        for command in blocks['W03'].splitlines():
            vector = command.split(' -m ', 1)[1].split()
            completed = subprocess.run([str(python), '-B', '-m', *vector], cwd=clean_cwd, env=env,
                                       check=True, capture_output=True, text=True, timeout=60)
            isolated.append(json.loads(completed.stdout))
        assert 'include-system-site-packages = false' in (clean / 'pyvenv.cfg').read_text()
        assert isolated[0] == outputs[0] and isolated[1] == outputs[1] and isolated[3] == outputs[3]
        assert not list(clean_cwd.iterdir()), 'Isolated queries created unexpected state'
        report['isolated_setup'] = dict(ok=True, system_site_packages=False, query_processes=4,
                                        pyyaml='6.0.3', dependency_install_from_pypi=True,
                                        wheel_install_offline=True, no_store_created=True,
                                        supported_registry_coverage_equal=True)
        report['limitations'] = ['Same Windows machine, not a fresh physical machine or second-device test.',
                                'Isolated dependency setup is supplemental; published commands retain the recorded system-site-packages setup.',
                                'Query-only smoke; no job, model service or new runtime qualification.']
        print('Local raw output: ' + str(trial))
    if args.report:
        args.report.parent.mkdir(parents=True, exist_ok=True)
        args.report.write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')
    print(json.dumps(report, indent=2))


if __name__ == '__main__':
    main()
