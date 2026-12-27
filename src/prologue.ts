import {fitSpeech} from './speech-fit.ts'
import {daylight} from './engine/edo-scenes/daylight'
import {drawWarm,releaseWarm} from './engine/warm-render'
import {frameGate,mobile,sizeScene,adjustScene} from './engine/frame-budget'
import * as T from 'three'
import {chase,escort,mountAt,arrestAt} from './engine/edo-scenes/postroad'
import {splashAt} from './engine/edo-scenes/chase-shot'
import {muddyClothes} from './engine/mud'
import {mudTracks} from './engine/mud-tracks'
import {bindings,escortActing} from './engine/edo-scenes/escort-acting'
import {receive,stepDown} from './engine/edo-scenes/disembark'
import {fx} from './foley.ts'
import {partyOrigin,returningParty,bridgeLift} from './engine/edo-scenes/street'
import {roadside,streetVoices} from './engine/roadside'
import {cityAt,cityUnit} from './city-plan'
import type {View} from './view'
import {weather} from './engine/edo-scenes/weather'
import type {Actor,Builder,Cast,Shot} from './engine/edo-scenes/stage'
import {box,cyl,group,shade} from './engine/kit'
import {ease} from './engine/edo-scenes/joinery'
import {prepareVoice,speak,stopVoice,voicePending,voiceClock} from './voice'
import {dialogue} from './lines'
import {pursuit,farewell,gateTalk,type OpeningLine} from './prologue-lines'
import {busts} from './cast-art.ts'
const magistrate=busts[141],keeper=busts[144],jailer=busts[139]
import {roster} from '../art/edo-cast/roster.js'
import {Person} from './engine/people'
import {createCharacter} from '../art/edo-cast/character.js'
import {durations,pose} from '../art/kagehisa-block/motion/motion.js'
import './prologue.css'

