import fs from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {execFileSync} from 'node:child_process'
import {chromium} from 'playwright-core'
import {render,head} from './hud.mjs'
import {hud,manifest,vw as W,vh as H} from './layout.mjs'
import assert from 'node:assert/strict'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const out=(file,content)=>fs.writeFileSync(file,content)
const b64=file=>fs.readFileSync(file).toString('base64')
const modes=[
 {id:'city',title:'主城',src:'02-town'},
 {id:'world',title:'大地图',src:'03-world'},
 {id:'prison',title:'监狱',src:'01-prison'},
 {id:'opening',title:'收监',src:'04-opening',step:0},
 {id:'lumber',title:'建造制材所',src:'01-prison',step:1}
]
const frames=modes.map(x=>({...x,...render(x.step!=null?'prison':x.id,x.step)}))
for (const f of frames.slice(0,3)){
 for(const k of ['英雄','聊天','邮件','联盟','背包','主线引导','头像与体力','评星'])assert.deepEqual(f.parts[k],frames[0].parts[k])
}
assert(!frames[3].parts['主城']&&!frames[3].parts['英雄'])
assert(frames[4].parts['主城']&&!frames[4].parts['英雄'])
out('positions.json',JSON.stringify({referenceSize:[W,H],centerPoints:Object.fromEntries(frames.map(x=>[x.id,x.parts])),...manifest},null,2))
const glyphs=Array.from(new Set(frames.map(f=>f.body).join('').match(/[\u3400-\u9fff]/g))).join('')
const font='../../../fonts/rounded/ResourceHanRoundedCN-Heavy.ttf'
if(!fs.existsSync('hud.woff2')||process.argv.includes('--font')){
 execFileSync('python',['-m','fontTools.subset',font,'--text='+glyphs,'--flavor=woff2','--output-file=hud.woff2','--name-IDs=0,1,2,3,4,5,6,13,14'])
}
const style=fs.readFileSync('mock.css','utf8')
const inspect=fs.readFileSync('switch.js','utf8')
function originalHud(world){
 const a=hud.hud_top_group, b=hud.hud_queues_box,c=hud[world?'hud_shortcuts_world':'hud_shortcuts'],d=hud.hud_btn_quest_guide,e=hud.hud_bottom_nav
 function box(n,h,t){
   const w=n.w??(W/4-n.x-n.r), x=n.ax==='right'?W/4-w-n.x:n.x, y=n.ay==='bottom'?H/4-h-n.y:n.y
   return '<div class="old" style="left:'+x*400/W+'%;top:'+y*400/H+'%;width:'+w*400/W+'%;height:'+h*400/H+'%">'+t+'</div>'
 }
 function rows(nodes,gap){return nodes.reduce((s,i)=>s+i.h+gap,-gap)}
 const q=b.children[0]
 return '<aside>'+box(a,rows(a.children,a.layout.gap),'身份 · 体力 · 钻石<br>粮食 · 木材 · 药材')
    +box(b,q.preview*q.template.h+(q.preview-1)*q.layout.gap,'队列 × '+q.preview)
    +box(c,rows(c.children,c.layout.gap),c.children.map(i=>i.label).join('<br>'))+box(d,d.h,'主线引导')
    +box(e,e.h,e.children.map(i=>i.label).join('　'))+'</aside>'
}
function screen(f){
 const vector=(head+f.body+'</svg>').replace(/id="([^"]+)"/g,'id="'+f.id+'-$1"').replaceAll('url(#','url(#'+f.id+'-')
 return '<figure id="'+f.id+'" aria-label="'+f.title+'"><img alt="" src="data:image/png;base64,'+b64('plates/'+f.src+'.png')+'">'+vector+originalHud(f.id==='world')+'</figure>'
}
const sprites='<svg width="0" height="0" style="position:absolute"><defs><image id="sprites" width="1254" height="1254" href="data:image/png;base64,'+b64('atlas.png')+'"/></defs></svg>'
const snippets=frames.map(screen)
const toolbar='<header><strong>赤松奉行所</strong><nav><button data-id="all">三屏</button>'+frames.slice(0,3).map(f=>'<button data-id="'+f.id+'">'+f.title+'</button>').join('')+'</nav><nav><button data-id="fte">新手对照</button><button id="overlay">叠加 LA 布局</button></nav></header>'
out('preview.html','<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>赤松奉行所 · 幕府监狱 UX 预览</title><style>@font-face{font-family:Round;src:url(data:font/woff2;base64,'+b64('hud.woff2')+');font-weight:200 900}'+style+'</style><body>'+sprites+toolbar+'<main>'+snippets.join('')+'</main><footer></footer><script>'+inspect+'</script><!--'+fs.readFileSync('OFL.txt','utf8').replaceAll('--','—')+'--></body></html>')
fs.copyFileSync('preview.html','../../index.html')
if(manifest.guideRows && fs.existsSync('report.local.mjs')){
 await import('./report.local.mjs')
 out('preview.html',fs.readFileSync('preview.html','utf8').replace('</header>','<a style="color:#f1d5ae" href="audit.html">X21 配置核对</a></header>'))
}
if(process.argv.includes('--preview-only'))process.exit(0)
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-timer-throttling']})
try{
 const page=await browser.newPage({viewport:{width:W,height:H},deviceScaleFactor:1})
 page.setDefaultTimeout(6000)
 page.on('pageerror',e=>{throw e})
 await page.goto(pathToFileURL(process.cwd()+'/preview.html').href)
 await page.evaluate(async()=>{await Promise.all([...document.images].map(a=>a.decode()));await document.fonts.ready})
 const shot=async(id,width,height,file)=>{
  await page.setViewportSize({width,height})
  await page.evaluate(id=>{document.body.classList.add('export');show(id)},id)
  await page.evaluate(async()=>{await document.fonts.ready})
  await page.screenshot({path:file+'.png'})
 }
 for(const f of frames)await shot(f.id,W,H,f.id)
 await shot('all',3*546+16,970,'three-scenes')
 await shot('fte',2*494+8,878,'fte')
 await page.setViewportSize({width:390,height:844})
 await page.evaluate(()=>{document.body.classList.remove('export');show('city')})
 await page.locator('#city [data-page=world]').click()
 assert(await page.locator('#world').isVisible())
 await page.locator('#world [data-page=city]').first().click()
 await page.locator('#city [data-page=prison]').first().click()
 assert(await page.locator('#prison').isVisible())
 await page.locator('#overlay').click()
 assert(await page.locator('#prison aside').isVisible())
 await page.locator('#overlay').click()
 await page.locator('[data-id=fte]').click()
 assert(await page.locator('#opening').isVisible()&&await page.locator('#lumber').isVisible())
 if(manifest.guideRows && fs.existsSync('report.local.mjs')){
   await page.locator('header a').click()
   assert.equal(await page.locator('#tasks tr').count(),manifest.meta.guideTasks)
   await page.locator('#hide').check()
   assert.equal(await page.locator('#tasks tr:visible').count(),manifest.guideRows.filter(r=>r.HideOutcity).length)
   await page.locator('#search').fill('14246005')
   assert.equal(await page.locator('#tasks tr:visible').count(),1)
 }
 console.log('Verified 5 frames, 3 navigation targets, 2 FTE states, LA overlay')
}finally{await browser.close()}
