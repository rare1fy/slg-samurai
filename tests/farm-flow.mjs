// node tests/farm-flow.mjs
import {tapPx,pxScreen,touchPoint} from './touch-px.mjs'
// Set SAMURAI_HTML to test another Vite single-file build. Only the initial
// save is injected. Subsequent observations come from visible UI and saves.
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync,appendFileSync,statSync,readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {start} from '../src/game.ts'
import {createRoster} from '../src/battle/combat.ts'
import {walkPosts} from './move.mjs'

const dir=process.env.FARM_CAPTURE||'.local/qa-farm',file=process.env.SAMURAI_HTML||'dist/index.html'
mkdirSync(dir,{recursive:true})
const logFile=dir+'/run.log'
writeFileSync(logFile,'')
const log=(...args)=>{
 const line=[new Date().toISOString(),...args.map(a=>typeof a==='string'?a:JSON.stringify(a))].join(' ')
 console.log(line)
 appendFileSync(logFile,line+'\n')
}
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader','--mute-audio']})
const recording=process.env.FARM_VIDEO?{dir,size:{width:390,height:740}}:undefined
const page=await browser.newPage({viewport:{width:390,height:740},hasTouch:true,recordVideo:recording})
page.setDefaultTimeout(65000)
const errors=[]
page.on('pageerror',error=>{errors.push(error.message);log('pageerror',error.stack)})
const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('akamatsu-story-v2')))
const scene=(step,where)=>page.locator('main[data-step="'+step+'"]'+(where?'[data-scene="'+where+'"]':'')).waitFor()
const ui=()=>page.evaluate(()=>({
 ...document.querySelector('main')?.dataset,
 modal:samuraiInspect.page,panels:samuraiInspect.screens,
 battle:document.querySelector('#battle')?.dataset.phase,
 buttons:[...document.querySelectorAll('#markers [data-act]')].map(x=>x.dataset.act),
 talk:document.querySelector('#story:not([hidden])')?.textContent?.slice(0,170),
 join:document.querySelector('#land-scene')?.dataset.step
}))
let serial=0
async function shot(name){
 const path=dir+'/'+String(++serial).padStart(2,'0')+'-'+name+'.jpg'
 await page.screenshot({path,quality:91,timeout:10000})
 log(name,await ui())
}
async function tap(selector){
 log('tap',selector)
 await page.locator(selector).first().tap()
}
const marker=act=>'#markers [data-act="'+act+'"]'
const panel=id=>tapPx(page,id)
async function talk(id){
 await page.locator('main[data-talk="'+id+'"]').waitFor()
 await page.locator('#story:not([hidden]) #pass').waitFor()
 await shot('talk-'+id)
 // Wait for the complete spoken exchange, including the final hold.
 await page.locator('main[data-talk=""]').waitFor()
}
try{
 const save=process.env.FARM_SAVE
 if(save){
  const data=JSON.parse(readFileSync(save,'utf8'))
  assert.equal(JSON.parse(data['akamatsu-story-v2']).step,32)
  log('restore',save)
  await page.addInitScript(data=>{
   if(location.protocol==='file:'&&!localStorage.getItem('akamatsu-story-v2'))
    for(const [key,value] of Object.entries(data))localStorage.setItem(key,value)
  },data)
 }else{
  const seed=start()
  Object.assign(seed,{scene:'city',step:32,dialogue:'',phase:'talk',seen:['shortage','32','farm'],
   cells:6,guards:7,released:2,pos:[0,21.58]})
  Object.assign(seed.stock,{coin:9000,food:3000,wood:1200,iron:120,jade:100})
  Object.assign(seed.levels,{mill:1,prison:2})
  seed.assigned.mill=true
  const roster=createRoster()
  roster.wins=[1]
  log('build',file,statSync(file).mtime.toISOString())
  await page.addInitScript(({seed,roster})=>{
   if(localStorage.getItem('akamatsu-story-v2'))return
   seed.saved=Date.now()
   localStorage.setItem('akamatsu-story-v2',JSON.stringify(seed))
   localStorage.setItem('akamatsu-battle-story-v1',JSON.stringify(roster))
  },{seed,roster})
 }
 await page.goto(pathToFileURL(file).href+'?pxinspect=1'+(save?'':'&intro=off'))
 await scene(32,'city')
 await page.locator(marker('开战')).waitFor()
 await page.waitForTimeout(850)
 await shot('farm-attack')
 await tap(marker('开战'))
 await page.locator('#battle[data-phase="formation"]').waitFor()
 await pxScreen(page,'road_deploy')
 assert.equal(await page.evaluate(()=>PXUI.node('road_deploy_start').disabled),true)
 await shot('formation')
 await panel('road_deploy_auto')
 await page.waitForFunction(()=>!PXUI.node('road_deploy_start').disabled)
 await shot('deployed')
 await panel('road_deploy_start')
 await pxScreen(page,'road_action')
 await page.locator('#battle[data-phase="fighting"]').waitFor()
 await page.waitForTimeout(1750)
 await shot('fight')
 // The camera and all unit animations play at the ordinary game rate.
 for(const name of ['景久','重信','源藏']){
  await page.locator('#battle .farm-exchange strong',{hasText:name}).waitFor({timeout:55000})
  const bubble=page.locator('#battle .farm-exchange .bt-speaking')
  assert.equal(await bubble.isVisible(),name!=='源藏')
  await shot('exchange-'+name)
  await page.waitForTimeout(1090)
  assert.equal(await page.locator('#battle .farm-exchange strong').textContent(),name)
  await shot('reply-'+name)
 }
 await page.locator('#battle[data-phase="won"]').waitFor()
 await page.waitForTimeout(1250)
 await shot('victory')
 await panel('ceremony_win_next')
 await scene(33,'city')
 await page.locator('#battle').waitFor({state:'detached'})
 const savedRoster=await page.evaluate(()=>JSON.parse(localStorage.getItem('akamatsu-battle-story-v1')))
 assert.equal(savedRoster.lessons?.farmDeployed,true)
 assert.deepEqual(savedRoster.wins,[1,2])
 await page.locator(marker('建造-farm')).waitFor()
 await page.waitForTimeout(1200)
 await shot('rebuild')
 await tap(marker('建造-farm'))
 await page.locator(marker('l-farm')).first().waitFor()
 await shot('farm-construction')
 await scene(34,'city')
 assert.equal((await state()).levels.farm,1)
 await talk('34')
 await page.locator(marker('prison')).waitFor()
 await shot('office-entrance')
 await tap(marker('prison'))
 await scene(34,'prison')
 await page.waitForTimeout(750)
 const spare=(await state()).artisans
 log('free workers on arrival',spare)
 await shot('worker-desk')
 await Promise.all([walkPosts(page,34), (async()=>{
  await pxScreen(page,'ceremony_hire')
  await shot('reward')
  assert.equal((await state()).step,34)
  // The first receipt advances on a tap in empty space. The profession card must not.
  await page.touchscreen.tap(30,520)
  await page.waitForFunction(()=>samuraiInspect.page==='新农夫')
  await page.waitForTimeout(500)
  assert.equal((await state()).step,34)
  await shot('farmer')
  const identity=await page.evaluate(()=>[PXUI.node('ceremony_hire_contract_name').vars.value,PXUI.node('ceremony_hire_contract_bonus').vars.value])
  assert.ok(identity[0]&&identity[1].includes('稻米'))
  await page.touchscreen.tap(30,520)
  await page.waitForTimeout(350)
  assert.equal(await page.evaluate(()=>samuraiInspect.page),'新农夫')
  await panel('ceremony_hire_claim')
 })()])
 await scene(35,'prison')
 assert.equal((await state()).artisans,spare+1)
 await talk('35')
 await panel('city')
 await scene(35,'city')
 await page.locator(marker('staff-farm')).waitFor()
 await page.waitForTimeout(1100)
 await shot('assign-marker')
 await tap(marker('staff-farm'))
 await pxScreen(page,'building_service')
 const slots=()=>page.evaluate(()=>Array.from({length:4},(_,i)=>PXUI.node('building_post_'+i+'_person').visible))
 assert.deepEqual(await slots(),[false,false,false,false])
 await shot('empty-slots')
 await panel('building_service_go')
 await scene(36,'city')
 assert.deepEqual(await slots(),[true,false,false,false])
 assert.ok(await page.evaluate(()=>PXUI.node('building_service_go').disabled))
 assert.equal((await state()).assigned.farm,true)
 assert.equal((await state()).artisans,spare)
 await shot('assigned')
 // Dwell longer than the original intro timer to catch production leaks.
 await page.waitForTimeout(3600)
 assert.equal(await page.evaluate(()=>PXUI.node('building_dispatch_close_hand').visible),true)
 assert.equal(await page.evaluate(()=>PXUI.node('building_info_0_key').vars.v),'每小时产出')
 assert.ok(await page.evaluate(()=>PXUI.node('building_info_0_value').vars.v!=='+0'))
 await shot('assigned-ready')
 assert.equal((await state()).farmDispatchOpen,true)
 await page.reload()
 await scene(36,'city')
 await pxScreen(page,'building_service')
 await page.waitForTimeout(3000)
 await shot('assigned-resumed')
 await page.touchscreen.tap(30,654)
 await page.waitForTimeout(390)
 assert.equal(await page.evaluate(()=>samuraiInspect.page),'staff-farm')
 assert.deepEqual(await slots(),[true,false,false,false])
 assert.equal((await state()).stockpile.farm,0)
 assert.equal(await page.locator(marker('collect-farm')).count(),0)
 const closedAt=Date.now()
 await panel('building_dispatch_close')
 await pxScreen(page,'building_service',false)
 assert.equal(await page.locator(marker('collect-farm')).count(),0)
 await shot('waiting-for-harvest')
 await page.locator(marker('collect-farm')).waitFor()
 log('first harvest delay after close',Date.now()-closedAt)
 assert.ok(Date.now()-closedAt>=2400)
 assert.ok(!(await state()).farmDispatchOpen)
 await shot('first-harvest')
 const food=(await state()).stock.food
 await tap(marker('collect-farm'))
 await scene(37,'city')
 const gain=(await state()).stock.food-food
 log('first rice gain',gain)
 assert.ok(gain>=1000,'First collection must credit the 1,000 rice tutorial stock')
 await talk('37')
 await page.locator(marker('l-castle')).first().waitFor()
 await shot('castle')
 await tap(marker('l-castle'))
 await pxScreen(page,'building_wheel')
 await page.waitForTimeout(650)
 await shot('castle-wheel')
 await panel('building_arc_1_item_0')
 await touchPoint(page,'建造-castle')
 await shot('upgrade')
 await panel('建造-castle')
 await pxScreen(page,'building_upgrade',false)
 await page.waitForTimeout(900)
 await shot('castle-construction')
 await scene(38)
 await shot('castle-complete')
 const join=page.locator('#land-scene[data-scene="join"][data-step="entry"]')
 await join.waitFor()
 await join.locator('canvas').waitFor()
 const end=await state()
 assert.equal(end.levels.castle,2)
 assert.equal(end.order,null)
 await page.waitForTimeout(2450)
 await shot('ronin-entry')
 await page.waitForTimeout(2500)
 await shot('ronin-ride')
 assert.deepEqual(errors,[])
 log('PASS','32..38, farm to ronin entry')
}catch(error){
 log('FAIL',error.stack)
 await shot('error').catch(e=>log(e.message))
 const s=await state().catch(()=>null)
 if(s)writeFileSync(dir+'/failure-save.json',JSON.stringify(s,null,2))
 throw error
}finally{await browser.close()}

