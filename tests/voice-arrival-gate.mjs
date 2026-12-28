// Standalone unit test for arrival_gate_0 / lookahead preload recovery & voice lifecycle.
// Run with: node tests/voice-arrival-gate.mjs
// Pure Node mocks only: does not launch a browser, touch saves, or alter dist/.
import assert from 'node:assert/strict'

let now=0
const players=[],playLog=[],duckLog=[]
let playBehavior=()=>Promise.resolve()

Object.defineProperty(globalThis,'performance',{value:{now:()=>now}})
Object.defineProperty(globalThis,'localStorage',{value:{getItem:()=>null,setItem(){}}})

const docEvents=new EventTarget()
const winEvents=new EventTarget()
globalThis.window=winEvents
globalThis.document=Object.assign(docEvents,{
 hidden:false,
 baseURI:'https://save.sanplay.asia/slg-samurai/',
 getElementById:()=>null,
 createElement:()=>({dataset:{},setAttribute(){},remove(){}})
})
globalThis.requestAnimationFrame=()=>0

globalThis.Audio=class MockAudio{
 constructor(src=''){
  this.id=players.length
  this.dataset={}
  this.preload=''
  this.src=src
  this.paused=true
  this.ended=false
  this.error=null
  this.networkState=1 // NETWORK_IDLE
  this.readyState=0
  this.duration=6.038
  this.currentTime=0
  this.volume=1
  this.loop=false
  this.onplaying=null
  this.ontimeupdate=null
  this.onended=null
  this.onerror=null
  players.push(this)
 }
 play(){
  playLog.push({playerId:this.id,voice:this.dataset.voice,src:this.src})
  const res=playBehavior(this)
  return res
 }
 pause(){this.paused=true}
 removeAttribute(name){if(name==='src')this.src=''}
 load(){}
 emitPlaying(){
  this.paused=false
  this.readyState=4
  this.onplaying?.()
 }
 emitTimeUpdate(t){
  this.currentTime=t
  this.ontimeupdate?.()
 }
 emitEnded(){
  this.paused=true
  this.ended=true
  this.currentTime=this.duration
  this.onended?.()
 }
 emitError(code=2){
  this.error={code}
  this.networkState=3 // NETWORK_NO_SOURCE
  this.onerror?.()
 }
}

const {bank}=await import('../src/audio-bank.ts')
bank['akamatsu/ja/arrival_street_2']='./assets/7edd5fb4d760dc69fae96eda.ogg'
bank['akamatsu/ja/arrival_gate_0']='./assets/663e5d180752d9bfbaa81bb4.ogg'
bank['akamatsu/ja/arrival_gate_1']='./assets/62c3d41208e96d90e3bb1a4f.ogg'

const mix=await import('../src/mix.ts')
const origDuck=mix.voiceActive
// Track duck transitions cleanly via music deck isn't needed; verify voice state directly.
const {prepareVoice,speak,stopVoice,voicePending,voiceClock}=await import('../src/voice.ts')

function reset(){
 stopVoice()
 players.length=0
 playLog.length=0
 duckLog.length=0
 playBehavior=()=>Promise.resolve()
 document.hidden=false
 now+=1000
}

// 1. Healthy 10.1s lookahead reuse (arrival_street_2 -> arrival_gate_0): exact 1 player reused.
reset()
prepareVoice('opening','arrival_gate_0')
assert.equal(players.length,1)
const healthyPreloaded=players[0]
now+=10100
speak('opening','arrival_gate_0')
assert.equal(players.length,1,'healthy prepared player must be reused without extra fetch')
assert.equal(playLog.length,1)
assert.equal(playLog[0].playerId,healthyPreloaded.id)
healthyPreloaded.emitPlaying()
healthyPreloaded.emitTimeUpdate(3.0)
assert.equal(voicePending('opening','arrival_gate_0'),true)
assert.equal(voiceClock('arrival_gate_0','opening')?.playing,true)
healthyPreloaded.emitEnded()
assert.equal(voicePending('opening','arrival_gate_0'),false)
assert.equal(voiceClock('arrival_gate_0','opening')?.completed,true)

// 2. Preload fires onerror during the 10.1s lookahead gap: must discard dead player and fetch fresh on speak().
reset()
prepareVoice('opening','arrival_gate_0')
const deadDuringLookahead=players[0]
now+=3500
deadDuringLookahead.emitError(2) // MEDIA_ERR_NETWORK while waiting for arrivalTalk.start
assert.equal(deadDuringLookahead.src,'','errored prepared player must be released immediately')
assert.equal(deadDuringLookahead.onerror,null,'errored prepared handler must be cleared')
now+=6600
speak('opening','arrival_gate_0')
assert.equal(players.length,2,'speak() must create a fresh player after failed lookahead')
const freshAfterLookaheadError=players[1]
assert.notEqual(freshAfterLookaheadError,deadDuringLookahead)
assert.equal(playLog.length,1)
assert.equal(playLog[0].playerId,freshAfterLookaheadError.id)
freshAfterLookaheadError.emitPlaying()
freshAfterLookaheadError.emitEnded()
assert.equal(voiceClock('arrival_gate_0','opening')?.completed,true)

