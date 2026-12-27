import * as T from 'three'
import {bake,box,cedar,cyl,group,ink,pi,torus} from './kit'
import {interiorKit as f} from './edo-scenes/interior'
import type {Person} from './people'
import type {State} from '../game'
import {cells,posts} from '../design'
import {BrushFX} from './brush-fx'
import type {IdleSignals} from './prison-idle'

const smooth=(a:number,b:number,t:number)=>T.MathUtils.smoothstep(t,a,b)
const goal=new T.Vector3()

// The register sits on the near edge of the counter, within arm's reach.
export function register(root:T.Group){
 const paper=group(root,4.351,1.146,11.289)
 box(paper,f.ivory,0,.014,0,.912,.026,.36,.01)
 for(let i=0;i<5;i++)box(paper,f.ink,-.292+.051*i,.029,0,.016,.004,.206,.002)
 bake(paper)
 const thumb=cyl(paper,0xad3824,.194,.032,.073,.06,.008)
 thumb.scale.z=1.29
 return (a:Person,job:number)=>{
  thumb.visible=job>=2.64
  if(job<2||job>3.06)return
  const settle=smooth(2.02,2.32,job)-smooth(2.91,3.06,job)
  const press=smooth(2.46,2.64,job)-smooth(2.77,2.97,job)
  a.root.rotation.y=pi
  a.plant(.08,-.109,.749-.039*press,.028*settle,.037)
  a.nodes.Torso.rotation.set(.196*settle+.157*press,.178*press,.044*press)
  a.head.rotation.set(.27*settle,-.21*settle,0)
  contact(a,'L',paper,settle,-.288,.101,.106)
  contact(a,'R',paper,settle,.194,.229-.124*press,.073)
 }
}

export function releaseWindow(root:T.Group,a:Person){
 const desk=group(root,-4.911,0,13.374,1.123)
 const stamp=group(desk)
 box(stamp,f.red,0,.055,0,.155,.11,.155,.012)
 cyl(stamp,f.brass,0,.155,0,.046,.135)
 bake(stamp)
 const mark=box(desk,f.red,-.156,.906,-.475,.122,.006,.124,.004)
 const x=desk.position.x-.991*Math.sin(1.123),z=desk.position.z-.991*Math.cos(1.123)
 return (t:number,sitting:boolean,job:number)=>{
  const pick=smooth(.17,.66,job)-smooth(2.23,2.68,job)
  const hit=smooth(1.52,1.76,job)-smooth(1.96,2.2,job)
  stamp.position.set(-.443+.287*pick,.905+.193*pick*(1-hit),-.485+.01*pick)
  mark.visible=job>=1.76
  if(!sitting)return
  a.root.visible=true
  a.pose(x,z,1.123,t,0,0,.029)
  a.plant(.267,.273,.527,0,.025)
  const glance=smooth(.4,.97,Math.sin(t*1.39))*(1-pick)
  a.nodes.Torso.rotation.set(.291+.14*hit-.131*glance,-.09+.19*pick,.023*Math.sin(t*2))
  a.head.rotation.set(.148-.51*glance-.093*pick,.17*Math.sin(t*2.17),0)
  a.reach('L',goal.set(.212,.985,-.481),desk)
  a.reach('R',goal.set(0,.149,0),stamp)
 }
}

// Blend into a two-handed contact without moving the player's saved position.
// Both the object and the wrists use the same hinge throughout the stroke.
function contact(a:Person,side:'L'|'R',space:T.Object3D,k:number,x:number,y:number,z:number){
 if(!k)return
 const p=space.worldToLocal(a.grip[side].getWorldPosition(goal))
 p.set(p.x+(x-p.x)*k,p.y+(y-p.y)*k,p.z+(z-p.z)*k)
 a.reach(side,p,space)
}

