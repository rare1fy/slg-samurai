import assert from 'node:assert/strict'
import {story} from '../src/design.ts'
import {start,price,order,confirmBuild,collect,tick,idleMinutes,isLegacyEconomy,syncEconomy} from '../src/game.ts'
import {beats,openStory,syncLand,landAct} from '../src/land.ts'
import {points,buildings,chestReward,pointReward,districtCost,resolvePoint,develop,confirmDistrictBuild} from '../src/campaign.ts'
import {bountyReward,landQuestPay,grantOnce} from '../src/quest-payout.ts'
import {roadPay} from '../src/battle/road-pay.ts'
import {campRate} from '../src/field-status.ts'
import {cashDesk,takeCash} from '../src/station.ts'

const copy=x=>JSON.parse(JSON.stringify(x))

// =========================================================================
// 1. Scope Narrowing: calibrated only through quest 118 point 11, HQ 5->6,
//    defense 5, and camp. Area 3 after point 11 & Areas 4-11 revert to prior.
// =========================================================================
{
 const s=start()
 assert.equal(s.economy,2,'Fresh saves must be tagged with calibrated economy')
 assert.equal(isLegacyEconomy(s),false)

 // In-scope HQ costs (1->2..5->6)
 const expectedCastle={
  1:{food:135,wood:135},
  2:{food:237,wood:237},
  3:{food:536,wood:536},
  4:{food:17200,wood:17200},
  5:{food:92700,wood:92700},
 }
 for(const [lv,cost] of Object.entries(expectedCastle)){
  s.levels.castle=Number(lv)
  assert.deepEqual(price(s,'castle'),cost,`HQ ${lv}->${Number(lv)+1}`)
 }
 // Out-of-scope HQ costs (6->7, 7->8) revert to prior formula {wood:30*lv, food:20*lv, coin:100*lv}
 s.levels.castle=6
 assert.deepEqual(price(s,'castle'),{wood:180,food:120,coin:600},'HQ 6->7 must revert to prior')
 s.levels.castle=7
 assert.deepEqual(price(s,'castle'),{wood:210,food:140,coin:700},'HQ 7->8 must revert to prior')

 // Defense costs: calibrated through level 4->5 (城防5), prior for 5->6+
 assert.deepEqual(districtCost(1,6),{iron:160,wood:320})
 assert.deepEqual(districtCost(2,6),{iron:260,wood:510})
 assert.deepEqual(districtCost(3,6),{iron:420,wood:820})
 assert.deepEqual(districtCost(4,6),{iron:670,wood:1300})
 for(const lv of [5,6,7]){
  assert.deepEqual(districtCost(lv,6),{coin:50*(lv+1),wood:20*(lv+1)},`Defense lv ${lv} must revert to prior`)
  assert.deepEqual(districtCost(lv,0),{coin:50*(lv+1),wood:20*(lv+1)},`Iron mine lv ${lv} must revert to prior`)
  assert.deepEqual(districtCost(lv,4),{coin:50*(lv+1),wood:20*(lv+1)},`Warehouse lv ${lv} must revert to prior`)
  assert.deepEqual(districtCost(lv,15),{coin:50*(lv+1),wood:20*(lv+1)},`Lumber lv ${lv} must revert to prior`)
  assert.deepEqual(districtCost(lv,18),{coin:50*(lv+1),wood:20*(lv+1)},`Farm lv ${lv} must revert to prior`)
 }

 // Area 3..11 buildings (indices 23..31) must all use prior districtCost even at lv 0..4
 for(let idx=23;idx<buildings.length;idx++){
  assert.ok(buildings[idx].area>=3)
  for(const lv of [0,1,2,3,4,5]){
   assert.deepEqual(districtCost(lv,idx),{coin:50*(lv+1),wood:20*(lv+1)},`Building ${idx} (${buildings[idx].name}) lv ${lv} must use prior cost`)
  }
 }

 // Battle rewards: calibrated through point 11 (quest 118, Area 3 battle 1)
 assert.deepEqual(pointReward(10,true),{jade:55,food:5700,wood:5700})
 assert.deepEqual(pointReward(11,false),{jade:60,food:6200,wood:6200})
 // Beyond point 11 (Area 3 battles 12..14 and Areas 4..11): exact prior battle rewards
 for(let i=12;i<points.length;i++){
  const p=points[i]
  if(p.kind==='chest'){
   assert.deepEqual(chestReward(i),{jade:25,coin:250},`Chest ${i} (area ${p.area}) must revert to prior`)
  }else if(p.kind!=='loss'){
   assert.deepEqual(pointReward(i,false),{wood:70,food:70,coin:180},`Battle ${i} (${p.label}) non-last must revert to prior`)
   assert.deepEqual(pointReward(i,true),{wood:380,food:380,coin:980,iron:300},`Battle ${i} (${p.label}) last must revert to prior`)
  }
 }
 assert.deepEqual(chestReward(2),{jade:200})
 assert.deepEqual(chestReward(8),{jade:210})

 // roadPay preview must match resolvePoint 100% across boundary (point 11 vs points 12, 14, 16)
 for(const idx of [11,12,14,16]){
  const probe=start()
  probe.step=story.length
  const p=points[idx]
  probe.campaign.opened=p.area
  probe.campaign.cleared=p.area-1
  // Clear earlier battles in same area if testing the final boss (14)
  if(idx===14)probe.campaign.won=[11,12,13]
  const preview=roadPay(probe,idx)
  const before={...probe.stock},artisansBefore=probe.artisans
  assert.ok(resolvePoint(probe,idx,true))
  for(const k of ['jade','coin','food','wood','iron']){
   const expected=preview.items.find(it=>it.stock===k)?.amount??0
   assert.equal(probe.stock[k]-before[k],expected,`roadPay mismatch at point ${idx} ${k}`)
  }
  assert.equal(probe.artisans-artisansBefore,preview.items.find(it=>it.name==='工匠')?.amount??0)
  if(idx>11)assert.equal(probe.stock.jade-before.jade,0,`Point ${idx} must not grant fabricated jade`)
 }

 // Area 3+ bounty reward reverts to prior {jade:10}; Area 1 is {}, Area 2 is {jade:100}
 assert.deepEqual(bountyReward(1),{})
 assert.deepEqual(bountyReward(2),{jade:100})
 assert.deepEqual(bountyReward(3),{jade:10})
 assert.deepEqual(bountyReward(4),{jade:10})

 // Out-of-scope landQuestPay IDs (>118) removed; in-scope <=118 retained
 assert.deepEqual(landQuestPay(118),{wood:1000,food:1000,iron:1000})
 for(const id of [119,120,121,122,128,130,136,143,150,156,163,170,177]){
  assert.equal(landQuestPay(id),undefined,`Out-of-scope quest ${id} must not have fabricated landQuestPay`)
 }

 // Out-of-scope buildQuest (index 23..31) & Area 4 flag (130) grant zero resources
 const post118=start()
 post118.step=story.length
 openStory(post118)
 post118.levels.castle=8
 post118.campaign.opened=11
 post118.campaign.cleared=11
 post118.stock.coin=5000;post118.stock.wood=5000
 post118.land.done.push(127)
 for(let idx=23;idx<buildings.length;idx++){
  const before={...post118.stock}
  assert.ok(develop(post118,idx,'修建'))
  assert.equal(post118.stock.coin,before.coin-50)
  assert.equal(post118.stock.wood,before.wood-20)
  const afterPay={...post118.stock}
  assert.ok(confirmDistrictBuild(post118,idx))
  assert.deepEqual(post118.stock,afterPay,`Building ${idx} confirm must not pay fabricated quest reward`)
 }
 const flag4Cursor=beats.findIndex(b=>b.id===130)
 post118.land.cursor=flag4Cursor
 post118.scene='city'
 const beforeFlag4={...post118.stock}
 assert.ok(landAct(post118,flag4Cursor))
 assert.deepEqual(post118.stock,beforeFlag4,'Area 4 flag (130) must not grant fabricated resources')
 assert.ok(post118.land.members.includes(151),'Area 4 flag must still recruit actor 151')
 assert.ok(post118.land.seals.includes(4))

 // Camp cap and rates remain intact
 const campState=start()
 campState.step=story.length
 openStory(campState)
 campState.land.seals=[1,2]
 campState.land.camp=[13,14]
 assert.equal(idleMinutes(campState),571)
 assert.deepEqual(campRate,{food:1643,wood:1643,iron:1310,experience:2590})
}

