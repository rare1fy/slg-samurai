import {Vector3,type Group} from 'three'
import type {State} from '../game'
import {dojoRack,dojoPads,dojoOpen} from '../dojo'
import {current} from '../landRoute'
import {bake,box,cyl,group,pi,torus} from './kit'
import {interiorKit as f} from './edo-scenes/interior'
import {ease} from './hall-motion'
import {Person} from './people'

const {iron,ink,teal,ivory,oak,cedar,brass,red,indigo}=f
const point=new Vector3()
const benchX=dojoPads[0][0]-1.48,benchZ=dojoPads[0][1]
const pickup=(i:number)=>[dojoRack[0]-.92+i*.172,1.08,dojoRack[1]-1.41] as const
const drop=(i:number)=>[benchX+.84+.126*i,.987,benchZ-.43] as const

function plate(root:Group){
 const g=group(root)
 cyl(g,iron,0,0,0,.358,.113,.358,20)
 torus(g,0x929699,0,.049,0,.305,.028).rotation.x=pi/2
 cyl(g,brass,0,.062,0,.114,.036)
 cyl(g,ink,0,.082,0,.061,.012)
 cyl(g,ink,0,-.061,0,.069,.011)
 bake(g)
 return g
}
function burdens(hero:Person){
 const root=group(hero.root)
 const plates=Array.from({length:3},()=>plate(root))
 const book=group(root)
 box(book,0x632f24,0,0,0,.56,.058,.39)
 box(book,ivory,0,.04,0,.498,.031,.331)
 for(let i=0;i<6;i++)box(book,ink,.183-.062*i,.057,0,.009,.006,.165+.037*Math.sin(i),0)
 box(book,red,-.193,.058,.074,.046,.007,.048,0)
 bake(book)
 const pen=group(root)
 cyl(pen,oak,0,.18,0,.023,.335)
 cyl(pen,ink,0,.011,0,.028,.087,.003,7)
 cyl(pen,brass,0,.065,0,.027,.025)
 bake(pen)
 return {root,plates,book,pen}
}
const packs=new WeakMap<Person,ReturnType<typeof burdens>>()

// Equip the same player rig while picking up, carrying and spotting a guard.
export function dojoCare(hero:Person,s:State,t:number){
 let pack=packs.get(hero)
 if(s.land?.hall!=='dojo'||current(s)?.id!==113||!s.workTime&&!s.land?.weights){
  if(pack)pack.root.visible=false
  return
 }
 if(!pack){pack=burdens(hero);packs.set(hero,pack)}
 const {root,plates,book,pen}=pack
 const w=s.workTime,got=s.land.weights||0,adding=!!got&&w>0
 root.visible=true
 if(w>0)hero.root.rotation.y=adding?-pi/2:pi
 book.visible=pen.visible=adding&&w>.74
 const height=.94+.023*Math.sin(6*t)
 const reaching=!got?1-ease(.4,.76,w):adding?Math.sin(pi*ease(0,.73,w)):0
 hero.nodes.Torso.rotation.x+=.16*reaching
 hero.head.rotation.x+=.18+Number(book.visible)*.23
 plates.forEach((piece,i)=>{
  const f=adding?ease(.11*i,.49+.11*i,w):got?0:1-ease(.06+.11*i,.54+.11*i,w)
  piece.visible=got?i<got&&f<1:f<1
  if(!piece.visible)return
  piece.position.set(0,height+.127*i,.47)
  if(f){
   const [x,y,z]=adding?drop(i):pickup(i)
   point.set(x,y,z)
   hero.root.worldToLocal(hero.root.parent!.localToWorld(point))
   piece.position.lerp(point,f)
   piece.position.y+=Math.sin(pi*f)*(.61+i*.074)
  }
  piece.rotation.z=pi*.5*f
 })
 if(book.visible){
  book.position.set(.072,1.146,.449)
  book.rotation.x=.39
  pen.position.set(.184-.072*(w*3%5),1.22+.042*Math.sin(t*21),.437+.076*Math.cos(t*16))
  pen.rotation.set(.42,0,.58)
  hero.reach('R',point.set(0,.104,0),pen)
  hero.reach('L',point.set(.199,0,0),book)
 }else{
  for(const hand of ['R','L'] as const)hero.reach(hand,point.set(hand==='R'?-.27:.27,height,.45+.1*reaching),root)
 }
}

