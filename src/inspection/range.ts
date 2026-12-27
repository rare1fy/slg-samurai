import * as T from 'three'
import {Person,type Role} from '../engine/people'
import {bake,box,cyl,group,shade,torus} from '../engine/kit'
import {Carpenter,beam,wood,red,gold,paper,pi,ease,clamp,sides,blue} from '../engine/edo-scenes/joinery'
import {mount} from '../engine/edo-scenes/procession'
import {fx} from '../foley'
import type {Activity,Stage} from './types'

const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const track=(time:number)=>(time-3.7)*3.42
export const shots=[
 {at:1.84,hit:2.12,x:4.2,y:1.79,lead:1.18},
 {at:3.7,hit:3.98,x:3.58,y:1.69,lead:.64},
 {at:5.86,hit:6.2,x:4.65,y:1.91,lead:-.36}
]
export const ridingDuration=9.6

export function ridingField(root:T.Group,rail=false){
 const b=new Carpenter(170)
 b.box(0x8d9753,0,-.15,0,60,.3,68)
 b.box(0xdeb16e,0,0,0,3.6,.018,48)
 for(const s of sides){
  b.box(0xd09b5a,s*.52,.011,0,.29,.008,48)
  b.box(0xc39055,s*1.71,.011,0,.19,.008,48)
  for(let j=-11;j<=11;j++){
   const x=s<0?-4.55:6.05,z=j*2
   b.box(beam,x,.52,z,.129,1.07,.129)
   for(const y of [.38,.9])b.box(wood,x,y,z,.106,.103,2.05)
   if(j%3===0)b.banner(x,z,-s*pi/2,s<0?blue:red,.79)
   if(Math.abs(j)>8||s>0)b.tree(x+s*(2.3+b.rnd()*2),z,1+b.rnd()*.5,j%4===0?1:0)
   if(j%2===0)b.tree(z,s*21,.97+b.rnd(),j%4===0?1:0)
   for(let k=0;k<7;k++){
    const u=b.rnd(),q=z+b.rnd()*1.9
    b.box(k%2?0xc58d51:0xeeca8c,s*(.17+1.65*u),.015,q,.075,.01,.137,b.rnd()-.5)
    b.box(0xdba460,s*(1.78+b.rnd()*.16),.005,q,.235,.008,.51)
    b.ball(k%3?0x788343:0xabb358,s*(2.15+b.rnd()*1.92),.028,q,.164,.068,.271)
   }
  }
 }
 if(!rail)for(let j=-2;j<=2;j++)b.at(-9.6,0,7*j,pi/2,()=>b.house(6.52,4.8,2.81,0,blue))
 b.flush(root,'驯马场')
}

function onlookers(root:T.Group){
 // The stable hands and the two different constables watch alongside the
 // villagers. Using both 'elder' and '139' would put Genzo at two posts.
 const roles:Role[]=['149','135','121','132','139','141','147','120']
 const watchers=roles.map((role,i)=>{
  const actor=new Person(root,role,1,i*.43,role==='132')
  if(role==='139'||role==='141')actor.head.name=role==='139'?'骑射·大场源藏':'骑射·赤松景久'
  const z=[-10.1,-8.9,-1.6,5.3,7.66,8.89,10.5,13.76][i]
  return {actor,x:-3.67+(i%3)*.15,z}
 })
 return (t:number,x:number,z:number)=>{
  watchers.forEach(({actor,x:ax,z:az},i)=>{
   const {nodes:n}=actor
   const glance=Math.atan2(x-ax,z-az)-pi/2
   const cheer=ease(6.38+.05*i,6.72+.05*i,t)-ease(7.82,8.42,t)
   actor.pose(ax,az,pi/2+.49*glance,t,0,0,.012,cheer>.55?'talk':'idle')
   n.Head.rotation.y=.5*glance
   n.Head.rotation.x=-.14+.11*cheer*Math.sin(12*t+i)
   if(actor.role==='141'){
    n.Head.rotation.x+=.24*Math.sin(pi*ease(8.17,9.12,t))
    return
   }
   if(actor.spear)n.Arm_R.rotation.x-=cheer*2.43
   else if(i<3)n.Arm_L.rotation.z+=cheer*(2.4+.33*Math.sin(13*t+i))
   else if(cheer>0){
    const spread=.282-.231*cheer*(.5+.5*Math.cos(16*t+i))
    for(const side of ['L','R'] as const)
     actor.reach(side,v(side==='L'?spread:-spread,-.18+.63*cheer,.23+.17*cheer))
   }
  })
 }
}

