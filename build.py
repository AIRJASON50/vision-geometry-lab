"""Build a self-contained site. No CDN, server runtime or web fonts."""
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parent
DOCS = ROOT / 'docs'
DOCS.mkdir(exist_ok=True)
js = subprocess.check_output(
    ['esbuild', 'src/main.js', '--bundle', '--minify', '--legal-comments=none', '--target=es2020'],
    cwd=ROOT
).decode()
license_text = (ROOT / 'src/vendor/LICENSE').read_text(encoding='utf-8')
base = (ROOT / 'src/base.html').read_text(encoding='utf-8')
assert base.count('/*APP*/') == 1
app = '/*\n' + license_text + '\n*/\n' + js.replace('</script', r'<\/script')
html = base.replace('/*APP*/', app)
assert 'data:video' not in html and 'file:///' not in html
(DOCS / 'index.html').write_text(html, encoding='utf-8', newline='\n')
