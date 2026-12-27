// node tests/station-walk.mjs
// A recorded save after the second practice. Let the final line play, leave
// the return button untouched, and walk the same building in both directions.
import assert from 'node:assert/strict'
import {appendFileSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {touchPoint} from './touch-px.mjs'

const html=process.env.SAMURAI_HTML||'dist/index.html'
const source=process.env.STATION_SAVE||'.local/qa-riders/ship/trained-2.json'
const folder=process.env.STATION_CAPTURE||'.local/qa-station/'+new Date().toISOString().replace(/[:.]/g,'-')
const save=JSON.parse(readFileSync(source,'utf8'))
const slot='akamatsu-story-v2',seed=JSON.parse(save[slot])
assert.equal(seed.land.hall,'dojo')
assert.equal(seed.land.trained[0],2)
mkdirSync(folder,{recursive:true})
const events=join(folder,'walk.jsonl')
writeFileSync(events,'')
function log(kind,data){
 const entry=JSON.stringify({time:new Date().toISOString(),kind,...data})
 appendFileSync(events,entry+'\n')
 console.log(entry)
}
log('start',{html,source,folder,wingPos:seed.wingPos,talk:seed.dialogue})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--enable-unsafe-swiftshader','--mute-audio']})
const viewport={width:390,height:740}
const page=await browser.newPage({viewport,hasTouch:true,recordVideo:process.env.STATION_VIDEO==='0'?undefined:{dir:folder,size:viewport}})
const cdp=await page.context().newCDPSession(page)
const errors=[]
page.on('pageerror',error=>{errors.push(error.message);log('error',{message:error.stack})})
page.setDefaultTimeout(12000)
const state=()=>page.evaluate(()=>{
 const d=document.querySelector('main')?.dataset
 const pos=value=>value?.split(',').map(Number)
 return {scene:d?.scene,quest:d?.quest,phase:d?.phase,talk:d?.talk,
  lens:d?.lens,world:pos(d?.station),local:pos(d?.position),panel:window.samuraiInspect?.page,
  wipe:!!document.querySelector('#wipe:not([hidden])'),returnButton:window.samuraiInspect?.screens.includes('home_return')}
})
const point=(type,p)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:p?[p]:[]})
let serial=0
async function shot(name){
 const file=String(++serial).padStart(2,'0')+'-'+name+'.jpg'
 const current=await state()
 log('shot',{file,...current})
 await page.screenshot({path:join(folder,file),quality:91})
 return current
}
function check(s){
 assert.equal(s.quest,'117')
 assert.equal(s.phase,'play')
 assert.ok(['prison','room'].includes(s.scene),'left the station')
 assert.equal(s.lens,'perspective')
 assert.equal(s.wipe,false)
 assert.ok(s.world?.length===2&&s.world.every(Number.isFinite),'missing station coordinates')
 assert.deepEqual(errors,[])
}
async function move(axis,goal,touch){
 const from=await state()
 check(from)
 const delta=goal-from.world[axis],sign=Math.sign(delta)
 if(Math.abs(delta)<.21)return
 const key=(axis?'ws':'ad')[sign>0?1:0]
 const origin={x:152,y:508},dest={x:origin.x+(axis?0:sign*87),y:origin.y+(axis?sign*87:0)}
 log('move',{from:from.world,axis,goal,input:touch?[origin,dest]:key})
 // Observer only. Measure every rendered position while the finger/key is down.
 await page.evaluate(({p,axis})=>{
  window.stationWalkProbe={p,peak:p[axis],last:performance.now(),frames:0,maxStep:0}
 },{p:from.world,axis})
 if(touch)await point('touchStart',origin)
 else await page.keyboard.down(key)
 let handle
 try{
  if(touch)await point('touchMove',dest)
  handle=await page.waitForFunction(({axis,goal,sign})=>{
   const d=document.querySelector('main').dataset
   const p=d.station?.split(',').map(Number)
   const q=window.stationWalkProbe
   if(d.quest!=='117'||d.phase!=='play'||d.lens!=='perspective'||!p||p.length!==2||!p.every(Number.isFinite)||
      !['room','prison'].includes(d.scene)||document.querySelector('#wipe:not([hidden])'))return {error:'lost continuous indoor view',p}
   const stride=Math.hypot(p[0]-q.p[0],p[1]-q.p[1])
   q.frames++;q.maxStep=Math.max(q.maxStep,stride)
   if(stride>1.1)return {error:'position jumped',from:q.p,p,stride}
   q.p=p
   if(sign*(p[axis]-q.peak)>.01){q.last=performance.now();q.peak=p[axis]}
   if(performance.now()-q.last>1800)return {error:'blocked',p}
   if(sign*(goal-p[axis])<.12)return {frames:q.frames,maxStep:q.maxStep}
  },{axis,goal,sign},{timeout:5000+Math.abs(delta)*650})
 }finally{
  if(touch)await point('touchEnd')
  else await page.keyboard.up(key)
 }
 const result=await handle.jsonValue()
 await handle.dispose()
 const to=await state()
 log('release',{...result,world:to.world,local:to.local})
 assert.ok(!result.error,JSON.stringify(result))
 check(to)
 assert.ok(Math.abs(to.world[1-axis]-from.world[1-axis])<.24,'drifted across aisle')
}
// Stop at the north entrance to the hearing desks before heading south.
// The clerk's cash is beside the original six cells, not inside the dojo.
const out=[
 [-13.093,5.11],[-13.093,10.55,'dojo-door'],[-7.95,10.55,'north-desk'],
 [-7.95,21.6,'reception'],[0,21.6],[0,25.96,'gate'],
 [0,10.55,'central-hall'],[-3.18,10.55],[-3.18,11.35,'cash-desk'],
 [-3.18,10.55],[0,10.55],[0,.1,'six-cells'],[0,-10.86,'north-crossing'],
 [17.7,-10.86,'annex'],[34.7,-10.86,'clinic-door'],[34.7,-12.67],[31.1,-12.67,'clinic']
]
const back=[
 [34.7,-12.67],[34.7,-10.86],[17.7,-10.86,'annex-back'],[0,-10.86],
 [0,10.55,'central-back'],[0,21.6],[-7.95,21.6],[-7.95,10.55,'desks-back'],
 [-13.093,10.55,'door-back'],[-13.093,5.11],[-14.743,5.11,'dojo-back']
]
async function route(path,touch){
 for(const [x,z,name] of path){
  for(const [axis,goal] of [[0,x],[1,z]]){
   await move(axis,goal,touch)
   // Correct a late release on a slow frame using another ordinary gesture.
   if(Math.abs((await state()).world[axis]-goal)>.23)await move(axis,goal,touch)
  }
  const s=await state()
  check(s)
  assert.ok(Math.hypot(s.world[0]-x,s.world[1]-z)<.35,'missed waypoint '+[x,z])
  if(name){await page.waitForTimeout(390);await shot(name)}
 }
}
try{
 // A new disposable Chrome context. Preserve the timestamp, inventory and
 // quest state exactly as they were when the runner saved this file.
 await page.addInitScript(data=>{
  if(location.protocol==='file:'&&!localStorage.getItem('akamatsu-story-v2'))
   for(const [key,value] of Object.entries(data))localStorage.setItem(key,value)
 },save)
 await page.goto(pathToFileURL(html).href+'?pxinspect=1',{timeout:120000})
 await page.waitForFunction(()=>{
  const d=document.querySelector('main')?.dataset
  return d?.quest==='117'&&d.phase==='play'&&!d.talk&&window.samuraiInspect?.screens.includes('home_return')&&
   !document.querySelector('#wipe:not([hidden]),#loading:not([hidden])')
 },null,{timeout:45000})
 await page.waitForTimeout(450)
 const start=await shot('dojo')
 check(start)
 assert.ok(Math.hypot(start.world[0]+14.743,start.world[1]-5.11)<.4,'wrong starting pad')
 assert.ok(Math.hypot(start.world[0]-start.local[0]+13.093,start.world[1]-start.local[1]-6.01)<.01,'wrong dojo origin')
 log('return-available',await touchPoint(page,'city'))
 await route(out,true)
 await route(back,false)
 await page.waitForTimeout(900)
 const end=await state()
 check(end)
 assert.ok(Math.hypot(end.world[0]-start.world[0],end.world[1]-start.world[1])<.4)
 log('return-available',await touchPoint(page,'city'))
 const final=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),slot)
 assert.deepEqual(final.land.trained,seed.land.trained)
 assert.ok(final.seen.includes('advance'))
 log('PASS',{quest:end.quest,world:end.world,shots:serial,returnUntouched:true})
}catch(error){
 log('FAIL',{message:error.stack})
 await shot('failure').catch(()=>{})
 throw error
}finally{
 const video=page.video()
 try{
  await page.close()
  if(video){await video.saveAs(join(folder,'walk.webm'));await video.delete()}
 }finally{await browser.close()}
}
