import {daylight} from './engine/edo-scenes/daylight'
import {liveWeather} from './engine/edo-scenes/weather'
import * as T from 'three'
import {pi,bake,group,put,box,cyl,puff,shade,gold,teal,cream,ink} from './engine/kit'
import {city,plot,wheel,terrain,token} from './engine/outdoors'
import {protectView} from './engine/occlusion'
import {Person} from './engine/people'
import type {Role} from './engine/people'
import {millHand,riceHand,riceHead,builder} from './workers'
import {posts,cells,keys,lots,sites,home,along,route,distance} from './design'
import type {Point,Scene,Lot} from './design'
import {task,free,targetPost} from './game'
import type {State} from './game'

const W=824,H=1464
import {jailSet} from './engine/jail'
import {interrogation,type CourtView} from './engine/interrogation'
import {releaseEscort} from './engine/release-escort'
import {workbench} from './engine/workshop'
import {prisonActions,register,releaseWindow} from './engine/prison-actions'
import {portraits} from './engine/portraits'
import {scenes} from './story'
import {districts} from './engine/districts'
import {trade,raider} from './engine/trades'
import {fire} from './engine/fire'
import {BrushFX} from './engine/brush-fx'
import {capacity} from './game'
import {landHall,scribe} from './engine/land-hall'
import {current} from './land'
import {wingHall} from './engine/wingHall'
import {shotFocus,cityShot} from './timeline'
import {tariff,workDuration} from './deposit'
import {officePose} from './office'
import {courtHandoff,EscortTrail} from './path'
import {tether} from './engine/tether'
import {raid} from './engine/raid'
import {bridge} from './engine/bridge'
import {streetAt} from './incident'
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
function indoor(root:T.Group){
 const set=jailSet(root)
 const [lord]=actor(root,'lord',1.05),[elder]=actor(root,'elder',.932)
 const lineup=(roles:Role[],size:number)=>roles.map((role,i)=>new Person(root,role,size,i*1.37))
 const guards=lineup(['147','guard','152','150'],.872),clerks=lineup(['clerk','123','151'],.877)
 const [yachi]=actor(root,'149-held',.934),[genji]=actor(root,'142-held',.95)
 const inmates=lineup(['145','164-cell','151-cell','171-cell','148-cell','165-cell','162-cell','160-cell','156-cell','115-cell','131-cell','159-cell'],.92)
 const captives=lineup(['133-held','166-held'],.93)
 const workers=lineup(['149-work','142-work','146','171-wood'],.92)
 const benches=[workbench(root,-1),workbench(root,1)]
 const stamp=releaseWindow(root,elder)
 const print=register(root)
 const interview=interrogation(root,lord)
 const ledgers=[-6.52,6.52].map((x,j)=>{
  const room=group(root)
  const write=scribe(room,clerks[j],x,-19.115,.327)
  box(room,0x935631,x,.192,-20.094,1.62,.246,.87)
  box(room,teal,x,.319,-20.094,1.61,.016,.85)
  return (s:State,t:number)=>{
   room.visible=clerks[j].root.visible=s.step>=30||!j&&s.step===29&&s.progress>0
   if(room.visible)write(t)
  }
 })
 const [marked]=actor(root,'genji',.947)
 const [visitor]=actor(root,'farmer',.929)
 const [shop]=actor(root,'144',.93)
 const pulse=group(root)
 ring(pulse,1.01,0xfff2bd,.083);ring(pulse,1.12,0xffae21,.046)
 const disk=put(pulse,new T.Mesh(new T.CircleGeometry(.988,36),new T.MeshBasicMaterial({transparent:true,color:0xfaaa31,opacity:.47,depthWrite:false})))
 disk.rotation.x=-pi/2
 const mark=ring(root,.867,0xffda68,.061)
 const crew=[...captives,...inmates,...workers,...guards,...clerks,yachi,genji,marked,visitor,shop,elder,lord]
 const facing=new Map<Person,number>()
 const pos=(a:Person):Point=>[a.root.position.x,a.root.position.z]
 const unit=(v:number)=>Math.max(0,Math.min(v,1))
 const rope=tether(root,'押送绳'),dutyRope=tether(root,'值勤押送绳')
 const actions=prisonActions(root,lord)
 const trail=new EscortTrail()
 let intakeMove:{from:Point,aside:Point}|undefined
 let shopMove:{from:Point,pass:Point,aside:Point,end:Point,start:number,tail?:Point}|undefined
 const shopEntry=(side:number):Point=>[side*1.945,-22.88]
 let lordTravel=0,escortTravel=0
 let priorTail:Person|undefined,priorBack:Point|undefined,priorDuty=-1
 let strideOrigin:Point|undefined,bearing=0,steerTime=0
 let last:Point=[0,0],yaw=-.32,prior=-1,followed=false,age=0,afterTalk=0,elderWalk=0
 return (s:State,t:number,dt:number,working:boolean)=>{
  const i=s.step,pt=s.pos,job=s.workTime
  const newlyLoaded=prior<0||i<prior||i>prior+1
  if(newlyLoaded){
   yaw=-.32;followed=false;facing.clear()
   elderWalk=i>0?4:0
  }
  if(i!==prior){age=afterTalk=newlyLoaded?10:0}
  age=s.dialogue===String(i)?s.beatTime:age+dt
  // The second part of each exchange takes place after the actors
  // leave the desk. Do not reset their travel on each line.
  const escortBreak=i===6&&s.dialogue==='6'&&s.line>=4
  const offDuty=i===3&&s.dialogue==='3'&&s.line>=2
  afterTalk=escortBreak||offDuty?s.beatTime:s.dialogue?0:afterTalk+dt
  const shift=s.dialogue==='28'?.14+.34*Math.min(1,s.beatTime/5):s.idle/(i>=32?8:16)
  set(s,dt,working,age,i===6&&(!s.dialogue||escortBreak)&&afterTalk<1.53||i>=7&&shift>=.31&&shift<.56)
  const moved=distance(last,pt),moving=moved>.001&&!newlyLoaded&&moved<2
  if(moving)lordTravel+=moved
  const target=targetPost(s)
  if(moving)yaw=heading(last,pt)
  else if(working&&target)yaw=heading(pt,posts[target].at)
  else if(!s.dialogue)yaw+=Math.atan2(Math.sin(-.34-yaw),Math.cos(-.34-yaw))*Math.min(1,dt*2.7)
  pulse.visible=!!target&&!s.office&&!s.dialogue&&!tariff(s)&&i!==15&&!working
  if(target){
   const [x,z]=posts[target].gate;pulse.position.set(x,.119,z)
   pulse.scale.setScalar(.954+Math.sin(t*4)*.069)
  }
  mark.position.set(pt[0],.129,pt[1]);mark.visible=!s.dialogue&&!s.office&&!working
  for(const a of crew)a.root.visible=false
  rope();dutyRope()
  function show(a:Person,x:number,z:number,face=.16,work=0,walk=0,y=.09){
   a.root.visible=true;a.pose(x,z,face,t,walk,work,y)
  }
  function walk(a:Person,r:Point[],u:number){
   a.root.visible=true;travel(a,r,unit(u),t,.06)
  }
  const reachGoal=new T.Vector3()
  lord.root.visible=true
  lord.pose(...pt,yaw,t,+moving,0,.051,'idle',lordTravel)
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
  }else{
   elderWalk+=dt
   if(elderWalk<3.23)walk(elder,[[-1.45,21.02],[-6.78,16.25],[-6.85,13.45],[-6.207,13.143]],elderWalk/3.23)
  }
  stamp(t,i>0&&elderWalk>=3.23,working&&target==='exit'?job:0)
  if(i===2||i===3&&s.dialogue&&!offDuty){
   show(guards[0],2.34,23.5,heading([2.34,23.5],pt))
   const rise=i===3?unit(age/.46):0
   guards[0].waiting(t,rise)
   if(i===3&&rise===1)guards[0].bow(.68*Math.sin(pi*unit((age-.46)/.72)))
  }else if(i===3&&afterTalk<2.76){
   walk(guards[0],[[2.34,23.5],[1.22,23.58],[1.22,30.47],[3.79,30.47]],afterTalk/2.76)
  }
  // First arrest: wait until the cell is shut. The pair then enter at 4 u/s
  // and stop together in the lobby before the confrontation can take place.
  const lobby:Point=posts.lobby.at,suspect:Point=[1.26,19.06],holding:Point=[6.697,20.653]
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
  }else if(i===6&&afterTalk<2.1){
   if(afterTalk<.75)walk(guards[0],[lobby,[3.74,18.41]],afterTalk/.75)
   else if(afterTalk<1.18)show(guards[0],3.74,18.41,heading([3.74,18.41],[5.01,19.77]))
   else walk(guards[0],[[3.74,18.41],[3.15,22.47]],(afterTalk-1.18)/.92)
   if(afterTalk<1.53)walk(genji,[suspect,[4.36,19.77],[5.65,19.77],holding],afterTalk/1.53)
   else show(genji,...holding,-.53)
   if(afterTalk<.9)dutyRope(guards[0],genji)
  }else if(i>=6&&i!==16){
   show(guards[0],3.15,22.47,-.82)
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
  if(i===16||i===32){
   const messenger=i===16?guards[1]:visitor
   if(age<1.31)walk(messenger,[[-.65,24.4],[-1.66,18.72]],age/1.31)
   else show(messenger,-1.66,18.72,heading([-1.66,18.72],pt))
  }
  if(i>=7&&i!==16){
   const u=shift
   // The guard steps aside before the prisoner enters the cage. A single
   // shared approach clock prevents overtaking while they are still tied.
   const stand:Point=[3.94,18.34],wait:Point=[3.66,19.77]
   if(u<.47){
    walk(guards[1],[[1.42,28.6],[1.42,19.24],[3.94,19.24],stand],u/.47)
    walk(inmates[7],[[1.42,30.1],[1.42,19.77],wait],u/.47)
    dutyRope(guards[1],inmates[7])
   }else{
    if(u<.56){
     show(guards[1],...stand,heading(stand,holding))
     walk(inmates[7],[wait,[5.4,19.77],[7.76,19.96]],(u-.47)/.09)
     inmates[7].bound()
    }else walk(guards[1],[stand,[1.25,19.39],[1.25,28.6]],(u-.56)/.44)
   }
  }
  if(i>=28)show(guards[2],-1.143,-7.957,.319)
  if(i>=29)show(guards[3],2.455,11.237,-.6)
  for(const write of ledgers)write(s,t)
  for(const j of [0,1]){
   const a=j?marked:inmates[0],entry=j?9:5,trial=j?13:10,side=j?1:-1
   if(i>=entry&&(i<trial||i===trial&&!s.escorting)){
    if(i===entry&&age<.45){
     const u=unit(age/.45),arc=Math.sin(u*pi)
     show(a,side*(1.51+1.87*u),5.24,-side*1.48,0,0,.08+arc*.37)
     a.rig.rotation.x=-.39*arc
     lord.root.rotation.y=side*pi*.5;lord.kick(age)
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
   for(const j of [0,1]){
    if(!j&&(s.progress||s.escorting)||j&&s.progress&&s.leg)continue
    const a=j?marked:inmates[0],rise=working&&target==='bench'&&j===s.progress?T.MathUtils.smoothstep(job,0,.42):0
    show(a,-1.404+.49*rise,j?-17.756:-15.748,pi/2,0,0,.034)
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
   for(let j=0;j<Math.min(s.cells,cells.length);j++){
    // The wood detail and the release escort have already left their cells.
    if(j===2&&i>=24||j===1&&i>=31)continue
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
   if(i>=22)show(inmates[8],receiving?6.16:6.789,receiving?21.67:20.391,-.667)
   if(i<31)show(inmates[9],8.951,20.49,-1.027)
   show(inmates[10],7.644,22.37,-1.91)
   show(inmates[11],8.12,18.905,-.69)
   for(const a of inmates.slice(8))if(a.root.visible)a.restless()
   if(i>=31)releaseEscort(s,clerks[2],inmates[9],t,afterTalk)
   if(i===34)show(visitor,-5.465,16.194,.61)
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
      i===17?[-.84,s.progress?-17.75:-15.75]:
      patrol&&s.duty===5?[pt[0]+(pt[0]<0?1.31:-1.31),pt[1]-.49]:[pt[0],pt[1]+1.77]
    trail.reset(from,pt,!newlyLoaded)
    priorBack=undefined
    strideOrigin=undefined
    escortTravel=0
   }
   priorTail=escortActor
   const back=trail.follow(pt)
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
      pass:across?[side*.69,entering?-21.69:-23.24]:[side*.928,entering?-21.72:-23.16],
      aside:across?[pt[0]*.7,entering?-23.25:-21.68]:[-side*.52,entering?-22.96:-21.74],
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
   }
   priorBack=back
  }
  if(current(s)?.id===58||s.dialogue==='complaint'){
   const spot:Point=[posts.lobby.at[0]-1.3,posts.lobby.at[1]-.42]
   show(shop,...spot,heading(spot,pt))
   if(s.dialogue==='complaint')lord.root.rotation.y=heading(pt,spot)
  }
  const active=s.phase!=='enter'&&scenes[s.dialogue]?.lines[s.line]?.[0]
  const onShift=benches.map(({at,yaw},j)=>{
   const shop=j?15:13,side=j?1:-1
   const a=i>=shop&&i<17?workers[j]:i>=(j?24:22)?workers[j+2]:undefined
   if(!a)return
   // Walk around the end of the trestle, turn in the rear aisle, then
   // reach for the handle. A returning shift is already in position.
   if(i===shop&&age<1.56){
    walk(a,[shopEntry(side),[side*1.65,-23.28],[side*1.73,-25.37],[side*2.26,-25.58],at],age/1.56)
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
    speaker.reply(s.lineTime)
    const other=speaker===lord?(i===0?elder:i===1?yachi:s.dialogue==='6'?genji:i===3?guards[0]:i===11?inmates[0]:i===14?marked:undefined):speaker
    if(other?.root.visible&&distance(pt,pos(other))<6){
     lord.root.rotation.y=heading(pt,pos(other))
     if(!workers.includes(other))other.root.rotation.y=heading(pos(other),pt)
    }
   }
  }
  for(const a of crew){
   if(!a.root.visible){facing.delete(a);continue}
   const before=facing.get(a)
   if(before!==undefined){
    const delta=a.root.rotation.y-before
    const angle=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*14))
    a.root.rotation.y=before+(escort&&a===priorTail&&!moving?T.MathUtils.clamp(angle,-2*pi*dt,2*pi*dt):angle)
   }
   facing.set(a,a.root.rotation.y)
  }
  benches.forEach(({sawWood,yaw},j)=>{
   const a=onShift[j],arrived=i===(j?15:13)?age-1.56:2
   if(a&&arrived>=.26)a.root.rotation.y=yaw
   sawWood(a,t,arrived,!!a&&active===(j?'gang':'carpenter'))
  })
  const prisoner=free(s)?inmates[8]:i>=13?marked:inmates[0]
  const hearing=interview(s,t,dt,prisoner,entryPoint,working&&target==='court'&&(i===12||i===14),active)
  if(hearing?.mix)mark.visible=pulse.visible=false
  if(hearing&&escort)rope()
  rope.draw(dt);dutyRope.draw(dt)
  print(i===8?marked:inmates[0],changing?job:0)
  actions(s,t,age,working)
  set.workshop(s,dt,age,crew)
  followed=escort;prior=i;last=[...pt];priorDuty=s.duty
  return hearing
 }
}
function town(root:T.Group){
 const landscape=city(group(root))
 const [gx,gz]=lots.prison.at,gate=group(root,gx,0,gz)
 gate.scale.setScalar(cityUnit)
 const slide=precinct(gate,0,0,true)
 const drawDistricts=districts(root)
 const plots=keys(lots).filter((k):k is Exclude<Lot,'prison'>=>k!=='prison').map(k=>{
  const [x,z]=lots[k].at
  shade(root,x,z,k==='castle'?11:8.25,7.462,.08)
  const versions=new Map<number,T.Group>()
  return (s:State)=>{
   const lv=s.levels[k]+Number(s.order?.lot===k&&s.order.left===0),version=k==='castle'?lv>=4?4:lv>=2?2:1:Math.min(1,lv)
   if(!versions.has(version))versions.set(version,batch(root,g=>plot(g,k,version),x,.05,z,angles[k]))
   versions.forEach((g,v)=>{g.visible=v===version})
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
 const guard=[new Person(root,'guard',.633),new Person(root,'147',.633,1.37)]
 const breach=group(root)
 const effects=new BrushFX(breach,2850),foam=new BrushFX(frame,112)
 const enemies=(['126','127','137'] as const).map((role,i)=>raider(new Person(breach,role,.71,i*1.37),i-1,effects))
 const site=group(root),worker=new Person(site,builder.role,.793),build=trade(worker,'build')
 const [carpenter]=actor(root,millHand.role,.702)
 const loop:Point[]=[cityAt(axis+1.1,19),cityAt(axis+1.1,26),cityAt(-15.1,26),cityAt(-15.1,13),
  cityAt(-17.1,13),cityAt(-17.1,28),cityAt(axis-1.1,28),cityAt(axis-1.1,19)]
 const limit=(v:number)=>Math.max(0,Math.min(1,v))
 function draw(s:State,t:number,film=false){
  landscape(t)
  drawDistricts(s,t)
  plots.forEach(fn=>fn(s));frame.visible=s.levels.mill>0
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
  cut(t,open||s.step===19,open&&wood)
  split(t,open&&!!s.land?.seconds.includes('mill'),wood)
  farmer.root.visible=carpenter.root.visible=false
  const q=task(s),invasion=q.action==='defend'&&s.dialogue!=='32',u=t/24%1
  const [x,z]=invasion?lots[q.where as Lot].at:lots.mill.at
  const yaw=invasion?angles[q.where as Lot]:0
  const local=(a:number,b:number):Point=>[x+a*Math.cos(yaw)+b*Math.sin(yaw),z+b*Math.cos(yaw)-a*Math.sin(yaw)]
  const staged=invasion&&(s.dialogue==='mill'||s.dialogue==='farm')
  const since=staged?s.beatTime-(q.where==='mill'?2:1):10
  const hit=since-1.73
  if(staged&&since<2.81){
   const civilian=q.where==='mill'?carpenter:farmer
   const flee=Math.max(0,since-.59)
   civilian.root.visible=true
   civilian.pose(...local(-3.18-3.22*flee,1.26+2.19*flee),yaw+(flee?-1.01:1.16),t,+!!flee,0,.074,'hurt',3.89*flee)
   if(flee){
    civilian.rig.children[2].rotation.x=-2.43+.39*Math.sin(13*t)
    civilian.rig.children[4].rotation.x=-2.11-.37*Math.sin(13*t)
    civilian.mouth.visible=true
   }
  }
  breach.visible=invasion
  lord.root.visible=!film&&!s.campaign.opened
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
   enemies.forEach((strike,j)=>strike(since-j*.136,t))
   const rushing=1-limit((since-1.18)/1.19)
   lord.pose(...local(-2.45-rushing*2,3.65+rushing*6.42),yaw+2.67+rushing*.52,t,+!!rushing,0,.083,'battle',6.72*(1-rushing))
   guard[0].pose(...local(-3.53-rushing*2.76,2.58+rushing*6.81),yaw+1.97+rushing*.71,t,+!!rushing,0,.079,'battle',7.35*(1-rushing))
   if(!rushing){
    const stop=since-2.37,k=Math.sin(pi*limit(stop/.48))
    effects.dust(-.17,.091,4.38,stop,.463)
    effects.dust(-1.66,.071,4.04,stop+.047,.35,3)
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
    const speaker=who==='lord'?lord:who==='guard'?guard[0]:who==='farmer'?farmer:null
    if(speaker?.root.visible)speaker.reply(s.lineTime)
   }
  }else{
   guard[0].root.visible=!film&&!s.incident?.rescue
   travel(lord,loop,u,t,.101)
   guard[0].pose(gx-1.12,gz+1.21,.425,t,0,0,.07)
  }
  men.forEach((a,j)=>{
   a.root.visible=!film&&!invasion
   travel(a,loop,(u+1-(j+1)*.048)%1,t,.103)
  })
  guard[1].root.visible=!film
  guard[1].pose(gx+1.12,gz+1.21,-.431,t,0,0,.07)
  site.visible=!!s.order&&s.order.left>0
  if(s.order&&s.order.left>0){
   const k=s.order.lot,[x,z]=lots[k].at
   site.position.set(x,.079,z);site.rotation.y=angles[k]
   const upgrade=k==='mill'&&s.levels.mill>0
   worker.pose(k==='castle'?2.67:upgrade?-.14:.53,k==='castle'?3.41:upgrade?4.63:3.02,-pi/2,t)
   build(s.order.time-s.order.left)
  }
 }
 return {draw,slide}
}
function map(root:T.Group){
 batch(root,terrain)
 batch(root,g=>token(g,'home',true),home[0],0,home[1]);shade(root,...home,10,9,.146)
 const places=keys(sites).map(k=>{
  const [x,z]=sites[k].at;shade(root,x,z,6.85,6.4,.146)
  const list=[false,true].map(won=>batch(root,g=>token(g,k,won),x,0,z))
  return (s:State)=>{list[1].visible=s.owned.includes(k);list[0].visible=!list[1].visible}
 })
 const party=(['147','guard','152'] as const).map((role,i)=>new Person(root,role,.626,i*1.37))
 const line=Array.from({length:19},()=>batch(root,g=>{
  for(const i of [-1,1])box(g,0x009e98,.1*i,0,0,.179,.068,.435).rotation.y=-i*.86
 }))
 return (s:State,t:number)=>{
  places.forEach(fn=>fn(s))
  const m=s.march
  for(const a of party)a.root.visible=!!m
  for(const a of line)a.visible=!!m
  if(!m)return
  const r=route(m.site),f=1-m.left/m.time
  line.forEach((a,i)=>{
   const u=.107+.802*(i+(t*3%1))/19,pt=along(r,u)
   a.position.set(pt[0],.151,pt[1]);a.rotation.y=heading(pt,along(r,u+.024))
  })
  party.forEach((a,j)=>travel(a,r,.173+.739*f-.058*j,t,.267))
 }
}
export class View{
 canvas:HTMLCanvasElement
 renderer:T.WebGLRenderer
 scene=new T.Scene()
 camera=new T.OrthographicCamera(-8,8,14,-14,.1,140)
 focus:Point=[0,19]
 faces=portraits()
 sun!:T.DirectionalLight
 software=false
 width=16;pitch=.717
 kind:Scene='prison'
 root={prison:new T.Group(),city:new T.Group(),world:new T.Group(),wing:new T.Group(),room:new T.Group()}
 perspective=new T.PerspectiveCamera(2*Math.atan(45/228.34474*H/W)*180/pi,W/H,.1,120)
 annex?:ReturnType<typeof landHall>
 warden?:Person
 priorRoomPos:Point=[0,4.7]
 wing?:ReturnType<typeof wingHall>
 crossing=new T.Group()
 bridgeDraw?:ReturnType<typeof bridge>
 street=new T.Group()
 streetDraw?:ReturnType<typeof raid>
 streetCam=new T.PerspectiveCamera(42,W/H,.1,160)
 cityGoal:Point=[...lots.castle.at];zoom=1
 ray=new T.Raycaster();plane=new T.Plane(new T.Vector3(0,1,0),0)
 projected=new T.Vector3();ndc=new T.Vector2()
 raidBg=new T.Color(0xbcc5c8);raidFog=new T.Fog(0xbcc5c8,85,210)
 cityAim(p:Point,zoom=1){this.cityGoal=[...p];this.zoom=zoom}
 jail:ReturnType<typeof indoor>
 hearing:CourtView|null=null
 courtZoom=0
 town?:ReturnType<typeof town>
 cityForOpening(s:State){
  const root=this.root.city,stage=this.town??=town(root)
  return {root,slide:stage.slide,draw(t:number){
   stage.draw(s,t,true)
   liveWeather(root,'frontier',t)
  }}
 }
 map?:ReturnType<typeof map>
 constructor(canvas:HTMLCanvasElement){
  this.canvas=canvas
  const r=this.renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
  const gl=r.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info')
  this.software=!!info&&/SwiftShader|llvmpipe|Microsoft Basic/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
  r.setClearColor(0xedd193)
  r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap
  const sun=this.sun=daylight(this.scene,this.software?1024:2048).sun
  sun.shadow.radius=3.15
  Object.assign(sun.shadow.camera,{left:-20,right:20,top:23,bottom:-23,near:.2,far:56})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias=-.00022;sun.shadow.normalBias=.029
  this.scene.add(...Object.values(this.root),this.street,this.crossing)
  this.scene.background=new T.Color(0x849c9a)
  this.jail=indoor(this.root.prison)
  this.resize()
 }
 resize(){
  const w=Math.min(Math.max(this.canvas.clientWidth*devicePixelRatio,this.software?486:686),this.software?720:1152)
  this.renderer.setSize(w,w*H/W,false)
 }
 project(pt:Point,y=0):Point{
  const v=this.projected.set(pt[0],y,pt[1]).project(this.kind==='prison'?this.perspective:this.camera)
  if(v.z>1||v.z< -1)return [-5000,-5000]
  return [(1+v.x)*W/2,(1-v.y)*H/2]
 }
 unproject(x:number,y:number):Point{
  this.ray.setFromCamera(this.ndc.set(2*x/W-1,1-2*y/H),this.kind==='prison'?this.perspective:this.camera)
  const v=this.ray.ray.intersectPlane(this.plane,this.projected)
  return v?[v.x,v.z]:[...this.focus]
 }
 draw(s:State,dt:number,work:boolean){
  const kind=s.scene,t=s.clock,prison=kind==='prison',city=kind==='city'
  const k=kind!==this.kind||this.width===16?1:1-Math.exp(-dt*(city?11:8.5))
  this.kind=kind
  for(const id of keys(this.root))this.root[id].visible=kind===id
  this.crossing.visible=!!s.incident?.bridge
  this.street.visible=!!s.incident&&!this.crossing.visible&&!s.incident.rescue&&s.incident.time>=streetAt
  if(this.crossing.visible){
   this.root.prison.visible=false
   this.sun.position.set(-12,18,-4);this.sun.target.position.set(0,0,0)
   ;(this.bridgeDraw??=bridge(this.crossing))(s.incident!.time,this.streetCam)
   this.scene.fog=null;liveWeather(this.crossing,'battle',t)
   this.renderer.render(this.scene,this.streetCam)
   return
  }
  if(this.street.visible){
   for(const id of keys(this.root))this.root[id].visible=false
   this.sun.position.set(-40,76,36);this.sun.target.position.set(0,0,0)
   ;(this.streetDraw??=raid(this.street))(s.incident!.time-streetAt,this.streetCam)
   const c=this.sun.shadow.camera,{left,right,top,bottom,far}=c,bias=this.sun.shadow.normalBias
   const {background,fog}=this.scene,{fogNear,fogFar}=this.streetCam.userData
   Object.assign(c,{left:-55,right:55,top:55,bottom:-55,far:170})
   c.updateProjectionMatrix();this.sun.shadow.normalBias=.06
   this.scene.background=this.raidBg
   this.raidFog.near=fogNear??85;this.raidFog.far=fogFar??210
   this.scene.fog=this.raidFog
   try{
    liveWeather(this.street,'raid',t)
    this.renderer.render(this.scene,this.streetCam)
   }finally{
    Object.assign(c,{left,right,top,bottom,far});c.updateProjectionMatrix()
    this.sun.shadow.normalBias=bias
    this.sun.position.y=18
    Object.assign(this.scene,{background,fog})
   }
   return
  }
  const beat=scenes[s.dialogue],line=beat?.lines[s.line]
  this.hearing=prison?this.jail(s,t,dt,work):null
  const aim=prison?shotFocus(s):null
  const close=this.hearing?.mix??0
  const latch=prison&&s.dialogue==='11'&&line?.[0]==='elder'?T.MathUtils.smoothstep(s.lineTime,0,.72):0
  const statement=close&&(s.dialogue==='11'||s.dialogue==='14')?T.MathUtils.smoothstep(s.beatTime,0,.48):0
  this.courtZoom+=(close*(1-latch)*(1-.24*statement)-this.courtZoom)*(prison?k:1)
  const zoom=this.courtZoom
  const shot=city?cityShot(s):null
  const wTarget=prison?23.8*45/114.17237:city?cityWidth*(shot?.scale??this.zoom):kind==='wing'||kind==='room'?14.2:20.43
  this.width+=(wTarget-this.width)*(shot?1:k)
  this.pitch=prison?(55-22*zoom)*pi/180:city?37*pi/180:.771
  const direction=city&&beat&&free(s)&&s.dialogue!=='38'?(line?.[2]||beat.look):null
  const centre=this.hearing?.focus
  const court:Point|null=centre&&close?[s.pos[0]+(centre[0]-s.pos[0])*close,s.pos[1]+(centre[1]-s.pos[1])*close]:null
  const east=prison?T.MathUtils.smoothstep(s.pos[0],8.64,13):0
  const indoor:Point=east?[s.pos[0],s.pos[1]+Math.min(2.1,Math.max(0,18.6-s.pos[1]))*east]:s.pos
  const goal:Point=prison?aim??court??indoor:city?shot?.at??direction??(s.campaign.moving?s.campaign.party:this.cityGoal):
   kind==='wing'||kind==='room'?[beat?beat.look[0]*.6:s.wingPos[0]*.61,0]:[0,-.631]
  // Leave space in the lower half of the shot for the dialogue portrait.
  if(court){
   court[1]+=3.03*statement
   court[0]+=(1.23-court[0])*latch;court[1]+=(-19.43-court[1])*latch
  }
  const rate=aim||shot?1:k
  this.focus[0]+=(goal[0]-this.focus[0])*rate;this.focus[1]+=(goal[1]-this.focus[1])*rate
  const cam=prison?this.perspective:this.camera,w=this.width/2,h=w*H/W
  if(!prison)Object.assign(cam,{left:-w,right:w,top:h,bottom:-h})
  const r=prison?23.8-12.61*zoom:65,y=prison?1-.14*zoom:city?.5:0,yaw=city?-pi/4:0
  const shake=s.dialogue==='15'&&s.line>0&&s.beatTime>=1?.28*Math.max(0,1-(s.beatTime-1)/.52):0
  const x=this.focus[0]+shake*Math.sin(t*70),z=this.focus[1]+shake*Math.sin(t*63)
  cam.position.set(x+r*Math.sin(yaw)*Math.cos(this.pitch),y+r*Math.sin(this.pitch),z+r*Math.cos(yaw)*Math.cos(this.pitch))
  cam.lookAt(x,y,z);cam.updateProjectionMatrix();cam.updateMatrixWorld()
  if(kind==='city')(this.town??=town(this.root.city)).draw(s,t)
  if(kind==='world')(this.map??=map(this.root.world))(s,t)
  if(kind==='room'){
   const hero=this.warden??=new Person(this.root.room,'lord',1.03,0)
   ;(this.annex??=landHall(this.root.room))(s,t)
   const [x,z]=s.wingPos,[a,b]=this.priorRoomPos,moving=x!==a||z!==b
   hero.pose(x,z,moving?Math.atan2(x-a,z-b):work?pi:.39,t,+moving,0,.062)
   if(work&&!moving){
    if(s.workTime>.2)hero.reply(s.workTime-.2)
    else hero.bow(.29+.13*Math.sin(t*3.1))
   }
   this.priorRoomPos=[x,z]
  }
  if(kind==='wing')(this.wing??=wingHall(this.root.wing))(s,t,work)
  const outdoor=city||kind==='world'
  this.sun.target.position.set(this.focus[0],0,this.focus[1])
  this.sun.position.set(city?-20:outdoor?-13:-11,city?15:18,city?-5.2:outdoor?7:8.1).add(this.sun.target.position)
  const color=this.scene.background as T.Color
  color.setHex(city?0xa1adb0:outdoor?0xa8b4b6:0x849c9a)
  if(outdoor){
   const fog=this.scene.fog??=new T.Fog(color,76,195)
   fog.color.copy(color)
  }else this.scene.fog=null
  liveWeather(this.root[kind],outdoor?'frontier':'interior',t,city)
  const focusPoint=prison&&!court&&!aim?s.pos:kind==='wing'||kind==='room'?s.wingPos:this.focus
  protectView(this.root[kind],cam,[focusPoint[0],1,focusPoint[1]],dt,outdoor?5.8:.48)
  this.renderer.render(this.scene,cam)
  if(line&&s.phase!=='enter')this.faces(this.renderer,line[0],t,(line[0]==='carpenter'?s.step>=5:s.step>=9)&&s.step<18&&s.dialogue!=='first',s.lineTime<line[1].length/25?s.lineTime:-1)
 }
}
