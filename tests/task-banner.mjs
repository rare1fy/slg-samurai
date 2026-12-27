import assert from 'node:assert/strict'
import {start} from '../src/game.ts'
import {story} from '../src/design.ts'
import {openStory,beats,mainQuestCount} from '../src/land.ts'
import {newDeposit} from '../src/deposit.ts'
import {taskBanner} from '../src/task-banner.ts'
import {towerDeparture} from '../src/landRoute.ts'
const state=start()
state.dialogue=''
let t=0
const cases=[]
function sample(){
 const before=JSON.stringify(state)
 taskBanner(state,t)
 const row=taskBanner(state,t+=950)
 assert.equal(before,JSON.stringify(state))
 assert(!/undefined|NaN|[\n\r]|\{[01]\}/.test(row.text),row.text)
 assert(row.text.length>1)
 const width=Array.from(row.text).reduce((w,c)=>w+(c.charCodeAt(0)<128?.58:1),0)
 assert(width<=15,row.text)
 cases.push(row.text)
 return row
}
for(const [i,q] of story.entries()){
 Object.assign(state,{step:i,scene:q.scene,leg:0,progress:0,deposit:newDeposit()})
 const row=sample()
 if(i===0)assert.equal(row.text,'带弥七去奉行间')
 if(i===1)assert.equal(row.text,'押送弥七到羁押室 (0/1)')
 if(i===2){
  const coin=state.stock.coin
  state.deposit.short=true
  state.stock.coin=0
  const due=taskBanner(state,t)
  assert.equal(due.mode,'short')
  assert.equal(due.action,'资材-coin')
  state.stock.coin=coin
  state.deposit.short=false
  assert.equal(taskBanner(state,t).text,row.text)
 }
 if(i===4)for(const leg of [0,1,2]){
  state.leg=leg
  assert.equal(taskBanner(state,t).text,'关押弥七 (0/1)')
 }
 if(i===17||i===29){
  state.progress=1
  assert(taskBanner(state,t).text.endsWith('(1/2)'))
  state.step++
  const done=taskBanner(state,t)
  assert.equal(done.mode,'done')
  assert(done.text.endsWith('(2/2)'))
  assert.equal(taskBanner(state,t+899).mode,'done')
  assert.equal(taskBanner(state,t+900).mode,'task')
  t+=901
 }
}
state.step=story.length
openStory(state)
const l=state.land
l.active=true;l.done=[];l.counts={}
for(const [i,b] of beats.entries()){
 l.cursor=i
 state.progress=l.counts[b.id]||0
 if(b.hall)l.hall=b.hall
 state.scene=b.hall?'room':b.post?'prison':'city'
 state.deposit=newDeposit()
 if(b.kind==='explore'){
  assert.equal(towerDeparture(b),b.index===2)
  if(b.index===2){
   // The first tap after the flag must guide the party, not open the quest book.
   const now=taskBanner(state,t)
   assert.equal(now.text,'探索第 6 关')
   assert.equal(now.action,'令')
  }
 }
 const row=sample()
 if(b.before==='tower')assert.equal(row.text,'探索第 6 关')
 if(b.kind==='reward')assert.equal(row.action,'办妥-'+i)
 if(b.id===45)assert.equal(row.text,'打扫3间牢房 ('+state.progress+'/3)')
 if(b.id===65)assert.equal(row.text,'救治2名轻伤员 ('+state.progress+'/2)')
 if(b.id===49)assert(!row.text.includes('/'))
 if(b.id){
  l.counts[b.id]=state.progress+1
  if(!b.part){l.done.push(b.id);state.step++}
 }
}
assert.equal(state.step,mainQuestCount)
console.log('PASS',mainQuestCount,'objectives,',cases.length,'HUD states. Longest labels:',cases.sort((a,b)=>b.length-a.length).slice(0,4))
if(process.argv.includes('--list'))console.log(cases.slice(38).join(' | '))
