// Touch the live chase HUD in two review scenarios, without advancing the scene clock.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdirSync,appendFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {pxScreen,tapPx,touchPoint} from './touch-px.mjs'
const folder=process.env.CHASE_CAPTURE||'.local/qa-chase-ui/live'
const url=pathToFileURL(process.env.SAMURAI_ROAD_HTML||'dist/城外试玩.html').href
mkdirSync(folder,{recursive:true})
writeFileSync(folder+'/events.log',url+'\n')
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader','--mute-audio']})
const errors=[]
const log=(...a)=>{
 const t=[new Date().toISOString(),...a].join(' ')
 console.log(t);appendFileSync(folder+'/events.log',t+'\n')
}
async function test(fair){
 const key=fair?'fair':'ranch'
 const viewport=fair?{width:320,height:568}:{width:360,height:780}
 const recordVideo=process.env.CHASE_VIDEO?{dir:folder,size:viewport}:undefined
 const page=await browser.newPage({viewport,hasTouch:true,recordVideo})
 page.on('pageerror',e=>{errors.push(e.message);log(e.stack)})
 page.setDefaultTimeout(55000)
 const tap=async id=>{log('tap',id);await tapPx(page,id)}
 const on=id=>pxScreen(page,id)
 const wait=ms=>page.waitForTimeout(ms)
 const state=()=>page.evaluate(()=>{
  const node=id=>PXUI.node('chase_'+id)
  const targets=PXUI._ed.hits().filter(({sid,rect:r})=>PXUI.hitTest(r.x+r.w/2,r.y+r.h/2)===sid).map(t=>t.sid)
  if(PXUI.isShown('fair_result'))return {points:PXUI.node('fair_score_total').vars.v,message:PXUI.node('fair_result_message').vars.v,targets}
  return {sec:node('timer').vars.v,score:node('count').vars.v,disabled:node('throw').disabled,
   net:node('net').visible,bow:node('bow').visible,hint:node('instruction').visible?node('hint').vars.v:'',
   outcome:node('outcome').visible?node('outcome').vars.v:'',
   controls:node('controls').visible,hand:node('hand').visible,pause:node('pause_label').vars.v,
   ring:[node('frames').ov.x,node('frames').ov.y],targets}
 })
 const shot=async label=>{
  const saved=await state()
  log(key,label,JSON.stringify(saved))
  await page.screenshot({path:folder+'/'+key+'-'+label+'.jpg',quality:94})
  return saved
 }
 try{
  await page.goto(url+'?intro=off&pxinspect=1#'+key)
  if(fair){
   await on('fair_main');await tap('fair_row0');await on('fair_preview');await tap('fair_play')
  }
  await on('fair_chase')
  assert.equal(await page.locator('#land-scene .ld-pursuit').count(),0)
  await wait(460)
  const before=await shot('ready')
  assert.equal(before.hand,!fair)
  assert.equal(before.net,!fair)
  assert.equal(before.bow,fair)
  assert.equal(before.hint,fair?'靠近木靶时放箭':'靠近逃犯时撒网')
  assert.equal(before.score,fair?'命中 0':'擒获 0')
  assert.deepEqual(before.targets.sort(),fair?['chase_pause','chase_throw']:['chase_throw'])
  const {x,y}=await touchPoint(page,'chase_throw')
  assert(x>0&&x<page.viewportSize().width&&y<page.viewportSize().height)
  if(fair){
   await tap('chase_pause')
   const paused=await shot('pause')
   assert.equal(paused.pause,'继续');assert(paused.disabled)
   await page.touchscreen.tap(x,y)
   await wait(1380)
   assert.deepEqual(await state(),paused)
   await tap('chase_pause')
   await page.waitForSelector('#land-scene[data-ready=true]',{timeout:5600})
  }else{
   assert.equal(before.sec,'00:30')
   await page.touchscreen.tap(16,150)
   await wait(2020)
   assert.deepEqual(await state(),before)
  }
  await tap('chase_throw')
  await wait(140)
  const cool=await shot('cast')
  assert(cool.disabled&&!cool.hand)
  await page.touchscreen.tap(x,y)
  await wait(340)
  const score=await shot('hit')
  assert.notDeepEqual(score.ring,cool.ring)
  assert.equal(score.score,fair?'命中 1':'擒获 1')
  assert.equal(score.outcome,fair?'命中':'擒获')
  assert.equal(score.hint,'')
  await wait(1010)
  const done=await shot('restored')
  assert(!done.disabled)
  if(fair){
   await on('fair_result')
   const reward=await shot('reward')
   assert.equal(reward.points,20)
   assert.equal(reward.message,'命中 1 靶')
   assert(!reward.targets.includes('chase_throw'))
   await tap('fair_ok');await on('fair_main')
  }else{
   await page.waitForFunction(()=>PXUI.node('chase_timer').vars.v==='00:04')
   await shot('red')
   await page.waitForSelector('#land-scene[data-step=caught]')
   const coast=await shot('stop')
   assert.equal(coast.sec,'00:00')
   assert(!coast.controls&&!coast.targets.length)
  }
  await pxScreen(page,'fair_chase',false)
  assert.deepEqual(errors,[])
  log('PASS',key)
 }catch(e){
  await page.screenshot({path:folder+'/'+key+'-error.jpg'})
  throw e
 }finally{
  await page.close()
  if(recordVideo)await page.video().saveAs(folder+'/'+key+'.webm')
 }
}
try{
 if(!process.argv.includes('ranch'))await test(true)
 if(!process.argv.includes('fair'))await test(false)
}finally{await browser.close()}
