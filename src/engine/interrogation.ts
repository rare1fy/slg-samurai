import {Vector3, type Group} from 'three'
import {along,distance,type Point} from '../design'
import {courtTime} from '../deposit'
import {courtHandoff} from '../path'
import type {State} from '../game'
import {scenes} from '../story'
import {bake,box,group,pi} from './kit'
import {interiorKit as f} from './edo-scenes/interior'
import type {Person} from './people'

const cx=-6.52,cz=-17.02,seat=1.035,top=.86,ground=.103
const clamp=(v:number)=>Math.max(0,Math.min(1,v))
function ease(a:number,b:number,v:number){
 const u=clamp((v-a)/(b-a))
 return u*u*(3-2*u)
}
const turn=(a:number,b:number,k:number)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*k

// Open knee space under the writing surface. Stools face across the narrow
// side so both faces and the statement remain visible from the aisle.
export function examinationDesk(parent:Group,x:number){
 const desk=group(parent,x,0,cz)
 desk.name=x<0?'一审间案桌':'二审间案桌'
 for(const sign of [-1,1]){
  const sx=sign*(seat+.092)
  for(const z of [-.193,.193]){
   box(desk,f.cedar,sx,.282,z,.389,.36,.081)
   box(desk,f.iron,sx,.154,z,.412,.078,.094)
  }
  box(desk,f.oak,sx,.435,0,.568,.084,.583,.011)
  box(desk,sign<0?f.teal:0x97693f,sx,.495,0,.523,.055,.536,.022)
  box(desk,f.cedar,0,.455,sign*.728,.832,.71,.114)
  box(desk,f.iron,0,.187,sign*.728,.881,.123,.149)
  box(desk,f.brass,0,.69,sign*.79,.161,.112,.014)
 }
 box(desk,f.cedar,0,.757,0,1.078,.082,1.717)
 box(desk,f.amber,0,top-.042,0,1.117,.084,1.768,.012)
 const file=group(desk,-.131,top,-.026,-.069)
 box(file,f.ivory,0,.012,0,.677,.022,.729)
 for(let j=0;j<5;j++)for(let i=0;i<3;i++){
  box(file,f.ink,.193-i*.144,.025,.224-j*.109,.098-(i+j)%3*.023,.004,.018)
 }
 box(file,f.red,-.227,.025,.231,.089,.004,.088)
 for(const s of [-1,1]){
  box(desk,s<0?f.teal:f.cedar,.048,.904+.06*s*.5,-.635,.49,.059,.288)
  box(desk,f.ivory,.048,.912+.06*s*.5,-.489,.446,.031,.01)
 }
 box(desk,f.iron,.046,.905,.642,.316,.089,.213,.015)
 box(desk,f.red,.036,.955,.642,.183,.012,.12)
 bake(desk)
 return desk
}

export type CourtView={
 mix:number,focus:Point,progress:number|null,
 heads:[Vector3,Vector3],speaker:number
}

// From the public interaction pad to opposite seats, with separate lanes
// through the opening. Reverse the walk when leaving or cancelling.
function approach(a:Person,officer:boolean,from:Point,u:number,t:number,leaving:boolean,lead?:Point){
 const side=officer?-1:1,face=-side*pi/2
 const lane=cx+side*.54,x=cx+side*seat
 const path:Point[]=[from,[lane,-13.46],[lane,-14.32],[x-side*.16,cz+1.32],[x-side*.14,cz]]
 const phase=clamp(u/.8)
 const walk=(phase<.1?5*phase*phase:phase>.9?.9-5*(1-phase)**2:phase-.05)/.9
 const [px,pz]=along(path,walk)
 const prev=along(path,Math.max(0,walk-.045)),next=along(path,Math.min(1,walk+.045))
 let yaw=Math.atan2(next[0]-prev[0],next[1]-prev[1])+(leaving?pi:0)
 if(lead&&leaving)yaw=turn(yaw,Math.atan2(lead[0]-px,lead[1]-pz),1-ease(0,.24,u))
 const sit=ease(.77,1,u),pivot=ease(.65,.86,u)
 const length=path.slice(1).reduce((n,p,i)=>n+distance(path[i],p),0)
 const speed=ease(0,.09,u)*(1-ease(.71,.8,u))
 a.root.visible=true
 a.pose(px+side*.14*sit,pz,turn(yaw,face,pivot),t,speed,0,ground,'idle',length*(leaving?1-walk:walk))
 if(!officer)a.bound()
 if(u<.74)return
 const crouch=Math.sin(sit*pi)
 const height=.751+(.532/(a.root.scale.x*a.nodes.Hips.parent!.scale.y)-.751)*sit
 a.plant(.304*sit,.259*sit,height,.018*crouch,.039*sit)
 a.nodes.Torso.rotation.x=.106+.274*crouch
 a.head.rotation.x=.141*crouch
}