// 3. Silent preload failure (error / NETWORK_NO_SOURCE / ended without onerror callback): must not reuse broken player.
for(const [label,corrupt] of [
 ['MediaError without event',p=>{p.error={code:4}}],
 ['NETWORK_NO_SOURCE without event',p=>{p.networkState=3}],
 ['ended prepared element',p=>{p.ended=true}],
 ['cleared src',p=>{p.src=''}],
]){
 reset()
 prepareVoice('opening','arrival_gate_0')
 const bad=players[0]
 corrupt(bad)
 speak('opening','arrival_gate_0')
 assert.equal(players.length,2,label+': must discard unusable prepared element and create fresh one')
 assert.equal(playLog.length,1,label+': must only play fresh element')
 assert.equal(playLog[0].playerId,players[1].id,label)
 players[1].emitPlaying()
 players[1].emitEnded()
 assert.equal(voiceClock('arrival_gate_0','opening')?.completed,true,label)
}

// 4a. Stale reused prepared player fires onerror right after play() before audio starts -> single fresh recovery.
reset()
prepareVoice('opening','arrival_gate_0')
const stale1=players[0]
let rejectStale1
playBehavior=p=>p===stale1?new Promise((_,rej)=>{rejectStale1=rej}):Promise.resolve()
speak('opening','arrival_gate_0')
assert.equal(players.length,1)
stale1.emitError(2) // fails before onplaying / currentTime > 0
assert.equal(players.length,2,'stale reused prepared player should recover once with fresh player')
assert.equal(stale1.src,'','old stale player must be released')
const recovered1=players[1]
// Late rejection from old stale player's play() must be ignored!
rejectStale1(new DOMException('Aborted','AbortError'))
await Promise.resolve()
assert.equal(voicePending('opening','arrival_gate_0'),true,'late rejection from stale player must not finish recovered cue')
recovered1.emitPlaying()
recovered1.emitEnded()
assert.equal(voiceClock('arrival_gate_0','opening')?.completed,true)

// 4b. Stale reused prepared player rejects play() with AbortError before starting -> single fresh recovery.
reset()
prepareVoice('opening','arrival_gate_0')
const stale2=players[0]
playBehavior=p=>p===stale2?Promise.reject(new DOMException('Interrupted','AbortError')):Promise.resolve()
speak('opening','arrival_gate_0')
await Promise.resolve()
assert.equal(players.length,2,'play() AbortError on reused prepared player should recover once')
const recovered2=players[1]
recovered2.emitPlaying()
recovered2.emitEnded()
assert.equal(voiceClock('arrival_gate_0','opening')?.completed,true)

// 4c. Bounded recovery: if the fresh fallback ALSO fails (e.g. offline or unsupported codec), finish immediately (no loop).
reset()
prepareVoice('opening','arrival_gate_0')
playBehavior=()=>Promise.reject(new DOMException('No supported source','NotSupportedError'))
speak('opening','arrival_gate_0')
await Promise.resolve()
await Promise.resolve()
assert.equal(players.length,2,'must retry at most once (1 prepared + 1 fresh fallback)')
assert.equal(voicePending('opening','arrival_gate_0'),false,'must finish cleanly when fallback also fails')
assert.equal(voiceClock('arrival_gate_0','opening')?.ended,true)

// 5. Strict NO-REPLAY guard: once audio started playing, mid-stream error MUST NOT replay.
reset()
prepareVoice('opening','arrival_gate_0')
const started=players[0]
speak('opening','arrival_gate_0')
started.emitPlaying()
started.emitTimeUpdate(1.2)
started.emitError(2)
assert.equal(players.length,1,'must NEVER replay or create a new player after playback already started')
assert.equal(voicePending('opening','arrival_gate_0'),false)
assert.equal(voiceClock('arrival_gate_0','opening')?.completed,false)

