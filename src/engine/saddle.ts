import * as T from 'three'
import type {Person} from './people'

type Horse={body:T.Group,trunk:T.Group}
type Bones=Record<string,T.Object3D>
const smooth=T.MathUtils.smoothstep,lerp=T.MathUtils.lerp
const seat=new T.Vector3()

// Position the rider relative to the *moving* saddle, with the original
// ground mark as the other endpoint. u runs from feet down to seated.
// The hips must be above the cantle before moving across the horse.
export function saddlePath(rider:T.Group,horse:Horse,u:number,side:number){
 const amount=rider.userData.saddle=T.MathUtils.clamp(u,0,1)
 rider.userData.mountSide=side
 if(!amount)return
 rider.userData.saddleClip=amount<.22?rider.userData.motion:undefined
 rider.userData.motion='ride'
 if(amount>=.22)rider.userData.clock=rider.userData.travel=undefined
 const {body,trunk}=horse
 const off=1-amount,over=smooth(off,.22,.82),lift=Math.sin(Math.PI*smooth(off,0,.79))
 seat.set(side*.85*over,1.455+.281*lift,-.133)
 if(rider.parent!==trunk){
  seat.applyQuaternion(trunk.quaternion).add(trunk.position).multiply(body.scale)
   .applyQuaternion(body.quaternion).add(body.position)
 }
 seat.y-=.756*rider.scale.y
 const ground=smooth(off,.55,1)
 rider.position.lerpVectors(seat,rider.position,ground)
 const turn=(rider.parent===trunk?0:body.rotation.y)-rider.rotation.y
 const delta=Math.atan2(Math.sin(turn),Math.cos(turn))
 rider.rotation.y+=delta*smooth(amount,0,.96)
 // The head and shoulders can already turn to face the new path, but
 // the trailing boot must remain aligned with the horse until clear.
 rider.userData.saddleYaw=delta*(smooth(amount,0,.34)-smooth(amount,0,.96))
}

const down=new T.Vector3(0,-1,0),axis=new T.Vector3()
const thigh=new T.Quaternion(),calf=new T.Quaternion(),shoe=new T.Quaternion(),upper=new T.Quaternion()
const footTilt=new T.Euler(),yaw=new T.Quaternion(),up=new T.Vector3(0,1,0)

// The contact patch attached directly to the feet would float through
// the belly of the horse when the rider root is lifted off the ground.
export function footShadow(rider:Person,grounded:boolean){
 for(const o of rider.root.children)if(o instanceof T.Mesh&&o.geometry instanceof T.PlaneGeometry)o.visible=grounded
}

// For a rider already parented beneath the horse's trunk.
export function seated(rider:Person,reins=false){
 footShadow(rider,false)
 rider.root.position.set(0,1.455-.756*rider.root.scale.y,-.133)
 saddlePose(rider.nodes,1,1,reins,0,rider.root.scale.x)
}

// Independent thigh and lower-leg directions let the knee open outwards
// while the shin hangs nearly vertically along the outside of the pad.
// The free foot first sweeps backwards, then crosses above the croup.
export function saddlePose(n:Bones,amount=1,side=1,reins=true,twist=0,size=1){
 const off=1-amount,weight=smooth(amount,0,.21)
 const back=smooth(off,.025,.365),cross=smooth(off,.295,.605),drop=smooth(off,.51,.843)
 const swing=Math.sin(Math.PI*smooth(off,0,.91))
 const width=T.MathUtils.clamp(.13+1.47*(1/size-1),.02,.48)
 n.Hips.position.x*=1-weight
 n.Hips.position.z*=1-weight
 n.Hips.position.y=lerp(n.Hips.position.y,.756/n.Hips.parent!.scale.y,weight)
 n.Torso.rotation.x+=.39*swing
 n.Torso.rotation.z+=side*.25*swing
 n.Head.rotation.x-=.22*swing
 if(n.Daisho)n.Daisho.rotation.x+=.19*weight
 yaw.setFromAxisAngle(up,twist)
 for(const id of ['L','R']){
  const sign=id==='L'?1:-1,far=sign!==side
  const reach=far?back:0,lower=far?drop:smooth(off,.11,.66)
  const open=far?1-cross*1.26:1
  const leg=n['Leg_'+id],shin=n['Shin_'+id],foot=n['Foot_'+id]
  axis.set(sign*lerp(.88*open,.095,lower),lerp(-.44+.41*reach,-.97,lower),lerp(.39-1.55*reach,.24,lower))
  thigh.setFromUnitVectors(down,axis.normalize())
  axis.set(sign*lerp(width-(width+.24)*reach,-.042,lower),lerp(-.954+.99*reach,-.97,lower),lerp(-.32-.69*reach,-.28,lower))
  calf.setFromUnitVectors(down,axis.normalize())
  shoe.setFromEuler(footTilt.set(.04+.43*swing,-sign*.093,0))
  leg.quaternion.slerp(upper.multiplyQuaternions(yaw,thigh),weight)
  shin.quaternion.slerp(thigh.invert().multiply(calf),weight)
  foot.quaternion.slerp(calf.invert().multiply(shoe),weight)
  const coat=n['Coat_'+id]
  if(coat){
   const skirt=smooth(amount,.19,.48)
   coat.rotation.x=lerp(coat.rotation.x,.37,skirt)
   coat.rotation.z=lerp(coat.rotation.z,sign*1.07,skirt)
  }
  if(reins){
   const arm=n['Arm_'+id],fore=n['Forearm_'+id]
   arm.rotation.x=lerp(arm.rotation.x,-.34+.21*swing,weight)
   arm.rotation.z=lerp(arm.rotation.z,-.057*sign-.21*side*swing,weight)
   fore.rotation.x=lerp(fore.rotation.x,-.46+.19*swing,weight)
  }
 }
}