type Part='chase'|'escort'|'arrival'
type Wait='horse'|'capture'|'talk'
const cast:Record<Cast,string[]>={
 hero:['141'],bandit:['149'],prisoner:['149'],elder:['139'],
 guard:['152'],worker:['102','109','135','151'],archer:['158'],captain:['138']
}
function company(part:Part){
 const performers:{body:T.Group,update:(t:number,speaker?:Cast,ambient?:number)=>void}[]=[]
 let suspect:Person|undefined
 const _wL=new T.Vector3(),_wR=new T.Vector3(),_wMid=new T.Vector3(),_wSh=new T.Vector3(),_wOrb=new T.Vector3()
 const _wHandR=new T.Vector3(),_rUp=new T.Vector3(0,1,0),_rDir=new T.Vector3()
 let bindRope:T.Mesh|undefined
 const actor:Actor=(parent,role,x,y,z,yaw=0)=>{
  const body=new T.Group(),ids=cast[role]
  const id=role==='elder'&&(part==='chase'||part==='escort')?'144':ids[performers.filter(p=>p.body.name===role).length%ids.length]
  body.name=role;body.position.set(x,y,z);body.rotation.y=yaw
  if(role==='prisoner'||role==='bandit'){
   const man=new Person(body,role==='prisoner'?'149-held':'149')
   suspect=man
   const act=part==='escort'?escortActing.prisoner(body,man):undefined
   const knots=act?undefined:bindings(man)
   const wristWraps=part==='chase'?[0,1,2].map(idx=>{
    const ring=new T.Mesh(new T.TorusGeometry(.095,.018,6,14),new T.MeshLambertMaterial({color:0xb88147}))
    ring.rotation.x=Math.PI/2;ring.position.set(0,-.024+idx*.024,0);ring.visible=false
    man.nodes.Hand_R.add(ring)
    return ring
   }):[]
   if(part==='chase'&&!bindRope){
    bindRope=new T.Mesh(new T.CylinderGeometry(.021,.021,1,6),new T.MeshLambertMaterial({color:0xb88147}))
    bindRope.visible=false;bindRope.frustumCulled=false
    parent.add(bindRope)
   }
   const knife=group(body)
   if(role==='bandit'){
    cyl(knife,0x693c29,0,0,0,.049,.251)
    box(knife,0xd5ac62,0,.137,0,.19,.044,.111)
    box(knife,0xeaf9ff,0,.361,0,.107,.427,.055,.021)
    box(knife,0x8693a4,-.038,.343,0,.043,.387,.061,.01)
   }
   parent.add(body)
   body.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=true})
   performers.push({body,update(t,speaker,ambient=t){
    const d=body.userData
    body.visible=!d.hide
    const detained=role==='prisoner'||d.detained
    const bindP=d.bindProgress??0
    if(knots)knots.visible=detained
    wristWraps.forEach((w,idx)=>{w.visible=!detained&&bindP>(idx+.18)/3})
    const banditMood=speaker===role?'angry':detained||d.fall||d.pin?'hurt':'battle'
    man.pose(0,0,0,speaker===role?ambient:t,d.motion==='run'?1:d.motion==='walk'?.62:0,0,0,banditMood,d.travel)
    if(d.passage)man.passage(d.passage)
    else if(detained)man.bound()
    if(d.descent!==undefined)stepDown(man,d.descent)
    act?.(t)
    if(role==='prisoner')return
    const n=man.nodes
    const pin=d.pin||0
    if(pin>0){
     // Asymmetric one-knee restraint pin while struggling as wrists are gathered & tied
     const struggle=Math.sin(t*13)*(1-ease(18.55,18.95,t))
     man.pinKneel(struggle,pin,d.gather||0)
    }
    n.Hips.position.y-=.47*d.fall
    n.Torso.rotation.x+=.83*d.fall
    n.Head.rotation.y-=.67*ease(16.81,17.12,t)*(1-pin)
    if(t<17.26){
     const block=ease(15.6,16.11,t)
     n.Arm_R.rotation.x=-.59-.77*block-.59*ease(16.81,17.06,t)
     n.Forearm_R.rotation.x=-.49
     n.Arm_L.rotation.x=-.46
     n.Forearm_L.rotation.x=-.94
    }
    if(detained&&t>=18.73&&t<21.5){
     const yankJolt=Math.sin(ease(18.68,18.92,t)*Math.PI)
     const thrash=Math.sin(t*12)*(1-ease(20.8,21.5,t))
     n.Torso.rotation.z+=.12*thrash+.16*yankJolt
     n.Head.rotation.y+=.28*thrash
    }
    d.flinch?.(n,t)
    if(t<16.83){
     knife.position.copy(body.worldToLocal(man.grip.R.getWorldPosition(new T.Vector3())))
     knife.rotation.z=-.25;knife.rotation.x=.67
    }else{
     const f=ease(16.83,17.44,t)
     knife.position.set(-.443-1.55*f,.91*(1-f)+f*(1-f)*3.17-.018,-.39+.18*f)
     knife.rotation.set(.67+f*(Math.PI*2.5-.67),f*5,0)
    }
    body.updateMatrixWorld(true)
   }})
   return body
  }
  const {root,nodes,face}=createCharacter(id)
  root.traverse((o:T.Object3D)=>{if(o instanceof T.Mesh)o.castShadow=true})
  parent.add(body);body.add(root)
  const shadow=shade(body,0,0,1.27,.87,.028,.51),phase=performers.length*.333
  const n=nodes as Record<string,T.Object3D>
  const escortPose=part==='escort'&&(role==='hero'||role==='guard')?escortActing[role](body,n):undefined
  let receivePose:ReturnType<typeof receive>|undefined
  const truncheon=group(n.Hand_R,0,-.083,0)
  if(part==='chase'&&role==='hero'){
   // An iron jitte, with a short side prong for catching the knife.
   cyl(truncheon,0x753223,0,0,0,.045,.31)
   cyl(truncheon,0xced0cb,0,.432,0,.038,.697,.049)
   for(const y of [.148,-.144])cyl(truncheon,0xd4aa61,0,y,0,.056,.073)
   box(truncheon,0x838f9e,-.075,.224,0,.182,.068,.06)
   cyl(truncheon,0xabbeca,-.133,.309,0,.028,.178)
  }
  performers.push({body,update(t,speaker,ambient=t){
   const d=body.userData
   body.visible=!d.hide
   if(!body.visible)return
   const motion=d.motion
   const clip:keyof typeof durations=motion==='cast'||motion==='run'||motion==='walk'?motion:'idle'
   const time=d.clock??((clip==='idle'?ambient:t)*(d.rate||1)+(clip==='idle'?phase:0))
   pose(n,clip,(time%durations[clip])/durations[clip])
   const acting=part==='chase'
   face(speaker===role?'talk':acting&&role==='hero'?'battle':'idle',ambient)
   shadow.visible=motion!=='ride'
   if(motion==='ride'){
    n.Hips.position.y=.76
    for(const side of ['L','R']){
     n['Leg_'+side].rotation.set(-.84,0,side==='L'?.53:-.53)
     n['Shin_'+side].rotation.x=1.09
     n['Arm_'+side].rotation.x=-.64
     n['Forearm_'+side].rotation.x=-.55
    }
   }
   if(acting&&role==='elder'&&t>=.45&&t<2.55){
    // Doorframe brace (0.45..0.85s) then frantic waving while shouting rice_help
    const brace=ease(.42,.62,t)*(1-ease(.72,.98,t))
    n.Arm_L.rotation.x=-1.52+.24*Math.sin(t*15)
    n.Arm_L.rotation.z=.42-.2*brace
    n.Forearm_L.rotation.x=-.42+.2*Math.sin(t*15)
    n.Arm_R.rotation.x=-1.18+.2*Math.cos(t*15)-.3*brace
   }else if(acting&&role==='elder'&&t>=4.2&&t<6.45){
    // Urgently pointing down the back mountain trail in sync with rice_path
    const point=ease(4.2,4.48,t)*(1-ease(6.15,6.45,t))
    n.Arm_R.rotation.x=-1.45*point
    n.Arm_R.rotation.z=-.38*point
    n.Forearm_R.rotation.x=-.15*point
    n.Torso.rotation.y-=.32*point
   }
   if(acting&&role==='hero'&&(d.brake||0)>0){
    // Authentic braking stride lean-back and counter-balance arms on urgent halt
    const br=d.brake as number
    n.Hips.position.y-=.10*br
    n.Torso.rotation.x-=.22*br
    n.Leg_R.rotation.x-=.48*br;n.Shin_R.rotation.x+=.35*br
    n.Leg_L.rotation.x+=.36*br;n.Shin_L.rotation.x+=.42*br
    n.Arm_R.rotation.x-=.45*br;n.Arm_L.rotation.x+=.35*br
   }
   escortPose?.(t)
   if(d.receiving)(receivePose??=receive(body,n))(t)
   if(role==='hero'&&part==='arrival'){
    const direct=ease(41.44,42.02,t)-ease(42.46,43.11,t)
    n.Arm_L.rotation.x-=1.17*direct
    n.Forearm_L.rotation.x-=.33*direct
    n.Arm_L.rotation.z+=.24*direct
    n.Head.rotation.x+=.15*direct
    n.Torso.rotation.y+=.14*direct
   }
   if(acting&&role==='hero'){
    d.drawBow?.(n,t)
    truncheon.visible=t>15.96&&t<17.46
    if(bindRope)bindRope.visible=false
    if(truncheon.visible){
     const parry=ease(16.47,16.75,t),strike=ease(16.75,16.97,t),hold=ease(16.97,17.3,t)
     n.Arm_R.rotation.x=-1.04-1.47*parry+1.98*strike+.19*hold
     n.Arm_R.rotation.z=-.51+.68*strike-.42*hold
     n.Forearm_R.rotation.x=-.51+.35*strike
     truncheon.rotation.x=-1.49+.31*strike
     n.Torso.rotation.x+=.32*strike-.16*hold
     n.Arm_L.rotation.x=-.57-.67*hold
     n.Arm_L.rotation.z=.21-.32*hold
    }else if(suspect&&t>=17.38&&t<19.48){
     // 5-phase world-space IK binding:
     // 1. Shoulder pin (17.38..17.66) -> 2. Gather wrists (17.66..17.93)
     // 3. 3 tight circular rope wraps around real wrist world center (17.93..18.68)
     // 4. Crisp knot yank (18.68..18.90) -> 5. Haul prisoner up (18.90..19.48)
     const crouch=ease(17.38,17.66,t)*(1-ease(18.92,19.44,t))
     n.Hips.position.y-=.34*crouch
     n.Hips.position.z+=.20*crouch
     n.Torso.rotation.x+=.52*crouch
     n.Leg_L.rotation.x-=.50*crouch;n.Shin_L.rotation.x+=.88*crouch
     n.Leg_R.rotation.x+=.32*crouch;n.Shin_R.rotation.x+=.64*crouch
     body.updateMatrixWorld(true)
     suspect.grip.L.getWorldPosition(_wL)
     suspect.grip.R.getWorldPosition(_wR)
     _wMid.copy(_wL).lerp(_wR,.5)
     suspect.nodes.Arm_R.getWorldPosition(_wSh)
     _wSh.y+=.04
     const pinToWrist=ease(17.62,17.88,t)
     const leftTarget=_wSh.clone().lerp(_wMid,pinToWrist)
     const wrapU=ease(17.93,18.68,t)
     const yank=ease(18.68,18.88,t)*(1-ease(18.96,19.35,t))
     if(t<17.93){
      // Phase 1-2: Left hand pins shoulder then locks wrist center; Right hand gathers right wrist
      Person.poseArm(n,'L',parent.worldToLocal(leftTarget.clone()),parent)
      Person.poseArm(n,'R',parent.worldToLocal(_wR.clone()),parent)
     }else if(t<18.68){
      // Phase 3: Left palm holds wrists steady (<=0.03 error); Right palm orbits tightly at r=0.065m wrapping rope
      const ang=wrapU*3*Math.PI*2
      _wOrb.set(_wMid.x+.058*Math.cos(ang),_wMid.y+.058*Math.sin(ang),_wMid.z+.04*Math.sin(ang))
      Person.poseArm(n,'L',parent.worldToLocal(_wMid.clone()),parent)
      Person.poseArm(n,'R',parent.worldToLocal(_wOrb.clone()),parent)
     }else if(t<19.48){
      // Phase 4-5: Knot yank then haul up while keeping hands near wrists/collar
      _wOrb.copy(_wMid).add(new T.Vector3(.22*yank,.08*yank+.16*ease(18.92,19.35,t),.06*yank))
      Person.poseArm(n,'L',parent.worldToLocal(_wMid.clone()),parent)
      Person.poseArm(n,'R',parent.worldToLocal(_wOrb.clone()),parent)
     }
     if(bindRope&&t>=17.93&&t<18.94){
      body.updateMatrixWorld(true)
      n.Hand_R.localToWorld(_wHandR.set(-.006,-.084,.005))
      const pA=parent.worldToLocal(_wMid.clone()),pB=parent.worldToLocal(_wHandR.clone())
      const dist=pA.distanceTo(pB)
      if(dist>.02){
       bindRope.visible=true
       bindRope.position.copy(pA).lerp(pB,.5)
       bindRope.scale.set(1,dist,1)
       bindRope.quaternion.setFromUnitVectors(_rUp,_rDir.copy(pB).sub(pA).normalize())
      }
     }
    }
   }
  }})
  return body
 }
 // Bind after isolate() has copied the materials, before the first pose.
 function prepareMud(root:T.Group){
  if(!suspect)return
  const body=suspect.root.parent!,mud=muddyClothes(suspect)
  const prints=part==='escort'?mudTracks(root,'road'):part==='arrival'?mudTracks(root,'gate'):undefined
  return {
   draw(t:number){
    if(part==='chase')mud.setDirty(t>=splashAt)
    const {passage,descent,motion}=body.userData
    // His feet leave the road at the cart. On arrival the last shuffle
    // starts as soon as he lands, slightly before the lead rope changes hands.
    if(prints&&body.visible&&(!passage||descent>=.7)){
     prints.walk(body.position.x,body.position.z,motion==='run'?.88:.56)
    }
   },
   dispose(){prints?.dispose();mud.dispose()}
  }
 }
 return {actor,performers,prepareMud}
}

