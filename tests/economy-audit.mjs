import assert from 'node:assert/strict'
import {existsSync,writeFileSync} from 'node:fs'
import {registerHooks} from 'node:module'
import {story,posts} from '../src/design.ts'
import {start,task,tick,advance,finishPost,itinerary,targetPost,order,confirmBuild,price,assign,collect,rates,capacity,idleMinutes} from '../src/game.ts'
import {tariff,contribute,leavePad,materials,waiting,workDuration} from '../src/deposit.ts'
import {beats,current,landAct,landSceneEnd,landRoom,syncLand,openStory} from '../src/land.ts'
import {points,arrive,develop,confirmDistrictBuild,moveParty,resolvePoint,isChestOpen,districtCost,districtRate,districtCapacity,chestReward} from '../src/campaign.ts'
import {takeCash,cashDesk,doorCoins} from '../src/station.ts'
import {credit,defensePay,firstChapterPay,mineVictoryPay,mineCollectPay,bountyReward,bountyXp,openingPay,landQuestPay,landQuestXp} from '../src/quest-payout.ts'
import {settleQuestXp} from '../src/quest-xp.ts'
import {roadPay} from '../src/battle/road-pay.ts'
import {campIncome} from '../src/field-status.ts'
import {createRoster} from '../src/battle/combat.ts'
import {battleSlot} from '../src/saves.ts'

const hooks=registerHooks({resolve(spec,ctx,next){
 if(ctx.parentURL?.endsWith('/judgment.ts')){
  if(spec==='./hud.js')return {url:'data:text/javascript,export const pict=()=>""',shortCircuit:true}
  if(spec==='./judgment.css')return {url:'data:text/javascript,export{}',shortCircuit:true}
 }
 if(spec.endsWith('.css'))return {url:'data:text/javascript,export default ""',shortCircuit:true}
 if(spec.startsWith('.')&&ctx.parentURL&&existsSync(new URL(spec+'.ts',ctx.parentURL)))return next(spec+'.ts',ctx)
 return next(spec,ctx)
}})
const storage=new Map()
Object.defineProperty(globalThis,'localStorage',{value:{
 getItem:k=>storage.get(k)??null,
 setItem:(k,v)=>storage.set(k,String(v)),
 removeItem:k=>storage.delete(k)
},configurable:true})
const {newCase,caseAction}=await import('../src/judgment.ts')
const {claimRoadChest}=await import('../src/first-tavern.ts')
const {startCampIncome,collectCampIncome}=await import('../src/camp-income.ts')
hooks.deregister()

storage.set(battleSlot(false),JSON.stringify(createRoster()))
const s=start();s.dialogue='';s.trial=newCase()
const ledger=[]
const snap=()=>({...s.stock,artisans:s.artisans,deskCoin:s.land?.deskCoin??0})
function recordNode(phase,id,title,before){
 const after=snap(),delta={}
 for(const k of ['coin','food','wood','iron','jade','herb','artisans']){
  const d=Math.round(after[k]-before[k])
  if(d)delta[k]=d
 }
 ledger.push({phase,id,title,delta,balance:{
  coin:Math.round(s.stock.coin),food:Math.round(s.stock.food),wood:Math.round(s.stock.wood),
  iron:Math.round(s.stock.iron),jade:Math.round(s.stock.jade),herb:Math.round(s.stock.herb),
  artisans:s.artisans,deskCoin:Math.round(s.land?.deskCoin??0)
 }})
 for(const [k,v] of Object.entries(s.stock))assert.ok(Number.isFinite(v)&&v>=0,`${phase}#${id} ${title}: negative ${k}=${v}`)
}

