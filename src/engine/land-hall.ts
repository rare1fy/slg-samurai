import {Vector3,type Group} from 'three'
import type {State} from '../game'
import type {Hall,LandState} from '../land'
import {bake,box,group,cyl,pi} from './kit'
import {counter as desk,lamp,banner as flag,partition,garden} from './indoor-craft'
import {interiorKit as f} from './edo-scenes/interior'
import {Person,type Role} from './people'
import {ease,practice,rest} from './hall-motion'

type Progress=Pick<LandState,'done'|'counts'|'opened'>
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

// All service fronts face +Z. Keep the whole walkable strip clear from
// x -8.8 to 8.8, z -.45 to 5.2. In particular there is no rail over a pad.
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

function house(g:Group,h:Hall){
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
  for(const y of [.2,.73])plank(g,cedar,x,y,(5.9-1.29)/2,.17,.14,5.9+1.29)
  for(const z of [-5.65,-1.29,5.9]){
   plank(g,cedar,x,1.23,z,.37,2.5,.39)
   for(const y of [.24,2.38])plank(g,ink,x,y,z,.49,.32,.49)
   if(z>0)lamp(g,x,2.73,z,.77)
  }
 }
 // The runner is flush with the floor under the two unobstructed rows of pads.
 f.rug(g,0,4.21,3.84,4,.002,tint,brass,true)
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
 const start=west?93:44,placed=west?108:64
 const rooms=cells.slice(0,3).map((x,i)=>{
  prop(root,x,-3.4,g=>{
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
  return {gate,barrier:seal(root,x,2.47,i+1),slide:-1}
 })
 prop(root,6,-3.03,g=>{
  ledger(g,1.21,-1.59,west?0:1)
  for(const x of [-1.08,0,1.08])box(g,red,x,.254,-.51,.88,.19,.77)
 })
 const bar=seal(root,6,2.86,1)
 const guard=new Person(root,west?'152':'147',.97,.6)
 const officer=new Person(root,west?'158':'150',.94,.16)
 const record=scribe(root,officer,6,-2.46,.349)
 const prisoner=new Person(root,west?'166-cell':'133-cell',.93,.9)
 let previous=0
 return (p,t)=>{
  const open=enabled(p,start),occupied=enabled(p,placed),n=units(p,start+1,3)
  const step=Math.max(.01,Math.min(.15,t-previous))*3.2
  previous=t
  rooms.forEach((room,i)=>{
   const unlocked=open&&i<n
   const target=unlocked&&!(occupied&&i===0)?1:0
   room.slide=room.slide<0?target:room.slide+Math.sign(target-room.slide)*Math.min(Math.abs(target-room.slide),step)
   room.gate.position.x=cells[i]-room.slide*.92
   room.barrier.visible=!unlocked
  })
  bar.visible=!enabled(p,start+2)
  guard.root.visible=enabled(p,start+3)
  officer.root.visible=enabled(p,start+4)
  prisoner.root.visible=occupied
  if(guard.root.visible)guard.pose(-3.26,-1.04,-.22+.08*Math.sin(t),t)
  record(t)
  if(occupied){
   prisoner.pose(-5.84,-2.85,.14,t,0,0,.19,'hurt')
   const glance=Math.max(0,Math.sin(.78*t))**3
   prisoner.head.rotation.set(.17-.55*glance,.82*glance,-.07)
   prisoner.bound()
  }
 }
}

function office(root:Group):Stage{
 const xs=posts.office
 const clerks=[new Person(root,'123',.92,.11),new Person(root,'124',.94,1.29)]
 const write=clerks.map((a,i)=>scribe(root,a,xs[i*2],-2.36,.395))
 const petitioner=new Person(root,'144',.93,.84)
 const waiting=['130','108','136','135','149'].map((role,i)=>new Person(root,role as Role,.91,i*.71))
 const barriers=xs.map((x,j)=>{
  prop(root,x,-3.2,g=>{
   if(j===1){
    desk(g,0,.84,j!==1)
    for(const sign of [-1,1])ledger(g,sign*1.68,-1.46,0)
    // Red ink pad and a tied stack of folded petitions.
    box(g,red,.52,1.196,1.15,.26,.1,.24)
    cyl(g,brass,.52,1.326,1.15,.059,.16)
    for(let i=0;i<4;i++)cyl(g,cream,-1.55+i*.195,.48,-.24,.09,.58,.09,9)
    plank(g,red,-1.26,.46,-.24,.8,.08,.21)
   }else{
    ledger(g,(j===0?-1:1)*1.64,-1.45,j)
    box(g,teal,0,.29,-.33,.95,.21,.92)
   }
  })
  return seal(root,x,3.06,j===1?1:j?2:1)
 })
 const file=prop(root,0,-2.42,g=>{
  for(let j=0;j<3;j++)box(g,j===2?red:straw,0,1.198+j*.105,0,.79,.104,.45)
  plank(g,cream,0,1.474,0,.081,.034,.47)
  plank(g,cream,0,1.309,.225,.081,.321,.033)
 })
 return (p,t,s)=>{
  const seen=enabled(p,59)
  file.visible=enabled(p,60)
  petitioner.root.visible=seen&&(!file.visible||s.dialogue==='petition')
  waiting.forEach((citizen,i)=>{
   citizen.root.visible=file.visible&&!enabled(p,62)
   if(citizen.root.visible)citizen.pose(2.3+(i%2)*.42,-.26+i*1.05,Math.PI+.35,t,0,0,.07)
  })
  if(petitioner.root.visible){
   petitioner.pose(-1.78,-2.12,.64,t,0,.1,.19,'talk')
   if(s.workTime>0)petitioner.reply(s.workTime)
   else petitioner.bow(.33+.15*Math.sin(t*2.2))
  }
  barriers[1].visible=!seen
  clerks.forEach((clerk,i)=>{
   const active=enabled(p,61+i)
   barriers[i*2].visible=!active
   clerk.root.visible=active
   write[i](t)
  })
 }
}

function clinic(root:Group):Stage{
 const physician=new Person(root,'139',.99,.23)
 const mortar=prop(root,-.09,-2.51,g=>{
  for(const x of [-.24,.24])plank(g,dark,x,.548,0,.087,.721,.49)
  box(g,cedar,0,.928,0,.722,.104,.557)
  cyl(g,cream,0,1.064,0,.209,.182,.13)
  cyl(g,pine,0,1.152,0,.172,.025)
 })
 const pestle=group(mortar)
 cyl(pestle,oak,0,.198,0,.041,.396,.074,9)
 const hand=new Vector3()
 const kinds:Role[]=['157','140','154','168']
 const beds=cells.map((x,i)=>{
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
  const patient=new Person(root,kinds[i],.94,.36*i)
  const rescue=(i===0||i===3)?new Person(root,i===0?'147':'153',.94,.76):undefined
  if(rescue?.spear)rescue.spear.visible=false
  return {duvet,patient,rescue,barrier:seal(root,x,2.77,i<2?1:i),occupied:false,recoveredAt:-Infinity}
 })
 return (p,t,s)=>{
  const wave2=enabled(p,105),light=units(p,65,2)
  beds.forEach((bed,i)=>{
   const {patient,rescue,duvet,barrier}=bed
   const q=i+65
   const ready=enabled(p,102)&&(i<2||enabled(p,q)||p.opened.includes(q))
   const treated=wave2&&rescue?enabled(p,i===0?103:356):i<2?light>i:enabled(p,q)
   const hurt=!!ready&&!treated
   // A recovering patient sits up and acknowledges the player before leaving.
   if(bed.occupied&&!hurt)bed.recoveredAt=t
   bed.occupied=hurt
   const age=t-bed.recoveredAt
   const present=hurt||(ready&&age>=0&&age<1.3)
   barrier.visible=!ready
   patient.root.visible=present&&!(wave2&&rescue)
   if(rescue)rescue.root.visible=wave2&&present
   duvet.position.y=present?.992:.802
   const rise=hurt?0:ease(.08,.71,age)
   const fold=present?.164+.104*rise:0
   duvet.scale.z=1-fold
   duvet.position.z=-2.605+.63*fold
   if(!present)return
   const nursing=s.workTime>0&&Math.abs((s.wingPos?.[0]??0)-cells[i])<1.5
   const person=wave2&&rescue?rescue:patient
   rest(person,cells[i],-3.1,.815,t,rise,nursing)
   if(rise>=1)person.head.rotation.x+=.32*Math.sin(pi*ease(.71,1.24,age))
   duvet.position.y+=.013*Math.sin((t+person.phase)*2.44)
  })
  mortar.visible=physician.root.visible=enabled(p,66)
  if(physician.root.visible){
   const glance=s.workTime>0?ease(0,.38,s.workTime)*Math.sign(s.wingPos[0]):0
   const grind=t*5.6,press=.5+.5*Math.sin(grind)
   physician.pose(.032,-3.034,0,t,0,0,.19)
   physician.nodes.Torso.rotation.x=.09+.08*press
   physician.head.rotation.set(.34-.44*Math.abs(glance),.91*glance,0)
   pestle.position.set(.07*Math.cos(grind),1.149+.064*(1-press)**4,.064*Math.sin(grind))
   pestle.rotation.z=.22-.076*Math.sin(grind)
   physician.reach('R',hand.set(0,.214,0),pestle)
   physician.reach('L',hand.set(.23,1.128,.027),mortar)
  }
 }
}

function dojo(root:Group):Stage{
 const master=new Person(root,'138',1,.84)
 const stations=posts.dojo.map((x,i)=>{
  const w=i===0?2:1
  prop(root,x,-3.45,g=>{
   // The short racks sit behind the actual practice targets.
   for(const k of [-1,1]){
    plank(g,cedar,k*1.97,.7,-1.46,.65,1.09,.55)
    for(let j=-1;j<=1;j++){
     const stick=group(g,k*1.97+j*.144,1.13,-1.46)
     stick.rotation.z=-j*.092
     cyl(stick,straw,0,.52,0,.047,1.83,.058,7)
     for(const y of [.67,.75,1.29])cyl(stick,dark,0,y,0,.058,.047,.059,7)
    }
    plank(g,brass,k*1.97,1.14,-1.46,.69,.107,.59)
   }
  })
  const trainees=Array.from({length:w},(_,j)=>{
   const sign=j===0?1:-1
   const tx=x+(i===0?(j*2-1)*1.51:0),dx=tx+sign*.68
   const trainee=new Person(root,i===0?(j?'168':'129'):i===1?'157':'140',.95,i+j*.54)
   const dummy=prop(root,dx,-2.74,g=>{
    cyl(g,iron,0,.246,0,.56,.125,.61,10)
    cyl(g,cedar,0,1.026,0,.114,1.63,.163,9)
    cyl(g,straw,0,1.359,0,.248,1.23,.269,10)
    for(const y of [.93,1.074,1.693,1.823])cyl(g,red,0,y,0,.275,.068,.275,10)
    cyl(g,dark,0,2.02,0,.259,.119,.26,10)
   })
   return {trainee,strike:practice(trainee,dummy,sign,.19)}
  })
  return {trainees,barrier:seal(root,x,4.88,i+1)}
 })
 return (p,t)=>{
  master.root.visible=enabled(p,112)
  if(master.root.visible){
   master.pose(-2.32,-2.37,.79,t,0,.1,.19)
   master.head.rotation.y+=.26*Math.sin(t*.83)
  }
  stations.forEach(({trainees,barrier},i)=>{
   const active=enabled(p,[112,114,115][i]),trained=units(p,[113,306,307][i],trainees.length)
   barrier.visible=!active
   trainees.forEach(({trainee,strike},j)=>{
    trainee.root.visible=active
    if(!active)return
    strike(t,trained<=j)
   })
  })
 }
}

/** A single shared forecourt, with each interior assembled on its first visit. */
export function landHall(root:Group):(s:State,t:number)=>void{
 garden(root,true)
 prop(root,0,0,courtyard)
 const rooms:Partial<Record<Hall,{scene:Group,stage:Stage}>>={}
 let current:Group|undefined
 function make(h:Hall){
  const scene=group(root)
  prop(scene,0,0,g=>house(g,h))
  const stage=h==='office'?office(scene):h==='clinic'?clinic(scene):h==='dojo'?dojo(scene):detention(scene,h==='west')
  return {scene,stage}
 }
 return (s,t)=>{
  const p=s.land??{done:[],counts:{},opened:[]}
  const h=s.land?.hall??'east'
  const {scene,stage}=rooms[h]??=make(h)
  if(current&&current!==scene)current.visible=false
  current=scene
  scene.visible=true
  stage(p,t,s)
 }
}
