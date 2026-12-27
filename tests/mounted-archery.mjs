// Full run on the ordinary review entrance. Wait for the visible readiness
// indication, then send a touch to the centre of the action on each pass.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync,appendFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {tapPx,pxScreen} from './touch-px.mjs'
const dir=process.env.ARCHERY_CAPTURE||'.local/qa-archery'
const entry=pathToFileURL(process.env.SAMURAI_ROAD_HTML||'dist/城外试玩.html').href
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--mute-audio','--enable-unsafe-swiftshader']})
const page=await browser.newPage({hasTouch:true,viewport:{width:390,height:740},recordVideo:{dir,size:{width:390,height:740}}})
const errors=[]
writeFileSync(dir+'/events.log',entry+'\n')
const note=(...m)=>appendFileSync(dir+'/events.log',[new Date().toISOString(),...m].join(' ')+'\n')
const value=k=>page.evaluate(id=>PXUI.node(id).vars.v,k)
const tap=async k=>{note('tap',k);await tapPx(page,k)}
const shot=async k=>{await page.screenshot({path:dir+'/'+k+'.jpg',quality:93});note('shot',k)}
const screen=id=>pxScreen(page,'fair_'+id)
page.on('pageerror',e=>{errors.push(e.message);note('error',e.stack)})
page.setDefaultTimeout(15000)
try{
 await page.goto(entry+'?intro=off&pxinspect=1#fair')
 await screen('main')
 await page.waitForTimeout(700)
 await shot('menu')
 await tap('fair_row0');await screen('preview');await shot('preview')
 await tap('fair_preview_rules');await screen('info');await shot('rules')
 assert.equal(await value('fair_info_title'),'流镝马 · 赛规')
 await tap('fair_info_back');await screen('preview')
 const count=await value('fair_preview_count')
 await tap('fair_play');await screen('chase')
 const begin=Date.now()
 for(let i=1;i<=10;i++){
  await page.waitForFunction(()=>document.querySelector('#land-scene')?.dataset.ready==='true',null,{timeout:5200})
  await page.waitForTimeout(158)
  await tap('chase_throw')
  if(i<=2){await page.waitForTimeout(116);await shot('flight-'+i)}
  if(i<10){
   await page.waitForFunction(n=>PXUI.node('chase_count').vars.v==='命中 '+n,i,{timeout:1900})
   note(i,await value('chase_timer'),await value('chase_count'))
   if(i<=2||i===9)await shot('hit-'+i)
  }
 }
 await page.waitForSelector('#land-scene[data-step=caught]')
 assert.equal(await value('chase_count'),'命中 10')
 assert.ok(await page.evaluate(()=>!PXUI.node('chase_controls').visible&&!PXUI.node('chase_pause').visible))
 await page.waitForTimeout(650)
 await shot('halt')
 await screen('result')
 const elapsed=Date.now()-begin
 await shot('reward')
 assert.ok(elapsed>17400&&elapsed<30000)
 assert.equal(await value('fair_result_message'),'命中 10 靶')
 assert.equal(await value('fair_score_total'),200)
 await tap('fair_ok');await screen('main')
 await tap('fair_row0');await screen('preview')
 const after=await value('fair_preview_count')
 assert.equal(parseInt(count.match(/\d+/)[0])-1,parseInt(after.match(/\d+/)[0]))
 await tap('fair_preview_rules');await screen('info');await tap('fair_info_action')
 await shot('record')
 assert.match(await value('fair_line0'),/200 分/)
 assert.deepEqual(errors,[])
 const result=['PASS 10 targets',elapsed,count,after,await value('fair_line0')]
 note(...result);console.log(...result)
}catch(e){
 note(e.stack);await shot('failed').catch(()=>{});throw e
}finally{
 await page.close()
 await page.video().saveAs(dir+'/archery.webm')
 await browser.close()
}
