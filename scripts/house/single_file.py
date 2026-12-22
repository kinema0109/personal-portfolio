"""Packs the house into one HTML file that opens by double click: py scripts/house/single_file.py OUT.html
It builds the house for itself, with the Seer's panel and network inside instead of loaded later; dist/ is not touched.
Scripts, styles, fonts and art are inlined. The album's pictures and the CV are too large for that: they are copied beside OUT.html, into
folders named as on the site, so the file and its folders move together."""
import base64, re, shutil, subprocess, sys, tempfile
from pathlib import Path

repo = Path(__file__).resolve().parents[2]
public = repo / 'public'
temp = tempfile.TemporaryDirectory()
dist = Path(temp.name)
subprocess.run(['node', 'node_modules/vite/bin/vite.js', 'build', '-c', 'vite.house.config.ts', '--mode', 'single', '--outDir', temp.name, '--logLevel', 'warn'], cwd=repo, check=True)
MIME = {'.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml'}
uri = lambda data, mime: f'data:{mime};base64,{base64.b64encode(data).decode()}'
asset = lambda path: uri((dist / path.lstrip('/')).read_bytes(), MIME[Path(path).suffix])

page = (dist / 'house.html').read_text('utf8')
assert len(list((dist / 'house').glob('*.js'))) == 1, 'something is still loaded later'
js = (dist / re.search(r'src="/(house/[^"]+\.js)"', page)[1]).read_text('utf8')
css = (dist / re.search(r'href="/(house/[^"]+\.css)"', page)[1]).read_text('utf8')

css = re.sub(r',\s*url\([^)]+\.woff\)\s*format\([^)]*\)', '', css)      # every browser here reads woff2
css = re.sub(r'url\((/house/[^)]+)\)', lambda m: f'url({asset(m[1])})', css)
js = re.sub(r'"(/house/[^"]+\.png)"', lambda m: f'"{asset(m[1])}"', js)

# What the page loads only when asked for: relative addresses, and the files beside it.
js, albums = re.subn(r'`/(\$\{\w+\.file\})`', r'`\1`', js)
js, papers = re.subn(r'"/(cv/[^"]+)"', r'"\1"', js)
assert (albums, papers) == (1, 1), f'the addresses of the album or the CV have changed: {albums}, {papers}'
beside = sorted(set(re.findall(r'"((?:gallery|cv)/[^"]+\.\w+)"', js)))
for f in beside:
    to = Path(sys.argv[1]).parent / f
    to.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(public / f, to)

page = re.sub(r'\s*<link rel="(icon|stylesheet|modulepreload)"[^>]*>', '', page)
page = re.sub(r'\s*<script type="module"[^>]*></script>', '', page)
page = page.replace('</head>', f'<link rel="icon" href="{uri((public / "favicon.svg").read_bytes(), MIME[".svg"])}" />\n<style>{css}</style>\n</head>')
page = page.replace('</body>', '<script type="module">' + js.replace('</script', '<\\/script') + '</script>\n</body>')
left = re.findall(r'(?:src|href)="/[^"]*"|url\(/[^)]*\)', page)
print('still pointing at a server:', left)
Path(sys.argv[1]).write_text(page, 'utf8')
print(sys.argv[1], round(len(page.encode()) / 1e6, 2), 'MB, and beside it', len(beside), 'files')
