// Open each registered replay with a touchscreen and leave via the replay's
// own close control. No direct action dispatch, story step changes or timers.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {appendFileSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {exerciseTitles} from '../src/inspection/profile.ts'
import {power,powerParts} from '../src/game.ts'
import {autoSlot,battleSlot} from '../src/saves.ts'
import {touchPoint,tapPx,pxScreen} from './touch-px.mjs'
const dir=process.env.PROFILE_CAPTURE||'.local/qa-profile/current'
const html=process.env.SAMURAI_HTML||'dist/index.html'
const key=autoSlot(false),source=process.env.PROFILE_SAVE
function initial(){
 if(source)return JSON.parse(readFileSync(source,'utf8'))
 const doc=readFileSync('dist/城外试玩.html','utf8')
 const i=doc.indexOf('const list='),j=doc.indexOf(';const k=location.hash',i)
 assert.ok(i>0&&j>i,'Run npm run build:review first or supply PROFILE_SAVE')
 const [s,r]=JSON.parse(doc.slice(i+11,j)).wolf
 return {[key]:JSON.stringify(s),[battleSlot(false)]:JSON.stringify(r)}
}
const snap=initial(),registry=Object.entries(exerciseTitles)
mkdirSync(dir,{recursive:true})
writeFileSync(dir+'/events.log','Game '+html+' save '+(source||'review #wolf')+'\n')
const log=(...args)=>{const text=new Date().toISOString()+' '+args.join(' ');console.log(text);appendFileSync(dir+'/events.log',text+'\n')}
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader','--mute-audio']})
const page=await browser.newPage({viewport:{width:390,height:740},hasTouch:true})
const errors=[]
page.on('pageerror',e=>{errors.push(e.message);log(e.stack)})
page.setDefaultTimeout(13500)
const shot=async(name,ms=370)=>{
 await page.waitForTimeout(ms)
 await page.screenshot({path:dir+'/'+name+'.jpg',quality:92})
 log('shot',name)
}
const progress=()=>page.evaluate(k=>{
 const s=JSON.parse(localStorage.getItem(k)),d=document.querySelector('main')?.dataset
 return {step:s.step,cursor:s.land?.cursor,quest:d.quest,done:s.land?.done,rewards:s.land?.rewards,trial:s.trial?.done,jade:s.stock.jade}
},key)
async function stats(){
 const state=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
 const trained=state.land?.trained.reduce((sum,value)=>sum+value,0)
 const expected=power(state),parts=powerParts(state)
 await tapPx(page,'战力')
 await pxScreen(page,'profile_power')
 await shot('power',850)
 const visible=await page.evaluate(()=>{
  const n=id=>Number(String(PXUI.node(id).vars.v).replaceAll(',',''))
  const rows=PXUI.layout.screens.profile_power.children[1].children.filter(x=>/^profile_power_\d+$/.test(x.id))
  return {hud:n('home_power_value'),total:n('profile_power_hero'),lines:rows.map(row=>n(row.id+'_value'))}
 })
 log('power',JSON.stringify(visible))
 assert.deepEqual(visible.lines,parts)
 assert.equal(visible.lines.reduce((sum,n)=>sum+n,0),visible.total)
 assert.equal(visible.hud,expected)
 assert.equal(visible.total,expected)
 await tapPx(page,'profile_power_back')
 await pxScreen(page,'profile_power',false)
 await tapPx(page,'头像')
 await pxScreen(page,'profile_avatar')
 await shot('progress')
 if(trained!==undefined){
  const shown=await page.evaluate(()=>Number(PXUI.node('profile_drills_value').vars.v))
  log('trained',shown)
  assert.equal(shown,trained)
 }
 await tapPx(page,'profile_avatar_back')
 await pxScreen(page,'profile_avatar',false)
}
async function ready(){
 await page.waitForFunction(()=>window.samuraiInspect?.screens.length&&document.querySelector('main')?.dataset.phase==='play'&&!document.querySelector('#loading').getClientRects().length,null,{timeout:60000})
}
async function enter(){
 await ready()
 await tapPx(page,'头像')
 await pxScreen(page,'profile_avatar')
 await shot('profile')
 await tapPx(page,'亲手查验')
 await pxScreen(page,'profile_exercises')
}
async function buttons(name){
 await shot(name)
 const hits=await page.evaluate(()=>PXUI._ed.hits().filter(({sid})=>/^profile_ex_\d+$/.test(sid)).map(({sid,rect:r})=>{
   const h=PXUI.node(sid),c=document.querySelector('#pxui')
   return {sid,action:h._get('act'),label:h.vars.v,hit:PXUI.hitTest(r.x+r.w/2,r.y+r.h/2),inside:r.x>=0&&r.y>=0&&r.x+r.w<=c.width/2&&r.y+r.h<=c.height/2}
 }))
 log(name,JSON.stringify(hits))
 assert.equal(hits.length,registry.length,'Missing exercise buttons')
 for(const [i,[id,title]] of registry.entries()){
  const sid='profile_ex_'+i
  assert.deepEqual(hits.find(h=>h.sid===sid),{sid,action:'查验-'+id,label:title,hit:sid,inside:true})
 }
 await touchPoint(page,'profile_exercises_back')
 await touchPoint(page,'profile_replay_back')
}
async function completeLastReplays(){
 await tapPx(page,'查验-wolf')
 const wolf=page.locator('#inspection[data-kind="wolf"]')
 await wolf.waitFor()
 await page.waitForTimeout(900)
 await page.touchscreen.tap(198,200)
 await shot('matched-head')
 assert.equal(await wolf.getAttribute('data-progress'),'50%')
 await page.touchscreen.tap(65,366)
 await page.waitForSelector('#inspection[data-kind=wolf][data-done=true]')
 await shot('matched-both')
 await wolf.waitFor({state:'detached'})
 await pxScreen(page,'profile_exercises')
 await shot('after-wolf')
 await tapPx(page,'查验-prints')
 const prints=page.locator('#inspection[data-kind=prints]')
 await prints.waitFor()
 await page.waitForTimeout(780)
 const touch=await page.context().newCDPSession(page)
 for(const x of [80,194,311]){
  await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y:503}]})
  for(let j=1;j<=12;j++){
   await page.waitForTimeout(46)
   await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+(194-x)*j/12,y:503-249*j/12}]})
  }
  await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await shot('print-'+x,275)
  if(await prints.getAttribute('data-done'))break
  assert.match(await prints.locator('p').textContent(),/不同/)
 }
 await prints.waitFor({state:'detached'})
 await pxScreen(page,'profile_exercises')
 await shot('completed')
}
try{
 await page.addInitScript(({snap,key})=>{
  if(sessionStorage.entered)return
  sessionStorage.entered='1'
  for(const [k,v] of Object.entries(snap))localStorage.setItem(k,k===key?JSON.stringify({...JSON.parse(v),saved:Date.now()}):v)
 },{snap,key})
 await page.goto(pathToFileURL(html).href+'?intro=off&pxinspect=1',{timeout:120000})
 await ready()
 await stats()
 if(!process.argv.includes('--stats')){
  await enter()
  await buttons('replays')
  const start=await progress()
  log('before',JSON.stringify(start))
  for(const [id,title] of registry){
   await tapPx(page,'查验-'+id)
   const film=page.locator('#inspection[data-kind="'+id+'"]')
   await film.waitFor()
   assert.equal(await film.getAttribute('aria-label'),title)
   await shot(id,795)
   await film.getByRole('button',{name:'退出回看'}).tap()
   await film.waitFor({state:'detached'})
   await pxScreen(page,'profile_exercises')
   await page.waitForTimeout(217)
   assert.deepEqual(await progress(),start,'replay changed progression '+id)
   log('returned',id,title)
  }
  await completeLastReplays()
  assert.deepEqual(await progress(),start,'completed replays changed progression')
  await tapPx(page,'profile_replay_back')
  await pxScreen(page,'profile_avatar')
  await tapPx(page,'亲手查验')
  await pxScreen(page,'profile_exercises')
  for(const [width,height] of [[320,568],[430,932],[412,620]]){
   await page.setViewportSize({width,height})
   await buttons('size-'+width+'x'+height)
  }
  await tapPx(page,'profile_exercises_back')
  await pxScreen(page,'profile_avatar')
  await tapPx(page,'profile_avatar_back')
  await pxScreen(page,'profile_avatar',false)
  await shot('closed')
  await page.reload({timeout:120000})
  await page.setViewportSize({width:390,height:740})
  await enter()
  await buttons('reopened')
  const end=await progress()
  log('after',JSON.stringify(end))
  assert.deepEqual(end,start,'story progress changed after reload')
  assert.deepEqual(errors,[])
  log('PASS',registry.length,'replays')
 }else{assert.deepEqual(errors,[]);log('PASS profile stats')}
}catch(e){
 log(e.stack)
 await shot('failed').catch(()=>{})
 throw e
}finally{await browser.close()}
