import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {takeCash,cashDesk,doorCoins} from '../src/station.ts'
import {story,posts} from '../src/design.ts'
import {start,task,tick,advance,finishPost,itinerary,targetPost,forces,order,confirmBuild,price,assign,collect,castlePrerequisites} from '../src/game.ts'
import {tariff,contribute,leavePad,materials,waiting,workDuration} from '../src/deposit.ts'
import {availableCells,prisonTarget,beats,current,landAct,landSceneEnd,landRoom,mainQuestCount,mayMarch,questIds,syncLand,openStory} from '../src/land.ts'
import {points,buildings,arrive,develop,confirmDistrictBuild,moveParty,nextPoint,battleStage,isChestOpen,resolvePoint,reveal} from '../src/campaign.ts'
import {inWave,districtScenes} from '../src/districtStory.ts'
import {createRoster,auto,reward,Skirmish} from '../src/battle/combat.ts'
import {quickDeploy,lesson,takeLesson} from '../src/battle/lessons.ts'

// Keep the actual case state machine and incident clocks in this Node test.
// Their DOM icons, styles and sound files belong to the browser tests.
const hooks=registerHooks({resolve(spec,ctx,next){
 if(ctx.parentURL?.endsWith('/judgment.ts')){
  if(spec==='./hud.js')return {url:'data:text/javascript,export const pict=()=>""',shortCircuit:true}
  if(spec==='./judgment.css')return {url:'data:text/javascript,export{}',shortCircuit:true}
 }
 if(ctx.parentURL?.endsWith('/incident.ts')&&spec.endsWith('.mp3'))
  return {url:'data:text/javascript,export default ""',shortCircuit:true}
 return next(spec,ctx)
}})
Object.defineProperty(globalThis,'localStorage',{value:{getItem:()=>'off'},configurable:true})
const {newCase,caseAction}=await import('../src/judgment.ts')
const {triggerRaid,commandBridge,tickIncident}=await import('../src/incident.ts')
hooks.deregister()