// Character and scenery factories share meshes with the live game. Isolate the
// material hooks used by weather and only free resources owned by this pass.
function isolate(root:T.Group){
 const materials=new Map<T.Material,T.Material>(),geometry=new Map<T.BufferGeometry,T.BufferGeometry>()
 const textures=new Set<T.Texture>()
 const own=(m:T.Material)=>{
  let copy=materials.get(m)
  if(copy)return copy
  copy=m.name==='FaceInk'?m:m.clone()
  if(copy instanceof T.MeshBasicMaterial&&copy.map){
   if(copy!==m)copy.map=copy.map.clone()
   textures.add(copy.map)
  }
  materials.set(m,copy)
  return copy
 }
 root.traverse(o=>{
  if(!(o instanceof T.Mesh))return
  o.material=Array.isArray(o.material)?o.material.map(own):own(o.material)
  const g=o.geometry
  if(!geometry.has(g))geometry.set(g,new T.BufferGeometry().copy(g))
  o.geometry=geometry.get(g)!
 })
 return ()=>{
  root.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose()})
  for(const m of materials.values())m.dispose()
  for(const g of geometry.values())g.dispose()
  for(const t of textures)t.dispose()
  root.clear()
 }
}

const rad=Math.PI/180
type LiveTown=ReturnType<View['cityForOpening']>
function stageView(renderer:T.WebGLRenderer,part:Part,builder:Builder,city?:LiveTown){
 const scene=new T.Scene(),root=new T.Group(),{actor,performers,prepareMud}=company(part)
 const stage=builder(root,actor)
 const crowd=part==='arrival'&&city?roadside(root,renderer.domElement,part,z=>.068+bridgeLift(z)):undefined
 const release=isolate(root)
 const mud=prepareMud(root)
 // The transient cast and camera use metres. The town stays in its live
 // coordinate space, outside the material isolation and disposal pass.
 const k=city?cityUnit:1,parent=city?.root.parent,visible=city?.root.visible
 const wind=city?city.draw:weather(root,part)
 const {sun}=daylight(scene,2048)
 scene.add(root)
 if(city){
  const [x,z]=cityAt(...(part==='arrival'?partyOrigin:[0,0] as [number,number]))
  root.position.set(x,0,z);root.scale.setScalar(k)
  scene.add(city.root);city.root.visible=true
 }
 scene.background=new T.Color(stage.sky??0xc5dbcf)
 scene.fog=new T.Fog(scene.background,1,100)
 const light=new T.Vector3(...(stage.light??[-.62,1,.45])).normalize()
 const ortho=new T.OrthographicCamera(),perspective=new T.PerspectiveCamera()
 const haze=stage.fog??[5,87]
 let camera:T.Camera
 function draw(t:number,speaker?:Cast,ambient=t){
  const shot:Shot=stage.frame?.(t)||stage.shots[0]
  const {clientWidth:w,clientHeight:h}=renderer.domElement,aspect=w/h
  const width=shot.width*k,dist=(shot.distance??250)*k
  if(shot.fov){
   camera=perspective
   perspective.aspect=aspect
   const refAspect=9/16
   perspective.fov=shot.lockWidth?2*Math.atan(width/(2*dist*aspect))/rad:
    aspect<refAspect?2*Math.atan(Math.tan(shot.fov*rad/2)*refAspect/aspect)/rad:shot.fov
  }else{
   camera=ortho
   ortho.left=-width/2;ortho.right=width/2;ortho.top=width/(2*aspect);ortho.bottom=-ortho.top
  }
  const lens=camera as T.PerspectiveCamera|T.OrthographicCamera
  lens.near=.08*k;lens.far=850;lens.updateProjectionMatrix()
  lens.rotation.set(-shot.pitch*rad,shot.yaw*rad,(shot.roll||0)*rad,'YXZ')
  const at=new T.Vector3(...shot.at).multiplyScalar(k).add(root.position)
  lens.position.set(0,0,dist).applyQuaternion(lens.quaternion).add(at)
  const radius=Math.max(9*k,Math.min(136*k,Math.max((stage.shadow||0)*k,width*1.21)))
  sun.target.position.copy(at);sun.position.copy(at).addScaledVector(light,240*k)
  const c=sun.shadow.camera
  c.near=1;c.far=540*k;c.left=c.bottom=-radius;c.right=c.top=radius;c.updateProjectionMatrix()
  sun.shadow.bias=-.000028;sun.shadow.normalBias=radius*.0013
  const fog=scene.fog as T.Fog
  fog.near=dist+haze[0]*k;fog.far=dist+haze[1]*k
  wind(ambient,shot)
  const taunt=crowd?.pose(t,true,ambient)
  for(const actor of performers)actor.update(t,speaker,ambient)
  mud?.draw(t)
  drawWarm(renderer,scene,camera,part==='arrival'?'city':'outdoor',dist)
  crowd?.project(camera)
  return {name:shot.name,taunt}
 }
 function anchor(node:HTMLElement,role:string,height:number,dx=0){
  const target=role==='horse'?root.getObjectByName('驿马'):root.getObjectByName(role)
  if(!target)throw Error('Missing prologue target '+role)
  const p=target.localToWorld(new T.Vector3(0,height,0)).project(camera)
  node.style.left=((1+p.x)*50+dx)+'%'
  node.style.top=((1-p.y)*50)+'%'
 }
 return {draw,anchor,duration:stage.duration!,dispose(){
  if(city){
   city.slide(0)
   city.root.visible=!!visible
   parent?.add(city.root)
  }
  crowd?.dispose()
  mud?.dispose()
  release();sun.shadow.dispose();scene.clear();renderer.renderLists.dispose()
 }}
}

