import * as T from 'three'
import {group,shade} from './kit'
import {Person,type Role} from './people'
import {BrushFX} from './brush-fx'
import {fire} from './fire'
import {Carpenter,beam,wood,gold,ink,pi,sides} from './edo-scenes/joinery'
import {mount} from './edo-scenes/procession'

import {GroundedStride} from './grounded-stride'
import {arrows,blows,locate,mix,pulse,smooth,type Blow} from './defense-blocking'
import {stories} from '../land-lines'
import type {FxName} from '../foley'

type Shot=[number,number,number,number,number,number]
type Frame=(step:string,u:number,t:number)=>Shot
type Sound=(name:FxName,gain?:number,interval?:number)=>void
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const up=v(0,1,0),face=v(),target=v(),direction=v(),contact=v(),hand=v(),rotation=new T.Quaternion()
const clock=new Map<string,[number,number]>()
let cursor=0
for(const [key,,duration=0] of stories.heir.slice(1) as [string,string,number?][]){
 clock.set(key,[cursor,duration]);cursor+=duration
}
const gongTime=clock.get('pursuit')![0]
export function siegeSeconds(step:string,u:number){
 const span=clock.get(step)
 if(!span)return -gongTime-3.4*(1-u)
 const [start,d]=span
 return start+d*u-gongTime
}

function bowKit(person:Person){
 const kit=new Carpenter(542)
 for(let i=-6;i<=6;i++){
  const u=i/6
  kit.box(Math.abs(i)>4?gold:wood,0,.118*i,-u*u*.21,.052,.153,.052,0,0,-.5*u)
 }
 const bow=kit.flush(person.grip.L,'猎弓')
 const cords=[-1,1].map(()=>{
  const cord=new T.Mesh(new T.BoxGeometry(.014,1,.014),new T.MeshBasicMaterial({color:0xffedba}))
  bow.add(cord);return cord
 })
 return (pull:number)=>{
  person.reach('L',v(.14,1.25,.51),person.root)
  person.reach('R',v(.05,1.25,.28-.43*pull),person.root)
  for(const [i,c] of cords.entries()){
   const side=i?1:-1
   c.position.set(0,side*.355,-.21-.215*pull)
   c.scale.y=Math.hypot(.71,.43*pull)
   c.rotation.x=side*Math.atan(.43*pull/.71)
  }
 }
}

function movingFlag(a:Person){
 const b=new Carpenter(997)
 b.rod(ink,.27,1.56,-.28,.035,1.93)
 b.box(beam,.04,2.53,-.28,.62,.042,.052)
 b.box(0xbb201c,.03,2.1,-.28,.49,.87,.034)
 b.box(0xffd282,.03,2.21,-.28,.21,.21,.056,0,.785)
 b.box(0xffd282,.03,1.81,-.28,.5,.044,.052)
 return b.flush(a.root,'赤鬼旗')
}

type Tool='katana'|'spear'|'hoe'|'torch'|'bow'
function equipment(a:Person,tool:Tool){
 const kit=new Carpenter(421)
 if(tool==='katana'){
  kit.rod(ink,0,-.03,0,.044,.45)
  kit.rod(gold,0,.17,0,.109,.052)
  kit.bar(0xeff5ff,[0,.17,0],[0,1.12,.04],.051,true)
 }else if(tool!=='bow'){
  kit.rod(wood,0,.29,0,.045,2.12)
  if(tool==='hoe'){
   kit.box(ink,0,1.27,.17,.22,.13,.36)
   kit.box(0xb6c8cc,0,1.17,.34,.34,.21,.09)
  }else if(tool==='torch')kit.rod(ink,0,1.23,0,.111,.35)
  else{
   kit.rod(0xab3025,0,1.22,0,.08,.22)
   kit.rod(0xe0ebf6,0,1.53,0,.074,.45,true)
  }
 }
 return kit.flush(a.grip.R,tool)
}

