import assert from 'node:assert/strict'
import {Skirmish,createRoster,usableLineup,auto,deploy,reward,strengthen,available,cost,stats} from '../src/battle/combat.ts'

const first={stage:1,force:70,title:'制材所',boss:false}
const r=createRoster()
assert.deepEqual(r.slots,[-1,-1,-1,0,-1])
deploy(r,1)
assert.deepEqual(r.slots,[1,-1,-1,0,-1])
const live=new Skirmish(first,r),fast=new Skirmish(first,r)
while(live.result===null)live.tick()
fast.skip()
assert.equal(live.result,true)
assert(live.arrows.length>0||live.events.some(e=>e.kind==='skill'))
assert.deepEqual(live.units,fast.units)
assert.equal(live.time,fast.time)
assert.equal(reward(r,first,true).first,true)
assert.equal(reward(r,first,true).first,false)
assert.equal(r.wins.length,1)
assert.deepEqual(usableLineup(r,4),[1,-1,-1,-1,-1])
auto(r,4)
assert.equal(new Set(r.slots).size,5)
assert.equal(r.slots.indexOf(0),-1)
const enemy={stage:10,force:70,title:'伏兵',boss:false,scriptedLoss:true}
const ambush=new Skirmish(enemy,r)
ambush.skip()
assert.equal(ambush.result,false)
assert(ambush.time<=10)
const before=stats(r,1,70)
const funds=r.experience
strengthen(r,1,false)
assert.equal(r.experience,funds-cost(1))
assert(stats(r,1,70).attack>before.attack)
strengthen(r,1,true)
assert.equal(r.stars[1],1)
const boss={...first,stage:5,boss:true}
const siege=new Skirmish(boss,r)
siege.skip()
assert.equal(siege.result,true)
assert(siege.units.some(u=>u.name==='援军'))
const town=createRoster()
auto(town,0)
const defence=new Skirmish({...first,stage:0,title:'赤松保卫战',guided:true,boss:true},town)
defence.skip()
assert.equal(defence.result,true)
const resident=defence.units.find(u=>u.role==='130'&&u.ally&&u.name==='町田辰吉')
assert(resident?.front&&resident.damage>0,'The townsman must reach the battle and land a hit')
const normalDefence=new Skirmish(defence.options,town)
while(normalDefence.result===null)normalDefence.tick()
assert.deepEqual(normalDefence.units,defence.units)
assert.equal(normalDefence.events.filter(e=>e.kind==='ally').length,1)
assert(defence.units.some(u=>u.role==='176'&&u.boss))
assert.equal(reward(r,boss,true).seals,1)
strengthen(r,1,true)
assert.equal(r.stars[1],2)
assert.equal(r.seals,0)
assert.equal(reward(r,boss,true).seals,0)
assert.equal(r.seals,0)
const bad=createRoster()
bad.slots=[1,-1,-1,-1,-1]
const defeated=new Skirmish({...boss,stage:42},bad)
defeated.skip()
assert.equal(defeated.result,false)
assert(!reward(bad,boss,false).first)
assert.equal(bad.wins.length,0)

// Check all progression thresholds with an accessible investment strategy.
const campaign=createRoster()
for(let stage=1;stage<=42;stage++){
 const o={...first,stage,boss:stage>3}
 auto(campaign,stage)
 const sim=new Skirmish(o,campaign)
 sim.skip()
 assert.equal(sim.result,true,'stage '+stage)
 reward(campaign,o,true)
 const team=available(stage)
 while(true){
  const id=team.reduce((a,b)=>campaign.levels[a]<campaign.levels[b]?a:b)
  if(campaign.levels[id]>=25||campaign.experience<cost(campaign.levels[id]))break
  strengthen(campaign,id,false)
 }
}
console.log('Battle simulation verified for 42 encounters, lineups, skill timing, skip, losses, progression and rewards')

