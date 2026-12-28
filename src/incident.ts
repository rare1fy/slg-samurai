import {streetAt,raidLength,streetLines,raidCue} from './raid-cues.ts'
import {escapeLine} from './lines.ts'
import {topOffset,bottomOffset} from './viewport.ts'
import {prepareVoice,setVoiceEnabled,spokenLine,stopVoice,voicePending} from './voice.ts'
import type {State} from './game.ts'
import type {Point} from './design.ts'
import shot from './audio/shot.mp3'
import cart from './audio/cart.mp3'
import blast from './audio/blast.mp3'
import {fx,prepareFx,stopFx} from './foley.ts'
import {soundEffect,stopEffect} from './mix.ts'
import {streetBlows,lastCharge,crossingBlows,rescueBlows,strokeBetween} from './early-sounds.ts'

export type Incident={time:number,from:Point,bridge?:boolean,rescue?:boolean,command?:boolean,queued?:boolean,captionAt?:number}
export {streetAt,raidLength} from './raid-cues.ts'
const incidentVoice=spokenLine('incident')
const following:Record<string,string>={
 street_0:'street_1',street_1:'street_2',street_2:'street_3',street_3:'street_4',
 bridge_0:'bridge_1',bridge_1:'bridge_2',bridge_2:'bridge_3',bridge_3:'bridge_4',bridge_4:'bridge_5',
 rescue_1:'rescue_2',rescue_2:'rescue_0'
}
// Only automatic hand-offs have a time. bridge_3 and rescue_0 start
// from the command. street_3 ("趴下！") is an urgent danger warning that MUST
// preempt street_2 before the 8.80s bomb explosion!
const onset:Record<string,number>={
 ...Object.fromEntries(streetLines.slice(1).map(l=>[l.id,streetAt+l.at])),
 bridge_1:1.68,bridge_2:3.38,bridge_4:6.9,bridge_5:9,rescue_2:1.5
}
const shown=new WeakMap<Incident,string>()
const cueId=(id:string)=>id
function dialogue(id:string,text:string){
 const caption=incidentVoice(id,text)
 if(following[id])prepareVoice('incident',following[id])
 else if(id==='bridge_5')prepareVoice('story','32_0')
 else if(id==='street_4')prepareVoice('story','2_0')
 return caption
}
let sound=true
try{sound=localStorage.getItem('akamatsu-sound')!=='off'}catch{}
setVoiceEnabled(sound)
const voices=new Set<HTMLAudioElement>()
export function stopSounds(){stopEffect('hooves');stopFx();stopVoice();for(const el of voices)el.pause();voices.clear()}
export function toggleSound(){
 sound=!sound
 setVoiceEnabled(sound)
 try{localStorage.setItem('akamatsu-sound',sound?'on':'off')}catch{}
 if(!sound)stopSounds()
 return sound
}
function play(url:string,volume:number,rate=1){
 if(!sound)return
 const a=new Audio(url)
 a.volume=volume;a.playbackRate=rate;a.preservesPitch=false
 voices.add(a);a.onended=()=>voices.delete(a)
 a.play().catch(()=>voices.delete(a))
}
export function triggerRaid(s:State){
 s.incident={time:0,from:[...s.pos]}
 prepareVoice('incident','street_0')
 play(shot,.72)
}
export function skippableRaid(s:State){
 const a=s.incident
 return !!a&&!a.bridge&&!a.rescue&&a.time>=streetAt
}
function canCommand(a:Incident){
 if(a.command||a.queued||!(a.rescue&&a.time>=onset.rescue_2||a.bridge&&a.time===5))return false
 const prompt=a.rescue?'rescue_2':'bridge_2'
 return incidentLine(a,a.captionAt??a.time,cueId)===prompt&&(a.captionAt===undefined||shown.get(a)===prompt)
}
export function commandBridge(s:State){
 const a=s.incident
 if(!a||!canCommand(a))return false
 // A command is not a request to skip dialogue. Acknowledge it right
 // away, then start the next shot and its reply together.
 if(voicePending('incident',a.rescue?'rescue_2':'bridge_2'))a.queued=true
 else startCommand(a)
 if(!a.rescue)fx('uiConfirm')
 return true
}
function startCommand(a:Incident){
 delete a.queued
 delete a.captionAt
 shown.delete(a)
 a.command=true
 if(a.rescue)a.time=0
}
// The camera samples time. If the current recording outlasts its slot,
// retain only the subtitle sample. Walk the authored links one by one,
// even when the camera is already beyond several intervening lines.
function speechPending(v:Incident,to:number){
 const at=v.captionAt??v.time,id=incidentLine(v,at,cueId)
 if(!id||v.captionAt===undefined&&!shown.has(v))return false
 // A restored or newly due cue must be presented at least once.
 if(shown.get(v)!==id||voicePending('incident',id)){
  if(incidentLine(v,to,cueId)!==id)v.captionAt=at
  return true
 }
 const next=onset[following[id]]
 if(next!==undefined&&to>=next){
  v.captionAt=next
  return true
 }
 delete v.captionAt
 return false
}
export function tickIncident(s:State,dt:number){
 const v=s.incident!
 if(v.time===0&&!v.command)prepareFx(v.rescue?['plank','bolt','iron','fall']:
  v.bridge?['cloth','spear','plank','block']:['bomb','impact','stone','plank','hammer','ropeSwing','bolt'])
 if(v.queued&&!voicePending('incident'))startCommand(v)
 const at=v.bridge&&!v.command?Math.min(5,v.time+dt):v.time+dt
 const waiting=speechPending(v,at)
 if(v.rescue){
  if(v.time===0&&!v.command)play(cart,.75)
  if(v.command)strokeBetween(rescueBlows,v.time,at,fx)
  else if(v.time<1.15&&at>=1.15)fx('plank',.32)
  v.time=at
  return !!v.command&&v.time>=2&&!waiting
 }
 if(v.bridge){
  const prev=v.time
  v.time=at
  strokeBetween(crossingBlows,prev,at,fx)
  return v.time>=11&&!waiting
 }
 const before=v.time-streetAt,t=at-streetAt
 v.time=at
 const crosses=(n:number)=>before<n&&t>=n
 if(crosses(.1-streetAt))play(shot,.58,.88)
 if(crosses(0))fx('bolt')
 if(crosses(2+5/30))play(shot,.74)
 if(t>=2.12&&t<8.5)soundEffect('hooves',.33,200,true)
 else if(crosses(8.5))stopEffect('hooves')
 strokeBetween(streetBlows,before,t,fx)
 if(crosses(4.85))play(cart,.85)
 if(crosses(7.32))play(cart,.54,1.15)
 if(crosses(lastCharge.release))fx('ropeSwing',.31)
 if(crosses(lastCharge.burst))play(blast,.95,.76)
 if(crosses(13.97))fx('plank',.28)
 const k=Math.max(0,Math.min(1,1+t/.7))
 s.pos=[v.from[0]*(1-k),v.from[1]*(1-k)+21.68*k]
 return v.time>=streetAt+raidLength&&!waiting
}
// Unified clean bottom cinematic subtitle bar shared across street, bridge and rescue events.
function eventSubtitle(line:string,y=1216){
 if(!line)return ''
 return '<g pointer-events="none"><rect x="44" y="'+y+'" width="736" height="122" rx="14" fill="#101d28e6" stroke="#c9a568" stroke-width="3"/>'+
  '<text x="412" y="'+(y+73)+'" text-anchor="middle" font-size="37" fill="#fff4dc" font-weight="bold">'+caption(line)+'</text></g>'
}
// The overlay is 824 units wide. Keep long lines clear of the command
// buttons by growing upward; prefer an existing pause over a mid-word break.
function caption(line:string){
 const chars=Array.from(line)
 if(chars.length<=18)return escapeLine(line)
 const min=chars.length-18
 let cut=Math.ceil(chars.length/2),best=Infinity
 for(let i=min;i<=18;i++){
  const before=chars[i-1],after=chars[i]
  if(/[，。！？、…]/.test(after)||(before==='—'&&after==='—'))continue
  const pause=/[，。！？、—]/.test(before)?0:/[をでにが]/.test(before)?6:12
  const cost=pause+Math.abs(i-chars.length/2)
  if(cost<best){cut=i;best=cost}
 }
 return '<tspan x="412" dy="-1.24em">'+escapeLine(chars.slice(0,cut).join(''))+'</tspan>'+
  '<tspan x="412" dy="1.24em">'+escapeLine(chars.slice(cut).join(''))+'</tspan>'
}
// Resolve the same cue boundaries for rendering and timeline lookahead.
// Only the renderer should trigger playback.
function incidentLine(v:Incident,a:number,dialogue:(id:string,text:string)=>string){
 if(v.rescue){
  const helped=v.command
  if(helped&&a>=2)return ''
  const line=helped?dialogue('rescue_0','锁开了！三桥姑娘，快下车！'):a<onset.rescue_2?dialogue('rescue_1','囚车里还有人！'):dialogue('rescue_2','我是营造匠三桥绢！救救我！')
  return line
 }
 if(v.bridge){
  if(a>=11)return ''
  const line=a<onset.bridge_1?dialogue('bridge_0','急报！镇口桥头动手了，请大人支援！'):
   a<onset.bridge_2?dialogue('bridge_1','站住！背双刀的，留下盘查！'):
   a<=5&&!v.command?dialogue('bridge_2','我没空跟你们磨牙，让开！'):
   a<onset.bridge_4?dialogue('bridge_3','敢抗拒盘查，先拿回奉行所！'):
   a<onset.bridge_5?dialogue('bridge_4','我好端端地回家，凭什么抓我？'):
   dialogue('bridge_5','都住手！把话说清楚！')
  return line
 }
 if(a<streetAt||a>=streetAt+raidLength)return ''
 const line=raidCue(a,streetAt)
 return line?dialogue(line.id,line.text):''
}
export function incidentOverlay(s:State){
 const v=s.incident!,a=v.time,t=a-streetAt,topY=topOffset(),botY=bottomOffset()
 const line=incidentLine(v,v.captionAt??a,(id,text)=>{
  shown.set(v,id)
  return dialogue(id,text)
 })
 if(!line){shown.delete(v);stopVoice('incident')}
 if(s.incident?.rescue){
  const helped=s.incident.command
  return eventSubtitle(line,1050+botY)+
   (helped||a<onset.rescue_2||!canCommand(v)?'':
    '<g class="tap" data-act="发令"><rect x="239" y="'+(1200+botY)+'" width="346" height="100" rx="24" fill="#ae301b" stroke="#ffdd85" stroke-width="5"/><text x="412" y="'+(1265+botY)+'" font-size="39" font-weight="bold" text-anchor="middle" fill="#ffedcb">破锁救人</text></g>')
 }
 if(s.incident?.bridge){
  const stand=canCommand(v)
  return eventSubtitle(line,1076+botY)+
   (stand?'<g class="tap" data-act="发令"><rect x="239" y="'+(1223+botY)+'" width="346" height="102" rx="24" fill="#ae301b" stroke="#ffdd85" stroke-width="5"/><text x="412" y="'+(1288+botY)+'" font-size="40" font-weight="bold" text-anchor="middle" fill="#ffedcb">赶往桥头</text></g>':'')
 }
 let out=''
 if(t>=0){
  out+=eventSubtitle(line,1216+botY)
  out+='<g class="tap" data-act="跳过事件"><rect x="621" y="'+(33+topY)+'" width="168" height="64" rx="2" fill="#14283be5" stroke="#d8be90bb" stroke-width="2"/><text x="690" y="'+(77+topY)+'" font-weight="bold" font-size="28" fill="#fff4dc" text-anchor="middle">跳过演出</text><path transform="translate(753 '+(56+topY)+')" fill="#fff4dc" d="M0 0 12 7V0L24 9 12 18V11L0 18Z"/></g>'
 }
 return out
}