// 6a. Non-preloaded HTTP/network playback failure (e.g. transient ERR_CONNECTION_RESET -> NotSupportedError/onerror
// before playback starts) recovers ONCE with a fresh player, and fails cleanly if the retry also fails.
reset()
let firstPlayFailed=false
playBehavior=p=>{
 if(!firstPlayFailed){
  firstPlayFailed=true
  p.error={code:4}
  p.networkState=3
  return Promise.reject(new DOMException('No supported source','NotSupportedError'))
 }
 return Promise.resolve()
}
speak('opening','arrival_gate_0')
await Promise.resolve()
assert.equal(players.length,2,'non-preloaded network play() NotSupportedError must recover once with fresh player')
assert.equal(playLog.length,2)
assert.equal(playLog[1].playerId,players[1].id)
players[1].emitPlaying()
players[1].emitEnded()
assert.equal(voiceClock('arrival_gate_0','opening')?.completed,true)

// 6b. Non-preloaded HTTP/network onerror before playback starts also recovers ONCE, and stops if 2nd attempt errors.
reset()
speak('opening','arrival_gate_0')
assert.equal(players.length,1)
players[0].emitError(2)
assert.equal(players.length,2,'non-preloaded network onerror before start must recover once')
players[1].emitError(2)
assert.equal(players.length,2,'second failure must NOT retry again')
assert.equal(voicePending('opening','arrival_gate_0'),false)
assert.equal(voiceClock('arrival_gate_0','opening')?.ended,true)

// 6c. Non-preloaded local blob error fails fast without extra retry (preserves offline broken-decoder contract).
reset()
bank['akamatsu/ja/local_blob_test']='data:audio/ogg;base64,AA=='
speak('opening','local_blob_test')
assert.equal(players.length,1)
assert.match(players[0].src,/^blob:/)
players[0].emitError(4)
assert.equal(players.length,1,'fresh non-preloaded local blob player must not retry on error')
assert.equal(voicePending('opening','local_blob_test'),false)

// 6d. Preload fails during 10.1s lookahead AND first speak() network request ALSO fails transiently -> still recovers!
reset()
prepareVoice('opening','arrival_gate_0')
const pre0=players[0]
pre0.emitError(2) // preload fails at t=94.2s
let speakAttempt=0
playBehavior=()=>{
 speakAttempt++
 if(speakAttempt===1)return Promise.reject(new DOMException('Reset','NotSupportedError'))
 return Promise.resolve()
}
speak('opening','arrival_gate_0')
await Promise.resolve()
assert.equal(players.length,3,'failed preload + transient first speak() failure must recover to 3rd fresh player')
players[2].emitPlaying()
players[2].emitEnded()
assert.equal(voiceClock('arrival_gate_0','opening')?.completed,true)

// 7. Stale event isolation: old player emitting late events cannot corrupt new cue.
reset()
prepareVoice('opening','arrival_gate_0')
const oldPre=players[0]
const savedOnPlaying=oldPre.onplaying
const savedOnError=oldPre.onerror
speak('opening','arrival_gate_0')
const activeOnEnded=oldPre.onended
stopVoice('opening')
speak('opening','arrival_gate_1')
const gate1=players[1]
gate1.emitPlaying()
savedOnPlaying?.()
savedOnError?.()
activeOnEnded?.()
assert.equal(voicePending('opening','arrival_gate_1'),true,'stale handlers from previous player must not affect current cue')
assert.equal(voiceClock('arrival_gate_1','opening')?.ended,false)

// 8. NotAllowedError + hide/show suspend/resume: blocked unlock callback must survive hidden unlock attempt.
reset()
let deny=true
playBehavior=()=>deny?Promise.reject(new DOMException('Autoplay blocked','NotAllowedError')):Promise.resolve()
prepareVoice('opening','arrival_gate_0')
speak('opening','arrival_gate_0')
await Promise.resolve()
assert.equal(voiceClock('arrival_gate_0','opening')?.blocked,true)
assert.equal(voicePending('opening','arrival_gate_0'),false,'blocked cue must not stall automatic timers')
// Page hides, stray pointerup fires while hidden (mix.ts clears waiting), then page returns.
document.hidden=true
docEvents.dispatchEvent(new Event('visibilitychange'))
docEvents.dispatchEvent(new Event('pointerup'))
document.hidden=false
docEvents.dispatchEvent(new Event('visibilitychange'))
// Now gesture arrives while visible: must still unlock and play arrival_gate_0!
deny=false
const playsBefore=playLog.length
docEvents.dispatchEvent(new Event('pointerup'))
assert.equal(playLog.length,playsBefore+1,'blocked cue must still unlock on next visible gesture after suspend/resume')
players[0].emitPlaying()
assert.equal(voiceClock('arrival_gate_0','opening')?.playing,true)
assert.equal(voiceClock('arrival_gate_0','opening')?.blocked,false)

console.log('Passed all arrival_gate_0 voice preload recovery, stale-event isolation, no-replay, and blocked-resume unit tests.')