// =========================================================================
// 2. Legacy Save Compatibility (pre-rebalance prior saves before quest 117)
// =========================================================================
function makeLegacySave(atQuestId,{castle=4,won=[0,1,2,3,4,5,6,7,8,9,10],stock={coin:3320,food:5260,wood:4820,iron:2400,herb:10,jade:168}}={}){
 const s=start()
 delete s.economy
 s.step=story.length
 s.scene='city'
 s.dialogue=''
 s.levels={castle,prison:2,mill:2,farm:2,house:0}
 s.assigned={mill:true,farm:true}
 s.stock={...stock}
 s.artisans=1
 const cursor=beats.findIndex(b=>b.id===atQuestId)
 assert.ok(cursor>=0,`Missing beat ${atQuestId}`)
 const done=beats.slice(0,cursor).filter(b=>b.id&&!b.part).map(b=>b.id)
 s.campaign.opened=won.some(i=>i>=5)?2:won.length?1:0
 s.campaign.cleared=won.includes(10)?2:won.includes(4)?1:0
 s.campaign.won=[...won]
 s.campaign.fixed=[0,3,4,5,6,10,15,18,1,21,22].filter(i=>i!==22||atQuestId>107)
 s.campaign.levels={0:2,3:1,4:2,5:1,6:3,10:1,15:1,18:1,1:1,21:1,...(atQuestId>107?{22:1}:{})}
 s.campaign.workers=[0,3,4,5,15,18,1,21]
 s.land={
  active:true,cursor,hall:'east',done,counts:{},opened:[],seconds:['mill','farm','0','4'],
  members:[170,142,153],credentials:0,prisoners:[133,166],seals:atQuestId>109?[1,2]:atQuestId>99?[1]:[],
  bounties:[1,2],rewards:[1,2],trained:[2,0,0],camp:atQuestId>111?[13,14]:[],wounded:0,
  deskCoin:320,
 }
 s.step=story.length+done.length
 return copy(s)
}

