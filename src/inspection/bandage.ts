import * as T from 'three'
import {bake,box,cyl,group,pi,puff,put,torus} from '../engine/kit'
import {interiorKit as room} from '../engine/edo-scenes/interior'
import {fx} from '../foley'
import type {Activity,Stage} from './types'

const {gold,ivory,indigo,teal,linen}=room
const height=.54,radius=.32,rollRadius=.155

function bedside(g:T.Group,right:boolean){
 room.boards(g,0,0,5,8,0)
 // An armrest under the patient's wrist, beside the clinic's herb mortar.
 box(g,0x253f46,0,.074,0,1.53,.147,3.78,.065)
 box(g,teal,0,.151,0,1.51,.15,3.76,.073)
 for(const side of [-1,1]){
  room.b(g,0xe2bf82,side*.647,.226,0,.019,.004,3.58)
  for(let i=-15;i<=15;i++)room.b(g,0x92b8a3,side*.585,.226,i*.109,.014,.004,.062)
 }
 const bowl=group(g,-.978,0,-1.13)
 cyl(bowl,linen,0,.185,0,.341,.364,.223)
 torus(bowl,ivory,0,.369,0,.316,.034).rotation.x=pi/2
 cyl(bowl,0x577b36,0,.362,0,.292,.019)
 cyl(bowl,room.amber,.153,.566,-.129,.048,.729,.094).rotation.set(-.56,0,-.64)
 for(let i=0;i<5;i++)puff(bowl,i%2?0x7da743:0xabc164,-.05+.13*Math.sin(i*2),.381,.134*Math.cos(i*2),.067,.031,.11).rotation.y=i*2
 for(let i=0;i<2;i++){
  const jar=group(g,.995,0,-1.58+.65*i)
  cyl(jar,i?0x5c8c85:ivory,0,.261,0,.215,.522,.234)
  cyl(jar,room.brass,0,.522,0,.175,.071)
  cyl(jar,room.red,0,.608,0,.158,.127)
  room.crest(group(jar,0,.675,0).rotateX(-pi/2),0,0,0,.103,gold,room.red)
 }
 const skin=right?0xe09a64:0xf3b17c,dye=right?0x853e43:0x3b596f
 box(g,dye,0,height,-2.1,.938,.841,2.85,.146)
 box(g,ivory,0,height,-.686,.823,.757,.163,.068)
 for(const z of [-.928,-.84])box(g,gold,0,height,z,.95,.855,.036,.017)
 room.crest(group(g,0,.968,-1.32).rotateX(-pi/2),0,0,0,.214,ivory,dye)
 cyl(g,skin,0,height,-.204,radius,1.04,radius,32).rotation.x=pi/2
 cyl(g,skin,0,.505,.491,.235,.495,.314,32).rotation.x=pi/2+.146
 box(g,skin,0,.472,.84,.696,.481,.57,.164)
 box(g,skin,.367,.432,.945,.197,.247,.467,.09).rotation.y=.58
 box(g,skin,.483,.428,1.158,.182,.203,.276,.083).rotation.y=.364
 box(g,0xffc996,.504,.528,1.202,.112,.023,.13,.009).rotation.y=.364
 for(let i=0;i<4;i++){
  const len=[.493,.549,.514,.409][i],x=.246-i*.164
  box(g,skin,x,.399,.99+len*.5,.156,.241,len,.075)
  box(g,0xffc996,x,.515,.879+len,.107,.021,.129,.009)
 }
 // The yellow salve and herb leaves sit just below the finished dressing.
 puff(g,0xd88444,0,height+.3,0,.168,.034,.204)
 for(const s of [-1,1])puff(g,s<0?0x78a141:0x4f8338,s*.056,height+.335,0,.048,.017,.099).rotation.y=s*-.67
}

function grip(g:T.Group){
 const skin=0xf0ab78
 box(g,skin,.211,.019,.268,.29,.246,.381,.071)
 for(let i=0;i<4;i++){
  const z=.051+i*.078
  box(g,skin,.152,-.056,z,.116,.151,.074,.032)
  box(g,skin,.044,-.126,z,.216,.09,.074,.032)
 }
 box(g,skin,.09,.153,.171,.297,.115,.136,.046).rotation.y=-.39
 box(g,0xffd7af,-.005,.208,.132,.088,.012,.084,.005).rotation.y=-.39
 const sleeve=group(g,.228,.034,.421,.25)
 box(sleeve,ivory,0,0,.05,.344,.319,.157,.046)
 box(sleeve,indigo,0,.015,1.22,.468,.445,2.27,.076)
 for(const z of [.176,.23])box(sleeve,gold,0,.015,z,.48,.457,.025,.012)
}

