import {Mesh,Vector3,type Group} from 'three'
import type {State} from '../game'
import type {Hall,LandState} from '../land'
import {bake,box,group,cyl,pi} from './kit'
import {counter as desk,lamp,banner as flag,partition} from './indoor-craft'
import {interiorKit as f} from './edo-scenes/interior'
import {Carpenter} from './edo-scenes/joinery'
import {path,type Key} from './edo-scenes/procession'
import {current} from '../landRoute'
import {medicine,patient as treatmentPad} from '../station'
import {Person,type Role} from './people'
import {ease,rest} from './hall-motion'
import {clerkX,guestX,guestTravel,interviewSeconds,officeGround,rows,tableX} from '../report-office'
import {dojoStage} from './dojo'
import {atFirstShutter,stationOrigin,stationFrame} from '../station-floor'
import {galleryPatrol} from './prison-idle'

type Progress=Pick<LandState,'done'|'counts'|'opened'|'annexCells'|'cellPad'>
type Stage=(p:Progress,t:number,s:State)=>void

const {ink,ivory:cream,charcoal:dark,oak,cedar,teal,brass,iron,indigo,red}=f
const straw=0xd4c59d,pine=0x365f58
const cloth={east:indigo,west:red,office:0x465782,clinic:pine,dojo:0x854133}
const cells=[-6,-2,2,6]
const posts={east:[...cells],west:[...cells],office:[-5,0,5],clinic:[...cells],dojo:[-6,0,6]}
const enabled=(p:Progress,q:number)=>p.done.includes(q)
const units=(p:Progress,q:number,n:number)=>enabled(p,q)?n:p.counts[q]??0
const plank=f.b
function prop(parent:Group,x:number,z:number,draw:(g:Group)=>void){
 const g=group(parent,x,0,z)
 draw(g);bake(g);return g
}

// A braided seal across locked stations, removable independently of the
// furniture behind it. The number of gilt lozenges matches the station.
function seal(root:Group,x:number,w:number,n:number){
 return prop(root,x,-1.38,g=>{
  for(const i of [-1,1]){
   plank(g,cedar,i*w*.5,.55,0,.13,1.04,.15)
   plank(g,brass,i*w*.5,1.08,0,.18,.13,.18)
   const bar=plank(g,straw,i*w*.25,.8,0,w*.51,.076,.082)
   bar.rotation.z=.23*i
  }
  plank(g,red,0,.78,.07,.68,.86,.07)
  for(const y of [.41,1.14])plank(g,brass,0,y,.113,.67,.045,.04)
  for(let k=0;k<n;k++)plank(g,cream,0,.78+(k-(n-1)/2)*.18,.119,.26,.074,.04)
 })
}

function house(g:Group,h:Exclude<Hall,'blackwall'>){
 const tint=cloth[h],xs=posts[h]
 f.wall(g,0,-5.66,18.5,3.01)
 for(const x of xs){
  const w=xs[1]-xs[0]-.27
  const room=group(g,x,0,-3.5)
  if(h==='east'||h==='west')f.boards(room,0,0,w+.18,4.15,.176)
  else f.tatami(room,0,0,w+.18,4.15,.162)
  if(h!=='clinic')flag(room,0,2.91,-1.866,tint)
 }
 for(const x of [...xs.map(x=>x-(xs[1]-xs[0])/2),xs[xs.length-1]+(xs[1]-xs[0])/2]){
  f.post(g,x,-5.24,3.084,cedar,.243)
  if(h==='east'||h==='west'){
   f.screen(g,x,(-5.66-1.5)/2,5.66-1.5,2.078,pi/2)
   f.post(g,x,-1.5,2.266)
  }
  lamp(g,x,2.04,-4.87,.954)
 }
 for(const y of [3.02,3.35])plank(g,dark,0,y,-5.39,18.75,.21,.61)
 for(let x=-9;x<=9;x++)plank(g,cedar,x,3.23,-5.44,.17,.15,1.26)
 for(const sign of [-1,1]){
  const x=9.29*sign
  plank(g,dark,x,1.13,-3.52,.21,2.24,4.1)
  if(h!=='west'&&(h!=='east'||sign!==-1)&&(h!=='clinic'||sign!==-1))
   for(const y of [.2,.73])plank(g,cedar,x,y,(5.9-1.29)/2,.17,.14,5.9+1.29)
  for(const z of (h==='west'?[-5.65,-1.29]:[-5.65,-1.29,5.9])){
   plank(g,cedar,x,1.23,z,.37,2.5,.39)
   for(const y of [.24,2.38])plank(g,ink,x,y,z,.49,.32,.49)
   if(z>0)lamp(g,x,2.73,z,.77)
  }
 }
 // The runner is flush with the floor under the two unobstructed rows of pads.
 if(h!=='west'&&h!=='east')f.rug(g,0,4.21,3.84,4,.002,tint,brass,true)
}

