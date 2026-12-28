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
 assert.ok(live.reduce((sum,a)=>sum+a.volume,0)<=.1611,'excess music gain at '+now)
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
assert.ok(town.volume>=.108&&town.volume<=.112)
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
 assert.ok(world.volume>=incoming&&world.volume-incoming<.0031)
 assert.ok(town.volume<=previous&&previous-town.volume<.0027)
 if(i===29)assert.deepEqual(heard(),['04','05'])
 previous=town.volume;incoming=world.volume
}
await expect('05',150)
assert.ok(town.paused&&!town.src)
voiceActive(true)
await tick(520)
assert.ok(world.volume>.057&&world.volume<.06,'dialogue must leave an audible music bed')
voiceActive(false)
await tick(2200)
assert.ok(world.volume>.126&&world.volume<.128)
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
for(const [stage,time,id,volume] of [['chase',0,'02',.061],['chase',10,'03',.071],['escort',0,'01',.137],['arrival',0,'08',.131]]){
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
assert.ok(Math.abs(audible()[0].volume-.161)<.0001,'travel inherited the chase trim')
state.campaign.moving=false
await expect('04')

// Use battle phases rather than directly invoking their fanfares. A player
// may leave the report well before the victory/defeat music would finish.
for(const [phase,id,stingLevel] of [['won','S01',.092],['lost','S03',.082]]){
 const battle=layers.battle={dataset:{phase:'formation'}}
 await expect('06')
 assert.ok(Math.abs(audible()[0].volume-.133)<.0001,'unexpected battle formation mix')
 battle.dataset.phase='fighting'
 await expect('07')
 assert.ok(Math.abs(audible()[0].volume-.127)<.0001,'unexpected battle fight mix')
 if(phase==='won'){
  voiceActive(true);await tick(520)
  assert.ok(Math.abs(audible()[0].volume-.127*.46)<.0001,'battle dialogue ducking')
  voiceActive(false);await tick(3000)
  assert.ok(Math.abs(audible()[0].volume-.127)<.0001,'battle dialogue recovery')
 }
 battle.dataset.phase=phase
 await expect(id)
 assert.ok(Math.abs(audible()[0].volume-stingLevel)<.0001,'report sting must keep original level for '+id)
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
assert.ok(Math.abs(sting.volume-.084)<.0001,'reward sting S02 must keep original level')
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
assert.ok(Math.abs(audible()[0].volume-.123)<.0001,'unexpected danger mix for 09')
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

// Verify the Web Audio musicOutput path directly: no double attenuation,
// foley duckFx bus stays isolated from music, all track trims & chase trims
// match +3 dB while S01-S03 keep their original levels.
{
 const {musicDeck}=await import('../src/music.ts')
 const {duckFx,enableFx}=await import('../src/foley.ts')
 const audio={time:0}
 class FakeParam{
  value=1
  events=[]
  cancelScheduledValues(at){this.events=this.events.filter(e=>e.at<at)}
  setValueAtTime(v,at){this.events.push({at,v});if(at<=audio.time)this.value=Math.fround(v)}
  linearRampToValueAtTime(v,at){this.events.push({at,v})}
  setTargetAtTime(v){this.value=Math.fround(v)}
  sample(t){
   if(!this.events.length)return this.value
   let prev=this.events[0]
   if(t<=prev.at)return prev.v
   for(let i=1;i<this.events.length;i++){
    const cur=this.events[i]
    if(t<=cur.at){
     const span=cur.at-prev.at
     const u=span>0?(t-prev.at)/span:1
     return prev.v+(cur.v-prev.v)*u
    }
    prev=cur
   }
   return prev.v
  }
 }
 const wired=new WeakMap(),trims=new WeakMap(),dests=new WeakMap()
 const destination={kind:'destination'}
 let foleyBus
 globalThis.AudioContext=class{
  state='running'
  destination=destination
  get currentTime(){return audio.time}
  resume(){return Promise.resolve()}
  createGain(){
   const node={
    gain:new FakeParam(),
    connect(to){
     if(this===foleyBus)return to
     if(to===destination)dests.set(this,to)
     else trims.set(this,to)
     return to
    },
    disconnect(){}
   }
   if(!foleyBus)foleyBus=node
   return node
  }
  createMediaElementSource(el){
   return {
    mediaElement:el,
    connect(to){wired.set(el,to);return to},
    disconnect(){}
   }
  }
 }
 enableFx(true)
 const waPlayers=[]
 const deck=musicDeck(id=>id+'.ogg',el=>{el.removeAttribute('src')})
 const origAudio=globalThis.Audio
 globalThis.Audio=class extends origAudio{
  constructor(src){super(src);waPlayers.push(this)}
 }
 const stepDeck=async (ms=20)=>{
  for(let i=0;i<ms;i+=20){
   now+=20
   audio.time+=.02
   deck.frame(now)
   await Promise.resolve()
  }
 }
 const effective=el=>{
  const fade=wired.get(el),trim=trims.get(fade)
  assert.ok(fade&&trim,'track must route through musicOutput gain and trim')
  assert.equal(dests.get(trim),destination,'musicOutput must connect to destination, not foley bus')
  assert.notEqual(fade,foleyBus);assert.notEqual(trim,foleyBus)
  assert.equal(el.volume,1,'media element volume stays 1 on Web Audio path')
  return el.volume*fade.gain.sample(audio.time)*trim.gain.value
 }
 const expectedLoops={
  '01':.137,'02':.147,'03':.161,'04':.11,'05':.127,'06':.133,'07':.127,'08':.131,'09':.123
 }
 for(const [id,target] of Object.entries(expectedLoops)){
  deck.score(id)
  await stepDeck(1400)
  const live=waPlayers.filter(a=>!a.paused&&!a.ended)
  assert.equal(live.length,1,'single active track for '+id)
  assert.equal(live[0].dataset.track,id)
  assert.ok(Math.abs(effective(live[0])-target)<.0002,'Web Audio level mismatch for '+id)
 }
 // Verify opening chase profile on Web Audio path (02 and 03) and in-place switch back to travel 03
 for(const [id,target] of [['02',.061],['03',.071]]){
  deck.score(id,true)
  await stepDeck(1400)
  const live=waPlayers.filter(a=>!a.paused&&!a.ended)
  assert.equal(live.length,1)
  assert.equal(live[0].dataset.track,id)
  assert.ok(Math.abs(effective(live[0])-target)<.0002,'Web Audio chase level mismatch for '+id)
 }
 deck.score('03',false)
 await stepDeck(40)
 {
  const live=waPlayers.filter(a=>!a.paused&&!a.ended)
  assert.equal(live.length,1)
  assert.equal(live[0].dataset.track,'03')
  assert.ok(Math.abs(effective(live[0])-.161)<.0002,'Web Audio travel 03 kept chase trim')
 }
 // Verify relative loudness across all boosted tracks stays within +/-0.05 dB of +3.00 dB
 const priorLoops={'01':.097,'02':.104,'03':.114,'04':.078,'05':.09,'06':.094,'07':.09,'08':.093,'09':.087}
 for(const [id,before] of Object.entries(priorLoops)){
  const db=20*Math.log10(expectedLoops[id]/before)
  assert.ok(Math.abs(db-3)<.05,'track '+id+' drifted from +3 dB: '+db.toFixed(3)+' dB')
 }
 for(const [before,after] of [[.043,.061],[.05,.071]]){
  const db=20*Math.log10(after/before)
  assert.ok(Math.abs(db-3)<.05,'chase track drifted from +3 dB: '+db.toFixed(3)+' dB')
 }
 // Verify dialogue ducking applies once (0.46x) even with duckFx(true), and recovers cleanly
 deck.score('07')
 await stepDeck(1400)
 const battleEl=waPlayers.find(a=>!a.paused&&!a.ended)
 deck.duck(true);duckFx(true)
 await stepDeck(520)
 assert.ok(Math.abs(effective(battleEl)-.127*.46)<.0003,'Web Audio single ducking check failed')
 assert.ok(Math.abs(foleyBus.gain.value-.46)<.001,'foley bus should duck independently')
 deck.duck(false);duckFx(false)
 await stepDeck(3000)
 assert.ok(Math.abs(effective(battleEl)-.127)<.0002,'Web Audio duck recovery check failed')
 // Verify S01-S03 stings keep original levels on Web Audio path
 for(const [id,target] of [['S01',.092],['S02',.084],['S03',.082]]){
  deck.score('04')
  await stepDeck(1400)
  deck.playPhrase(id)
  await stepDeck(500)
  const stingEl=waPlayers.find(a=>!a.paused&&!a.ended&&a.dataset.track===id)
  assert.ok(stingEl,'missing sting '+id)
  assert.ok(Math.abs(effective(stingEl)-target)<.0002,'Web Audio sting level changed for '+id)
  stingEl.end()
  await stepDeck(1400)
 }
 // Verify crossfade gain sum stays bounded on Web Audio path (04 -> 03)
 deck.score('04')
 await stepDeck(1400)
 deck.score('03')
 for(let i=0;i<65;i++){
  await stepDeck(20)
  const live=waPlayers.filter(a=>!a.paused&&!a.ended)
  const sum=live.reduce((s,a)=>s+effective(a),0)
  assert.ok(sum<=.1612,'Web Audio crossfade exceeded max track level: '+sum)
 }
 // Verify suspend/restore on Web Audio path
 deck.suspend(true)
 assert.equal(waPlayers.filter(a=>!a.paused&&!a.ended).length,0)
 deck.restore()
 await stepDeck(1400)
 const restored=waPlayers.filter(a=>!a.paused&&!a.ended)
 assert.equal(restored.length,1)
 assert.ok(Math.abs(effective(restored[0])-.161)<.0002)
 deck.suspend(true)
 globalThis.Audio=origAudio
}
console.log('Music routes, reports, reward, visibility, mute and Web Audio gain verification passed over',now/20,'simulated frames.')
