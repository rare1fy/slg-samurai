// Focused regression test for QA48 Batch 01:
// 1. Real-action XP grants (#57 +2000, #98 +3000, #896-900 claim-only +10000, #107 +5000, #111 +5000)
// 2. Demo vs Story slot isolation & independent Roster settlement
// 3. Cross-save one-time claim guard (reload, city/roster mismatch, storage failure rollback)
// 4. Early-opened / legacy save non-regrant protection across all boundaries
// 5. Leaving city & battle victory settlement non-conflict
// 6. Out-of-order combat: flags/lessons follow order, XP & spoils follow enemy point, quest 1000 rss settles separately
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {registerHooks} from 'node:module'
import {start,order,tick,confirmBuild} from '../src/game.ts'
import {beats,current,landAct,openStory,syncLand} from '../src/land.ts'
import {points,battleStage,develop,confirmDistrictBuild,resolvePoint} from '../src/campaign.ts'
import {createRoster,reward,pointXp,stageXp,wolfShards,wolfTickets} from '../src/battle/combat.ts'
import {roadPay,roadPrizeItems} from '../src/battle/road-pay.ts'
import {prepareRoad,roadLesson} from '../src/battle/road.ts'
import {landQuestPay} from '../src/quest-payout.ts'
import {settleQuestXp,syncXpLedger,readRosterXp} from '../src/quest-xp.ts'
import {autoSlot,battleSlot} from '../src/saves.ts'

const hooks=registerHooks({
 resolve(spec,ctx,next){
  if(spec.endsWith('.css'))return {url:'data:text/javascript,export default ""',shortCircuit:true}
  if(spec==='./foley.ts'||spec==='./foley')return {url:'data:text/javascript,export const fx=()=>{}',shortCircuit:true}
  if(spec==='./voice.ts'||spec==='./voice')return {url:'data:text/javascript,export const prepareVoice=()=>{};export const speak=()=>{};export const stopVoice=()=>{};export const voicePending=()=>false',shortCircuit:true}
  if(spec.startsWith('.')&&ctx.parentURL&&existsSync(new URL(spec+'.ts',ctx.parentURL)))return next(spec+'.ts',ctx)
  return next(spec,ctx)
 }
})
const {showWolfBoard}=await import('../src/bounty-intro.ts')
hooks.deregister()

const mem=new Map()
let failKey=''
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
 getItem:k=>mem.get(String(k))??null,
 setItem(k,v){if(k===failKey)throw Error('quota');mem.set(String(k),String(v))},
 removeItem:k=>mem.delete(String(k)),
 clear:()=>mem.clear(),
}})
const timers=new Set()
Object.defineProperty(globalThis,'window',{configurable:true,value:{
 addEventListener(){},
 removeEventListener(){},
 setTimeout(fn){const id=Symbol();timers.add({id,fn});return id},
 clearTimeout(id){for(const t of timers)if(t.id===id)timers.delete(t)},
}})
const flushTimers=()=>{for(const t of [...timers]){timers.delete(t);t.fn()}}

const readRoster=(demo=false)=>JSON.parse(mem.get(battleSlot(demo)))
const writeRoster=(r,demo=false)=>mem.set(battleSlot(demo),JSON.stringify(r))
const writeCity=(s,demo=false)=>mem.set(autoSlot(demo),JSON.stringify(s))

function freshLand(castle=2){
 const s=start()
 s.dialogue='';s.step=38;s.scene='city';s.levels.castle=2;s.artisans=5
 s.stock.food=50000;s.stock.wood=50000;s.stock.iron=20000;s.stock.coin=20000
 openStory(s)
 s.levels.castle=castle
 return s
}

