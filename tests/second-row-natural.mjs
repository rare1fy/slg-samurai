// Continue a real workshop autosave, or use the #expand review fixture for isolated regression.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {mkdirSync,readFileSync,writeFileSync,appendFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {autoSlot,battleSlot} from '../src/saves.ts'
import {tapPx} from './touch-px.mjs'
const folder=process.env.ROW_CAPTURE||'.local/qa-row/current'
const html=process.env.SAMURAI_HTML||'dist/index.html'
const key=autoSlot(false),party=battleSlot(false)
const source=process.env.ROW_SAVE
function initialState(){
 if(source){
  const snapshot=JSON.parse(readFileSync(source,'utf8'))
  return [JSON.parse(snapshot[key]),JSON.parse(snapshot[party])]
 }
 const doc=readFileSync(process.env.ROW_FIXTURE||'dist/城外试玩.html','utf8')
 const i=doc.indexOf('const list='),j=doc.indexOf(';const k=location.hash',i)
 assert.ok(i>0&&j>i,'build:review must supply the #expand fixture')
 return JSON.parse(doc.slice(i+11,j)).expand
 }
const [seed,group]=initialState()
assert.ok(seed.land.done.includes(92)&&!seed.land.done.includes(93)&&seed.cells===9)
mkdirSync(folder,{recursive:true})
writeFileSync(folder+'/events.log',(source?'Source '+source+'. Game ':'Segment #expand of 城外试玩. Game ')+html+'\n')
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
   phase:d.phase,panel:window.samuraiInspect?.page,markers,prices,aim:desk?[Math.round(desk.x+desk.width/2),Math.round(desk.y+desk.height/2)]:null}
})
const save=async name=>{
 const raw=await page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),[key,party])
 writeFileSync(folder+'/'+name+'.json',JSON.stringify(raw))
 const s=JSON.parse(raw[key]),l=s.land
 log('save',name,l.cursor,s.cells,s.guards,l.annexCells,l.cellPad,s.stock,s.deposit.paid)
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
const drag=async(axis,goal,attempt=0)=>{
 const {pos}=await view(),diff=goal-pos[axis],sign=Math.sign(diff)
 if(Math.abs(diff)<.19)return
 const pt={x:152,y:508}
 const reach=attempt?19:Math.abs(diff)<3?36:87
 const dest={x:pt.x+(axis?0:sign*reach),y:pt.y+(axis?sign*reach:0)}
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
 const end=await view()
 log('release',end.pos)
 if(attempt<2&&Math.abs(end.pos[axis]-goal)>.37&&end.phase==='play')await drag(axis,goal,attempt+1)
}
const reload=async(q,name)=>{
 log('reload',name)
 await page.reload({timeout:90000})
 await onQuest(q)
 await snap(name,940)
 return save(name)
}
const finishCell=async(slot,expected)=>{
 const cursor=(await view()).cursor
 await drag(1,-14.11-4*slot)
 await page.waitForFunction(c=>Number(document.querySelector('main').dataset.cursor)!==c,cursor)
 await snap('receipt-'+slot,185)
 await snap('built-'+slot,900)
 const s=await save('built-'+slot)
 assert.deepEqual(s.land.annexCells,expected)
 assert.equal(s.cells,9+expected.length)
 assert.equal(s.land.counts[94],expected.length)
 assert.equal(s.land.done.includes(94),expected.length===3)
}
try{
 await page.addInitScript(({key,party,seed,group,fixture})=>{
  if(!sessionStorage.seeded){
   if(fixture)seed.saved=Date.now()
   localStorage.setItem(key,JSON.stringify(seed))
   localStorage.setItem(party,JSON.stringify(group))
   sessionStorage.seeded='1'
  }
 },{key,party,seed,group,fixture:!source})
 await page.goto(pathToFileURL(html).href+'?intro=off&pxinspect=1',{timeout:90000})
 await onQuest(93,'city')
 await snap('734-city',1300)
 log('tap expansion')
 await page.locator('#markers [data-act="令"]').first().tap()
 await snap('735-door',185)
 await onQuest(93)
 await snap('737-wall',1250)
 await drag(0,17.75)
 await snap('738-iron',810)
 await onQuest(94)
 await snap('739-unveil',140)
 const unveiled=await snap('739-corridor',1000)
 assert.deepEqual(unveiled.prices,['300100','300100','300100'])
 const open=await save('opened')
 assert.equal(open.stock.iron,seed.stock.iron-1000)
 assert.equal(open.cells,9)
 await drag(0,19.52)
 await drag(1,-13.04)
 const edge=await snap('740-edge',1670)
 assert.equal(edge.cursor,open.land.cursor)
 await drag(1,-14.11)
 await wait(810)
 await drag(1,-12.41)
 await snap('partial-out',260)
 await wait(1950)
 const left=await save('partial')
 assert.ok(left.deposit.paid.coin>0&&left.deposit.paid.coin<300)
 assert.equal(left.land.cellPad,0)
 await tap('city')
 await onQuest(94,'city')
 await snap('partial-town',1200)
 await tap('home_quest_action')
 await onQuest(94)
 await snap('partial-return',1150)
 const resumed=await save('resumed')
 assert.deepEqual(resumed.deposit.paid,left.deposit.paid)
 assert.equal(resumed.land.cellPad,0)
 const back=await reload(94,'partial-reload')
 assert.deepEqual(back.deposit.paid,left.deposit.paid)
 assert.equal(back.land.cellPad,0)
 await finishCell(0,[0])
 await finishCell(2,[0,2])
 const prior=await reload(94,'far-reload')
 assert.deepEqual(prior.land.annexCells,[0,2])
 await finishCell(1,[0,2,1])
 await onQuest(95)
 await drag(1,-26.11)
 await snap('752-interrogate',190)
 await onQuest(96)
 const q=await snap('756-room',1680)
 await tap('home_quest_action')
 const peek=await snap('757-guide',730)
 assert.deepEqual(peek.pos,q.pos,'guide moved the avatar')
 await snap('758-guide',730)
 const returned=await snap('759-return',1690)
 assert.deepEqual(returned.pos,q.pos)
 assert.ok(peek.prices.includes('200100'),'camera should show the guard cost without moving the player')
 assert.ok(returned.aim&&q.aim&&Math.abs(returned.aim[1]-q.aim[1])<5)
 await drag(0,17.72)
 await drag(1,-12.74)
 await snap('760-guard',195)
 await onQuest(97)
 await snap('762-hired',1050)
 await drag(0,18.24)
 await drag(1,-26.14)
 await snap('763-officer',210)
 await onQuest(98)
 await snap('764-hired',1250)
 const ready=await save('ready')
 assert.equal(ready.guards,seed.guards+2)
 assert.equal(ready.cells,12)
 assert.deepEqual(ready.land.annexCells,[0,2,1])
 await tap('city')
 await snap('765-transition',170)
 await onQuest(98,'city')
 await snap('766-home',1480)
 await save('town')
 assert.deepEqual(errors,[])
 log('PASS #expand near far middle, interrupted payment, town roundtrip and two reloads, hire and manual return')
}catch(e){
 await snap('failed').catch(()=>{});await save('failed').catch(()=>{})
 log('failed',e.message);throw e
}finally{await browser.close()}
