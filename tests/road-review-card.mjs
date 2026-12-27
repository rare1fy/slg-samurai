// Real touch path from the in-memory #blockade checkpoint. The entry owns
// its localStorage shim. Never seed, patch or clear a player save here.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {battleSlot} from '../src/saves.ts'
import {skillClock,fighter} from '../src/battle/combat.ts'
import {enemyCard,pxScreen,tapPx,touchPoint} from './touch-px.mjs'

const dir=process.env.CARD_REVIEW_DIR||'.local/qa-16/cards'
const html=process.env.SAMURAI_ROAD_HTML||'dist/城外试玩.html'
const url=pathToFileURL(html).href+'?pxinspect=1#blockade'
assert(readFileSync(html,'utf8').includes('Object.defineProperty(window,"localStorage"'))
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader']})
const page=await browser.newPage({hasTouch:true,viewport:{width:405,height:720}})
page.setDefaultTimeout(20000)
const cdp=await page.context().newCDPSession(page)
const marker=page.locator('#markers [data-act="pt-11"]').first()
const army=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),battleSlot())
const start=Date.now(),events=[],errors=[]
page.on('pageerror',e=>errors.push(e.message))
const pause=ms=>page.waitForTimeout(ms)
const shots=[],key=(k)=>'road_profile_'+k
const num=x=>Number(String(x).replace(/[^\d]/g,''))
const stat=(key)=>page.evaluate(k=>PXUI.node(k).vars.value,key)
const number=async k=>num(await stat(k))
const secs=n=>Math.round(n*100)/100+'秒'
const log=(name,details={})=>{
 events.push({name,elapsed:(Date.now()-start)/1000,...details})
 console.log(name,JSON.stringify(details))
}
async function shot(name,delay=150){
 if(delay)await pause(delay)
 await page.screenshot({path:dir+'/'+name+'.png'})
 shots.push(name)
}
async function tap(k,ms=210){await tapPx(page,k);await pause(ms)}
async function enter(name){
 await marker.tap()
 await enemyCard(page).waitFor()
 await pause(300)
 const preview=await page.evaluate(()=>PXUI.node('road_target_power').vars.v)
 await shot(name+'-target')
 await enemyCard(page).tap()
 await pxScreen(page,'road_deploy')
 await pause(430)
 const foe=await number('road_deploy_red')
 assert.equal(num(preview),foe)
 log(name+'-target',{preview,foe})
}
async function exit(){
 await tap('road_deploy_exit')
 await page.locator('#battle').waitFor({state:'detached'})
 await marker.waitFor()
 await pause(700)
}
async function drag(a,b){
 const from=await touchPoint(page,'slot-'+a),to=await touchPoint(page,'slot-'+b)
 for(let i=0;i<=8;i++){
  const t=i/8,x=from.x+(to.x-from.x)*t,y=from.y+(to.y-from.y)*t
  await cdp.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x,y,id:2}]})
  await pause(42)
 }
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 await pause(460)
 log('drag',{a,b,slots:(await army()).road.slots})
}
async function attrs(){
 const [attack,hp,power,top]=await Promise.all(['stat0','stat1','stat2','power'].map(k=>number(key(k))))
 assert.equal(power,top)
 return {attack,hp,power}
}
async function checkCards(label,expectedSlots){
 await pxScreen(page,'road_deploy')
 const {road}=await army()
 const slots=road.slots
 assert.deepEqual(slots,expectedSlots)
 const total=await number('road_deploy_blue')
 log(label,{slots,total})
 await shot(label+'-deploy')
 await tap('road_deploy_train')
 await pxScreen(page,'road_profile')
 const cards={}
 for(let i=0;i<4;i++){
  if(i){await tap(key('next'));await tap(key('tab0'))}
  const name=await stat(key('name'))
  const id=slots.find(h=>h>=0&&fighter({road:true,stage:13},h).name===name)
  assert(id&&!cards[id],name)
  const slot=slots.indexOf(id)
  const numbers=await attrs()
  await shot(label+'-'+id+'-stats')
  await tap(key('tab2'))
  const [skill,detail]=await Promise.all(['technique','bonus'].map(k=>stat(key(k))))
  const h=fighter({road:true,stage:13},id),timer=skillClock(slot,true,h.front)
  await shot(label+'-'+id+'-skill')
  log(label+'-'+id,{slot,name,...numbers,skill,detail})
  assert(skill.startsWith(h.skill))
  assert(detail.includes('就绪'+secs(timer.skill)),detail)
  assert(detail.includes('冷却'+secs(timer.cooldown)),detail)
  assert(!detail.includes('常规'))
  cards[id]={slot,name,...numbers,skill,detail}
 }
 assert.equal(Object.values(cards).reduce((a,v)=>a+v.power,0),total)
 await tap(key('back'))
 await pxScreen(page,'road_deploy')
 return {cards,total}
}
async function battle(formation,rematch=false){
 const combat=rematch?'11':'04',report=rematch?'12':'05'
 await tap('road_deploy_start',0)
 await pxScreen(page,'road_action')
 await pause(150)
 const state=()=>page.evaluate(()=>({
  time:document.querySelector('#battle .bt-time')?.textContent,
  speed:PXUI.node('road_action_speed').vars.value,
  timers:[0,1,2,3].map(i=>PXUI.node('road_action_slot'+i+'_hp')._get('value')?PXUI.node('road_action_slot'+i+'_timer').vars?.value:null),
  max:[0,1,2,3].map(i=>PXUI.node('road_action_slot'+i+'_hp')._get('max')),
  hp:[0,1,2,3].map(i=>PXUI.node('road_action_slot'+i+'_hp')._get('value')),
  phase:document.querySelector('#battle')?.dataset.phase
 }))
 const opening=await state()
 log(combat+'-opening',opening)
 await shot(combat+'-start',0)
 const order=Object.values(formation.cards).sort((a,b)=>a.slot-b.slot)
 assert.deepEqual(opening.hp,order.map(v=>v.hp))
 assert.deepEqual(opening.max,opening.hp)
 assert.deepEqual(opening.timers,order.map(v=>(+v.detail.match(/就绪([\d.]+)秒/)[1]).toFixed(1)+'秒'))
 let sample=0
 const deadline=Date.now()+90000
 while(Date.now()<deadline){
  const snap=await state()
  if(snap.phase!=='fighting')break
  assert.equal(snap.speed,'1 ×')
  if(parseFloat(snap.time)>sample){
   log(combat+'-combat',snap);await shot(combat+'-t'+sample,0);sample++
  }
  await pause(115)
 }
 await pxScreen(page,'ceremony_loss')
 log(report+'-loss',{mission:await stat('ceremony_loss_mission')})
 await shot(report+'-loss')
 for(const tab of ['stats','taken']){
  await tap('ceremony_loss_'+tab)
  const scores={}
  for(let i=0;i<4;i++){
   const name=await stat('ceremony_loss_name_'+i)
   scores[name]=await number('ceremony_loss_points_'+i)
  }
  log(report+'-'+tab,scores)
  await shot(report+'-'+tab)
  for(const card of order){
   assert(Number.isFinite(scores[card.name]))
   if(tab==='taken')assert.equal(scores[card.name],card.hp)
  }
 }
 await tap('ceremony_loss_prizes')
 const after=await army()
 assert.equal(after.speed,1);assert(!after.wins.includes(13))
}
async function train(slots){
 await tap('ceremony_loss_recruit')
 await pxScreen(page,'road_house')
 await shot('06-house')
 let draws=0
 while((await army()).books<100&&draws<5){
  await tap(draws?'road_card_draw':'road_house_draw')
  await pxScreen(page,'road_card')
  assert.equal((await army()).road.invitation.seen,false)
  if(!draws)await shot('06-sealed')
  await tap('road_card_flip',430)
  const r=await army()
  assert.equal(r.road.invitation.seen,true)
  draws++
  log('flip',{draws,drop:r.road.invitation,books:r.books,tickets:r.pub.tickets})
  if(r.books>=100)await shot('06-books')
 }
 await tap('road_card_team')
 await pxScreen(page,'road_team')
 await tap('pick3')
 await pxScreen(page,'road_profile')
 const before=await attrs()
 await shot('07-before')
 await tap(key('tab1'))
 const initial=(await army()).road.shards[3]
 assert.equal(initial,13)
 await shot('07-fragments')
 const values=prefix=>Promise.all([0,1,2].map(i=>number(key(prefix+i))))
 for(let i=1;i<=6;i++){
  const preview=await values('after')
  await tap(key('go'),320)
  const road=(await army()).road
  const actual=await values('now')
  log('rank',{i,preview,actual,shards:road.shards[3]})
  assert.deepEqual(actual,preview)
  assert.equal(road.marks[3],i);assert.equal(road.shards[3],initial-2*i)
 }
 await pxScreen(page,'road_tip')
 await shot('08-promoted')
 await tap('road_tip_ok')
 await tap(key('tab2'))
 const beforeSkill=await stat(key('bonus')),books=(await army()).books
 await shot('09-technique-1')
 const normal=skillClock(slots.indexOf(3),false,true)
 assert(beforeSkill.includes('+40%')&&beforeSkill.includes('常规就绪'+secs(normal.skill)),beforeSkill)
 await tap(key('go'),360)
 const q=await army()
 assert.equal(q.books,books-100)
 assert.equal(q.road.technique[3],1)
 const afterSkill=await stat(key('bonus'))
 assert(afterSkill.includes('+44%'),afterSkill)
 await shot('09-technique-2')
 await tap(key('tab0'))
 const after=await attrs()
 log('training',{before,after,beforeSkill,afterSkill})
 assert(after.power>before.power)
 await shot('09-after')
 await tap(key('back'));await tap('road_team_back')
 await marker.waitFor();await pause(730)
 return after
}
try{
 await page.goto(url)
 await page.locator('main[data-talk="p3-0"][data-line="9"]').waitFor({timeout:100000})
 log('p3-0-last')
 await page.locator('main[data-phase="play"][data-talk=""]').waitFor()
 await pause(1500)
 const a=[3,4,153,170,-1],b=[153,170,4,3,-1]
 await enter('01')
 const initial=await checkCards('01',a)
 await drag(0,1);await drag(2,0);await drag(3,1)
 const switched=await checkCards('02',b)
 assert.equal(initial.total,switched.total)
 await exit();await enter('03')
 const reopened=await checkCards('03',b)
 assert.deepEqual(reopened,switched)
 await battle(reopened)
 const promoted=await train(b)
 await enter('10')
 const saved=await checkCards('10',b)
 const shigenobu=saved.cards[3]
 assert.deepEqual([shigenobu.attack,shigenobu.hp,shigenobu.power],[promoted.attack,promoted.hp,promoted.power])
 assert.equal(saved.total,initial.total-initial.cards[3].power+promoted.power)
 assert(shigenobu.detail.includes('+44%'))
 await battle(saved,true)
 await tap('ceremony_loss_confirm')
 await marker.waitFor()
 assert.deepEqual((await army()).road.slots,b)
 assert.deepEqual(errors,[])
 log('PASS',{initial:initial.total,saved:saved.total,slots:(await army()).road.slots})
}catch(e){
 await shot('error',0).catch(()=>{})
 log('FAIL',{reason:e.message,stack:e.stack})
 throw e
}finally{
 writeFileSync(dir+'/cards.json',JSON.stringify({url,events,shots,errors},null,2)+'\n')
 await browser.close()
}