const point=new Vector3()
function examine(a:Person,officer:boolean,t:number,speaking:boolean,voice:number,weight:number,waiting:boolean){
 const n=a.nodes,side=officer?-1:1
 const breath=Math.sin(t*2.74+a.phase)
 const accent=speaking?Math.sin(pi*ease(.03,.61,voice))+.38*Math.max(0,Math.sin(voice*5.4-1))**3:0
 const tense=officer?0:.5+.5*Math.sin(t*3.53)
 const nod=officer&&!speaking?.052*Math.cos(t*5.84):0
 if(speaking)a.face('talk',voice)
 else if(waiting)a.face('soft',t)
 // The carpenter folds over his pledge. Genji holds eye contact and
 // raises his chin in defiance. The cuffed hands stay on their IK targets.
 const confess=!officer&&a.role==='145'
 const defy=!officer&&a.role==='genji'
 const attitude=waiting?0:weight*(confess?(speaking?.23:.14):defy?(speaking?-.18:-.1):0)
 if(!speaking&&!waiting&&(confess||defy))a.face(confess?'soft':'angry',t)
 const look=waiting?.385:officer?-.026+nod:.159*tense-(speaking?.139:.053)
 n.Torso.rotation.set(.111+.014*breath+.126*accent+.055*tense+.6*attitude+(waiting?.138:0),
   side*(.048*breath-.095*accent),side*.027*breath)
 a.head.rotation.set(look+attitude-.043*breath+.072*accent,side*(.139+.086*breath),.04*breath-.29*attitude)
 // The officer keeps the left palm on the statement, raises the other
 // hand and brings it back to the desk. The prisoner's wrists stay together.
 for(const hand of ['L','R'] as const){
  const right=hand==='R'
  const lift=officer&&right?accent:0
  const x=cx+side*(officer?.462-.071*lift:.487+.018*breath)
  const y=top+.084+.302*lift+(officer?0:.026*tense)
  const z=cz+(right?-side:side)*(officer?.253-.104*lift:.078)
  if(weight<1){
   const wrist=a.root.parent!.worldToLocal(a.grip[hand].getWorldPosition(point))
   wrist.lerp(new Vector3(x,y,z),weight)
   wrist.y+=Math.sin(pi*weight)*.096
  }else point.set(x,y,z)
  a.reach(hand,point,a.root.parent!)
 }
}

