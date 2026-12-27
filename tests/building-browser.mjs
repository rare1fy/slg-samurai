import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {start,demonstration} from '../src/game.ts'
import {mainQuestCount,beats,openStory} from '../src/land.ts'

const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
const url=pathToFileURL(process.cwd()+'/dist/index.html').href+'?intro=off'
const errors=[]
try{
 let page,menu
 const fixture=async (s,viewport={width:320,height:568})=>{
  console.log('Loading city at step',s.step)
  await page?.close()
  page=await browser.newPage({viewport,hasTouch:true})
  menu=page.locator('#building-menu:not([hidden])')
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.setDefaultTimeout(45000)
  await page.addInitScript(({state,fast})=>{
   // A fresh context per fixture prevents autosaves from leaking between tests.
   if(!localStorage.getItem('akamatsu-story-v2'))localStorage.setItem('akamatsu-story-v2',JSON.stringify({...state,saved:Date.now()}))
   if(fast)for(const gl of [WebGLRenderingContext,WebGL2RenderingContext]){
    for(const op of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
     if(gl.prototype[op])gl.prototype[op]=()=>{}
    }
   }
  },{state:s,fast:process.argv.includes('--fast')})
  await page.goto(url)
  await page.waitForSelector('main[data-scene="city"][data-step="'+s.step+'"]')
  await page.waitForSelector('#loading',{state:'hidden'})
 }
 const tap=async (host,act)=>page.locator('#'+host+' [data-act="'+act+'"]').first().tap()
 const select=async (id,options)=>{
  await tap('markers',id)
  await menu.waitFor()
  await page.waitForFunction(()=>!document.querySelector('#hud [data-act],#markers [data-act]'))
  assert.equal(await page.locator('#sheet').isVisible(),false)
  assert.deepEqual(await menu.locator('button').evaluateAll(b=>b.map(v=>v.dataset.act)),options)
  await page.waitForTimeout(550)
  assert.equal(await menu.locator('button').count(),options.length)
  for(const button of await menu.locator('button').all()){
   const r=await button.boundingBox()
   assert(r&&r.x>=0&&r.y>=0&&r.x+r.width<=page.viewportSize().width&&r.y+r.height<=page.viewportSize().height)
  }
 }
 const close=()=>page.keyboard.press('Escape')
 const city=demonstration()
 city.step=mainQuestCount
 await fixture(city,{width:390,height:844})
 assert.equal(await page.locator('#hud [data-act=prison],#markers [data-act=l-prison]').count(),0)
 const castleName=page.locator('#markers').getByText('天守阁',{exact:true})
 assert.equal(await castleName.count(),0)
 await page.mouse.move(166,330)
 await page.mouse.down()
 await page.mouse.move(184,354,{steps:3})
 await page.mouse.up()
 await castleName.first().waitFor()
 await castleName.first().waitFor({state:'detached'})
 await select('l-castle',['l-castle','轮值','prison'])
 if(!process.argv.includes('--fast'))await page.screenshot({path:'.local/building-hq.png',animations:'disabled'})
 await page.touchscreen.tap(40,245)
 await menu.waitFor({state:'hidden'})
 assert.equal(await page.locator('#sheet').isVisible(),false)
 await page.locator('main[data-scene=city] #markers [data-act=l-castle]').waitFor()
 // A tap on the model itself must lead to the same menu as its nameplate.
 const rect=await page.locator('main').boundingBox()
 await page.touchscreen.tap(rect.x+rect.width*.5,rect.y+rect.height*.483)
 await tap('building-menu','l-castle')
 await page.locator('#sheet [data-act=建造-castle]').waitFor()
 assert.equal(await page.locator('#sheet [data-act=prison],#sheet [data-act=推图]').count(),0)
 await close()
 await select('l-castle',['l-castle','轮值','prison'])
 await tap('building-menu','轮值')
 await page.locator('#sheet [data-act=职人名册]').waitFor()
 assert.equal(await page.locator('#sheet [data-act=prison]').count(),0)
 await close()
 await select('l-castle',['l-castle','轮值','prison'])
 await tap('building-menu','prison')
 await page.locator('main[data-scene=prison]').waitFor()
 await page.locator('#hud [data-act="city"]').waitFor()
 assert.equal(await page.locator('#markers [data-act^="p-"]').count(),0)
 if(!process.argv.includes('--fast'))await page.screenshot({path:'.local/building-interior.png',animations:'disabled'})
 await tap('hud','city')
 await page.locator('main[data-scene=city]').waitFor()
 console.log('HQ model, name, cancel, upgrade, staffing, single interior entry and return passed.')
 const early=step=>({...start(),step,scene:'city',dialogue:'',phase:'talk',artisans:1})
 const assign=early(19)
 assign.levels.mill=1
 await fixture(assign)
 await select('l-mill',['staff-mill'])
 if(!process.argv.includes('--fast'))await page.screenshot({path:'.local/building-mill.png',animations:'disabled'})
 await tap('building-menu','staff-mill')
 await tap('sheet','派遣-mill')
 await page.locator('main[data-step="20"]').waitFor()
 if(await page.locator('#story').isVisible())await close()
 await tap('markers','collect-mill')
 await page.locator('main[data-talk="21"][data-scene="city"]').waitFor()
 await close()
 await page.locator('main[data-step="21"]').waitFor()
 assert.equal(await page.locator('#hud [data-act=prison]').count(),0)
 await tap('markers','prison')
 await page.locator('main[data-scene=prison][data-step="21"][data-talk=""]').waitFor()
 console.log('Guided assignment, collection and return to prison passed.')
 await fixture(early(37))
 await select('l-castle',['l-castle'])
 await tap('building-menu','l-castle')
 await tap('sheet','建造-castle')
 await page.locator('main[data-step="38"]').waitFor()
 assert.equal(await page.locator('#markers [data-act="finish-castle"]').count(),0)
 console.log('Scripted HQ upgrade automatically reached step 38.')
 // In free play, payment and completion are separate transactions.
 await fixture({...city,order:{lot:'castle',time:10,left:0}})
 const hammer=page.locator('#markers [data-act="finish-castle"]')
 await hammer.waitFor()
 assert.equal(Number(await page.locator('main').getAttribute('data-step')),city.step)
 assert.equal(await page.locator('#markers [data-act=l-castle]').count(),0)
 if(!process.argv.includes('--fast'))await page.screenshot({path:'.local/building-ready.png',animations:'disabled'})
 await page.reload()
 await page.locator('#loading').waitFor({state:'hidden'})
 await hammer.tap()
 await page.locator('.upgrade-gains').waitFor()
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('akamatsu-story-v2')).levels.castle),city.levels.castle+1)
 console.log('Free-play HQ confirmation survived reload.')
 const district=demonstration()
 openStory(district)
 const land=district.land
 land.cursor=beats.findIndex(b=>b.kind==='build'&&b.id===49)
 land.done=beats.slice(0,land.cursor).filter(b=>b.id&&!b.part).map(b=>b.id)
 district.step=38+land.done.length
 await fixture(district)
 // 木仓 is introduced by 三仓蓄粮. The city hand only appears after that conversation.
 await page.locator('main[data-talk="stores"]').waitFor()
 assert.equal(await page.locator('#markers [data-act="b-4"]').count(),0)
 await close()
 await page.locator('main[data-talk=""][data-step="'+district.step+'"]').waitFor()
 // The guided warehouse action is the hammer on the new lot.
 assert.equal(await page.locator('#markers [data-act=b-4]').count(),0)
 await tap('markers','修建-4')
 const loadState=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('akamatsu-story-v2')))
 const paid=await loadState()
 assert.ok(paid.warehouseAt>paid.clock)
 assert.ok(paid.campaign.ready.includes(4))
 assert.equal(await page.locator('#markers [data-act=finish-b-4]').count(),0)
 await page.locator('main[data-step="'+(district.step+1)+'"]').waitFor()
 // Recover an older paid order without the scripted warehouse deadline.
 delete paid.warehouseAt
 await fixture(paid)
 const districtHammer=page.locator('#markers [data-act=finish-b-4]')
 await districtHammer.waitFor()
 assert.equal(await page.locator('#markers [data-act=b-4]').count(),0)
 assert.equal(Number(await page.locator('main').getAttribute('data-step')),district.step)
 if(!process.argv.includes('--fast'))await page.screenshot({path:'.local/building-district.png',animations:'disabled'})
 await page.reload()
 await page.locator('#loading').waitFor({state:'hidden'})
 await districtHammer.tap()
 await page.locator('main[data-step="'+(district.step+1)+'"]').waitFor()
 assert.deepEqual(errors,[])
 console.log('District repair survived reload and completed only after confirmation. No browser errors.')
}finally{await browser.close()}