// 1. Wolf board (#896-900): XP grants ONLY when pressing 'claim', never on poster/punch/receipt/reload/trial;
//    and never conflicts with 2-5 battle victory shards/tickets/wins!
{
 mem.clear();timers.clear()
 const s=freshLand(4)
 s.campaign.opened=2;s.campaign.cleared=1
 s.campaign.won=[0,1,3,4,5,6,7,9]
 s.land.cursor=beats.findIndex(b=>b.id===106)
 const r=prepareRoad(createRoster(),12,true)
 r.experience=1900;r.wins=[1,2,3,4,5,6,7,8,9,10,11]
 const o={stage:12,checkpoint:points[10],road:true,guided:true,boss:true,force:288,title:'2-5'}
 const res=reward(r,o,true)
 assert.equal(res.xp,17000)
 assert.equal(r.experience,18900)
 assert.deepEqual(r.road.shards,{[wolfShards.hero]:wolfShards.amount})
 assert.equal(r.pub.tickets,wolfTickets)
 writeRoster(r,false)
 // Return to city and settle 2-5 spoils + quest
 s.campaign.party=[...points[10].at];s.campaign.arrival=10
 assert.ok(resolvePoint(s,10,true))
 syncLand(s,true)
 writeCity(s,false)

 let currentPage=null,send=null,finished=false
 const display=(m,act)=>{currentPage=m;send=act}
 const close1=showWolfBoard(display,s,()=>writeCity(s,false),()=>{finished=true},false)
 assert.equal(currentPage.phase,'poster')
 assert.equal(readRoster(false).experience,18900)
 // Press poster -> punch -> claim: still 0 bounty XP!
 send('poster')
 assert.equal(currentPage.phase,'punch')
 flushTimers()
 assert.equal(currentPage.phase,'claim')
 assert.equal(readRoster(false).experience,18900,'Poster/punch must not grant bounty XP before Claim is pressed')
 // Press claim -> +10000 XP & +100 jade!
 const jadeBefore=s.stock.jade
 send('claim')
 flushTimers()
 assert.equal(currentPage.phase,'receipt')
 assert.equal(s.stock.jade,jadeBefore+100)
 const afterClaim=readRoster(false)
 assert.equal(afterClaim.experience,28900,'Claim Reward must grant +10,000 XP')
 assert.deepEqual(afterClaim.road.shards,{[wolfShards.hero]:wolfShards.amount},'2-5 shards must stay intact')
 assert.equal(afterClaim.pub.tickets,wolfTickets,'2-5 ticket must stay intact')
 assert.ok(afterClaim.wins.includes(12),'2-5 win must stay intact')
 assert.ok(afterClaim.xpClaims.includes('bounty2'))
 assert.ok(s.land.xpPaid.includes('bounty2'))
 assert.equal(readRosterXp(false),28900)
 close1()

 // Reopen / reload while on receipt -> must NOT double-grant!
 const reloaded=JSON.parse(mem.get(autoSlot(false)))
 const close2=showWolfBoard(display,reloaded,()=>writeCity(reloaded,false),()=>{finished=true},false)
 assert.equal(currentPage.phase,'receipt')
 assert.equal(readRoster(false).experience,28900,'Reload on receipt must not double-grant XP')
 send('continue')
 assert.equal(currentPage.phase,'trial')
 send('trial')
 assert.equal(finished,true)
 assert.equal(readRoster(false).experience,28900,'Continue/trial must not double-grant XP')
 close2()
}

// 2. Demo vs Story slot isolation (never hardcode demo=false)
{
 mem.clear()
 writeRoster({...createRoster(),experience:100},false)
 writeRoster({...createRoster(),experience:500},true)
 const sDemo=freshLand(2)
 sDemo.campaign.levels[6]=2;sDemo.campaign.fixed.push(6)
 sDemo.land.cursor=beats.findIndex(b=>b.id===57)
 assert.ok(order(sDemo,'castle'))
 tick(sDemo,sDemo.order.left+.01)
 assert.ok(confirmBuild(sDemo,'castle'))
 assert.equal(settleQuestXp(sDemo,true),2000)
 assert.equal(readRoster(true).experience,2500,'Demo slot gets +2000')
 assert.equal(readRoster(false).experience,100,'Story slot must remain untouched when demo=true')
}

// 3. Cross-save one-time claim record & storage failure rollback
{
 mem.clear()
 writeRoster({...createRoster(),experience:1000},false)
 const s=freshLand(2)
 s.campaign.levels[6]=2;s.campaign.fixed.push(6)
 s.land.cursor=beats.findIndex(b=>b.id===57)
 assert.ok(order(s,'castle'))
 tick(s,s.order.left+.01)
 assert.ok(confirmBuild(s,'castle'))
 // Storage failure on autoSlot rolls back battleSlot AND retains xpDue for retry
 failKey=autoSlot(false)
 assert.equal(settleQuestXp(s,false),0)
 assert.equal(readRoster(false).experience,1000,'Failed write must roll back roster XP')
 assert.ok(s.land.xpDue?.includes('q57'),'xpDue must survive failed write')
 failKey=''
 assert.equal(settleQuestXp(s,false),2000,'Retry after storage recovers must pay once')
 assert.equal(readRoster(false).experience,3000)
 assert.equal(s.land.xpDue,undefined)

 // Rollback city save to before q57 while keeping newer roster -> xpClaims on roster blocks double-pay!
 const oldCity=freshLand(2)
 oldCity.campaign.levels[6]=2;oldCity.campaign.fixed.push(6)
 oldCity.land.cursor=beats.findIndex(b=>b.id===57)
 assert.ok(order(oldCity,'castle'))
 tick(oldCity,oldCity.order.left+.01)
 assert.ok(confirmBuild(oldCity,'castle'))
 assert.equal(settleQuestXp(oldCity,false),0,'Roster xpClaims must block double-pay even if city save is older')
 assert.equal(readRoster(false).experience,3000)

 // Rollback roster while keeping newer city save -> xpPaid on city save blocks double-pay!
 writeRoster({...createRoster(),experience:999},false)
 s.land.xpDue=['q57']
 assert.equal(settleQuestXp(s,false),0,'City xpPaid must block double-pay even if roster save is older')
 assert.equal(readRoster(false).experience,999)
}