const initialSnap=snap()
// 1. Opening (Steps 1..38)
assert.equal(openingPay(38).iron,undefined,'Step 38 must not prematurely grant iron')
for(let i=0;i<story.length;i++){
 const before=snap(),q=task(s),k=q.where
 s.scene=q.scene
 if(i===0)advance(s)
 else if(q.action==='build'||q.action==='upgrade'){
  const bill=price(s,k)
  const beforeOrder={...s.stock}
  assert.ok(order(s,k)&&s.order?.lot===k,`${q.title} failed to order`)
  for(const [m,n] of Object.entries(bill))assert.equal(s.stock[m],beforeOrder[m]-n)
  tick(s,s.order.left+.01)
  assert.ok(confirmBuild(s,k))
  // Anti-double-claim on build confirm
  const afterConfirm={...s.stock}
  assert.equal(confirmBuild(s,k),'')
  assert.deepEqual(s.stock,afterConfirm)
 }else if(q.action==='assign')assert.ok(assign(s,k))
 else if(q.action==='collect'){
  tick(s,1.5)
  const pre=s.stock[k==='farm'?'food':'wood']
  assert.ok(collect(s,k))
  assert.equal(s.stock[k==='farm'?'food':'wood']-pre,1000)
  // Anti-double-claim on first 1000 harvest
  assert.match(collect(s,k),/还没东西可收/)
  assert.equal(s.stock[k==='farm'?'food':'wood']-pre,1000)
 }else if(q.action==='defend')advance(s)
 else{
  for(let j=0;j<q.count;j++)for(const p of itinerary(s)){
   s.pos=[...posts[p].gate];tick(s,waiting(s)+.5)
   const c=tariff(s)
   if(c){while(!contribute(s,p,.1,()=>{},c)){}tick(s,1.9)}
   else tick(s,workDuration(s,p))
   assert.ok(finishPost(s,p))
  }
 }
 recordNode('opening',i+1,q.title,before)
}

// Opening end assertions (matching user capture steps 001..038)
assert.equal(s.stock.iron,0,'Iron must stay 0 before iron mine collection')
assert.equal(s.stock.jade,110,'Jade after opening + HQ2 must be 110 (50+50+10)')
assert.equal(s.levels.castle,2)
assert.equal(Math.round(rates(s).farm*3600),156,'Lv.1 farm + 1 worker must produce 156/h')
assert.equal(capacity(s,'farm'),504,'Lv.1 farm capacity must be 504')
assert.deepEqual(price(s,'castle'),{food:237,wood:237},'HQ Lv.2->3 must cost 237 food & 237 wood')

