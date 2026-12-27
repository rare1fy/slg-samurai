import {buildHorse} from './horse'
import * as T from 'three'
import {buildings,horseCampAt,points} from '../campaign'
import type {State} from '../game'
import {Person,type Role} from './people'
import {box,cyl,group,shade} from './kit'
import {Carpenter,pi,ink,beam,wood,cedar,red,gold,paper,blue,sides,ease,clamp} from './edo-scenes/joinery'
import {cart} from './edo-scenes/procession'
import type {EncounterStage} from './encounter-stage'
import type {BrushFX} from './brush-fx'
import {fire} from './fire'

type G=T.Group
type Mount=(parent:G,rider:boolean|Role,coat?:number,size?:number)=>
 (x:number,z:number,angle:number,t:number,speed:number,travel?:number,y?:number)=>Person|undefined

// The front of each permanent stable faces the paddock (-X). Keep the roof
// ridge beneath the same building marker and the ground at hoof height.
function stable(parent:G,i:number){
 const [x,z]=horseCampAt[i],g=group(parent,x,.026,z,-pi/2),b=new Carpenter(362+i)
 const cloth=i?blue:red,bays=i?3:2
 // The inn keeper is stationed at (1.385,38.08). Set the north rear wall
 // inside x=.96, with the original interaction anchor still under the eaves.
 if(i){g.scale.set(.972,1,.77);g.position.set(x-.725,.026,z+.05)}
 b.roof(3.98,2.98,2.04,.73,1,true)
 b.box(wood,0,.85,-1.27,3.76,1.7,.14)
 for(let j=0;j<=bays;j++){
  const at=3.72*(j/bays-.5)
  for(const side of sides){
   b.box(beam,at,.971,side*1.07,.138,1.96,.144)
   b.box(ink,at,.123,side*1.07,.203,.246,.205)
   b.box(gold,at,1.54,side*1.07,.154,.072,.156)
  }
  for(const y of [.28,.53,.78])b.box(wood,at,y,0,.109,.136,2.14)
  if(j===bays)continue
  const u=at+1.86/bays
  b.box(cloth,u,1.782,1.123,3.72/bays-.084,.212,.057)
  b.crest(u,1.781,1.161,.099)
  b.box(0xa78951,u,.005,0,3.72/bays-.105,.014,1.82)
 }
 b.box(beam,0,1.882,1.08,3.89,.158,.218)
 for(const s of sides){
  b.box(paper,s*1.86,1.31,0,.068,.884,2.03)
  for(const d of [-.5,0,.5])b.box(beam,s*1.897,1.29,d,.048,.85,.045)
  b.lantern(s*1.852,1.416,1.257,.143)
 }
 if(!i)b.banner(1.81,1.55,-.24,red,.64)
 b.flush(g,i?'军马厩 · 北舍':'军马厩 · 南舍')
 shade(g,0,0,4.82,3.47,.018,.44)
}

function paddock(root:G){
 const b=new Carpenter(416)
 // Leave the southeast side open for both grooms and the adjacent chest.
 b.fence([-8.96,0,37.55],[-2.47,0,37.55],5,.708)
 b.fence([-8.96,0,37.55],[-8.96,0,41.15],3,.708)
 b.fence([-8.96,0,41.15],[-6.38,0,41.15],2,.68)
 for(const z of [38.22,39.41,40.58]){
  b.box(beam,-8.59,.21,z,.46,.41,1.11)
  b.box(cedar,-8.59,.427,z,.492,.09,1.14)
  for(let j=-1;j<=1;j++)b.ball(0xc4994d,-8.59,.487,z+j*.302,.199,.161,.208,true)
 }
 b.flush(root,'马场 · 栏木与草槽')
}

