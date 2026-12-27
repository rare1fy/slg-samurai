import * as T from 'three'
import {group,pi,shade,torus} from '../engine/kit'
import {mount,trail} from '../engine/edo-scenes/procession'
import type {Person} from '../engine/people'
import type {Unit} from './combat'
import {breakLine,challengeAt,rideIn,takeWolf} from './wolf-relief'

const ease=T.MathUtils.smoothstep
const up=new T.Vector3(0,1,0)

// Use the same post horse and black coat as Araki's ride through the west
// gate. Only recolour this instance. His foot rig and sword remain attached
// during the transfer from the saddle, including after fast-forward.
export function blackSteed(root:T.Group,rider:Person){
 const {body,trunk,legs}=mount(root,p=>group(p))
 const coat=new T.MeshLambertMaterial({color:0x262838}),mane=new T.Color(0x14121b),tint=new T.Color()
 body.name='荒木甚内 · 黑马'
 body.scale.setScalar(1.19)
 body.traverse(obj=>{
  if(obj instanceof T.InstancedMesh){
   for(let i=0;i<obj.count;i++){
    obj.getColorAt(i,tint)
    if(tint.getHex()===0x8f4427)obj.setColorAt(i,coat.color)
    else if(tint.getHex()===0x351e23)obj.setColorAt(i,mane)
   }
  }else if(obj instanceof T.Mesh&&obj.material.color.getHex()===0x8f4427)obj.material=coat
 })
 shade(body,0,0,1.55,2.78,.023,.6)
 const dirt=trail(root,9,0xb98e59)
 const ring=torus(root,0x79ccff,0,.063,0,.93,.052)
 ring.rotation.x=pi/2
 const hand=new T.Vector3(),axis=new T.Vector3(),q=new T.Quaternion()
 const crescents=[1,-1].map(side=>{
  const stroke=group(root)
  for(const [r,w,c] of [[1,.078,0xffab21],[.972,.032,0xffffe7]]){
   const blade=torus(stroke,c,0,0,0,r,w,pi*.76)
   blade.rotation.z=-pi*.38
  }
  stroke.rotation.set(pi/2,0,side<0?pi:0)
  return {stroke,side}
 })
 const feet=rider.root.children.filter(o=>o instanceof T.Mesh)
 function draw(u:Unit,time:number,t:number,tail:number,speaking:boolean){
  const landing=ease(tail,.17,.83),spring=Math.sin(pi*landing)
  const halt=ease(time,challengeAt-.29,challengeAt)-ease(time,challengeAt,challengeAt+.12)
  const brake=ease(time,takeWolf-.24,takeWolf+.07)
  const gait=(1-brake)*(1-halt)
  const turn=ease(time,challengeAt,breakLine+.38)
  const yaw=pi-.46*turn+.46*brake
  const travel=(13.95-u.z)/body.scale.x
  const phase=travel/(time<challengeAt?2.25:3.41)
  const bounce=.045*Math.cos(4*pi*phase)*gait+.014*Math.sin(t*3.51)
  body.position.set(u.x,.063,u.z);body.rotation.y=yaw
  trunk.position.y=bounce
  trunk.rotation.x=.056*Math.sin(2*pi*phase)*gait-.13*(halt+brake*(1-ease(tail,.09,.39)))
  for(const {s,d,hip,shin} of legs){
   const f=(phase+(s*d<0?.5:0)+d*.06+1)%1,swing=Math.max(0,(f-.32)/.68)
   const dz=(f<.32?(.16-f)*2.11:-.338*Math.cos(pi*swing))*gait
   hip.position.y=.91-.136*gait+bounce-d*.47*trunk.rotation.x
   const dy=hip.position.y-.07-.166*Math.sin(pi*swing)**2*gait
   const a=.456,b=.397,knee=d*Math.acos(T.MathUtils.clamp((dz*dz+dy*dy-a*a-b*b)/(2*a*b),-1,1))
   hip.rotation.x=-Math.atan2(dz,dy)-Math.atan2(b*Math.sin(knee),a+b*Math.cos(knee))
   shin.rotation.x=knee
  }
  dirt(u.x,u.z+1.06,time,gait)
  const lift=ease(time,rideIn,challengeAt),cut=ease(time,breakLine-.18,breakLine+.11)
  for(const {stroke,side} of crescents){
   const f=ease(time,breakLine-.115,breakLine+.275)
   stroke.visible=f>0&&f<1
   stroke.position.set(-.32+side*f*1.63,1.32-.39*f,-.84-.82*f)
   stroke.scale.set(1.02+.85*f,1.12+1.03*f,1-f)
  }
  const x=u.x-1.42*landing,z=u.z+.17+.52*landing
  const heading=yaw+.73*landing
  rider.pose(x,z,heading,t,0,0,.063+(.69+bounce)*(1-landing)+.26*spring,'battle')
  for(const shadow of feet)shadow.visible=landing>.79
  ring.position.set(x,.078,z)
  const n=rider.nodes
  for(const id of ['L','R'] as const){
   const sign=id==='L'?1:-1
   const leg=n['Leg_'+id],shin=n['Shin_'+id],foot=n['Foot_'+id]
   leg.rotation.set(-.82*(1-landing)-.37*spring,0,sign*(.59*(1-landing)+.29*spring),'ZXY')
   shin.rotation.set(1.08*(1-landing)+.73*spring,0,0)
   foot.rotation.set(-.26*(1-landing)-.36*spring,0,-sign*.28*(1-landing))
  }
  const slash=Math.sin(pi*cut)
  n.Torso.rotation.set(.21*gait-.16*halt+.27*spring+.24*landing,-.35*lift+.73*slash,.21*spring)
  rider.head.rotation.set(-.08*gait+.29*landing,.18*Math.sin(t*3)+.38*halt,0)
  if(speaking){rider.face('talk',t);rider.head.rotation.x+=.091*Math.sin(6.3*t)}
  if(landing<.4)rider.reach('L',hand.set(.24,1.49,.167),trunk)
  else rider.reach('L',hand.set(.17,.01,.49))
  rider.reach('R',hand.set(-.44+.41*slash,.18+.37*lift-.49*cut,.2+.36*slash))
  axis.set(-.43-.41*cut,.81-.75*cut,.42+.68*slash).normalize()
  rider.grip.R.quaternion.multiply(q.setFromUnitVectors(up,axis))
 }
 function dispose(){
  body.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose()})
  coat.dispose()
 }
 return {draw,dispose}
}
