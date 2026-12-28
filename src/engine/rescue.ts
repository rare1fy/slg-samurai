import * as T from 'three'
import {BrushFX} from './brush-fx'
import {buildHorse} from './horse'
import {bake,box,cyl,group,shade,torus,pi,ink,rust,cedar,oak,dark,gold} from './kit'
import {Person} from './people'
import {rescueAt} from '../campaign'

export {rescueAt}
const leather=0x3d241f,brass=0xca9651,hemp=0x8d6941
const wheelR=.739,axleX=-.48,axleY=wheelR
const horseX=2.32,horseScale=1.24,tugZ=.14,tugY=.92,tugX=.435
const tugCartX=horseX+tugZ*horseScale+1.21,tugBaseY=tugY*horseScale,tugReach=tugCartX-axleX

function phase(t:number,a:number,b:number){
 const k=Math.max(0,Math.min(1,(t-a)/(b-a)))
 return k*k*(3-2*k)
}

function beamBetween(parent:T.Group,color:number,a:T.Vector3,b:T.Vector3,w:number,h:number,r=.02){
 const dir=new T.Vector3().subVectors(b,a),len=dir.length()
 const m=box(parent,color,0,0,0,w,len,h,r)
 m.position.lerpVectors(a,b,.5)
 m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize())
 return m
}

function harness(trunk:T.Group){
 const g=group(trunk)
 // Saddle pad, belly girth, terret rings and shaft tug loops at mid-barrel.
 const girth=torus(g,leather,0,.99,tugZ,.348,.032)
 girth.scale.set(1.01,1.05,1.45)
 const pad=torus(g,leather,0,1.04,tugZ,.345,.04,pi)
 pad.scale.set(1.02,1.03,1.55)
 // Breast collar wrapping the front chest and shoulders.
 const collar=torus(g,leather,0,1.005,.34,.365,.036,pi)
 collar.rotation.x=pi/2;collar.scale.set(1,1.14,1)
 cyl(g,brass,0,1.005,.762,.042,.018,.042,10).rotation.x=pi/2
 // Back strap and rear breeching for braking.
 box(g,leather,0,1.385,-.23,.068,.026,.76,.01)
 cyl(g,brass,0,1.4,-.58,.038,.02,.038,10)
 const breech=torus(g,leather,0,1.01,-.52,.362,.03,pi)
 breech.rotation.x=-pi/2;breech.scale.set(1,1.12,1)
 const pA=new T.Vector3(),pB=new T.Vector3()
 for(const s of [-1,1]){
  // Brass rein terret on the top of the saddle pad.
  torus(g,brass,s*.145,1.415,tugZ,.04,.011)
  // Leather drop strap and tug loop encircling the wooden shaft.
  beamBetween(g,leather,pA.set(s*.33,1.24,tugZ),pB.set(s*tugX,tugY+.06,tugZ),.042,.03,.008)
  torus(g,leather,s*tugX,tugY,tugZ,.068,.02)
  cyl(g,brass,s*(tugX+.074),tugY,tugZ,.026,.016,.026,8).rotation.z=pi/2
  // Wither support strap from breast collar up over the crest.
  beamBetween(g,leather,pA.set(s*.34,1.02,.46),pB.set(s*.04,1.37,.35),.038,.024,.008)
  // Trace ring at shoulder.
  torus(g,brass,s*.375,.995,.34,.036,.01).rotation.y=pi/2
  // Hip strap and holdback strap into the shaft ring.
  beamBetween(g,leather,pA.set(s*.04,1.38,-.58),pB.set(s*.36,1.02,-.56),.036,.022,.008)
  beamBetween(g,leather,pA.set(s*.368,1.01,-.52),pB.set(s*(tugX+.005),tugY-.037,-.19),.032,.02,.008)
  torus(g,brass,s*(tugX+.005),tugY-.037,-.19,.052,.012)
 }
 bake(g)
 return g
}

