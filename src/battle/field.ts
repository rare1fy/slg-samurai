import * as T from 'three'
import {battlePortrait} from '../engine/portraits'
import {missile,soldier} from './soldier'
import {BattleEffects} from './effects'
import {bake,box,cyl,group,pi,rng,shade,torus} from '../engine/kit'
import {Carpenter,beam,blue,ink,gold,red,wood} from '../engine/edo-scenes/joinery'
import {daylight} from '../engine/edo-scenes/daylight'
import {liveWeather} from '../engine/edo-scenes/weather'
import {drum} from '../engine/edo-scenes/battle'
import {wall} from '../engine/edo-scenes/landscape'
import {flag,lamp} from '../engine/architecture'
import {heroes,step,type Arrow,type Skirmish,type Unit} from './combat'
import {battleLens,battleScale,blendDuration} from './camera'
import {BattleMotion,displayPoint} from './motion'

// The plaster meets the back half of each round gatepost. Both side
// walls begin on that same line and terminate inside the rear barracks.
const gatePost=3.31,gateZ=-11.14,wallZ=gateZ-.2
// The oblique deployment view sees beyond both ends of the former stage.
// Extend the parade ground through the near gate and keep the approach open.
function approach(ground:T.Group,garden:Carpenter){
 const rnd=rng(744)
 for(const side of [-1,1]){
  const outerX=21.25,barracksZ=17.24
  wall(garden,side*(outerX+gatePost)/2,wallZ,outerX-gatePost)
  wall(garden,side*11.45,(barracksZ+wallZ)/2,barracksZ-wallZ,pi/2,2.08)
  garden.at(side*14.94,0,-3.79,-side*pi/2,()=>garden.house(10.97,5,3.41,3,blue))
  garden.at(side*8.03,0,-16.98,0,()=>garden.house(7.66,6,3.17,0,red,false,false))
  garden.at(side*10.18,0,19.7,pi,()=>garden.house(8.31,5.52,3.15,1,blue))
  drum(ground,side*3.68,12.78,-side*.43)
  garden.banner(side*5.96,11.88,side<0?.49:pi-.49,blue,.83)
  for(let i=0;i<10;i++){
   const z=12.89+i*1.49
   box(ground,i%2?0x998773:0xa6937d,side*2.28,.005,z,4.54,.038,1.48,0)
   box(ground,0x696359,side*4.79,.094,z,.46,.231,1.472,0)
  }
  for(let j=0;j<5;j++){
   const x=side*(6.8+.61*j)
   garden.tub(x,0,12.48+.39*rnd(),.27+.089*rnd())
   garden.bar(beam,[x,0,13.56],[x+.22,2.1,13.62],.041)
   garden.rod(0xb5b3a2,x+.22,2.195,13.62,.063,.41,true)
  }
  garden.fence([side*6.37,0,13.71],[side*9.57,0,13.71],3)
  for(let j=0;j<44;j++){
   const z=-11+rnd()*27
   garden.scrub(side*(9.34+rnd()*1.84),z,.59+.94*rnd(),.43+.65*rnd(),0,0xbdb190)
  }
 }
 for(const [x,z,h,kind] of [
  [-18,-10,1.97,4],[-13.11,-10,1.17,0],[-10.22,-4.2,1.36,4],[-9.7,1.67,1.15,0],
  [-8.52,-8.91,1.19,3],[9.74,-2.3,1.33,3],[8.86,2.38,1.38,0],[7.11,9.34,1.04,0],
  [10.54,10.75,1.17,4],[7.89,14.81,1.39,1],[10.47,15.27,1.61,4],[5.98,19,1.31,0]
 ])garden.tree(x,z,h,kind)
}

