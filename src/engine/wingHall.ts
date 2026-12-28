import {Vector3,type Group} from 'three'
import {bake,box,group,cyl,pi} from './kit'
import {Person,type Role} from './people'
import type {State} from '../game'
import {wingTask,wingIds,type Wing} from '../wings'
import {lamp,banner} from './indoor-craft'
import {interiorKit as f} from './edo-scenes/interior'
import {mount} from './edo-scenes/procession'
import {ease,practice,rest} from './hall-motion'
import {BrushFX} from './brush-fx'

// Non-hero 3D attendants and guests per wing (keeps combat heroes 138/153 out of ordinary hall posts).
const wingAttendants:Record<Wing,Role>={
 clinic:'114',
 dojo:'154',
 range:'157',
 stable:'120'
}
// Guests correspond to the left, middle and right jobs in the service plan.
const teams:Record<Wing,[Role,Role,Role]>={
 clinic:['105','113','158'],
 dojo:['129','152','168'],
 range:['158','105','118'],
 stable:['161','121','111']
}

const goal=new Vector3()
type Service=(t:number,busy:boolean,served:number)=>void

function equipment(g:Group,kind:Wing){
 if(kind==='clinic'){
  const bed=f.desk(g,0,0,2.584,1.122,f.chestnut,0,.567)
  f.b(bed,f.ivory,0,.117,0,2.591,.232,1.161)
  box(bed,f.linen,-.756,.291,0,.589,.128,.836,.056)
  const stool=f.desk(g,1.751,0,.61,.637,f.cedar,0,.37)
  f.books(stool,0,0,0,2)
  f.archive(g,-1.436,-1.824,0,true)
  f.pail(g,2.123,1.084)
 }else if(kind==='range'){
  f.target(g,0,-.686)
  for(const sign of [-1,1])f.b(g,f.linen,sign*1.18,.014,.596,.043,.017,2.966)
  for(let i=0;i<3;i++)f.b(g,f.ivory,0,.018,.271+i*.612,.526,.021,.062)
  const arrows=group(g,1.933,0,1.146)
  cyl(arrows,f.teal,0,.349,0,.238,.71)
  for(let j=-2;j<=2;j++){
   const a=group(arrows,j*.04,0,0);a.rotation.z=j*.1
   f.b(a,f.amber,0,.707,0,.034,1.31,.042)
   f.b(a,f.red,0,1.235,0,.087,.155,.047)
  }
 }else if(kind==='dojo'){
  f.swordRack(g,0,-1.837)
  for(const x of [-1.89,1.05])cyl(g,f.iron,x,.111,.174,.521,.207,.593,8)
 }else{
  const trough=f.desk(g,1.45,1.159,1.72,.712,f.chestnut,0,.639)
  for(let k=0;k<16;k++)f.b(trough,k%2?0xd0ad74:0xbf9357,(k%4-1.5)*.37,.04+Math.floor(k/4)*.074,0,.33,.08,.509).rotation.y=.196*Math.sin(k)
  f.pail(g,-2.11,-1.26,.947)
 }
 for(const x of [-2.45,2.45])lamp(g,x,1.869,-1.826)
}

function dojo(g:Group,a:Person):Service{
 function dummy(x:number){
  const q=group(g,x,0,.174)
  cyl(q,f.amber,0,1.036,0,.143,1.846,.203,9)
  for(let j=0;j<9;j++)cyl(q,j%2?0xc5ad7c:0xbb9d6b,0,.732+j*.119,0,.453,.111,.459,9)
  f.b(q,f.red,0,1.162,.456,.236,.24,.034).rotation.z=pi/4
  cyl(q,f.red,0,1.796,0,.291,.116)
  bake(q)
  return q
 }
 dummy(-1.89)
 return practice(a,dummy(1.05),1,0,.447)
}

function clinic(g:Group,a:Person,i:number):Service{
 if(a.spear)a.spear.visible=false
 const bed=group(g,0,0,0,pi/2)
 bed.add(a.root)
 const quilt=group(bed)
 f.b(quilt,f.teal,0,0,0,1.178,.237,1.15)
 f.b(quilt,f.jade,0,.129,-.43,1.175,.031,.162)
 bake(quilt)
 let treatedAt=-Infinity,waiting=false
 return (t,busy,served)=>{
  const hurt=served<(i===0?2:1)
  if(waiting&&!hurt)treatedAt=t
  waiting=hurt
  const rise=hurt?0:ease(.08,.72,t-treatedAt)
  rest(a,0,0,.8,t,rise,busy&&hurt)
  quilt.position.set(0,1.115+.009*Math.sin((t+a.phase)*2.44),.598+.08*rise)
  quilt.scale.z=1-.14*rise
 }
}

