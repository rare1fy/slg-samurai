import * as T from 'three'
import {battlePortrait} from '../engine/portraits'
import {missile,soldier} from './soldier'
import {BattleEffects,flightEnd} from './effects'
import {bake,box,cyl,group,pi,rng,shade,torus} from '../engine/kit'
import {Carpenter,beam,blue,ink,gold,red,wood} from '../engine/edo-scenes/joinery'
import {daylight} from '../engine/edo-scenes/daylight'
import {drawWarm,releaseWarm} from '../engine/warm-render'
import {mobile,sizeScene,adjustScene} from '../engine/frame-budget'
import {liveWeather} from '../engine/edo-scenes/weather'
import {drum} from '../engine/edo-scenes/battle'
import {wall} from '../engine/edo-scenes/landscape'
import {flag,lamp} from '../engine/architecture'
import {heroes,slots,step,type Arrow,type Skirmish,type Unit} from './combat'
import {battleLens,battleScale,blendDuration} from './camera'
import {BattleMotion,displayPoint} from './motion'
import {ironRoad} from './iron-pass'
import {rescueScene,type RescueTarget} from './sake-yard'
import {buildSite,type BattleSite} from './sites'
import {arakiId,breakLine,takeWolf,wolfRoad} from './wolf-relief'
import {soundMarks,type SoundMark} from '../engine/comic'
import {blackSteed} from './black-steed'
import {warCart} from './war-cart'
import {dropStaff} from './wolf-disarm'
import {ids as castIds} from '../../art/edo-cast/roster.js'
import {aperture} from '../articulation'
import {voiceClock} from '../voice.ts'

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
 const tip=new T.Box3().setFromObject(props.arrow).max.z
 return {root,props,tip}
}