// 4. Early-opened / legacy saves (no xpPaid on land) must NEVER re-grant old pre-paid XP
{
 // 4a. Early save already won old Stage 3 (got old 5000 XP) before #57 -> #57 gives 0, later #98 gives +3000!
 mem.clear()
 const s=freshLand(2)
 delete s.land.xpPaid
 s.campaign.levels[6]=2;s.campaign.fixed.push(6)
 s.land.cursor=beats.findIndex(b=>b.id===57)
 writeRoster({...createRoster(),experience:10000,wins:[1,2,3]},false)
 assert.equal(syncXpLedger(s,false),true)
 assert.deepEqual(s.land.xpPaid,['q57'])
 assert.ok(order(s,'castle'));tick(s,s.order.left+.01);assert.ok(confirmBuild(s,'castle'))
 assert.equal(settleQuestXp(s,false),0,'Legacy save with old Stage 3 win must not get #57 XP again')
 assert.equal(readRoster(false).experience,10000)
 // Later wins Stage 7 under new build (9500) and upgrades Castle 3->4 (#98) -> DOES get +3000!
 const r=readRoster(false);r.wins.push(4,5,6,7);writeRoster(r,false)
 s.land.cursor=beats.findIndex(b=>b.id===98)
 assert.ok(order(s,'castle'));tick(s,s.order.left+.01);assert.ok(confirmBuild(s,'castle'))
 assert.equal(settleQuestXp(s,false),3000,'New Stage 7 win on migrated save should receive #98 +3000')
 assert.equal(readRoster(false).experience,13000)

 // 4b. Early save already won old Stage 12 (got old 37000 XP) -> bounty2, #107, #111 must ALL give 0!
 mem.clear()
 const s2=freshLand(4)
 delete s2.land.xpPaid
 s2.campaign.opened=2;s2.campaign.cleared=2
 writeRoster({...createRoster(),experience:38900,wins:[1,2,3,4,5,6,7,8,9,10,11,12]},false)
 syncXpLedger(s2,false)
 assert.deepEqual(new Set(s2.land.xpPaid),new Set(['q57','q98','bounty2','q107','q111']))
 s2.land.cursor=beats.findIndex(b=>b.kind==='reward'&&b.index===2)
 assert.ok(landAct(s2,s2.land.cursor))
 assert.equal(settleQuestXp(s2,false),0,'Legacy old Stage 12 save must not double-pay bounty2')
 s2.land.cursor=beats.findIndex(b=>b.id===107)
 assert.ok(develop(s2,22,'修建'));assert.ok(confirmDistrictBuild(s2,22))
 assert.equal(settleQuestXp(s2,false),0,'Legacy old Stage 12 save must not double-pay #107')
 s2.land.cursor=beats.findIndex(b=>b.id===111&&b.part)
 assert.ok(landAct(s2,s2.land.cursor))
 assert.equal(settleQuestXp(s2,false),0,'Legacy old Stage 12 save must not double-pay #111')
 assert.equal(readRoster(false).experience,38900)

 // 4c. Early save before Stage 12 (e.g. #wolf, old wins 1..11, NO win 12):
 //     syncXpLedger on load seals q57/q98 ONLY, so new Stage 12 + claim + #107 + #111 pay 17k+10k+5k+5k!
 mem.clear()
 const s3=freshLand(4)
 delete s3.land.xpPaid
 s3.campaign.opened=2;s3.campaign.cleared=1;s3.campaign.won=[0,1,3,4,5,6,7,9]
 writeRoster({...prepareRoad(createRoster(),12,true),experience:1900,wins:[1,2,3,4,5,6,7,8,9,10,11]},false)
 assert.equal(syncXpLedger(s3,false),true)
 assert.deepEqual(new Set(s3.land.xpPaid),new Set(['q57','q98']))
 const r3=readRoster(false)
 assert.equal(reward(r3,{stage:12,checkpoint:points[10],road:true,guided:true,boss:true,force:288,title:'2-5'},true).xp,17000)
 writeRoster(r3,false)
 s3.land.cursor=beats.findIndex(b=>b.kind==='reward'&&b.index===2)
 assert.ok(landAct(s3,s3.land.cursor))
 assert.equal(settleQuestXp(s3,false),10000)
 s3.campaign.cleared=2;s3.land.cursor=beats.findIndex(b=>b.id===107)
 assert.ok(develop(s3,22,'修建'));assert.ok(confirmDistrictBuild(s3,22))
 assert.equal(settleQuestXp(s3,false),5000)
 s3.land.cursor=beats.findIndex(b=>b.id===111&&b.part)
 assert.ok(landAct(s3,s3.land.cursor))
 assert.equal(settleQuestXp(s3,false),5000)
 assert.equal(readRoster(false).experience,38900)
}

