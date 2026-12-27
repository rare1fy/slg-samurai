// Deterministic media lifecycle tests. No game or player storage is opened.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'

let now=0,media,blocked=false
const players=[],requests=[]
Object.defineProperty(globalThis,'performance',{value:{now:()=>now}})
Object.defineProperty(globalThis,'localStorage',{value:{getItem:()=>null,setItem(){}}})
const elements=new Map()
const element=()=>({dataset:{},setAttribute(){},remove(){},classList:{toggle(){}}})
globalThis.document={hidden:false,baseURI:'file:///test/dist/index.html',createElement:element,
 getElementById(id){
  if(!elements.has(id))elements.set(id,element())
  return elements.get(id)
 }}
globalThis.Audio=class{
 constructor(){players.push(this)}
 dataset={}
 paused=true
 readyState=0
 ended=false
 duration=2
 currentTime=0
 play(){
  if(this.dataset.voice){media=this;requests.push(this.dataset.voice)}
  if(blocked)return Promise.reject({name:'NotAllowedError'})
  return Promise.resolve()
 }
 start(){this.paused=false;this.readyState=4;this.onplaying?.()}
 end(){this.paused=this.ended=true;this.onended?.()}
 pause(){this.paused=true}
 load(){}
 removeAttribute(){this.src=''}
}
const hooks=registerHooks({resolve(path,ctx,next){
 if(path==='./story'&&ctx.parentURL.endsWith('/dialog.ts'))return next('./story.ts',ctx)
 if(path.endsWith('.mp3'))return {url:'data:text/javascript,export default ""',shortCircuit:true}
 return next(path,ctx)
}})
const {bank}=await import('../src/audio-bank.ts')
// Initialize the mixer without running its browser animation loop.
await import('../src/mix.ts')
const visibility=new EventTarget()
globalThis.window=new EventTarget()
document.addEventListener=visibility.addEventListener.bind(visibility)
const {paint,nextLine}=await import('../src/dialog.ts')
const {stopVoice,voicePending,speak,setVoiceEnabled}=await import('../src/voice.ts')
const {incidentOverlay,tickIncident,commandBridge,skippableRaid,stopSounds,streetAt,raidLength}=await import('../src/incident.ts')
const {default:captions}=await import('../src/plain-zh.json',{with:{type:'json'}})
hooks.deregister()
for(const id of ['0_0','0_1','1_0','9_0','9_1','bridge_0','bridge_1','bridge_2','bridge_3','bridge_4','bridge_5','rescue_1','rescue_2','rescue_0','street_0','street_1','street_2','street_3','street_4','heir_order','rice_halt']){
 bank['akamatsu/ja/'+id]='data:audio/mpeg;base64,AA=='
}

// A line still loading can have paused=true. Five seconds after the final
// character is not a reliable end-of-voice signal.
const state={dialogue:'0',step:0,line:0,seen:[]}
const step=()=>{now+=100;return paint(state,.1)}
for(let i=0;i<65;i++)assert(!step())
const first=media
assert.equal(first.dataset.voice,'0_0')
assert(!players.some(a=>a.dataset.voice==='0_1'),'archived dialogue must not be queued')
first.start()
document.hidden=true
visibility.dispatchEvent(new Event('visibilitychange'))
assert(first.paused)
now+=10000
assert(!step())
document.hidden=false
visibility.dispatchEvent(new Event('visibilitychange'))
assert.equal(media,first)
assert(voicePending('story','0_0'))
first.start()
for(let i=0;i<85;i++){
 if(i%5===0)first.ontimeupdate()
 assert(!step())
}
first.end()
assert(!step())
assert(!step())
assert(step())
assert.equal(nextLine(state),'0')
assert.equal(state.dialogue,'')
assert.deepEqual(state.seen,['0'],'washing has its own completed dialogue')
assert(!voicePending('story'),'the inspection must have no overlapping dialogue')
assert.equal(first.src,'')
// Washing opens a new dialogue after the activity completes.
Object.assign(state,{step:1,dialogue:'1',line:0})
assert(!step())
assert.equal(media.dataset.voice,'1_0')
nextLine(state) // reveal text, keep playing
assert(voicePending('story','1_0'))
nextLine(state) // deliberate advance
assert.deepEqual(state.seen,['0','1'])
assert(!players.some(a=>a.dataset.voice==='0_1'))
assert(!voicePending('story'))

// A continuous conversation still reuses its preloaded second take.
Object.assign(state,{step:9,dialogue:'9',line:0})
assert(!step())
assert.equal(media.dataset.voice,'9_0')
const upcoming=players.find(a=>a.dataset.voice==='9_1')
assert(upcoming?.paused&&upcoming.preload==='auto')
nextLine(state)
assert(voicePending('story','9_0'))
nextLine(state)
assert.equal(media,upcoming,'the preloaded take should be reused')
nextLine(state,true)
assert(!voicePending('story'))

// Autoplay refusal, a decoder failure, mute and stalled playback must
// leave all automatic paths usable. No failed line is replayed on a tick.
blocked=true
speak('land','heir_order')
await Promise.resolve()
assert(!voicePending('land'))
blocked=false
speak('opening','rice_halt')
media.onerror()
assert(!voicePending('opening'))
speak('land','heir_order')
now+=9000
assert(!voicePending('land'))
speak('opening','rice_halt')
setVoiceEnabled(false)
assert(!voicePending('opening'))
state.dialogue='0'
state.step=0
state.line=0
for(let i=0;i<49;i++)assert(!step())
assert(Array.from({length:20},step).some(Boolean),'silent dialogue keeps an automatic reading fallback')
nextLine(state,true)
setVoiceEnabled(true)