function ledger(g:Group,x:number,z:number,n:number){
 const rack=group(g,x,0,z)
 for(const y of [.21,1.24,2.27])plank(rack,dark,0,y,0,1.08,.112,.71)
 for(const i of [-1,1])plank(rack,cedar,i*.5,1.24,0,.09,2.04,.64)
 for(let j=0;j<2;j++)for(let k=0;k<4;k++){
  const c=[red,straw,pine,indigo][(j+k+n)%4],x=(k-1.5)*.215,y=.64+j*1.035
  plank(rack,c,x,y,0,.191,.74,.57)
  plank(rack,cream,x,y+.12,.29,.098,.36,.023)
 }
}
// Coordinates are relative to the writing surface. The left hand holds
// the near edge of the page while the brush traces each ink stroke.
export function scribe(root:Group,a:Person,x:number,z:number,floor:number,seated=false){
 const table=prop(root,x,z,g=>{
  desk(g,0,0,false)
  box(g,cream,0,1.18,-.27,.88,.062,.74)
  for(let i=0;i<3;i++){
   plank(g,ink,.09-i*.14,1.214,-.18,.024,.009,.29)
   box(g,i===2?teal:straw,-.89,1.215+i*.135,.15,.56,.13,.76).rotation.y=.08*i
  }
  box(g,ink,.84,1.228,.01,.38,.16,.41)
  cyl(g,red,.83,1.33,.01,.13,.058)
 })
 const brush=group(table)
 cyl(brush,oak,0,.29,0,.024,.436,.023,8)
 cyl(brush,brass,0,.095,0,.027,.053)
 cyl(brush,ink,0,.038,0,.029,.076,.006)
 bake(brush)
 const marks=Array.from({length:3},(_,j)=>plank(table,ink,-.24+j*.09,1.215,0,.026,.01,1))
 const goal=new Vector3()
 return (t:number)=>{
  brush.visible=a.root.visible
  if(!brush.visible){
   for(const mark of marks)mark.visible=false
   return
  }
  const beat=((t+a.phase)*1.35)%4
  const read=ease(2.8,3.23,beat)*(1-ease(3.55,4,beat))
  const stroke=beat%1,pen=ease(.12,.64,stroke)
  const up=beat>3?1:1-ease(0,.12,stroke)+ease(.64,.84,stroke)
  const col=Math.min(2,Math.floor(beat)+ease(.73,.99,stroke))-2*ease(3.52,4,beat)
  a.pose(x,z-.908,0,t,0,0,floor)
  if(seated)a.sit()
  a.nodes.Torso.rotation.set(.1+.054*pen*(1-read)-.08*read,-.03,.025*read)
  a.head.rotation.set(.33-.43*read+.04*pen,.08*(col-1)+.27*read,0)
  brush.position.set(-.24+col*.09,1.215+.082*up+.11*read,-.565+.127*(beat>3?0:pen*(1-ease(.74,1,stroke))))
  brush.rotation.set(-.18+.056*pen,0,.04+.078*Math.cos(beat*2*pi))
  a.reach('R',goal.set(0,.165,0),brush)
  a.reach('L',goal.set(.246,1.292,-.53),table)
  marks.forEach((line,i)=>{
   const k=ease(i+.12,i+.64,beat)
   line.visible=k>0
   line.scale.z=.127*k
   line.position.z=-.565+.5*line.scale.z
  })
 }
}

function detention(root:Group,west:boolean):Stage{
 const start=west?93:44
 const rooms=cells.slice(0,3).map((x,i)=>{
  const bed=prop(root,x,-3.4,g=>{
   // Bedding, folded cover, water pail and barred side of the sliding door.
   f.tatami(g,-.69,-.89,1.65,1.54,.237)
   plank(g,cream,-.69,.328,-1.263,1.01,.172,.37)
   plank(g,west?red:indigo,-.69,.324,-.582,1.651,.145,.794)
   plank(g,f.linen,-.69,.405,-.694,1.651,.024,.079)
   f.pail(g,1.26,-1.07,.919,.176)
  })
  // The leaf slides in front of the fixed grilles. Return the jambs to
  // the inner track, leaving the front track clear and the opening unchanged.
  for(const side of [-1,1])partition(root,'监舍侧格',g=>{
   f.screen(g,side*.5,0,1,2.078)
   plank(g,cedar,0,1.04,-.014,.13,2.08,.207)
  },x+side,-1.56)
  const gate=partition(root,'监舍格扉',g=>{
   f.screen(g,0,0,1.973,2.078)
   f.heavyLock(g,.641,1.178,.065,.706)
  },x,-1.74)
  const clutter=prop(root,x,-3.3,g=>{
   if(west){
    plank(g,0x242832,0,.29,-.21,3.81,.11,3.98)
    for(let k=0;k<9;k++)plank(g,k%2?0x353847:0x41404a,.409*k-1.62,.72+.076*Math.sin(k*1.88),-.32,.48,.87,2.89).rotation.x=.08*k-.25
    return
   }
   // The shuttered cells remain unlit until the player finishes that cell.
   plank(g,0x28242b,0,.245,-.21,3.84,.086,3.74)
   for(let j=0;j<4;j++)plank(g,j%2?0x514039:0x403633,.47*j-.74,.35+j*.07,.13,1.73,.11,.24).rotation.y=.41*j
   plank(g,0x49413e,-.56,.63,-.71,.95,.68,.73)
  })
  return {gate,bed,clutter,barrier:seal(root,x,2.47,i+1),slide:-1}
 })
 const records=prop(root,6,-3.03,g=>{
  ledger(g,1.21,-1.59,west?0:1)
  for(const x of [-1.08,0,1.08])box(g,red,x,.254,-.51,.88,.19,.77)
 })
 const bar=seal(root,6,2.86,1)
 // galleryShift takes these same posts on escort duty across the aisle.
 const guard=new Person(root,west?'watch-1':'watch-0',.97,.6)
 const officer=new Person(root,west?'watch-9':'watch-8',.94,.16)
 if(officer.spear)officer.spear.visible=false
 // Keep the far desk under its cover until the separate room payment.
 const furniture=group(root)
 const record=scribe(furniture,officer,6,-2.46,.349,west)
 const covered=west?prop(root,6,-3.36,g=>{
  plank(g,0x242832,0,.29,-.16,3.81,.13,3.93)
  for(let i=0;i<8;i++){
   const x=-1.65+i*.47
   const high=1.14+.22*Math.cos(x*1.69)
   plank(g,i%2?0x353847:0x41404a,x,.19+high*.5,-.17,.52,high,2.65)
  }
 }):undefined
 if(west){
  prop(furniture,6,-3.36,g=>{
   plank(g,oak,0,.58,0,.84,.13,.64)
   for(const x of [-.3,.3])plank(g,cedar,x,.37,0,.13,.42,.56)
  })
  for(const side of [-1,1])partition(root,'审讯间侧栅',g=>{
   f.screen(g,0,0,1.02,2.08)
   plank(g,cedar,0,1.04,-.014,.13,2.08,.207)
  },6+side*1.49,-1.54)
 }
 let previous=0
 return (p,t,s)=>{
  const open=enabled(p,start),n=units(p,start+1,3)
  const cleaning=s.scene==='room'&&current(s)?.id===start+1?s.deposit.phase?.time??0:0
  const step=Math.max(.01,Math.min(.15,t-previous))*3.2
  previous=t
  rooms.forEach((room,i)=>{
   const unlocked=open&&(west&&p.annexCells?p.annexCells.includes(i):i<n)
   const active=west?(p.cellPad??n)===i:i===n
   room.clutter.scale.y=1-.94*ease(.08,1,active?cleaning:0)
   const target=unlocked?1:0
   room.slide=room.slide<0?target:room.slide+Math.sign(target-room.slide)*Math.min(Math.abs(target-room.slide),step)
   room.gate.position.x=cells[i]-room.slide*.92
   room.barrier.visible=room.clutter.visible=!unlocked;room.bed.visible=unlocked
  })
  records.visible=enabled(p,start+2);bar.visible=!records.visible
  furniture.visible=!west||records.visible
  if(covered)covered.visible=!records.visible
  // During the opposite-row expansion the same post is on escort duty.
  guard.root.visible=enabled(p,start+3)&&!galleryPatrol(s)
  officer.root.visible=enabled(p,start+4)
  if(guard.root.visible)guard.pose(-3.26,-1.04,-.22+.08*Math.sin(t),t)
  record(t)
 }
}