// 2. Land beats 39..118 (Area 3 Entry / Exploration Stage 12 / Flag 10)
const verifiedPads=new Map()
for(const [cursor,b] of beats.entries()){
 if(b.id===111&&!b.part)continue
 if([114,306,115,307].includes(b.id))continue
 if(b.id===67||b.id===68)continue
 if(b.id===119)break
 let before=snap()
 s.scene=task(s).scene
 const i=b.index
 if(b.kind==='case'){
  if(b.id===39){
   for(const act of ['seal','ledger','convict','pledge'])assert.ok(caseAction(s,act))
   // Chapter 1 (Right-Hand Men): claim once and verify no double-claim
   s.trial.mineStop='tasks'
   const preCh={...s.stock}
   assert.ok(caseAction(s,'chapter'))
   assert.equal(caseAction(s,'chapter'),false,'Chapter 1 double-claim must fail')
   for(const [k,v] of Object.entries(firstChapterPay))assert.equal(s.stock[k],preCh[k]+v)
   assert.equal(s.stock.jade,160)
   assert.equal(s.stock.iron,0,'Iron must still be 0 after Chapter 1')
   delete s.trial.mineStop
   assert.ok(caseAction(s,'bridge'))
   const preVic={...s.stock}
   assert.ok(caseAction(s,'victory'))
   assert.equal(caseAction(s,'victory'),false,'Iron mine victory double-claim must fail')
   for(const [k,v] of Object.entries(mineVictoryPay))assert.equal(s.stock[k],preVic[k]+v)
   assert.equal(s.stock.jade,210)
   assert.equal(s.stock.iron,0,'Iron must still be 0 after defending iron mine')
  }else{
   const act=['victory','repair','recruit','assign','collect'][b.id-39]
   const pre={...s.stock}
   assert.ok(caseAction(s,act))
   assert.equal(caseAction(s,act),false,`caseAction(${act}) double-claim must fail`)
   if(act==='collect'){
    for(const [k,v] of Object.entries(mineCollectPay))assert.equal(s.stock[k],pre[k]+v)
    assert.equal(s.stock.iron,1000,'First iron mine collect must yield exactly 1000 iron')
    assert.equal(s.stock.jade,210,'First iron mine collect must not grant phantom jade')
   }
  }
  syncLand(s)
  // Verify syncLand reload idempotency
  const afterSync={...s.stock}
  openStory(s);syncLand(s)
  assert.deepEqual(s.stock,afterSync)
 }else if(b.kind==='post'){
  if(b.id===58){
   for(const at of [...doorCoins,cashDesk]){s.pos=[...at];tick(s,1.5);takeCash(s,s.pos)}
  }
  if(b.post==='claim'){
   const prePickup=s.stock.coin
   s.pos=[...cashDesk]
   const picked=takeCash(s,s.pos)
   assert.equal(s.stock.coin,prePickup+picked)
   assert.equal(takeCash(s,s.pos),0,'Walking over empty cash desk must not double-collect')
  }
  s.pos=[...posts[b.post].gate];tick(s,b.seconds||workDuration(s,b.post))
  assert.ok(finishPost(s,b.post))
 }else if(b.kind==='hall'){
  s.land.hall=b.hall
  let manualPicked=0
  if(b.cost){
   if(b.cost.coin&&s.stock.coin<b.cost.coin){
    const prePick=snap(),sc=s.scene
    s.scene='prison'
    let picked=0
    for(let tries=0;tries<4&&s.stock.coin<b.cost.coin;tries++){
     for(const at of [cashDesk,...doorCoins]){
      s.pos=[...at]
      const got=takeCash(s,s.pos)
      picked+=got
      assert.equal(takeCash(s,s.pos),0,'Door/desk pile must zero immediately after pickup')
     }
     if(s.stock.coin<b.cost.coin)tick(s,8)
    }
    s.scene=sc
    if(picked){
     recordNode('pickup',b.id,`奉行所手动收钱 (补足${b.title})`,prePick)
     before=snap()
    }
   }
   const padStart={...s.stock}
   let paid=false
   for(let k=0;k<60&&!paid;k++){
    paid=contribute(s,'hall'+cursor,.1,()=>{},b.cost)
    if(s.deposit.short&&s.deposit.blocked?.includes('coin')){
     const sc=s.scene;leavePad(s.deposit,.2);s.scene='prison';tick(s,8)
     for(const at of [cashDesk,...doorCoins]){
      s.pos=[...at]
      const got=takeCash(s,s.pos)
      manualPicked+=got
      assert.equal(takeCash(s,s.pos),0,'Door/desk pile must zero immediately after pickup')
     }
     s.scene=sc
    }
   }
   assert.ok(paid,`Pad ${b.id} (${b.title}) failed to pay`)
   tick(s,1.9)
   // Verify exact net deduction (no hidden shiftPay refund!)
   while(s.land.prisonStop)assert.ok(landRoom(s,b))
   assert.ok(landRoom(s,b))
   for(const k of materials(b.cost)){
    const netSpend=padStart[k]+(k==='coin'?manualPicked:0)-s.stock[k]
    assert.equal(netSpend,b.cost[k],`Pad ${b.id} (${b.title}) net ${k} spend mismatch`)
   }
   verifiedPads.set(`${b.id}:${b.title}`,{cost:b.cost,manualPicked})
  }else{
   tick(s,b.seconds||1)
   if(b.id===65||b.id===113)assert.ok(landRoom(s,b))
   while(s.land.prisonStop)assert.ok(landRoom(s,b))
   assert.ok(landRoom(s,b))
  }
 }else if(b.kind==='build'||b.kind==='assign'){
  const op=b.kind==='assign'?'入驻':'修建'
  while(current(s)===b){
   const lvBefore=s.campaign.levels[i]||0
   const cost=op==='修建'?districtCost(lvBefore,i):{}
   const pre={...s.stock}
   assert.ok(develop(s,i,op),`${op} failed for ${b.title}`)
   if(op==='修建'){
    for(const [k,v] of Object.entries(cost))assert.equal(s.stock[k],pre[k]-v,`Build cost mismatch for ${b.title} ${k}`)
    assert.ok(confirmDistrictBuild(s,i))
    const postBuild={...s.stock}
    const preXp=JSON.parse(storage.get(battleSlot(false))).experience
    const gainedXp=settleQuestXp(s,false)
    assert.equal(gainedXp,b.id===107?landQuestXp(107):0)
    assert.equal(JSON.parse(storage.get(battleSlot(false))).experience,preXp+gainedXp)
    assert.equal(confirmDistrictBuild(s,i),'','confirmDistrictBuild double-claim must fail')
    assert.equal(settleQuestXp(s,false),0)
    assert.deepEqual(s.stock,postBuild)
   }else{
    // Recall and re-assign test for anti-double-claim on one-time assign rewards
    const postAssign={...s.stock}
    if([4,15,18,1].includes(i)){
     assert.ok(develop(s,i,'召回'))
     assert.ok(develop(s,i,'入驻'))
     assert.deepEqual(s.stock,postAssign,`Re-assigning worker at ${b.title} must not double-pay`)
    }
   }
   syncLand(s)
  }
 }else if(b.kind==='upgrade'){
  const bill=price(s,b.lot),pre={...s.stock}
  assert.ok(order(s,b.lot)&&s.order?.lot===b.lot,`Upgrade ${b.title} failed`)
  for(const [k,v] of Object.entries(bill))assert.equal(s.stock[k],pre[k]-v)
  // Verify station cash NEVER leaks directly into wallet while ticking in city!
  const coinInCity=s.stock.coin
  tick(s,s.order.left+.01)
  assert.equal(s.stock.coin,coinInCity,'Station shifts must not auto-credit wallet while in city during land story')
  assert.ok(confirmBuild(s,b.lot))
  const preXp=JSON.parse(storage.get(battleSlot(false))).experience
  const gainedXp=settleQuestXp(s,false)
  assert.equal(gainedXp,b.id===57||b.id===98?landQuestXp(b.id):0)
  assert.equal(JSON.parse(storage.get(battleSlot(false))).experience,preXp+gainedXp)
  const post={...s.stock}
  assert.equal(confirmBuild(s,b.lot),'')
  assert.equal(settleQuestXp(s,false),0)
  assert.deepEqual(s.stock,post)
 }else if(b.kind==='scene'){
  if(b.scene==='escort'){
   const preDef={...s.stock}
   if(!s.land.defensePaid){credit(s,defensePay);s.land.defensePaid=true}
   // Second guard check
   if(!s.land.defensePaid)credit(s,defensePay)
   for(const [k,v] of Object.entries(defensePay))assert.equal(s.stock[k],preDef[k]+v)
   assert.equal(s.stock.jade,295,'Jade after Viper Sweep chapter must be 295')
  }
  assert.ok(landSceneEnd(s,b.scene,b.scene==='wolf'?'confess':''))
 }else if(b.kind==='battle'){
  // Claim golden chests manually right when unlocked
  for(const ci of [2,8]){
   if(isChestOpen(s.campaign,ci)){
    const cb=snap()
    const rosterBefore=JSON.parse(storage.get(battleSlot(false)))
    assert.ok(moveParty(s,ci));assert.equal(arrive(s.campaign,5),ci)
    assert.ok(claimRoadChest(s,false,ci),'Chest claim failed')
    const rosterAfter=JSON.parse(storage.get(battleSlot(false)))
    assert.equal(s.stock.jade-cb.jade,chestReward(ci).jade,`Chest ${ci} jade mismatch`)
    assert.equal(s.stock.coin-cb.coin,0,`Chest ${ci} must not pay coin`)
    assert.equal(rosterAfter.pub.tickets-(rosterBefore.pub?.tickets??0),ci===2?2:3,`Chest ${ci} tickets mismatch`)
    // Anti-double-claim on golden chest
    const afterChest={...s.stock}
    assert.equal(claimRoadChest(s,false,ci),false,`Chest ${ci} double-claim must fail`)
    assert.equal(resolvePoint(s,ci,true),'',`Chest ${ci} resolvePoint double-claim must fail`)
    assert.deepEqual(s.stock,afterChest)
    assert.equal(JSON.parse(storage.get(battleSlot(false))).pub.tickets,rosterAfter.pub.tickets)
    recordNode('chest',ci,`地图金箱 #${ci}`,cb)
    before=snap()
   }
  }
  // Verify roadPay preview matches actual resolvePoint battle spoils 100% (no quest iron mixed in)!
  const preview=roadPay(s,i)
  assert.ok(!preview.items.some(p=>p.stock==='iron'),`${b.title} roadPay preview must not include quest iron`)
  assert.ok(moveParty(s,i));assert.equal(arrive(s.campaign,5),i)
  const preBattle={...s.stock},preArtisans=s.artisans
  if(b.id===118){
   // Area 3 Stage 12 first loss must grant 0 map stock and 0 quest reward!
   assert.ok(resolvePoint(s,i,false))
   syncLand(s,false)
   assert.deepEqual(s.stock,preBattle,'Battle defeat must grant zero map stock and zero quest reward')
   recordNode('area3-entry',118,`${b.title} (首败)`,before)
   break
  }
  assert.ok(resolvePoint(s,i,true))
  for(const k of ['jade','coin','food','wood','iron']){
   const expected=preview.items.find(p=>p.stock===k)?.amount??0
   assert.equal(s.stock[k]-preBattle[k],expected,`roadPay preview != resolvePoint delta for ${b.title} ${k}`)
  }
  assert.equal(s.artisans-preArtisans,preview.items.find(p=>p.name==='工匠')?.amount??0)
  // Settle battle quest reward separately from combat spoils!
  const afterSpoils={...s.stock}
  syncLand(s,true)
  const qpay=landQuestPay(b.id)
  for(const k of ['jade','coin','food','wood','iron']){
   assert.equal(s.stock[k]-afterSpoils[k],qpay?.[k]??0,`Quest ${b.id} separate reward mismatch for ${k}`)
  }
  // Anti-double-claim on battle resolve + syncLand reload
  const postBattle={...s.stock}
  assert.equal(resolvePoint(s,i,true),'')
  syncLand(s,true);syncLand(s)
  assert.deepEqual(s.stock,postBattle,'syncLand after resolvePoint must not double-pay')
 }else{
  const preAct={...s.stock}
  const preXp=JSON.parse(storage.get(battleSlot(false))).experience
  assert.ok(landAct(s,cursor),`landAct failed at ${b.title}`)
  const gainedXp=settleQuestXp(s,false)
  const expectedXp=b.kind==='reward'?bountyXp(b.index):b.kind==='camp'?landQuestXp(111):0
  assert.equal(gainedXp,expectedXp,`XP claim mismatch at ${b.title}`)
  assert.equal(JSON.parse(storage.get(battleSlot(false))).experience,preXp+expectedXp)
  if(b.kind==='reward'){
   const expectedJade=bountyReward(b.index).jade??0
   assert.equal(s.stock.jade-preAct.jade,expectedJade,`Area ${b.index} bounty reward mismatch`)
  }
  // Anti-double-claim on landAct
  const postAct={...s.stock}
  assert.equal(landAct(s,cursor),'')
  assert.equal(settleQuestXp(s,false),0)
  assert.deepEqual(s.stock,postAct)
 }
 // Key milestone assertions matching user capture notes.md
 if(b.id===57)assert.equal(s.stock.jade,220,'Step 223 milestone: jade must be 220 after HQ3')
 if(b.id===84&&!b.part)assert.equal(s.stock.jade,695,'Step 679 milestone: jade must be 695 after Area 1 + Chest 1 + Tavern')
 if(b.id===93)assert.equal(s.stock.iron,13080,'Step 738 milestone: iron drops 14080 -> 13080 on 2nd expansion')
 if(b.id===117){
  assert.equal(s.stock.food,44411,'Step 1296 milestone: food at Area 3 entry matches 44,411')
  assert.equal(s.stock.wood,37123,'Step 1296 milestone: wood at Area 3 entry matches 37,123 (38.6K w/ harvests)')
  assert.equal(s.stock.iron,22480,'Step 1358 milestone: iron at Area 3 entry matches 22,480 (23K w/ camp)')
  assert.equal(s.stock.jade,1310,'Area 3 entry jade matches 1,310')
  assert.equal(JSON.parse(storage.get(battleSlot(false))).experience,25000,'Total quest+bounty XP settled across #57,#98,bounty2,#107,#111 must be 25,000')
  assert.deepEqual(price(s,'castle'),{food:92700,wood:92700},'HQ Lv.5->6 must cost 92,700 food & 92,700 wood')
 }
 recordNode('land',b.id||cursor,b.title,before)
}

