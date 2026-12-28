import * as T from 'three'
import {pi,ink,gold,cedar,group,bake,cyl,shade,torus} from './kit'
import {createCharacter} from '../../art/edo-cast/character.js'
import {pose as sample,durations,stride,smooth} from '../../art/kagehisa-block/motion/motion.js'
import {surface,type Transfer} from './custody'
import {GroundedStride} from './grounded-stride.ts'

export type Role='lord'|'guard'|'inmate'|'bandit'|'clerk'|'farmer'|'elder'|'carpenter'|'genji'|'gang'|'archer'|'ronin'|'boss'|`${number}`|`${number}-cell`|`${number}-held`|`${number}-work`|'171-wood'|'147-patrol'|'147-escort'|'147-jailer'|'147-bailiff'|'147-release'|'cart-leader'|`watch-${number}`|`escape-${number}`
type Side='L'|'R'
type Mood='idle'|'talk'|'soft'|'battle'|'hurt'|'angry'
type Bones=Record<string,T.Object3D>
const _v=new T.Vector3(),_goal=new T.Vector3(),_foreToGrip=new T.Vector3()
const _pole=new T.Vector3(),_ay=new T.Vector3(),_ax=new T.Vector3(),_az=new T.Vector3(),_fn=new T.Vector3()
const _basis=new T.Matrix4(),_adj=new T.Quaternion()
const v=(x:number,y:number,z:number)=>_v.set(x,y,z)
const down=new T.Vector3(0,-1,0)
const palm={R:new T.Vector3(-.006,-.084,.005),L:new T.Vector3(.006,-.084,.005)}

function yari(grip:T.Group){
 const g=group(grip)
 cyl(g,cedar,0,.126,0,.027,1.884,.028,8)
 cyl(g,ink,0,.915,0,.036,.296,.036,8)
 for(const y of [-.8,-.128,.125,.79,1.06])cyl(g,gold,0,y,0,.038,.034,.038,8)
 cyl(g,0xe2eff0,0,1.25,0,0,.356,.076,5)
 cyl(g,0x95a5b5,0,1.046,0,.076,.057,.027,5)
 bake(g)
 g.rotation.x=.11
 return g
}

export class Person {
 readonly root:T.Group
 readonly nodes:Bones
 readonly head:T.Object3D
 readonly grip:Record<Side,T.Group>
 readonly spear?:T.Group
 readonly face:(mood:Mood,seconds:number,opening?:number)=>void
 readonly mouth:{visible:boolean}
 // The scene timelines use a fixed body/leg/arm order. These are references
 // to the real joints, not duplicate children in the Three.js scene graph.
 readonly rig:{rotation:T.Euler,position:T.Vector3,children:T.Object3D[]}
 private time=0
 private seed:number
 private ties?:T.Group[]
 private strideSolver?:GroundedStride
 private footing:'walk'|'plant'|'special'='special'
 constructor(parent:T.Group,readonly role:Role,size=1,readonly phase=0,carrySpear=false){
  const model=createCharacter(role)
  this.seed=phase+model.cfg.seed*.785
  const n=this.nodes=model.nodes as Bones
  this.head=n.Head
  this.face=model.face
  const that=this
  let open=false
  this.mouth={
   get visible(){return open},
   set visible(next){open=next;that.face(next?'hurt':'idle',that.time)}
  }
  this.root=group(parent)
  this.root.userData.castActor=true
  this.root.scale.setScalar(size)
  model.root.traverse((o:T.Object3D)=>{
   if(!(o instanceof T.Mesh)||o.name==='FaceInk')return
   const mat=Array.isArray(o.material)?o.material[0]:o.material
   if(mat&&'transparent' in mat&&mat.transparent)return
   o.castShadow=true;o.receiveShadow=true
  })
  this.root.add(model.root)
  this.rig={rotation:model.root.rotation,position:model.root.position,
   children:[n.Torso,n.Leg_R,n.Arm_R,n.Leg_L,n.Arm_L]}
  this.grip={R:group(n.Hand_R),L:group(n.Hand_L)}
  this.grip.R.position.copy(palm.R);this.grip.L.position.copy(palm.L)
  if(carrySpear||role==='guard'||role==='147'||role==='147-patrol'||role==='147-escort'||role==='147-jailer'||role==='152'||role.startsWith('watch-'))this.spear=yari(this.grip.L)
  shade(this.root,0,0,1.52,1.14,.048,.68)
 }

