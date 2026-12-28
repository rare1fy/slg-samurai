// Standalone deterministic unit tests for Batch 16:
// street/escort/receipt/rescue/wolf/ranch/cart/river/join short-bubble & short-audio timing,
// prewarming, actual-ended hold, queued-cue continuity, anti-bleed, and interactive-beat safety.
// Runs in pure Node with zero browser/game launch.
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {registerHooks,stripTypeScriptTypes} from 'node:module'
import {resolve} from 'node:path'
import {Group,PerspectiveCamera} from 'three'

// --- 1. Deterministic DOM, rAF & Audio harness ---
let now=0,blocked=false,nextRafId=1
const rafQueue=new Map()
const audioLog=[]
const createdPlayers=[]
let activeVoicePlayer=null
let stageCreatedAtLogLen=-1

Object.defineProperty(globalThis,'performance',{value:{now:()=>now}})
Object.defineProperty(globalThis,'localStorage',{value:{getItem:()=>null,setItem(){}}})
globalThis.matchMedia=()=>({matches:false})
globalThis.getComputedStyle=()=>({fontSize:'14px',lineHeight:'18px',paddingTop:'0px',paddingBottom:'0px'})
globalThis.requestAnimationFrame=fn=>{const id=nextRafId++;rafQueue.set(id,fn);return id}
globalThis.cancelAnimationFrame=id=>{rafQueue.delete(id)}
function stepRaf(ms){
 now+=ms
 const batch=[...rafQueue.entries()]
 rafQueue.clear()
 for(const [,fn] of batch)fn(now)
}

function makeEl(tag='div'){
 const attrs=new Map(),children=[]
 const el={
  tagName:String(tag).toUpperCase(),
  id:'',
  className:'',
  textContent:'',
  hidden:false,
  tabIndex:0,
  clientWidth:390,
  clientHeight:740,
  scrollHeight:20,
  offsetWidth:100,
  offsetHeight:100,
  dataset:{},
  style:{},
  children,
  siblings:[],
  parentElement:null,
  _innerHTML:'',
  set innerHTML(v){this._innerHTML=String(v)},
  get innerHTML(){return this._innerHTML},
  setAttribute(k,v){attrs.set(k,String(v))},
  getAttribute(k){return attrs.get(k)??null},
  append(...items){for(const it of items){children.push(it);if(it&&typeof it==='object')it.parentElement=this}},
  after(...items){for(const it of items)this.siblings.push(it)},
  remove(){
   if(this.parentElement){
    const idx=this.parentElement.children.indexOf(this)
    if(idx>=0)this.parentElement.children.splice(idx,1)
   }
   this.removed=true
  },
  focus(){},
  closest(sel){
   if(sel==='button'&&this.tagName==='BUTTON')return this
   return null
  },
  querySelectorAll(){return []},
  querySelector(sel){
   if(!this._subs)this._subs=new Map()
   if(!this._subs.has(sel)){
    const tag=sel==='canvas'?'canvas':sel.includes('button')||sel.includes('data-land-action')||sel==='.ld-hit'?'button':'div'
    const sub=makeEl(tag)
    if(sel==='[data-land-action=next]')sub.dataset.landAction='next'
    this._subs.set(sel,sub)
   }
   return this._subs.get(sel)
  },
  getBoundingClientRect:()=>({width:120,height:32}),
  classList:{toggle(){}}
 }
 return el
}

const byId=new Map()
const docTarget=new EventTarget()
const winTarget=new EventTarget()
globalThis.window=winTarget
globalThis.document={
 hidden:false,
 baseURI:'file:///test/dist/index.html',
 createElement:tag=>makeEl(tag),
 createElementNS:(_ns,tag)=>makeEl(tag),
 getElementById:id=>{if(!byId.has(id))byId.set(id,makeEl());return byId.get(id)},
 addEventListener:docTarget.addEventListener.bind(docTarget),
 removeEventListener:docTarget.removeEventListener.bind(docTarget)
}

globalThis.Audio=class MockAudio{
 constructor(){
  this.dataset={}
  this.preload=''
  this.src=''
  this.paused=true
  this.ended=false
  this.error=null
  this.networkState=1
  this.readyState=4
  this.duration=1
  this.currentTime=0
  createdPlayers.push(this)
 }
 play(){
  const id=this.dataset.voice
  if(id){
   audioLog.push({type:'play',id,player:this,at:now})
   activeVoicePlayer=this
  }
  if(blocked)return Promise.reject({name:'NotAllowedError'})
  this.paused=false
  this.onplaying?.()
  return Promise.resolve()
 }
 pause(){
  if(!this.paused&&!this.ended&&this.dataset.voice){
   audioLog.push({type:'early-pause',id:this.dataset.voice,player:this,at:now})
  }
  this.paused=true
  if(activeVoicePlayer===this)activeVoicePlayer=null
 }
 finish(){
  if(this.ended)return
  this.currentTime=this.duration
  this.paused=true
  this.ended=true
  if(activeVoicePlayer===this)activeVoicePlayer=null
  audioLog.push({type:'ended',id:this.dataset.voice,player:this,at:now})
  this.onended?.()
 }
 load(){}
 removeAttribute(k){if(k==='src')this.src=''}
}

// --- 2. Load real modules, mocking only WebGL landStage for headless openLandScene ---
let activeStageBubbles=null
let activeStageDraws=[]
let activeStageTell=null
let activeStageScene=''
const faceSpeakLog=[]