// The first pair leaves the report together and waits at the clinic door.
const casualties=['watch-2','watch-3','watch-4','watch-5'] as const
function office(root:Group):Stage{
 // Each actor and the furniture share one writing desk transform. The
 // writing hand, paper and ink stay together when the room is turned.
 const desks=group(root),master=group(root,6.17,0,-2.37,pi/2)
 const elder=new Person(master,'elder',.96,.43)
 elder.head.name='office-elder'
 const logbook=scribe(master,elder,0,0,.27,true)
 prop(master,0,0,g=>{box(g,teal,0,.29,-1.06,.94,.21,.98)})
 const stool=(g:Group,z:number)=>prop(g,0,z,b=>{
  for(const side of [-1,1])plank(b,cedar,side*.27,.18,0,.12,.36,.51)
  box(b,oak,0,.337,0,.79,.12,.58)
  box(b,indigo,0,.437,0,.77,.092,.57)
 })
 const stations=rows.map((z,i)=>{
  const table=group(desks,tableX,z<0?.14:0,z,-pi/2)
  const clerk=new Person(table,i?'124':'123',.94,.11+i*1.18)
  clerk.head.name='office-clerk-'+(i+1)
  const write=scribe(table,clerk,0,0,.1,true)
  prop(table,0,0,g=>{
   box(g,red,.84,1.198,.397,.25,.1,.22)
   cyl(g,brass,.84,1.32,.397,.063,.158)
  })
  prop(desks,0,0,g=>ledger(g,-7.23,i?2.8:-2.3,i))
  stool(table,tableX-guestX)
  const seat=stool(table,-.908)
  return {clerk,seat,write}
 })
 // The first escort returns to the wounded pair on the east passage.
 const [rx,rz]=stationOrigin('report'),[ox,oz]=stationOrigin('office')
 const receiving=group(root,rx-ox,0,rz-oz)
 const petitioner=new Person(root,'144',.93,.84)
 petitioner.head.name='office-shop'
 const waiting=['130','108','136','135','149'].map((role,i)=>{
  const citizen=new Person(root,role as Role,.91,i*.71)
  citizen.head.name='office-visitor-'+(i+1)
  return citizen
 })
 const file=prop(desks,tableX,rows[0],g=>{
  for(let j=0;j<3;j++)box(g,j===2?red:straw,0,1.198+j*.105,-.84,.79,.104,.41)
  plank(g,cream,0,1.474,-.84,.081,.034,.43)
  plank(g,cream,0,1.309,-.635,.081,.321,.033)
 })
 let built=-Infinity,arrival=-Infinity
 return (p,t,s)=>{
  const opened=enabled(p,59),filed=enabled(p,60)
  const hearing=s.dialogue==='petition',interview=hearing&&s.line<3
  const beat=current(s),use=s.land?.commendationUse
  const present=s.scene==='room'&&s.land?.hall==='office'
  const report=present&&(beat?.transfer==='report'||!!use||(beat?.kind==='letter'&&beat.hall==='office'))
  const wounded=report&&(use?use==='heir':beat?.actor===133)
  const queue=!report&&filed&&(hearing?!interview:s.seen.includes('petition')||enabled(p,61))
  if(!opened)built=Infinity
  else if(built===Infinity)built=t
  if(!queue)arrival=Infinity
  else if(arrival===Infinity)arrival=t
  const crowd=t-arrival
  desks.visible=opened
  desks.scale.y=.72+.28*ease(0,.31,t-built)+.046*Math.sin(pi*ease(.17,.46,t-built))
  file.visible=filed
  // The visitor waits outside until the magistrate takes the seat.
  // On dismissal she exits down the left side of the queue.
  petitioner.root.visible=present&&!report&&(!queue||crowd<2.86)
  if(petitioner.root.visible){
   const age=filed?interviewSeconds:s.workTime
   const turn=ease(1.74,2.54,age),enter=ease(.14,2.36,age)
   const leave=queue?ease(.16,2.82,crowd):0
   const x=-.77+(guestX+.77)*turn-2.34*ease(.32,1.12,queue?crowd:0)
   const depth=6.88-(6.88-rows[0])*enter+8.78*leave
   const yaw=pi-pi/2*turn-(pi/2+1.19)*ease(.01,.44,queue?crowd:0)+1.19*ease(.69,1.18,queue?crowd:0)
   const seated=age>=2.54&&(!queue||crowd<.13)
   const walk=leave>0&&leave<1||age>.14&&age<2.54
   petitioner.pose(x,depth,yaw,t,walk?.78:0,0,officeGround(depth),'idle',6.88-depth+x+leave*16)
   if(walk)petitioner.ground(t)
   if(seated){
    petitioner.sit()
    if(interview&&s.line!==1)petitioner.reply(s.lineTime)
    else petitioner.bow(.26+.13*Math.sin(t*2.2))
   }
  }
  master.visible=present&&!report
  if(report){
   // Subsequent escort reports use the original standing interview.
   const place=wounded?receiving:root
   if(elder.root.parent!==place)place.add(elder.root)
   elder.pose(-1.59,3.15,1.51,t,0,0,.056)
   if(s.workTime>0&&s.workTime<2.55)elder.reply(s.workTime)
   else if(s.workTime>=5.01)elder.reply(s.workTime-5.01)
  }else{
   if(elder.root.parent!==master)master.add(elder.root)
   logbook(t)
   if(hearing&&!interview){
    elder.pose(0,-.908,pi,t,0,0,.23)
    elder.sit();elder.reply(s.lineTime)
   }
  }
  const ages=stations.map((station,i)=>{
   const {clerk,seat,write}=station
   const age=enabled(p,61+i)?t-(s.land?.clerkAt?.[i]??-Infinity):-Infinity
   seat.position.z=i===0&&(interview||!filed)?tableX-clerkX:-.908
   clerk.root.visible=age>=1.16
   write(t)
   if(age>=0&&age<1.16){
    clerk.root.visible=true
    const remaining=2.24*Math.max(0,1-age/1.05)
    clerk.pose(0,-.908-remaining,0,t,remaining>0?.77:0,0,.1,'idle',2.24-remaining)
    clerk.ground(t)
   }
   return age
  })
  const called=ages.reduce((n,age)=>n+ease(.14,.67,age),0)
  waiting.forEach((citizen,i)=>{
   citizen.root.visible=queue
   if(!queue)return
   const age=ages[i]??-Infinity,step=ease(.28,1.82,crowd),approach=ease(0,guestTravel[i]??2,age)
   const depth=age>=0?6.46+((rows[i]??0)-6.46)*approach:6.46+1.49*(i-called)+3.58*(1-step)
   const x=.08+(guestX-.08)*ease(.74,1,approach)
   const walking=age>=0?approach<1:step<1||!Number.isInteger(called)
   citizen.pose(x,depth,pi-pi/2*ease(.74,1,approach),t,walking?.76:0,0,officeGround(depth),'idle',10.04+1.49*i-depth)
   if(approach===1){citizen.sit();citizen.reply(t+citizen.phase)}
   else if(!walking)citizen.restless()
   citizen.ground(t)
  })
 }
}

