import {bank} from './audio-bank.ts'

// Relative level, minimum interval in real milliseconds, optional second take.
const combat={
 katana:[.36,160],slash:[.22,110,2],armorHit:[.32,95,2],impact:[.32,100,2],
 crit:[.42,220],block:[.32,130],bow:[.26,120,2],arrowHit:[.3,95,2],spear:[.24,110],
 heal:[.25,290],bomb:[.38,275],boss:[.36,380],fall:[.28,240],assist:[.29,380],
 skillRush:[.26,190],battleStart:[.34,500]
} as const
const cues={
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
type Voice={name:FxName,source?:AudioBufferSourceNode}
const active=new Set<Voice>()
const last=new Map<FxName,number>(),alternate=new Set<FxName>()
const buffers=new Map<string,Promise<AudioBuffer>>()
let ctx:AudioContext|undefined,bus:GainNode|undefined,enabled=true,speech=false
let resuming:Promise<void>|undefined

// One context for all short cues. Never replay a backlog when autoplay unlocks.
function unlock(){
 if(!enabled||typeof AudioContext==='undefined'||document.hidden)return
 if(!ctx){
  try{ctx=new AudioContext({latencyHint:'interactive'})}catch{return}
  bus=ctx.createGain()
  bus.gain.value=speech?.46:1
  bus.connect(ctx.destination)
  // Decode once, between input and the first scene. The entire mono bank
  // is under 4 MiB decoded at 48 kHz. Share pending decodes with fx().
  const context=ctx
  setTimeout(()=>{
   for(const key of Object.keys(bank))if(key.startsWith('fx/')){
    void decode(context,key).catch(()=>buffers.delete(key))
   }
  },0)
 }
 if(ctx.state==='suspended'){
  resuming=ctx.resume().catch(()=>{}).finally(()=>{resuming=undefined})
 }
}
if(typeof window!=='undefined'&&typeof document!=='undefined'){
 for(const event of ['pointerdown','pointerup','keydown'])document.addEventListener(event,unlock,true)
}
function retire(v:Voice){
 active.delete(v)
 v.source?.stop()
}
export function stopFx(group?:'battle'){
 for(const v of active)if(!group||v.name in combat)retire(v)
 for(const name of last.keys())if(!group||name in combat)last.delete(name)
}
export function enableFx(on:boolean){
 enabled=on
 if(!on)stopFx()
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
function decode(context:AudioContext,key:string){
 let queued=buffers.get(key)
 if(!queued){
  const data=bank[key]
  const bytes=Uint8Array.from(atob(data.slice(data.indexOf(',')+1)),c=>c.charCodeAt(0))
  queued=context.decodeAudioData(bytes.buffer)
  buffers.set(key,queued)
 }
 return queued
}
export function fx(name:FxName,gain:number=cues[name][0],cooldownMs:number=cues[name][1]){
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
 const key='fx/'+name+(second?'2':'')
 if(!bank[key])return
 const context=ctx,out=bus
 // Count pending decodes too. Skip and mute can cancel them before they start.
 if(active.size>=6)retire(active.values().next().value!)
 const voice:Voice={name}
 active.add(voice)
 Promise.all([decode(context,key),resuming]).then(([buffer])=>{
  if(!active.has(voice)||document.hidden||context.state!=='running'||performance.now()-now>160){
   active.delete(voice);return
  }
  const source=context.createBufferSource(),level=context.createGain()
  source.buffer=buffer
  level.gain.value=gain
  source.connect(level).connect(out)
  voice.source=source
  source.onended=()=>{active.delete(voice);source.disconnect();level.disconnect()}
  source.start()
 }).catch(()=>{active.delete(voice);buffers.delete(key)})
}