function courtyard(root:T.Group,boss:boolean){
 const ground=group(root),garden=new Carpenter(47),random=rng(47),trim=boss?0x712729:0x943c2e
 box(ground,0x746c50,0,-.26,0,56,.5,64)
 box(ground,0xc6ae89,0,-.064,.6,9,.12,24,0)
 for(let i=-9;i<=10;i++){
  for(const s of [-1,1]){
   box(ground,0x998c76,s*4.75,-.047,i*1.2,.54,.18,1.17)
   box(ground,0x756c5e,s*5.5,.015,i*1.2,.9,.09,1.17)
  }
 }
 for(let i=0;i<100;i++){
  const s=i%2?-1:1,x=(4.66-random()**3*3.9)*s,z=random()*21-11
  box(ground,i%4===0?0xa58d70:0xd7c199,x,.006,z,.06+random()*.29,.011,.075,0).rotation.y=random()*.76
 }
 // Faded plum crest in the dust at the centre of the pass.
 for(const r of [1.46,1.58])torus(ground,0x9c7956,0,.011,0,r,.032).rotation.x=pi/2
 for(let i=0;i<5;i++){
  const angle=i*2*pi/5
  cyl(ground,0xaf8d69,.74*Math.sin(angle),.017,.74*Math.cos(angle),.44,.014)
 }
 cyl(ground,0x9c7956,0,.017,0,.245,.014)
 for(const s of [-1,1]){
  const post=group(ground,gatePost*s,0,gateZ)
  cyl(post,ink,0,.44,0,.41,.88)
  cyl(post,red,0,2.28,0,.284,3.72)
  cyl(post,gold,0,.877,0,.337,.128)
  lamp(post,-.79*s,2.74,.055,.78)
  flag(post,-1.25*s,3.4,.23,trim)
  const lastPost=12.52
  if(s<0){
   for(const y of [.32,1.05])box(ground,wood,5.18*s,y,(wallZ+lastPost)/2,.12,.19,lastPost-wallZ)
  }else{
   for(const y of [.32,1.05]){
    box(ground,wood,5.18,y,wallZ/2,.12,.19,-wallZ)
    box(ground,wood,5.18,y,(3.6+lastPost)/2,.12,.19,lastPost-3.6)
   }
  }
  for(let i=-3;i<=4;i++){
   const z=i===4?lastPost:i*3.6
   box(ground,beam,5.18*s,.73,z,.26,1.52,.26)
   box(ground,ink,5.18*s,1.48,z,.31,.16,.31)
   box(ground,gold,5.18*s,1.34,z,.27,.074,.27)
   if(i===4)continue
   if(Math.abs(i)===1)garden.banner(s*5.19,z+.28,s<0?.74:pi-.74,i<0?trim:blue,.77)
   for(let j=0;j<4;j++){
    const sx=s*(5.51+random()*.91),sz=z+random()*3.6-1.8,w=.48+random()*.46,h=.28+random()*.52
    if(s>0&&sz>-.4&&sz<4)continue
    garden.scrub(sx,sz,w,h,.06,0xc2b691)
   }
  }
 }
 // Leave breaks in the planting beside the five formation slots. The
 // staggered trunks sit outside the rail even during the combat push-in.
 for(const [x,z,size,kind] of [
  [-6.68,-10,.98,4],[-6.23,-7.54,.93,0],[-6.48,-3.09,.74,3],[-6.14,.34,.83,1],[-6.78,5.36,.77,0],
  [6.56,-9.81,.87,3],[6.27,-6.81,.9,1],[6.78,-4.27,.8,4],[6.32,-.57,.88,0],[6.38,4.02,.7,3]
 ]){
  garden.tree(x,z,size,kind)
  shade(root,x,z,3.8*size,4*size)
  if(kind===1)for(let i=0;i<26;i++){
   const u=x-Math.sign(x)*(1.86+random()**2*1.47)
   box(ground,i%3?0x9b452a:0xca7736,u,.008,z+random()*3.6-1.8,.062+.09*random(),.01,.071,0).rotation.y=pi*random()
  }
 }
 box(ground,ink,0,4.37,gateZ,8.96,.32,.71)
 box(ground,red,0,4.07,gateZ,8.64,.29,.43)
 box(ground,red,0,3.45,gateZ,8.14,.23,.245)
 box(ground,blue,0,3.71,gateZ+.24,1.3,1.02,.16)
 torus(ground,gold,0,3.71,gateZ+.36,.31,.073)
 for(let i=0;i<5;i++){
  const h=.266+i*.184
  box(ground,0x9d917b,0,h/2-.01,gateZ-.58-i*.38,gatePost*2,h+.02,.385)
 }
 approach(ground,garden)
 bake(ground)
 // bake() only retains solid vertex colours. Keep the cutout UVs and instances.
 garden.flush(root,'阵前庭木')
}

function portrait(_renderer:T.WebGLRenderer,id:number){
 return battlePortrait(heroes[id].role)
}

function projectile(scene:T.Scene){
 const root=group(scene)
 const props={arrow:missile(root,'arrow'),bomb:missile(root,'bomb')}
 return {root,props}
}

