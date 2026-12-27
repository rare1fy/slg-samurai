import {Mesh,Vector3,type Group} from 'three'
import type {State} from '../game'
import type {Hall,LandState} from '../land'
import {bake,box,group,cyl,pi} from './kit'
import {counter as desk,lamp,banner as flag,partition,garden} from './indoor-craft'
import {interiorKit as f} from './edo-scenes/interior'
import {path,type Key} from './edo-scenes/procession'
import {current} from '../landRoute'
import {medicine,patient as treatmentPad} from '../station'
import {Person,type Role} from './people'
import {ease,rest} from './hall-motion'
import {dojoStage} from './dojo'

type Progress=Pick<LandState,'done'|'counts'|'opened'|'annexCells'>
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

// All service fronts face +Z. Keep the task pads clear. In the clinic
// the player enters through the sliding partition and walks around a stool.
function courtyard(g:Group){
 f.boards(g,0,0,19.35,12.48,0,true)
 for(const x of [-9.35,9.35]){
  plank(g,cedar,x,.035,0,.45,.075,12.5)
  plank(g,brass,x-Math.sign(x)*.18,.076,0,.035,.015,12.48)
 }
 for(const z of [1.5,5.88])plank(g,cedar,0,.005,z,18.25,.012,.095)
 for(let j=0;j<3;j++)plank(g,oak,0,-.09*j-.098,6.35+j*.29,4.3+j*.35,.18,.32)
 const north=-7.2,south=6.95,edge=11,gate=2.625
 function parapet(x:number,z:number,w:number,yaw=0){
  const wall=group(g,x,0,z,yaw)
  plank(wall,f.linen,0,.26,0,w,1,.41)
  for(const y of [.04,.59])plank(wall,dark,0,y,0,w,.14,.49)
  plank(wall,ink,0,.86,0,w+.24,.24,.91)
  plank(wall,0x5a536b,0,1.05,0,w+.14,.15,.48)
  for(let i=-w/2;i<w/2;i+=.42)plank(wall,0x514c60,i,.97,0,.08,.1,.94)
 }
 parapet(0,north,edge*2)
 for(const sign of [-1,1]){
  parapet(sign*edge,(north+south)/2,south-north,pi/2)
  parapet(sign*(edge+gate)/2,south,edge-gate)
  for(const z of [north,south])plank(g,ink,sign*edge,1.065,z,.99,.172,.99)
  const lantern=group(g,sign*2.62,0,7.26)
  for(const [y,w,h,c] of [[.04,.92,.45,iron],[.67,.38,1,0x7e736c],[1.25,.8,.19,iron],[1.61,.56,.55,0xffc66b],[1.98,.96,.18,ink]])
   plank(lantern,c,0,y,0,w,h,w)
  for(const i of [-1,1])for(const j of [-1,1])plank(lantern,dark,i*.27,1.6,j*.27,.06,.62,.06)
  cyl(lantern,iron,0,2.22,0,.11,.36,.76,4).rotation.y=pi/4
 }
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
  if(h!=='west'&&(h!=='east'||sign!==-1))
   for(const y of [.2,.73])plank(g,cedar,x,y,(5.9-1.29)/2,.17,.14,5.9+1.29)
  for(const z of (h==='west'?[-5.65,-1.29]:[-5.65,-1.29,5.9])){
   plank(g,cedar,x,1.23,z,.37,2.5,.39)
   for(const y of [.24,2.38])plank(g,ink,x,y,z,.49,.32,.49)
   if(z>0)lamp(g,x,2.73,z,.77)
  }
 }
 // The runner is flush with the floor under the two unobstructed rows of pads.
 if(h!=='west')f.rug(g,0,4.21,3.84,4,.002,tint,brass,true)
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
export function scribe(root:Group,a:Person,x:number,z:number,floor:number){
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
   for(let j=0;j<4;j++)plank(g,j%2?oak:cedar,.47*j-.74,.19+j*.07,.13,1.73,.11,.24).rotation.y=.41*j
   plank(g,straw,-.56,.49,-.71,.95,.68,.73)
  })
  return {gate,bed,clutter,barrier:seal(root,x,2.47,i+1),slide:-1}
 })
 const records=prop(root,6,-3.03,g=>{
  ledger(g,1.21,-1.59,west?0:1)
  for(const x of [-1.08,0,1.08])box(g,red,x,.254,-.51,.88,.19,.77)
 })
 const bar=seal(root,6,2.86,1)
 const guard=new Person(root,west?'152':'147',.97,.6)
 const officer=new Person(root,west?'158':'150',.94,.16)
 const record=scribe(root,officer,6,-2.46,.349)
 let previous=0
 return (p,t)=>{
  const open=enabled(p,start),n=units(p,start+1,3)
  const step=Math.max(.01,Math.min(.15,t-previous))*3.2
  previous=t
  rooms.forEach((room,i)=>{
   const unlocked=open&&(west&&p.annexCells?p.annexCells.includes(i):i<n)
   const target=unlocked?1:0
   room.slide=room.slide<0?target:room.slide+Math.sign(target-room.slide)*Math.min(Math.abs(target-room.slide),step)
   room.gate.position.x=cells[i]-room.slide*.92
   room.barrier.visible=room.clutter.visible=!unlocked;room.bed.visible=unlocked
  })
  records.visible=enabled(p,start+2);bar.visible=!records.visible
  guard.root.visible=enabled(p,start+3)
  officer.root.visible=enabled(p,start+4)
  if(guard.root.visible)guard.pose(-3.26,-1.04,-.22+.08*Math.sin(t),t)
  record(t)
 }
}

