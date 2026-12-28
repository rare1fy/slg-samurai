import assert from 'node:assert/strict'
import {Skirmish,createRoster,cost,reward,meritBonus,techniqueBonus} from '../src/battle/combat.ts'
import {prepareRoad,promote,roadCap,roadLabels,roadLesson,roadLevel,roadParty,roadSave,roadTrain} from '../src/battle/road.ts'
import {battleStage,newCampaign,points} from '../src/campaign.ts'
import {Pursuit,chaseLength} from '../src/pursuit.ts'

const challenge=stage=>({stage,road:true,guided:true,boss:false,force:288,title:'城外'})
const saveAndLoad=r=>JSON.parse(JSON.stringify(roadSave(r)))

// A recruit is offered on the first visit and joins on quick deployment.
// Reopening a saved formation must retain the player's original positions.
{
 const r=prepareRoad(createRoster(),4)
 assert.deepEqual(r.slots,[3,-1,170,-1,-1])
 assert.deepEqual(prepareRoad(saveAndLoad(r),5).slots,r.slots)
 const moved=saveAndLoad(r)
 moved.road.slots=[3,-1,-1,170,-1]
 assert.deepEqual(prepareRoad(moved,6).slots,[3,-1,-1,170,-1])
 const legacy=saveAndLoad(r)
 legacy.road.slots=[3,4,-1,170,153]
 assert.deepEqual(prepareRoad(legacy,13).slots,[3,4,-1,170,153])
 assert.deepEqual(roadParty(7),[3,170])
 prepareRoad(r,8)
 assert(!r.slots.includes(4))
 prepareRoad(r,8,true)
 assert.deepEqual(r.slots,[3,4,-1,170,-1])
 prepareRoad(r,12)
 assert(!r.slots.includes(153))
 prepareRoad(r,12,true)
 assert.deepEqual(r.slots,[3,4,153,170,-1])
 r.slots=[4,3,153,170,-1]
 const save=saveAndLoad(r)
 assert.deepEqual(save.slots,[4,3,-1,-1,-1])
 assert.deepEqual(save.road.slots,r.slots)
 assert.deepEqual(prepareRoad(save,12).slots,r.slots)
 assert.deepEqual(prepareRoad(save,13).slots,r.slots)
 // Discard duplicates and the temporary rider, then fill missing members.
 save.road.slots=[3,3,137,170,-1]
 assert.deepEqual(prepareRoad(save,13).slots,[3,4,153,170,-1])
 assert.deepEqual(prepareRoad(save,7).slots,[3,-1,-1,170,-1])
}

// Only the four introductory lessons subsidise missing experience.
{
 const r=prepareRoad(createRoster(),4)
 r.experience=0
 for(const [stage,id,target] of [[4,3,5],[5,170,6],[6,3,8],[7,170,10]]){
  const o=challenge(stage)
  let tuition=0
  for(let n=roadLevel(r,id);n<target;n++)tuition+=cost(n)
  assert.deepEqual(roadLesson(r,o),{id,level:target,tuition,subsidy:tuition})
  assert.equal(roadTrain(r,o,id===3?170:3),false)
  while(roadLevel(r,id)<target){
   const before=roadLevel(r,id)
   assert(roadTrain(r,o,id))
   assert.equal(roadLevel(r,id),before+1)
   assert.equal(r.experience,0)
  }
  assert.equal(roadLesson(r,o),undefined)
  assert.equal(roadTrain(r,o,id),false)
 }
 assert.deepEqual([7,8,12,13].map(roadCap),[10,15,15,25])
 r.experience=cost(10)
 assert.equal(roadTrain(r,challenge(7),170),false)
 assert.equal(roadTrain(r,challenge(8),153),false)
 assert(roadTrain(r,challenge(8),170))
 assert.equal(roadLevel(r,170),11)
 assert.equal(r.experience,0)
}

// The wolf's shards are a first-clear award. Six marks unlock the first
// technique bonus, and the next mark costs an additional shard.
{
 const r=prepareRoad(createRoster(),12,true),o=challenge(12)
 assert.equal(promote(r,137),false)
 assert.equal(promote(r,3),false)
 const base=roadLabels(r,o,3)
 reward(r,o,true);reward(r,o,true)
 assert.deepEqual(r.road.shards,{3:12})
 for(let n=1;n<=6;n++)assert(promote(r,3))
 assert.equal(r.road.shards[3],0)
 assert.equal(meritBonus(r,3),1.48)
 assert.equal(techniqueBonus(r,3),1.4)
 const upgraded=roadLabels(r,o,3)
 assert.equal(upgraded.hp,Math.round(base.hp*1.48))
 assert.equal(upgraded.atk,Math.round(base.atk*1.48))
 r.road.shards[3]=2
 assert.equal(promote(r,3),false)
 assert.equal(r.road.shards[3],2)
 r.road.shards[3]++
 assert(promote(r,3))
 assert.equal(r.road.shards[3],0)
 r.road.technique={3:2}
 const loaded=prepareRoad(saveAndLoad(r),13)
 assert.deepEqual(loaded.road.marks,{3:7})
 assert.equal(techniqueBonus(loaded,3),1.48)
 const unit=new Skirmish(challenge(13),loaded).units.find(u=>u.hero===3)
 assert.equal(unit.technique,1.48)
 loaded.road.shards[3]=200
 for(let n=7;n<30;n++)assert(promote(loaded,3))
 const leftover=loaded.road.shards[3]
 assert.equal(promote(loaded,3),false)
 assert.equal(loaded.road.shards[3],leftover)
}

