import './import-ui-save.ts'
import {bank} from './audio-bank.ts'
import {musicDeck} from './music.ts'
import {openingSound} from './opening-audio.ts'
import {mountAt} from './engine/edo-scenes/opening-clock.ts'
import {canLoopAudio,duckFx,enableFx,fx,playLoop,prepareFx,prepareLoop,stopFx,stopLoop,unlockFx,type FxName} from './foley.ts'
import {stationFrame,toStation} from './station-floor.ts'
import type {State} from './game.ts'

// Web builds stream clips via their document-relative URLs. In the offline
// build only the current track, current/next lines and short effects need blobs.
export function clip(key:string){
 const data=bank[key]
 if(!data?.startsWith('data:'))return data||''
 const i=data.indexOf(','),raw=atob(data.slice(i+1)),bytes=new Uint8Array(raw.length)
 for(let j=0;j<raw.length;j++)bytes[j]=raw.charCodeAt(j)
 return URL.createObjectURL(new Blob([bytes],{type:data.slice(5,data.indexOf(';'))}))
}
export function releaseClip(player:HTMLAudioElement){
 const src=player.src
 player.removeAttribute('src')
 try{player.load()}catch{}
 if(src?.startsWith('blob:'))URL.revokeObjectURL(src)
}
const music=musicDeck(clip,releaseClip)
const opening=openingSound(soundEffect,stopEffect)
type Slot={
 el:HTMLAudioElement,attempt:number,loop:boolean,gain:number,
 blocked:boolean,active:boolean,stoppedAt:number
}
let enabled=true,walkAt=-Infinity,stillFrames=0,away=false
const waiting=new Map<string,()=>void>()
const pool=new Map<string,Slot>()
const effects=new Map<string,string>()
const recent=new Map<string,number>()
const slotErrorAt=new Map<string,number>()
let lastWalkSpace='',lastWalkPt:[number,number]|null=null,fanfare='',route='',warmedScene=''
const WALK_MIN_MOVE=.0015,WALK_MAX_MOVE=2,WALK_HOLD_MS=125

const uiCore:readonly FxName[]=['uiTap','uiConfirm','uiBack','uiDeny','uiOpen','page']
const battleCues:readonly FxName[]=[
 ...uiCore,'cardLift','cardSet','upgrade','battleStart',
 'slash','bow','spear','armorHit','impact','arrowHit','block','crit','katana','fall','skillRush','heal','bomb','boss','assist'
]
const prisonCues:readonly FxName[]=[
 ...uiCore,'latch','bolt','saw','seal','recruit','buildDone','coins','collect','grain','plank','iron',
 'impact','water','hammer','cloth','splash','brush','crank','map','chest'
]
const hallCues:Record<string,readonly FxName[]>={
 east:[...uiCore,'coins','plank','iron','grain','collect','buildDone','recruit','seal'],
 west:[...uiCore,'coins','plank','iron','grain','collect','buildDone','recruit','seal'],
 office:[...uiCore,'brush','coins','plank','grain','collect','buildDone','recruit','seal','stampHeavy'],
 clinic:[...uiCore,'cloth','heal','coins','grain','collect','buildDone','recruit','seal'],
 dojo:[...uiCore,'cloth','grain','plank','slash','coins','collect','buildDone','seal'],
 blackwall:[...uiCore,'bolt','alert','seal']
}
const wingCues:readonly FxName[]=[
 ...uiCore,'plank','hammer','cloth','heal','slash','block','bow','arrowHit','rope',
 'coins','grain','iron','buildDone','recruit','seal','chest','battleStart','map'
]
const cityCues:readonly FxName[]=[
 ...uiCore,'map','collect','coins','chest','saw','plank','hammer','stone','water','grain','iron','bolt',
 'buildDone','upgrade','recruit','seal','fog','assist','cardLift','cardSet','decree','stampHeavy'
]
const worldCues:readonly FxName[]=[...uiCore,'map','assist','heal','collect','chest']
const trialCues:readonly FxName[]=[
 ...uiCore,'seal','cloth','plank','stampHeavy','iron','cardLift','cardSet','crank','water','splash'
]
const ranchCues:readonly FxName[]=['bow','cloth','arrowHit','impact','block','plank','uiDeny','alert','fall']