// 2A. Legacy save loaded right at beat 117 (HQ 4->5): preserves stock, no load grants, passes 117
{
 let legacy=makeLegacySave(117)
 const rawStock=copy(legacy.stock)
 assert.equal(legacy.economy,undefined)
 assert.equal(isLegacyEconomy(legacy),true)
 // Read-only check must not mutate state
 assert.equal(legacy.economy,undefined)
 assert.deepEqual(price(legacy,'castle'),{wood:120,food:80,coin:400})

 // First load stamps economy=1 without modifying stock or deskCoin
 openStory(legacy);syncLand(legacy)
 assert.equal(legacy.economy,1)
 assert.deepEqual(legacy.stock,rawStock,'Load must not grant or alter stock')
 assert.equal(legacy.land.deskCoin,320,'Uncollected deskCoin must stay for manual pickup')
 assert.equal(legacy.land.paid,undefined,'Must not retroactively pay old quests')

 // Repeated reloads/refreshes are 100% idempotent and never hand out resources
 for(let r=0;r<3;r++){
  const before=JSON.stringify(legacy)
  legacy=JSON.parse(before)
  openStory(legacy);syncLand(legacy)
  assert.equal(JSON.stringify(legacy),before,`Reload #${r+1} mutated legacy save`)
  assert.deepEqual(legacy.stock,rawStock)
 }

 // Order HQ 4->5 pays exact prior bill {wood:120, food:80, coin:400}, requires manual confirm
 assert.ok(order(legacy,'castle').startsWith('已开工'))
 assert.equal(legacy.stock.wood,rawStock.wood-120)
 assert.equal(legacy.stock.food,rawStock.food-80)
 assert.equal(legacy.stock.coin,rawStock.coin-400)
 assert.equal(legacy.levels.castle,4)

 // Reload while construction is in progress & when finished (left=0) preserves paid order
 tick(legacy,20)
 legacy=copy(legacy);openStory(legacy);syncLand(legacy)
 assert.equal(legacy.order?.lot,'castle')
 assert.equal(legacy.levels.castle,4)
 tick(legacy,legacy.order.left+.01)
 legacy=copy(legacy);openStory(legacy);syncLand(legacy)
 assert.equal(legacy.order?.left,0)
 assert.equal(legacy.levels.castle,4,'Finished paid order must wait for manual confirm')
 const preConfirm=copy(legacy.stock)
 assert.ok(confirmBuild(legacy,'castle'))
 assert.equal(legacy.levels.castle,5)
 assert.deepEqual(legacy.stock,preConfirm,'HQ 4->5 confirm must not grant surprise resources')
 assert.equal(confirmBuild(legacy,'castle'),'','Double-confirm must fail')

 // After reaching HQ 5, post-118 wall HQ 5->6 is visible at 92,700 wood & food
 assert.deepEqual(price(legacy,'castle'),{food:92700,wood:92700})
 // Manual desk pickup still works normally once in prison and cannot double-collect
 legacy.scene='prison'
 legacy.pos=[...cashDesk]
 const deskBefore=legacy.land.deskCoin
 assert.ok(deskBefore>=320)
 assert.equal(takeCash(legacy,legacy.pos),deskBefore)
 assert.equal(takeCash(legacy,legacy.pos),0)
}