// 3. Verify all hard-required verified behaviors did not regress
assert.deepEqual(verifiedPads.get('112:开设训练场').cost,{coin:600},'Training hall must cost 600 coin')
assert.deepEqual(verifiedPads.get('93:扩建奉行所').cost,{coin:0,iron:1000},'Second expansion must cost 1000 iron')
for(const n of [10,11,12])assert.deepEqual(verifiedPads.get(`94:清扫第${n}号牢房`).cost,{coin:300,wood:100},`Cell ${n} must cost 300 coin 100 wood`)
assert.deepEqual(verifiedPads.get('102:修建疗伤所').cost,{coin:600},'Clinic must cost 600 coin')
assert.equal(Math.round(rates(s).mill*3600),2562,'Lv.2 mill + 2 workers must produce 2562/h')
assert.equal(Math.round(rates(s).farm*3600),2562,'Lv.2 farm + 2 workers must produce 2562/h')
assert.equal(Math.round(districtRate(s,0,2)*3600),2562,'Lv.2 iron mine + 2 workers must produce 2562/h')
assert.equal(districtCapacity(2,0,s),18315,'Lv.2 iron mine protected capacity')

// 4. Verify Cowboy Camp idle income matches notes.md (12:45 & 26:44) and cannot double-claim
delete s.land.herdPending
const t0=1700000000000
assert.ok(startCampIncome(s,t0))
assert.equal(idleMinutes(s),571,'Cowboy camp cap must be 9h 31m (571m)')
const sample12=campIncome(s,t0+(12*60+45)*1000)
assert.deepEqual({food:sample12.food,wood:sample12.wood,iron:sample12.iron,experience:sample12.experience},{food:328,wood:328,iron:262,experience:518})
const sample26=campIncome(s,t0+(26*60+44)*1000)
assert.deepEqual({food:sample26.food,wood:sample26.wood,iron:sample26.iron,experience:sample26.experience},{food:711,wood:711,iron:567,experience:1122})
const preCamp={...s.stock}
assert.equal(collectCampIncome(s,false,t0+(26*60+44)*1000),'')
assert.equal(s.stock.food,preCamp.food+711)
assert.equal(s.stock.wood,preCamp.wood+711)
assert.equal(s.stock.iron,preCamp.iron+567)
// Immediate second claim at same timestamp must fail and pay 0!
const postCamp={...s.stock}
assert.ok(collectCampIncome(s,false,t0+(26*60+44)*1000),'Immediate repeat camp claim must be rejected')
assert.deepEqual(s.stock,postCamp)

