import {daylight} from './engine/edo-scenes/daylight'
import {drawWarm} from './engine/warm-render'
import {mobile,sizeScene} from './engine/frame-budget'
import {liveWeather} from './engine/edo-scenes/weather'
import * as T from 'three'
import {portraitSpeech} from './engine/panels-film'
import {speakingDots} from './engine/comic'
import {pi,bake,group,put,box,cyl,puff,shade,gold,teal,cream,ink} from './engine/kit'
import {city,plot,wheel,terrain,token,keepWorks} from './engine/outdoors'
import {speakFace} from '../art/edo-cast/face.js'
import {roster} from '../art/edo-cast/roster.js'
import {aperture} from './articulation.ts'
import {expression} from './expressions.ts'
import {protectView} from './engine/occlusion'
import {Person} from './engine/people'
import {muddyClothes} from './engine/mud'
import {mudTracks} from './engine/mud-tracks'
import {fx} from './foley'
import type {Role} from './engine/people'
import {millHand,riceHand,riceHead,builder} from './workers'
import {posts,cells,keys,lots,sites,home,along,route,distance} from './design'
import type {Point,Scene,Lot} from './design'
import {task,free,targetPost,marches} from './game'
import type {State} from './game'
import {BASE_H,stage,syncStage} from './viewport'

