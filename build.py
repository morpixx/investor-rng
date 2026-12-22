"""Joins src/*.js (in name order) into game.js, the module that index.html loads.
Every build gets a version (a hash of the code and the page). It goes behind game.js?v=... in index.html and into
version.json, so an open game notices a newer build and loads it by itself."""
import datetime, hashlib, json, pathlib, re
root = pathlib.Path(__file__).parent
parts = sorted((root / 'src').glob('*.js'))
code = '\n'.join(p.read_text(encoding='utf-8') for p in parts)
(root / 'game.js').write_text(code, encoding='utf-8')
page = (root / 'index.html').read_text(encoding='utf-8')
tag = re.compile(r'src="game\.js(\?v=[\w.-]+)?"')
assert len(tag.findall(page)) == 1
v = hashlib.sha256((code + tag.sub('src="game.js"', page)).encode()).hexdigest()[:8]
(root / 'index.html').write_text(tag.sub(f'src="game.js?v={v}"', page), encoding='utf-8')
info = root / 'version.json'
old = json.loads(info.read_text()) if info.exists() else {}
if old.get('v') != v:
    info.write_text(json.dumps({'v': v, 'd': datetime.datetime.now(datetime.timezone.utc).strftime('%d %b %Y %H:%M UTC')}) + '\n')
print('version', v, 'from', [p.name for p in parts])
