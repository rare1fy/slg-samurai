import * as T from 'three'
import {along,cells,distance,posts,type Point} from '../design'
import {free,targetPost,type State} from '../game'
import {floor} from '../path'
import {cashDesk,doorCoins} from '../station'
import {Person} from './people'
import {bake,box,group} from './kit'
import type {tether} from './tether'

type Rope=ReturnType<typeof tether>

export type IdleSignals={
 autoOpenCells:Set<number>
 autoFetch:boolean
 elderStampJob:number
 pulses:{kind:'exchange'|'verdict'|'release'|'recruit',x:number,z:number,age:number}[]
 courtBadges:{key:string,x:number,y:number,z:number,ratio:number}[]
 laborRatio:number
 occupiedCells:Set<number>
}

export type IdleCast={
 guards:Person[]
 clerks:Person[]
 inmates:Person[]
 elder:Person
 lord:Person
 ropeJailer:Rope
 ropeCourt:Rope
 ropeRelease:Rope
}

const pi=Math.PI
const unit=(v:number)=>Math.max(0,Math.min(1,v))
const heading=(a:Point,b:Point)=>Math.atan2(b[0]-a[0],b[1]-a[1])

function pathLen(path:Point[]){
 let len=0
 for(let i=1;i<path.length;i++)len+=distance(path[i-1],path[i])
 return len
}

function giveWay(pt:Point,player:Point,minGap=1.15):Point{
 const dx=pt[0]-player[0],dz=pt[1]-player[1],d=Math.hypot(dx,dz)
 if(d>=minGap||d<1e-4)return pt
 const push=(minGap-d)*.85
 const nx=pt[0]+(dx/d)*push,nz=pt[1]+(dz/d)*push
 // The staff can use gates, cells and the extension beyond the player's
 // walk mesh. Projecting those points would snap them through the bars.
 if(distance(floor(...pt),pt)>.01)return pt
 const shifted=floor(nx,nz)
 return distance(shifted,pt)<=push+.01?shifted:pt
}

function walkPath(a:Person,path:Point[],f:number,t:number,player:Point,y=.06){
 const u=unit(f)
 const raw=along(path,u)
 const pos=giveWay(raw,player,1.05)
 const prev=along(path,Math.max(0,u-.03)),next=along(path,Math.min(1,u+.03))
 const yaw=distance(prev,next)>1e-4?heading(prev,next):0
 a.root.visible=true
 a.pose(pos[0],pos[1],yaw,t,u<1?1:0,0,y,'idle',pathLen(path)*u)
}

function standAt(a:Person,x:number,z:number,yaw:number,t:number,y=.08){
 a.root.visible=true
 a.pose(x,z,yaw,t,0,0,y)
}

const reachGoal=new T.Vector3()
function sitAtDesk(a:Person,courtX:number,isJudge:boolean,t:number,talking:boolean,root:T.Group){
 const cz=-17.02,seat=1.035,top=.86,ground=.103
 const side=isJudge?-1:1
 const x=courtX+side*seat,yaw=-side*pi/2
 a.root.visible=true
 a.pose(x,cz,yaw,t,0,0,ground,talking?'talk':'idle')
 const height=.532/(a.root.scale.x*a.nodes.Hips.parent!.scale.y)
 a.plant(.304,.259,height,0,.039)
 const breath=Math.sin(t*2.8+a.phase)
 const gesture=talking?Math.max(0,Math.sin(t*5.2+a.phase)):0
 a.nodes.Torso.rotation.set(.12+.02*breath+(isJudge?.1*gesture:.06*Math.sin(t*3.5)),side*(-.07*gesture),.02*breath)
 a.head.rotation.set((isJudge?-.02:.14)-.04*breath+.06*gesture,side*(.12+.07*breath),0)
 if(!isJudge)a.bound()
 else{
  // Judge keeps left palm on ledger and gestures/writes with right hand
  a.reach('L',reachGoal.set(courtX+side*.46,top+.085,cz-side*.24),root)
  a.reach('R',reachGoal.set(courtX+side*(.44-.08*gesture),top+.11+.24*gesture,cz+side*(.22-.09*gesture)),root)
 }
}


