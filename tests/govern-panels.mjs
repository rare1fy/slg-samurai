// Check the runtime UI and input, keeping the earned save separate from three layout fixtures.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {readFileSync,writeFileSync,mkdirSync,appendFileSync} from 'node:fs'
import {tapPx,pxScreen,touchPoint} from './touch-px.mjs'
import {demonstration} from '../src/game.ts'
import {beats,mainQuestCount} from '../src/land.ts'
const key='akamatsu-story-v2'
const dir=process.env.GOVERN_CAPTURE||'.local/qa-govern-states'
const file=process.env.CASTLE_SAVE||'.local/qa-wolf/chain/castle.json'
const url=pathToFileURL(process.env.SAMURAI_HTML||'dist/index.html').href+'?pxinspect=1&intro=off'
const source=JSON.parse(readFileSync(file,'utf8')),early=JSON.parse(source[key])
mkdirSync(dir,{recursive:true})
writeFileSync(dir+'/events.log','')
const log=(...args)=>{
 const text=new Date().toISOString()+' '+args.map(o=>typeof o==='object'?JSON.stringify(o):o).join(' ')
 console.log(text);appendFileSync(dir+'/events.log',text+'\n')
}
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader','--mute-audio']})
const errors=[]
let page
const state=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
const value=id=>page.evaluate(id=>PXUI.node('building_'+id).vars?.v,id)
const shown=id=>page.evaluate(id=>PXUI.node('building_'+id).visible,id)
const shot=async name=>{
 await page.waitForTimeout(490)
 await page.screenshot({path:dir+'/'+name+'.jpg',quality:94})
 log(name,await page.evaluate(()=>({name:PXUI.node('building_name').vars.v,status:PXUI.node('building_status').vars.v,
  panels:samuraiInspect.screens,targets:PXUI._ed.hits().filter(({sid,rect:r})=>sid.startsWith('building_')&&PXUI.hitTest(r.x+r.w/2,r.y+r.h/2)===sid).map(h=>h.sid)})))
}
const touch=async key=>{
 const p=await touchPoint(page,key)
 const size=page.viewportSize()
 assert.ok(p.x>0&&p.x<size.width&&p.y>0&&p.y<size.height,key+' should be on screen')
 log('tap',p);await tapPx(page,key)
}
async function show(name,save,width,height){
 if(page)await page.close()
 page=await browser.newPage({viewport:{width,height},hasTouch:true})
 page.setDefaultTimeout(22000)
 page.on('pageerror',e=>errors.push(e.message))
 log('open',name,width,height,save===source?'earned '+file:'UI fixture')
 await page.addInitScript(snapshot=>{
  if(!sessionStorage.once){for(const [k,v] of Object.entries(snapshot))localStorage.setItem(k,v);sessionStorage.once='yes'}
 },save)
 await page.goto(url,{timeout:90000})
 await page.waitForSelector('#loading',{state:'hidden'})
 await page.waitForTimeout(1370)
 const castle=page.locator('#markers [data-act="l-castle"]').first()
 await castle.waitFor()
 const r=await castle.boundingBox()
 await page.touchscreen.tap(r.x+r.width*.5,r.y+r.height*.76)
 await pxScreen(page,'building_wheel')
 await page.waitForTimeout(390)
 await touch('l-castle')
 await pxScreen(page,'building_upgrade')
 await shot(name)
}
const fixture=s=>({[key]:JSON.stringify({...s,saved:Date.now()})})
async function close(){
 await touch('building_close')
 await pxScreen(page,'building_upgrade',false)
 await page.waitForTimeout(520)
 assert.equal(await page.evaluate(()=>!!samuraiInspect.page),false)
}
try{
 assert.equal(early.levels.castle,4)
 await show('033-four-five',source,390,740)
 assert.match(await value('submit_single'),/60 秒/)
 await close()
 assert.equal((await state()).order,null)
 const missing=structuredClone(early)
 missing.stock.wood=76
 await show('034-short',fixture(missing),320,568)
 assert.equal(await shown('need_1_link'),true)
 assert.match(await value('need_1_missing'),/76 \/ 120/)
 assert.equal(await value('submit_single'),'查看缺口')
 await close()
 assert.equal((await state()).stock.wood,76)
 const fifth=structuredClone(early)
 // No active quest camera in this layout-only fixture. Leaving task 117
 // active would finish the upgrade and start a live road encounter on load.
 fifth.land.cursor=beats.length
 fifth.levels.castle=5
 fifth.stock.coin=12345678
 await show('castle-six',fixture(fifth),360,780)
 assert.equal(await shown('need_4'),true)
 assert.match(await value('need_0_title'),/城防 5级/)
 assert.match(await value('need_1_title'),/堀田弥五郎/)
 assert.equal(await page.evaluate(()=>PXUI.node('building_submit').disabled),true)
 assert.equal(await shown('submit_locked'),true)
 assert.equal(await shown('submit'),false)
 await page.touchscreen.tap(178,638)
 await page.waitForTimeout(305)
 assert.equal((await state()).order,null)
 await pxScreen(page,'building_upgrade')
 await close()
 const free=demonstration()
 free.step=mainQuestCount
 free.order={lot:'castle',time:600,left:510}
 await show('035-ongoing',fixture(free),390,740)
 const time=await value('remaining')
 await page.waitForTimeout(1300)
 const later=await value('remaining')
 log('clock',time,later)
 assert.ok(later<time)
 assert.equal(await shown('submit'),false)
 await close()
 assert.deepEqual(errors,[])
 log('PASS upgrade, shortage, five conditions, countdown, dismissal and hit targets')
}catch(e){
 log(e.stack,errors)
 await page?.screenshot({path:dir+'/failure.jpg'}).catch(()=>{})
 throw e
}finally{await browser.close()}
