"""Crea la versión de un solo archivo (con las imágenes adentro) para abrir la app en Claude.
Uso: python3 herramientas/version-claude.py salida.html"""
import base64, glob, json, os, sys
s = open('index.html').read()
d = {os.path.basename(f)[:-5]: base64.b64encode(open(f, 'rb').read()).decode() for f in glob.glob('img/*.webp')}
a = 'url(img/${IM[k]}.webp)'
assert s.count(a) == 1
s = s.replace(a, 'url(data:image/webp;base64,${FOTOS[IM[k]]})').replace('const IM=', 'const FOTOS=' + json.dumps(d) + ';\nconst IM=', 1)
open(sys.argv[1], 'w').write(s)
