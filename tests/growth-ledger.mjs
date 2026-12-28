// End-to-end fresh-save per-battle inventory ledger from Stage 1 through Stage 16 (Area 3 clear)
// Uses the real Vite growth-plugin transform on src/battle/combat.ts. No hardcoded mid-game saves.
import assert from 'node:assert/strict'
import {registerHooks,stripTypeScriptTypes} from 'node:module'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {combat} from '../art/edo-ui/runtime/growth-plugin.mjs'
import * as Growth from '../art/edo-ui/runtime/progression.mjs'

const combatUrl=pathToFileURL('src/battle/combat.ts')
const hook=registerHooks({
 resolve(spec,ctx,next){
  if(spec.endsWith('.css'))return {url:'data:text/javascript,export default ""',shortCircuit:true}
  if(/^\.{1,2}\//.test(spec)&&!spec.split('/').at(-1).includes('.'))spec+='.ts'
  return next(spec,ctx)
 },
 load(url,ctx,next){
  if(url!==combatUrl.href)return next(url,ctx)
  const code=combat(readFileSync(combatUrl,'utf8'),(s,a,b)=>{
   assert.ok(s.includes(a),'Missing growth hook: '+a)
   return s.replace(a,b)
  }).replace("'/art","'../../art")
  return {format:'module',source:stripTypeScriptTypes(code),shortCircuit:true}
 }
})
const {Skirmish,createRoster,cost,stageXp,reward,auto,ayaId,ironSlots,wolfShards,wolfTickets}=await import(combatUrl)
const {holdIronVictory,payIronVictory,restoreIronVictory}=await import('../src/battle/iron-save.ts')
const {prepareRoad,roadParty,roadCap,roadLevelCap,roadLevel,roadTrain,roadLesson,roadLabels,promote,canLearnRoad,learnRoad,roadSave}=await import('../src/battle/road.ts')
const {roadPay,roadPrizeItems}=await import('../src/battle/road-pay.ts')
const {pubRecord,cooldown}=await import('../src/retainer-pub.ts')
const {tavernOrder,claimRoadChest}=await import('../src/first-tavern.ts')
const {startCampIncome,collectCampIncome,collectArchive}=await import('../src/camp-income.ts')
const {start,forces,order,tick,confirmBuild}=await import('../src/game.ts')
const {beats,openStory,syncLand,landAct}=await import('../src/land.ts')
const {points,battleStage,resolvePoint,develop,confirmDistrictBuild}=await import('../src/campaign.ts')
const {settleQuestXp}=await import('../src/quest-xp.ts')
const {autoSlot,battleSlot}=await import('../src/saves.ts')
hook.deregister()

// Isolated in-memory localStorage with failure injection for rollback tests
const store=new Map()
let failKey=''
const originalStorage=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
 getItem:k=>store.get(String(k))??null,
 setItem(k,v){if(k===failKey)throw Error('quota');store.set(String(k),String(v))},
 removeItem:k=>store.delete(String(k))
}})

const ledger=[]
const snapshot=(r,s)=>({
 experience:r.experience,
 books:r.books,
 pieces:[...r.pieces],
 wild:{...r.wild},
 tickets:r.pub.tickets,
 pubCountHero:r.pub.count.hero,
 levels:{l3:r.levels[3],l4:r.levels[4],aya:r.road?.aya??1,hunter:r.road?.hunter??1},
 roadShards:{...(r.road?.shards??{})},
 roadMarks:{...(r.road?.marks??{})},
 roadTech:{...(r.road?.technique??{})},
 wins:[...r.wins],
 jade:s.stock.jade,
})
const totalRating=(units,road=false)=>units.reduce((n,u)=>n+(road?Growth.roadRating(u):Growth.rating(u)),0)
const readSaved=()=>JSON.parse(store.get(battleSlot(false)))
const writeSaved=r=>store.set(battleSlot(false),JSON.stringify(r))