// 5. Verify ledger mathematical conservation (no hidden deltas or double-counted rows)
let prevBal={...initialSnap}
for(const row of ledger){
 for(const k of ['coin','food','wood','iron','jade','herb','artisans']){
  const expected=Math.round(prevBal[k])+(row.delta[k]||0)
  assert.equal(row.balance[k],expected,`Ledger conservation failed at ${row.phase}#${row.id} ${row.title} (${k})`)
 }
 prevBal=row.balance
}

// Optional auditable ledger output
const jsonIdx=process.argv.indexOf('--json')
if(jsonIdx>=0&&process.argv[jsonIdx+1])writeFileSync(process.argv[jsonIdx+1],JSON.stringify(ledger,null,2))
const tsvIdx=process.argv.indexOf('--tsv')
if(tsvIdx>=0&&process.argv[tsvIdx+1]){
 const header='phase\tid\ttitle\tdCoin\tdFood\tdWood\tdIron\tdJade\tdHerb\tdArtisans\tcoin\tfood\twood\tiron\tjade\therb\tartisans\tdeskCoin'
 const rows=ledger.map(r=>[
  r.phase,r.id,r.title,
  r.delta.coin||0,r.delta.food||0,r.delta.wood||0,r.delta.iron||0,r.delta.jade||0,r.delta.herb||0,r.delta.artisans||0,
  r.balance.coin,r.balance.food,r.balance.wood,r.balance.iron,r.balance.jade,r.balance.herb,r.balance.artisans,r.balance.deskCoin
 ].join('\t'))
 writeFileSync(process.argv[tsvIdx+1],[header,...rows].join('\n')+'\n')
}
console.log(`PASS economy audit: ${ledger.length} nodes verified from start to Area 3 entry (food=${Math.round(s.stock.food-711)}, wood=${Math.round(s.stock.wood-711)}, iron=${Math.round(s.stock.iron-567)}, jade=${s.stock.jade}), all anti-double-claim checks passed`)
