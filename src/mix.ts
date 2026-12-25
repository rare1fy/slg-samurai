import './import-ui-save.ts'
import {bank} from './audio-bank.ts'
import {duckFx,enableFx,fx,stopFx} from './foley.ts'
import type {State} from './game.ts'

const urls=new Map<string,string>()
// A long base64 data URL on every Audio.src assignment is costly on a phone.
export function clip(key:string){
 const saved=urls.get(key)
 if(saved)return saved
 const data=bank[key]
 if(!data)return ''
 const i=data.indexOf(','),raw=atob(data.slice(i+1)),bytes=new Uint8Array(raw.length)
 for(let j=0;j<raw.length;j++)bytes[j]=raw.charCodeAt(j)
 const src=URL.createObjectURL(new Blob([bytes],{type:data.slice(5,data.indexOf(';'))}))
 urls.set(key,src)
 return src
}
type Track={id:string,a:HTMLAudioElement}
let enabled=true,goal='',music:Track|undefined,tail:Track|undefined
let speech=false,duckUntil=0,last=0,walkAt=0
const playing=new Map<string,HTMLAudioElement>()
const recent=new Map<string,number>()
try{if(typeof window!=='undefined')enabled=localStorage.getItem('akamatsu-sound')!=='off'}catch{}
function retire(t?:Track){if(t){t.a.pause();t.a.removeAttribute('src')}}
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
  retire(music);retire(tail);music=tail=undefined;stopEffect();waiting.clear()
  if(typeof document!=='undefined')document.getElementById('enable-audio')?.remove()
 }else if(goal)score(goal)
}
export function voiceActive(on:boolean){speech=on;duckFx(on)}
export function soundEffect(key:string,gain=.46,minInterval=95,loop=false){
 if(!enabled||typeof Audio==='undefined'||document.hidden||!bank[key])return
 const now=performance.now()
 if(now-(recent.get(key)??-1000)<minInterval)return
 recent.set(key,now)
 if(loop&&playing.has(key))return
 stopEffect(key)
 const a=new Audio(clip(key))
 a.volume=gain;a.loop=loop
 a.dataset.effect=key
 playing.set(key,a)
 const clear=()=>{if(playing.get(key)===a)playing.delete(key)}
 a.onended=clear
 a.play().catch(clear)
 if(key[0]==='S')duckUntil=now+2600
}
const waiting=new Map<string,()=>void>()
function prompt(){
 if(typeof document==='undefined')return
 const old=document.getElementById('enable-audio')
 if(!waiting.size){old?.remove();return}
 if(old)return
 const button=document.createElement('button')
 button.type='button';button.id='enable-audio';button.textContent='开启声音'
 button.onpointerdown=button.onpointerup=e=>e.stopPropagation()
 button.onkeydown=e=>e.stopPropagation()
 button.onclick=e=>{e.stopPropagation();unlock()}
 document.getElementById('play')?.append(button)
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
function resume(t:Track){
 if(!enabled||document.hidden||music!==t)return
 t.a.play().then(()=>{
  if(music!==t)return
  if(waiting.delete('music'))prompt()
 }).catch(e=>{
  if(music!==t||!enabled||e.name!=='NotAllowedError')return
  waiting.set('music',()=>{if(music)resume(music)})
  prompt()
 })
}
export function score(id:string){
 goal=id
 if(!id){
  retire(tail);tail=music;music=undefined
  if(waiting.delete('music'))prompt()
  return
 }
 if(!enabled||typeof Audio==='undefined'||document.hidden||music?.id===id||!bank[id])return
 retire(tail);tail=music
 const a=new Audio(clip(id));a.loop=true;a.volume=0;a.dataset.track=id
 music={id,a}
 resume(music)
}
if(typeof window!=='undefined'&&typeof document!=='undefined'){
 document.addEventListener('pointerup',e=>{if((e.target as Element)?.id!=='enable-audio')unlock()},true)
 document.addEventListener('keydown',unlock,true)
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){music?.a.pause();retire(tail);tail=undefined;stopEffect()}
  else if(music)resume(music)
 })
 window.addEventListener('pagehide',()=>{music?.a.pause();retire(tail);tail=undefined;stopEffect()})
 window.addEventListener('pageshow',()=>{if(music?.a.paused)resume(music)})
 function fade(now:number){
  const dt=Math.min(.14,(now-last)*.001);last=now
  if(tail){
   tail.a.volume=Math.max(0,tail.a.volume-dt*.55)
   if(tail.a.volume<=.001){retire(tail);tail=undefined}
  }
  if(music){
   const target=speech?.074:now<duckUntil?.063:.225
   const t=target>music.a.volume?.34:.075
   music.a.volume+=(target-music.a.volume)*(1-Math.exp(-dt/t))
  }
  requestAnimationFrame(fade)
 }
 requestAnimationFrame(fade)
}
let stage='',lastPos='',lastScene='',fanfare='',activeLand='',openingTime=0
export function mixGame(s:State){
 const doc=document,open=doc.getElementById('prologue')?.dataset
 const battle=doc.getElementById('battle')?.dataset.phase
 const land=doc.getElementById('land-scene')?.dataset.scene
 const event=s.incident
 if(battle){
  stopEffect('walk')
  if((battle==='won'||battle==='lost')&&fanfare!==battle){
   fanfare=battle;soundEffect(battle==='won'?'S01':'S03',.48)
  }
  if(battle==='formation')fanfare=''
  score(battle==='formation'?'06':'07');return
 }
 fanfare=''
 if(open){
  const t=Number(open.time||0)
  if(stage!==open.stage){
   stopEffect('hooves');stopEffect('wheels');stage=open.stage||'';openingTime=0
  }
  const crossed=(mark:number)=>openingTime<mark&&t>=mark
  const chase=stage==='chase',escort=stage==='escort',arrival=stage==='arrival'
  score(chase?(t<5.34?'02':'03'):escort?'01':'08')
  if(chase&&t>5.34&&!open.wait&&t<12.1||escort&&(t<1.56||t>=18.17)||arrival&&t<16.4)soundEffect('hooves',.4,350,true)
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
  if(chase&&crossed(5.14))fx('cloth')
  if(chase&&crossed(10.72))fx('bow',.49)
  if(chase&&crossed(11.16))fx('arrowHit',.42)
  if(chase&&crossed(11.55))fx('plank',.56)
  if(chase&&crossed(11.96))soundEffect('mud',.56)
  if(chase&&crossed(12.12))fx('coins',.21)
  if(chase&&crossed(13.23))soundEffect('blade',.75)
  if(chase&&crossed(14.32))fx('rope')
  if(chase&&crossed(13.84)||arrival&&crossed(17.63))soundEffect('wood',.46)
  openingTime=t
  return
 }
 if(stage){stopEffect('hooves');stopEffect('wheels');stopEffect('walk');stage=''}
 if(land){activeLand=land;stopEffect('walk');return}
 if(activeLand){activeLand='';stopEffect('wheels');stopEffect('hooves')}
 if(event){stopEffect('walk');score('09');return}
 if(doc.querySelector('.judgment')){score('05');return}
 score(s.campaign.moving?'03':s.scene==='world'||s.dialogue==='ambush'?'05':
  s.scene==='city'?s.step===38?'08':'04':s.scene==='room'&&s.land?.hall==='dojo'?'06':'01')
 const walking=s.scene==='prison'||s.scene==='wing'||s.scene==='room'
 const pos=(s.scene==='prison'?s.pos:s.wingPos).join(',')
 const now=performance.now()
 if(walking&&!s.dialogue&&lastScene===s.scene&&pos!==lastPos)walkAt=now
 if(walking&&!s.dialogue&&now-walkAt<170)soundEffect('walk',.16,180,true)
 else stopEffect('walk')
 lastScene=s.scene;lastPos=pos
}