export class Field {
 private r:T.WebGLRenderer
 private scene=new T.Scene()
 private yard=group(this.scene)
 private camera=new T.PerspectiveCamera(32.1,9/16,.1,1000)
 private actors=group(this.scene)
 private motion=new BattleMotion()
 private rigs=new Map<Unit,ReturnType<typeof soldier>&{body:Unit}>()
 private particles:ReturnType<typeof projectile>[]=[]
 private origins=new WeakMap<Arrow,T.Vector3>()
 private endedAt?:number
 private effects=new BattleEffects(this.scene)
 private point=new T.Vector3()
 private blendTime=0
 private hitAge=1
 private hitDirection=1
 portraits:string[]
 constructor(canvas:HTMLCanvasElement,boss:boolean){
  this.r=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})
  this.portraits=heroes.map((_,i)=>portrait(this.r,i))
  this.r.setClearColor(0xedd6b0)
  const width=Math.floor(Math.min(840,Math.max(480,canvas.clientWidth*devicePixelRatio)))
  this.r.setSize(width,Math.round(width/this.camera.aspect),false)
  this.r.shadowMap.enabled=true;this.r.shadowMap.type=T.PCFSoftShadowMap
  const {sun}=daylight(this.scene,1024)
  sun.position.set(-8,16,6)
  Object.assign(sun.shadow.camera,{left:-17,right:17,top:18,bottom:-18,near:.2,far:44})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias=-.00024;sun.shadow.normalBias=.022
  courtyard(this.yard,boss)
  this.positionCamera(0,true)
 }
 private positionCamera(dt:number,preview:boolean){
  this.blendTime=preview?0:Math.min(blendDuration,this.blendTime+dt)
  const fov=battleLens(this.blendTime,this.camera.position,this.camera.quaternion,true)
  if(fov!==this.camera.fov){
   this.camera.fov=fov
   this.camera.updateProjectionMatrix()
  }
  // A single quick kick and return, independent of playback speed. Rapid
  // simultaneous hits share the impulse instead of rattling the whole field.
  this.hitAge+=dt
  if(this.hitAge<.18){
   const j=Math.sin(this.hitAge*40)*Math.exp(-this.hitAge*23)*.143
   this.camera.translateX(j*this.hitDirection);this.camera.translateY(j*.49)
  }
  this.camera.updateMatrixWorld()
 }
 hit(direction=1){
  if(this.hitAge<.145)return
  this.hitAge=0;this.hitDirection=direction<0?-1:1
 }
 reset(){
  this.rigs.clear();this.actors.clear()
  this.motion.reset()
  this.effects.reset()
  this.endedAt=undefined
  this.hitAge=1;this.positionCamera(0,true)
 }
 projectUnit(u:Unit,y:number){
  const body=this.motion.bodies[u.id]
  if(!body)return this.project(u.x,u.z,y)
  const p=this.point.set(body.x,y,body.z).project(this.camera)
  return {left:(p.x+1)*50,top:(1-p.y)*50}
 }
 project(x:number,z:number,y:number){
  const p=displayPoint(this.point,x,z).setY(y).project(this.camera)
  return {left:(p.x+1)*50,top:(1-p.y)*50}
 }
 draw(sim:Skirmish,dt:number,t:number,preview:boolean,subframe=0,realDt=dt){
  this.positionCamera(realDt,preview)
  // Let the last blow finish even though simulation and battle time have
  // stopped. Paused dialogue and formation previews never advance combat.
  const tail=sim.result===null?0:t-(this.endedAt??=t)
  const time=sim.time+(sim.result===null?subframe:tail)
  const bodies=this.motion.sample(sim.units,time,sim.result===null?subframe:step)
  this.effects.begin(time,sim.events.map(e=>e.impact?
   {...e,impact:this.motion.impact(e.unit,e.impact)}:e))
  for(const u of sim.units){
   let rig=this.rigs.get(u)
   if(!rig){
    const body=bodies[u.id]
    rig={...soldier(this.actors,body,this.effects),body}
    if(!u.boss)rig.actor.root.scale.setScalar(battleScale)
    rig.actor.root.traverse(o=>{if(o instanceof T.Mesh&&!o.material.transparent)o.castShadow=true})
    this.rigs.set(u,rig)
   }
   rig.draw(t,time,preview,sim.result,tail)
  }
  const shots=sim.arrows.filter(a=>a.start<=time&&time<a.end)
  while(this.particles.length<shots.length)this.particles.push(projectile(this.scene))
  this.particles.forEach(({root,props},i)=>{
   const a=shots[i];root.visible=!!a
   if(!a)return
   const {muzzle,missileKind:kind}=this.rigs.get(a.from)!
   let origin=this.origins.get(a)
   if(!origin){
    origin=muzzle.getWorldPosition(new T.Vector3())
    this.origins.set(a,origin)
   }
   const f=(time-a.start)/(a.end-a.start)
   const to=this.rigs.get(a.to)!.body
   const x=to.x-origin.x,z=to.z-origin.z,y=(to.boss?1.55:1.16)-origin.y
   const peak=kind==='bomb'?1.52:kind==='arrow'?.31:.68
   root.position.set(origin.x+x*f,origin.y+y*f+4*peak*f*(1-f),origin.z+z*f)
   root.rotation.set(-Math.atan2(y+4*peak*(1-2*f),Math.hypot(x,z)),Math.atan2(x,z),0,'YXZ')
   props.arrow.visible=kind==='arrow'
   props.bomb.visible=kind==='bomb'
   props.bomb.rotation.x=f*pi*2
   root.scale.setScalar(a.special?1.33:1.08)
   this.effects.flight({...a,to},origin,f,peak,y)
  })
  this.effects.end(t)
  // This is a dry courtyard like the district streets, without the bridge's river mist.
  liveWeather(this.yard,'frontier',t)
  this.r.render(this.scene,this.camera)
 }
 destroy(){
  this.yard.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose()})
  this.scene.traverse(o=>{if(o instanceof T.DirectionalLight&&o.castShadow)o.shadow.dispose()})
  this.effects.dispose();this.r.dispose();this.r.forceContextLoss()
 }
}