// 2B. Durability: legacy save loaded at beat 107 receives grantOnce(107) & grantOnce(111),
//     populates land.paid, reloads multiple times, and STILL remembers economy=1 at beat 117!
{
 let legacy=makeLegacySave(107,{stock:{coin:2200,food:4800,wood:4400,iron:2100,herb:10,jade:158}})
 assert.equal(legacy.economy,undefined)
 assert.equal(legacy.land.paid,undefined)

 // Even if develop + confirmDistrictBuild (grantOnce 107) runs BEFORE syncLand, economy=1 is locked first!
 assert.ok(develop(legacy,22,'修建'))
 assert.ok(confirmDistrictBuild(legacy,22))
 assert.equal(legacy.economy,1,'grantOnce must lock economy=1 before mutating land.paid')
 assert.deepEqual(legacy.land.paid,[107])

 // Reload after land.paid is non-empty!
 legacy=copy(legacy);openStory(legacy);syncLand(legacy)
 assert.equal(legacy.economy,1,'Reload with non-empty land.paid must keep economy=1')
 assert.equal(isLegacyEconomy(legacy),true)

 // Grant 111 as well and reload again -> still economy=1, no double-pay
 assert.equal(grantOnce(legacy,111),true)
 const stockAfter111=copy(legacy.stock)
 assert.equal(grantOnce(legacy,111),false,'grantOnce(111) must not double-pay')
 legacy=copy(legacy);openStory(legacy);syncLand(legacy)
 assert.deepEqual(legacy.stock,stockAfter111)
 assert.equal(legacy.economy,1)

 // Arriving at beat 117 with ~5200 food / ~4800 wood still uses prior cost and never deadlocks
 legacy.land.cursor=beats.findIndex(b=>b.id===117)
 assert.deepEqual(price(legacy,'castle'),{wood:120,food:80,coin:400})
 assert.ok(order(legacy,'castle').startsWith('已开工'))
}