function setUp(a:Person,id:number,tool:Tool,flag:boolean){
 return {a,id,tool,gear:equipment(a,tool),bow:tool==='bow'?bowKit(a):undefined,flag:flag?movingFlag(a):undefined,
  stride:new GroundedStride(a),lastX:NaN,lastZ:NaN,dist:0,
  exchanges:blows.filter(b=>b.from===id||b.to===id),tip:v(),mid:v(),tipPrev:v(),
  trail:false,lastDust:-10,dust:v(),speed:0,yaw:0,drop:0}
}
type Fighter=ReturnType<typeof setUp>
type Cast=Fighter[]

// Resolve both grips on the same shaft. The contact is reconstructed from
// the two live actor transforms, so a block and its spark share a position.
function grips(stage:T.Group,f:Fighter,palm:T.Vector3,axis:T.Vector3,lock:number,point:T.Vector3,two:boolean){
 const a=f.a,grip=a.grip.R
 a.reach('R',palm,a.root)
 grip.getWorldPosition(hand)
 a.root.worldToLocal(hand)
 if(lock>0){
  // The impact is authored in street space, even when the street is
  // placed, rotated and scaled at the west gate of the live town.
  stage.localToWorld(target.copy(point))
  a.root.worldToLocal(target).sub(hand).normalize()
  axis.lerp(target,lock)
 }
 axis.normalize()
 grip.quaternion.multiply(rotation.setFromUnitVectors(up,axis))
 if(two){
  target.copy(hand).addScaledVector(axis,f.tool==='katana'?-.135:.36)
  a.reach('L',target,a.root)
 }
}