// 5. Leaving city while #107 (Beacon Tower) finishes does not conflict with Roster settlement
{
 mem.clear()
 const s=freshLand(4)
 s.campaign.opened=2;s.campaign.cleared=2
 s.land.cursor=beats.findIndex(b=>b.id===107)
 writeRoster({...createRoster(),experience:28900,wins:[1,2,3,4,5,6,7,8,9,10,11,12],xpClaims:['q57','q98','bounty2']},false)
 assert.ok(develop(s,22,'修建'))
 // Leave city to prison while tower finishes
 s.scene='prison'
 assert.ok(confirmDistrictBuild(s,22))
 syncLand(s)
 assert.equal(settleQuestXp(s,false),5000,'Finishing #107 while away from city must settle +5000 cleanly')
 assert.equal(readRoster(false).experience,33900)
}

// 6. Out-of-order combat: battle flag & guided lesson follow order, while XP & spoils follow enemy point
{
 const s=freshLand(3)
 s.campaign.opened=1;s.campaign.cleared=0
 s.land.cursor=beats.findIndex(b=>b.id===80)
 const r=prepareRoad(createRoster(),4)
 r.experience=10000
 const order1=[3,0,1,4]
 const expectedXp1=[8000,5000,6500,9500]
 const expectedRss1=[2700,1700,2200,3200]
 const expectedLessonHero=[3,170,3,170]
 for(let k=0;k<order1.length;k++){
  const idx=order1[k],p=points[idx]
  const stage=battleStage(s.campaign,idx)
  assert.equal(stage,4+k,'Battle flag must follow victory order')
  const o={stage,checkpoint:p,road:true,guided:true,boss:p.kind==='boss',force:240,title:p.label}
  assert.equal(roadLesson(r,o)?.id,expectedLessonHero[k],'Guided lesson must follow order')
  const previewPay=roadPay(s,idx)
  assert.equal(previewPay.items.find(x=>x.stock==='food')?.amount,expectedRss1[k])
  assert.ok(!previewPay.items.some(x=>x.stock==='iron'))
  const previewRows=roadPrizeItems(reward(structuredClone(r),o,true),previewPay)
  assert.equal(previewRows[0].amount,expectedXp1[k],'Preview XP must match enemy point')
  const res=reward(r,o,true)
  assert.equal(res.xp,expectedXp1[k],'Actual XP must match enemy point')
  const before={...s.stock}
  s.campaign.party=[...p.at];s.campaign.arrival=idx
  assert.ok(resolvePoint(s,idx,true))
  assert.equal(s.stock.food-before.food,expectedRss1[k],'Battle spoils food must match report')
  assert.equal(s.stock.iron-before.iron,0,'Battle spoils must not include quest iron')
  const afterSpoils={...s.stock}
  const questId=current(s).id
  syncLand(s,true)
  assert.equal(s.stock.food-afterSpoils.food,landQuestPay(questId).food,'Quest reward settles separately')
  assert.equal(s.stock.iron-afterSpoils.iron,landQuestPay(questId).iron,'Quest iron settles separately')
 }
 assert.equal(pointXp(points[11]),18000)
 assert.equal(stageXp(13),18000)
}

console.log('PASS quest-xp: real-action XP payouts, demo isolation, cross-save guards, legacy sealing, out-of-city non-conflict & out-of-order point XP')
