import * as T from 'three'
import {buildings,horseCampAt,points} from '../campaign'
import type {State} from '../game'
import {Person,type Role} from './people'
import {group,shade} from './kit'
import {Carpenter,pi,ink,beam,wood,cedar,red,gold,paper,blue,sides,ease,clamp} from './edo-scenes/joinery'
import {cart,wheel} from './edo-scenes/procession'
import type {EncounterStage} from './encounter-stage'
import type {BrushFX} from './brush-fx'
import {fire} from './fire'
import {cattle} from './cattle'

type G=T.Group
type Mount=(parent:G,rider:boolean|Role,coat?:number,size?:number)=>
 (x:number,z:number,angle:number,t:number,speed:number,travel?:number,y?:number)=>Person|undefined

// Two horse carriers stand end to end. The downhill side of the rear
// carrier opens into a stepped ramp, clear of the supply table and fire.
function carrier(parent:G,i:number){
 const [x,z]=horseCampAt[i],g=group(parent,x,.03,z),b=new Carpenter(362+i)
 const cloth=i?blue:red
 b.box(beam,0,.52,0,1.91,.26,3.83)
 for(let j=-4;j<=4;j++)b.box(cedar,0,.676,j*.416,1.86,.083,.404)
 for(const s of sides){
  for(const d of sides)wheel(g,s*1.022,.526,d*1.185,.467)
  b.box(beam,0,.469,s*1.185,2.17,.132,.158)
  for(const y of [.931,1.29,1.69]){
   b.box(wood,0,y,s*1.78,1.82,.164,.092)
   if(s===1||!i)b.box(wood,s*.86,y,0,.108,.17,3.56)
   else for(const a of sides)b.box(wood,-.86,y,a*1.26,.108,.17,1.02)
  }
  for(const j of [-1.77,-.762,.762,1.77]){
   b.box(beam,s*.869,1.341,j,.105,1.535,.133)
   b.box(gold,s*.9,1.879,j,.118,.087,.156)
  }
  b.box(cloth,s*.886,1.878,0,.146,.311,3.692)
  b.box(gold,s*.887,1.75,0,.159,.051,3.702)
  b.box(paper,s*.559,2.21,0,1.226,.126,4.036,0,-s*.362)
  for(let j=-3;j<=3;j++)b.box(wood,s*.572,2.29,j*.624,1.203,.051,.041,0,-s*.362)
  b.box(ink,s*1.108,1.986,0,.125,.156,4.1)
 }
 b.box(cloth,0,2.447,0,.186,.119,4.13)
 b.box(blue,0,1.48,1.879,1.28,.96,.061)
 b.crest(0,1.56,1.921,.286)
 if(!i){
  b.lantern(-.91,1.421,1.937,.172)
  b.lantern(.91,1.421,1.937,.172)
  b.banner(-1.04,1.485,-.8,red,.698)
  b.tub(-1.37,0,.93,.262)
  for(const s of sides){
   b.box(wood,-1.74,.24,s*.46,.144,.52,.139)
   b.box(beam,-2.52,.17,s*.33,.12,.39,.12)
   b.box(wood,-2.52,.41,s*.33,.45,.076,.359)
  }
  b.box(cedar,-1.74,.545,0,.788,.145,1.338)
  b.box(paper,-1.76,.627,.124,.437,.024,.457,.09)
  b.rod(ink,-1.78,.702,-.383,.09,.164)
 }
 b.flush(g,'骑马营 · '+(i?'运马车':'粮秣车'))
 shade(g,0,0,3.61,5.08,.024,.49)
 const ramp=group(g,-.96,.698,0)
 if(i){
  for(let j=-2;j<=2;j++)b.box(cedar,-.895,-.033,.287*j,1.79,.087,.275)
  for(let j=0;j<8;j++)b.box(wood,-.16-j*.22,.014,0,.068,.036,1.384)
  b.flush(ramp,'运马车 · 跳板')
 }
 return (age:number)=>{ramp.rotation.z=-pi/2+1.956*ease(0,.53,age)}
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
 for(const d of sides){
  for(let i=0;i<3;i++)b.box(cedar,-1.17+i*.6,.083,d*1.835,.53,.117,.165)
  b.box(beam,d*.88,.358,2.4,.104,.73,.145)
  b.box(beam,d*.88,.055,2.4,.124,.112,.58)
 }
 b.box(red,0,.527,2.4,2.24,.264,.141)
 for(let j=-4;j<=4;j++)b.box(paper,j*.244,.527,2.48,.115,.264,.026,0,.353)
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
function driveHerd(root:G,mount:Mount){
 const herd=[[-8.56,40.27],[-8.27,38.8],[-6.59,41.34],[-7.18,39.82],[-6.57,38.51],[-5.41,40.59],[-5.22,39.03]].map(([x,z],j)=>{
  const {body,pose}=cattle(root,j,.583)
  const run=trail([[.36,39.3,.748],[-.3,39.3,.726],[-1.97,39.3,.085],[-3.3,39.45+.14*(z-40)],[x+1,z-.31],[x,z]])
  return (t:number,age:number,fx:BrushFX)=>{
   const u=(age-.45-j*.274)/(1.67-.056*j)
   body.visible=u>=0
   if(!body.visible)return
   const a=run(u),speed=ease(0,.079,u)*(1-ease(.919,1,u))
   const turn=ease(1,1.37,u)*(Math.sin(j*5.41)*.95+.17*Math.sin(1.41*t+j))
   body.position.set(a.x,a.y,a.z);body.rotation.y=a.heading+turn
   pose(t+.23*j,a.travel,speed)
   if(speed&&a.y<.15)fx.dust(a.x+.34,.081,a.z,(a.travel*.44)%1,.27*speed,j)
  }
 })
 const patrol=sides.map((side,j)=>{
  const role=buildings[13+j].staff.role,ride=mount(root,role,j?0xe0cbb5:0xd1ad89,.672)
  const guide=new Person(root,role,.641,j)
  const path=j===0?[
   [-3.52,41.14],[-4.07,40.4],[-4.29,38.1],[-7.35,37.96],[-8.17,38.65],[-7.91,37.47],[-4.38,37.57],[-1.84,37.71],[-1.62,38.41]
  ]:[
   [-2.65,42.23],[-4.34,42.49],[-5.23,43.34],[-7.03,43.27],[-8.49,43.26],[-7.09,44.09],[-4.88,43.2],[-2.37,40.58],[-1.32,40.49]
  ]
  const follow=trail(path)
  const walk=j===0?trail([[-1.54,38.47],[-2.41,40.26],[-2.69,42.91]]):trail([[-1.97,40.69],[-2.33,41.68],[-2.93,41.88]])
  return (t:number,age:number)=>{
   const u=(age-.38-j*.187)/4.425
   const a=follow(u),moving=ease(0,.083,u)*(1-ease(.927,1,u))
   const man=ride(a.x,a.z,a.heading,t,moving,a.travel)
   const off=ease(4.82+j*.18,5.2+j*.18,age)
   if(man){
    man.root.visible=off<1
    if(off<1){
     man.root.position.x-=off*.88
     man.root.position.y-=.924*off
     man.nodes.Torso.rotation.z-=.26*Math.sin(off*pi)
    }
   }
   guide.root.visible=off===1
   if(!guide.root.visible)return
   const v=(age-5.2-j*.18)/(j===0?1.36:.85),b=walk(v)
   guide.pose(b.x,b.z,v<1?b.heading:j?.3:-1.68,t,v<1?1:0,0,b.y,'idle',b.travel)
   if(v>=1){
    guide.head.rotation.y+=.41*Math.sin(t*2+j)
    guide.nodes.Forearm_R.rotation.x=-1.32+.172*Math.sin(t*2.45+j)
   }
  }
 })
 const pit=group(root,-3.46,.03,42.79),b=new Carpenter(375)
 for(let j=0;j<9;j++)b.ball(0x827569,Math.sin(j*.698)*.46,.073,Math.cos(j*.698)*.46,.124,.084,.112,true)
 for(const d of sides)b.box(beam,0,.13,0,.148,.161,.86,d*.754)
 b.flush(pit,'牧人营火')
 return (t:number,age:number,fx:BrushFX)=>{
  for(const draw of herd)draw(t,age,fx)
  for(const follow of patrol)follow(t,age)
  pit.visible=age>5.65
  if(pit.visible)fire(fx,-3.46,.189,42.79,t,.458*ease(5.65,6.29,age))
 }
}

export function horseCamp(root:G,mount:Mount){
 const base=group(root),camp=group(base),road=roadWorks(base,mount)
 const ramps=[carrier(camp,0),carrier(camp,1)]
 const staff=group(camp)
 let run:ReturnType<typeof driveHerd>|undefined
 return (s:State,t:number,fx:BrushFX,stage?:EncounterStage,who?:string)=>{
  const sealed=s.land?.seals.includes(2)||s.campaign.opened>=3,age=sealed?2:stage?.flag?.area===2?stage.flagAge:-1
  base.visible=age>.3
  if(!base.visible)return
  camp.visible=age>.75
  const voice=road(!s.campaign.won.includes(11),t,fx,s,who==='bull')
  const action=stage?.herd?stage.herdAge:s.land?.camp.includes(13)?7:-1
  ramps.forEach(draw=>draw(action))
  staff.visible=action>=0
  if(staff.visible)(run??=driveHerd(staff,mount))(t,action,fx)
  return voice
 }
}