// Keep the original action clock for footsteps and effects. Dialogue holds
// replace the two fixed pauses before remounting and rolling up the warrant.
type Cut=[from:number,to:number,rate:number]
const cuts:Partial<Record<Part,Cut[]>>={
 escort:[[0,5.35,1.25],[5.35,12.55,1],[15,19.7,1.25]],
 arrival:[[6.15,8.15,1.05],[8.15,12.7,.82],[12.7,14.45,.66],[14.45,21.67,4.21/3.45],[39.74,47+19/30,1.14]]
}
function reelClock(part:Part,length:number){
 let duration=0
 const spans=(cuts[part]??[[0,length,1]]).map(([from,to,rate])=>{
  const start=duration
  duration+=(to-from)/rate
  return {start,end:duration,from,rate}
 })
 return {duration,frame(t:number){
  const span=spans.find(s=>t<s.end)!
  return span.from+(t-span.start)*span.rate
 }}
}
// Synced to real Japanese voice rhythm (0.55->2.65->4.20->6.50->mountAt 7.98) and post-bind shout (arrestAt+0.95)
const pursuitAt=[.55,2.65,4.2,6.5,arrestAt+.95]
const exchanges:Partial<Record<Part,{start:number,hold:number,lines:OpeningLine[]}>>={
 escort:{start:11.03,hold:12.55,lines:farewell},
 arrival:{start:19.53,hold:21.67,lines:gateTalk}
}
const portraits:Record<number,string>={141:magistrate,144:keeper,139:jailer}
function speaker(line?:OpeningLine):Cast|undefined{
 if(line)return line.actor===141?'hero':line.actor===149?'bandit':'elder'
}
const nextFrame=()=>new Promise<number>(resolve=>requestAnimationFrame(resolve))

