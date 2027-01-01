#!/usr/bin/env python3
"""Samler src/ og data/ til én index.html. Brug: python3 tools/byg.py"""
import base64, hashlib, pathlib
R = pathlib.Path(__file__).resolve().parent.parent
laes = lambda p: (R / p).read_text(encoding='utf-8')
js = '\n'.join(laes(f'src/{f}.js') for f in ['kort', 'ruter', 'medier', 'eksport', 'demo', 'import', 'app'])
assert '</script' not in js.lower()
csp = ("default-src 'none'; script-src 'sha256-" + base64.b64encode(hashlib.sha256(js.encode()).digest()).decode() +
       "'; style-src 'unsafe-inline'; img-src data: blob: https:; media-src https:; frame-src https://www.youtube-nocookie.com https://player.vimeo.com; connect-src 'none'; base-uri 'none'; form-action 'none'")
data = '<!-- Kortdata: © OpenStreetMap-bidragydere, ODbL 1.0. Bynavne uden for de fem kommuner: GeoNames, CC BY 4.0. Formatet er beskrevet i maptool/tools/kortformat.py -->\n' + '\n'.join(
    f'<script type="text/plain" id="{n}">{laes(f"data/{n}.txt")}</script>' for n in ['kortdata', 'minidata', 'adresser', 'byer'])
ud = laes('src/index.html')
for a, b in [('%CSP%', csp), ('/*%STYLE%*/', laes('src/style.css')), ('<!--%DATA%-->', data), ('/*%SCRIPT%*/', js)]:
    assert a in ud, a
    ud = ud.replace(a, b, 1)
(R / 'index.html').write_text(ud, encoding='utf-8', newline='\n')
print('index.html:', round(len(ud.encode()) / 1024), 'kB')