// Cash belongs to the save. Draw the same stacks while the player is
// away, then scatter and collect only when the controller posts a receipt.
function copperCash(root:T.Group){
 const shape=new T.Shape()
 shape.absarc(0,0,.215,0,2*pi,false)
 const hole=new T.Path()
 hole.moveTo(-.057,-.057);hole.lineTo(-.057,.057);hole.lineTo(.057,.057);hole.lineTo(.057,-.057);hole.closePath()
 shape.holes.push(hole)
 const die=new T.ExtrudeGeometry(shape,{depth:.049,curveSegments:8,bevelSize:.012,bevelThickness:.009,bevelSegments:1})
 die.center()
 const coins=new T.InstancedMesh(die,new T.MeshStandardMaterial({
  color:0xffc351,roughness:.36,metalness:.24,emissive:0x5b2703
 }),192)
 const star=new T.Shape()
 for(let k=0;k<8;k++){
  const angle=k*pi/4,r=k%2?.25:1
  if(k)star.lineTo(r*Math.cos(angle),r*Math.sin(angle));else star.moveTo(1,0)
 }
 const shines=new T.InstancedMesh(new T.ShapeGeometry(star),new T.MeshBasicMaterial({color:0xfff5b5,side:T.DoubleSide}),doorCoins.length+1)
 coins.name='放行与牢门 · 方孔铜钱';shines.name='铜钱反光'
 for(const batch of [coins,shines]){
  batch.count=0;batch.frustumCulled=false;batch.userData.noCut=true
  batch.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(batch)
 }
 const pose=new T.Object3D()
 const spots=[cashDesk,...doorCoins]
 const receipt:number[]=[],held:number[]=[],burst:number[]=[]
 function place(batch:T.InstancedMesh,x:number,y:number,z:number,pitch:number,spin:number,size:number){
  pose.position.set(x,y,z);pose.scale.setScalar(size)
  pose.rotation.set(pitch,0,spin);pose.updateMatrix()
  batch.setMatrixAt(batch.count++,pose.matrix)
 }
 return (s:State,t:number,reset:boolean)=>{
  const l=s.land
  coins.count=shines.count=0
  spots.forEach(([x,z],index)=>{
   const amount=index===0?l?.deskCoin??0:l?.cellCoins?.[index-1]??0
   const at=(index===0?l?.deskPaidAt:l?.cellPaidAt?.[index-1])??-1
   if(reset||receipt[index]===undefined||at<receipt[index])burst[index]=0
   else if(at>receipt[index])burst[index]=index||held[index]<250?5:24
   receipt[index]=at;held[index]=amount
   if(amount>0){
    const big=!index&&amount>=250
    const size=big?1.08:.84
    const n=big?Math.min(11,4+Math.floor(amount/580)):Math.min(5,2+Math.floor(amount/50))
    for(let j=0;j<(big?5:1);j++){
     const a=(j-1)*pi/2+.26,dx=j ? .456*Math.cos(a):0,dz=j ? .456*Math.sin(a):0
     for(let k=0;k<n-(j?1+j%4:0);k++){
      const lean=.018*Math.sin(j+k*4)
      place(coins,x+dx+lean,.154+size*.073*k,z+dz-lean,-pi/2,k*.27+j,size)
     }
    }
    const pulse=Math.max(0,Math.sin(t*3.19+index*2.45))
    place(shines,x+.096,.218+n*size*.073,z-.035,-.93,t*1.47,.067+pulse**3*(big?.29:.13))
   }
   const age=s.clock-at
   if(!burst[index]||age<0||age>.91)return
   for(let j=0;j<burst[index];j++){
    const f=unit((age-(j%5)*.038)/.72)
    if(!f||f>=1)continue
    const a=j*2.399,r=(.47+j%4*.24)*Math.sin(pi*f)
    const k=T.MathUtils.smoothstep(f,.28,1),up=Math.sin(pi*f)
    place(coins,x+(s.pos[0]-x)*k+r*Math.cos(a),.2+.93*f+(1.02+j%4*.26)*up,
     z+(s.pos[1]-z)*k+r*Math.sin(a),-pi/2+5.4*f,j+f*3.5,1-.88*k*k)
   }
  })
  coins.instanceMatrix.needsUpdate=shines.instanceMatrix.needsUpdate=true
 }
}

