import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {demonstration} from '../src/game.ts'
import {openStory,beats} from '../src/land.ts'
import {posts} from '../src/design.ts'
const root='.local/station-review'
mkdirSync(root,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--mute-audio','--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:405,height:720},hasTouch:true,deviceScaleFactor:4/3})
const errors=[]
page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
const shot=async name=>{await page.waitForTimeout(380);await page.screenshot({path:root+'/'+name+'.jpg',quality:91})}
const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('akamatsu-story-v2')))
const s=demonstration()
openStory(s)
s.trial={phase:'settled',done:true,evidence:3,ruling:'escort',lost:false,wrong:false}
s.land.cursor=beats.findIndex(b=>b.id===74)
s.land.done=beats.slice(0,s.land.cursor).filter(b=>b.id&&!b.part).map(b=>b.id)
s.step=38+s.land.done.length
s.levels.mill=s.levels.farm=s.campaign.levels[0]=s.campaign.levels[4]=2
s.assigned.mill=s.assigned.farm=true
s.campaign.workers=[0,4,5,3]
s.scene='prison';s.pos=[...posts.claim.gate];s.artisans=0;s.seen.push('shifts')
s.land.deskCoin=475
s.guards=8;s.cells=9
const task=id=>page.waitForSelector('main[data-quest="'+id+'"]')
const panel=id=>page.waitForFunction(id=>window.samuraiInspect?.page===id,id)
const info=()=>page.evaluate(()=>{
  const root=document.querySelector('#pxui'),sheet=document.querySelector('#sheet')
  const hits=PXUI._ed.hits().filter(({sid,rect:r})=>PXUI.hitTest(r.x+r.w/2,r.y+r.h/2)===sid)
  return [samuraiInspect.page,samuraiInspect.active,samuraiInspect.screens.join(' '),sheet.hidden,root.width,root.height,PXUI.missingGlyphs,hits.map(k=>k.sid+':'+(PXUI.node(k.sid)._get('act')||'')).join(',')]
 })
 const hit=async name=>{
  const [x,y]=await page.evaluate(name=>{
   const c=document.querySelector('#pxui'),b=c.getBoundingClientRect()
   const target=PXUI._ed.hits().find(({sid,rect:r})=>(sid===name||PXUI.node(sid)._get('act')===name)&&PXUI.hitTest(r.x+r.w/2,r.y+r.h/2)===sid)
   if(!target)throw Error('没有命中 '+name)
   const {rect:r}=target
   return [b.x+2*(r.x+r.w/2)*b.width/c.width,b.y+2*(r.y+r.h/2)*b.height/c.height]
  },name)
  await page.touchscreen.tap(x,y)
 }

try{
 await page.addInitScript(s=>localStorage.setItem('akamatsu-story-v2',JSON.stringify({...s,saved:Date.now()})),s)
 await page.goto(pathToFileURL('dist/index.html').href+'?intro=off&pxinspect=1')
 for(let i=0;i<5;i++){
  await panel(i?'库管-'+(i-1):'招工')
  await shot('cards'+i)
  assert.equal((await state()).artisans,0)
  await hit('ceremony_hire_claim')
 }
 await task(75)
 await shot('return')
 let save=await state()
 assert.equal(save.artisans,4)
 assert.equal(save.scene,'prison')
 await hit('city')
 let id=75
 for(const key of ['mill','farm','0','4']){
  await task(id)
  const icon=page.locator('#markers [data-act="staff-'+key+'"]').first()
  await icon.waitFor({timeout:10000})
  await page.waitForTimeout(940)
  await icon.tap({timeout:5500})
  await panel('staff-'+key)
  await shot('before'+key)
  await hit('办妥-'+(s.land.cursor+id-74))
  await task(++id);await shot('after'+key)
  assert.equal((await info())[0],'staff-'+key)
  const now=await state()
  assert.equal(now.artisans,79-id)
  assert(now.land.seconds.includes(key))
  await hit('关')
 }
 await task(79)
 assert.deepEqual((await state()).land.seconds,['mill','farm','0','4'])
 assert.deepEqual(errors,[])
 console.log('Four one-time cards, manual town return, second shift and camera checkpoints OK')
}catch(e){
 await shot('error')
 console.log(await info())
 throw e
}finally{await browser.close()}
