// Replay from the actual three-storehouse autosave. No cheats, clock overrides or fast-forward.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {mkdirSync,readFileSync,writeFileSync,appendFileSync} from 'node:fs'
import {hirePad,officeStart,recordSeat} from '../src/report-office.ts'
import {tapPx,pxScreen,touchPoint} from './touch-px.mjs'
import {recordHandoffs} from './readout.mjs'
import {siegeLines} from '../src/siege-lines.ts'

const source=process.env.GATE_SAVE||'.local/qa-annex-three/gate.json',folder=process.env.GATE_CAPTURE||'.local/qa-gate/current'
const snapshot=JSON.parse(readFileSync(source,'utf8'))
const key='akamatsu-story-v2',keys=[key,'akamatsu-battle-story-v1']
const start=JSON.parse(snapshot[key])
assert.ok(start.land?.done.includes(55)&&start.land.cursor>=20)
mkdirSync(folder,{recursive:true})
writeFileSync(folder+'/events.log','Source '+source+'\n')
const log=(...args)=>{
 const line=[new Date().toISOString(),...args.map(x=>typeof x==='object'?JSON.stringify(x):x)].join(' ')
 console.log(line)
 appendFileSync(folder+'/events.log',line+'\n')
}
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader','--mute-audio']})
const page=await browser.newPage({viewport:{width:390,height:740},hasTouch:true})
const cdp=await page.context().newCDPSession(page)
const errors=[]
page.on('pageerror',e=>{errors.push(e.message);log('error',e.stack)})
const spoken=[]
await recordHandoffs(page,line=>{
 log(line)
 const [,id,event,time,duration]=line.match(/^\[play\] \d+ (gate_\w+) (playing|ended) ([\d.]+) ([\d.]+)$/)||[]
 if(id)spoken.push({id,event,time:Number(time),duration:Number(duration)})
})
page.setDefaultTimeout(18000)
const wait=ms=>page.waitForTimeout(ms)
const view=()=>page.evaluate(()=>{
 const state=document.querySelector('main').dataset,film=document.querySelector('#land-scene')
 return {...state,page:window.samuraiInspect?.page,panels:window.samuraiInspect?.screens,
  marks:[...document.querySelectorAll('#markers [data-act]')].map(e=>e.dataset.act),
  frame:film?film.dataset.scene+'-'+film.dataset.step:'',
  cue:document.querySelector('#story:not([hidden])')?.dataset.cue||''}
})
const data=()=>page.evaluate(ks=>Object.fromEntries(ks.map(k=>[k,localStorage.getItem(k)]).filter(([,v])=>v)),keys)
async function save(name){
 const raw=await data()
 writeFileSync(folder+'/'+name+'.json',JSON.stringify(raw))
 const s=JSON.parse(raw[key])
 log('save',name,s.step,s.scene,s.dialogue,s.stock,'gate',s.campaign.levels[6],'castle',s.levels.castle,s.order||'-',s.campaign.ready)
 return s
}
const shot=async name=>{
 const v=await view()
 log('capture',name,v.quest,v.cursor,v.scene,v.position,v.cue,v.frame,v.page,v.marks)
 await page.screenshot({path:folder+'/'+name+'.jpg',quality:92})
}
async function waitFor(check,timeout=22000){
 const limit=Date.now()+timeout,seen=new Set()
 while(Date.now()<limit){
  const v=await view()
  if(check(v))return v
  if(v.cue&&!seen.has(v.cue)){
   seen.add(v.cue)
   await wait(1100)
   if((await view()).cue===v.cue)await shot(v.cue)
  }
  await wait(120)
 }
 throw Error('Awaiting '+check.toString()+' got '+JSON.stringify(await view()))
}
const ready=(q,scene)=>waitFor(v=>+v.quest===q&&(!scene||scene===v.scene)&&v.phase==='play'&&!v.talk&&!v.page,65000)
const mark=async act=>{
 const loc=page.locator('#markers [data-act="'+act+'"]').first()
 await loc.waitFor()
 log('tap',act)
 await loc.tap()
}
async function drag(axis,goal,origin,slant=0,retries=2){
 const v=await view()
 const delta=goal-Number(v.position.split(',')[axis])
 if(Math.abs(delta)<.27)return
 const sign=Math.sign(delta),from=origin||{x:140,y:535},to={x:from.x+(axis?0:sign*85),y:from.y+(axis?sign*85:slant)}
 const touch=(type,point)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:point?[point]:[]})
 log('drag',from,to,'from',v.position,'towards',axis,goal)
 await touch('touchStart',from)
 try{
  await touch('touchMove',to)
  await page.waitForFunction(([axis,goal,sign,q])=>{
   const v=document.querySelector('main').dataset
   return v.quest!==q||v.talk||sign*(goal-Number(v.position.split(',')[axis]))<.25
  },[axis,goal,sign,v.quest],{timeout:5100})
 }finally{await touch('touchEnd')}
 const end=await view()
 log('released',end.position)
 // A long render frame can carry the player past a mat before touchEnd.
 if(retries&&!slant&&!end.talk&&end.quest===v.quest&&end.scene===v.scene&&Math.abs(goal-Number(end.position.split(',')[axis]))>.45)
  await drag(axis,goal,undefined,0,retries-1)
}
async function upgrade(q,site,command,finish){
 await ready(q,'city')
 await wait(1200)
 await shot('map-'+q)
 await mark(site)
 await pxScreen(page,'building_wheel')
 await wait(540)
 await shot('wheel-'+q)
 await tapPx(page,'building_arc_1_item_0')
 await pxScreen(page,'building_upgrade')
 await wait(450)
 await shot('price-'+q)
 await touchPoint(page,command)
 const t=Date.now()
 await tapPx(page,command)
 await pxScreen(page,'building_upgrade',false)
 await wait(520)
 await shot('work-'+q)
 await save('work-'+q)
 await waitFor(v=>v.marks.includes(finish)||+v.quest!==q,30000)
 const v=await view()
 log('completed',q,Date.now()-t,'ms','manual',v.marks.includes(finish))
 assert.ok(!v.marks.includes(finish),'guided upgrade should hand over without a second tap')
 assert.ok(Date.now()-t>=4800,'guided upgrade completed early')
 await waitFor(v=>+v.quest===q+1)
 await shot('done-'+q)
 await save('done-'+q)
}
try{
 await page.addInitScript(s=>{
  if(!sessionStorage.getItem('restored')){
   sessionStorage.setItem('restored','1')
   for(const [k,v] of Object.entries(s))localStorage.setItem(k,v)
  }
 },snapshot)
 await page.goto(pathToFileURL(process.env.SAMURAI_HTML||'dist/index.html').href+'?intro=off&pxinspect=1',{timeout:120000})
 await page.waitForSelector('main[data-step="'+start.step+'"]',{timeout:60000})
 await shot('start')
 if(+(await view()).quest===56)await upgrade(56,'b-6','修建-6','finish-b-6')
 if(+(await view()).quest===57)await upgrade(57,'l-castle','建造-castle','finish-castle')
 if(+(await view()).quest===58){
  await ready(58)
  await wait(1200)
  await shot('report-58')
  if(start.scene==='city')assert.equal((await view()).scene,'city','wait for report icon')
  if((await view()).scene==='city')await mark('令')
  await ready(58,'prison')
  await wait(1150)
  await shot('lobby-58')
  await drag(0,.07,undefined,-24)
  if(+(await view()).quest===58)await drag(1,17.7)
  await shot('met-58')
  await waitFor(v=>+v.quest===59)
  await save('met-58')
 }
 if(+(await view()).quest===59){
  await ready(59,'room')
  await wait(1220)
  await shot('office-59')
  const rect=await page.locator('#markers [data-act="令"]').first().boundingBox()
  assert.ok(rect)
  const begin={x:rect.x+rect.width/2,y:rect.y+rect.height/2}
  if(Number((await view()).position.split(',')[0])>8.6){
   // Continue from the complainant in the shared lobby, below the
   // employment counter. The first drag can start over the guide.
   await drag(1,4.23,begin)
   await drag(0,officeStart[0])
   await shot('office-approach')
   await drag(1,officeStart[1])
  }else await drag(1,officeStart[1],begin)
  await shot('paid-59')
  await waitFor(v=>+v.quest===60)
  await save('opened-59')
 }
 if(+(await view()).quest===60){
  await ready(60,'room')
  await wait(550)
  await shot('room-60')
  // A straight drag must meet the desks. Walk around their south end.
  if(Number((await view()).position.split(',')[0])<1.1){
   const touch=(type,point)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:point?[point]:[]})
   await touch('touchStart',{x:140,y:535})
   try{
    await touch('touchMove',{x:250,y:535})
    await wait(865)
    await shot('blocked-60')
    assert.ok(Number((await view()).position.split(',')[0])<=1.061)
   }finally{await touch('touchEnd')}
   await drag(1,4.13)
   await shot('south-60')
  }
  await drag(0,recordSeat[0]+.36)
  await drag(1,recordSeat[1])
  await shot('chair-60')
  await wait(2650)
  await shot('seated-60')
  await waitFor(v=>+v.quest===61)
  await save('witness-60')
 }
 for(const q of [61,62]){
  if(+(await view()).quest!==q)continue
  await ready(q,'room')
  await wait(560)
  await shot('before-'+q)
  const [x,z]=hirePad(q-61)
  if(q===61&&Number((await view()).position.split(',')[0])>3.1){
   const rect=await page.locator('#markers [data-act="令"]').first().boundingBox()
   assert.ok(rect&&rect.x>0&&rect.width/rect.height<1.4,'south clerk price is in view before moving')
   await drag(1,4.28)
  }
  if(q===62){
   await page.waitForSelector('[data-reception="0"]')
   await shot('first-service')
  }
  await drag(0,x)
  await drag(1,z)
  await shot('standing-'+q)
  await waitFor(v=>+v.quest!==q)
  await wait(580)
  await shot('after-'+q)
  await save('after-'+q)
 }
 const next=await waitFor(v=>!!v.frame)
 log('siege',next.frame)
 const limit=Date.now()+140000
 let prev='',n=0
 while(Date.now()<limit){
  const {frame}=await view()
  if(frame==='escort-claim')break
  if(frame&&frame!==prev){
   n=0;prev=frame;log('scene',frame)
  }
  if(frame)await shot(frame+'-'+String(n++).padStart(2,'0'))
  await wait(640)
 }
 assert.equal((await view()).frame,'escort-claim')
 await shot('claim')
 const end=await save('claim')
 assert.deepEqual(end.land.done.filter(id=>id>=56),[56,57,58,59,60,61,62])
 assert.equal(end.campaign.levels[6],2)
 assert.equal(end.levels.castle,3)
 assert.ok(!end.land.defensePaid)
 assert.deepEqual(errors,[])
 // A camera cut must not interrupt a take or silence a portrait-only cue.
 const calls=siegeLines.filter(c=>!start.land.defended||['counter','breach','flee','rout'].includes(c.step))
 assert.deepEqual(spoken.map(c=>[c.id,c.event]),calls.flatMap(c=>[[c.id,'playing'],[c.id,'ended']]))
 assert.ok(spoken.every(c=>c.event!=='ended'||Math.abs(c.time-c.duration)<.025))
 log('guard voices finished in order',calls.length)
 log('PASS from',start.land.cursor,'to unclaimed escort chapter')
}catch(e){
 await shot('failed').catch(()=>{})
 await save('last').catch(()=>{})
 log('failed',e.message)
 throw e
}finally{await browser.close()}