const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i)
assert.equal(mainQuestCount,180)
for(const b of beats)if(b.before)assert.ok(districtScenes[b.before]?.lines.length,'Missing handoff '+b.before)
assert.deepEqual(questIds,[...range(39,62),64,102,...range(65,101),104,105,103,356,...range(106,114),306,115,307,...range(117,179)])
const copy=x=>JSON.parse(JSON.stringify(x))
let s=start(),roster=createRoster(),saves=0,payments=0
s.dialogue=''
s.trial=newCase()
const checkpoint=()=>{
 const before=JSON.stringify(s)
 s=JSON.parse(before)
 roster=copy(roster)
 openStory(s)
 syncLand(s)
 assert.equal(JSON.stringify(s),before,'Reload changed '+task(s).title)
 assert(Object.values(s.stock).every(v=>v>=0))
 assert(s.artisans>=0)
 saves++
}
function payPad(id,cost){
 const previous={...s.stock},receipts={}
 let interrupted=false,paid=false
 for(let i=0;i<60&&!paid;i++){
  paid=contribute(s,id,.1,(key,amount)=>receipts[key]=(receipts[key]||0)+amount,cost)
  if(s.deposit.short&&s.deposit.blocked?.includes('coin')){
   // A new cell or clerk can outpace the current cash drawer. Let the
   // staffed office settle real shifts, then resume the partial deposit.
   const before=s.stock.coin
   for(let j=0;j<30&&s.stock.coin<cost.coin-(s.deposit.paid.coin||0);j++){
    // Leave an underfunded site and collect the workstation piles.
    const scene=s.scene
    leavePad(s.deposit,.2)
    s.scene='prison';tick(s,8)
    for(const at of [cashDesk,...doorCoins]){
     s.pos=[...at];takeCash(s,s.pos)
    }
    s.scene=scene
   }
   assert(s.stock.coin>before,id+' office did not pay')
   previous.coin+=s.stock.coin-before
   continue
  }
  assert(!s.deposit.short,id+' short of resources '+JSON.stringify(s.stock))
  if(!interrupted&&!paid&&Object.keys(receipts).length){
   const paidSoFar={...s.deposit.paid}
   leavePad(s.deposit,.3)
   checkpoint()
   assert.deepEqual(s.deposit.paid,paidSoFar)
   assert.equal(s.deposit.dwell,0)
   interrupted=true
  }
 }
 assert(paid&&interrupted,id)
 for(const key of materials(cost)){
  assert.equal(receipts[key],cost[key],id)
  assert.equal(previous[key]-s.stock[key],cost[key],id)
 }
 payments++
 tick(s,1.9)
}
function build(k){
 const old=s.levels[k],before={...s.stock},bill=price(s,k)
 const msg=order(s,k)
 assert.equal(s.order?.lot,k,msg+' '+k+' '+JSON.stringify(s.stock))
 for(const [item,n] of Object.entries(bill))assert.equal(s.stock[item],before[item]-n)
 tick(s,1);checkpoint()
 assert.equal(s.levels[k],old)
 tick(s,s.order.left+.01)
 checkpoint()
 assert.equal(s.order.left,0)
 assert.equal(s.levels[k],old)
 assert.ok(confirmBuild(s,k))
 assert.equal(s.levels[k],old+1)
 assert.equal(s.order,null)
}
function fight(stage,p){
 const o={stage,guided:!!p,force:forces(s),title:task(s).title,boss:p?.kind==='boss'||p?.kind==='loss',scriptedLoss:p?.kind==='loss'}
 if(quickDeploy(roster,o))roster.lessons={deployed:true}
 auto(roster,stage)
 for(let q=lesson(roster,o);q;q=lesson(roster,o)){
  assert(takeLesson(roster,o,q.id))
  checkpoint()
 }
 const sim=new Skirmish(o,roster)
 sim.skip()
 const pay=reward(roster,o,sim.result)
 if(o.scriptedLoss)assert.equal(pay.xp,0)
 return sim.result
}

// Start with the normal purse. No artificial stock, actor levels or area unlocks.
for(let i=0;i<story.length;i++){
 const q=task(s),k=q.where
 s.scene=q.scene
 assert.equal(q.id,14246001+i)
 if(i===0)advance(s)
 else if(q.action==='build'||q.action==='upgrade')build(k)
 else if(q.action==='assign')assert(assign(s,k))
 else if(q.action==='collect'){tick(s,1.5);assert(collect(s,k))}
 else if(q.action==='defend'){
  assert(fight(i===16?1:2))
  advance(s)
 }else{
  for(let j=0;j<q.count;j++)for(const p of itinerary(s)){
   assert.equal(targetPost(s),p)
   s.pos=[...posts[p].gate]
   tick(s,waiting(s)+.5)
   assert.equal(waiting(s),0)
   const cost=tariff(s)
   if(cost)payPad(p,cost)
   else tick(s,workDuration(s,p))
   assert(finishPost(s,p))
   checkpoint()
  }
 }
 assert.equal(s.step,i+1)
 if(s.step===2){
  triggerRaid(s)
  assert(!tickIncident(s,2))
  checkpoint()
  assert(tickIncident(s,16))
  delete s.incident
 }
 if(s.step===32){
  s.incident={bridge:true,time:0,from:[...s.pos]}
  assert(!tickIncident(s,6))
  assert.equal(s.incident.time,5)
  checkpoint()
  assert(commandBridge(s))
  assert(!commandBridge(s))
  assert(tickIncident(s,6))
  delete s.incident
  s.hero++
 }
 checkpoint()
}
assert.equal(s.land.cursor,0)
assert.equal(s.cells,6)
assert.equal(s.guards,8)

// The first case already repairs the mine. Leaving it midway must not allow a competing paid repair.
const mine=copy(s)
develop(mine,0,'修建')
assert.deepEqual(mine,copy(s))
delete mine.trial
assert(develop(mine,0,'修建'))
assert(confirmDistrictBuild(mine,0))
assert.equal(mine.campaign.levels[0],1)