const hitPoint=(strike:Blow,cast:Cast,p:T.Vector3)=>{
 const from=cast[strike.from].a.root.position,to=cast[strike.to].a.root.position
 p.copy(from).lerp(to,strike.block?.48:.82)
 p.y=strike.block?1.31:strike.heavy?1.08:1.22
 return p
}
function style(stage:T.Group,f:Fighter,time:number,seconds:number,cast:Cast,paint:BrushFX){
 const {a,tool,id,speed,drop}=f,n=a.nodes
 const b=f.exchanges.find(b=>seconds>=b.at-.442&&seconds<b.at+.51)
 const attack=b?.from===id,guard=b?.to===id&&b.block
 const age=b?seconds-b.at:10
 const power=b?.heavy?1.27:1,sense=b?.side??1
 const defending=b&&!attack
 const impact=defending?pulse(age,.005,.086,.13,.427)*(guard?.32:power):0
 const flying=arrows.find(e=>e.to===id&&seconds>=e.at-.04&&seconds<e.at+.4)
 const hurt=impact+(flying?.71*pulse(seconds-flying.at,0,.085,.109,.39):0)
 const dash=Math.min(1,speed/3.6)
 const load=attack?pulse(age,-.433,-.155,-.144,-.007):0
 const drive=attack?pulse(age,-.15,-.008,.061,.215):0
 const follow=attack?pulse(age,.057,.21,.242,.508):0
 const cover=guard?pulse(age,-.282,-.026,.131,.385):0
 const bend=drive+.58*follow
 const victory=id>=16?(1-drop)*smooth(33.15+(id%4)*.31,34.22+(id%4)*.31,seconds):0
 const cheer=victory*(.8+.2*Math.sin((seconds-34)*4+id*1.71))
 const shout=id===1&&(seconds<-.35||seconds>22.66&&seconds<25.8||seconds>34&&seconds<34.59)
 const swing=tool==='spear'?.6:1
 const wag=Math.sin(f.dist*4.2+id*1.87)
 const breath=Math.sin(time*3.73+id*1.72)
 if(shout)a.reply(time)
 n.Torso.rotation.x=.09+.025*breath+dash*.21-.135*load+.34*power*bend-.44*hurt+.07*cover-.13*cheer
 n.Torso.rotation.y=.06*wag*dash+sense*swing*(.74*load-.72*bend-.4*follow+.46*cover-.36*hurt)
 n.Torso.rotation.z=sense*(-.14*load+.23*follow-.26*hurt)+.074*dash*wag
 n.Head.rotation.x=-.14-.15*bend-.2*dash-.32*hurt+.035*breath
 n.Head.rotation.y=-.59*n.Torso.rotation.y
 n.Head.rotation.z=-.33*n.Torso.rotation.z
 if(hurt>.25)a.face('hurt',time)
 if(f.flag){
  f.flag.rotation.x=-.11-.12*dash+.059*wag*dash-.21*hurt-1.34*drop
  f.flag.rotation.z=.052*breath+.075*dash*wag-.13*hurt*sense
  f.flag.position.y=-.1*(bend+cover)+.17*drop
  f.flag.visible=drop<.71
 }
 // Hold a blade in guard while closing. A cut winds up at the shoulder,
 // stops on contact for 60 ms and recovers on the far side of the body.
 const pole=tool==='spear'
 const readyZ=.34+.053*wag*dash
 face.set(-.133+(pole?-.1:0),.972+.045*wag*dash+.035*breath,readyZ)
 direction.set(.24,.77,.6)
 if(pole)direction.set(.21,.39,.88)
 if(tool==='hoe')direction.set(.21,.79,.63)
 const fallen=drop>.08
 if(fallen){
  a.kneel(.6,Math.min(1,drop*2))
  a.rig.rotation.x=-1.38*smooth(.16,.97,drop)
  a.rig.rotation.z=.28*(id%2?1:-1)*drop
  a.rig.position.y=.19*drop
  a.grip.R.rotation.x=.21
  f.trail=false
  return
 }
 if(id===1&&seconds>32.61&&seconds<34.28){
  // The rear knee hits first. Brace with the free hand, then turn to run.
  const knee=pulse(seconds,32.61,33.04,33.71,34.28)
  a.kneel(.74,knee)
  if(knee>.04)a.reach('L',v(.29,.84-.72*knee,.38),a.root)
 }
 if(f.bow){
  const shot=arrows.find(e=>e.from===id&&seconds>e.at-1.39&&seconds<e.at+.1)
  const draw=shot?pulse(seconds-shot.at,-1.37,-.69,-.51,-.405):0
  if(shot&&!dash)f.bow(draw)
  else{
   n.Arm_L.rotation.x=-.7+.26*wag*dash;n.Forearm_L.rotation.x=-.57
   a.steady('L');a.grip.L.rotateZ(-.74)
  }
  return
 }
 if(tool==='torch'){
  const outside=(id===16||id===24?1:id===21?.35:-1)*smooth(24,27,seconds)
  face.set(-.35,1.04+.1*wag*dash+.38*cheer,.355-.27*cheer)
  direction.set(-.14+.71*outside,.94,.16+.18*dash-.28*Math.abs(outside))
 }else if(pole){
  face.x-=.14*load-.13*bend
  face.y+=.115*load+.16*drive-.18*follow
  face.z+=.238*drive-.27*load
  direction.set(.22+.25*load,.37+.16*load-.32*bend,.92)
 }else{
  face.x-=.29*load-.31*follow
  face.y+=.54*load+.22*drive-.17*follow
  face.z+=.21*drive-.25*load
  direction.set(.16-.46*sense*load+.71*sense*follow,.78-.26*load-.89*drive-1.12*follow,.6-1.45*load+.49*drive+.11*follow)
 }
 // Keep long tools upright in the alleys, and out of the backs of
 // the watch. Lower the point only when there is room to use it.
 const file=id>=16&&id!==17&&id!==18
 const stow=file?1:id===17||id===18?1-smooth(10.78,11.36,seconds):0
 const brace=tool==='torch'?0:Math.max(stow,.33*dash,pole?.53:0)*(1-pulse(age,-.437,-.22,.3,.50))
 if(brace){
  face.lerp(target.set(-.37,1.03,.26),brace)
  direction.lerp(target.set(-.18,.97,.15+.096*wag),brace)
 }
 if(b)hitPoint(b,cast,contact)
 const parry=defending?(guard?cover:pulse(age,-.21,-.04,.035,.21)*.29):0
 if(parry){
  face.lerp(target.set(-.41,1.07,.29),parry)
  direction.lerp(target.set(.88,.28,.28),parry)
 }
 if(hurt){
  face.lerp(target.set(-.45,.84,.28),Math.min(1,hurt))
  direction.lerp(target.set(-.66,.88,.17),Math.min(1,hurt))
 }
 if(shout||cheer){
  const lift=shout?.83:cheer
  face.lerp(target.set(-.44,1.61,.16),lift)
  direction.lerp(target.set(-.23,1,.27),lift)
 }
 if(id===0&&seconds<.44){
  const hit=pulse(seconds,.025,.195,.222,.384)
  face.set(-.24,1.24,.27+.29*hit)
  direction.set(-.04,.87-.92*hit,.52+.47*hit)
 }
 const contactWeight=guard?cover:drive
 grips(stage,f,face,direction,contactWeight,contact,tool!=='torch'&&!file&&cheer<.01&&dash<.86&&id!==1&&(id!==0||seconds>.67))
 if(tool==='torch')return
 const tipLength=tool==='katana'?1.118:tool==='hoe'?1.31:1.72
 f.mid.copy(f.tipPrev)
 stage.worldToLocal(a.grip.R.localToWorld(f.tip.set(0,tipLength,0)))
 const trail=attack&&age>-.148&&age<.208
 if(trail&&f.trail&&f.mid.distanceToSquared(f.tip)<4.4){
  const p=f.tip,q=f.mid
  paint.stroke(p.x,p.y,p.z,q.x-p.x,q.y-p.y,q.z-p.z,.067,0xfff8df,0xb7e1ff,.77)
 }
 f.tipPrev.copy(f.tip)
 f.trail=trail
}