function pipe(root:T.Group){
 // Mounted along Cell 1's north partition wall (z=2.76), >2.4m clear of the z=5.24 doorway kick-in lane!
 const joint=group(root,-2.85,1.02,2.76)
 const stem=group(joint)
 cyl(stem,0xad8b41,-1.15,0,0,.11,3.15,.11,10).rotation.z=pi/2
 for(const x of [-2.42,-1.45,-.55,.32]){
  cyl(stem,0x696234,x,0,0,.126,.068).rotation.z=pi/2
  cyl(stem,0xe7c47c,x+.024,0,0,.129,.014).rotation.z=pi/2
 }
 for(const x of [-1.9,.22]){
  box(stem,cedar,x,-.52,0,.128,.96,.128)
  box(stem,ink,x,-.16,0,.145,.088,.29)
 }
 bake(stem)
 // 4 distinct visual states: intact (clean bamboo), leaking (visible dark crack), patched (rope wrap), repaired (fresh brass collar)
 const crack=box(joint,0x2c1e1a,0,.04,.095,.22,.038,.035)
 crack.rotation.z=.18;crack.visible=false
 const collar=cyl(joint,0xcda357,0,0,0,.128,.32,.128,10)
 collar.rotation.z=pi/2;collar.visible=false
 const windings=Array.from({length:7},(_,i)=>{
  const w=torus(joint,i%2?0xcf9756:0xf0c887,-.135+i*.045,0,0,.128,.023)
  w.rotation.y=pi/2
  return w
 })
 return (fx:BrushFX,burst:boolean,patched:boolean,repaired:boolean,t:number,fix:number,wetness:number)=>{
  // Permanent Cell 1 wall conduit from Step 0, clear of all doorway/kick trajectories
  joint.visible=true
  crack.visible=burst&&!patched&&!repaired
  collar.visible=repaired
  windings.forEach((loop,j)=>loop.visible=!repaired&&(patched||burst&&fix>(j+1)/8))
  if(wetness<=0)return
  const x=joint.position.x,y=joint.position.y,z=joint.position.z
  const pressure=burst&&!patched?1-smooth(.15,.89,fix):0
  const poolX=x-.42,poolZ=z+1.18,wetScale=.55+.45*wetness
  for(let i=0;i<4;i++){
   const dx=.62*Math.cos(i*4)*wetScale,dz=.44*Math.sin(i*4)*wetScale
   fx.wash(poolX+dx,.087,poolZ+dz,.92*wetScale,.74*wetScale,0x293543,.62*wetness,i,0,.74)
   fx.wash(poolX+dx,.091,poolZ+dz,.85*wetScale,.68*wetScale,0x6eafa9,.58*wetness,i,0,.62)
   fx.arc(poolX+dx,.097,poolZ+dz,.62*wetScale,.04,i*2.3,.94,0xb4e8de,.65*wetness)
  }
  if(pressure<=0)return
  const len=1.18*pressure
  for(let j=0;j<3;j++){
   fx.ribbon(24,x,y+.04,z+.10,j?0xeafffd:0x87ccd6,j?0x8ed6e4:0x337895,(u,p)=>{
    const wave=Math.sin(t*19-15*u+j*2.17)
    p.set(x-.42*u+.033*j*u*wave,y+.05+.017*j+2.15*pressure*u*(1-u)-.96*u*u,
      z+.10+u*len+(.048+j*.054)*u*u*wave)
    return (j?.021:.078)*pressure*(1+.24*wave)*(1-u**6)
   },.92*pressure)
  }
  for(let i=0;i<21;i++){
   const u=(t*1.54+i/21)%1
   const dz=.12+u*len,dx=-.42*u+Math.sin(i*5.7+t*3)*u*u*.32
   const py=y+.06+(.82+.087*Math.cos(i*4))*pressure*u*(1-u)*2.8-.95*u*u
   const vy=2.15*pressure*(1-2*u)-1.9*u
   fx.stroke(x+dx,py+.034,z+dz,-.025*len,.058*vy,.058*len,.023*pressure,0xffffff,0xc4fffa,.87)
   const v=(u*2)%1,rad=(.12+.46*v)*pressure
   const a=i*2.4
   fx.stroke(poolX+rad*Math.cos(a),.12+v*(1-v)*1.32*pressure,poolZ+rad*Math.sin(a),
      .043*Math.cos(a),.12*(1-2*v),.054*Math.sin(a),.033,0xf0ffff,0x7dced5,pressure*(1-v*v))
  }
  for(let j=0;j<3;j++){
   const u=(t*1.72+j/3)%1
   fx.arc(poolX,.104,poolZ,.14+u*.72,.08*(1-u),j*3.1,4.56,0xe0fffa,pressure*(1-u))
  }
 }
}