// The previous release never advanced beyond 38, even if the mine and an entire district were finished.
const legacy=copy(s)
delete legacy.land
legacy.trial={...newCase(),done:true,phase:'settled'}
legacy.campaign.opened=legacy.campaign.cleared=1
legacy.campaign.won=[0,1,3,4]
legacy.campaign.fixed=[0,21]
legacy.campaign.workers=[0]
legacy.campaign.levels={0:2,21:1}
const previousStock=copy(legacy.stock),previousDistrict=copy(legacy.campaign)
openStory(legacy);syncLand(legacy);openStory(legacy)
assert.equal(legacy.step,43)
assert.deepEqual(legacy.campaign,previousDistrict)
assert.deepEqual(legacy.stock,previousStock)
assert.deepEqual(legacy.land.done,[39,40,41,42,43])
legacy.land.cursor=beats.findIndex(b=>b.id===80)
syncLand(legacy)
assert.equal(current(legacy).kind,'letter')
assert.deepEqual(legacy.stock,previousStock)
assert.deepEqual(legacy.campaign,previousDistrict)
// Direct campaign calls must obey the same route as the visible action menu.
function blockedPoint(i){
 const probe=copy(s)
 probe.scene='city'
 probe.campaign.party=[...points[i].at]
 probe.campaign.arrival=i
 const before=copy(probe)
 assert.equal(moveParty(probe,i),false)
 assert.equal(resolvePoint(probe,i,true),'')
 assert.equal(resolvePoint(probe,i,false),'')
 assert.deepEqual(probe,before)
}
const battles=[]
for(const [cursor,b] of beats.entries()){
 if(b.id===111&&!b.part)continue
 if([114,306,115,307].includes(b.id))continue
 if(b.id===67||b.id===68){assert(s.land.done.includes(b.id));continue}
 assert.equal(s.land.cursor,cursor,b.title)
 assert.equal(current(s),b)
 const q=task(s)
 assert.equal(q.title,b.title)
 if(b.id)assert.equal(q.id,14246000+b.id)
 s.scene=q.scene
 assert.equal(landAct(s,cursor-1),'')
 const i=b.index
 if(b.kind!=='explore'&&s.campaign.opened===s.campaign.cleared){
  const probe=copy(s)
  probe.scene='city'
  probe.levels.castle=8
  const before=copy(probe)
  assert.equal(reveal(probe),'',b.title)
  assert.deepEqual(probe,before)
 }
 const pending=nextPoint(s.campaign)
 if(pending>=0&&b.kind!=='battle')blockedPoint(pending)
 if(s.campaign.waitingWave){
  const blocked=s.campaign.waitingWave==='206'?[10]:[12,13,14]
  for(const id of blocked){
   assert(!mayMarch(s,id))
   assert(!inWave(s.campaign,points[id]))
   blockedPoint(id)
  }
 }
 switch(b.kind){
  case 'case':{
   if(b.id===39){
    for(const act of ['seal','ledger','escort','pledge','bridge']){
     assert(caseAction(s,act))
     checkpoint()
    }
    assert(fight(3))
   }
   const action=['victory','repair','recruit','assign','collect'][b.id-39]
   assert(caseAction(s,action))
   assert(!caseAction(s,action))
   syncLand(s)
   break
  }
  case 'post':
   assert.equal(targetPost(s),b.post)
   assert.equal(finishPost(s,b.post==='exit'?'lobby':'exit'),'')
   if(b.id===58){
    // Pay a visit to the cells and both courtrooms on returning from town.
    for(const at of [...doorCoins,cashDesk]){
     s.pos=[...at];tick(s,1.5);takeCash(s,s.pos)
    }
   }
   if(b.post==='claim'){
    // The clerk counter is on the way to the employment marker.
    s.pos=[...cashDesk];takeCash(s,s.pos)
   }
   s.pos=[...posts[b.post].gate]
   tick(s,b.seconds||workDuration(s,b.post))
   assert(finishPost(s,b.post),b.title)
   break
  case 'hall':
   s.land.hall=b.hall
   assert.equal(landRoom(s,beats[cursor+1]),'')
   if(b.id===94&&!s.land.counts[94]){
    const r=copy(s),row=availableCells(r)
    for(const index of [0,2,1]){
     const cell=row[index]
     r.wingPos=[...cell.at]
     assert.equal(prisonTarget(r,current(r)),cell)
     Object.assign(r.deposit.paid,cell.cost)
     assert(landRoom(r,current(r)).includes(cell.title))
     r.land=copy(r.land)
     assert(!availableCells(r).includes(cell))
    }
    assert.deepEqual(r.land.annexCells,[0,2,1]);assert.equal(current(r).id,95)
   }
   if(b.cost){
    assert.equal(landRoom(s,b),'')
    payPad('hall'+cursor,b.cost)
   }else tick(s,b.seconds||1)
   if(b.id===65){
    const count=s.land.wounded
    assert(!s.land.bandage)
    assert.equal(landRoom(s,b),'已取绷带')
    assert.equal(s.land.bandage,true)
    assert.equal(current(s),b);assert.equal(s.land.wounded,count)
    checkpoint()
   }
   if(b.id===113){
    assert.equal(landRoom(s,b),'已取草靶')
    assert.equal(s.land.weights,3)
    assert.equal(current(s),b);checkpoint()
   }
   while(s.land.prisonStop){assert(landRoom(s,b));checkpoint()}
   assert(landRoom(s,b))
   if(b.id===65){
    assert.equal(s.land.wounded,b.part?3:2)
    assert.equal(s.land.counts[65],b.part?1:2)
    assert.equal(current(s).id,b.part?65:66)
   }
   break
  case 'build':case 'assign':{
   const op=b.kind==='assign'?'入驻':'修建'
   for(let pass=0;pass<3&&current(s)===b;pass++){
    const before=s.campaign.levels[i]||0
    const msg=develop(s,i,op)
    if(op==='入驻')assert(s.campaign.workers.includes(i),msg+' '+b.title)
    else {
     assert(s.campaign.ready?.includes(i),msg+' '+b.title+' '+JSON.stringify(s.stock))
     checkpoint()
     assert.equal(current(s),b)
     assert.equal(s.campaign.levels[i]||0,before)
     assert(confirmDistrictBuild(s,i))
     assert.equal(confirmDistrictBuild(s,i),'')
     assert.equal(s.campaign.levels[i],before+1)
    }
    syncLand(s)
   }
   if(op==='入驻')assert.equal(develop(s,i,op),'')
   break
  }
  case 'upgrade':
   if(b.id===131){
    while(s.campaign.levels[6]<5){
     develop(s,6,'修建')
     assert(confirmDistrictBuild(s,6))
     checkpoint()
    }
    const wall=price(s,'castle')
    for(let n=0;n<20&&(s.stock.food<wall.food||s.stock.wood<wall.wood);n++){
     tick(s,21600)
     collect(s,'mill');collect(s,'farm')
    }
   }
   build(b.lot);break
  case 'scene':{
   assert.equal(landSceneEnd(s,'wrong',''),'')
   if(b.scene==='wolf')assert.equal(landSceneEnd(s,'wolf',''),'')
   assert(landSceneEnd(s,b.scene,b.scene==='wolf'?'track':''))
   break
  }
  case 'battle':{
   assert.equal(nextPoint(s.campaign),i,b.title)
   assert(mayMarch(s,i)&&inWave(s.campaign,points[i]))
   if(b.id===100){
    for(const order of [[5,7,6],[7,6,5],[6,5,7]]){
     const probe=copy(s),c=probe.campaign
     for(const j of order){
      const id=current(probe).id
      assert(mayMarch(probe,j)&&moveParty(probe,j));arrive(c,5)
      assert(resolvePoint(probe,j,false));syncLand(probe);assert.equal(current(probe).id,id)
      assert(moveParty(probe,j));arrive(c,5);assert(resolvePoint(probe,j,true))
      syncLand(probe);assert(!mayMarch(probe,j))
     }
     assert.equal(current(probe).id,105)
     assert(isChestOpen(c,8))
    }
   }
   if(b.id===80){
    for(const path of [[3,0,1],[1,3,0],[0,1,3],[0,3,1],[1,0,3],[3,1,0]]){
     const probe=copy(s),c=probe.campaign
     for(const [n,j] of path.entries()){
      assert.equal(current(probe).id,80+n)
      assert.equal(isChestOpen(c,2),n===2)
      assert(!mayMarch(probe,4)&&!mayMarch(probe,5))
      if(n===2){
       assert(moveParty(probe,2));arrive(c,5);assert(resolvePoint(probe,2,true))
       assert(!moveParty(probe,2));syncLand(probe);assert.equal(current(probe).id,82)
      }
      assert.equal(battleStage(c,j),4+n)
      assert(moveParty(probe,j));arrive(c,5)
      assert(resolvePoint(probe,j,false));syncLand(probe);assert.equal(current(probe).id,80+n)
      assert(moveParty(probe,j));arrive(c,5);assert(resolvePoint(probe,j,true))
      syncLand(probe);assert(!mayMarch(probe,j))
     }
     assert.equal(current(probe).id,83);assert(mayMarch(probe,4))
     assert.equal(battleStage(c,4),7)
    }
   }
   assert(!mayMarch(s,points.findIndex(p=>p.area!==points[i].area&&p.kind==='battle')))
   const p=points[i],stage=4+battles.length
   const teleport=copy(s)
   teleport.campaign.party=[...p.at]
   assert.equal(resolvePoint(teleport,i,true),'')
   for(let n=0;n<2&&current(s)===b;n++){
    assert.equal(resolvePoint(s,i,true),'')
    assert(moveParty(s,i))
    assert.equal(arrive(s.campaign,.2),-1)
    assert.equal(resolvePoint(s,i,true),'')
    checkpoint()
    assert.equal(arrive(s.campaign,5),i)
    checkpoint()
    assert.equal(s.campaign.arrival,i)
    const energy=s.energy,won=fight(stage,p)
    const message=resolvePoint(s,i,won)
    assert(message)
    assert.equal(s.campaign.arrival,undefined)
    // An interruption between combat and the quest update should recover
    // cleanly without re-paying battle spoils or quest rewards on reload.
    const interrupted=copy(s)
    const afterSpoils=copy(interrupted.stock)
    openStory(interrupted);syncLand(interrupted)
    assert.deepEqual(interrupted.stock,afterSpoils)
    syncLand(s,won)
    const paid=copy(s.stock)
    s=copy(s)
    openStory(s);syncLand(s)
    assert.equal(resolvePoint(s,i,true),'')
    assert.deepEqual(s.stock,paid)
    saves++
    if(!won&&p.kind!=='loss'){
     assert.equal(p.adventure,201)
     assert.equal(current(s),b)
     assert(!s.campaign.won.includes(i))
     assert(lesson(roster,{stage,guided:true}))
     checkpoint()
    }else{
     assert.equal(!won,p.kind==='loss')
     assert.equal(s.energy,energy)
     assert.equal(resolvePoint(s,i,won),'')
     battles.push(p.adventure)
    }
   }
   if(b.id===105)assert.equal(s.campaign.waitingWave,'206')
   if(b.id===118)assert.equal(s.campaign.waitingWave,'302')
   break
  }
  case 'camp':case 'reward':case 'explore':case 'second':case 'letter':
  case 'summon':case 'bounty':case 'flag':{
   if((b.kind==='camp'||b.kind==='second')&&i!==undefined){
    const probe=copy(s)
    develop(probe,i,'修建')
    assert(probe.campaign.ready?.includes(i))
    const paid=copy(probe)
    landAct(probe,cursor)
    assert.deepEqual(probe,paid)
    assert(confirmDistrictBuild(probe,i))
    assert(landAct(probe,cursor))
    assert.equal(probe.land.cursor,cursor+(b.kind==="camp"?2:1))
   }
   const previous=copy(s.stock)
   if(b.id===127){
    // Area 4 landmark repair must stay gated behind Bull transfer warrant 127 so task 128 and alliance talk cannot be skipped.
    const probe=copy(s)
    assert.equal(develop(probe,24,'修建'),'先签发堀田弥五郎的押解状')
    assert.deepEqual(probe,copy(s))
    assert.equal(castlePrerequisites(s)[1].link,'令')
   }
   if(b.before==='recover'){
    assert.ok(!s.land.members.includes(153),'treatment is separate from accepting the hunter')
    const legacy=copy(s)
    legacy.land.members.push(153)
    assert.ok(landAct(legacy,cursor))
    assert.equal(legacy.land.members.filter(id=>id===153).length,1)
    const ward=copy(s)
    ward.scene='room'
    ward.land.hall='clinic'
    assert.ok(landAct(ward,cursor))
    assert.equal(ward.scene,'room')
    assert.equal(current(ward).id,106)
    assert.equal(ward.land.members.filter(id=>id===153).length,1)
    assert.equal(ward.land.bounties.filter(id=>id===2).length,1)
    assert.equal(landAct(ward,cursor),'')
   }
   const result=landAct(s,cursor)
   if(b.before==='recover')assert.equal(s.land.members.filter(id=>id===153).length,1)
   assert(result,b.title)
   if(b.id===129)assert.deepEqual(s.stock,previous,'牧场重修不能重复发放铁山拨款')
   assert.equal(landAct(s,cursor),'')
   break
  }
  default:assert.fail('Unhandled '+b.kind)
 }
 if(b.id===66){
  assert.equal(current(s).id,69)
  assert.equal(s.land.wounded,2);tick(s,5.5);assert.equal(s.land.wounded,1)
  tick(s,6);assert.equal(s.land.wounded,0);checkpoint()
 }else assert.equal(s.land.cursor,cursor+(b.id===111?2:b.id===113&&!b.part?5:1),b.title+' failed to advance')
 if(b.id===123){
  const legacy=copy(s)
  legacy.land.active=false
  openStory(legacy)
  assert.equal(current(legacy)?.index,4)
  assert.deepEqual(legacy.stock,s.stock)
  assert.deepEqual(legacy.land.done,s.land.done)
 }
 if(b.id===356||b.scene==='cart')assert.equal(s.campaign.waitingWave,undefined)
 tick(s,.5)
 checkpoint()
}
assert.deepEqual(battles.slice(0,13),[101,102,104,105,201,202,203,205,206,301,302,303,304])
assert.deepEqual(s.land.done,questIds)
assert.equal(battles.length,44)
assert.equal(s.step,mainQuestCount)
assert.equal(s.land.active,false)
assert.equal(s.land.wounded,0)
assert.equal(s.land.branch,'track')
assert.deepEqual(s.land.members,[170,142,153,151,158])
assert.deepEqual(s.land.opened,[])
assert.equal(s.land.credentials,0)
assert.deepEqual(s.land.prisoners,[133,166,126,156])
assert.deepEqual(s.land.trained,[2,0,0])
assert.deepEqual(s.land.seconds,['mill','farm','0','4'])
assert.deepEqual(s.land.camp,[13,14])
assert.deepEqual(s.land.rewards,[1,2,3])
assert.deepEqual(s.land.seals,range(1,11))
assert.equal(s.campaign.cleared,11)
assert.equal(s.campaign.levels[buildings.findIndex(b=>b.style==='equip')],1)
assert.equal(s.levels.castle,8)
assert.equal(s.cells,12)
assert.equal(s.guards,12)
console.log('Fresh story 1–180 passed:',beats.length,'land beats,',payments,'paid pads,',saves,'round trips,',battles.length,'checkpoints.')
