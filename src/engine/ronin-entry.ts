import * as T from 'three'
import {Person,type Role} from './people'
import {GroundedStride} from './grounded-stride'
import {BrushFX} from './brush-fx'
import {group,cyl,torus,shade} from './kit'
import {mount} from './edo-scenes/procession'
import {Carpenter,beam,wood,ink,gold,blue,pine,red,sides,pi,ease,clamp} from './edo-scenes/joinery'
import {gate,wallRun,gateJoint,meadow,avenue,horizon} from './edo-scenes/landscape'

const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const ground=.049

function approach(root:T.Group){
 const b=new Carpenter(631)
 meadow(root,0,0,90,90,222)
 horizon(b,0,0,37)
 avenue(b,[0,37],[0,-19],7.6,.025)
 b.at(0,0,-1.276,0,()=>gate(b,false))
 for(const s of sides){
  wallRun(b,s*gateJoint,-1.276,s*15,-1.276)
  for(let i=0;i<4;i++){
   const z=6.3+i*6.93
   b.at(s*7.2,0,z,-s*pi/2,()=>b.house(6.5,4.1,3.19,0,(s<0)!==!!(i%2)?pine:blue,true,true))
   b.tub(s*4.16,.02,z-1.23,.4)
   b.tub(s*4.24,.02,z-.46,.29)
   b.lantern(s*4.36,2.38,z+1.9,.29)
  }
  b.banner(s*3.38,1.61,-s*.25,blue,.93)
  b.banner(s*3.52,-5.5,-s*.25,red)
  b.at(s*7.6,0,-8,-s*pi/2,()=>b.house(7,5.2,3.36,0,blue,true))
 }
 b.at(0,0,-15.4,0,()=>b.house(12,7,4.2,1,red,true,false))
 b.at(0,0,36,pi,()=>b.house(14,5,3.7,0,red))
 b.flush(root,'gate-street')
 return sides.map(s=>{
  const leaf=group(root,s*2.04,0,0)
  for(let i=0;i<8;i++)b.box([0x875135,0x824b34,0x78452c][i%3],-s*(.13+.254*i),1.71,0,.248,3.25,.119)
  for(const d of sides){
   for(const y of [.32,1.61,3.06]){
    b.box(beam,-s*1.02,y,d*.085,2.03,.163,.078)
    for(let i=0;i<6;i++)b.box(i===0?gold:ink,-s*(.162+i*.336),y,d*.132,.058,.058,.022,0,pi*.25)
   }
   for(const x of [.092,1.939])b.box(ink,-s*x,1.71,d*.074,.134,3.23,.042)
   b.crest(-s*1.03,2.29,d*.098,.385,gold)
   b.box(ink,-s*1.65,1.31,d*.104,.226,.248,.059,0,.785)
   torus(leaf,gold,-s*1.65,1.246,d*.156,.104,.022)
  }
  b.flush(leaf,'gate-leaf')
  return leaf
 })
}

// Fit the cord to both palms after the arms and planted feet have been solved.
function tether(root:T.Group){
 const links=Array.from({length:16},(_,i)=>cyl(root,i%2?0xa97439:0xd39d56,0,0,0,.022,1,.022,7))
 const a=v(),b=v(),p=v(),q=v(),axis=v(),up=v(0,1,0)
 return (hunter:Person,captive:Person,slack:number,t:number)=>{
  hunter.grip.R.getWorldPosition(a)
  captive.grip.L.getWorldPosition(b).lerp(captive.grip.R.getWorldPosition(q),.5)
  root.worldToLocal(a);root.worldToLocal(b)
  p.copy(a)
  links.forEach((mesh,i)=>{
   const u=(i+1)/links.length,belly=4*u*(1-u)*slack
   q.lerpVectors(a,b,u)
   q.y=Math.max(.091,q.y-belly)
   q.x+=.145*belly*Math.sin(t*7+u*3)
   mesh.position.lerpVectors(p,q,.5)
   mesh.scale.y=axis.subVectors(q,p).length()+.012
   mesh.quaternion.setFromUnitVectors(up,axis.normalize())
   p.copy(q)
  })
 }
}

