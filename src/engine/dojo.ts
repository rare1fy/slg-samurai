import {Vector3,type Group} from 'three'
import type {State} from '../game'
import {along,distance,type Point} from '../design'
import {dojoOpen,dojoDrillTime,dojoHits,dojoRackFill,bladeTime,dojoChangeAge,dojoChangeTime} from '../dojo'
import {current} from '../landRoute'
import {bake,box,cyl,group,pi} from './kit'
import {interiorKit as f} from './edo-scenes/interior'
import {ease} from './hall-motion'
import {Person} from './people'
import {BrushFX} from './brush-fx'
import {GroundedStride} from './grounded-stride'
import {drillPair,rollCall} from './dojo-formation'
import {makeSwordsman} from './dojo-swordsman'
import {pickup,drop,roll,setAt,takeAt,standX,standZ,strawRack,targets} from './dojo-straw'

const {ink,ivory,oak,cedar,brass,red}=f
const point=new Vector3()
export const dojoClerk:Point=[-1.73,3.03]
// Coordinates in the dojo frame. The magistrate enters through the main
// gate and follows the clerk past both occupied desks, then turns west.
const clerkRoute:Point[]=[
 [13.093,19.95],[13.093,18.32],[12.67,17.3],[10.78,15.16],
 [9.41,14.37],[5.94,14.37],[5.2,13.72],[5.2,5.22],
 [4.54,4.54],[.2,4.54],[-1.22,4.05],dojoClerk
]
const routeLength=(p:Point[])=>p.slice(1).reduce((d,v,i)=>d+distance(p[i],v),0)
const clerkDistance=routeLength(clerkRoute),clerkSpeed=4.18

function burdens(hero:Person){
 const root=group(hero.root)
 const rolls=Array.from({length:3},()=>roll(root))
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
 return {root,rolls,book,pen}
}
const packs=new WeakMap<Person,ReturnType<typeof burdens>>()

// Equip the same player rig while picking up, carrying and recording the drills.
export function dojoCare(hero:Person,s:State,t:number){
 let pack=packs.get(hero)
 if(s.land?.hall!=='dojo'||current(s)?.id!==113||!s.workTime&&!s.land?.weights){
  if(pack)pack.root.visible=false
  return
 }
 if(!pack){pack=burdens(hero);packs.set(hero,pack)}
 const {root,rolls,book,pen}=pack
 const w=s.workTime,got=s.land.weights||0,adding=!!got&&w>0
 root.visible=true
 if(w>0)hero.root.rotation.y=adding?-pi/2:pi
 book.visible=pen.visible=adding&&w>.74
 const height=.95+.023*Math.sin(6*t)
 const reaching=!got?1-ease(.31,.605,w-dojoRackFill):adding?Math.sin(pi*ease(0,.73,w)):0
 hero.nodes.Torso.rotation.x+=.16*reaching
 const mark=book.visible?dojoHits.reduce((amount,hit)=>amount+ease(hit,hit+.14,w)*(1-ease(hit+.27,hit+.42,w)),0):0
 hero.head.rotation.x+=.13+.31*mark
 hero.head.rotation.y+=book.visible?.24*(1-mark):0
 rolls.forEach((piece,i)=>{
  const f=adding?ease(.11*i,setAt(i),w):got?0:1-ease(takeAt(i),takeAt(i)+.4,w)
  piece.visible=got?i<got&&f<1:f<1
  if(!piece.visible)return
  // The two lower rolls sit across both forearms. The third rests in their groove.
  piece.position.set(0,height+(i===2?.305:0),[.34,.69,.515][i])
  if(f){
   const [x,y,z]=adding?drop(i):pickup(i)
   point.set(x,y,z)
   hero.root.worldToLocal(hero.root.parent!.localToWorld(point))
   piece.position.lerp(point,f)
   piece.position.y+=Math.sin(pi*f)*(.61+i*.074)
  }
  piece.rotation.z=-pi*.5*(1-f)
 })
 if(book.visible){
  book.position.set(.072,1.146,.449)
  book.rotation.x=.39
  pen.position.set(.18-.072*dojoHits.filter(hit=>w>=hit).length,1.27-.048*mark,.437+.071*mark*Math.cos(t*16))
  pen.rotation.set(.42,0,.58)
  hero.reach('R',point.set(0,.104,0),pen)
  hero.reach('L',point.set(.199,0,0),book)
 }else{
  for(const hand of ['R','L'] as const)hero.reach(hand,point.set(hand==='R'?-.33:.33,height-.118,.49+.08*reaching),root)
 }
}