function exchange(fx:BrushFX,x:number,z:number,elapsed:number){
 if(elapsed<0||elapsed>.84)return
 const u=elapsed/.84
 const r=.25+.82*(1-(1-u)**4)
 for(let j=0;j<3;j++)fx.arc(x,.14,z,r*(1+j*.076),.156*(1-u),j*2.11+u,1.92,0xffe39b,1-u)
 for(let j=0;j<14;j++){
  const v=u*(1+.1*(j%4)),dir=j*2.4
  if(v>=1)continue
  const d=.39+(.56+j*.026)*(1-(1-v)**3)
  fx.stroke(x+d*Math.sin(dir),.2+v*(1-v)*(4.4+j*.28),z+d*Math.cos(dir),
   .107*Math.sin(8*v+j),.199*Math.cos(11*v+j),.12*Math.sin(dir),.05,
   j%3?0xffedb5:0xc14926,j%3?0xd99943:0x912d26,1-v**3)
 }
}

export function prisonActions(root:T.Group,lord:Person){
 const fx=new BrushFX(root,2850)
 const drawPipe=pipe(root)
 const bursts:{x:number,z:number,r:number,age:number,accent:number}[]=[]
 let lastCells=-1,lastStep=-1,lastPrisonLv=-1,lastGuards=-1
 const spawnBurst=(x:number,z:number,r=2.8,accent=0xffd86b)=>{bursts.push({x,z,r,age:0,accent})}
 const lever=group(root,2.14,1.016,-20.116)
 lever.name='工坊铜闩'
 cyl(lever,f.brass,0,.29,0,.058,.58)
 box(lever,f.red,0,.58,0,.46,.119,.111)
 for(const s of [-1,1])cyl(lever,f.brass,.22*s,.58,0,.081,.053).rotation.z=pi/2
 bake(lever)
 const broom=group(lord.grip.R)
 cyl(broom,0x805430,0,.11,0,.029,1.45)
 for(let i=-4;i<=4;i++){
  box(broom,i%2?0xe3b361:0xae743c,i*.053,-.704,0,.061,.365,.077,.018).rotation.z=i*.052
 }
 box(broom,0x793e23,0,-.598,0,.46,.086,.104)
 bake(broom)
 return (s:State,t:number,dt:number,age:number,working:boolean,newlyLoaded=false,idlePulses?:IdleSignals['pulses'])=>{
  const {step:i,workTime:job}=s
  if(newlyLoaded||lastStep<0){
   bursts.length=0
   lastCells=s.cells;lastStep=i;lastPrisonLv=s.levels.prison;lastGuards=s.guards
  }else{
   // Live room unlocks & upgrades trigger Sheriff-Wars celebration bursts
   if(s.cells>lastCells){
    for(let j=lastCells;j<Math.min(s.cells,cells.length);j++){
     const [cx,cz]=posts[cells[j]].at
     spawnBurst(cx,cz,2.85,0xffdc70)
    }
   }
   if(s.levels.prison>lastPrisonLv){
    const [cx,cz]=posts.cell.at
    spawnBurst(cx,cz,3.3,0xffe488)
   }
   if(lastStep<10&&i>=10)spawnBurst(-6.52,-17.02,3.1,0xffdc70)
   if(lastStep<27&&i>=27)spawnBurst(6.52,-17.02,3.1,0xffdc70)
   if(lastStep<12&&i>=12)spawnBurst(0,-20.8,2.5,0xffe69c)
   if(s.guards>lastGuards&&i<28){
    // Steps 3 (Soji) & 7 (Chiyo) live hire recruit burst
    spawnBurst(2.34,23.2,1.65,0x8be8d8)
   }
   lastCells=s.cells;lastStep=i;lastPrisonLv=s.levels.prison;lastGuards=s.guards
  }
  fx.begin()
  const nearPipe=Math.hypot(s.pos[0]+2.236,s.pos[1]-4.2)<3.2
  const pulling=i===11&&working,repair=i===15&&working&&nearPipe
  const pull=i>=12?1:i===11?smooth(.46,1.37,Math.max(job,s.leverTime)):0
  lever.rotation.x=.66+1.86*pull
  const fix=i>=16?1:i===15?job/1.5:0
  const broken=i===15&&(s.dialogue!=='15'||s.line>0&&s.beatTime>=1)
  const patched=i>=16&&i<22,repaired=i>=22
  const wetness=broken?1:patched?Math.max(.25,1-(i-16)*.14):0
  drawPipe(fx,broken,patched,repaired,t,fix,wetness)
  const release=(i===12||i===16&&nearPipe)&&age<.38
  if(pulling||repair||release){
   const latch=pulling||i===12
   const u=release?1-smooth(.03,.38,age):latch?smooth(0,.389,job):smooth(.15,.48,job)
   const grip=release?1-smooth(0,.14,age):smooth(.26,.458,job)
   const [x,z]=s.pos,tx=latch?2.12:-2.82,tz=latch?-19.176:3.38
   const yaw=latch?pi:pi,turn=lord.root.rotation.y
   const delta=Math.atan2(Math.sin(yaw-turn),Math.cos(yaw-turn))
   lord.pose(x+(tx-x)*u,z+(tz-z)*u,turn+delta*u,t,u<.97?.71:0,0,.056)
   if(latch){
    lord.plant(.115,-.1,.745-.26*pull*u,.058*grip,.072)
    lord.nodes.Torso.rotation.set((.245-.21*Math.sin(pi*pull)+.298*pull)*grip,.059*Math.sin(pi*pull),0)
    lord.head.rotation.x=(-.39+.57*pull)*grip
    contact(lord,'R',lever,grip,.216,.58,0)
    contact(lord,'L',lever,grip,-.216,.58,0)
   }else{
    const twist=Math.sin(fix*6*pi),press=.5-.5*Math.cos(fix*6*pi)
    lord.plant(.136,-.16,.75-(.162+.082*press)*grip,.039*grip,.054)
    lord.nodes.Torso.rotation.set(.32*grip,.15*twist*grip,-.07*twist*grip)
    lord.head.rotation.x=.08*grip
    contact(lord,'L',root,grip,-2.96,1.08,2.85)
    contact(lord,'R',root,grip,-2.76+.14*fix,1.02+.14*Math.cos(fix*6*pi),2.86-.06*twist)
   }
  }
  const sweeping=working&&[3,7,9,22,23,24,25,26].includes(i)&&!s.deposit.short
  broom.visible=sweeping
  if(sweeping){
   const beat=s.deposit.dwell*1.57%1
   const push=smooth(.12,.52,beat)-smooth(.58,1,beat)
   const lift=.14*Math.sin(pi*smooth(.57,1,beat))
   lord.plant(.115,-.133,.714-.047*push,.045*push,.055)
   lord.nodes.Torso.rotation.set(.26+.149*push,.34*push-.21,-.043)
   lord.head.rotation.x=.095
   const scale=lord.root.scale.x
   lord.reach('R',goal.set(-.34+.29*push,.735+lift,.398+.143*push),lord.root)
   broom.rotation.set(-.544,0,-.28+.376*push)
   lord.reach('L',goal.set(0,.412,0),broom)
   const edge=root.worldToLocal(broom.localToWorld(goal.set(0,-.865,0)))
   if(beat>.15&&beat<.62)fx.dust(edge.x,.095,edge.z,(beat-.15)*1.39,.49*scale)
  }
  if(working&&(i===4||i===8)&&s.leg===1)exchange(fx,4.351,11.92,job-2)
  if(working&&i===17&&s.leg===1)exchange(fx,-3.38,13.48,job-2)
  if(i===22)fx.dust(-3.15,.12,5.1,age,1.17)
  if(i===12&&age<.41){
   for(let j=0;j<11;j++){
    const u=age/.41,a=j*2.39,dx=Math.cos(a),dy=Math.sin(a),r=.12+.47*(1-(1-u)**3)
    fx.stroke(2.041+dx*r,1.016+dy*r-u*u*.47,-20.01+.19*u,dx*.21,dy*.21,.02,.04,0xfff4bb,0xe38834,1-u)
   }
  }
  for(let k=bursts.length-1;k>=0;k--){
   const b=bursts[k]
   fx.upgradeBurst(b.x,.08,b.z,b.age,b.r,b.accent)
   b.age+=dt
   if(b.age>=1.18)bursts.splice(k,1)
  }
  if(idlePulses){
   for(const p of idlePulses){
    if(p.kind==='recruit')fx.upgradeBurst(p.x,.08,p.z,p.age,1.55,0x8be8d8)
    else exchange(fx,p.x,p.z,p.age)
   }
  }
  fx.end()
 }
}
