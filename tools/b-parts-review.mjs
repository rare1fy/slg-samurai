// Compare real gameplay captures separately from seeded interaction tests.
import {chromium} from 'playwright-core'
import {mkdirSync,readFileSync,writeFileSync,copyFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {isDeepStrictEqual as same} from 'node:util'
const work='.local/b-parts/',dest='art/edo-ui/experience/b-ui/',file='docs/浮世朱印实装对照.html'
const read=p=>readFileSync(p,'utf8'),json=p=>JSON.parse(read(p))
const sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex')
const layout=json('ui/layout.json'),old=json(work+'original.json')
const inventory=json('art/edo-ui/b-parts/inventory.json')
assert.equal(inventory.layoutSha256,sha('ui/layout.json'))
const touched=Object.keys(layout.screens).filter(id=>!same(layout.screens[id],old.screens[id]))
const art=Object.keys(layout.assets).filter(src=>src.startsWith('assets/b-'))
const pinned=process.env.SAMURAI_HTML||work+'b5.html'
for(const path of new Set([pinned,'dist/index.html'])){
 const game=read(path)
 for(const src of art)assert.ok(game.includes(readFileSync('ui/'+src).toString('base64')),src+' missing in '+path)
}
const data=[]
mkdirSync(dest,{recursive:true})
const labels=['主线第 57 步','主线第 38 步','主线第 117 步','交互测试存档']
function capture(no,label,basename,section,detail){
 const ref=inventory.boards.find(b=>b.no===no)
 assert.ok(ref&&!ref.retired,no)
 const paths=[]
 for(const version of ['before','final']){
  const prefix=section===3?version:section===2?'castle-'+version:'mine-'+version+(section===1?'/join':'')
  const src=work+prefix+'/'+basename,name=no+'-'+version+'.'+basename.split('.').at(-1)
  copyFileSync(src,dest+name)
  paths.push('../'+dest+name)
 }
 data.push({no,label,section,detail,board:'../art/ui-review/浮世朱印/'+ref.path,paths})
}
for(const t of ['before','final']){
 assert.match(read(work+'mine-'+t+'/events.log'),/PASS quest 57/)
 assert.match(read(work+'mine-'+t+'/join/events.log'),/PASS join sequence/)
}
assert.equal(json(work+'castle-before/capture.json').saveSha256,json(work+'castle-final/capture.json').saveSha256)
assert.equal(json(work+'castle-final/capture.json').buildSha256,sha(pinned))
copyFileSync(pinned,'dist/浮世朱印试玩.html')
capture('012','限时任务','02-chapter.png',0,'四项任务按存档打勾。奖励数量和截止时间来自当前章节。点“知道了”返回主城。')
capture('013','限时入口','01-entrance.png',0,'左上入口单独占位，计时与面板共享截止时间。刷新后没有重新计时。')
capture('069','招募关口绫','enlist.jpg',1,'骑射之后，点按钮外不会入队。点招募才入队，随后回城。')
capture('009','回城领奖入口','badge.jpg',1,'回城后点左上章赏入口。该阶段不显示建造和科研队列。')
capture('010','得力干将','tasks.jpg',1,'四项完成标记来自剧情进度。截图停在领取奖励前。')
capture('215','三项轮盘','02-wheel.png',2,'四级天守阁。文字与图标共用触区，只显示当前阶段允许的三项操作。')
capture('033','升级天守阁','03-upgrade.png',2,'点“升级”打开详情，在确认前关闭。校验等级、材料和未开工状态。')
capture('122','值班安排','04-duty.png',2,'从轮盘点“派工”进入，牢房、家臣数和收益跟随存档。')
for(const [no,label,id,detail] of [
 ['001','常态主城','city','使用已解锁功能的测试存档。资源、任务、队列、消息和红点分别绘制。'],
 ['007','队列抽屉','queues','标题组可以折叠。按存档显示训练、建造、研究和产出。'],
 ['024','主线任务','quests','测试存档已完成主线，画面中的任务章节与设计用例不同。'],
 ['186','每日必做','events','开放条件决定实际行数和可跳转的目标。'],
 ['187','日常任务','daily','在日常页点击活跃度宝箱，返回后领取一项奖励，检查奖励浮层。'],
 ['189','活跃度宝箱','box','当前进度和选中的宝箱档位由测试存档决定。'],
 ['191','背包','bag','测试用药和补给前的物品列表，实际数量和碎片跟随存档。'],
 ['095','家臣','hero','点卡片进入属性。稀有度、可招募状态、等级与上阵序号都从名册读取。'],
 ['096','家臣属性','attr','点家臣卡进入，切换星级和技能页。'],
 ['098','家臣升星','rank','碎片、星级和按钮可用状态由持有量决定。'],
 ['100','家臣技能','skill','技能槽显示实际解锁状态。'],
 ['155','学问所','study','两条研究队列保留真实空闲状态。点击分类进入研究树。']
])capture(no,label,id+'.png',3,detail)
const report={build:sha(pinned),current:sha('dist/index.html'),before:sha(work+'original.html'),layout:inventory.layoutSha256,touched,art,comparisons:data}
writeFileSync(dest+'checks.json',JSON.stringify(report,null,2)+'\n')
const markup=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>浮世朱印 · 游戏实装对照</title><style>
@font-face{font-family:kai;src:url('../src/fonts/land.woff')}
*{box-sizing:border-box}body{margin:0;background:#f8f3e9;color:#302820;font:15px/1.5 "Microsoft YaHei",sans-serif}main{max-width:1130px;margin:auto;padding:25px}
header{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;border-bottom:1px solid #cab58d;padding-bottom:17px}
h1{font:800 28px/1.2 kai,serif;margin:0}a{color:#913820;text-decoration:none}nav a{margin-right:16px}p{margin:8px 0 14px;color:#694c36}
button,select{font:inherit;cursor:pointer;background:#fff9ef;color:#473321;border:1px solid #d0b78d;border-radius:3px;padding:7px 14px}
button[aria-pressed=true]{color:#fff4dd;background:#9d311f;border-color:#9d311f}
aside{display:flex;flex-wrap:wrap;gap:7px;padding:14px 0 0}section{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;max-width:794px;margin:auto}
figure{margin:0}figure img{width:100%;height:auto;display:block}figcaption{padding:7px 0;font-weight:700}figure+figure figcaption{color:#a1321d}
footer{margin:18px auto 0;border-top:1px solid #ccb993;padding:14px 0;line-height:1.9;color:#684e36}
#stage{font-weight:700;color:#9d311f;margin-right:10px}small{color:#745941}
@media(max-width:680px){main{padding:12px}h1{font-size:24px}section{gap:7px}button,select{font-size:14px;padding:6px}p{font-size:13px}}
</style><main><header><div><h1>浮世朱印 · 游戏实装对照</h1><small>赤松奉行所　/　点击画面查看原图</small></div>
<nav><a href="../dist/浮世朱印试玩.html">截图同版试玩</a><a href="../dist/index.html">当前主包</a><a href="../art/edo-ui/b-parts/index.html">拆件清单</a><a href="../art/edo-ui/b-parts/浮世朱印拆件.zip">下载拆件</a></nav></header>
<aside><select aria-label="画面"></select><button id="prev">上一屏</button><button id="next">下一屏</button><button id="before">对照旧包</button><button id="board">对照 B 稿</button></aside>
<p><span id="stage"></span><span id="detail"></span></p>
<section><figure><figcaption></figcaption><a target="_blank"><img></a></figure><figure><figcaption>本地实包</figcaption><a target="_blank"><img></a></figure></section>
<footer>前三组从主线存档进入，用触摸操作复测。第四组使用开启功能的测试存档，按实际点击截取。B 稿用于比较外观，角色、数值、入口显隐以游戏进度为准。<br>
<small>本轮直接调整 ${touched.length} 个界面，新增 ${art.length} 张游戏资源。图集共 ${data.length} 组对照。</small></footer></main>
<script>const rows=${JSON.stringify(data)},labels=${JSON.stringify(labels)}
const $=s=>document.querySelector(s),select=$('select')
for(const [k,label] of labels.entries()){
 const group=document.createElement('optgroup');group.label=label
 rows.forEach((r,i)=>{if(r.section===k)group.append(new Option(r.no+'  '+r.label,i))})
 select.append(group)
}
let i=0,design=false
function show(){
 const r=rows[i];select.value=i
 $('#stage').textContent=labels[r.section]
 $('#detail').textContent=r.detail
 $('#board').setAttribute('aria-pressed',design);$('#before').setAttribute('aria-pressed',!design)
 $('figcaption').textContent=design?'B 稿  '+r.no:'本轮调整前'
 document.querySelectorAll('figure img').forEach((im,j)=>{
  im.src=im.parentNode.href=design&&!j?r.board:r.paths[j];im.alt=r.label+' '+im.closest('figure').querySelector('figcaption').textContent
 })
 history.replaceState(null,'','#'+r.no)
}
select.onchange=()=>{i=Number(select.value);show()}
$('#prev').onclick=()=>{i=(i+rows.length-1)%rows.length;show()}
$('#next').onclick=()=>{i=(i+1)%rows.length;show()}
$('#before').onclick=()=>{design=false;show()};$('#board').onclick=()=>{design=true;show()}
i=Math.max(0,rows.findIndex(r=>r.no===location.hash.slice(1)));show()
</script></html>`
writeFileSync(file,markup)
const b=await chromium.launch({channel:'chrome',args:['--mute-audio']})
try{
 const p=await b.newPage({viewport:{width:928,height:1170}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(pathToFileURL(resolve(file)).href)
 for(const [i,row] of data.entries()){
  await p.locator('select').selectOption(String(i))
  for(const mode of ['before','board']){
   await p.locator('#'+mode).click()
   await p.evaluate(()=>Promise.all(Array.from(document.images,im=>im.decode())))
   assert.equal(await p.locator('select').inputValue(),String(i))
   if(i===0&&mode==='before')await p.locator('section').screenshot({path:dest+'chapter.png'})
  }
 }
 await p.setViewportSize({width:360,height:780})
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),360)
 assert.deepEqual(errors,[])
 console.log('Verified',file,data.length,'comparisons',touched.length,'changed trees',art.length,'B textures')
}finally{await b.close()}