// The wagon and the workers occupy one short strip of the unopened ward.
// Their hands follow the shafts of their picks through the impact.
function roadWorks(root:G,mount:Mount){
 const [roadX,roadZ]=points[11].at
 const g=group(root,roadX,0,roadZ),b=new Carpenter(493)
 const wagon=cart(g,false)
 wagon.body.rotation.y=pi/2
 wagon.body.scale.setScalar(.84)
 shade(g,0,0,4.66,2.6,.035,.6)
 const horse=mount(g,false,0x75432b,.641)
 for(const d of sides)for(let i=0;i<3;i++)b.box(cedar,-1.17+i*.6,.083,d*1.835,.53,.117,.165)
 // A low, portable timber barricade on the work apron. Its legs stay
 // inside the timber pile and clear of the labourer's pick to the west.
 b.at(0,.027,2.4,0,()=>{
  const rope=0xc49a63
  for(const x of [-.783,.783]){
   for(const d of sides){
    b.bar(wood,[x+d*.042,.025,-d*.37],[x+d*.042,.914,d*.36],.084)
    b.bar(cedar,[x+d*.042,.878,d*.33],[x+d*.042,.962,d*.399],.081)
   }
   for(const y of [.435,.507])b.rod(rope,x,y,0,.178,.059)
  }
  b.bar(beam,[-1.08,.48,0],[1.08,.48,0],.101)
  for(const d of sides)b.bar(cedar,[d*1.077,.48,0],[d*1.108,.48,0],.098)
  for(let i=-1;i<=1;i++){
   const x=.384*i,top=i===0?.97:.889
   b.bar(wood,[x,.072,-.149],[x,top,.315],.07)
   b.bar(0xdcb583,[x,top,.315],[x,top+.097,.364],.053)
   b.rod(rope,x,.487,.09,.106,.132)
  }
 })
 shade(g,0,2.4,2.77,1.07,.039,.51)
 b.tub(.87,.024,-1.397,.256)
 for(let j=0;j<10;j++)b.ball(0x897668,-2.02+Math.sin(j*2.33)*.51,.073,-.629+Math.cos(j*2.45)*.45,.19,.112,.23,true)
 b.flush(g,'西关 · 修路车队')
 const hands=[[-2.33,1.12,-.53],[-1.29,-2.09,-1.16],[-2.57,-.66,-.64],[.64,-2.43,1.65],[-1.83,2.39,-1.64]].map(([x,z,yaw],i)=>{
  const hand=new Person(g,(['103','107','111','126','165'] as Role[])[i],i===3?.811:.675,i)
  const gripL=new T.Vector3(0,.069,0),gripR=new T.Vector3(0,-.215,0)
  const shaft=group(g,x,0,z,yaw),pick=group(shaft,0,.719,.36)
  const sword=group(hand.grip.R)
  b.rod(ink,0,0,0,.055,.471)
  b.rod(gold,0,.215,0,.147,.068)
  b.box(0xe0e9ed,0,.867,0,.11,1.262,.045)
  b.box(0x829aab,-.046,.867,0,.057,1.262,.051)
  b.box(0xdce8ef,.038,1.501,0,.078,.15,.045,0,-.52)
  b.flush(sword,'藏刀')
  if(i!==3){
   b.rod(wood,0,.12,0,.03,.986)
   b.box(ink,0,.61,0,.083,.123,.469)
   b.flush(pick,'修路 · 镐')
  }
  return (t:number,fx:BrushFX,ready:boolean,s:State,speaking:boolean)=>{
   const readyPose=ready?ease(i*.06,.36+i*.06,drawAge):0
   const facing=Math.atan2(4.48-x,.47-z),turn=Math.atan2(Math.sin(facing-yaw),Math.cos(facing-yaw))
   hand.pose(x,z,yaw+turn*readyPose,t,0,0,.041,ready?'battle':'idle')
   shaft.visible=!ready;sword.visible=ready
   if(ready){
    hand.plant(.128,-.131,.698-.064*readyPose,.067,.028)
    hand.nodes.Torso.rotation.set(.126,-.25,.021*Math.sin(t*3))
    hand.nodes.Arm_R.rotation.x=-1.08*readyPose
    hand.nodes.Forearm_R.rotation.x=-.67-.19*readyPose
    sword.rotation.z=-.53+.29*readyPose
    hand.nodes.Arm_L.rotation.x=-.43
    hand.nodes.Forearm_L.rotation.x=-1.05
    return
   }
   if(i===3){
    if(speaking){
     hand.reply(s.lineTime)
     hand.nodes.Arm_R.rotation.x=-1.13+.36*Math.sin(s.lineTime*6)
     return hand.head
    }
    hand.head.rotation.y+=.54*Math.sin(t*1.61);return
   }
   const beat=(t*.737+i*.327)%1,strike=ease(.43,.61,beat)-ease(.69,1,beat)
   hand.plant(.144,-.105,.665-.113*strike,.082,.09)
   hand.nodes.Torso.rotation.x=.16+.47*strike
   pick.position.y=.696-.247*strike
   pick.rotation.x=.55+1.63*strike-.34*Math.sin(pi*beat)
   hand.reach('L',gripL,pick)
   hand.reach('R',gripR,pick)
   if(beat>.59&&beat<.8)fx.dust(x+roadX+.876*Math.sin(yaw),.116,z+roadZ+.876*Math.cos(yaw),(beat-.59)*3,.29,i)
  }
 })
 let drewAt:number|undefined,drawAge=0
 return (show:boolean,t:number,fx:BrushFX,s:State,speaking:boolean)=>{
  g.visible=show
  if(!show)return
  const ready=s.campaign.opened===3&&!s.dialogue&&s.seen.includes('p3-0')
  drewAt=ready?drewAt??t:undefined
  drawAge=t-(drewAt??t)
  horse(2.22,0,pi/2,t,0)
  fx.wash(roadX,.026,roadZ,5.61,4.01,0xb26b43,.82,.38,0)
  fx.wash(roadX-1.64,.031,roadZ-1.47,3.17,2.12,0x965740,.68,.28,0)
  let voice:T.Object3D|undefined
  for(const work of hands)voice=work(t,fx,ready,s,speaking)??voice
  return voice
 }
}