try{if(typeof window!=='undefined')enabled=localStorage.getItem('akamatsu-sound')!=='off'}catch{}
if(!enabled)music.suspend(true)
export const score=music.score
function getSource(key:string){
 let source=effects.get(key)
 if(!source){source=clip(key);effects.set(key,source)}
 return source
}
function getSlot(key:string):Slot{
 let slot=pool.get(key)
 if(slot)return slot
 const el=new Audio(getSource(key))
 el.preload='auto'
 el.dataset.effect=key
 slot={el,attempt:0,loop:false,gain:.46,blocked:false,active:false,stoppedAt:-Infinity}
 pool.set(key,slot)
 return slot
}
function pauseSlot(slot:Slot,recordStop=false){
 ++slot.attempt
 if(recordStop&&slot.active)slot.stoppedAt=performance.now()
 slot.active=false
 slot.blocked=false
 slot.el.onended=slot.el.onerror=null
 slot.el.pause()
}
function releasePool(){
 for(const slot of pool.values()){
  pauseSlot(slot)
  releaseClip(slot.el)
 }
 pool.clear()
 for(const src of effects.values())if(src.startsWith('blob:'))URL.revokeObjectURL(src)
 effects.clear()
 slotErrorAt.clear()
}
function startSlot(key:string,slot:Slot,gain:number,loop:boolean,now:number){
 slot.loop=loop;slot.gain=gain;slot.active=true;slot.blocked=false
 slot.el.loop=loop;slot.el.volume=gain
 if(!slot.el.src||slot.el.error)slot.el.src=getSource(key)
 if(!loop||Number.isFinite(slot.stoppedAt)&&now-slot.stoppedAt>=260){
  try{slot.el.currentTime=0}catch{}
 }
 const attempt=++slot.attempt
 slot.el.onended=()=>{if(slot.attempt===attempt){slot.active=false;slot.blocked=false}}
 slot.el.onerror=()=>{
  if(slot.attempt===attempt){
   slot.active=false;slot.blocked=false
   slotErrorAt.set(key,performance.now())
  }
 }
 slot.el.play().catch(err=>{
  if(slot.attempt!==attempt||!slot.active)return
  if(err?.name==='NotAllowedError'&&loop){
   slot.blocked=true
   return
  }
  slot.active=false;slot.blocked=false
  if(err?.name!=='NotAllowedError')slotErrorAt.set(key,performance.now())
  if(!loop&&recent.get(key)===now)recent.delete(key)
 })
}
function retryBlockedLoops(){
 if(!enabled||away||typeof document==='undefined'||document.hidden)return
 const now=performance.now()
 for(const [key,slot] of pool){
  if(slot.active&&slot.loop&&slot.blocked)startSlot(key,slot,slot.gain,true,now)
 }
}
function preheatLoops(keys:readonly string[]){
 if(!enabled||away||typeof document==='undefined'||document.hidden)return
 const webAudio=prepareLoop(keys)
 if(webAudio||typeof Audio==='undefined')return
 for(const key of keys){
  if(bank[key]&&!canLoopAudio(key)&&!pool.has(key))getSlot(key)
 }
}
function resetWalk(){
 walkAt=-Infinity;stillFrames=0;lastWalkSpace='';lastWalkPt=null
}
export function stopEffect(key?:string){
 if(key){
  stopLoop(key)
  const slot=pool.get(key)
  if(slot)pauseSlot(slot,true)
  return
 }
 stopFx()
 stopLoop(undefined,true)
 for(const slot of pool.values())pauseSlot(slot)
}
export function enableAudio(on:boolean){
 enabled=on
 enableFx(on)
 warmedScene=''
 if(!on){
  music.suspend(true);opening.close();stopEffect();releasePool();waiting.clear();voiceUnlockEvent=null;resetWalk()
  if(typeof document!=='undefined')document.getElementById('enable-audio')?.remove()
 }else if(!away&&typeof document!=='undefined'&&!document.hidden)music.restore()
}
export function voiceActive(on:boolean){music.duck(on);duckFx(on)}
export function soundEffect(key:string,gain=.46,minInterval=95,loop=false){
 if(!enabled||typeof document==='undefined'||document.hidden||away||!bank[key])return
 const now=performance.now()
 if(loop){
  if(playLoop(key,gain)){
   const slot=pool.get(key)
   if(slot&&(slot.active||!slot.el.paused))pauseSlot(slot)
   return
  }
  if(typeof Audio==='undefined')return
  if(now-(slotErrorAt.get(key)??-Infinity)<500)return
  const slot=getSlot(key)
  if(slot.active){
   slot.gain=gain;slot.el.volume=gain;slot.el.loop=true
   if(slot.blocked)return
   if(!slot.el.error&&!slot.el.ended&&!slot.el.paused)return
  }
  startSlot(key,slot,gain,true,now)
  return
 }
 if(now-(recent.get(key)??-1000)<minInterval)return
 recent.set(key,now)
 if(key==='S01'||key==='S02'||key==='S03'){music.playPhrase(key);return}
 if(key==='latch'&&canLoopAudio('latch')){fx('latch',gain,0);return}
 if(typeof Audio==='undefined')return
 const slot=getSlot(key)
 pauseSlot(slot)
 startSlot(key,slot,gain,false,now)
}
function prompt(){
 // Silently unlock audio on the user's first tap/click/key without stamping
 // a floating "开启声音" button over gameplay HUD.
 if(typeof document!=='undefined')document.getElementById('enable-audio')?.remove()
}
let lastKeyEvent:Event|null=null
let voiceUnlockEvent:Event|null=null
function targetElement(target:EventTarget|null){
 if(!target)return null
 const node=target as Element&{parentElement?:Element|null}
 return typeof node.closest==='function'?node:node.parentElement??null
}
function closestMatch(target:EventTarget|null,selector:string):Element|null{
 const el=targetElement(target)
 return typeof el?.closest==='function'?el.closest(selector):null
}
// Keep BGM/foley/loops unlocking on every real gesture, but never replay a
// stale blocked voice on the same pointerup/touchend/click/key that is about
// to advance or skip past that subtitle.
function shouldDeferVoiceUnlock(event:Event){
 const target=targetElement(event.target)
 if(target?.id==='enable-audio')return true
 const isKey=event.type==='keydown'
 const key=isKey?(event as KeyboardEvent).key:''
 const story=document.getElementById('story')
 if(story&&story.hidden===false){
  const ready=typeof story.classList?.contains==='function'?story.classList.contains('ready'):true
  if(isKey){
   if(key==='Escape')return true
   if((key===' '||key==='Enter')&&(ready||!!closestMatch(target,'#pass')))return true
   return false
  }
  if(closestMatch(target,'#pass'))return true
  const control=closestMatch(target,'button,[data-act],[data-case]')
  if(!control&&ready)return true
  return false
 }
 const prologue=document.getElementById('prologue')
 if(prologue&&(prologue.dataset?.stage||prologue.dataset?.line||prologue.dataset?.wait)){
  const wait=prologue.dataset?.wait
  if(isKey){
   if(key==='Escape')return true
   if((key===' '||key==='Enter')&&(!!closestMatch(target,'[data-action="skip"]')||wait==='horse'||wait==='capture'))return true
   return false
  }
  if(closestMatch(target,'[data-action="skip"]'))return true
  if((wait==='horse'||wait==='capture')&&closestMatch(target,'.pg-target'))return true
  return false
 }
 const land=document.getElementById('land-scene')
 if(land&&land.dataset?.scene){
  if(isKey){
   if(key==='Escape')return true
   if((key===' '||key==='Enter')&&closestMatch(target,'[data-land-action],[data-case]'))return true
   return false
  }
  if(closestMatch(target,'[data-land-action],[data-case]'))return true
  const scene=land.dataset.scene
  if(scene!=='join'&&scene!=='ranch'){
   const fast=typeof land.querySelector==='function'?land.querySelector<HTMLElement>('[data-land-action="next"]'):null
   if(fast&&fast.hidden===false)return true
  }
  return false
 }
 const mine=document.getElementById('mine-chapter')
 if(mine&&mine.dataset?.beat&&isKey&&key==='Escape')return true
 const play=document.getElementById('play')
 const phase=play?.dataset?.phase
 if(phase==='raid'||phase==='bridge'||phase==='rescue'){
  if(isKey){
   if(phase==='raid')return key==='Escape'
   if(key===' '||key==='Enter'){
    if(closestMatch(target,'[data-act="跳过事件"],[data-act="发令"]'))return true
    const cmd=typeof play?.querySelector==='function'?play.querySelector('[data-act="发令"]'):null
    return !!cmd
   }
   return false
  }
  if(closestMatch(target,'[data-act="跳过事件"],[data-act="发令"]'))return true
  return false
 }
 return false
}
function unlockMedia(event?:Event){
 if(!enabled||away||typeof document==='undefined'||document.hidden)return
 music.unlock()
 unlockFx(event)
 retryBlockedLoops()
}
function unlock(event?:Event){
 unlockMedia(event)
 if(!waiting.size||!enabled||away||typeof document==='undefined'||document.hidden)return
 if(event&&shouldDeferVoiceUnlock(event))return
 const pending=[...waiting.values()]
 waiting.clear()
 voiceUnlockEvent=event??null
 prompt()
 for(const play of pending)play()
}
export function voiceUnlockedBy(event?:Event){
 return !!event&&event===voiceUnlockEvent
}
export function pendingVoice(play?:()=>void){
 if(play)waiting.set('voice',play)
 else if(!waiting.delete('voice'))return
 prompt()
}
if(typeof window!=='undefined'&&typeof document!=='undefined'){
 for(const ev of ['pointerup','touchend','click'] as const){
  document.addEventListener(ev,e=>unlock(e),true)
 }
 const onKey=(e:Event)=>{
  if(e===lastKeyEvent)return
  lastKeyEvent=e
  unlock(e)
 }
 window.addEventListener('keydown',onKey,true)
 document.addEventListener('keydown',onKey,true)
 const gesture=(e:Event)=>unlockMedia(e)
 for(const ev of ['pointerdown','touchstart'] as const){
  document.addEventListener(ev,gesture,{capture:true,passive:true})
 }
 function suspend(){
  music.suspend()
  opening.close()
  stopEffect()
  resetWalk()
 }
 function restore(){
  if(!away&&!document.hidden&&enabled){
   warmedScene=''
   music.restore()
  }
 }
 document.addEventListener('visibilitychange',()=>document.hidden?suspend():restore())
 window.addEventListener('pagehide',()=>{away=true;suspend()})
 window.addEventListener('pageshow',()=>{away=false;restore()})
 function fade(now:number){
  music.frame(now)
  requestAnimationFrame(fade)
 }
 requestAnimationFrame(fade)
}
export function landScore(scene:string,step=''){
 if(scene==='join')return step==='range'?'06':step==='join'?'08':step==='post'||step==='pay'?'04':'05'
 if(scene==='wolf')return '05'
 if(scene==='cart'||scene==='rescue'||scene==='heir')return '09'
 return scene.startsWith('receipt')?'01':'03'
}
function mineScore(beat:string){
 if(beat==='attack'||beat==='battle')return '09'
 if(beat==='meeting')return '05'
 if(beat==='cart')return '03'
 if(['return','tasks','gifts','jail','desk','hire','receipt','card'].includes(beat))return '01'
 return '04'
}
function isStationRoute(r:string){
 return r==='prison'||r==='wing'||(r.startsWith('room:')&&r!=='room:blackwall')
}
function warmScene(key:string,s:State,openStage?:string,landId?:string){
 if(!enabled||away||typeof document==='undefined'||document.hidden||warmedScene===key)return
 warmedScene=key
 if(openStage){
  preheatLoops(openStage==='chase'?['walk','hooves']:['walk','hooves','wheels'])
  prepareFx(['uiTap'])
  return
 }
 if(key==='battle'){prepareFx(battleCues);return}
 if(landId){
  if(landId==='ranch'){preheatLoops(['hooves']);prepareFx(['uiTap',...ranchCues])}
  else{preheatLoops(['walk','hooves','wheels']);prepareFx(['uiTap','latch'])}
  return
 }
 if(key==='mine'){preheatLoops(['walk','hooves','wheels']);prepareFx(['uiTap','uiBack','page']);return}
 if(key==='raid'){preheatLoops(['hooves']);prepareFx(['uiConfirm']);return}
 if(key==='trial'){prepareFx(trialCues);return}
 if(s.scene==='prison'){preheatLoops(['walk']);prepareFx(prisonCues);return}
 if(s.scene==='wing'){preheatLoops(['walk']);prepareFx(wingCues);return}
 if(s.scene==='room'){
  preheatLoops(['walk'])
  prepareFx(hallCues[s.land?.hall??'']??uiCore)
  return
 }
 if(s.scene==='city'){prepareFx(cityCues);return}
 if(s.scene==='world'){prepareFx(worldCues)}
}
type WalkSample={space:string,pt:readonly [number,number]}
function resolveWalk(s:State,doc:Document,mineBeat?:string,minePos?:string):WalkSample|null{
 if(doc.getElementById('play')?.dataset.phase==='menu')return null
 if(mineBeat){
  if(mineBeat!=='desk'||!minePos)return null
  const parts=minePos.split(',')
  const x=Number(parts[0]),z=Number(parts[1])
  if(!Number.isFinite(x)||!Number.isFinite(z))return null
  return {space:'mine:desk',pt:[x,z]}
 }
 if(s.scene==='prison'){
  const onFoot=!s.dialogue||s.dialogue==='15'&&!!s.pipeRun&&s.line>0&&s.beatTime>1.6
  return onFoot&&s.pos?.length===2?{space:'station',pt:s.pos}:null
 }
 if(s.scene==='wing'){
  if(s.dialogue)return null
  const pt=s.wingPos?.length===2?toStation(s.wingPos,'practice'):s.pos
  return pt?.length===2?{space:'station',pt}:null
 }
 if(s.scene==='room'){
  if(s.dialogue)return null
  if(s.land?.hall==='blackwall'){
   return s.wingPos?.length===2?{space:'blackwall',pt:s.wingPos}:null
  }
  const pt=s.wingPos?.length===2?toStation(s.wingPos,stationFrame(s)):s.pos
  return pt?.length===2?{space:'station',pt}:null
 }
 return null
}
function stepWalk(sample:WalkSample|null,now:number){
 if(!sample){
  stopEffect('walk')
  resetWalk()
  return
 }
 let moved=false
 if(sample.space===lastWalkSpace&&lastWalkPt){
  const d=Math.hypot(sample.pt[0]-lastWalkPt[0],sample.pt[1]-lastWalkPt[1])
  moved=d>WALK_MIN_MOVE&&d<WALK_MAX_MOVE
 }
 if(moved){
  walkAt=now
  stillFrames=0
 }else{
  stillFrames++
 }
 const elapsed=now-walkAt
 const keep=Number.isFinite(walkAt)&&elapsed>=0&&(elapsed<WALK_HOLD_MS||stillFrames<2&&elapsed<260)
 if(keep)soundEffect('walk',.16,0,true)
 else{
  stopEffect('walk')
  walkAt=-Infinity
 }
 lastWalkSpace=sample.space
 lastWalkPt=[sample.pt[0],sample.pt[1]]
}
export function mixGame(s:State){
 const doc=document,open=doc.getElementById('prologue')?.dataset
 const battle=doc.getElementById('battle')?.dataset.phase
 const film=doc.getElementById('land-scene')?.dataset,land=film?.scene
 const mineData=doc.getElementById('mine-chapter')?.dataset,mine=mineData?.beat
 const event=s.incident
 const court=!mine&&!land&&doc.querySelector('.judgment')
 const scene=battle?'battle':open?'opening':land?'film:'+land:mine?'mine':event?'raid':court?'trial':
  s.scene==='room'?'room:'+(s.land?.hall??''):s.scene
 if(route!==scene){
  const continuous=isStationRoute(route)&&isStationRoute(scene)
  // Stop incidental loops even when two different locations use the same score.
  if(route){
   if(!land){
    if(!continuous)stopEffect('walk')
    stopEffect('hooves');stopEffect('wheels')
   }
   if(!continuous)music.cancelPhrase()
  }
  if(!continuous)resetWalk()
  route=scene
 }
 if(!open)opening.close()
 const openPart=open?(open.stage==='arrival'?'arrival':open.stage==='escort'?'escort':'chase'):undefined
 warmScene(openPart?'opening:'+openPart:scene,s,openPart,land)
 if(battle){
  resetWalk()
  if(battle==='won'||battle==='lost'){
   if(fanfare!==battle){
    fanfare=battle
    score('')
    soundEffect(battle==='won'?'S01':'S03',undefined,0)
   }
  }else{
   fanfare=''
   score(battle==='formation'?'06':'07')
  }
  return
 }
 fanfare=''
 if(open){
  resetWalk()
  const t=Number(open.time||0)
  const part=openPart!
  if(part==='chase')score(t<=mountAt?'02':'03',true)
  else score(part==='escort'?'01':'08')
  if(enabled&&!away&&!doc.hidden)opening.frame(part,t,!!open.wait)
  return
 }
 if(land){resetWalk();score(landScore(land,film.step));return}
 if(mine){
  score(mineScore(mine))
  stepWalk(resolveWalk(s,doc,mine,mineData?.pos),performance.now())
  return
 }
 if(event){resetWalk();stopEffect('walk');score('09');return}
 if(court){resetWalk();score('05');return}
 score(s.scene==='city'&&s.campaign.moving?'03':s.scene==='world'||s.dialogue==='ambush'?'05':
  s.scene==='city'?s.step===38?'08':'04':s.scene==='room'&&s.land?.hall==='dojo'?'06':'01')
 stepWalk(resolveWalk(s,doc),performance.now())
}