const mockStageUrl=new URL('../src/engine/land-stage.ts?mock=1',import.meta.url).href
const mockInspectUrl=new URL('../src/inspection/index.ts?mock=1',import.meta.url).href
const hooks=registerHooks({
 resolve(id,ctx,next){
  if(id==='./engine/land-stage'&&ctx.parentURL.endsWith('/land-scenes.ts')){
   return {url:mockStageUrl,shortCircuit:true}
  }
  if(id==='./inspection'&&ctx.parentURL.endsWith('/land-scenes.ts')){
   return {url:mockInspectUrl,shortCircuit:true}
  }
  if(id.endsWith('.css')||id.endsWith('.mp3')){
   return {url:'data:text/javascript,export default ""',shortCircuit:true}
  }
  if(id.startsWith('.')&&!id.split('/').pop().includes('.')){
   if(existsSync(new URL(id+'.ts',ctx.parentURL)))return next(id+'.ts',ctx)
   if(existsSync(new URL(id+'.js',ctx.parentURL)))return next(id+'.js',ctx)
   if(existsSync(new URL(id+'/index.ts',ctx.parentURL)))return next(id+'/index.ts',ctx)
  }
  return next(id,ctx)
 },
 load(url,ctx,next){
  if(url===mockInspectUrl){
   return {
    source:'export function inspectWolfFile(_h,_m,_o,done){globalThis.__finishWolfInspect=done}',
    format:'module',shortCircuit:true
   }
  }
  if(url===mockStageUrl){
   return {
    source:`
     import {Group,PerspectiveCamera} from 'three'
     import {streetCues} from '${new URL('../src/street-cues.ts',import.meta.url).href}'
     import {headBubbles} from '${new URL('../src/engine/siege-bubbles.ts',import.meta.url).href}'
     import {portraitSpeech} from '${new URL('../src/engine/panels-film.ts',import.meta.url).href}'
     export function landStage(canvas,id){
      globalThis.__onLandStageCreate?.(id)
      const cam=new PerspectiveCamera(38,390/740,.08,169)
      cam.position.set(0,1.6,10);cam.lookAt(0,1.6,0);cam.updateMatrixWorld()
      const actors=Array.from({length:8},()=>{
       const root=new Group(),head=new Group()
       head.position.set(0,1.6,0);root.add(head);root.updateMatrixWorld(true)
       return {root,head}
      })
      const bubbles=headBubbles(canvas,streetCues(id),i=>actors[i],16)
      const tell=id==='escort'?portraitSpeech(canvas):null
      const briefVoices=[
       [.99,139,actors[1].head,'大场源藏','囚车到了。少主得送去黑壁狱。','escort_brief_0'],
       [3.83,141,actors[0].head,'赤松景久','我亲自押送。绫，随我来。','escort_brief_1'],
       [6.61,170,actors[2].head,'关口绫','是！前路交给我。','escort_brief_2'],
       [8.88,141,actors[0].head,'赤松景久','源藏，镇子交给你了。','escort_brief_3'],
       [11.41,139,actors[1].head,'大场源藏','放心，街坊们都在。','escort_brief_4'],
       [13.76,133,actors[3].head,'朝仓义胤','你们等着，我还会回来！','escort_brief_5']
      ]
      const travelVoices=[
       [3.25,170,actors[2].head,'关口绫','那条河边，我小时候常去钓鱼。','escort_travel_0'],
       [7.1,141,actors[0].head,'赤松景久','等收回这片地，咱们再去。','escort_travel_1']
      ]
      globalThis.__setActiveStage?.({id,bubbles,tell})
      return {
       draw(step,u,time,phase,choice,dt,_target,age){
        globalThis.__recordStageDraw?.({id,step,u,time,age,dt})
        tell?.(cam,age,step==='brief'?briefVoices:step==='inbound'&&age<10.66?travelVoices:[])
        bubbles.draw(cam,step==='sentence'?choice:step,age,390,740)
       },
       dispose(){bubbles.dispose()}
      }
     }
    `,
    format:'module',shortCircuit:true
   }
  }
  if(!url.endsWith('.ts'))return next(url,ctx)
  return {source:stripTypeScriptTypes(readFileSync(new URL(url),'utf8'),{mode:'transform'}),format:'module',shortCircuit:true}
 }
})

const {bank}=await import('../src/audio-bank.ts')
const {streetCues,beatVoiceBounds}=await import('../src/street-cues.ts')
const {stories}=await import('../src/land-lines.ts')
const {headBubbles}=await import('../src/engine/siege-bubbles.ts')
const {openLandScene}=await import('../src/land-scenes.ts')
const {prepareVoice,speak,stopVoice,voicePending,voiceClock,setVoiceEnabled}=await import('../src/voice.ts')
hooks.deregister()

// Seed audio bank for all street/land/join cues
for(const id of [
 'cue_receipt_dispatch','cue_escort_board','cue_escort_depart','cue_escort_arrive',
 'escort_brief_0','escort_brief_1','escort_brief_2','escort_brief_3','escort_brief_4','escort_brief_5',
 'escort_travel_0','escort_travel_1',
 'cue_rescue_fire','cue_rescue_lift','cue_rescue_free',
 'cue_wolf_hearing','cue_wolf_admit','cue_wolf_verdict','cue_wolf_stash','cue_wolf_chase',
 'riot_1','cue_ranch_block','riot_2','cue_ranch_chase',
 'cue_cart_board','cue_cart_empty',
 'river_banks','river_flow',
 'join_entry_0','join_entry_1','join_entry_2','join_pay_0','join_pay_1'
]){
 bank['akamatsu/ja/'+id]='data:audio/ogg;base64,AA=='
}

