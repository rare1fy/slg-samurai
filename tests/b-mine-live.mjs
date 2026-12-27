// Replay a real, earned quest 57 save in a fresh touch browser. No quest or clock overrides.
import {journey} from './journey.mjs'
import {tapPx,pxScreen} from './touch-px.mjs'
import assert from 'node:assert/strict'
const src=process.env.NOTICE_GATE||'.local/qa-gate/final/done-56.json'
const out=process.env.MINE_CAPTURE||'.local/b-parts/mine-current'
const {browser,open,view,page,save,log,errors,waitFor,wait}=await journey(src,out)
const shot=async name=>{
 await wait(760)
 await page.screenshot({path:out+'/'+name+'.png'})
 const v=await view()
 log(name,v.quest,v.panels)
 return v
}
const time=()=>page.evaluate(()=>PXUI.node('home_defense_time').vars.v)
try{
 await page.setViewportSize({width:390,height:844})
 await open()
 await pxScreen(page,'home_defense')
 const original=await shot('01-entrance')
 assert.equal(+original.quest,57)
 assert.ok(!original.panels.includes('home_city'))
 const held=await save('entered')
 const start=await time()
 assert.match(start,/^\d\d:\d\d:\d\d$/)
 await tapPx(page,'home_defense')
 await pxScreen(page,'mine_board')
 await shot('02-chapter')
 const display=await page.evaluate(()=>Object.fromEntries(['title','accept','expiry',...[0,1,2,3].flatMap(i=>['goal_'+i,'amount_'+i,'mark_'+i])].map(k=>[k,PXUI.node('mine_'+k).vars.v])))
 log('chapter',display)
 assert.equal(display.title,'围剿赤鬼众')
 assert.equal(display.accept,'知道了')
 assert.deepEqual([0,1,2,3].map(i=>display['amount_'+i]),['75','2,000','2,000','2,000'])
 await tapPx(page,'mine_accept')
 await pxScreen(page,'mine_board',false)
 await waitFor(v=>v.phase==='play')
 const returned=await shot('03-return')
 assert.ok(returned.panels.includes('home_defense')&&!returned.panels.includes('home_city'))
 await page.reload()
 await pxScreen(page,'home_defense')
 await shot('04-reload')
 const end=await time(),after=await save('reloaded')
 log('timer',start,end)
 assert.ok(end<start||end==='00:00:00')
 assert.equal(after.trial.defenseUntil,held.trial.defenseUntil)
 assert.deepEqual(after.land.done,held.land.done)
 assert.equal(after.land.cursor,held.land.cursor)
 assert.equal(after.stock.jade,held.stock.jade)
 assert.deepEqual(errors,[])
 log('PASS quest 57')
} catch(e){log(e.stack);await shot('failure').catch(()=>{});throw e}
finally{await browser.close()}