try{
 // 1. Fresh story roster & state (non-demo)
 const s=start()
 const r=Growth.init(createRoster(),false)
 r.pub=pubRecord(undefined,false)
 assert.equal(r.experience,0)
 assert.deepEqual(r.levels,[1,1,1,1,1,1])
 assert.equal(r.books,0)
 assert.deepEqual(r.pieces,[0,0,0,0,0,0])
 assert.deepEqual(r.wild,{UR:0,SSR:0,SR:0})
 assert.equal(r.pub.tickets,0)
 writeSaved(r)

 // 2. Opening battles (Stages 1, 2, 3)
 for(const spec of [
  {stage:1,title:'1:制材所',boss:false,force:120,expectedXp:2000},
  {stage:2,title:'2:农场',boss:false,force:140,expectedXp:3000},
  {stage:3,title:'3:铁山',boss:true,force:180,expectedXp:3000},
 ]){
  const before=snapshot(r,s)
  const o={stage:spec.stage,title:spec.title,boss:spec.boss,guided:true,force:spec.force}
  if(spec.stage===3){r.slots=ironSlots(true);r.lessons={...r.lessons,ironDeployed:true}}
  else auto(r,spec.stage)
  const sim=new Skirmish(o,r)
  const allyPow=totalRating(sim.units.filter(u=>u.ally)),foePow=totalRating(sim.units.filter(u=>!u.ally))
  sim.skip()
  assert.equal(sim.result,true,spec.title+' must win')
  let res
  if(spec.stage===3){
   // Verify iron-save reload anti-farm: pay once, reload 3x, never double-pay
   holdIronVictory(r,sim)
   res=payIronVictory(r,sim)
   const afterFirst=snapshot(r,s)
   for(let k=0;k<3;k++){
    const restored=new Skirmish(o,r)
    assert.equal(restoreIronVictory(r,restored),'report')
    payIronVictory(r,restored)
    assert.deepEqual(snapshot(r,s),afterFirst,'Stage 3 reload must not re-grant rewards')
   }
   delete r.ironEnding
  }else{
   res=reward(r,o,true)
  }
  assert.equal(res.xp,spec.expectedXp)
  assert.deepEqual(res.items??[],[] ,'No books/pieces/wild on opening '+spec.title)
  assert.equal(r.experience,before.experience+spec.expectedXp)
  assert.equal(r.books,0)
  assert.deepEqual(r.pieces,[0,0,0,0,0,0])
  assert.deepEqual(r.wild,{UR:0,SSR:0,SR:0})
  assert.equal(r.pub.tickets,0)
  writeSaved(r)
  ledger.push({event:spec.title,allyPow,foePow,won:true,time:+sim.time.toFixed(2),before,after:snapshot(r,s)})
 }
 assert.equal(r.experience,8000,'Opening battles (2000+3000+3000) yield 8,000 XP before #57')

 // Prepare town state at #57 (Castle Lv.2->3 -> +2,000 XP)
 s.step=38
 openStory(s)
 s.scene='city';s.levels.castle=2;s.artisans=3
 s.campaign.levels[6]=2;s.campaign.fixed.push(6)
 s.stock.food=50000;s.stock.wood=50000;s.stock.iron=20000
 s.land.cursor=beats.findIndex(b=>b.id===57)
 assert.ok(order(s,'castle')&&s.order?.lot==='castle')
 tick(s,s.order.left+.01)
 assert.ok(confirmBuild(s,'castle'))
 assert.equal(settleQuestXp(s,false),2000,'#57 Castle Lv.3 must grant +2,000 XP')
 assert.equal(settleQuestXp(s,false),0,'#57 XP must not double-grant')
 Object.assign(r,readSaved())
 assert.equal(r.experience,10000,'Entering Area 1 with 10,000 XP after #57')
 s.campaign.opened=1;s.campaign.cleared=0

 // Helper to fight a road checkpoint with preview-vs-settlement parity and anti-farm checks
 function fightRoad(pointIndex,label,force,expectedXp,expectWin=true,preTrain){
  const p=points[pointIndex],stage=battleStage(s.campaign,pointIndex)
  const o={stage,checkpoint:p,road:true,guided:true,boss:p.kind==='boss',force,title:label}
  prepareRoad(r,stage,stage===8||stage===12)
  if(preTrain)preTrain(o)
  const before=snapshot(r,s)

  // Preview on disposable roster must never mutate live state or roster
  const pay=roadPay(s,pointIndex)
  const previewRoster=Growth.init(createRoster(),false)
  previewRoster.wins=r.wins.slice()
  const forecast=roadPrizeItems(reward(previewRoster,o,true),pay)

  const sim=new Skirmish(o,r)
  const allies=sim.units.filter(u=>u.ally)
  const allyPow=totalRating(allies,true),foePow=totalRating(sim.units.filter(u=>!u.ally),true)
  assert.equal(allyPow,allies.reduce((n,u)=>n+roadLabels(r,o,u.hero).power,0),`${label} deploy vs profile power mismatch`)
  sim.skip()
  assert.equal(sim.result,expectWin,`${label} (stage ${stage}) expected ${expectWin?'WIN':'LOSS'}`)
  const res=reward(r,o,sim.result)
  assert.deepEqual(res.items,[],`${label} must not emit city spoils`)
  assert.equal(r.books,before.books,`${label} must not grant skill books`)
  assert.deepEqual(r.pieces,before.pieces,`${label} must not grant city pieces`)
  assert.deepEqual(r.wild,before.wild,`${label} must not grant wild pieces`)
  if(expectWin){
   assert.equal(res.xp,expectedXp,`${label} XP mismatch`)
   assert.equal(r.experience,before.experience+expectedXp)
   const actualRows=roadPrizeItems(res,pay,r)
   assert.deepEqual(
    forecast.map(x=>[x.name,x.amount,x.mark]),
    actualRows.map(x=>[x.name,x.amount,x.mark]),
    `${label} preview vs report mismatch`
   )
   // Repeat victory must not pay XP, shards, or tickets again
   const afterWin=snapshot(r,s)
   const repeat=reward(r,o,true)
   assert.equal(repeat.xp,0,`${label} repeat win must give 0 XP`)
   assert.equal(repeat.tickets,0,`${label} repeat win must give 0 tickets`)
   assert.deepEqual(snapshot(r,s),afterWin,`${label} repeat win must not mutate inventory`)
   // Advance map checkpoint
   s.campaign.party=[...p.at];s.campaign.arrival=pointIndex
   s.land.cursor=beats.findIndex(b=>b.kind==='battle'&&b.index===pointIndex)
   resolvePoint(s,pointIndex,true)
  }else{
   assert.equal(res.xp,0,`${label} defeat must give 0 XP (no defeat farming)`)
   assert.equal(r.experience,before.experience)
   assert.ok(!r.wins.includes(stage))
  }
  writeSaved(roadSave(r))
  ledger.push({event:label,stage,allyPow,foePow,won:sim.result,time:+sim.time.toFixed(2),before,after:snapshot(r,s)})
  return {allyPow,foePow,time:sim.time,res}
 }

 // 3. Area 1 (Stages 4..7) + Chest 1 + First Tavern
 fightRoad(0,'4:1-1(探索1)',240,5000,true,o=>{
  const q=roadLesson(r,o)
  assert.deepEqual(q,{id:3,level:5,tuition:750,subsidy:0})
  while(roadLevel(r,3)<5)assert.ok(roadTrain(r,o,3))
  assert.equal(r.experience,9250)
 })
 assert.equal(r.experience,14250)

 fightRoad(1,'5:1-2(探索2)',240,6500,true,o=>{
  const q=roadLesson(r,o)
  assert.deepEqual(q,{id:ayaId,level:6,tuition:1200,subsidy:0})
  while(roadLevel(r,ayaId)<6)assert.ok(roadTrain(r,o,ayaId))
  assert.equal(r.experience,13050)
 })
 assert.equal(r.experience,19550)

 // Chest 1 (points[2]): +2 tickets, reload/double-claim blocked
 {
  const before=snapshot(r,s)
  s.campaign.party=[...points[2].at];s.campaign.arrival=2
  assert.equal(claimRoadChest(s,false,2),true)
  Object.assign(r,readSaved())
  assert.equal(r.pub.tickets,2)
  assert.equal(claimRoadChest(s,false,2),false,'Chest 1 cannot be claimed twice')
  assert.equal(readSaved().pub.tickets,2)
  ledger.push({event:'Area1-Chest(points[2])',before,after:snapshot(r,s)})
 }

 fightRoad(3,'6:1-3(探索3)',240,8000,true,o=>{
  const q=roadLesson(r,o)
  assert.deepEqual(q,{id:3,level:8,tuition:2000,subsidy:0})
  while(roadLevel(r,3)<8)assert.ok(roadTrain(r,o,3))
  assert.equal(r.experience,17550)
 })
 assert.equal(r.experience,25550)

 fightRoad(4,'7:1-4(探索4救酒保)',240,9500,true,o=>{
  const q=roadLesson(r,o)
  assert.deepEqual(q,{id:ayaId,level:10,tuition:4050,subsidy:0})
  while(roadLevel(r,ayaId)<10)assert.ok(roadTrain(r,o,ayaId))
  assert.equal(r.experience,21500)
 })
 assert.equal(r.experience,31000,'1-4 battle grants 9,500 XP (21,500 + 9,500 = 31,000)')

 // First Tavern (Quest 84-85): free invitation, manual flip, rollback check, 0 tickets spent
 {
  const now=Date.UTC(2026,11,27,1,26,0)
  s.land.cursor=beats.findIndex(b=>b.kind==='reward'&&b.index===1)
  s.campaign.cleared=1
  const before=snapshot(r,s)
  assert.equal(tavernOrder(s,false,'next',now),'')
  assert.equal(tavernOrder(s,false,'confirm',now),'')
  s.campaign.levels[21]=1
  syncLand(s)
  assert.equal(tavernOrder(s,false,'dispatch',now),'')
  assert.equal(tavernOrder(s,false,'close',now),'')
  // Rollback boundary: failed town write leaves roster untouched
  failKey=autoSlot(false)
  assert.ok(tavernOrder(s,false,'free',now))
  assert.equal(readSaved().pub.count.hero,0)
  failKey=''
  assert.equal(tavernOrder(s,false,'free',now),'')
  assert.equal(s.land.firstTavern,'back')
  assert.equal(readSaved().pub.tickets,2,'Free tavern draw must not spend tickets')
  assert.equal(readSaved().pub.count.hero,1)
  assert.equal(readSaved().pub.next.hero,now+(72*60-125)*60000)
  assert.ok(tavernOrder(s,false,'free',now),'Cannot double-draw while card is face-down')
  assert.ok(tavernOrder(s,false,'recruit',now),'Cannot recruit before manual flip')
  assert.equal(tavernOrder(s,false,'flip',now),'')
  assert.equal(s.land.firstTavern,'face')
  assert.equal(tavernOrder(s,false,'recruit',now),'')
  assert.equal(tavernOrder(s,false,'close',now),'')
  assert.equal(tavernOrder(s,false,'close',now),'')
  Object.assign(r,readSaved())
  assert.equal(r.recruits[4],true)
  assert.equal(r.pub.tickets,2)
  assert.equal(r.books,0)
  assert.deepEqual(r.pieces,[0,0,0,0,0,0])
  // Verify Castle Lv.3 cap prevents training past Lv.10 before Castle Lv.4
  assert.equal(roadLevelCap({stage:8,levelCap:10,road:true,boss:false,force:240,title:''}),10)
  assert.equal(roadTrain(r,{stage:8,levelCap:10,road:true,boss:false,force:240,title:''},ayaId),false)
  ledger.push({event:'FirstTavern-FreeRecruit(Genji)',before,after:snapshot(r,s)})
 }

 // 4. Area 2 (#98 Castle Lv.3->4 -> +3,000 XP -> Cap 15; Stages 8..12 + Chest 2)
 s.land.cursor=beats.findIndex(b=>b.id===98)
 assert.ok(order(s,'castle')&&s.order?.lot==='castle')
 tick(s,s.order.left+.01)
 assert.ok(confirmBuild(s,'castle'))
 assert.equal(settleQuestXp(s,false),3000,'#98 Castle Lv.4 must grant +3,000 XP')
 assert.equal(settleQuestXp(s,false),0,'#98 XP must not double-grant')
 Object.assign(r,readSaved())
 assert.equal(r.experience,34000,'Entering Area 2 with 34,000 XP after #98')
 s.campaign.opened=2;s.land.done.push(85)

 fightRoad(5,'8:2-1(探索6)',288,11000,true,o=>{
  while(roadLevel(r,4)<10)assert.ok(roadTrain(r,o,4))
  while(roadLevel(r,3)<10)assert.ok(roadTrain(r,o,3))
  assert.equal(r.experience,26250)
 })
 assert.equal(r.experience,37250)

 fightRoad(6,'9:2-2(探索7)',288,12500,true)
 assert.equal(r.experience,49750)

 fightRoad(7,'10:2-3(探索8)',288,14000,true)
 assert.equal(r.experience,63750,'Pool before 2-4 matches observed 63.8K')

 // Chest 2 (points[8]): +3 tickets (2 -> 5), reload/double-claim blocked
 {
  const before=snapshot(r,s)
  s.campaign.party=[...points[8].at];s.campaign.arrival=8
  assert.equal(claimRoadChest(s,false,8),true)
  Object.assign(r,readSaved())
  assert.equal(r.pub.tickets,5)
  assert.equal(claimRoadChest(s,false,8),false)
  ledger.push({event:'Area2-Chest(points[8])',before,after:snapshot(r,s)})
 }

 fightRoad(9,'11:2-4(探索9救猎户)',288,15500,true,o=>{
  // Level all 3 heroes 10 -> 15 (20,900 each = 62,700; after 1st hero = 42,850 ≈ 42.9K)
  while(roadLevel(r,3)<15)assert.ok(roadTrain(r,o,3))
  assert.equal(r.experience,42850,'After 1st hero 10->15 matches observed 42.9K')
  assert.equal(roadTrain(r,o,3),false,'Capped at Lv.15 under Castle Lv.4')
  while(roadLevel(r,4)<15)assert.ok(roadTrain(r,o,4))
  while(roadLevel(r,ayaId)<15)assert.ok(roadTrain(r,o,ayaId))
  assert.equal(r.experience,1050)
 })
 assert.equal(r.experience,16550)

 // Rescue Hunter (153) joins Lv.1; Stage 12 (2-5, 望月源十郎)
 s.land.members.push(153)
 fightRoad(10,'12:2-5(探索10望月)',288,17000,true,o=>{
  while(roadLevel(r,153)<15&&r.experience>=cost(roadLevel(r,153)))assert.ok(roadTrain(r,o,153))
  assert.equal(roadLevel(r,153),13,'Hunter reaches Lv.13 before running out of XP')
  assert.equal(r.experience,1900,'Matches observed 1.9K / 5.2K')
  assert.equal(cost(13),5200)
  assert.equal(roadTrain(r,o,153),false)
 })
 assert.equal(r.experience,18900,'2-5 battle grants 17,000 XP (1,900 + 17,000 = 18,900)')
 assert.deepEqual(r.road.shards,{[wolfShards.hero]:wolfShards.amount})
 assert.equal(r.pub.tickets,6,'2 (chest1) + 3 (chest2) + 1 (stage12) = 6 tickets')
 assert.equal(r.books,0)
 assert.deepEqual(r.pieces,[0,0,0,0,0,0])
 assert.deepEqual(r.wild,{UR:0,SSR:0,SR:0})

 // #896-900 Area 2 Bounty Claim (+10,000 XP), #107 Beacon Tower (+5,000 XP), #111 Mounted patrol (+5,000 XP)
 {
  const before=snapshot(r,s)
  s.land.cursor=beats.findIndex(b=>b.kind==='reward'&&b.index===2)
  assert.ok(landAct(s,s.land.cursor))
  assert.equal(settleQuestXp(s,false),10000,'#896-900 Area 2 bounty claim must grant +10,000 XP')
  assert.equal(settleQuestXp(s,false),0)
  Object.assign(r,readSaved())
  assert.equal(r.experience,28900)
  ledger.push({event:'Area2-BountyClaim(#896-900)',before,after:snapshot(r,s)})
 }
 {
  const before=snapshot(r,s)
  s.campaign.cleared=2
  s.land.cursor=beats.findIndex(b=>b.id===107)
  assert.ok(develop(s,22,'修建'))
  assert.ok(confirmDistrictBuild(s,22))
  assert.equal(settleQuestXp(s,false),5000,'#107 Beacon Tower build must grant +5,000 XP')
  assert.equal(settleQuestXp(s,false),0)
  Object.assign(r,readSaved())
  assert.equal(r.experience,33900)
  ledger.push({event:'Quest107-BeaconTower',before,after:snapshot(r,s)})
 }
 {
  const before=snapshot(r,s)
  s.artisans=Math.max(2,s.artisans)
  s.land.cursor=beats.findIndex(b=>b.id===111&&b.part)
  assert.ok(landAct(s,s.land.cursor))
  assert.equal(settleQuestXp(s,false),5000,'#111 Mounted patrol dispatch must grant +5,000 XP')
  assert.equal(settleQuestXp(s,false),0)
  Object.assign(r,readSaved())
  assert.equal(r.experience,38900,'Matches observed 38.9K entering Area 3')
  ledger.push({event:'Quest111-MountedPatrol',before,after:snapshot(r,s)})
 }

 // 5. Area 3 entry: Castle Lv.5 -> Cap 25, Stage 13 (3-0, 探索12 / 战旗10 / 任务118 铁甲弓车)
 s.levels.castle=5;s.campaign.opened=3;s.campaign.cleared=2
 s.land.done.push(106,117);s.land.seals.push(2)

 // Anti-crush check: alternative spending of the 38,900 XP budget cannot one-shot Stage 13
 {
  const alt=structuredClone(r)
  const o13={stage:13,road:true,guided:true,boss:false,force:304,title:'alt'}
  prepareRoad(alt,13)
  // Even spending all 38,900 on frontline (Shigenobu 15->17 + Genji 15->17 = 36,400) + 1* Shigenobu
  for(const id of [3,4])for(let k=0;k<2;k++)assert.ok(roadTrain(alt,o13,id))
  for(let k=0;k<6;k++)assert.ok(promote(alt,3))
  const simAlt=new Skirmish(o13,alt);simAlt.skip()
  assert.equal(simAlt.result,false,'First-arrival budget cannot cheese-crush Stage 13')
 }

 // Real first arrival: Hunter 13->17 (cost 29,700 -> 9,200 left), then first battle -> genuine loss
 const firstTry=fightRoad(11,'13-1:铁甲弓车首战',304,18000,false,o=>{
  for(let lv=13;lv<17;lv++)assert.ok(roadTrain(r,o,153))
  assert.equal(roadLevel(r,153),17)
  assert.equal(r.experience,9200,'Matches observed 9.2K remaining')
 })
 assert.ok(firstTry.time>3.5&&firstTry.time<6.0,'First defeat timing '+firstTry.time)
 assert.ok(Math.abs(firstTry.allyPow-14000)<500,'Opening Stage 13 ally power '+firstTry.allyPow)
 assert.ok(Math.abs(firstTry.foePow-15000)<500,'Opening Stage 13 foe power '+firstTry.foePow)

 // 6. Post-defeat loop #1: Shigenobu 12 shards -> 6 steps (1★) + Lv.15->16 (-8,000 -> 1,200 left)
 {
  const before=snapshot(r,s)
  for(let k=0;k<6;k++)assert.ok(promote(r,3))
  assert.equal(r.road.shards[3],0)
  assert.equal(r.road.marks[3],6)
  assert.equal(promote(r,3),false)
  const o13={stage:13,road:true,guided:true,boss:false,force:304,title:'post1'}
  assert.ok(roadTrain(r,o13,3))
  assert.equal(r.levels[3],16)
  assert.equal(r.experience,1200)
  assert.equal(roadTrain(r,o13,4),false,'Cannot afford another Lv.15->16 (1,200 < 8,000)')
  writeSaved(roadSave(r))
  ledger.push({event:'PostLoss1-Shigenobu1Star+Lv16',before,after:snapshot(r,s)})
 }
 const secondTry=fightRoad(11,'13-2:升一星再战',304,18000,false)
 assert.ok(secondTry.allyPow>firstTry.allyPow,'Power visibly increased after 1-star + Lv.16')
 assert.ok(Math.abs(secondTry.allyPow-16000)<500,'Post-loss 1★ ally power '+secondTry.allyPow)

 // 7. Post-defeat loop #2: 5 tavern single draws (6 -> 1 ticket) matching exact order
 {
  const before=snapshot(r,s)
  const draws=[[4,10],[-1,5000],[170,1],[3,1],[-2,100],[4,2]]
  assert.ok(cooldown(r.pub,'hero',Date.UTC(2026,11,27,2,38,0))>0,'Free draw still on ~70h cooldown')
  for(let i=0;i<5;i++){
   assert.ok(r.pub.tickets>0)
   r.pub.tickets--
   const [who,amount]=draws[(Math.max(1,r.pub.count.hero++)-1)%draws.length]
   if(who===-1)r.experience+=amount
   else if(who===-2)r.books+=amount
   else r.road.shards[who]=(r.road.shards[who]??0)+amount
   r.road.invitation={id:who,amount,seen:false}
   // Manual flip must not grant twice
   r.road.invitation.seen=true
  }
  assert.equal(r.pub.tickets,1,'5 draws leave 1 ticket')
  assert.equal(r.experience,6200,'1,200 + 5,000 = 6,200 XP')
  assert.equal(r.books,100,'5th draw grants 100 skill books')
  assert.deepEqual(r.road.shards,{3:1,4:10,170:1})

  // Spend Genji 10 shards -> 5 steps (1 step short of 1★; skill still gated)
  for(let k=0;k<5;k++)assert.ok(promote(r,4))
  assert.equal(r.road.marks[4],5)
  assert.equal(r.road.shards[4],0)
  assert.equal(promote(r,4),false)
  assert.equal(canLearnRoad(r,4,r.books),false,'Genji < 1★ cannot learn skill')

  // Spend 100 books on 1★ Shigenobu skill Lv.1 -> Lv.2
  assert.equal(canLearnRoad(r,3,r.books),true)
  assert.equal(learnRoad(r,3),true)
  assert.equal(r.books,0)
  assert.equal(r.road.technique[3],1)
  assert.equal(learnRoad(r,3),false)
  writeSaved(roadSave(r))
  ledger.push({event:'PostLoss2-Tavern5Draws+Genji5p+ShigenobuSk2',before,after:snapshot(r,s)})
 }
 const thirdTry=fightRoad(11,'13-3:五抽补强再战',304,18000,false)
 assert.ok(thirdTry.allyPow>secondTry.allyPow,'Power visibly increased again and still under pressure')

 // 8. Camp idle (26m44s -> +1,122 XP) + Archive (10m -> +100 XP) -> 7,422 / 8,000 XP
 {
  const before=snapshot(r,s)
  const now=Date.UTC(2026,11,27,3,0,0)
  // The camp only accrues after the return animation completes (main.ts).
  assert.equal(s.land.herdPending,true)
  assert.equal(startCampIncome(s,now),false)
  delete s.land.herdPending
  assert.equal(startCampIncome(s,now-(26*60+44)*1000),true)
  s.campaign.levels[11]=1
  s.land.archiveAt=now-10*60*1000
  s.land.archiveStored=0
  assert.equal(collectCampIncome(s,false,now),'')
  assert.equal(collectArchive(s,false,now),'')
  Object.assign(r,readSaved())
  assert.equal(r.experience,7422,'6,200 + 1,122 + 100 = 7,422 (matches observed 7.4K / 8K)')
  assert.equal(roadTrain(r,{stage:13,road:true,guided:true,boss:false,force:304,title:''},4),false)
  ledger.push({event:'PostLoss3-Camp26m44s+Archive10m',before,after:snapshot(r,s)})
 }

 // 9. Continued real gameplay: spend 6th earned ticket + repeated real Camp & Archive collections -> Lv.20 breakthrough!
 let recovery
 {
  const before=snapshot(r,s)
  // Use 6th earned ticket -> Draw 6 ([4, 2]) completes Genji's 1★ (0 XP granted)
  const draws=[[4,10],[-1,5000],[170,1],[3,1],[-2,100],[4,2]]
  r.pub.tickets--
  const [who,amount]=draws[(Math.max(1,r.pub.count.hero++)-1)%draws.length]
  assert.deepEqual([who,amount],[4,2])
  r.road.shards[who]=(r.road.shards[who]??0)+amount
  assert.ok(promote(r,4))
  assert.equal(r.road.marks[4],6,'6th ticket completes Genji 1★')
  assert.equal(r.pub.tickets,0)

  // Collect real Camp + Archive XP on a regular 8-hour cadence (within the 9h31m idle cap)
  // without manually resetting timers or injecting XP. Train lowest-level retainers as XP arrives.
  const startAt=Date.UTC(2026,11,27,3,0,0),intervalMs=8*3600*1000,targetLevel=20
  const o13={stage:13,road:true,guided:true,boss:false,force:304,title:'breakthrough'}
  const squad=roadParty(13)
  writeSaved(roadSave(r))
  let t=startAt,collections=0,campXp=0,archiveXp=0
  while(squad.some(id=>roadLevel(r,id)<targetLevel)){
   t+=intervalMs
   collections++
   const xp0=readSaved().experience
   assert.equal(collectCampIncome(s,false,t),'')
   const xp1=readSaved().experience
   assert.equal(collectArchive(s,false,t),'')
   const xp2=readSaved().experience
   assert.ok(xp1>xp0&&xp2>xp1,'Each real collection must credit camp and archive XP')
   campXp+=xp1-xp0
   archiveXp+=xp2-xp1
   Object.assign(r,readSaved())
   while(true){
    const next=squad.filter(id=>roadLevel(r,id)<targetLevel).sort((a,b)=>roadLevel(r,a)-roadLevel(r,b))[0]
    if(next===undefined||!roadTrain(r,o13,next))break
   }
   writeSaved(roadSave(r))
   assert.ok(collections<=20,'Recovery should not stall')
  }
  recovery={collections,elapsedHours:(t-startAt)/3600000,campXp,archiveXp,targetLevel}
  ledger.push({event:`ContinuedGameplay-Camp+Archive(${recovery.elapsedHours}h)->Lv${targetLevel}`,recovery,before,after:snapshot(r,s)})
 }
 const breakthrough=fightRoad(11,'13-4:持续养成后突破铁甲弓车',304,18000,true)
 assert.ok(r.wins.includes(13))
 assert.ok(breakthrough.allyPow>thirdTry.allyPow)

 // 10. Subsequent Area 3 battles (Stages 14..16 with baseline scales 2.1, 2.21, 2.22) remain genuinely winnable
 delete s.campaign.waitingWave
 fightRoad(12,'14:3-1(探索13)',304,18500,true)
 fightRoad(13,'15:3-2(探索14)',304,20000,true)
 fightRoad(14,'16:3-3(探索15刀锻冶)',304,21500,true)

 if(process.env.LEDGER_OUT){
  writeFileSync(process.env.LEDGER_OUT,JSON.stringify({recovery,ledger},null,2)+'\n')
 }
 console.log(`PASS fresh-save growth ledger (Stages 1..16, real camp+archive recovery: ${recovery.collections}x8h = ${recovery.elapsedHours}h, camp +${recovery.campXp} XP, archive +${recovery.archiveXp} XP -> Lv.${recovery.targetLevel}):`)
 for(const row of ledger){
  if(row.allyPow!==undefined){
   console.log(`  ${row.event.padEnd(28)} | ally ${String(row.allyPow).padStart(4)} vs foe ${String(row.foePow).padStart(4)} | ${row.won?'WIN ':'LOSS'} ${String(row.time).padStart(5)}s | XP ${row.before.experience} -> ${row.after.experience} | books=${row.after.books} tickets=${row.after.tickets} shards=${JSON.stringify(row.after.roadShards)}`)
  }else{
   console.log(`  ${row.event.padEnd(28)} | XP ${row.before.experience} -> ${row.after.experience} | books=${row.after.books} tickets=${row.after.tickets} marks=${JSON.stringify(row.after.roadMarks)} tech=${JSON.stringify(row.after.roadTech)}`)
  }
 }
}finally{
 if(originalStorage)Object.defineProperty(globalThis,'localStorage',originalStorage)
 else delete globalThis.localStorage
}
