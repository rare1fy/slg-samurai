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
const {demonstration}=await import('../src/game.ts')
const {prepareRoad}=await import('../src/battle/road.ts')
hook.deregister()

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
  const options={stage:pay.stage,road:true,guided:true,boss:p.kind==='boss'}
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
  assert.equal(rows.length,last?pay.stage===12?10:9:7)
  for(const p of rows)assert.ok(layout.assets[prizeAsset(p)],p.name)
  assert.equal(r.experience-prev.experience,rows[0].amount)
  for(const item of result.items){
   const {amount,id,kind,quality}=item
   if(kind==='books')assert.equal(r.books-prev.books,amount)
   if(kind==='piece')assert.equal(r.pieces[id]-prev.pieces[id],amount)
   if(kind==='wild')assert.equal(r.wild[quality]-prev.wild[quality],amount)
  }
  if(pay.stage===12){
   assert.deepEqual(r.road.shards,{3:12})
   const shard=rows.at(-1)
   assert.equal(shard.amount,12)
   assert.equal(shard.owned,12)
   assert.equal(shard.name,'重信碎片')
   assert.equal(shard.description,'用于城外家臣重信升星。')
   assert.equal(prizeAsset(shard),'assets/hero-face-3.webp')
   assert.equal(shard.tone,'blue')
   const repeated=roadPrizeItems(reward(r,options,true),pay,r)
   assert.ok(!repeated.some(p=>p.mark==='城外'))
   assert.deepEqual(r.road.shards,{3:12})
  }
  resolvePoint(s,i,true)
  for(const key of ['coin','wood','food','iron']){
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
console.log('PASS map payouts, out-of-order posts, growth drops and first-clear shards')
