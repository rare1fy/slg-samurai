import * as T from 'three'
import {arrivalDisembarkAt,arrivalDisembarkEnd} from './opening-clock'
import {axis} from '../../city-plan'
import {group} from '../kit'
import {BrushFX} from '../brush-fx'
import {Carpenter,clamp,ease,pi,sides,ink} from './joinery'
import {cart,mount,path,watchPrisoner,type Key} from './procession'
import {disembark} from './disembark'
import {boarding} from './escort-acting'
import {worldStep} from '../custody'
import {cameraTrack,partyOrigin,bridgeLift} from './street'
import {walkSmooth,lerpAngle,smoothHeading} from './opening-motion'
import type {Actor,Stage} from './stage'

const {sin,cos,atan2}=Math
const brass=0xb39661,oak=0x785f4c,smoke=0x423e3a,clay=0x853e34

// Pure 1.0x native timing for the opening arrival reel (no reelClock speedup or slow-mo cuts).
export const arrivalTalk={start:20.55,hold:22.4}
export {arrivalDisembarkAt,arrivalDisembarkEnd}
export const arrivalDuration=32.85

const arrivalLens:Key[]=[
 [0,1.707,46.0,72.0,22.0,-9.6],
 [4.0,1.676,19.192,68.0,23.0,-10.0],
 [8.5,2.38,8.4,58.0,27.0,-20.0],
 [13.0,3.947,4.957,40.166,34.76,-37.845],
 [15.6,1.467,-.482,23.261,38.616,-45.442],
 [17.45,.101,-.777,17.419,39.175,-46.581],
 [20.55,0,0,15.451,39.11,-46.628]
]

function roadDust(root:T.Group,count:number){
 const fx=new BrushFX(root,count*12)
 return (t:number,keys:Key[],size:number)=>{
  fx.begin()
  if(size>.015)for(let i=0;i<count;i++){
   const age=(t*1.56+i*.618)%1,[x,z]=path(keys,t-age*.77,false)
   const r=(.18+.64*age)*size
   fx.wash(x+sin(i*71)*(.91+age),.09+age*.31,z+Math.sign(keys[0][2]-keys[keys.length-1][2]),
    r,r*.61,i%3?0xf9d39b:0xaf8462,.73*(1-age)**1.6,i+age,.68,.08)
  }
  fx.end()
 }
}

function hitch(wagon:T.Group,horse:T.Group,yaw:number){
 wagon.rotation.y=horse.rotation.y=yaw
 horse.position.set(wagon.position.x+3.146*sin(yaw),.032,wagon.position.z+3.146*cos(yaw))
}