// Travel drives the gait. Each grounded hoof travels backward the same distance
// as the body moves forward, then clears the soil on a bent knee.
function steed(root:T.Group){
 const {body,trunk,legs,breathe}=mount(root,parent=>group(parent))
 shade(body,0,0,1.46,2.8,.028,.56)
 const dust=Array.from({length:16},(_,i)=>box(root,i%3?0xeec185:0xffdb99,0,0,0,.104,.086,.131,0))
 const stride=2.08,speed=3.42,turn=6.6,stop=8.27,radius=1.44
 const along=(t:number)=>{
  const u=clamp((t-turn)/(stop-turn))
  return speed*(Math.min(turn,t)+(stop-turn)*(u-u*u*.5))
 }
 const start=along(turn)
 function locate(dist:number){
  const a=Math.max(0,dist-start)/radius
  return {x:radius*(Math.cos(a)-1),z:track(turn)+Math.min(0,dist-start)+radius*Math.sin(a),yaw:-a}
 }
 let hoof=0
 return {trunk,body,move(t:number,sound:boolean){
  const dist=along(t),{x,z,yaw}=locate(dist),gait=1-ease(turn,stop,t)
  const phase=dist/stride
  const bounce=.038*Math.cos(4*pi*phase)*gait
  body.position.set(x,0,z);body.rotation.y=yaw
  trunk.position.y=bounce+.013*Math.sin(t*4)
  trunk.rotation.set(.05*gait*Math.sin(2*pi*phase)-.074*Math.sin(pi*ease(7.4,8.4,t)),0,.12*Math.sin(pi*ease(turn,stop,t)))
  for(const {s,d,hip,shin} of legs){
   const u=(phase+(s*d<0?.5:0)+d*.045+1)%1
   const swing=clamp((u-.328)/.672)
   const dz=(u<.328?(.164-u)*stride:-.341*Math.cos(pi*swing))*gait
   hip.position.y=.804+bounce+.116*(1-gait)-d*.45*trunk.rotation.x
   const drop=hip.position.y-.068-.194*Math.sin(pi*swing)**2*gait
   const upper=.456,lower=.397
   const bend=d*Math.acos(T.MathUtils.clamp((dz*dz+drop*drop-upper*upper-lower*lower)/(2*upper*lower),-1,1))
   hip.rotation.x=-Math.atan2(dz,drop)-Math.atan2(lower*Math.sin(bend),upper+lower*Math.cos(bend))
   shin.rotation.x=bend
  }
  breathe(t,gait,phase,-.16*Math.sin(pi*ease(turn,stop,t)))
  dust.forEach((o,i)=>{
   const age=(t+.181*i)%.71,then=locate(along(t-age)),side=i%2?1:-1
   o.visible=t-age<stop-.2
   o.position.set(then.x+(.21+.51*age)*side,.045+age*(.24+.19*Math.sin(i)),then.z-.51-age*.43)
   o.rotation.set(age*3,i,age*5)
   o.scale.setScalar((1-age/.71)*(1+.52*Math.sin(i*5))*(1-ease(7.52,8.34,t-age)))
  })
  if(sound&&Math.floor(phase*4)>hoof){
   hoof=Math.floor(phase*4)
   fx(hoof%2?'hammer':'plank',(.065+.049*gait)*(hoof%2?.63:1),65)
  }
  return {gait,bounce}
 }}
}

