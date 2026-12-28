// Isolated state checks. The normal-speed touch run lives in gate-natural.mjs.
import assert from 'node:assert/strict'
import {story} from '../src/design.ts'
import {start,buildTime,castlePrerequisites} from '../src/game.ts'
import {beats,openStory,syncLand,current} from '../src/land.ts'
import {districtCost,develop,confirmDistrictBuild,guidedGateTime} from '../src/campaign.ts'
import {hirePad,officeRoute,officeStart,walkOffice,recordSeat} from '../src/report-office.ts'

function arrive(){
 const s=start()
 s.step=story.length
 openStory(s)
 s.land.cursor=beats.findIndex(b=>b.id===56)
 s.campaign.cleared=1
 s.levels.castle=2
 s.stock.iron=500;s.stock.wood=500
 assert.equal(current(s).index,6)
 return s
}

const s=arrive(),money={...s.stock}
assert.equal(buildTime(s,'castle'),7)
syncLand(s)
syncLand(s)
assert.deepEqual(s.campaign.fixed,[6])
assert.equal(s.campaign.levels[6],1)
assert.deepEqual(s.stock,money)
assert.equal(guidedGateTime(s,6),5)
assert.equal(guidedGateTime(s,5),0)
const cost=districtCost(1,6)
assert.deepEqual(cost,{iron:160,wood:320})
assert.ok(develop(s,6,'修建'))
const paid={...s.stock}
assert.equal(paid.iron,money.iron-cost.iron)
assert.equal(paid.wood,money.wood-cost.wood)
assert.equal(develop(s,6,'修建'),'')
assert.deepEqual(s.stock,paid)
syncLand(s)
assert.equal(current(s).id,56)
assert.ok(confirmDistrictBuild(s,6))
syncLand(s)
assert.equal(current(s).id,57)
assert.deepEqual(s.campaign.fixed,[6])
assert.equal(guidedGateTime(s,6),0)
assert.equal(buildTime(s,'castle'),5)
assert.equal(castlePrerequisites(s)[0].ok,true)
s.campaign.levels[6]=1
assert.equal(castlePrerequisites(s)[0].ok,false)
s.land.active=false
assert.equal(buildTime(s,'castle'),7)
assert.equal(guidedGateTime(s,6),0)

// An old paid but unopened level-zero repair still pays out just one level.
const old=arrive()
assert.ok(develop(old,6,'修建'))
const afterRepair={...old.stock}
syncLand(old)
assert.equal(old.campaign.levels[6],undefined)
assert.equal(guidedGateTime(old,6),0)
assert.ok(confirmDistrictBuild(old,6))
syncLand(old)
assert.equal(current(old).id,56)
assert.equal(old.campaign.levels[6],1)
assert.deepEqual(old.stock,afterRepair)

const near=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<.001
for(const fps of [15,30,60,120]){
 const p=[...officeStart]
 const east=()=>walkOffice(p,4/fps,0,true)
 for(let i=0;i<fps;i++)east()
 assert.ok(p[0]>0.95&&p[0]<=1.061)
 for(const target of [recordSeat,hirePad(0),hirePad(1)]){
  const route=officeRoute(p,target)
  for(const at of route.slice(1)){
   const dx=at[0]-p[0],dz=at[1]-p[1]
   const steps=Math.max(1,Math.ceil(fps*Math.hypot(dx,dz)/4))
   for(let j=0;j<steps;j++)walkOffice(p,dx/steps,dz/steps,true)
   assert.ok(near(p,at),'dotted route clipped a desk at '+fps+' FPS '+p+' → '+at)
  }
  assert.ok(near(p,target))
 }
}
for(const id of [59,61,62]){
 const b=beats.find(item=>item.id===id)
 assert.deepEqual(b.cost,id===59?{coin:400,wood:100}:{coin:300,food:100})
}
console.log('PASS west gate migration, guided upgrades, office movement and hire costs')