// Match the three resident poses in the main scene at the two handoffs.
function residentSpot(j:number,t:number,a:Person):Point{
 const [x,z]=posts[cells[j]].at,side=Math.sign(x)
 if(j%3===0)return [side*2.658,z+1.804]
 if(j%3===1){
  const u=((t+a.phase)%8)/4,w=unit((u%1-.14)/.7)
  return [side*3.81,z+(u>=1?-1:1)*(2.68*w-1.34)]
 }
 return [side*3.331,z+.38]
}

function hearingBadge(a:Person,key:string,ratio:number,badges:IdleSignals['courtBadges']){
 a.head.getWorldPosition(reachGoal)
 badges.push({key,x:reachGoal.x,y:reachGoal.y+.6,z:reachGoal.z,ratio})
}

// The paper seal lands just as the prisoner changes clothes. Keep the
// glow local to the figure and depth-tested against the surrounding room.
function dischargeLight(root:T.Group){
 const size=48,rgba=new Uint8Array(size*size*4)
 for(let j=0;j<size*size;j++){
  const x=((j%size)+.5)/size*2-1,y=(Math.floor(j/size)+.5)/size*2-1
  const column=Math.exp(-55*(x+.18*y)**2)+.53*Math.exp(-160*(x-.38+.14*y)**2)
  const alpha=unit(1-y*y)**2*(.64*unit(1-x*x)**3+.8*column)
  rgba.set([255,255,249,Math.round(255*unit(alpha))],j*4)
 }
 const map=new T.DataTexture(rgba,size,size)
 map.magFilter=T.LinearFilter
 map.needsUpdate=true
 const flash=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 flash.name='放行 · 更衣白光'
 flash.visible=false
 root.add(flash)
 return (at?:Point,age=0)=>{
  flash.visible=!!at&&age>=-.12&&age<.58
  if(!at||!flash.visible)return
  const u=unit(age/.58)
  flash.material.opacity=T.MathUtils.smoothstep(age,-.12,.01)*(1-T.MathUtils.smoothstep(u,.02,1))
  flash.position.set(at[0],1.28+.51*u,at[1]+.44)
  flash.scale.set(1.78-u*.64,2.65+.68*u,1)
 }
}

