import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {dojoDoor,dojoEntry,dojoPads,dojoRack} from '../src/dojo.ts'
import {autoSlot} from '../src/saves.ts'
import {shiftPay} from '../src/quest-payout.ts'

// The preview owns an in-memory save. Read it to verify the actual debit,
// hand-off and quest progression without mutating game state in this test.
const url=pathToFileURL('dist/城外试玩.html').href+'?intro=off&pxinspect=1#drill'
const dir='.local/dojo-browser',capture=process.argv.includes('--capture')
if(capture)mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:360,height:640},hasTouch:true})
const errors=[]
page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
page.setDefaultTimeout(22000)
const saved=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),autoSlot(false))
const live=()=>page.evaluate(()=>({...document.querySelector('main')?.dataset,page:window.samuraiInspect?.page}))
const shot=async name=>{
 const {scene,position,quest,cursor,talk}=await live()
 console.log(name,scene,position,quest,cursor,talk)
 if(capture)await page.screenshot({path:dir+'/'+name+'.jpg',quality:91})
}
async function touch(id){
 const pt=await page.evaluate(async id=>{
  const el=document.querySelector('#pxui'),b=el.getBoundingClientRect()
  const item=PXUI._ed.hits().find(({sid,rect:r})=>sid===id&&PXUI.hitTest(r.x+r.w/2,r.y+r.h/2)===sid)
  if(!item)throw Error('No active control '+id+' in '+PXUI._ed.hits().map(r=>r.sid))
  const {x,y,w,h}=item.rect
  return [b.x+(x*2+w)*b.width/el.width,b.y+(y*2+h)*b.height/el.height]
 },id)
 await page.touchscreen.tap(...pt)
}
async function dialogue(key){
 await page.waitForFunction(k=>document.querySelector('main').dataset.talk===k,key)
 await shot(key)
 for(let i=0;i<24&&(await live()).talk===key;i++){
  await page.touchscreen.tap(184,528)
  await page.waitForTimeout(129)
 }
 assert.notEqual((await live()).talk,key)
}
async function walk(axis,target){
 const from=Number((await live()).position.split(',')[axis])
 if(Math.abs(from-target)<.45)return
 const dir=Math.sign(target-from)
 const key=(axis?['ArrowUp','ArrowDown']:['ArrowLeft','ArrowRight'])[Number(dir>0)]
 await page.keyboard.down(key)
 try{
  await page.waitForFunction(([axis,target,dir])=>{
   const at=Number(document.querySelector('main').dataset.position.split(',')[axis])
   return (target-at)*dir<.43
  },[axis,target,dir],{timeout:12000})
 }finally{await page.keyboard.up(key)}
}

try{
 await page.goto(url)
 await dialogue('drill')
 await page.waitForFunction(()=>window.samuraiInspect?.page==='嘉奖令-用')
 await shot('merit')
 await touch('quest_merit_use')
 await page.waitForSelector('main[data-scene=room][data-quest="112"] #wipe[hidden]',{state:'attached'})
 const due=page.locator('#markers [data-material=coin][data-due="600"]')
 await due.first().waitFor({state:'attached'})
 const before=await saved()
 assert.ok(before.land.commendationsUsed.includes('wolf'))
 assert.deepEqual((await live()).position.split(',').map(Number),dojoEntry)
 await shot('door')
 await walk(0,dojoDoor[0])
 await walk(1,dojoDoor[1])
 await shot('paying')
 await page.waitForFunction(()=>document.querySelector('#dojo-briefing .callout')?.textContent)
 const paid=await saved()
 assert.ok(paid.land.done.includes(112))
 const shifts=(paid.released-before.released)*10*before.levels.prison
 assert.equal(before.stock.coin+shifts+shiftPay.coin-paid.stock.coin,600)
 const bubble=page.locator('#dojo-briefing .callout')
 const lines=new Set()
 for(let i=0;i<3;i++){
  await page.waitForTimeout(380)
  lines.add(await bubble.textContent())
  await shot('briefing-'+i)
  await page.touchscreen.tap(137,421)
 }
 assert.equal(lines.size,3)
 await page.locator('#dojo-briefing').waitFor({state:'detached'})
 await dialogue('coach')
 for(let i=1;i<=2;i++){
  await page.waitForSelector('#markers [data-dojo=rack]',{state:'attached'})
  assert.equal((await live()).quest,'113')
  if(i===1)await walk(1,dojoRack[1])
  await walk(0,dojoRack[0])
  await page.waitForFunction(()=>!document.querySelector('#markers [data-dojo=rack]')&&document.querySelector('#markers [data-dojo=bench]'))
  const carrying=await saved()
  assert.equal(carrying.land.weights,3)
  await shot('weights-'+i)
  await walk(0,dojoPads[0][0])
  await page.waitForFunction(()=>Number(document.querySelector('[data-dojo=bench]')?.getAttribute('aria-valuenow'))>31)
  await shot('record-'+i)
  await page.waitForFunction(([key,count])=>JSON.parse(localStorage.getItem(key)).land.trained[0]===count,[autoSlot(false),i])
  const trained=await saved()
  assert.equal(trained.land.weights??0,0)
  assert.deepEqual(trained.land.trained,[i,0,0])
 }
 await dialogue('advance')
 await page.waitForFunction(()=>window.samuraiInspect?.screens.includes('home_return'))
 await shot('return')
 assert.equal((await live()).scene,'room')
 await touch('home_return')
 await page.waitForFunction(()=>document.querySelector('main[data-scene=city][data-quest="117"]')&&document.querySelector('#wipe').hidden)
 await shot('castle')
 assert.deepEqual(errors,[])
 console.log('PASS training 112 → 113 × 2 → 117, 600 coins, three orders and two sets of three plates')
}catch(error){
 console.error(await live().catch(()=>null))
 if(capture)await page.screenshot({path:dir+'/error.jpg',quality:90}).catch(()=>{})
 throw error
}finally{await browser.close()}
