// node tests/mix-routing.mjs
// Keep the real mixer, replace the browser clock, scene markers and media only.
import assert from 'node:assert/strict'
import {bank} from '../src/audio-bank.ts'

const ids=['01','02','03','04','05','06','07','08','09','S01','S02','S03']
for(const id of ids)bank[id]=id+'.ogg'
const players=[],starts=[],frames=[],layers={}
let now=0,blocked=false
Object.defineProperty(globalThis,'performance',{value:{now:()=>now}})
Object.defineProperty(globalThis,'localStorage',{value:{getItem:()=>null,setItem(){}}})
globalThis.requestAnimationFrame=fn=>frames.push(fn)
globalThis.window=new EventTarget()
globalThis.document=Object.assign(new EventTarget(),{
 hidden:false,hasFocus:()=>true,
 getElementById:id=>layers[id]??null,
 querySelector:selector=>layers[selector]??null
})
const label=a=>a.dataset.track||a.dataset.effect
const audible=()=>players.filter(a=>ids.includes(label(a))&&!a.paused&&!a.muted&&!a.ended&&a.volume>0)
const heard=()=>audible().map(label)
globalThis.Audio=class extends EventTarget{
 constructor(src){super();this.src=src;players.push(this)}
 dataset={}
 volume=1
 paused=true
 muted=false
 ended=false
 currentTime=0
 async play(){
  if(blocked)throw new DOMException('Autoplay denied','NotAllowedError')
  this.paused=this.ended=false
  starts.push(label(this))
  this.onplaying?.()
  this.dispatchEvent(new Event('playing'))
 }
 pause(){this.paused=true}
 end(){
  this.ended=this.paused=true
  this.onended?.()
  this.dispatchEvent(new Event('ended'))
 }
 removeAttribute(name){this[name]=''}
 load(){}
}
const {mixGame,score,soundEffect,enableAudio}=await import('../src/mix.ts')
const state={scene:'city',step:100,campaign:{},pos:[0,0],wingPos:[0,0]}
async function tick(ms=20){
 for(let i=0;i<ms;i+=20){
  now+=20
  if(!document.hidden)mixGame(state)
  assert.ok(heard().length<=1,'Routing overlap at '+now+' ms: '+heard())
  for(const callback of frames.splice(0))callback(now)
  await Promise.resolve()
  assert.ok(heard().length<=1,'Fade overlap at '+now+' ms: '+heard())
 }
}
async function expect(id,ms=500){
 await tick(ms)
 assert.deepEqual(heard(),id?[id]:[],'Unexpected music at '+now+' ms')
}
function visibility(hidden){
 document.hidden=hidden
 document.dispatchEvent(new Event('visibilitychange'))
}

await expect('04')
state.scene='world'
await expect('05')
state.scene='city'
await expect('04')

// Use battle phases rather than directly invoking their fanfares. A player
// may leave the report well before the victory/defeat music would finish.
for(const [phase,id] of [['won','S01'],['lost','S03']]){
 const battle=layers.battle={dataset:{phase:'formation'}}
 await expect('06')
 battle.dataset.phase='fighting'
 await expect('07')
 battle.dataset.phase=phase
 await expect(id)
 delete layers.battle
 await tick()
 assert.ok(!heard().includes(id),'Report music survived leaving '+phase)
 await expect('04')
}

// The reward cue is longer than the previous fixed 2.6 s ducking window.
soundEffect('S02',.47)
assert.deepEqual(heard(),['S02'])
await expect('S02',2800)
audible()[0].end()
await expect('04')
soundEffect('S02',.47)
await expect('S02')
state.scene='world'
await tick()
assert.ok(!heard().includes('S02'),'Reward carried into the next map')
await expect('05')

visibility(true)
assert.deepEqual(heard(),[])
layers['land-scene']={dataset:{scene:'heir'}}
score('09')
await expect('',100)
const resumeAt=starts.length
visibility(false)
await expect('09')
assert.ok(!starts.slice(resumeAt).includes('05'),'Resumed the previous map before the current scene')
enableAudio(false)
assert.deepEqual(heard(),[])
delete layers['land-scene']
state.scene='city'
await expect('')
enableAudio(true)
await expect('04')

// A hidden trial host stays in the DOM during both of these performances.
layers['.judgment']={hidden:true}
const land=layers['land-scene']={dataset:{scene:'join'}}
for(const [step,id] of Object.entries({entry:'05',pay:'04',post:'04',range:'06',join:'08'})){
 land.dataset.step=step
 await expect(id)
}
delete layers['land-scene']
const mine=layers['mine-chapter']={dataset:{}}
for(const [beat,id] of Object.entries({attack:'09',desk:'01',town:'04'})){
 mine.dataset.beat=beat
 await expect(id)
}
delete layers['mine-chapter']
delete layers['.judgment']
layers['land-scene']={dataset:{scene:'heir'}}
await expect('09')

// Autoplay is rejected for two successive sources. Only the latest request
// should retry on the next gesture, including after the page is restored.
blocked=true
delete layers['land-scene']
await expect('')
state.scene='world'
await expect('')
const unlockAt=starts.length
blocked=false
document.dispatchEvent(new Event('pointerdown'))
document.dispatchEvent(new Event('click'))
await expect('05')
assert.deepEqual(starts.slice(unlockAt),['05'])
window.dispatchEvent(new Event('pagehide'))
assert.deepEqual(heard(),[])
state.scene='city'
await expect('')
window.dispatchEvent(new Event('pageshow'))
await expect('04')

enableAudio(false)
assert.deepEqual(heard(),[])
console.log('Music routes, reports, reward, visibility and mute passed over',now/20,'simulated frames.')