// --- Part 1: Real Ogg audio duration vs streetCues span & beatVoiceBounds audit ---
function oggDuration(id){
 const file=resolve('src/audio/akamatsu/ja',id+'.ogg')
 assert.ok(existsSync(file),'missing ogg file '+id)
 const buf=readFileSync(file)
 let pos=0,sr=48000,pre=0,lastG=0n,p=0
 while(pos+27<=buf.length){
  if(buf.toString('ascii',pos,pos+4)!=='OggS')break
  const g=buf.readBigInt64LE(pos+6),n=buf[pos+26]
  let bl=0;for(let i=0;i<n;i++)bl+=buf[pos+27+i]
  const bs=pos+27+n
  if(p===0){
   if(buf.toString('ascii',bs,bs+8)==='OpusHead'){pre=buf.readUInt16LE(bs+10);sr=48000}
   else if(buf.toString('ascii',bs+1,bs+7)==='vorbis'){sr=buf.readUInt32LE(bs+12)}
  }
  if(g>=0n)lastG=g
  pos=bs+bl;p++
 }
 return Number(lastG-BigInt(pre))/sr
}

for(const scene of ['receipt','receiptWolf','escort','return','rescue','wolf','ranch','cart']){
 const validSteps=new Set(stories[scene].slice(1).map(b=>b[0]))
 if(scene==='wolf'){validSteps.add('confess');validSteps.add('track')}
 const cues=streetCues(scene).filter(c=>validSteps.has(c.step))
 // Every voiced reachable cue must have span >= actual audio duration
 for(const c of cues){
  if(!c.id)continue
  const dur=oggDuration(c.id)
  assert.ok(c.span>=dur,`${scene}/${c.step} ${c.id}: span ${c.span}s < real audio ${dur.toFixed(3)}s`)
 }
 // No same-step bubble overlap in streetCues
 const byStep=new Map()
 for(const c of cues){
  if(!byStep.has(c.step))byStep.set(c.step,[])
  byStep.get(c.step).push(c)
 }
 for(const [step,list] of byStep){
  list.sort((a,b)=>a.at-b.at)
  for(let i=0;i<list.length-1;i++){
   assert.ok(list[i].at+list[i].span<=list[i+1].at,
    `bubble overlap in ${scene}/${step}: ${list[i].id} (${list[i].at}+${list[i].span}) > ${list[i+1].id} (${list[i+1].at})`)
  }
 }
}

// Verify beatVoiceBounds covers every non-siege scene accurately
assert.deepEqual(beatVoiceBounds('receipt','dispatch'),{first:'cue_receipt_dispatch',last:'cue_receipt_dispatch'})
assert.deepEqual(beatVoiceBounds('receiptWolf','dispatch'),{first:'cue_receipt_dispatch',last:'cue_receipt_dispatch'})
assert.deepEqual(beatVoiceBounds('receipt','ride'),{})
assert.deepEqual(beatVoiceBounds('escort','brief'),{first:'escort_brief_0',last:'escort_brief_5'})
assert.deepEqual(beatVoiceBounds('escort','board'),{first:'cue_escort_board',last:'cue_escort_board'})
assert.deepEqual(beatVoiceBounds('escort','depart'),{first:'cue_escort_depart',last:'cue_escort_depart'})
assert.deepEqual(beatVoiceBounds('escort','inbound'),{first:'escort_travel_0',last:'escort_travel_1'})
assert.deepEqual(beatVoiceBounds('escort','arrive'),{first:'cue_escort_arrive',last:'cue_escort_arrive'})
assert.deepEqual(beatVoiceBounds('return','inbound'),{})
assert.deepEqual(beatVoiceBounds('return','arrive'),{first:'cue_escort_arrive',last:'cue_escort_arrive'})
assert.deepEqual(beatVoiceBounds('rescue','free'),{first:'cue_rescue_free',last:'cue_rescue_free'})
assert.deepEqual(beatVoiceBounds('wolf','testimony'),{first:'cue_wolf_admit',last:'cue_wolf_verdict'})
assert.deepEqual(beatVoiceBounds('wolf','sentence','confess'),{first:'cue_wolf_stash',last:'cue_wolf_stash'})
assert.deepEqual(beatVoiceBounds('wolf','sentence','track'),{first:'cue_wolf_chase',last:'cue_wolf_chase'})
assert.deepEqual(beatVoiceBounds('ranch','order'),{first:'riot_2',last:'riot_2'})
assert.deepEqual(beatVoiceBounds('ranch','prepare'),{first:'cue_ranch_chase',last:'cue_ranch_chase'})
assert.deepEqual(beatVoiceBounds('cart','reveal'),{first:'cue_cart_empty',last:'cue_cart_empty'})
assert.deepEqual(beatVoiceBounds('river','banks'),{first:'river_banks',last:'river_banks'})
assert.deepEqual(beatVoiceBounds('river','flow'),{first:'river_flow',last:'river_flow'})
console.log('[PASS] Part 1: Real Ogg durations <= span & beatVoiceBounds verified across all 8 street-cue scenes')

