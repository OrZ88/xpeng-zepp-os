"""Puts the built app where GitHub Pages serves it, and draws its QR codes.

    python3 tools/pack-install.py dist/<app>.zab <host>/<path of docs>
    python3 tools/pack-install.py dist/app.zab owner.github.io/repo

The .zab has to come from a *preview* build: the scanner of the Zepp app accepts
nothing else. It writes docs/install/my-xpeng-<width>.zip, one per kind of
screen, and docs/images/qr-<width>.png (needs `qrencode`).

A preview package says for how long it may be installed, two days by default.
The codes here have to work for as long as the version is the current one, so
that time is made longer. Nothing else of the package changes.
"""
import io
import json
import os
import subprocess
import sys
import zipfile

YEARS_10 = 10 * 365 * 24 * 3600
DOCS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'docs')


def each_file(data, change):
    """The same zip, with every file passed through change(name, bytes)."""
    out = io.BytesIO()
    with zipfile.ZipFile(io.BytesIO(data)) as old, zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as new:
        for info in old.infolist():
            new.writestr(info, change(info.filename, old.read(info)), info.compress_type)
    return out.getvalue()


def lasting(name, data):
    if name != 'app.json':
        return data
    app = json.loads(data)
    if app['packageInfo']['mode'] != 'preview':
        sys.exit('Not a preview build: the Zepp app would refuse it')
    app['packageInfo']['expiredTime'] = YEARS_10
    return json.dumps(app, ensure_ascii=False, separators=(',', ':')).encode()


def main(zab, site):
    os.makedirs(os.path.join(DOCS, 'install'), exist_ok=True)
    with zipfile.ZipFile(zab) as z:
        for zpk in json.loads(z.read('manifest.json'))['zpks']:
            width = zpk['platforms'][0]['screenResolution'].split('x')[0]
            data = each_file(z.read(zpk['name']), lambda n, d: each_file(d, lasting) if n.endswith('.zip') else d)
            file = f'install/my-xpeng-{width}.zip'
            with open(os.path.join(DOCS, file), 'wb') as f:
                f.write(data)
            url = f'zpkd1://{site}/{file}'
            subprocess.run(['qrencode', '-o', os.path.join(DOCS, 'images', f'qr-{width}.png'), '-s', '10', '-m', '4', url], check=True)
            print(zpk['version']['name'], len(data), url)


main(*sys.argv[1:])
