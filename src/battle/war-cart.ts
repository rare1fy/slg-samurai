import * as T from 'three'
import {bake,box,cyl,group,pi,shade} from '../engine/kit'
import {wheel} from '../engine/edo-scenes/procession'
import {interiorKit as f} from '../engine/edo-scenes/interior'
import type {Person} from '../engine/people'
import {cartBurst,type Unit} from './combat'

const {ink,iron,red,cedar,oak,brass,ivory}=f
const ease=T.MathUtils.smoothstep

// The shield and side boards belong to the rear archer's slot. A broken
// plank stays where it hit the dirt even if the cart subsequently moves.
export function warCart(root:T.Group,archer:Person){
 const ground=group(root),chassis=group(ground),deck=group(chassis)
 ground.name='赤鬼众 · 楯车'
 const geometry:T.BufferGeometry[]=[]
 const finish=(g:T.Group)=>geometry.push(bake(g).geometry)
 for(const child of archer.root.children)if(child.type==='Mesh')child.visible=false
 shade(ground,0,0,4.12,5.22,.04,.68)
 box(deck,ink,0,.69,0,1.96,.21,3.63)
 for(let j=-3;j<=3;j++)box(deck,j%2?oak:cedar,j*.299,.872,0,.292,.19,3.77)
 const wheels:{side:number,end:number,g:T.Group}[]=[]
 const pieces:Array<(ratio:number,time:number)=>void>=[]
 function loose(g:T.Group,threshold:number,dx:number,dz:number,spin:number){
  finish(g)
  const height=.098+.018*(pieces.length%4)
  const launch=new T.Vector3(),end=new T.Vector3()
  const orientation=new T.Quaternion(),turn=new T.Quaternion(),axis=new T.Vector3(0,1,0)
  let at:number|undefined
  pieces.push((ratio,time)=>{
   if(at===undefined){
    if(ratio>threshold)return
    at=time
    root.attach(g)
    launch.copy(g.position);orientation.copy(g.quaternion)
    end.set(launch.x+dx,height,launch.z+dz)
   }
   update(time-at)
  })
  function update(age:number){
   const v=Math.min(1,age/.64),bounce=Math.sin(pi*ease(age,.64,.87))
   g.position.lerpVectors(launch,end,v)
   g.position.y+=4.11*v*(1-v)+.119*bounce
   turn.setFromAxisAngle(axis,spin*(v+.056*bounce))
   g.quaternion.copy(orientation).premultiply(turn)
   g.rotateX((pi/2+.095*bounce)*v)
  }
 }
 for(const side of [-1,1]){
  box(deck,red,side*.989,1.092,0,.156,.26,3.68)
  for(const end of [-1,1]){
   const g=wheel(ground,1.076*side,.653,end*1.133,.594)
   finish(g);wheels.push({side,end,g})
   box(deck,ink,side*.982,1.304,end*1.676,.182,.954,.184)
   box(deck,brass,side*.982,1.71,end*1.676,.209,.176,.213)
  }
  const board=group(chassis,side*.995,1.41,0,side*pi/2)
  box(board,cedar,0,0,0,3.46,.356,.133)
  box(board,brass,0,.113,.063,3.33,.054,.039)
  for(const j of [-1,0,1])box(board,iron,j*1.43,0,.072,.143,.374,.071)
  loose(board,side===1?.64:.31,side*1.05,side*.53,.7*side)
 }
 // Two lacquered plates fold out of the bow's line when the string draws.
 const wings=[-1,1].map(side=>{
  const g=group(chassis,side*.965,1.418,1.491)
  box(g,red,-side*.268,.379,0,.509,.87,.113)
  box(g,brass,-side*.268,.802,0,.542,.084,.122)
  box(g,ink,-side*.503,.388,0,.048,.795,.153)
  finish(g);return {g,side}
 })
 for(let i=0;i<3;i++){
  const g=group(chassis,0,1.044+.273*i,1.831)
  box(g,i===1?0xa32f20:0x862a20,0,0,0,1.976,.266,.15)
  for(const side of [-1,1]){
   box(g,iron,side*.764,0,.078,.147,.278,.071)
   cyl(g,brass,side*.764,0,.119,.044,.042,.044,7).rotation.x=pi/2
  }
  if(i===1)f.crest(g,0,0,.097,.279,ivory,red)
  loose(g,0,(i-1)*1.01,.16+.287*i,.563*i-.62)
 }
 const flag=group(chassis,-.859,.942,-1.51)
 cyl(flag,cedar,0,1.555,0,.048,3.195)
 box(flag,brass,.412,2.967,0,1.072,.071,.071)
 box(flag,red,.484,2.04,0,.873,1.72,.049)
 box(flag,ink,.484,1.336,0,.881,.112,.061)
 f.crest(flag,.483,2.237,.047,.301,ivory,red)
 finish(flag)
 finish(deck)
 let lastZ:number|undefined,travel=0
 function draw(u:Unit,time:number){
  const ratio=u.hp/u.max,fall=ease(time-u.death,0,.49)*Number(!u.hp)
  const hit=Math.max(0,time-(u.hit?.at??-10)),shot=Math.max(0,time-(u.strike?.at??-10))
  const shock=Math.sin(hit*29)*Math.exp(-hit*9)
  // Let each release push back against the previous spring's return.
  // The front plates must stay open until the last arrow has cleared.
  let recoil=0
  const releases=u.strike?.volley?cartBurst:[0]
  for(const delay of releases){
   const age=shot-delay
   if(age>0&&age<.75)recoil+=Math.sin(age*31)*Math.exp(-age*13)
  }
  const lastShot=shot-releases[releases.length-1]
  const aim=u.windup>0?1-ease(u.windup,0,.31):1-ease(lastShot,.016,.27)
  travel+=u.z-(lastZ??u.z);lastZ=u.z
  ground.position.set(u.x,0,u.z)
  ground.rotation.y=-.13
  chassis.rotation.set(.033*shock-.041*recoil+.109*fall,0,.054*shock-.112*fall)
  chassis.position.set(0,-.43*fall,-.096*recoil)
  flag.rotation.x=-.073+.082*shock-.063*recoil-1.58*fall
  for(const {side,g} of wings)g.rotation.y=side*(-.24-.739*aim-.625*fall)
  for(const {side,end,g} of wheels){
   const tip=side===end?fall:fall*.163
   g.position.x=side*(1.076+tip*.578)
   g.position.y=.653-.49*tip
   g.rotation.set(-side*1.51*tip,pi/2,-travel/.65,'YXZ')
  }
  for(const piece of pieces)piece(ratio,time)
  archer.root.position.y=.975+chassis.position.y
  archer.root.position.z=u.z+chassis.position.z
 }
 return {draw,dispose(){for(const g of geometry)g.dispose()}}
}
