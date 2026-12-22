"""Packs the built house (dist/house.html) into one HTML file that opens by double click.
Run after `npm run build`: py scripts/house/single_file.py OUT.html
Scripts, styles, fonts and art are inlined."""
import base64, re, sys
from pathlib import Path

dist = Path(__file__).resolve().parents[2] / 'dist'
MIME = {'.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml'}
uri = lambda data, mime: f'data:{mime};base64,{base64.b64encode(data).decode()}'
asset = lambda path: uri((dist / path.lstrip('/')).read_bytes(), MIME[Path(path).suffix])

page = (dist / 'house.html').read_text('utf8')
js = (dist / re.search(r'src="/(house/[^"]+\.js)"', page)[1]).read_text('utf8')
css = (dist / re.search(r'href="/(house/[^"]+\.css)"', page)[1]).read_text('utf8')

css = re.sub(r',\s*url\([^)]+\.woff\)\s*format\([^)]*\)', '', css)      # every browser here reads woff2
css = re.sub(r'url\((/house/[^)]+)\)', lambda m: f'url({asset(m[1])})', css)
js = re.sub(r'"(/house/[^"]+\.png)"', lambda m: f'"{asset(m[1])}"', js)

page = re.sub(r'\s*<link rel="(icon|stylesheet|modulepreload)"[^>]*>', '', page)
page = re.sub(r'\s*<script type="module"[^>]*></script>', '', page)
page = page.replace('</head>', f'<link rel="icon" href="{uri((dist / "favicon.svg").read_bytes(), MIME[".svg"])}" />\n<style>{css}</style>\n</head>')
page = page.replace('</body>', '<script type="module">' + js.replace('</script', '<\\/script') + '</script>\n</body>')
left = re.findall(r'(?:src|href)="/[^"]*"|url\(/[^)]*\)', page)
print('still pointing at a server:', left)
Path(sys.argv[1]).write_text(page, 'utf8')
print(sys.argv[1], round(len(page.encode()) / 1e6, 2), 'MB')