function range(a:Person):Service{
 if(a.spear)a.spear.visible=false
 const bow=group(a.root),stave=group(bow)
 const fx=new BrushFX(a.root,48)
 for(let j=-5;j<=5;j++){
  const k=j/5
  box(stave,j?f.chestnut:f.brass,0,k*.62,-.201*k*k,.047,.154,.052,.009).rotation.x=-Math.atan(k*.644)
 }
 bake(stave)
 const strings=[-1,1].map(()=>box(bow,f.ivory,0,0,0,.012,1,.012,0))
 const arrow=group(a.root)
 cyl(arrow,f.amber,0,0,.404,.019,.816,.018,6).rotation.x=pi/2
 cyl(arrow,f.iron,0,0,.858,0,.122,.052,5).rotation.x=pi/2
 f.b(arrow,f.red,0,0,.1,.03,.081,.145)
 bake(arrow)
 // Keep the shot in the archer's frame. Both the pivot and the nock have
 // fixed coordinates at release, so an arrow already in flight stays true.
 const distance=Math.hypot(1.15,1.83)/a.root.scale.x
 const yaw=Math.atan2(1.15,-1.83)+Math.asin(.13/distance)
 const flight=Math.sqrt(distance*distance-.13**2)-.46
 const pitch=-Math.atan2(1.334/a.root.scale.x-1.36,flight)
 let started=0,aiming=false
 return (t,busy)=>{
  if(!aiming&&busy)started=t
  aiming=busy
  const beat=busy?(t-started)%2.52:0
  const lift=ease(.06,.74,beat)*(1-ease(1.75,2.47,beat))
  const pull=ease(.57,1.29,beat)*(1-ease(1.46,1.537,beat))
  const release=ease(1.46,1.54,beat)*(1-ease(1.68,2.22,beat))
  a.pose(-1.15,1.407,yaw,t,0,0,0,busy?'battle':'idle')
  a.plant(.137,-.116,.729-.025*lift,0,.063)
  a.nodes.Torso.rotation.set(.044-.076*pull,-.58*lift+.128*release,.028*lift)
  a.head.rotation.set(-.094,.53*lift,-.05*pull)
  bow.position.set(.156-.251*lift,.914+.446*lift,.355+.105*lift-.014*release)
  bow.rotation.set(.456*(1-lift)+pitch*lift,0,-.78*(1-lift))
  a.reach('L',goal.set(0,0,0),bow)
  const depth=.323*pull
  const draw=goal.set(-.035-.205*release,.064*release,-.201-depth-.351*release)
  if(release)draw.z=Math.max(-.585,draw.z)
  a.reach('R',draw,bow)
  strings.forEach((line,j)=>{
   const side=j?1:-1
   line.position.set(0,side*.335,-.201-depth*.5)
   line.scale.y=Math.hypot(.67,depth)
   line.rotation.x=side*Math.atan2(depth,.67)
  })
  arrow.visible=busy&&beat<2.36
  fx.begin()
  if(beat<1.46){
   arrow.rotation.copy(bow.rotation)
   arrow.position.set(-.035,0,-.201-depth).applyQuaternion(bow.quaternion).add(bow.position)
  }else{
   const u=Math.min(1,(beat-1.46)/.16)
   arrow.rotation.set(pitch,0,0)
   arrow.position.set(-.13,0,-.524+u*(flight/Math.cos(pitch)-.32)).applyQuaternion(arrow.quaternion)
   arrow.position.y+=1.36
   arrow.position.z+=.46
   if(u<1){
    const {x,y,z}=arrow.position
    fx.stroke(x,y,z,0,-.073*u,-.87*u,.026,f.ivory,f.amber,.76*Math.sin(pi*u))
   }else{
    // Fibres from the straw backing fan away from the embedded point.
    const age=(beat-1.62)/.36
    arrow.rotation.x+=.061*Math.sin(age*22)*Math.exp(-age*6)
    if(age<1)for(let j=0;j<8;j++){
     const dx=Math.sin(j*2.41),dy=Math.cos(j*2.41)
     const d=.053+.47*age*(.7+.32*Math.sin(j))
     fx.stroke(-.13+dx*d,1.334/a.root.scale.x+dy*d-.33*age*age,flight+.38-.37*age,
       dx*.108,dy*.094-.044*age,-.05,.023,j%2?f.linen:f.amber,f.chestnut,.9*(1-age))
    }
   }
  }
  fx.end()
 }
}