// The east wing has its own guard and scribe in detention(). The three
// inmates take turns facing the scribe, returning through the same open bay.
function galleryShift(root:T.Group,second=false){
 const base=second?93:44,side=second?-1:1
 const roles=['127-cell','137-cell','155-cell'] as const
 let actors:Person[]=[]
 let arrival=0,hearing=0
 const gallery=second?19.48:15.99,seat:Point=[gallery-side*1.63,-26.11]
 const stool=group(root,seat[0],.17,seat[1])
 for(const z of [-.24,.24])box(stool,0x633623,0,.14,z,.52,.28,.09)
 box(stool,0x975a33,0,.31,0,.52,.09,.68)
 box(stool,0x334660,0,.4,0,.5,.09,.64)
 bake(stool)
 return (s:State,t:number,dt:number,reset:boolean,badges:IdleSignals['courtBadges'],pulses:IdleSignals['pulses'])=>{
  stool.visible=false
  for(const a of actors)a.root.visible=false
  const l=s.land
  if(!l?.done.includes(base)||!l.done.includes(base+3)){
   arrival=hearing=0
   return
  }
  const count=l.done.includes(base+1)?3:Math.min(3,l.counts[base+1]??0)
  if(!count)return
  if(!actors.length)actors=roles.map((role,j)=>new Person(root,role,.92,1.37*j))
  stool.visible=l.done.includes(base+2)
  const staffed=stool.visible&&l.done.includes(base+4)
  if(reset){
   arrival=9
   hearing=staffed?(second?9:4):0
  }
  arrival+=dt
  // The guard can already bring the first man up to the hearing-room
  // doorway. He waits there until the examiner has actually been hired.
  if(stool.visible&&arrival>4.3)hearing=staffed?hearing+dt:Math.min(2.7,hearing+dt)
  else hearing=0
  const phase=hearing%14
  const active=count-1-Math.floor(hearing/14)%count
  for(const [j,a] of actors.entries()){
   const z=-14.11-4*j-.51 // clear strip between jamb and slid leaf
   const spot:Point=[gallery-side*2.9,z],door:Point=[gallery,z]
   const line:Point[]=[[gallery,-10.74],door,spot]
   const u=(arrival-(count-1-j)*1.12)/(pathLen(line)/3.62)
   if(j>=count||u<0){a.root.visible=false;continue}
   if(u<1){
    walkPath(a,line,u,t,s.pos,.1)
    a.bound()
   }else if(hearing&&j===active&&phase<13.2){
    const path:Point[]=[spot,door,[gallery,seat[1]],seat]
    if(phase<3.4||phase>=9.8){
     const returning=phase>=9.8
     walkPath(a,returning?path.reverse():path,returning?(phase-9.8)/3.4:phase/3.4,t,s.pos,.1)
     a.bound()
    }else{
     const f=phase-3.4,speak=f>1&&f<4.6
     a.root.visible=true
     a.pose(...seat,-side*pi/2,t,0,0,.177,speak?'talk':'idle')
     a.plant(.29,.25,.47/(a.root.scale.x*a.nodes.Hips.parent!.scale.y),0,.04)
     a.nodes.Torso.rotation.x=.17+.06*Math.sin(t*3)
     a.head.rotation.x=.07+(speak?.14:.042)*Math.sin(t*5.6)
     a.bound()
     hearingBadge(a,second?'auto-court-west':'auto-court-east',unit(f/5.72),badges)
     if(f>=5.72)pulses.push({kind:'verdict',x:seat[0]-side*.87,z:seat[1],age:f-5.72})
    }
   }else{
    standAt(a,...spot,side*pi/2+.21*Math.sin(t*.81+j),t,.18)
    if(j===1)a.bound()
    else a.restless()
   }
  }
 }
}

