// Exercise the real deposit logic, effect bank lookup, cooldowns and mute.
// Only the Web Audio sink, fetch and monotonic clock are simulated here.
import assert from 'node:assert/strict'
import {bank} from '../src/audio-bank.ts'
import {enableFx,fx} from '../src/foley.ts'
import {payAtPad} from '../src/work-sounds.ts'
import {leavePad,newDeposit} from '../src/deposit.ts'

const fetched=[],played=[]
let now=0
globalThis.document={hidden:false}
globalThis.performance={now:()=>now}
for(const key of ['coins','coins2','iron','plank','plank2','grain','buildDone','recruit','seal'])bank['fx/'+key]=key
globalThis.fetch=async key=>{
 fetched.push(key)
 return {ok:true,arrayBuffer:async()=>key}
}
globalThis.AudioContext=class {
 state='running'
 createGain(){return {gain:{},connect(to){return to},disconnect(){}}}
 decodeAudioData(key){return Promise.resolve({key,length:100,numberOfChannels:1})}
 createBufferSource(){
  return {
   connect(to){this.output=to;return to},disconnect(){},stop(){},
   start(){
    played.push({key:this.buffer.key,at:now,gain:this.output.gain.value})
    this.onended()
   }
  }
 }
}
const drain=()=>new Promise(resolve=>setImmediate(resolve))
function fixture(scene,stock={}){
 return {scene,step:3,progress:0,deposit:newDeposit(),stock:{coin:1000,iron:1000,wood:100,food:100,...stock}}
}
async function frame(s,cost,dt=.05){
 now+=dt*1000
 const old={...s.stock},index=played.length
 const done=payAtPad(s,'work',dt,cost,()=>{})
 await drain()
 const hits=played.slice(index)
 assert.ok(hits.length<=1,'multiple material cues in a frame')
 if(done)assert.equal(hits.length,0,'material cue coincided with completion')
 for(const hit of hits){
  const key={coins:'coin',plank:'wood',grain:'food',iron:'iron'}[hit.key.replace('2','')]
  assert.ok(old[key]>s.stock[key],'cue without a debit '+hit.key)
  assert.ok(hit.gain>=.2&&hit.gain<=.32)
 }
 return done
}
async function finish(s,cost){
 for(let i=0;i<35;i++)if(await frame(s,cost)){
  fx(cost.food?'recruit':'buildDone')
  await drain()
  return
 }
 assert.fail('payment stalled')
}
const clinic={coin:600},s=fixture('room')
await frame(s,clinic)
assert.deepEqual(fetched.sort(),['buildDone','coins','coins2'])
for(let i=1;i<10;i++)await frame(s,clinic)
assert.equal(played.length,0,'dwell sounded before the first debit')
await frame(s,clinic)
assert.equal(played[0].key,'coins')
leavePad(s.deposit,.2)
const resumed=JSON.parse(JSON.stringify(s))
now+=1500
await frame(resumed,clinic)
assert.equal(played.length,1,'reload replayed an earlier debit')
await finish(resumed,clinic)
assert.equal(resumed.stock.coin,400)
assert.equal(played.at(-1).key,'buildDone')

for(const [scene,cost,expected] of [
 ['prison',{coin:10,food:10},['coins','grain','recruit']],
 ['room',{coin:0,iron:1000},['iron','buildDone']],
 ['room',{coin:300,wood:100},['coins','plank','buildDone']],
 ['wing',{coin:20,wood:10},['coins','plank','buildDone']]
]){
 const index=played.length
 await finish(fixture(scene),cost)
 const hits=played.slice(index),names=hits.map(x=>x.key.replace('2',''))
 assert.deepEqual([...new Set(names)],expected)
 assert.equal(names.filter(x=>x===expected.at(-1)).length,1)
 for(let i=1;i<hits.length;i++){
  const gap=hits[i].at-hits[i-1].at
  assert.ok(gap>=(names[i]===names[i-1]?185:110),'overlap '+names[i-1]+' → '+names[i])
 }
}
const poor=fixture('prison',{coin:1})
const index=played.length
for(let i=0;i<46;i++)assert.equal(await frame(poor,{coin:10}),false)
assert.equal(poor.deposit.paid.coin,1)
assert.equal(played.length,index+1,'empty-wallet particles generated sound')
assert.equal(poor.deposit.short,true)
enableFx(false)
await finish(fixture('room'),clinic)
assert.equal(played.length,index+1,'mute leaked a cue')
console.log('PASS deposit sound, cold dwell, leave/reload, multi-material, short balance, mute and single completion')