function stable(g:Group,a:Person,i:number):Service{
 const pen=i===0?group(g,.664,0,-.093):group(g,0,0,-.45)
 const {legs,trunk,breathe}=mount(pen,parent=>group(parent),undefined,i===1)
 const foreleg=legs.find(l=>l.s<0&&l.d>0)!
 const strap=group(trunk,-.323,1.221,-.117)
 box(strap,f.chestnut,0,-.161,0,.052,.332,.103)
 box(strap,f.brass,-.026,-.309,0,.067,.112,.129)
 bake(strap)
 const tool=group(a.grip.R)
 if(i===0){
  for(let j=0;j<5;j++)f.b(tool,j%2?f.amber:f.gold,0,.03*j,.026*j,.304,.037,.045).rotation.x=-.2
  bake(tool)
 }
 if(i===2)box(tool,f.iron,.074,-.063,.102,.298,.047,.115)
 const shavings=i===2?new BrushFX(g,24):null
 let last=0,effort=0
 return (t,busy)=>{
  const step=Math.max(0,t-last)*2.45
  effort+=Math.sign(+busy-effort)*Math.min(Math.abs(+busy-effort),step)
  last=t
  const work=ease(0,1,effort),beat=t*6.4+i,stroke=work*(.5+.5*Math.sin(beat))
  // The groom lifts the hay to muzzle height. Tip toward his hand only.
  const feed=i===0?work:0
  trunk.position.y=.009*Math.sin(2.34*t+i)
  trunk.rotation.x=.012*Math.sin(2.34*t+i)+.016*feed
  tool.visible=work>.05
  if(i===0){
   a.pose(-.04,1.028,pi/2,t)
   a.nodes.Torso.rotation.set(.164+.058*work,0,0)
   a.head.rotation.x=.19-.45*work
   a.reach('L',goal.set(.36,1.021,.886),g)
   a.reach('R',goal.set(.398+.073*work,1.035+.248*work+.046*stroke,1.214-.223*work),g)
  }else if(i===1){
   a.pose(-.801,-.536,pi/2,t)
   a.nodes.Torso.rotation.x=.137+.113*stroke
   a.head.rotation.x=.09*stroke
   strap.rotation.x=-.64*stroke
   a.reach('L',goal.set(-.343,1.212,-.36),trunk)
   a.reach('R',goal.set(-.081,-.306,0),strap)
  }else{
   const {hip,shin}=foreleg
   hip.rotation.x=-1.023*work
   shin.rotation.x=2.102*work
   a.pose(-.787,.043,pi/2,t)
   a.plant(-.145,.116,.663-.303*work,-.062,.05)
   a.nodes.Torso.rotation.x=.21+.353*work
   a.head.rotation.x=.228+.101*work
   const lower=Math.sin(work*pi)
   a.reach('L',goal.set(-.134-.065*lower,.34-.586*work,-.063-.144*lower),shin)
   a.reach('R',goal.set(-.202-.049*lower,.32-.739*work,.142-.151*stroke-.089*lower),shin)
   if(shavings){
    shavings.begin()
    if(work>.88){
     const at=g.worldToLocal(shin.localToWorld(goal.set(-.112,-.416,.069)))
     for(let j=0;j<6;j++){
      const age=(beat+2*pi-.12*j)%(2*pi)*.52
      if(age<1)shavings.stroke(at.x-.12*age,at.y+.064*age-.376*age*age,at.z+(.32+.21*Math.sin(j))*age,
       -.024,-.114*age,.063,.014,f.linen,f.amber,(1-age)*.79)
     }
    }
    shavings.end()
   }
  }
  breathe(t+i*1.73,0,0,-.224*feed)
 }
}