const stoolX=-4.62,stoolZ=2.15,[careX,careZ]=treatmentPad
const medicineHand=new Vector3()
function linenRoll(parent:Group,x:number,y:number,z:number){
 const g=group(parent,x,y,z)
 cyl(g,0xfff9e9,0,0,0,.13,.315,.13,12)
 for(const side of [-1,1]){
  cyl(g,0xd8c7a0,0,.161*side,0,.109,.012,.109,12)
  cyl(g,0xfff8df,0,.17*side,0,.086,.009,.086,12)
  cyl(g,oak,0,.177*side,0,.049,.009,.049,10)
 }
 plank(g,0xfff8e5,.11,0,.086,.095,.31,.033).rotation.y=.37
 bake(g)
 return g
}

const heldRolls=new WeakMap<Person,Group>()
type Care='idle'|'take'|'carry'|'wrap'|'bed'
// Both healers use the same hand targets. The supporting hand steadies
// the wrist while the roll in the other hand passes above and below it.
function dressWound(a:Person,action:Care,age:number,duration=1){
 let roll=heldRolls.get(a)
 if(!roll&&action!=='idle'){
  roll=linenRoll(a.grip.R,0,.035,.066)
  heldRolls.set(a,roll)
 }
 if(!roll)return
 const u=Math.min(1,age/duration)
 roll.visible=action!=='idle'&&(action!=='take'||u>.54)
 if(action==='idle')return
 const n=a.nodes,hand=medicineHand
 const reach=ease(0,.54,u)*(1-ease(.6,1,u))
 const wrap=action==='wrap'||action==='bed'
 const turn=pi*6*ease(.09,.94,u)
 const lean=wrap?ease(0,.17,u)*(1-ease(.84,1,u)):0
 if(action==='take'||action==='bed')a.root.rotation.y=pi
 if(action==='wrap')a.root.rotation.y=-pi/2
 if(action==='take'){
  n.Torso.rotation.x=.38*reach
  a.head.rotation.x=.29*reach
 }else if(wrap){
  a.plant(.081,-.088,.733-.107*lean,.054*lean,.049)
  n.Torso.rotation.x=lean*(.56+.075*Math.cos(turn))
  n.Torso.rotation.y=.096*lean*Math.sin(turn)
  a.head.rotation.x=.26+.07*Math.sin(turn)
  a.reach('L',hand.set(.17,.99-.14*lean,.34+.345*lean),a.root)
 }
 const take=action==='take'?reach:0
 a.reach('R',hand.set(-.29+lean*(.21+.13*Math.cos(turn)),1.01+.15*take+lean*(-.15+.14*Math.sin(turn)),
  .37+.36*take+lean*(.33+.08*Math.cos(turn))),a.root)
 roll.rotation.set(.28,0,1.36+.48*lean*Math.sin(turn))
}

/** Apply after the player's walking pose. A held roll moves with the hand. */
export function clinicCare(hero:Person,s:State,t:number,moving=false){
 const treatment=current(s),carrying=s.land?.bandage
 const work=s.workTime>0&&treatment?.hall==='clinic'
 if(work&&[65,103,356].includes(treatment.id)){
  dressWound(hero,carrying?'wrap':'take',s.workTime,carrying?treatment.seconds:medicine.seconds)
 }else if(work&&!treatment.cost){
  const u=s.workTime/(treatment.seconds||1),bend=ease(0,.23,u)*(1-ease(.82,1,u))
  hero.root.position.z+=(-1.24-hero.root.position.z)*bend
  dressWound(hero,'bed',s.workTime,treatment.seconds)
 }else{
  dressWound(hero,carrying?'carry':'idle',0)
  if(carrying)hero.head.rotation.x+=.045*Math.sin(t*3)
  if(!moving&&!work){
   const [x,z]=s.wingPos
   if(carrying)hero.root.rotation.y=Math.atan2(stoolX-x,stoolZ-z)
   else if(!s.land?.done.includes(102))hero.root.rotation.y=Math.atan2(-x,3.1-z)
   else if(Math.hypot(x-careX,z-careZ)<.43)hero.root.rotation.y=-1.74
   else if(z>=2.7)hero.root.rotation.y=Math.atan2(careX-x,-z)
  }
 }
}

