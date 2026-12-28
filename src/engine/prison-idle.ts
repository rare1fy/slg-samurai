import * as T from 'three'
import {along,cells,distance,posts,type Point} from '../design'
import {free,targetPost,type State} from '../game'
import {floor,slide} from '../path'
import {copperCash} from '../cash-pickup'
import {Person} from './people'
import {bake,box,group} from './kit'
import {tether} from './tether'
import {escortPositions,fromRelease,hearings,releaseBench,releaseWatch,releaseWindow,toRelease} from './prison-routes'

type Rope=ReturnType<typeof tether>

export type IdleSignals={
 autoOpenCells:Set<number>
 autoFetch:boolean
 elderStampJob:number
 pulses:{kind:'exchange'|'verdict'|'release'|'recruit',x:number,z:number,age:number}[]
 courtBadges:{key:string,x:number,y:number,z:number,ratio:number}[]
 laborRatio:number
 occupiedCells:Set<number>
 cellProgress:Map<number,number>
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

function giveWay(pt:Point,player:Point,minGap=1.22):Point{
 const dx=pt[0]-player[0],dz=pt[1]-player[1],d=Math.hypot(dx,dz)
 if(d>=minGap||d<1e-4)return pt
 const push=minGap-d
 const nx=pt[0]+(dx/d)*push,nz=pt[1]+(dz/d)*push
 // The staff can use gates, cells and the extension beyond the player's
 // walk mesh. Projecting those points would snap them through the bars.
 if(distance(floor(...pt),pt)>.01)return pt
 const shifted=floor(nx,nz)
 return distance(shifted,pt)<=push+.01?shifted:pt
}

function avoidAlong(path:Point[],u:number,player:Point,minGap=1.24):Point{
 const raw=along(path,u)
 if(distance(floor(...raw),raw)>.01)return raw
 const end=path[path.length-1],sx=end[0]-path[0][0],sz=end[1]-path[0][1],sl=Math.hypot(sx,sz)
 const nx=sl>.1?-sz/sl:1,nz=sl>.1?sx/sl:0
 // Pick one consistent bypass side for the whole path leg so turning a
 // corner never flips the guard across the player.
 const probe=(s:number)=>{
  const p:Point=[...player]
  slide(p,s*minGap*nx,s*minGap*nz,true)
  return distance(p,player)
 }
 const side=probe(1)>=probe(-1)?1:-1
 const vx=player[0]-side*.28*nx,vz=player[1]-side*.28*nz
 const M=minGap+.28,R=2*M
 const dx=raw[0]-vx,dz=raw[1]-vz,d=Math.hypot(dx,dz)
 if(d>=R||d<1e-4)return raw
 const push=M*(1-d/R)**2
 const out:Point=[...raw]
 slide(out,(dx/d)*push,(dz/d)*push,true)
 return out
}

// A gate can change the walkable width within one frame. Limit the change
// in sidestep, keep both authored marks and measure the resulting footsteps.
type WalkSample={t:number,raw:Point,pos:Point,travel:number,yaw:number}
const walking=new WeakMap<Person,WalkSample>()
function walkPath(a:Person,path:Point[],f:number,t:number,player:Point,y:number,duration:number){
 const u=unit(f),len=pathLen(path),raw=along(path,u)
 const prev=along(path,Math.max(0,u-.03)),next=along(path,Math.min(1,u+.03))
 const last=walking.get(a),dt=last?t-last.t:0
 const continuous=last&&dt>=0&&dt<.2&&distance(last.raw,raw)<.01+dt*12
 const pos=avoidAlong(path,u,player)
 let dx=pos[0]-raw[0],dz=pos[1]-raw[1]
 if(continuous){
  const x=last.pos[0]-last.raw[0],z=last.pos[1]-last.raw[1]
  const budget=distance(last.raw,raw)*.88
  const k=unit(budget/Math.max(.00001,Math.hypot(dx-x,dz-z)))
  dx=x+(dx-x)*k;dz=z+(dz-z)*k
 }
 const fade=unit(Math.min(u,1-u)*len*.88/Math.max(.00001,Math.hypot(dx,dz)))
 pos[0]=raw[0]+dx*fade;pos[1]=raw[1]+dz*fade
 const moved=continuous?distance(last.pos,pos):0
 const travel=continuous?last.travel+moved:len*u
 let yaw=heading(prev,next)
 if(continuous){
  const turn=(moved>.0001?heading(last.pos,pos):yaw)-last.yaw
  yaw=last.yaw+Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-12*dt))
 }
 walking.set(a,{t,raw,pos,travel,yaw})
 const gait=len/duration<=2.7?.76:1
 a.root.visible=true
 a.pose(pos[0],pos[1],yaw,t,f>=0&&u<1?gait:0,0,y,'idle',travel)
}

