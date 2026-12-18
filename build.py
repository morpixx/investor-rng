"""Joins src/*.js (in name order) into game.js, the module that index.html loads."""
import pathlib
root = pathlib.Path(__file__).parent
parts = sorted((root / 'src').glob('*.js'))
(root / 'game.js').write_text('\n'.join(p.read_text(encoding='utf-8') for p in parts), encoding='utf-8')
print('game.js from', [p.name for p in parts])
