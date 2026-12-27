import {bounds,wardAir} from './edo-scenes/mist'
import * as T from 'three'
import {pi,oak,cedar,dark,cream,tile,ink,rust,gold,teal,stone,group,box,cyl,rng,bake,shade} from './kit'
import {flag} from './architecture'
import {Carpenter,wood,beam,red,blue,pine,paper,sides} from './edo-scenes/joinery'
import {mine,paddy,loggingYard} from './edo-scenes/town'
import {frontierYards,treasure,stockade,ration} from './edo-scenes/frontier'
import {gate} from './edo-scenes/landscape'
import {cityUnit} from '../city-plan'
import {warehouse} from './edo-scenes/trades'
import {watch,market,inn,teaStand,storehouse} from './edo-scenes/street'
import {Person,type Role} from './people'
import {trade} from './trades'
import {BrushFX,popScale} from './brush-fx'
import {fire} from './fire'
import {buildings,zones,points,nextPoint,assistants} from '../campaign'
import {EncounterStage,encounterState} from './encounter-stage'
import {horseCamp} from './horse-camp'
import {cacheLight,districtWash,dottedPath,groundPulse} from './encounter-fx'
import {current} from '../landRoute'
import {commanders} from '../battle/commanders'
import {rescue} from './rescue'
import type {State} from '../game'