function yumi(trunk:T.Group){
 const bow=group(trunk),limbs=group(bow)
 const tips=[-.75,1.03]
 for(const tip of tips){
  for(let i=0;i<10;i++){
   const u=(i+.5)/10,dz=-.21*2*u/10
   const dye=i===0||i===8?gold:i===1||i===7||i===9?red:beam
   box(limbs,dye,0,tip*u,-.21*u*u,.043,Math.hypot(tip/10,dz)+.008,.046,.006).rotation.x=Math.atan(dz*10/tip)
  }
 }
 bake(limbs)
 const strings=tips.map(()=>box(bow,0xffe6ab,0,0,0,.012,1,.012,0))
 return {bow,pull(depth:number){
  strings.forEach((o,i)=>{
   o.position.set(0,tips[i]*.5,-.21-depth*.5)
   o.scale.y=Math.hypot(tips[i],depth)
   o.rotation.x=Math.atan(depth/tips[i])
  })
 }}
}

function target(root:T.Group,shot:typeof shots[number]){
 const {x,y,at,lead}=shot
 const z=track(at)+lead
 const stand=group(root,x,y,z,-pi/2)
 for(const s of sides){
  box(stand,wood,s*.33,-y*.46,-.11,.127,y*1.09,.132).rotation.z=s*.18
  for(const h of [-.84,-.77])box(stand,gold,s*.479,h,-.11,.139,.047,.145).rotation.z=s*.18
 }
 box(stand,beam,0,-.77,-.19,1.27,.116,.094)
 const board=group(stand)
 for(const [i,r] of [.735,.674,.577,.442,.303,.161,.082].entries()){
  cyl(board,[wood,0xcd9550,0xfbe9be,red,0xffe0a3,0xd5321e,0xffc257][i],0,0,.022*i,r,i===0?.166:.09,r,40).rotation.x=pi/2
 }
 torus(board,0xf0ba71,0,0,.092,.628,.023)
 bake(board)
 const arrow=group(root)
 cyl(arrow,0xfec460,0,0,-.526,.022,.94).rotation.x=pi/2
 cyl(arrow,0xfffaf1,0,0,-.082,0,.164,.057,5).rotation.x=pi/2
 for(const a of [0,pi/2])box(arrow,0xd83320,0,0,-.907,.029,.11,.166,.007).rotation.z=a
 bake(arrow)
 const chips=Array.from({length:13},(_,i)=>box(stand,[0xffde77,0xe23819,0xfff1c6][i%3],0,0,.15,.035,.174,.046,0))
 const ring=torus(stand,0xffde88,0,0,.19,.36,.027)
 return {...shot,arrow,board,chips,ring,end:v(x-.141,y,z),from:v()}
}

