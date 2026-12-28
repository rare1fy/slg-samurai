// node tests/sfx-webaudio-continuity.mjs
// Verify Web Audio loop shaping (eliminating trailing silence & wheels seam dip),
// zero overlap/leak across scene switches, suspended AudioContext unlock without
// stale playback, network error recovery, and foley.ts slow-network 160ms preheating
// without dumping obsolete cues.
import assert from 'node:assert/strict'
import {bank} from '../src/audio-bank.ts'

for(const id of ['01','02','03','04','05','06','07','08','09','S01','S02','S03','walk','hooves','wheels','latch']){
 bank[id]='https://cdn.test/'+id+'.mp3'
}
for(const key of ['uiTap','uiTap2','uiConfirm','uiBack','uiDeny','uiOpen','page','slash','slash2','bow','bow2','arrowHit','arrowHit2','impact','impact2','block','cloth','plank','plank2','alert','fall','battleStart','cardLift','cardSet','upgrade','spear','armorHit','armorHit2','crit','katana','skillRush','heal','bomb','boss','assist','bolt','seal']){
 bank['fx/'+key]='https://cdn.test/fx/'+key+'.ogg'
}

const layers={},frames=[],audioElements=[]
let now=0,audioClock=0,fetchDelayMs=0,failFetchUrl='',failDecodeUrl='',allowResume=true
const fetches=[]
const scheduledTimers=[]

Object.defineProperty(globalThis,'performance',{value:{now:()=>now}})
Object.defineProperty(globalThis,'localStorage',{value:{getItem:()=>null,setItem(){}}})
globalThis.requestAnimationFrame=fn=>frames.push(fn)
globalThis.window=new EventTarget()
globalThis.document=Object.assign(new EventTarget(),{
 hidden:false,hasFocus:()=>true,
 getElementById:id=>layers[id]??null,
 querySelector:selector=>layers[selector]??null
})
globalThis.Audio=class extends EventTarget{
 constructor(src=''){super();this.src=src;audioElements.push(this)}
 dataset={};volume=1;loop=false;paused=true;ended=false;error=null;currentTime=0
 async play(){this.paused=false;this.onplaying?.()}
 pause(){this.paused=true}
 removeAttribute(name){this[name]=''}
 load(){}
}

// Controllable async fetch to simulate fast vs 280ms slow cellular links.
globalThis.fetch=url=>{
 fetches.push({url,at:now})
 return new Promise((resolve,reject)=>{
  const finish=()=>{
   if(failFetchUrl&&url.includes(failFetchUrl))return reject(new TypeError('Failed to fetch'))
   resolve({ok:true,arrayBuffer:async()=>({url})})
  }
  if(fetchDelayMs<=0)queueMicrotask(finish)
  else scheduledTimers.push({at:now+fetchDelayMs,fn:finish})
 })
}

// Synthetic realistic buffers matching measured walk (2.45s), hooves (4.80s), wheels (4.445s).
class FakeBuffer{
 constructor(channels,length,sampleRate,tag=''){
  this.numberOfChannels=channels;this.length=length;this.sampleRate=sampleRate
  this.duration=length/sampleRate;this.tag=tag
  this._ch=Array.from({length:channels},()=>new Float32Array(length))
 }
 getChannelData(c){return this._ch[c]}
}
function makeSampleBuffer(url){
 const sr=1000 // 1 kHz synthetic rate keeps exact second boundaries fast in Node
 if(url.endsWith('/walk.mp3')){
  const b=new FakeBuffer(1,2450,sr,'walk')
  const d=b.getChannelData(0)
  for(const onset of [10,460,920,1440,1870])for(let i=onset;i<onset+120;i++)d[i]=.5
  return b
 }
 if(url.endsWith('/hooves.mp3')){
  const b=new FakeBuffer(1,4801,sr,'hooves')
  const d=b.getChannelData(0)
  for(let t=10;t<=4200;t+=420)for(let i=t;i<t+60;i++)d[i]=.6
  return b
 }
 if(url.endsWith('/wheels.mp3')){
  const b=new FakeBuffer(1,4445,sr,'wheels')
  const d=b.getChannelData(0)
  // Steady rolling signal 0.08..4.18s, then silent tail 4.25..4.445s.
  for(let i=80;i<4180;i++)d[i]=.4*Math.sin(i*.2)+.3
  return b
 }
 const b=new FakeBuffer(1,200,sr,url.split('/').at(-1))
 b.getChannelData(0).fill(.25)
 return b
}

