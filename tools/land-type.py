"""Rebuild the game's embedded webfonts with fontTools from the project root.
The optional first argument is the original LXGWWenKaiGBScreen.ttf path.
NotoSansSC.ttf and NotoSerifSC.ttf should be in the same source folder.
"""
from pathlib import Path
import re
import sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

source = Path(sys.argv[1] if len(sys.argv) > 1 else '../fonts/body_src/LXGWWenKaiGBScreen.ttf')
dest = Path('src/fonts')
dest.mkdir(exist_ok=True)
files = [Path('index.html'), Path('ui/layout.json'), Path('art/edo-cast/roster.js')]
for folder in ('src', 'art/edo-ui/runtime'):
    files.extend(p for p in Path(folder).rglob('*') if p.suffix in {'.ts', '.js', '.css', '.mjs'})
text = ''.join(p.read_text(encoding='utf8') for p in files)
# Include punctuation and player-visible values filled at runtime, not entire system fonts.
requested = {ord(c) for c in text if c.isprintable() or c == '\u3000'} | set(range(32,127))
required = set(map(ord, re.findall(r'[\u3400-\u9fff\u3041-\u3096\u30a1-\u30fa]', text)))
license_text = Path('art/preview/OFL.txt').read_text(encoding='utf8').split('\n', 2)[2]
notices = []
for path, filename, weight in [
    (source, 'land.woff', None),
    (source.with_name('NotoSansSC.ttf'), 'reading.woff', 600),
    (source.with_name('NotoSansSC.ttf'), 'strong.woff', 700),
    (source.with_name('NotoSerifSC.ttf'), 'print.woff', 650),
]:
    font = TTFont(path, recalcTimestamp=False)
    cmap = font.getBestCmap()
    letters = requested.intersection(cmap)
    missing = required - letters
    if missing:
        raise ValueError(path.name + ' missing ' + ''.join(map(chr, sorted(missing))))
    notices.append(path.stem + '\n' + font['name'].getDebugName(0))
    options = subset.Options()
    options.name_IDs = [0,1,2,3,4,5,6,13,14]
    options.name_languages = ['*']
    build = subset.Subsetter(options)
    build.populate(unicodes=letters)
    build.subset(font)
    if weight:
        instantiateVariableFont(font, {'wght': weight}, inplace=True)
    font.flavor = 'woff'
    font.save(dest / filename)
    print(filename, len(letters), 'codepoints,', (dest / filename).stat().st_size, 'bytes', flush=True)

(dest / 'OFL.txt').write_text('\n\n'.join(notices + [license_text]), encoding='utf8')
