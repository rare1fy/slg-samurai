// Start from an unedited autosave, wait out the last line and walk to the
// assignment pad. Repeat the quest press just as that control disappears.
import assert from 'node:assert/strict'
import {journey} from './journey.mjs'
import {touchPoint} from './touch-px.mjs'
const {browser,page,open,wait,shot,log,view,errors}=await journey('tests/fixtures/edo-cast/2.json',process.env.QA_ENTRY||'.local/dialog-entry')
try{
 await page.setViewportSize({width:360,height:740})
 await page.addInitScript(()=>{
  const inputs=window.entryEvents=[]
  addEventListener('DOMContentLoaded',()=>{
   const panel=document.getElementById('story')
   new MutationObserver(()=>{
    if(panel.dataset.cue==='3_0'&&inputs.length===0)inputs.push(performance.now())
   }).observe(panel,{attributes:true,attributeFilter:['data-cue']})
   document.addEventListener('pointerdown',e=>{
    if(inputs.length)inputs.push({ms:performance.now()-inputs[0],event:e.timeStamp-inputs[0],letters:document.getElementById('say').textContent.length})
   },true)
  })
 })
 await open()
 await page.waitForSelector('main[data-step="2"][data-phase="play"]')
 log('ready',await view())
 const {x,y}=await touchPoint(page,'home_quest_action')
 await page.keyboard.down('d')
 try{
  await page.waitForFunction(()=>parseFloat(document.querySelector('main').dataset.position)>2)
 }finally{await page.keyboard.up('d')}
 await page.waitForFunction(()=>document.getElementById('story').dataset.cue==='3_0')
 await page.touchscreen.tap(x,y)
 const [start,hit]=await page.evaluate(()=>entryEvents)
 log('late quest tap',x,y,start,hit)
 await shot('entry')
 await wait(1200)
 await shot('spoken')
 await wait(6510)
 const current=(await view()).cue
 log('following line',current)
 await shot('following')
 assert.ok(hit.ms>=0&&hit.event<200,'missed entrance window')
 assert.equal(current,'3_1','A late quest tap switched the next scene to manual reading')
 await page.waitForFunction(()=>document.getElementById('story').dataset.cue==='3_2')
 assert.deepEqual(errors,[])
}finally{await browser.close()}