class FakeParam{
 value=1
 events=[]
 cancelScheduledValues(at){this.events=this.events.filter(e=>e.at<at)}
 setValueAtTime(v,at){this.events.push({type:'set',v,at});this.value=v}
 linearRampToValueAtTime(v,at){this.events.push({type:'ramp',v,at});this.value=v}
 setTargetAtTime(v){this.value=v}
}

const startedSources=[]
let ctxInstance
globalThis.AudioContext=class{
 state='running'
 destination={kind:'destination'}
 constructor(){ctxInstance=this}
 get currentTime(){return audioClock}
 resume(){
  if(!allowResume)return new Promise(()=>{})
  this.state='running';return Promise.resolve()
 }
 createBuffer(ch,len,sr){return new FakeBuffer(ch,len,sr,'shaped')}
 createGain(){
  return {
   gain:new FakeParam(),
   connect(to){this.to=to;return to},
   disconnect(){this.disconnected=true}
  }
 }
 createMediaElementSource(el){return {el,connect(to){return to},disconnect(){}}}
 decodeAudioData(payload){
  if(failDecodeUrl&&payload.url.includes(failDecodeUrl)){
   return Promise.reject(new DOMException('Unable to decode','EncodingError'))
  }
  return Promise.resolve(makeSampleBuffer(payload.url))
 }
 createBufferSource(){
  const src={
   buffer:null,loop:false,loopStart:0,loopEnd:0,
   started:false,stopped:false,disconnected:false,
   start(when=0,offset=0){
    this.started=true;this.when=when;this.offset=offset;this.startedAtMs=now
    startedSources.push(this)
   },
   stop(when=audioClock){
    this.stopAt=when
    if(when<=audioClock){
     this.stopped=true
     this.onended?.()
    }else{
     scheduledTimers.push({at:now+Math.round((when-audioClock)*1000),fn:()=>{
      if(!this.stopped){this.stopped=true;this.onended?.()}
     }})
    }
   },
   connect(to){this.gainNode=to;return to},
   disconnect(){this.disconnected=true}
  }
  return src
 }
}

const flush=async()=>{
 await new Promise(resolve=>setImmediate(resolve))
 await new Promise(resolve=>setImmediate(resolve))
}
async function advance(ms){
 const target=now+ms
 while(true){
  scheduledTimers.sort((a,b)=>a.at-b.at)
  const next=scheduledTimers[0]
  if(!next||next.at>target)break
  scheduledTimers.shift()
  now=next.at
  audioClock=now/1000
  next.fn()
  await flush()
 }
 now=target
 audioClock=now/1000
 await flush()
}

const {mixGame,soundEffect,stopEffect,enableAudio}=await import('../src/mix.ts')
const {fx,prepareFx}=await import('../src/foley.ts')
const activeLoops=()=>startedSources.filter(s=>s.loop&&!s.stopped)
const activeOneShots=()=>startedSources.filter(s=>!s.loop&&!s.stopped)
const oneShotsFor=tag=>startedSources.filter(s=>!s.loop&&s.buffer?.tag===tag)

