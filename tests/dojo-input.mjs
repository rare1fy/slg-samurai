// Normal-speed cold resume. Use the checkpoint written by riders-natural
// --reload-briefing without editing its quest, timers, balances or flags.
import assert from 'node:assert/strict'
import {readFileSync,mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {autoSlot} from '../src/saves.ts'
const slot=autoSlot(false),dir=process.env.DOJO_CAPTURE||'.local/dojo-input'
const seed=JSON.parse(readFileSync(process.env.DOJO_SAVE||'.local/qa-riders/current/forming.json','utf8'))
const original=JSON.parse(seed[slot])
assert(original.land.briefing&&original.seen.includes('dojoOpen'))
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true})
 page.setDefaultTimeout(30000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.addInitScript(seed=>{for(const [k,v] of Object.entries(seed))localStorage.setItem(k,v)},seed)
 await page.goto(pathToFileURL(process.env.SAMURAI_HTML||'dist/index.html').href+'?intro=off&pxinspect=1')
 const wait=p=>page.waitForSelector('#dojo-briefing[data-phase="'+p+'"]')
 const read=()=>page.evaluate(()=>({
  words:PXUI.node('muster_words').vars?.v,
  visible:PXUI.node('muster_bubble').visible,phase:document.querySelector('#dojo-briefing')?.dataset.phase,
  panels:samuraiInspect.screens,pos:document.querySelector('main').dataset.position
 }))
 await wait('title')
 const titleLayout=await page.evaluate(()=>{
  const values=id=>{const n=PXUI.node(id);return ['y','h','scale'].map(k=>n._get(k))}
  return [values('muster_title'),values('b_cast_muster_cloud')]
 })
 const [[ty,th,scale],[cy,ch]]=titleLayout
 assert.ok(Math.abs(ty-cy)>(th*(scale||1)+ch)/2,'Muster clouds cover the title')
 await page.screenshot({path:dir+'/1055-title.png'})
 const start=Date.now(),state=await read()
 await page.touchscreen.tap(260,514)
 await page.keyboard.press('Enter')
 await wait('form')
 assert(Date.now()-start>=1450)
 await page.touchscreen.tap(28,44)
 await page.touchscreen.tap(160,307)
 const finger=await page.context().newCDPSession(page)
 for(const [type,touchPoints] of [['touchStart',[{x:129,y:380}]],['touchMove',[{x:250,y:430}]],['touchEnd',[]]]){
  await finger.send('Input.dispatchTouchEvent',{type,touchPoints})
 }
 const forming=await read()
 console.log('formation',forming)
 assert.deepEqual(forming.panels,['training_briefing'])
 assert.equal(forming.phase,'form')
 assert.equal(forming.pos,state.pos)
 assert.equal(forming.visible,false)
 await wait('order')
 const lines=[]
 for(let n=0;n<3;n++){
  await page.waitForFunction(lines=>{
   const v=PXUI.node('muster_words').vars?.v
   return v&&!lines.includes(v)
  },lines,{timeout:8000})
  await page.waitForTimeout(380)
  const view=await read()
  assert.ok(view.visible&&view.pos===state.pos)
  lines.push(view.words)
  await page.screenshot({path:dir+'/order-'+n+'.jpg',quality:93})
 }
 await wait('hold')
 await page.touchscreen.tap(156,488)
 assert.equal((await read()).visible,false)
 await page.waitForFunction(()=>document.querySelector('main').dataset.talk==='coach')
 const elapsed=Date.now()-start
 assert(elapsed>=20100)
 const after=await page.evaluate(slot=>JSON.parse(localStorage.getItem(slot)),slot)
 assert.ok(!after.land.briefing)
 assert.deepEqual(after.land.trained,original.land.trained)
 assert.ok(!after.land.weights)
 assert.deepEqual(errors,[])
 console.log('PASS title, input capture, three full orders, hold and return to coach',elapsed,lines)
}finally{await browser.close()}
