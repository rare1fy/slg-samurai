import * as T from 'three'
import {BrushFX} from '../engine/brush-fx'
import {fire} from '../engine/fire'
import {daylight} from '../engine/edo-scenes/daylight'
import {Carpenter} from '../engine/edo-scenes/joinery'
import {inn,storehouse} from '../engine/edo-scenes/street'
import {group,puff,cyl,bake} from '../engine/kit'
import {Person,type Role} from '../engine/people'

// A second view in the inspection renderer. The paper, hand and seal keep
// their own perspective, including while the player moves closer to the page.
export function silverStreet(root:T.Group){
 const scene=new T.Scene(),street=group(scene)
 scene.background=new T.Color(0xe9c698)
 scene.fog=new T.Fog(0xf3d6b5,12,26)
 const camera=new T.PerspectiveCamera(39,710/535,.1,40),{sun}=daylight(scene,512)
 sun.position.set(-5,10,8);sun.target.position.set(0,0,3)
 Object.assign(sun.shadow.camera,{left:-7,right:7,bottom:-6,top:6})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.normalBias=.04
 const b=new Carpenter(104)
 b.box(0xbb9769,0,-.13,1,46,.26,42)
 b.at(-1.32,0,-4,0,()=>storehouse(b))
 for(const side of [-1,1]){
  b.at(-1.32+side*7.84,0,-3.23,0,()=>inn(b,8.27,4.88,side<0?0x35526a:0x813027))
  for(let i=0;i<11;i++)b.box(i%2?0x93867a:0x86796e,-1.32+side*(1.96+i*.87),.01,.41,.85,.076,1.37)
 }
 b.box(0x312526,-1.32,1.41,.03,2.84,2.82,.035)
 for(let i=0;i<65;i++)b.box(0xa58661,b.rnd()*15-7.5,.003,1+b.rnd()*9,.03+b.rnd()*.26,.01,.087,b.rnd())
 b.flush(street,'银库后街')
 const flames=new BrushFX(street,1024),light=new T.PointLight(0xff903a,0,5.5)
 light.position.set(-1.51,1.42,.93);street.add(light)
 const runners=(['166','bandit','162'] as Role[]).map((role,i)=>{
  const person=new Person(street,role,.95,i*.37)
  const bag=group(person.root,-.43,1.42,-.1)
  puff(bag,0xad7642,0,0,0,.311,.334,.416)
  puff(bag,0xd09e63,.012,.082,.326,.123,.13,.214)
  cyl(bag,0x522e21,.01,.084,.36,.115,.065).rotation.x=Math.PI/2
  const mesh=bake(bag)
  return {person,bag,mesh}
 })
 const handle=new T.Vector3(.01,.08,.374)
 const target=new T.WebGLRenderTarget(568,428,{samples:2})
 const drawing=new T.Mesh(new T.PlaneGeometry(3.4*710/810,4.53*535/1080),new T.MeshBasicMaterial({map:target.texture}))
 drawing.rotation.x=-Math.PI/2;drawing.position.set(0,.346,-.14-4.53/16);root.add(drawing)
 let last=-1
 return {draw(renderer:T.WebGLRenderer,t:number){
  if(last>=0&&t-last<1/30)return
  last=t
  const p=T.MathUtils.smoothstep(t,0,3.65)
  camera.position.set(3.35+.41*p,2.13-.45*p,8.46+1.34*p)
  camera.lookAt(-.48+.97*p,1.49-.38*p,.4+4.81*p)
  const blaze=T.MathUtils.smoothstep(t,.025,.44)
  flames.begin()
  fire(flames,-2.21,.04,.52,t,1.23*blaze)
  fire(flames,-.37,.04,.41,t,.72*blaze,2.4)
  flames.end()
  light.intensity=blaze*(8+1.21*Math.sin(t*14))
  for(const [i,{person,bag}] of runners.entries()){
   const age=t-.28-i*.36
   person.root.visible=age>=0
   if(age<0)continue
   const d=age*2.97,yaw=[.307,.126,.525][i]
   person.pose(-1.34+d*Math.sin(yaw),.29+d*Math.cos(yaw),yaw,t,1,0,.065,'idle',d)
   bag.position.y=1.44+.051*Math.cos(14*age)
   person.reach('R',handle,bag)
  }
  const prior=renderer.getRenderTarget()
  try{renderer.setRenderTarget(target);renderer.render(scene,camera)}
  finally{renderer.setRenderTarget(prior)}
 },dispose(){
  drawing.removeFromParent();drawing.material.dispose();drawing.geometry.dispose();target.dispose()
  flames.dispose();sun.shadow.dispose()
  for(const {mesh} of runners)mesh.geometry.dispose()
  street.traverse(o=>{
   if(o instanceof T.InstancedMesh)o.dispose()
   if(o instanceof T.Mesh&&o.name==='FaceSticker'){o.geometry.dispose();o.material.map?.dispose();o.material.dispose()}
  })
  scene.clear()
 }}
}
