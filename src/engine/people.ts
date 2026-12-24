import * as T from 'three'
import {pi,ink,gold,rust,teal,cream,dark,cedar,tile,group,bake,box,cyl,puff,torus,shade} from './kit'
export type Role='lord'|'guard'|'inmate'|'bandit'|'clerk'|'farmer'|'elder'|'carpenter'|'genji'
const cache=new Map<Role,T.Group>()
function costume(role:Role){
 const lord=role==='lord',guard=role==='guard',outlaw=role==='bandit',inmate=role==='inmate'||role==='genji',elder=role==='elder'
 const skin=0xffbb81,hair=elder?0xd4ceba:0x342732,black=0x241b28,armor=0x343756
 const cloth=elder?0x567271:role==='carpenter'?0x91613c:lord?armor:inmate?0xf28232:guard?0x374165:outlaw?0x82323b:role==='farmer'?0x487d81:tile
 const ribbon=lord||outlaw||role==='genji'?rust:teal
 const body=new T.Group()
 box(body,cloth,0,.81,0,.76,.72,.54,.12)
 box(body,cloth,0,.54,0,.88,.27,.62,.09)
 for(const side of [-1,1]){
  box(body,inmate?cream:0xebe0be,side*.135,1.045,.268,.096,.43,.05,.02).rotation.z=side*-.78
  if(lord){
   for(let j=0;j<3;j++)box(body,j===1?rust:armor,side*.39,.67-.11*j,0,.24,.14,.61).rotation.z=.18*side
  }
 }
 box(body,inmate?0xffdfa4:dark,0,.72,0,.86,.145,.61,.035)
 if(lord||guard){
  box(body,gold,0,.725,.322,.2,.15,.046)
  const sheath=group(body,-.465,.76,-.16);sheath.rotation.x=.36
  box(sheath,ink,0,0,-.25,.11,.13,1.16)
  cyl(sheath,gold,0,0,.32,.15,.058).rotation.x=pi/2
  cyl(sheath,cedar,0,0,.53,.062,.4).rotation.x=pi/2
  cyl(sheath,gold,0,0,.74,.067,.072).rotation.x=pi/2
 }
 if(lord){
  box(body,rust,0,1.16,0,.98,.215,.74,.097)
  box(body,0xf2492b,-.12,1.09,-.82,.54,.1,1.15).rotation.x=-.24
  box(body,rust,.17,1.09,-.68,.35,.12,1).rotation.y=-.38
 }
 const neck=body.children.length
 box(body,skin,0,1.65,0,1.11,.94,.945,.19)
 box(body,hair,0,1.78,-.22,1.16,.84,.66,.19)
 for(const side of [-1,1]){
  box(body,skin,.56*side,1.53,0,.15,.22,.21,.065)
  box(body,black,.232*side,1.581,.48,.097,.211,.061,.03)
  box(body,hair,.238*side,1.768,.465,.244,.065,.052,.018).rotation.z=side*(inmate?.34:.22)
  box(body,0xeb895c,.393*side,1.51,.459,.12,.066,.029,.013)
 }
 if(lord){
  // Flared kabuto, gold rivets and a crescent maedate.
  for(let i=0;i<3;i++){
   const r=.73+i*.057
   for(const side of [-1,1]){
    const flap=box(body,armor,side*(r-.11),1.77-.178*i,-.067,.24,.273,.93,.074)
    flap.rotation.z=side*.27
    if(i===1)box(body,gold,side*.68,1.61,.406,.161,.19,.067)
   }
   box(body,armor,0,1.77-.18*i,-.49,1.34+i*.085,.243,.35,.08)
  }
  puff(body,armor,0,2.123,0,.782,.407,.732)
  cyl(body,ink,0,1.968,.02,.751,.107,.777,24)
  box(body,armor,0,1.996,.509,1.32,.106,.282)
  cyl(body,gold,0,2.52,0,.15,.095)
  torus(body,gold,0,2.46,.684,.478,.092,pi).rotation.z=pi
  for(const side of [-1,1])cyl(body,gold,.466*side,2.551,.684,.018,.23,.093).rotation.z=side*.15
 }else{
  box(body,hair,0,2.03,-.05,1.16,.314,.979,.135)
  cyl(body,hair,0,2.187,-.16,.169,.29)
  box(body,hair,0,2.315,-.032,.29,.205,.53,.085)
  if(guard||outlaw||role==='genji'){
   box(body,ribbon,0,1.968,-.012,1.231,.2,1.038,.083)
   box(body,ribbon,-.67,1.86,-.44,.38,.161,.16).rotation.z=.53
  }
  if(elder){
   for(const sign of [-1,1])box(body,0xf8e9d4,sign*.124,1.412,.526,.31,.109,.099).rotation.z=sign*-.244
   box(body,hair,0,1.249,.449,.288,.196,.143,.055)
   box(body,0x7a7366,0,2.158,-.112,.452,.14,.367)
  }
  if(role==='carpenter'||outlaw){
   box(body,0xd8aa65,0,.862,0,.883,.114,.668)
   box(body,0xf7d58a,0,.987,0,.821,.104,.64)
  }
  if(outlaw||role==='genji')box(body,0xbb5241,.375,1.61,.482,.042,.269,.035).rotation.z=-.4
  if(role==='farmer')cyl(body,0xeeb85a,0,2.19,0,.14,.56,.942)
 }
 // Tip the head up so the face reads beneath the visor at gameplay height.
 const head=group(body,0,1.51,.058)
 for(const o of body.children.slice(neck,-1)){
  head.add(o);o.position.y-=1.51
 }
 head.rotation.x=lord?-.284:-.142
 bake(body)
 const rig=new T.Group()
 rig.add(body)
 for(const s of [-1,1]){
  const leg=group(rig,s*.21,.5,0),arm=group(rig,s*.45,1.067,0)
  box(leg,inmate?0x944223:ink,0,-.178,0,.32,.39,.34,.064)
  box(leg,0x392734,0,-.403,.055,.343,.186,.483,.064)
  if(inmate)box(leg,cream,0,-.32,.02,.33,.078,.371)
  box(arm,cloth,s*.04,-.175,0,.3,.427,.439,.085)
  box(arm,skin,s*.04,-.433,.041,.236,.246,.285,.078)
  if(lord){
   for(let j=0;j<3;j++)
    box(arm,j===2?0xa82d20:rust,s*(.064+j*.04),-.063-j*.12,0,.316,.15,.51).rotation.z=s*.14
  }
  if(guard&&s===1){
   cyl(arm,cedar,.105,0,.33,.042,2.11)
   cyl(arm,0xb8bbc6,.105,1.203,.33,0,.46,.118,6)
  }
  bake(leg);bake(arm)
 }
 return rig
}
export class Person{
 root:T.Group
 rig:T.Group
 phase:number
 role:Role
 constructor(parent:T.Group,role:Role,size=1,phase=0){
  this.role=role;this.phase=phase
  this.root=group(parent)
  if(!cache.has(role))cache.set(role,costume(role))
  this.rig=cache.get(role)!.clone()
  this.root.add(this.rig);this.root.scale.setScalar(size)
  shade(this.root,0,0,1.94,1.35,.026,.62)
 }
 pose(x:number,z:number,yaw:number,time:number,walk=0,work=0,y=0){
  this.root.position.set(x,y,z);this.root.rotation.y=yaw
  const t=time+this.phase,u=Math.sin(t*11)*walk,v=Math.sin(t*9)*work
  const [body,l,a,r,b]=this.rig.children
  this.rig.position.y=.075*Math.abs(u)+.018*(1+Math.sin(t*3))
  body.rotation.z=u*.04
  body.rotation.x=.1*walk+.16*work+.088*v
  l.rotation.x=u*.66;r.rotation.x=-u*.66
  a.rotation.x=-u*.53-work-v*.43
  b.rotation.x=(this.role==='guard'?.14:.59)*u-work-v*.43
  if(['inmate','genji','carpenter','bandit'].includes(this.role)){a.rotation.x-=.35;b.rotation.x-=.35}
 }
}
