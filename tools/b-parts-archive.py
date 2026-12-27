"""Pack B design layers without rendering, changing, or re-encoding images."""
from collections import Counter
from hashlib import sha256
from pathlib import Path
import json
import zipfile

root = Path(__file__).resolve().parents[1]
parts = root / 'art/edo-ui/b-parts'
inventory = json.loads((parts / 'inventory.json').read_text(encoding='utf8'))
output = parts / '浮世朱印拆件.zip'
assets = {}
path_to_entry = {}


def collect(p, group, boards=(), **props):
    path = (root / p).resolve()
    rel = path.relative_to(root).as_posix()
    assert '.local' not in path.parts and path.suffix in {'.png', '.webp', '.svg'}
    assert rel.startswith(('ui/assets/', 'art/edo-ui/b-parts/layers/', 'art/edo-ui/slices/webp/', 'art/edo-cast/'))
    digest = sha256(path.read_bytes()).hexdigest()
    item = assets.setdefault(digest, dict(path=rel, sha256=digest, size=path.stat().st_size,
                                         category=group, aliases=[], boards=[], **props))
    item['boards'] = sorted(set(item['boards']).union(boards))
    if rel != item['path'] and rel not in item['aliases']:
        item['aliases'].append(rel)
    path_to_entry[rel] = item['path']


runtime = sorted((root / 'ui/assets').glob('b-*'))
for p in runtime:
    collect(p, '游戏 B 版实装件')
for item in inventory['pieces']:
    base = parts / 'layers' / item['key']
    collect(base.with_suffix('.png'), '三倍拆件', item['boards'], name=item['label'],
            dimensions=[n * 3 for n in item['size']], mode=item['mode'])
    if item['svg']:
        collect(base.with_suffix('.svg'), '矢量源文件', item['boards'], name=item['label'])

# Only source components and native portraits. Do not package scene placeholders,
# playthrough captures, board thumbnails, or the retired horse-event designs.
for t in inventory['textures']:
    if not t['design']:
        continue
    for p in t['paths']:
        if p.startswith(('ui/assets/', 'art/edo-cast/', 'art/edo-ui/slices/webp/')):
            if Path(p).stem not in ('daily-bg', 'hero-veranda', 'inn-room') and not Path(p).stem.startswith('fair-'):
                collect(p, '设计源图层', t['design'])
for p in sorted((root / 'art/edo-ui/slices/webp').glob('icon-*.webp')):
    collect(p, '原始图标补充')

frames = {k: v for k, v in inventory['frames'].items() if 'ui/' + v['src'] in path_to_entry}
summary = dict(files=len(assets), runtime=len(runtime), layers=len(inventory['pieces']),
               categories=dict(Counter(v['category'] for v in assets.values())),
               aliases=len(path_to_entry)-len(assets), frames=len(frames))
manifest = dict(summary=summary, layoutSha256=inventory['layoutSha256'], frames=frames,
                files=list(assets.values()), projectPaths=path_to_entry)
description = f"""赤松奉行所 · 浮世朱印拆件

按工程根目录保留相对路径，解压至新目录查看。不要将所有素材整体覆盖到游戏目录。
ui/assets/b-* 有 {len(runtime)} 个实装资源文件。九切图边距和密度见 manifest.json 的 frames，src 相对 ui/。
art/edo-ui/b-parts/layers/ 包含 {len(inventory['pieces'])} 个三倍拆件，矢量件另附 SVG。像素尺寸见 dimensions。
其他目录含本作图标、立绘及供选用的组件。拆件保留原始字节，数量包含颜色变体。
同一内容只存一份。projectPaths 将工程原路径映射到包内实际文件，aliases 记录复用路径。
boards 为源稿图号。没有图号的实装件或补充图标以控件配置为准。静态引用不代表运行时已完成还原。
本包不含整屏效果图、实拍截图、旧骑马活动参考、存档或界面逻辑。动态数字、文字及按钮状态由程序绘制。
重新打包可在工程根目录运行 python tools/b-parts-archive.py。"""
temp = output.with_suffix('.zip.tmp')
with zipfile.ZipFile(temp, 'w', compression=zipfile.ZIP_DEFLATED) as z:
    z.writestr('说明.txt', description.encode('utf-8-sig'))
    z.writestr('manifest.json', json.dumps(manifest, ensure_ascii=False, indent=2))
    for item in assets.values():
        z.write(root / item['path'], item['path'])

with zipfile.ZipFile(temp) as z:
    assert z.testzip() is None
    assert len(z.namelist()) == len(assets) + 2
    assert json.loads(z.read('manifest.json')) == manifest
    for item in assets.values():
        assert sha256(z.read(item['path'])).hexdigest() == item['sha256']
    assert set(path_to_entry.values()) == set(z.namelist()) - {'说明.txt', 'manifest.json'}
    assert all(p.relative_to(root).as_posix() in z.namelist() for p in runtime)
temp.replace(output)
print(json.dumps(summary, ensure_ascii=False), output.stat().st_size, 'bytes verified')