// 1. Verify loop buffer shaping: silent tails removed & wheels crossfade continuous!
now=100;audioClock=.1
soundEffect('walk',.16,180,true)
soundEffect('hooves',.48,100,true)
soundEffect('wheels',.33,100,true)
await advance(10)
const walkSrc=activeLoops().find(s=>Math.abs(s.buffer.duration-2.325)<.01)
const hoovesSrc=activeLoops().find(s=>Math.abs(s.buffer.duration-4.595)<.01)
const wheelsSrc=activeLoops().find(s=>Math.abs(s.buffer.duration-3.98)<.01)
assert.ok(walkSrc,'walk.mp3 410ms dead tail must be trimmed to ~2.325s')
assert.ok(hoovesSrc,'hooves.mp3 541ms dead tail must be trimmed to ~4.595s')
assert.ok(wheelsSrc,'wheels.mp3 must be overlap-crossfaded to ~3.98s')
assert.equal(audioElements.filter(a=>['walk','hooves','wheels'].includes(a.dataset.effect)&&!a.paused).length,0,'no HTMLAudioElement overlap when Web Audio loop plays')

// Check wheels seam continuity: end of buffer and start of buffer both carry continuous rolling energy (no silent dip).
const wData=wheelsSrc.buffer.getChannelData(0)
const headRms=Math.sqrt(wData.slice(0,100).reduce((s,v)=>s+v*v,0)/100)
const tailRms=Math.sqrt(wData.slice(-100).reduce((s,v)=>s+v*v,0)/100)
assert.ok(headRms>.2&&tailRms>.2,'wheels crossfade must eliminate trailing silence hole at loop wrap')
// Check walk & hooves boundary taper (no click at wrap).
assert.ok(Math.abs(walkSrc.buffer.getChannelData(0)[0])<.05)
assert.ok(Math.abs(hoovesSrc.buffer.getChannelData(0)[0])<.05)

// Same-frame stop + restart (rider -> wagon) produces ZERO overlapping voices!
stopEffect('hooves')
soundEffect('hooves',.33,150,true)
await advance(5)
assert.equal(activeLoops().filter(s=>Math.abs(s.buffer.duration-4.595)<.01).length,1,'same-frame stop+start must never layer two hooves loops')

// Stop all loops -> smooth fade completes and disconnects cleanly.
stopEffect('walk');stopEffect('hooves');stopEffect('wheels')
await advance(50)
assert.equal(activeLoops().length,0,'all loops stopped after fade')
assert.ok(walkSrc.disconnected&&hoovesSrc.disconnected&&wheelsSrc.disconnected,'stopped loop nodes must disconnect')

// 2. Suspended AudioContext -> gesture unlock resumes active loop, never plays stopped loop.
allowResume=false
ctxInstance.state='suspended'
soundEffect('walk',.16,0,true)
await advance(20)
assert.equal(activeLoops().length,0,'suspended AudioContext must not start yet')
allowResume=true
document.dispatchEvent(new Event('pointerdown'))
await advance(20)
assert.equal(activeLoops().length,1,'unlock gesture must start currently desired loop')

// Stop before unlock -> must NOT play when unlocked!
stopEffect('walk')
await advance(50)
allowResume=false
ctxInstance.state='suspended'
soundEffect('walk',.16,0,true)
await advance(10)
stopEffect('walk')
allowResume=true
document.dispatchEvent(new Event('pointerdown'))
await advance(20)
assert.equal(activeLoops().length,0,'stopped loop must not start on later unlock')

// 3. Slow cellular network (280ms):
// (a) Unprepared cold fx cue misses 160ms cutoff and is NOT dumped late as stale audio.
fetchDelayMs=280
const beforeCount=startedSources.length
fx('alert')
await advance(350) // decodes at +280ms (> 160ms deadline)
assert.equal(startedSources.length,beforeCount,'stale cold cue past 160ms must NOT play late')
// Once decoded into cache, a FRESH trigger plays synchronously in 0ms (not blocked by old 550ms cooldown!).
fx('alert')
assert.equal(oneShotsFor('alert.ogg').length,1,'fresh cue after expired miss plays immediately from cache')