// --- Part 2: headBubbles lifecycle (hold while speaking, ordered queue without premature bubble, step cleanup, muted/blocked) ---
function resetAudio(){
 stopVoice()
 audioLog.length=0
 createdPlayers.length=0
 activeVoicePlayer=null
 blocked=false
 setVoiceEnabled(true)
}
const cam=new PerspectiveCamera(38,390/740,.08,169)
cam.position.set(0,1.6,10);cam.lookAt(0,1.6,0);cam.updateMatrixWorld()
function makeActor(){
 const root=new Group(),head=new Group()
 head.position.set(0,1.6,0);root.add(head);root.updateMatrixWorld(true)
 return {root,head}
}

// 2A. Bubble stays visible at full opacity while voicePending is true past c.at + c.span, then removes on onended
{
 resetAudio()
 const anchor=makeEl('canvas'),actor=makeActor()
 const c={step:'dispatch',actor:0,at:.04,span:1,bubble:'回城！',dx:0,lift:6,id:'cue_receipt_dispatch'}
 const hb=headBubbles(anchor,[c],()=>actor,16)
 const layer=anchor.siblings[0]
 hb.draw(cam,'dispatch',.04,390,740)
 assert.equal(layer.children.length,1)
 assert.equal(activeVoicePlayer?.dataset.voice,'cue_receipt_dispatch')
 // Past span (age=1.25 > 1.04) while audio is STILL playing: bubble MUST remain visible at opacity 1
 hb.draw(cam,'dispatch',1.25,390,740)
 assert.equal(layer.children.length,1,'bubble removed before audio finished')
 assert.equal(layer.children[0].style.opacity,'1','bubble faded out mid-sentence')
 // Actual ended event fires -> next draw removes bubble cleanly
 activeVoicePlayer.finish()
 hb.draw(cam,'dispatch',1.27,390,740)
 assert.equal(layer.children.length,0,'bubble lingered after audio ended past span')
 hb.dispose()
}

// 2B. Sequential multi-cue overlap (join_entry_0 1.82s vs join_entry_1 at 2.12s):
//     c1 bubble stays until onended; c2 does NOT show prematurely; c2 reuses prewarmed player and shows on dequeue
{
 resetAudio()
 const anchor=makeEl('canvas'),a0=makeActor(),a1=makeActor()
 const c0={step:'entry',actor:130,at:.48,span:1.39,bubble:'是荒木甚内！',dx:0,lift:6,id:'join_entry_0'}
 const c1={step:'entry',actor:144,at:2.12,span:1.4,bubble:'快让道！',dx:0,lift:6,id:'join_entry_1'}
 const hb=headBubbles(anchor,[c0,c1],id=>id===130?a0:a1,16)
 const layer=anchor.siblings[0]
 hb.draw(cam,'entry',.48,390,740)
 const p0=activeVoicePlayer
 assert.equal(p0.dataset.voice,'join_entry_0')
 const prewarmed1=createdPlayers.find(p=>p.dataset.voice==='join_entry_1')
 assert.ok(prewarmed1&&prewarmed1.paused,'c1 must be prewarmed as soon as c0 speaks')
 // At age=2.15: c0 exceeded span (1.87) and c1 is due (2.12), but c0 is still playing!
 hb.draw(cam,'entry',2.15,390,740)
 assert.equal(layer.children.length,1,'c1 bubble must not appear while c0 is still speaking')
 assert.equal(layer.children[0].dataset.actor,'130','c0 must remain the visible speaker')
 assert.equal(activeVoicePlayer,p0,'c0 must not be interrupted by c1')
 // c0 finishes at age=2.34 -> c1 immediately dequeues, reuses prewarmed1, and renders bubble
 p0.finish()
 hb.draw(cam,'entry',2.34,390,740)
 assert.equal(activeVoicePlayer,prewarmed1,'c1 must reuse its prewarmed Audio element')
 assert.equal(layer.children.length,1)
 assert.equal(layer.children[0].dataset.actor,'144')
 // c1 still speaking past original 2.12+1.40=3.52 -> stays visible until onended
 hb.draw(cam,'entry',3.60,390,740)
 assert.equal(layer.children.length,1)
 assert.equal(layer.children[0].style.opacity,'1')
 prewarmed1.finish()
 hb.draw(cam,'entry',3.80,390,740)
 assert.equal(layer.children.length,0)
 hb.dispose()
}

// 2C. Step cut clears queued cues (anti-bleed across beats)
{
 resetAudio()
 const anchor=makeEl('canvas'),a0=makeActor(),a1=makeActor()
 const c0={step:'testimony',actor:1,at:.28,span:1.64,bubble:'是我干的……',dx:0,lift:6,id:'cue_wolf_admit'}
 const c1={step:'testimony',actor:2,at:2.39,span:3.22,bubble:'画押，押往黑壁狱！',dx:0,lift:6,id:'cue_wolf_verdict'}
 const hb=headBubbles(anchor,[c0,c1],id=>id===1?a0:a1,16)
 hb.draw(cam,'testimony',.28,390,740)
 hb.draw(cam,'testimony',2.40,390,740) // queues c1
 stopVoice('land')
 hb.draw(cam,'confess',0,390,740)
 assert.equal(activeVoicePlayer,null,'queued cue from previous step must not bleed into next step')
 hb.dispose()
}

