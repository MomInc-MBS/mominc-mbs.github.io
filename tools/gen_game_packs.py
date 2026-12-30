"""Inventory the bytes needed by each game, including assets selected later in play.

Run after editing website assets: python tools/gen_game_packs.py
Uses Git's blob inventory so a sparse checkout can regenerate without downloading models.
Working files override Git, so run before committing. No timestamps or build dependency.
"""
from pathlib import Path
import argparse
import hashlib
import html
import json
import posixpath
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
EXT = {'.html', '.js', '.mjs', '.css', '.json', '.png', '.jpg', '.jpeg', '.webp',
       '.svg', '.gif', '.mp4', '.webm', '.mp3', '.m4a', '.wav', '.glb', '.obj', '.mtl',
       '.ttf', '.woff', '.woff2', '.webmanifest'}
TEXT = {'.html', '.js', '.mjs', '.css', '.json', '.mtl', '.webmanifest'}
SLUGS = ['mominc', 'girlfriend', 'lilboyfriend', 'corgi', 'djscratch', 'fuel', 'goon', 'war-room', 'armie', 'handborne', 'misinformation']
# Installable apps (apps/apps.json): one lean pack per ready PWA, named app-<id>.
APPS = {a['pack']: a for a in ({**a, **a['web'], 'type': 'pwa'} if 'web' in a else a for a in json.loads((ROOT / 'apps/apps.json').read_text(encoding='utf-8'))['apps'])  # 'web' = PWA half of an apk record
        if a['type'] == 'pwa' and a['status'] == 'ready'}
SLUGS += sorted(APPS)
# Optional on-demand packs of an app (e.g. Hand models): exactly their listed files, nothing scanned in.
OPTIONAL = {o['pack']: o for a in APPS.values() for o in a.get('optionalPacks', [])}
SLUGS += sorted(OPTIONAL)


def google_font_styles(source):
    """Collect concrete font stylesheet URLs, never JS template expressions."""
    return {html.unescape(url) for url in re.findall(
        r'https://fonts\.googleapis\.com/[^\s\"\'<>`]+', source
    ) if '${' not in url}


def working_record(path, file_path):
    """Return the blob Git will commit, not checkout-specific Windows bytes."""
    raw = file_path.read_bytes()
    filtered_sha = subprocess.check_output(
        ['git', 'hash-object', f'--path={path}', str(file_path)], cwd=ROOT, text=True
    ).strip()
    candidates = [raw]
    normalized = raw.replace(b'\r\n', b'\n')
    if normalized != raw:
        candidates.append(normalized)
    for data in candidates:
        sha = hashlib.sha1(b'blob ' + str(len(data)).encode() + b'\0' + data).hexdigest()
        if sha == filtered_sha:
            return sha, len(data)
    raise ValueError(f'Could not reproduce Git filters for {path}')