// (b) Scene preheating in mixGame eliminates 160ms drops on slow cellular network!
const s={scene:'city',step:100,campaign:{},pos:[0,0],wingPos:[0,0]}
// Opening chase: mixGame warms walk, hooves, and uiTap (the exact cellular-log miss!).
layers.prologue={dataset:{stage:'chase',time:'0'}}
mixGame(s)
await advance(320) // cellular preload completes before user reaches first tap
const uiBefore=oneShotsFor('uiTap.ogg').length+oneShotsFor('uiTap2.ogg').length
fx('uiTap') // tap 1 ("点击上马")
now+=100
fx('uiTap') // tap 2 ("点击擒拿" -> uiTap2)
assert.equal(oneShotsFor('uiTap.ogg').length+oneShotsFor('uiTap2.ogg').length,uiBefore+2,'preheated uiTap and uiTap2 must both play synchronously with 0ms delay on slow network')
delete layers.prologue

// Battle formation: mixGame warms combat cues before fighting starts!
layers.battle={dataset:{phase:'formation'}}
mixGame(s)
await advance(320)
const slashBefore=oneShotsFor('slash.ogg').length+oneShotsFor('slash2.ogg').length
fx('slash');now+=150;fx('slash')
assert.equal(oneShotsFor('slash.ogg').length+oneShotsFor('slash2.ogg').length,slashBefore+2,'battle combat cues preheated during formation must not be swallowed on 280ms network')
delete layers.battle

// Land ranch scene: mixGame warms ranch cues (land-scenes.ts skipped prepareFx for ranch!).
layers['land-scene']={dataset:{scene:'ranch',step:'swing'}}
mixGame(s)
await advance(320)
const bowBefore=oneShotsFor('bow.ogg').length
fx('bow')
assert.equal(oneShotsFor('bow.ogg').length,bowBefore+1,'ranch cues preheated by mixGame must play synchronously')
delete layers['land-scene']

// (c) Pair-cue cold sibling warming & warm-sibling immediate fallback:
// (c1) Direct cold hit on an uncached pair warms BOTH takes so 2nd tap is not swallowed!
bank['fx/coins']='https://cdn.test/fx/coins.ogg'
bank['fx/coins2']='https://cdn.test/fx/coins2.ogg'
fx('coins') // cold hit -> starts fetching BOTH coins and coins2!
await advance(320) // first expired, both now cached
fx('coins') // 2nd tap -> coins2 is ALREADY cached -> plays in 0ms instead of missing again!
assert.equal(oneShotsFor('coins2.ogg').length,1,'cold pair hit must warm sibling take so 2nd tap is not swallowed too')

// (c2) When take 1 is cached and take 2 is still cold over 280ms network,
// calling fx plays warm take 1 immediately in 0ms while warming take 2!
bank['fx/hammer']='https://cdn.test/fx/hammer.ogg'
bank['fx/hammer2']='https://cdn.test/fx/hammer2.ogg'
fetchDelayMs=0
failFetchUrl='hammer2.ogg'
prepareFx(['hammer']) // caches hammer, hammer2 fails transiently
await advance(20)
failFetchUrl=''
fetchDelayMs=280
const hammerBefore=oneShotsFor('hammer.ogg').length
fx('hammer') // uses hammer (warm)
now+=200
fx('hammer') // wants hammer2 (cold over 280ms!) -> falls back to warm hammer immediately in 0ms & warms hammer2!
assert.equal(oneShotsFor('hammer.ogg').length,hammerBefore+2,'warm sibling fallback prevents 2nd tap from being swallowed by 160ms cutoff')
await advance(320)
now+=200
fx('hammer') // hammer2 is now warm too!
assert.ok(oneShotsFor('hammer.ogg').length+oneShotsFor('hammer2.ogg').length>=hammerBefore+3)