function dispensary(root:Group){
 // Closed ward seen from the corridor. Slide the roof out with the doors
 // so the beds and cordoned-off area are revealed with the room.
 const roof=prop(root,0,3.15,g=>{
  plank(g,0x202331,0,3.46,-7,19,.12,14)
  for(let x=-9.3;x<9.4;x+=.47)plank(g,0x2a2d3a,x,3.54,-7,.088,.086,14)
  plank(g,0x151a24,0,3.47,-.04,19,.16,.21)
 })
 // The centre panels retract behind the two fixed sections of the north wall.
 const wall=(x:number,w:number,gate:boolean)=>partition(root,gate?'药室推门':'药室隔墙',g=>{
  const h=gate?1.89:1.32
  plank(g,gate?cedar:f.linen,0,h/2,0,w,h,.16)
  for(const y of [.09,h-.07])plank(g,dark,0,y,0,w,.17,.23)
  for(let i=-w/2+.06;i<w/2;i+=gate?.39:1.7)plank(g,oak,i,h/2,.09,.069,h,.05)
  if(gate){
   plank(g,pine,0,1.15,.125,1.05,1.32,.043)
   f.crest(g,0,1.16,.16,.35,cream,pine)
  }
 },x,3.14)
 wall(-7.58,3.42,false);wall(5.28,8.02,false)
 const doors=[wall(-4.085,3.57,true),wall(-.515,3.57,true)]
 const room=group(root)
 prop(room,stoolX,stoolZ,g=>{
  f.rug(g,.65,-1.41,4.83,4.22,.006,0x96ad94,cream)
  for(const side of [-1,1]){
   plank(g,dark,side*.39,.21,0,.11,.42,.52)
   plank(g,cedar,side*.39,.06,0,.174,.093,.68)
  }
  plank(g,oak,0,.36,0,1.13,.116,.76)
  box(g,0x30669d,0,.445,0,1.128,.154,.755,.067)
  for(const s of [-1,1])plank(g,0x8ebfdd,s*.483,.526,0,.032,.009,.66)
 })
 prop(room,careX,-1.32,g=>{
  // Cedar drawers, trays of linen, ceramic ointment pots and a green noren.
  plank(g,cedar,-.41,.471,0,2.19,.94,1.08)
  for(let i=0;i<3;i++)for(let j=0;j<2;j++){
   const x=(i-1)*.69-.41,y=.245+j*.415
   plank(g,oak,x,y,.548,.646,.363,.078)
   plank(g,brass,x,y,.61,.17,.065,.05)
  }
  box(g,oak,-.41,.94,0,2.28,.107,1.16)
  for(let i=0;i<4;i++)linenRoll(g,-1.28+(i%2)*.35,1.18,.16-Math.floor(i/2)*.33)
  for(let i=0;i<3;i++){
   const x=-.46+i*.41
   cyl(g,i?pine:cream,x,1.178,-.304,.136,.36,.18,10)
   cyl(g,brass,x,1.386,-.304,.12,.058)
  }
  box(g,cedar,.123,1.031,.29,.91,.075,.41)
  flag(g,1.88,2.83,-4.03,pine)
  f.archive(g,1.51,-3.4,0,true)
 })
 const supply=linenRoll(room,careX+.233,1.202,-.92)
 supply.rotation.z=pi/2
 return (open:boolean,age:number,removed:boolean)=>{
  const slide=ease(0,.51,age)
  roof.visible=slide<1
  roof.position.z=3.32-14*slide
  doors.forEach((door,i)=>{
   door.visible=slide<1
   door.position.x=-2.3+(i?1:-1)*(1.785+3.58*slide)
  })
  room.visible=open
  supply.visible=!removed
 }
}

// Walk with the door to the patient's left on entry. Patients leaving the
// stool keep to its west side, clear of the next arrival and the healer.
// At the steps the file stays to the left. Once inside, the next
// patient steps right so that the returning officer clears the lantern.
const queueX=-1.53,entryX=-1.03,firstStop=3.97,secondStop=5.25
const toSeat:Key[]=[[0,queueX,firstStop],[.57,-3.61,3.82],[.94,-4.62,3.36],[1.38,stoolX,stoolZ]]
const incoming:Key[]=[[0,entryX,4.78],...toSeat.slice(1)]
// Cross to the centre of the steps before meeting the next arrival at the gate.
const toStreet:Key[]=[[0,stoolX,stoolZ],[.33,-5.18,2.68],[1,-5.14,4.85],[1.8,-2.5,5.16],[2.16,-1.63,6.32],[2.53,-.33,7.48],[2.83,-.1,8.42],[5.78,.27,18.84]]
function clinicTravel(keys:Key[],age:number){
 let d=0
 for(let i=1;i<keys.length;i++){
  const [a,x,z]=keys[i-1],[b,u,v]=keys[i]
  if(age<=a)break
  d+=Math.hypot(u-x,v-z)*Math.min(1,(age-a)/Math.max(1e-4,b-a))
 }
 return d
}
function clinicWalk(a:Person,keys:Key[],age:number,t:number,facing:number,hurt=false,travelOffset=0){
 const [x,z]=path(keys,age,false),[nx,nz]=path(keys,age+.124,false)
 const moving=age>=0&&age<keys[keys.length-1][0]
 const yaw=moving?Math.atan2(nx-x,nz-z):facing
 // Keep the stride length fixed through bends and the last step of each trip.
 const walk=moving?(keys===toStreet?1:.76):0
 a.pose(x,z,yaw,t,walk,0,.057-.21*ease(6.28,7.13,z),hurt?'hurt':'idle',travelOffset+clinicTravel(keys,age))
 if(hurt){
  a.nodes.Torso.rotation.x+=.18
  a.reach('R',medicineHand.set(.105,.096,.231))
 }
}

function armDressing(a:Person){
 const dressing=group(a.nodes.Forearm_L,0,-.157,-.025)
 cyl(dressing,cream,0,0,0,.168,.131,.157,10)
 cyl(dressing,0xfffcf4,0,.004,0,.17,.056,.17,10).rotation.z=.19
 bake(dressing)
 return dressing
}
function clinicQueue(root:Group){
 const people=casualties.map((role,i)=>{
  const a=new Person(root,role,.98,i*.44)
  if(a.spear)a.spear.visible=false
  return {a,dressing:armDressing(a)}
 })
 return (open:boolean,hired:boolean,light:number,age:number,wrapping:number,t:number)=>{
  const served=hired?(age>=11.4?2:age>=5.4?1:0):0
  const first=light+served
  const elapsed=hired?served?age-(served===1?5.4:11.4):10:age
  // Let the second patient clear the seat during the elder's request.
  // The next pair approaches from the courtyard instead of popping into view.
  const fresh=!hired&&light===2
  const arrival=fresh?elapsed-2.16:elapsed
  people.forEach(({a,dressing},i)=>{
   a.root.visible=false
   a.head.name='clinic-guest-'+i
   dressing.visible=false
   if(!open&&i<2||open&&i===first+1&&first!==1){
    // Only the original pair waits outside before construction. The next
    // pair arrives after both have been treated.
    const startZ=fresh?4.78+6.6:secondStop
    // Line up at the same mark before and after the physician takes over.
    const advance=fresh?ease(1.24,3.96,elapsed):ease(.24,1.48,elapsed)
    const z=!open?(i?secondStop:firstStop):startZ+(firstStop-startZ)*advance
    const moving=open&&advance>0&&advance<1
    a.root.visible=true
    a.pose(queueX,z,open?pi+.27:-1.96,t,moving?.76:0,0,.057-.21*ease(6.28,7.13,z),'hurt',Math.abs(startZ-z))
    if(!moving)a.restless()
   }else if(open&&i===first){
    a.root.visible=true
    const approachStart=4.78+2.4*2.16
    if(arrival<0){
     const z=4.78-2.4*arrival
     const x=fresh?queueX+(entryX-queueX)*ease(1.19,1.81,elapsed):queueX
     a.pose(x,z,pi,t,.76,0,.057-.21*ease(6.28,7.13,z),'hurt',Math.hypot(x-queueX,approachStart-z))
    }else if(arrival<1.38){
     clinicWalk(a,fresh?incoming:toSeat,arrival,t,0,true,fresh?Math.hypot(entryX-queueX,2.4*2.16):0)
     if(arrival>1.07)a.root.rotation.y=-pi*(1-ease(1.07,1.38,arrival))
    }else{
     a.head.name='clinic-patient'
     a.pose(stoolX,stoolZ,0,t,0,0,.068,'hurt')
     a.sit()
     a.nodes.Torso.rotation.x+=.18+.055*Math.sin(t*3)
     a.head.rotation.set(.29-.16*wrapping,.31,.078)
     a.reach('L',medicineHand.set(.35,.872,.288),a.root)
     a.reach('R',medicineHand.set(.04,.89,.26),a.root)
     dressing.visible=wrapping>.18
     dressing.scale.y=.46+.69*wrapping
    }
   }else if(open&&i===first-1&&elapsed<5.77){
    a.root.visible=dressing.visible=true
    clinicWalk(a,toStreet,elapsed,t,0)
    a.bow(.68*Math.sin(pi*ease(0,.39,elapsed)))
   }
   a.ground(t)
  })
 }
}

