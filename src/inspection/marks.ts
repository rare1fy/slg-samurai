import * as T from 'three'
import {bake,box,cyl,group,pi,put,rng,torus} from '../engine/kit'
import {fx} from '../foley'
import type {Activity,Stage} from './types'

const brass=0xe4af60,ink=0x172d3c,wood=0x643527
const slots=[-.24,-.055,.23]

// Lead shot seen up close. Cut three uneven grooves into the surface, with
// a dark floor and a bright torn lip. They travel with the metal as it turns.
function lead(seed:number){
 const random=rng(seed)
 const dents=Array.from({length:22},()=>[random()*3-1.5,random()*1.9-.95,.027+random()*.11])
 const g=new T.SphereGeometry(.96,256,80)
 const pos=g.getAttribute('position'),color=new T.Color(),colors=[]
 const v=new T.Vector3()
 for(let i=0;i<pos.count;i++){
  v.fromBufferAttribute(pos,i)
  const a=Math.atan2(v.x,v.z),y=v.y
  let depth=0,light=.94+random()*.08+.06*Math.sin(13*a+3*y)
  for(const [lon,h,size] of dents){
   const d=Math.hypot(a-lon,y-h)/size
   if(d<1){depth+=(1-d)*.039;light*=.62+.38*d}
  }
  color.setHex(0x8498a6)
  slots.forEach((lon,k)=>{
   const dx=a-lon-.011*Math.sin(23*y+k)-.006*Math.cos(51*y)
   const cut=Math.abs(dx)/(k===1?.04:.065)
   if(cut>1.55||y>(k===0?.74:.88)||y<(k===2?-.72:-.87))return
   depth+=.063*Math.max(0,1-cut)
   color.setHex(cut<.63?0x192838:cut<1?0x514139:dx>0?0xffce7d:0xe9e2c4)
  })
  v.multiplyScalar(1-depth)
  pos.setXYZ(i,v.x,v.y,v.z)
  colors.push(color.r*light,color.g*light,color.b*light)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.computeVertexNormals()
 return g
}

function casework(desk:T.Group){
 for(let j=-7;j<=7;j++)box(desk,j%2?0x915336:0x80432c,0,j*.95,-.61,12,.944,.22,.018)
 box(desk,wood,0,0,-.34,3.92,5.95,.38,.12)
 box(desk,brass,0,0,-.147,3.82,5.82,.061)
 box(desk,0x1d3642,0,0,-.087,3.76,5.77,.08)
 for(const side of [-1,1]){
  for(const j of [1.75,1.8])box(desk,0xbf8c4e,side*j,0,-.032,.017,5.54,.018,0)
  for(const end of [-1,1]){
   box(desk,0xc98c48,side*1.64,end*2.62,.007,.43,.43,.12,.033)
   cyl(desk,wood,side*1.64,end*2.62,.086,.117,.06,.117,8).rotation.x=pi/2
   box(desk,brass,side*1.64,end*2.62,.121,.147,.034,.014,0).rotation.z=.6*side*end
  }
  const y=side*1.26
  cyl(desk,ink,0,y,.028,1.13,.12,1.21,48).rotation.x=pi/2
  for(const [r,c,t] of [[1.1,0x985635,.075],[1.13,brass,.027],[1.01,brass,.02]])torus(desk,c,0,y,.15,r,t)
  for(let i=0;i<40;i++){
   const a=i*pi/20,big=i%5===0
   box(desk,big?0xffde90:0xc89059,Math.sin(a)*1.075,y+Math.cos(a)*1.075,.225,
    big?.055:.016,big?.199:.081,.015,0).rotation.z=-a
  }
  for(const n of [-1,1]){
   const stud=group(desk,n*1.21,y,.21)
   box(stud,wood,0,0,0,.5,.52,.48,.055)
   box(stud,brass,0,0,.25,.45,.47,.038,.021)
   cyl(stud,ink,0,0,.285,.157,.05).rotation.x=pi/2
   box(stud,brass,0,0,.325,.16,.03,.043,.007).rotation.z=pi/4
  }
 }
 // Measure against the same three teeth on the central brass rule.
 box(desk,wood,0,0,.17,2.74,.135,.17,.025)
 box(desk,brass,0,0,.258,2.7,.085,.014,0)
 for(const x of slots)box(desk,0xffda77,x,0,.307,.052,.48,.04,.012)
 // Folded cord and a loose powder measure beside the case.
 for(let i=0;i<6;i++)torus(desk,i%2?0x9f3021:0xb64122,-1.5+.08*i,3.31,-.41+i*.031,.372,.049)
 const measure=group(desk,1.32,3.44,-.32)
 measure.rotation.z=.83
 cyl(measure,wood,0,0,0,.197,1.61)
 for(const y of [-.78,-.63,.64,.76])cyl(measure,brass,0,y,0,.22,.086)
}

function handModel(hand:T.Group){
 const skin=0xe7a275
 box(hand,skin,.29,-.49,.04,.68,.72,.35,.14)
 for(let i=0;i<4;i++){
  const h=[.57,.52,.44,.31][i]
  box(hand,skin,.09+i*.156,-.21+h/2,.03,.153,h,.216,.072)
  box(hand,0xffc79a,.09+i*.156,-.31+h,.139,.093,.13,.01,.005)
 }
 box(hand,0xf5ad79,-.066,-.36,-.008,.24,.545,.283,.092).rotation.z=.55
 box(hand,0xffe7c3,.31,-.89,.04,.72,.24,.465,.063)
 box(hand,0x253953,.34,-1.96,.03,.93,2.03,.68,.12)
 for(const y of [-1.07,-1.21])box(hand,brass,.34,y,.03,.945,.048,.69,.02)
}

export function marks({scene,root,camera,progress,hint,finish}:Stage):Activity{
 scene.background=new T.Color(0x53322c)
 camera.position.set(0,8.5,1.34)
 camera.lookAt(0,.45,0)
 const table=group(root)
 table.rotation.x=-pi/2
 const desk=group(table),hand=group(table)
 casework(desk);handModel(hand)
 const mat=new T.MeshPhongMaterial({vertexColors:true,specular:0x748794,shininess:24})
 const balls=[1,-1].map((side,i)=>{
  const m=put(table,new T.Mesh(lead(381+i),mat),0,side*1.26,.41)
  m.castShadow=m.receiveShadow=true
  return m
 })
 const fixed=[bake(desk),bake(hand)]
 const arrow=group(table,0,-2.51,.57)
 for(const side of [-1,1])box(arrow,0xffde82,-.31,side*.074,0,.245,.075,.04).rotation.z=side*.76
 box(arrow,0xffde82,0,0,0,.79,.066,.04)
 const glints:T.Mesh[]=slots.map(x=>box(table,0xffe59c,x,0,1.394,.029,4.05,.03))
 const glintMaterial=new T.MeshBasicMaterial({color:0xffe68c,transparent:true})
 for(const g of glints){g.material=glintMaterial;g.castShadow=false}
 hand.position.set(1,-1.93,.81)
 let aspect=0,angle=.86,prev=0,drag=false,done=false,settle=0,rest=0
 progress(0,100)
 hint('左右转动下方铅弹，对齐三道划痕')
 function turn(x:number){
  const before=angle
  angle=T.MathUtils.clamp(angle+(x-prev)*3.5,-1.15,1.15)
  prev=x
  rest=0
  if(Math.trunc(before*9)!==Math.trunc(angle*9))fx('crank',.16,90)
  if(Math.abs(angle)<.088||before*angle<0){
   done=true;drag=false;angle=0
   finish('弹痕吻合，两枚铅弹出自同一支火铳')
  }else{
   progress(Math.max(0,Math.floor((1-Math.abs(angle)/.86)*100)),100)
   hint(angle>0?'往左转，让上下划痕连成直线':'往右转，让上下划痕连成直线')
  }
 }
 return {
  pointer(action,x,y){
   if(done)return
   if(action==='down'){
    drag=y>.46&&y<.88
    if(!drag){hint('上方是样弹，拖动下方的铅弹');return}
    prev=x;fx('iron',.13)
   }else if(drag&&action!=='cancel')turn(x)
   if(action==='cancel'||action==='up')drag=false
  },
  frame(dt,time){
   if(camera.aspect!==aspect){
    aspect=camera.aspect
    camera.fov=T.MathUtils.radToDeg(2*Math.atan(2.19/(Math.min(.59,aspect)*8.17)))
    camera.updateProjectionMatrix()
   }
   rest+=dt
   balls[1].rotation.y=angle
   arrow.visible=!done&&!drag&&rest>.85
   arrow.scale.x=Math.sign(angle)
   arrow.position.x=-Math.sign(angle)*(.13+.2*Math.sin(time*4))
   if(done)settle+=dt
   const reach=drag?.73:1.04+Math.min(.62,settle)
   hand.position.lerp(new T.Vector3(reach+.53*(angle-.86),-1.94-.62*settle+.017*Math.sin(time*3),drag?1.21:.81),1-Math.exp(-16*dt))
   hand.rotation.z=.51-angle*.19
   glintMaterial.opacity=done?Math.max(.09,1-settle*1.4):0
   for(const g of glints)g.visible=done
  },
  dispose(){
   for(const m of [...fixed,...balls])m.geometry.dispose()
   mat.dispose();glintMaterial.dispose()
  }
 }
}