// 2D. Muted / blocked autoplay still shows bubble for exact span and never stalls
{
 resetAudio()
 blocked=true
 const anchor=makeEl('canvas'),a0=makeActor()
 const c={step:'dispatch',actor:0,at:.04,span:1,bubble:'回城！',dx:0,lift:6,id:'cue_receipt_dispatch'}
 const hb=headBubbles(anchor,[c],()=>a0,16)
 const layer=anchor.siblings[0]
 hb.draw(cam,'dispatch',.04,390,740)
 await Promise.resolve() // let rejected play() settle blocked=true
 assert.equal(voicePending('land'),false)
 hb.draw(cam,'dispatch',.5,390,740)
 assert.equal(layer.children.length,1,'blocked voice must still display bubble during span')
 hb.draw(cam,'dispatch',1.06,390,740)
 assert.equal(layer.children.length,0,'blocked voice bubble must exit cleanly after span')
 hb.dispose()
}
console.log('[PASS] Part 2: headBubbles hold-until-ended, ordered queue, anti-bleed & blocked fallback verified')

// --- Part 3: Headless openLandScene full timing & prewarm verification ---
function runScene(id,evidence,opts={}){
 resetAudio()
 blocked=!!opts.blocked
 rafQueue.clear()
 activeStageDraws=[]
 stageCreatedAtLogLen=-1
 const host=makeEl('div')
 let finished=null
 globalThis.__onLandStageCreate=()=>{stageCreatedAtLogLen=createdPlayers.length}
 globalThis.__setActiveStage=s=>{activeStageScene=s.id;activeStageBubbles=s.bubbles;activeStageTell=s.tell}
 globalThis.__recordStageDraw=d=>{activeStageDraws.push(d)}
 openLandScene(host,id,(result,rioters)=>{finished={result,rioters}},evidence)
 const layer=host.children[0]
 return {host,layer,get finished(){return finished}}
}
function advanceFrames(count,dtMs=50){
 for(let i=0;i<count;i++)stepRaf(dtMs)
}

// 3A. receipt (reproduces events.jsonl 1853.573s cue_receipt_dispatch truncation!)
{
 const s=runScene('receipt')
 // Prewarmed BEFORE landStage() initialized Three.js!
 assert.ok(stageCreatedAtLogLen>=1,'cue_receipt_dispatch must be prewarmed before landStage()')
 const prewarmed=createdPlayers[0]
 assert.equal(prewarmed.dataset.voice,'cue_receipt_dispatch')
 assert.equal(s.layer.dataset.step,'dispatch')
 // Advance past at=0.04s -> reuses prewarmed player!
 advanceFrames(2,40) // age=0.04 (first tick dt=0, second tick dt=0.04)
 assert.equal(activeVoicePlayer,prewarmed,'cue_receipt_dispatch must reuse prewarmed player')
 // Simulate slow load/decode: still playing past dispatch duration 1.05s (up to ~1.35s)
 advanceFrames(28,50) // +1.40s -> age=1.44 >= 1.05
 assert.equal(s.layer.dataset.step,'dispatch','dispatch must wait for actual ended event instead of cutting off')
 assert.equal(audioLog.filter(e=>e.type==='early-pause').length,0,'ZERO early-pause allowed!')
 // Verify animation clock (time) kept advancing while holding (no freeze!)
 const tailDraws=activeStageDraws.slice(-5)
 assert.ok(tailDraws.at(-1).time>tailDraws[0].time,'animation time must keep advancing while waiting for voice')
 assert.equal(tailDraws.at(-1).u,1,'shot progress clamped cleanly at 1 while waiting')
 // Actual ended event fires -> immediately transitions to ride on next tick
 prewarmed.finish()
 stepRaf(50)
 assert.equal(s.layer.dataset.step,'ride','must enter ride immediately after cue_receipt_dispatch ends')
 // Finish ride (7.5s) + office (1.32s)
 advanceFrames(200,50)
 assert.equal(s.finished?.result,'done')
 assert.equal(audioLog.filter(e=>e.type==='early-pause').length,0)
}

// 3B. receiptWolf (dispatch duration 0.84s < 0.04 + 0.944 = 0.984s — previously 100% truncated!)
{
 const s=runScene('receiptWolf')
 const prewarmed=createdPlayers[0]
 assert.equal(prewarmed.dataset.voice,'cue_receipt_dispatch')
 advanceFrames(2,40)
 assert.equal(activeVoicePlayer,prewarmed)
 // Past 0.84s beat duration -> must still stay on dispatch until ended
 advanceFrames(20,50)
 assert.equal(s.layer.dataset.step,'dispatch','receiptWolf dispatch (0.84s) must hold for cue_receipt_dispatch')
 assert.equal(audioLog.filter(e=>e.type==='early-pause').length,0)
 prewarmed.finish()
 stepRaf(50)
 assert.equal(s.layer.dataset.step,'ride')
 advanceFrames(140,50)
 assert.equal(s.finished?.result,'done')
}

