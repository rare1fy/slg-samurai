import './import-ui-save.ts'
import {bank} from './audio-bank.ts'
import {musicDeck} from './music.ts'
import {openingSound} from './opening-audio.ts'
import {mountAt} from './engine/edo-scenes/opening-clock.ts'
import {duckFx,enableFx,stopFx} from './foley.ts'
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
let enabled=true,walkAt=0,away=false
const waiting=new Map<string,()=>void>()
const playing=new Map<string,HTMLAudioElement>()
const effects=new Map<string,string>()
const recent=new Map<string,number>()
try{if(typeof window!=='undefined')enabled=localStorage.getItem('akamatsu-sound')!=='off'}catch{}
if(!enabled)music.suspend(true)
export const score=music.score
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
  music.suspend(true);opening.close();stopEffect();waiting.clear()
  if(typeof document!=='undefined')document.getElementById('enable-audio')?.remove()
 }else if(!away&&typeof document!=='undefined'&&!document.hidden)music.restore()
}
export function voiceActive(on:boolean){music.duck(on);duckFx(on)}
export function soundEffect(key:string,gain=.46,minInterval=95,loop=false){
 if(!enabled||typeof Audio==='undefined'||document.hidden||away||!bank[key])return
 const now=performance.now()
 if(now-(recent.get(key)??-1000)<minInterval)return
 recent.set(key,now)
 if(key==='S01'||key==='S02'||key==='S03'){music.playPhrase(key);return}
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
 music.unlock()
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
if(typeof window!=='undefined'&&typeof document!=='undefined'){
 document.addEventListener('pointerup',e=>{if((e.target as Element)?.id!=='enable-audio')unlock()},true)
 document.addEventListener('keydown',unlock,true)
 for(const ev of ['pointerdown','click','touchstart'] as const){
  document.addEventListener(ev,music.unlock,{capture:true,passive:true})
 }
 function suspend(){
  music.suspend()
  opening.close()
  stopEffect()
 }
 function restore(){
  if(!away&&!document.hidden&&enabled)music.restore()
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
let lastPos='',lastScene='',fanfare='',route=''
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
   if(!land){stopEffect('walk');stopEffect('hooves');stopEffect('wheels')}
   music.cancelPhrase()
  }
  route=scene
 }
 if(!open)opening.close()
 if(battle){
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
  const t=Number(open.time||0)
  const part=open.stage==='arrival'?'arrival':open.stage==='escort'?'escort':'chase'
  if(part==='chase')score(t<=mountAt?'02':'03',true)
  else score(part==='escort'?'01':'08')
  if(enabled&&!away&&!doc.hidden)opening.frame(part,t,!!open.wait)
  return
 }
 if(land){score(landScore(land,film.step));return}
 if(mine){score(mineScore(mine));return}
 if(event){stopEffect('walk');score('09');return}
 if(court){score('05');return}
 score(s.scene==='city'&&s.campaign.moving?'03':s.scene==='world'||s.dialogue==='ambush'?'05':
  s.scene==='city'?s.step===38?'08':'04':s.scene==='room'&&s.land?.hall==='dojo'?'06':'01')
 const walking=s.scene==='prison'||s.scene==='wing'||s.scene==='room'
 const pos=(s.scene==='prison'?s.pos:s.wingPos).join(',')
 const now=performance.now()
 const onFoot=walking&&(!s.dialogue||s.dialogue==='15'&&s.pipeRun&&s.line>0&&s.beatTime>1.6)
 if(onFoot&&lastScene===s.scene&&pos!==lastPos)walkAt=now
 if(onFoot&&now-walkAt<170)soundEffect('walk',.16,180,true)
 else stopEffect('walk')
 lastScene=s.scene;lastPos=pos
}