// A diagonal trot, driven by metres travelled. Each hoof keeps its world
// contact through the stance phase, then folds up and arcs forward.
function escortHorse(root:T.Group){
 const {body,trunk,legs,breathe}=mount(root,parent=>group(parent),undefined,true)
 shade(body,0,0,1.44,2.8,.023,.58)
 return (time:number,dust:BrushFX)=>{
  const brake=clamp((time-3.45)/.78),rest=ease(3.45,4.23,time)
  const travel=3.12*(Math.min(time,3.45)+.78*brake*(1-.5*brake))
  const stride=2.13,phase=travel/stride,gait=1-rest
  const bounce=.042*Math.cos(4*pi*phase)*gait
  const x=-.43-.8*ease(2.58,4.23,time),z=18.76-travel
  body.position.set(x,ground,z)
  body.rotation.y=pi+.188*Math.sin(pi*ease(2.58,4.23,time))
  trunk.position.y=bounce+.012*Math.sin(time*4)
  trunk.rotation.set(.042*gait*Math.sin(2*pi*phase)-.104*Math.sin(pi*rest),0,.07*Math.sin(pi*ease(4.3,5.32,time)))
  for(const {s,d,hip,shin} of legs){
   const u=(phase+(s*d<0?.5:0)+d*.04+1)%1
   const swing=clamp((u-.32)/.68)
   const dz=(u<.32?(.16-u)*stride:-.16*stride*Math.cos(pi*swing))*gait
   hip.position.y=.803+bounce+.117*rest-d*.45*trunk.rotation.x
   const drop=hip.position.y-.068-.18*Math.sin(pi*swing)**2*gait
   const a=.456,b=.397,knee=d*Math.acos(T.MathUtils.clamp((dz*dz+drop*drop-a*a-b*b)/(2*a*b),-1,1))
   hip.rotation.x=-Math.atan2(dz,drop)-Math.atan2(b*Math.sin(knee),a+b*Math.cos(knee))
   shin.rotation.x=knee
   const age=(time+.17*s+.08*d+.7)%.7
   if(time-age<3.69)dust.dust(x-.2*s,.066,z-d*.53+3.12*age,age,.32,s+d*17)
  }
  breathe(time,gait,phase)
  return {x,z,travel,bounce,gait,yaw:body.rotation.y}
 }
}