type G=T.Group
const clamp=(n:number)=>Math.min(1,Math.max(0,n))
const easeGreeting=(t:number)=>Math.sin(pi*clamp((t%6.4)/1.83))**2
function stable(p:G,fn:(g:G)=>void,x=0,y=0,z=0,angle=0){
 const a=group(p,x,y,z,angle)
 fn(a);bake(a)
 return a
}
// Each workshop is a self-contained instanced parcel. Its local front edge
// stays behind the working apron, regardless of facility upgrade and stage.
function model(g:G,i:number){
 const {style,area,name}=buildings[i],b=new Carpenter(700+i)
 const at=(scale:number,make:(b:Carpenter)=>void,z=0,x=0)=>b.at(x,0,z,0,()=>make(b),scale)
 if(area){
  const scale=[.291,.394,.382,.334,.268,.32,.299,.272,.272,.353,.34][area-1]
  const z=[-.08,0,-.14,-.69,-.23,.09,-.68,-.48,-.48,.39,-.1][area-1]
  at(scale,area===11?watch:frontierYards[area===9?7:area-1][3],z,area===1?.51:0)
 }else if(style==='iron'){
  if(i===2)at(.37,frontierYards[2][3],-.16)
  else at(.178,mine,-.096)
 }else if(style==='farm')at(.252,b=>paddy(b,1),-.106)
 else if(style==='warehouse')at(.247,b=>warehouse(b,[1800,900,1700][i-3]),-.277)
 else if(style==='defense')at(cityUnit,b=>gate(b))
 else if(style==='lumber')at(.317,loggingYard,-1.17)
 else if(style==='outpost')at(.38,watch)
 else if(style==='squad')at(.278,frontierYards[4][3])
 else if(style==='merchant'||style==='carnival'){
  at(.39,b=>market(b,style==='merchant'?pine:red,true),-.61)
  at(.334,b=>teaStand(b,style==='merchant'?red:paper),.94,.54)
 }else if(style==='boarding')at(.366,b=>inn(b,8.69,5.63,blue),-.41)
 else if(style==='archive')at(.474,storehouse,-.45)
 else at(.431,b=>b.house(7,5.32,4.6,1,red,true),-.28)
 const building=b.flush(g,name)
 building.userData.foreground=style!=='farm'
 building.userData.site=true
}
export const opponents:Record<string,Role>={
 '1-1':'127','1-2':'165','1-3':'126',
 '2-1':'159','2-2':'160','2-3':'171',
 '3-1':'127','3-2':'165',
 '4-1':'155','4-2':'160','4-3':'154',
 '5-1':'158','5-2':'160','5-3':'159','5-4':'165',
 '6-1':'165','6-2':'174','6-3':'165','6-4':'155',
 '7-1':'159','7-2':'155','7-3':'160','7-4':'162',
 '8-1':'159','8-2':'162','8-3':'160','8-4':'163',
 '9-1':'159','9-2':'127','9-3':'174','9-4':'131',
 '10-1':'165','10-2':'159','10-3':'160','10-4':'boss',
 '11-1':'160','11-2':'127','11-3':'165','11-4':'156'
}
for(const {label,role} of Object.values(commanders))opponents[label]=role
function scaffold(parent:G){
 const frame=group(parent)
 stable(frame,g=>{
  for(const side of sides){
   for(const z of [-1.53,1.45])cyl(g,wood,side*1.82,1.4,z,.069,2.8)
   for(const y of [.33,1.22,2.39])box(g,cedar,side*1.82,y,0,.088,.119,3.38)
   box(g,oak,side*1.83,1.27,-.05,.097,.139,3.74).rotation.x=side*.57
  }
  for(const y of [.44,1.27,2.3])box(g,wood,0,y,1.442,3.84,.116,.117)
  for(const z of [1.7,1.93,2.16])box(g,oak,0,.335,z,3.79,.1,.215)
 })
 const builder=new Person(frame,'103',.689,1)
 cyl(builder.grip.R,wood,0,.124,0,.039,.548)
 box(builder.grip.R,ink,0,.389,0,.153,.151,.426)
 return (t:number,working:boolean)=>{
  frame.visible=working
  if(working)builder.pose(.9,1.983,pi-.14,t,0,1,.394)
 }
}
function settlement(root:G,onUpgrade:(x:number,z:number,r?:number)=>void){
 // Map coordinates and the status-dependent worker rigs remain in lot space.
 const places=buildings.map((b,i)=>{
  const [x,z]=b.at,gatehouse=b.style==='defense',p=group(root,x,gatehouse?0:.063,z,b.yaw)
  const building=new T.Group()
  model(building,i)
  p.add(building);shade(p,0,0,6.59,5.6,.029,.29)
  const boards=stable(p,g=>{
   for(const s of [-1,1])box(g,cedar,s*1.59,.66,1.66,.137,1.32,.159)
   for(const y of [.43,.97])box(g,oak,0,y,1.66,3.64,.2,.139)
   for(const s of [-1,1])box(g,0xffd386,0,.749,1.75,.18,1.84,.12).rotation.z=s*.879
  })
  const crest=stable(p,g=>{cyl(g,dark,0,1.37,0,.08,2.74);flag(g,0,2.76,.1)},-1.58,0,1.48)
  crest.scale.setScalar(.78)
  const manual=['iron','lumber','farm','equip','ranch'].includes(b.style)
  const writing=['warehouse','archive','museum','institute','merchant'].includes(b.style)
  const second=assistants[i]
  // Keep a fixed-height work apron outside the upgrading building. Its
  // props and staff share the lot's yaw, but never inherit floor stretching.
  function station(role:Role,helper:boolean){
   const actor=new Person(p,role,helper?.64:.67,i+(helper?.59:0))
   const job=i===2?'equip':b.style
   const work=(manual||writing)?trade(actor,job):null
   return (t:number,assigned:boolean,busy:boolean)=>{
    actor.root.visible=assigned
    if(!assigned)return
    if(manual)actor.pose(helper?-.78:.58,2.46,-pi/2,t)
    else actor.pose(helper?-.87:.41,2.21,helper?.98:-.34,t)
    if(work)work(t,busy)
    else{
     const survey=Math.sin(.89*t+i)
     actor.head.rotation.y+=.42*survey
     actor.nodes.Torso.rotation.y+=.117*survey
     if(['boarding','clinic','alliance','carnival'].includes(b.style))actor.bow(.64*easeGreeting(t+i))
    }
   }
  }
  let worker:ReturnType<typeof station>|undefined,assistant:typeof worker,smith:Person|undefined
  let repair:ReturnType<typeof scaffold>|undefined
  let prevLv=-1,prevFixed:boolean|null=null,popAge=1
  return (s:State,t:number,dt:number)=>{
   const c=s.campaign,pending=c.ready?.includes(i),fixed=c.fixed.includes(i)||!!pending
   const lv=c.levels[i]||0
   if(prevLv>=0&&((lv>prevLv)||(!prevFixed&&fixed&&!pending))){
    popAge=0;onUpgrade(x,z,gatehouse?3.6:2.8)
   }else popAge=Math.min(1,popAge+dt)
   prevLv=lv;prevFixed=fixed
   p.visible=b.area<=c.opened&&!((i===13||i===14)&&s.land?.seals.includes(2))
   if(!p.visible)return
   const scale=gatehouse?1:b.area>0&&b.area>c.cleared?b.area===2?1:.61:b.style==='merchant'?.76:.94
   p.scale.setScalar(scale)
   const pop=popScale(popAge)
   building.scale.set(pop,(gatehouse?1:fixed?1+Math.min(.43,(lv+(pending?1:0)-1)*.065):.64)*pop,pop)
   const active=!!pending&&(i===11&&s.land?.archiveDue!==undefined||s.warehouseAt!==undefined&&current(s)?.index===i)
   if(active){
    repair??=scaffold(p)
    const rem=i===11?(s.land!.archiveDue!-Date.now())/1000:s.warehouseAt!-s.clock
    if(!lv)building.scale.y=.64+.36*clamp(1-rem/5)
   }
   repair?.(t,active)
   boards.visible=!fixed&&!gatehouse;crest.visible=fixed
   if(active)crest.visible=false
   const assigned=c.workers.includes(i)
   const rescued=b.style==='equip'&&c.cleared>=3&&s.land?.active&&!s.land.seals.includes(3)
   if(rescued&&!assigned){
    smith??=new Person(p,b.staff.role,.67,i)
    smith.root.visible=true
    smith.pose(.41,2.23,-.34,t,0,0,0,'soft')
    smith.bow(.34+.24*Math.cos(t*2))
   }else if(smith)smith.root.visible=false
   const busy=(c.stored[i]||0)<180*(c.levels[i]||1)
   if(assigned)worker??=station(b.staff.role,false)
   worker?.(t,assigned,busy)
   const onShift=assigned&&!!s.land?.seconds?.includes(String(i))
   if(onShift&&second)assistant??=station(second.role,true)
   assistant?.(t,onShift,busy)
  }
 })
 return (s:State,t:number,dt:number)=>places.forEach(draw=>draw(s,t,dt))
}
// The raised arms stay at the border after the rider passes through.
function crossingGate(root:G,n:number){
 const g=n===1?group(root,-11,.015,43.2,-pi/2):group(root,-4.4,.015,37)
 stable(g,a=>{
  for(const side of [-1,1]){
   const len=n===1?(side<0?4.74:6.34):(side<0?5.14:6.94),count=Math.ceil(len/1.72)
   for(let j=0;j<=count;j++){
    const x=side*(1.46+len*j/count),end=j===0
    box(a,end?rust:cedar,x,end?.59:.47,0,end?.32:.16,end?1.18:.94,end?.32:.16)
    box(a,end?gold:ink,x,end?1.19:.96,0,end?.36:.2,.079,end?.36:.2)
   }
   for(const y of [.29,.69])box(a,oak,side*(1.46+.5*len),y,.042,len,.155,.134)
  }
 })
 const arms=[-1,1].map(side=>stable(g,a=>{
  for(let j=0;j<5;j++)box(a,j%2?cream:rust,-side*(.142+j*.284),0,0,.284,.123,.136)
  cyl(a,gold,0,0,.134,.126,.06).rotation.x=pi/2
 },side*1.46,1.036,.19))
 return (visible:boolean,age:number)=>{
  g.visible=visible
  if(!visible)return
  const u=clamp((age-.39)/.76),lift=u*u*(3-2*u)+.041*Math.sin(u*2*pi)
  arms[0].rotation.z=lift*1.19;arms[1].rotation.z=-lift*1.19
 }
}
function claimFlag(root:G,n:number){
 const [x,z]=zones[n].at,base=group(root,x,.06,z)
 const grid=stable(base,a=>{
  for(const s of [-1,1]){
   box(a,0xb6ef65,0,0,s*.84,1.74,.052,.074)
   box(a,0xb6ef65,s*.84,0,0,.074,.052,1.74)
  }
 })
 const staff=stable(base,a=>{
  cyl(a,ink,0,1.554,0,.058,3.1)
  cyl(a,gold,0,3.21,0,0,.28,.112)
  cyl(a,stone,0,.09,0,.28,.18,.381)
  flag(a,0,2.95,.087,0x245cb8)
 },0,0,0,-.79)
 return (ready:boolean,age:number,t:number,fx:BrushFX)=>{
  base.visible=ready&&age<.48
  if(!base.visible)return
  staff.scale.setScalar(Math.max(.001,1-clamp(age/.48)**2))
  staff.rotation.y=-.79+.33*Math.sin(t*3.42)
  grid.visible=age<0
  if(age<0)fx.wash(x,.082,z,1.3,1.3,0x9ff64e,.79+.19*Math.cos(t*5),n,0)
 }
}
function ward(root:G,n:number){
 const [x0,x1,z0,z1]=bounds[n],x=(x0+x1)/2,z=(z0+z1)/2,w=x1-x0,d=z1-z0
 const random=rng(374+n)
 const goldFlag=stable(root,g=>{
  cyl(g,cedar,0,1.73,0,.094,3.41)
  flag(g,0,3.44,.12)
 },x0+1.12,0,z0+1.16,.67)
 const town=group(root,x,0,z)
 const kit=new Carpenter(573+n)
 // Isolated splintered stretches replace fences tracing the district borders.
 // Reserve the central space for riders, workers and encounter anchors.
 for(const side of sides){
  if(side===(n%2?-1:1))kit.at(side*(w*.5-1.85),.018,-d/2+.61,.18*side,()=>{
   kit.fence([-2.02,0,0],[1.76,0,0],3,.94,wood)
   kit.rod(beam,1.67,1.45,0,.116,3.1)
   kit.lantern(1.67,2.4,.28,.318)
  },.5)
 }
 // Uneven islands of brush under the eaves and down the banks. Coordinates
 // are in the campaign map, independent of the rectangular fog bounds.
 const cover=[
  [[-10.77,27.45,.43,0],[-10.72,28.17,.32,3],[-.12,27.86,.59,4],[-6.15,35.68,.46,0],[-6.99,35.53,.29,4]],
  [[-10.74,38.59,.39,3],[2.58,45.57,.61,0],[-5.7,49.31,.66,4]],
  [[-23.84,45.36,.69,0],[-12.81,49.72,.54,2],[-19.3,49.63,.45,4]],
  [[-21.86,31.36,.56,3],[-15.3,35.62,.69,0],[-16.63,27.51,.55,4]],
  [[-38.46,32.82,.69,0],[-26.98,27.95,.49,4],[-35.12,32.84,.45,3]],
  [[-39.31,38.1,.83,4],[-31.04,41.5,.64,0],[-32.01,35.17,.44,0]],
  [[-39.28,49.01,.58,4],[-34.11,44.37,.57,2],[-27.52,50.63,.73,0]],
  [[-37.45,51.45,.61,3],[-27.03,57.56,.63,4],[-35.91,60.73,.65,0]],
  [[-38.7,62.48,.66,0],[-29.39,71.44,.86,4],[-30.8,62.38,.48,0]],
  [[-22.36,69.12,.78,3],[-15.66,69.4,.69,0],[-17.43,61.35,.54,4]],
  [[-10.18,62.32,.61,3],[-1.24,71.1,.58,0],[2.9,65.5,.72,4]]
 ][n]
 for(const [a,b,h,kind] of cover){
  const tree=new Carpenter(Math.round(a*173+b*13))
  tree.tree(0,0,h,kind)
  const g=tree.flush(root,'城外 · 林梢')
  g.position.set(a,.008,b)
  g.userData.foreground=true
  for(let j=0;j<13;j++){
   const r=.32+random()*1.42,u=a-x+Math.sin(2.39*j)*r,v=b-z+Math.cos(2.39*j)*r*.66
   if(j%6===0)kit.ball(0x716c61,u,.052,v,.34,.18,.255,true)
   else kit.scrub(u,v,.33+random()*.52,.18+.41*random(),.009,j%3?0xd1c7aa:0xad996c)
   if(j%2)continue
   const tip=.26+random()*.64
   kit.bar(0x796c4a,[u,0,v],[u+.24,tip,v+.1],.019,true)
   kit.bar(0xb9ad8c,[u+.24,tip,v+.1],[u+.45,tip+.125,v+.13],.042,true)
  }
 }
 const decor=n%2?ration:stockade
 if(n!==1)kit.at(w/2-1.31,0,-d/2+.98,.25,()=>decor(kit),.305)
 kit.flush(town,zones[n].name+' · 边界')
 const landColor=districtWash(town,w,d),road=n<=1?crossingGate(root,n):null
 let pole:ReturnType<typeof claimFlag>|undefined
 let wasOpen:boolean|undefined,shownAt=-10
 return (s:State,t:number,fx:BrushFX,stage?:EncounterStage)=>{
  const open=s.campaign.opened>n
  if(open&&wasOpen===false)shownAt=t
  if(!open)shownAt=-10
  wasOpen=open
  const elapsed=t-shownAt,fade=open?clamp(elapsed/.79):0
  wardAir.wardDensity.value[n]=1-fade
  const beat=current(s),sealed=!!s.land?.seals.includes(n+1)
  const raising=stage?.flag?.area===n+1
  const ready=beat?.kind==='flag'&&beat.index===n+1&&!s.dialogue&&!sealed
  const age=sealed?2:raising?stage!.flagAge:-1
  landColor(t,ready||sealed?Math.max(-1,age):-2)
  if(n===1)wardAir.wardPass.value=sealed?1:ready?clamp((age-.39)/.88):0
  road?.((ready||sealed)&&!s.land?.seals.includes(n+2),age)
  if(ready)pole??=claimFlag(root,n)
  pole?.(ready,age,t,fx)
  if(raising&&age>=0)fx.upgradeBurst(zones[n].at[0],.125,zones[n].at[1],age,4.77,0xe5ff98)
  goldFlag.visible=s.campaign.cleared>n&&(!s.land?.active||sealed&&n>1)
  goldFlag.rotation.y=.67+Math.sin(t*4+n)*.27
 }
}
function surrounded(p:G,label:string){
 const hunter=label==='2-4'
 const keeper=new Person(p,hunter?'153':buildings[21].staff.role,.65,.76)
 const guards=[new Person(p,opponents[label],.67,.92),new Person(p,hunter?'159':'126',.65,.32)]
 if(hunter)guards.push(new Person(p,'160',.65,.21))
 const places=hunter?[[-.79,-.77,1.26],[-.95,.95,2.43],[.83,.88,-2.78],[.36,-.44,-.83]]:
  [[-.58,-.91,.89],[-.83,.8,1.87],[.43,.39,-1.11]]
 const pulses=places.map(()=>groundPulse(p))
 return (t:number,ready:boolean,flash:number)=>{
  const call=Math.max(0,Math.cos(t*2.6))**3
  const [x,z,yaw]=places[guards.length]
  keeper.pose(x,z,yaw,t,0,0,.026,'hurt')
  keeper.plant(.115,-.083,.668-.058*call,.095,.042)
  keeper.head.rotation.y+=Math.sin(t*2.6)*.44
  keeper.nodes.Torso.rotation.x-=.164*call
  keeper.nodes.Arm_R.rotation.x=-1.41-.99*call
  keeper.nodes.Forearm_R.rotation.x=-1.12+.56*call
  keeper.nodes.Arm_L.rotation.x=-.73
  keeper.nodes.Forearm_L.rotation.x=-1.25
  keeper.mouth.visible=call>.42
  guards.forEach((guard,j)=>{
   const [u,v,heading]=places[j],feint=Math.max(0,Math.sin(t*2.6+j*pi))**4
   guard.pose(u,v,heading,t,0,0,.025,'battle')
   guard.plant(.163,-.131,.674-.044*feint,.038,.07)
   guard.nodes.Torso.rotation.set(.18+.17*feint,.17-.39*feint,0)
   guard.nodes.Arm_R.rotation.x=-.49-.71*feint
   guard.nodes.Forearm_R.rotation.x=-1.36+.92*feint
   guard.nodes.Forearm_L.rotation.x=-.83
  })
  if(hunter)keeper.bound()
  pulses.forEach((draw,j)=>draw(t,places[j][0],places[j][1],ready?1.35:0,flash))
 }
}
function encounter(root:G,i:number){
 const {at:[x,z],kind,label}=points[i]
 const p=group(root,x,.012,z)
 const boss=kind==='boss'||kind==='loss',chest=kind==='chest'
 const token=group(p,0,0,0,-.62)
 let npc:Person|undefined,captive:Person|undefined
 let pulse:ReturnType<typeof groundPulse>|undefined,light:ReturnType<typeof cacheLight>|undefined
 let hostages:ReturnType<typeof surrounded>|undefined
 if(chest){
  const b=new Carpenter(i)
  b.at(0,0,0,0,()=>treasure(b),.468)
  b.flush(token,'秘藏')
 }else{
  if(boss&&points[i].area>2)stable(token,g=>{
   cyl(g,ink,-.69,1.37,-.4,.074,2.74);flag(g,-.69,2.78,-.383,rust)
   for(const s of [-1,1])cyl(g,gold,s*.351,1.948,.222,.034,.469,.107).rotation.z=s*-.57
  })
 }
 return (s:State,t:number,fx:BrushFX,stage?:EncounterStage,who?:string)=>{
  const state=encounterState(s,i,stage)
  p.visible=!!state
  if(!state)return
  const flash=stage?.selected===i?Math.max(.08,1-stage.pressAge/.39):0
  if(state==='cache'){
   light??=cacheLight(p)
   light(fx,t,x,z)
   return
  }
  if(state==='surrounded'||state==='rescue'){
   const [u,v]=stage?.focus(i)??points[i].at
   p.position.set(u,.012,v)
   hostages??=surrounded(p,label)
   hostages(t,state==='rescue',flash)
   return
  }
  const active=state==='fight'
  pulse??=groundPulse(p)
  pulse(t+i*.069,0,0,active?boss?1.62:1.34:0,flash)
  if(!chest){
   npc??=new Person(token,opponents[points[i].label]??(boss?'boss':'bandit'),boss?.87:.63,i)
   npc.pose(0,0,-.22+(i%3-1)*.59,t,0,0,.025,active?'battle':'idle')
   if(active){
    const breathe=Math.sin(t*3.67+i)
    npc.plant(.145,-.115,.689+.015*breathe,.037,.062)
    npc.nodes.Torso.rotation.set(.133,-.251+.058*breathe,.022*breathe)
    npc.head.rotation.y+=.24
    npc.nodes.Arm_R.rotation.x=-.438-.055*breathe
    npc.nodes.Forearm_R.rotation.x=-1.32+.091*breathe
    npc.nodes.Arm_L.rotation.x=-.583
    npc.nodes.Forearm_L.rotation.x=-.58
   }
   if(points[i].label==='3-3'&&s.land?.active){
    captive??=new Person(token,'175',.63,i+.5)
    captive.pose(1.13,-.12,.18,t,0,0,-.2,'hurt')
    captive.bound()
   }
   if(who==='wolf'&&label==='2-5'){
    npc.reply(s.lineTime)
    return npc.head
   }
  }
 }
}
// A mounted magistrate travels with the actual party rather than a separate
// cosmetic patrol. The mount and rider share one gait and heading.
function mount(parent:G,rider:boolean|Role,coat?:number,size=.796){
 const horse=group(parent),g=group(horse),dust=rider?new BrushFX(parent,448):undefined
 horse.userData.noCut=true
 stable(g,a=>{
  box(a,coat??(rider?0x432d32:0x8d4829),0,.98,0,.85,.73,1.642,.218)
  box(a,coat??(rider?0x36222a:0x7c4227),0,1.357,.72,.626,.97,.61,.149).rotation.x=.412
  box(a,coat??(rider?0x523232:oak),0,1.74,1.014,.65,.595,.892,.119)
  box(a,0xf7cd95,0,1.65,1.407,.67,.411,.267)
  box(a,ink,0,1.79,.617,.372,.656,.369,.126)
  if(rider)box(a,rust,0,1.16,-.096,.91,.425,.795,.092)
  box(a,dark,0,1.676,1.279,.697,.062,.116)
  for(const s of [-1,1]){
   box(a,ink,s*.326,1.824,1.076,.074,.114,.108)
   box(a,cedar,s*.226,2.075,.713,.147,.328,.155).rotation.z=-.35*s
   if(rider)box(a,gold,s*.459,1.195,-.096,.038,.094,.697)
   box(a,dark,s*.331,1.834,1.216,.034,.409,.072).rotation.x=-.245
   cyl(a,gold,s*.354,1.666,1.279,.063,.025,.063,8).rotation.z=pi/2
   if(rider){
    box(a,dark,s*.434,1.166,-.082,.056,.215,.065)
    box(a,gold,s*.512,1.061,-.061,.192,.057,.247)
   }
  }
 })
 const tail=box(g,dark,0,.814,-.952,.216,.96,.227)
 const legs=Array.from({length:4},(_,i)=>{
  const upper=group(horse,i%2?.274:-.274,0,i<2?-.529:.529)
  box(upper,coat??cedar,0,-.16,0,.244,.516,.253)
  const lower=group(upper,0,-.39,0)
  box(lower,coat??cedar,0,-.182,0,.192,.415,.221)
  const foot=group(lower,0,-.362,0)
  box(foot,dark,0,0,.033,.229,.168,.299)
  return {upper,lower,foot}
 })
 const lord=rider?new Person(g,rider===true?'lord':rider,.88):null
 const grip=new T.Vector3(),down=new T.Vector3(0,-1,0),dir=new T.Vector3()
 const reins=lord?(['L','R'] as const).map(side=>{
  const sign=side==='L'?1:-1
  const strap=box(g,dark,0,0,0,.027,1,.027,0)
  return (bounce:number)=>{
   grip.set(sign*.309,1.698+.039*bounce,.244-.037*bounce)
   lord.reach(side,grip,g)
   dir.set(sign*.354,1.666,1.279).sub(grip)
   strap.position.copy(grip).addScaledVector(dir,.5)
   strap.scale.y=dir.length()
   strap.quaternion.setFromUnitVectors(down,dir.normalize())
   const leg=lord.nodes['Leg_'+side],shin=lord.nodes['Shin_'+side],shoe=lord.nodes['Foot_'+side]
   leg.rotation.set(-.52,0,sign*1.34,'ZXY')
   shoe.rotation.set(.066,0,sign*.524,'ZXY')
   shin.quaternion.copy(leg.quaternion).invert().multiply(shoe.quaternion)
   shoe.quaternion.invert()
  }
 }):[]
 horse.scale.setScalar(size)
 shade(horse,0,0,2.15,3.02,.026,.56)
 return (x:number,z:number,angle:number,t:number,speed:number,travel=0,y=.035)=>{
  // A full stride translates by exactly the hoof's rearward travel over
  // its contact fraction. Pausing to speak also pauses the gait.
  const moving=speed>0,stance=rider?.24:.51
  const cycle=rider||travel?travel*stance/(.594*size):t*1.12
  const bounce=Math.sin(cycle*4*pi-.82)*speed
  horse.position.set(x,y,z);horse.rotation.y=angle
  g.position.y=.024*bounce+.012*Math.sin(t*2.3)
  tail.rotation.set(.295+.32*speed+.094*bounce,0,.18*Math.sin(3.72*t))
  dust?.begin()
  // Diagonal pairs take the weight in turn. Fore knees bend forward,
  // rear hocks backward. Keep the hoof level throughout ground contact.
  legs.forEach(({upper,lower,foot},i)=>{
   const phase=(cycle+(i===0||i===3?0:.5))%1
   const swing=clamp((phase-stance)/(1-stance)),span=.297*speed
   const forward=span*(phase<stance?1-2*phase/stance:2*swing*swing*(3-2*swing)-1)
   const drop=.674+.017*bounce-.185*speed*Math.sin(swing*pi)**2
   const distance=Math.hypot(drop,forward),pitch=-Math.atan2(forward,drop)
   const sign=i<2?1:-1
   const knee=pitch+sign*Math.acos(clamp((.39**2+distance**2-.362**2)/(.78*distance)))
   const ankle=pitch-sign*Math.acos(clamp((.362**2+distance**2-.39**2)/(.724*distance)))
   upper.position.y=.758+.017*bounce
   upper.rotation.x=knee;lower.rotation.x=ankle-knee;foot.rotation.x=-ankle
   if(dust&&moving&&phase<stance+.097){
    const dx=upper.position.x*size,dz=(upper.position.z+span-2*span*phase/stance)*size
    dust.dust(x+dx*Math.cos(angle)+dz*Math.sin(angle),y+.06,z+dz*Math.cos(angle)-dx*Math.sin(angle),
      phase*1.5,.13+.204*speed,i)
   }
  })
  dust?.end()
  if(lord){
   lord.pose(0,-.196,0,t,0,0,.966)
   lord.nodes.Hips.position.set(0,.588,0)
   lord.nodes.Torso.rotation.set(.066+.186*speed+.037*bounce,.023*Math.cos(t*2.18),.057*speed*Math.sin(cycle*2*pi))
   lord.head.rotation.x-=.127*speed+.036*bounce
   for(const hold of reins)hold(bounce)
   return lord
  }
 }
}
// Match the outer bridge deck in outdoors.ts, including its raised centre.
function roadHeight(z:number){
 const u=(z-24.9)/(11.76*.385/2)
 return .037+clamp((1.13-Math.abs(u))/.13)*(.136+.88*.385*Math.max(0,1-u*u))
}
export function districts(root:G){
 const wagon=rescue(root)
 const bursts:{x:number,z:number,r:number,age:number}[]=[]
 const places=settlement(root,(x,z,r=2.8)=>{bursts.push({x,z,r,age:0})})
 const wards=zones.map((_,n)=>ward(root,n)),markers=points.flatMap((_,i)=>i===11?[]:[encounter(root,i)])
 const grounds=group(root),rider=mount(grounds,true),halo=groundPulse(grounds,true)
 const pasture=group(root),horses=[mount(pasture,false),mount(pasture,false)]
 let west:ReturnType<typeof horseCamp>|undefined
 const signals=new BrushFX(root,2200)
 let heading=0
 return (s:State,t:number,dt=.016,stage?:EncounterStage,who?:string)=>{
  wagon(s.incident?.rescue?s.incident.time:-1,!!s.incident?.command)
  places(s,t,dt)
  const c=s.campaign,next=nextPoint(c)
  signals.begin()
  wards.forEach(draw=>draw(s,t,signals,stage))
  let speaker:T.Object3D|undefined
  for(const draw of markers)speaker=draw(s,t,signals,stage,who)??speaker
  for(let k=bursts.length-1;k>=0;k--){
   const b=bursts[k]
   signals.upgradeBurst(b.x,.12,b.z,b.age,b.r,0xffdf78)
   b.age+=dt
   if(b.age>=1.18)bursts.splice(k,1)
  }
  if(c.opened>=2)fire(signals,-2,4.03,47,t,.575,1.2)
  if(s.land?.seals.includes(2)||stage?.flag?.area===2||c.opened>=3)west??=horseCamp(root,mount)
  speaker=west?.(s,t,signals,stage,who)??speaker
  pasture.visible=c.opened>=8
  if(pasture.visible)horses.forEach((draw,i)=>{
   const v=t*.43+i*pi
   draw(-32+Math.cos(v)*3.46,56+Math.sin(v)*3.68,-v,t,.467)
  })
  // The checkpoint remains occupied after a failed sortie. Its map icon
  // stays interactive, and a retry sends the rider in from the gate again.
  const regroup=c.opened===3&&!c.moving&&!c.won.includes(11)&&
   Math.hypot(c.party[0]-points[11].at[0],c.party[1]-points[11].at[1])<.01
  grounds.visible=c.opened>0&&!s.incident?.rescue&&!regroup
  if(!grounds.visible){signals.end();return}
  const m=c.moving,a=stage?.rider??c.party,route=stage?stage.route:m?.to
  const b=route??(next>=0?points[next].at:a)
  const angle=!route&&a[0]===-10&&a[1]===43.2?-pi/2:a===b?.57:Math.atan2(b[0]-a[0],b[1]-a[1])
  const turn=angle-heading
  heading+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*(route?26:6)))
  if(route&&(!s.dialogue||stage?.crossing))dottedPath(signals,a,route,roadHeight)
  const travel=stage?.travel??0
  const y=roadHeight(a[1])
  halo(t,a[0],a[1],1.08,0,y+.023)
  const lord=rider(...a,heading,t,route&&(!s.dialogue||stage?.crossing)?1:0,travel,y)
  if(lord&&who==='lord'){
   speaker=lord.head
   lord.head.rotation.x+=.17*Math.sin(Math.min(pi,s.lineTime*6))
   lord.face('talk',t)
  }
  signals.end()
  return speaker
 }
}
