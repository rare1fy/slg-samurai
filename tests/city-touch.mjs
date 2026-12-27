// Replay three earned autosaves with touch input. Free building is a separate sandbox case.
import {chromium} from 'playwright-core'
import {appendFileSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {demonstration} from '../src/game.ts'
import {mainQuestCount} from '../src/land.ts'
import {tapPx,pxScreen} from './touch-px.mjs'

const path=process.env.SAMURAI_HTML||'dist/index.html'
const dir=process.env.CITY_CAPTURE||'.local/qa-city-touch/current'
const before=process.env.OLD_CITY==='1',key='akamatsu-story-v2'
mkdirSync(dir,{recursive:true})
writeFileSync(dir+'/events.log',path+'\n')
function log(...a){
 const line=[new Date().toISOString(),...a.map(v=>typeof v==='object'?JSON.stringify(v):v)].join(' ')
 console.log(line);appendFileSync(dir+'/events.log',line+'\n')
}
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader','--mute-audio']})
let page
const errors=[]
const wait=ms=>page.waitForTimeout(ms)
const mark=id=>page.locator('#markers [data-act="'+id+'"]').first()
const count=id=>page.locator('#markers [data-act="'+id+'"]').count()
const read=()=>page.evaluate(()=>{
 const d=document.querySelector('main').dataset
 const tags=[...document.querySelectorAll('#markers .site-name')]
 const root=document.querySelector('#markers')
 const actions=PXUI._ed.hits().filter(h=>/^building_arc_\d_item_\d$/.test(h.sid)).map(h=>PXUI.node(h.sid)._get('act'))
 const stock=[...root.querySelectorAll('.production-bubble')].map(e=>e.textContent)
 return {quest:d.quest,scene:d.scene,page:window.samuraiInspect?.page,actions,marks:[...root.querySelectorAll('[data-act]')].map(x=>x.dataset.act),
    names:tags.map(x=>x.textContent),opacity:tags[0]?.getAttribute('opacity'),stock}
})
async function snap(name,delay=0){
 if(delay)await wait(delay)
 const state=await read()
 await page.screenshot({path:dir+'/'+name+'.jpg',quality:94})
 log(name,state);return state
}
async function load(file,q,early=false){
 if(page)await page.close()
 page=await browser.newPage({viewport:{width:390,height:740},hasTouch:true})
 page.setDefaultTimeout(14000)
 page.on('pageerror',e=>{errors.push(e.message);log('ERROR',e.stack)})
 let map
 if(file)map=JSON.parse(readFileSync(file,'utf8'))
 else{
  const demo=demonstration()
  demo.step=mainQuestCount
  if(early){demo.levels.castle=2;demo.order=null}
  else demo.order={lot:'castle',time:600,left:510}
  map={[key]:JSON.stringify(demo)}
 }
 log('source',file||(early?'early tower fixture':'free construction fixture'))
 await page.addInitScript(({map,key})=>{
  const s=JSON.parse(map[key])
  s.saved=Date.now() // suppress offline time only, including the 60 s building timer
  map[key]=JSON.stringify(s)
  for(const [id,text] of Object.entries(map))localStorage.setItem(id,text)
 },{map,key})
 await page.goto(pathToFileURL(path).href+'?intro=off&pxinspect=1',{timeout:90000})
 await page.waitForFunction(q=>{
  const d=document.querySelector('main')?.dataset
  return d?.scene==='city'&&(!q||Number(d.quest)===q)&&d.phase==='play'&&!document.querySelector('#loading').getClientRects().length
 },q,{timeout:58000})
 await wait(1080)
}
async function wheel(name,expected,roof=false){
 await mark('l-castle').waitFor()
 const {x,y,width,height}=await mark('l-castle').boundingBox()
 const point=[Math.round(x+width/2),Math.round(y+height*(roof?.18:.78))]
 log('body tap',point)
 await page.touchscreen.tap(...point)
 await pxScreen(page,'building_wheel')
 const v=await snap(name,720)
 assert.deepEqual(v.actions,expected)
 assert.equal(v.marks.length,0)
 if(!before&&expected.length===3){
  const labels=await page.evaluate(()=>PXUI._ed.hits().filter(h=>/^building_arc_3_item_\d$/.test(h.sid)).map(({sid,rect:r})=>{
   const text=PXUI.node(sid+'_text'),tag=PXUI.node(sid+'_tag')
   return {label:text.vars.v,visible:text.visible&&tag.visible,
    sameTarget:PXUI.hitTest(r.x+r.w/2,r.y+r.h*.84)===sid}
  }))
  log('action captions',labels)
  assert.deepEqual(labels,['升级','派工','进入'].map(label=>({label,visible:true,sameTarget:true})))
 }
}
async function closeWheel(){
 const b=await page.locator('#markers .production-bubble').first().boundingBox({timeout:650}).catch(()=>null)
 const point=b?[Math.round(b.x+b.width/2),Math.round(b.y+b.height/2)]:[45,588]
 const stocks=(await read()).stock
 const savedResources=()=>page.evaluate(k=>{
  const s=JSON.parse(localStorage.getItem(k))
  return [s.stock.food,s.stock.iron,s.stock.wood,s.stock.jade]
 },key)
 const balances=await savedResources()
 log(b?'tap decorative production':'tap outside',point,stocks)
 await page.touchscreen.tap(...point)
 await pxScreen(page,'building_wheel',false)
 await wait(475)
 const v=await read()
 assert.equal(v.scene,'city')
 assert.ok(!v.page)
 if(b){
  await wait(2170)
  const later=await savedResources()
  log('after close',v.stock,balances,later)
  assert.deepEqual(balances,later)
  if(!before)assert.ok(v.stock.length)
 }
}
async function drag(){
 const loc=before?mark('l-castle'):mark('prison')
 const {x,y,width,height}=await loc.boundingBox()
 const cdp=await page.context().newCDPSession(page)
 const move=(type,i)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:Math.round(x+width/2-9*i),y:Math.round(y+height/2+5*i)}]})
 await move('touchStart',0)
 for(let i=1;i<=9;i++){await move('touchMove',i);await wait(29)}
 const v=await snap('1107-dragging')
 assert.ok(v.names.length>0)
 await page.evaluate(()=>{
  const samples=[]
  window.cityRelease=samples
  document.querySelector('main').addEventListener('pointerup',()=>{
   const start=performance.now()
   const sample=()=>{
    const t=Math.round(performance.now()-start)
    const e=document.querySelector('#markers .site-name')
    const alpha=e?+(e.getAttribute('opacity')||1):0
    if(!samples.length||samples.at(-1).alpha!==alpha)samples.push({t,alpha})
    if(t<3600)requestAnimationFrame(sample)
   }
   requestAnimationFrame(sample)
  },{once:true})
 })
 await move('touchEnd')
 const held=await snap('1107-stopped',2350)
 const ended=await snap('1107-rest',1250)
 const samples=await page.evaluate(()=>window.cityRelease)
 log('release samples',samples)
 assert.equal(ended.scene,'city');assert.ok(!ended.page);assert.equal(ended.names.length,0)
 if(!before){
  assert.ok(held.names.some(n=>n.includes('天守阁')))
  assert.equal(samples[0].alpha,1)
  assert.ok(samples[1].t>=2980)
  assert.ok(samples.some(v=>v.alpha>0&&v.alpha<1))
  assert.ok(samples.at(-1).t>=3180)
 }
 await cdp.detach()
}
const gate='.local/qa-gate/final/',wolf='.local/qa-wolf/chain/'
const trio=['l-castle','轮值','prison']
try{
 for(const part of (process.env.CITY_PARTS||'57,58,117,work,pair,free').split(',')){
  if(part==='pair'){
   await load(null,0,true)
   await snap('214-map')
   await wheel('214-pair',['l-castle','轮值'])
   await closeWheel()
  }
  if(part==='57'){
   await load(gate+'done-56.json',57)
   await snap('216-map')
   if(!before)assert.equal(await count('prison'),1)
   await wheel('217-single',['l-castle'],!before)
   await tapPx(page,'building_arc_1_item_0');await pxScreen(page,'building_upgrade')
   await snap('218-upgrade',550)
  }
  if(part==='58'){
   await load(gate+'done-57.json',58)
   await snap('223-directed')
   assert.equal(await count('prison'),0)
   assert.equal(await count('令'),1)
  }
  if(part==='117'){
   await load(wolf+'castle.json',117)
   await snap('1072-map')
   if(!before)assert.equal(await count('prison'),1)
   await wheel('1073-trio',trio)
   await closeWheel()
   await drag()
   if(!before){
    await mark('prison').tap()
    await page.waitForSelector('main[data-scene=prison]')
    await snap('1072-star-office',1200)
    await load(wolf+'castle.json',117)
    await wheel('1073-trio-again',trio)
    await tapPx(page,'building_arc_3_item_1')
    await pxScreen(page,'world_duty')
    await snap('1073-duty',500)
    await tapPx(page,'关')
    await pxScreen(page,'world_duty',false)
    await wait(500)
    await wheel('1073-trio-entry',trio)
    await tapPx(page,'building_arc_3_item_2')
    await page.waitForSelector('main[data-scene=prison]')
    await snap('1073-trio-office',1200)
   }
  }
  if(part==='work'){
   await load(wolf+'work.json',117)
   await snap('1076-construction')
   if(!before)assert.equal(await count('prison'),1)
   await wheel('1078-timed',['加速-castle'])
   await closeWheel()
   await snap('1079-close')
   if(!before){
    const t=await page.locator('#markers .construction-clock').textContent()
    assert.match(t,/^00:00:\d\d$/)
    await wheel('1078-timed-again',['加速-castle'],true)
    await tapPx(page,'building_arc_1_item_0')
    await pxScreen(page,'building_service')
    await snap('1078-speed-panel',440)
   }
  }
  if(part==='free'){
   await load(null,0)
   await snap('006-free-map')
   await wheel('006-free-five',['l-castle','防护罩','加速-castle','装扮','职人名册'])
   await closeWheel()
  }
 }
 assert.deepEqual(errors,[])
 log('PASS')
}catch(e){
 if(page)await snap('failure').catch(()=>{})
 log(String(e));throw e
}finally{await browser.close()}