// Only the presentation walks inside the room. The saved pad position and
// task clock stay authoritative, including mid-hearing saves and retries.
export function interrogation(root:Group,officer:Person){
 const view:CourtView={mix:0,focus:[cx,cz],heads:[new Vector3(),new Vector3()],progress:null,speaker:0}
 let entry:Point|undefined,back:Point|undefined,seatTime=0,last=-1
 let walkOut=0,withdraw=0,threshold:Point|undefined
 const door=[new Vector3(),new Vector3()]
 let atDoor:Person|undefined
 return (s:State,t:number,dt:number,prisoner:Person,from:Point|undefined,pickup:boolean,active:string|false|undefined)=>{
  const i=s.step,job=s.workTime,patrol=!s.land?.active&&s.duty===3&&!!from
  const talk=s.dialogue==='11'||s.dialogue==='14'
  const waiting=i===11||(i===12||i===14)&&!s.escorting
  if(i!==last&&!talk&&!(waiting&&i===last+1)){seatTime=0;entry=back=undefined;walkOut=0}
  last=i
  let progress:number|null=null,leaving=false
  if(from){
   entry??=[...s.pos];back??=[...from]
   const end=courtTime.enter+courtTime.question
   leaving=patrol&&job>end
   seatTime=leaving?1-clamp((job-end)/courtTime.leave):Math.max(seatTime-dt/courtTime.leave,clamp(job/courtTime.enter))
   if(seatTime>=.9&&!leaving)progress=clamp((job-courtTime.enter)/courtTime.question)
  }else if(talk){
   seatTime=1
   const total=scenes[s.dialogue]?.lines.length||1
   progress=clamp((s.line+clamp(s.lineTime/2.4))/total)
  }else{
   leaving=true
   seatTime=Math.max(0,seatTime-dt/courtTime.leave)
   entry=back=undefined
  }
  if(!seatTime&&!waiting&&!from){walkOut=withdraw=0;threshold=atDoor=undefined;return null}
  // On an interrupted pickup walk back to the seat, rather than popping
  // between the entrance and stool when the player steps off the pad.
  const requested=pickup?clamp(job/courtTime.leave):0
  const returning=waiting&&!pickup&&walkOut>0
  // Allow a step to settle and pivot on cancellation. At low frame rates
  // reversing at full speed otherwise leaves the old support out of reach.
  withdraw=returning?Math.min(.38,withdraw+dt):Math.max(0,withdraw-dt)
  // When recalled, turn in place until the task clock catches up.
  const retreat=returning?dt*.66*ease(.09,.37,withdraw)/courtTime.leave:0
  walkOut=waiting?Math.max(requested,walkOut-retreat):0
  if(!walkOut){threshold=undefined;withdraw=0}
  else if(pickup){
   threshold??=[0,0]
   threshold[0]=s.pos[0];threshold[1]=s.pos[1]
  }
  const prisonerTime=waiting?1-walkOut:seatTime
  const q=progress??0,first=q<.26,second=q>=.57&&q<.75
  const speaker=talk?active==='lord'?1:active==='carpenter'||active==='gang'?2:0:
   progress===null||q===0?0:first||second?1:2
  const voice=talk?s.lineTime:(q-(first?0:q<.57?.26:second?.57:.75))*courtTime.question
  const abort=leaving&&!patrol&&!waiting
  const outside:Point=abort?[prisoner.root.position.x,prisoner.root.position.z]:courtHandoff(threshold??s.pos)
  const draw=(a:Person,isOfficer:boolean,u:number,start:Point,index:number)=>{
   approach(a,isOfficer,start,u,t,isOfficer||!waiting?leaving:!returning,
    !isOfficer&&(waiting||patrol)?s.pos:undefined)
   if(u>.78)examine(a,isOfficer,t,speaker===index+1,voice,ease(.78,1,u),waiting&&!talk&&!isOfficer)
  }
  // Pick the free side of the threshold before walking out. Pulling the
  // whole seated path sideways made the officer rush the last two steps.
  const aside=(waiting&&walkOut>0||leaving&&patrol)?
   ease(0,.29,prisonerTime)*(1-ease(.36,.74,prisonerTime))*(1-ease(0,.38,withdraw)):0
  const stand:Point=[s.pos[0]+(cx-.78-s.pos[0])*aside,s.pos[1]+(-12.41-s.pos[1])*aside]
  if(seatTime>0)draw(officer,true,seatTime,leaving?stand:entry??s.pos,0)
  draw(prisoner,false,prisonerTime,leaving||pickup?outside:back??outside,1)
  // Step left to free the doorway before taking the lead. The actor returns
  // to the actual input position as the prisoner reaches the right shoulder.
  if(aside&&!seatTime){
   const p=officer.root.position
   p.x=stand[0];p.z=stand[1]
   officer.root.rotation.y=turn(officer.root.rotation.y,Math.atan2(prisoner.root.position.x-p.x,prisoner.root.position.z-p.z),aside)
  }
  // Moving off the pad shifts the endpoint as well as the actor. Keep
  // those two velocities from adding together during the last steps.
  const exiting=waiting&&walkOut>0
  for(let j=0;j<2;j++){
   const a=j?prisoner:officer,p=a.root.position
   if(exiting&&atDoor===prisoner&&dt>0){
    const d=Math.hypot(p.x-door[j].x,p.z-door[j].z)
    if(d>dt*5.4&&d<2)p.lerp(door[j],1-dt*5.4/d)
   }
   door[j].copy(p)
   root.worldToLocal(a.head.getWorldPosition(view.heads[j]))
  }
  atDoor=exiting?prisoner:undefined
  view.mix=ease(.03,.97,seatTime)
  view.progress=progress;view.speaker=speaker
  return view
 }
}