export function wingHall(root:Group){
 const hall=group(root)
 // The court, its east wall and the two jambs belong to jailSet. Only the
 // threshold crosses the existing stone floor, between the same two posts.
 const west=10.226-18.95,sill=8.4-18.95,east=9.29
 const back=-5.121,front=-.281,south=14.86-7.86
 const width=east-west,mid=(west+east)/2
 f.boards(hall,mid,(back+south)/2,width,south-back,.026,true)
 f.boards(hall,(sill+west)/2,4,west-sill,2.28,.026,true)
 f.wall(hall,mid,back,width,2.42)
 f.wall(hall,east,(back+south)/2,south-back,2.17,pi/2)
 f.wall(hall,mid,south,width,.83,0,false)
 // Continue the floor behind the cutaway, keeping the full cell row west
 // of the court wall clear. The north gallery ends at the workshop wall.
 const north=14.86-30.752,outer=17.75,end=14.86-1
 f.boards(hall,west-.51,(south+end)/2,1.04,end-south,.018)
 f.boards(hall,(west+outer)/2,(back+north)/2,outer-west,back-north,.018)
 f.boards(hall,(east+outer)/2,(back+south)/2,outer-east,south-back,.018)
 f.boards(hall,(west+outer)/2,(south+end)/2,outer-west,end-south,.018)
 f.wall(hall,(west+outer)/2,north,outer-west,2.42)
 f.supply(hall,east+.83,-2.34,pi/2)
 f.bamboo(hall,east+.88,.32,.86)
 f.swordRack(hall,5.17,south+.51)
 // Only the interior bay dividers need separate posts.
 for(const x of [-3,3]){
  f.screen(hall,x,(back+front)/2,front-back,1.142,pi/2)
  f.post(hall,x,back,2.42)
  f.post(hall,x,front,1.865)
 }
 for(let i=0;i<3;i++){
  const room=group(hall,(i-1)*6,0,-2.61)
  f.tatami(room,0,0,5.588,4.29,.092)
  banner(room,.952,2.287,-2.22,f.indigo)
 }
 f.rug(hall,0,3.708,3.185,4.611,.029,f.teal,f.brass,true)
 bake(hall)
 const hero=new Person(root,'lord',1.03,0)
 function room(kind:Wing){
  const floor=group(root)
  const staff=new Person(floor,wingAttendants[kind],.94,1)
  const stations=teams[kind].map((role,i)=>{
   const g=group(floor,(i-1)*6,.111,-2.63)
   equipment(g,kind)
   bake(g)
   const a=new Person(g,role,.87,i-1)
   const service=kind==='clinic'?clinic(g,a,i):kind==='dojo'?dojo(g,a):
     kind==='range'?range(a):stable(g,a,i)
   return {g,service}
  })
  return {floor,staff,stations}
 }
 const rooms:Partial<Record<Wing,ReturnType<typeof room>>>={}
 let active:ReturnType<typeof room>|undefined
 let last:[number,number]|undefined
 return (s:State,t:number,working:boolean,visiting=true)=>{
  const q=wingTask(s.wings)
  const kind=wingIds.find(k=>s.dialogue.startsWith(k+'_'))||q?.wing||'stable'
  const r=s.wings.rooms[kind],[x,z]=s.wingPos
  if(active)active.floor.visible=false
  active=rooms[kind]??=room(kind)
  const {floor,staff,stations}=active
  floor.visible=true
  stations.forEach(({g,service},i)=>{
   g.visible=i<r.level
   if(!g.visible)return
   const busy=r.auto||visiting&&working&&q?.wing===kind&&q.kind==='serve'&&q.at[0]===(i-1)*6
   service(t,busy,r.services[i])
  })
  const hiring=q?.wing===kind&&q.kind==='hire'
  staff.root.visible=hiring||r.staff>0
  const greeting=visiting&&working&&q?.post==='hire'
  staff.pose(1.47,3.17,greeting?Math.atan2(x-1.47,z-3.17):-1.14,t,0,0,.045)
  if(greeting)staff.bow(.48+.18*Math.cos(t*3.7))
  hero.root.visible=visiting
  if(!visiting){last=undefined;return}
  const [prevX,prevZ]=last??s.wingPos
  const moving=prevX!==x||prevZ!==z
  hero.pose(x,z,moving?Math.atan2(x-prevX,z-prevZ):greeting?Math.atan2(1.47-x,3.17-z):working?pi:.39,t,+moving,0,.055)
  if(greeting)hero.bow(.26+.12*Math.sin(t*3.7))
  else if(working&&q?.kind==='serve'&&!moving)hero.reply(t)
  else if(working&&!moving)hero.bow(.38+.18*Math.sin(t*4))
  last=[x,z]
 }
}
