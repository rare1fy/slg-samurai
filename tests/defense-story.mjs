import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {tapPx,pxScreen} from './touch-px.mjs'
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
const page=await browser.newPage({viewport:{width:360,height:640},hasTouch:true,reducedMotion:'reduce',offline:true})
page.setDefaultTimeout(30000)
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
const read=()=>page.evaluate(keys=>keys.map(k=>JSON.parse(localStorage.getItem(k))),keys)
const scene=(step,id='heir')=>page.locator('#land-scene[data-scene="'+id+'"][data-step="'+step+'"]')
const next=async(...steps)=>{
 for(const step of steps)await scene(step).locator('button[data-land-action="next"]').click()
}
const warrant=scene('warrant','escort')
const receipts=['alarm','allies','panic','routed']
const firstStep=async expected=>{
 const layer=page.locator('#land-scene')
 await layer.waitFor()
 assert.equal(await layer.getAttribute('data-step'),expected)
}
const resume=async(state,battle=roster)=>{
 // Apply both fixtures after pagehide saves the previous frame.
 await page.evaluate(data=>{sessionStorage.resumeStory=JSON.stringify(data)},[state,battle])
 await page.reload()
}
try{
 await page.addInitScript(({keys,seed,roster})=>{
  // Catch transient battle screens and city dialogue even between assertions.
  new MutationObserver(records=>{
   for(const record of records){
    if(record.type==='childList'){
     for(const node of record.addedNodes)if(node.id==='battle')throw Error('Unexpected defense battle')
    }else{
     const talk=record.target.dataset.talk
     if(['alarm','allies','panic','routed'].includes(talk))throw Error('Replayed city dialogue '+talk)
    }
   }
  }).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['data-talk']})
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
   JSON.parse(sessionStorage.resumeStory).forEach((value,i)=>localStorage.setItem(keys[i],JSON.stringify(value)))
   sessionStorage.removeItem('resumeStory')
  }
 },{keys,seed,roster})
 await page.goto(pathToFileURL(process.env.SAMURAI_HTML||'dist/index.html').href+'?intro=off&pxinspect=1')
 await firstStep('order')
 const [opening,openingRoster]=await read()
 assert.equal(opening.land.cursor,cursor)
 assert.equal(opening.dialogue,'')
 assert.ok(!receipts.some(id=>opening.seen.includes(id)))
 assert.deepEqual(openingRoster,roster)

 // Every shot is timed. Only the normal fast-forward button is needed
 // from the initial order through the retreat.
 await next('order','pursuit','halt','answer','rice','timber','arrest')
 await scene('counter').waitFor()
 const [defense,during]=await read()
 assert.equal(defense.land.cursor,cursor)
 assert.ok(!defense.seen.includes('panic')&&!defense.seen.includes('routed'))
 assert.deepEqual(during,roster)
 assert.equal(await page.locator('#battle').count(),0)
 await next('counter','breach','flee','rout')

 // The wagon and the briefing precede the chapter reward. The escort
 // cannot depart until the player explicitly claims it.
 await scene('brief','escort').locator('[data-land-action="next"]').click()
 const claim=scene('claim','escort')
 await claim.waitFor()
 assert.equal(await page.locator('#land-scene[data-scene="heir"]').count(),0)
 assert.equal(await claim.locator('[data-land-action="next"]:visible').count(),0)
 const [escort,beforeClaim]=await read()
 assert.equal(escort.dialogue,'')
 assert.equal(escort.land.cursor,cursor+1)
 assert.equal(escort.land.rallied,undefined)
 assert.equal(escort.land.defended,undefined)
 assert.ok(!escort.land.defensePaid)
 for(const id of receipts)assert.equal(escort.seen.filter(key=>key===id).length,1,id)
 assert.deepEqual(beforeClaim,roster)
 await pxScreen(page,'mine_board')
 await page.reload()
 await firstStep('claim')
 await tapPx(page,'mine_accept')
 await pxScreen(page,'ceremony_reward')
 const [receipt]=await read()
 assert.equal(receipt.land.defensePanel,'receipt')
 await page.reload()
 await firstStep('receipt')
 await pxScreen(page,'ceremony_reward')
 await tapPx(page,'ceremony_reward_next')
 await warrant.waitFor()
 const [paid,finalRoster]=await read()
 assert.equal(paid.land.cursor,cursor+1)
 assert.equal(paid.land.defensePaid,true)
 for(const [resource,amount] of Object.entries({wood:2000,food:2000,iron:2000,jade:75}))
  assert.equal(paid.stock[resource]-escort.stock[resource],amount,resource)
 assert.deepEqual(finalRoster,roster)

 // A reload at the warrant must skip both the briefing and the reward.
 await page.reload()
 await firstStep('warrant')
 const [continued,afterReload]=await read()
 assert.equal(continued.land.defensePaid,true)
 assert.equal(continued.stock.jade,paid.stock.jade)
 assert.deepEqual(afterReload,roster)

 // A pre-bubble save may have stopped on the old post-victory speech.
 // It already advanced to escort, so the next input must be the warrant.
 await resume({...paid,dialogue:'routed',line:3,seen:paid.seen.filter(id=>id!=='routed')})
 await firstStep('warrant')
 const [legacy,afterLegacy]=await read()
 assert.equal(legacy.dialogue,'')
 assert.equal(legacy.land.cursor,cursor+1)
 assert.equal(legacy.seen.filter(id=>id==='routed').length,1)
 assert.deepEqual(afterLegacy,roster)

 // Older saves can have an explicit victory checkpoint, or just the
 // stage-zero win written moments before the player closed the old report.
 const rallied={...opening,land:{...opening.land,rallied:true}}
 await resume({...rallied,land:{...rallied.land,defended:true}})
 await firstStep('counter')
 await next('counter')
 await scene('breach').waitFor()
 await page.reload()
 await firstStep('counter')
 const [resumed,restored]=await read()
 assert.equal(resumed.land.cursor,cursor)
 assert.equal(resumed.land.defended,true)
 assert.ok(resumed.seen.includes('alarm')&&resumed.seen.includes('allies'))
 assert.ok(!resumed.seen.includes('panic')&&!resumed.seen.includes('routed'))
 assert.deepEqual(restored,roster)
 const oldRoster={...roster,wins:[...roster.wins,0]}
 await resume(rallied,oldRoster)
 await firstStep('counter')
 const [fromReport,afterReport]=await read()
 assert.equal(fromReport.land.defended,true)
 assert.deepEqual(afterReport,oldRoster)
 assert.deepEqual(errors,[])
 console.log('Continuous defense, one chapter reward, escort and legacy checkpoints passed')
}catch(error){
 console.error(errors,await page.evaluate(()=>['main','#land-scene','#battle'].map(id=>document.querySelector(id)?.dataset)))
 throw error
}finally{await browser.close()}
