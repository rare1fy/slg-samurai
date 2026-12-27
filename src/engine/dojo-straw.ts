import {type Group} from 'three'
import {dojoHits,dojoPads,dojoRack,dojoRackFill} from '../dojo'
import {bake,box,cyl,group,pi} from './kit'
import {interiorKit as f} from './edo-scenes/interior'
import {ease} from './hall-motion'

export const standX=dojoPads[0][0]-1.48, standZ=dojoPads[0][1]
const {cedar,oak,brass,ink,teal}=f
const hemp=0x90613b,wheat=0xe6b557,chaff=0xf8d485
const at=(i:number)=>(i-1)*.53
export const pickup=(i:number)=>[dojoRack[0]+(i-1)*.425,.824,dojoRack[1]-1.41] as const
export const drop=(i:number)=>[standX+at(i),1.08,standZ-.67] as const
export const takeAt=(i:number)=>dojoRackFill+.02+.1*i
export const setAt=(i:number)=>.49+.11*i

// A roll is tied twice on either side of the cut. Keep both faces capped so
// the pale bundled fibres show as the upper half tumbles off the stand.
function half(parent:Group,y:number,tip:boolean){
 const part=group(parent,0,y)
 cyl(part,wheat,0,0,0,.163,.504,.167,12)
 for(let k=0;k<12;k++){
  const a=k*pi/6,x=Math.sin(a)*.149,z=Math.cos(a)*.149
  cyl(part,[0xe3aa4f,0xf4ce7d,0xb98439,0xf5c167][k%4],x,0,z,.021,.495+(tip?.043:.01)*Math.cos(k*2.7),.02,5)
 }
 // The cut ends are tightly bound. A few longer fibres remain at the top.
 if(tip)for(let k=0;k<8;k++){
  const a=k*2.4,h=.06+(k%3)*.026
  cyl(part,k%2?chaff:0xb98236,.125*Math.cos(a),.242+h*.32,.125*Math.sin(a),.012,h,.022,5).rotation.z=.18*Math.cos(a)
 }
 for(const h of [-.135,.135]){
  cyl(part,hemp,0,h,0,.178,.051,.178,12)
  cyl(part,0xae7940,0,h+.012,0,.18,.013,.18,12)
 }
 for(const sign of [-1,1]){
  cyl(part,chaff,0,sign*.253,0,.15,.004,.15,12)
  cyl(part,0xd39545,0,sign*.256,0,.099,.004,.099,10)
  cyl(part,chaff,0,sign*.26,0,.078,.004,.078,9)
 }
 return part
}

export function roll(parent:Group){
 const g=group(parent)
 g.name='草靶'
 half(g,-.253,false);half(g,.253,true)
 bake(g)
 return g
}

export function strawRack(parent:Group){
 const rack=group(parent,dojoRack[0],0,dojoRack[1]-1.41)
 for(const sign of [-1,1]){
  box(rack,cedar,sign*1.11,.59,-.2,.124,1.08,.14)
  box(rack,brass,sign*1.11,1.135,-.2,.149,.05,.154,.012)
  box(rack,cedar,sign*1.11,.118,-.2,.22,.147,1.1)
 }
 box(rack,oak,0,.255,-.2,2.37,.122,.95)
 box(rack,cedar,0,.65,-.64,2.32,.11,.08)
 box(rack,cedar,0,.479,.236,2.35,.094,.078)
 // Spare rolls on the back tier are still there while the player is away.
 for(const sign of [-1,1])roll(rack).position.set(sign*.854,.824,0)
 for(let i=-2;i<=2;i++)roll(rack).position.set(i*.425,.824,-.413)
 bake(rack)
 return Array.from({length:3},(_,i)=>{
  const piece=roll(parent)
  piece.position.set(...pickup(i))
  return piece
 })
}

function cuttingPost(parent:Group,i:number){
 const base=group(parent,at(i),0,-.67)
 const frame=group(base)
 for(const yaw of [-.65,.65])box(frame,cedar,0,.177,0,.105,.14,.68,.016).rotation.y=yaw
 cyl(frame,oak,0,.383,0,.074,.398,.091,8)
 cyl(frame,ink,0,.287,0,.089,.047,.091,8)
 cyl(frame,brass,0,.53,0,.108,.043,.106,8)
 bake(frame)
 const stump=half(base,.827,false),head=half(base,1.333,true)
 bake(stump);bake(head)
 stump.name='靶根'+i;head.name='草靶上段'+i
 const spray=group(base)
 for(let k=0;k<8;k++){
  const a=k*2.41
  box(spray,k%2?chaff:wheat,.34*Math.sin(a),.28*Math.cos(a),.17*Math.sin(3*a),.086,.019,.028,0).rotation.z=a
 }
 bake(spray)
 return (work:number,clearing:number)=>{
  const arrived=work>=setAt(i)
  stump.visible=head.visible=arrived
  const age=work-dojoHits[i]
  spray.visible=arrived&&age>=0&&age<.29
  if(!arrived)return
  const direction=i===0?-1:1,flight=Math.max(0,Math.min(1,age/.393))
  const fall=ease(.19,.42,clearing)
  // The cut length lands behind the stand, clear of the waiting officer.
  head.position.set(direction*flight*.235,1.333+.37*flight-1.435*flight*flight,-flight*(.62+.08*i))
  head.rotation.x=-pi*.5*flight
  head.rotation.z=direction*.28*Math.sin(pi*flight)
  head.scale.setScalar(1-fall)
  stump.scale.setScalar(1-fall)
  if(spray.visible){
   const f=age/.29
   spray.position.set(direction*f*.22,1.08+f*.58-f*f*.65,-.25*f)
   spray.scale.setScalar(.32+1.08*Math.sin(f*pi))
  }
 }
}

export function targets(room:Group){
 const g=group(room)
 f.rug(g,0,0,2.16,3.29,.048,teal,brass)
 // Keep a clear patch of mat for the swordsman's lead foot.
 for(const x of [-.81,.81])box(g,0x547d73,x,.087,0,.033,.009,2.86,0)
 bake(g)
 const posts=[0,1,2].map(i=>cuttingPost(room,i))
 return (work:number,clearing:number)=>{for(const post of posts)post(work,clearing)}
}
