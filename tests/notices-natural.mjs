// Check real chapter and poster boundaries without altering counters or time.
import assert from 'node:assert/strict'
import {journey} from './journey.mjs'
import {pxScreen,tapPx} from './touch-px.mjs'
for(const [tag,source,q,kind] of [
 ['gate',process.env.NOTICE_GATE||'.local/qa-gate/final/done-56.json',57,'defense'],
 ['inn',process.env.NOTICE_INN||'.local/qa-inn-fourth/workshop.json',86,'pursuit'],
 ['riders',process.env.NOTICE_RIDERS||'.local/qa-riders/final/castle.json',117,'pursuit']
]){
 const {open,view,log,wait,page,browser,shot,save,errors,waitFor}=await journey(source,(process.env.NOTICE_CAPTURE||'.local/qa-notice')+'/'+tag)
 try{
  await open()
  const key='home_'+kind
  await pxScreen(page,key)
  await wait(1430)
  await shot('initial')
  const held=await save('initial')
  assert.ok(+(await view()).quest===q)
  const deadline=s=>kind==='defense'?s.trial.defenseUntil:s.land.wantedUntil
  const timer=()=>page.evaluate(k=>PXUI.node(k+'_time').vars.v,key)
  const first=await timer()
  assert.match(first,/^\d\d:\d\d:\d\d$/)
  assert.ok(!(await view()).panels.includes('home_city'))
  if(kind==='defense'){
   await tapPx(page,key)
   await pxScreen(page,'mine_board')
   await wait(900)
   await shot('progress')
   await tapPx(page,'mine_accept')
   await pxScreen(page,'mine_board',false)
   await waitFor(v=>v.phase==='play')
   assert.ok((await view()).panels.includes(key))
  }else{
   await tapPx(page,key)
   await pxScreen(page,'quest_wanted')
   await wait(830)
   await shot('wanted')
   await page.keyboard.press('Escape')
   await pxScreen(page,'quest_wanted',false)
  }
  await page.reload()
  await pxScreen(page,key)
  await wait(1480)
  await shot('reload')
  const after=await save('reload')
  const second=await timer()
  log('timer',first,second,deadline(held),deadline(after))
  assert.ok(second<first||second==='00:00:00')
  assert.equal(deadline(after),deadline(held))
  assert.deepEqual(after.land.done,held.land.done)
  assert.equal(after.land.cursor,held.land.cursor)
  assert.equal(after.stock.jade,held.stock.jade)
  assert.deepEqual(errors,[])
  log('PASS',tag)
 }catch(e){log(e.stack);await shot('failure').catch(()=>{});throw e}
 finally{await browser.close()}
}