function clinicDoctor(root:Group){
 const physician=new Person(root,'114',1.03,.23)
 physician.head.name='clinic-doctor'
 // Dye just this copy's green coat and sleeves in pale linen.
 for(const key of ['Torso','Arm_L','Arm_R','Forearm_L','Forearm_R','Coat_L','Coat_R']){
  const part=physician.nodes[key]
  if(!(part instanceof Mesh))continue
  part.geometry=part.geometry.clone()
  const c=part.geometry.getAttribute('color')
  for(let j=0;j<c.count;j++){
   const green=c.getY(j)
   if(green>c.getX(j)*1.16&&green>c.getZ(j)){
    const linen=Math.min(1,4.75*green)
    c.setXYZ(j,linen,linen*.985,linen*.9)
   }
  }
 }
 const mortar=prop(root,-1.41,-2.14,g=>{
  for(const x of [-.24,.24])plank(g,dark,x,.548,0,.087,.721,.49)
  box(g,cedar,0,.928,0,.722,.104,.557)
  cyl(g,cream,0,1.064,0,.209,.182,.13)
  cyl(g,pine,0,1.152,0,.172,.025)
 })
 const pestle=group(mortar)
 cyl(pestle,oak,0,.198,0,.041,.396,.074,9)
 // Cross behind the final receipt once the player can see the new arrival.
 const enter:Key[]=[[0,.71,1.96],[.63,.06,.56],[1.69,careX,0]]
 const back:Key[]=[[0,careX,careZ],[1.18,careX,0]]
 const treat:Key[]=[[0,careX,0],[1.08,careX,careZ]]
 const idle:Key[]=[[0,careX,careZ],[.94,-1.73,.81],[1.86,-1.41,-1.54]]
 return (hired:boolean,age:number,t:number)=>{
  mortar.visible=physician.root.visible=hired
  if(!hired)return 0
  const round=age>=5.4?age-5.4:age
  const arrive=age<5.4?1.69:1.18,carry=age<5.4?2.4:3.0
  let action:Care='idle',wrap=0
  if(age>=11.4){
   clinicWalk(physician,idle,age-11.4,t,pi)
   physician.ground(t)
   pestle.visible=age>=13.26
   if(pestle.visible){
    const grind=t*5.6,press=.5+.5*Math.sin(grind)
    physician.nodes.Torso.rotation.x=.16+.11*press
    physician.head.rotation.x=.38
    pestle.position.set(.07*Math.cos(grind),1.149+.064*(1-press)**4,.064*Math.sin(grind))
    pestle.rotation.z=.22-.076*Math.sin(grind)
    physician.reach('R',medicineHand.set(0,.214,0),pestle)
    physician.reach('L',medicineHand.set(-.2,1.128,.05),mortar)
   }
  }else{
   pestle.visible=false
   if(round<carry){
    clinicWalk(physician,age<5.4?enter:back,round,t,pi)
    if(round>=arrive)action='take'
   }else{
    clinicWalk(physician,treat,round-carry,t,-pi/2)
    action=round<carry+1.08?'carry':'wrap'
   }
   wrap=Math.max(0,(round-carry-1.08)/1.92)
   physician.ground(t)
  }
  dressWound(physician,action,action==='take'?(round-arrive)/(carry-arrive):wrap)
  return wrap
 }
}