// Sample by distance along a fixed spline. Starting and stopping the camera
// cannot change the foot phase, including during a large frame-time jump.
function trail(path:number[][]){
 const spline=new T.CatmullRomCurve3(path.map(([x,z,y=.033])=>new T.Vector3(x,y,z)))
 const length=spline.getLength(),point=new T.Vector3(),dir=new T.Vector3()
 return (progress:number)=>{
  const u=clamp(progress)
  spline.getPointAt(u,point)
  spline.getTangentAt(u,dir)
  return {x:point.x,z:point.z,y:point.y,heading:Math.atan2(dir.x,dir.z),travel:length*u}
 }
}
// A single segmented cord, from the near cheek ring to the groom's moving
// hand and then the hitch. The curve slackens as the horse settles.
function leadRope(root:G){
 const links=8,up=new T.Vector3(0,1,0),a=new T.Vector3(),b=new T.Vector3(),delta=new T.Vector3(),pose=new T.Object3D()
 const cord=new T.InstancedMesh(new T.CylinderGeometry(.023,.023,1,6),new T.MeshLambertMaterial({color:0xd99e58}),links)
 cord.frustumCulled=false;cord.name='引马缰';root.add(cord)
 return (from:T.Vector3,to:T.Vector3,slack:number)=>{
  a.copy(from)
  for(let j=0;j<links;j++){
   const u=(j+1)/links
   b.lerpVectors(from,to,u);b.y-=4*slack*u*(1-u)
   delta.subVectors(b,a)
   pose.position.lerpVectors(a,b,.5)
   pose.scale.y=delta.length()+.01
   pose.quaternion.setFromUnitVectors(up,delta.normalize())
   pose.updateMatrix();cord.setMatrixAt(j,pose.matrix)
   a.copy(b)
  }
  cord.instanceMatrix.needsUpdate=true
 }
}