 // Counter-rotate a hand socket, leaving the object beneath it free for
 // independent aiming. Its origin remains inside the palm in every frame.
 steady(side:Side){
  const socket=this.grip[side],q=socket.quaternion.identity()
  for(let b=socket.parent;b&&b!==this.root;b=b.parent)q.premultiply(b.quaternion)
  q.invert()
 }

 reach(side:Side,point:T.Vector3,space:T.Object3D=this.nodes.Torso){
  Person.poseArm(this.nodes,side,point,space,this.grip[side].position)
  this.steady(side)
 }

 // Both sleeve seams have a small sideways offset. Include those offsets and
 // the palm socket in the two link lengths and in the final joint rotations.
 static poseArm(n:Bones,side:Side,point:T.Vector3,space:T.Object3D,socket=palm[side]){
  const sign=side==='L'?1:-1
  const arm=n['Arm_'+side],fore=n['Forearm_'+side],hand=n['Hand_'+side]
  const goal=_goal.copy(point)
  if(space!==n.Torso)n.Torso.worldToLocal(space.localToWorld(goal))
  const foreToGrip=_foreToGrip.copy(hand.position).add(socket)
  const dir=goal.sub(arm.position),upper=fore.position.length(),lower=foreToGrip.length()
  const d=T.MathUtils.clamp(dir.length(),.19,upper+lower-.0001)
  if(dir.lengthSq()<1e-8)dir.copy(down)
  else dir.normalize()
  const pole=_pole.set(.52*sign,-1,-.32)
  pole.addScaledVector(dir,-pole.dot(dir))
  if(pole.lengthSq()<1e-8)pole.set(0,0,-1).addScaledVector(dir,dir.z)
  pole.normalize()
  const cosA=T.MathUtils.clamp((d*d+upper*upper-lower*lower)/(2*upper*d),-1,1)
  const y=_ay.copy(dir).multiplyScalar(-cosA).addScaledVector(pole,-Math.sqrt(1-cosA*cosA))
  const x=_ax.copy(y).cross(dir).normalize()
  arm.quaternion.setFromRotationMatrix(_basis.makeBasis(x,y,_az.copy(x).cross(y)))
  _adj.setFromUnitVectors(_fn.copy(fore.position).normalize(),down)
  arm.quaternion.multiply(_adj)
  const toGrip=dir.multiplyScalar(d).addScaledVector(y,upper).applyQuaternion(_adj.copy(arm.quaternion).invert())
  fore.quaternion.setFromUnitVectors(foreToGrip.normalize(),toGrip.normalize())
  hand.rotation.set(0,0,0)
 }

 // Foot and hip targets in unscaled model coordinates. Lower the pelvis
 // when a long stance would otherwise pull the supporting foot off the floor.
 plant(leftZ:number,rightZ:number,hipsY:number,shiftZ=0,spread=0,leftLift=0,rightLift=0){
  this.footing='plant'
  const n=this.nodes,len=.684,sole=.084
  const limit=(z:number,lift:number)=>sole+lift+Math.sqrt(Math.max(0,len*len-(z-shiftZ)**2-spread**2))
  const y=Math.min(hipsY,limit(leftZ,leftLift),limit(rightZ,rightLift))
  n.Hips.position.set(0,y,shiftZ)
  for(const side of ['L','R']){
   const left=side==='L',dz=(left?leftZ:rightZ)-shiftZ
   const dy=y-sole-(left?leftLift:rightLift),dx=left?spread:-spread
   const drop=Math.hypot(dx,dy),flex=Math.acos(Math.min(1,Math.hypot(drop,dz)/len))
   const leg=n['Leg_'+side],shin=n['Shin_'+side]
   leg.rotation.set(-Math.atan2(dz,drop)-flex,0,Math.atan2(dx,dy),'ZXY')
   shin.rotation.set(2*flex,0,0)
   n['Foot_'+side].quaternion.copy(leg.quaternion).multiply(shin.quaternion).invert()
  }
 }