function pace(a:Person,t:number){
 const leg=Math.floor(t/4),age=t-leg*4,back=leg%2
 // Two steps to turn at the rail. Keep the foot cycle across the reversal.
 const u=unit(age/3.4),turn=unit((age-3.4)/.6)
 const x=2.04,z=.43,k=back?1-u:u
 const angle=Math.atan2(x,z)-pi*(back+(back?-1:1)*turn*turn*(3-2*turn))
 a.root.visible=true
 a.pose(6.62+k*x,21.15+k*z,angle,t,.76,0,.099,'idle',
  (leg+u)*Math.hypot(x,z)+(leg+turn)*.52)
}

function standAt(a:Person,x:number,z:number,yaw:number,t:number,y=.08){
 a.root.visible=true
 a.pose(x,z,yaw,t,0,0,y)
}

function escortPair(guard:Person,inmate:Person,route:typeof toRelease,u:number,t:number,player:Point,passing:{side:number}){
 const pair=escortPositions(route,u,player,passing)
 function draw(a:Person,p:typeof pair.guard){
  a.root.visible=true
  a.pose(...p.position,p.yaw,t,+p.walking,0,.06,'idle',p.traveled)
 }
 draw(guard,pair.guard)
 draw(inmate,pair.inmate)
 inmate.bound()
 return pair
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

// The two rows remain occupied during hearings in the original cells.
// Use six other residents here and keep them in the return shot.
export const galleryResidents=[
 ['103-cell','105-cell'],
 ['154-cell','109-cell'],
 ['175-cell','107-cell']
] as const

// Swap out the sentries before the shared camera can see the aisle, even
// when a doctor or a dojo objective is still selected on the other side.
export function galleryPatrol(s:State){
 if(s.scene==='room'&&s.land?.hall==='west')return true
 if(!s.land?.done.includes(93))return false
 const [x,z]=s.pos
 return x>5&&x<31&&z< -1
}

// The east wing has its own guard and scribe in detention(). The three
// inmates take turns facing the scribe, returning through the same open bay.
function galleryShift(root:T.Group,second=false){
 const base=second?93:44,side=second?-1:1
 const roles=galleryResidents.map(pair=>pair[second?1:0])
 let actors:Person[]=[]
 let arrival=0,hearing=0,guardZ=NaN,walked=0
 let patrol:Person|undefined,lineToGuard:Rope|undefined
 const gallery=second?19.48:15.99,seat:Point=[gallery-side*1.63,-26.11]
 const stool=group(root,seat[0],.17,seat[1])
 for(const z of [-.24,.24])box(stool,0x633623,0,.14,z,.52,.28,.09)
 box(stool,0x975a33,0,.31,0,.52,.09,.68)
 box(stool,0x334660,0,.4,0,.5,.09,.64)
 bake(stool)
 return (s:State,t:number,dt:number,reset:boolean,badges:IdleSignals['courtBadges'],pulses:IdleSignals['pulses'])=>{
  stool.visible=false
  const across=galleryPatrol(s)
  if(patrol)patrol.root.visible=false
  if(lineToGuard){
   lineToGuard()
   if(!across||!s.land?.done.includes(base+3))lineToGuard.draw(dt)
  }
  if(!across||reset){guardZ=NaN;walked=0}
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
  if(across){
   patrol??=new Person(root,second?'watch-1':'watch-0',.97,.6)
   lineToGuard??=tether(root,second?'对侧押送绳':'旧舍押送绳')
  }
  if(reset){
   arrival=9
   hearing=staffed?(second?9:across?26.25:4):0
  }
  arrival+=dt
  // The guard can already bring the first man up to the hearing-room
  // doorway. He waits there until the examiner has actually been hired.
  if(stool.visible&&arrival>4.3)hearing=staffed?hearing+dt:Math.min(2.7,hearing+dt)
  else hearing=0
  const phase=hearing%14
  const active=count-1-Math.floor(hearing/14)%count
  const lead=1.38,nextPost=-14.62-4*((active+count-1)%count)-lead
  // The guard walks only in the aisle. At each jamb he turns and
  // waits outside while the escorted inmate passes through the opening.
  const standGuard=(target:number,face?:Point)=>{
   if(!patrol||!across)return
   const first=!Number.isFinite(guardZ)
   if(first)guardZ=target
   const dz=target-guardZ,move=Math.min(Math.abs(dz),dt*4.95)
   guardZ+=Math.sign(dz)*move
   const lane=gallery+side*.86,clearance=1.17
   // Approach the examiner on the free side of the player. Fade the
   // sidestep along the aisle, including when the officer stops at the desk.
   const near=unit(1-Math.abs(s.pos[1]-guardZ)/2.8)
   const dxPlayer=lane-s.pos[0],overlap=Math.max(0,clearance-Math.abs(dxPlayer))
   const xGoal=lane+(Math.sign(dxPlayer)||-side)*Math.min(1,overlap)*near*near*(3-2*near)
   const old=first?xGoal:patrol.root.position.x
   const dx=Math.max(-dt*2.7,Math.min(dt*2.7,xGoal-old)),x=old+dx
   walked+=Math.hypot(dx,move)
   const yaw=move>.003?Math.atan2(dx,Math.sign(dz)*move):face?heading([x,guardZ],face):-side*pi/2
   const prev=patrol.root.rotation.y,turn=yaw-prev
   const facing=first?yaw:prev+Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*14))
   patrol.root.visible=true
   patrol.pose(x,guardZ,facing,t,move>.003||Math.abs(dx)>.003?.88:0,0,.058,'idle',walked)
   patrol.ground(t,first)
  }
  const escort=(a:Person,z:number,start:number,end:number)=>{
   if(!across||!patrol||!lineToGuard)return
   // Stop past the door, leaving the turn clear. Detach before the wrists
   // reach the grille and start for the next cell once this man turns in.
   const dir=Math.sign(end-start),inAisle=Math.abs(a.root.position.x-gallery)<1.03
   if(dir>0&&z>end-.1&&!inAisle){standGuard(nextPost);return}
   standGuard(z+dir*lead,[a.root.position.x,z])
   if(inAisle&&Math.hypot(patrol.root.position.x-a.root.position.x,guardZ-z)<2.85)lineToGuard(patrol,a)
  }
  for(const [j,a] of actors.entries()){
   const z=-14.11-4*j-.51 // clear strip between jamb and slid leaf
   const spot:Point=[gallery-side*2.9,z],door:Point=[gallery,z]
   const line:Point[]=[[gallery,-10.74],door,spot]
   const duration=pathLen(line)/3.62,age=arrival-(count-1-j)*1.12
   const u=age/duration
   if(j>=count||u<0){a.root.visible=false;a.ground(t);continue}
   if(u<1){
    walkPath(a,line,u,t,s.pos,.1,duration)
    a.bound()
    if(j===count-1)escort(a,a.root.position.z,line[0][1],z)
   }else if(hearing&&j===active&&phase<13.2){
    const path:Point[]=[spot,door,[gallery,seat[1]],seat]
    if(phase<3.4||phase>=9.8){
     const returning=phase>=9.8
     walkPath(a,returning?path.reverse():path,returning?(phase-9.8)/3.4:phase/3.4,t,s.pos,.1,3.4)
     a.bound()
     escort(a,a.root.position.z,returning?seat[1]:z,returning?z:seat[1])
    }else{
     const f=phase-3.4,speak=f>1&&f<4.6
     a.root.visible=true
     // Finish the turn on the stool before the escort starts back.
     const turn=T.MathUtils.smoothstep(f,5.78,6.4)
     const sit=T.MathUtils.smoothstep(f,0,.38)*(1-turn)
     a.pose(...seat,side*pi*(turn-.5),t,0,0,.1+.077*sit,speak?'talk':'idle')
     const height=.47/(a.root.scale.x*a.nodes.Hips.parent!.scale.y)
     a.plant(.06+.23*sit,-.06+.31*sit,.721+(height-.721)*sit,0,.04)
     a.nodes.Torso.rotation.x=.17+.06*Math.sin(t*3)
     a.head.rotation.x=.07+(speak?.14:.042)*Math.sin(t*5.6)
     a.bound()
     hearingBadge(a,second?'auto-court-west':'auto-court-east',unit(f/5.72),badges)
     standGuard(seat[1])
     if(f>=5.72)pulses.push({kind:'verdict',x:seat[0]-side*.87,z:seat[1],age:f-5.72})
    }
   }else{
    // A returning inmate still faces the back wall when he crosses the
    // threshold. Give him time to pivot before he looks down the aisle.
    const home=hearing&&j===active&&phase>=13.2?phase-13.2:age-duration
    const turn=T.MathUtils.smoothstep(home,0,.65)
    standAt(a,...spot,side*pi*(turn-.5)+.21*Math.sin(t*.81+j)*turn,t,.18)
    if(j===1)a.bound()
    else a.restless()
    if(across&&staffed){
     // Each prisoner is called once per turn. The ring measures his
     // wait from the previous return to the next court departure.
     const cycle=14*count,age=(hearing+cycle-14*(count-1-j))%cycle
     hearingBadge(a,'gallery-cell-'+(second?3+j:j),unit((age-13.2)/(cycle-13.2)),badges)
    }
   }
   // Gallery residents are not in the main hall's shared cast.
   a.ground(t,reset)
  }
  if(across&&patrol){
   if(!patrol.root.visible){
    standGuard(phase>=13.2?nextPost:arrival>=4.3&&stool.visible?seat[1]:-16.85)
   }
   lineToGuard?.draw(dt)
  }
 }
}

