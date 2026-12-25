import {chromium} from 'playwright-core'
import {reachInspection} from './move.mjs'
import {washMud,inspectObject} from './inspection-input.mjs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {farewell,gateTalk} from '../src/prologue-lines.ts'
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']})
try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true})
 page.setDefaultTimeout(90000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,120))})
 const url=pathToFileURL(process.cwd()+'/dist/index.html').href
 const snap=async name=>{if(process.argv.includes('--capture')){
   mkdirSync('art/play',{recursive:true})
   await page.screenshot({path:'art/play/'+name+'.png'})
 }}
 if(process.argv.includes('--capture'))await page.addInitScript(()=>{
  if(location.search||localStorage.getItem('akamatsu-story-v2'))return
  const request=window.requestAnimationFrame,queue=[]
  window.requestAnimationFrame=cb=>queue.push(cb)
  window.releaseEntry=()=>{window.requestAnimationFrame=request;queue.forEach(cb=>window.requestAnimationFrame(cb))}
 })
 await page.goto(url,{waitUntil:'domcontentloaded'})
 await snap('loading')
 await page.evaluate(()=>window.releaseEntry?.())
 const skip=page.locator('#prologue [data-action=skip]')
 await skip.waitFor()
 assert.equal(await page.evaluate(()=>localStorage.getItem('akamatsu-story-v2')),null)
 if(process.argv.includes('--full')){
   for(const action of ['horse','capture']){
    await page.waitForSelector('#prologue[data-wait='+action+']',{timeout:160000})
    await page.waitForTimeout(320)
    await snap('prologue-'+action)
    await page.locator('#prologue [data-action='+action+']').tap()
   }
   await page.waitForSelector('#prologue[data-stage=escort]',{timeout:160000})
   for(const {id} of farewell)await page.locator('#prologue[data-line="'+id+'"] .pg-talk').tap()
   await page.waitForSelector('#prologue[data-stage=panorama]')
   await page.waitForFunction(()=>+document.querySelector('#prologue').dataset.time>=1)
   await snap('prologue-panorama')
   await page.waitForSelector('#prologue[data-stage=arrival]',{timeout:160000})
   for(const {id} of gateTalk)await page.locator('#prologue[data-line="'+id+'"] .pg-talk').tap()
 }else await skip.tap()
 const opening='main[data-talk="0"][data-scene=prison]'
 await page.waitForSelector(opening)
 await page.reload()
 await page.waitForSelector(opening)
 assert.equal(await page.locator('#prologue').count(),0)
 await page.locator('#pass').tap()
 await reachInspection(page)
 const wash=page.locator('#inspection[data-kind=wash]')
 await wash.waitFor()
 await snap('intake-wash')
 const box=await wash.locator('canvas').boundingBox()
 const point=(x,y)=>page.mouse.move(box.x+box.width*x,box.y+box.height*y)
 await point(.04,.2)
 await page.mouse.down()
 await page.waitForTimeout(450)
 assert.equal(await wash.getAttribute('data-progress'),'0%','spraying the wall must not clean the prisoner')
 await point(.42,.37)
 await page.waitForFunction(()=>parseInt(document.querySelector('#inspection')?.dataset.progress)>0)
 const paused=await page.evaluate(()=>{
  window.dispatchEvent(new Event('blur'))
  return document.querySelector('#inspection').dataset.progress
 })
 await point(.57,.7)
 await page.waitForTimeout(350)
 await page.mouse.up()
 await page.keyboard.press('Escape')
 await page.waitForTimeout(450)
 assert.equal(await wash.getAttribute('data-progress'),paused,'lost focus must stop the water and retain progress')
 assert.equal(await page.locator('main').getAttribute('data-step'),'0')
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('akamatsu-story-v2')).step),0)
 await washMud(page)
 await page.waitForSelector('main[data-step="1"][data-talk="0"][data-line="2"]')
 await page.locator('#pass').tap()
 const pos=await page.locator('main').getAttribute('data-position')
 await page.locator('#hud [data-act=头像]').first().tap()
 const readEvidence=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('akamatsu-story-v2')).trial.evidence)
 const before=await readEvidence()
 await page.locator('[data-act=亲手查验]').tap()
 await page.locator('[data-act=查验-aya]').tap()
 await inspectObject(page,'aya')
 await page.locator('[data-act=查验-marks]').tap()
 await page.locator('#inspection button').tap()
 await page.locator('#sheet button[data-act=头像]').tap()
 assert.equal(await readEvidence(),before,'replaying must not commit evidence')
 await page.locator('button[data-act=追捕]').click()
 await skip.waitFor()
 await page.keyboard.press('Escape')
 await page.waitForSelector('#prologue',{state:'detached'})
 await page.waitForFunction(()=>!document.querySelector('main').dataset.opening)
 assert.equal(await page.locator('main').getAttribute('data-step'),'1')
 assert.equal(await page.locator('main').getAttribute('data-position'),pos)
 assert.deepEqual(errors,[])
 console.log('Entry, handover, resume, replay and save protection passed')
}finally{await browser.close()}