function structure(root:Group){
 const g=group(root)
 box(g,0x517251,-1,-.65,-2,48,.5,68,0)
 f.boards(g,0,10,30,16.4,.006)
 f.boards(g,0,-10.18,30,24.08,-.012,true)
 f.wall(g,-1,-14.18,24,2.26)
 f.screen(g,-3.2,-11.15,5.93,1.79)
 f.tatami(g,-3.2,-12.66,5.95,2.86)
 f.swordRack(g,2.47,-12.83)
 f.archive(g,1.26,-10.82)
 f.archive(g,3.58,-10.82)
 f.swordRack(g,-5.27,-9.44)
 f.swordRack(g,-1.91,-9.44)
 for(let i=0;i<8;i++)f.bamboo(g,i*2.31-9.32,-21.42,.97+.23*Math.cos(3*i))
 f.tatami(g,-2.62,-2.98,13,9.67,.018)
 for(const x of [-9.12,3.88])f.wall(g,x,-2.99,9.72,1.72,pi/2)
 f.wall(g,-2.62,-7.84,13,2.14)
 for(const x of [-8,-4,1,3])f.lantern(g,x,-7.49,1.84)
 f.wall(g,-8.24,1.85,13.52,1.64)
 f.wall(g,8.24,1.85,13.52,1.64)
 for(const x of [-1.49,1.49]){
  f.post(g,x,1.85,1.98)
  f.lantern(g,x*1.26,2.17,1.5)
 }
 f.rug(g,0,3,2.72,1.85,.017,0x893b34,brass,true)
 // The west wing is directly behind the two intake counters.
 for(let j=0;j<3;j++){
  const z=.23-j*3.26
  f.wall(g,5.89,z-1.61,4.05,1.56)
  f.screen(g,7.92,z,3.23,1.68,pi/2,true)
  f.tatami(g,4.93,z,1.45,2.64)
  box(g,indigo,4.86,.142,z+.19,1.15,.112,1.65)
  box(g,ivory,4.85,.159,z-.87,.82,.182,.38)
  f.pail(g,6.18,z-1,.73)
 }
 f.wall(g,-6.62,6.24,8.78,1.52,pi/2)
 f.swordRack(g,-5.71,3.77,pi/2)
 f.wall(g,6.13,9.52,8.7,1.54,pi/2)
 f.wall(g,1.24,13.88,9.84,1.57)
 f.tatami(g,-2.89,10.67,5.49,5.84)
 f.screen(g,-2.89,7.82,5.49,1.54)
 bake(g)
 const door=group(root)
 f.wall(door,0,1.85,2.94,1.64)
 f.crest(door,0,1.02,1.99,.43,brass,red)
 bake(door)
 return door
}

function seal(root:Group,x:number,z:number,w:number,yaw:number,count:number){
 const g=group(root,x,0,z,yaw)
 for(let i=0;i<count;i++){
  const rail=group(g,(i-(count-1)*.5)*w/count),r=w/count*.47
  for(const sign of [-1,1]){
   cyl(rail,iron,sign*r,.1,0,.231,.173,.272,8)
   cyl(rail,ink,sign*r,.75,0,.091,1.27,.119,8)
   cyl(rail,brass,sign*r,1.31,0,.115,.099,.113,8)
   box(rail,brass,sign*r*.5,1.12,0,r,.101,.105).rotation.z=sign*.115
   box(rail,red,sign*.28,.72,.04,.46,.1,.049).rotation.z=sign*.82
  }
  box(rail,red,0,.83,.021,1.04,.68,.082)
  for(const y of [.48,1.16])box(rail,oak,0,y,.03,1.15,.08,.13)
  for(const sign of [-1,1])box(rail,ivory,0,.83,.09,.109,.76,.041).rotation.z=sign*.76
 }
 bake(g);return g
}

function rack(root:Group){
 const frame=group(root,dojoRack[0],0,dojoRack[1]-1.41)
 for(const side of [-1,1]){
  box(frame,cedar,side*1.19,.64,0,.12,1.26,.46)
  box(frame,iron,side*1.19,.111,0,.27,.148,.82)
  box(frame,brass,side*1.19,1.25,0,.144,.081,.49)
 }
 for(const y of [.412,1.08])cyl(frame,iron,0,y,0,.053,2.61).rotation.z=pi/2
 for(let i=0;i<11;i++){
  for(const high of [false,true]){
   if(high&&i<3)continue
   const x=-.92+.182*i,y=high?1.08:.414
   const color=high&&i>5?[iron,indigo,red,brass,iron][i-6]:iron
   cyl(frame,color,x,y,0,high?.326:.272,.144,high?.326:.272).rotation.z=pi/2
   cyl(frame,ink,x+.052,y,0,high?.337:.283,.028,high?.337:.283).rotation.z=pi/2
  }
 }
 bake(frame)
 return Array.from({length:3},(_,i)=>{
  const p=plate(root)
  p.position.set(...pickup(i));p.rotation.z=pi/2
  return p
 })
}

