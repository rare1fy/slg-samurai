import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {demonstration} from '../src/game.ts'
import {mainQuestCount} from '../src/land.ts'

const readySave=process.argv.includes('--ready')
const out=(process.argv.includes('--layout')?'.local/shogun-layout':'.local/shogun-ui')+(readySave?'/complete':'')
mkdirSync(out,{recursive:true})
const s=demonstration()
s.step=mainQuestCount
s.levels.castle=8
s.campaign.cleared=10
s.campaign.opened=10
for(const i of [21,22,24,30]){s.campaign.levels[i]=2;s.campaign.fixed.push(i)}
if(readySave){
 s.campaign.levels[30]=8
 s.research={levels:{1001:3,1004:1},job:{id:2001,time:282,left:0,level:1}}
}
s.stock={food:21500,wood:25000,iron:10000,jade:500,herb:50,coin:12500}
s.order={lot:'mill',time:130,left:127}
const errors=[]
const justStudy=process.argv.includes('--study')||readySave
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:405,height:720},deviceScaleFactor:process.argv.includes('--retina')?1.78:1,hasTouch:true})
 page.setDefaultTimeout(35000)
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,300))})
 page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,160))})
 if(process.argv.includes('--layout'))await page.addInitScript(()=>{
  for(const ctor of [WebGLRenderingContext,WebGL2RenderingContext])for(const op of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])if(ctor.prototype[op])ctor.prototype[op]=()=>{}
 })
 if(process.argv.includes('--trace')){
  page.on('console',m=>{if(m.text().startsWith('touch'))console.log(m.text())})
  await page.addInitScript(()=>{for(const ev of ['pointerdown','pointerup','pointercancel','click'])document.addEventListener(ev,e=>console.log('touch',ev,e.target.closest('[data-act]')?.dataset.act,e.detail,e.pointerType,e.target===document.activeElement),true)})
 }
 await page.addInitScript(seed=>localStorage.setItem('akamatsu-story-v2',JSON.stringify({...seed,saved:Date.now()})),s)
 await page.goto(pathToFileURL(process.cwd()+'/dist/index.html').href,{timeout:60000})
 await page.waitForSelector('#loading',{state:'hidden',timeout:45000})
 const modal=page.locator('#sheet:not([hidden])')
 const tap=(name,space='hud')=>page.locator('#'+space+' [data-act="'+name+'"]').last().tap()
 async function snap(key){
  await page.waitForTimeout(310)
  await page.screenshot({path:out+'/'+key+'.png'})
  const meta=await page.evaluate(()=>{const wrap=document.querySelector('#sheet:not([hidden])>section');return wrap?{text:wrap.innerText.slice(0,74).replace(/\n/g,' '),w:wrap.scrollWidth-wrap.clientWidth}:null})
  console.log(key,meta||'scene')
  if(meta&&key!=='page-5')assert(meta.w<4,'overflow '+key) // the drawer handle protrudes intentionally
 }
 const back=async()=>{await page.keyboard.press('Escape');await modal.waitFor({state:'hidden'})}
 await snap('01-city')
 const items=await page.locator('#hud [data-act]').evaluateAll(a=>a.map(x=>x.dataset.act))
 console.log('HUD',items.join(','))
 assert(!items.some(t=>['放大','缩小','编队','战报','职人名册','评星'].includes(t)))
 const expected=['每日必做','马车贸易','秘密行动','瞭望','建造','任务簿']
 const ypos=await Promise.all(expected.map(async name=>(await page.locator('#hud [data-act="'+name+'"]').first().boundingBox()).y))
 assert.deepEqual(ypos,[...ypos].sort((a,b)=>a-b))
 for(const [i,key] of ['研究','建造队列','建造','每日必做','任务簿','队列抽屉','英雄','马车贸易','秘密行动','瞭望','同盟','邮件','背包','首礼','祭典','缉捕','攻城','战力','身份','头像'].entries()){
  if(justStudy&&key!=='研究')continue
  console.log('open',key)
  await tap(key);await modal.waitFor({timeout:18000})
  await snap('page-'+i)
  if(key==='研究'&&readySave){
   await modal.locator('.study-float [data-act="tech-claim-2001-1"]').waitFor()
   assert.equal(await modal.locator('.study-grid').count(),0)
   await modal.locator('.study-dismiss').tap()
   await modal.waitFor({state:'hidden'})
   continue
  }
  if(key==='研究'){
   assert.equal(await modal.locator('.study-card').count(),4)
   assert.equal(await modal.locator('.study-card:disabled').count(),2)
   assert.equal(await modal.locator('.study-node').count(),0)
   await tap('tech-tree-1','sheet');await snap('tree')
   assert.equal(await modal.locator('.study-node').count(),5)
   await tap('tech-info-1004','sheet');await snap('needs')
   assert.equal(await modal.locator('[data-act^="tech-start-"]').count(),0)
   await page.keyboard.press('Escape')
   await modal.locator('.study-back').tap()
   await tap('tech-tree-2','sheet');await snap('resource')
   await tap('tech-info-2001','sheet');await snap('study')
   await tap('tech-start-2001-1','sheet');await snap('busy')
   assert.equal(await modal.locator('.study-pop .study-cost').count(),0)
   assert.equal(await modal.locator('.study-pop .study-meter').count(),1)
   await modal.locator('.study-dismiss').tap()
   await modal.locator('.study-back').tap()
   await snap('progress')
   await modal.locator('.study-back').tap()
   await modal.waitFor({state:'hidden'})
   await tap('研究');await snap('queue')
   assert.equal(await modal.locator('.study-float').count(),1)
  }
  if(key==='建造'){await tap('营造-生产','sheet');await snap('production')}
  if(key==='任务簿'){await tap('任务簿-日常','sheet');await snap('daily')}
  if(key==='英雄'){
   await page.locator('#sheet [data-act^="ret-detail-"]').first().tap()
   await snap('hero')
   await tap('ret-detail-0-1-0-0','sheet');await snap('stars')
   await tap('ret-detail-0-2-0-0','sheet');await snap('skills')
   await tap('ret-list-0','sheet')
   await tap('ret-pub-hero-0','sheet');await snap('tavern')
   await tap('ret-pub-worker-0','sheet');await snap('hire')
  }
  await back()
 }
 // Open the academy from the city itself while the top-left slot is occupied.
 await tap('建造');await modal.waitFor();await tap('b-30','sheet')
 await page.waitForSelector('#building-menu:not([hidden]) [data-act="tech-list"]')
 await page.waitForTimeout(950);await snap('academy-wheel')
 await tap('tech-list','building-menu')
 await modal.locator('.study-grid').waitFor()
 await snap('academy')
 if(readySave){
  assert.equal(await modal.locator('.study-card').count(),8)
  assert(await modal.locator('.study-card').last().evaluate(e=>e.getBoundingClientRect().bottom<=document.querySelector('.study-queues').getBoundingClientRect().top),'last category under queue')
  assert.equal(await modal.locator('.study-card:disabled').count(),2)
  assert.equal(await modal.locator('.study-queues .study-take').count(),1)
 }
 await back()
 if(readySave){
  await page.waitForSelector('#markers [data-act="tech-claim-2001-1"]')
  await snap('ready-bubble')
  await tap('tech-claim-2001-1','markers')
  await page.waitForSelector('#markers [data-act="tech-list"]')
  assert.equal(await modal.count(),0)
  await tap('tech-list','markers');await modal.locator('.study-grid').waitFor()
  await tap('tech-tree-2','sheet')
  assert.equal(await modal.locator('[data-act="tech-info-2001"] b').textContent(),'1/5')
  assert.equal(await modal.locator('.study-queues [data-act^="tech-claim-"]').count(),0)
  await snap('claimed')
  await tap('tech-info-2007','sheet')
  assert.equal(await modal.locator('.study-pop .study-cost').count(),7)
  assert.equal(await modal.locator('.study-pop [data-act^="tech-start-"]').count(),0)
  await snap('confluence')
 }
 if(!justStudy){
 await tap('world');await page.waitForSelector('#play[data-scene=world]')
 await tap('city');await page.waitForSelector('#play[data-scene=city]')
 await page.waitForTimeout(800)
 await tap('l-castle','markers');await page.waitForSelector('#building-menu:not([hidden])')
 await page.waitForTimeout(420);await snap('menu')
 assert.equal(await page.locator('#hud [data-act]').count(),0)
 await page.keyboard.press('Escape');await page.waitForTimeout(400)
 await tap('world');await page.waitForSelector('#play[data-scene=world]')
 await page.waitForTimeout(600);await snap('world')
 await page.locator('#hud [data-act="搜索"]').waitFor()
 assert.equal(await page.locator('#hud [data-act="建造"]').count(),0)
 await tap('city');await page.waitForSelector('#play[data-scene=city]')
 }
 assert.equal(errors.length,0)
 console.log('PASS touch and layout')
}finally{await browser.close()}
