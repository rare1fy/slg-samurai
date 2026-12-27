// Normal clock and touch controls, starting from the existing review fixture
// builder at sample(109). The run is segmented, not a fresh playthrough.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {mkdirSync,readFileSync,writeFileSync,appendFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {autoSlot,battleSlot} from '../src/saves.ts'
import {tapPx,pxScreen} from './touch-px.mjs'
const folder=process.env.RIDER_CAPTURE||'.local/qa-riders/current'
const html=process.env.SAMURAI_HTML||'dist/index.html'
const start=JSON.parse(readFileSync(process.env.RIDER_SAVE||'tests/fixtures/riders-109.json','utf8'))
const key=autoSlot(false),party=battleSlot(false)
const [seed,group]=Array.isArray(start)?start:[JSON.parse(start[key]),JSON.parse(start[party])]
mkdirSync(folder,{recursive:true})
writeFileSync(folder+'/events.log','Segment from '+(process.env.RIDER_SAVE||'tests/fixtures/riders-109.json')+'. Game '+html+'\n')
const log=(...items)=>{
 const line=[new Date().toISOString(),...items.map(a=>typeof a==='object'?JSON.stringify(a):a)].join(' ')
 appendFileSync(folder+'/events.log',line+'\n')
 console.log(line)
}
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader','--mute-audio']})
const page=await browser.newPage({viewport:{width:390,height:740},hasTouch:true})
const cdp=await page.context().newCDPSession(page)
const errors=[]
page.on('pageerror',e=>{log('error',e.stack);errors.push(e.message)})
page.setDefaultTimeout(14000)
const wait=ms=>page.waitForTimeout(ms)
const view=()=>page.evaluate(()=>{
 const d=document.querySelector('main').dataset
 const markers=[...document.querySelectorAll('#markers [data-act]')].map(m=>m.dataset.act)
 const prices=[...document.querySelectorAll('#markers .price-ground')].map(m=>m.textContent)
 const desk=document.querySelector('#markers [data-act="令"]')?.getBoundingClientRect()
 return {quest:Number(d.quest),cursor:Number(d.cursor),scene:d.scene,pos:d.position.split(',').map(Number),
   phase:d.phase,panel:window.samuraiInspect?.page,talk:d.talk,line:d.line,markers:markers.slice(-6),prices,skip:document.querySelector('#land-scene')?.dataset.step,waiting:document.querySelector('#land-scene')?.dataset.waiting,counter:window.PXUI?.node('chase_timer')?.vars?.v,score:window.PXUI?.node('chase_count')?.vars?.v,brief:document.querySelector('#dojo-briefing')&&window.PXUI?.node('muster_words')?.vars?.v,aim:desk?[Math.round(desk.x+desk.width/2),Math.round(desk.y+desk.height/2)]:null}
})
const save=async name=>{
 const raw=await page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),[key,party])
 writeFileSync(folder+'/'+name+'.json',JSON.stringify(raw))
 const s=JSON.parse(raw[key]),l=s.land
 log('save',name,l.cursor,s.cells,s.guards,l.camp,l.herdPending,l.rioters,l.weights,l.trained,s.stock,s.deposit.paid)
 return s
}
const snap=async(name,ms=0)=>{
 if(ms)await wait(ms)
 const v=await view()
 log('shot',name,v)
 await page.screenshot({path:folder+'/'+name+'.jpg',quality:92})
 return v
}
const onQuest=(q,scene='room')=>page.waitForFunction(([q,scene])=>{
 const d=document.querySelector('main')?.dataset
 return d&&d.quest===String(q)&&d.scene===scene&&d.phase==='play'
},[q,scene],{timeout:35000})
const tap=async id=>{log('tap px',id);await tapPx(page,id)}
const drag=async(axis,goal)=>{
 const {pos}=await view(),diff=goal-pos[axis],sign=Math.sign(diff)
 if(Math.abs(diff)<.19)return
 const pt={x:152,y:508}
 const dest={x:pt.x+(axis?0:sign*87),y:pt.y+(axis?sign*87:0)}
 const finger=(type,point)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:point?[point]:[]})
 log('drag',pt,dest,'from',pos,'to',axis,goal)
 await finger('touchStart',pt)
 try{
  await finger('touchMove',dest)
  await page.waitForFunction(([axis,goal,sign])=>{
   const p=document.querySelector('main').dataset.position.split(',').map(Number)
   return sign*(goal-p[axis])<.175
  },[axis,goal,sign],{timeout:8000})
 }finally{await finger('touchEnd')}
 log('release',(await view()).pos)
}
const marker=async act=>{log('marker',act);await page.locator('#markers [data-act="'+act+'"]').first().tap()}
const line=async(name,i)=>page.waitForFunction(([name,i])=>{const d=document.querySelector('main').dataset;return d.talk===name&&Number(d.line)===i},[name,i],{timeout:25000})
const story=async(name,count)=>{
 for(let i=0;i<count;i++){
  await line(name,i)
  await snap(name+'-'+i,name==='dojoOpen'||name==='sendRiders'?2060:640)
 }
}
const scene=async name=>page.waitForSelector('#land-scene[data-step="'+name+'"]',{timeout:30000})
const menu=async name=>page.waitForFunction(name=>samuraiInspect.page===name,name,{timeout:52000})
const rehearsal=async()=>{
 await scene('homeRide')
 await snap('1014-ride',800)
 await snap('1014-dismount',820)
 await snap('1014-threshold',825)
 await scene('warning')
 await snap('1015-clerk',845)
 await scene('signal')
 await snap('1015-jail',885)
 await snap('1016-guard',1080)
 await snap('1016-hold',2450)
 await snap('1016-rush',2440)
 await snap('1016-out',1420)
 await scene('order')
 await snap('1017-order',615)
 await snap('1017-follow',1130)
 await scene('prepare')
 await snap('1018-gate',1120)
 await snap('1019-mount',710)
 await snap('1019-horse',950)
 await snap('1019-depart',680)
 await scene('swing')
 await pxScreen(page,'fair_chase')
 const first=await snap('1020-wait',500)
 assert.equal(first.counter,'00:30')
 assert.equal(first.score,'擒获 0')
 assert.equal(await page.locator('.ld-pursuit').count(),0)
 assert.ok(await page.evaluate(()=>PXUI.node('chase_hand').visible))
 // A touch away from the net and the tutorial wait cannot spend time.
 await page.touchscreen.tap(71,324)
 const held=await snap('1020-still',2170)
 assert.equal(held.counter,'00:30')
 assert.equal(held.score,'擒获 0')
 assert.equal(held.waiting,'true')
 const start=Date.now()
 await tap('chase_throw')
 const shot=await snap('1021-go',400)
 assert.equal(shot.waiting,'false')
 assert.equal(shot.score,'擒获 1')
 assert.ok(await page.evaluate(()=>!PXUI.node('chase_hand').visible&&PXUI.node('chase_throw').disabled))
 for(let n=2;n<=22;n++){
  const elapsed=Date.now()-start
  if(elapsed>28000)break
  await page.waitForFunction(()=>!PXUI.node('chase_throw').disabled)
  if(Date.now()-start>29250)break
  await tap('chase_throw')
  log('throw',n)
  if(n<4||n%4===0||elapsed>=25000)await snap('throw-'+n,399)
 }
 await scene('caught')
 const elapsed=Date.now()-start
 log('timer elapsed',elapsed)
 assert.ok(elapsed>=29800&&elapsed<33000)
 const coast=await snap('1038-finish',550)
 assert.equal(coast.counter,'00:00')
 assert.ok(await page.evaluate(()=>!PXUI.node('chase_controls').visible))
 await story('drill',6)
 await pxScreen(page,'fair_chase',false)
}
const drill=async()=>{
 if(!seed.land.commendationsUsed?.includes('wolf')){
  await menu('嘉奖令-用')
  await snap('1046-merit',600)
  await tap('quest_merit_use')
 }
 await onQuest(112)
 const entry=await snap('1047-room',1150)
 await save('dojo')
 // The south gate and the receiving desks are part of the same building.
 // Legacy saves may already be halfway down the western aisle.
 if(entry.pos[0]>8.6&&entry.pos[1]>15.6){
  await drag(0,13.093)
  await drag(1,15.45)
  await snap('1048-south',180)
  await drag(0,5.04)
  await snap('1049-desks',180)
 }
 await drag(1,8.58)
 await snap('1050-lobby',300)
 await drag(1,4.54)
 await drag(0,0)
 const door=await snap('1051-door',290)
 assert.deepEqual(door.prices,['600'])
 await drag(1,3)
 await snap('1052-paying',650)
 await story('dojoOpen',2)
 const phase=p=>page.waitForSelector('#dojo-briefing[data-phase="'+p+'"]')
 await phase('title')
 if(process.argv.includes('--reload-briefing')){
  await phase('form')
  const checkpoint=await save('forming')
  assert.equal(checkpoint.land.briefing,true)
  await page.reload()
  await phase('title')
  const restored=await save('forming-resumed')
  assert.equal(restored.land.briefing,true)
  const shifts=restored.released-checkpoint.released
  assert.ok(shifts>=0)
  assert.equal(restored.stock.coin,checkpoint.stock.coin+10*checkpoint.levels.prison*shifts)
  log('reload income',shifts,restored.stock.coin-checkpoint.stock.coin)
  assert.deepEqual(restored.land.trained,checkpoint.land.trained)
 }
 const opened=Date.now()
 await snap('1055-title',270)
 await phase('form')
 await pxScreen(page,'training_briefing')
 assert.ok(!await page.evaluate(()=>PXUI.node('muster_bubble').visible))
 await snap('1055-arrival',230)
 await snap('1055-turn',1180)
 await snap('1055-ranks',1320)
 await page.waitForFunction(()=>document.querySelector('#dojo-briefing')&&window.PXUI?.node('muster_words')?.vars?.v,null,{timeout:9000})
 const lines=[]
 for(let n=0;n<3;n++){
  await page.waitForFunction(lines=>{const txt=document.querySelector('#dojo-briefing')&&window.PXUI?.node('muster_words')?.vars?.v;return txt&&!lines.includes(txt)},lines,{timeout:6000})
  const shot=await snap('105'+(6+n)+'-briefing',690)
  assert.ok(await page.evaluate(()=>PXUI.node('muster_bubble').visible))
  lines.push(shot.brief)
 }
 assert.equal(new Set(lines).size,3)
 await phase('hold')
 assert.ok(!await page.evaluate(()=>PXUI.node('muster_bubble').visible))
 await snap('1059-hold',530)
 await phase('wipe')
 await snap('1059-wipe',103)
 await pxScreen(page,'training_briefing',false)
 log('muster elapsed',Date.now()-opened)
 assert.ok(Date.now()-opened>20400)
 await story('coach',1)
 assert.ok(!(await save('coach')).land.briefing)
 await onQuest(113)
 for(let i=1;i<=2;i++){
  await page.waitForSelector('[data-dojo=rack]',{state:'attached'})
  if(i===1)await drag(1,-.9)
  await drag(0,1.65)
  await snap('rack-'+i,318)
  await page.waitForFunction(()=>!document.querySelector('[data-dojo=rack]')&&document.querySelector('[data-dojo=target]'))
  await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).land.weights===3,key)
  await snap('carry-'+i,325)
  const cart=await save('carry-'+i)
  assert.equal(cart.land.weights,3)
  await drag(0,-1.65)
  await snap('load-'+i,240)
  await snap('cut-'+i,2030)
  await page.waitForFunction(([key,i])=>JSON.parse(localStorage.getItem(key)).land.trained[0]===i,[key,i])
  const done=await save('trained-'+i)
  assert.equal(done.land.weights??0,0)
 }
 await story('advance',1)
 await onQuest(117)
 await snap('1070-return',840)
 await tap('city')
 await onQuest(117,'city')
 await snap('1072-castle',1500)
 await save('castle')
}
try{
 await page.addInitScript(({key,party,seed,group})=>{
  if(!sessionStorage.seeded){
   seed.saved=Date.now()
   localStorage.setItem(key,JSON.stringify(seed))
   localStorage.setItem(party,JSON.stringify(group))
   sessionStorage.seeded='1'
  }
 },{key,party,seed,group})
 await page.goto(pathToFileURL(html).href+'?intro=off&pxinspect=1',{timeout:90000})

 if(!seed.land.done.includes(109)){
  await onQuest(109,'city')
  await snap('983-flag',1410)
  await marker('插旗')
  await snap('984-walk',620)
  await snap('985-open',820)
  await story('pasture',4)
 }
 if(!seed.land.done.includes(110)){
  await onQuest(110,'city')
  await snap('993-house',1600)
  await marker('令')
  await onQuest(110,'prison')
  await snap('994-arrival',1450)
  await drag(1,16.79)
  await drag(0,-4.18)
  await snap('995-standing',350)
  await pxScreen(page,'ceremony_hire')
  for(let i=0;i<3;i++){
   await menu(i?'库管-'+(i-1):'招工')
   await snap('99'+(6+i)+'-receipt',885)
   await tap('ceremony_hire_claim')
  }
  await story('sendRiders',1)
  await snap('999-ready',690)
  await onQuest(111,'prison')
  await snap('1001-return',1480)
  await tap('city')
 }
 if(!seed.land.done.includes(111)){
  await onQuest(111,'city')
  await snap('1002-arrival',1535)
  await save('horse')
  await marker('b-13')
  await pxScreen(page,'building_service')
  await snap('1003-slots',1200)
  await tap('building_service_go')
  const slots=()=>page.evaluate(()=>[0,1,2,3].map(i=>PXUI.node('building_post_'+i+'_person').visible))
  await snap('1004-dispatch',220)
  assert.deepEqual(await slots(),[true,false,false,false])
  await snap('1005-dispatch',1350)
  assert.deepEqual(await slots(),[true,true,false,false])
  const assigned=await save('staff')
  assert.deepEqual(assigned.land.camp,[13,14])
  assert.ok(assigned.land.herdPending)
  assert.equal((await view()).panel,'staff-13')
  assert.equal(assigned.land.heldDispatch,13)
  assert.ok(await page.evaluate(()=>PXUI.node('building_dispatch_gain').visible))
  await page.reload()
  await pxScreen(page,'building_service')
  await snap('1005-resumed',600)
  assert.equal((await view()).panel,'staff-13')
  assert.deepEqual(await slots(),[true,true,false,false])
  assert.ok(await page.evaluate(()=>!PXUI.node('building_dispatch_gain').visible))
  assert.deepEqual((await save('staff-resumed')).land.camp,[13,14])
  await tap('building_dispatch_close')
  await pxScreen(page,'building_service',false)
  for(let i=0;i<7;i++)await snap('herd-'+i,i===0?350:832)
  await story('roadblock',3)
  await story('riot',1)
 }
 if(!seed.land.done.includes(111))await rehearsal()
 if(process.argv.includes('--chase-only')){assert.deepEqual(errors,[]);log('PASS through pursuit and aftermath')}else{
 if(!seed.land.done.includes(113))await drill()
 await onQuest(117,'city')
 await snap('1072-map',1220)
 await marker('l-castle')
 await pxScreen(page,'building_wheel')
 await snap('1073-wheel',735)
 await tap('building_arc_3_item_0')
 await pxScreen(page,'building_upgrade')
 await snap('1074-conditions',820)
 const before=Date.now()
 await tap('建造-castle')
 await pxScreen(page,'building_upgrade',false)
 await snap('1075-building',1000)
 const work=await save('work')
 assert.equal(work.order.lot,'castle')
 assert.equal(work.order.time,60)
 await snap('1076-building',1400)
 await marker('l-castle')
 await pxScreen(page,'building_wheel')
 await snap('1077-underway',720)
 const choices=await page.evaluate(()=>PXUI._ed.hits().map(p=>p.sid).filter(id=>/^building_arc_\d_item_\d$/.test(id)))
 log('under construction',choices)
 assert.deepEqual(choices,['building_arc_1_item_0'])
 await page.touchscreen.tap(44,591)
 await pxScreen(page,'building_wheel',false)
 await snap('1079-building',1350)
 await snap('1079-midpoint',25100)
 await page.waitForFunction(()=>document.querySelector('main').dataset.quest!=='117',null,{timeout:74000})
 assert.ok(Date.now()-before>=59400)
 log('castle elapsed',Date.now()-before)
 await snap('castle-finished',530)
 const done=await save('castle-finished')
 assert.equal(done.levels.castle,5)
 assert.deepEqual(errors,[])
 log('PASS from',seed.land.cursor,'through task 117')
 }
}catch(e){
 await snap('failed').catch(()=>{});await save('failed').catch(()=>{})
 log('failed',e.message);throw e
}finally{await browser.close()}