// Opening-exclusive arrival reel staged on the live city avenue at pure 1.0x speed.
export function openingArrival(root:T.Group,actor:Actor,slide:(u:number)=>void,city=true){
 const camera=cameraTrack(arrivalLens,[
  [0,'入城'],[4.0,'穿过关卡'],[13.0,'转入门前'],[17.45,'停驾'],[arrivalTalk.start,'核对文书'],[26.0,'入所']
 ])
 const cage=cart(root),horse=mount(root,actor,undefined,true),rider=mount(root,actor)
 boarding(cage)
 if(city)cage.body.rotation.order=horse.body.rotation.order=rider.body.rotation.order='YXZ'

 const livery=new Carpenter()
 for(const s of sides){
  livery.box(ink,0,2.232,1.414*s,2.032,.089,.146)
  for(const j of sides)livery.box(brass,.886*j,2.276,1.414*s,.149,.055,.146)
 }
 livery.rod(ink,0,2.236,0,.541,.069)
 for(let i=0;i<5;i++)livery.ball(0xdccbaa,.218*sin(i*pi*.4),2.298,.218*cos(i*pi*.4),.146,.032,.146,true)
 livery.rod(brass,0,2.28,0,.081,.05)
 livery.flush(cage.body,'御用印').position.y+=.58

 const hero=actor(root,'hero',0,0,0),elder=actor(root,'elder',0,0,0),prisoner=actor(root,'prisoner',0,0,0)
 const warrant=group(elder,0,.882,.422)
 livery.box(0xe6d2a9,0,0,0,.791,.026,.437)
 for(const s of sides)livery.bar(oak,[.392*s,.019,-.266],[.392*s,.019,.266],.04)
 for(let i=0;i<6;i++)livery.box(smoke,.27-i*.073,.016,-.017,.023,.014,i%3===0?.304:.215)
 livery.box(clay,-.232,.018,.093,.114,.015,.109,.074)
 livery.flush(warrant,'押送状')

 const receiver=actor(root,'guard',0,0,0)
 receiver.userData.receiving=true

 // Natural 1.0x town procession: 4.30 m/s crossing south bridge & gate, steady
 // 3.89 m/s down the avenue (giving every street taunt clean speaking room),
 // then progressive deceleration into the precinct courtyard stop.
 const lane=city?axis-partyOrigin[0]:-.342
 const road:Key[]=[
  [0,lane,64.0],
  [4.0,lane,46.8],
  [12.4,lane,14.13],
  [13.4,.45,10.65],
  [14.6,-.90,7.35],
  [15.75,-1.92,4.25],
  [16.65,-2.32,2.75],
  [17.45,-2.453,2.179]
 ]
 // Bay horse leads single-file down the avenue then pulls calmly to the east side.
 const riding:Key[]=road.filter(([t])=>t<=12.4).map(([t,x,z])=>[t,x,z-5.85])
 riding.push(
  [13.4,1.25,5.95],
  [14.6,2.15,3.25],
  [15.75,3.15,1.82],
  [16.65,3.78,1.28],
  [17.45,4.05,1.10]
 )
 // Magistrate dismounts cleanly (17.45..18.20) and walks calmly to Genzo (1.29 m/s, never runs).
 const toGate:Key[]=[
  [17.45,4.05,1.10],[18.20,3.35,.55],[19.55,1.55,.42],[20.55,.34,.696],
  [23.20,.34,.696],[24.75,.13,1.414],[26.15,-.61,2.21],[27.35,.32,1.46],
  [30.50,1.06,-2.48],[32.85,.89,-4.48]
 ]
 const hinge=worldStep(-2.453,2.179,pi-.55,-1.31,-2.02)
 const receiving:Key[]=[
  [17.45,...worldStep(-2.453,2.179,pi-.55,0,3.146)],
  [18.20,.13,.08],[19.35,.03,1.36],[20.30,-.26,2.26],[21.95,...hinge],
  [28.55,...hinge],[29.95,-1.11,3.59],[31.25,.31,1.32],[32.85,1.0,-1.44]
 ]
 // Genzo steps forward at a measured elderly pace, then leads into the hall.
 const clerk:Key[]=[
  [0,3.006,-1.432],[17.80,3.006,-1.432],[19.70,2.246,-.762],
  [27.20,2.265,-.77],[32.85,1.904,-2.786]
 ]
 // Bound prisoner walks at a natural 1.5-1.85 m/s escorted pace (never 4.9 m/s sprint!).
 const transfer:Key[]=[
  [arrivalDisembarkEnd,-4.507,5.529],
  [27.05,-3.029,6.299],
  [28.55,-1.288,4.327],
  [29.95,-.107,2.11],
  [31.25,1.0,.098],
  [32.85,1.0,-2.81]
 ]

 const haze=roadDust(root,38)
 const floor=(z:number)=>.086+.97*clamp((-z-.99)/1.94)
 const frame=(t:number)=>{
  slide(ease(24.90,26.00,t))
  cage.move(road,t);horse.move(road,t);rider.move(riding,t,2.16)
  if(t<17.45)rider.body.rotation.y=smoothHeading(riding,t,2.16,.45)
  hitch(cage.body,horse.body,pi+.139*ease(12.2,14.2,t)-.689*ease(14.1,17.45,t))
  if(city){
   const z=cage.body.position.z,h=horse.body.position.z
   const front=bridgeLift(z-1.065),back=bridgeLift(z+1.065)
   cage.body.position.y+=(front+back)/2
   cage.body.rotation.x=atan2(back-front,2.13)
   horse.body.position.y+=bridgeLift(h)
   horse.body.rotation.x=atan2(bridgeLift(h+.5)-bridgeLift(h-.5),1)
   const lead=rider.body.position.z
   rider.body.position.y+=bridgeLift(lead)
   rider.body.rotation.x=atan2(bridgeLift(lead+.5)-bridgeLift(lead-.5),1)
  }

  const descent=(t-arrivalDisembarkAt)/(arrivalDisembarkEnd-arrivalDisembarkAt)
  const step=disembark(cage,descent)
  prisoner.userData.descent=t>=arrivalDisembarkAt&&t<=arrivalDisembarkEnd?descent:undefined
  cage.hatch.rotation.y=1.82*(ease(23.15,23.65,t)-ease(27.35,27.85,t))
  horse.body.position.y+=.65*clamp((-horse.body.position.z-1.01)/1.89)
  haze(t,road,(1-ease(15.6,17.3,t))*(1-ease(.015,.25,cage.body.position.y)))

  walkSmooth(hero,toGate,t,.084,t<23.6?2.231:pi,{turnWindow:.75})
  walkSmooth(elder,clerk,t,.084,-1.032,{turnWindow:.45})
  elder.position.y=floor(elder.position.z)

  if(t<17.45){
   receiver.position.copy(horse.body.position)
   receiver.position.y+=.55+horse.trunk.position.y
   receiver.rotation.y=horse.body.rotation.y;receiver.userData.motion='ride';receiver.userData.clock=undefined
  }else{
   const drop=ease(17.45,18.20,t)
   walkSmooth(receiver,receiving,t,.084,cage.body.rotation.y+1.705,{startFacing:horse.body.rotation.y,turnWindow:.62})
   receiver.position.y=floor(receiver.position.z)+.496*(1-drop)+.22*sin(pi*drop)
   if(drop<1)receiver.rotation.y=lerpAngle(horse.body.rotation.y,receiver.rotation.y,drop)
  }
  // Map hatch open/close (23.15..27.85) & lead-rope handoff (~28.0..28.6) into disembark.receive().
  receiver.userData.receiveTime=40.59+(t-23.15)*(44.01-40.59)/(27.85-23.15)

  if(t<17.45){
   hero.position.copy(rider.body.position);hero.position.y+=.55+rider.trunk.position.y
   hero.rotation.y=rider.body.rotation.y;hero.userData.motion='ride';hero.userData.clock=undefined
  }else{
   const drop=ease(17.45,18.20,t)
   hero.position.y=floor(hero.position.z)+.49*(1-drop)+.27*sin(pi*drop)
   if(drop<1)hero.rotation.y=lerpAngle(rider.body.rotation.y,hero.rotation.y,drop)
  }
  hero.userData.direct=ease(23.85,24.45,t)-ease(24.95,25.60,t)

  prisoner.userData.passage=t<=arrivalDisembarkEnd?step.step:undefined
  if(t<=arrivalDisembarkEnd){
   prisoner.position.set(step.x,step.y,step.z)
   prisoner.rotation.y=step.yaw;prisoner.userData.motion='idle';prisoner.userData.travel=undefined
  }else{
   walkSmooth(prisoner,transfer,t,.084,pi,{startFacing:step.yaw,turnWindow:.45})
   // Smoothly turn from landing heading (-0.55 rad) onto transfer heading (+1.09 rad) over 0.6s.
   const turnIn=ease(arrivalDisembarkEnd,arrivalDisembarkEnd+.6,t)
   if(turnIn<1)prisoner.rotation.y=lerpAngle(step.yaw,prisoner.rotation.y,turnIn)
   prisoner.position.y=floor(prisoner.position.z)
  }

  watchPrisoner(hero,prisoner,ease(23.25,24.25,t)-ease(26.05,27.05,t))
  watchPrisoner(receiver,prisoner,ease(28.40,29.15,t))
  elder.rotation.x=.274*(ease(20.65,21.05,t)-ease(21.35,21.85,t))
  hero.rotation.x=.215*(ease(21.70,22.05,t)-ease(22.10,22.38,t))

  const open=ease(19.90,20.65,t)-ease(22.42,23.10,t)
  warrant.visible=open>0
  warrant.scale.x=.08+.92*open
  warrant.rotation.x=.19+.09*sin(t*1.21)
  warrant.position.y=.737+.218*open+.021*sin(t*2.64)

  const shot=camera.shot(t)
  if(city&&t<arrivalTalk.start){
   const track=ease(.35,2.6,t)*(1-ease(12.6,15.8,t))
   const stop=ease(13.2,16.0,t)*(1-ease(19.0,arrivalTalk.start,t))
   shot.at[0]+=track*(cage.body.position.x-shot.at[0])
   shot.at[2]+=track*(cage.body.position.z-2.94-shot.at[2])
   shot.at[0]+=1.13*(ease(13.6,16.0,t)-ease(18.0,19.3,t))
   shot.at[1]=track*(cage.body.position.y+.63)+.85*stop
   shot.pitch+=(40-shot.pitch)*track
   shot.yaw+=(-4-shot.yaw)*track
   shot.distance!+=(37+12*(1-ease(3.0,5.2,t))-shot.distance!)*track
   shot.yaw+=(7-shot.yaw)*stop
   shot.distance!+=4.8*stop
  }
  const rear=ease(22.55,24.45,t)-ease(26.70,30.80,t),enter=ease(27.60,31.80,t)
  const greeting=ease(17.95,arrivalTalk.start,t)-ease(22.42,24.45,t)
  shot.yaw+=69*greeting
  shot.at[0]+=1.31*greeting
  shot.at[1]+=.61*greeting
  shot.pitch-=13*greeting
  shot.at[0]+=-2.34*rear+.65*enter
  shot.at[2]+=3.64*rear-2.7*enter
  shot.yaw+=19*rear+(city?44*enter:0)
  shot.distance!+=1.92*rear
  return shot
 }
 frame(0)
 return {shots:camera.shots,frame,duration:arrivalDuration,sky:0xbfc8ca,fog:[15,150],shadow:18,light:[-.45,1,.61]} satisfies Stage
}
