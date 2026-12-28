// node tests/mix-routing.mjs
// Keep the real mixer, replace the browser clock, scene markers and media only.
import assert from 'node:assert/strict'
import {bank} from '../src/audio-bank.ts'

const ids=['01','02','03','04','05','06','07','08','09','S01','S02','S03']
for(const id of ids)bank[id]=id+'.ogg'
const players=[],starts=[],frames=[],layers={}
let now=0,blocked=false,stall=false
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
  if(stall)return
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
const {mixGame,score,soundEffect,enableAudio,voiceActive}=await import('../src/mix.ts')
const state={scene:'city',step:100,campaign:{},pos:[0,0],wingPos:[0,0]}
function checkMix(){
 const live=audible()
 assert.ok(live.length<=2,'More than two tracks at '+now+' ms: '+heard())
 assert.equal(new Set(heard()).size,live.length,'duplicate track')
 assert.ok(live.reduce((sum,a)=>sum+a.volume,0)<=.1001,'excess music gain at '+now)
}
async function tick(ms=20){
 for(let i=0;i<ms;i+=20){
  now+=20
  if(!document.hidden)mixGame(state)
  checkMix()
  for(const callback of frames.splice(0))callback(now)
  await Promise.resolve()
  checkMix()
 }
}
async function expect(id,ms=1400){
 await tick(ms)
 assert.deepEqual(heard(),id?[id]:[],'Unexpected music at '+now+' ms')
}
function visibility(hidden){
 document.hidden=hidden
 document.dispatchEvent(new Event('visibilitychange'))
}

// A first frame route change must not jump the outgoing loop to full volume.
await tick(80)
const first=audible()[0],initial=first.volume
state.scene='world'
await tick(20)
assert.ok(first.volume-initial<.009)
state.scene='city'
await expect('04')
const town=audible()[0]
assert.ok(town.volume>=.064&&town.volume<=.072)
state.scene='world'
stall=true
await tick(740)
assert.deepEqual(heard(),['04'],'the old loop must cover an unprimed stream')
const world=players.at(-1)
assert.equal(world.volume,0)
stall=false
world.onplaying()
let previous=town.volume,incoming=0
for(let i=0;i<62;i++){
 await tick()
 assert.ok(world.volume>=incoming&&world.volume-incoming<.002)
 assert.ok(town.volume<=previous&&previous-town.volume<.002)
 if(i===29)assert.deepEqual(heard(),['04','05'])
 previous=town.volume;incoming=world.volume
}
await expect('05',150)
assert.ok(town.paused&&!town.src)
voiceActive(true)
await tick(520)
assert.ok(world.volume>.034&&world.volume<.039,'dialogue must leave an audible music bed')
voiceActive(false)
await tick(2200)
assert.ok(world.volume>.078&&world.volume<.08)
state.scene='city'
await tick(340)
const back=players.at(-1)
state.scene='world'
await tick(120)
assert.equal(players.at(-1),back,'reverse in place')
state.scene='city'
await expect('04')
assert.equal(players.at(-1),back)

// The same pursuit file is used again on the map. Only the two opening
// cues get the lower trim, including after a pause or a skipped cut.
const opening=layers.prologue={dataset:{stage:'chase',time:'0'}}
for(const [stage,time,id,volume] of [['chase',0,'02',.031],['chase',10,'03',.036],['escort',0,'01',.085],['arrival',0,'08',.081]]){
 Object.assign(opening.dataset,{stage,time:String(time)})
 await expect(id)
 assert.ok(Math.abs(audible()[0].volume-volume)<.0001,'unexpected opening mix for '+id)
 if(stage==='chase'){
  voiceActive(true);await tick(520)
  assert.ok(Math.abs(audible()[0].volume-volume*.46)<.0001)
  voiceActive(false);await tick(3000)
  visibility(true);visibility(false);await expect(id)
  assert.ok(Math.abs(audible()[0].volume-volume)<.0001)
 }
}
delete layers.prologue
state.campaign.moving=true
await expect('03')
assert.ok(audible()[0].volume>.095,'travel inherited the chase trim')
state.campaign.moving=false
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
 await tick(720)
 assert.ok(!heard().includes(id),'Report music survived leaving '+phase)
 await expect('04')
}

// The reward cue is longer than the previous fixed 2.6 s ducking window.
const underReward=audible()[0]
soundEffect('S02',.47)
await expect('S02',470)
await expect('S02',2800)
const sting=audible()[0]
sting.duration=3.7
sting.currentTime=3.19
await tick(260)
assert.deepEqual(heard(),['04','S02'])
assert.equal(audible()[0],underReward)
sting.end()
await expect('04')
assert.equal(audible()[0],underReward)
soundEffect('S02',.47)
await expect('S02')
state.scene='world'
await tick(720)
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
enableAudio(false)
blocked=true
delete layers['land-scene']
enableAudio(true)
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

// Keep the old loop when the incoming stream fails. Never retry each frame.
state.scene='world'
stall=true
await tick(40)
const broken=players.at(-1)
broken.onerror()
await expect('04')
assert.equal(players.at(-1),broken)
stall=false
state.scene='city'
await expect('04')
state.scene='world'
await expect('05')
enableAudio(false)
assert.deepEqual(heard(),[])
console.log('Music routes, reports, reward, visibility and mute passed over',now/20,'simulated frames.')