// The cart runs parallel to the south fence. Its near side opens towards the
// player. Reconstruct both halves from the event clock, including the wheels.
export function rescue(root:T.Group){
 const scene=group(root,rescueAt[0],.022,rescueAt[1])
 scene.visible=false
 scene.scale.setScalar(.695)
 const team=group(scene),cart=group(team,-1.21,0,0)
 // Grounded undercarriage (axle + wheels) stays flat at y=0 while the cart
 // body pitches around the real axle to follow the harnessed shafts.
 shade(cart,-.05,0,5.4,3.3,.014,.54)
 cyl(cart,dark,axleX,axleY,0,.076,2.38).rotation.x=pi/2
 for(const side of [-1,1])box(cart,dark,axleX,axleY+.068,side*.76,.22,.136,.19,.02)
 const wheels=[-1,1].map(side=>{
  const g=group(cart,axleX,axleY,side*1.143)
  torus(g,ink,0,0,0,.658,.081)
  torus(g,oak,0,0,0,.553,.076)
  for(let j=0;j<6;j++)box(g,cedar,0,0,0,.072,1.131,.112).rotation.z=j*pi/6
  cyl(g,gold,0,0,0,.175,.339).rotation.x=pi/2
  cyl(g,ink,0,0,side*.168,.072,.064).rotation.x=pi/2
  bake(g);return g
 })
 const body=group(cart,axleX,axleY,0)
 const frame=group(body,-axleX,-axleY,0)
 const cage=group(frame)
 for(let i=-3;i<=3;i++)box(cage,oak,i*.433,.829,0,.417,.239,1.91)
 for(const side of [-1,1]){
  box(cage,cedar,side*1.384,1.943,0,.192,.189,1.96)
  box(cage,dark,0,2.942,side*.885,3.16,.235,.238)
  box(cage,rust,0,.931,side*.885,3.16,.145,.181)
  for(let i=-2;i<=2;i++){
   box(cage,cedar,side*1.376,1.94,i*.394,.166,2.048,.144)
  }
  // Curved wooden shafts bolted under the bed, threading through the horse's
  // leather tug loops and ending alongside the shoulder with brass caps.
  const zTug=side*tugX*horseScale
  const p0=new T.Vector3(.62,.84,side*.60)
  const p1=new T.Vector3(1.56,.90,side*.565)
  const p2=new T.Vector3(tugCartX,tugBaseY,zTug)
  const p3=new T.Vector3(tugCartX+.36,tugBaseY+.018,side*(tugX-.015)*horseScale)
  beamBetween(cage,oak,p0,p1,.125,.12,.025)
  beamBetween(cage,oak,p1,p2,.118,.114,.025)
  beamBetween(cage,oak,p2,p3,.098,.098,.022)
  box(cage,ink,p3.x-.03,p3.y,p3.z,.075,.108,.108,.02)
  box(cage,brass,p3.x+.025,p3.y,p3.z,.055,.096,.096,.02)
  box(cage,dark,1.12,.85,side*.585,.28,.16,.18,.02)
 }
 // Front whiffletree crossbar and trace hooks.
 box(cage,oak,1.74,.91,0,.115,.115,1.26,.02)
 box(cage,ink,1.74,.91,0,.155,.15,.16,.02)
 for(const side of [-1,1])torus(cage,brass,1.74,.91,side*.57,.052,.015).rotation.y=pi/2
 // Front rein tie-rail and brass cleats with leather tie wraps where driving reins anchor.
 box(cage,cedar,1.42,1.66,0,.11,.12,1.52,.02)
 for(const side of [-1,1]){
  torus(cage,brass,1.47,1.68,side*.34,.045,.014).rotation.y=pi/2
  box(cage,leather,1.42,1.66,side*.34,.13,.145,.07,.015)
 }
 for(let j=-3;j<=3;j++)box(cage,dark,j*.432,1.926,-.862,.133,2.133,.142)
 for(const s of [-1,1])box(cage,dark,1.327*s,1.927,.861,.174,2.08,.181)
 // Iron staple on the latch post so the padlock visibly locks the door hasp.
 torus(cage,ink,-1.285,1.975,.965,.055,.016).rotation.y=pi/2
 box(cage,ink,0,3.117,0,3.479,.204,2.221)
 box(cage,0x655779,0,3.265,0,3.218,.12,2.034)
 for(const s of [-1,1])box(cage,gold,s*1.344,2.856,.914,.304,.271,.253)
 bake(cage)
 const door=group(frame,1.304,.989,.905)
 for(let j=0;j<6;j++)box(door,dark,-.225-.426*j,.93,0,.109,1.861,.116)
 box(door,dark,-2.48,.93,0,.105,1.84,.112)
 for(const y of [.23,1.65])box(door,cedar,-1.301,y,0,2.591,.146,.155)
 // Iron door hasp plate bridging from the latch stile into the padlock shackle.
 box(door,ink,-2.52,.986,.065,.20,.09,.042,.01)
 bake(door)
 const lock=group(frame,-1.244,1.882,1.045)
 torus(lock,gold,0,.107,0,.179,.052)
 box(lock,gold,0,-.072,0,.493,.347,.189)
 box(lock,dark,0,-.056,.107,.084,.154,.032)
 bake(lock)

 // Shared horse rig (src/engine/horse.ts), facing +X in team space.
 const horseBody=group(team,horseX,0,0,pi/2)
 horseBody.scale.setScalar(horseScale)
 horseBody.userData.noCut=true
 shade(horseBody,0,0,1.65,2.85,.014,.50)
 const horseTrunk=group(horseBody)
 const rig=buildHorse(horseBody,horseTrunk,{coat:0x8e452a,mane:0x2d1b20,seed:2})
 harness(horseTrunk)

 // Dynamic pulling traces and two-span driving reins in team space.
 const traces=[-1,1].map(()=>box(team,hemp,0,0,0,.042,1,.028,0))
 const reinSegs=6
 const reins=[-1,1].map(()=>Array.from({length:reinSegs},()=>box(team,leather,0,0,0,.028,1,.028,0)))

 // The engineer is freed before the party sets off for the dam.
 const prisoner=new Person(frame,'151',.801)
 const helper=new Person(scene,'147-patrol',.841)
 const fx=new BrushFX(scene)
 const shaft=helper.spear!,point=new T.Vector3()
 const up=new T.Vector3(0,1,0)
 const vA=new T.Vector3(),vB=new T.Vector3(),vC=new T.Vector3()
 const pPrev=new T.Vector3(),pCur=new T.Vector3(),delta=new T.Vector3()

 function spanStrap(mesh:T.Mesh,a:T.Vector3,b:T.Vector3){
  delta.subVectors(b,a)
  const len=delta.length()
  mesh.position.lerpVectors(a,b,.5)
  mesh.scale.y=len+.008
  if(len>1e-5)mesh.quaternion.setFromUnitVectors(up,delta.divideScalar(len))
 }
 function catenary(segs:T.Mesh[],offset:number,count:number,a:T.Vector3,b:T.Vector3,sag:number,bowZ=0){
  pPrev.copy(a)
  for(let j=0;j<count;j++){
   const u=(j+1)/count,arch=Math.sin(pi*u)
   pCur.lerpVectors(a,b,u)
   pCur.y-=sag*arch
   pCur.z+=bowZ*arch
   spanStrap(segs[offset+j],pPrev,pCur)
   pPrev.copy(pCur)
  }
 }

 let lastClock=0,freezeClock=1.5,wasHelped=false
 return (time:number,helped:boolean)=>{
  scene.visible=time>=0
  if(!scene.visible)return
  if(helped&&!wasHelped)freezeClock=Math.max(1.5,lastClock)
  if(!helped)lastClock=time
  wasHelped=helped
  const animClock=helped?freezeClock+time:time
  const t=helped?1.5:time,h=helped?time:0

  // Smooth arrival with decelerating sudden stop (0 -> 1.22s), settled by 1.5s.
  const u=Math.min(1,t/1.22)
  const rem=1-u
  const progress=1-rem*rem*(1+.45*u)
  const dist=10.43*progress
  const travel=-10.43+dist
  // Normalized velocity (1 at t=0, smoothly 0 at t=1.22).
  const speedNorm=u<1?Math.min(1,rem*(1.55+1.35*u)/1.55):0
  const gait=Math.min(1,speedNorm*1.25)*(1-phase(t,.82,1.14))
  const brake=Math.sin(pi*phase(t,.78,1.44))
  const skid=Math.sin(pi*phase(t,.86,1.46))
  const startle=helped?Math.sin(pi*phase(h,.24,.82)):0

  team.position.x=travel
  // Cart fishtails around the harness hitch point so shaft tips stay locked in the tug loops.
  const cartYaw=.056*skid
  cart.rotation.y=cartYaw
  cart.position.z=tugCartX*Math.sin(cartYaw)
  // Wheels roll forward (+X -> clockwise viewed from +Z -> negative rotation.z) on exact radius.
  wheels.forEach(w=>w.rotation.z=-travel/wheelR)

  // Distance-driven four-hoof trot -> braced sudden stop -> calm idle breathing.
  const stance=.36,strideSpan=.315
  const gaitPhase=dist*stance/(2*strideSpan*horseScale)
  const settled=1-Math.max(gait,brake)
  const idleLook=settled*(.06*Math.sin(animClock*.68)+.04*Math.cos(animClock*1.12))-.14*startle
  const idleNod=settled*(.035+.03*Math.sin(animClock*.85))
  rig.stride(animClock,gaitPhase,gait,stance,strideSpan*gait,idleLook,idleNod)

  horseTrunk.position.z=-.10*brake
  if(brake>.001){
   // Braced sudden stop: crouch hindquarters, dig braced forelegs forward, arc neck & tuck chin against taut reins.
   horseTrunk.position.y-=.055*brake
   horseTrunk.rotation.x-=.145*brake
   rig.neck.rotation.x-=.48*brake
   rig.neck.rotation.y+=.16*brake
   rig.head.rotation.x+=.56*brake
   rig.tail.rotation.x+=.34*brake
   const a=.456,b=.397
   for(const {s,d,hip,shin,foot} of rig.legs){
    const dz=d>0?.34+s*.045:.29-s*.04
    const yGoal=d>0?.885:.79
    const drop=Math.min(yGoal-.064,Math.sqrt((a+b-.001)**2-dz*dz))
    const knee=d*Math.acos(T.MathUtils.clamp((drop*drop+dz*dz-a*a-b*b)/(2*a*b),-1,1))
    const hipRx=-Math.atan2(dz,drop)-Math.atan2(b*Math.sin(knee),a+b*Math.cos(knee))
    hip.position.y+=(drop+.064-hip.position.y)*brake
    hip.rotation.x+=(hipRx-hip.rotation.x)*brake
    shin.rotation.x+=(knee-shin.rotation.x)*brake
    foot.rotation.x=-hip.rotation.x-shin.rotation.x
   }
  }
  if(startle>.001){
   // Brief natural startle when the padlock shatters nearby.
   rig.neck.rotation.x-=.18*startle
   rig.head.rotation.x+=.16*startle
   rig.neck.rotation.y-=.14*startle
  }

  // Pitch the cart body around the wheel axle so shafts track the horse's tug loops exactly.
  scene.updateMatrixWorld(true)
  team.worldToLocal(horseTrunk.localToWorld(vA.set(0,tugY,tugZ)))
  body.rotation.z=Math.atan2(vA.y-tugBaseY,tugReach)
  body.updateMatrixWorld(true)

  // Update dynamic pulling traces and two-span driving reins with zero frame lag.
  const taut=1-.72*brake-.25*startle
  for(let i=0;i<2;i++){
   const s=i?1:-1 // horse local +X (s=+1) maps to team -Z; horse local -X (s=-1) maps to team +Z.
   team.worldToLocal(horseTrunk.localToWorld(vA.set(s*.375,.995,.34)))
   team.worldToLocal(frame.localToWorld(vB.set(1.74,.91,-s*.57)))
   spanStrap(traces[i],vA,vB)

   rig.bit(vA,s,team)
   team.worldToLocal(horseTrunk.localToWorld(vB.set(s*.145,1.415,tugZ)))
   team.worldToLocal(frame.localToWorld(vC.set(1.47,1.68,-s*.34)))
   catenary(reins[i],0,3,vA,vB,.05*taut,-s*.18)
   catenary(reins[i],3,3,vB,vC,.075*taut,0)
  }

  // Dust clouds under arriving/skidding hooves and wheels.
  fx.begin()
  if(!helped){
   for(let j=0;j<9;j++){
    const age=(t*.96+.618*j)%1,r=(.19+.48*age)*(1-phase(t,1.16,1.5))
    const trailT=Math.max(0,t-age*.28)
    const tu=Math.min(1,trailT/1.22),tr=1-tu
    const trailX=-10.43+10.43*(1-tr*tr*(1+.45*tu))
    fx.wash((j%3?1.95:-1.69)+trailX,.07+r*.42,
     (j%2?1:-1)*(.62+.58*age),1.38*r,.84*r,j%2?0xe6b781:0xffdaa8,.72*(1-age),j+t)
   }
   // Focused braking skid puffs at braced forehooves and skidding tires.
   if(t>=.82&&t<1.48){
    fx.dust(travel+horseX+.52,.05,.38,t-.84,.72,1)
    fx.dust(travel+horseX+.44,.05,-.38,t-.89,.68,2)
    fx.dust(travel-1.69,.05,1.18,t-.86,.85,3)
   }
  }

  // Lock shatter, door swing, helper spear-strike & prisoner exit.
  const strike=.246,unlock=phase(h,strike,.64),open=phase(h,.274,.58)
  lock.visible=h<.713
  lock.position.set(-1.244-.52*unlock,1.882+.20*unlock*(1-unlock)-1.82*unlock*unlock,1.045+.422*unlock)
  lock.rotation.z=unlock*4.1
  door.rotation.y=1.833*open

  const line=phase(h,.25,.55),exit=phase(h,.56,1.13),leave=phase(h,1.517,2)
  helper.root.visible=helped
  const rush=phase(h,0,.188),jab=phase(h,.121,strike)-phase(h,.279,.61)
  const watch=phase(h,.66,1.12)
  const hx=-3.16-1.02*(1-rush)-1.87*leave
  const hz=2.04+.30*(1-rush)
  const rushYaw=Math.atan2(1.02,-.30) // facing into her run path toward (-3.16, 2.04)
  const strikeYaw=2.52
  const watchYaw=2.35
  const leaveYaw=4.712 // -pi/2 via shortest turn from watchYaw
  const hyaw=rush<1?rushYaw+(strikeYaw-rushYaw)*rush:leave>0?watchYaw+(leaveYaw-watchYaw)*leave:strikeYaw+(watchYaw-strikeYaw)*watch
  helper.pose(hx,hz,hyaw,h,+(rush<1||leave>0),0,0)
  if(helped&&leave===0){
   if(rush>=.85){
    helper.plant(.212,-.173,.731-.095*jab,.061*jab,.045)
    helper.nodes.Torso.rotation.set(.079+.12*jab,-.29*jab,0)
   }
   helper.ground(animClock)
   helper.reach('L',point.set(.098,.255,.215+.345*jab))
   helper.root.updateMatrixWorld(true)
   // The spear tip lands cleanly on the padlock hasp, then sweeps aside to clear the door.
   const aim=shaft.parent!.worldToLocal(frame.localToWorld(point.set(-1.244-.75*unlock,1.882+.6*unlock,1.045)))
   shaft.quaternion.setFromUnitVectors(up,aim.normalize())
   shaft.updateMatrixWorld(true)
   helper.reach('R',point.set(0,-.346,0),shaft)
  }else helper.ground(animClock)

  const struggle=helped?0:Math.sin(animClock*9)*.115
  // The axle sits behind the left half of the opening. Step to its right
  // while the panel swings, then jump down only after clearing the sill.
  const drop=phase(h,.873,1.13)
  prisoner.pose(struggle+.625*line-3.52*leave,.241+1.993*exit,.07-1.37*exit-.273*leave,
   animClock,+(line>0&&exit<1||leave>0),0,.95*(1-drop)+.162*Math.sin(pi*exit))
  if(!helped||h<.55){
   prisoner.bound();prisoner.rig.rotation.z=struggle
   prisoner.mouth.visible=true
  }else{
   const land=Math.sin(pi*phase(h,1.064,1.511))
   if(drop===1&&!leave)prisoner.plant(.178,-.085,.74-.221*land,.091*land,.079)
   prisoner.bow(.829*land)
   prisoner.nodes.Arm_L.rotation.z+=.79*Math.sin(pi*exit)
   prisoner.nodes.Arm_R.rotation.z-=.78*Math.sin(pi*exit)
  }

  if(drop===1)prisoner.ground(animClock)
  const age=h-strike
  if(age>=0&&age<.53)for(let j=0;j<15;j++){
   const uSpark=phase(age,0,.24+j*.02)
   const k=1-(1-uSpark)**3,dx=Math.cos(j*2.4),dy=Math.sin(j*2.4),d=k*(.536+.193*(j%4))
   fx.stroke(-2.455+d*dx,1.877+d*dy-.88*uSpark*uSpark,1.078+.26*k,.34*dx,.32*dy-.14*uSpark,.16,
    .057*(1-uSpark),0xfffcd1,j%2?0xed8f2e:0xffb740,1-uSpark*uSpark)
  }
  fx.dust(-.585,.04,2.23,h-1.106,.89)
  fx.end()
 }
}