// A cell belongs to one intake or one hearing for the entire trip.
export function createPrisonIdle(root:T.Group,cast:IdleCast){
 const cash=copperCash(root)
 const east=galleryShift(root),opposite=galleryShift(root,true)
 const flash=dischargeLight(root)
 const occupiedCells=new Set<number>()
 const cellLength=new Map<number,number>(),cellProgress=new Map<number,number>()
 const autoOpenCells=new Set<number>()
 const recruitTimers=new Map<string,{x:number,z:number,age:number}>()
 const waiting:Person[]=[],civilian:Person[]=[]
 // The tutorial releases Oda (115) once. From then on he is waiting
 // to be hired or working at the farm, even when this loop restarts.
 let discharge:{prisoner:Person,freed:Person}|undefined
 let lastStep=-1,lastProgress=-1
 let jailerClock=0,courtClock=0,releaseClock=0,courtTravel=0,recordX=4.16
 const courtPassing={side:0},releasePassing={side:0}
 let targetCell=-1,srcCell=-1,courtIdx=0,nextCourt=0
 let courtStart:Point=[0,-11.5],jailerStart:Point=[.36,8.2],workshop:Point=[0,-22.53]

 return (s:State,t:number,dt:number,newlyLoaded:boolean):IdleSignals=>{
  const i=s.step
  cash(s,t)
  flash()
  const pulses:IdleSignals['pulses']=[]
  const courtBadges:IdleSignals['courtBadges']=[]
  east(s,t,dt,newlyLoaded,courtBadges,pulses)
  opposite(s,t,dt,newlyLoaded,courtBadges,pulses)
  for(const a of waiting)a.root.visible=false
  for(const a of civilian)if(a)a.root.visible=false
  if(discharge)discharge.prisoner.root.visible=discharge.freed.root.visible=false
  autoOpenCells.clear()
  let autoFetch=false
  let elderStampJob=0

  if(newlyLoaded){
   occupiedCells.clear();cellLength.clear();cellProgress.clear()
   recruitTimers.clear()
   jailerClock=0;courtClock=0;releaseClock=0;courtTravel=0
   courtPassing.side=releasePassing.side=0
   targetCell=srcCell=-1;nextCourt=0
   courtStart=[0,-11.5];jailerStart=[.36,8.2]
   // On a restored save where staff are ALREADY hired & running (Step >= 28),
   // seed initial cell occupancy naturally so automation is visibly mid-stride.
   // Newly cleaned cells during Steps 22-27 ALWAYS stay empty (never teleport inmates!).
   if(i>=28&&s.cells>0&&s.dialogue!=='28'){
    const initialCount=Math.min(s.cells,i>=30?3:i>=29?2:1)
    for(let j=0;j<initialCount;j++)occupiedCells.add(j)
   }
  }

  // Detect live hiring transitions -> spawn staff right beside the player with recruit burst!
  const triggerRecruit=(key:string,x:number,z:number)=>{
   recruitTimers.set(key,{x,z,age:0})
  }
  if(!newlyLoaded&&lastStep>=0){
   if(lastStep<28&&i>=28&&s.dialogue!=='28')triggerRecruit('jailer',-0.85,5.24)
   if(lastStep<29&&i>=29)triggerRecruit('guard3',1.65,21.5)
   if((lastStep===29&&lastProgress===0&&s.progress>=1)||(lastStep<30&&i>=30&&!recruitTimers.has('examiner0')))
    triggerRecruit('examiner0',-6.52,-13.45)
   if(lastStep<30&&i>=30)triggerRecruit('examiner1',6.52,-13.45)
   if(lastStep<31&&i>=31)triggerRecruit('escort',-0.85,-16.8)
   if(lastStep<32&&i>=32)triggerRecruit('elder',-3.4,12.2)
  }
  // A reload during the first hire resumes the same bow and handoff.
  // Never pre-populate cell 1 while the camera is following its occupant.
  const firstShift=s.dialogue==='28'&&i===28&&s.beatTime<17.05
  if(firstShift){
   jailerStart=giveWay([.48,5.73],s.pos,1.05)
   if(s.beatTime<1.05)recruitTimers.set('jailer',{x:jailerStart[0],z:jailerStart[1],age:s.beatTime-dt})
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
   if(!waiting.length)waiting.push(new Person(root,'126-held',.92,1.4),new Person(root,'102-held',.92,3.2))
   const [pacing,bars]=waiting
   pace(pacing,t)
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
     jailerClock=firstShift?Math.max(0,s.beatTime-1.05):jailerClock+dt
     const phase=jailerClock,uniform=cast.inmates[targetCell+1]
     const held=civilian[targetCell]??=new Person(root,uniform.role.replace('-cell','-held') as `${number}-held`,.92,uniform.phase)
     const inmate=phase<6.95?held:uniform
     const [cx,cz]=posts[cells[targetCell]].at,side=Math.sign(cx)
     const fetchPad:Point=[6.11,16.5],holding:Point=[6.38,19.22],sill:Point=[6.11,17.73]
     // Once the escort turns for the counter, keep that mark until the
     // party leaves. A new task can change while both soles are planted.
     if(phase<=3.8+dt||newlyLoaded)recordX=playerBusyWithRecord?3.25:4.16
     const desk:Point=[recordX,12.15],change:Point=[5.45,12.38]
     const door:Point=[side*1.15,cz-.86],stop:Point=[side*.24,cz]
     if(phase<2.6){
      walkPath(jailer,[jailerStart,[1.28,11.82],[4.58,15.33],fetchPad],phase/2.6,t,s.pos,.06,2.6)
      autoFetch=phase>2
      standAt(inmate,...holding,-2.92,t)
      inmate.restless()
     }else if(phase<3.8){
      autoFetch=true
      const face=heading(fetchPad,holding),out=heading(fetchPad,[5.16,14.44])
      const turn=T.MathUtils.smoothstep(phase,3.23,3.8)
      standAt(jailer,...fetchPad,face+Math.atan2(Math.sin(out-face),Math.cos(out-face))*turn,t)
      walkPath(inmate,[holding,sill],(phase-2.6)/1.2,t,s.pos,.06,1.2)
      inmate.bound()
      cast.ropeJailer(jailer,inmate)
     }else if(phase<6.2){
      const u=(phase-3.8)/2.4
      autoFetch=u<.21
      walkPath(jailer,[fetchPad,[5.16,14.44],desk],u,t,s.pos,.06,2.4)
      walkPath(inmate,[sill,fetchPad,change],u,t,s.pos,.06,2.4)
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
      walkPath(jailer,[desk,[.42,12.08],[.42,cz],door],u,t,s.pos,.06,3.9)
      walkPath(inmate,[change,[.42,12.41],[.42,cz],stop],u,t,s.pos,.06,3.9)
      inmate.bound()
      cast.ropeJailer(jailer,inmate)
      if(u>.83)autoOpenCells.add(targetCell)
     }else if(phase<13.5){
      autoOpenCells.add(targetCell)
      const end=residentSpot(targetCell,t+13.5-phase,inmate)
      standAt(jailer,...door,side*1.24,t)
      jailer.reach('R',reachGoal.set(side*1.82,1.15,cz-.72),root)
      walkPath(inmate,[stop,[side*2.77,cz],end],(phase-11.8)/1.7,t,s.pos,.06,1.7)
      inmate.bound()
     }else{
      if(phase-dt<13.5||newlyLoaded)occupiedCells.add(targetCell)
      jailerStart=[.42,8.2]
      walkPath(jailer,[door,[.42,cz],jailerStart],(phase-13.5)/2.5,t,s.pos,.06,2.5)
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
    courtTravel=0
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
     if(distance(courtStart,dest)>.02){
      // The remaining path shrinks every frame. Accumulate real travel,
      // including any sidestep around the player, instead of sampling frame zero.
      const before:Point=[guard3.root.position.x,guard3.root.position.z]
      // Pass beside the player. Radial separation at the crossing point
      // used to throw the guard from one end of the exclusion zone to the other.
      const near=T.MathUtils.smoothstep(2.7-Math.abs(courtStart[1]-s.pos[1]),0,1.85)
      const side=s.pos[0]>0?-1:1
      const dx=side*Math.max(0,1.05-side*(courtStart[0]-s.pos[0]))*near
      const next=courtStart[0]+dx*unit(distance(courtStart,dest)/1.35)
      const x=Math.abs(before[1]-courtStart[1])<1?before[0]+T.MathUtils.clamp(next-before[0],-dt*3.55,dt*3.55):next
      const at:Point=[x,courtStart[1]]
      const step=distance(before,at)
      if(step<1)courtTravel+=step
      guard3.root.visible=true
      guard3.pose(...at,step>.0001&&step<1?heading(before,at):heading(courtStart,dest),t,step>.0001?1:0,0,.06,'idle',courtTravel)
     }
     else standAt(guard3,...dest,.24*Math.sin(t),t)
    }else{
     courtClock+=dt
     const phase=courtClock,courtX=courtIdx?6.52:-6.52
     const courtInmate=cast.inmates[srcCell+1]
     const [sx,sz]=posts[cells[srcCell]].at,side=Math.sign(sx)
     const door:Point=[side*1.13,sz-.87],sill:Point=[side*2.79,sz],aisle:Point=[-.46,sz]
     const hearing=hearings[courtIdx],{post,chair}=hearing
     if(phase<3){
      walkPath(guard3,[courtStart,[-.46,courtStart[1]],aisle,door],phase/3,t,s.pos,.06,3)
      if(phase>2.37)autoOpenCells.add(srcCell)
     }else if(phase<4.4){
      occupiedCells.delete(srcCell)
      autoOpenCells.add(srcCell)
      const from=residentSpot(srcCell,t+3-phase,courtInmate)
      standAt(guard3,...door,side*1.19,t)
      walkPath(courtInmate,[from,sill,aisle],(phase-3)/1.4,t,s.pos,.06,1.4)
      courtInmate.bound()
      cast.ropeCourt(guard3,courtInmate)
     }else if(phase<8.2){
      const u=(phase-4.4)/3.8
      const pair=escortPair(guard3,courtInmate,hearing.entries[srcCell],u,t,s.pos,courtPassing)
      if(!pair.guard.walking)guard3.root.rotation.y=heading(post,chair)
      if(pair.inmate.position[1]>-13.35)cast.ropeCourt(guard3,courtInmate)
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
      const route=workshop[1]<-20?hearing.workshop:hearing.waiting
      const pair=escortPair(guard3,courtInmate,route,u,t,s.pos,courtPassing)
      if(!pair.guard.traveled)guard3.root.rotation.y=heading(post,chair)
      if(pair.inmate.position[1]>-13.35||pair.guard.traveled)cast.ropeCourt(guard3,courtInmate)
     }else{
      courtStart=[-.46,-11.32]
      walkPath(guard3,[workshop,[-.46,-18.5],courtStart],(phase-17.8)/2.2,t,s.pos,.06,2.2)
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
     walkPath(clerk,[[rec.x,rec.z],[courtX-1.035,-17.02]],(rec.age-.85)/.95,t,s.pos,.06,.95)
    }
   }else{
    // Seated actively at courtroom desk: interrogating if prisoner present, else reviewing case files
    sitAtDesk(clerk,courtX,true,t,activeCourtSide===cIdx,root)
   }
  }

  // The elder's seal hits the ledger at 1.76 s. The same man's cuffs
  // and prison coat come off there, before he bows and exits unescorted.
  if(hasReleaseAuto){
   const clerk=cast.clerks[2]
   if(!discharge){
    const prisoner=new Person(root,'119-cell',.92,cast.inmates[9].phase)
    discharge={prisoner,freed:new Person(root,'119',.92,prisoner.phase)}
    discharge.freed.root.visible=false
   }
   const {prisoner,freed}=discharge
   releaseClock=(releaseClock+dt)%16
   const phase=releaseClock
   const bench=releaseBench,window=releaseWindow,watch=releaseWatch
   if(phase<6.2){
    const pair=escortPair(clerk,prisoner,toRelease,phase/6.2,t,s.pos,releasePassing)
    if(!pair.guard.walking)clerk.root.rotation.y=heading(watch,window)
    cast.ropeRelease(clerk,prisoner)
   }else if(phase<9.22){
    const sub=phase-6.2
    elderStampJob=sub
    flash(window,sub-1.76)
    standAt(clerk,...watch,heading(watch,window),t)
    const leave=T.MathUtils.smoothstep(sub,2.59,3.02)
    standAt(sub<1.76?prisoner:freed,...window,-1.59+1.797*leave,t)
    if(sub<1.76){
     prisoner.bound()
     prisoner.bow(.29*Math.sin(pi*unit(sub/.98)))
    }else{
     freed.bow(.48*Math.sin(pi*unit((sub-1.76)/1.22)))
     if(sub<2.61)pulses.push({kind:'release',x:window[0],z:window[1],age:sub-1.76})
    }
   }else{
    const back=(phase-9.22)/6.4
    if(back<1)walkPath(clerk,fromRelease,back,t,s.pos,.06,6.4)
    else standAt(clerk,...bench,-pi/2,t)
    if(phase<13.86)walkPath(freed,[window,[-2.6,17.2],[-.9,22.5],[-.9,30.8]],(phase-9.22)/4.64,t,s.pos,.06,4.64)
   }
  }

  // Hired staff and uniformed inmates finish in view.ts, after final
  // facing. These locally spawned figures have no further pose passes.
  if(waiting.length)waiting[0].ground(t,newlyLoaded)
  for(const actor of civilian)actor?.ground(t,newlyLoaded)
  if(discharge){
   discharge.prisoner.ground(t,newlyLoaded)
   discharge.freed.ground(t,newlyLoaded)
  }
  lastStep=i;lastProgress=s.progress
  // Real smooth labor cycle ratio for Step 28+ workshop benches
  // Progress ends as the assigned escort opens the door. Each earlier
  // cell owns one real court tour. No examiner means no countdown.
  cellProgress.clear()
  for(const k of cellLength.keys())if(!occupiedCells.has(k))cellLength.delete(k)
  if(hasGuard3&&(hasEastExaminer||hasWestExaminer&&!playerBusyWithCourt)){
   let remaining=srcCell<0?3:23-courtClock
   for(const cell of occupiedCells){
    const active=cell===srcCell,wait=active?Math.max(0,3-courtClock):remaining
    if(!active)remaining+=20
    const duration=Math.max(wait,cellLength.get(cell)??.001)
    cellLength.set(cell,duration)
    cellProgress.set(cell,1-wait/duration)
   }
  }
  const laborRatio=activeStep?((t%12)/12):-1
  return {autoOpenCells,autoFetch,elderStampJob,pulses,courtBadges,laborRatio,occupiedCells,cellProgress}
 }
}