// 2C. Already-paid order & ready district & uncollected workshop stockpile preserved on legacy load
{
 let legacy=makeLegacySave(117)
 legacy.order={lot:'castle',time:60,left:0}
 legacy.campaign.ready=[6]
 legacy.stockpile.mill=350
 const beforeStock=copy(legacy.stock)
 openStory(legacy);syncLand(legacy)
 assert.equal(legacy.economy,1)
 assert.deepEqual(legacy.stock,beforeStock)
 assert.deepEqual(legacy.order,{lot:'castle',time:60,left:0})
 assert.deepEqual(legacy.campaign.ready,[6])
 assert.equal(legacy.stockpile.mill,350)
 // Manual confirms settle without charging again
 assert.ok(confirmDistrictBuild(legacy,6))
 assert.equal(legacy.campaign.levels[6],4)
 assert.ok(confirmBuild(legacy,'castle'))
 assert.equal(legacy.levels.castle,5)
 assert.deepEqual(legacy.stock,beforeStock)
 assert.ok(collect(legacy,'mill').includes('+350'))
 assert.equal(legacy.stock.wood,beforeStock.wood+350)
}

// 2D. Pre-53 prior save (no missed Area 1-2 payouts) classifies as calibrated (economy=2)
{
 const early=makeLegacySave(45,{castle:2,won:[],stock:{coin:900,food:2300,wood:1850,iron:800,herb:10,jade:20}})
 assert.equal(isLegacyEconomy(early),false)
 openStory(early);syncLand(early)
 assert.equal(early.economy,2)
 early.levels.castle=4
 assert.deepEqual(price(early,'castle'),{food:17200,wood:17200})
}

// 2E. Economy-branch initial save (no economy field, but land.paid populated) classifies as calibrated (economy=2)
{
 const v2Initial=makeLegacySave(117,{stock:{coin:2700,food:58000,wood:51000,iron:20000,herb:20,jade:775}})
 v2Initial.land.paid=[53,57,84,86,87,88,90,91,92,98,99,107,111]
 assert.equal(isLegacyEconomy(v2Initial),false)
 openStory(v2Initial);syncLand(v2Initial)
 assert.equal(v2Initial.economy,2)
 assert.deepEqual(price(v2Initial,'castle'),{food:17200,wood:17200})
}

// 2F. Brand-new save (economy=2) keeps full upgrade pressure even when stock is low before 117
{
 const fresh=start()
 fresh.step=story.length
 openStory(fresh)
 fresh.scene='city'
 fresh.levels.castle=4
 fresh.campaign.levels[6]=3
 fresh.land.cursor=beats.findIndex(b=>b.id===117)
 fresh.stock={coin:3500,food:4500,wood:4500,iron:2000,herb:10,jade:200}
 assert.equal(fresh.economy,2)
 assert.equal(isLegacyEconomy(fresh),false)
 assert.deepEqual(price(fresh,'castle'),{food:17200,wood:17200})
 assert.equal(order(fresh,'castle'),'物资不足，先在城里收一批')
 assert.equal(fresh.order,null)
 // Reloading never relaxes a new save into legacy
 const reloaded=copy(fresh);openStory(reloaded);syncLand(reloaded)
 assert.equal(reloaded.economy,2)
 assert.deepEqual(price(reloaded,'castle'),{food:17200,wood:17200})
}

// 2G. Explicit syncEconomy check on ancient pre-land save that already cleared Area 1 in prior
{
 const preLand=start()
 delete preLand.economy
 preLand.step=story.length
 preLand.levels.castle=3
 preLand.campaign.opened=1;preLand.campaign.cleared=1;preLand.campaign.won=[0,1,3,4]
 preLand.stock={coin:1200,food:4100,wood:3800,iron:1500,herb:10,jade:80}
 assert.equal(syncEconomy(preLand),1)
 openStory(preLand);syncLand(preLand)
 assert.equal(preLand.economy,1)
 preLand.levels.castle=4
 assert.deepEqual(price(preLand,'castle'),{wood:120,food:80,coin:400})
}

console.log('PASS economy scope narrowing & legacy save compatibility')
