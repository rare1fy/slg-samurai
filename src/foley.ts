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
const active=new Set<Voice>()
const last=new Map<FxName,number>(),alternate=new Set<FxName>()
// Only decode effects used by this scene. Concurrent hits share one request.
const pending=new Map<string,Promise<AudioBuffer>>()
const buffers=new Map<string,AudioBuffer>()
const cacheBudget=4*1024*1024
let cachedBytes=0
let ctx:AudioContext|undefined,bus:GainNode|undefined,enabled=true,speech=false
let resuming:Promise<void>|undefined

// One context for all short cues. Never replay a backlog when autoplay unlocks.
function unlock(event?:Event){
 if(!enabled||typeof AudioContext==='undefined'||document.hidden)return
 if(!ctx){
  try{ctx=new AudioContext({latencyHint:'interactive'})}catch{return}
  bus=ctx.createGain()
  bus.gain.value=speech?.46:1
  bus.connect(ctx.destination)
 }
 if((ctx.state==='suspended'||String(ctx.state)==='interrupted')&&(!resuming||event?.isTrusted)){
  resuming=ctx.resume().catch(()=>{}).finally(()=>{resuming=undefined})
 }
}
if(typeof window!=='undefined'&&typeof document!=='undefined'){
 for(const event of ['pointerdown','pointerup','keydown'])document.addEventListener(event,unlock,true)
 const resume=()=>{if(ctx&&!document.hidden)unlock()}
 document.addEventListener('visibilitychange',resume)
 window.addEventListener('pageshow',resume)
}
function retire(v:Voice){
 active.delete(v)
 v.source?.stop()
}
export function stopFx(group?:'battle'|'arrival'){
 const subset=group==='battle'?combat:group==='arrival'?arrival:undefined
 for(const v of active)if(!subset||v.name in subset)retire(v)
 for(const name of last.keys())if(!subset||name in subset)last.delete(name)
}
export function enableFx(on:boolean){
 enabled=on
 if(!on){stopFx();buffers.clear();cachedBytes=0}
 else if(ctx)unlock()
}
export function duckFx(on:boolean){
 speech=on
 if(!ctx||!bus)return
 // Chromium may stop advancing automation on an idle bus. Set the level
 // directly then, so a new attack can't cut through the first syllable.
 const gain=bus.gain,target=on?.46:1
 if(active.size)gain.setTargetAtTime(target,ctx.currentTime,on?.025:.085)
 else{gain.cancelScheduledValues(0);gain.value=target}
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
  buffers.set(key,buffer)
  cachedBytes+=byteSize(buffer)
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
 if(!enabled||typeof document==='undefined'||document.hidden)return false
 if(!ctx)unlock()
 if(!ctx)return false
 for(const name of names){
  for(const suffix of cues[name].length===3?['','2']:['']){
   const key=soundKey(name)+suffix
   if(!bank[key]||buffers.has(key)||pending.has(key))continue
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
 }
 if(!ctx||!bus)return
 const now=performance.now()
 if(now-(last.get(name)??-Infinity)<cooldownMs)return
 last.set(name,now)
 const pair=cues[name].length===3,second=alternate.has(name)
 if(pair){if(second)alternate.delete(name);else alternate.add(name)}
 const key=soundKey(name)+(second?'2':'')
 if(!bank[key])return
 // Bystanders already sit behind the lead dialogue. Keep their voices out
 // of the effects ducking bus so a simultaneous shout doesn't mute them.
 const context=ctx,out=name.startsWith('arrival_murmur_')||name.startsWith('roadside_')?ctx.destination:bus
 // Count pending decodes too. Skip and mute can cancel them before they start.
 if(active.size>=6)retire(active.values().next().value!)
 const voice:Voice={name}
 active.add(voice)
 const start=(buffer:AudioBuffer)=>{
  if(!active.has(voice)||document.hidden||context.state!=='running'||performance.now()-now>(name in arrival?400:160)){
   active.delete(voice);return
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
 else Promise.all([data,resuming]).then(([buffer])=>start(buffer)).catch(()=>{active.delete(voice)})
}