// (c3) Short-stop phase continuity: stop <260ms resumes phase; stop >=260ms resets to offset 0 (instant Step 1 attack)!
fetchDelayMs=0
audioClock=now/1000
soundEffect('walk',.16,0,true)
await advance(150) // played 0.15s of walk
stopEffect('walk')
await advance(100) // stopped 100ms (< 260ms) -> resume near 0.15s without double-step
soundEffect('walk',.16,0,true)
await advance(10)
const resumedWalk=activeLoops().find(s=>Math.abs(s.buffer.duration-2.325)<.01)
assert.ok(resumedWalk&&resumedWalk.offset>.1&&resumedWalk.offset<.25,'brief stop <260ms should resume stride phase, got '+resumedWalk?.offset)
stopEffect('walk')
await advance(300) // genuine stop >= 260ms -> reset to offset 0 (immediate Step 1!)
soundEffect('walk',.16,0,true)
await advance(10)
const freshWalk=activeLoops().find(s=>Math.abs(s.buffer.duration-2.325)<.01)
assert.equal(freshWalk?.offset,0,'fresh start after >=260ms stop must start at offset 0 for immediate attack')
stopEffect('walk')
await advance(50)

// (c4) Suspended ctx created before user gesture resumes cleanly when fx() runs after activation.
ctxInstance.state='suspended'
allowResume=true
const sealBefore=oneShotsFor('seal.ogg').length
prepareFx(['seal'])
await advance(20)
fx('seal')
await advance(20)
assert.equal(oneShotsFor('seal.ogg').length,sealBefore+1,'fx() must resume a suspended ctx created earlier by prepareFx')

// (d) Deferred prepareFx while document.hidden drains automatically on return to foreground!
bank['fx/fog']='https://cdn.test/fx/fog.ogg'
fetchDelayMs=0
document.hidden=true
const queued=prepareFx(['fog'])
assert.equal(queued,false,'prepareFx returns false while hidden')
const fetchedFogWhileHidden=fetches.some(f=>f.url.endsWith('/fog.ogg'))
assert.equal(fetchedFogWhileHidden,false,'must not fetch while hidden')
document.hidden=false
document.dispatchEvent(new Event('visibilitychange'))
await advance(20)
assert.ok(fetches.some(f=>f.url.endsWith('/fog.ogg')),'deferred prepareFx must drain on foreground return')

// (e) Network failure on loop decode recovers after backoff; decode error falls back to HTMLAudioElement!
enableAudio(false)
await advance(10)
enableAudio(true)
fetchDelayMs=0
failFetchUrl='walk.mp3'
soundEffect('walk',.16,0,true)
await advance(20)
assert.equal(activeLoops().length,0)
failFetchUrl=''
await advance(1300) // after 1200ms network backoff
soundEffect('walk',.16,0,true)
await advance(20)
assert.equal(activeLoops().length,1,'transient network failure must recover after backoff')

// Corrupt/unsupported decode failure on wheels -> automatically falls back to pooled HTMLAudioElement!
failDecodeUrl='wheels.mp3'
soundEffect('wheels',.33,0,true)
await advance(20)
failDecodeUrl=''
soundEffect('wheels',.33,0,true)
await advance(20)
assert.equal(audioElements.filter(a=>a.dataset.effect==='wheels'&&!a.paused).length,1,'decode error must fall back cleanly to pooled HTMLAudioElement')

// (f) Mute & background hard-stop ALL active & fading Web Audio loops and fallback elements!
soundEffect('hooves',.4,0,true)
await advance(10)
stopEffect('hooves') // now fading
document.hidden=true
document.dispatchEvent(new Event('visibilitychange'))
assert.equal(activeLoops().length,0,'hidden must hard-stop active loops')
assert.equal(audioElements.filter(a=>['walk','hooves','wheels'].includes(a.dataset.effect)&&!a.paused).length,0,'hidden must pause fallback elements')
document.hidden=false
document.dispatchEvent(new Event('visibilitychange'))
enableAudio(false)
assert.equal(activeLoops().length,0)
assert.equal(activeOneShots().length,0)

console.log('PASS sfx-webaudio-continuity: loop trimming/crossfade, zero overlap, unlock without stale play, slow-network 160ms preheating, pair warming, deferred prepare, error recovery and mute/background cleanup.')