// Existing saves can have received the former award, spent some of it,
// or already started the next promotion. A replay must leave them untouched.
{
 const r=prepareRoad(createRoster(),12,true)
 r.wins.push(12)
 Object.assign(r.road,{shards:{4:4},marks:{4:4},invitation:{id:153,amount:10,seen:false}})
 const loaded=prepareRoad(saveAndLoad(r),13)
 const before=structuredClone(loaded.road)
 reward(loaded,challenge(12),true)
 assert.deepEqual(loaded.road,before)
 assert(!promote(loaded,3))
 assert(promote(loaded,4))
 assert.deepEqual(loaded.road.shards,{4:2})
}

// Resolve the actual road encounter, so changing 301 back to a forced
// retreat also breaks the test even if a standalone simulation could win.
{
 const index=points.findIndex(p=>p.adventure===301)
 assert.equal(points[index].kind,'battle')
 const stage=battleStage(newCampaign(),index)
 assert.equal(stage,13)
 const o=challenge(stage),r=prepareRoad(createRoster(),stage)
 r.experience=1000000
 function train(id,target){
  for(let lv=roadLevel(r,id);lv<target;lv++){
   const xp=r.experience
   assert(roadTrain(r,o,id))
   assert.equal(roadLevel(r,id),lv+1)
   assert.equal(r.experience,xp-cost(lv))
  }
 }
 for(const id of roadParty(stage))train(id,id===153?13:15)
 assert.equal(roadTrain(r,challenge(12),170),false)
 const regular=new Skirmish(o,r)
 const enemies=sim=>sim.units.filter(u=>!u.ally)
 assert.equal(enemies(regular).length,5)
 const wagon=enemies(regular).find(u=>u.slot===3)
 assert(!wagon.front&&wagon.max>enemies(regular).find(u=>u.slot===2).max)
 regular.skip()
 assert.equal(regular.result,false)
 assert(regular.time>3.5&&regular.time<6.2,'the opening volleys should stop an undertrained squad')
 assert(enemies(regular).every(u=>u.hp>0))
 assert(regular.units.filter(u=>u.ally).every(u=>u.hp===0))
 assert.equal(reward(r,o,false).xp,0)
 assert(!r.wins.includes(stage))
 for(const id of roadParty(stage)){
  train(id,25)
  assert.equal(roadTrain(r,o,id),false)
 }
 const loaded=prepareRoad(saveAndLoad(r),stage)
 assert.equal(loaded.road.hunter,25)
 assert.equal(loaded.road.aya,25)
 assert.equal(loaded.levels.length,createRoster().levels.length)
 const strong=new Skirmish(o,loaded),skip=new Skirmish(o,loaded)
 const enemyStats=sim=>enemies(sim).map(u=>[u.slot,u.max,u.attack])
 assert.deepEqual(enemyStats(strong),enemyStats(regular))
 while(strong.result===null)strong.tick()
 skip.skip()
 assert.equal(strong.result,true)
 assert.equal(skip.result,true)
 assert.deepEqual(skip.units,strong.units)
 assert(enemies(strong).every(u=>u.hp===0))
 assert(reward(loaded,o,true).first)
}

{
 const chase=new Pursuit(true)
 assert.equal(chaseLength,30)
 assert.equal(chase.nearest(),-1)
 assert(chase.cast())
 assert.equal(chase.step(.33),'落空')
 assert.equal(chase.count,0)
 chase.step(.5)
 assert.equal(chase.nearest(),0)
 assert(chase.cooldown>0)
 assert.equal(chase.cast(),false)
 assert.equal(chase.target,-1)
 chase.step(.56)
 assert.equal(chase.cooldown,0)
 assert(chase.cast())
 assert.equal(chase.target,0)
 assert.equal(chase.step(.33),'命中')
 assert.equal(chase.count,1)
 assert(chase.range(0)>1.5&&chase.range(0)<7.1)
 assert.equal(chase.nearest(),-1,'a struck target cannot score twice')
 assert.equal(chase.step(.25),undefined)
 assert.equal(chase.count,1)
 chase.step(50)
 assert.equal(chase.time,30)
 assert.equal(chase.cast(),false)
}

// Play up to the fair's ten-target limit, without editing runner positions.
for(const dt of [1/60,.16]){
 const chase=new Pursuit(true),caught=new Set()
 while(chase.time<30&&chase.count<10){
  if(!chase.cooldown&&chase.nearest()!==-1)assert(chase.cast())
  if(chase.step(dt)==='命中'){
   assert(!caught.has(chase.target))
   caught.add(chase.target)
  }
 }
 assert.equal(chase.count,10)
 assert.equal(caught.size,10)
 assert(chase.time<30)
}
console.log('Passed road formations, training, promotions, stage 13 loss and win, and 30-second mounted archery.')