export function roninEntry(root:T.Group,camera:T.PerspectiveCamera,slide?:(u:number)=>void){
 const doors=slide?[]:approach(root),cord=tether(root),dust=new BrushFX(root,540)
 const strides=new Map<Person,GroundedStride>()
 function cast(role:Role,size:number,phase=0){
  const p=new Person(root,role,size,phase)
  p.head.name='talk-'+role
  p.root.name='cast-'+role
  strides.set(p,new GroundedStride(p))
  return p
 }
 const araki=cast('137',1.09),kuroda=cast('171',1,.28),soji=cast('147',1,.38),lord=cast('141',1.08,.21)
 const horse=escortHorse(root)
 const crowd=[
  {p:cast('130',.95,.7),s:1,z:14.4,start:.06},
  {p:cast('144',.98,.34),s:-1,z:9.54,start:1.57},
  {p:cast('108',.88,.14),s:1,z:5.19,start:2.83},
  {p:cast('136',.92,.46),s:-1,z:16.02,start:-.55},
  {p:cast('135',1,.22),s:1,z:10.7,start:1.43}
 ]
 const chips=Array.from({length:12},(_,i)=>{
  const g=group(root),b=new Carpenter()
  b.box(i%2?wood:gold,0,0,0,.023,.018,.042+.03*(i%4))
  b.flush(g,'splinter')
  return g
 })
 let previous=-1
 return (time:number,_dt:number)=>{
  const t=time-4
  if(t<previous||t-previous>.21)strides.forEach(stride=>stride.reset())
  previous=t
  const e=(a:number,b:number)=>ease(a,b,t),pulse=(a:number,b:number,c:number)=>e(a,b)-e(b,c)
  function walk(p:Person,x:number,z:number,yaw:number,speed:number,dist:number,talk=false){
   p.pose(x,z,yaw,time,speed,0,ground+(slide?1.08*clamp((3.82-z)/2.29):0),talk?'talk':'idle',dist)
   strides.get(p)!.update(t)
  }

  dust.begin()
  for(const {p,s,z,start} of crowd){
   const step=ease(start,start+.96,time),cry=p===crowd[0].p?time>.48&&time<1.87:p===crowd[1].p&&time>2.12&&time<3.52
   const away=ease(start,start+.25,time)-ease(start+.25,start+1.4,time)
   const width=p===crowd[1].p?.82:p===crowd[0].p?.86:2.02
   const retire=p===crowd[1].p?1.47*ease(3.54,4.92,time):0
   const moving=step>0&&step<1||retire>0&&retire<1.47
   walk(p,s*(1.08+width*step+retire),z-.38*step,-s*(.72+.3*step+1.33*ease(start+.9,start+2.88,time)),moving?.68:0,step*Math.hypot(width,.38)+retire,cry)
   p.nodes.Torso.rotation.x-=.2*away
   if(cry)p.reply(time-(s>0?.48:2.12))
   else if(away>.04)p.reach(s>0?'R':'L',v(-s*.18,.08+.21*away,.39))
  }

  const ride=horse(time,dust)
  const march=2.18*Math.min(Math.max(t,1.35),3.83)+.54*(1-(1-clamp((t-3.83)/.5))**2)
  const turn=e(5.3,6.03),pivot=e(6.79,7.68)
  const pull=pulse(7.78,7.98,8.79),wind=pulse(7.24,7.74,7.94)
  const ax=-.19-.38*turn-.29*e(7.81,8.05),az=9.86-march-.22*e(3.73,4.28)-.45*turn+.39*pivot
  if(time<5.32){
   const rise=ease(4.17,4.66,time),vault=ease(4.48,5.26,time)
   const descent=clamp((time-4.87)/.45)**2
   const hips=1.39+ride.bounce+.24*rise
   araki.pose(ride.x+1.04*vault,ride.z+.137,ride.yaw-.43*Math.sin(pi*vault),time,0,0,ground,'battle')
   araki.sit()
   const n=araki.nodes
   araki.rig.position.y=0
   n.Hips.position.y=T.MathUtils.lerp(hips/1.09,.732,descent)
   n.Torso.rotation.set(.165*ride.gait+.35*Math.sin(pi*rise)+.18*vault,-.28,.31*Math.sin(pi*vault))
   n.Head.rotation.y=-.65*Math.sin(pi*ease(2.84,4.77,time))
   for(const side of ['L','R']){
    const s=side==='L'?1:-1,sweep=s===1?Math.sin(pi*ease(4.28,5.24,time)):0
    n['Leg_'+side].rotation.set(-.82+.52*vault+1.99*sweep,0,s*(.59-.46*vault)+.4*sweep,'ZXY')
    n['Shin_'+side].rotation.set(1.08-.53*vault-.65*sweep,0,0)
    n['Foot_'+side].rotation.set(-.26-.56*sweep,0,-s*.28*(1-vault))
   }
   araki.reach('L',v(.23+.19*vault,-.163,.32-.27*vault))
  }else{
   walk(araki,ax,az,pi-1.37*turn-.88*pivot+1.12*e(9.7,11.7),t<4.28||turn>0&&turn<1||pivot>0&&pivot<1?.67:0,march+turn*.59+pivot*.39,t>5.62&&t<7.41)
   const land=pulse(1.32,1.4,1.62)
   araki.nodes.Torso.rotation.x+=.28*land
  }
  if(t>=4.47&&t<5.29)araki.kick((t-4.88)*.62+.17)
  if(t>5.62&&t<7.41)araki.reply(t-5.62)
  araki.nodes.Torso.rotation.x+=.19*wind-.255*pull
  araki.nodes.Torso.rotation.y+=.31*wind-.56*pull
  araki.nodes.Head.rotation.y-=.49*e(5.13,5.64)+.31*e(9.61,10.54)
  // Bring the lead to the hip as he lands, then blend into the scripted tug.
  const carry=e(1,1.62)*(1-turn)
  araki.reach('R',v(-.37+.16*wind-.11*(1-e(1,1.62))-.055*carry,-.041+.176*wind+.09*pull,
   -.14+.49*turn+.12*wind-.13*pull+.27*carry))

  const run=e(7.83,8.47),drop=e(8.18,8.49),shock=pulse(8.39,8.53,8.92)
  const kx=.65+.58*e(3.33,4.56)-.82*run,kz=time<4.23?ride.z+2.76:11.43-march-.45*turn-1.05*run+1.074*(1-e(.23,1.36))
  walk(kuroda,kx,kz,pi+.18+.29*e(-1,.25)+.49*turn+.39*run,run>0&&run<1||time<4?1:t<4.32||turn>0&&turn<1?.64:0,21.52-kz)
  if(drop>0)kuroda.pinKneel(.29*Math.sin(t*3.1),drop,1)
  kuroda.bound()
  if(time<5){
   const high=1-e(.3,1)
   for(const side of ['L','R'] as const){
    const x=side==='L'?.077:-.077
    kuroda.reach(side,v(x+.17*high,-.038+.37*high,.347+.042*high))
   }
  }
  kuroda.nodes.Torso.rotation.y-=.38*e(10.04,11.5)
  kuroda.nodes.Torso.rotation.x+=.21*pulse(7.83,8.16,8.44)+.26*shock
  kuroda.nodes.Head.rotation.x+=.16*e(16.19,16.48)+.33*shock-.44*pulse(10.35,10.91,12.72)
  cord(araki,kuroda,.044+.366*e(-.22,.84)+.034*Math.sin(t*6)-.39*pulse(7.54,7.82,8.62)+.136*drop,t)

  const rush=e(9.19,11.04),arrive=e(11.19,13.34)
  const receive=e(15.54,16.41)
  walk(soji,(slide?.88+.23*rush:2.88-1.77*rush)-.21*receive,(slide?-1.94+2.3*rush:-6.36+6.72*rush)+.47*receive,-.29-.51*e(10.42,11.07),rush>0&&rush<1?1:receive>0&&receive<1?.53:0,rush*6.79+.51*receive,t>10.65&&t<12.48)
  soji.nodes.Torso.rotation.x+=.21*pulse(10.79,11.23,12.31)+.28*receive
  soji.nodes.Head.rotation.y-=.62*pulse(12.12,13.44,15.7)
  if(receive>0){
   const target=kuroda.nodes.Arm_R.localToWorld(v(.016,-.04,0))
   const hand=soji.grip.R.getWorldPosition(v()).lerp(target,receive)
   soji.reach('R',root.worldToLocal(hand),root)
  }
  if(t>10.65&&t<12.48)soji.reply(t-10.65)
  walk(lord,slide?-.91+.72*arrive:-1.96+1.77*arrive,slide?-1.82+1.6*arrive:-5.77+5.55*arrive,.44-.33*arrive+.44*e(14.31,15.53),arrive>0&&arrive<1?.76:0,arrive*5.55,t>13.55&&t<15.68)
  const command=pulse(13.38,13.87,15.51)
  if(command>0)lord.reach('L',v(.29+.17*command,-.115+.366*command,.13+.28*command))
  lord.nodes.Head.rotation.x+=.158*pulse(13.2,14.03,14.77)

  const hit=t-4.88
  slide?.(ease(0,.44,hit))
  doors.forEach((door,i)=>{
   const a=Math.max(0,hit-.026*i)
   door.rotation.y=(i?-1:1)*((1.55-.09*i)*(1-(1-clamp(a/.43))**3)-.18*ease(.43,.71,a)+.049*ease(.71,.98,a))
  })
  chips.forEach((g,i)=>{
   const a=hit-.009*i
   g.visible=a>=0&&a<.86
   if(!g.visible)return
   const h=(slide?2.02:.94)+a*(1.26+i%4*.53)-6.2*a*a
   g.position.set(-.33+a*Math.sin(i*19.7)*1.86,Math.max(.08,h),.13+a*(i%5-1)*.46)
   g.rotation.set(i+a*13,a*19,i)
  })
  dust.dust(-.45,slide?2.24:1.16,.21,hit,.59,7)
  dust.dust(-.19,.067,6.91,time-5.32,.61,29)
  dust.dust(kx,slide?1.15:.083,kz,t-8.49,.92,43)
  dust.dust(1.14,slide?1.14:.066,.29,t-10.9,.56,17)
  dust.end()

  // Cut on motion. Track the feet into the gate, then reverse to see the arrest.
  function shot(x:number,y:number,z:number,tx:number,ty:number,tz:number,fov:number){
   const impact=(a:number)=>a<0?0:Math.sin(a*77)*Math.exp(-a*12)
   const j=impact(hit)*.092+impact(t-8.49)*.084
   if(slide){
    const lift=1.08*clamp((3.82-tz)/2.29)
    y+=lift;ty+=lift
    if(time>=5.69&&time<7.59)z=Math.max(z,1.21)
   }
   camera.position.set(x+j*.48,y+j,z)
   camera.lookAt(tx,ty,tz)
   camera.userData.focusDistance=Math.hypot(x+j*.48-tx,y+j-ty,z-tz)
   camera.fov=360/pi*Math.atan(Math.tan(fov*pi/360)*Math.max(1,.5625/camera.aspect))
   camera.updateProjectionMatrix()
   camera.updateMatrixWorld()
  }
  if(time<3.59)shot(1.41-.84*e(-4,-.41),6.52,ride.z+13.78,.23-.91*e(-2.34,-.41),1.29,ride.z+.26,34)
  else if(time<5.69)shot(4.29-.87*e(-.41,1.64),2.74,3.13,-.62,1.41,ride.z+.12,46)
  else if(t<3.59)shot(1.53-.56*e(1.69,3.59),2.02,.52,ax,1.07,az+.29,42+19*e(2.23,3.59))
  else if(t<5.41)shot(-2.91+.41*e(3.59,4.89),1.62-.69*e(3.6,4.78),2.54,-.21,1.04,az-.24,48)
  else if(t<7.77)shot(2.82,1.67+.49*e(5.41,7.76),2.32+.39*e(5.41,7.76),ax,1.24,az,42)
  else if(t<9.41)shot(-.36+.12*run,2.21-.81*drop,7.02-.51*run,-.16+.31*(1-run),1.07-.3*drop,kz-.29,50)
  else if(t<12.55)shot(-.42+.94*e(9.41,12.55),2.31-.45*rush,5.73-.77*rush,.47,1.08,-.19,49)
  else if(t<15.55)shot(.11+.44*e(12.55,15.55),1.87,3.37,-.28,1.37,-.19,40)
  else shot(1.77,2.73,6.4+.47*e(15.55,16.8),.05,1.1,.54,49)
 }
}
