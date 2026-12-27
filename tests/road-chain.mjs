import {enemyCard} from './touch-px.mjs'
// Untouched saves from the first road victory. No scene calls or clock overrides.
import assert from 'node:assert/strict'
import {tapPx,pxScreen,touchPoint} from './touch-px.mjs'
import {journey} from './journey.mjs'
const source=process.env.CHAIN_SAVE||'.local/qa-expedition/second.json',folder=process.env.CHAIN_CAPTURE||'.local/qa-chain'
const {open,browser,page,cdp,errors,log,view,wait,shot,save,waitFor,ready,mark,data}=await journey(source,folder)
const snap=async(name,t=550)=>{await wait(t);await shot(name)}
const tap=async key=>{log('tap',key);await tapPx(page,key)}
const roster=async()=>JSON.parse((await data())['akamatsu-battle-story-v1'])
const city=async()=>JSON.parse((await data())['akamatsu-story-v2'])
const on=key=>pxScreen(page,key)
const control=key=>page.locator('[data-battle="'+key+'"]:visible').first()
const battleTap=async key=>{
 if(await control(key).count()){log('battle',key);await control(key).tap()}
 else await tap(key)
}
const point=async key=>{
 const loc=control(key)
 if(!await loc.count())return touchPoint(page,key)
 const r=await loc.boundingBox()
 return {x:r.x+r.width/2,y:r.y+r.height/2}
}
const touch=(type,p)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:p?[{x:p.x,y:p.y,id:1}]:[]})
async function hold(t){
 const p=await touchPoint(page,'road_profile_go')
 log('hold',p.x,p.y,t)
 await touch('touchStart',p)
 try{await wait(t)}finally{await touch('touchEnd')}
 await wait(410)
}
async function move(key,to){
 const [a,b]=await Promise.all([point(key),point(to)])
 log('drag',key,to,a,b)
 await touch('touchStart',a)
 try{
  for(let i=1;i<=12;i++){
   const f=i/12
   await touch('touchMove',{x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f})
   await wait(34)
  }
  await shot('lineup-target')
 }finally{await touch('touchEnd')}
 await snap('lineup-moved')
}
async function cache(){
 const before=await city(),army=await roster()
 if(before.campaign.won.includes(2))return
 await snap('cache-available',1050)
 await mark('pt-2')
 await waitFor(v=>v.page==='回报')
 await snap('cache-open',1070)
 const paid=await save('cache')
 assert.equal((await roster()).pub.tickets,(army.pub?.tickets??0)+2)
 assert.equal(paid.stock.jade,before.stock.jade+25)
 assert.equal(paid.land.cursor,before.land.cursor)
 await tap('ceremony_reward_prize_0')
 await on('shared_prize')
 await snap('ticket-detail')
 const detail=await page.evaluate(()=>PXUI.node('prize_title').vars.v)
 assert.ok(detail.includes('招募券')&&detail.includes('2'))
 await page.touchscreen.tap(16,140)
 await pxScreen(page,'shared_prize',false)
 await on('ceremony_reward')
 await tap('ceremony_reward_next')
 await ready(82,'city')
 await snap('cache-closed',1150)
 await page.reload()
 await ready(82,'city')
 await snap('cache-restored',1450)
 assert.equal((await roster()).pub.tickets,(army.pub?.tickets??0)+2)
 assert.equal((await city()).stock.jade,paid.stock.jade)
 assert.ok(!(await view()).marks.includes('pt-2'))
}
async function march(q,i){
 await ready(q,'city')
 await snap('map-'+q,1400)
 const k='pt-'+i
 assert.ok((await view()).marks.includes(k),'enemy outside the frame '+k)
 await mark(k)
 await enemyCard(page).waitFor()
 await snap('target-'+q,970)
 await enemyCard(page).tap()
 await snap('march-'+q,380)
 await page.locator('#battle[data-phase=formation]').waitFor({timeout:42000})
 await snap('before-'+q,1180)
 const id=q===82?3:170
 await battleTap('train-'+id)
 await on('road_profile')
 await snap('lesson-'+q)
 if(q===81){
  await hold(840)
  await snap('hold-1')
  const halfway=(await roster()).road.aya
  log('first hold',halfway)
  assert.equal(halfway,3)
  await hold(874)
 }else if(q===82)await hold(1140)
 else{
  await hold(870)
  if((await roster()).road.aya===9)await tap('road_profile_go')
  await on('road_tip')
  await snap('unlocked')
  await page.touchscreen.tap(190,575)
  await wait(510)
  assert.ok((await view()).panels.includes('road_tip'))
  await tap('road_tip_ok')
 }
 await snap('level-'+q)
 const r=await roster()
 log('level',r.levels[3],r.road.aya,r.experience)
 assert.equal(id===3?r.levels[3]:r.road.aya,[6,8,10][q-81])
 await tap('road_profile_back')
 await pxScreen(page,'road_profile',false)
 await snap('trained-'+q)
 if(q===81){
  const from=r.road.slots.indexOf(id)
  assert.ok(from===2||from===3)
  const to=from===2?3:2
  await move('slot-'+from,'slot-'+to)
  const moved=(await roster()).road.slots
  assert.equal(moved[to],id)
  assert.equal(moved[from],-1)
 }
 await battleTap('start')
 await snap('fight-'+q,2000)
 await snap('attack-'+q,5650)
 let n=0
 const limit=Date.now()+73000
 while(!(await view()).panels.some(k=>k.startsWith('ceremony_'))&&Date.now()<limit)
  await snap('fight-'+q+'-'+(++n),q===83?660:1650)
 await snap('report-'+q,1130)
 assert.ok((await view()).panels.includes('ceremony_win'))
 await page.waitForFunction(()=>PXUI.node('ceremony_win_next').visible)
 await tap('ceremony_win_next')
 await snap('tick-'+q,425)
 if(q<83)await ready(q+1,'city')
 await snap('after-'+q,1280)
 const after=await save('after-'+q)
 assert.ok(after.campaign.won.includes(i))
 log('saved slots',(await roster()).road.slots)
}
try{
 await open()
 if(+(await view()).quest===81)await march(81,1)
 if(+(await view()).quest===82){await cache();await march(82,3)}
 if(+(await view()).quest===83)await march(83,4)
 await page.waitForFunction(()=>window.samuraiInspect?.active==='inn_reward',null,{timeout:37000})
 await snap('reward')
 await save('reward')
 assert.deepEqual(errors,[])
 log('PASS through fourth fight')
}catch(e){
 log(e.stack)
 await shot('error').catch(()=>{})
 await save('last').catch(()=>{})
 throw e
}finally{await browser.close()}