// A cell belongs to one intake or one hearing for the entire trip.
export function createPrisonIdle(root:T.Group,cast:IdleCast){
 const cash=copperCash(root)
 const east=galleryShift(root),opposite=galleryShift(root,true)
 const flash=dischargeLight(root)
 const occupiedCells=new Set<number>()
 const autoOpenCells=new Set<number>()
 const recruitTimers=new Map<string,{x:number,z:number,age:number}>()
 const waiting:Person[]=[],civilian:Person[]=[]
 let freed:Person|undefined
 let lastStep=-1,lastProgress=-1
 let jailerClock=0,courtClock=0,releaseClock=0
 let targetCell=-1,srcCell=-1,courtIdx=0,nextCourt=0
 let courtStart:Point=[0,-11.5],jailerStart:Point=[.36,8.2],workshop:Point=[0,-22.53]

 return (s:State,t:number,dt:number,newlyLoaded:boolean):IdleSignals=>{
  const i=s.step
  cash(s,t,newlyLoaded)
  flash()
  const pulses:IdleSignals['pulses']=[]
  const courtBadges:IdleSignals['courtBadges']=[]
  east(s,t,dt,newlyLoaded,courtBadges,pulses)
  opposite(s,t,dt,newlyLoaded,courtBadges,pulses)
  for(const a of waiting)a.root.visible=false
  for(const a of civilian)if(a)a.root.visible=false
  if(freed)freed.root.visible=false
  autoOpenCells.clear()
  let autoFetch=false
  let elderStampJob=0

  if(newlyLoaded){
   occupiedCells.clear()
   recruitTimers.clear()
   jailerClock=0;courtClock=0;releaseClock=0
   targetCell=srcCell=-1;nextCourt=0
   courtStart=[0,-11.5];jailerStart=[.36,8.2]
   // On a restored save where staff are ALREADY hired & running (Step >= 28),
   // seed initial cell occupancy naturally so automation is visibly mid-stride.
   // Newly cleaned cells during Steps 22-27 ALWAYS stay empty (never teleport inmates!).
   if(i>=28&&s.cells>0){
    const initialCount=Math.min(s.cells,i>=30?3:i>=29?2:1)
    for(let j=0;j<initialCount;j++)occupiedCells.add(j)
   }
  }

  // Detect live hiring transitions -> spawn staff right beside the player with recruit burst!
  const triggerRecruit=(key:string,x:number,z:number)=>{
   recruitTimers.set(key,{x,z,age:0})
  }
  if(!newlyLoaded&&lastStep>=0){
   if(lastStep<28&&i>=28)triggerRecruit('jailer',-0.85,5.24)
   if(lastStep<29&&i>=29)triggerRecruit('guard3',1.65,21.5)
   if((lastStep===29&&lastProgress===0&&s.progress>=1)||(lastStep<30&&i>=30&&!recruitTimers.has('examiner0')))
    triggerRecruit('examiner0',-6.52,-13.45)
   if(lastStep<30&&i>=30)triggerRecruit('examiner1',6.52,-13.45)
   if(lastStep<31&&i>=31)triggerRecruit('escort',-0.85,-16.8)
   if(lastStep<32&&i>=32)triggerRecruit('elder',-3.4,12.2)
  }
  for(const [k,rec] of recruitTimers){
   rec.age+=dt
   if(rec.age<1.15)pulses.push({kind:'recruit',x:rec.x,z:rec.z,age:rec.age})
   if(rec.age>2.4)recruitTimers.delete(k)
  }

  // Clear auto ropes each frame before drawing active tethers
  cast.ropeJailer();cast.ropeCourt();cast.ropeRelease()

  const playerBusyWithShop=targetPost(s)==='shop'||(free(s)&&s.duty===4)||s.pos[1]<-19.2
  const playerBusyWithRecord=(free(s)&&s.duty===1)||targetPost(s)==='record'
  const playerBusyWithCourt=(free(s)&&s.duty===3)||targetPost(s)==='court'||s.dialogue==='11'||s.dialogue==='14'
  const hasJailer=i>=28&&s.guards>=3
  const hasGuard3=i>=29&&s.guards>=4
  const hasWestExaminer=s.guards>=5&&(i>=30||(i===29&&s.progress>0))
  const hasEastExaminer=i>=30&&s.guards>=6
  const hasReleaseAuto=i>=32&&s.guards>=8
  const activeStep=hasJailer

  // The holding pen stays staffed during dialogue. Keep the north fetch
  // gate and the side intake lane clear for the two independent escorts.
  if(hasGuard3){
   if(!waiting.length)waiting.push(new Person(root,'126-held',.92,1.4),new Person(root,'131-held',.92,3.2))
   const [pacing,bars]=waiting
   const u=(t%8)/4
   const pacingPath:Point[]=[[6.62,21.15],[8.66,21.58]]
   walkPath(pacing,u>=1?pacingPath.reverse():pacingPath,u%1,t,s.pos,.099)
   standAt(bars,5.61,21.6,-pi/2,t,.094)
   bars.nodes.Torso.rotation.x+=.16+.07*Math.sin(t*2)
   bars.head.rotation.y=.48*Math.sin(t*1.4)
   for(const hand of ['L','R'] as const){
    bars.reach(hand,reachGoal.set(5.08,1.14+.06*Math.sin(t*2.5),21.6+(hand==='L'?.23:-.23)),root)
   }
   if(hasReleaseAuto){
    if(waiting.length===2)waiting.push(new Person(root,'134-held',.92,3.86),new Person(root,'167-held',.92,.24))
    standAt(waiting[2],9.39,19.94,-1.95,t,.094)
    waiting[2].restless()
    standAt(waiting[3],8.98,23.24,-2.84,t,.21)
    waiting[3].plant(.26,.27,.34,0,.047)
    waiting[3].head.rotation.x=.28+.13*Math.sin(t*2.14)
    waiting[3].bound()
   }
  }

  const jailer=cast.guards[2]
  if(hasJailer){
   const rec=recruitTimers.get('jailer')
   if(rec&&rec.age<1.05){
    jailerStart=giveWay([rec.x,rec.z],s.pos,1.05)
    standAt(jailer,...jailerStart,heading(jailerStart,s.pos),t,.06)
    jailer.bow(.55*Math.sin(pi*unit(rec.age/.85)))
   }else{
    // Reserve a vacancy once. A hearing can clear another cell during
    // this walk but cannot redirect the party or reuse the same actor.
    if(targetCell<0){
     targetCell=cells.findIndex((_,j)=>j<s.cells&&!occupiedCells.has(j)&&j!==srcCell)
     jailerClock=0
    }
    if(targetCell<0){
     standAt(jailer,...jailerStart,.64+.31*Math.sin(t*1.3),t)
     jailer.head.rotation.y=.34*Math.sin(t*1.1)
    }else{
     jailerClock+=dt
     const phase=jailerClock,uniform=cast.inmates[targetCell+1]
     const held=civilian[targetCell]??=new Person(root,uniform.role.replace('-cell','-held') as `${number}-held`,.92,uniform.phase)
     const inmate=phase<6.95?held:uniform
     const [cx,cz]=posts[cells[targetCell]].at,side=Math.sign(cx)
     const fetchPad:Point=[6.11,16.5],holding:Point=[6.38,19.22],sill:Point=[6.11,17.73]
     const desk:Point=[playerBusyWithRecord?3.25:4.16,12.15],change:Point=[5.45,12.38]
     const door:Point=[side*1.15,cz-.86],stop:Point=[side*.24,cz]
     if(phase<2.6){
      walkPath(jailer,[jailerStart,[.42,12.24],[4.58,15.33],fetchPad],phase/2.6,t,s.pos)
      autoFetch=phase>2
      standAt(inmate,...holding,-2.92,t)
      inmate.restless()
     }else if(phase<3.8){
      autoFetch=true
      standAt(jailer,...fetchPad,heading(fetchPad,holding),t)
      walkPath(inmate,[holding,sill],(phase-2.6)/1.2,t,s.pos)
      inmate.bound()
      cast.ropeJailer(jailer,inmate)
     }else if(phase<6.2){
      const u=(phase-3.8)/2.4
      autoFetch=u<.21
      walkPath(jailer,[fetchPad,[5.16,14.44],desk],u,t,s.pos)
      walkPath(inmate,[sill,fetchPad,change],u,t,s.pos)
      inmate.bound()
      cast.ropeJailer(jailer,inmate)
     }else if(phase<7.9){
      const sub=phase-6.2,press=Math.sin(pi*unit(sub/1.48))
      standAt(jailer,...desk,heading(desk,[4.35,11.2]),t)
      jailer.bow(.22*press)
      jailer.reach('R',reachGoal.set(4.42,1.32-.3*press,11.38),root)
      standAt(inmate,...change,pi,t)
      inmate.bound()
      inmate.bow(.43*press)
      if(sub>=.75)pulses.push({kind:'exchange',x:change[0],z:change[1],age:sub-.75})
     }else if(phase<11.8){
      const u=(phase-7.9)/3.9
      walkPath(jailer,[desk,[.42,12.08],[.42,cz],door],u,t,s.pos)
      walkPath(inmate,[change,[.42,12.41],[.42,cz],stop],u,t,s.pos)
      inmate.bound()
      cast.ropeJailer(jailer,inmate)
      if(u>.83)autoOpenCells.add(targetCell)
     }else if(phase<13.5){
      autoOpenCells.add(targetCell)
      const end=residentSpot(targetCell,t+13.5-phase,inmate)
      standAt(jailer,...door,side*1.24,t)
      jailer.reach('R',reachGoal.set(side*1.82,1.15,cz-.72),root)
      walkPath(inmate,[stop,[side*2.77,cz],end],(phase-11.8)/1.7,t,s.pos)
      inmate.bound()
     }else{
      if(phase-dt<13.5)occupiedCells.add(targetCell)
      jailerStart=[.42,8.2]
      walkPath(jailer,[door,[.42,cz],jailerStart],(phase-13.5)/2.5,t,s.pos)
      if(phase>=16)targetCell=-1
     }
    }
   }
  }

  // An occupied cell supplies the actual person for the hearing. Reserve
  // it until the workshop handoff so intake cannot clone that actor.
  let activeCourtSide=-1
  const guard3=cast.guards[3]
  if(hasGuard3){
   const rec=recruitTimers.get('guard3')
   if(rec&&rec.age<1.05){
    courtStart=giveWay([rec.x,rec.z],s.pos,1.05)
    standAt(guard3,...courtStart,heading(courtStart,s.pos),t,.06)
    guard3.bow(.55*Math.sin(pi*unit(rec.age/.85)))
   }else{
    if(srcCell<0&&(hasEastExaminer||hasWestExaminer&&!playerBusyWithCourt)&&occupiedCells.size){
     srcCell=occupiedCells.values().next().value!
     courtIdx=hasEastExaminer&&(playerBusyWithCourt||!hasWestExaminer||nextCourt===1)?1:0
     nextCourt=1-courtIdx
     courtClock=0
    }
    if(srcCell<0){
     // Approach the cross passage from the hiring post while the courts open.
     const dest:Point=[-.46,-11.32],path:Point[]=[courtStart,dest]
     courtStart=along(path,Math.min(1,dt*3.9/Math.max(.001,pathLen(path))))
     if(distance(courtStart,dest)>.02)walkPath(guard3,[courtStart,dest],0,t,s.pos)
     else standAt(guard3,...dest,.24*Math.sin(t),t)
    }else{
     courtClock+=dt
     const phase=courtClock,courtX=courtIdx?6.52:-6.52
     const courtInmate=cast.inmates[srcCell+1]
     const [sx,sz]=posts[cells[srcCell]].at,side=Math.sign(sx)
     const door:Point=[side*1.13,sz-.87],sill:Point=[side*2.79,sz],aisle:Point=[-.46,sz]
     const gate:Point=[courtX,-13.96],post:Point=[courtX+(courtIdx?-1.46:1.46),-12.98]
     const chair:Point=[courtX+1.035,-17.02],clearDesk:Point=[chair[0],-15.37]
     if(phase<3){
      walkPath(guard3,[courtStart,[-.46,courtStart[1]],aisle,door],phase/3,t,s.pos)
      if(phase>2.37)autoOpenCells.add(srcCell)
     }else if(phase<4.4){
      occupiedCells.delete(srcCell)
      autoOpenCells.add(srcCell)
      const from=residentSpot(srcCell,t+3-phase,courtInmate)
      standAt(guard3,...door,side*1.19,t)
      walkPath(courtInmate,[from,sill,aisle],(phase-3)/1.4,t,s.pos)
      courtInmate.bound()
      cast.ropeCourt(guard3,courtInmate)
     }else if(phase<8.2){
      const u=(phase-4.4)/3.8
      const corner:Point=[-.46,-11.38],turn:Point=[courtX,-11.38]
      walkPath(guard3,[door,[-.46,sz-.87],corner,turn,post],unit(u/.87),t,s.pos)
      walkPath(courtInmate,[aisle,corner,turn,gate,clearDesk,chair],u,t,s.pos)
      courtInmate.bound()
      if(u<.85)cast.ropeCourt(guard3,courtInmate)
     }else if(phase<13.8){
      const sub=phase-8.2
      activeCourtSide=courtIdx
      standAt(guard3,...post,heading(post,chair),t)
      sitAtDesk(courtInmate,courtX,false,t,sub>1.6&&sub<4.4,root)
      hearingBadge(courtInmate,'auto-court-'+courtIdx,unit(sub/5.2),courtBadges)
      if(sub>=4.85)pulses.push({kind:'verdict',x:courtX,z:-17.02,age:sub-4.85})
      workshop=playerBusyWithShop?[.48,-18.61]:[.48,-22.53]
     }else if(phase<17.8){
      const u=(phase-13.8)/4
      const turn:Point=[courtX,-12.35],cross:Point=[.48,-12.35]
      walkPath(guard3,[post,turn,cross,workshop],(u-.22)/.78,t,s.pos)
      walkPath(courtInmate,[chair,clearDesk,gate,turn,cross,[.48,workshop[1]+.98]],u,t,s.pos)
      courtInmate.bound()
      if(u>.19)cast.ropeCourt(guard3,courtInmate)
     }else{
      courtStart=[-.46,-11.32]
      walkPath(guard3,[workshop,[-.46,-18.5],courtStart],(phase-17.8)/2.2,t,s.pos)
      if(phase>=20)srcCell=-1
     }
    }
   }
  }

  // Position & animate hired Court Examiners (clerks[0] West, clerks[1] East)
  for(const cIdx of [0,1]){
   const hired=cIdx===0?hasWestExaminer:hasEastExaminer
   const clerk=cast.clerks[cIdx]
   if(!hired)continue
   // Don't double-occupy West Court while player is personally conducting a hearing there
   if(cIdx===0&&playerBusyWithCourt&&(s.step<30||s.dialogue==='11'||s.dialogue==='14'))continue
   const rec=recruitTimers.get('examiner'+cIdx)
   const courtX=cIdx===0?-6.52:6.52
   if(rec&&rec.age<1.8){
    if(rec.age<.85){
     // Spawn visibly right in front of the player at courtroom gate & bow!
     const p=giveWay([rec.x,rec.z],s.pos,1.05)
     standAt(clerk,p[0],p[1],heading(p,s.pos),t,.06)
     clerk.bow(.5*Math.sin(pi*unit(rec.age/.8)))
    }else{
     // Walk briskly to judge's seat inside courtroom
     walkPath(clerk,[[rec.x,rec.z],[courtX-1.035,-17.02]],(rec.age-.85)/.95,t,s.pos)
    }
   }else{
    // Seated actively at courtroom desk: interrogating if prisoner present, else reviewing case files
    sitAtDesk(clerk,courtX,true,t,activeCourtSide===cIdx,root)
   }
  }

  // The elder's seal hits the ledger at 1.76 s. The same man's cuffs
  // and prison coat come off there, before he bows and exits unescorted.
  if(hasReleaseAuto){
   const clerk=cast.clerks[2],prisoner=cast.inmates[9]
   freed??=new Person(root,'115',.92,prisoner.phase)
   freed.root.visible=false
   releaseClock=(releaseClock+dt)%16
   const phase=releaseClock
   const bench:Point=[-.76,-17.7],window:Point=[-3.38,13.48],watch:Point=[-2.07,12.28]
   const route:Point[]=[bench,[.91,-17.7],[.91,9.16],[-2.06,10.48],watch]
   if(phase<6.2){
    const u=phase/6.2
    walkPath(clerk,route,u,t,s.pos)
    walkPath(prisoner,[[-1.35,-17.7],bench,[.91,-17.2],[.91,9.2],[-1.98,10.2],window],(u-.04)/.96,t,s.pos)
    prisoner.bound()
    cast.ropeRelease(clerk,prisoner)
   }else if(phase<9.22){
    const sub=phase-6.2
    elderStampJob=sub
    flash(window,sub-1.76)
    standAt(clerk,...watch,heading(watch,window),t)
    standAt(sub<1.76?prisoner:freed,...window,-1.59,t)
    if(sub<1.76){
     prisoner.bound()
     prisoner.bow(.29*Math.sin(pi*unit(sub/.98)))
    }else{
     freed.bow(.48*Math.sin(pi*unit((sub-1.76)/1.22)))
     if(sub<2.61)pulses.push({kind:'release',x:window[0],z:window[1],age:sub-1.76})
    }
   }else{
    const back=(phase-9.22)/6.4
    if(back<1)walkPath(clerk,route.reverse(),back,t,s.pos)
    else standAt(clerk,...bench,-pi/2,t)
    if(phase<13.86)walkPath(freed,[window,[-2.6,17.2],[-.9,22.5],[-.9,30.8]],(phase-9.22)/4.64,t,s.pos)
   }
  }

  lastStep=i;lastProgress=s.progress
  // Real smooth labor cycle ratio for Step 28+ workshop benches
  const laborRatio=activeStep?((t%12)/12):-1
  return {autoOpenCells,autoFetch,elderStampJob,pulses,courtBadges,laborRatio,occupiedCells}
 }
}
