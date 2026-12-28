// Boundary fixtures for the HUD only. No game clock overrides or real save writes.
// The last case uses the recorded, unchanged wolf poster save.
import assert from 'node:assert/strict'
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {autoSlot} from '../src/saves.ts'
import {demonstration} from '../src/game.ts'
import {beats,mainQuestCount,openStory} from '../src/land.ts'
import {buildings} from '../src/campaign.ts'
import {timedNotice,defenseClock,startDefenseClock,startWantedClock,wantedRemaining} from '../src/field-status.ts'
import {journey} from './journey.mjs'
import {pxScreen,tapPx} from './touch-px.mjs'

const dir=process.env.CHECK_HUD||'.local/qa-notice-boundary',key=autoSlot(false)
mkdirSync(dir,{recursive:true})
const base=demonstration()
openStory(base)
base.trial={phase:'settled',done:true,evidence:3,ruling:'escort',lost:false,wrong:false}
startDefenseClock(base.trial,1)
const until=base.trial.defenseUntil
assert.equal(timedNotice(base,until-1),'defense')
assert.equal(defenseClock(base,until-1),'00:00:01')
assert.equal(defenseClock(base,until),'00:00:00')
assert.equal(timedNotice(base,until),undefined)
startDefenseClock(base.trial,until+1000)
assert.equal(base.trial.defenseUntil,until)
base.land.defensePaid=true
assert.equal(timedNotice(base,until-1),undefined)
startWantedClock(base,2)
assert.equal(timedNotice(base,until),'pursuit')
assert.equal(wantedRemaining(base,until+1),0)
assert.equal(timedNotice(base,until+1),undefined)
startWantedClock(base,until+1200)
assert.equal(base.land.wantedUntil,until+1)

async function check(tag,source,width,height,verify){
 const j=await journey(source,dir+'/'+tag)
 try{
  await j.page.setViewportSize({width,height})
  await j.open()
  const snap=async name=>{
   await j.wait(640)
   await j.shot(name)
   const visible=await j.page.evaluate(()=>PXUI._ed.hits().filter(({sid,rect:r})=>sid?.startsWith('home_')&&PXUI.hitTest(r.x+r.w/2,r.y+r.h/2)===sid).map(x=>x.sid))
   j.log('hits',name,visible)
   return visible
  }
  await verify(j,snap)
  assert.deepEqual(j.errors,[])
  j.log('PASS',tag)
 }catch(e){await j.shot('error').catch(()=>{});throw e}
 finally{await j.browser.close()}
}
function fixture(tag,s){
 const file=dir+'/'+tag+'.json'
 writeFileSync(file,JSON.stringify({[key]:JSON.stringify({...s,saved:Date.now()})}))
 return file
}
const city=demonstration()
city.step=mainQuestCount
city.campaign.cleared=10
for(const [i,b] of buildings.entries())if(['institute','radar'].includes(b.style)){
 city.campaign.levels[i]=2
 if(!city.campaign.fixed.includes(i))city.campaign.fixed.push(i)
}
await check('001',fixture('001',city),320,568,async({page},snap)=>{
 await pxScreen(page,'home_city')
 const h=await snap('ordinary')
 for(const id of ['home_wanted','home_office','home_construction','home_research'])assert(h.includes(id),id)
 assert(!h.includes('home_pursuit')&&!h.includes('home_defense'))
 await tapPx(page,'home_wanted');await pxScreen(page,'quest_wanted')
 await page.keyboard.press('Escape');await pxScreen(page,'home_city')
})
// Model a nearly expired event on a later checkpoint. This is deliberately
// separate from the unmodified runs and does not count as clearing area 3.
const later=structuredClone(base),l=later.land
l.cursor=beats.findIndex(b=>b.id===120)
l.done=beats.slice(0,l.cursor).filter(b=>b.id&&!b.part).map(b=>b.id)
later.step=38+l.done.length
later.levels.castle=5
later.campaign=structuredClone(base.campaign)
later.campaign.cleared=2;later.campaign.opened=3
later.campaign.won=Array.from({length:13},(_,i)=>i)
l.wantedUntil=Date.now()+24200
await check('220',fixture('220',later),412,732,async({page,log,save},snap)=>{
 await pxScreen(page,'home_pursuit')
 const both=await snap('both')
 for(const id of ['home_wanted','home_pursuit'])assert(both.includes(id),id)
 assert(!both.includes('home_office'))
 await tapPx(page,'home_wanted');await pxScreen(page,'quest_wanted')
 assert.equal(await page.evaluate(()=>PXUI.node('quest_deadline').visible),false)
 await snap('ordinary-board')
 await page.keyboard.press('Escape');await pxScreen(page,'home_pursuit')
 await tapPx(page,'home_pursuit');await pxScreen(page,'quest_wanted')
 assert.equal(await page.evaluate(()=>PXUI.node('quest_deadline').visible),true)
 await snap('timed-board')
 await page.keyboard.press('Escape');await pxScreen(page,'home_pursuit')
 await page.waitForFunction(()=>PXUI.isShown('home_city')&&!PXUI.isShown('home_pursuit'),null,{timeout:30000})
 log('transition',Date.now(),l.wantedUntil)
 assert(Date.now()>=l.wantedUntil)
 const off=await snap('expired')
 for(const id of ['home_wanted','home_office','home_construction'])assert(off.includes(id),id)
 assert(!off.includes('home_research'),'Area 3 has not unlocked the school in area 10')
 const before=await save('before-reload')
 await page.reload();await pxScreen(page,'home_city')
 assert(!(await snap('reloaded')).includes('home_pursuit'))
 const after=await save('reloaded')
 assert.equal(after.land.wantedUntil,l.wantedUntil)
 assert.equal(before.stock.jade,after.stock.jade)
 assert.deepEqual(after.land.done,l.done)
})
const wolf=process.env.NOTICE_WOLF||'.local/qa-wolf/final/board.json'
assert(JSON.parse(readFileSync(wolf,'utf8'))[key])
await check('wolf',wolf,390,740,async({page,view,mark},snap)=>{
 await page.locator('#markers [data-act="源十郎缉捕"]').waitFor()
 const h=await snap('poster')
 assert(!h.includes('home_pursuit')&&!h.includes('home_wanted')&&!h.includes('home_office'))
 assert.equal((await view()).marks.filter(k=>k==='源十郎缉捕').length,1)
 await mark('源十郎缉捕')
 await pxScreen(page,'warrant_board')
 await snap('board')
})
