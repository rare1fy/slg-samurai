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
type Track={id:string,a:HTMLAudioElement,dead:boolean,started:boolean}
let enabled=true,goal='',music:Track|undefined,tail:Track|undefined
let speech=false,duckUntil=0,last=0,walkAt=0
const liveTracks=new Set<HTMLAudioElement>()
const playing=new Map<string,HTMLAudioElement>()
const recent=new Map<string,number>()
try{if(typeof window!=='undefined')enabled=localStorage.getItem('akamatsu-sound')!=='off'}catch{}
function killAudio(a:HTMLAudioElement){
 liveTracks.delete(a)
 a.loop=false
 a.volume=0
 try{a.pause();a.currentTime=0}catch{}
 a.removeAttribute('src')
 try{a.load()}catch{}
}
function retire(t?:Track){
 if(!t)return
 t.dead=true
 killAudio(t.a)
}
function sweepTracks(){
 for(const a of [...liveTracks]){
  if(a!==music?.a&&a!==tail?.a)killAudio(a)
 }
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
  retire(music);retire(tail);music=tail=undefined;sweepTracks();stopEffect();waiting.clear()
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
function resume(t:Track){
 if(t.dead||!enabled||document.hidden||music!==t){
  if(t.dead||music!==t)retire(t)
  return
 }
 t.started=true
 t.a.play().then(()=>{
  if(t.dead||music!==t||!enabled||document.hidden){
   retire(t)
   return
  }
  sweepTracks()
  if(waiting.delete('music'))prompt()
 }).catch(e=>{
  if(t.dead||music!==t){retire(t);return}
  if(!enabled||e?.name!=='NotAllowedError')return
  t.started=false
  waiting.set('music',()=>{if(music&&!tail)resume(music)})
  prompt()
 })
}
export function score(id:string){
 goal=id
 if(!id){
  retire(tail);tail=music;music=undefined
  if(tail&&(tail.a.paused||tail.a.volume<=.005)){retire(tail);tail=undefined}
  sweepTracks()
  if(waiting.delete('music'))prompt()
  return
 }
 if(!enabled||typeof Audio==='undefined'||document.hidden||music?.id===id||!bank[id])return
 // Hard-retire any previous fading track and ensure at most ONE BGM track plays at once.
 retire(tail);tail=music
 if(tail&&(tail.a.paused||tail.a.volume<=.005)){retire(tail);tail=undefined}
 const a=new Audio(clip(id));a.loop=true;a.volume=0;a.dataset.track=id
 liveTracks.add(a)
 music={id,a,dead:false,started:false}
 sweepTracks()
 // Only start the new track after the outgoing track has faded cleanly to silence (~100ms),
 // preventing two different BGM tracks from ever overlapping!
 if(!tail)resume(music)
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
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){music?.a.pause();retire(tail);tail=undefined;sweepTracks();stopEffect()}
  else if(music&&!tail)resume(music)
 })
 window.addEventListener('pagehide',()=>{music?.a.pause();retire(tail);tail=undefined;sweepTracks();stopEffect()})
 window.addEventListener('pageshow',()=>{if(music&&!tail&&music.a.paused)resume(music)})
 function fade(now:number){
  const dt=Math.min(.14,(now-last)*.001);last=now
  if(tail){
   tail.a.volume=Math.max(0,tail.a.volume-dt*2.4)
   if(tail.a.volume<=.002||tail.a.paused){
    retire(tail);tail=undefined;sweepTracks()
    if(music&&!music.started&&!document.hidden&&enabled)resume(music)
   }
  }
  if(music&&!tail){
   if(!music.started&&!waiting.has('music')&&!document.hidden&&enabled)resume(music)
   const target=speech?.074:now<duckUntil?.063:.225
   const t=target>music.a.volume?.28:.075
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