function clinic(root:Group):Stage{
 const counter=dispensary(root),queue=clinicQueue(root),doctor=clinicDoctor(root)
 // The ward curtains and the side divider hang from the same hemp cord.
 function cord(x:number,z:number,w:number,yaw=0){
  const fence=prop(root,x,z,g=>{
   const hemp=0xcba26b,span=w/2-.32
   for(const side of [-1,1]){
    plank(g,cedar,side*w/2,.62,0,.117,1.24,.143)
    plank(g,oak,side*w/2,.125,0,.32,.25,.313)
    plank(g,oak,side*w/2,1.23,0,.17,.117,.17)
    for(const y of [1.07,1.134])cyl(g,hemp,side*w/2,y,0,.109,.057,.109,8)
    cyl(g,hemp,side*(.32+span*.5),1.08,.05,.044,Math.hypot(span,.1),.044,8).rotation.z=-pi/2+side*Math.atan2(.1,span)
   }
   plank(g,pine,0,.76,.08,.618,.724,.064)
   cyl(g,oak,0,1.035,.108,.053,.782,.053,8).rotation.z=pi/2
   for(const dx of [-.33,.33])cyl(g,straw,dx,1.035,.108,.069,.052,.069,8).rotation.z=pi/2
   plank(g,straw,0,.451,.113,.616,.027,.013)
   f.crest(g,0,.78,.124,.217,cream,pine)
  })
  fence.rotation.y=yaw
  return fence
 }
 const hunter=new Person(root,'153',.98,.24)
 const bandage=armDressing(hunter)
 hunter.head.name='clinic-hunter'
 if(hunter.spear)hunter.spear.visible=false
 const divider=cord(1.27,1.37,3.51,pi/2)
 const beds=[0,2,3].map(i=>{
  const x=cells[i]
  const accent=[pine,pine,indigo,red][i]
  prop(root,x,-3.1,g=>{
   // Wall cabinet, labels, jars, a cypress cot and lacquer wash basin.
   plank(g,dark,0,.94,-1.76,2.92,1.56,.73)
   for(let j=0;j<4;j++)for(let k=0;k<3;k++){
    const dx=(j-1.5)*.705,y=.46+.49*k
    plank(g,(j+k)%2?oak:cedar,dx,y,-1.366,.661,.454,.111)
    plank(g,straw,dx,y+.074,-1.304,.29,.124,.044)
    plank(g,iron,dx,y-.086,-1.284,.144,.049,.093)
   }
   for(let k=0;k<3;k++){
    const dx=(k-1)*.66
    cyl(g,k===1?teal:cream,dx,1.89,-1.75,.183,.34,.223,9)
    cyl(g,red,dx,2.11,-1.75,.134,.114,.134,9)
   }
   for(const k of [-1,1])for(const j of [-1,1])plank(g,cedar,.77*k,.425,1.08*j,.118,.54,.118)
   box(g,oak,0,.56,0,1.74,.21,2.41)
   box(g,cream,0,.72,0,1.68,.19,2.36,.086)
   box(g,0xffdfa8,0,.867,-.69,1.05,.132,.48,.056)
   cyl(g,cedar,1.23,.39,.71,.338,.422,.27,11)
   cyl(g,0x93ccc8,1.23,.601,.71,.305,.018,.305,11)
   cyl(g,brass,1.23,.462,.71,.32,.076,.32,11)
   // Bedside tally is visible even when the lower seal has been removed.
   plank(g,accent,-.977,.81,-.83,.265,1.28,.079)
   for(let k=0;k<Math.max(1,i);k++)plank(g,cream,-.977,1.34-k*.14,-.779,.17,.071,.021)
  })
  const duvet=prop(root,x,-2.605,g=>{
   box(g,accent,0,.145,0,1.57,.27,1.26,.115)
   box(g,cream,0,.26,-.541,1.57,.135,.21)
   for(const s of [-1,1])plank(g,brass,s*.637,.288,0,.049,.033,1.09)
  })
  // Legacy inpatient beds can still be open on a restored save.
  const patient=new Person(root,i===0?'watch-10':i===3?'watch-7':'watch-6',.94,.36*i)
  if(patient.spear)patient.spear.visible=false
  patient.head.name='clinic-bed-'+i
  return {i,duvet,patient,barrier:cord(x,-1.38,i?3.35:2.62),occupied:false,recoveredAt:-Infinity}
 })
 return (p,t,s)=>{
  const open=enabled(p,102),wave2=enabled(p,105),light=units(p,65,2),hired=enabled(p,66)
  const elapsed=s.land?.clinicAt===undefined||wave2?100:Math.max(0,s.clock-s.land.clinicAt)
  const wrap=doctor(hired,elapsed,t)
  counter(open,!open?0:light?1:elapsed,!!s.land?.bandage)
  queue(open,hired,light,elapsed,hired?wrap:s.land?.bandage?s.workTime/1.8:0,t)
  const rescued=wave2&&s.scene==='room'&&s.land?.hall==='clinic'&&(!enabled(p,356)||s.campaign.cleared<2)
  hunter.root.visible=rescued
  if(rescued){
   const time=s.clock-(s.land?.clinicAt??-2),cured=enabled(p,356)
   const wrapping=cured?1:s.land?.bandage?Math.min(s.workTime/1.8,1):0
   bandage.visible=wrapping>.18
   bandage.scale.y=.46+.69*wrapping
   if(time<1.38){
    clinicWalk(hunter,toSeat,time,t,0,true)
    if(time>1.07)hunter.root.rotation.y=.17-(pi+.17)*(1-ease(1.07,1.38,time))
   }else{
    hunter.pose(stoolX,stoolZ,.17,t,0,0,.068,cured?'idle':'hurt')
    hunter.sit()
    hunter.nodes.Torso.rotation.x+=cured?.035:.22+.055*Math.sin(t*3)
    hunter.head.rotation.set(cured?-.04:.21,.6,.04)
    hunter.reach('L',medicineHand.set(.35,.872,.288),hunter.root)
   }
   hunter.ground(t)
  }
  divider.visible=true
  beds.forEach(bed=>{
   const {i,patient,duvet,barrier}=bed
   const ready=i!==0&&p.opened.includes(i+65)
   const hurt=ready&&!enabled(p,i+65)
   // A recovering patient sits up and acknowledges the player before leaving.
   if(bed.occupied&&!hurt)bed.recoveredAt=t
   bed.occupied=hurt
   const age=t-bed.recoveredAt
   const present=hurt||(ready&&age>=0&&age<1.3)
   barrier.visible=!ready
   patient.root.visible=present
   duvet.position.y=present?.992:.802
   const rise=hurt?0:ease(.08,.71,age)
   const fold=present?.164+.104*rise:0
   duvet.scale.z=1-fold
   duvet.position.z=-2.605+.63*fold
   if(!present)return
   const nursing=s.workTime>0&&Math.abs((s.wingPos?.[0]??0)-cells[i])<1.5
   rest(patient,cells[i],-3.1,.815,t,rise,nursing)
   if(rise>=1)patient.head.rotation.x+=.32*Math.sin(pi*ease(.71,1.24,age))
   duvet.position.y+=.013*Math.sin((t+patient.phase)*2.44)
  })
 }
}

