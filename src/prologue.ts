import {fitSpeech} from './speech-fit.ts'
import {daylight} from './engine/edo-scenes/daylight'
import {drawWarm,releaseWarm} from './engine/warm-render'
import {frameGate,mobile,sizeScene,adjustScene} from './engine/frame-budget'
import * as T from 'three'
import {chase,escort,mountAt,disarmAt,arrestAt,bindDoneAt,escortTalk} from './engine/edo-scenes/postroad'
import {hitAt,splashAt} from './engine/edo-scenes/chase-shot'
import {arrivalThreatAt} from './engine/edo-scenes/opening-clock'
import {soundMarks,type SoundMark} from './engine/comic'
import {muddyClothes} from './engine/mud'
import {mudTracks} from './engine/mud-tracks'
import {bindings,escortActing} from './engine/edo-scenes/escort-acting'
import {receive,stepDown} from './engine/edo-scenes/disembark'
import {fx} from './foley.ts'
import {voiceUnlockedBy} from './mix.ts'
import {partyOrigin,bridgeLift} from './engine/edo-scenes/street'
import {openingArrival,arrivalTalk} from './engine/edo-scenes/opening-arrival'
import {roadside,streetVoices} from './engine/roadside'
import {cityAt,cityUnit} from './city-plan'
import type {View} from './view'
import {weather} from './engine/edo-scenes/weather'
import type {Actor,Builder,Cast,Shot} from './engine/edo-scenes/stage'
import {box,cyl,group,shade} from './engine/kit'
import {ease} from './engine/edo-scenes/joinery'
import {prepareVoice,speak,stopVoice,voicePending,voiceClock} from './voice'
import {aperture} from './articulation'
import {speakFace} from '../art/edo-cast/face.js'
import {dialogue} from './lines'
import {pursuit,farewell,gateTalk,type OpeningLine} from './prologue-lines'
import {busts} from './cast-art.ts'
const magistrate=busts[141],keeper=busts[144],jailer=busts[139]
import {roster} from '../art/edo-cast/roster.js'
import {Person} from './engine/people'
import {saddlePose} from './engine/saddle'
import {GroundedStride} from './engine/grounded-stride'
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
 const performers:{body:T.Group,update:(t:number,speaker?:Cast,ambient?:number,cueId?:string)=>void}[]=[]
 let suspect:Person|undefined
 const _wL=new T.Vector3(),_wR=new T.Vector3(),_wMid=new T.Vector3(),_wSh=new T.Vector3(),_wOrb=new T.Vector3()
 const _wHandR=new T.Vector3(),_rUp=new T.Vector3(0,1,0),_rDir=new T.Vector3()
 let bindRope:T.Mesh|undefined
 const actor:Actor=(parent,role,x,y,z,yaw=0)=>{
  const body=new T.Group(),ids=cast[role]
  const id=role==='elder'&&(part==='chase'||part==='escort')?'144':ids[performers.filter(p=>p.body.name===role).length%ids.length]
  body.name=role;body.position.set(x,y,z);body.rotation.y=yaw
  if(role==='prisoner'||role==='bandit'){
   // Use the same worried face and civilian clothes through the cut to
   // escort. The carpenter mesh has a permanent grin and a hammer.
   const man=new Person(body,'149-held')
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
   performers.push({body,update(t,speaker,ambient=t,cueId){
    const d=body.userData
    body.visible=!d.hide
    const detained=role==='prisoner'||d.detained
    const bindP=d.bindProgress??0
    if(knots)knots.visible=detained
    wristWraps.forEach((w,idx)=>{w.visible=!detained&&bindP>(idx+.18)/3})
    const banditMood=speaker===role?'angry':detained||d.fall||d.pin?'hurt':'battle'
    man.pose(0,0,0,speaker===role?ambient:t,d.motion==='run'?1:d.motion==='walk'?.62:0,0,0,banditMood,d.travel)
    if(role==='bandit'&&speaker===role){
     const id=cueId||'rice_caught'
     const opening=aperture(id,voiceClock(id,'opening'))
     speakFace(man.head,'angry',ambient,opening??Math.max(0,Math.sin(17*ambient))*.65)
    }
    if(d.passage)man.passage(d.passage)
    else if(detained)man.bound()
    if(d.descent!==undefined)stepDown(man,d.descent)
    act?.(t)
    if(role==='prisoner'){
     // Boarding and disembarking have their own deck and landing contacts.
     if(!d.passage)man.ground(t)
     return
    }
    const n=man.nodes
    const pin=d.pin||0
    if(pin>0){
     // Natural physical resistance while restrained on one knee (no 2Hz vibration).
     const struggle=(Math.sin(t*5.4)+.35*Math.sin(t*8.2))*(1-ease(arrestAt+1.95,arrestAt+2.45,t))
     man.pinKneel(struggle*.75,pin,d.gather||0)
     // Brace the right sandal, then tuck the left under the bent knee.
     // The reverse sequence frees one foot at a time when hauled upright.
     const brace=Math.min(1,pin/.42),kneel=Math.max(0,(pin-.42)/.58)
     man.plant(.04-.381*kneel,-.04+.294*brace,n.Hips.position.y,.04*pin,.035,
      .093*Math.sin(Math.PI*kneel),.071*Math.sin(Math.PI*brace))
    }
    if(d.fall)man.plant(.14,-.115,.713-.38*d.fall,.047*d.fall,.035)
    man.ground(t)
    n.Torso.rotation.x+=.83*d.fall
    n.Head.rotation.y-=.67*ease(disarmAt-.04,disarmAt+.30,t)*(1-pin)
    // Smoothly blend knife guard stance in and out (no 1-frame snap to idle).
    const guardBlend=ease(18.95,19.55,t)*(1-ease(disarmAt+.08,disarmAt+.55,t))
    if(guardBlend>0){
     const swing=ease(disarmAt-.05,disarmAt+.22,t)
     n.Arm_R.rotation.x+=(-.59-.77-.59*swing-n.Arm_R.rotation.x)*guardBlend
     n.Forearm_R.rotation.x+=(-.49-n.Forearm_R.rotation.x)*guardBlend
     n.Arm_L.rotation.x+=(-.46-n.Arm_L.rotation.x)*guardBlend
     n.Forearm_L.rotation.x+=(-.94-n.Forearm_L.rotation.x)*guardBlend
    }
    if(detained&&t>=bindDoneAt&&t<arrestAt+4.4){
     const yankJolt=Math.sin(ease(arrestAt+2.05,arrestAt+2.38,t)*Math.PI)
     const thrash=Math.sin(t*5.2)*(1-ease(arrestAt+3.6,arrestAt+4.4,t))
     n.Torso.rotation.z+=.09*thrash+.14*yankJolt
     n.Head.rotation.y+=.20*thrash
    }
    d.flinch?.(n,t)
    if(t<disarmAt){
     knife.position.copy(body.worldToLocal(man.grip.R.getWorldPosition(new T.Vector3())))
     knife.rotation.z=-.25;knife.rotation.x=.67
    }else{
     const f=ease(disarmAt,disarmAt+.65,t)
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
  const steps=new GroundedStride({nodes:n,phase})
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
  performers.push({body,update(t,speaker,ambient=t,cueId){
   const d=body.userData
   body.visible=!d.hide
   if(!body.visible){steps.reset();return}
   const motion=d.motion
   const base=motion==='ride'?d.saddleClip:motion
   const clip:keyof typeof durations=base==='cast'||base==='run'||base==='walk'?base:'idle'
   const time=d.clock??((clip==='idle'?ambient:t)*(d.rate||1)+(clip==='idle'?phase:0))
   pose(n,clip,(time%durations[clip])/durations[clip])
   if(d.armSwing<1){
    for(const side of ['L','R']){
     const upper=n['Arm_'+side],fore=n['Forearm_'+side]
     upper.rotation.x=T.MathUtils.lerp(.12,upper.rotation.x,d.armSwing)
     fore.rotation.x=T.MathUtils.lerp(-.227,fore.rotation.x,d.armSwing)
    }
   }
   const acting=part==='chase'
   const jaw=speaker===role&&cueId?aperture(cueId,voiceClock(cueId,'opening')):undefined
   face(speaker===role?'talk':acting&&role==='hero'?'battle':'idle',ambient,jaw)
   shadow.visible=motion!=='ride'&&!d.saddle
   if(motion==='ride'||d.saddle>0)saddlePose(n,d.saddle??1,d.mountSide,true,d.saddleYaw)
   if(acting&&role==='elder'){
    // Smoothly eased waving during rice_help (0.75..3.05s) without single-frame arm pops.
    const waveEnv=ease(.80,1.15,t)*(1-ease(2.65,3.05,t))
    if(waveEnv>0){
     const brace=ease(.70,.95,t)*(1-ease(1.05,1.35,t))
     const sw=Math.sin(t*7.5),cw=Math.cos(t*7.5)
     n.Arm_L.rotation.x+=(-1.42+.22*sw-n.Arm_L.rotation.x)*waveEnv
     n.Arm_L.rotation.z+=(.40-.18*brace-n.Arm_L.rotation.z)*waveEnv
     n.Forearm_L.rotation.x+=(-.42+.18*sw-n.Forearm_L.rotation.x)*waveEnv
     n.Arm_R.rotation.x+=(-1.12+.18*cw-.26*brace-n.Arm_R.rotation.x)*waveEnv
    }
    // Urgently pointing down the back mountain trail in sync with rice_path (4.95..7.35s).
    const point=ease(5.00,5.35,t)*(1-ease(6.95,7.35,t))
    if(point>0){
     n.Arm_R.rotation.x+=(-1.45-n.Arm_R.rotation.x)*point
     n.Arm_R.rotation.z+=(-.38-n.Arm_R.rotation.z)*point
     n.Forearm_R.rotation.x+=(-.15-n.Forearm_R.rotation.x)*point
     n.Torso.rotation.y-=.32*point
    }
   }
   if(acting&&role==='hero'&&(d.brake||0)>0){
    // Authentic braking stride lean-back and counter-balance arms on urgent halt
    const br=d.brake as number
    n.Hips.position.y-=.10*br
    n.Torso.rotation.x-=.22*br
    n.Arm_R.rotation.x-=.45*br;n.Arm_L.rotation.x+=.35*br
   }
   // Solve from the final world trajectory, including side steps around
   // the wagon, before aiming either hand at the rope, hatch or prisoner.
   const binding=acting&&role==='hero'&&suspect&&t>=arrestAt&&t<arrestAt+3
   const bt=t-arrestAt
   const crouch=binding?ease(0,.35,bt)*(1-ease(2.40,2.95,bt)):0
   n.Hips.position.y-=.34*crouch
   n.Hips.position.z+=.20*crouch
   n.Torso.rotation.x+=.52*crouch+(d.bow??0)
   if(motion==='ride'||d.saddle>0)steps.reset()
   else steps.update(t,false,crouch>0)
   escortPose?.(t)
   if(d.receiving)(receivePose??=receive(body,n))(d.receiveTime??t)
   if(role==='hero'&&part==='arrival'){
    const direct=(d.direct as number)??(ease(41.44,42.02,t)-ease(42.46,43.11,t))
    n.Arm_L.rotation.x-=1.17*direct
    n.Forearm_L.rotation.x-=.33*direct
    n.Arm_L.rotation.z+=.24*direct
    n.Head.rotation.x+=.15*direct
    n.Torso.rotation.y+=.14*direct
   }
   if(acting&&role==='hero'){
    d.drawBow?.(n,t)
    // Smooth jitte draw -> parry/disarm -> stow cleanly BEFORE arrestAt (zero overlap or snap).
    const jitteEnv=ease(19.45,19.85,t)*(1-ease(20.62,20.98,t))
    truncheon.visible=jitteEnv>.01
    if(bindRope)bindRope.visible=false
    if(jitteEnv>0){
     const parry=ease(19.88,20.18,t),strike=ease(20.18,20.42,t),hold=ease(20.42,20.72,t)
     n.Arm_R.rotation.x+=(-1.04-1.47*parry+1.98*strike+.19*hold-n.Arm_R.rotation.x)*jitteEnv
     n.Arm_R.rotation.z+=(-.51+.68*strike-.42*hold-n.Arm_R.rotation.z)*jitteEnv
     n.Forearm_R.rotation.x+=(-.51+.35*strike-n.Forearm_R.rotation.x)*jitteEnv
     truncheon.rotation.x=-1.49+.31*strike
     n.Torso.rotation.x+=(.32*strike-.16*hold)*jitteEnv
     n.Arm_L.rotation.x+=(-.57-.67*hold-n.Arm_L.rotation.x)*jitteEnv
     n.Arm_L.rotation.z+=(.21-.32*hold-n.Arm_L.rotation.z)*jitteEnv
    }else if(binding&&suspect){
     // 5-phase world-space IK binding with smooth entry & release and 2 readable rope wraps:
     // 1. Pin (+0..+0.35) -> 2. Gather (+0.35..+0.75) -> 3. 2 wraps (+0.75..+2.05)
     // -> 4. Knot yank (+2.05..+2.40) -> 5. Haul up & blend back (+2.40..+2.95).
     const armBlend=ease(0,.28,bt)*(1-ease(2.50,2.95,bt))
     body.updateMatrixWorld(true)
     if(armBlend>.01){
      suspect.grip.L.getWorldPosition(_wL)
      suspect.grip.R.getWorldPosition(_wR)
      _wMid.copy(_wL).lerp(_wR,.5)
      suspect.nodes.Arm_R.getWorldPosition(_wSh)
      _wSh.y+=.04
      const pinToWrist=ease(.30,.72,bt)
      const leftTarget=_wSh.clone().lerp(_wMid,pinToWrist)
      const wrapU=ease(.75,2.05,bt)
      const yank=ease(2.05,2.32,bt)*(1-ease(2.42,2.85,bt))
      const qL=n.Arm_L.quaternion.clone(),qfL=n.Forearm_L.quaternion.clone()
      const qR=n.Arm_R.quaternion.clone(),qfR=n.Forearm_R.quaternion.clone()
      if(bt<.75){
       Person.poseArm(n,'L',parent.worldToLocal(leftTarget.clone()),parent)
       Person.poseArm(n,'R',parent.worldToLocal(_wR.clone()),parent)
      }else if(bt<2.05){
       const ang=wrapU*2*Math.PI*2
       _wOrb.set(_wMid.x+.062*Math.cos(ang),_wMid.y+.062*Math.sin(ang),_wMid.z+.042*Math.sin(ang))
       Person.poseArm(n,'L',parent.worldToLocal(_wMid.clone()),parent)
       Person.poseArm(n,'R',parent.worldToLocal(_wOrb.clone()),parent)
      }else{
       _wOrb.copy(_wMid).add(new T.Vector3(.20*yank,.08*yank+.16*ease(2.40,2.85,bt),.06*yank))
       Person.poseArm(n,'L',parent.worldToLocal(_wMid.clone()),parent)
       Person.poseArm(n,'R',parent.worldToLocal(_wOrb.clone()),parent)
      }
      if(armBlend<1){
       const inv=1-armBlend
       n.Arm_L.quaternion.slerp(qL,inv)
       n.Forearm_L.quaternion.slerp(qfL,inv)
       n.Arm_R.quaternion.slerp(qR,inv)
       n.Forearm_R.quaternion.slerp(qfR,inv)
      }
     }
     if(bindRope&&bt>=.75&&bt<2.38){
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
 const threat=crowd?.actor('142')
 const effects=part==='chase'||threat?soundMarks(renderer):undefined
 const hits:SoundMark[]=part==='chase'?[
  {at:.30,word:'唰！',point:new T.Vector3(0,1.9,-5.42),angle:-12,dx:20,dy:2,size:10.6,span:.58},
  {at:.48,word:'哐！',point:new T.Vector3(-1.15,.82,-4.45),angle:13,dx:-13,dy:-1,size:11,span:.69},
  {at:hitAt,word:'啪！',point:root.getObjectByName('绳结')!,angle:-19,dx:-9,dy:-9,size:10.8,span:.53},
  {at:splashAt,word:'扑通！',point:root.getObjectByName('bandit')!,angle:-21,dx:8,dy:-23,size:10.7,span:.77},
  {at:disarmAt,word:'锵！',point:new T.Vector3(35.68,1.08,-47.64),angle:-32,dx:14,dy:-10,size:13.2,span:.67}
 ]:threat?[
  {at:arrivalThreatAt,word:'咚！',point:threat,angle:-10,dx:-17,dy:13,size:9.4,span:.82}
 ]:[]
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
 function draw(t:number,speaker?:Cast,ambient=t,cueId?:string){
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
  for(const actor of performers)actor.update(t,speaker,ambient,cueId)
  mud?.draw(t)
  drawWarm(renderer,scene,camera,part==='arrival'?'city':'outdoor',dist)
  effects?.draw(camera,hits,t)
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
  effects?.dispose()
  mud?.dispose()
  release();sun.shadow.dispose();scene.clear();renderer.renderLists.dispose()
 }}
}

// Pure 1.0x native timing across all three opening reels (no time-warping multipliers).
// Pre-mount cues match measured JA voice + reading rhythm with clean room before mountAt (9.40s).
const pursuitAt=[.70,3.25,4.95,7.50,arrestAt+1.45]
const exchanges:Partial<Record<Part,{start:number,hold:number,lines:OpeningLine[]}>>={
 escort:{...escortTalk,lines:farewell},
 arrival:{...arrivalTalk,lines:gateTalk}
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
   <span aria-live="polite"></span><small><i></i>点击任意处继续</small>
  </button>
  <button type="button" class="pg-target" hidden>
   <i></i><span></span>
   <svg viewBox="0 0 48 60" aria-hidden="true">
    <path fill="#ffe3af" stroke="#2b2524" stroke-width="2.6" stroke-linejoin="round"
     d="M14 35V7C14 1 22 1 22 7V24C23 20 29 20 30 25C32 22 37 24 37 28C42 27 45 30 44 37L42 44L38 52H18L5 37C1 32 5 27 10 31Z"/>
    <path fill="#963527" stroke="#2b2524" stroke-width="2.2" d="M16 50H40V58H16Z"/>
   </svg>
  </button>
 </div><button type="button" data-action="skip">跳过序章<span aria-hidden="true" class="scene-skip-icon"></span></button>`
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
 let pressed:HTMLButtonElement|null=null,blockedLine=''
 function buttonFor(event:Event){
  const node=event.target as (Element&{parentElement?:Element|null})|null
  const el=node&&(typeof node.closest==='function'?node:node.parentElement)
  return el?.closest('button')??(wait==='talk'?talk:null)
 }
 const blockedNow=()=>!!(layer.dataset.line&&voiceClock(layer.dataset.line,'opening')?.blocked)
 const key=(e:KeyboardEvent)=>{
  e.stopPropagation()
  if(e.key==='Escape'){e.preventDefault();skipped=true;return}
  if((e.key===' '||e.key==='Enter')&&wait){
   if(wait==='talk'&&(e.target===layer||talk.contains(e.target as Node))&&!e.repeat&&(blockedNow()||voiceUnlockedBy(e))){
    e.preventDefault()
    layer.focus({preventScroll:true})
    return
   }
   if(e.target===layer){
    e.preventDefault()
    if(!e.repeat)(wait==='talk'?talk:target).click()
   }
  }
 }
 // A press on the film cannot activate a target that appeared under it.
 // Keyboard activation has no pointer press and carries detail === 0.
 layer.onpointerdown=e=>{
  e.stopPropagation()
  pressed=e.isPrimary&&e.button===0?buttonFor(e):null
  blockedLine=wait==='talk'&&pressed===talk&&blockedNow()?layer.dataset.line||'':''
 }
 layer.ontouchstart=e=>{
  if(wait==='talk'&&buttonFor(e)===talk&&blockedNow())blockedLine=layer.dataset.line||''
 }
 layer.onpointerup=e=>e.stopPropagation()
 layer.onpointercancel=e=>{e.stopPropagation();pressed=null;blockedLine=''}
 layer.ontouchcancel=()=>{blockedLine=''}
 layer.onclick=e=>{
  e.stopPropagation()
  const button=buttonFor(e),down=pressed,heldLine=blockedLine
  pressed=null;blockedLine=''
  const pointer=e.detail!==0||('pointerType' in e&&!!e.pointerType)||
   (e as MouseEvent&{sourceCapabilities?:{firesTouchEvents?:boolean}}).sourceCapabilities?.firesTouchEvents
  if(skipped||!button||e.button!==0||(down||pointer)&&button!==down)return
  if(button===skip){skipped=true;return}
  if(wait==='talk'&&button===talk&&layer.dataset.line&&(heldLine===layer.dataset.line||voiceUnlockedBy(e))){
   // Let the first tap unlock and play a NotAllowedError-blocked opening line
   // instead of stopping it on the same click and advancing to the next line.
   layer.focus({preventScroll:true})
   return
  }
  if(wait&&button===(wait==='talk'?talk:target)&&!queued){
   fx('uiTap')
   queued=true;target.hidden=true;layer.focus({preventScroll:true})
  }
 }
 const vis=()=>{reset=true;pressed=null;blockedLine=''}
 window.addEventListener('keydown',key,true)
 document.addEventListener('visibilitychange',vis)
 // The mixer can run before the first film frame sets the stage. Don't
 // start the arrival track for that one frame and immediately discard it.
 layer.dataset.stage='chase'
 host.append(layer)
 // Start loading the speaking cast during the chase, ahead of their cues.
 if(import.meta.env?.MODE==='mobile'){
  for(const src of Object.values(portraits)){
   const image=new Image()
   image.src=src
  }
 }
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
   ['arrival','奉行到任',(root,actor)=>openingArrival(root,actor,town!.slide)]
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
    let primed=false
    bubble.hidden=true
    caption.hidden=true
    const duration=view.duration
    while(!skipped){
     const now=await nextFrame()
     if(skipped)break
     if(!queued&&!reset&&!due(now))continue
     const w=canvas.clientWidth,h=canvas.clientHeight
     if(document.hidden||!w||!h){reset=true;continue}
     let dt=reset?0:Math.min(.05,Math.max(0,(now-last)*.001))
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
     adjustScene(renderer,now,false,part)
     const old=t
     // Pure 1.0x choreography; advance cleanly up to each exchange hold.
     if(!wait||wait==='talk'&&exchange&&t<exchange.hold){
      t+=dt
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
     // Safety guard only when an audio decoder genuinely lags far behind (>0.45s);
     // under normal playback the procession stays locked at pure 1.0x.
     if(streetIndex>=0&&!wait&&next===0){
      const boundary=streetVoices[streetIndex+1]?.at??exchange!.start
      const id=streetVoices[streetIndex].line.id
      if(voicePending('opening',id)){
       const audio=voiceClock(id,'opening')!
       const lead=old-streetStart-audio.time
       if(lead>.45)t=old+dt*Math.max(.55,Math.exp(-2*(lead-.45)))
       if(t>=boundary)t=old
      }else streetIndex=-1
     }
     held+=dt-(t-old)
     let frame=t
     if(exchange&&next<exchange.lines.length&&frame>=exchange.start){
      frame=Math.min(frame,exchange.hold)
      wait='talk'
      layer.dataset.wait=wait
      showLine(exchange.lines[next])
     }
     const shot=view.draw(frame,wait==='talk'||part==='chase'?speaker(cue):undefined,frame+held,wait==='talk'||part==='chase'?cue?.id:undefined)
     // Absorb first-frame shader compilation before the clock begins advancing.
     if(!primed){primed=true;reset=true}
     if(part==='arrival'&&wait!=='talk')showLine(shot.taunt,true)
     layer.dataset.shot=shot.name
     layer.dataset.time=frame.toFixed(3)
     film.style.opacity=String(Math.min(ease(0,.35,t),ease(0,.35,duration-t)))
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


