// Resume an untouched save at the second wing. Real taps, holds, swipes and unmodified clocks.
import assert from 'node:assert/strict'
import {enemyCard,tapPx,pxScreen,touchPoint} from './touch-px.mjs'
import {journey} from './journey.mjs'
const source=process.env.HUNTER_SAVE||'.local/qa-row/continuation2/town.json'
const resume=process.env.HUNTER_RELOAD==='1'
const folder=process.env.HUNTER_CAPTURE||'.local/hunter-flow/current'
const {open,browser,page,cdp,errors,log,view,wait,shot,save,waitFor,ready,mark,drag,data}=await journey(source,folder)
const snap=async(name,t=570)=>{await wait(t);await shot(name)}
const on=id=>pxScreen(page,id)
const tap=async id=>{log('tap',id);await tapPx(page,id)}
const roster=async()=>JSON.parse((await data())['akamatsu-battle-story-v1'])
const city=async()=>JSON.parse((await data())['akamatsu-story-v2'])
const q=async()=>+(await view()).quest
async function upgrade(){
 if((await view()).scene==='room'){
  await ready(98,'room')
  await snap('return',1200)
  await tap('city')
 }
 await ready(98,'city')
 await snap('castle',1340)
 await save('home')
 await mark('l-castle')
 await on('building_wheel')
 await snap('wheel')
 await tap('building_arc_1_item_0')
 await on('building_upgrade')
 await snap('price')
 const t=Date.now()
 await tap('建造-castle')
 await pxScreen(page,'building_upgrade',false)
 await snap('work',980)
 await waitFor(v=>+v.quest!==98||v.marks.includes('finish-castle'),26000)
 log('castle ms',Date.now()-t)
 await snap('gate',1860)
 await save('gate')
}
async function flag(){
 await ready(99,'city')
 await snap('flag',950)
 await mark('插旗')
 await snap('approach',510)
 await snap('flagging',1340)
 await waitFor(v=>!v.quest&&v.phase==='play'&&v.scene==='city')
}
async function throughGate(){
 async function waiting(name){
  await snap(name,2750)
  const state=await save(name)
  assert.equal(state.campaign.opened,1)
  assert.deepEqual(state.land.seals,[1])
  assert.ok(!state.seen.includes('tower'))
  assert.ok(!(await view()).marks.includes('插旗'))
  assert.equal(await page.evaluate(()=>PXUI.node('home_quest_text').vars.v),'探索第 6 关')
 }
 await waiting('green')
 if(resume){
  await page.reload({timeout:100000})
  await waitFor(v=>!v.quest&&v.phase==='play'&&v.scene==='city')
  await waiting('green-reload')
 }
 await tap('home_quest_action')
 await wait(460)
 assert.ok(!(await view()).talk)
 await shot('through')
 await snap('beyond',865)
 await ready(100,'city')
 await snap('field',1490)
 await save('field')
}
async function attack(q,i){
 await ready(q,'city')
 await snap('target-'+q,1380)
 await mark('pt-'+i)
 const go=enemyCard(page)
 await go.waitFor()
 await snap('preview-'+q,1080)
 assert.ok(!(await view()).panels.some(panel=>panel==='road_deploy'||panel==='inn_warrant'))
 await go.tap()
 await snap('ride-'+q,680)
 if(q===100){
  await waitFor(v=>v.talk==='p2-1'||v.panels.includes('road_deploy'),12000)
  assert.equal((await view()).talk,'p2-1')
  assert.equal((await city()).campaign.moving?.index,i)
  await waitFor(v=>v.panels.includes('road_deploy'),60000)
  assert.ok((await city()).seen.includes('p2-1'))
 }
 if(q===106){
  await on('inn_warrant')
  await snap('warrant',3360)
  assert.ok((await view()).panels.includes('inn_warrant'))
  await save('warrant')
  if(resume){
   await page.reload({timeout:100000})
   await on('inn_warrant')
   await snap('warrant-reload',1070)
   assert.ok((await view()).panels.includes('inn_warrant'))
  }
  await tap('inn-warrant')
  await waitFor(v=>v.talk==='p2-5'||v.panels.includes('road_deploy'),12000)
  assert.equal((await view()).talk,'p2-5')
  await waitFor(v=>v.panels.includes('road_deploy'),70000)
 }
 await on('road_deploy')
 await snap('army-'+q,990)
 await save('army-'+q)
 log('formation',(await roster()).road)
 if(!await page.evaluate(()=>PXUI.node('road_deploy_start').ov.act)){
  await tap('auto')
  await snap('deployed-'+q)
 }
}
const lvl=(r,id)=>id===170?r.road.aya:id===153?r.road.hunter:r.levels[id]
async function train(id,target,open=true,close=true){
 if(lvl(await roster(),id)>=target)return
 if(open)await tap('train-'+id)
 await on('road_profile')
 await snap('profile-'+id+'-'+target)
 const point=await touchPoint(page,'road_profile_go')
 for(let i=0;i<7;i++){
  const before=lvl(await roster(),id)
  if(before>=target)break
  log('hold',id,before,target)
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:point.x,y:point.y,id:1}]})
  try{
   await page.waitForFunction(([id,t])=>{
    const r=JSON.parse(localStorage.getItem('akamatsu-battle-story-v1'))
    return PXUI.isShown('road_tip')||(id===170?r.road.aya:id===153?r.road.hunter:r.levels[id])>=t
   },[id,target],{timeout:7200})
  }finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
  await wait(510)
  if((await view()).panels.includes('road_tip')){
   await shot('unlocked-'+id)
   await tap('road_tip_ok')
   await pxScreen(page,'road_tip',false)
   await wait(450)
  }
 }
 const r=await roster()
 await shot('level-'+id+'-'+target)
 log('trained',id,lvl(r,id),r.experience)
 assert.equal(lvl(r,id),target)
 if(!close)return
 await tap('road_profile_back')
 await on('road_deploy')
 await snap('formation-'+id+'-'+target)
}
async function battle(q,i,retry=false){
 if(!retry)await attack(q,i)
 if(retry){
  await train(3,15,false,false)
  await tap('road_profile_next')
  await train(4,15,false,false)
  await tap('road_profile_next')
  await train(170,15,false)
  await snap('retry-'+q,1250)
 }
 if(q===100){await train(4,10);await train(3,10)}
 if(q===106){
  await train(153,13)
  assert.deepEqual((await roster()).road.slots,[3,4,153,170,-1])
 }
 const label=q+(retry?'-retry':'')
 await snap('ready-'+label)
 await tap('start')
 await snap('fight-'+label,1590)
 let n=0
 const t=Date.now()
 while(!(await view()).panels.some(k=>k.startsWith('ceremony_'))&&Date.now()-t<82000)await snap('fight-'+label+'-'+(++n),q===106?440:q===105?835:1580)
 await snap('report-'+label,1030)
 if((await view()).panels.includes('ceremony_loss')){
  await save('loss-'+q)
  if(q!==105||retry)throw Error('Defeat '+q)
  await tap('ceremony_loss_train')
  return battle(q,i,true)
 }
 await on('ceremony_win')
 if(q===106){
  for(const k of [1,2])await snap('reward-speech-'+k,k===1?770:3000)
  await page.waitForFunction(()=>PXUI.node('ceremony_win_next').visible)
  await snap('report-106-read')
  assert.equal((await roster()).road.slots.includes(137),false)
 }
 await page.waitForFunction(()=>PXUI.node('ceremony_win_next').visible)
 if(q===100)for(const key of ['stats','taken']){
  await tap('ceremony_win_'+key)
  await snap(key)
 }
 await tap('ceremony_win_next')
 await snap('after-'+q,1480)
 const s=await save('after-'+q)
 assert.ok(s.campaign.won.includes(i))
 assert.equal(s.land.members.includes(153),q===106)
}
async function aid(){
 const checkParty=async count=>{
  const state=await city()
  log('hunter membership',state.land.members,'bandage',!!state.land.bandage)
  assert.equal(state.land.members.filter(x=>x===153).length,count)
 }
 if(await q()===0&&(await view()).scene==='city'){
  await waitFor(v=>v.marks.includes('令')&&v.phase==='play',45000)
  await snap('injured',1630)
  await save('door')
  await checkParty(0)
  await mark('令')
  await snap('door-title',325)
  await snap('entry',715)
  await snap('turn',780)
  await snap('seated',524)
 }
 if(await q()===103){
  await ready(103,'room')
  await snap('route',1700)
  assert.ok(!(await view()).panels.includes('home_return'))
  await checkParty(0)
  await drag(1,.02)
  await snap('supply',680)
  assert.ok(!(await city()).land.bandage)
  await drag(0,-3.6)
  await shot('supply-touch')
  await ready(356,'room')
  await snap('carrying',460)
  assert.ok((await save('carrying')).land.bandage)
 }
 if(await q()===356){
  await ready(356,'room')
  if(resume){
   await page.reload({timeout:100000})
   await ready(356,'room')
   await snap('carrying-reload',1350)
   assert.equal((await city()).land.bandage,true)
  }
  assert.ok(!(await view()).panels.includes('home_return'))
  await checkParty(0)
  await drag(1,2.42)
  await snap('dressing',230)
  await snap('dressing-end',710)
 }
 if(await q()===0&&(await view()).scene==='room'||await q()===356){
  await waitFor(v=>v.panels.includes('inn_hunter'),65000)
  await snap('invite',990)
  await save('invite')
  if(resume){
   await page.reload({timeout:100000})
   await waitFor(v=>v.panels.includes('inn_hunter'),32000)
   await snap('invite-reload',1040)
  }
  await checkParty(0)
  await tap('inn-recruit')
  await snap('recruited',970)
  assert.equal(await q(),106)
  assert.equal((await view()).scene,'room')
  assert.ok(!(await view()).marks.includes('prison'))
  await checkParty(1)
 }
 if(await q()===106&&(await view()).scene==='room'){
  await ready(106,'room')
  await snap('town-prompt',2350)
  if(resume){
   await page.reload({timeout:100000})
   await ready(106,'room')
   await snap('town-reload',1100)
  }
  await save('joined')
  await checkParty(1)
  await tap('city')
  await snap('town-title',310)
  await ready(106,'city')
  await snap('wolf',2110)
  await save('wolf')
 }
}
try{
 await open()
 await wait(1200)
 if(await q()===98)await upgrade()
 if(await q()===99)await flag()
 if(!await q()&&(await city()).campaign.opened===1&&(await city()).land.seals.includes(1))await throughGate()
 const order=process.env.HUNTER_FAR_FIRST?[[100,7],[101,5]]:[[100,5],[101,7]]
 for(const [n,i] of [...order,[104,6],[105,9]]){
  if(await q()!==n)continue
  if(n===100&&process.env.HUNTER_GATE_ONLY)break
  if(n===105&&(await view()).marks.includes('pt-8')){
   await snap('gold',930)
   await mark('pt-8')
   await snap('gold-ride',530)
   await snap('gold-paid',2970)
   await save('gold')
   await page.touchscreen.tap(212,618)
   await snap('gold-return',1350)
  }
  await battle(n,i)
  if(n===100&&process.env.HUNTER_FIRST_ONLY)break
 }
 await aid()
 if(!process.env.HUNTER_STOP_AT_WOLF&&await q()===106&&(await view()).scene==='city')await battle(106,10)
 await snap('end',1600)
 await save('last')
 log('panels',await view())
 assert.deepEqual(errors,[])
}catch(e){
 log(e.stack)
 await shot('failed').catch(()=>{})
 await save('failed').catch(()=>{})
 throw e
}finally{await browser.close()}