export function bandage({root,camera,progress,hint,finish}:Stage,right=false):Activity{
 camera.position.set(0,5.2,2.61)
 camera.lookAt(0,.65,0)
 camera.updateMatrixWorld()
 const bed=group(root),hand=group(root),roll=group(hand),fingers=group(hand)
 root.scale.x=right?-1:1
 bedside(bed,right)
 grip(fingers)
 cyl(roll,ivory,0,0,0,rollRadius,.59,rollRadius,32).rotation.x=pi/2
 for(const z of [-.239,.239])cyl(roll,0xa8c9c1,0,0,z,.157,.015,.157,32).rotation.x=pi/2
 for(const r of [.13,.101,.072])torus(roll,0xd2c1a3,0,0,.296,r,.005)
 cyl(roll,room.cedar,0,0,.296,.055,.006).rotation.x=pi/2

 // Reveal the gauze around the same axis as the moving spool. Never unwind
 // an already seated section when the player lifts a finger or changes hands.
 const wrap=new T.CylinderGeometry(.366,.366,1,96,1,true,pi/2,pi)
 const gauze=new T.MeshLambertMaterial({color:ivory}),thread=new T.MeshLambertMaterial({color:0xa8c9c1})
 for(const z of [0,-.239,.239]){
  const strip=put(root,new T.Mesh(wrap,z?thread:gauze),0,height,z)
  strip.rotation.x=pi/2
  strip.scale.set(z?1.004:1,z?.015:.59,z?1.004:1)
  strip.castShadow=strip.receiveShadow=true
 }
 const guide=group(root,-.653,.844,.137)
 guide.quaternion.copy(camera.quaternion)
 torus(guide,0xffcc44,0,0,0,.137,.014)
 torus(guide,0xfff6c7,0,0,.001,.159,.005)
 for(const d of [-1,1])box(guide,0xfff4c6,0,.035*d,0,.115,.034,.026,.013).rotation.z=d*.785
 const marker=bake(guide)
 marker.castShadow=marker.receiveShadow=false
 const owned=[bed,roll,fingers].map(g=>bake(g).geometry)
 const sparkles=Array.from({length:5},(_,i)=>{
  const g=group(root,.4*Math.cos(i*2.4),1,.31*Math.sin(i*2.4))
  g.quaternion.copy(camera.quaternion)
  for(const v of [0,1]){
   const arm=box(g,i%2?0x7aeeaa:0xffea83,0,0,0,.046,.17,.032,.012)
   arm.rotation.z=v*pi/2
   arm.castShadow=arm.receiveShadow=false
  }
  return g
 })
 let bound=0,shown=0,aspect=0,ending=0,last=0,held=false,done=false
 hint(right?'向右拖动绷带，包好伤口':'向左拖动绷带，包好伤口')
 progress(0,100)
 return {
  pointer(action,x,y){
   if(done||bound===1)return
   const u=right?x:1-x
   if(action==='down'){
    held=y>.24&&y<.79&&Math.abs(u-(.258+.484*bound))<.278
    last=u
    if(held)fx('cloth')
   }else if(held&&action!=='cancel'){
    if(u>last){
     bound=Math.min(1,bound+(u-last)/.405)
     fx('cloth',.14)
    }
    last=u
   }
   if(action==='up'||action==='cancel')held=false
  },
  frame(dt,time){
   if(aspect!==camera.aspect){
    aspect=camera.aspect
    camera.fov=T.MathUtils.radToDeg(2*Math.atan(1.134/(5.25*Math.min(.6,aspect))))
    camera.updateProjectionMatrix()
   }
   if(shown<bound){
    shown=Math.min(bound,shown+dt*2.7)
    progress(Math.floor(shown*100),100)
    if(shown===1){
     done=true
     fx('heal')
     finish('绷带已扎好，让伤员安心休养')
    }
   }
   const angle=shown*pi,r=.366+rollRadius
   if(done)ending+=dt
   hand.position.set(r*Math.cos(angle)-ending*2,height+r*Math.sin(angle)+ending*.58,ending*.76)
   hand.rotation.z=.16*Math.sin(angle)
   roll.rotation.z=.366*angle/rollRadius
   wrap.setDrawRange(0,6*Math.round(shown*96))
   guide.visible=!done&&!held
   guide.scale.setScalar(1+.084*Math.sin(time*5))
   sparkles.forEach((star,i)=>{
    const v=Math.min(1,Math.max(0,(ending-.064*i)*1.5))
    star.visible=v>0&&v<1
    star.position.y=1+.48*v
    star.scale.setScalar(Math.sin(pi*v))
   })
  },
  dispose(){
   for(const resource of [...owned,marker.geometry,wrap,gauze,thread])resource.dispose()
  }
 }
}
