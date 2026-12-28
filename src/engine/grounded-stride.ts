import {Quaternion,Vector3,type Object3D} from 'three'
import type {Person} from './people'

type Walker=Pick<Person,'nodes'|'phase'>
const sole=.084,turnStep=.85
const clamp=(x:number)=>Math.max(0,Math.min(1,x))
const angle=(x:number)=>Math.atan2(Math.sin(x),Math.cos(x))
const smooth=(x:number)=>x*x*(3-2*x)
const sq=(x:number)=>x*x
const up=new Vector3(0,1,0),right=new Vector3(1,0,0)
const q=new Quaternion(),target=new Vector3()

class Foot {
 readonly thigh:Object3D
 readonly shin:Object3D
 readonly ankle:Object3D
 readonly coat:Object3D
 readonly length:number
 x=0;z=0;yaw=0;lift=0;pitch=0
 homeX=0;homeZ=0;raised=0;error=0
 dx=0;dz=0
 constructor(actor:Walker,readonly side:number){
  const n=actor.nodes,s=side>0?'_L':'_R'
  this.thigh=n['Leg'+s];this.shin=n['Shin'+s];this.ankle=n['Foot'+s];this.coat=n['Coat'+s]
  this.length=-this.shin.position.y-this.ankle.position.y
 }

 // Only explicitly posed attacks supply foot targets. In a running clip
 // the leg animation is replaced, never mistaken for ground displacement.
 home(m:ArrayLike<number>,hip:Vector3,posed:boolean){
  let x=this.thigh.position.x+this.side*.035,z=this.side*.04
  this.raised=0
  if(posed){
   target.copy(this.ankle.position).applyQuaternion(this.shin.quaternion)
     .add(this.shin.position).applyQuaternion(this.thigh.quaternion).add(this.thigh.position).add(hip)
   x=target.x;z=target.z;this.raised=Math.max(0,target.y-sole)
  }
  this.homeX=m[12]+m[0]*x+m[8]*z
  this.homeZ=m[14]+m[2]*x+m[10]*z
 }

 plant(yaw:number){
  this.x=this.homeX;this.z=this.homeZ;this.yaw=yaw
  this.lift=this.raised;this.pitch=0
 }

 // The hip can drop to keep the supporting knee within its physical reach.
 reach(m:ArrayLike<number>,inverse:number,hip:Vector3){
  const x=this.x-m[12],z=this.z-m[14]
  this.dx=(m[10]*x-m[8]*z)*inverse-hip.x-this.thigh.position.x
  this.dz=(m[0]*z-m[2]*x)*inverse-hip.z-this.thigh.position.z
  return sole+this.lift+Math.sqrt(Math.max(0,sq(this.length-.001)-sq(this.dx)-sq(this.dz)))
 }

 solve(hipsY:number,yaw:number){
  // The Edo rig has two equal links and the feet point along +Z. First
  // roll into the sagittal plane, bend the knee, then undo both rotations
  // at the ankle and restore the heading captured on touchdown.
  const y=hipsY-sole-this.lift,h=Math.hypot(this.dx,y)
  const flex=Math.acos(clamp(Math.hypot(h,this.dz)/this.length))
  const pitch=-Math.atan2(this.dz,h)-flex
  this.thigh.rotation.set(pitch,0,Math.atan2(this.dx,y),'ZXY')
  this.shin.rotation.set(2*flex,0,0)
  const rot=this.ankle.quaternion.copy(this.thigh.quaternion).multiply(this.shin.quaternion).invert()
  rot.multiply(q.setFromAxisAngle(up,this.yaw-yaw))
  if(this.pitch)rot.multiply(q.setFromAxisAngle(right,this.pitch))
  this.coat.rotation.x=.035+Math.max(0,pitch)*.85+this.lift
 }
}

// One instance per upright walker. Run after Person.pose and any explicit
// Person.plant (pass true for those frames). Discontinuous cuts or non-foot
// animation such as mounting a horse should start a fresh pair of contacts.
export class GroundedStride {
 private readonly feet:Foot[]
 private readonly hip:Vector3
 private readonly model:Object3D
 private time=NaN
 private lastMove=-Infinity
 private x=0
 private z=0
 private yaw=0
 private swing:Foot|null=null
 private next=0
 private phase=0
 private speed=0
 private authored:Foot|null=null

 constructor(actor:Walker){
  this.feet=[new Foot(actor,1),new Foot(actor,-1)]
  this.hip=actor.nodes.Hips.position
  this.model=actor.nodes.Hips.parent!
  this.next=actor.phase%1>=.5?1:0
 }
 reset(){
  this.time=NaN
  this.lastMove=-Infinity
  this.phase=this.speed=0
  this.swing=this.authored=null
 }