// Distance, facing and the ankle phase use the same ground path. Ease only
// the first and last part of the stride, without sliding along the rail.
function passage(path:number[][],start:number,end:number){
 const sample=trail(path),r=.132
 return (age:number)=>{
  const u=clamp((age-start)/(end-start))
  const ramp=(v:number)=>v*v/(2*r)
  const p=u<r?ramp(u):u>1-r?1-r-ramp(1-u):u-r/2
  return {...sample(p/(1-r)),speed:ease(0,r,u)*(1-ease(1-r,1,u))}
 }
}

// Same pivots and head as the mounted actor. A groom holds the actual
// cheek ring, including during the turn toward the hitching post.
function campHorse(root:G,coat:number,size:number,j:number,cloth?:number){
 const horse=group(root),barrel=group(horse),mane=[0x301e20,0x664132,0x231c24,0x6d5242][j%4]
 horse.name='军马';horse.userData.noCut=true
 const scale=size*1.146
 horse.scale.setScalar(scale)
 const rig=buildHorse(horse,barrel,{coat,mane,cloth,seed:j})
 shade(horse,0,0,1.56,2.92,.021,.54)
 return (a:ReturnType<ReturnType<typeof passage>>,t:number,look:number,nod:number,bit?:T.Vector3)=>{
  const {x,y,z,heading,speed,travel}=a,stance=.51,cycle=travel*stance/(.614*scale)
  horse.position.set(x,y,z);horse.rotation.y=heading
  rig.stride(t,cycle,speed,stance,.307*speed,look,nod)
  if(bit)rig.bit(bit,1,root)
 }
}
function leadHorse(root:G,j:number){
 const role=buildings[13+j].staff.role,guide=new Person(root,role,.66,j)
 if(guide.spear)guide.spear.visible=false
 const size=j?.623:.655,draw=campHorse(root,j?0xd9c6a7:0x723729,size,j+6,j?blue:red)
 const z0=horseCampAt[0][1]+(j?.93:-.93),x=j?-3.53:-4.87,z=j?43.68:41.84
 const stop=4.15+j*.32,walk=passage([[-.72,z0],[-1.36,z0],[x+.68,z],[x,z]],.39+j*.24,stop)
 // Reach the near rim of the brass band, not the centre of the post.
 const postZ=z+.105,knot=new T.Vector3(x-1.26,.794,postZ+.09),tip=new T.Vector3(),hand=new T.Vector3(),aim=new T.Vector3()
 const tie=leadRope(root),b=new Carpenter(526+j)
 b.box(wood,knot.x,.433,postZ,.127,.865,.127)
 b.box(beam,knot.x,.876,postZ,.185,.103,.185)
 b.rod(gold,knot.x,knot.y,postZ,.104,.089)
 b.flush(root,'军马厩 · 拴马桩')
 return (t:number,age:number)=>{
  const a=walk(age),u=age-stop,turn=ease(-.18,.51,u),tied=ease(.52,.84,u),rest=ease(.98,1.41,u)
  draw(a,t,-.166+.16*turn+.055*Math.sin(t+j),.13+.196*turn+.03*rest,tip)
  // Shorten the last strides. Step clear only after the rope is on the post.
  const approach=ease(-2,0,u),back=Math.sin(rest*pi)
  const gx=a.x-1.878+.418*approach+.175*rest,gz=a.z+.547+.337*rest
  const facing=-pi/2-.294*(1-turn)-turn*1.93+rest*.366
  guide.pose(gx,gz,facing,t,a.speed*.73+.48*back,0,a.y,'idle',a.travel-.418*approach-.38*rest)
  guide.nodes.Torso.rotation.x+=.241*(turn-rest)
  guide.head.rotation.x+=.253*(turn-rest)
  guide.head.rotation.y+=.23*rest*Math.sin(t*1.8+j)
  guide.nodes.Forearm_L.rotation.x-=.62*(turn-rest)
  aim.set(gx+.373,.651+.041*a.speed*Math.sin(9*t),gz-.123)
  aim.lerp(knot,turn)
  root.worldToLocal(guide.grip.R.getWorldPosition(hand))
  guide.reach('R',aim.lerp(hand,rest),root)
  root.worldToLocal(guide.grip.R.getWorldPosition(hand))
  tie(tip,hand.lerp(knot,tied),.086+.046*tied)
 }
}