// Flying sparks originate at the metal contact or arrow impact. A hard
// break kicks up dust at the defender's heel on the next few frames.
function impact(ink:BrushFX,p:T.Vector3,age:number,strong:boolean,seed:number){
 const life=strong?.34:.27
 if(age<0||age>life)return
 const u=age/life,k=strong?1.38:1
 ink.wash(p.x,p.y,p.z,.52*k,.39*k,0xffca64,.9*(1-u)**3,seed)
 for(let i=0;i<(strong?12:7);i++){
  const theta=i*2.4+seed,dx=Math.cos(theta),dy=Math.sin(theta)
  const d=(.41+.18*(i%4))*k*(1-(1-u)**3)
  ink.stroke(p.x+dx*d,p.y+dy*d-.24*u*u,p.z-dy*d*.39,dx*.49,dy*.53,-dy*.32,.053*(1-u),0xfffada,0xffa13d,1-u)
 }
}

// The rider enters outside the indexed combat lanes.
function arakiSupport(root:T.Group){
 const {body,trunk,legs,breathe}=mount(root,p=>group(p),undefined,false,true)
 body.name='荒木的黑马'
 shade(body,0,0,1.55,2.78,.023,.6)
 const rider=new Person(trunk,'137',1.04,.36)
 rider.head.name='siege-araki'
 for(const child of rider.root.children)if(child instanceof T.Mesh)child.visible=false
 equipment(rider,'katana')
 // Approach along the paved east edge of the avenue onto the stone
 // cross-street apron, then press forward with two mounted flank slashes
 // while staying clear of allies, fallen raiders and the lower cut-in.
 const road=new T.QuadraticBezierCurve3(v(3.94,.056,13.6),v(4.02,.056,6.0),v(4.62,.056,2.05))
 const length=road.getLength(),hoof=v(),axis=v(),bladeTip=v(),bladePrev=v(),slashAt=v()
 let hadTrail=false
 const slashes=[23.09,26.16]
 function ride(s:number,p:T.Vector3){
  const t=Math.max(0,s-13.6),brake=T.MathUtils.clamp(t-3.8,0,1)
  const u=(Math.min(3.8,t)+brake*(1-.5*brake))/4.3
  const adv1=1.55*smooth(22.55,24.18,s),adv2=1.35*smooth(25.85,27.85,s)
  road.getPointAt(u,p)
  p.x-=.08*smooth(25.85,27.85,s)
  p.z-=adv1+adv2
  return u*length+adv1+adv2
 }
 return (s:number,time:number,paint:BrushFX,cut:boolean)=>{
  body.visible=rider.root.visible=s>=13.6
  if(!body.visible){hadTrail=false;return}
  const travel=ride(s,body.position)
  const step=pulse(s,22.55,22.92,23.82,24.18)+pulse(s,25.85,26.24,27.44,27.85)
  const gait=1-smooth(17.4,18.4,s)+step,phase=travel/2.11
  const brake=pulse(s,17.6,18.18,18.35,18.92)
  const strike=slashes.find(at=>s>=at-.34&&s<at+.38)
  const age=strike!==undefined?s-strike:10
  const load=strike!==undefined?pulse(age,-.34,-.13,-.11,-.01):0
  const drive=strike!==undefined?pulse(age,-.13,-.01,.05,.21):0
  const follow=strike!==undefined?pulse(age,.05,.19,.23,.38):0
  body.rotation.y=pi+.38*smooth(13.6,18.5,s)-.26*step+.18*drive+.08*smooth(27.8,28.8,s)
  const bounce=.035*Math.cos(4*pi*phase)*gait
  trunk.position.y=bounce+.01*Math.sin(time*3.4)
  trunk.rotation.x=.034*Math.sin(2*pi*phase)*gait-.104*brake+.06*drive
  // Use distance for the diagonal trot. Each planted hoof moves back by
  // the distance the saddle advances, with opposite knee bends fore and aft.
  for(const {s:side,d,hip,shin} of legs){
   const u=(phase+(side*d<0?.5:0)+d*.04+1)%1,swing=Math.max(0,(u-.32)/.68)
   const dz=(u<.32?(.16-u)*2.11:-.338*Math.cos(pi*swing))*gait
   hip.position.y=.91-.118*gait+bounce-d*.47*trunk.rotation.x
   const dy=hip.position.y-.07-.173*Math.sin(pi*swing)**2*gait
   const a=.456,b=.397,knee=d*Math.acos(T.MathUtils.clamp((dz*dz+dy*dy-a*a-b*b)/(2*a*b),-1,1))
   hip.rotation.x=-Math.atan2(dz,dy)-Math.atan2(b*Math.sin(knee),a+b*Math.cos(knee))
   shin.rotation.x=knee
  }
  breathe(time,gait,phase)
  for(const side of sides){
   const dustAge=(s-13.6+(side>0?.4:0))%.8
   if(dustAge>.67||s-dustAge<13.6||travel-ride(s-dustAge,hoof)<.04)continue
   paint.dust(hoof.x+.21*side,.078,hoof.z+.53,dustAge,.47,side)
  }
  // Keep the left hand on the rein as he signals over the rear rank,
  // then cut decisively across the east flank during both advances.
  const lift=pulse(s,18.25,18.95,21.85,22.52)+pulse(s,32.7,33.55,36.56,37.66)
  rider.pose(0,-.144,0,time,0,0,.58,'battle')
  const n=rider.nodes
  n.Hips.position.set(0,.795,0)
  for(const id of ['L','R'] as const){
   const sign=id==='L'?1:-1
   n['Leg_'+id].rotation.set(-.82,0,sign*.59,'ZXY')
   n['Shin_'+id].rotation.set(1.08,0,0)
   n['Foot_'+id].rotation.set(-.26,0,-sign*.28)
  }
  n.Torso.rotation.set(.18*gait-.11*brake-.06*lift-.12*load+.28*drive,.52*load-.66*drive-.35*follow-.16*lift,.036*Math.sin(time*3))
  rider.head.rotation.set(-.12*gait,.24+.18*Math.sin(time*1.61)-.32*n.Torso.rotation.y,0)
  rider.reach('L',hand.set(.24,1.49,.167),trunk)
  rider.reach('R',hand.set(-.43-.26*load+.48*drive+.32*follow,1.68+.55*lift+.36*load-.22*drive-.18*follow,.2-.16*lift-.18*load+.52*drive+.14*follow),trunk)
  axis.set(-.36-.34*load+.76*drive+.62*follow,.68+.31*lift+.22*load-.78*drive-.72*follow,.78-.54*lift-.92*load+.46*drive+.12*follow).normalize()
  rider.grip.R.quaternion.multiply(rotation.setFromUnitVectors(up,axis))
  trunk.updateMatrixWorld(true)
  const activeTrail=strike!==undefined&&age>-.13&&age<.19
  root.worldToLocal(rider.grip.R.localToWorld(bladeTip.set(0,1.12,0)))
  if(activeTrail&&hadTrail&&!cut&&bladePrev.distanceToSquared(bladeTip)<4.8){
   paint.stroke(bladeTip.x,bladeTip.y,bladeTip.z,bladePrev.x-bladeTip.x,bladePrev.y-bladeTip.y,bladePrev.z-bladeTip.z,.078,0xfff8df,0xffcf77,.86)
  }
  bladePrev.copy(bladeTip)
  hadTrail=activeTrail&&!cut
  if(strike!==undefined&&age>=0&&age<.28){
   slashAt.copy(body.position).add(hoof.set(-.62,1.28,-1.05))
   impact(paint,slashAt,age,false,strike+7)
  }
 }
}

