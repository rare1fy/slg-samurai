import {fx,prepareFx,type FxName} from './foley.ts'
import {mountAt,looseAt,hitAt,crashAt,splashAt,disarmAt,arrestAt,bindDoneAt,
 arrivalDisembarkAt,arrivalDisembarkEnd,landingProgress} from './engine/edo-scenes/opening-clock.ts'

type Part='chase'|'escort'|'arrival'
type Mark=readonly [at:number,name:FxName,gain?:number]
const feetDown=arrivalDisembarkAt+(arrivalDisembarkEnd-arrivalDisembarkAt)*landingProgress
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
 arrival:[
  [17.45,'wood',.28],[18.20,'fall',.28],[19.90,'page',.26],
  [22.55,'cloth'],[arrivalDisembarkAt,'latch'],[feetDown,'fall',.36],
  [26,'plank',.32],[27.85,'bolt'],[28.17,'rope']
 ]
}

type Loop='walk'|'hooves'|'wheels'
export function openingSound(play:(key:Loop,gain:number,interval:number,loop:boolean)=>void,stop:(key:Loop)=>void,emit:typeof fx=fx){
 let stage:Part|undefined,before=0
 function close(){
  if(!stage)return
  stop('walk');stop('hooves');stop('wheels')
  stage=undefined;before=0
 }
 function frame(part:Part,time:number,waiting:boolean){
  if(stage!==part||time<before){
   close();stage=part
   // Prime only this reel. Do not play spent cues on cold entry or resume.
   prepareFx([...new Set(openingMarks[part].map(m=>m[1]))])
   if(time>.25)before=time
  }
  const chase=part==='chase',escort=part==='escort'
  const ride=chase?time>=10.35&&time<18.45:escort?time<1.32||time>=16.8:time<17.45
  const walk=chase?time>.32&&time<3.10||time>=7.5&&time<mountAt||time>=19&&time<20.05:
   escort?time<6.48||time>9.22&&time<14.15||time>14.7&&time<15.85:
   time>18.2&&time<20.55||time>arrivalDisembarkEnd
  if(!waiting&&ride)play('hooves',chase?.48:.36,100,true)
  else stop('hooves')
  if(!waiting&&!chase&&ride&&(!escort||time>=16.8))play('wheels',.26,100,true)
  else stop('wheels')
  if(!waiting&&walk)play('walk',.34,100,true)
  else stop('walk')
  for(const [mark,name,gain] of openingMarks[part]){
   if(before<mark&&time>=mark&&time-mark<.25)emit(name,gain)
  }
  before=time
 }
 return {frame,close}
}
