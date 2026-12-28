import {bank} from './audio-bank.ts'

// Relative level, minimum interval in real milliseconds, optional second take.
const combat={
 katana:[.36,160],slash:[.22,110,2],armorHit:[.32,95,2],impact:[.32,100,2],
 crit:[.42,220],block:[.32,130],bow:[.26,120,2],arrowHit:[.3,95,2],spear:[.24,110],
 heal:[.25,290],bomb:[.38,275],boss:[.36,380],fall:[.28,240],assist:[.29,380],
 skillRush:[.26,190],battleStart:[.34,500]
} as const
// These four existing one-shots are stored next to the longer movement
// loops. Decode them on the same sample clock as the other impacts.
const contact={blade:[.65,140],mud:[.56,220],wood:[.42,200],latch:[.48,200]} as const
const arrival={
 arrivalCrowd:[.25,500],arrivalHorse:[.54,400],arrivalGate:[.59,400],
 arrival_murmur_136:[.55,400],arrival_murmur_108:[.64,400],
 arrival_murmur_106:[.66,400],arrival_murmur_164:[.58,400],
 roadside_heir_0:[.58,400],roadside_heir_1:[.58,400],roadside_heir_2:[.58,400],
 roadside_wolf_0:[.58,400],roadside_wolf_1:[.58,400],roadside_wolf_2:[.58,400]
} as const
const cues={
 ...contact,...arrival,
 ...combat,cardSet:[.24,85],cardLift:[.19,85],
 uiTap:[.135,70,2],uiConfirm:[.21,110],uiBack:[.19,120],uiDeny:[.25,320],
 uiOpen:[.19,165],page:[.2,170],seal:[.33,165],map:[.2,210],fog:[.29,420],
 coins:[.21,155,2],collect:[.3,245],recruit:[.35,230],upgrade:[.29,270],
 buildDone:[.38,330],saw:[.22,350],hammer:[.31,145,2],plank:[.26,150,2],
 stone:[.29,160],iron:[.28,175],grain:[.19,160],bolt:[.32,180],rope:[.33,185],
 ropeSwing:[.25,225],splash:[.28,320],water:[.24,550],alert:[.25,550],chest:[.31,335],
 brush:[.21,205],crank:[.3,340],cloth:[.19,210],
 decree:[.34,260],interphone:[.34,320],stampHeavy:[.36,220]
} as const
export type FxName=keyof typeof cues
function soundKey(name:FxName){
 if(name.startsWith('arrival_murmur_')||name.startsWith('roadside_'))return 'akamatsu/ja/'+name
 return name in contact||name in arrival?name:'fx/'+name
}
type Voice={name:FxName,source?:AudioBufferSourceNode}
type LoopVoice={
 key:string,source:AudioBufferSourceNode,gain:GainNode,
 buffer:AudioBuffer,startedAt:number,offset:number,targetGain:number
}
type LoopTrim={start:number,end:number,xfade?:number}
const loopTrim:Record<string,LoopTrim>={
 // walk.mp3 (2.45s): 5 footsteps (~0.465s cadence) followed by 410ms trailing silence.
 walk:{start:.005,end:2.33},
 // hooves.mp3 (4.80s): last beat ends 4.26s followed by 541ms trailing silence.
 hooves:{start:.005,end:4.60},
 // wheels.mp3 (4.44s): steady rolling 0.08..4.18s then fades out into 172ms silence.
 wheels:{start:.08,end:4.18,xfade:.12}
}
const active=new Set<Voice>()
const last=new Map<FxName,number>(),alternate=new Set<FxName>()
// Only decode effects used by this scene. Concurrent hits share one request.
const pending=new Map<string,Promise<AudioBuffer>>()
const buffers=new Map<string,AudioBuffer>()
const queuedPrepare=new Set<FxName>()
const cacheBudget=6*1024*1024
let cachedBytes=0
// Looping movement beds keep their own small decoded pool so large one-shot
// ambiences (such as arrivalCrowd) never evict footsteps, hooves or wheels.
const loopBuffers=new Map<string,AudioBuffer>()
const loopPending=new Map<string,Promise<AudioBuffer>>()
const loopFailed=new Set<string>()
const loopErrorAt=new Map<string,number>()
const desiredLoops=new Map<string,{gain:number,gen:number}>()
const activeLoops=new Map<string,LoopVoice>()
const fadingLoops=new Set<LoopVoice>()
const loopPhase=new Map<string,{offset:number,stoppedAt:number}>()
let loopGen=0
const queuedLoopPrepare=new Set<string>()
let ctx:AudioContext|undefined,bus:GainNode|undefined,enabled=true,speech=false
let resuming:Promise<void>|undefined