 // Solve once after the director has chosen the final pose and heading.
 // A scene may pose the same actor several times during a handoff.
 ground(time:number,reset=false){
  if(!this.root.visible||this.footing==='special'){
   this.strideSolver?.reset()
   return
  }
  const feet=this.strideSolver??=new GroundedStride(this)
  if(reset)feet.reset()
  feet.update(time,this.footing==='plant')
 }

 pose(x:number,z:number,yaw:number,time:number,walk=0,work=0,y=0,mood:Mood='idle',travel?:number){
  this.footing='walk'
  this.root.position.set(x,y,z)
  this.root.rotation.y=yaw
  this.rig.position.set(0,0,0)
  this.rig.rotation.set(0,0,0)
  if(this.ties)for(const tie of this.ties)tie.visible=false
  const n=this.nodes,t=this.time=time+this.phase
  const clip=walk>.8&&this.role!=='elder'?'run':walk>0?'walk':'idle'
  const cycle=travel!==undefined&&clip!=='idle'?travel/this.root.scale.x/n.Hips.parent!.scale.z/stride[clip]+this.phase:
    t*(clip==='run'?1.29:clip==='walk'?1.22:1)/durations[clip]
  sample(n,clip,cycle-Math.floor(cycle))
  this.grip.R.quaternion.identity();this.grip.L.quaternion.identity()
  this.head.rotation.x-=.15
  if(this.mouth.visible)this.mouth.visible=false
  this.face(mood,t)
  const beat=t*1.73+this.seed
  if(!walk&&mood==='idle'){
   const glance=smooth(.48,.94,Math.sin(.65*beat))
   n.Head.rotation.y+=.32*glance*Math.cos(.37*beat)
   n.Head.rotation.z+=.055*Math.sin(.47*beat)
   n.Torso.rotation.z+=.037*Math.sin(.71*beat)
   if(this.role==='elder'){
    n.Torso.rotation.x+=.15+.02*Math.cos(beat)
    n.Head.rotation.x-=.055
   }else if(this.role==='lord'){
    n.Forearm_L.rotation.x-=.37+.12*Math.cos(beat)
    n.Arm_L.rotation.z+=.09
   }
  }
  if(work>0){
   // One deliberate reach, settle, then a slower withdrawal. Leave the
   // off hand behind as a brace instead of pumping both sleeves together.
   const phase=(t*1.08%1+1)%1
   const press=(smooth(.24,.42,phase)-smooth(.52,.94,phase))*work
   const lift=(smooth(0,.21,phase)-smooth(.24,.43,phase))*work
   n.Torso.rotation.x+=.095*work+.19*press-.053*lift
   n.Torso.rotation.y+=.16*press-.21*lift
   n.Head.rotation.x+=.17*work-.11*press
   n.Arm_R.rotation.x-=.49*work+.72*lift+.39*press
   n.Forearm_R.rotation.x-=.57*work+.51*lift-.48*press
   n.Arm_L.rotation.x-=.38*work-.21*press
   n.Forearm_L.rotation.x-=.71*work
   n.Arm_L.rotation.z+=.15*press
  }
  if(this.spear?.visible){
   this.spear.rotation.set(.06+.31*walk+.034*walk*Math.sin(cycle*4*pi),0,-.06*walk)
   if(!walk&&mood!=='battle'){
    const scale=n.Hips.parent!.scale
    const watch=smooth(.26,.85,Math.sin(.51*beat))
    n.Head.rotation.y+=.39*watch*Math.sin(.84*beat)
    n.Torso.rotation.y+=.086*watch
    this.reach('L',v(.386*scale.x,.818*scale.y,.243*scale.z),this.root)
   }else{
    n.Arm_L.rotation.x=.18+.09*Math.sin(cycle*2*pi)
    n.Forearm_L.rotation.x=-1.11-.14*walk
    this.steady('L')
   }
  }
 }