// Revealed plots belong to the existing prison even after the objective changes.
export function prisonPlots(parent:Group){
 const wings=new Map<string,{root:Group,stage:Stage}>()
 // The cross passage and the dispensary continue beyond the entrance.
 const apron=prop(parent,17.8,-5.34,g=>{
  f.boards(g,0,0,16,10.65,.009,true)
  for(const x of [-6,-3,0,3,6]){
   f.screen(g,x,-3.05,2.91,1.74)
   f.post(g,x+1.5,-3.05,2.06)
   f.tatami(g,x,-1.5,2.92,2.93,.12)
   plank(g,oak,x,.51,-2.35,1.72,.12,.83)
   for(const j of [-.63,.63])plank(g,cedar,x+j,.26,-2.35,.12,.52,.59)
   plank(g,cream,x,.615,-2.41,.49,.08,.25)
   if(x!==0)f.pail(g,x+.96,-1.1,.76,.12)
  }
  f.wall(g,0,.09,16,2.48)
  f.boards(g,6.2,-14.72,4.82,19.42,.02,true)
  f.boards(g,0,-27.1,16,6.5,.02,true)
  for(const z of [-11,-15,-19,-23])f.tatami(g,6.7,z,3.51,3.87,.13)
 })
 // The first payment is made directly south of room seven. The wood
 // passage is already underfoot when the north partition withdraws.
 let shutter:Group|undefined,unseal=-Infinity
 function buildShutter(){
  return prop(parent,15.95,-12.34,g=>{
   f.boards(g,0,.885,11.46,1.8,.017,true)
   plank(g,0x344135,0,-.37,-9.5,11.5,.55,19)
   f.wall(g,0,0,11.46,2.31,0,false)
   for(const x of [-1.45,1.45]){
    f.post(g,x,0,2.54,cedar,.21)
    lamp(g,x,1.82,.16,.77)
   }
   for(const sign of [-1,1])plank(g,oak,0,1.12,.22,3.39,.16,.11).rotation.z=.48*sign
   plank(g,red,0,1.12,.31,.49,.79,.11)
   for(const y of [.88,1.36])plank(g,brass,0,y,.376,.29,.055,.045)
  })
 }
 const screen=prop(parent,21.55,-20.11,g=>{
  for(let i=0;i<4;i++){
   const z=i*4-6
   plank(g,dark,2,.13,z,4.34,.22,4)
   f.screen(g,0,z,4,1.75,pi/2)
   f.post(g,0,z+2,2.18)
  }
 })
 // The first strip of floor extends into the new doorways. Roll its
 // rug away and dress the edge of the north yard when the view widens.
 let runner:Group|undefined,yard:Group|undefined
 let reveal=-Infinity
 return (s:State,t:number)=>{
  const pending=atFirstShutter(s),open=!!s.land?.done.includes(44)
  apron.visible=pending||open
  if(pending){
   shutter??=buildShutter()
   unseal=Infinity
  }else if(open&&unseal===Infinity)unseal=t
  if(shutter){
   const lift=pending?0:ease(0,.46,t-unseal)
   shutter.visible=pending||open&&lift<1
   shutter.position.y=-2.98*lift
  }
  const across=!!s.land?.done.includes(93)||s.scene==='room'&&s.land?.hall==='west'
  if(across&&!yard){
   yard=group(parent,17.8,0,-32.3)
   const builder=new Carpenter(737)
   builder.box(0x4c5642,0,-.41,0,24,.6,22)
   builder.box(0x4c5642,10.9,-.41,16,6,.6,16)
   for(const x of [-7.1,-4.85,-2.94,.33,2.12,5.5,7.2]){
    builder.tree(x,-4.89-builder.rnd(),.73+builder.rnd()*.3,4,-.09)
    f.brush(builder,x-.3,-.08,-3.92,.87)
   }
   for(const z of [1.25,6.81,12.24,19.42]){
    builder.tree(10.21,z,.87,4,-.09)
    f.brush(builder,9.21,-.08,z+1.5,.99)
   }
   builder.flush(yard,'监舍北庭')
  }
  if(yard)yard.visible=across
  if(!s.land?.done.includes(93))reveal=Infinity
  else if(reveal===Infinity)reveal=t
  const slide=ease(0,.54,t-reveal)
  screen.visible=apron.visible&&slide<1
  screen.position.x=21.55+4.37*slide
  screen.scale.x=1-slide
  for(const west of [false,true]){
   const key=west?'west':'east',l=s.land
   let wing=wings.get(key)
   if(!l?.done.includes(west?93:44)){if(wing)wing.root.visible=false;continue}
   if(!wing){
    // Keep one continuous aisle under both rows. Mirroring across it
    // preserves the ordering of the doors and puts the clerks at the far end.
    const root=group(parent,west?19.52:15.95,0,-20.11,Math.PI/2)
    if(west)root.scale.z=-1
    else runner=prop(root,0,0,g=>f.rug(g,0,4.21,3.84,4,.002,cloth.east,brass,true))
    prop(root,0,0,g=>{
     if(!west)f.boards(g,0,0,18.5,12,.017,true)
     if(!west)f.boards(g,-9.74,0,1.03,12,.017,true)
     house(g,key)
     if(!west)for(const x of cells)plank(g,cedar,x,.045,5.79,3.95,.13,.27)
    })
    wing={root,stage:detention(root,west)}
    wings.set(key,wing)
   }
   if(runner)runner.visible=!across
   wing.root.visible=true;wing.stage(l,t,s)
  }
 }
}

// The three work areas share the prison floor and camera. Lazy construction
// keeps the opening chapter light. A restored earlier save hides any
// rooms that have not been reached in that save.
export function landHall(root:Group){
 type Area='office'|'dojo'|'clinic'
 const rooms:Partial<Record<Area,Group>>={}
 const mount=(hall:Area)=>{
  const [x,z]=stationOrigin(hall)
  const g=group(root,x,0,z)
  g.name='station-'+hall
  rooms[hall]=g
  return g
 }
 let desk:Stage|undefined,ward:Stage|undefined,training:ReturnType<typeof dojoStage>|undefined
 return (s:State,t:number)=>{
  const l=s.land
  const active=s.scene==='room'?l?.hall:''
  const west=!!l?.done.includes(59)||active==='office'||active==='dojo'
  const east=!!l?.done.includes(102)||active==='clinic'||active==='office'&&stationFrame(s)==='report'
  if(rooms.office)rooms.office.visible=west
  if(rooms.dojo)rooms.dojo.visible=west
  if(rooms.clinic)rooms.clinic.visible=east
  if(!l)return
  if(west){
   if(!desk){
    const g=mount('office')
    prop(g,0,0,b=>f.tatami(b,tableX,rows[1],3.25,3.08,.166))
    desk=office(g)
   }
   desk(l,t,s)
   training??=dojoStage(mount('dojo'))
   training(s,t)
  }
  if(east){
   if(!ward){
    const g=mount('clinic')
    prop(g,0,0,b=>{
     f.boards(b,0,0,18.78,12.46,0,true)
     house(b,'clinic')
     // The public passage meets the east block just below the sliding doors.
     f.boards(b,-11.97,4.39,5.16,2.52,.021,true)
     for(const side of [-1,1])f.wall(b,side*5.82,6.19,7.01,1.2)
     f.stoneFloor(b,0,12.75,4.64,13.28,-.17)
     plank(b,0x5a6142,0,-.51,0,32,.37,38)
     plank(b,0x51583f,-7.5,-.135,-.5,10,.16,24)
     for(const side of [-1,1])f.bamboo(b,side*3.6,7.38,.78)
    })
    ward=clinic(g)
   }
   ward(l,t,s)
  }
 }
}
