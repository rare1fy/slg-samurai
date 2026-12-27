// Continue the unmodified clinic autosave. Use ordinary gestures and wait for all performances.
import assert from 'node:assert/strict'
import {tapPx,pxScreen,touchPoint} from './touch-px.mjs'
import {journey} from './journey.mjs'
const source=process.env.REPAIR_SAVE||'.local/clinic-flow/final/town.json',folder=process.env.REPAIR_CAPTURE||'.local/qa-repairs'
const {open,start,browser,page,errors,log,view,wait,shot,save,waitFor,ready,mark,drag}=await journey(source,folder)
async function upgrade(q,site,command,finish){
 await ready(q,'city')
 await wait(1200)
 await shot('map-'+q)
 await mark(site)
 await pxScreen(page,'building_wheel')
 await wait(540)
 await shot('wheel-'+q)
 await tapPx(page,'building_arc_1_item_0')
 await pxScreen(page,'building_upgrade')
 await wait(450)
 await shot('price-'+q)
 await touchPoint(page,command)
 const t=Date.now()
 await tapPx(page,command)
 await pxScreen(page,'building_upgrade',false)
 await wait(520)
 await shot('work-'+q)
 await save('work-'+q)
 await waitFor(v=>v.marks.includes(finish)||+v.quest!==q,30000)
 const v=await view()
 log('completed',q,Date.now()-t,'ms','manual',v.marks.includes(finish))
 assert.ok(!v.marks.includes(finish),'guided upgrade should hand over without a second tap')
 assert.ok(Date.now()-t>=4800,'guided upgrade completed early')
 await waitFor(v=>+v.quest===q+1)
 await shot('done-'+q)
 await save('done-'+q)
}
try{
 assert.ok(start.land.done.includes(66))
 await open()
 const sites=['l-mill','l-farm','b-0','b-4','b-6']
 for(const [i,site] of sites.entries()){
  if(+(await view()).quest!==69+i)continue
  await upgrade(69+i,site,(i<2?'建造-':'修建-')+site.slice(2),'finish-'+(i<2?site.slice(2):site))
 }
 if(+(await view()).quest===74){
  // #443–448. After the elder speaks, wait outside until the entry is tapped.
  // An older save inside the station must keep its position and any open card.
  if(start.scene==='city'){
   for(const name of ['gate-74','gate-reload-74']){
    if(name==='gate-reload-74')await page.reload()
    await waitFor(v=>v.scene==='prison'||v.marks.includes('令')&&v.phase==='play'&&!v.talk,45000)
    await wait(1600)
    const v=await view()
    assert.equal(v.scene,'city','the gate must wait for the player')
    assert.equal(+v.quest,74)
    assert.equal(v.marks.filter(k=>k==='令').length,1)
    assert.ok(!v.marks.includes('prison'),'duplicate office entrance')
    await shot(name)
    const gate=await save(name)
    assert.equal(gate.scene,'city')
    assert.ok(gate.seen.includes('shifts'))
    assert.equal(gate.land.workerCard,undefined)
   }
   await mark('令')
  }
  await ready(74,'prison')
  await wait(920);await shot('lobby');const entry=await save('lobby')
  if(start.scene==='city'){
   assert.equal(entry.scene,'prison')
   assert.deepEqual(entry.pos,[.22,12.78])
   await page.reload()
   await ready(74,'prison')
   await wait(950);await shot('lobby-reload-74')
   assert.deepEqual((await save('lobby-reload-74')).pos,entry.pos)
  }
  if(entry.land.workerCard===undefined&&entry.pos[1]<15){
   await drag(1,11.35);await drag(0,-3.1)
   await wait(245);await shot('fees')
   const cash=await save('fees')
   assert.ok(cash.stock.coin>entry.stock.coin)
   assert.equal(cash.artisans,entry.artisans)
   await drag(0,-.93)
   for(const [i,z] of [6.19,1,-4.23,-10.9,-15].entries()){
    if(i===4)await drag(0,.05)
    await drag(1,z)
    await shot('jail-'+i)
    await wait(1300)
   }
   await drag(0,.94);await wait(640);await shot('workshop')
   await drag(1,-18.6);await wait(720);await shot('benches')
   await drag(1,-10.95)
   await drag(0,6.42);await shot('court')
   await wait(1350)
   await drag(0,.16);await drag(1,16.81)
   await shot('before-counter')
   await drag(0,-4.16)
  }
  await pxScreen(page,'ceremony_hire')
  const worker=entry.land.workerCard
  for(let i=worker===undefined?0:worker+1;i<5;i++){
   await waitFor(v=>v.page===(i?'库管-'+(i-1):'招工'))
   await wait(950);await shot('card-'+i)
   const before=await save('card-'+i)
   assert.equal(before.artisans,entry.artisans)
   await tapPx(page,'ceremony_hire_claim')
  }
  await ready(75,'prison')
  await wait(980);await shot('return')
  const hired=await save('return')
  assert.equal(hired.artisans,entry.artisans+4)
 }
 if((await view()).scene==='prison')await tapPx(page,'city')
 for(const [i,id] of ['mill','farm','0','4'].entries()){
  const q=75+i
  if(+(await view()).quest!==q)continue
  await ready(q,'city')
  await wait(1530);await shot('guide-'+id)
  await mark('staff-'+id)
  await pxScreen(page,'building_service')
  await wait(630);await shot('first-'+id)
  const before=await save('first-'+id)
  await tapPx(page,'building_service_go')
  await waitFor(v=>+v.quest===q+1)
  await wait(1380);await shot('second-'+id)
  const s=await save('second-'+id)
  assert.equal(s.artisans,before.artisans-1)
  assert.equal(s.land.seconds.filter(k=>k===id).length,1)
  assert.equal((await view()).page,'staff-'+id)
  await page.touchscreen.tap(24,54)
  await wait(650)
  assert.equal((await view()).page,'staff-'+id)
  if(i===0||i===2){
   await page.reload()
   await pxScreen(page,'building_service')
   await wait(1350);await shot('restore-'+id)
   assert.equal((await view()).page,'staff-'+id)
   assert.equal((await save('restore-'+id)).artisans,s.artisans)
  }
  await tapPx(page,'building_dispatch_close')
  await pxScreen(page,'building_service',false)
 }
 await ready(79,'city')
 await wait(1200);await shot('festival')
 const final=await save('festival')
 assert.deepEqual(final.land.seconds,['mill','farm','0','4'])
 assert.equal(final.land.heldDispatch,undefined)
 assert.deepEqual(errors,[])
 log('PASS five repairs, collection in motion, second crew and manual dispatch through 79')
}catch(e){
 log(e.stack)
 await shot('error').catch(()=>{})
 await save('last').catch(()=>{})
 throw e
}finally{await browser.close()}
