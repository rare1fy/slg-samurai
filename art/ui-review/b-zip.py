from pathlib import Path
import zipfile, json, re
base=Path(__file__).resolve().parent
src=base/'浮世朱印'
dest=base/'浮世朱印全套.zip'
meta=json.loads((src/'界面映射.json').read_text('utf-8'))
p=['图册.html','还原核对.md','逐屏索引.md','界面映射.json']+[r['path'] for r in meta['screens']+meta['plates']]
assert len(set(p))==len(p)
for doc in ('逐屏索引.md','还原核对.md'):
    links=re.findall(r'\]\(([^)]+)\)',(src/doc).read_text('utf-8'))
    for link in links:
        assert link in p,link
with zipfile.ZipFile(dest,'w',allowZip64=True) as package:
    for name in p:
        cm=zipfile.ZIP_STORED if name.lower().endswith(('.jpg','.png')) else zipfile.ZIP_DEFLATED
        package.write(src/name, '浮世朱印/'+name,compress_type=cm)
with zipfile.ZipFile(dest,'r') as package:
    assert package.testzip() is None
    assert len(package.namelist())==len(p)
print('full package OK',len(p),'files',dest.stat().st_size,'bytes')

