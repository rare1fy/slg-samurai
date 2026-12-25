import {impacts} from './engine/raid-timing.ts'
import {escapeLine} from './lines.ts'
import {prepareVoice,setVoiceEnabled,spokenLine,stopVoice,voicePending} from './voice.ts'
import type {State} from './game.ts'
import type {Point} from './design.ts'
import shot from './audio/shot.mp3'
import cart from './audio/cart.mp3'
import blast from './audio/blast.mp3'
import {fx,stopFx} from './foley.ts'

export type Incident={time:number,from:Point,bridge?:boolean,rescue?:boolean,command?:boolean,queued?:boolean,captionAt?:number}
export const streetAt=1.4
export const raidLength=15
const incidentVoice=spokenLine('incident')
const following:Record<string,string>={
 street_0:'street_1',street_1:'street_2',street_2:'street_3',street_3:'street_4',
 bridge_0:'bridge_1',bridge_1:'bridge_2',bridge_2:'bridge_3',bridge_3:'bridge_4',bridge_4:'bridge_5',
 rescue_1:'rescue_2',rescue_2:'rescue_0'
}
// Only automatic hand-offs have a time. bridge_3 and rescue_0 start
// from the command, even if an earlier voice holds the subtitle for ages.
const onset:Record<string,number>={
 street_1:streetAt+2.85,street_2:streetAt+5.28,street_3:streetAt+7.82,street_4:streetAt+11.83,
 bridge_1:1.68,bridge_2:3.38,bridge_4:6.9,bridge_5:9,rescue_2:1.5
}
const shown=new WeakMap<Incident,string>()
const cueId=(id:string)=>id
function dialogue(id:string,text:string){
 const caption=incidentVoice(id,text)
 if(following[id])prepareVoice('incident',following[id])
 return caption
}
let sound=true
try{sound=localStorage.getItem('akamatsu-sound')!=='off'}catch{}
setVoiceEnabled(sound)
const voices=new Set<HTMLAudioElement>()
export function stopSounds(){stopFx();stopVoice();for(const el of voices)el.pause();voices.clear()}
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
 fx(a.rescue?'bolt':'uiConfirm')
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
 if(v.queued&&!voicePending('incident'))startCommand(v)
 const at=v.bridge&&!v.command?Math.min(5,v.time+dt):v.time+dt
 const waiting=speechPending(v,at)
 if(v.rescue){
  if(v.time===0&&!v.command)play(cart,.75)
  v.time=at
  return !!v.command&&v.time>=2&&!waiting
 }
 if(v.bridge){
  const prev=v.time
  v.time=at
  if(prev<2.43&&at>=2.43)fx('spear')
  if(prev<6.31&&at>=6.31)fx('block')
  if(prev<8.67&&at>=8.67)fx('plank')
  return v.time>=11&&!waiting
 }
 const before=v.time-streetAt,t=at-streetAt
 v.time=at
 const crosses=(n:number)=>before<n&&t>=n
 if(crosses(.1-streetAt))play(shot,.58,.88)
 if(crosses(2+5/30))play(shot,.74)
 if(crosses(4.85))play(cart,.85)
 if(crosses(7.32))play(cart,.54,1.15)
 if(crosses(8.8))play(blast,.95,.76)
 const k=Math.max(0,Math.min(1,1+t/.7))
 s.pos=[v.from[0]*(1-k),v.from[1]*(1-k)+21.68*k]
 return v.time>=streetAt+raidLength&&!waiting
}
function soundWord(x:number,y:number,word:string,angle:number,progress:number,zoom=1){
 if(progress<0||progress>1)return ''
 const scale=(progress<.13?.42+progress*5.7:1+.15*Math.sin(progress*15)*Math.exp(-progress*3))*zoom
 const verts=Array.from({length:32},(_,i)=>{
  const a=i*Math.PI/16,k=i%2?.67:1.02+.22*Math.cos(i*8)
  return (k*Math.cos(a)*108).toFixed(1)+','+(k*Math.sin(a)*78).toFixed(1)
 }).join(' ')
 return '<g transform="translate('+x+' '+(y-progress*37)+') rotate('+angle+') scale('+scale+')" opacity="'+Math.min(1,(1-progress)*5)+'">'+
 '<polygon points="'+verts+'" fill="#221928" transform="translate(6 9)" stroke="#221928" stroke-width="10"/>'+
 '<polygon points="'+verts+'" fill="#fff0bc" stroke="#2e2026" stroke-width="6"/>'+
 '<text text-anchor="middle" font-family="KaiTi,serif" font-weight="900" transform="skewX(-13)" y="25" fill="#ce361c" font-size="72" stroke="#341e25" paint-order="stroke" stroke-width="6">'+word+'</text></g>'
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
 const subtitle=a<streetAt+1.85?dialogue('street_0','让开！街上有火枪！'):a>=onset.street_1&&a<streetAt+5.06?dialogue('street_1','赤鬼众来砸店了！'):a>=onset.street_2&&a<onset.street_3?dialogue('street_2','新奉行，接好这份见面礼！'):a>=onset.street_3&&a<streetAt+8.77?dialogue('street_3','趴下！'):a>=onset.street_4?dialogue('street_4','杂货铺着火了，快救人！'):''
 return subtitle
}
export function incidentOverlay(s:State){
 const v=s.incident!,a=v.time,t=a-streetAt
 const line=incidentLine(v,v.captionAt??a,(id,text)=>{
  shown.set(v,id)
  return dialogue(id,text)
 })
 if(!line){shown.delete(v);stopVoice('incident')}
 if(s.incident?.rescue){
  const helped=s.incident.command
  return '<text x="412" y="1110" font-size="39" font-weight="bold" fill="white" stroke="#271d26" stroke-width="9" paint-order="stroke" text-anchor="middle">'+caption(line)+'</text>'+
   (helped?soundWord(270,655,'咔！',-12,a/.6):a<onset.rescue_2?soundWord(520,580,'吁！',9,(a-.87)/.58):!canCommand(v)?'':
    '<g class="tap" data-act="发令"><rect x="239" y="1200" width="346" height="100" rx="24" fill="#ae301b" stroke="#ffdd85" stroke-width="5"/><text x="412" y="1265" font-size="39" font-weight="bold" text-anchor="middle" fill="#ffedcb">破锁救人</text></g>')
 }
 if(s.incident?.bridge){
  const stand=canCommand(v)
  return '<text x="412" y="1152" font-size="40" font-weight="bold" fill="white" stroke="#271d26" stroke-width="9" paint-order="stroke" text-anchor="middle">'+caption(line)+'</text>'+
   (stand?'<g class="tap" data-act="发令"><rect x="239" y="1223" width="346" height="102" rx="24" fill="#ae301b" stroke="#ffdd85" stroke-width="5"/><text x="412" y="1288" font-size="40" font-weight="bold" text-anchor="middle" fill="#ffedcb">赶往桥头</text></g>':'')+
   soundWord(536,524,'喝！',10,(a-5.79)/.55,.77)+soundWord(295,605,'当！',-10,(a-6.31)/.6,.85)
 }
 let out=soundWord(360,1314,'砰！',-18,a/.6)+soundWord(462,1214,'砰！',13,(a-.1)/.6)
 if(t>=0){
  // The ink sits just above the burning shop or wall. Keep subtitles and
  // the warning call out of the departing vehicle's path along the bottom.
  for(const {ink,word:[x,y,word,angle,zoom]} of impacts){
   if(t>=ink&&t<ink+1)out+=soundWord(x,y,word,angle,t-ink,zoom)
  }
  out+=soundWord(558,1154,'嗖！',12,(t-7-2/3)/.54,.98)
  if(line)out+='<text x="412" y="'+(t>2&&t<9?668:1282)+'" text-anchor="middle" font-size="39" fill="white" stroke="#1a1420" stroke-width="9" font-weight="bold" paint-order="stroke">'+caption(line)+'</text>'
  out+='<g class="tap" data-act="跳过事件"><rect x="621" y="33" width="168" height="64" rx="2" fill="#14283be5" stroke="#d8be90bb" stroke-width="2"/><text x="705" y="77" font-weight="bold" font-size="28" fill="#fff4dc" text-anchor="middle">跳过演出  »</text></g>'
 }
 return out
}