// 3C. escort: prewarm chain (brief -> claim interactive -> warrant -> board -> depart -> inbound -> arrive) + zero truncation
{
 const s=runScene('escort')
 assert.equal(createdPlayers[0]?.dataset.voice,'escort_brief_0','escort_brief_0 prewarmed before landStage')
 // Walk through brief (16.68s) finishing each escort_brief_0..5 naturally
 for(let i=0;i<360&&s.layer.dataset.step==='brief';i++){
  stepRaf(50)
  if(activeVoicePlayer)activeVoicePlayer.finish()
 }
 assert.equal(s.layer.dataset.step,'claim')
 // Interactive beat claim MUST NEVER auto-skip!
 advanceFrames(40,50)
 assert.equal(s.layer.dataset.step,'claim','interactive claim beat must never auto-skip')
 // Player clicks claim -> enters warrant (1.28s) -> must prewarm cue_escort_board
 const hit=s.layer.querySelector('.ld-hit')
 s.layer.onclick({stopPropagation(){},target:hit})
 assert.equal(s.layer.dataset.step,'warrant')
 const boardPre=createdPlayers.find(p=>p.dataset.voice==='cue_escort_board')
 assert.ok(boardPre&&boardPre.paused,'warrant must prewarm cue_escort_board')
 // Advance through warrant -> enters board -> reuses boardPre -> prewarms cue_escort_depart
 advanceFrames(30,50)
 assert.equal(s.layer.dataset.step,'board')
 advanceFrames(4,50)
 assert.equal(activeVoicePlayer,boardPre,'board must reuse prewarmed cue_escort_board')
 const departPre=createdPlayers.find(p=>p.dataset.voice==='cue_escort_depart')
 assert.ok(departPre&&departPre.paused,'board must prewarm cue_escort_depart once cue_escort_board starts')
 // Hold board past 2.43s while boardPre still playing -> must NOT truncate
 advanceFrames(55,50)
 assert.equal(s.layer.dataset.step,'board','board must hold while cue_escort_board is still pending')
 boardPre.finish()
 stepRaf(50)
 assert.equal(s.layer.dataset.step,'depart')
 // depart -> reuses departPre -> prewarms escort_travel_0 -> holds past 1.22s if still playing
 advanceFrames(2,50)
 assert.equal(activeVoicePlayer,departPre,'depart must reuse prewarmed cue_escort_depart')
 const travel0Pre=createdPlayers.find(p=>p.dataset.voice==='escort_travel_0')
 assert.ok(travel0Pre&&travel0Pre.paused,'depart must prewarm escort_travel_0')
 advanceFrames(30,50)
 assert.equal(s.layer.dataset.step,'depart','depart must hold while cue_escort_depart is still pending')
 departPre.finish()
 stepRaf(50)
 assert.equal(s.layer.dataset.step,'inbound')
 // inbound -> escort_travel_0 reuses travel0Pre -> escort_travel_1 starts -> cue_escort_arrive prewarmed ONLY near end (age >= 11.55)
 advanceFrames(68,50) // ~3.35s
 assert.equal(activeVoicePlayer,travel0Pre,'inbound must reuse prewarmed escort_travel_0')
 assert.ok(!createdPlayers.some(p=>p.dataset.voice==='cue_escort_arrive'),'must not clobber escort_travel_1 preload early')
 travel0Pre.finish()
 advanceFrames(80,50) // ~7.35s -> escort_travel_1 starts
 assert.equal(activeVoicePlayer?.dataset.voice,'escort_travel_1')
 activeVoicePlayer.finish()
 advanceFrames(90,50) // ~11.85s -> within 4.5s of 16.05 -> prewarms cue_escort_arrive
 const arrivePre=createdPlayers.find(p=>p.dataset.voice==='cue_escort_arrive')
 assert.ok(arrivePre&&arrivePre.paused,'inbound must prewarm cue_escort_arrive before arrive')
 // Reach arrive
 for(let i=0;i<100&&s.layer.dataset.step==='inbound';i++)stepRaf(50)
 assert.equal(s.layer.dataset.step,'arrive')
 advanceFrames(10,50) // 0.45s >= 0.36
 assert.equal(activeVoicePlayer,arrivePre,'arrive must reuse prewarmed cue_escort_arrive')
 // Hold arrive past 2.48s -> scene MUST NOT close or truncate cue_escort_arrive
 advanceFrames(55,50)
 assert.equal(s.finished,null,'escort must not close while cue_escort_arrive is still playing')
 arrivePre.finish()
 stepRaf(50)
 assert.equal(s.finished?.result,'done')
 assert.equal(audioLog.filter(e=>e.type==='early-pause').length,0)
}

// 3D. wolf: queued cue_wolf_verdict dequeued even if cue_wolf_admit ends AFTER testimony duration 5.5s!
{
 const s=runScene('wolf',{verified:2,record(){}})
 assert.equal(s.layer.dataset.step,'testimony')
 const admitPre=createdPlayers[0]
 assert.equal(admitPre.dataset.voice,'cue_wolf_admit','verified wolf must prewarm cue_wolf_admit before landStage')
 advanceFrames(8,50) // 0.35s >= 0.28
 assert.equal(activeVoicePlayer,admitPre)
 const verdictPre=createdPlayers.find(p=>p.dataset.voice==='cue_wolf_verdict')
 assert.ok(verdictPre&&verdictPre.paused,'headBubbles must prewarm cue_wolf_verdict')
 // Stall cue_wolf_admit past 5.5s (e.g. to 5.65s) while cue_wolf_verdict is queued!
 advanceFrames(110,50) // +5.50s -> age=5.85 >= 5.50
 assert.equal(s.layer.dataset.step,'testimony')
 assert.equal(activeVoicePlayer,admitPre)
 // Now cue_wolf_admit finishes AFTER duration -> next tick MUST dequeue cue_wolf_verdict instead of skipping to sentence!
 admitPre.finish()
 stepRaf(50)
 assert.equal(s.layer.dataset.step,'testimony','must stay on testimony for queued cue_wolf_verdict!')
 assert.equal(activeVoicePlayer,verdictPre,'cue_wolf_verdict must dequeue and reuse prewarmed player')
 const stashPre=createdPlayers.find(p=>p.dataset.voice==='cue_wolf_stash')
 assert.ok(stashPre&&stashPre.paused,'testimony must prewarm cue_wolf_stash once cue_wolf_verdict starts')
 advanceFrames(20,50)
 assert.equal(s.layer.dataset.step,'testimony')
 verdictPre.finish()
 stepRaf(50)
 assert.equal(s.layer.dataset.step,'sentence')
 assert.equal(activeVoicePlayer,stashPre,'sentence must reuse prewarmed cue_wolf_stash')
 advanceFrames(70,50) // past 2.96s
 assert.equal(s.finished,null,'wolf must hold sentence until cue_wolf_stash ends')
 stashPre.finish()
 stepRaf(50)
 assert.equal(s.finished?.result,'confess')
 assert.equal(audioLog.filter(e=>e.type==='early-pause').length,0)
}