 // Lock both existing contacts during impact and the following brace.
 update(time:number,posed=false,locked=false){
  this.model.updateWorldMatrix(true,false)
  const m=this.model.matrixWorld.elements,det=m[0]*m[10]-m[2]*m[8]
  if(det<1e-9){this.reset();return}
  const scale=Math.sqrt(det),yaw=Math.atan2(m[8],m[10])
  const x=m[12],z=m[14],dt=time-this.time,dx=x-this.x,dz=z-this.z
  const turn=angle(yaw-this.yaw),travel=Math.hypot(dx,dz)/scale
  const a=this.feet[0],b=this.feet[1],hip=this.hip
  a.home(m,hip,posed);b.home(m,hip,posed)
  if(!Number.isFinite(dt)||dt<0||dt>.32||travel>.54||Math.abs(turn)>1.5){
   this.reset();a.plant(yaw);b.plant(yaw)
   if(locked)a.lift=b.lift=0
  }else if(locked){
   this.swing=this.authored=null
   a.lift=b.lift=a.pitch=b.pitch=this.speed=this.phase=0
  }else{
   a.error=Math.hypot(a.homeX-a.x,a.homeZ-a.z)/scale
   b.error=Math.hypot(b.homeX-b.x,b.homeZ-b.z)/scale
   const moving=travel>.0001||Math.abs(turn)>.001
   const starting=moving&&time-this.lastMove>.15
   if(moving)this.lastMove=time
   this.speed+=(Math.min(5,travel/Math.max(.001,dt))-this.speed)*(1-Math.exp(-dt*19))
   // A planted sword lunge has its own lead foot arc. The opposite foot
   // still holds its original print despite hip recoil or a wider stance.
   const raised=a.raised>.0001?a:b.raised>.0001?b:null
   if(this.authored&&(!raised||this.authored!==raised||moving)){
    this.authored.plant(yaw);this.authored=null
   }
   if(raised&&!moving&&!this.swing){
    raised.plant(yaw);this.authored=raised
   }else{
    const lateral=travel>0?(m[0]*dx+m[2]*dz)/(travel*det):0
    if(!this.swing){
     // Replant only when the idle stance actually needs correction.
     const large=a.error>b.error?a:b
     const lead=!moving?large:
       Math.abs(lateral)>.5&&starting?(lateral>0?a:b):this.feet[this.next]
     if((moving&&(travel/dt>.14||Math.abs(turn)/dt>.41))||large.error>.10||Math.abs(angle(lead.yaw-yaw))>.32){
      this.swing=lead;this.phase=0
      this.next=lead===a?1:0
     }
    }
    const foot=this.swing
    // Rendering can repeat the same simulation tick. Don't land a shoe or
    // redirect it to idle every other frame when drawing at twice the tick rate.
    if(foot&&(moving||time-this.lastMove>.04)){
     const support=foot===a?b:a
     const run=clamp((this.speed-.55)/2.3),side=clamp(Math.abs(lateral))
     const length=(.395+.245*run)*(1-.32*side)
     const advance=travel/length+Math.abs(turn)/turnStep
     // Shorten the first step, or an unexpected reversal, before the
     // supporting leg overextends. The clock only finishes a slow/stopped swing.
     const reach=travel>0?((x-support.x)*dx+(z-support.z)*dz)/(det*travel):0
     const before=smooth(this.phase)
     const p=this.phase=Math.min(before===0?.76:1,Math.max(this.phase+Math.max(advance,dt/(moving?.43:.15)),
       (reach+.76*travel-.168)/.222,(Math.abs(angle(support.yaw-yaw))-.43)/.79))
     const w=before>=1?1:(smooth(p)-before)/(1-before)
     const ahead=(1.48-p)/Math.max(advance,dt/.43,1e-6)
     const face=yaw+turn*ahead
     const width=.155+.062*side
     const strideZ=foot.side*side*.116
     const tx=moving?x+dx*ahead+scale*(Math.cos(face)*foot.side*width+Math.sin(face)*strideZ):foot.homeX
     const tz=moving?z+dz*ahead+scale*(-Math.sin(face)*foot.side*width+Math.cos(face)*strideZ):foot.homeZ
     // An updated destination (turn, stop or collision) must not instantly
     // drag an already airborne shoe all the way across the body.
     const distance=Math.hypot(tx-foot.x,tz-foot.z)
     const step=distance>0?Math.min(w,Math.max(dt*9.5,travel*3.3)*scale/distance):0
     foot.x+=(tx-foot.x)*step;foot.z+=(tz-foot.z)*step
     foot.yaw+=angle(face-foot.yaw)*w
     const arc=Math.sin(Math.PI*p)
     foot.lift=(.079+.108*run)*arc
     foot.pitch=1.84*foot.lift*Math.cos(Math.PI*p)
     if(p>.996){foot.lift=foot.pitch=0;this.swing=null}
    }
   }
  }
  this.x=x;this.z=z;this.yaw=yaw;this.time=time
  if(!posed&&this.speed>.03){
   const weight=clamp(this.speed/.75)
   hip.y+=(.704+.034*Math.sin(Math.PI*this.phase)-hip.y)*weight
  }
  hip.y=Math.min(hip.y,a.reach(m,1/det,hip),b.reach(m,1/det,hip))
  a.solve(hip.y,yaw);b.solve(hip.y,yaw)
 }
}
