// Continue the actual tavern autosave. Wait for every build, greeting and scene change.
import assert from 'node:assert/strict'
import {tapPx,pxScreen} from './touch-px.mjs'
import {journey} from './journey.mjs'
const source=process.env.WORKSHOP_SAVE||'.local/qa-inn/workshop.json',folder=process.env.WORKSHOP_CAPTURE||'.local/qa-workshop'
const {open,browser,page,errors,log,view,wait,shot,save,waitFor,ready,mark,drag}=await journey(source,folder)
const snap=async(name,ms=700)=>{await wait(ms);await shot(name)}
const tap=async key=>{log('tap',key);await tapPx(page,key)}
const sites=[15,18,1]
try{
 await open()
 for(const [i,id] of sites.entries()){
  const q=i+86
  if(+(await view()).quest!==q)continue
  await ready(q,'city')
  await snap('site-'+id,1420)
  await mark('修建-'+id)
  await snap('frame-'+id,800)
  const t=Date.now()
  await waitFor(v=>+v.quest>q)
  log('handover',q,Date.now()-t+800)
  const town=await save('done-'+id)
  assert.ok(town.campaign.levels[id]>0)
 }
 if(+(await view()).quest===89){
  await waitFor(v=>v.scene==='prison'||v.marks.includes('令')&&v.phase==='play',35000)
  if((await view()).scene==='city'){await snap('entrance');await mark('令')}
  await ready(89,'prison')
  await snap('desk',1550)
  const entry=await save('desk')
  const [x,z]=entry.pos
  if(Math.abs(z-16.81)>1)await drag(1,16.81)
  if(x>-3)await drag(0,-3.04)
  await snap('edge',1080)
  if(!(await view()).page)await drag(0,-4.11)
  await pxScreen(page,'ceremony_hire')
  for(let i=0;i<4;i++){
   await waitFor(v=>v.page===(i?'库管-'+(i-1):'招工'))
   await snap('card-'+i,1040)
   const s=await save('card-'+i)
   assert.equal(s.artisans,entry.artisans)
   await tap('ceremony_hire_claim')
  }
  await ready(90,'prison')
  await snap('return')
  const hired=await save('return')
  assert.equal(hired.artisans,entry.artisans+3)
 }
 if((await view()).scene==='prison')await tap('city')
 for(const [i,id] of sites.entries()){
  const q=90+i
  if(+(await view()).quest!==q)continue
  await ready(q,'city')
  await snap('hat-'+id,1650)
  await mark('staff-'+id)
  await pxScreen(page,'building_service')
  await snap('empty-'+id)
  const before=await save('empty-'+id)
  await tap('building_service_go')
  await waitFor(v=>+v.quest===q+1)
  await snap('assigned-'+id,1480)
  const after=await save('assigned-'+id)
  assert.equal(after.artisans,before.artisans-1)
  assert.equal(after.campaign.workers.filter(x=>x===id).length,1)
  assert.equal(after.land.heldDispatch,id)
  await page.touchscreen.tap(24,54)
  await wait(550)
  assert.equal((await view()).page,'staff-'+id)
  if(i!==1){
   await page.reload()
   await pxScreen(page,'building_service')
   await snap('restore-'+id,1350)
   assert.equal((await view()).page,'staff-'+id)
   assert.equal((await save('restore-'+id)).artisans,after.artisans)
  }
  await tap('building_dispatch_close')
  await pxScreen(page,'building_service',false)
  await snap('close-'+id,450)
 }
 await ready(93,'city')
 await snap('expand',1740)
 const end=await save('expand')
 assert.equal(end.land.heldDispatch,undefined)
 assert.equal(end.cells,9)
 assert.ok((await view()).marks.includes('令'))
 assert.deepEqual(errors,[])
 log('PASS workshops, three artisans, three held assignments, expansion bubble')
}catch(e){
 log(e.stack)
 await shot('error').catch(()=>{})
 await save('last').catch(()=>{})
 throw e
}finally{await browser.close()}
