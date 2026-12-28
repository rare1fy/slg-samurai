import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {walkRoute,floor} from '../src/path.ts'
import {story,keys,sites,posts,distance,cells} from '../src/design.ts'
import {start, demonstration, advance, task, order, confirmBuild, assign, collect, tick, visible, dispatch, finishPost, free, train, pickupAt,targetPost,itinerary} from '../src/game.ts'

const source='../slg/public/data/x21-compiled.json'
if(existsSync(source)){
 const rows=JSON.parse(readFileSync(source,'utf8')).tables.mainQuests
 for(const [i,q] of story.entries()){
  const raw=rows[i]
  assert.deepEqual([q.id,q.guide,q.hide],[raw.Id,raw.GuideTaskId,!!raw.HideOutcity])
  if(q.action!=='upgrade')assert.equal(q.count,raw.TargetValue)
 }
 console.log('Matched quest order, guide ids, target counts and scene locks against local tables')
}
assert.equal(new Set(cells.map(k=>posts[k].at.join())).size,6)
const s=start()
assert.equal(story.length,38)
assert.equal(visible(s).town,false)
assert.equal(visible(s).world,false)
assert.equal(finishPost(s,'shop'),'')
assert.equal(s.step,0)
for(let i=0;i<38;i++){
 const q=task(s)
 assert.equal(q.id,14246001+i)
 assert.equal(visible(s).town,[17,19,20,21,33,34,36,37,38].includes(i+1))
 const k=q.where
 if(q.action==='build'||q.action==='upgrade'){
  order(s,k)
  assert.equal(s.order.lot,k)
  const balance={...s.stock}
  order(s,k)
  assert.deepEqual(s.stock,balance)
  tick(s,1)
  assert.equal(s.step,i)
  assert.equal(confirmBuild(s,k),'')
  // Loading a paid construction order after two hours should reveal a hammer,
  // not upgrade the building or issue the next task before the tap.
  const restored=JSON.parse(JSON.stringify(s))
  tick(restored,7200)
  assert.equal(restored.order.left,0)
  assert.equal(restored.step,i)
  assert.equal(restored.levels[k],s.levels[k])
  const pending=structuredClone(restored)
  order(restored,k)
  assert.deepEqual(restored,pending)
  assert.ok(confirmBuild(restored,k))
  assert.equal(restored.step,i+1)
  assert.equal(restored.levels[k],s.levels[k]+1)
  const claimed=structuredClone(restored)
  assert.equal(confirmBuild(restored,k),'')
  assert.deepEqual(restored,claimed)
  tick(s,6)
  assert.equal(s.order.left,0)
  assert.equal(s.step,i)
  assert.equal(confirmBuild(s,'house'),'')
  assert.ok(confirmBuild(s,k))
  assert.equal(s.order,null)
  assert.equal(confirmBuild(s,k),'')
 }else if(q.action==='assign')assign(s,k)
 else if(q.action==='collect'){
  assert.equal(collect(s,k),'')
  tick(s,1)
  assert.equal(s.stockpile[k],1000)
  const saved=structuredClone(s)
  tick(saved,7200);assert.equal(saved.stockpile[k],1000)
  const item=k==='farm'?'food':'wood'
  const balance=s.stock[item]
  if(k==='farm'){
   const loaded=JSON.parse(JSON.stringify(s))
   // The stock bubble accepts input before the hand points at it.
   tick(loaded,.49);assert(collect(loaded,k))
   assert.equal(loaded.stock[item]-balance,1000)
   assert.match(collect(loaded,k),/还没东西可收/)
   assert.equal(loaded.stock[item]-balance,1000)
   tick(s,.5)
  }
  assert(collect(s,k))
  assert.equal(s.stock[item]-balance,1000)
 }
 else if(q.scene==='prison'){
  for(let n=0;n<q.count;n++){
   for(const post of itinerary(s)){
    assert.equal(targetPost(s),post)
    const end=posts[post].gate
    const path=walkRoute(s.pos,end)
    for(let j=1;j<path.length;j++){
     const a=path[j-1],b=path[j]
     for(let w=0;w<=100;w++){
      const pos=a.map((x,k)=>x+(b[k]-x)*w/100)
      assert(distance(pos,floor(...pos,s.step>=12))<.01,'blocked '+post+' '+pos)
     }
    }
    if(pickupAt(s))assert.equal(finishPost(s,k),'')
    s.pos=[...end]
    finishPost(s,post)
   }
   assert(!s.escorting)
  }
 }else advance(s)
 assert.equal(s.step,i+1)
 assert(Object.values(s.stock).every(n=>n>=0))
}
assert(free(s)&&visible(s).world&&!visible(s).social)
assert.equal(s.cells,6)
assert.equal(s.guards,8)
const coins=s.stock.coin
tick(s,14400)
assert(s.stock.coin>coins)
assert.equal(s.stockpile.mill,504)
assert.equal(s.stockpile.farm,504)
dispatch(s,'fort');tick(s,15);assert(!s.owned.includes('fort'))
s.energy=0;dispatch(s,'rice');assert(!s.march)
tick(s,400);train(s);train(s);order(s,'house');tick(s,6)
assert.ok(confirmBuild(s,'house'))
s.formation=1
for(const k of keys(sites)){
 dispatch(s,k);assert.equal(s.march.site,k)
 const before=s.energy
 dispatch(s,'port');assert.equal(s.energy,before)
 tick(s,15);assert(s.owned.includes(k))
}
assert.equal(task(s).id,14246039)
const demo=demonstration()
demo.owned=keys(sites)
for(let i=0;i<7;i++)finishPost(demo,task(demo).where)
assert.equal(demo.rounds,1)
assert(visible(demo).social&&demo.scene==='city')
assert.equal(start().step,0)
console.log('Verified 38 opening quests, automation, upgrades, marching, losses, victories and repeatable patrols')
