import assert from 'node:assert/strict'
import {distance,posts} from '../src/design.ts'
import {contribute,tariff} from '../src/deposit.ts'
import {releaseEscort} from '../src/engine/release-escort.ts'
import {finishPost,start,targetPost} from '../src/game.ts'
import {floor} from '../src/path.ts'
import {taskBanner} from '../src/task-banner.ts'

const s=start()
s.step=30
s.dialogue=''
s.pos=[...posts.bench.gate]
assert.equal(targetPost(s),'bench')
assert.match(taskBanner(s,0).text,/押送员/)
assert.equal(finishPost(s,'shop'),'')
assert.equal(finishPost(s,'exit'),'')
assert.deepEqual(tariff(s),{coin:100,food:50})
assert(contribute(s,'bench',1.5,()=>{}))
assert(finishPost(s,'bench'))
assert.equal(s.step,31)
assert.equal(targetPost(s),'exit')
assert.equal(taskBanner(s,10).mode,'done')
assert.match(taskBanner(s,1000).goal,/源藏掌管释放处/)
assert.equal(finishPost(s,'bench'),'')
assert.deepEqual(tariff(s),{coin:100,food:80})

// Sample world positions without booting a renderer.
const actor=()=>({root:{},pose(x,z,yaw,t,speed){
 assert(Number.isFinite(yaw))
 this.at=[x,z];this.speed=speed
},plant(){},bound(){}})
const officer=actor(),waiting=actor()
s.dialogue='31'
releaseEscort(s,officer,waiting,1,1)
const held=[officer.at,waiting.at]
releaseEscort(s,officer,waiting,12,12)
assert.deepEqual([officer.at,waiting.at],held)
assert.equal(officer.speed+waiting.speed,0)
s.dialogue=''
for(const player of [posts.bench.gate,posts.exit.gate,[1,-10],[1,8.86],[-3,9.65]]){
 s.pos=[...player]
 const unchanged=structuredClone(s)
 for(let i=0;i<=660;i++){
  const t=i/60
  releaseEscort(s,officer,waiting,t,t)
  assert(distance(officer.at,waiting.at)>.8)
  for(const person of [officer,waiting]){
   assert(person.root.visible)
   if(person===waiting&&t<.55)continue // seated on the bench
   assert.deepEqual(floor(...person.at),person.at)
   assert(distance(person.at,s.pos)>.8)
  }
 }
 assert(distance(officer.at,posts.exit.gate)<2)
 assert(distance(waiting.at,posts.exit.gate)<2.5)
 assert.deepEqual(s,unchanged)
}
// Crossing the aisle at the moment both actors pass must not switch
// their clearance from one side of the player to the other in one frame.
let previous
for(let i=0;i<540;i++){
 const t=i/60
 s.pos=[Math.max(-1,Math.min(1,.54+(t-5.49)*3.2)),0]
 releaseEscort(s,officer,waiting,t,t)
 const current=[officer.at,waiting.at]
 if(previous)for(const [j,p] of current.entries())assert(distance(previous[j],p)<.135,'escort jumped across aisle at '+t)
 previous=current
}
s.pos=[...posts.exit.gate]
assert(contribute(s,'exit',1.5,()=>{}))
assert(finishPost(s,'exit'))
assert.equal(s.step,32)
releaseEscort(s,officer,waiting,20,20)
assert(!waiting.root.visible)
assert(distance(officer.at,posts.bench.gate)<2.1)
console.log('候放席押送与请源藏掌管释放处分开办理，交谈暂停，送达不结算')
