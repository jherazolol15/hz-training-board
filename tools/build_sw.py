"""Regenera la lista de archivos y la versión de caché de sw.js.
Ejecutar desde la raíz del repo después de cualquier cambio:  python3 tools/build_sw.py"""
import os, json, hashlib, re
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(root)
js = ''.join(open(os.path.join('js', f)).read() for f in sorted(os.listdir('js')) if f.endswith('.js'))
faltan = [v for v in re.findall(r'data-v="(\w+)"', open('index.html').read()) if not re.search(r'\bV\.' + v + r'\s*=', js)]
if faltan: raise SystemExit('ERROR: secciones del menú sin vista en js/: ' + ', '.join(faltan))
skip_dirs = ('.git', 'tools', 'lotes')
files = []
for d, ds, fs in os.walk('.'):
    ds[:] = [x for x in ds if x not in skip_dirs]
    for f in fs:
        p = os.path.join(d, f)[2:]
        if p in ('sw.js', 'README.md', '.nojekyll', 'thumb.png') or p.startswith('.'):
            continue
        files.append(p)
files.sort()
h = hashlib.sha256(b''.join(open(f, 'rb').read() for f in files)).hexdigest()[:10]
s = open('sw.js').read()
s = re.sub(r"const V = 'hz-[0-9a-f]+';", f"const V = 'hz-{h}';", s)
s = re.sub(r"const CORE = \[.*?\];", "const CORE = " + json.dumps(['./'] + files, ensure_ascii=False) + ";", s, flags=re.S)
open('sw.js', 'w').write(s)
print(len(files), 'archivos · caché', h)
