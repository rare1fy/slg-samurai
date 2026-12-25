import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {demonstration} from '../src/game.ts'
import {beats,openStory} from '../src/land.ts'
import {createRoster} from '../src/battle/combat.ts'
import {autoSlot,battleSlot} from '../src/saves.ts'
import {init} from '../art/edo-ui/runtime/progression.mjs'

// The alarm and the retreat play in the street, without a city dialogue.
const seed=demonstration(),roster=createRoster()
openStory(seed)
const cursor=beats.findIndex(b=>b.scene==='heir')
assert.ok(cursor>0)
assert.equal(beats[cursor+1].scene,'escort')
assert.equal(beats[cursor].before,undefined)
assert.equal(beats[cursor+1].before,undefined)
seed.land.cursor=cursor
seed.land.done=beats.slice(0,cursor).filter(b=>b.id&&!b.part).map(b=>b.id)
seed.step+=seed.land.done.length
seed.saved=Date.now()
roster.wins=[1,2,3]
roster.levels.fill(5)
init(roster)
const keys=[autoSlot(false),battleSlot(false)]
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:360,height:640},reducedMotion:'reduce',offline:true})
page.setDefaultTimeout(30000)
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
const read=()=>page.evaluate(keys=>keys.map(k=>JSON.parse(localStorage.getItem(k))),keys)
const scene=step=>page.locator('#land-scene[data-scene="heir"][data-step="'+step+'"]')
const next=async(...steps)=>{
 for(const step of steps)await scene(step).locator('button[data-land-action="next"]').click()
}
const battle=(phase,action)=>page.locator('#battle[data-phase="'+phase+'"] [data-battle="'+action+'"]')
try{
 await page.addInitScript(({keys,seed,roster})=>{
  // Monitor the whole hand-off, including a dialogue shown for just one frame.
  new MutationObserver(()=>{
   const talk=document.querySelector('main')?.dataset.talk
   if(['alarm','allies','panic','routed'].includes(talk))throw Error('Replayed city dialogue '+talk)
  }).observe(document,{subtree:true,attributes:true,attributeFilter:['data-talk']})
  // Keep gameplay, DOM events and camera projection, skip software rasterization.
  for(const gl of [WebGLRenderingContext,WebGL2RenderingContext])
   for(const op of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])
    if(gl.prototype[op])gl.prototype[op]=()=>{}
  if(!sessionStorage.seeded){
   localStorage.setItem(keys[0],JSON.stringify(seed))
   localStorage.setItem(keys[1],JSON.stringify(roster))
   sessionStorage.seeded='1'
  }
  if(sessionStorage.resumeStory){
   localStorage.setItem(keys[0],sessionStorage.resumeStory)
   sessionStorage.removeItem('resumeStory')
  }
 },{keys,seed,roster})
 await page.goto(pathToFileURL(process.env.SAMURAI_HTML||'dist/index.html').href+'?intro=off')
 await scene('order').waitFor()
 const [opening]=await read()
 assert.equal(opening.dialogue,'')
 assert.ok(!opening.seen.includes('alarm')&&!opening.seen.includes('allies'))
 await next('order')
 await scene('intercept').getByRole('button',{name:'鸣锣迎敌'}).click()
 await next('pursuit','halt','answer')
 await scene('bind').getByRole('button',{name:'接应乡亲'}).click()
 await next('rice','timber','arrest')
 await battle('formation','start').waitFor()
 const [rallied]=await read()
 assert.equal(rallied.land.cursor,cursor)
 assert.equal(rallied.land.rallied,true)
 assert.ok(!rallied.land.defended)
 assert.ok(rallied.seen.includes('alarm')&&rallied.seen.includes('allies'))
 assert.ok(!rallied.seen.includes('panic')&&!rallied.seen.includes('routed'))
 assert.equal(await page.locator('#land-scene').count(),0)
 await page.reload()
 await battle('formation','start').waitFor()
 assert.equal(await page.locator('#land-scene').count(),0)
 await battle('formation','start').click()
 await battle('fighting','skip').click()
 const payout=await page.locator('#battle[data-phase="won"] .bt-earn').innerText()
 const [beforeConfirm]=await read()
 console.log('Stage 0',payout)
 await battle('won','confirm').click()
 await scene('counter').waitFor()
 const [victory,paid]=await read()
 assert.equal(victory.land.cursor,cursor)
 assert.equal(victory.land.defended,true)
 assert.ok(!victory.seen.includes('panic')&&!victory.seen.includes('routed'))
 assert.deepEqual(paid.wins,[...roster.wins,0])
 assert.equal(paid.experience,roster.experience+116)

 // Leave midway through the retreat, then verify it restarts at its first line.
 await next('counter')
 await scene('breach').waitFor()
 await page.reload()
 await scene('counter').waitFor()
 assert.equal(await page.locator('#battle').count(),0)
 const [resumed,restored]=await read()
 assert.equal(resumed.land.cursor,cursor)
 assert.equal(resumed.land.defended,true)
 assert.deepEqual(restored,paid)
 await next('counter','breach','flee','rout')
 const warrant='#land-scene[data-scene="escort"][data-step="warrant"]'
 await page.waitForSelector(warrant)
 assert.equal(await page.locator('#land-scene[data-scene="heir"]').count(),0)
 const [escort,finalRoster]=await read()
 assert.equal(escort.dialogue,'')
 assert.equal(escort.land.cursor,cursor+1)
 assert.equal(escort.land.rallied,undefined)
 assert.equal(escort.land.defended,undefined)
 for(const id of ['alarm','allies','panic','routed'])
  assert.equal(escort.seen.filter(key=>key===id).length,1,id)
 assert.deepEqual(finalRoster,paid)

 // A pre-bubble save may have stopped on the old post-victory speech.
 // It already advanced to escort, so the next input must be the warrant.
 const resume=async saved=>{
  // Apply the fixture on the next navigation, after pagehide saves the last frame.
  await page.evaluate(s=>{sessionStorage.resumeStory=JSON.stringify(s)},saved)
  await page.reload()
 }
 await resume({...escort,dialogue:'routed',line:3,seen:escort.seen.filter(id=>id!=='routed')})
 await page.waitForSelector(warrant)
 const [legacy,afterLegacy]=await read()
 assert.equal(legacy.dialogue,'')
 assert.equal(legacy.land.cursor,cursor+1)
 assert.equal(legacy.seen.filter(id=>id==='routed').length,1)
 assert.deepEqual(afterLegacy,paid)
 // Battle rewards persist as soon as the report opens. Restoring that
 // exact story checkpoint must never start a second fight or pay again.
 await resume(beforeConfirm)
 await scene('counter').waitFor()
 const [fromReport,afterReport]=await read()
 assert.equal(fromReport.land.defended,true)
 assert.deepEqual(afterReport,paid)
 assert.deepEqual(errors,[])
 // Stage zero has no preceding hero index. Check both the receipt and the inventory.
 assert.doesNotMatch(payout,/undefined|NaN/)
 assert.match(payout,/SR\s*通用\s*\+6\s+弥七专属\s*\+6/)
 assert.deepEqual(paid.pieces,roster.pieces.map((n,i)=>i===5?n+6:n))
 assert.deepEqual(paid.wild,{...roster.wild,SR:roster.wild.SR+6})
 assert.equal(paid.books,roster.books+300)
 console.log('Defense passed: rally, stage 0, retreat after reload, one reward and escort')
}catch(error){
 console.error(errors,await page.evaluate(()=>['main','#land-scene','#battle'].map(id=>document.querySelector(id)?.dataset)))
 throw error
}finally{await browser.close()}
