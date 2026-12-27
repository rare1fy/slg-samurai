// Start with a real end-of-escort save. Only real touchscreen drags. Preserve
// full dialogue timing, including the automatic journey after the physician.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {mkdirSync,readFileSync,writeFileSync,appendFileSync} from 'node:fs'
import {recordHandoffs} from './readout.mjs'
import {beats} from '../src/land.ts'
import {cabinet,patient} from '../src/station.ts'
const dir=process.env.CLINIC_CAPTURE||'.local/clinic-flow/final'
const checkReload=process.env.CLINIC_RELOAD==='1'
const source=process.env.CLINIC_SAVE||'.local/qa-escort-envoy/clinic.json'
const key='akamatsu-story-v2',keys=[key,'akamatsu-battle-story-v1']
const snap=JSON.parse(readFileSync(source,'utf8')),start=JSON.parse(snap[key])
const input=pathToFileURL(process.env.SAMURAI_HTML||'dist/index.html').href+'?intro=off&pxinspect=1'
assert.ok(start.land.commendationsUsed.includes('heir'))
mkdirSync(dir,{recursive:true})
writeFileSync(dir+'/events.log','Source '+source+'\n')
const log=(...a)=>{const s=new Date().toISOString()+' '+a.join(' ');console.log(s);appendFileSync(dir+'/events.log',s+'\n')}
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader','--mute-audio']})
const page=await browser.newPage({viewport:{width:Number(process.env.CLINIC_WIDTH||390),height:740},hasTouch:true})
const cdp=await page.context().newCDPSession(page)
await recordHandoffs(page,log)
const errors=[]
page.on('pageerror',e=>{errors.push(e.message);log(e.stack)})
page.setDefaultTimeout(23000)
const wait=ms=>page.waitForTimeout(ms)
const view=()=>page.evaluate(()=>{
 const d=document.querySelector('main').dataset,story=document.querySelector('#story:not([hidden])')
 const gauge=id=>document.querySelector('[data-care="'+id+'"]')?.getAttribute('aria-valuenow')
 const due=Object.fromEntries(Array.from(document.querySelectorAll('.price-ground .price-row'),n=>[n.dataset.material,+n.dataset.due]))
 return {...d,xy:d.position?.split(',').map(Number),story:story?.dataset.cue||'',roll:gauge('supply'),patient:gauge('patient'),
  joy:!!document.querySelector('#stick:not([hidden])'),due}
})
async function save(name){
 const data=await page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)]).filter(([,v])=>v)),keys)
 writeFileSync(dir+'/'+name+'.json',JSON.stringify(data))
 const s=JSON.parse(data[key])
 log('save',name,s.land.cursor,s.scene,s.dialogue,s.land.wounded,s.land.bandage,JSON.stringify(s.stock))
 return s
}
async function shot(name){
 const d=await view()
 log('shot',name,d.cursor,d.quest,d.scene,d.position,d.story,'cabinet',d.roll??'-','patient',d.patient??'-','stick',d.joy,'due',JSON.stringify(d.due))
 await page.screenshot({path:dir+'/'+name+'.jpg',quality:93})
 return d
}
const quest=id=>page.waitForSelector('main[data-quest="'+id+'"]')
async function reload(id){
 await page.reload({timeout:120000})
 await quest(id)
 await wait(1250)
}
async function separate(){
 const seats=await page.locator('[data-care="patient"]').boundingBox()
 const cabinet=await page.locator('[data-care="supply"]').boundingBox()
 assert.ok(seats&&cabinet&&seats.x>=0&&seats.x+seats.width<cabinet.x)
}
const touch=(type,p)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:p?[p]:[]})
async function walk([x,z],radius=.23){
 const d=await view(),dx=x-d.xy[0],dz=z-d.xy[1],len=Math.hypot(dx,dz)
 if(len<radius)return
 const from={x:163,y:490}
 const to={x:from.x+dx*122/len,y:from.y+dz*122/len}
 log('walk',d.position,'→',x,z)
 await touch('touchStart',from)
 try{
  await touch('touchMove',to)
  await page.waitForFunction(([x,z,r])=>{
   const [u,v]=document.querySelector('main').dataset.position.split(',').map(Number)
   return Math.hypot(x-u,z-v)<r
  },[x,z,radius],{timeout:3400})
 }finally{await touch('touchEnd')}
}
async function stocked(){
 await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).land.bandage,key)
}
async function wrap(n){
 await walk(cabinet,.31)
 await shot(n+'-taking')
 await stocked()
 await wait(320)
 await shot(n+'-carrying')
 const held=await save(n+'-carrying')
 assert.equal(held.land.bandage,true)
 assert.equal(held.land.wounded,5-n)
 if(checkReload&&n===1){
  await reload(65)
  const carrying=await shot('roll-reload')
  assert.equal(carrying.roll,undefined)
  assert.equal(carrying.patient,'0')
 }
 await walk(patient,.19)
 await page.waitForFunction(()=>+document.querySelector('[data-care="patient"]')?.getAttribute('aria-valuenow')>8)
 const initial=await shot(n+'-wrap')
 if(n===2){
  const began=Date.now()
  await touch('touchStart',{x:142,y:513})
  try{
   await touch('touchMove',{x:314,y:509})
   await wait(218)
   const frame=await shot(n+'-drag')
   assert.equal(frame.position,initial.position)
   assert.equal(frame.joy,false)
   assert.ok(+frame.patient>+initial.patient)
   await wait(Math.max(0,585-(Date.now()-began)))
  }finally{await touch('touchEnd')}
  log('drag ms',Date.now()-began)
  const end=await view()
  assert.equal(end.position,initial.position)
  assert.ok(+end.patient>+initial.patient)
 }else await wait(570)
 await shot(n+'-wrapping')
 await wait(470)
 await shot(n+'-end')
 await page.waitForSelector('main[data-cursor="'+(+initial.cursor+1)+'"]')
 await shot(n+'-depart')
 await wait(566)
 await shot(n+'-walking')
}
const closeLine=async cue=>{
 await page.waitForSelector('#story[data-cue="'+cue+'"]:not([hidden])')
 await wait(370);await shot(cue)
 await page.waitForSelector('#story[data-cue="'+cue+'"]:not([hidden])',{state:'hidden'})
}
try{
 await page.addInitScript(data=>{
  if(!sessionStorage.entered){
   sessionStorage.entered='1'
   for(const [k,v] of Object.entries(data))localStorage.setItem(k,v)
  }
 },snap)
 await page.goto(input,{timeout:120000})
 await page.waitForSelector('main[data-step="'+start.step+'"]')
 await wait(2600)
 const opening=await shot('opening')
 if(beats[start.land.cursor].id===102){
  assert.deepEqual(opening.due,{coin:600})
  await save('budget')
  if(checkReload){
   await walk([0,4.1],.3)
   await page.waitForFunction(()=>+document.querySelector('.price-ground .price-row')?.dataset.due<565)
   await walk([-1.43,3.71],.21)
   const partial=await shot('partial')
   assert.ok(partial.due.coin>0&&partial.due.coin<600)
   await wait(2340)
   const part=await save('partial')
   assert.equal(part.deposit.paid.coin,600-partial.due.coin)
   await reload(102)
   assert.deepEqual((await shot('partial-reload')).due,partial.due)
  }
  await walk([0,4.15],.29)
  await shot('build')
  await wait(764)
  await shot('pay')
  await quest(65)
  await shot('open')
  await wait(642)
  await shot('enter')
  await wait(1270)
  await shot('seated')
  await separate()
  const seated=await save('seated')
  assert.equal(seated.land.wounded,4)
  assert.equal(seated.land.counts[102],1)
 }
 if(beats[start.land.cursor].id!==66){
  if(beats[+(await view()).cursor].part){
   await walk([-.6,1.2],.29)
   await shot('inside')
   await wrap(1)
   await wait(1500)
   await shot('switch')
  }
  await wrap(2)
  await closeLine('doctor_0')
 }
 await quest(66)
 await wait(1160)
 const hire=await shot('hire')
 assert.deepEqual(hire.due,{coin:200,food:100})
 await separate()
 const clinic=await save('hire')
 assert.equal(clinic.land.wounded,2)
 assert.equal(clinic.land.counts[65],2)
 await walk([0,4.12],.31)
 await shot('offer')
 await wait(741);await shot('contribute')
 await quest(69)
 const received=await shot('accepted')
 assert.equal(received.scene,'room')
 assert.equal(received.roll,'0')
 await wait(503);await shot('doctor-enter')
 await wait(314);await shot('doctor-visit')
 await closeLine('repairs_0')
 await closeLine('repairs_1')
 await wait(2400);await shot('town')
 const town=await save('town')
 assert.equal(town.scene,'city')
 assert.equal(town.land.counts[66],1)
 assert.equal(beats[town.land.cursor].id,69)
 assert.equal(town.land.wounded,0)
 assert.deepEqual(errors,[])
 log('PASS clinic, two rolls, treatment lock, doctor, automatic town')
}catch(e){
 log(e.stack)
 await shot('failed').catch(()=>{})
 await save('last').catch(()=>{})
 throw e
}finally{await browser.close()}
