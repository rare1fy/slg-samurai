import assert from 'node:assert/strict'
import {stories} from '../src/land-lines.ts'
import {landHits,landMotion,prepareLandSound} from '../src/land-sound.ts'

const takes=[
 ['rescue','lift',['plank']],['rescue','free',['bolt','fall']],
 ['escort','board',['bolt','cloth','plank']],['escort','arrive',['bolt','fall','plank']],
 ['return','arrive',['bolt','fall','plank']],['wolf','sentence',['stampHeavy','cloth']],
 ['cart','reveal',['iron']],['river','flow',['plank','splash']]
]
for(const [scene,step,expected] of takes){
 const list=stories[scene].slice(1),index=list.findIndex(b=>b[0]===step)
 const duration=list[index][2],previous=list[index-1][0]
 const warm=prepareLandSound(previous,step)
 for(const hz of [12,30,60,90]){
  const heard=[]
  for(let i=0;i<duration*hz;i++){
   const t=i/hz
   landHits(step,t,t,()=>assert.fail('repeated frame'))
   landHits(step,t,Math.min(duration,(i+1)/hz),name=>heard.push(name))
  }
  assert.deepEqual(heard,expected,step+' at '+hz+' Hz')
  assert.ok(heard.every(name=>warm.includes(name)))
 }
}
for(const prompt of ['beam','shackle','claim','receipt','inspect','verdict']){
 landHits(prompt,0,30,()=>assert.fail(prompt))
 assert.equal(landMotion(prompt,30),'still')
}
for(const step of ['ride','escape','inbound'])assert.equal(landMotion(step,0),'wagon')
assert.equal(landMotion('inbound',16.04),'wagon')
assert.equal(landMotion('arrive',0),'still')
assert.equal(landMotion('rice',0,13.59),'still')
assert.equal(landMotion('rice',0,13.6),'rider')
assert.equal(landMotion('timber',0,18.4),'still')
assert.equal(landMotion('arrest',0,23.09),'rider')
assert.equal(landMotion('counter',0,26.16),'rider')
assert.equal(landMotion('flee',0,35.38),'foot')
assert.equal(landMotion('sentence',.395),'still')
assert.equal(landMotion('sentence',1.48),'foot')
assert.equal(landMotion('free',1.72),'foot')
console.log('PASS land cues, no repeats at 12/30/60/90 Hz, silent prompts, wagon and siege movement windows')