const W=824,H=1464
import {jailSet} from './engine/jail'
import {interrogation,type CourtView} from './engine/interrogation'
import {releaseEscort} from './engine/release-escort'
import {workbench} from './engine/workshop'
import {prisonActions,register,releaseWindow} from './engine/prison-actions'
import {createPrisonIdle} from './engine/prison-idle'
import {portraits} from './engine/portraits'
import {scenes} from './story'
import {districts} from './engine/districts'
import {EncounterStage} from './engine/encounter-stage'
import {wolfBattleCut} from './wolf-warrant'
import {trade,raider} from './engine/trades'
import {fire} from './engine/fire'
import {BrushFX,popScale} from './engine/brush-fx'
import {capacity} from './game'
import {envoyReplyAt,onPlot} from './land'
import {stationOrigin,toStation,fromStation,stationFrame,practiceOpen} from './station-floor'
import {questPan} from './quest-camera'
import {blackwall} from './engine/blackwall'
import {officeGround,recordSeat,tableX} from './report-office'
import {buildings} from './campaign'
import {stationTrail} from './engine/station-trail'
import {clinicCare,landHall,prisonPlots} from './engine/land-hall'
import {dojoCare,dojoClerk} from './engine/dojo'
import './road-shout.css'
import {current} from './land'
import {wingHall} from './engine/wingHall'
import {shotFocus,cityShot} from './timeline'
import {tariff,workDuration} from './deposit'
import {officePose} from './office'
import {officeGuide} from './engine/office-guide'
import {courtHandoff,EscortTrail,floor,slide} from './path'
import {tether} from './engine/tether'
import {raid} from './engine/raid'
import {soundMarks,type SoundMark} from './engine/comic'
import {impacts} from './engine/raid-timing'
import {bridge} from './engine/bridge'
import {streetAt,streetPreviews} from './raid-cues'
import {axis,cityAt,cityUnit,cityWidth,lotYaw as angles} from './city-plan'
import {precinct} from './engine/edo-scenes/street'
function batch(p:T.Group,fn:(g:T.Group)=>void,x=0,y=0,z=0,yaw=0){
 const a=group(p,x,y,z,yaw);fn(a);if(!a.userData.prepared)bake(a);return a
}
function actor(p:T.Group,r:Role,size:number,n=1){
 return Array.from({length:n},(_,i)=>new Person(p,r,size,i*1.37))
}
function ring(p:T.Group,r:number,c:number,w=.043){
 const a=put(p,new T.Mesh(new T.RingGeometry(r-w,r,56),new T.MeshBasicMaterial({color:c,side:T.DoubleSide})))
 a.rotation.x=-pi/2;return a
}
function heading(a:Point,b:Point){return Math.atan2(b[0]-a[0],b[1]-a[1])}
function travel(a:Person,path:Point[],f:number,t:number,y=0){
 const pos=along(path,f),next=along(path,Math.min(1,f+.02)),prev=along(path,Math.max(0,f-.02))
 let length=0
 for(let i=1;i<path.length;i++)length+=distance(path[i-1],path[i])
 a.pose(pos[0],pos[1],heading(prev,next),t,f<1?1:0,0,y,'idle',length*f)
}
// The escorts pass between the two speakers, then turn into the lobby.
// A shared lead distance and a fixed delay keep both ends of each rope
// moving through the doorway, even when the player advances a line early.
function returnToGaol(root:T.Group){
 const stage=group(root)
 batch(stage,g=>{
  for(let i=10;i<17;i++)box(g,i%2?0x716b72:0x7e7678,0,-.143,24.847+i*1.131,23,.253,1.129)
 })
 const pairs=[-1,1].map((side,index)=>{
  // The two officers who ran out first bring the fugitives back. Soji stays at his post.
  const guard=new Person(stage,index?'watch-18':'watch-17',.932,index)
  if(!index&&guard.spear)guard.spear.visible=false
  let captive:Person|undefined
  const rope=tether(stage,'平乱押送绳',index?'R':'L')
  const path:Point[]=[[side*.37,38.7],[side*.33,30.5],[side*.42,24.39],[side*.87,21.6],[side*2.91,18.6],[side*3.34,12.15]]
  const length=path.slice(1).reduce((sum,p,j)=>sum+distance(path[j],p),0)
  return (s:State,t:number,dt:number)=>{
   const d=(s.beatTime+.43-index*2.52)*3.18
   // Old saves recorded the total only. Use unnamed escapees for those slots.
   const ids=s.land?.rioterIds
   const role=`escape-${ids===undefined?index:ids[index]}` as const
   if(d<=0||index>=(s.land?.rioters??0)||!roster.has(role)){
    guard.root.visible=false
    if(captive)captive.root.visible=false
    rope();rope.draw(dt)
    return
   }
   if(captive?.role!==role){
    captive?.root.removeFromParent()
    captive=new Person(stage,role,.917,index+.38)
   }
   guard.root.visible=captive.root.visible=true
   travel(guard,path,Math.min(1,d/length),t,.051)
   travel(captive,path,T.MathUtils.clamp((d-1.92)/length,0,1),t,.051)
   rope(guard,captive);rope.draw(dt)
  }
 })
 return (s:State,t:number,dt:number)=>{
  stage.visible=s.dialogue==='drill'
  if(stage.visible)pairs.forEach(draw=>draw(s,t,dt))
 }
}
export type CaseFrame={
 at:Point,scale:number,repair?:number,
 stage?:(lord:Person,elder:Person,heir:Person)=>void
}
function indoor(root:T.Group,talking:(head:T.Object3D)=>void,inmateHeads?:Map<string,[number,number,number]>,inmateProgress?:Map<string,number>,jailerAt?:Point){
 const set=jailSet(root),plots=prisonPlots(root)
 let escorts:ReturnType<typeof returnToGaol>|undefined
 const [lord]=actor(root,'lord',1.05),[elder]=actor(root,'elder',.932)
 const lineup=(roles:Role[],size:number)=>roles.map((role,i)=>new Person(root,role,size,i*1.37))
 const guards=lineup(['147','147-patrol','147-jailer','147-bailiff'],.872),clerks=lineup(['clerk','123','147-release'],.877)
 const [yachi]=actor(root,'149-held',.934),[genji]=actor(root,'142-held',.95)
 const mud=muddyClothes(yachi)
 let prints:ReturnType<typeof mudTracks>|undefined,printState:State|undefined
 // Slots 1–6 can all be escorted across the court to the four occupied
 // benches. Keep their faces separate from the staff and workers there.
 // 7 is the patrol officer's escort, 9 is the story farmer, 10–11 wait in the pen.
 // None of them can already be sawing at one of the four benches.
 const inmates=lineup(['145','164-cell','127-cell','155-cell','159-cell','160-cell','162-cell','120-cell','156-cell','115-cell','102-cell','161-cell'],.92)
 const captives=lineup(['133-held','166-held'],.93)
 const workers=lineup(['149-work','142-work','146','171-wood','131-work','165-work'],.92)
 const headVec=new T.Vector3()
 const benches=[
  workbench(root,-6,-24.75,'西一工位',.19),
  workbench(root,-2.2,-24.75,'西二工位',1.35),
  workbench(root,2.2,-24.75,'东一工位',2.37),
  workbench(root,6,-24.75,'东二工位',3.41)
 ]
 const stamp=releaseWindow(root,elder)
 const print=register(root)
 const interview=interrogation(root,lord)
 const [marked]=actor(root,'genji',.947)
 const [visitor]=actor(root,'farmer',.929)
 // The farm hire is the former occupant of the holding pen, not the headwoman.
 const [releasedFarmer]=actor(root,riceHand.role,.92)
 const [shop]=actor(root,'144',.93)
 const pulse=group(root)
 ring(pulse,1.01,0xfff2bd,.083);ring(pulse,1.12,0xffae21,.046)
 const disk=put(pulse,new T.Mesh(new T.CircleGeometry(.988,36),new T.MeshBasicMaterial({transparent:true,color:0xfaaa31,opacity:.47,depthWrite:false})))
 disk.rotation.x=-pi/2
 const mark=ring(root,.867,0xffda68,.061)
 const crew=[...captives,...inmates,...workers,...guards,...clerks,yachi,genji,marked,visitor,releasedFarmer,shop,elder,lord]
 const facing=new Map<Person,number>()
 const pos=(a:Person):Point=>[a.root.position.x,a.root.position.z]
 const unit=(v:number)=>Math.max(0,Math.min(v,1))
 const rope=tether(root,'押送绳','R'),rope2=tether(root,'连押绳','L'),dutyRope=tether(root,'值勤押送绳','R')
 const ropeJailer=tether(root,'牢头押送绳','R'),ropeCourt=tether(root,'审讯押送绳','R'),ropeRelease=tether(root,'释放押送绳','R')
 const idleLoop=createPrisonIdle(root,{guards,clerks,inmates,elder,lord,ropeJailer,ropeCourt,ropeRelease})
 const actions=prisonActions(root,lord)
 const trail=new EscortTrail(),trail2=new EscortTrail()
 let kickPlayed=-1,kickStart:Point|undefined,escort2Travel=0,priorBack2:Point|undefined,lastMarkedPos:Point|undefined
 let intakeMove:{from:Point,aside:Point}|undefined
 let shopMove:{from:Point,pass:Point,aside:Point,end:Point,start:number,tail?:Point}|undefined
 const shopEntry=(side:number):Point=>[side*1.945,-22.88]
 let lordTravel=0,escortTravel=0
 let priorTail:Person|undefined,priorBack:Point|undefined,priorDuty=-1
 let strideOrigin:Point|undefined,bearing=0,steerTime=0
 const guide=officeGuide()
 let last:Point=[0,0],yaw=-.32,prior=-1,followed=false,age=0,afterTalk=0,chiyoExitAge=0
 return (s:State,t:number,dt:number,working:boolean,frame?:CaseFrame)=>{
  plots(s,t)
  const i=s.step,pt:Point=s.dialogue==='drill'?[1.51,30.68]:s.pos,job=s.workTime
  const newlyLoaded=prior<0||i<prior||i>prior+1
  const dirty=i===0&&!s.office?.returning
  mud.setDirty(dirty)
  if(prints&&(s!==printState||newlyLoaded||i>1||!dirty&&prints.fade(dt))){
   prints.dispose()
   prints=printState=undefined
  }
  if(newlyLoaded){
   yaw=-.32;followed=false;facing.clear()
   lastMarkedPos=undefined;kickStart=undefined;chiyoExitAge=0
  }
  if(i!==17)lastMarkedPos=undefined
  if(i!==prior&&prior>=0&&(i===5||i===9))kickStart=priorBack?[...priorBack]:undefined
  if(i!==5&&i!==9)kickStart=undefined
  if(i!==prior){age=afterTalk=newlyLoaded?10:0;chiyoExitAge=0}
  age=s.dialogue===String(i)?s.beatTime:age+dt
  // The second part of each exchange takes place after the actors
  // leave the desk. Do not reset their travel on each line.
  const escortBreak=i===6&&s.dialogue==='6'&&s.line>=4
  const offDuty=i===3&&s.dialogue==='3'&&s.line>=2
  afterTalk=escortBreak||offDuty?s.beatTime:s.dialogue?0:afterTalk+dt
  const shift=s.idle/(i>=32?8:16)
  const moved=distance(last,pt),moving=moved>.001&&!newlyLoaded&&moved<2
  if(moving)lordTravel+=moved
  const target=targetPost(s)
  const bay=onPlot(s)&&working?current(s)?.id:undefined
  if(moving)yaw=heading(last,pt)
  else if(bay===45||bay===46||bay===94||bay===95)yaw=bay<90?-pi/2:pi/2
  else if(working&&target)yaw=heading(pt,posts[target].at)
  else if(!s.dialogue)yaw+=Math.atan2(Math.sin(-.34-yaw),Math.cos(-.34-yaw))*Math.min(1,dt*2.7)
  pulse.visible=!!target&&!s.office&&!s.dialogue&&!tariff(s)&&i!==15&&!working&&current(s)?.id!==110
  if(target){
   const [x,z]=posts[target].gate;pulse.position.set(x,.119,z)
   pulse.scale.setScalar(.954+Math.sin(t*4)*.069)
  }
  mark.position.set(pt[0],.129,pt[1]);mark.visible=!s.dialogue&&!s.office&&!working
  for(const a of crew)a.root.visible=false
  rope();rope2();dutyRope()
  const idleSignals=idleLoop(s,t,dt,newlyLoaded)
  if(jailerAt&&s.dialogue==='28'){
   const p=guards[2].root.position
   jailerAt[0]=p.x;jailerAt[1]=p.z
  }
  const chiyoPatrolReady=i>7&&i!==16||i===7&&!s.dialogue&&afterTalk>=2.4
  set(s,dt,working,age,
   i===6&&(!s.dialogue||escortBreak)&&afterTalk<1.53||chiyoPatrolReady&&shift>=.31&&shift<.56,
   idleSignals.autoOpenCells,idleSignals.autoFetch)
  function show(a:Person,x:number,z:number,face=.16,work=0,walk=0,y=.09){
   a.root.visible=true;a.pose(x,z,face,t,walk,work,y)
  }
  function walk(a:Person,r:Point[],u:number){
   a.root.visible=true;travel(a,r,unit(u),t,.06)
  }
  const reachGoal=new T.Vector3()
  lord.root.visible=true
  lord.pose(...pt,yaw,t,+moving,0,.051,'idle',lordTravel)
  if(onPlot(s)&&s.dialogue==='east'&&pt[1]>12)lord.root.rotation.y=heading(pt,[7.2,20.04])
  if(working&&!moving){
   if(target==='staff'||target==='claim'||target==='exit')lord.bow(.25+.26*Math.sin(pi*unit(job/1.38)))
   else if(target==='court'||target==='court2'||target==='shop'||target==='intake'||target==='fetch')lord.reply(job)
   else lord.reach('R',reachGoal.set(-.172,.143+.041*Math.sin(t*4.68),.36))
  }
  // Use the saved cue clock for the entrances. A reload leaves the cast and
  // camera at the same point on their tracks.
  if(i===0&&s.dialogue==='0'){
   if(age<.9)walk(elder,[[-1.45,23.82],[-1.45,21.02]],age/.9)
   else show(elder,-1.45,21.02,heading([-1.45,21.02],pt))
   lord.root.rotation.y=heading(pt,pos(elder))
  }
  const guidePose=guide(s,dt,newlyLoaded)
  if(guidePose){
   elder.root.visible=true
   elder.pose(...guidePose.at,heading(guidePose.at,guidePose.face),t,+guidePose.walking,0,.06,'idle',guidePose.travel)
  }
  const atDesk=i>0&&!guidePose
  stamp(t,atDesk,working&&target==='exit'?job:idleSignals.elderStampJob)
  // Stay inside the opening: the right lantern post at x=2.354 blocks
  // a recruit standing directly behind the payment marker.
  const gateStand:Point=[1.04,23.5],gateExit:Point=[1.04,30.47]
  if(i===2||i===3&&s.dialogue&&!offDuty){
   show(guards[0],...gateStand,heading(gateStand,pt))
   const rise=i===3?unit(age/.46):0
   guards[0].waiting(t,rise)
   if(i===3&&rise===1)guards[0].bow(.68*Math.sin(pi*unit((age-.46)/.72)))
  }else if(i===3&&afterTalk<2.76){
   walk(guards[0],[gateStand,gateExit,[3.79,30.47]],afterTalk/2.76)
  }
  // Step 6-7: Second patrol constable visibly awaits recruitment at the entrance, introduces himself & bows at 7_0/7_1, then marches onto patrol!
  const chiyoArrival=escortBreak&&s.line===6
  const chiyoIntro=i===6&&!s.dialogue||i===7&&s.dialogue==='7'&&s.line<2
  const chiyoMarch=i===7&&(s.dialogue==='7'&&s.line>=2||!s.dialogue&&afterTalk<2.4)
  if(chiyoArrival&&s.lineTime<2.2)walk(guards[1],[gateExit,gateStand],s.lineTime/2.2)
  else if(chiyoIntro||chiyoArrival){
   show(guards[1],...gateStand,heading(gateStand,pt))
   if(i===7&&s.dialogue==='7'){
    guards[1].bow(.55*Math.sin(pi*unit(age/.78)))
   }
  }else if(chiyoMarch){
   chiyoExitAge+=dt
   walk(guards[1],[gateStand,gateExit],chiyoExitAge/2.2)
  }
  // First arrest: wait until the cell is shut. The pair then enter at 4 u/s
  // and stop together in the lobby before the confrontation can take place.
  // Stand the suspect on the gate side of the officer, so his speech
  // marker clears the officer's face while the tether still reaches both.
  const lobby:Point=posts.lobby.at,suspect:Point=[2.87,19.06],holding:Point=[6.697,20.653]
  const arrest=i===5||i===6&&!!s.dialogue&&!escortBreak
  if(arrest){
   const u=s.dialogue==='5'?(age-1)/1.7:1
   if(u>=0){
    if(u<1){
     walk(guards[0],[[1.35,24.2],[1.35,19.6],lobby],u)
     walk(genji,[[1.35,25.73],[1.35,21.2],suspect],u)
    }else{
     show(guards[0],...lobby,heading(lobby,pt))
     show(genji,...suspect,heading(suspect,pt))
    }
    dutyRope(guards[0],genji)
   }
  }else if(escortBreak&&s.line===4){
   if(afterTalk<.75)walk(guards[0],[lobby,[3.74,18.41]],afterTalk/.75)
   else if(afterTalk<1.18)show(guards[0],3.74,18.41,heading([3.74,18.41],[5.01,19.77]))
   else if(afterTalk<1.81)walk(guards[0],[[3.74,18.41],lobby],(afterTalk-1.18)/.63)
   else show(guards[0],...lobby,heading(lobby,pt))
   if(afterTalk<1.53)walk(genji,[suspect,[4.36,19.77],[5.65,19.77],holding],afterTalk/1.53)
   else show(genji,...holding,-.53)
   if(afterTalk<.9)dutyRope(guards[0],genji)
  }else if(i>=6&&i!==16){
   // Finish the report before returning to the gate. Keep the officer
   // visible and facing the magistrate throughout his own turn.
   if(escortBreak&&s.line===5&&s.lineTime<1.57)walk(guards[0],[lobby,[3.15,22.47]],s.lineTime/1.57)
   else show(guards[0],3.15,22.47,-.82)
   if(i<=8&&!s.escorting)show(genji,...holding,-.53)
  }
  if(i>=2&&i<=4&&!s.escorting)show(yachi,...holding,-.53)
  if((i===4||i===8)&&working&&target==='fetch'){
   const person=i===4?yachi:genji
   walk(person,[holding,[6.106,18.72],[6.106,17.05]],job/.45)
  }
  if(i<17){
   if(yachi.root.visible)yachi.bound()
   if(genji.root.visible)genji.bound()
  }
  if(i===16){
   const chiyo=guards[1]
   if(age<1.15){
    walk(chiyo,[[-.65,24.4],[-1.35,19.8],[-1.66,18.72]],age/1.15)
    chiyo.nodes.Torso.rotation.x+=.14
    chiyo.face('angry',t)
   }else{
    show(chiyo,-1.66,18.72,heading([-1.66,18.72],pt))
    if(age<1.5)chiyo.bow(.38*Math.sin(pi*unit((age-1.15)/.35)))
    if(s.dialogue==='16'&&s.line===0){
     chiyo.reach('R',reachGoal.set(-.34,.34+.06*Math.sin(t*7),.52))
     chiyo.face('angry',t)
    }
   }
  }else if(i===32){
   if(age<1.31)walk(visitor,[[-.65,24.4],[-1.66,18.72]],age/1.31)
   else show(visitor,-1.66,18.72,heading([-1.66,18.72],pt))
  }
  if(chiyoPatrolReady){
   const u=shift
   // The guard steps aside before the prisoner enters the cage. A single
   // shared approach clock prevents overtaking while they are still tied.
   const stand:Point=[3.94,18.34],wait:Point=[3.66,19.77]
   const steer=(r:Point[],f:number)=>{
    const t0=unit(f)
    // Fixed west/east bypass side for the whole patrol leg (zero corner flips).
    const side=pt[0]>=1.35?-1:1
    const vx=pt[0]-side*.28,vz=pt[1]
    const M=1.52,R=2*M
    const shift=(q:Point):Point=>{
     const fade=1-T.MathUtils.smoothstep(q[1],21.6,23.2)
     if(fade<=0||distance(floor(...q),q)>.01)return q
     const dx=q[0]-vx,dz=q[1]-vz,d=Math.hypot(dx,dz)
     if(d>=R||d<1e-4)return q
     const push=M*(1-d/R)**2*fade
     const out:Point=[...q]
     slide(out,(dx/d)*push,(dz/d)*push,true)
     return out
    }
    const raw=along(r,t0),pA=along(r,Math.max(0,t0-.025)),pB=along(r,Math.min(1,t0+.025))
    const pos=shift(raw),a=shift(pA),b=shift(pB)
    let len=0
    for(let k=1;k<r.length;k++)len+=distance(r[k-1],r[k])
    return {pos,yaw:distance(a,b)>1e-4?heading(a,b):heading(pA,pB),len:len*t0,walking:t0<1}
   }
   const patrolWalk=(a:Person,r:Point[],f:number)=>{
    const m=steer(r,f)
    a.root.visible=true
    a.pose(m.pos[0],m.pos[1],m.yaw,t,+m.walking,0,.06,'idle',m.len)
   }
   if(u<.47){
    patrolWalk(guards[1],[[1.42,28.6],[1.42,19.24],[3.94,19.24],stand],u/.47)
    patrolWalk(inmates[7],[[1.42,30.1],[1.42,19.77],wait],u/.47)
    dutyRope(guards[1],inmates[7])
   }else{
    if(u<.56){
     show(guards[1],...stand,heading(stand,holding))
     walk(inmates[7],[wait,[5.4,19.77],[7.76,19.96]],(u-.47)/.09)
     inmates[7].bound()
    }else patrolWalk(guards[1],[stand,[1.25,19.39],[1.25,28.6]],(u-.56)/.44)
   }
  }
  for(const j of [0,1]){
   const a=j?marked:inmates[0],entry=j?9:5,trial=j?13:10,side=j?1:-1
   if(i>=entry&&(i<trial||i===trial&&!s.escorting)){
    if(i===entry&&age<1.85){
     const startPt:Point=kickStart??[side*.92,5.24]
     const doorPt:Point=[side*1.48,5.24]
     const cellPt:Point=[side*3.38,5.39]
     const intoCell=side*pi/2
     if(age<.42){
      // Phase 0: Smooth approach from actual live escort spot to doorway threshold (zero position snap)
      walk(a,[startPt,doorPt],age/.42)
      a.bound();a.face('angry',t)
      lord.pose(pt[0]+(side*.64-pt[0])*unit(age/.42),pt[1]+(5.24-pt[1])*unit(age/.42),intoCell,t,.6,0,.051)
     }else if(age<.92){
      // Phase 1: Prisoner faces INTO cell at open door, leans back stubbornly looking back over shoulder refusing to enter
      const refuse=unit((age-.42)/.28)
      show(a,...doorPt,intoCell,0,0,.07)
      a.plant(.18*refuse,-.18*refuse,.72-.04*refuse,-.05*refuse,.06*refuse)
      a.nodes.Torso.rotation.x-=.26*refuse
      a.nodes.Head.rotation.y+=side*(1.28+.32*Math.sin(age*16))*refuse
      a.bound();a.face('angry',t)
      lord.pose(side*.64,5.24,intoCell,t,0,0,.051)
     }else{
      // Keep the brace to contact. The prisoner then catches his weight
      // with quick steps and turns back only once he has cleared the bars.
      const kickAge=age-.92
      if(kickAge>=.14&&kickPlayed!==entry){kickPlayed=entry;fx('impact',.38)}
      const u=unit((age-1.06)/.59),stumble=1-(1-u)**1.74
      const catchStep=Math.sin(pi*stumble)
      const recover=T.MathUtils.smoothstep(age,1.52,1.85)
      const stride=distance(doorPt,cellPt)*stumble
      a.root.visible=true
      a.pose(doorPt[0]+(cellPt[0]-doorPt[0])*stumble,doorPt[1]+(cellPt[1]-doorPt[1])*stumble,
       intoCell*(1-recover)-side*.849*recover,t,u>0&&u<1?1:0,0,.07,'hurt',stride)
      if(!u)a.plant(.18,-.18,.68,-.05,.06)
      a.nodes.Torso.rotation.x+=.48*catchStep-.26*(1-unit(u*6))
      a.nodes.Torso.rotation.z+=side*.14*Math.sin(2*pi*stumble)
      a.head.rotation.y+=side*1.28*(1-unit(u*5))
      a.bound();a.face(u<1?'hurt':'angry',t)
      const back=T.MathUtils.smoothstep(kickAge,.44,.93)
      lord.pose(T.MathUtils.lerp(side*.64,pt[0],back),T.MathUtils.lerp(5.24,pt[1],back),intoCell,t,back>0?.56:0,0,.051)
      if(kickAge<.44)lord.kick(kickAge)
     }
    }else if(i===trial&&working&&s.leg===0){
     walk(a,[[side*3.38,5.39],[side*2.15,5.24],[side*1.85,5.24]],job/.45)
     a.bound()
    }else{
     show(a,side*3.38,5.39,-side*.849)
     a.restless()
    }
   }
  }
  if(i===17){
   const paired=s.escorting&&s.progress===0
   for(const j of [0,1]){
    if(!j&&(s.progress||s.escorting)||j&&(paired||s.progress&&(s.leg||s.escorting)))continue
    const a=j?marked:inmates[0],rise=working&&target==='bench'?(T.MathUtils.smoothstep(job,0,.42)):0
    show(a,-1.404+.564*rise,j?-17.756:-15.748,pi/2,0,0,.034)
    a.plant(.312-.212*rise,.315-.39*rise,.569+.161*rise,0,.018)
    a.nodes.Torso.rotation.x+=.141+.32*Math.sin(pi*rise)
    a.reach('L',reachGoal.set(.16,-.108,.264))
    a.reach('R',reachGoal.set(-.14,.024+.354*Math.max(0,Math.sin(1.04*t+j))**2,.258))
   }
   if(s.progress)show(yachi,-5.465,16.194,.61)
   if(s.leg===2)show(genji,-6.94,16.423,.464)
  }
  if(i===18){show(yachi,-5.465,16.194,.61);show(genji,-6.94,16.423,.464)}
  if(i>=22){
   // Never teleport inmates into freshly cleaned cells! Only render cell occupants
   // once the hired Jailer (Step 28+) has physically escorted an inmate into that cell.
   for(let j=0;j<Math.min(s.cells,cells.length);j++){
    if(!idleSignals.occupiedCells.has(j))continue
    const [x,z]=posts[cells[j]].at
    const a=inmates[j+1],side=Math.sign(x)
    if(j%3===0){
     show(a,side*2.658,z+1.804,-side*pi/2,0,0,.069)
     a.nodes.Torso.rotation.x+=.168+.098*Math.sin(t*2.6+j)
     a.head.rotation.y=.545*Math.sin(t*1.3+j)
     for(const hand of ['L','R'] as const){
      const dz=(hand==='L'?1:-1)*side*1.277/6
      a.reach(hand,reachGoal.set(side*2.104,1.036+.041*Math.cos(t*2+dz),z+1.804+dz),root)
     }
    }else if(j%3===1){
     const u=((t+a.phase)%8)/4,f=u%1,w=unit((f-.14)/.7)
     const dir=u>=1?-1:1
     a.root.visible=true
     a.pose(side*3.81,z+dir*(2.68*w-1.34),w===0||w===1?-side*1.24:dir>0?0:pi,t,w>0&&w<1?.55:0,0,.069,'idle',w*2.68)
    }else{
     show(a,side*3.331,z+.38,-side*.86)
     a.restless()
    }
   }
  }
  if(i>=7){
   const receiving=s.land?.active&&(target==='intake'||target==='record')
   if(receiving&&target==='record'){
    const held=captives[current(s)?.actor===166?1:0]
    show(held,...holding,-.53)
    held.bound()
   }
   if(i>=22&&(i<28||s.guards<3))show(inmates[8],receiving?6.16:6.789,receiving?21.67:20.391,-.667)
   if(i<31)show(inmates[9],8.951,20.49,-1.027)
   if(i<29||s.guards<4)show(inmates[10],7.644,22.37,-1.91)
   show(inmates[11],8.12,18.905,-.69)
   for(const a of inmates.slice(8))if(a.root.visible&&(a===inmates[11]||(i<28)))a.restless()
   if(i===31)releaseEscort(s,clerks[2],inmates[9],t,afterTalk)
   if(i===34)show(releasedFarmer,-5.465,16.194,.61)
  }
  const escort=i<2&&!s.office||s.escorting||free(s)&&s.duty>0
  if(!escort||!working||target!=='intake'||newlyLoaded)intakeMove=undefined
  if(shopMove&&(!escort||!working||target!=='shop'||newlyLoaded)){
   // Resume from the visible side of the door on patrol or interruption.
   if(escort&&!newlyLoaded&&shopMove.tail)trail.reset(shopMove.tail,pt)
   shopMove=undefined
  }
  const changing=working&&(i===4||i===8)&&s.leg===1
  const questioning=(working||s.dialogue==='11'||s.dialogue==='14')&&target==='court'&&((i===10||i===13)&&s.leg===1||free(s)&&!s.land?.active&&s.duty===3)
  let entryPoint:Point|undefined
  const discharge=working&&i===17&&target==='exit'
  if(s.office){
   const a=s.office,pose=officePose(a),next=officePose({...a,time:a.time+.02})
   const walking=distance(pose.prisoner,next.prisoner)>.001
   show(yachi,...pose.prisoner,walking?heading(pose.prisoner,next.prisoner):heading(pose.prisoner,pt),0,+walking)
   yachi.bound()
   if(pose.seated){
    lord.root.rotation.y=pi
    lord.kneel(.06,pose.seated)
   }
  }
  if(escort){
   const civilian=i<2||i===4&&s.leg===1||i===8&&s.leg===1
   const second=i===8||i===13||i===14||i===17&&s.progress>0
   const plain=second?genji:yachi,uniform=second?marked:inmates[0]
   const escortActor=s.land?.active&&s.escorting?captives[current(s)?.actor===166?1:0]:free(s)?inmates[8]:civilian?plain:uniform
   const patrol=free(s)&&!s.land?.active
   const handoff=patrol&&s.duty!==priorDuty&&s.duty===4
   if(!followed||priorTail!==escortActor||handoff||distance(pt,last)>3){
    const from:Point=i===1&&s.dialogue==='1'?posts.office.gate:i<2||s.land?.active&&s.escorting?[pt[0]+1.43,pt[1]+.57]:
      i===4||i===8?s.leg===1?[6.106,17.05]:[6.34,13.17]:
      i===10||i===13?[i===10?-1.85:1.85,5.24]:
      i===12||i===14||patrol&&s.duty===4?courtHandoff(pt):
      i===17?(s.progress?lastMarkedPos??[-.84,-17.756]:[-.84,-15.748]):
      patrol&&s.duty===5?[pt[0]+(pt[0]<0?1.31:-1.31),pt[1]-.49]:[pt[0],pt[1]+1.77]
    const exactStart=i===17&&(!newlyLoaded||!!lastMarkedPos)||!newlyLoaded&&(i===12||i===14||handoff)
    trail.reset(from,pt,!newlyLoaded,exactStart)
    if(i===17&&s.progress===0){
     trail2.reset([-.84,-17.756],from,!newlyLoaded,!newlyLoaded)
     priorBack2=undefined;escort2Travel=0;lastMarkedPos=[-.84,-17.756]
    }
    priorBack=undefined
    strideOrigin=undefined
    escortTravel=0
   }
   priorTail=escortActor
   const back=trail.follow(pt)
   const pairedRelease=i===17&&s.progress===0
   const back2=pairedRelease?trail2.follow(back):undefined
   if(working&&target==='intake'){
    // The gate trigger is the player's standing point, so a straight walk
    // from the trail to the latch would cross the officer. Step to the free
    // side in the animation, leaving input, save coordinates and camera alone.
    if(!intakeMove){
     const dz=back[1]-pt[1]
     const side=Math.abs(dz)>.32?-Math.sign(dz):pt[1]>19.77?1:-1
     intakeMove={from:[...back],aside:[Math.min(3.68,pt[0]),19.77+side*1.3]}
    }
    const {from,aside}=intakeMove
    const u=unit(job/(i===1?.8:1.13))
    const move=T.MathUtils.smoothstep(u,0,.26)-T.MathUtils.smoothstep(u,.73,1)
    const stand:Point=[pt[0]+(aside[0]-pt[0])*move,pt[1]+(aside[1]-pt[1])*move]
    // Give the sliding door time to open before entering its sweep.
    const f=unit((u-.13)/.87)
    if(f>0)walk(escortActor,[from,[4.36,19.77],[5.65,19.77],holding],f)
    else show(escortActor,...from,heading(from,[4.36,19.77]))
    escortActor.bound()
    const walkWeight=Math.sin(pi*move)
    lord.pose(...stand,heading(stand,pos(escortActor)),t,walkWeight,0,.051,'idle',distance(pt,aside)*(u<.5?move:2-move))
    lord.nodes.Arm_L.rotation.x-=move*1.08
    lord.nodes.Forearm_L.rotation.x-=move*.27
    lord.nodes.Arm_L.rotation.z-=move*.38
   }else if(changing){
    if(job<1.15)walk(plain,[back,[5.68,13.58],[4.351,11.92]],job/1.15)
    else if(job<2){
     show(plain,4.351,11.92,pi)
     const pull=Math.sin(pi*unit((job-1.15)/.85))
     plain.bow(.38*pull)
     plain.reach('R',reachGoal.set(-.24+.37*pull,.06+.178*pull,.284))
     plain.reach('L',reachGoal.set(.26-.355*pull,.034+.084*pull,.319))
    }else if(job<3.06)show(uniform,4.351,11.92,pi,0,0,.056)
    else walk(uniform,[[4.351,11.92],[6.34,13.17]],(job-3.06)/.44)
    if(job>3.32)trail.reset([6.34,13.17],pt)
   }else if(questioning){
    entryPoint=back
   }else if(discharge){
    const end:Point=second?[-6.94,16.42]:[-5.46,16.19]
    const stepAside=T.MathUtils.smoothstep(job,0,.22)-T.MathUtils.smoothstep(job,.68,.95)
    const aside:Point=[-2.12,11.45]
    const stand:Point=[pt[0]+(aside[0]-pt[0])*stepAside,pt[1]+(aside[1]-pt[1])*stepAside]
    if(job<.72)walk(uniform,[back,[-3.38,13.48]],job/.72)
    else if(job<2){show(uniform,-3.38,13.48,-1.59);uniform.bow(Math.sin(pi*(job-.72)/1.28))}
    else walk(plain,[[-3.38,13.48],[-3.35,15.44],end],(job-2)/1.5)
    if(stepAside>0){
     lord.pose(...stand,heading(stand,pos(job<2?uniform:plain)),t,Math.sin(pi*stepAside),0,.051,'idle',distance(pt,aside)*stepAside)
    }
   }else if(working&&target==='shop'&&(i===12||i===14||patrol)&&(shopMove||!moving||job>.49)){
    // Keep the trigger in the aisle. Step aside and admit the prisoner
    // through the clear half of the doorway, then point to his station.
    if(!shopMove){
     const side=free(s)?pt[0]<0?1:-1:i===12?-1:1
     // A player who doubled back from the opposite bench may have the
     // prisoner at his side. Pass around him using the wider rear aisle.
     const across=side*(back[0]-pt[0])<-1
     const entering=across?pt[1]<-22.26:back[1]>=pt[1]
     shopMove={from:[...back],start:newlyLoaded?0:Math.min(.42,Math.max(0,job-dt)),
      pass:across?[side*.69,entering?-21.52:-23.24]:[side*(entering?.928:1.12),entering?-21.72:-23.16],
      aside:across?[pt[0]*.7+side*.24,entering?-23.48:-21.68]:[-side*(entering?.52:.64),entering?-22.96:-21.74],
      end:free(s)?[pt[0]+side*1.31,pt[1]-.49]:shopEntry(side)}
    }
    const {from,pass,aside,end,start}=shopMove
    const u=unit((job-start)/(workDuration(s,'shop')-start))
    const move=T.MathUtils.smoothstep(u,0,.28)-T.MathUtils.smoothstep(u,.71,1)
    const stand:Point=[pt[0]+(aside[0]-pt[0])*move,pt[1]+(aside[1]-pt[1])*move]
    const f=unit((u-.143)/.792)
    if(f>0&&f<1)walk(escortActor,[from,pass,end],f)
    else show(escortActor,...(f?end:from),heading(f?end:from,f?stand:pass))
    escortActor.bound()
    lord.pose(...stand,heading(stand,pos(escortActor)),t,Math.sin(pi*move),0,.051,'idle',distance(pt,aside)*(u<.5?move:2-move))
    lord.nodes.Arm_R.rotation.x-=move*.98
    lord.nodes.Forearm_R.rotation.x-=move*.39
    lord.nodes.Arm_R.rotation.z-=move*.32
    shopMove.tail=pos(escortActor)
   }else{
    const d=priorBack?distance(priorBack,back):0,stepping=moving&&d>.002&&d<1.2
    if(stepping)escortTravel+=d
    escortActor.root.visible=true
    // Keep steering separate from the per-frame arc sample. Tiny lateral
    // corrections at a jamb must not swivel the body and its rope anchor.
    if(!stepping||!strideOrigin){
     bearing=heading(back,pt);strideOrigin=back;steerTime=0
    }else{
     steerTime+=dt
     if(steerTime>=.1&&distance(strideOrigin,back)>.2){
      bearing=heading(strideOrigin,back);strideOrigin=back;steerTime=0
     }
    }
    escortActor.pose(...back,bearing,t,stepping?1:0,0,.065,'idle',escortTravel)
    rope(lord,escortActor)
    if(pairedRelease&&back2){
     const d2=priorBack2?distance(priorBack2,back2):0,step2=moving&&d2>.002&&d2<1.2
     if(step2)escort2Travel+=d2
     marked.root.visible=true
     marked.pose(...back2,heading(back2,back),t,step2?1:0,0,.065,'idle',escort2Travel)
     rope2(lord,marked)
     priorBack2=back2
     lastMarkedPos=[...back2]
    }
   }
   if(discharge&&pairedRelease&&back2){
    marked.root.visible=true
    marked.pose(...back2,heading(back2,pt),t,0,0,.065,'idle',escort2Travel)
    rope2(lord,marked)
    lastMarkedPos=[...back2]
   }
   priorBack=back
  }
  if(dirty&&yachi.root.visible){
   const {x,z}=yachi.root.position
   if(!prints){
    prints=mudTracks(root,'hall')
    printState=s
    // The cut to the hall starts with both men already inside. Carry the
    // incoming tracks through the south door, only at the opening position.
    if(!s.office&&distance(pt,[0,21.58])<.05){
     for(let j=9;j>0;j--)prints.walk(x-.07*j,z+.7*j,.64)
    }
   }
   prints.walk(x,z)
  }
  if(current(s)?.id===58||s.dialogue==='complaint'){
   const spot:Point=[posts.lobby.gate[0]-1.49,posts.lobby.gate[1]-.52]
   show(shop,...spot,heading(spot,pt))
   if(s.dialogue==='complaint'){
    lord.root.rotation.y=heading(pt,spot)
    const at:Point=[pt[0]+1.35,pt[1]-.82]
    show(elder,...at,heading(at,spot))
   }
  }
  const active=s.phase!=='enter'&&scenes[s.dialogue]?.lines[s.line]?.[0]
  if(s.dialogue==='drill'){
   escorts??=returnToGaol(root)
   show(elder,-1.46,30.66,pi/2)
   show(lord,...pt,-pi/2)
  }
  escorts?.(s,t,dt)
  const onShift=benches.map(({at,yaw},j)=>{
   // 4 straight aligned stations: Step 13-16 uses Yashichi & Genji; Step 22+ assigns fresh inmates (never cloning released men!)
   const workerMap=[
    i>=24?workers[2]:undefined,
    i>=13&&i<17?workers[0]:i>=22?workers[4]:undefined,
    i>=15&&i<17?workers[1]:i>=22?workers[5]:undefined,
    i>=26?workers[3]:undefined
   ]
   const a=workerMap[j]
   if(!a)return
   const shopStep=j===1?13:j===2?15:-1
   const side=j<2?-1:1
   if(i===shopStep&&age<1.56){
    walk(a,[shopEntry(side),[side*.45,-23.18],[side*.45,-26.38],[at[0],-26.38],at],age/1.56)
    return
   }
   show(a,...at,yaw,0,0,.029)
   return a
  })
  if(active){
   const roles={lord,shop,soji:guards[0],guard:guards[1],elder,gang:genji.root.visible?genji:workers[1].root.visible?workers[1]:marked,
    farmer:visitor,carpenter:yachi.root.visible?yachi:workers[0].root.visible?workers[0]:inmates[0]}
   const speaker=roles[active as keyof typeof roles]
   if(speaker?.root.visible){
    talking(speaker.head)
    // The seated registrar's two hands are already bound to the seal
    // and ledger. Preserve both grips and the alignment of his stool.
    const seated=atDesk&&speaker===elder&&s.dialogue!=='complaint'&&s.dialogue!=='drill'
    if(seated){
     elder.head.rotation.y+=.26*Math.sin(s.lineTime*2.62)
     elder.head.rotation.x-=.19+.12*Math.cos(s.lineTime*3.1)
    }else speaker.reply(s.lineTime)
    const other=speaker===lord?(i<=2||offDuty||escortBreak||s.dialogue==='15'&&s.line>0?elder:s.dialogue==='6'?genji:i===3?guards[0]:i===7&&s.line<2?guards[1]:i===11?inmates[0]:i===14?marked:undefined):speaker
    if(other?.root.visible&&distance(pt,pos(other))<6){
     lord.root.rotation.y=heading(pt,pos(other))
     if(!workers.includes(other)&&!seated)other.root.rotation.y=heading(pos(other),pt)
    }
   }
  }
  // A hearing can restore the prisoner after the aisle cast hid him.
  // Carry the final facing through the chair -> doorway -> rope handoff.
  const prisoner=free(s)?inmates[8]:i>=13?marked:inmates[0]
  const hearing=interview(s,t,dt,prisoner,entryPoint,working&&target==='court'&&(i===12||i===14),active)
  actions(s,t,dt,age,working,newlyLoaded,idleSignals.pulses)
  for(const a of crew){
   if(!a.root.visible){facing.delete(a);continue}
   const before=facing.get(a)
   if(before!==undefined){
    const delta=a.root.rotation.y-before
    const angle=Math.atan2(Math.sin(delta),Math.cos(delta))
    const limit=dt*(escort&&a===priorTail&&!moving?2*pi:9)
    const target=(hearing&&(a===prisoner||a===lord)||a===lord&&i>=11&&i<=16)?angle:angle*(1-Math.exp(-dt*14))
    a.root.rotation.y=before+T.MathUtils.clamp(target,-limit,limit)
   }
   facing.set(a,a.root.rotation.y)
  }
  benches.forEach(({sawWood,yaw},j)=>{
   const a=onShift[j],arrived=i===(j===1?13:j===2?15:-1)?age-1.56:2
   if(a&&arrived>=.26)a.root.rotation.y=yaw
   sawWood(a,t,arrived,!!a&&active===(j===1?'carpenter':j===2?'gang':''))
  })
  if(hearing?.mix){
   mark.visible=pulse.visible=false
   // The prisoner can be hidden during the escort-to-chair handoff. The
   // seated actor is authoritative after the hearing has placed both heads.
   if(s.dialogue==='11'||s.dialogue==='14'){
    if(hearing.speaker===1)talking(lord.head)
    if(hearing.speaker===2)talking(prisoner.head)
   }
  }
  if(hearing&&escort){rope();rope2()}
  print(i===8?marked:inmates[0],changing?job:0)
  // Handoffs, aisle sidesteps and work animations override the initial
  // walk. Solve the resulting motion before the ropes read the wrists.
  for(const a of crew)a.ground(t,newlyLoaded)
  rope.draw(dt);rope2.draw(dt);dutyRope.draw(dt)
  ropeJailer.draw(dt);ropeCourt.draw(dt);ropeRelease.draw(dt)
  set.workshop(s,dt,age,crew)
  if(inmateHeads){
   inmateHeads.clear()
   inmateProgress?.clear()
   const track=(key:string,actor?:Person)=>{
    if(!actor?.root.visible)return
    actor.root.updateMatrixWorld(true)
    actor.head.getWorldPosition(headVec)
    inmateHeads.set(key,[headVec.x,headVec.y+.52,headVec.z])
   }
   if(current(s)?.id===110)track('register-elder',elder)
   if(i>=5&&(i<10||i===10&&!s.escorting))track('cell-0',inmates[0])
   if(i>=9&&(i<13||i===13&&!s.escorting))track('cell-1',marked)
   if(i>=22)for(let j=0;j<Math.min(s.cells,cells.length);j++)if(idleSignals.occupiedCells.has(j)){
    const key='exp-cell-'+j,ratio=idleSignals.cellProgress.get(j)
    track(key,inmates[j+1])
    if(ratio!==undefined)inmateProgress?.set(key,ratio)
   }
   if(i===17&&!s.escorting){track('wait-0',inmates[0]);track('wait-1',marked)}
   onShift.forEach((a,j)=>{
    if(!a)return
    track('bench-'+j,a)
    if(idleSignals.laborRatio>=0)inmateProgress?.set('bench-'+j,(idleSignals.laborRatio+j*.25)%1)
   })
   for(const cb of idleSignals.courtBadges){
    inmateHeads.set(cb.key,[cb.x,cb.y,cb.z])
    inmateProgress?.set(cb.key,cb.ratio)
   }
  }
  if(s.scene==='wing'||s.scene==='room'&&!onPlot(s)){
   lord.root.visible=false
   if(s.land?.hall==='office'||s.land?.hall==='dojo'&&(current(s)?.id===112||!!s.dialogue))elder.root.visible=false
   mark.visible=pulse.visible=false
  }
  if(frame?.stage){
   pulse.visible=mark.visible=false
   frame.stage(lord,elder,captives[0])
  }
  followed=escort;prior=i;last=[...pt];priorDuty=s.duty
  return hearing
 }
}
function wardDome(root:T.Group,at:Point,radius:number){
 const dome=new T.Mesh(new T.SphereGeometry(radius,40,20,0,Math.PI*2,0,Math.PI/2),
  new T.ShaderMaterial({
   transparent:true,depthWrite:false,
   vertexShader:'varying vec3 n; void main(){ n=normalMatrix*normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
   fragmentShader:'varying vec3 n; void main(){ float edge=pow(1.0-abs(normalize(n).z),3.0); gl_FragColor=vec4(0.22,0.76,1.0,0.07+0.77*edge); }'
  }))
 dome.position.set(at[0],0,at[1])
 dome.visible=false
 root.add(dome)
 return (s:State)=>{dome.visible=(s.civic?.shieldUntil||0)>s.clock}
}
function town(root:T.Group){
 const castleShield=wardDome(root,lots.castle.at,7.8)
 const landscape=city(group(root))
 const [gx,gz]=lots.prison.at,gate=group(root,gx,0,gz)
 gate.scale.setScalar(cityUnit)
 const slide=precinct(gate,0,0,true)
 const drawDistricts=districts(root)
 const townBursts:{x:number,z:number,r:number,age:number}[]=[]
 const townFx=new BrushFX(root,2000)
 const plots=keys(lots).filter((k):k is Exclude<Lot,'prison'>=>k!=='prison').map(k=>{
  const [x,z]=lots[k].at
  shade(root,x,z,k==='castle'?11:8.25,7.462,.08)
  const versions=new Map<number,T.Group>()
  let prevLv=-1,popAge=1
  return (s:State,dt:number)=>{
   const liveLv=s.levels[k]
   if(prevLv>=0&&liveLv>prevLv){
    popAge=0
    townBursts.push({x,z,r:k==='castle'?4.6:3.4,age:0})
   }else popAge=Math.min(1,popAge+dt)
   prevLv=liveLv
   const lv=liveLv+Number(s.order?.lot===k&&s.order.left===0),version=k==='castle'?lv>=4?4:lv>=2?2:1:Math.min(1,lv)
   const banner=k==='castle'?(s.civic?.banner||0):0,key=version+banner*10
   if(!versions.has(key))versions.set(key,batch(root,g=>plot(g,k,version,banner),x,.05,z,angles[k]))
   const ps=popScale(popAge)
   versions.forEach((g,v)=>{g.visible=v===key;if(g.visible)g.scale.setScalar(ps)})
  }
 })
 const frame=group(root,lots.mill.at[0],.056,lots.mill.at[1],angles.mill)
 const w=batch(frame,wheel,-.744,1.68,1.984)
 const [farmer]=actor(root,riceHead.role,.615),[lord]=actor(root,'lord',.746)
 // Put the two farm workers on opposite ends of the front embankment.
 const field=group(root,lots.farm.at[0],.45,lots.farm.at[1],angles.farm)
 function station(p:T.Group,role:Role,size:number,phase:number,job:string,x:number,z:number){
  const npc=new Person(p,role,size,phase),act=trade(npc,job)
  return (t:number,show:boolean,busy=true)=>{
   npc.root.visible=show
   if(!show)return
   npc.pose(x,z,-pi/2,t);act(t,busy)
  }
 }
 const supervise=station(field,riceHead.role,.615,.11,'ledger',2.04,1.99)
 const reap=station(field,riceHand.role,.626,.73,'farm',-.93,1.99)
 const gather=station(field,'113',.634,1.97,'farm',.697,1.99)
 const cut=station(frame,millHand.role,.702,.22,'lumber',.154,3.36)
 const split=station(frame,'104',.683,.85,'lumber',-1.24,3.36)
 const men=(['102','106','108'] as const).map((role,i)=>new Person(root,role,.58,i*1.37))
 const guard=[new Person(root,'147-patrol',.633),new Person(root,'147',.633,1.37)]
 const breach=group(root)
 const veteran=new Person(root,'138',.69),senior=new Person(root,'elder',.61)
 const effects=new BrushFX(breach,2850),foam=new BrushFX(frame,112)
 const enemies=(['155','162','171'] as const).map((role,i)=>raider(new Person(breach,role,.71,i*1.37),i-1,effects))
 const site=group(root),worker=new Person(site,builder.role,.793),build=trade(worker,'build')
 let repairs:ReturnType<typeof keepWorks>|undefined
 const [carpenter]=actor(root,millHand.role,.702),[genji]=actor(root,'gang',.728)
 // The sawyer at the fire is already at the mill. Yahichi is in custody.
 const [sawyer]=actor(root,'104',.69)
 const loop:Point[]=[cityAt(axis+1.1,19),cityAt(axis+1.1,26),cityAt(-15.1,26),cityAt(-15.1,13),
  cityAt(-17.1,13),cityAt(-17.1,28),cityAt(axis-1.1,28),cityAt(axis-1.1,19)]
 let crossing:ReturnType<typeof bridge>|undefined
 const southBridge=()=>crossing??=bridge(root)
 const limit=(v:number)=>Math.max(0,Math.min(1,v))
 function draw(s:State,t:number,dt=.016,film=false,encounter?:EncounterStage,chapter?:CaseFrame){
  let voice:T.Object3D|undefined
  veteran.root.visible=senior.root.visible=false
  landscape(t)
  castleShield(s)
  const outdoorVoice=drawDistricts(s,t,dt,encounter,s.dialogue&&s.phase!=='enter'?scenes[s.dialogue]?.lines[s.line]?.[0]:undefined,chapter?.repair,film)
  plots.forEach(fn=>fn(s,dt));frame.visible=s.levels.mill>0
  townFx.begin()
  for(let k=townBursts.length-1;k>=0;k--){
   const b=townBursts[k]
   townFx.upgradeBurst(b.x,.14,b.z,b.age,b.r,0xffe07d)
   b.age+=dt
   if(b.age>=1.18)townBursts.splice(k,1)
  }
  townFx.end()
  foam.begin()
  if(s.assigned.mill){
   w.rotation.z=-t*1.33
   // The ten paddles throw spray only when the leading edge enters water.
   const contact=(-w.rotation.z*5/pi+.22)%1
   foam.arc(-.744,.468,2.28,.14+.42*contact,.064,.03,2.96,0xb1efe6,.91*(1-contact))
   for(let j=0;j<9;j++){
    const u=(contact-.014*j)*1.25
    if(u<0||u>1)continue
    foam.stroke(-.66-u*(.32+.28*Math.sin(j*3.7)),.469+u*(1-u)*(.44+j*.17),2.26+u*(.3+.21*Math.sin(j)),
     .119,(u-.5)*.27,-.064,.038*(1-u),0xfffbea,0x6dd4d5,1-u*u)
   }
  }
  foam.end()
  const rice=s.stockpile.farm<capacity(s,'farm'),wood=s.stockpile.mill<capacity(s,'mill')
  const open=s.assigned.mill&&!s.incident?.rescue
  supervise(t,s.assigned.farm||s.step===35)
  reap(t,s.assigned.farm,rice)
  gather(t,s.assigned.farm&&!!s.land?.seconds.includes('farm'),rice)
  cut(t,open,open&&wood)
  split(t,open&&!!s.land?.seconds.includes('mill'),wood)
  farmer.root.visible=carpenter.root.visible=genji.root.visible=sawyer.root.visible=false
  const q=task(s),invasion=!film&&q.action==='defend'&&s.dialogue!=='32',u=t/24%1
  const [x,z]=invasion?lots[q.where as Lot].at:lots.mill.at
  const yaw=invasion?angles[q.where as Lot]:0
  const local=(a:number,b:number):Point=>[x+a*Math.cos(yaw)+b*Math.sin(yaw),z+b*Math.cos(yaw)-a*Math.sin(yaw)]
  const farmRaid=invasion&&q.where==='farm'
  const staged=invasion&&(s.dialogue==='mill'||s.dialogue==='farm')
  const since=staged?s.beatTime-(q.where==='mill'?2:1):10
  const hit=since-1.73
  if(staged&&since<2.81){
   const civilian=q.where==='mill'?sawyer:farmer
   const flee=Math.max(0,since-.59)
   civilian.root.visible=true
   // The former diagonal crossed the keep. The service path runs along
   // the left edge of both plots, away from the incoming defence party.
   const turn=T.MathUtils.smoothstep(since,.36,.59)
   const run=farmRaid?pi:pi-.226
   const path=(farmRaid?3.89:3.58)*flee
   civilian.pose(...local((farmRaid?-2.99:-3.32)+path*Math.sin(run),1.26+path*Math.cos(run)),yaw+1.16+(run-1.16)*turn,t,+!!flee,0,.035,'hurt',path)
   if(flee){
    civilian.rig.children[2].rotation.x=-2.43+.39*Math.sin(13*t)
    civilian.rig.children[4].rotation.x=-2.11-.37*Math.sin(13*t)
    civilian.mouth.visible=true
   }
  }
  breach.visible=invasion
  lord.root.visible=!film&&!s.campaign.opened
  const gateTalk=!film&&(s.dialogue==='32'||farmRaid&&since<1.18)
  if(invasion){
   breach.position.set(x,.064,z)
   breach.rotation.y=yaw
   effects.begin()
   if(q.where==='mill'&&hit>0){
    for(let j=0;j<5;j++){
     const size=(j%2?.98:.69)*limit((hit-j*.079)*3.46)
     fire(effects,(j-2)*.64,.163,j%2?.34:-.58,t,size,j*.697,j%2===1)
    }
   }
   enemies.forEach((strike,j)=>strike(since-j*.136,t,farmRaid))
   const rushing=1-limit((since-1.18)/1.19)
   const turn=T.MathUtils.smoothstep(since,2.22,2.58)
   function rush(a:Person,dx:number,dz:number,sx:number,sz:number,face:number){
    const run=Math.atan2(sx,-sz)
    const change=Math.atan2(Math.sin(face-run),Math.cos(face-run))
    a.pose(...local(dx-sx*rushing,dz+sz*rushing),yaw+run+change*turn,t,+!!rushing,0,.035,'battle',Math.hypot(sx,sz)*(1-rushing))
   }
   // Run along the road, not through the warehouse behind the paddy or
   // the precinct wall west of the mill.
   const lead:Point=farmRaid?[-.12,4.49]:[-2.99,.12]
   const flank:Point=farmRaid?[-1.65,4.72]:[-3.78,1.29]
   rush(lord,...lead,farmRaid?-4.03:3.91,farmRaid?-.19:.09,farmRaid?pi:.84)
   rush(guard[0],...flank,farmRaid?-3.91:3.05,.06,farmRaid?2.98:1.07)
   if(farmRaid&&since>=1.18){
    veteran.root.visible=true
    rush(veteran,1.37,4.85,-3.59,-.13,-2.96)
   }
   if(!rushing){
    const stop=since-2.37,k=Math.sin(pi*limit(stop/.48))
    effects.dust(lead[0],.091,lead[1],stop,.463)
    effects.dust(flank[0],.071,flank[1],stop+.047,.35,3)
    lord.plant(.189,-.111,.704-.135*k,.047*k,.053)
    lord.nodes.Torso.rotation.x+=.107+.33*k
    lord.nodes.Forearm_R.rotation.x=-1.16-.14*k
    lord.nodes.Arm_R.rotation.x=-.28-.29*k
    guard[0].plant(.144,-.14,.676-.069*k,.047*k,.063)
    guard[0].nodes.Torso.rotation.x+=.21*k
    if(guard[0].spear)guard[0].spear.rotation.x=.73+.195*k
   }
   effects.end()
   if(since<1.18)lord.root.visible=guard[0].root.visible=false
   else guard[0].root.visible=true
   if(s.dialogue&&s.phase!=='enter'){
    const who=scenes[s.dialogue]?.lines[s.line]?.[0]
    const speaker=who==='lord'?lord:who==='guard'?guard[0]:who==='veteran'?veteran:who==='farmer'?farmer:who==='carpenter'?carpenter:null
    if(speaker?.root.visible){speaker.reply(s.lineTime);voice=speaker.head}
   }
  }else{
   guard[0].root.visible=!film&&!s.incident?.rescue&&!gateTalk
   travel(lord,loop,u,t,.101)
   guard[0].pose(gx-.78,gz+1.74,.425,t,0,0,.04)
  }
  // Two released men arrive, but only the assigned worker operates the
  // saw. Keep the speaker on the apron even before the mill is rebuilt.
  if(!film&&!invasion&&s.step>=18&&s.step<=20){
   carpenter.root.visible=!open
   if(!open)carpenter.pose(x+.82,z-4.35,-pi/2,t,0,0,.08)
   genji.root.visible=true
   genji.pose(x-.98,z-4.35,open?-.71:pi/2,t,0,0,.08)
  }
  if(gateTalk){
   lord.root.visible=guard[0].root.visible=false
   const who=s.dialogue==='32'?scenes['32'].lines[s.line]?.[0]:undefined
   voice=southBridge().draw(11,t,undefined,who,s.lineTime)
  }else if(crossing)crossing.root.visible=false
  if(!film&&!invasion&&!gateTalk&&s.dialogue&&(s.phase!=='enter'||s.dialogue==='37')){
   const who=scenes[s.dialogue]?.lines[s.line]?.[0]
   const where=scenes[s.dialogue]?.lines[s.line]?.[2]??scenes[s.dialogue]?.look
   if(s.dialogue==='17'||s.dialogue==='21'){
    lord.pose(x+.82,z-4.35,-pi/2,t,0,0,.09)
    senior.root.visible=true
    senior.pose(x-.98,z-4.35,pi/2,t,0,0,.09)
   }
   if(where&&['33','34','37','respect'].includes(s.dialogue)){
    const [x,z]=where,field=s.dialogue==='33'||s.dialogue==='34'
    const pos=(a:Person,dx:number,dz:number,yaw:number)=>{
     a.root.visible=true
     a.pose(x+dx,z+dz,yaw,t,0,0,.09)
    }
    if(s.dialogue==='37'){
     // Height of tread 9 in the level-one keep, including the plot base.
     const toElder=s.line<3?0:s.line===3?T.MathUtils.smoothstep(s.lineTime,0,.49):1
     // Both listeners stand on the apron. Stagger them along the
     // diagonal sight line so neither disappears behind the gate eaves.
     const left=1.60,right=1.90,near=3.46,far=2.74,stair=2.79
     const toGuard=Math.atan2(right,far-stair),toClerk=Math.atan2(-left,near-stair)
     lord.pose(x,z+stair,toGuard+(toClerk-toGuard)*toElder,t,0,0,.05+9*.61*1.28*.333/3)
     senior.root.visible=guard[1].root.visible=true
     senior.pose(x-left,z+near,toClerk+pi,t,0,0,.018)
     guard[1].pose(x+right,z+far,toGuard-pi,t,0,0,.018)
    }else if(field){
     pos(lord,.1,2.94,-2.06)
     pos(senior,-2.7,1.46,1.03)
     pos(veteran,-1.67,2.63,-2.41)
    }else{
     pos(lord,-2.62,2.76,2.96)
     pos(senior,-2.7,1.46,.14)
     pos(guard[1],-1.7,2.45,-1.73)
    }
   }
   const speaker=who==='carpenter'?carpenter:who==='gang'?genji:who==='lord'?lord:who==='guard'?guard[0]:who==='soji'?guard[1]:who==='veteran'?veteran:who==='elder'?senior:null
   if(s.phase!=='enter'&&speaker?.root.visible){speaker.reply(s.lineTime);voice=speaker.head}
  }
  men.forEach((a,j)=>{
   a.root.visible=!film&&!invasion&&!gateTalk
   travel(a,loop,(u+1-(j+1)*.048)%1,t,.103)
  })
  guard[1].root.visible=!film&&!gateTalk
  if(!gateTalk&&!['37','respect'].includes(s.dialogue))guard[1].pose(gx+.78,gz+1.74,-.431,t,0,0,.04)
  site.visible=!!s.order&&s.order.left>0
  if(s.order&&s.order.left>0){
   const k=s.order.lot,[x,z]=lots[k].at
   site.position.set(x,.079,z);site.rotation.y=angles[k]
   const showWorks=k==='castle'&&current(s)?.id===117
   if(showWorks)repairs??=keepWorks(site)
   if(repairs)repairs.visible=showWorks
   const upgrade=k==='mill'&&s.levels.mill>0
   worker.pose(k==='castle'?2.67:upgrade?-.14:.53,k==='castle'?3.41:upgrade?4.63:3.02,-pi/2,t)
   build(s.order.time-s.order.left)
  }
  if(chapter)lord.root.visible=false
  return outdoorVoice??voice
 }
 return {draw,slide,southBridge}
}
function map(root:T.Group){
 batch(root,terrain)
 batch(root,g=>token(g,'home',true),home[0],0,home[1]);shade(root,...home,10,9,.146)
 const homeShield=wardDome(root,home,6.4)
 const places=keys(sites).map(k=>{
  const [x,z]=sites[k].at;shade(root,x,z,6.85,6.4,.146)
  const list=[false,true].map(won=>batch(root,g=>token(g,k,won),x,0,z))
  return (s:State)=>{list[1].visible=s.owned.includes(k);list[0].visible=!list[1].visible}
 })
 // Allocate a column only when the player sends it. A site has at most one order.
 function column(){
  const container=group(root)
  const party=(['147','147-patrol','147-jailer'] as const).map((role,i)=>new Person(container,role,.626,i*1.37))
  const line=Array.from({length:19},()=>batch(container,g=>{
   for(const i of [-1,1])box(g,0x009e98,.1*i,0,0,.179,.068,.435).rotation.y=-i*.86
  }))
  return {container,party,line}
 }
 const columns:ReturnType<typeof column>[]=[]
 return (s:State,t:number)=>{
  homeShield(s)
  places.forEach(fn=>fn(s))
  const active=marches(s)
  while(columns.length<active.length)columns.push(column())
  columns.forEach(({container,party,line},index)=>{
   const m=active[index]
   container.visible=!!m
   if(!m)return
   const r=route(m.site),f=1-m.left/m.time
   line.forEach((a,i)=>{
    const u=.107+.802*(i+(t*3%1))/19,pt=along(r,u)
    a.position.set(pt[0],.151,pt[1]);a.rotation.y=heading(pt,along(r,u+.024))
   })
   party.forEach((a,j)=>travel(a,r,.173+.739*f-.058*j,t,.267))
  })
 }
}
export class View{
 canvas:HTMLCanvasElement
 renderer:T.WebGLRenderer
 scene=new T.Scene()
 camera=new T.OrthographicCamera(-8,8,14,-14,.1,140)
 focus:Point=[0,19]
 faces=portraits()
 private jailerAt:Point=[.48,5.73]
 private speaker?:T.Object3D
 private prisonSpeech:ReturnType<typeof portraitSpeech>
 private dots:ReturnType<typeof speakingDots>
 sun!:T.DirectionalLight
 software=false
 width=16;pitch=.717
 kind:Scene='prison'
 root={prison:new T.Group(),city:new T.Group(),world:new T.Group(),wing:new T.Group(),room:new T.Group()}
 perspective=new T.PerspectiveCamera(2*Math.atan(45/228.34474*H/W)*180/pi,W/H,.1,120)
 jailWing?:ReturnType<typeof blackwall>
 compound=new T.Group()
 keep=new T.Group()
 annex?:ReturnType<typeof landHall>
 trail?:ReturnType<typeof stationTrail>
 warden?:Person
 roomTravel=0
 dojoFacing=pi
 priorRoomPos:Point=[0,4.7]
 practice=new T.Group()
 wing?:ReturnType<typeof wingHall>
 street=new T.Group()
 streetDraw?:ReturnType<typeof raid>
 private lettering?:ReturnType<typeof soundMarks>
 private readonly hits:SoundMark[]=impacts.map(({point,ink,word:[x,y,word,angle,weight]},i)=>({
  at:ink,point:new T.Vector3(...point),word,angle,
  dx:[-4,5,-5,8,-6,6,-6][i],dy:[-12,-3,-11,0,-11,0,-13][i],
  size:weight*11.3,span:weight>1?.97:.63,edge:[x/824,y/1464]
 }))
 private readonly shaftBlock:SoundMark[]=[{at:6.34,point:new T.Vector3(.31,1.64,.21),word:'啪！',angle:-21,size:9.4,dx:12,dy:-9,span:.64}]
 streetCam=new T.PerspectiveCamera(42,W/H,.1,160)
 cityGoal:Point=[...lots.castle.at];zoom=1
 ray=new T.Raycaster();plane=new T.Plane(new T.Vector3(0,1,0),0)
 projected=new T.Vector3();ndc=new T.Vector2()
 raidBg=new T.Color(0xbcc5c8);raidFog=new T.Fog(0xbcc5c8,85,210)
 cityAim(p:Point,zoom=1){this.cityGoal=[...p];this.zoom=zoom}
 private preview?:ReturnType<typeof questPan>
 showObjective(s:State,at:Point){
  // A scene change already has its own cut. Never pan across map spaces.
  if(this.kind===(s.land?.hall==='blackwall'&&s.scene==='room'?'room':'prison'))
   this.preview=questPan(s,this.focus,at)
 }
 readonly encounter=new EncounterStage()
 private lastCityClock=0
 private closingOnWolf=false
 encounterAim(index:number|null){this.encounter.select(index,this.lastCityClock)}
 get raisingFlag(){return !!this.encounter.flag}
 raiseFlag(s:State,area:number,done:()=>void){return this.encounter.raiseFlag(s,area,done)}
 get herding(){return !!this.encounter.herd}
 startHerd(s:State,done:()=>void){return this.encounter.startHerd(s,done)}
 private jailStage?:ReturnType<typeof indoor>
 get jail(){
  return this.jailStage??=indoor(this.root.prison,head=>this.speaker=head,this.inmateHeads,this.inmateProgress,this.jailerAt)
 }
 inmateHeads=new Map<string,[number,number,number]>()
 inmateProgress=new Map<string,number>()
 hearing:CourtView|null=null
 courtZoom=0
 town?:ReturnType<typeof town>
 private prepareTown(){return this.town??=town(this.root.city)}
 // The first visible street frame needs the town, fleeing cast, wagon and
 // the fire effects. Do this once under the loader on early saves only.
 // Keep it independent of the incident controller and the audio timeline.
 prepareStreet(s:State){
  if(this.streetDraw)return
  const kind=this.kind,light=this.sun.position.clone(),aim=this.sun.target.position.clone()
  const layers=[...Object.values(this.root),this.street]
  const visible=layers.map(layer=>layer.visible)
  try{
   for(const t of streetPreviews){
    this.draw({...s,incident:{time:streetAt+t,from:[...s.pos]}},0,false)
   }
  }finally{
   this.renderer.clear()
   this.kind=kind
   this.town?.slide(0)
   this.sun.position.copy(light);this.sun.target.position.copy(aim)
   layers.forEach((layer,i)=>layer.visible=visible[i])
  }
 }
 prepareGate(s:State){
  // A warm mesh cache alone doesn't cover shader compilation and the first
  // district draw. Do a single, silent, zero-delta pass while loading.
  // No story action, audio or timer sees the preview state.
  // Use the real canvas under the opaque loading screen. A render target
  // selects a different output color space and compiles different programs.
  const kind=this.kind,width=this.width,focus=this.focus
  this.focus=[...focus]
  try{
   this.draw({...s,scene:'city',incident:undefined,dialogue:'32',phase:'enter',line:0,beatTime:0,lineTime:0},0,false)
  }finally{
   this.renderer.clear()
   this.kind=kind;this.width=width;this.focus=focus
  }
 }
 cityForOpening(s:State){
  const root=this.root.city,stage=this.prepareTown()
  return {root,slide:stage.slide,draw(t:number){
   stage.draw(s,t,.016,true)
   liveWeather(root,'frontier',t)
  }}
 }
 map?:ReturnType<typeof map>
 constructor(canvas:HTMLCanvasElement,private readTake?:typeof import('./voice.ts').voiceClock){
  this.canvas=canvas
  const r=this.renderer=new T.WebGLRenderer({canvas,antialias:!mobile,powerPreference:'high-performance'})
  const gl=r.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info')
  this.software=!!info&&/SwiftShader|llvmpipe|Microsoft Basic/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
  r.setClearColor(0xedd193)
  r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap
  const sun=this.sun=daylight(this.scene,this.software?1024:2048).sun
  sun.shadow.radius=3.15
  Object.assign(sun.shadow.camera,{left:-20,right:20,top:23,bottom:-23,near:.2,far:56})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias=-.00022;sun.shadow.normalBias=.029
  this.root.room.add(this.keep)
  const [practiceX,practiceZ]=stationOrigin('practice')
  this.practice.position.set(practiceX,0,practiceZ)
  this.root.prison.add(this.compound,this.practice)
  this.scene.add(...Object.values(this.root))
  this.root.city.add(this.street)
  this.street.position.set(lots.prison.at[0],0,lots.prison.at[1])
  this.street.scale.setScalar(cityUnit)
  this.street.visible=false
  this.scene.background=new T.Color(0x849c9a)
  this.prisonSpeech=portraitSpeech(canvas)
  const story=document.getElementById('story')
  this.dots=speakingDots(canvas,()=>{
   if(!story||story.hidden)return null
   const bust=story.querySelector<HTMLElement>('#edo-bust[src]')
   return bust&&bust.offsetWidth>0&&bust.offsetHeight>0?bust:story.querySelector<HTMLElement>('.story-card')
  })
  this.resize()
 }
 syncDots(expectedRole?:string){this.dots.sync(expectedRole)}
 resize(){
  syncStage(this.canvas.parentElement??this.canvas)
  const h=stage.h,aspect=W/h
  const w=Math.min(Math.max(this.canvas.clientWidth*devicePixelRatio,this.software?486:686),this.software?720:1152)
  sizeScene(this.renderer,w,Math.round(w*h/W))
  this.perspective.aspect=aspect
  this.perspective.fov=2*Math.atan(45/228.34474*h/W)*180/pi
  this.perspective.updateProjectionMatrix()
  this.streetCam.aspect=aspect
  this.streetCam.fov=2*Math.atan(Math.tan(42*pi/360)*(h/BASE_H))*180/pi
  this.streetCam.updateProjectionMatrix()
 }
 private stationHall?:string
 private shadowAge=0
 private shadowAim=new T.Vector3()
 private shadowMode=''
 project(pt:Point,y=0):Point{
  return this.stationProject(this.stationHall?toStation(pt,this.stationHall):pt,y)
 }
 stationProject(pt:Point,y=0):Point{
  const v=this.projected.set(pt[0],y,pt[1]).project(this.kind==='prison'?this.perspective:this.camera)
  if(v.z>1||v.z< -1)return [-5000,-5000]
  return [(1+v.x)*W/2,(1-v.y)*stage.h/2]
 }
 unproject(x:number,y:number):Point{
  this.ray.setFromCamera(this.ndc.set(2*x/W-1,1-2*y/stage.h),this.kind==='prison'?this.perspective:this.camera)
  const v=this.ray.ray.intersectPlane(this.plane,this.projected)
  const point:Point=v?[v.x,v.z]:[...this.focus]
  return this.stationHall?fromStation(point,this.stationHall):point
 }
 draw(s:State,dt:number,work:boolean,chapter?:CaseFrame){
  this.speaker=undefined
  if(s.incident||!s.dialogue)this.dots(this.camera)
  const kind=s.scene,t=s.clock,city=kind==='city'
  const attached=kind==='room'&&!!s.land&&s.land.hall!=='blackwall'&&!onPlot(s)
  this.stationHall=attached?stationFrame(s):kind==='wing'?'practice':undefined
  const prison=kind==='prison'||kind==='wing'||onPlot(s)||attached
  const k=(prison?'prison':kind)!==this.kind||this.width===16?1:1-Math.exp(-dt*(city?11:8.5))
  this.kind=prison?'prison':kind
  for(const id of keys(this.root))this.root[id].visible=this.kind===id
  const crossing=!!s.incident?.bridge
  // Keep the incident cast on the real approach. The entrance is shared
  // with the arrival, so a skip, replay exit or reload must close it too.
  const raidActive=!!s.incident&&!crossing&&!s.incident.rescue
  if(raidActive&&!this.streetDraw)this.streetDraw=raid(this.street,this.prepareTown().slide)
  if(this.street.visible&&!raidActive)this.town?.slide(0)
  this.street.visible=raidActive&&s.incident!.time>=streetAt
  if(!this.street.visible&&!crossing)this.lettering?.clear()
  if(crossing){
   // Older contact saves still carry the indoor scene id.
   for(const id of keys(this.root))this.root[id].visible=id==='city'
   const town=this.prepareTown()
   town.draw(s,t,dt,true)
   const stage=town.southBridge()
   stage.draw(s.incident!.time,t,this.streetCam)
   this.sun.target.position.copy(stage.root.position)
   this.sun.position.set(-20,15,-5.2).add(this.sun.target.position)
   this.sun.shadow.needsUpdate=true
   const {background,fog}=this.scene
   this.scene.background=this.raidBg
   this.raidFog.near=7;this.raidFog.far=29;this.scene.fog=this.raidFog
   try{
    liveWeather(this.root.city,'frontier',t)
    drawWarm(this.renderer,this.scene,this.streetCam,'city',this.streetCam.userData.focusDistance)
    ;(this.lettering??=soundMarks(this.renderer)).draw(this.streetCam,this.shaftBlock,s.incident!.time,stage.root)
   }finally{Object.assign(this.scene,{background,fog})}
   return
  }
  if(this.street.visible){
   for(const id of keys(this.root))this.root[id].visible=id==='city'
   const {time,captionAt}=s.incident!
   this.prepareTown().draw(s,t,dt,true)
   this.streetDraw!(time-streetAt,this.streetCam,(captionAt??time)-streetAt,this.readTake)
   const {aim,focusDistance,fogNear,fogFar}=this.streetCam.userData
   this.sun.target.position.fromArray(aim)
   this.sun.position.set(-13,24,12).add(this.sun.target.position)
   const {background,fog}=this.scene
   this.scene.background=this.raidBg
   this.raidFog.near=fogNear;this.raidFog.far=fogFar
   this.scene.fog=this.raidFog
   this.sun.shadow.needsUpdate=true
   try{
    liveWeather(this.root.city,'frontier',t)
    drawWarm(this.renderer,this.scene,this.streetCam,'city',focusDistance)
    ;(this.lettering??=soundMarks(this.renderer)).draw(this.streetCam,this.hits,time-streetAt,this.street)
   }finally{
    Object.assign(this.scene,{background,fog})
   }
   return
  }
  const beat=scenes[s.dialogue],line=beat?.lines[s.line]
  this.hearing=prison?this.jail(s,t,dt,work,chapter):null
  if(prison&&(s.land||this.annex))(this.annex??=landHall(this.root.prison))(s,t)
  if(prison&&(s.land||this.trail||kind==='wing'))(this.trail??=stationTrail(this.root.prison))(s,work)
  const aim:Point|null=prison&&!attached?(s.dialogue==='drill'?[1.04,30.16]:shotFocus(s,this.jailerAt)):null
  const close=this.hearing?.mix??0
  const latch=prison&&s.dialogue==='11'&&line?.[0]==='elder'?T.MathUtils.smoothstep(s.lineTime,0,.72):0
  const statement=close&&(s.dialogue==='11'||s.dialogue==='14')?T.MathUtils.smoothstep(s.beatTime,0,.48):0
  this.courtZoom+=(close*(1-latch)*(1-.24*statement)-this.courtZoom)*(prison?k:1)
  const zoom=this.courtZoom
  const framing=city?cityShot(s):null
  const shot=framing?.focus?{...framing,at:framing.focus}:framing
  if(city){
   this.lastCityClock=t
   this.encounter.update(s)
   const incoming=s.campaign.moving
   const firstPatrol=current(s)?.id===100&&s.seen.includes('p2-1')
   const cut=!!incoming&&(incoming.index===10||firstPatrol)&&incoming.left<.207&&!s.dialogue
   if(cut&&!this.closingOnWolf&&this.canvas.parentElement)wolfBattleCut(this.canvas.parentElement)
   this.closingOnWolf=cut
  }
  const field=city?this.encounter.shot(s,this.cityGoal,this.zoom):null
  const atKeep=kind==='room'&&s.land?.hall==='blackwall'
  const report=kind==='room'&&s.land?.hall==='office'&&(current(s)?.transfer==='report'||!!s.land?.commendationUse||current(s)?.kind==='letter')
  const ward=kind==='room'&&s.land?.hall==='clinic'
  const dojo=kind==='room'&&s.land?.hall==='dojo'
  const intake=kind==='room'&&s.land?.hall==='office'&&!report
  const wTarget=prison?23.8*45/114.17237:atKeep?(s.workTime?6.7:9.6):city?cityWidth*(chapter?.scale??shot?.scale??field?.scale??this.zoom):kind==='room'?14.2:20.43
  this.width+=(wTarget-this.width)*(chapter||shot?1:k)
  this.pitch=prison?(55-22*zoom)*pi/180:city?37*pi/180:.771
  // The order to work on the next building is delivered over the site
  // just completed. Let landFocus move the camera after the exchange.
  const site=s.dialogue==='fortify'?buildings[3]:s.dialogue==='keep'?buildings[6]:undefined
  const direction=city&&beat&&free(s)&&s.dialogue!=='38'?(site?.at||line?.[2]||beat.look):null
  const centre=this.hearing?.focus
  const court:Point|null=centre&&close?[s.pos[0]+(centre[0]-s.pos[0])*close,s.pos[1]+(centre[1]-s.pos[1])*close]:null
  const east=prison&&s.pos[1]>12?T.MathUtils.smoothstep(s.pos[0],8.64,13):0
  const indoor:Point=east?[s.pos[0],s.pos[1]+Math.min(2.1,Math.max(0,18.6-s.pos[1]))*east]:[...s.pos]
  // Blend across the opening. Crossing a hard x boundary used to switch
  // both zoom and framing in one frame on the walk to the cash desk.
  const aisle=onPlot(s)&&s.pos[1]<-7?T.MathUtils.smoothstep(s.pos[0],11.9,15.05)*
   (1-T.MathUtils.smoothstep(s.pos[0],20.65,24.1)):0
  if(aisle){
   const across=s.land?.hall==='west'
   indoor[0]+=(across?.54:-.18)*aisle
   indoor[1]+=(Math.max(-25.25,s.pos[1]-(across?.32:.14))-s.pos[1])*aisle
  }
  if(prison&&current(s)?.id===58&&Math.abs(s.pos[0])<4){indoor[0]=.56*s.pos[0];indoor[1]=s.pos[1]+.24}
  if(prison&&!attached&&(targetPost(s)==='claim'||s.dialogue==='sendRiders')){
   const w=(1-T.MathUtils.smoothstep(Math.abs(s.pos[0]-posts.claim.gate[0]),4.7,6.2))*
    T.MathUtils.smoothstep(s.pos[1],8.8,11.2)*(1-T.MathUtils.smoothstep(s.pos[1],21.5,24))
   indoor[0]+=(posts.claim.gate[0]-indoor[0])*.44*w
   indoor[1]+=(posts.claim.gate[1]-indoor[1])*.32*w
  }
  if(prison&&s.dialogue==='complaint'){indoor[0]=.05;indoor[1]=20.99}
  // At both hires the officer is on the near side of the player.
  // Frame both above the portrait until the exchange changes speaker.
  if(prison&&(s.dialogue==='3'||s.dialogue==='7')&&s.line<2)indoor[1]=25.57
  // Frame the working holding pen until the two speakers finish. Fresh
  // lobby entry frames the magistrate beside the pen and eases back locally;
  // legacy mid-hall saves still cut cleanly back to the far wall.
  const pen=onPlot(s)&&s.dialogue==='east'
  const leavePen=onPlot(s)&&this.focus[1]>12&&s.pos[1]<-8
  if(pen){
   indoor[0]=s.pos[1]>12?4.9:6.82
   indoor[1]=s.pos[1]>12?20.65:20.04
  }
  const inCell=atKeep?T.MathUtils.smoothstep(-s.wingPos[1],9,11.1):0
  const goal:Point=chapter?[...chapter.at]:attached?[...s.wingPos]:atKeep?[s.wingPos[0]*(.42+.58*inCell)+.32*inCell,s.wingPos[1]+(s.workTime&&(s.land?.prisonStop==='warden'||current(s)?.transfer==='warden')?.92:-.88)]:prison?aim??court??indoor:city?shot?.at??field?.at??direction??this.cityGoal:
   kind==='room'?[beat?beat.look[0]*.6:s.wingPos[0]*.61,0]:[0,-.631]
  // The elder is pointing out the mud on the prisoner. Keep his whole
  // body clear of the portrait, then ease back along the existing pan.
  if(prison&&s.step===0&&(s.dialogue==='0'||s.approach)){
   goal[1]+=3.26*(1-T.MathUtils.smoothstep(s.approach?.time??0,0,1.5))
  }
  // Leave space in the lower half of the shot for the dialogue portrait.
  if(court){
   court[1]+=3.03*statement
   court[0]+=(1.23-court[0])*latch;court[1]+=(-19.43-court[1])*latch
  }
  if(ward&&s.wingPos[0]>=-7&&s.wingPos[0]<=5){
   // After the shutters open keep the stool and the dispensary in frame
   // together as the player walks from the admission marker to the cabinet.
   const [x,z]=s.wingPos
   const open=s.land!.done.includes(102)
   goal[0]=open?Math.min(.92*x,-2.04+Math.max(0,x-.56)*.87):.68*x-.41
   if(current(s)?.id===66&&!s.dialogue)goal[0]=Math.max(goal[0],-2.31)
   goal[1]=z+(s.dialogue==='recover'?1.32:-.7)
   if(s.dialogue==='doctor'){
    // Frame the cross-traffic above the elder's portrait. Ease back to
    // the normal player view as the hiring marker becomes actionable.
    goal[0]=-2.32
    goal[1]=z+3.96
   }
  }
  if(dojo&&Math.abs(s.wingPos[0])<4.1&&s.wingPos[1]<5.5){
   const [x,z]=s.wingPos,lock=1-T.MathUtils.smoothstep(z,2.2,5.5)
   goal[0]=x*(1-.38*lock);goal[1]=z-.38*lock
   if(s.dialogue==='dojoOpen'||s.dialogue==='coach')goal[1]=z+.86
  }
  if(report){goal[0]=0;goal[1]=4.1}
  if(intake){
   const [x,z]=s.wingPos
   const inRoom=s.dialogue==='witness'||s.dialogue==='petition'?1:
    (1-T.MathUtils.smoothstep(Math.abs(x),5.2,7.8))*
    T.MathUtils.smoothstep(z,-5.4,-4.0)*
    (1-T.MathUtils.smoothstep(z,7.2,8.8))
   if(inRoom>0){
    let gx=.69*x+.59,gz=z-.52
    // On standing up, keep the south desk and the hiring price in
    // the same shot. The player still has to walk around the furniture.
    if(current(s)?.id===61)gx=Math.min(gx,.43*x+.17)
    if(s.dialogue==='witness'){gx=.76;gz=3.04}
    if(s.dialogue==='petition'){
     gx=s.line<3?tableX:2.47
     gz=s.line<3?4.42:5.72
    }
    goal[0]+=(gx-goal[0])*inRoom
    goal[1]+=(gz-goal[1])*inRoom
   }
  }
  if(attached){
   const [ox,oz]=stationOrigin(this.stationHall)
   goal[0]+=ox;goal[1]+=oz
  }
  const tracking=!!field&&(this.encounter.crossing||!!s.campaign.moving)
  const backToEscort=prison&&s.step===31&&!s.dialogue&&this.focus[1]>7&&s.pos[1]<-10
  const rate=chapter||aim&&!s.office||shot||pen||leavePen||backToEscort?1:field&&k<1?1-Math.exp(-dt*(tracking?12:this.encounter.selected!==null?7.5:5.6)):k
  // Sample after the normal shot and room offsets. The pan already has an
  // easing curve, so a second follow filter would never reach the marker.
  const preview=chapter?undefined:this.preview?.(s,dt,goal)
  if(preview){
   this.focus[0]=preview[0];this.focus[1]=preview[1]
  }else{
   this.preview=undefined
   this.focus[0]+=(goal[0]-this.focus[0])*rate;this.focus[1]+=(goal[1]-this.focus[1])*rate
  }
  const cam=prison?this.perspective:this.camera,w=this.width/2,h=w*stage.h/W
  if(!prison)Object.assign(cam,{left:-w,right:w,top:h,bottom:-h})
  const r=prison?(23.8+2.8*aisle)-12.61*zoom:65,y=prison?1-.14*zoom:city?.5:0,yaw=city?-pi/4:0
  const shake=s.dialogue==='15'&&s.line>0&&s.beatTime>=1?.28*Math.max(0,1-(s.beatTime-1)/.52):0
  const x=this.focus[0]+shake*Math.sin(t*70),z=this.focus[1]+shake*Math.sin(t*63)
  cam.position.set(x+r*Math.sin(yaw)*Math.cos(this.pitch),y+r*Math.sin(this.pitch),z+r*Math.cos(yaw)*Math.cos(this.pitch))
  cam.lookAt(x,y,z);cam.updateProjectionMatrix();cam.updateMatrixWorld()
  if(kind==='city')this.speaker=this.prepareTown().draw(s,t,dt,false,this.encounter,chapter)
  if(kind==='world')(this.map??=map(this.root.world))(s,t)
  this.keep.visible=atKeep;this.compound.visible=attached
  if(atKeep)(this.jailWing??=blackwall(this.keep))(s,t)
  else if(attached){
   const [ox,oz]=stationOrigin(this.stationHall)
   this.compound.position.set(ox,0,oz)
   const hero=this.warden??=new Person(this.compound,'lord',1.03,0)
   const [x,z]=s.wingPos,[a,b]=this.priorRoomPos,moving=x!==a||z!==b
   const interview=s.land?.hall==='office'&&s.dialogue==='petition'&&s.line<3
   const writing=interview||intake&&current(s)?.id===60&&s.workTime>0
   if(moving)this.roomTravel+=Math.min(.7,Math.hypot(x-a,z-b))
   const yaw=writing?-pi/2:moving?Math.atan2(x-a,z-b):report?s.workTime>=2.55?-1.65:1.12:intake&&s.dialogue==='witness'?-.14:intake&&s.dialogue==='petition'?2.61:work?pi:.39
   hero.pose(writing?recordSeat[0]:x,writing?recordSeat[1]:z,yaw,t,+moving,0,intake&&z<6.15&&x<4&&x>0?officeGround(z):.062,'idle',this.roomTravel)
   if(dojo){
    // Retain the last walking direction on release, including when carrying
    // straw targets. Face the clerk during the instruction at the training door.
    if(moving)this.dojoFacing=Math.hypot(x-a,z-b)>1.28?pi:yaw
    if(s.dialogue==='coach'||s.dialogue==='dojoOpen'){
     const turn=Math.atan2(dojoClerk[0]-x,dojoClerk[1]-z)-this.dojoFacing
     this.dojoFacing+=Math.atan2(Math.sin(turn),Math.cos(turn))*k
     if(line?.[0]==='lord')hero.reply(s.lineTime)
    }
    else if(s.land?.weights&&s.workTime>0)this.dojoFacing=-pi/2
    else if(s.workTime>0)this.dojoFacing=pi
    hero.root.rotation.y=this.dojoFacing
   }
   if(ward)clinicCare(hero,s,t,moving)
   else if(writing){
    hero.sit()
    if(interview&&s.line===1)hero.reply(s.lineTime)
    if(!interview&&s.workTime<2.5)hero.head.rotation.y=-.54
   }else if(intake&&s.dialogue==='witness'){
    hero.reply(s.lineTime)
   }else if(report){
    if(s.workTime>=2.55&&s.workTime<5.01)hero.reply(s.workTime-2.55)
   }else if(work&&!moving){
    if(s.workTime>.2)hero.reply(s.workTime-.2)
    else hero.bow(.29+.13*Math.sin(t*3.1))
   }
   dojoCare(hero,s,t)
   hero.ground(t)
   if(line)this.speaker=line[0]==='lord'?hero.head:s.land?.hall==='office'?this.root.prison.getObjectByName('office-'+line[0]):ward?this.root.prison.getObjectByName('clinic-'+line[0]):dojo?this.root.prison.getObjectByName('dojo-'+line[0]):undefined
   this.priorRoomPos=[x,z]
  }
  this.practice.visible=prison&&practiceOpen(s)
  if(this.practice.visible)(this.wing??=wingHall(this.practice))(s,t,work&&kind==='wing',kind==='wing')
  const outdoor=city||kind==='world'
  this.sun.target.position.set(this.focus[0],0,this.focus[1])
  this.sun.position.set(city?-20:outdoor?-13:-11,city?15:18,city?-5.2:outdoor?7:8.1).add(this.sun.target.position)
  const color=this.scene.background as T.Color
  color.setHex(city?0xa1adb0:outdoor?0xa8b4b6:0x849c9a)
  if(outdoor){
   const fog=this.scene.fog??=new T.Fog(color,76,195)
   fog.color.copy(color)
  }else this.scene.fog=null
  liveWeather(this.root[this.kind],outdoor?'frontier':'interior',t,city)
  const followingHire=s.dialogue==='28'&&!s.line&&s.lineTime<3.1
  const focusPoint=preview??(followingHire?this.jailerAt:prison&&!court&&!aim?s.pos:kind==='wing'||kind==='room'?s.wingPos:this.focus)
  // The office lintel crosses the belt rather than the face at this mark.
  // Probe the lower torso as well as the heads of both actors in the doorway.
  const atDoor=prison&&s.step===1&&Math.abs(s.pos[0]-posts.office.gate[0])<1.05
  // At the north gate the horizontal beam crosses the jailer's belt
  // and rope. Test that sight line while the camera is following him.
  const aimHeight=followingHire?.46:atDoor?.58:1
  if(this.speaker&&line&&s.phase!=='enter'){
   const cue=s.dialogue+'_'+s.line
   const opening=aperture(cue,this.readTake?.(cue))
   const tone=expression(line[0],s.dialogue,s.line)??(s.dialogue==='11'&&line[0]==='carpenter'?'soft':'talk')
   // Silent dialogue still has the existing speaking gesture during typing.
   const fallback=s.lineTime<line[1].length/25?.63*Math.max(0,Math.sin(17*s.lineTime)):0
   speakFace(this.speaker,tone,t,opening??fallback)
  }
  // Occlusion already updates all world matrices in this set. Run it after
  // the last change of pose and share that result with the mobile renderer.
  const updatedRoot=this.root[this.kind]
  protectView(updatedRoot,cam,[focusPoint[0],aimHeight,focusPoint[1]],dt,outdoor?5.8:.48)
  const light=prison?'station':city?'city':outdoor?'outdoor':atKeep||dojo?'courtyard':ward?'clinic':'indoor'
  // A steady key can reuse the previous depth map for one frame. Invalidate
  // on a camera jump, a scene cut or a long frame. Combat has its own sun.
  const shadow=this.sun.shadow
  if(mobile){
   this.shadowAge+=dt
   const redraw=!shadow.map||!dt||this.shadowMode!==light||this.shadowAge>=.031||
    this.shadowAim.distanceToSquared(this.sun.target.position)>.16
   shadow.autoUpdate=redraw
   if(redraw){
    this.shadowAge=0;this.shadowMode=light;this.shadowAim.copy(this.sun.target.position)
   }
  }
  try{drawWarm(this.renderer,this.scene,cam,light,city?undefined:r,updatedRoot)}
  finally{if(mobile)shadow.autoUpdate=true}
  const chief=atKeep&&s.land?.prisonStop==='warden'
  const grant=atKeep&&current(s)?.transfer==='warden'
  const speaking=(chief||grant||report)&&s.workTime>0&&!s.land?.commendationClaim
  const clinic=current(s)?.actor===133
  this.prisonSpeech(cam,s.workTime,!speaking?[]:report?[
   [0,139,this.root.prison.getObjectByName('office-elder'),'大场源藏',clinic?'大人，伤员还在等大夫！':'大人，牢里又闹起来了。',clinic?'report_clinic_0':'report_dojo_0'],
   [2.55,141,this.warden?.head,'赤松景久',clinic?'老中奉书到了，准建疗伤所。':'江户已准我们开设道场。',clinic?'report_clinic_1':'report_dojo_1'],
   [5.01,139,this.root.prison.getObjectByName('office-elder'),'大场源藏',clinic?'我这就去请大夫！':'明早就叫捕吏来操练！',clinic?'report_clinic_2':'report_dojo_2']
  ]:chief?[
   [0,141,this.keep.getObjectByName('lord'),'赤松景久','奉命押解重犯。','blackwall_chief_0'],
   [2.01,150,this.keep.getObjectByName('warden'),'典狱长','北门开了。送去右手边的专牢。','blackwall_chief_1']
  ]:[
   [0,140,this.keep.getObjectByName('envoy'),'风间铃',clinic?'少主已收押。请接老中奉书！':'烽火楼已收复。请接老中奉书！',clinic?'blackwall_envoy_heir':'blackwall_envoy_wolf'],
   [envoyReplyAt,141,this.keep.getObjectByName('lord'),'赤松景久','替赤松百姓谢过了。','blackwall_envoy_reply']
  ])
  this.canvas.parentElement?.toggleAttribute('data-keep-talk',speaking)
  this.dots(cam,this.speaker,s.phase==='enter'?'':line?.[0],s.lineTime)
  if(line&&s.phase!=='enter')this.faces(this.renderer,line[0],t,(line[0]==='carpenter'?s.step>=5:s.step>=9)&&s.step<18&&s.dialogue!=='first',s.lineTime<line[1].length/25?s.lineTime:-1,s.dialogue,s.line)
 }
}
