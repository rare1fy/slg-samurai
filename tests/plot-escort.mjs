// Verify live pads and gate order on an isolated copy of the story slot.
import {chromium} from 'playwright-core'
import {demonstration} from '../src/game.ts'
import {openStory,beats} from '../src/land.ts'
import {mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const dir='.local/plot-escort'
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--mute-audio']})
const page=await browser.newPage({viewport:{width:360,height:640}})
const errors=[]
page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
let seq=0
const shot=async name=>page.screenshot({path:dir+'/'+(++seq)+'-'+name+'.jpg',quality:90})
page.setDefaultTimeout(45000)
async function seed(id){
 const s=demonstration()
 openStory(s)
 s.stock.wood=s.stock.coin=s.stock.food=9000
 s.stock.iron=1000;s.cells=6;s.guards=6
 s.trial={phase:'settled',done:true,evidence:3,ruling:'escort',lost:false,wrong:false}
 s.land.cursor=beats.findIndex(b=>b.id===id)
 s.land.done=beats.slice(0,s.land.cursor).filter(b=>b.id&&!b.part).map(b=>b.id)
 s.step=38+s.land.done.length
 s.land.members=[170]
 if(id===64){s.land.prisonStop='outer';s.land.hall='blackwall';s.scene='room';s.escorting=true;s.wingPos=[-.78,15.06]}
 await page.addInitScript(data=>{localStorage.setItem('akamatsu-story-v2',data)},JSON.stringify(s))
 await page.goto(pathToFileURL(process.env.SAMURAI_HTML||'dist/index.html').href+'?intro=off')
 await page.waitForSelector('main[data-quest="'+id+'"]')
 return s.land.cursor
}
async function go(index){
 const b=beats[index]
 console.log('pad',index,b.title)
 await page.waitForFunction(({index,b})=>{
  const d=document.querySelector('main').dataset
  const set=k=>{
   if(window.k===k)return
   if(window.k)window.dispatchEvent(new KeyboardEvent('keyup',{key:window.k}))
   window.k=k
   if(k)window.dispatchEvent(new KeyboardEvent('keydown',{key:k}))
  }
  if(Number(d.cursor)!==index){set();return true}
  if(b.transfer==='warden'){set();return false}
  const [x,z]=d.position.split(',').map(Number),[u,v]=({outer:[0,11.7],warden:[-1.4,-2.3],special:[0,-9.5]})[d.stop]??b.at
  if(b.transfer==='cell'&&!d.stop&&z>-11.9){set('w');return false}
  const dx=u-x,dz=v-z
  if(Math.abs(dx)>.29)set(dx>0?'d':'a')
  else if(Math.abs(dz)>.29)set(dz>0?'s':'w')
  else set()
  return false
 },{b,index})
}
try{
 await page.addInitScript(()=>{
  const raf=window.requestAnimationFrame
  let time=0,prev=-1
  window.requestAnimationFrame=f=>raf(t=>{if(t!==prev){prev=t;time+=81}f(time)})
 })
 for(const id of [44,64]){
  const start=await seed(id)
  await shot('begin'+id)
  const count=id===44?7:4
  for(let i=0;i<count;i++){
   if(id===64&&(i===2||i===3)){
    const walk=go(start+i)
    const people=i===2?[141,150]:[140,141]
    for(const role of people){
     const art=page.locator('.film-speech[data-actor="'+role+'"]:visible')
     await art.waitFor()
     await page.locator('.actor-talking[data-speaker="'+role+'"]:visible').waitFor()
     await page.waitForTimeout(84)
     await page.screenshot({path:dir+'/speaker-'+i+'-'+role+'.jpg',quality:92})
    }
    await walk
   }else await go(start+i)
   await shot(String(start+i))
  }
  if(id===44){const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('akamatsu-story-v2')));assert.equal(state.stock.iron,500)}
  if(id===64){
   await page.waitForSelector('button[data-act="奉书-收"]')
   const l=await page.evaluate(()=>JSON.parse(localStorage.getItem('akamatsu-story-v2')).land)
   assert.equal(l.commendationClaim,'heir');assert(l.prisoners.includes(133))
   await page.waitForTimeout(320);await shot('award')
   await page.locator('button[data-act="奉书-收"]').click()
   for(const step of ['dispatch','ride','office']){
    await page.locator('#land-scene[data-step="'+step+'"] [data-land-action="next"]').click()
   }
   await page.locator('.film-speech[data-actor="139"]:visible').waitFor()
   await shot('returned')
   await page.locator('.film-speech[data-actor="141"]:visible').waitFor()
   await page.locator('button[data-act="奉书-用"]').waitFor()
   const current=async()=>page.evaluate(()=>JSON.parse(localStorage.getItem('akamatsu-story-v2')).land)
   assert.equal((await current()).commendationUse,'heir')
   await page.waitForTimeout(320);await shot('use')
   await page.locator('button[data-act="奉书-用"]').click()
   await page.waitForFunction(()=>JSON.parse(localStorage.getItem('akamatsu-story-v2')).land.commendationsUsed?.includes('heir'))
   console.log('Verified receipt, return to injured guards, and use in the office')
  }
 }
 assert.deepEqual(errors,[])
} catch(e){
 console.log(await page.evaluate(()=>[document.querySelector('main')?.dataset,document.querySelector('#sheet:not([hidden])')?.innerText]))
 await shot('error');throw e
} finally{await browser.close()}