// 3E. ranch: all 4 cues prewarmed (riot_1, cue_ranch_block, riot_2, cue_ranch_chase), prepare holds until ended, swing never skipped
{
 const s=runScene('ranch')
 assert.equal(s.layer.dataset.step,'homeRide')
 const riot1Pre=createdPlayers[0]
 assert.equal(riot1Pre.dataset.voice,'riot_1')
 for(let i=0;i<100&&s.layer.dataset.step==='homeRide';i++)stepRaf(50)
 assert.equal(s.layer.dataset.step,'warning')
 advanceFrames(3,50)
 assert.equal(activeVoicePlayer,riot1Pre)
 const blockPre=createdPlayers.find(p=>p.dataset.voice==='cue_ranch_block')
 assert.ok(blockPre&&blockPre.paused,'warning must prewarm cue_ranch_block')
 riot1Pre.finish()
 for(let i=0;i<90&&s.layer.dataset.step==='warning';i++)stepRaf(50)
 assert.equal(s.layer.dataset.step,'signal')
 advanceFrames(35,50) // ~1.7s >= 1.55
 assert.equal(activeVoicePlayer,blockPre,'signal must reuse prewarmed cue_ranch_block')
 blockPre.finish()
 // Near end of signal (10.85 - 4.5 = 6.35s) -> prewarms riot_2
 advanceFrames(100,50) // ~6.7s
 const riot2Pre=createdPlayers.find(p=>p.dataset.voice==='riot_2')
 assert.ok(riot2Pre&&riot2Pre.paused,'signal must prewarm riot_2')
 for(let i=0;i<100&&s.layer.dataset.step==='signal';i++)stepRaf(50)
 assert.equal(s.layer.dataset.step,'order')
 advanceFrames(2,50)
 assert.equal(activeVoicePlayer,riot2Pre,'order must reuse prewarmed riot_2')
 const chasePre=createdPlayers.find(p=>p.dataset.voice==='cue_ranch_chase')
 assert.ok(chasePre&&chasePre.paused,'order must prewarm cue_ranch_chase')
 riot2Pre.finish()
 for(let i=0;i<70&&s.layer.dataset.step==='order';i++)stepRaf(50)
 assert.equal(s.layer.dataset.step,'prepare')
 advanceFrames(52,50) // 2.55s >= 2.51
 assert.equal(activeVoicePlayer,chasePre,'prepare must reuse prewarmed cue_ranch_chase')
 // Hold prepare past 4.86s while chasePre still playing -> must NOT cut into swing
 advanceFrames(60,50)
 assert.equal(s.layer.dataset.step,'prepare','prepare must hold while cue_ranch_chase is pending')
 chasePre.finish()
 stepRaf(50)
 assert.equal(s.layer.dataset.step,'swing')
 // Interactive swing must not auto-skip
 advanceFrames(20,50)
 assert.equal(s.layer.dataset.step,'swing')
 // Clean up ranch scene listeners by ending swing cleanly
 assert.equal(audioLog.filter(e=>e.type==='early-pause').length,0)
}

