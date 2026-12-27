import {BufferGeometry,Float32BufferAttribute,Mesh,MeshLambertMaterial,Vector3,type Group} from 'three'
import {dojoCuts} from '../dojo'
import {drop,standX,standZ} from './dojo-straw'
import {bake,cyl,group,ink,pi} from './kit'
import {ease} from './hall-motion'
import {BrushFX} from './brush-fx'
import type {Person} from './people'

const floor=.085,stance=.68,tip=1.14
const targets=dojoCuts.map((_,i)=>{
 const [x,y,z]=drop(i)
 // The guard faces upstage. Convert the cut line to his local frame once.
 return new Vector3(standX-x,y-floor,stance+standZ-z)
})
const curve=(y:number)=>-.046*(y-.16)**2

function katana(parent:Group){
 const sword=group(parent)
 sword.name='试斩刀'
 cyl(sword,ink,0,-.073,0,.042,.36,.038,9)
 for(let i=0;i<6;i++)cyl(sword,0x74332c,0,.063-i*.053,0,.043,.022,.043,9)
 cyl(sword,0xaf823c,0,-.25,0,.041,.031,.041,9)
 cyl(sword,0x493325,0,.105,0,.118,.035,.118,12)
 cyl(sword,0xe6b564,0,.125,0,.106,.015,.106,12)
 cyl(sword,0xb3824c,0,.154,0,.048,.061,.048,8)
 // A continuous bevel and a narrow polished edge taper into the point.
 const xyz:number[]=[],indices:number[]=[]
 const stations=[.171,.41,.72,.947,1.069,tip]
 for(const [i,y] of stations.entries()){
  const z=curve(y),width=i===5?0:i===4?.78:1
  xyz.push(0,y,z+.033*width, .016*width,y,z, 0,y,z-.039*width, -.016*width,y,z)
  if(!i)continue
  for(let j=0;j<4;j++){
   const a=i*4+j,b=i*4+(j+1)%4
   indices.push(a-4,b-4,a,a,b-4,b)
  }
 }
 const steel=new BufferGeometry()
 steel.setAttribute('position',new Float32BufferAttribute(xyz,3))
 steel.setIndex(indices);steel.computeVertexNormals()
 const face=new MeshLambertMaterial({color:0xf4fbff})
 sword.add(new Mesh(steel,face))
 bake(sword)
 steel.dispose();face.dispose()
 return sword
}

// Sample the actual edge at the current and preceding instants. This keeps
// the pale afterstroke on the same arc even when changing frame rate.
function path(wrist:Vector3,axis:Vector3,side:Vector3,i:number,age:number,breath:number){
 const aim=targets[i],direction=i===2?-1:1
 const ready=ease(-.39,-.194,age),relax=ease(.116,.387,age)
 const release=ease(-.195,.107,age),impact=ease(-.195,.107,0)
 const drive=ease(-.198,0,age),through=ease(.007,.156,age)
 const wind=ready*(1-drive),cut=drive-through,recover=through-relax
 const shift=aim.x*.26
 wrist.set(-.048,.997+.009*breath,.331)
 wrist.x+=wind*(-direction*.164+shift)+cut*shift+recover*(shift+direction*.113)
 wrist.y+=wind*.427+cut*.085-recover*.036
 wrist.z+=wind*.022+cut*.178+recover*.058
 const x=aim.x-wrist.x,z=aim.z-wrist.z,d=Math.hypot(x,z)
 const angle=Math.atan2(x,z),down=Math.atan2(d,aim.y-wrist.y+curve(d))
 // Draw clear of the neighbouring upright before returning to guard.
 const away=ready-ease(.223,.387,age)
 const yaw=-1.15*(1-away)+away*(angle+direction*(release-impact)*.89)
 const raised=ready-ease(.116,.32,age)
 const pitch=.51*(1-raised)+raised*(down+(release-impact)*1.85)
 const c=Math.cos(pitch),s=Math.sin(pitch),u=Math.sin(yaw),v=Math.cos(yaw)
 axis.set(u*s,c,v*s)
 side.set(u*c,-s,v*c)
}

export function makeSwordsman(person:Person){
 if(person.spear)person.spear.visible=false
 const sword=katana(person.root),fx=new BrushFX(person.root,26)
 const axis=new Vector3(),side=new Vector3(),wrist=new Vector3()
 const local=new Vector3()
 function hold(){
  person.reach('R',local.set(0,0,0),sword)
  person.reach('L',local.set(0,-.164,0),sword)
 }
 function pose(t:number,work:number){
  const i=work<(dojoCuts[0]+dojoCuts[1])/2?0:work<(dojoCuts[1]+dojoCuts[2])/2?1:2
  const age=work-dojoCuts[i],breath=Math.sin((t+person.phase)*2.65)
  const ready=ease(-.39,-.19,age),press=ease(-.197,.027,age),settle=ease(.114,.385,age)
  const focus=ready-settle,lean=press-settle,wind=ready-press
  const turn=(i===2?-1:1)*(.20*lean-.27*wind)
  person.pose(0,stance,pi,t,0,0,floor,focus>.28?'battle':'idle')
  person.plant(-.145,.165,.716-.018*wind-.077*lean+.005*breath,.069*lean-.032*wind,.076)
  const twist=turn+targets[i].x*.54*focus
  person.nodes.Torso.rotation.set(.042-.066*wind+.165*lean,twist,.082*turn,'YXZ')
  person.head.rotation.set(-.082-.09*lean,targets[i].x*.72*focus-twist,-.057*turn,'YXZ')
  path(wrist,axis,side,i,age,breath)
  sword.position.copy(wrist)
  sword.rotation.set(Math.acos(axis.y),Math.atan2(axis.x,axis.z),0,'YXZ')
  hold()
  fx.begin()
  if(age>-.155&&age<.146){
   const alpha=ease(-.155,-.05,age)*(1-ease(.045,.146,age))
   const end=()=>wrist.addScaledVector(axis,tip).addScaledVector(side,curve(tip))
   end()
   fx.ribbon(11,wrist.x,wrist.y,wrist.z,0xffffef,0xaddaff,(u,p)=>{
    path(wrist,axis,side,i,age-.103*u,breath)
    p.copy(end())
    return .068*Math.sin(pi*u)
   },.72*alpha)
  }
  fx.end()
 }
 return Object.assign(pose,{hold,sword})
}