// The cell wall steps west at the court. Fill the visible floor up to
// that corner, then follow the court wall back to the workshop partition.
function northGallery(g:Group){
 const west=-9.12,cells=3.88,court=2.867
 const near=-7.84,corner=-13.87,far=-26.803
 f.boards(g,(west+cells)/2,(near+corner)/2,cells-west,near-corner,.026)
 f.boards(g,(west+court)/2,(corner+far)/2,court-west,corner-far,.026)
 f.wall(g,west,(1.85+far)/2,1.85-far,1.72,pi/2)
 f.wall(g,(west+court)/2,far,court-west,2.14)
 // A low equipment shelf along the return, clear of the training mats.
 f.wall(g,.12,corner,5.49,1.16,0,false)
 f.swordRack(g,-1.34,corner+.48)
 f.supply(g,1.59,corner+.62)
 f.bamboo(g,3.04,-10.19,.86)
}

function structure(root:Group){
 const g=group(root)
 northGallery(g)
 // The east wall is the western wall of the three original cells. The
 // shared lobby already provides the floor south of the sliding door.
 f.boards(g,-2.62,-2.995,13,9.69,-.012,true)
 f.tatami(g,-2.62,-2.995,13,9.69,.018)
 f.wall(g,-2.62,-7.84,13,2.14)
 for(const x of [-8,-4,1,3])f.lantern(g,x,-7.49,1.84)
 f.wall(g,-5.305,1.85,7.63,1.64)
 f.wall(g,2.685,1.85,2.39,1.64)
 for(const x of [-1.49,1.49])f.lantern(g,x*1.26,2.17,1.5)
 f.rug(g,0,3,2.72,1.85,.035,0x893b34,brass,true)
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
  const hemp=0xcfaa70,span=r-.53
  for(const sign of [-1,1]){
   box(rail,oak,sign*r,.1,0,.295,.174,.51,.02)
   box(rail,cedar,sign*r,.75,0,.174,1.27,.169,.012)
   for(const y of [1.21,1.28])cyl(rail,hemp,sign*r,y,0,.139,.063,.139,8)
   cyl(rail,hemp,sign*(.53+span*.5),1.22,0,.053,Math.hypot(span,.12),.053,8).rotation.z=-pi/2+sign*Math.atan2(.12,span)
  }
  box(rail,red,0,.83,.021,1.04,.68,.052,0)
  for(const y of [.48,1.16])cyl(rail,oak,0,y,.03,.052,1.2,.052,8).rotation.z=pi/2
  for(const sign of [-1,1]){
   cyl(rail,hemp,sign*.537,1.16,.03,.071,.065,.071,8).rotation.z=pi/2
   box(rail,0x8b3028,sign*.479,.82,.052,.057,.61,.013,0)
   box(rail,ivory,0,.83,.057,.109,.76,.019,0).rotation.z=sign*.76
  }
 }
 bake(g);return g
}

// Two lanes share the threshold. The returning guard turns south between
// the desks and the release counter, the next one approaches from the east.
// The rigs are parented to the first cutting mat.
const lane=(path:Point[]):Point[]=>path.map(([x,z])=>[x-standX,z-standZ])
const leaving=lane([
 [standX,standZ+.68],[-3.89,-.08],[-3.83,.48],[-1.05,1.02],
 [-.59,1.49],[-.62,3.3],[.36,4.85],[1.26,5.29],[4.51,5.29],[5.2,6.11],[5.2,14.3]
])
const entering=lane([
 [6.2,4.54],[1.43,4.54],[.68,4.03],[.67,2.16],[.49,1.27],
 [-.34,.85],[-2.55,.41],[standX,standZ+.68]
])
const leaveLength=routeLength(leaving),enterLength=routeLength(entering)