// 3F. return, rescue, cart, river prewarm & actual-ended completion
{
 // return
 const ret=runScene('return')
 assert.equal(ret.layer.dataset.step,'inbound')
 advanceFrames(70,50) // 3.45s -> 7.6 - 3.45 = 4.15 <= 4.5 -> prewarms cue_escort_arrive
 const arrPre=createdPlayers.find(p=>p.dataset.voice==='cue_escort_arrive')
 assert.ok(arrPre&&arrPre.paused,'return/inbound must prewarm cue_escort_arrive')
 for(let i=0;i<100&&ret.layer.dataset.step==='inbound';i++)stepRaf(50)
 assert.equal(ret.layer.dataset.step,'arrive')
 advanceFrames(10,50)
 assert.equal(activeVoicePlayer,arrPre)
 advanceFrames(55,50) // past 2.48s
 assert.equal(ret.finished,null,'return/arrive must hold until cue_escort_arrive ends')
 arrPre.finish()
 stepRaf(50)
 assert.equal(ret.finished?.result,'done')

 // rescue
 const res=runScene('rescue')
 const firePre=createdPlayers[0]
 assert.equal(firePre.dataset.voice,'cue_rescue_fire')
 advanceFrames(9,50)
 assert.equal(activeVoicePlayer,firePre)
 firePre.finish()
 for(let i=0;i<60&&res.layer.dataset.step==='fire';i++)stepRaf(50)
 assert.equal(res.layer.dataset.step,'beam')
 const liftPre=createdPlayers.find(p=>p.dataset.voice==='cue_rescue_lift')
 assert.ok(liftPre&&liftPre.paused,'beam must prewarm cue_rescue_lift')
 res.layer.onclick({stopPropagation(){},target:res.layer.querySelector('.ld-hit')})
 assert.equal(res.layer.dataset.step,'lift')
 advanceFrames(2,50)
 assert.equal(activeVoicePlayer,liftPre)
 liftPre.finish()
 for(let i=0;i<30&&res.layer.dataset.step==='lift';i++)stepRaf(50)
 assert.equal(res.layer.dataset.step,'shackle')
 const freePre=createdPlayers.find(p=>p.dataset.voice==='cue_rescue_free')
 assert.ok(freePre&&freePre.paused,'shackle must prewarm cue_rescue_free')
 res.layer.onclick({stopPropagation(){},target:res.layer.querySelector('.ld-hit')})
 assert.equal(res.layer.dataset.step,'free')
 advanceFrames(39,50) // 1.90s >= 1.84
 assert.equal(activeVoicePlayer,freePre)
 advanceFrames(40,50) // past 3.27s
 assert.equal(res.finished,null,'rescue/free must hold until cue_rescue_free ends')
 freePre.finish()
 stepRaf(50)
 assert.equal(res.finished?.result,'done')

 // cart
 const crt=runScene('cart')
 const decoyPre=createdPlayers[0]
 assert.equal(decoyPre.dataset.voice,'cue_cart_board')
 advanceFrames(5,50) // 0.20s >= 0.17
 assert.equal(activeVoicePlayer,decoyPre)
 decoyPre.finish()
 for(let i=0;i<70&&crt.layer.dataset.step==='decoy';i++)stepRaf(50)
 assert.equal(crt.layer.dataset.step,'escape')
 for(let i=0;i<95&&crt.layer.dataset.step==='escape';i++)stepRaf(50)
 assert.equal(crt.layer.dataset.step,'inspect')
 const emptyPre=createdPlayers.find(p=>p.dataset.voice==='cue_cart_empty')
 assert.ok(emptyPre&&emptyPre.paused,'cart/inspect must prewarm cue_cart_empty')
 crt.layer.onclick({stopPropagation(){},target:crt.layer.querySelector('.ld-hit')})
 assert.equal(crt.layer.dataset.step,'reveal')
 advanceFrames(26,50) // 1.25s >= 1.21
 assert.equal(activeVoicePlayer,emptyPre)
 advanceFrames(45,50) // past 3.21s
 assert.equal(crt.finished,null,'cart/reveal must hold until cue_cart_empty ends')
 emptyPre.finish()
 stepRaf(50)
 assert.equal(crt.finished?.result,'done')

 // river
 const riv=runScene('river')
 const banksPre=createdPlayers[0]
 assert.equal(banksPre.dataset.voice,'river_banks')
 assert.equal(activeVoicePlayer,banksPre,'river/banks must consume prewarmed river_banks')
 banksPre.finish()
 for(let i=0;i<80&&riv.layer.dataset.step==='banks';i++)stepRaf(50)
 assert.equal(riv.layer.dataset.step,'open')
 const flowPre=createdPlayers.find(p=>p.dataset.voice==='river_flow')
 assert.ok(flowPre&&flowPre.paused,'river/open must prewarm river_flow')
 riv.layer.onclick({stopPropagation(){},target:riv.layer.querySelector('.ld-hit')})
 assert.equal(riv.layer.dataset.step,'flow')
 advanceFrames(27,50) // 1.30s >= 1.25
 assert.equal(activeVoicePlayer,flowPre)
 flowPre.finish()
 for(let i=0;i<110&&!riv.finished;i++)stepRaf(50)
 assert.equal(riv.finished?.result,'done')
}

// 3G. Fast-forward stops voice cleanly (anti-page-bleed) & blocked autoplay never hangs
{
 const s=runScene('receipt')
 advanceFrames(2,40)
 assert.ok(voicePending('land','cue_receipt_dispatch'))
 const fast=s.layer.querySelector('[data-land-action=next]')
 s.layer.onclick({stopPropagation(){},target:fast})
 assert.equal(s.layer.dataset.step,'ride')
 assert.equal(voicePending('land'),false,'fast-forward must stop previous beat voice immediately (no page bleed)')
 // Fast-forward remaining beats to close cleanly
 s.layer.onclick({stopPropagation(){},target:fast})
 s.layer.onclick({stopPropagation(){},target:fast})
 assert.equal(s.finished?.result,'done')
 assert.equal(voicePending('land'),false)

 // Blocked autoplay must never stall receipt/dispatch
 const s2=runScene('receipt',undefined,{blocked:true})
 advanceFrames(2,40)
 await Promise.resolve()
 assert.equal(voicePending('land'),false)
 advanceFrames(25,50) // 1.29s > 1.05s
 assert.equal(s2.layer.dataset.step,'ride','blocked autoplay must not stall beat transition')
 const fast2=s2.layer.querySelector('[data-land-action=next]')
 s2.layer.onclick({stopPropagation(){},target:fast2})
 s2.layer.onclick({stopPropagation(){},target:fast2})
 assert.equal(s2.finished?.result,'done')
}

console.log('PASS street-cues-timing: all Ogg span parity, headBubbles lifecycle, prewarming, actual-ended holds, anti-bleed & blocked fallbacks verified.')
