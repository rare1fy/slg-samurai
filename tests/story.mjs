import {tapPx,pxScreen} from './touch-px.mjs'
import {walkPosts,reachInspection} from './move.mjs'
import { chromium } from 'playwright-core'
import {washMud} from './inspection-input.mjs'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import {scenes} from '../src/story.ts'
import { story } from '../src/design.ts'

const browser=await chromium.launch({channel:'chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:360,height:740},hasTouch:true})
 page.setDefaultTimeout(90000)
 // Exercise the offline input, plot and scene loop on CPU-only CI hosts.
 // Keep the normal path for rendering, hit testing and screenshot review.
 if(process.argv.includes('--no-raster'))await page.addInitScript(()=>{
  for(const gl of [WebGLRenderingContext,WebGL2RenderingContext]){
   for(const op of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
    if(gl.prototype[op])gl.prototype[op]=()=>{}
   }
  }
 })
 if(process.argv.includes('--fast'))await page.addInitScript(()=>{
  const raf=window.requestAnimationFrame.bind(window)
  let stamp=performance.now(),elapsed=stamp
  window.requestAnimationFrame=fn=>raf(t=>{
   // Keep menu controls on screen long enough for real pointer events.
   elapsed+=Math.min(.16*1000,Math.max(0,t-stamp)*8)
   stamp=t
   fn(elapsed)
  })
 })
 const errors=[]
 page.on('pageerror',err=>{errors.push(err.message);console.error(err.message)})
 await page.goto(pathToFileURL(process.cwd()+'/dist/index.html').href+'?intro=off&pxinspect=1')
 await page.waitForSelector('main[data-step="0"]')
 const readAll=process.argv.includes('--read')
 const spoken=[]
 const talk=async(key)=>{
  const id=String(key)
  await page.waitForSelector('main[data-talk="'+id+'"]')
  if(!readAll)await page.keyboard.press('Escape')
  else{
   const first=Number(await page.locator('main').getAttribute('data-line'))
   const end=scenes[id].lines.length
   for(let j=first;j<end;j++){
    const cue=id+'_'+j
    await page.waitForSelector('#story.ready[data-cue="'+cue+'"]')
    assert(!spoken.includes(cue),'repeated line '+cue)
    spoken.push(cue)
    if(id==='6')assert.equal(await step(),j<4?'5':'6')
    if(id==='11'||id==='14')assert.equal(+await step(),+id-1)
    if(id==='0'||id==='1')assert.equal(+await step(),+id)
    assert.equal(await page.locator('#say').textContent(),scenes[id].lines[j][1])
    if(['17','21','34','release','first','rebuild','workers'].includes(id)){
     assert.equal(await page.locator('main').getAttribute('data-scene'),['release','first','workers'].includes(id)?'prison':'city')
    }
    await page.keyboard.press('Enter')
   }
  }
  await page.waitForSelector('main[data-talk=""]')
 }
 const step=()=>page.locator('main').getAttribute('data-step')
 const press=async id=>page.locator('button[data-act="'+id+'"]').click()
 const battle=key=>tapPx(page,key)
 for(const [i,q] of story.entries()){
  console.log(i+1,q.title)
  assert.equal(await step(),String(i))
  if(i===0){
   await talk('0')
   await reachInspection(page)
   await washMud(page)
   await page.waitForSelector('main[data-step="1"][data-line="0"][data-talk="1"]')
   continue
  }
  if(i===2){
   await page.waitForSelector('main[data-phase="raid"] [data-act="跳过事件"]')
   await page.keyboard.press('Escape')
  }
  if(i===32){
   await talk('shortage')
   await page.waitForSelector('#sheet .duty-row.present[data-number="33"]')
   await page.locator('#sheet .duty-act').tap()
   await page.waitForSelector('main[data-phase="bridge"] [data-act="接应"]')
   await page.reload()
   await page.locator('#markers [data-act="接应"]').tap()
   await page.keyboard.press('Escape')
   await page.locator('[data-act="发令"]').tap()
  }
  if(scenes[i]&&i!==6&&i!==11&&i!==14)await talk(i)
  if([17,21,34].includes(i)){
   await page.locator('main[data-scene=city] #markers [data-act=prison]').tap()
   await page.waitForSelector('main[data-scene=prison]')
   if(i===17)await talk('release')
  }
  const times=q.action==='upgrade'?1:q.count
  for(let n=0;n<times;n++){
   if(i===32)await talk('farm')
   else if(i===1)await page.locator('#hud [data-act="令"]').tap()
   else await page.keyboard.press('Space')
   if(i===16)await talk('mill')
   if(i===18)await talk('rebuild')
   if(i===15){
     const before=await page.locator('main').getAttribute('data-position')
     await page.keyboard.down('w');await page.waitForTimeout(425);await page.keyboard.up('w')
     assert.equal(await page.locator('main').getAttribute('data-position'),before)
     assert.equal(await step(),'15')
    await page.locator('#markers [data-act=止水]').tap()
   }else if(q.scene==='prison'){
    const dialogue=i===5?'6':i===17?n===0?'first':'workers':i===10||i===13?String(i+1):''
    const receipt=async()=>{
     const accept=page.locator('#sheet button[data-act="领取工人"]')
     await accept.waitFor()
     assert.equal(+await step(),i)
     if(i===17){
      await page.waitForSelector('main[data-talk=""]')
      await page.reload()
      await page.waitForSelector('main[data-step="17"][data-phase="menu"]')
      await accept.waitFor()
      assert.equal(+await step(),17)
     }
     await accept.tap()
    }
    const claim=i===17&&n===1||i===34
    // Stop the input driver before the receipt reload. A pending keyboard
    // task must not span two documents or advance the next exchange.
    if(dialogue==='workers'){
     await walkPosts(page,i,false,dialogue)
     await talk(dialogue)
     await receipt()
    }else{
     await Promise.all([walkPosts(page,i,n+1<times),dialogue?talk(dialogue):undefined,claim?receipt():undefined])
    }
   }else if(q.action==='defend')await page.locator('#markers [data-act="开战"]').tap()
   else if(q.action==='collect')await page.locator('#markers [data-act="collect-'+q.where+'"]').tap()
   else{
    await page.locator('#markers [data-act="l-'+q.where+'"]').first().tap()
    await page.locator('#building-menu button:only-of-type').tap()
   }
   if(q.action==='defend'){
    await page.waitForSelector('#battle[data-phase="formation"]')
    await pxScreen(page,'road_deploy')
    assert.equal(await page.evaluate(()=>!!PXUI.node('road_deploy_start').disabled),i===32)
    await battle('road_deploy_auto')
    if(i===32)await page.waitForFunction(()=>PXUI.node('road_deploy_unit1')._get('act')==='hero-3'&&PXUI.node('road_deploy_unit1_check').visible)
    await battle('road_deploy_start')
    await battle('road_action_skip')
    await page.waitForSelector('#battle[data-phase="won"]')
    await battle('ceremony_win_stats')
    await battle('ceremony_win_next')
    await page.waitForSelector('#battle',{state:'detached'})
   }
   if(q.action==='assign')await press('派遣-'+q.where)
   if(q.action==='build'||q.action==='upgrade'){
    await press('建造-'+q.where)
    await page.locator('#markers [data-act="finish-'+q.where+'"]').tap()
   }
   if(n+1<times)await page.waitForFunction(()=>document.querySelector('#hud').textContent.includes('1/2'))
  }
  await page.waitForFunction(i=>Number(document.querySelector('main').dataset.step)===i+1,i)
 }
 await talk(38)
 await press('world')
 await page.waitForSelector('main[data-scene=world]')
 await page.reload()
 await page.waitForSelector('main[data-scene=world][data-step="38"]')
 const seen=await page.evaluate(()=>JSON.parse(localStorage.getItem('akamatsu-story-v2')).seen)
 const mainBeats=Object.keys(scenes).filter(id=>/^\d+$/.test(id)||['mill','farm','first','workers','shortage','release','rebuild'].includes(id))
 assert.deepEqual([...seen].sort(),mainBeats.sort())
 if(readAll){
  assert.deepEqual(spoken.slice().sort(),mainBeats.flatMap(id=>scenes[id].lines.map((_,i)=>id+'_'+i)).sort())
  assert(spoken.includes('7_4')&&spoken.includes('37_4'))
  assert.deepEqual(spoken.filter(v=>v.startsWith('6_')),Array.from({length:7},(_,i)=>'6_'+i))
  console.log('Verified '+spoken.length+' dialogue cues, including office, lobby, hearings and both locations after the mill battle.')
 }
 const wins=await page.evaluate(()=>JSON.parse(localStorage.getItem('akamatsu-battle-story-v1')).wins)
 assert.deepEqual(wins,[1,2])
 assert.deepEqual(errors,[])
 console.log('Completed a fresh 38-step playthrough and reloaded the world')
}catch(error){
 const page=browser.contexts()[0]?.pages()[0]
 if(page)console.error(await page.evaluate(()=>{
  const s=JSON.parse(localStorage.getItem('akamatsu-story-v2')||'{}')
  return {view:{...document.querySelector('main').dataset},pos:s.pos,deposit:s.deposit,stock:s.stock,seen:s.seen,dialogue:s.dialogue,
   battle:document.querySelector('#battle')?.dataset.phase,modal:document.querySelector('#sheet:not([hidden])')?.innerText}
 }).catch(()=>null))
 throw error
}finally{await browser.close()}