def build(refresh=False):
    inventory = {}
    previous = {}
    for line in subprocess.check_output(['git', 'ls-tree', '-r', '-l', 'HEAD'], cwd=ROOT, text=True).splitlines():
        info, path = line.split('\t')
        _, kind, sha, size = info.split()
        if kind == 'blob':
            inventory[path] = (sha, int(size))
    if refresh:
        # A code-only repair can retain the existing dependency lists in a sparse
        # checkout. Do not use this mode when adding/removing asset references.
        for slug in SLUGS:
            previous[slug] = json.loads((ROOT / 'tv/game-packs' / f'{slug}.json').read_text())

    # Query the worktree once. Running `git diff --quiet` for every asset makes
    # regeneration needlessly slow on large game packs, especially on Windows.
    changed = set(subprocess.check_output(
        ['git', 'diff', '--name-only', 'HEAD'], cwd=ROOT, text=True
    ).splitlines())

    def overlay(path, file_path):
        # Keep HEAD's exact deployed blob for unchanged files. This matters for
        # historical mixed-line-ending files that Git intentionally leaves alone.
        unchanged = path in inventory and path not in changed
        if not unchanged:
            inventory[path] = working_record(path, file_path)
    # Root-level scripts were previously read only from HEAD, leaving the worker
    # one commit behind even when manifests were generated before committing.
    for f in ROOT.iterdir():
        if f.is_file() and f.suffix in EXT:
            overlay(f.name, f)
    # Include the locally bundled shader engine before its first commit, so a
    # literal lazy import is followed by the dependency scan just like other JS.
    # Only this vendor subtree is overlaid; unrelated vendor assets stay in HEAD.
    for base in ['tv', 'games', 'play', 'gala', 'handborne', 'arcade', 'apps', 'vendor/shaders']:
        for f in (ROOT / base).rglob('*'):
            if f.is_file() and f.suffix in EXT and 'game-packs' not in f.parts:
                path = f.relative_to(ROOT).as_posix()
                overlay(path, f)

    def usable(path):
        return (path != 'game-assets-sw.js' and Path(path).suffix in EXT and not any(x in path.split('/') for x in ['source', '_next', '.vite', 'downloads', 'game-packs'])
                and not path.endswith('.map') and '_runtime-probe' not in path and '_goon-quarantined' not in path)

    files = {p for p in inventory if usable(p)}
    by_name = {}
    for path in sorted(files):
        by_name.setdefault(Path(path).name, []).append(path)
    texts = {}

    def read(path):
        if path not in texts:
            f = ROOT / path
            texts[path] = f.read_text(encoding='utf-8', errors='replace') if f.exists() else subprocess.check_output(['git', 'show', 'HEAD:' + path], cwd=ROOT).decode('utf-8', errors='replace')
        return texts[path]

    def under(prefix):
        return {p for p in files if p.startswith(prefix)}

    shared = {p for p in files if p.startswith('tv/') and p.count('/') == 1 and Path(p).suffix in {'.js', '.css'}}
    shared |= {'tv/index.html', 'tv/assets/mom-inc-mark.png'}
    vendor = under('tv/assets/armie-intro/vendor/')
    output = ROOT / 'tv/game-packs'
    output.mkdir(exist_ok=True)
    def write(slug, selected, fonts):
        assets = [{'url': '/' + p, 'revision': inventory[p][0], 'bytes': inventory[p][1]} for p in sorted(selected)]
        manifest = {'schema': 1, 'game': slug, 'assets': assets, 'fontStyles': sorted(fonts)}
        manifest['version'] = hashlib.sha256(json.dumps(manifest, sort_keys=True).encode()).hexdigest()[:20]
        (output / f'{slug}.json').write_text(json.dumps(manifest, indent=2) + '\n')
        unique = {a['revision']: a['bytes'] for a in assets}
        print(f'{slug}: {len(assets)} files, {sum(unique.values()) / 1048576:.1f} MiB (shared files download once)')

    for slug in SLUGS:
        if refresh:
            selected = {a['url'].lstrip('/') for a in previous[slug]['assets'] if usable(a['url'].lstrip('/'))}
            write(slug, selected, previous[slug]['fontStyles'])
            continue
        if slug in OPTIONAL:
            write(slug, set(OPTIONAL[slug]['files']), set())
            continue
        # App packs stay lean: their own files, shared shell, loader, then the literal-reference scan.
        selected = set() if slug in APPS else set(shared)
        if slug in APPS:
            for prefix in APPS[slug].get('include', []):   # an iframe app's reused page
                selected |= under(prefix)
            selected |= under(f"apps/{APPS[slug]['id']}/") | {'apps/install.mjs', 'apps/update.mjs', 'apps/shell.css', 'apps/shell.mjs', 'tv/game-loader.js'}
            selected |= {p for p in APPS[slug].get('packFiles', []) if p in files}
        selected |= {p for p in files if p in {f'tv/channels/{slug}.html', f'tv/channels/{slug}.js',
                                              f'games/{slug}/index.html', f'play/{slug}/index.html', f'tv/assets/marks/{slug}.png'}}
        if slug in {'djscratch', 'fuel', 'corgi', 'lilboyfriend', 'armie', 'goon', 'war-room'}:
            selected |= vendor
        if slug == 'armie':
            # Every family/style is available before Armie's character selector appears.
            selected |= {p for p in under('tv/assets/armie-intro/') if '/myr5/' not in p}
            selected |= under('tv/assets/armie-intro/myr5/models/') | under('tv/assets/armie-intro/myr5/styles/')
            selected |= under('tv/assets/armie-intro/myr5/animation/styles/')
            selected |= {'tv/assets/armie-intro/myr5/index.html', 'tv/assets/armie-intro/myr5/animation/index.html'}
            selected |= {p for p in under('handborne/models/') if re.search(r'family-(20|21|22)\.glb$', p)}
        if slug == 'handborne':
            selected |= {'handborne/index.html', 'handborne/decisions.js', 'handborne/buynow.js', 'handborne/companion.mjs', 'tv/assets/helping-hand-badge.png'}
            selected |= under('handborne/models/') | under('handborne/previews/') | under('handborne/fonts/')
        if slug == 'goon':
            selected |= {p for p in under('gala/') if not any(x in p for x in ['war-room', 'terminal', 'hologram'])}
            selected.add('tv/games/goon/index.html')
        if slug == 'war-room':
            selected |= {p for p in under('gala/') if p not in {'gala/index.html', 'gala/music.html'}}
            selected |= {'tv/channels/goon.html', 'tv/games/goon/war-room.html', 'play/war-room/index.html'}
            selected.add('tv/assets/armie-intro/myr5/models/myr5.glb')
        if slug == 'fuel':
            selected |= under('arcade/tub-flight/')
        if slug == 'misinformation':
            selected |= under('play/misinformation/')
        if slug == 'corgi':
            selected |= {p for p in files if re.fullmatch(r'tv/assets/school-drawing-[123]\.png', p)}

        # Literal references plus explicit dynamic catalogs above. HTML navigation links
        # do not pull other games into this pack. Fragments resolve assets against /tv/.
        queue = list(selected)
        fonts = set()
        while queue:
            path = queue.pop()
            if Path(path).suffix not in TEXT:
                continue
            # Inline illustration data is already counted in its HTML blob. Strip
            # it before scanning references (and never rescan a megabyte token).
            source = re.sub(r'data:[^,\s\"\']+,[^\s\"\'<>]+', '', read(path))
            source = re.sub(r'/\*.*?\*/|^\s*//[^\n]*', '', source, flags=re.S | re.M)
            # The course opens directly, even inside its app iframe. Keep the
            # shared TV page in the pack, but its display fonts are not part
            # of this game and must not block an offline course download.
            if not (slug == 'misinformation' and path == 'tv/index.html'):
                fonts.update(google_font_styles(source))
            refs = set(re.findall(r'(?<![\w./@-])[\w./@-]{1,240}\.(?:js|mjs|css|json|png|jpg|jpeg|webp|svg|gif|mp4|webm|mp3|wav|glb|obj|mtl|ttf|woff2?)\b', source))
            for ref in refs:
                if Path(path).suffix in {'.js', '.mjs', '.json'} and Path(ref).suffix in {'.js', '.mjs'} and '/' not in ref:
                    # Questionnaire answers cite source filenames. They are prose,
                    # not imports, and must not download the other channel's game.
                    continue
                candidates = [ref.lstrip('/')] if ref.startswith('/') else [
                    posixpath.normpath(posixpath.join(posixpath.dirname(path), ref)),
                    posixpath.normpath(posixpath.join('tv', ref)),
                    posixpath.normpath(posixpath.join('tv/assets', ref))]
                if '/' not in ref and Path(ref).suffix not in TEXT:
                    candidates += by_name.get(ref, [])
                for candidate in candidates:
                    if candidate in files and candidate not in selected:
                        selected.add(candidate)
                        queue.append(candidate)
                        break
        if slug == 'lilboyfriend':
            # The museum (play/lilboyfriend) never loads other games' art, the TV shell's
            # shader engine/arcade, or the locked horror edition. They fetch from the network if reached.
            selected = {p for p in selected if not re.search(
                r'^(arcade/|vendor/shaders/|shader-)|drgf-paper|brushed-aluminum|corgi-badge|helping-hand-badge|-horror|myr5-sticker|website-bezel', p)}
        if slug in APPS:
            selected.discard('tv/assets/helping-hand-badge.png')  # only Helping Hand's loader uses it
        selected -= set(APPS.get(slug, {}).get('packSkip', []))  # story-only art an app never shows
        if slug in {'misinformation', 'app-misinformation'}:
            # Archive is dynamically imported on demand. Keep it usable offline
            # even if the future literal-reference scan ignores import().
            archive = 'play/misinformation/catalog.js'
            if archive not in files:
                raise FileNotFoundError(archive)
            selected.add(archive)
        selected.discard('apps/releases.json')  # always fetched live; its PWA versions are hashes of these packs (circular otherwise)
        write(slug, selected, fonts)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--refresh', action='store_true', help='Refresh bytes only; retain existing asset membership (code-only repairs).')
    build(refresh=parser.parse_args().refresh)
