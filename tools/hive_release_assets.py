"""Resolve archived HIVE artifacts without changing the frozen publication hashes."""
from pathlib import Path
import hashlib
import json
import tempfile
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
ASSETS = json.loads((ROOT / 'hive/release-assets.json').read_text(encoding='utf-8'))['assets']


def asset_url(relative):
    return ASSETS[relative]['url'] if relative in ASSETS else '/hive/' + relative


def asset_path(relative):
    """Fetch only pinned Release assets; validate cached and downloaded bytes alike."""
    if relative not in ASSETS:
        path = (ROOT / 'hive' / relative).resolve()
        if not path.is_relative_to((ROOT / 'hive').resolve()):
            raise ValueError('Artifact outside HIVE: ' + relative)
        return path
    entry = ASSETS[relative]
    if not entry['url'].startswith('https://github.com/MomInc-MBS/mominc-mbs.github.io/releases/download/'):
        raise ValueError('Unapproved release origin: ' + relative)
    cache = Path(tempfile.gettempdir()) / 'hive-public-release-assets' / entry['sha256']
    path = cache / Path(relative).name
    raw = path.read_bytes() if path.is_file() else urlopen(entry['url'], timeout=45).read()
    if len(raw) != entry['bytes'] or hashlib.sha256(raw).hexdigest() != entry['sha256']:
        raise ValueError('Release artifact hash/size mismatch: ' + relative)
    if not path.is_file():
        cache.mkdir(parents=True, exist_ok=True)
        path.write_bytes(raw)
    return path


def relocate_links(text):
    """Generated reading views follow Releases; preserved source documents stay intact."""
    for relative, entry in ASSETS.items():
        for prefix in (
            'https://raw.githubusercontent.com/MomInc-MBS/mominc-mbs.github.io/main/hive/',
            'https://mominc.online/hive/',
            '/hive/',
        ):
            text = text.replace(prefix + relative, entry['url'])
    return text
