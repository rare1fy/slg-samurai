import './import-ui-save.ts'
import {bank} from './audio-bank.ts'
import {duckFx,enableFx,fx,stopFx} from './foley.ts'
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
// All music, including the victory, defeat and reward phrases, shares one
// media element. A source change first silences and disposes the last source.
type Track={id:string,once:boolean,gain:number,attempt:number,started:boolean}
let enabled=true,goal='',player:HTMLAudioElement|undefined,track:Track|undefined
let speech=false,last=0,walkAt=0,fadeAt=0,away=false,returnTime=0
const musicLevel={normal:.14,voice:.046}
const waiting=new Map<string,()=>void>()
const playing=new Map<string,HTMLAudioElement>()
const effects=new Map<string,string>()
const recent=new Map<string,number>()
try{if(typeof window!=='undefined')enabled=localStorage.getItem('akamatsu-sound')!=='off'}catch{}
function clearTrack(){
 waiting.delete('music')
 fadeAt=0
 if(!player||!track)return
 track=undefined
 player.onended=player.onerror=player.onloadedmetadata=null
 player.pause()
 player.volume=0
 player.loop=false
 releaseClip(player)
 delete player.dataset.track
}
function resume(t:Track){
 if(!player||t!==track||!enabled||document.hidden||away||t.started)return
 const attempt=++t.attempt
 t.started=true
 player.play().catch(error=>{
  // A rejected play() can outlive the scene, the source or a visibility cycle.
  if(t!==track||attempt!==t.attempt)return
  if(error.name==='NotAllowedError'){
   t.started=false
   waiting.set('music',()=>resume(t))
   prompt()
  }else if(t.once)finishPhrase(t)
 })
}
function finishPhrase(t:Track){
 if(track!==t)return
 clearTrack()
 startTrack(goal)
}
function startTrack(id:string,gain?:number){
 if(!enabled||!id||typeof Audio==='undefined'||document.hidden||away||!bank[id])return
 const a=player??=new Audio()
 const t:Track=track={id,once:gain!==undefined,gain:gain??musicLevel.normal,started:false,attempt:0}
 a.dataset.track=id
 a.loop=!t.once
 a.volume=t.once?t.gain:0
 if(t.once){
  a.onended=a.onerror=()=>finishPhrase(t)
 }else if(returnTime){
  const offset=returnTime
  returnTime=0
  a.onloadedmetadata=()=>{
   if(t===track&&offset<a.duration)a.currentTime=offset
   a.onloadedmetadata=null
  }
 }
 a.src=clip(id)
 resume(t)
}
function phrase(id:string,gain:number){
 // Reward banners may be confirmed in rapid succession. Don't restart
 // the same musical phrase or allow it to spill into the next scene.
 if(track?.id===id)return
 if(track&&player&&!track.once&&track.id===goal)returnTime=player.currentTime
 clearTrack()
 startTrack(id,gain)
}
export function score(id:string){
 if(id===goal&&id)return
 goal=id
 returnTime=0
 if(track?.id===id&&id){fadeAt=0;return}
 if(track&&!track.once&&id&&player&&!player.paused&&player.volume>.005&&!document.hidden&&!away){
  // Fade out before replacing the source. Rapid changes keep the latest goal.
  if(!fadeAt)fadeAt=performance.now()+90
  return
 }
 clearTrack()
 startTrack(id)
}
export function stopEffect(key?:string){
 if(key){playing.get(key)?.pause();playing.delete(key);return}
 stopFx()
 for(const el of playing.values())el.pause()
 playing.clear()
}
export function enableAudio(on:boolean){
 enabled=on
 enableFx(on)
 if(!on){
  clearTrack();stopEffect();waiting.clear();returnTime=0
  if(typeof document!=='undefined')document.getElementById('enable-audio')?.remove()
 }else if(goal&&!track)startTrack(goal)
}
export function voiceActive(on:boolean){speech=on;duckFx(on)}
export function soundEffect(key:string,gain=.46,minInterval=95,loop=false){
 if(!enabled||typeof Audio==='undefined'||document.hidden||away||!bank[key])return
 const now=performance.now()
 if(now-(recent.get(key)??-1000)<minInterval)return
 recent.set(key,now)
 if(key==='S01'||key==='S02'||key==='S03'){phrase(key,gain);return}
 if(loop&&playing.has(key))return
 stopEffect(key)
 let source=effects.get(key)
 if(!source){source=clip(key);effects.set(key,source)}
 const a=new Audio(source)
 a.volume=gain;a.loop=loop
 a.dataset.effect=key
 playing.set(key,a)
 const clear=()=>{if(playing.get(key)===a)playing.delete(key)}
 a.onended=clear
 a.play().catch(clear)
}
function prompt(){
 // Silently unlock audio on the user's first tap/click/key without stamping
 // a floating "开启声音" button over gameplay HUD.
 if(typeof document!=='undefined')document.getElementById('enable-audio')?.remove()
}
function unlock(){
 if(!waiting.size)return
 const pending=[...waiting.values()]
 waiting.clear()
 prompt()
 for(const play of pending)play()
}
export function pendingVoice(play?:()=>void){
 if(play)waiting.set('voice',play)
 else if(!waiting.delete('voice'))return
 prompt()
}
function unlockMusic(){
 const play=waiting.get('music')
 if(!play)return
 waiting.delete('music')
 prompt()
 play()
}
if(typeof window!=='undefined'&&typeof document!=='undefined'){
 document.addEventListener('pointerup',e=>{if((e.target as Element)?.id!=='enable-audio')unlock()},true)
 document.addEventListener('keydown',unlock,true)
 for(const ev of ['pointerdown','click','touchstart'] as const){
  document.addEventListener(ev,unlockMusic,{capture:true,passive:true})
 }
 function suspend(){
  if(track){
   track.attempt++
   track.started=false
   player?.pause()
   waiting.delete('music')
   if(fadeAt||track.once)clearTrack()
  }
  stopEffect()
 }
 function restore(){
  if(away||document.hidden||!enabled)return
  if(track)resume(track)
  else startTrack(goal)
 }
 document.addEventListener('visibilitychange',()=>document.hidden?suspend():restore())
 window.addEventListener('pagehide',()=>{away=true;suspend()})
 window.addEventListener('pageshow',()=>{away=false;restore()})
 function fade(now:number){
  const dt=Math.min(.14,Math.max(0,(now-last)*.001));last=now
  if(track&&player&&fadeAt){
   if(now>=fadeAt||player.paused){
    clearTrack();startTrack(goal)
   }else player.volume=Math.min(player.volume,musicLevel.normal*(fadeAt-now)/90)
  }
  if(track&&player&&!fadeAt){
   const target=track.gain*(speech?musicLevel.voice/musicLevel.normal:1)
   const current=player.volume
   if(current!==target){
    const t=target>current?.18:.075
    player.volume=Math.abs(target-current)<.0001?target:current+(target-current)*(1-Math.exp(-dt/t))
   }
  }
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
let stage='',lastPos='',lastScene='',fanfare='',openingTime=0,route=''
export function mixGame(s:State){
 const doc=document,open=doc.getElementById('prologue')?.dataset
 const battle=doc.getElementById('battle')?.dataset.phase
 const film=doc.getElementById('land-scene')?.dataset,land=film?.scene
 const mine=doc.getElementById('mine-chapter')?.dataset.beat
 const event=s.incident
 const court=!mine&&!land&&doc.querySelector('.judgment')
 const scene=battle?'battle':open?'opening':land?'film:'+land:mine?'mine':event?'raid':court?'trial':s.scene
 if(route!==scene){
  // Stop incidental loops even when two different locations use the same score.
  if(route){
   stopEffect('walk')
   if(!land){stopEffect('hooves');stopEffect('wheels')}
   if(track?.once){clearTrack();returnTime=0;goal=''}
  }
  route=scene
 }
 if(battle){
  if(battle==='won'||battle==='lost'){
   if(fanfare!==battle){
    fanfare=battle
    score('')
    soundEffect(battle==='won'?'S01':'S03',.48,0)
   }
  }else{
   fanfare=''
   score(battle==='formation'?'06':'07')
  }
  return
 }
 fanfare=''
 if(open){
  const t=Number(open.time||0)
  if(stage!==open.stage){
   stopEffect('hooves');stopEffect('wheels');stage=open.stage||'';openingTime=0
  }
  const crossed=(mark:number)=>openingTime<mark&&t>=mark
  const chase=stage==='chase',escort=stage==='escort',arrival=stage==='arrival'
  score(chase?(t<7.98?'02':'03'):escort?'01':'08')
  if(chase&&t>7.98&&!open.wait&&t<15.65||escort&&(t<1.56||t>=18.17)||arrival&&t<16.4)soundEffect('hooves',.4,350,true)
  else stopEffect('hooves')
  if(escort&&t>=18.17||arrival&&t<16.4)soundEffect('wheels',.33,150,true)
  else stopEffect('wheels')
  if(arrival&&t>=43.03||escort&&(t>=1.64&&t<6.62||t>=15&&t<17.47))soundEffect('walk',.24,150,true)
  else stopEffect('walk')
  if(escort&&crossed(8.97)||arrival&&crossed(40.57))soundEffect('latch',.53)
  if(escort&&crossed(7.18))fx('cloth',.34)
  if(escort&&crossed(7.85))fx('plank')
  if(arrival&&crossed(42.29))fx('fall',.28)
  if(arrival&&crossed(44))fx('bolt')
  if(chase&&crossed(7.82))fx('cloth')
  if(chase&&crossed(14.32))fx('bow',.49)
  if(chase&&crossed(14.76))fx('arrowHit',.42)
  if(chase&&crossed(15.15))fx('plank',.56)
  if(chase&&crossed(15.56))soundEffect('mud',.56)
  if(chase&&crossed(15.72))fx('coins',.21)
  if(chase&&crossed(16.83))soundEffect('blade',.75)
  if(chase&&crossed(17.93))fx('rope')
  if(chase&&crossed(17.38)||arrival&&crossed(17.63))soundEffect('wood',.46)
  openingTime=t
  return
 }
 if(stage){stopEffect('hooves');stopEffect('wheels');stopEffect('walk');stage=''}
 if(land){score(landScore(land,film.step));return}
 if(mine){score(mineScore(mine));return}
 if(event){stopEffect('walk');score('09');return}
 if(court){score('05');return}
 score(s.scene==='city'&&s.campaign.moving?'03':s.scene==='world'||s.dialogue==='ambush'?'05':
  s.scene==='city'?s.step===38?'08':'04':s.scene==='room'&&s.land?.hall==='dojo'?'06':'01')
 const walking=s.scene==='prison'||s.scene==='wing'||s.scene==='room'
 const pos=(s.scene==='prison'?s.pos:s.wingPos).join(',')
 const now=performance.now()
 if(walking&&!s.dialogue&&lastScene===s.scene&&pos!==lastPos)walkAt=now
 if(walking&&!s.dialogue&&now-walkAt<170)soundEffect('walk',.16,180,true)
 else stopEffect('walk')
 lastScene=s.scene;lastPos=pos
}