function bench(root:Group,x:number,z:number,index:number){
 const room=group(root,x,0,z),g=group(room)
 f.rug(g,0,0,2.16,3.29,.048,teal,brass)
 for(const side of [-1,1]){
  box(g,iron,0,.14,side*.96,1.19,.129,.19)
  box(g,oak,0,.28,side*.96,.189,.315,.172)
  box(g,iron,side*.658,.624,-.53,.103,1.08,.106)
  box(g,brass,side*.658,1.06,-.53,.137,.131,.153)
  box(g,iron,side*.658,.144,-.53,.227,.122,.621)
 }
 box(g,cedar,0,.351,0,.73,.133,2.39)
 box(g,indigo,0,.443,0,.69,.112,2.33)
 bake(g)
 const bar=group(room,0,.987,-.43)
 const rod=group(bar)
 cyl(rod,0xbec3bf,0,0,0,.052,2.53).rotation.z=pi/2
 for(const sign of [-1,1]){
  cyl(rod,brass,sign*.74,0,0,.106,.067).rotation.z=pi/2
  cyl(rod,iron,sign*.84,0,0,.224,.13).rotation.z=pi/2
 }
 bake(rod)
 const added=Array.from({length:3},(_,i)=>{
  const p=plate(bar)
  p.position.x=drop(i)[0]-benchX;p.rotation.z=pi/2
  return p
 })
 const balance=group(bar)
 for(const i of [0,1,2])cyl(balance,iron,-.84-.126*i,0,0,.359,.114).rotation.z=pi/2
 bake(balance)
 const men=Array.from({length:index?1:2},(_,i)=>{
  const a=new Person(room,index===2?'168':i?'152':'147',1,.63*i)
  if(a.spear)a.spear.visible=false
  for(const child of a.root.children)if(child.type==='Mesh')child.visible=false
  return a
 })
 return (s:State,t:number)=>{
  room.visible=dojoOpen(s,index)
  if(!room.visible)return
  const who=(s.land?.trained[index]??0)%men.length
  const work=current(s)?.id===[113,306,307][index]&&(index||s.land?.weights)?s.workTime:0
  const lift=Math.sin(pi*ease(.74,3.19,work)*3)**2
  bar.position.y=.987+.331*lift
  bar.position.z=-.43-.094*lift
  added.forEach((p,i)=>p.visible=work>=.49+.11*i)
  balance.visible=work>=.7
  for(const [i,man] of men.entries())man.root.visible=i===who
  const man=men[who]
  man.pose(0,.708,0,t,0,0,.693,work?'battle':'idle')
  man.rig.rotation.x=-pi/2
  const n=man.nodes
  n.Hips.position.set(0,.75,0)
  n.Torso.rotation.set(.075+.044*lift,0,0)
  man.head.rotation.set(.17+.092*lift,0,0)
  for(const side of ['R','L'] as const){
   const sign=side==='L'?1:-1
   n['Leg_'+side].rotation.set(-.8,0,.322*sign)
   n['Shin_'+side].rotation.set(1.72,0,0)
   man.reach(side,point.set(.427*sign,0,0),bar)
  }
 }
}

export function dojoStage(root:Group){
 const door=structure(root),equipment=group(root)
 const rear=seal(equipment,-.78,-3.76,9.21,0,2)
 const west=seal(equipment,-5.42,-.95,5.64,pi/2,2)
 const stock=rack(equipment)
 const benches=[bench(equipment,benchX,benchZ,0),bench(equipment,0,-5.57,1),bench(equipment,-6.45,-.9,2)]
 const elder=new Person(root,'139',1.02,.63),envoy=new Person(root,'140',1,.29)
 elder.head.name='dojo-elder';envoy.head.name='dojo-envoy'
 return (s:State,t:number)=>{
  const open=dojoOpen(s,0)
  door.visible=!open;equipment.visible=open
  elder.root.visible=s.dialogue==='coach'||s.dialogue==='teacher'
  envoy.root.visible=s.dialogue==='teacher'
  if(elder.root.visible){
   elder.pose(-1.29,2.92,1.37,t)
   if(s.line===0)elder.reply(s.lineTime)
  }
  if(envoy.root.visible){
   envoy.pose(-.74,.64,-1.29,t)
   if(s.line===1)envoy.reply(s.lineTime)
  }
  if(!open)return
  rear.visible=!dojoOpen(s,1);west.visible=!dojoOpen(s,2)
  stock.forEach((p,i)=>p.visible=current(s)?.id!==113||!s.land?.weights&&s.workTime<=.06+i*.11)
  for(const update of benches)update(s,t)
 }
}