export class Field {
 private r:T.WebGLRenderer
 private scene=new T.Scene()
 private yard=group(this.scene)
 private terrain?:ReturnType<typeof buildSite>
 private camera=new T.PerspectiveCamera(32.1,9/16,.1,1000)
 private actors=group(this.scene)
 private pads=group(this.scene)
 private allyPads:{root:T.Group,disc:T.Mesh,ring:T.Mesh,inner:T.Mesh,empty:T.Mesh}[]=[]
 private enemyPads:{root:T.Group,disc:T.Mesh,ring:T.Mesh}[]=[]
 private landing?:T.Mesh<T.CylinderGeometry,T.MeshBasicMaterial>
 private landedAt=0
 private selectedPad=-1
 private dragPad=-1
 private slotHeroes:number[]=[-1,-1,-1,-1,-1]
 private motion=new BattleMotion()
 private rigs=new Map<Unit,ReturnType<typeof soldier>&{body:Unit}>()
 private particles:ReturnType<typeof projectile>[]=[]
 private origins=new WeakMap<Arrow,T.Vector3>()
 private endedAt?:number
 private effects=new BattleEffects(this.scene,this.camera)
 private point=new T.Vector3()
 private blendTime=0
 private hitAge=1
 private hitDirection=1
 private lastW=0
 private lastH=0
 private iron:boolean
 private rescue?:ReturnType<typeof rescueScene>
 private horse?:ReturnType<typeof blackSteed>
 private disarm?:ReturnType<typeof dropStaff>
 private lettering?:ReturnType<typeof soundMarks>
 private wolfDrop=new T.Vector3(1.5,1.2,-5.6)
 private wolfMarks:SoundMark[]=[
  {at:breakLine-.06,word:'斩!',point:new T.Vector3(-.32,1.85,-1.1),dx:-7,dy:-12,angle:-26,size:9.2,span:.62},
  {at:takeWolf,word:'锵!',point:this.wolfDrop,dx:10,dy:-11,angle:-18,size:8.2,span:.58}
 ]
 private cart?:ReturnType<typeof warCart>
 private driver?:Unit
 private ridingLine=false
 private voiceCue=''
 private farmTalk?:{speaker:number,at:number,start:number,cue?:string}
 portraits:string[]
 constructor(canvas:HTMLCanvasElement,boss:boolean,iron=false,rescue:RescueTarget=0,private wolf=false,private road=false,site?:BattleSite){
  this.iron=iron
  this.r=new T.WebGLRenderer({canvas,alpha:true,antialias:!mobile,powerPreference:'high-performance'})
  this.portraits=heroes.map((_,i)=>portrait(this.r,i))
  this.r.setClearColor(0xedd6b0)
  this.syncViewport()
  this.r.shadowMap.enabled=true;this.r.shadowMap.type=T.PCFSoftShadowMap
  const {sun}=daylight(this.scene,1024)
  sun.position.set(-8,16,6)
  Object.assign(sun.shadow.camera,{left:-17,right:17,top:18,bottom:-18,near:.2,far:44})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias=-.00024;sun.shadow.normalBias=.022
  if(iron)ironRoad(this.yard)
  else if(site&&site.label!=='drill')this.terrain=buildSite(this.yard,site,!!rescue)
  else courtyard(this.yard,boss)
  if(rescue)this.rescue=rescueScene(this.yard,rescue)
  this.buildPads()
  this.positionCamera(0,true)
 }
 private buildPads(){
  const p={x:0,z:0}
  for(const [x,z] of slots){
   displayPoint(p,x,z)
   const root=group(this.pads,p.x,.028,p.z)
   const disc=new T.Mesh(new T.CircleGeometry(.88,36),new T.MeshBasicMaterial({color:0x36869e,transparent:true,opacity:.14,depthTest:true,depthWrite:false}))
   const ring=new T.Mesh(new T.RingGeometry(.83,.97,40),new T.MeshBasicMaterial({color:0x79d3dc,transparent:true,opacity:.78,depthTest:true,depthWrite:false}))
   const inner=new T.Mesh(new T.RingGeometry(.65,.71,32),new T.MeshBasicMaterial({color:0xf3d48c,transparent:true,opacity:.48,depthTest:true,depthWrite:false}))
   const empty=new T.Mesh(new T.RingGeometry(1.26,1.41,4,1,pi/4),new T.MeshBasicMaterial({color:0xfffbed,transparent:true,opacity:.96,depthWrite:false}))
   disc.rotation.x=ring.rotation.x=inner.rotation.x=empty.rotation.x=-pi/2
   disc.renderOrder=-2;ring.renderOrder=inner.renderOrder=-1
   root.add(disc,ring,inner,empty)
   this.allyPads.push({root,disc,ring,inner,empty})
  }
  for(let i=0;i<5;i++){
   const root=group(this.pads,0,.028,0)
   const disc=new T.Mesh(new T.CircleGeometry(.84,32),new T.MeshBasicMaterial({color:0x9e2d25,transparent:true,opacity:.15,depthTest:true,depthWrite:false}))
   const ring=new T.Mesh(new T.RingGeometry(.8,.93,36),new T.MeshBasicMaterial({color:0xe2624c,transparent:true,opacity:.74,depthTest:true,depthWrite:false}))
   disc.rotation.x=ring.rotation.x=-pi/2
   disc.renderOrder=-2;ring.renderOrder=-1
   root.add(disc,ring);root.visible=false
   this.enemyPads.push({root,disc,ring})
  }
  this.pads.visible=false
 }
 private applyPadStyle(){
  // Rarity order matches progression.mjs: ['UR','SSR','SSR','SR','UR','SR']
  const tierColor=(id:number)=>id===0||id===4?[0x9c6e22,0xf0c96d,0xffe8a6]:
   id===1||id===2?[0x5c3688,0xb982f0,0xdfbaff]:[0x2d6896,0x62b4eb,0xa6dcff]
  this.allyPads.forEach((pad,i)=>{
   const heroId=this.slotHeroes[i]??-1
   const sel=i===this.selectedPad||i===this.dragPad,has=heroId>=0
   if(this.iron)pad.root.visible=has
   pad.empty.visible=!has
   pad.ring.visible=pad.disc.visible=!pad.empty.visible
   const dm=pad.disc.material as T.MeshBasicMaterial
   const rm=pad.ring.material as T.MeshBasicMaterial
   const im=pad.inner.material as T.MeshBasicMaterial
   if(pad.empty.visible){
    pad.inner.visible=false
    const mat=pad.empty.material as T.MeshBasicMaterial
    mat.color.setHex(sel?0xffc444:0xfffbed)
   }else if(sel){
    dm.color.setHex(0xf09b32);dm.opacity=.32
    rm.color.setHex(0xffe896);rm.opacity=1
    pad.inner.visible=true;im.color.setHex(0xe64a2e);im.opacity=.95
   }else if(has){
    const [dc,rc,ic]=this.iron||this.road?[0x1d759c,0x87ebff,0x95dcff]:tierColor(heroId)
    dm.color.setHex(dc);dm.opacity=.2
    rm.color.setHex(rc);rm.opacity=.92
    pad.inner.visible=true;im.color.setHex(ic);im.opacity=.55
   }else{
    dm.color.setHex(0x1d5f75);dm.opacity=.1
    rm.color.setHex(0x73d2dc);rm.opacity=.68
    pad.inner.visible=false
   }
   pad.root.scale.setScalar(1)
  })
 }
 // A successful placement briefly lights the footprint under the actor.
 flashPlacement(index:number){
  if(!this.landing){
   const shape=new T.CylinderGeometry(1.36,1.36,2.25,4,1,true,pi/4)
   const pos=shape.getAttribute('position'),rgba=[]
   for(let j=0;j<pos.count;j++)rgba.push(.1,.8,1,pos.getY(j)>0?0:.50)
   shape.setAttribute('color',new T.Float32BufferAttribute(rgba,4))
   const mat=new T.MeshBasicMaterial({transparent:true,vertexColors:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide})
   this.landing=new T.Mesh(shape,mat)
   this.pads.add(this.landing)
  }
  this.landing.position.copy(this.allyPads[index].root.position)
  this.landedAt=performance.now()
  this.landing.visible=true
 }
 setDragTarget(index:number){
  if(this.dragPad===index)return
  this.dragPad=index
  this.applyPadStyle()
 }
 setFormation(visible:boolean,slotHeroes:number[],selected:number,enemies:Unit[]=[]){
  if((this.iron||this.road)&&!visible)return
  this.pads.visible=visible
  this.selectedPad=selected
  this.dragPad=-1
  this.slotHeroes=slotHeroes.length===5?slotHeroes.slice():[-1,-1,-1,-1,-1]
  this.applyPadStyle()
  const p={x:0,z:0}
  if(this.road)this.allyPads.forEach((pad,i)=>{
   displayPoint(p,slots[i][0],slots[i][1])
   pad.root.position.set(p.x,.028,p.z)
   pad.root.visible=true
  })
  this.enemyPads.forEach((pad,i)=>{
   const u=visible?(this.iron||this.road?enemies.find(u=>u.slot===i):enemies[i]):undefined
   pad.root.visible=!!u
   if(!u)return
   displayPoint(p,u.x,u.z)
   pad.root.position.set(p.x,.028,p.z)
   pad.root.scale.setScalar(u.boss?1.28:1)
  })
 }
 private syncViewport(){
  const c=this.r.domElement,cw=c.clientWidth||412,ch=c.clientHeight||732
  if(cw===this.lastW&&ch===this.lastH)return
  this.lastW=cw;this.lastH=ch
  const aspect=cw/ch
  const width=Math.floor(Math.min(840,Math.max(480,cw*devicePixelRatio)))
  this.camera.aspect=aspect
  sizeScene(this.r,width,Math.round(width/aspect))
 }
 private positionCamera(dt:number,preview:boolean){
  this.syncViewport()
  this.blendTime=preview?0:Math.min(blendDuration,this.blendTime+dt)
  const baseFov=battleLens(this.blendTime,this.camera.position,this.camera.quaternion,true)
  // Keep the hostage's call below the formation controls, then ease
  // back to the combat framing when the command panel slides away.
  // The expedition tray extends higher than the tutorial deck. The shorter
  // header already leaves this call in view and the fifth slot needs its room.
  if(!this.road&&(this.rescue||this.wolf))this.camera.translateY(1.52*(1-T.MathUtils.smoothstep(this.blendTime,0,blendDuration)))
  const refAspect=9/16
  const fov=this.camera.aspect<refAspect?2*Math.atan(Math.tan(baseFov*pi/360)*refAspect/this.camera.aspect)*180/pi:baseFov
  if(Math.abs(fov-this.camera.fov)>.005){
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
  if(this.landing)this.landing.visible=false
  this.cart?.dispose();this.cart=undefined;this.driver=undefined
  this.horse?.dispose();this.horse=undefined;this.ridingLine=false;this.disarm=undefined
  this.lettering?.clear()
  this.rigs.clear();this.actors.clear()
  this.motion.reset()
  this.effects.reset()
  this.endedAt=undefined;this.farmTalk=undefined;this.voiceCue=''
  this.rescue?.speak(-1,0)
  this.hitAge=1;this.positionCamera(0,true)
 }
 speak(id:number,t:number,farm=false,cue=''){
  this.voiceCue=cue
  this.rescue?.speak(id,t,cue)
  this.ridingLine=id===arakiId
  if(farm)this.farmTalk={speaker:id,at:t,start:this.farmTalk?.start??t,cue}
 }
 speakerHead(id:number){
  if(id===this.rescue?.id)return this.headPosition(this.rescue.owner.head)
  for(const {actor,body} of this.rigs.values()){
   if(!actor.root.visible||(this.rescue||this.farmTalk)&&(!body.ally||!body.hp))continue
   const role=this.rescue?actor.role:body.model??body.role
   if((Number(role)||castIds[role as keyof typeof castIds])!==id)continue
   return this.headPosition(actor.head)
  }
 }
 private headPosition(node:T.Object3D){
  const head=node.getWorldPosition(this.point)
  head.y+=.65
  head.project(this.camera)
  if(Math.abs(head.z)>1||Math.abs(head.x)>1||Math.abs(head.y)>1)return
  return {left:(head.x+1)*50,top:(1-head.y)*50}
 }
 projectUnit(u:Unit,y:number){
  if(this.driver===u)y+=.93
  if(u.hero===arakiId){
   const rider=this.rigs.get(u)?.actor
   if(rider){
    const p=this.headPosition(rider.head)
    if(p)return p
   }
  }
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
  this.rescue?.draw(t,sim.result===true,tail,sim.units)
  const time=sim.time+(sim.result===null?subframe:tail)
  const bodies=this.motion.sample(sim.units,time,sim.result===null?subframe:step)
  this.effects.begin(time,sim.events.map(e=>e.impact?
   {...e,impact:this.motion.impact(e.unit,e.impact)}:e),this.driver)
  for(const u of sim.units){
   let rig=this.rigs.get(u)
   if(!rig){
    const body=bodies[u.id]
    const onCart=!!sim.options.road&&sim.options.stage===13&&!u.ally&&u.slot===3
    rig={...soldier(this.actors,body,this.effects,onCart),body}
    if(!u.boss)rig.actor.root.scale.setScalar(battleScale)
    if(onCart){
     this.driver=u
     this.cart=warCart(this.actors,rig.actor)
    }
    rig.actor.root.traverse(o=>{if(o instanceof T.Mesh&&!o.material.transparent)o.castShadow=true})
    this.rigs.set(u,rig)
   }
   if(u.hero===arakiId){
    this.horse??=blackSteed(this.actors,rig.actor)
    const opening=this.ridingLine&&this.voiceCue?aperture(this.voiceCue,voiceClock(this.voiceCue,'land')):undefined
    this.horse.draw(rig.body,time,t,tail,this.ridingLine,opening)
   }else if(u.role==='166'&&!u.hp&&wolfRoad(sim.options)){
    const captive=rig.actor
    this.wolfDrop.set(rig.body.x,1.35,rig.body.z)
    this.disarm??=dropStaff(this.actors,rig.weapon)
    this.disarm(tail)
    captive.pose(rig.body.x,rig.body.z,0,t,0,0,.053,'hurt')
    captive.pinKneel(.21*Math.sin(t*4),T.MathUtils.smoothstep(tail,0,.66),1)
    if(tail>.77)captive.bound()
   }else if(this.farmTalk&&sim.result&&u.ally&&u.hp&&(u.role==='lord'||u.role==='ronin')){
    const role=u.role==='lord'?'ronin':'lord'
    const other=bodies.find(b=>b.ally&&b.hp&&b.role===role)
    const {speaker,at,start,cue}=this.farmTalk
    const opening=cue?aperture(cue,voiceClock(cue,'story')):undefined
    rig.draw(t,time,preview,true,tail,{other,elapsed:t-start,age:t-at,speaking:speaker===castIds[u.role],opening})
   }else rig.draw(t,time,preview,sim.result,tail)
   if(u===this.driver)this.cart?.draw(rig.body,time)
   if(this.rescue&&sim.result&&u.ally&&u.hp)this.rescue.cheer(rig.actor,u,tail,t)
  }
  const shots=sim.arrows.filter(a=>a.start<=time&&time<flightEnd(a))
  while(this.particles.length<shots.length)this.particles.push(projectile(this.scene))
  this.particles.forEach(({root,props,tip},i)=>{
   const a=shots[i];root.visible=!!a
   if(!a)return
   const {muzzle,missileKind:kind,body:from}=this.rigs.get(a.from)!
   let origin=this.origins.get(a)
   if(!origin){
    origin=muzzle.getWorldPosition(new T.Vector3())
    this.origins.set(a,origin)
   }
   const f=(time-a.start)/(flightEnd(a)-a.start)
   const to=this.rigs.get(a.to)!.body
   props.arrow.visible=kind==='arrow'
   props.bomb.visible=kind==='bomb'
   props.bomb.rotation.x=f*pi*2
   this.effects.projectile(root,a,origin,from,to,this.driver,f,kind,tip)
  })
  this.effects.end(t)
  if(this.landing?.visible){
   const f=Math.min(1,(performance.now()-this.landedAt)/440)
   this.landing.visible=preview&&f<1
   this.landing.material.opacity=1-f*f
   this.landing.scale.y=.65+.35*f
   this.landing.position.y=.028+1.125*this.landing.scale.y
  }
  if(this.iron||this.road&&!preview){
   if(this.road){
    for(const p of this.allyPads)p.root.visible=false
    for(const p of this.enemyPads)p.root.visible=false
   }
   for(const u of bodies){
    if(u.hero===arakiId)continue
    const pad=(u.ally?this.allyPads:this.enemyPads)[u.slot].root
    pad.visible=u.hp>0
    pad.position.set(u.x,.028,u.z)
   }
  }else if(!preview)this.pads.visible=false
  else if(this.pads.visible){
   this.allyPads.forEach((pad,i)=>{
    const active=i===this.selectedPad||i===this.dragPad
    const pulse=active?1+Math.sin(t*8)*.075:1+Math.sin(t*2.8+i)*.016
    pad.root.scale.setScalar(pulse)
   })
  }
  this.terrain?.draw(t,sim.result===true?tail:0)
  liveWeather(this.yard,'frontier',t)
  if(mobile)adjustScene(this.r,performance.now())
  drawWarm(this.r,this.scene,this.camera,'battle')
  if(this.wolf){
   const sfx=this.lettering??=soundMarks(this.r)
   if(preview||this.ridingLine)sfx.clear()
   else sfx.draw(this.camera,this.wolfMarks,time,this.actors)
  }
 }
 destroy(){
  this.lettering?.dispose()
  this.terrain?.dispose()
  this.cart?.dispose()
  this.horse?.dispose()
  this.pads.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();(o.material as T.Material).dispose()}})
  this.yard.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose()})
  this.scene.traverse(o=>{if(o instanceof T.DirectionalLight&&o.castShadow)o.shadow.dispose()})
  this.effects.dispose();releaseWarm(this.r);this.r.dispose();this.r.forceContextLoss()
 }
}

