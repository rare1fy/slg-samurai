"""Rebuild the small webfont for the West Gate sequence and street calls.

Run from the project root with fontTools installed. Pass an alternate
path to the unmodified LXGWWenKaiGBScreen.ttf as the first argument.
"""
import re
import sys
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont

src = Path(sys.argv[1] if len(sys.argv)>1 else '../fonts/body_src/LXGWWenKaiGBScreen.ttf')
dest = Path('src/fonts')
dest.mkdir(exist_ok=True)
font = TTFont(src, recalcTimestamp=False)
notice = font['name'].getDebugName(0)
license_text = Path('art/preview/OFL.txt').read_text(encoding='utf8').split('\n', 2)[2]
content = '录快进开启声音'
for file in ['siege-lines', 'street-cues', 'join-lines', 'join-scene', 'engine/recruit-yard', 'land-lines', 'engine/roadside', 'prologue-lines']:
    content += Path('src', file + '.ts').read_text(encoding='utf8')
letters = set(re.findall(r'[一-鿿ぁ-ヿ、。「」、？！：，……“”（）——]', content))
missing = letters - set(map(chr, font.getBestCmap()))
if missing:
    raise ValueError('Missing glyphs: ' + ''.join(sorted(missing)))
options = subset.Options()
options.name_IDs = [0,1,2,3,4,5,6,13,14]
options.name_languages = ['*']
subsetter = subset.Subsetter(options)
subsetter.populate(text=''.join(sorted(letters)))
subsetter.subset(font)
font.flavor = 'woff'
font.save(dest / 'land.woff')
(dest / 'OFL.txt').write_text(notice + '\n\n' + license_text, encoding='utf8')
print('West Gate webfont', len(letters), 'characters')