export function ridingTrial(root:T.Group,camera:T.PerspectiveCamera,impact:(hits:number)=>void):(t:number)=>void{
 ridingField(root)
 const spectators=onlookers(root)
 const horse=steed(root)
 horse.body.userData.castActor=true
 const rider=new Person(horse.trunk,'170')
 rider.head.name='骑射·关口绫'
 // Only the horse casts a ground contact shadow while mounted.
 for(const child of rider.root.children)if(child instanceof T.Mesh)child.visible=false
 const {bow,pull}=yumi(horse.trunk)
 const quiver=group(horse.trunk,-.32,1.5,-.31)
 quiver.rotation.set(-.19,.05,.35)
 cyl(quiver,beam,0,0,0,.117,.68,.088,9)
 for(const y of [-.302,.238,.316])cyl(quiver,gold,0,y,0,.123,.029,.123,9)
 bake(quiver)
 const nocks=shots.map((_,i)=>{
  const shaft=group(quiver,(i-1)*.052,.468,0)
  cyl(shaft,0xfec460,0,0,0,.012,.342)
  box(shaft,red,0,.099,0,.019,.142,.069,.005)
  return shaft
 })
 const targets=shots.map(shot=>target(root,shot))
 targets.forEach((o,i)=>o.board.name='arrow-board-'+i)
 const nock=v(),follow=v()
 function ride(t:number,live:boolean){
  const {gait,bounce}=horse.move(t,live)
  const index=targets.findIndex(o=>o.at+.49>t)
  const active=targets[index<0?2:index]
  const age=t-active.at
  const up=ease(-.91,-.33,age)-ease(.14,.49,age)
  const draw=ease(-.61,-.094,age)
  const loose=ease(0,.062,age)
  const depth=.487*draw*(1-loose)+.029*loose*Math.exp(-16*Math.max(0,age))*Math.sin(95*age)
  const finish=ease(7.45,8.48,t),nod=Math.sin(pi*ease(8.1,9.12,t))
  const look=ease(-1.08,-.54,age)-ease(.13,.48,age)
  rider.pose(0,-.144,0,t,0,0,.563-bounce*.5,finish>.72?'talk':'battle')
  const n=rider.nodes
  n.Hips.position.set(0,.765,0)
  for(const side of ['L','R']){
   const s=side==='L'?1:-1
   n['Leg_'+side].rotation.set(-.84,0,s*.56,'ZXY')
   n['Shin_'+side].rotation.set(1.09,0,0)
   n['Foot_'+side].rotation.set(-.25,0,-s*.32)
  }
  const yaw=.044+.164*up+.122*look-.343*finish
  n.Torso.rotation.set(.18*gait-.1*up+.14*nod,yaw,-.07*up)
  n.Head.rotation.set(-.093+.16*nod,.05+look*(1.07-active.lead*.23)-.318*finish,-.064*up)
  bow.position.set(.415+.369*draw*up,1.521+.363*up-bounce*.45,.198+.094*up-draw*up*active.lead*.022)
  follow.copy(active.end)
  follow.y+=4.905*(active.hit-active.at)**2
  follow.lerp(horse.trunk.localToWorld(v(2.12,1.24,1.2)),1-up)
  rider.reach('L',v(),bow)
  bow.position.copy(horse.trunk.worldToLocal(rider.grip.L.getWorldPosition(v())))
  bow.lookAt(follow)
  bow.rotateZ(.065-.73*(1-up))
  pull(depth)
  nock.set(-.036,.035,-.21-depth)
  const palm=horse.trunk.worldToLocal(bow.localToWorld(nock.clone()))
  if(index>=0&&age<-.764){
   const lift=ease(-1.135,-1.02,age)-ease(-1.02,-.776,age)
   const pickup=horse.trunk.worldToLocal(nocks[index].localToWorld(v(0,.109,0)))
   pickup.add(v(-.143*lift,.157*lift,.17*lift))
   palm.lerp(pickup,1-ease(-1.01,-.764,age))
  }
  if(age>0){
   const release=ease(0,.09,age)
   palm.lerp(v(-.26,1.91,.057),release)
   palm.lerp(v(-.239,1.507,.189),ease(.14,.47,age))
  }else palm.lerp(v(-.239,1.507,.189),1-ease(-1.34,-1.15,age))
  rider.reach('R',palm,horse.trunk)
  return bow.localToWorld(v(-.036,.037,.79-depth))
 }

 // Bind the take-off position to the exact release pose, even when frames
 // are skipped or the director samples a later point in the scene directly.
 for(const target of targets)target.from.copy(ride(target.at,false))
 let last=-1
 return t=>{
  const tip=ride(t,true)
  const {x,z}=horse.body.position
  spectators(t,x,z)
  let shake=0
  targets.forEach(({at,hit,arrow,from,end,board,ring,chips},i)=>{
   const age=t-at,after=t-hit,duration=hit-at
   nocks[i].visible=age<-1.12
   arrow.visible=age>=-1.12
   if(!arrow.visible){
    ring.visible=false
    board.rotation.x=0
    for(const chip of chips)chip.visible=false
    return
   }
   if(age<0){
    const load=ease(-1.12,-.762,age)
    const q=nocks[i].getWorldQuaternion(new T.Quaternion())
    q.multiply(new T.Quaternion().setFromAxisAngle(v(1),pi/2))
    arrow.quaternion.copy(q).slerp(bow.getWorldQuaternion(q),load)
    rider.grip.R.getWorldPosition(arrow.position)
    arrow.translateZ(.99)
    arrow.position.lerp(tip,ease(-.848,-.762,age))
   }else{
    if(last<at&&age<.21)fx('bow',.42)
    const u=clamp(age/duration)
    arrow.position.lerpVectors(from,end,u)
    arrow.position.y+=4.905*duration**2*u*(1-u)
    follow.subVectors(end,from)
    follow.y+=4.905*duration**2*(1-2*u)
    arrow.lookAt(follow.add(arrow.position))
   }
   ring.visible=after>=0&&after<.205
   ring.scale.setScalar(.28+clamp(after/.205)*1.89)
   chips.forEach((o,j)=>{
    const p=clamp(after/(.284+.012*j)),a=j*2.4
    o.visible=p>0&&p<1
    o.position.set(.87*p*Math.cos(a),.87*p*Math.sin(a)-.54*p*p,.21+.54*p)
    o.scale.setScalar(1-p)
    o.rotation.set(p*3,j,-a+p*1.55)
   })
   board.rotation.x=after<0?0:.12*Math.sin(after*31)*Math.exp(-8*after)
   if(after<0)return
   if(last<hit){
    if(after<.25)fx('arrowHit',i===2?.56:.421)
    impact(i+1)
   }
   const kick=Math.sin(57*after)*Math.exp(-16*after)
   arrow.rotateX(.13*kick)
   shake+=kick
  })
  last=t
  function shot(px:number,py:number,pz:number,tx:number,ty:number,tz:number,width:number){
   camera.position.set(px,py+.053*shake,pz)
   const aim=v(tx,ty+.021*shake,tz)
   const distance=aim.distanceTo(camera.position)
   camera.userData.focusDistance=distance
   camera.fov=T.MathUtils.radToDeg(2*Math.atan(width*.5/(Math.min(.65,camera.aspect)*distance)))
   camera.updateProjectionMatrix()
   camera.lookAt(aim)
  }
  if(t<1.874){
   const u=ease(.12,1.84,t)
   // Stay on the rider's trailing shoulder through the first release.
   // Pull to the side enough to read the arrow's line to the target.
   shot(-1.18-1.94*u,2.89+.245*u,z-3.92+1.53*u,.5,1.46+.17*u,z+.36-.29*u,3.05-.67*u)
  }else if(t<2.655){
   const u=ease(1.87,2.32,t),q=targets[0].end
   shot(.77+.68*u,2.2,q.z+1.55,q.x-.57+.44*u,q.y,q.z,2.58-.65*u)
  }else if(t<4.54){
   const u=ease(2.655,4.54,t)
   shot(-1.62+.39*u,3.43-u,z+6.64,1.64,1.3,z+.34,5.33-.38*u)
  }else if(t<5.923){
   const u=ease(4.54,5.84,t)
   shot(2.03-.14*u,2.12+.36*u,z+3.37-1.1*u,.194,1.73+.206*u,z+.021,2.51-.91*u)
  }else if(t<6.811){
   const u=ease(5.923,6.408,t),q=targets[2].end
   shot(.41+1.51*u,2.25,q.z-1.2,q.x-.84+.67*u,q.y,q.z,2.87-1.11*u)
  }else if(t<7.715){
   const u=ease(6.8,8.15,t)
   shot(-2.36+.59*u,2.18+.67*u,z+4.69-.79*u,x-.68,1.38,z-.32,4.54+.54*u)
  }else{
   const u=ease(7.715,9.55,t)
   shot(-3.72-.23*u,2.19-.14*u,6.21+1.45*u,x-.12,1.54+.221*u,z,3.25-1.27*u)
  }
 }
}

export function range({root,scene,camera,hint,progress,finish}:Stage):Activity{
 scene.background=new T.Color(0xf3dda7)
 scene.fog=new T.Fog(0xedd9b9,14,38)
 const sun=scene.children.find(o=>o instanceof T.DirectionalLight&&o.castShadow)
 if(sun instanceof T.DirectionalLight){
  sun.position.set(-8,14,6)
  Object.assign(sun.shadow.camera,{left:-15,right:15,top:15,bottom:-15,near:.1,far:39})
  sun.shadow.camera.updateProjectionMatrix()
 }
 const play=ridingTrial(root,camera,hits=>{
  progress(hits,3)
  hint(['第一箭，正中红心！','第二箭，又中了！','三箭全中！'][hits-1])
 })
 progress(0,3);hint('关口绫策马入场')
 let done=false
 return {
  pointer(){},
  frame(_dt,t){
   play(t)
   if(!done&&t>=ridingDuration-1.2){
    done=true
    finish('三箭全中靶心！')
   }
  }
 }
}
