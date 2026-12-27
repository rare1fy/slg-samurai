// Build the side-by-side review from the two recordings of the same castle save.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {chromium} from 'playwright-core'
const folder='.local/type-check/'
const read=f=>JSON.parse(readFileSync(folder+f,'utf8'))
const before=read('before/capture.json'),after=read('after/capture.json')
assert.equal(before.saveSha256,after.saveSha256)
assert.deepEqual(before.viewport,after.viewport)
assert.equal(after.errors.length,0)
const ids=['03-upgrade','01-city','02-wheel','04-duty']
const labels=['升级天守阁','主城任务','建筑轮盘','值班安排']
const boards=['b_govern_upgrade_0','b_notice_focus','b_guide117','b_world_duty']
const gaps=[
 '升级效果和所需条件已用宋体。标题旁还缺家纹，横幅右侧的底色偏亮。',
 '底部任务已用文楷。左上角仅显示限时章节。参考稿是早期引导，实包是升五级的存档。场景亮度和任务条样式仍有差异。',
 '轮盘已有三个操作图标，缺少图标下的文字和底牌。建筑名下方也缺墨色底牌。',
 '标题和奉行所名称已有字体区分。蓝色标题栏、摘要背景和两项操作的样式仍与 B 稿不同。'
]
const dest='art/edo-ui/experience/type'
mkdirSync(dest,{recursive:true})
for(const name of ids){
 const a=before.captures.find(x=>x.name===name),b=after.captures.find(x=>x.name===name)
 assert.ok(a&&b&&a.quest===b.quest&&a.screen===b.screen&&b.castle===a.castle)
 assert.ok(b.fonts.includes('West Gate Kai')&&b.fonts.includes('Akamatsu Song')&&b.fonts.includes('Akamatsu Sans'))
 for(const set of ['before','after'])writeFileSync(dest+'/'+name+'-'+set+'.png',readFileSync(folder+set+'/'+name+'.png'))
}
const report='docs/界面字体对照.html'
const markup=`<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>赤松奉行所 · 字体实测</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f8f3e9;color:#302821;font:14px/1.6 "Microsoft YaHei",sans-serif}
@font-face{font-family:Kai;src:url("../src/fonts/land.woff")}main{max-width:840px;margin:auto;padding:24px 22px}h1{margin:0;font:700 25px/1.6 Kai,KaiTi,serif;letter-spacing:1px}
small{color:#846951;display:block}nav{display:flex;gap:6px;margin:16px 0 5px;flex-wrap:wrap}
button{border:1px solid #c8ba9e;padding:7px 15px;border-radius:2px;background:none;cursor:pointer;font:inherit}
button[aria-pressed=true]{background:#a53521;color:#fff3d6;border-color:#a53521}
section{display:grid;grid-template-columns:1fr 1fr;gap:16px}
figure{margin:0}figcaption{font-weight:bold;margin:7px 0}figure:last-child figcaption{color:#a53521}
img{width:100%;height:auto;display:block;box-shadow:0 1px 5px #30282024}p{color:#675541;margin:14px 0}
@media(max-width:600px){main{padding:12px}section{gap:7px}button{padding:4px 7px;font-size:13px}h1{font-size:20px}}
</style>
<main><h1>赤松奉行所 · 字体实测</h1>
<small>游戏实包　/　第 117 步存档　/　390 × 844</small>
<nav>${labels.map(x=>'<button>'+x+'</button>').join('')}</nav>
<div><button id="old">对照旧版</button> <button id="design">对照 B 稿</button></div>
<p id="gap"></p>
<section>${['调整前','调整后'].map((s,i)=>'<figure><figcaption>'+s+'</figcaption><a target="_blank"><img alt="'+s+'" width="390" height="844"></a></figure>').join('')}</section>
<p>两次从同一存档进入，按相同顺序点击，倒计时和行人位置随时间变化。B 稿是设计参考，画幅和数据与实包有差别。点图查看原图。</p>
</main>
<script>
const ids=${JSON.stringify(ids)}
const boards=${JSON.stringify(boards)},gaps=${JSON.stringify(gaps)}
const tabs=Array.from(document.querySelectorAll('nav button'))
let current=0,design=false
const modes=[document.querySelector('#old'),document.querySelector('#design')]
modes.forEach((t,i)=>t.onclick=()=>{design=i===1;show(current)})
function show(index){
 current=index
 modes.forEach((t,i)=>t.setAttribute('aria-pressed',i===Number(design)))
 document.querySelector('#gap').textContent=gaps[index]
 document.querySelector('figcaption').textContent=design?'B 稿':'调整前'
 tabs.forEach((t,i)=>t.setAttribute('aria-pressed',i===index))
 document.querySelectorAll('img').forEach((image,i)=>{
  const path=design&&!i?'../art/ui-review/浮世朱印/原图/'+boards[index]+'.png':'../art/edo-ui/experience/type/'+ids[index]+'-'+(i?'after':'before')+'.png'
  image.alt=image.closest('figure').querySelector('figcaption').textContent
  image.src=path;image.parentNode.href=path
 })
}
tabs.forEach((t,i)=>t.onclick=()=>show(i))
show(0)
</script></html>`
writeFileSync(report,markup)
const b=await chromium.launch({channel:'chrome',args:['--mute-audio']})
try{
 const p=await b.newPage({viewport:{width:856,height:1120}})
 await p.goto(pathToFileURL(resolve(report)).href)
 for(const [i,id] of ids.entries()){
  await p.locator('button').nth(i).click()
  await p.evaluate(()=>Promise.all(Array.from(document.images,im=>im.decode())))
  if(i===0)await p.locator('section').screenshot({path:dest+'/upgrade-comparison.png'})
  assert.ok(await p.locator('img').last().evaluate((node,key)=>node.src.includes(key),id))
  await p.locator('#design').click()
  await p.evaluate(()=>document.images[0].decode())
  assert.ok(await p.locator('img').first().evaluate((node,key)=>node.src.includes(key),boards[i]))
  await p.locator('#old').click()
 }
}finally{await b.close()}
console.log('Verified',report)
