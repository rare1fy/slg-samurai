import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {story, keys,sites} from '../src/design.ts'
import {start, demonstration, advance, task, order, assign, collect, tick, visible, dispatch, finishPost, free, train, pickupAt} from '../src/game.ts'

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
  tick(s,6)
  assert.equal(s.order,null)
 }else if(q.action==='assign')assign(s,k)
 else if(q.action==='collect')collect(s,k)
 else if(q.scene==='prison'){
  for(let n=0;n<q.count;n++){
   if(pickupAt(s)){
    assert.equal(finishPost(s,k),'')
    finishPost(s,pickupAt(s))
    assert(s.escorting)
   }
   finishPost(s,k)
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
tick(s,7200)
assert(s.stock.coin>coins)
assert.equal(s.stockpile.mill,160)
assert.equal(s.stockpile.farm,160)
dispatch(s,'fort');tick(s,15);assert(!s.owned.includes('fort'))
s.energy=0;dispatch(s,'rice');assert(!s.march)
tick(s,400);train(s);train(s);order(s,'house');tick(s,6)
s.formation=1
for(const k of keys(sites)){
 dispatch(s,k);assert.equal(s.march.site,k)
 const before=s.energy
 dispatch(s,'port');assert.equal(s.energy,before)
 tick(s,15);assert(s.owned.includes(k))
}
for(let i=0;i<6;i++)finishPost(s,task(s).where)
assert.equal(s.rounds,1)
const demo=demonstration()
assert(visible(demo).social&&demo.scene==='city')
assert.equal(start().step,0)
console.log('Verified 38 main quests, automation, upgrades, marching, losses, victories and repeatable patrols')