 reply(seconds:number,opening?:number){
  const first=Math.sin(Math.min(pi,seconds*5))
  const accent=first+.56*Math.max(0,Math.sin(seconds*4.34-.65))**3
  const voice=Math.max(0,Math.sin(seconds*19))*Math.max(0,Math.cos(seconds*3.3))
  const n=this.nodes
  this.head.rotation.x+=accent*.185+voice*.055
  this.head.rotation.y=.156*Math.sin(seconds*3.4)
  this.head.rotation.z+=.069*Math.sin(seconds*2.35+this.seed)
  this.face('talk',seconds,opening)
  n.Torso.rotation.x+=accent*.072
  n.Torso.rotation.y+=.09*Math.sin(seconds*2.81)
  if(this.ties?.[0].visible)return
  const open=this.role==='lord'||this.role==='guard'||this.role==='147-patrol'?1:.68
  n.Arm_R.rotation.x=-.21-.59*accent*open-.12*voice
  n.Arm_R.rotation.z=-.21-.24*accent
  n.Forearm_R.rotation.x=-.731-.39*accent-.19*Math.cos(seconds*4)
  n.Hand_R.rotation.z=-.29-.28*accent
  n.Hand_R.rotation.x+=.27*Math.sin(seconds*4.18)
 }
 // Shifting weight and rubbing a wrist while waiting for the next call.
 restless(){
  const n=this.nodes,t=this.time+this.seed
  const tired=smooth(.31,.91,Math.sin(t*.76)),rub=smooth(.06,.91,Math.cos(t*1.15))
  const sigh=Math.sin(3.2*t)
  this.plant(.073,-.08,.733-.043*tired+.009*sigh,0,.035)
  n.Torso.rotation.x+=.102+.178*tired
  n.Torso.rotation.z+=.062*Math.cos(t)
  n.Head.rotation.x+=.045+.415*tired+.068*sigh
  n.Head.rotation.y+=.39*(1-tired)*Math.sin(t*1.82)
  this.reach('R',v(-.065-.011*sigh,-.029+.137*rub,.345))
  this.reach('L',v(.085-.079*rub,-.045+.253*rub+.028*Math.sin(t*11)*rub,.325))
  if(tired>.86)this.face('soft',t)
 }
 kneel(depth:number,amount=1){
  if(amount>0)this.footing='special'
  const n=this.nodes
  n.Hips.position.lerp(v(0,.279,0),amount)
  for(const side of ['L','R'] as const){
   const bend=(part:string,angle:number)=>{
    const r=n[part+'_'+side].rotation
    r.set(r.x+(angle-r.x)*amount,r.y*(1-amount),r.z*(1-amount))
   }
   bend('Leg',-1.064);bend('Shin',2.648);bend('Foot',-1.584)
  }
  n.Torso.rotation.x+=(.084+.475*depth)*amount
  n.Head.rotation.x+=(.118+.38*depth)*amount
  if(amount>.5){
   this.reach('L',v(.141,-.117,.305))
   this.reach('R',v(-.141,-.117,.305))
   if(depth>.71)this.face('soft',this.time)
  }
 }
 // Asymmetric one-knee restraint pin: left knee drops to the mud, right foot
 // braces forward, wrists pulled together in front of lower chest for tying.
 pinKneel(struggle:number,amount=1,gather=0){
  if(amount>0)this.footing='special'
  const n=this.nodes
  n.Hips.position.lerp(v(0,.415,.04),amount)
  const set=(part:string,side:Side,ax:number,ay=0,az=0)=>{
   const r=n[part+'_'+side].rotation
   r.set(r.x+(ax-r.x)*amount,r.y+(ay-r.y)*amount,r.z+(az-r.z)*amount)
  }
  // Left leg kneeling down onto mud; right leg planted forward bracing
  set('Leg','L',-.28,0,.06);set('Shin','L',1.78,0,0);set('Foot','L',-1.42,0,0)
  set('Leg','R',-1.26,0,-.12);set('Shin','R',1.48,0,0);set('Foot','R',-.22,0,0)
  n.Torso.rotation.x+=(.34+.12*struggle)*amount
  n.Torso.rotation.y+=.22*struggle*amount
  n.Head.rotation.x-=.18*amount
  n.Head.rotation.y-=.26*struggle*amount
  if(amount>.15){
   const wx=.19*(1-gather)+.065*gather
   const wy=-.04-.04*gather,wz=.31+.05*gather
   this.reach('L',v(wx,wy,wz))
   this.reach('R',v(-wx,wy,wz))
  }
 }
 bound(){
  if(this.ties?.[0].visible)return
  const n=this.nodes
  const flinch=smooth(.52,.96,Math.cos(this.time*1.65+this.seed))
  n.Torso.rotation.x+=.204+.027*Math.sin(this.time*4)+.042*flinch
  n.Head.rotation.x+=.265+.063*Math.sin(this.time*3.12)-.157*flinch
  n.Head.rotation.y=n.Head.rotation.y*.41+.236*flinch*Math.sin(this.time*1.34)
  this.reach('L',v(.077,-.038,.347));this.reach('R',v(-.077,-.038,.347))
  if(!this.ties){
   const binding=group(n.Torso)
   for(const y of [.114,.145]){
    const loop=torus(binding,0xb07b41,0,y,0,.244,.016)
    loop.rotation.x=pi/2;loop.scale.y=.74
   }
   cyl(binding,0x80532d,0,.068,.237,.017,.187).rotation.x=-.79
   cyl(binding,0xc18b50,0,.002,.303,.021,.156).rotation.z=pi/2
   torus(binding,0x965d29,0,.004,.313,.039,.017)
   bake(binding)
   this.ties=[binding,...['L','R'].map(side=>{
    const cuff=group(this.nodes['Hand_'+side],0,-.029,0)
    for(const offset of [-.024,0,.024])torus(cuff,0xad743b,0,offset,0,.086,.015).rotation.x=pi/2
    bake(cuff)
    return cuff
   })]
  }
  for(const tie of this.ties)tie.visible=true
 }
 // On the first shift Soji waits against a post. His left hand and spear
 // stay braced while his free hand moves between hip, mouth and temple.
 waiting(time:number,wake:number){
  const q=(x:number)=>Math.min(1,Math.max(0,x))
  const u=time%7.4
  const arc=(start:number,length:number)=>Math.sin(pi*q((u-start)/length))**2
  const yawn=arc(.08,3.32),scratch=arc(3.61,3.15),lazy=1-wake
  const startle=Math.sin(pi*wake)
  const n=this.nodes
  n.Torso.rotation.z+=lazy*.208
  n.Torso.rotation.x+=lazy*(.14-.32*yawn)-.18*startle
  n.Head.rotation.z+=lazy*.126
  n.Head.rotation.x+=lazy*(.29-.53*yawn-.12*scratch)-.25*startle
  const x=-.215+.14*yawn-.073*scratch
  const y=.05+.415*yawn+(.54+.022*Math.sin(24*time))*scratch
  const z=.22+.105*yawn-.099*scratch
  this.reach('R',v(x-.12*startle,y*lazy-.159*wake,z*lazy+.165*startle))
  this.reach('L',v(.339,.076+.04*startle,.32))
  if(this.spear)this.spear.rotation.z=.136*lazy
  if(yawn*lazy>.43)this.face('talk',time)
  else if(lazy>.78)this.face('soft',time)
  else if(startle>.5)this.face('battle',time)
 }
 // Keep the shoe soles on the inclined plank. The two legs are solved
 // independently, with one foot supporting the body while the other swings.
 passage(step:Transfer){
  this.footing='special'
  const n=this.nodes,dir=Math.cos(step.yaw)
  const feet=(['L','R'] as const).map((side,i)=>{
   const phase=(step.travel/.76+.5*i)%1
   const swing=Math.max(0,(phase-.5)*2)
   const offset=step.stride*(.19-.76*phase+.76*swing*swing*(3-2*swing))
   const z=offset+.23*step.sit
   const height=(dz:number)=>surface(step.z+(z+dz)*dir)-step.y
   const pitch=-Math.atan2(height(.162)-height(-.088),.25)
   const y=.084*Math.cos(pitch)+Math.max(height(-.088)-.088*Math.sin(pitch),height(.162)+.162*Math.sin(pitch),height(0))
      +.122*Math.sin(swing*pi)*step.stride+.034*Math.min(1,Math.abs(pitch)*5)
   return {side,z,y,pitch}
  })
  let hips=.749-.188*step.crouch-.168*step.sit-.015*Math.sin(step.travel*16)**2
  for(const foot of feet)hips=Math.min(hips,foot.y+Math.sqrt(.683**2-foot.z**2))
  n.Hips.position.set(0,hips,0)
  for(const foot of feet){
   const dy=hips-foot.y,bend=Math.acos(Math.min(1,Math.hypot(dy,foot.z)/.684))
   const angle=-Math.atan2(foot.z,dy)-bend
   n['Leg_'+foot.side].rotation.set(angle,0,0)
   n['Shin_'+foot.side].rotation.set(2*bend,0,0)
   n['Foot_'+foot.side].rotation.set(foot.pitch-angle-2*bend,0,0)
  }
  n.Torso.rotation.x=.019+step.crouch*.22
  this.bound()
 }
 kick(seconds:number){
  const n=this.nodes,tuck=smooth(0,.102,seconds)-smooth(.23,.43,seconds)
  const snap=smooth(.084,.169,seconds)-smooth(.196,.33,seconds)
  this.plant(0,0,.742-.046*tuck,-.032*snap,.036)
  this.footing='special'
  n.Leg_L.rotation.x-=1.01*tuck+.44*snap
  n.Shin_L.rotation.x=n.Shin_L.rotation.x*(1-snap)+.69*tuck*(1-snap)
  n.Foot_L.rotation.x=.26*tuck-.31*snap
  n.Arm_L.rotation.x+=tuck*.63;n.Arm_R.rotation.x-=.46*tuck
  n.Torso.rotation.x-=.23*snap;n.Torso.rotation.y-=.29*tuck
  n.Torso.rotation.z+=.174*tuck
 }
 bow(depth:number){
  this.head.rotation.x+=.28*depth
  this.nodes.Torso.rotation.x+=.39*depth
  if(depth>0)this.face('soft',this.time)
 }
 sit(){
  this.footing='special'
  this.rig.position.y=.5-this.nodes.Hips.position.y
  for(const side of ['L','R']){
   const s=side==='L'?1:-1
   this.nodes['Leg_'+side].rotation.set(-1.34,-s*.12,s*.19)
   this.nodes['Shin_'+side].rotation.set(1.31,0,0)
   this.nodes['Foot_'+side].rotation.set(.03,0,0)
  }
  this.nodes.Torso.rotation.x+=.072+.033*Math.sin(this.time*2.1)
  if(!this.ties?.[0].visible){
   this.reach('R',v(-.165,-.12,.315))
   if(!this.spear)this.reach('L',v(.165,-.12,.315))
  }
 }
}