for(const [incident,from,to] of [
 [{bridge:true,time:1.67},'bridge_0','bridge_1'],
 [{bridge:true,time:5},'bridge_2','bridge_3'],
 [{rescue:true,time:1.6},'rescue_2','rescue_0'],
 [{time:streetAt+7.8},'street_2','street_3'],
 [{time:streetAt+14.99},'street_4',null]
]){
 const s={incident:{...incident,from:[0,0]}}
 incidentOverlay(s)
 const take=media
 assert.equal(take.dataset.voice,from)
 take.start()
 if(from==='bridge_2'||from==='rescue_2'){
  assert(commandBridge(s))
  assert(!commandBridge(s))
 }
 for(let i=0;i<12;i++){
  assert(!tickIncident(s,.1))
  incidentOverlay(s)
  assert.equal(media,take)
  assert(!take.paused)
 }
 take.end()
 assert.equal(tickIncident(s,.1),!to)
 if(to){
  incidentOverlay(s)
  assert.equal(media.dataset.voice,to)
 }
 stopVoice()
}
// A deliberately long take can outlive several cuts. Check the displayed
// text and the real order of play() calls, including when the camera has
// already reached the final shot.
function display(s,id,order=false){
 const svg=incidentOverlay(s)
 assert(svg.replace(/<[^>]*>/g,'').includes(captions[id]),'Wrong caption for '+id)
 assert.equal(media.dataset.voice,id)
 assert.equal(svg.includes('data-act="发令"'),order,'Command availability at '+id)
 if(media.paused)media.start()
 assert(voicePending('incident',id))
 return svg
}
function finishLine(s,next,order=false){
 media.end()
 assert.equal(tickIncident(s,.1),!next)
 if(next)display(s,next,order)
 else stopSounds()
}
{
 requests.length=0
 const s={incident:{time:streetAt+.1,from:[2,3]}}
 display(s,'street_0')
 const first=media
 let blast=false
 for(let i=0;i<155;i++){
  now+=100
  if(i%5===0)first.ontimeupdate()
  const previous=s.incident.time
  assert(!tickIncident(s,.1))
  assert(s.incident.time>previous,'Long speech stopped the street camera')
  const svg=display(s,'street_0')
  assert.equal(media,first)
  blast||=svg.includes('跳过演出')
 }
 assert(blast&&s.incident.time>=streetAt+raidLength)
 assert(skippableRaid(s))
 for(const next of ['street_1','street_2','street_3','street_4'])finishLine(s,next)
 assert(!tickIncident(s,.1),'Do not leave the scene mid-sentence')
 finishLine(s)
 assert.deepEqual(requests,['street_0','street_1','street_2','street_3','street_4'])
}
{
 requests.length=0
 const s={incident:{bridge:true,time:.1,from:[0,0]}}
 display(s,'bridge_0')
 assert(!tickIncident(s,5.2))
 assert.equal(s.incident.time,5)
 display(s,'bridge_0')
 assert(!commandBridge(s),'A keyboard command cannot bypass an earlier speaker')
 finishLine(s,'bridge_1')
 assert(!commandBridge(s))
 media.end()
 assert(!tickIncident(s,.1))
 assert(!commandBridge(s),'Wait until the command line is actually presented')
 display(s,'bridge_2',true)
 assert(commandBridge(s))
 assert(!commandBridge(s))
 assert(!tickIncident(s,.4))
 display(s,'bridge_2')
 assert.equal(s.incident.time,5)
 assert(s.incident.queued&&!s.incident.command)
 finishLine(s,'bridge_3')
 assert(s.incident.command&&!s.incident.queued)
 assert(!tickIncident(s,6))
 assert(s.incident.time>=11)
 display(s,'bridge_3')
 finishLine(s,'bridge_4')
 finishLine(s,'bridge_5')
 assert(!tickIncident(s,.1))
 finishLine(s)
 assert.deepEqual(requests,['bridge_0','bridge_1','bridge_2','bridge_3','bridge_4','bridge_5'])
}
{
 requests.length=0
 const s={incident:{rescue:true,time:.1,from:[0,0]}}
 display(s,'rescue_1')
 assert(!tickIncident(s,2))
 display(s,'rescue_1')
 assert(!commandBridge(s))
 finishLine(s,'rescue_2',true)
 assert(commandBridge(s))
 const waiting=s.incident.time
 assert(!tickIncident(s,1))
 assert(s.incident.time>waiting&&s.incident.queued&&!s.incident.command)
 display(s,'rescue_2')
 finishLine(s,'rescue_0')
 assert.equal(s.incident.time,.1)
 assert(!tickIncident(s,2))
 assert(s.incident.time>=2)
 display(s,'rescue_0')
 finishLine(s)
 assert.deepEqual(requests,['rescue_1','rescue_2','rescue_0'])
}
{
 const s={incident:{time:streetAt+.1,from:[0,0]}}
 display(s,'street_0')
 assert(!tickIncident(s,6))
 assert(skippableRaid(s))
 stopSounds()
 assert(media.paused&&!voicePending('incident'))
 s.incident={time:streetAt+.1,from:[0,0]}
 display(s,'street_0')
 stopSounds()
}
console.log('Passed delayed start, natural end, manual advance, mute, blocked/failed/stalled clips, independent scene clocks and ordered incident dialogue.')
