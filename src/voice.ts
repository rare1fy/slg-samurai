import {clip,releaseClip,enableAudio,voiceActive,pendingVoice} from './mix.ts'
import {dialogue,voiceLanguage as language} from './lines.ts'
import {legacySiegeTake} from './siege-lines.ts'
// Keep the previous production's positional IDs out of this story bank.
type Channel='story'|'incident'|'trial'|'opening'|'land'
type Cue={channel:Channel,id:string,player:HTMLAudioElement,blocked:boolean,finished:boolean,suspended:boolean,
 completed:boolean,progressAt:number,attempt:number}
let enabled=true,current:Cue|undefined
let prepared:{channel:Channel,id:string,player:HTMLAudioElement}|undefined
function discardPrepared(){
 if(prepared)releaseClip(prepared.player)
 prepared=undefined
}
export function setVoiceEnabled(on:boolean){
 enabled=on
 enableAudio(on)
 if(!on){discardPrepared();stopVoice()}
}
export function stopVoice(channel?:Channel){
 const cue=current
 if(!cue||channel&&cue.channel!==channel)return
 current=undefined
 pendingVoice()
 voiceActive(false)
 const a=cue.player
 a.onplaying=a.onended=a.onerror=a.ontimeupdate=null
 a.pause()
 releaseClip(a)
}
function play(cue:Cue){
 if(cue!==current||document.hidden||!enabled||cue.finished)return
 cue.blocked=false
 cue.progressAt=performance.now()
 const attempt=++cue.attempt
 cue.player.play().catch(error=>{
  if(cue!==current||cue.suspended||cue.finished||cue.attempt!==attempt)return
  if(error.name==='NotAllowedError'){
   cue.blocked=true
   pendingVoice(()=>play(cue))
  }else finish(cue)
 })
}
function finish(cue:Cue,completed=false){
 if(cue!==current||cue.finished)return
 cue.finished=true
 cue.completed=completed
 pendingVoice()
 voiceActive(false)
}
// Keep one silent lookahead; cancel its request when the story changes course.
export function prepareVoice(channel:Channel,id:string){
 if(!enabled||typeof document==='undefined'||document.hidden||typeof Audio==='undefined')return
 if(prepared?.channel===channel&&prepared.id===id)return
 discardPrepared()
 const fallback=legacySiegeTake[id]
 const url=(language==='ja'||language==='zh')?(clip('akamatsu/'+language+'/'+id)||(fallback?clip('akamatsu/'+language+'/'+fallback):'')):''
 if(!url)return
 const a=new Audio()
 a.dataset.voice=id
 a.dataset.language=language
 a.preload='auto'
 a.src=url
 prepared={channel,id,player:a}
}
export function speak(channel:Channel,id:string){
 if(current?.channel===channel&&current.id===id)return
 stopVoice()
 if(!enabled||typeof document==='undefined'||document.hidden)return
 prepareVoice(channel,id)
 if(!prepared)return
 const a=prepared.player
 prepared=undefined
 const cue:Cue=current={channel,id,player:a,blocked:false,finished:false,suspended:false,
  completed:false,progressAt:performance.now(),attempt:0}
 a.onplaying=()=>{
  if(cue!==current||cue.suspended||cue.finished)return
  cue.progressAt=performance.now()
  voiceActive(true)
 }
 a.ontimeupdate=()=>{cue.progressAt=performance.now()}
 a.onended=()=>finish(cue,true)
 a.onerror=()=>finish(cue)
 play(cue)
}
// Automatic cuts wait for the actual take, including the time spent loading.
// A rejected autoplay request must never hold a tutorial hostage. Broken
// decoders can also stall without firing an error, even for a local blob.
export function voicePending(channel:Channel,id?:string){
 const c=current
 if(!c||c.channel!==channel||(id!==undefined&&c.id!==id)||c.finished||c.blocked)return false
 if(c.suspended||document.hidden)return true
 if(performance.now()-c.progressAt<8000)return true
 c.player.pause()
 finish(c)
 return false
}
export function voiceClock(id:string,channel:Channel='story'){
 const c=current
 if(!c||c.channel!==channel||c.id!==id)return null
 const a=c.player
 return {duration:Number.isFinite(a.duration)?a.duration:0,time:a.currentTime,
  ended:c.finished,completed:c.completed,playing:!a.paused&&!c.finished&&a.readyState>=2,blocked:c.blocked}
}
export function spokenLine(channel:Channel){
 return (id:string,original:string)=>{speak(channel,id);return dialogue(id,original)}
}
function suspend(){
 if(current&&!current.finished&&!current.suspended){
  current.suspended=true
  current.player.pause()
  voiceActive(false)
 }
}
function resume(){
 if(!document.hidden&&current?.suspended){
  current.suspended=false
  if(!current.blocked)play(current)
 }
}
if(typeof window!=='undefined'){
 document.addEventListener('visibilitychange',()=>document.hidden?suspend():resume())
 window.addEventListener('pagehide',suspend)
 window.addEventListener('pageshow',resume)
}