export function townDefense(root:T.Group,hero:Person,make:(role:Role)=>Person,focus:T.Vector3,
 blaze:(x:number,z:number,y:number)=>T.Group,sound:Sound=()=>{}):Frame{
 const paint=new BrushFX(root,3950),cast:Cast=[]
 function add(role:Role,tool:Tool,flag=false){
  const id=cast.length
  cast.push(setUp(id?make(role):hero,id,tool,flag))
 }
 add('141','katana');add('176','katana',true);add('132','spear');add('138','katana')
 const troops:[Role,Tool,boolean?][]=[
  ['165','spear'],['159','katana'],['160','katana'],['127','katana',true],['162','spear',true],
  ['155','bow'],['127','bow'],['160','katana',true],['159','katana',true],['165','spear',true],
  ['155','spear',true],['162','katana',true],
  ['144','torch'],['130','spear'],['149','hoe'],['135','hoe'],['108','spear'],['136','torch'],
  ['104','bow'],['113','bow'],['119','torch'],['123','spear'],['112','hoe'],['107','torch']
 ]
 for(const [role,tool,flag] of troops)add(role,tool,flag)
 const reinforce=arakiSupport(root)
 const stand=group(root,-3.92,.05,2.4),bell=new Carpenter(111)
 for(const side of sides)bell.rod(wood,side*.84,1.12,0,.081,2.2)
 bell.box(beam,0,2.2,0,2.16,.18,.2)
 bell.flush(stand,'警锣')
 const disc=new T.Mesh(new T.CylinderGeometry(.61,.61,.14,24),new T.MeshStandardMaterial({color:0xe0a538,metalness:.4}))
 disc.rotation.x=pi/2;disc.position.y=1.31;stand.add(disc)
 const striker=new Carpenter(42)
 striker.rod(wood,0,.18,0,.038,.55)
 striker.ball(beam,0,.46,0,.21,.23,.21)
 const mallet=striker.flush(hero.grip.R,'锣槌')
 for(const side of sides)blaze(side*5.8,-3.2,.68)
 // Point-light distances and inverse-square falloff use world units, even
 // when the flame and the actors have been scaled down to fit the town.
 const unit=root.scale.x
 const lamps=sides.map(side=>{
  const light=new T.PointLight(0xff9130,0,5.5*unit)
  root.add(light);light.position.set(2.4*side,2.7,4)
  return light
 })
 const arrowStart=v(),arrowEnd=v()
 const flashes=blows.map(()=>v())
 let last=NaN,clockTime=NaN
 return (step,u,time)=>{
  const s=siegeSeconds(step,u),dt=time-clockTime
  const cut=!Number.isFinite(last)||s<last||s-last>.24||dt>.24
  const crossed=(at:number)=>!cut&&last<at&&at<=s
  paint.begin()
  reinforce(s,time,paint,cut)
  mallet.visible=s<.54;cast[0].gear.visible=!mallet.visible
  disc.rotation.x=pi/2+(s>.19?.25*Math.sin((s-.19)*32)*Math.exp(-4*(s-.19)):0)
  if(crossed(.19))sound('iron',.71)
  if(crossed(.58)||crossed(10.84)||crossed(14.1)||crossed(22.58))sound('skillRush',.28)
  if(crossed(23.03)||crossed(26.10))sound('katana',.42)
  // First place all roots, then solve the duels. No fighter reads a stale
  // position from the preceding frame or borrows another runner's speed.
  for(const f of cast){
   const {id,a}=f,p=locate(id,s)
   if(s<-2.35&&(id===1||id>=4&&id<=8)){
    // During the first moments of 'order', raiders surge IN through the
    // real West Gate archway rather than appearing frozen inside the street.
    const rush=smooth(-3.6,-2.35,s)
    const gateStart=id===1?-9.6:-8.8-(id%3)*.65
    p.z=mix(gateStart,p.z,rush)
    p.x*=mix(.48,1,rush)
   }
   const appearing=!a.root.visible
   a.root.visible=p.visible
   if(!p.visible)continue
   const reset=cut||appearing||!Number.isFinite(f.lastX)
   const distance=reset?0:Math.hypot(f.lastX-p.x,f.lastZ-p.z)
   f.lastX=p.x;f.lastZ=p.z;f.drop=p.drop
   f.speed=dt>0?distance/dt:0
   if(reset){f.stride.reset();f.trail=false;f.lastDust=-10}
   if(distance>0)f.dist+=distance
   const motion=f.speed>2.18?1:f.speed>.12?.48:0
   let yaw=p.yaw
   const entering=id>=16&&s<9
   if(!entering&&p.drop===0){
    const exchange=f.exchanges.find(b=>s>b.at-.46&&s<b.at+.45)
    if(exchange){
     const q=locate(id===exchange.from?exchange.to:exchange.from,s)
     const dir=Math.atan2(q.x-p.x,q.z-p.z)
     const angle=Math.atan2(Math.sin(dir-yaw),Math.cos(dir-yaw))
     yaw+=angle*pulse(s-exchange.at,-.46,-.21,.18,.45)
    }
   }
   f.yaw=yaw
   a.pose(p.x,p.z,yaw,time,motion,0,.054,p.drop?'hurt':'battle',f.dist)
   const onKnee=id===1&&s>32.61&&s<34.28
   if(!p.drop&&!onKnee){
    a.nodes.Hips.position.y-=.037*(1-Math.min(1,f.speed/3.7))
    const plant=f.speed<.12&&f.exchanges.some(b=>s>=b.at-.024&&s<=b.at+.047)
    f.stride.update(time,false,plant)
   }else f.stride.reset()
   if(!reset&&time-f.lastDust>.19&&((f.speed>2.35&&f.dist%1.06<distance)||(p.drop>.63&&p.drop<.99&&f.lastDust<time-.42))){
    f.dust.copy(a.root.position);f.lastDust=time
   }
   if(time-f.lastDust<.58)paint.dust(f.dust.x,.08,f.dust.z,time-f.lastDust,p.drop?.74:.33,id)
  }
  for(const f of cast){
   const a=f.a
   if(!a.root.visible)continue
   style(root,f,time,s,cast,paint)
   if(f.tool==='torch'){
    const {x,y,z}=root.worldToLocal(a.grip.R.localToWorld(target.set(0,1.39,0)))
    fire(paint,x,y,z,time,.7,f.id*.23,false)
    const lamp=f.id===16?lamps[0]:f.id===21?lamps[1]:undefined
    if(lamp){
     lamp.position.set(x,y+.34,z)
     lamp.intensity=(18+1.7*Math.sin(9*time+f.id))*unit*unit
    }
   }
  }
  let jolt=0
  for(const [i,b] of blows.entries()){
   const age=s-b.at,life=b.heavy?.34:.27
   if(age<-.18||age>life+.04)continue
   if(crossed(b.at-.12))sound(cast[b.from].tool==='spear'?'spear':'slash',b.heavy?.31:.19)
   if(crossed(b.at)){
    hitPoint(b,cast,flashes[i])
    sound(b.block?'block':b.heavy?'crit':b.to<4?'armorHit':'impact',b.heavy?.49:.31)
   }
   if(age>=0&&age<life){
    if(cut||!flashes[i].lengthSq())hitPoint(b,cast,flashes[i])
    impact(paint,flashes[i],age,b.heavy,b.at)
    if(b.heavy)jolt+=Math.sin(age*52)*.121*(1-age/life)**2
   }
  }
  for(const shot of arrows){
   const age=s-shot.at
   if(age<-.46||age>.26)continue
   const source=cast[shot.from],victim=cast[shot.to].a
   if(crossed(shot.at-.45))sound('bow',.32)
   if(crossed(shot.at))sound('arrowHit',.39)
   if(crossed(shot.at+.24)&&victim.root.position.x**2>8)sound('fall',.38)
   root.worldToLocal(source.a.grip.L.getWorldPosition(arrowStart))
   arrowEnd.copy(victim.root.position);arrowEnd.y=1.19
   if(age<0){
    const u=1+age/.46
    direction.subVectors(arrowEnd,arrowStart)
    target.copy(arrowStart).addScaledVector(direction,u);target.y+=6.4*u*(1-u)
    direction.y+=6.4*(1-2*u);direction.normalize()
    const {x,y,z}=target
    paint.stroke(x,y,z,-direction.x*2,-direction.y*2,-direction.z*2,.038,0xffffdd,0xe7b679,.89)
   }else impact(paint,arrowEnd,age,false,shot.from)
  }
  paint.end()
  last=s;clockTime=time
  if(s<=0)focus.set(-3.92,1.36,2.48)
  else focus.set(.83,.05,11.26)
  if(step==='order')return [.03,1,-3.93,15.2-2.06*u,30,9-12*u]
  if(step==='intercept')return [-3.31,1.15,2.31,10.8,24,-13]
  // A close strike on the gong opens out into a single continuous wide
  // shot. The camera follows the break in the line, never individual hits.
  const gong=smooth(.16,1.28,s),open=smooth(1.68,5.14,s),push=smooth(10.72,13.86,s)
  const breakLine=smooth(16.59,22.51,s),pursuit=smooth(23.65,31.68,s)
  const arrival=pulse(s,13.47,15.88,18.55,22.43)
  const finish=smooth(34.9,37.65,s)
  return [
   -3.31*(1-gong)+.38*open-.21*push+jolt+.46*arrival,
   1.15-.17*gong+jolt*.34,
   2.31-2.47*gong+2.12*open-1.64*push-1.26*breakLine-2.39*pursuit-.82*finish+1.81*arrival,
   10.8+12.94*gong+11.66*open-2*push+.28*breakLine+.68*pursuit+1.14*finish,
   24+16.8*gong+12.2*open-2.4*push+1.75*breakLine+2*finish,
   -13+3*gong+13*open+4.2*push-5.3*breakLine+3.2*pursuit
  ]
 }
}
