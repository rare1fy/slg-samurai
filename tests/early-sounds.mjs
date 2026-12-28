import assert from 'node:assert/strict'
import {streetBlows,lastCharge,crossingBlows,rescueBlows,strokeBetween,mineBlow} from '../src/early-sounds.ts'
import {impacts} from '../src/engine/raid-timing.ts'

const sounds=(marks,start,end)=>{
 const heard=[]
 strokeBetween(marks,start,end,(key,gain)=>{assert.ok(gain>0&&gain<=1);heard.push(key)})
 return heard
}
assert.deepEqual(streetBlows.map(([at])=>at),impacts.slice(0,-1).map(v=>v.burst).sort((a,b)=>a-b))
assert.equal(lastCharge.burst,264/30)
assert.deepEqual(sounds(streetBlows,8,9),[]) // final explosion already has a long sample
assert.deepEqual(sounds(rescueBlows,0,.245),[])
assert.deepEqual(sounds(rescueBlows,.245,.246),['bolt'])
assert.deepEqual(sounds(rescueBlows,.246,.246),[])
assert.deepEqual(sounds(crossingBlows,5,5),[])
for(const dt of [1/30,1/60,.14]){
 const play=marks=>{
  const keys=[]
  for(let t=0;t<10;t+=dt)keys.push(...sounds(marks,t,t+dt))
  return keys
 }
 assert.deepEqual(play(streetBlows),['bomb','impact','plank','stone','hammer','bomb'])
 assert.deepEqual(play(crossingBlows),['cloth','spear','plank','block','plank','cloth'])
 assert.deepEqual(play(rescueBlows),['bolt','iron','fall'])
 for(const building of [true,false]){
  let count=0
  for(let t=0;t<5;t+=dt){
   const end=Math.min(5,t+dt)
   if(mineBlow(building,end,end-t))count++
   assert.equal(mineBlow(building,end,0),false)
  }
  assert.equal(count,building?6:4)
 }
}
console.log('Street, bridge, rescue and mine sound timing passed at 30/60 fps and 140 ms frame steps')