function hasWebAudioDecode(context?:AudioContext){
 const target=context??(typeof AudioContext!=='undefined'?AudioContext.prototype:undefined)
 return !!target&&typeof target.decodeAudioData==='function'&&typeof target.createBufferSource==='function'
}
function drainQueued(){
 if(!enabled||typeof document==='undefined'||document.hidden)return
 if(queuedPrepare.size){
  const items=[...queuedPrepare]
  queuedPrepare.clear()
  prepareFx(items)
 }
 if(queuedLoopPrepare.size){
  const items=[...queuedLoopPrepare]
  queuedLoopPrepare.clear()
  prepareLoop(items)
 }
}
function ensureContext(){
 if(!enabled||typeof AudioContext==='undefined'||document.hidden)return
 if(!ctx){
  try{ctx=new AudioContext({latencyHint:'interactive'})}catch{return}
  bus=ctx.createGain()
  bus.gain.value=speech?.46:1
  bus.connect(ctx.destination)
 }
 return ctx
}
// One context for all short cues. Never replay a backlog when autoplay unlocks.
function unlock(event?:Event){
 if(!ensureContext()||!ctx)return
 if((ctx.state==='suspended'||String(ctx.state)==='interrupted')&&(!resuming||!!event)){
  const p=Promise.resolve(ctx.resume()).then(()=>{syncDesiredLoops()}).catch(()=>{}).finally(()=>{if(resuming===p)resuming=undefined})
  resuming=p
 }else if(ctx.state==='running'){
  syncDesiredLoops()
 }
}
export function unlockFx(event?:Event){unlock(event)}
if(typeof window!=='undefined'&&typeof document!=='undefined'){
 for(const event of ['pointerdown','pointerup','click','touchstart','keydown'])document.addEventListener(event,unlock,true)
 const onVisibility=()=>{
  if(document.hidden){stopFx();stopLoop(undefined,true)}
  else{if(ctx)unlock();drainQueued()}
 }
 document.addEventListener('visibilitychange',onVisibility)
 window.addEventListener('pagehide',()=>{stopFx();stopLoop(undefined,true)})
 window.addEventListener('pageshow',()=>{if(!document.hidden){if(ctx)unlock();drainQueued()}})
}
function retire(v:Voice){
 active.delete(v)
 try{v.source?.stop()}catch{}
}
export function stopFx(group?:'battle'|'arrival'){
 const subset=group==='battle'?combat:group==='arrival'?arrival:undefined
 for(const v of active)if(!subset||v.name in subset)retire(v)
 for(const name of last.keys())if(!subset||name in subset)last.delete(name)
}
export function enableFx(on:boolean){
 enabled=on
 if(!on){
  stopFx();stopLoop(undefined,true)
  buffers.clear();cachedBytes=0
  loopBuffers.clear();loopPhase.clear();loopFailed.clear();loopErrorAt.clear()
 }else{
  loopFailed.clear();loopErrorAt.clear()
  if(ctx)unlock()
  drainQueued()
 }
}
export function duckFx(on:boolean){
 speech=on
 if(!ctx||!bus)return
 // Chromium may stop advancing automation on an idle bus. Set the level
 // directly then, so a new attack can't cut through the first syllable.
 const gain=bus.gain,target=on?.46:1
 if(active.size&&typeof gain.setTargetAtTime==='function')gain.setTargetAtTime(target,ctx.currentTime,on?.025:.085)
 else{
  if(typeof gain.cancelScheduledValues==='function')gain.cancelScheduledValues(0)
  gain.value=target
 }
}
async function load(context:AudioContext,url:string){
 if(url.startsWith('data:')){
  const raw=atob(url.slice(url.indexOf(',')+1)),bytes=new Uint8Array(raw.length)
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
  return context.decodeAudioData(bytes.buffer)
 }
 const response=await fetch(url)
 if(!response.ok)throw Error('Missing sound effect: '+response.status)
 return context.decodeAudioData(await response.arrayBuffer())
}
function shapeLoopBuffer(context:AudioContext,key:string,raw:AudioBuffer):AudioBuffer{
 const spec=loopTrim[key]
 if(!spec||!(raw.duration>=spec.end)||typeof raw.getChannelData!=='function'||typeof context.createBuffer!=='function')return raw
 const sr=raw.sampleRate,s0=Math.max(0,Math.floor(spec.start*sr)),s1=Math.min(raw.length,Math.floor(spec.end*sr))
 if(s1-s0<Math.floor(sr*.2))return raw
 if(spec.xfade){
  const xf=Math.min(Math.floor(spec.xfade*sr),Math.floor((s1-s0)/3))
  const len=s1-s0-xf
  const out=context.createBuffer(raw.numberOfChannels,len,sr)
  for(let c=0;c<raw.numberOfChannels;c++){
   const src=raw.getChannelData(c),dst=out.getChannelData(c)
   for(let i=0;i<xf;i++){
    const u=(i+.5)/xf
    dst[i]=src[s0+i]*Math.sin(u*Math.PI*.5)+src[s1-xf+i]*Math.cos(u*Math.PI*.5)
   }
   for(let i=xf;i<len;i++)dst[i]=src[s0+i]
  }
  return out
 }
 const len=s1-s0
 const out=context.createBuffer(raw.numberOfChannels,len,sr)
 const fade=Math.min(Math.floor(.003*sr),Math.floor(len/8))
 for(let c=0;c<raw.numberOfChannels;c++){
  const src=raw.getChannelData(c),dst=out.getChannelData(c)
  dst.set(src.subarray(s0,s1))
  for(let i=0;i<fade;i++){
   const w=(i+.5)/fade
   dst[i]*=w
   dst[len-1-i]*=w
  }
 }
 return out
}
function decodeLoop(context:AudioContext,key:string){
 const cached=loopBuffers.get(key)
 if(cached)return cached
 const task=loopPending.get(key)
 if(task)return task
 const url=bank[key]
 const request=load(context,url).then(raw=>{
  const buffer=shapeLoopBuffer(context,key,raw)
  if(enabled)loopBuffers.set(key,buffer)
  loopErrorAt.delete(key)
  return buffer
 },err=>{
  const isNetwork=err instanceof TypeError||/Missing sound effect/.test(String(err?.message||''))
  if(isNetwork)loopErrorAt.set(key,performance.now())
  else loopFailed.add(key)
  throw err
 }).finally(()=>loopPending.delete(key))
 loopPending.set(key,request)
 return request
}
function hardStopLoopVoice(v:LoopVoice){
 fadingLoops.delete(v)
 try{
  if(typeof v.gain.gain.cancelScheduledValues==='function')v.gain.gain.cancelScheduledValues(0)
  v.gain.gain.value=0
 }catch{}
 try{v.source.stop()}catch{}
 try{v.source.disconnect();v.gain.disconnect()}catch{}
}
function launchLoopVoice(key:string,gen:number,buffer:AudioBuffer){
 if(!enabled||typeof document==='undefined'||document.hidden||!ctx||ctx.state!=='running')return
 const want=desiredLoops.get(key)
 if(!want||want.gen!==gen)return
 const existing=activeLoops.get(key)
 if(existing){activeLoops.delete(key);hardStopLoopVoice(existing)}
 for(const v of [...fadingLoops])if(v.key===key)hardStopLoopVoice(v)
 const source=ctx.createBufferSource(),gainNode=ctx.createGain()
 source.buffer=buffer
 source.loop=true
 const dur=Number.isFinite(buffer.duration)&&buffer.duration>0?buffer.duration:0
 if(dur>0){source.loopStart=0;source.loopEnd=dur}
 const prev=loopPhase.get(key)
 const offset=prev&&dur>0&&performance.now()-prev.stoppedAt<260?(prev.offset%dur):0
 const t=typeof ctx.currentTime==='number'?ctx.currentTime:0
 if(typeof gainNode.gain.setValueAtTime==='function'&&typeof gainNode.gain.linearRampToValueAtTime==='function'){
  gainNode.gain.setValueAtTime(0,t)
  gainNode.gain.linearRampToValueAtTime(want.gain,t+.012)
 }else{
  gainNode.gain.value=want.gain
 }
 source.connect(gainNode).connect(ctx.destination)
 const voice:LoopVoice={key,source,gain:gainNode,buffer,startedAt:t,offset,targetGain:want.gain}
 activeLoops.set(key,voice)
 source.onended=()=>{
  if(activeLoops.get(key)===voice)activeLoops.delete(key)
  fadingLoops.delete(voice)
  try{source.disconnect();gainNode.disconnect()}catch{}
 }
 source.start(t,offset)
}
function syncDesiredLoops(){
 if(!enabled||typeof document==='undefined'||document.hidden||!ctx||ctx.state!=='running')return
 if(!hasWebAudioDecode(ctx))return
 for(const [key,want] of desiredLoops){
  if(activeLoops.has(key))continue
  if(!bank[key]||loopFailed.has(key))continue
  const cached=loopBuffers.get(key)
  if(cached){launchLoopVoice(key,want.gen,cached);continue}
  if(!loopPending.has(key)&&performance.now()-(loopErrorAt.get(key)??-Infinity)>=1200){
   const gen=want.gen
   Promise.resolve(decodeLoop(ctx,key)).then(buf=>launchLoopVoice(key,gen,buf)).catch(()=>{
    if(desiredLoops.get(key)?.gen===gen)desiredLoops.delete(key)
   })
  }
 }
}
export function canLoopAudio(key:string){
 const url=bank[key]
 if(!url||loopFailed.has(key)||!hasWebAudioDecode(ctx))return false
 return url.startsWith('data:')||typeof fetch==='function'
}
export function prepareLoop(keys:readonly string[]){
 if(!enabled||typeof document==='undefined'||document.hidden){
  for(const k of keys)if(bank[k])queuedLoopPrepare.add(k)
  return false
 }
 if(!hasWebAudioDecode(ctx))return false
 if(!ctx)ensureContext()
 if(!ctx||!hasWebAudioDecode(ctx))return false
 for(const key of keys){
  const url=bank[key]
  if(!url||loopBuffers.has(key)||loopPending.has(key)||loopFailed.has(key))continue
  if(!url.startsWith('data:')&&typeof fetch!=='function')continue
  Promise.resolve(decodeLoop(ctx,key)).catch(()=>{})
 }
 return true
}
export function playLoop(key:string,gain:number){
 if(!enabled||typeof document==='undefined'||document.hidden||!canLoopAudio(key))return false
 if(!ctx||ctx.state==='suspended'||String(ctx.state)==='interrupted'){
  if(typeof navigator==='undefined'||navigator.userActivation?.hasBeenActive!==false)unlock()
  else if(!ctx)prepareLoop([key])
 }
 if(!ctx||!hasWebAudioDecode(ctx))return false
 const running=activeLoops.get(key)
 if(running&&ctx.state==='running'){
  const want=desiredLoops.get(key)
  if(want)want.gain=gain
  else desiredLoops.set(key,{gain,gen:++loopGen})
  if(Math.abs(running.targetGain-gain)>.001){
   const t=typeof ctx.currentTime==='number'?ctx.currentTime:0
   const param=running.gain.gain
   if(typeof param.cancelScheduledValues==='function'&&typeof param.setValueAtTime==='function'&&typeof param.linearRampToValueAtTime==='function'){
    param.cancelScheduledValues(t)
    param.setValueAtTime(param.value,t)
    param.linearRampToValueAtTime(gain,t+.03)
   }else param.value=gain
   running.targetGain=gain
  }
  return true
 }
 const existingWant=desiredLoops.get(key)
 if(existingWant){
  existingWant.gain=gain
  const cached=loopBuffers.get(key)
  if(cached&&ctx.state==='running'){launchLoopVoice(key,existingWant.gen,cached);return true}
  if(loopPending.has(key)||ctx.state!=='running'||performance.now()-(loopErrorAt.get(key)??-Infinity)<1200)return true
 }
 if(performance.now()-(loopErrorAt.get(key)??-Infinity)<1200)return true
 const gen=++loopGen
 desiredLoops.set(key,{gain,gen})
 const data=decodeLoop(ctx,key)
 if(!(data instanceof Promise)&&ctx.state==='running'){
  launchLoopVoice(key,gen,data)
 }else{
  Promise.all([data,resuming]).then(([buf])=>launchLoopVoice(key,gen,buf)).catch(()=>{
   if(desiredLoops.get(key)?.gen===gen)desiredLoops.delete(key)
  })
 }
 return true
}
export function stopLoop(key?:string,immediate=false){
 if(!key){
  desiredLoops.clear()
  for(const v of activeLoops.values())hardStopLoopVoice(v)
  activeLoops.clear()
  for(const v of [...fadingLoops])hardStopLoopVoice(v)
  fadingLoops.clear()
  return
 }
 desiredLoops.delete(key)
 const v=activeLoops.get(key)
 if(!v)return
 activeLoops.delete(key)
 const dur=Number.isFinite(v.buffer.duration)&&v.buffer.duration>0?v.buffer.duration:0
 const elapsed=ctx&&typeof ctx.currentTime==='number'?Math.max(0,ctx.currentTime-v.startedAt):0
 if(dur>0)loopPhase.set(key,{offset:(v.offset+elapsed)%dur,stoppedAt:performance.now()})
 if(immediate||!ctx||ctx.state!=='running'||typeof v.gain.gain.linearRampToValueAtTime!=='function'){
  hardStopLoopVoice(v)
  return
 }
 const t=typeof ctx.currentTime==='number'?ctx.currentTime:0
 fadingLoops.add(v)
 try{
  v.gain.gain.cancelScheduledValues(t)
  v.gain.gain.setValueAtTime(v.gain.gain.value,t)
  v.gain.gain.linearRampToValueAtTime(0,t+.025)
  v.source.stop(t+.03)
 }catch{hardStopLoopVoice(v)}
}
const byteSize=(b:AudioBuffer)=>b.length*b.numberOfChannels*Float32Array.BYTES_PER_ELEMENT
function decode(context:AudioContext,key:string){
 const cached=buffers.get(key)
 if(cached){
  buffers.delete(key)
  buffers.set(key,cached)
  return cached
 }
 const task=pending.get(key)
 if(task)return task
 const request=load(context,bank[key]).then(buffer=>{
  if(!enabled)return buffer
  if(!buffers.has(key)){
   buffers.set(key,buffer)
   cachedBytes+=byteSize(buffer)
  }
  // Active sources retain their own buffer references until playback ends.
  while(cachedBytes>cacheBudget){
   const [oldest,entry]=buffers.entries().next().value!
   buffers.delete(oldest)
   cachedBytes-=byteSize(entry)
  }
  return buffer
 }).finally(()=>pending.delete(key))
 pending.set(key,request)
 return request
}
// Fetch the next action while it is still off screen. On a cold mobile
// connection even a tiny effect can miss its 160 ms playback window.
export function prepareFx(names:readonly FxName[]){
 if(!enabled||typeof document==='undefined'||document.hidden){
  for(const name of names)queuedPrepare.add(name)
  return false
 }
 if(!hasWebAudioDecode(ctx))return false
 if(!ctx)ensureContext()
 if(!ctx||!hasWebAudioDecode(ctx))return false
 for(const name of names){
  for(const suffix of cues[name].length===3?['','2']:['']){
   const key=soundKey(name)+suffix
   if(!bank[key]||buffers.has(key)||pending.has(key))continue
   if(!bank[key].startsWith('data:')&&typeof fetch!=='function')continue
   Promise.resolve(decode(ctx,key)).catch(()=>{})
  }
 }
 return true
}
export const preparePayment=prepareFx

