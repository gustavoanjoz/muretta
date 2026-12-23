"""Converte SVGs do Phosphor (viewBox 256) em VectorDrawable do Android.

Uso: npm pack @phosphor-icons/core && tar xzf phosphor-icons-core-*.tgz
     python3 tools/phosphor-para-vetor.py package/assets app/src/main/res/drawable house house-fill ...
"""
import re, sys, pathlib
src = pathlib.Path(sys.argv[1]); out = pathlib.Path(sys.argv[2]); names = sys.argv[3:]
out.mkdir(parents=True, exist_ok=True)
for name in names:
    weight = 'fill' if name.endswith('-fill') else 'bold' if name.endswith('-bold') else 'regular'
    svg = (src / weight / f'{name}.svg').read_text()
    paths = re.findall(r'<path[^>]*\sd="([^"]+)"', svg)
    assert paths, name
    if '<circle' in svg or '<rect' in svg or '<line' in svg or '<polyline' in svg or '<polygon' in svg:
        raise SystemExit(f'forma nao suportada em {name}')
    body = ''.join(f'\n    <path android:fillColor="#FF000000" android:pathData="{d}" />' for d in paths)
    res = 'ic_ph_' + name.replace('-', '_')
    (out / f'{res}.xml').write_text(
        '<?xml version="1.0" encoding="utf-8"?>\n<!-- Phosphor Icons (MIT), ' + name + ' -->\n'
        '<vector xmlns:android="http://schemas.android.com/apk/res/android"\n'
        '    android:width="24dp" android:height="24dp"\n'
        '    android:viewportWidth="256" android:viewportHeight="256">' + body + '\n</vector>\n')
    print(res)
