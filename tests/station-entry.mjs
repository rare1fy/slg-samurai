// Replay real saves from either side of the first annex. Use game input only.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {mkdirSync,readFileSync,writeFileSync,appendFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {tapPx} from './touch-px.mjs'
const file=process.env.SAMURAI_HTML||'dist/index.html'
const dir=process.env.PLOT_CAPTURE||'.local/qa-25/entry'
const prior=!!process.env.PLOT_COMPARE
const kind=process.argv[2]||'east'
const input=process.env.PLOT_SAVE||({east:'.local/qa-mine-town-verified/entered-iron.json',guard:'.local/qa-annex-keepers/before-11.json',hire:'.local/qa-18/fresh/2026-12-27T12-36-20-110Z/saves/step-34-talk-city-0-0.json'})[kind]
const seed=JSON.parse(readFileSync(input,'utf8'))
const key='akamatsu-story-v2',start=JSON.parse(seed[key])
mkdirSync(dir,{recursive:true})
writeFileSync(dir+'/events.log',input+' -> '+file+'\n')
const log=(...args)=>{const line=[new Date().toISOString(),...args.map(a=>typeof a==='string'?a:JSON.stringify(a))].join(' ');console.log(line);appendFileSync(dir+'/events.log',line+'\n')}
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader','--mute-audio']})
const page=await browser.newPage({viewport:{width:390,height:740},hasTouch:true})
const cdp=await page.context().newCDPSession(page)
const err=[]
page.on('pageerror',e=>{log(e.message);err.push(e.message)})
const wait=ms=>page.waitForTimeout(ms)
const state=()=>page.evaluate(()=>{
 const d=document.querySelector('main').dataset
 const cost=[...document.querySelectorAll('#markers .price-ground')].map(el=>{
  const r=el.getBoundingClientRect()
  return [el.textContent,Math.round(r.x+r.width/2),Math.round(r.y+r.height/2)]
 })
 return {pos:d.station?.split(',').map(Number),q:d.quest,phase:d.phase,lens:d.lens,scene:d.scene,talk:d.talk,cost}
})
const shot=async(name,ms=0)=>{
 if(ms)await wait(ms)
 const s=await state()
 log(name,s)
 await page.screenshot({path:dir+'/'+name+'.jpg',quality:93})
 return s
}
const save=async name=>{
 const data=await page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)]).filter(([,v])=>v)),Object.keys(seed))
 writeFileSync(dir+'/'+name+'.json',JSON.stringify(data))
 return JSON.parse(data[key])
}
const ready=(selector)=>page.waitForSelector('main[data-phase="play"][data-talk=""]'+selector,{timeout:78000})
const touch=(type,p)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:p?[p]:[]})
async function drag(to){
 const {pos}=await state(),x=to[0]-pos[0],z=to[1]-pos[1],d=Math.hypot(x,z)
 const pt={x:138,y:484},dest={x:pt.x+112*x/d,y:pt.y+112*z/d}
 log('drag',pt,dest,'from',pos,'toward',to)
 await touch('touchStart',pt)
 try{
  await touch('touchMove',dest)
  await page.waitForFunction(([x,z])=>{
   const [a,b]=document.querySelector('main').dataset.station.split(',').map(Number)
   return Math.hypot(x-a,z-b)<.235
  },to,{timeout:7400})
 }finally{await touch('touchEnd')}
}
const peek=async(name)=>{
 const initial=await shot(name,1380)
 await tapPx(page,'home_quest_action')
 const during=await shot(name+'-peek',866)
 const end=await shot(name+'-back',2160)
 assert.deepEqual(during.pos,initial.pos);assert.deepEqual(end.pos,initial.pos)
 assert.equal(end.lens,'perspective')
 assert.equal(end.q,initial.q)
 if(prior)return
 if(kind==='guard')assert.ok(during.cost.some(([m,x,y])=>m==='200100'&&x>60&&x<330&&y>160&&y<550))
 else{
  assert.equal(initial.cost.length,3)
  const bottom=s=>Math.max(...s.cost.map(c=>c[2]))
  assert.ok(initial.cost.every(([m])=>m==='200100')&&bottom(during)-bottom(initial)>26,'look up the corridor')
  assert.ok(Math.abs(bottom(end)-bottom(initial))<9,'return to player')
 }
}
try{
 await page.addInitScript(s=>{if(!sessionStorage.entry){for(const [k,v] of Object.entries(s))localStorage.setItem(k,v);sessionStorage.entry='1'}},seed)
 await page.goto(pathToFileURL(file).href+'?intro=off&pxinspect=1',{timeout:100000})
 await page.waitForSelector('main[data-step="'+start.step+'"]',{timeout:65000})
 await shot('start')
 if(kind==='hire'){
  await ready('[data-scene="city"]')
  await shot('013',950)
  await page.locator('#markers [data-act="prison"]').first().tap()
  await ready('[data-scene="prison"]')
  const arrived=await shot('015',1210)
  if(!prior){
   assert.ok(Math.abs(arrived.pos[0])<.4&&Math.abs(arrived.pos[1]-17.4)<.51)
   await drag([-2.33,17.08])
   const left=await shot('016',2250)
   await page.reload({timeout:90000})
   await ready('[data-scene="prison"]')
   const right=await shot('016-reload',1000)
   assert.deepEqual(right.pos,left.pos)
   await drag([-4.18,16.79])
   await shot('017',510)
   await shot('018',1880)
  }
 }else if(kind==='guard'){
  await ready('[data-quest="47"]')
  await peek('guard')
 }else{
  if(start.dialogue==='iron'){
   await page.waitForSelector('main[data-talk="east"]',{timeout:87000})
   await shot('138',1300)
   await save('pen')
  }
  await ready('[data-quest="44"]')
  const wall=await shot('143',1250)
  const entrance=await save('wall')
  assert.equal(wall.lens,'perspective')
  const target=prior?[8.64,-10.86]:[15.95,-10.86]
  if(!prior&&wall.pos[1]>12){
   // The first expansion now starts at the occupied front pen.
   await drag([0,16.12])
   await drag([0,2])
   await drag([0,-10.86])
  }
  await drag(target)
  await shot('144',115)
  await ready('[data-quest="45"]')
  await shot('145',155)
  await peek('146')
  const after=await save('paid')
  assert.equal(after.stock.iron,entrance.stock.iron-500)
  if(!prior){
   await drag([15.95,-14.11])
   await shot('150',340)
   await ready('[data-cursor="'+(after.land.cursor+1)+'"]')
   await shot('151',950)
   assert.equal((await save('first')).cells,7)
  }
 }
 assert.deepEqual(err,[])
 log(prior?'Recorded previous build':'PASS',kind)
}catch(e){await shot('failed').catch(()=>{});throw e}finally{await browser.close()}