// Schedule the fade on the audio thread so shader compilation and scene
// loading cannot freeze a transition. Trim sets the level on every platform,
// including those with read-only media element volume.
// Use the effects context for its gesture handling, not the effects bus.
export function musicOutput(element:HTMLAudioElement){
 unlock()
 if(!ctx)return
 const source=ctx.createMediaElementSource(element),gain=ctx.createGain(),trim=ctx.createGain()
 gain.gain.value=0
 source.connect(gain).connect(trim).connect(ctx.destination)
 return {clock:ctx,gain:gain.gain,trim:trim.gain,dispose(){source.disconnect();gain.disconnect();trim.disconnect()}}
}

export function fx(name:FxName,gain:number=cues[name][0],cooldownMs:number=cues[name][1],pan=0){
 if(!enabled||typeof document==='undefined'||document.hidden)return
 if(!ctx){
  if(typeof navigator!=='undefined'&&navigator.userActivation?.hasBeenActive===false)return
  unlock()
 }else if(ctx.state==='suspended'||String(ctx.state)==='interrupted'){
  if(typeof navigator==='undefined'||navigator.userActivation?.hasBeenActive!==false)unlock()
 }
 if(!ctx||!bus||!hasWebAudioDecode(ctx))return
 const now=performance.now()
 if(now-(last.get(name)??-Infinity)<cooldownMs)return
 last.set(name,now)
 const pair=cues[name].length===3,second=alternate.has(name)
 if(pair){if(second)alternate.delete(name);else alternate.add(name)}
 const primary=soundKey(name)+(second?'2':'')
 const sibling=pair?soundKey(name)+(second?'':'2'):''
 let key=primary
 // If the alternating take is still cold on a slow connection while its
 // sibling is already decoded, play the warm take immediately and warm the
 // missing one in the background instead of dropping past the 160 ms cutoff.
 if(pair&&!buffers.has(primary)&&sibling&&bank[sibling]){
  if(buffers.has(sibling)){
   key=sibling
   if(bank[primary]&&!pending.has(primary)&&(bank[primary].startsWith('data:')||typeof fetch==='function')){
    Promise.resolve(decode(ctx,primary)).catch(()=>{})
   }
  }else if(!pending.has(sibling)&&(bank[sibling].startsWith('data:')||typeof fetch==='function')){
   Promise.resolve(decode(ctx,sibling)).catch(()=>{})
  }
 }
 if(!bank[key])return
 // Bystanders already sit behind the lead dialogue. Keep their voices out
 // of the effects ducking bus so a simultaneous shout doesn't mute them.
 const context=ctx,out=name.startsWith('arrival_murmur_')||name.startsWith('roadside_')?ctx.destination:bus
 // Count pending decodes too. Skip and mute can cancel them before they start.
 if(active.size>=6)retire(active.values().next().value!)
 const voice:Voice={name}
 active.add(voice)
 const limit=name in arrival?400:160
 const start=(buffer:AudioBuffer)=>{
  const expired=performance.now()-now>limit
  if(!active.has(voice)||!enabled||document.hidden||context.state!=='running'||expired){
   active.delete(voice)
   if(expired&&last.get(name)===now)last.delete(name)
   return
  }
  const source=context.createBufferSource(),level=context.createGain()
  source.buffer=buffer
  // This single-use bed is several MB when decoded. Its source holds the
  // buffer until playback ends, leaving the cache free for upcoming cues.
  if(name==='arrivalCrowd'&&buffers.delete(key))cachedBytes-=byteSize(buffer)
  level.gain.value=gain
  const side=pan&&context.createStereoPanner?context.createStereoPanner():undefined
  if(side)side.pan.value=pan
  source.connect(level)
  if(side)level.connect(side).connect(out)
  else level.connect(out)
  voice.source=source
  source.onended=()=>{active.delete(voice);source.disconnect();level.disconnect();side?.disconnect()}
  source.start()
 }
 // A heavy first draw in the same task can delay microtasks past the
 // obsolete-cue deadline. A decoded buffer can start on the contact frame.
 const data=decode(context,key)
 if(!(data instanceof Promise)&&context.state==='running')start(data)
 else Promise.all([data,resuming]).then(([buffer])=>start(buffer)).catch(()=>{
  active.delete(voice)
  if(last.get(name)===now)last.delete(name)
 })
}