function office(root:Group):Stage{
 // Time a transition only when it happens in this room. A restored save
 // already has its furniture, staff and visitors in their final positions.
 function arrival(){
  let at=-Infinity
  return (ready:boolean,t:number)=>{
   if(!ready)at=Infinity
   else if(at===Infinity)at=t
   return t-at
  }
 }
 const build=arrival(),gather=arrival()
 const desks=group(root),z=-1.86
 const stations=[-2.4,2.4].map((x,i)=>{
  const clerk=new Person(root,i?'124':'123',.94,.11+i*1.18)
  clerk.head.name='office-clerk-'+(i+1)
  const write=scribe(desks,clerk,x,z,.395)
  prop(desks,x,z,g=>{
   ledger(g,Math.sign(x)*2.76,-2.52,i)
   box(g,teal,0,.29,-1.06,.94,.21,.98)
   // Seal and cinnabar in reach of the scribe.
   box(g,red,.84,1.198,.397,.25,.1,.22)
   cyl(g,brass,.84,1.32,.397,.063,.158)
  })
  const seat=prop(desks,x,0,g=>{
   for(const side of [-1,1])plank(g,cedar,side*.27,.18,0,.12,.36,.51)
   box(g,oak,0,.337,0,.79,.12,.58)
   box(g,indigo,0,.437,0,.77,.092,.57)
  })
  return {x,clerk,seat,write,hire:arrival(),age:-Infinity}
 })
 const injured=[new Person(root,'132',.96),new Person(root,'147',.99)]
 const petitioner=new Person(root,'144',.93,.84)
 const elder=new Person(root,'elder',.96,.43)
 petitioner.head.name='office-shop'
 elder.head.name='office-elder'
 const waiting=['130','108','136','135','149'].map((role,i)=>{
  const citizen=new Person(root,role as Role,.91,i*.71)
  citizen.head.name='office-visitor-'+(i+1)
  return citizen
 })
 const file=prop(desks,stations[0].x,z+.36,g=>{
  for(let j=0;j<3;j++)box(g,j===2?red:straw,0,1.198+j*.105,0,.79,.104,.41)
  plank(g,cream,0,1.474,0,.081,.034,.43)
  plank(g,cream,0,1.309,.205,.081,.321,.033)
 })
 const ground=(z:number)=>.052-.208*ease(6.2,7.17,z)+.14*ease(1.27,1.58,-z)
 let entered=Infinity
 return (p,t,s)=>{
  const opened=enabled(p,59),filed=enabled(p,60)
  const hearing=s.dialogue==='petition',interview=hearing&&s.line<3
  const report=current(s)?.transfer==='report'||!!s.land?.commendationUse||(current(s)?.kind==='letter'&&current(s)?.hall==='office')
  const queue=!report&&filed&&(hearing?!interview:s.seen.includes('petition')||enabled(p,61))
  const crowd=gather(queue,t),built=build(opened,t)
  desks.visible=opened
  desks.scale.y=.72+.28*ease(0,.31,built)+.046*Math.sin(pi*ease(.17,.46,built))
  file.visible=filed
  // Wait at the gate until the lord reaches the left desk, then use the
  // aisle between the two counters to take the seat opposite him.
  if(!opened)entered=Infinity
  else if(!filed&&s.workTime>0&&entered===Infinity)entered=t-s.workTime
  petitioner.root.visible=!queue&&!report
  if(petitioner.root.visible){
   const age=filed?5:Math.max(0,t-entered)
   const turn=ease(3,3.92,age)
   const x=stations[0].x*turn,depth=6.94-Math.min(3.06,age)*3.27
   const yaw=pi+pi/2*(ease(2.91,3.19,age)+ease(3.76,4.09,age))
   petitioner.pose(x,depth,yaw,t,age>0&&age<3.92?1:0,0,ground(depth),'idle',6.94-depth-x)
   if(age>=4.09){
    petitioner.sit()
    if(interview&&s.line!==1)petitioner.reply(s.lineTime)
    else petitioner.bow(.26+.13*Math.sin(t*2.2))
   }
  }
  elder.root.visible=hearing&&!interview||report
  injured.forEach((p,i)=>{
   p.root.visible=report
   if(!report)return
   p.pose(1.22+.43*i,2.51+i*1.49,-1.32-.66*i,t,0,0,.06,'hurt')
   p.nodes.Torso.rotation.x+=.31+.046*Math.sin(t*2.72+i)
   p.nodes.Head.rotation.x+=.31
   p.reach('L',new Vector3(-.21,-.13,.22))
  })
  if(report){
   elder.pose(-1.59,3.15,1.51,t,0,0,.056)
   if(s.workTime>0&&s.workTime<2.55)elder.reply(s.workTime)
   else if(s.workTime>=5.01)elder.reply(s.workTime-5.01)
  }else if(elder.root.visible){
   elder.pose(4.66,-2.64,-.91,t,0,0,.19)
   elder.reply(s.lineTime)
  }
  stations.forEach((station,i)=>{
   const {x,clerk,seat,write,hire}=station
   const age=station.age=hire(enabled(p,61+i),t)
   const side=Math.sign(x),settle=ease(.88,1.16,age)
   seat.position.z=i===0&&interview?0:-.91
   clerk.root.visible=age>=1.16
   write(t)
   if(age>=0&&age<1.16){
    clerk.root.visible=true
    const remaining=3.69*Math.max(0,1-age/1.05)
    clerk.pose(x+side*remaining,z-.908,-side*pi/2*(1-settle),t,remaining>0?1:0,0,.19+.205*settle,'idle',3.69-remaining)
   }
  })
  // Each hire draws one visitor out of the queue. The others advance
  // one place on the steps, clear of the walkable strip and hiring pads.
  const called=stations.reduce((n,station)=>n+ease(.14,.67,station.age),0)
  waiting.forEach((citizen,i)=>{
   citizen.root.visible=queue
   if(!queue)return
   const station=stations[i],age=station?.age??-Infinity
   const step=ease(0,1.23,crowd),approach=ease(0,2.06,age)
   const depth=age>=0?6.46-7.37*approach:6.46+1.49*(i-called)+3.58*(1-step)
   const x=station?station.x*ease(.47,1.94,age):.15*Math.sin(i*3.92)
   const walking=age>=0?approach<1:step<1||!Number.isInteger(called)
   citizen.pose(x,depth,pi-Math.sign(x)*.39*Math.sin(pi*approach),t,walking?1:0,0,ground(depth),'idle',10.04+1.49*i-depth)
   if(approach===1){citizen.sit();citizen.reply(t+citizen.phase)}
   else if(!walking)citizen.restless()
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
export function clinicCare(hero:Person,s:State,t:number){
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
 }
}

function dispensary(root:Group){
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
const toSeat:Key[]=[[0,-1.95,4.4],[.57,-3.61,3.82],[.94,-4.62,3.36],[1.38,stoolX,stoolZ]]
const toStreet:Key[]=[[0,stoolX,stoolZ],[.33,-5.18,2.68],[1,-5.14,4.85],[2.16,-1.63,6.32],[2.83,-.79,8.42],[5.78,.27,18.84]]
function clinicWalk(a:Person,keys:Key[],age:number,t:number,facing:number,hurt=false){
 const [x,z]=path(keys,age,false),[nx,nz]=path(keys,age+.124,false)
 const moving=Math.hypot(nx-x,nz-z)>.001
 const yaw=moving?Math.atan2(nx-x,nz-z):facing
 a.pose(x,z,yaw,t,moving?1:0,0,.057-.21*ease(6.28,7.13,z),hurt?'hurt':'idle')
 if(hurt){
  a.nodes.Torso.rotation.x+=.18
  a.reach('R',medicineHand.set(.105,.096,.231))
 }
}

function clinicQueue(root:Group){
 const people=(['132','147','140','157'] as const).map((role,i)=>{
  const a=new Person(root,role,.98,i*.44)
  if(a.spear)a.spear.visible=false
  const dressing=group(a.nodes.Forearm_L,0,-.157,-.025)
  cyl(dressing,cream,0,0,0,.168,.131,.157,10)
  cyl(dressing,0xfffcf4,0,.004,0,.17,.056,.17,10).rotation.z=.19
  bake(dressing)
  return {a,dressing}
 })
 return (open:boolean,hired:boolean,light:number,age:number,wrapping:number,t:number)=>{
  const served=hired?(age>=11.4?2:age>=5.4?1:0):0
  const first=light+served
  const elapsed=hired?served?age-(served===1?5.4:11.4):10:age
  people.forEach(({a,dressing},i)=>{
   a.root.visible=false
   a.head.name='clinic-guest-'+i
   dressing.visible=false
   if(!open&&i<2||open&&i===first+1&&first!==1){
    // Only the original pair waits outside before construction. The next
    // pair arrives after both have been treated.
    const z=!open?4.4+i*1.22:4.4+(first===0?1.22:3.11)*(1-ease(.24,1.48,elapsed))
    const moving=open&&elapsed>.24&&elapsed<1.48
    a.root.visible=true
    a.pose(-1.95,z,pi+.27,t,moving?.5:0,0,.057-.21*ease(6.28,7.13,z),'hurt')
    if(!moving)a.restless()
   }else if(open&&i===first){
    a.root.visible=true
    if(elapsed<1.38){
     clinicWalk(a,toSeat,elapsed,t,0,true)
     if(elapsed>1.07)a.root.rotation.y=-pi*(1-ease(1.07,1.38,elapsed))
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
 const enter:Key[]=[[0,-.32,1.83],[.98,-2.23,.74],[1.69,careX,0]]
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
  }
  dressWound(physician,action,action==='take'?(round-arrive)/(carry-arrive):wrap)
  return wrap
 }
}

function clinic(root:Group):Stage{
 const counter=dispensary(root),queue=clinicQueue(root),doctor=clinicDoctor(root)
 // Woven ochre and charcoal ties mark the unopened wards. The side cord
 // follows the same partition that constrains movement before the rescue.
 function cord(x:number,z:number,w:number,yaw=0){
  const fence=prop(root,x,z,g=>{
   for(const side of [-1,1]){
    plank(g,cedar,side*w/2,.62,0,.117,1.24,.143)
    plank(g,ink,side*w/2,.125,0,.32,.25,.313)
    plank(g,brass,side*w/2,1.23,0,.17,.117,.17)
   }
   plank(g,0xe2ac46,0,.872,0,w,.215,.07)
   for(let dx=-w/2+.17;dx<w/2;dx+=.339)plank(g,dark,dx,.872,0,.126,.247,.076).rotation.z=-.55
   plank(g,pine,0,.76,.08,.618,.724,.064)
   f.crest(g,0,.78,.124,.217,cream,pine)
  })
  fence.rotation.y=yaw
  return fence
 }
 const hunter=new Person(root,'153',.98,.24)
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
  const patient=new Person(root,i===0?'147':i===3?'153':'154',.94,.36*i)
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
  const rescued=wave2&&(!enabled(p,356)||s.campaign.cleared<2&&s.scene==='room')
  hunter.root.visible=rescued
  if(rescued){
   const time=s.clock-(s.land?.clinicAt??-2),cured=enabled(p,356)
   if(time<1.38)clinicWalk(hunter,toSeat,time,t,0,true)
   else{
    hunter.pose(stoolX,stoolZ,.17,t,0,0,.068,cured?'idle':'hurt')
    hunter.sit()
    hunter.nodes.Torso.rotation.x+=cured?.035:.22+.055*Math.sin(t*3)
    hunter.head.rotation.set(cured?-.04:.21,.6,.04)
    hunter.reach('L',medicineHand.set(.35,.872,.288),hunter.root)
   }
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

function dojo(root:Group):Stage{
 const stage=dojoStage(root)
 const lobby=reception(group(root,11,0,-6.87))
 return (p,t,s)=>{stage(s,t);lobby.update(p,t)}
}

// The hearing-room clerks also work in the court upstairs. Give the
// public counters their own staff, with a return aisle by the west wall.
function reception(parent:Group){
  const root=group(parent,0,.029)
  root.name='lobby-reception'
  const chairs=[[-7.83,13.77],[-7.5,17.38]].map(([x,z],i)=>{
   const booth=group(root,x,0,z,-pi/2)
   const clerk=new Person(booth,i?'125':'106',.94,.19+i*1.23)
   clerk.head.name='lobby-clerk-'+i
   const lowDesk=group(booth)
   lowDesk.scale.y=.749
   const write=scribe(lowDesk,clerk,0,0,i?-.214:-.24)
   const stool=(at:number,dye:number)=>prop(booth,0,at,g=>{
    for(const side of [-1,1])plank(g,cedar,side*.25,.14,0,.095,.28,.47)
    box(g,oak,0,.294,0,.69,.108,.52)
    box(g,dye,0,.384,0,.66,.082,.51)
   })
   stool(-.997,teal)
   const seat=stool(1.11,indigo)
   prop(booth,0,0,g=>{
    f.rug(g,0,0,2.89,2.91,.005,i?pine:cloth.office,straw,true)
    box(g,red,.83,.904,.39,.23,.09,.22)
    cyl(g,brass,.83,1.011,.39,.065,.133)
    for(let j=0;j<2;j++)box(g,cream,.024,.893+.031*j,.31,.73,.029,.421).rotation.y=.084*j
    plank(g,red,-.2,.943,.34,.104,.01,.103)
   })
   const guests=(i?['136','114'] as const:['130','108'] as const).map((role,j)=>{
    const a=new Person(booth,role,.93,.57*i+j*1.29)
    a.head.name='lobby-visitor-'+i+'-'+j
    return a
   })
   return {clerk,write,seat,guests}
  })
  // Visitors step off to the north of the stool before the next person
  // approaches from the south. Both loops stay behind the release window.
  const turns:Key[]=[
   [0,0,1.07],[9.82,0,1.07],[10.27,-.8,1.105],[10.7,-.2,1.64],
   [11.07,.33,2.15],[11.81,1.61,2.07],[12.32,1.68,1.16],
   [22.56,1.68,1.16],[23.06,.81,1.15],[23.53,0,1.07],[24,0,1.07]
  ]
  return {root,update(p:Progress,t:number){
   chairs.forEach(({clerk,write,seat,guests},i)=>{
    clerk.root.visible=enabled(p,61+i)
    write(t)
    if(clerk.root.visible){
     // Keep the writing hand on the brush while folding the legs under the desk.
     for(const side of ['L','R']){
      const sign=side==='L'?1:-1
      clerk.nodes['Leg_'+side].rotation.set(-1.34,-sign*.12,sign*.19)
      clerk.nodes['Shin_'+side].rotation.set(1.31,0,0)
      clerk.nodes['Foot_'+side].rotation.set(.03,0,0)
     }
    }
    let seated=0
    guests.forEach((a,j)=>{
     a.root.visible=clerk.root.visible
     if(!a.root.visible)return
     const age=(t+6*i+12*j)%24
     const [u,v]=path(turns,age,false)
     const walking=age>9.82&&age<12.32||age>22.56&&age<23.53
     const sit=1-ease(9.38,9.82,age)+ease(23.53,24,age)
     let yaw=age>=12&&age<23?-2.2:-pi
     if(walking){
      const [pu,pv]=path(turns,age-.11,false),[nu,nv]=path(turns,age+.11,false)
      yaw=Math.atan2(nu-pu,nv-pv)
     }
     a.pose(u,v,yaw,t,walking?.63:0)
     if(sit>0){
      seated=sit
      a.sit()
      if(sit<1){
       a.rig.position.y*=sit
       for(const side of ['L','R']){
        a.nodes['Leg_'+side].rotation.x*=sit
        a.nodes['Shin_'+side].rotation.x*=sit
       }
      }
      if(age<7.73)a.reply(age)
      else a.bow(.7*Math.sin(pi*ease(8.44,9.46,age)))
     }else if(!walking)a.restless()
    })
    seat.position.z=1.11+.37*(1-seated)
   })
  }}
 }

// Revealed plots belong to the existing prison even after the objective changes.
export function prisonPlots(parent:Group){
 const wings=new Map<string,{root:Group,stage:Stage}>()
 // The cross passage and the dispensary continue beyond the entrance.
 const apron=prop(parent,17.8,-5.34,g=>{
  f.boards(g,0,0,16,10.65,.009,true)
  for(const x of [-6,-3,0,3,6]){
   f.screen(g,x,-3.98,2.91,1.74)
   f.post(g,x+1.5,-3.98,2.06)
   f.tatami(g,x,-1.95,2.92,3.7,.12)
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
 const screen=prop(parent,21.55,-20.11,g=>{
  for(let i=0;i<4;i++){
   const z=i*4-6
   plank(g,dark,2,.13,z,4.34,.22,4)
   f.screen(g,0,z,4,1.75,pi/2)
   f.post(g,0,z+2,2.18)
  }
 })
 let front:ReturnType<typeof reception>|undefined
 return (s:State,t:number)=>{
  apron.visible=!!s.land?.done.includes(44)
  screen.visible=apron.visible&&!s.land?.done.includes(93)
  if(s.land?.done.includes(59)&&s.scene==='prison'){
   front??=reception(parent)
   front.root.visible=true
   front.update(s.land,t)
  }else if(front)front.root.visible=false
  for(const west of [false,true]){
   const key=west?'west':'east',l=s.land
   let wing=wings.get(key)
   if(!l?.done.includes(west?93:44)){if(wing)wing.root.visible=false;continue}
   if(!wing){
    // Keep one continuous aisle under both rows. Mirroring across it
    // preserves the ordering of the doors and puts the clerks at the far end.
    const root=group(parent,west?19.52:15.95,0,-20.11,Math.PI/2)
    if(west)root.scale.z=-1
    prop(root,0,0,g=>{
     if(!west)f.boards(g,0,0,18.5,12,.017,true)
     if(!west)f.boards(g,-9.74,0,1.03,12,.017,true)
     house(g,key)
     if(!west)for(const x of cells)plank(g,cedar,x,.045,5.79,3.95,.13,.27)
    })
    wing={root,stage:detention(root,west)}
    wings.set(key,wing)
   }
   wing.root.visible=true;wing.stage(l,t,s)
  }
 }
}

/** A single shared forecourt, with each interior assembled on its first visit. */
export function landHall(root:Group):(s:State,t:number)=>void{
 const common=group(root)
 garden(common,true)
 prop(common,0,0,courtyard)
 const rooms:Partial<Record<Hall,{scene:Group,stage:Stage}>>={}
 let current:Group|undefined
 function make(h:Exclude<Hall,'blackwall'>){
  const scene=group(root)
  if(h!=='dojo')prop(scene,0,0,g=>house(g,h))
  const stage=h==='office'?office(scene):h==='clinic'?clinic(scene):h==='dojo'?dojo(scene):detention(scene,h==='west')
  return {scene,stage}
 }
 return (s,t)=>{
  const p=s.land??{done:[],counts:{},opened:[]}
  const h=s.land?.hall??'office'
  if(h==='blackwall')return
  common.visible=h!=='dojo'
  const {scene,stage}=rooms[h]??=make(h)
  if(current&&current!==scene)current.visible=false
  current=scene
  scene.visible=true
  stage(p,t,s)
 }
}
