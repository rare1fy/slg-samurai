import {fx,prepareFx,stopFx,type FxName} from './foley.ts'
import {voiceLanguage} from './lines.ts'
import {mountAt,looseAt,hitAt,crashAt,splashAt,disarmAt,arrestAt,bindDoneAt,
 arrivalAsides,arrivalThreatAt,arrivalDisembarkAt,arrivalDisembarkEnd,landingProgress} from './engine/edo-scenes/opening-clock.ts'

type Part='chase'|'escort'|'arrival'
type Mark=readonly [at:number,name:FxName,gain?:number,pan?:number]
const feetDown=arrivalDisembarkAt+(arrivalDisembarkEnd-arrivalDisembarkAt)*landingProgress
const remarks:Mark[]=voiceLanguage==='ja'?arrivalAsides.map(([id,side,,at])=>
 [at,`arrival_murmur_${id}`,undefined,side*.48] as const):[]
// Both axles cross the ends of the two arched decks separately. Keep the
// rear wheel quieter, particularly under the three foreground calls.
const arrival:Mark[]=[
 [.45,'rope',.36],[2.04,'plank',.4],[2.53,'plank',.31],
 [2.68,'arrivalCrowd'],...remarks,
 [7.19,'plank',.36],[7.73,'plank',.29],[10.39,'plank',.36],[10.94,'plank',.29],
 [arrivalThreatAt-.14,'cloth',.28,.45],[arrivalThreatAt,'stampHeavy',.38,.45],
 [13.42,'rope',.36],[14.62,'crank',.28],[16.35,'rope',.42],
 [17.45,'wood',.28],[17.62,'arrivalHorse'],[18.20,'fall',.32],[19.90,'page',.32],
 [22.55,'cloth'],[arrivalDisembarkAt,'latch'],[24.90,'arrivalGate'],[feetDown,'fall',.36],
 [26,'plank',.32],[27.85,'bolt'],[28.17,'rope']
]
export const openingMarks:Record<Part,readonly Mark[]>={
 chase:[
  [.3,'cloth',.31],[.48,'plank',.35],[.6,'grain',.31],[2.87,'cloth',.3],
  [mountAt+.5,'cloth',.33],[10.35,'rope',.39],
  [looseAt,'bow',.49],[hitAt,'arrowHit',.49],[crashAt,'wood',.46],
  [splashAt,'mud'],[19,'fall',.28],[disarmAt,'blade'],
  [arrestAt+.08,'cloth',.32],[arrestAt+.85,'rope',.37],[arrestAt+1.40,'rope',.37],
  [bindDoneAt-.15,'rope',.42]
 ],
 escort:[
  [1.78,'fall',.25],[5.47,'bolt'],[6.65,'rope'],[7.18,'cloth',.34],
  [7.85,'plank',.4],[8.78,'plank'],[8.97,'latch'],[16.23,'cloth',.29]
 ],
 arrival:arrival.sort((a,b)=>a[0]-b[0])
}

type Loop='walk'|'hooves'|'wheels'
export function openingSound(play:(key:Loop,gain:number,interval:number,loop:boolean)=>void,stop:(key:Loop)=>void,emit:typeof fx=fx){
 let stage:Part|undefined,before=0
 function prime(part:Part,from:number,to=Infinity){
  prepareFx([...new Set(openingMarks[part].filter(([at])=>at>from&&at<=to).map(m=>m[1]))])
 }
 function close(){
  if(!stage)return
  if(stage==='arrival')stopFx('arrival')
  stop('walk');stop('hooves');stop('wheels')
  stage=undefined;before=0
 }
 function frame(part:Part,time:number,waiting:boolean){
  if(stage!==part||time<before){
   close();stage=part
   // Prime only this reel. Do not play spent cues on cold entry or resume.
   if(time>.25)before=time
   prime(part,before,part==='arrival'&&before<3?7.2:Infinity)
  }
  const chase=part==='chase',escort=part==='escort'
  // Start loading the street during the last stretch of the escort.
  // Wait for the long ambience to leave the cache before priming the rest.
  if(escort&&before<16.8&&time>=16.8)prime('arrival',0,7.2)
  if(part==='arrival'&&before<3&&time>=3)prime('arrival',time)
  const ride=chase?time>=10.35&&time<18.45:escort?time<1.32||time>=16.8:time<17.45
  const walk=chase?time>.32&&time<3.10||time>=7.5&&time<mountAt||time>=19&&time<20.05:
   escort?time<6.48||time>9.22&&time<14.15||time>14.7&&time<15.85:
   time>18.2&&time<20.55||time>arrivalDisembarkEnd
  if(!waiting&&ride)play('hooves',chase?.48:escort?.36:.49,100,true)
  else stop('hooves')
  if(!waiting&&!chase&&ride&&(!escort||time>=16.8))play('wheels',escort?.26:.33,100,true)
  else stop('wheels')
  if(!waiting&&walk)play('walk',part==='arrival'?.44:.34,100,true)
  else stop('walk')
  for(const [mark,name,gain,pan] of openingMarks[part]){
   if(before<mark&&time>=mark&&time-mark<.25)emit(name,gain,undefined,pan)
  }
  before=time
 }
 return {frame,close}
}
