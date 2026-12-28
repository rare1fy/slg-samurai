// Run the actual growth plugin on a disposable roster, as in the offline bundle.
import assert from 'node:assert/strict'
import {registerHooks,stripTypeScriptTypes} from 'node:module'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {combat} from '../art/edo-ui/runtime/growth-plugin.mjs'
import {init} from '../art/edo-ui/runtime/progression.mjs'

const source=pathToFileURL('src/battle/combat.ts')
const hook=registerHooks({load(url,ctx,next){
 if(url!==source.href)return next(url,ctx)
 const code=combat(readFileSync(source,'utf8'),(s,a,b)=>{
  assert.ok(s.includes(a),'Missing growth hook '+a)
  return s.replace(a,b)
 }).replace("'/art","'../../art")
 return {format:'module',source:stripTypeScriptTypes(code),shortCircuit:true}
}})
const {reward,createRoster}=await import(source)
const {roadPay,roadPrizeItems,prizeAsset}=await import('../src/battle/road-pay.ts')
const {resolvePoint,points}=await import('../src/campaign.ts')
const {demonstration,start}=await import('../src/game.ts')
const {beats,openStory,syncLand}=await import('../src/land.ts')
const {landQuestPay}=await import('../src/quest-payout.ts')
const {prepareRoad}=await import('../src/battle/road.ts')
hook.deregister()

const expectedXp={0:5000,1:6500,3:8000,4:9500,5:11000,6:12500,7:14000,9:15500,10:17000,11:18000,12:18500,13:20000,14:21500}
const expectedRss={0:1700,1:2200,3:2700,4:3200,5:3700,6:4200,7:4700,9:5200,10:5700,11:6200,12:70,13:70,14:380}

const layout=JSON.parse(readFileSync('ui/layout.json','utf8'))
for(const {area,order} of [
 {area:1,order:[0,1,3,4]},{area:1,order:[3,0,1,4]},
 {area:2,order:[7,5,6,9,10]},{area:3,order:[11,12,13,14]},
]){
 const s=demonstration(),r=init(createRoster())
 Object.assign(s.campaign,{opened:area,cleared:area-1,won:[]})
 for(const i of order){
  const p=points[i],last=i===order.at(-1)
  const before=structuredClone(s),pay=roadPay(s,i)
  assert.deepEqual(s,before)
  const options={stage:pay.stage,checkpoint:p,road:true,guided:true,boss:p.kind==='boss'}
  const preview=init(createRoster())
  preview.wins=r.wins.slice()
  const forecast=roadPrizeItems(reward(preview,options,true),pay)
  prepareRoad(r,pay.stage,true)
  const prev=structuredClone(r)
  const result=reward(r,options,true)
  const posted=structuredClone(r),rows=roadPrizeItems(result,pay,r)
  const details=items=>items.map(p=>[p.name,p.amount,p.rank,p.mark,prizeAsset(p)])
  assert.deepEqual(details(forecast),details(rows))
  assert.deepEqual(r,posted)
  assert.deepEqual(s,before)
  assert.equal(rows.length,pay.stage===12?7:i>11&&last?6:last?5:4)
  assert.equal(rows.some(p=>p.stock==='iron'),i>11&&last,'Only later area finales grant iron in combat')
  assert.equal(rows.find(p=>p.stock==='food')?.amount,expectedRss[i])
  assert.equal(rows.find(p=>p.stock==='wood')?.amount,expectedRss[i])
  for(const p of rows)assert.ok(layout.assets[prizeAsset(p)],p.name)
  assert.equal(r.experience-prev.experience,expectedXp[i],'XP must follow enemy point '+p.label)
  assert.equal(rows[0].amount,expectedXp[i])
  assert.deepEqual(result.items,[])
  assert.equal(r.books,prev.books)
  assert.deepEqual(r.pieces,prev.pieces)
  assert.deepEqual(r.wild,prev.wild)
  if(pay.stage===12){
   assert.deepEqual(r.road.shards,{3:12})
   assert.equal(r.pub.tickets,(prev.pub?.tickets??0)+1)
   const shard=rows.at(-2),ticket=rows.at(-1)
   assert.equal(shard.amount,12)
   assert.equal(shard.owned,12)
   assert.equal(shard.name,'重信碎片')
   assert.equal(shard.description,'用于城外家臣重信升星。')
   assert.equal(prizeAsset(shard),'assets/hero-face-3.webp')
   assert.equal(shard.tone,'blue')
   assert.equal(ticket.amount,1)
   assert.equal(ticket.owned,1)
   assert.equal(ticket.name,'招募券')
   assert.equal(prizeAsset(ticket),'assets/hero-slips.webp')
   assert.equal(ticket.tone,'gold')
   const repeated=roadPrizeItems(reward(r,options,true),pay,r)
   assert.ok(!repeated.some(p=>p.mark==='城外'||p.name==='招募券'))
   assert.deepEqual(r.road.shards,{3:12})
   assert.equal(r.pub.tickets,(prev.pub?.tickets??0)+1)
  }
  resolvePoint(s,i,true)
  for(const key of ['jade','coin','wood','food','iron']){
   const delta=s.stock[key]-before.stock[key]
   assert.equal(delta,rows.find(p=>p.stock===key)?.amount??0)
  }
  assert.equal(s.artisans-before.artisans,rows.find(p=>p.name==='工匠')?.amount??0)
  const after=structuredClone(s)
  resolvePoint(s,i,true)
  assert.deepEqual(s,after)
  assert.deepEqual(roadPay(s,i).items,[])
  console.log(p.label,pay.stage,rows.map(p=>p.name+'×'+p.amount).join(' '))
 }
}

// Active story route: out-of-order captures keep battle spoils separate from
// quest completion rewards (1000 food/wood/iron) while preserving exact totals.
for(const [questStart,area,order,questIds] of [
 [80,1,[3,0,1,4],[80,81,82,83]],
 [100,2,[7,5,6],[100,101,104]],
]){
 const s=start(),r=init(createRoster())
 s.step=38;openStory(s);s.scene='city';s.levels.castle=area+2
 s.campaign.opened=area;s.campaign.cleared=area-1
 s.land.cursor=beats.findIndex(b=>b.id===questStart)
 for(let step=0;step<order.length;step++){
  const i=order[step],p=points[i],qid=questIds[step]
  const pay=roadPay(s,i)
  assert.equal(pay.stage,(area===1?4:8)+step)
  assert.ok(!pay.items.some(x=>x.stock==='iron'))
  assert.equal(pay.items.find(x=>x.stock==='food')?.amount,expectedRss[i])
  const res=reward(r,{stage:pay.stage,checkpoint:p,road:true,guided:true,boss:p.kind==='boss'},true)
  assert.equal(res.xp,expectedXp[i])
  const beforeSpoils={...s.stock}
  s.campaign.party=[...p.at];s.campaign.arrival=i
  assert.ok(resolvePoint(s,i,true))
  assert.equal(s.stock.food-beforeSpoils.food,expectedRss[i])
  assert.equal(s.stock.wood-beforeSpoils.wood,expectedRss[i])
  assert.equal(s.stock.iron-beforeSpoils.iron,0)
  const afterSpoils={...s.stock}
  syncLand(s,true)
  const qpay=landQuestPay(qid)
  for(const k of ['food','wood','iron'])assert.equal(s.stock[k]-afterSpoils[k],qpay?.[k]??0)
  const afterQuest={...s.stock}
  syncLand(s,true);syncLand(s)
  assert.deepEqual(s.stock,afterQuest)
 }
}
console.log('PASS map payouts, out-of-order posts, separated quest rewards, growth drops and first-clear shards')