export async function prologue(host:HTMLElement,getTown:()=>LiveTown):Promise<void>{
 const layer=document.createElement('div')
 layer.id='prologue'
 layer.tabIndex=-1
 layer.setAttribute('role','dialog')
 layer.setAttribute('aria-label','序章 · 米铺追缉')
 layer.innerHTML=`<div class="pg-film">
  <canvas aria-hidden="true"></canvas><strong class="pg-title"></strong>
  <span class="pg-bubble" aria-live="polite" hidden></span>
  <div class="pg-narration" hidden></div>
  <button type="button" class="pg-talk" data-action="continue" hidden>
   <img alt="" draggable="false"><b><strong></strong><em></em></b>
   <span aria-live="polite"></span><small><i></i>点击任意处继续 ▾</small>
  </button>
  <button type="button" class="pg-target" hidden>
   <i></i><span></span>
   <svg viewBox="0 0 48 60" aria-hidden="true">
    <path fill="#ffe3af" stroke="#2b2524" stroke-width="2.6" stroke-linejoin="round"
     d="M14 35V7C14 1 22 1 22 7V24C23 20 29 20 30 25C32 22 37 24 37 28C42 27 45 30 44 37L42 44L38 52H18L5 37C1 32 5 27 10 31Z"/>
    <path fill="#963527" stroke="#2b2524" stroke-width="2.2" d="M16 50H40V58H16Z"/>
   </svg>
  </button>
 </div><button type="button" data-action="skip">跳过序章　»</button>`
 const film=layer.querySelector<HTMLElement>('.pg-film')!
 const title=layer.querySelector('strong')!,bubble=layer.querySelector<HTMLElement>('.pg-bubble')!
 const target=layer.querySelector<HTMLButtonElement>('.pg-target')!
 const talk=layer.querySelector<HTMLButtonElement>('.pg-talk')!
 const caption=layer.querySelector<HTMLElement>('.pg-narration')!
 caption.hidden=true
 const skip=layer.querySelector<HTMLButtonElement>('[data-action=skip]')!
 const canvas=layer.querySelector('canvas')!
 let renderer:T.WebGLRenderer|undefined
 let skipped=false,wait:Wait|''='',queued=false,reset=true
 let pressed:HTMLButtonElement|null=null
 function buttonFor(event:Event){
  return (event.target as Element).closest('button')??(wait==='talk'?talk:null)
 }
 const key=(e:KeyboardEvent)=>{
  e.stopPropagation()
  if(e.key==='Escape'){e.preventDefault();skipped=true}
  if((e.key===' '||e.key==='Enter')&&e.target===layer&&wait){
   e.preventDefault()
   if(!e.repeat)(wait==='talk'?talk:target).click()
  }
 }
 // A press on the film cannot activate a target that appeared under it.
 // Keyboard activation has no pointer press and carries detail === 0.
 layer.onpointerdown=e=>{
  e.stopPropagation()
  pressed=e.isPrimary&&e.button===0?buttonFor(e):null
 }
 layer.onpointerup=e=>e.stopPropagation()
 layer.onpointercancel=e=>{e.stopPropagation();pressed=null}
 layer.onclick=e=>{
  e.stopPropagation()
  const button=buttonFor(e),down=pressed
  pressed=null
  if(skipped||!button||e.button!==0||e.detail&&button!==down)return
  if(button===skip)skipped=true
  if(wait&&button===(wait==='talk'?talk:target)&&!queued){
   fx('uiTap')
   queued=true;target.hidden=true;layer.focus({preventScroll:true})
  }
 }
 const vis=()=>{reset=true;pressed=null}
 window.addEventListener('keydown',key,true)
 document.addEventListener('visibilitychange',vis)
 host.append(layer)
 prepareVoice('opening',pursuit[0].id)
 layer.focus({preventScroll:true})
 try{
  await nextFrame()
  if(skipped)return
  const due=frameGate()
  renderer=new T.WebGLRenderer({canvas,antialias:!mobile,alpha:false})
  renderer.setPixelRatio(Math.min(2,devicePixelRatio))
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  let town:LiveTown|undefined
  const reels:[Part,string,Builder][]=[
   ['chase','城外米铺',chase],['escort','押送归城',escort],
   ['arrival','奉行到任',(root,actor)=>returningParty(root,actor,town!.slide)]
  ]
  for(const [part,name,build] of reels){
   if(skipped)break
   title.textContent=name
   layer.dataset.time='0'
   layer.dataset.stage=part
   layer.dataset.wait=''
   if(part==='escort')prepareVoice('opening',farewell[0].id)
   if(part==='arrival'){
    prepareVoice('opening',streetVoices[0].line.id)
    town=getTown()
   }
   const view=stageView(renderer,part,build,town)
   try{
    let t=0,last=0,gate=0,width=0,height=0,held=0
    let cue:OpeningLine|undefined,next=0,age=0,streetIndex=-1,streetStart=0
    const exchange=exchanges[part]
    const showLine=(line?:OpeningLine,letVoiceFinish=false)=>{
     if(line?.id===cue?.id)return
     cue=line;age=0
     if(!line){if(!letVoiceFinish)stopVoice('opening');delete layer.dataset.line;return}
     const {actor,zh,id}=line,person=roster.get(String(actor))!
     layer.dataset.line=id
     speak('opening',id)
     const text=dialogue(id,zh)
     if(exchange&&line===exchange.lines[next]){
      talk.hidden=false
      talk.classList.toggle('right',actor!==141)
      talk.querySelector('img')!.src=portraits[actor]
      talk.querySelector('strong')!.textContent=person.fullName
      talk.querySelector('em')!.textContent=person.job
      talk.querySelector('span')!.textContent=text
      fitSpeech(talk.querySelector('span')!,text)
      talk.querySelector('i')!.textContent=(next+1)+' / '+exchange.lines.length
      const after=exchange.lines[next+1]
      if(after)prepareVoice('opening',after.id)
     }else if(part==='chase'){
      bubble.dataset.speaker=person.job+' · '+person.fullName
      bubble.textContent=text
      if(pursuit[next])prepareVoice('opening',pursuit[next].id)
     }else if(part==='arrival'){
      streetIndex=streetVoices.findIndex(entry=>entry.line===line)
      streetStart=t
      prepareVoice('opening',streetVoices[streetIndex+1]?.line.id??gateTalk[0].id)
     }
    }
    reset=true
    bubble.hidden=true
    caption.hidden=true
    const clock=reelClock(part,view.duration),duration=clock.duration
    while(!skipped){
     const now=await nextFrame()
     if(skipped)break
     if(!queued&&!reset&&!due(now))continue
     const w=canvas.clientWidth,h=canvas.clientHeight
     if(document.hidden||!w||!h){reset=true;continue}
     let dt=reset?0:Math.min(.25,Math.max(0,(now-last)*.001))
     last=now;reset=false
     const resized=w!==width||h!==height
     if(resized){width=w;height=h;sizeScene(renderer,w,h)}
     if(queued){
      if(wait==='talk'){
       showLine(undefined)
       talk.hidden=true
       next++
      }
      queued=false;wait='';layer.dataset.wait='';dt=0
     }
     if(wait&&wait!=='talk'&&!resized)continue
     adjustScene(renderer,now)
     const old=t
     // Urgent full-speed choreography; pause smoothly right at mountAt until urgent cues finish.
     if(!wait||wait==='talk'&&exchange&&clock.frame(t)<exchange.hold){
      t+=dt
     }
     if(part==='chase'){
      if(old<17.45&&t>=17.45)fx('cloth',.32)
      if(old<17.96&&t>=17.96||old<18.25&&t>=18.25||old<18.70&&t>=18.70)fx('rope',.34)
     }
     if(part==='chase'&&!wait){
      const mark=gate===0?mountAt:gate===1?arrestAt:duration
      t=Math.min(t,mark)
      age+=dt
      if(cue&&age>=Math.max(1.15,cue.zh.length/8.5)&&!voicePending('opening',cue.id))showLine(undefined)
      if(!cue&&next<pursuit.length&&t>=pursuitAt[next])showLine(pursuit[next++])
      if(gate<2&&t===mark&&!cue){
       wait=gate++===0?'horse':'capture'
       layer.dataset.wait=target.dataset.action=wait
       target.querySelector('span')!.textContent=wait==='horse'?'点击上马':'点击擒拿'
       target.hidden=false
      }
     }
     if(t>=duration)break
     // The bubble can leave the screen before the recording ends. Keep
     // its cue until the next speaker, even after showLine clears it.
     if(streetIndex>=0&&!wait&&next===0){
      const boundary=streetVoices[streetIndex+1]?.at??exchange!.start
      const id=streetVoices[streetIndex].line.id
      if(voicePending('opening',id)){
       // A slow decoder should not leave the speaker behind the cart.
       const audio=voiceClock(id,'opening')!
       const lead=old-streetStart-audio.time
       if(lead>.16)t=old+dt*Math.exp(-4.8*(lead-.16))
       if(clock.frame(t)>=boundary)t=old
      }else streetIndex=-1
     }
     held+=dt-(t-old)
     let frame=clock.frame(t)
     if(exchange&&next<exchange.lines.length&&frame>=exchange.start){
      frame=Math.min(frame,exchange.hold)
      wait='talk'
      layer.dataset.wait=wait
      showLine(exchange.lines[next])
     }
     const shot=view.draw(frame,wait==='talk'||part==='chase'?speaker(cue):undefined,frame+held)
     if(part==='arrival'&&wait!=='talk')showLine(shot.taunt,true)
     layer.dataset.shot=shot.name
     layer.dataset.time=frame.toFixed(3)
     film.style.opacity=String(Math.min(1,3*t,3*(duration-t)))
     if(wait==='horse'||wait==='capture')view.anchor(target,wait==='horse'?'horse':'bandit',1)
     bubble.hidden=part!=='chase'||!cue
     if(!bubble.hidden){
      view.anchor(bubble,speaker(cue)!,2.13)
      const x=parseFloat(bubble.style.left),y=Math.max(19,parseFloat(bubble.style.top)),pad=50*bubble.offsetWidth/w+2.5
      bubble.style.top=y+'%'
      bubble.style.setProperty('--off',Math.round((Math.max(pad,Math.min(100-pad,x))-x)*w/100)+'px')
      bubble.style.opacity=String(Math.min(1,age*10))
     }
    }
    film.style.opacity='0'
    if(!skipped)await nextFrame()
   }finally{
    // A playing final syllable can cross the cut into the escort. A
    // blocked autoplay request must not replay on a later interaction.
    if(!voicePending('opening'))stopVoice('opening')
    delete layer.dataset.line
    view.dispose()
   }
  }
 }finally{
  stopVoice('opening')
  document.removeEventListener('visibilitychange',vis)
  window.removeEventListener('keydown',key,true)
  if(renderer)releaseWarm(renderer)
  renderer?.dispose()
  renderer?.forceContextLoss()
  layer.remove()
 }
}


