import assert from 'node:assert/strict'
import {openingMarks,openingSound} from '../src/opening-audio.ts'
import {looseAt,hitAt,crashAt,splashAt,disarmAt,arrivalDisembarkAt,arrivalDisembarkEnd,landingProgress} from '../src/engine/edo-scenes/opening-clock.ts'

for(const [name,at] of Object.entries({bow:looseAt,arrowHit:hitAt,wood:crashAt,mud:splashAt,blade:disarmAt})){
 assert.equal(openingMarks.chase.find(m=>m[1]===name)?.[0],at)
}
const landing=arrivalDisembarkAt+(arrivalDisembarkEnd-arrivalDisembarkAt)*landingProgress
assert.ok(openingMarks.arrival.some(([t,key])=>key==='fall'&&t===landing))
for(const fps of [12,30,60,90]){
 const loops=new Set(),heard=[]
 const sound=openingSound(key=>loops.add(key),key=>loops.delete(key),key=>heard.push(key))
 for(const [stage,end] of Object.entries({chase:25.6,escort:19.7,arrival:32.85})){
  heard.length=0
  for(let i=0;i<=Math.ceil(end*fps);i++){
   const time=i/fps
   sound.frame(stage,time,false)
   if(stage==='arrival'&&time<17.45)assert.ok(loops.has('wheels'))
   if(stage==='arrival'&&time>=17.45)assert.ok(!loops.has('wheels'))
   const count=heard.length
   sound.frame(stage,time,true)
   assert.equal(loops.size,0)
   sound.frame(stage,time,false)
   assert.equal(heard.length,count)
  }
  assert.deepEqual(heard,openingMarks[stage].map(m=>m[1]),stage+' @ '+fps)
 }
 sound.close()
 assert.equal(loops.size,0)
 heard.length=0
 sound.frame('arrival',25,true)
 assert.deepEqual(heard,[])
 sound.frame('arrival',landing,false)
 assert.deepEqual(heard,['fall'])
 sound.frame('arrival',29,false)
 assert.deepEqual(heard,['fall'])
}
console.log('Opening sound marks, held dialogue, travel loops and resume checked at 12/30/60/90 Hz.')