function leadIntoCamp(root:G){
 const coats=[0x8a442b,0xdfba8d,0x514043,0xc9ac8b,0x61382b,0xa65d34]
 const herd=coats.map((coat,j)=>{
  const lane=j%3,behind=j>=3
  const z=horseCampAt[1][1]+.05+(lane-1)*1.205
  const x=behind?[-5.13,-5.4,-4.84][lane]:-7.394-.027*lane
  const draw=campHorse(root,coat,.583+.021*(j%4),j)
  const from=behind?-.11:-1.877,start=.33+.17*lane+(behind?.49:0),stop=2.92+.189*lane+(behind?.95:0)
  const walk=passage([[from,z],[-2.39,z],[-3.29,z+.115*Math.sin(1.98*j)],[x+.93,z+.185],[x,z+.043]],start,stop)
  const turn=[.51,.32,.21,.56,-.33,.76][j],graze=[.982,.21,.961,.08,.14,.03][j]
  return (t:number,age:number,fx:BrushFX)=>{
   const a=walk(age),free=ease(.12,-1.38,a.x),rest=ease(-.21,.9,age-stop)
   draw(a,t,-.371*free+turn*rest+.054*Math.sin(t*1.77+j*4),.15*(1-free)+graze*rest)
   if(a.speed>.2)fx.dust(a.x+.39,.082,a.z,(a.travel*.59)%1,.177*a.speed,j)
  }
 })
 const handlers=[leadHorse(root,0),leadHorse(root,1)]
 const pit=group(root,-2.35,.03,44.87),b=new Carpenter(375)
 for(let j=0;j<9;j++)b.ball(0x827569,Math.sin(j*.698)*.42,.073,Math.cos(j*.698)*.42,.124,.084,.112,true)
 for(const d of sides)b.box(beam,0,.13,0,.148,.161,.78,d*.754)
 b.flush(pit,'马厩 · 火盆')
 return (t:number,age:number,fx:BrushFX)=>{
  for(const draw of herd)draw(t,age,fx)
  for(const draw of handlers)draw(t,age)
  pit.visible=age>5.65
  if(pit.visible)fire(fx,-2.35,.189,44.87,t,.458*ease(5.65,6.29,age))
 }
}

export function horseCamp(root:G,mount:Mount){
 const base=group(root),camp=group(base),road=roadWorks(base,mount)
 stable(camp,0);stable(camp,1);paddock(camp)
 const staff=group(camp)
 let run:ReturnType<typeof leadIntoCamp>|undefined
 return (s:State,t:number,fx:BrushFX,stage?:EncounterStage,who?:string)=>{
  const sealed=s.land?.seals.includes(2)||s.campaign.opened>=3,age=sealed?2:stage?.flag?.area===2?stage.flagAge:-1
  base.visible=age>.3
  if(!base.visible)return
  camp.visible=age>.75
  const voice=road(!s.campaign.won.includes(11),t,fx,s,who==='bull')
  // Both assignments are saved before the player dismisses the panel.
  // Never show the settled poses while the live entrance is still pending.
  const action=stage?.herd?stage.herdAge:s.land?.camp.includes(13)&&!s.land.herdPending?7:-1
  staff.visible=action>=0
  if(staff.visible)(run??=leadIntoCamp(staff))(t,action,fx)
  return voice
 }
}