function cuttingMat(root:Group,x:number,z:number,index:number){
 const room=group(root,x,0,z),glow=new BrushFX(room,140)
 const display=targets(room)
 const team=Array.from({length:index?1:3},(_,i)=>{
  const man=new Person(room,index===2?'168':`watch-${index===1?rollCall[3]:drillPair[i]??rollCall[2]}`,1,.63*i)
  if(man.spear)man.spear.visible=false
  return {man,pose:makeSwordsman(man),feet:new GroundedStride(man)}
 })
 return (s:State,t:number)=>{
  room.visible=dojoOpen(s,index)
  if(!room.visible)return
  const trained=s.land?.trained[index]??0
  const age=index?Infinity:dojoChangeAge(s),who=Math.min(trained,team.length-1)
  const active=current(s)?.id===[113,306,307][index]&&(index||s.land?.weights)
  const work=active?s.workTime*(index?dojoDrillTime/2.5:1):0
  display(age<.42?dojoDrillTime+age:work,age<.42?age:0)
  glow.begin()
  for(const [i,{man,pose,feet}] of team.entries()){
   const exiting=i===who-1&&age<.5+leaveLength/4.25
   man.root.visible=i===who||exiting
   if(!man.root.visible){feet.reset();continue}
   const next=!exiting&&age<dojoChangeTime
   if(!exiting&&!next){
    pose.sword.visible=true
    pose(t,bladeTime(work))
    continue
   }
   const path=exiting?leaving:entering,len=exiting?leaveLength:enterLength
   const u=exiting?Math.min(1,Math.max(0,age-.5)*4.25/len):Math.min(1,age/(dojoChangeTime-.24))
   const [px,pz]=along(path,u),[ax,az]=along(path,Math.max(0,u-.031)),[bx,bz]=along(path,Math.min(1,u+.031))
   const yaw=Math.atan2(bx-ax,bz-az)
   const turn=exiting?ease(.02,.38,age):1-ease(.91,1,u)
   const facing=pi+turn*Math.atan2(Math.sin(yaw-pi),Math.cos(yaw-pi))
   pose.sword.visible=false
   man.pose(px,pz,facing,t,u>0&&u<1?1:0,0,.085,'idle',u*len)
   feet.update(t)
   if(exiting&&age<.72){
    const power=1-ease(.32,.72,age)
    glow.wash(px,.111,pz,.78,.72,0xffc651,power,4,0)
    glow.arc(px,.116,pz,.44+.21*age,.09,0,2*pi,0xffef9c,power)
    for(let j=0;j<9;j++){
     const a=j*2.4
     glow.stroke(px+.4*Math.cos(a),.12+age*(.65+j*.14),pz+.38*Math.sin(a),.015,.28,0,.026,0xffffcc,0xffcd54,power)
    }
   }
  }
  glow.end()
 }
}

export function dojoStage(root:Group){
 const door=structure(root),equipment=group(root)
 const rear=seal(equipment,-.78,-3.76,9.21,0,2)
 const west=seal(equipment,-5.42,-.95,5.64,pi/2,2)
 const stock=strawRack(equipment)
 const mats=[cuttingMat(equipment,standX,standZ,0),cuttingMat(equipment,0,-5.57,1),cuttingMat(equipment,-6.45,-.9,2)]
 const elder=new Person(root,'139',1.02,.63),envoy=new Person(root,'140',1,.29)
 const clerkFeet=new GroundedStride(elder)
 elder.head.name='dojo-elder';envoy.head.name='dojo-envoy'
 let clerkStart:number|undefined
 return (s:State,t:number)=>{
  const open=dojoOpen(s,0)
  door.visible=!open;equipment.visible=open
  // The clerk from the gate conversation leads the player back inside.
  // He walks on the far side of the aisle and leaves the desks clear.
  const arriving=!open&&s.land?.hall==='dojo'&&current(s)?.id===112&&s.dialogue!=='drill'
  if(arriving)clerkStart??=s.wingPos[1]<5.5?t-clerkDistance/clerkSpeed:t
  else clerkStart=undefined
  elder.root.visible=arriving||!!s.land?.briefing||s.dialogue==='coach'||s.dialogue==='teacher'
  envoy.root.visible=s.dialogue==='teacher'
  if(elder.root.visible&&!envoy.root.visible){
   // Turn to face the player beside the door and stay there for the briefing.
   const travel=clerkStart===undefined?clerkDistance+.9:(t-clerkStart)*clerkSpeed
   const d=Math.min(clerkDistance,travel)
   const [x,z]=along(clerkRoute,d/clerkDistance)
   const [ax,az]=along(clerkRoute,(d-.23)/clerkDistance)
   const [bx,bz]=along(clerkRoute,(d+.23)/clerkDistance)
   const turn=ease(clerkDistance,clerkDistance+.9,travel)
   const yaw=Math.atan2(bx-ax,bz-az)
   const face=Math.atan2(s.wingPos[0]-x,s.wingPos[1]-z)
   const floor=.051-.069*ease(18.3,18.74,z)
   elder.pose(x,z,yaw+turn*Math.atan2(Math.sin(face-yaw),Math.cos(face-yaw)),t,d<clerkDistance?1:0,0,floor,'idle',d)
   clerkFeet.update(t)
   if((s.dialogue==='dojoOpen'||s.dialogue==='coach')&&s.line===0)elder.reply(s.lineTime)
  }else if(elder.root.visible){
   clerkFeet.reset()
   elder.pose(-1.29,2.92,1.37,t)
   if(s.line===0)elder.reply(s.lineTime)
  }
  if(envoy.root.visible){
   envoy.pose(-.74,.64,-1.29,t)
   if(s.line===1)envoy.reply(s.lineTime)
  }
  if(!open)return
  rear.visible=!dojoOpen(s,1);west.visible=!dojoOpen(s,2)
  stock.forEach((p,i)=>p.visible=current(s)?.id!==113||!s.land?.weights&&s.workTime<=takeAt(i))
  for(const update of mats)update(s,t)
 }
}
