import * as T from 'three'
import {bake,box,cedar,cyl,group,ink,pi,torus} from './kit'
import {interiorKit as f} from './edo-scenes/interior'
import type {Person} from './people'
import type {State} from '../game'
import {BrushFX} from './brush-fx'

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
 const joint=group(root,-2.81,.875,5.19)
 const stem=group(joint)
 cyl(stem,0xad8b41,0,0,-1.08,.115,2.94,.115,10).rotation.x=pi/2
 for(const z of [-2.09,-1.12,-.38,.326]){
  cyl(stem,0x696234,0,0,z,.131,.071).rotation.x=pi/2
  cyl(stem,0xe7c47c,0,0,z+.025,.134,.014).rotation.x=pi/2
 }
 for(const z of [-1.61,.277]){
  box(stem,cedar,0,-.46,z,.137,.777,.128)
  box(stem,ink,0,-.158,z,.337,.088,.146)
 }
 box(stem,0x392d28,-.09,.071,-.046,.036,.03,.21).rotation.y=.132
 bake(stem)
 const windings=Array.from({length:7},(_,i)=>torus(joint,i%2?0xcf9756:0xf0c887,0,0,-.137+i*.04,.133,.024))
 return (fx:BrushFX,burst:boolean,done:boolean,t:number,fix:number)=>{
  joint.visible=burst||done
  windings.forEach((loop,j)=>loop.visible=done||fix>(j+1)/8)
  if(!joint.visible)return
  const x=joint.position.x,y=joint.position.y,z=joint.position.z
  const pressure=1-smooth(.15,.89,fix)
  const poolX=x-1.34,poolZ=z+.22
  // Dark wet edges, pooled sky reflection and thin, broken highlights.
  for(let i=0;i<4;i++){
   const dx=.76*Math.cos(i*4),dz=.53*Math.sin(i*4)
   fx.wash(poolX+dx,.087,poolZ+dz,1.07,.87,0x293543,.67,i,0,.74)
   fx.wash(poolX+dx,.091,poolZ+dz,1,.8,0x6eafa9,.67,i,0,.62)
   fx.arc(poolX+dx,.097,poolZ+dz,.73,.044,i*2.3,.94,0xb4e8de,.7)
  }
  if(done||pressure<=0)return
  const len=1.34*pressure
  for(let j=0;j<3;j++){
   fx.ribbon(24,x-.101,y+.069,z,j?0xeafffd:0x87ccd6,j?0x8ed6e4:0x337895,(u,p)=>{
    const wave=Math.sin(t*19-15*u+j*2.17)
    p.set(x-.103-u*len+.033*j*u*wave,y+.072+.017*j+2.61*pressure*u*(1-u)-.84*u*u,
      z+.21*u+.036*j+(.048+j*.054)*u*u*wave)
    return (j?.021:.082)*pressure*(1+.24*wave)*(1-u**6)
   },.92*pressure)
  }
  for(let i=0;i<21;i++){
   const u=(t*1.54+i/21)%1
   const dx=.14+u*len,dz=.21*u+Math.sin(i*5.7+t*3)*u*u*.36
   const py=y+.08+(.87+.087*Math.cos(i*4))*pressure*u*(1-u)*3-.85*u*u
   const vy=2.61*pressure*(1-2*u)-1.7*u
   fx.stroke(x-dx,py+.034,z+dz,-.061*len,.061*vy,.016,.023*pressure,0xffffff,0xc4fffa,.87)
   const v=(u*2)%1,rad=(.132+.53*v)*pressure
   const a=i*2.4
   fx.stroke(x-.14-len+rad*Math.cos(a),.12+v*(1-v)*1.44*pressure,poolZ+rad*Math.sin(a),
      .043*Math.cos(a),.12*(1-2*v),.054*Math.sin(a),.033,0xf0ffff,0x7dced5,pressure*(1-v*v))
  }
  for(let j=0;j<3;j++){
   const u=(t*1.72+j/3)%1
   fx.arc(x-.14-len,.104,poolZ,.14+u*.83,.084*(1-u),j*3.1,4.56,0xe0fffa,pressure*(1-u))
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
 const fx=new BrushFX(root,1140)
 const drawPipe=pipe(root)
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
 return (s:State,t:number,age:number,working:boolean)=>{
  const {step:i,workTime:job}=s
  fx.begin()
  const nearPipe=Math.hypot(s.pos[0]+2.236,s.pos[1]-5.19)<2
  const pulling=i===11&&working,repair=i===15&&working&&nearPipe
  const pull=i>=12?1:i===11?smooth(.46,1.37,Math.max(job,s.leverTime)):0
  lever.rotation.x=.66+1.86*pull
  const fix=i>=16?1:i===15?job/1.5:0
  const broken=i===15&&(s.dialogue!=='15'||s.line>0&&s.beatTime>=1)
  drawPipe(fx,broken,i>15&&i<22,t,fix)
  const release=(i===12||i===16&&nearPipe)&&age<.38
  if(pulling||repair||release){
   const latch=pulling||i===12
   const u=release?1-smooth(.03,.38,age):latch?smooth(0,.389,job):smooth(.15,.48,job)
   const grip=release?1-smooth(0,.14,age):smooth(.26,.458,job)
   const [x,z]=s.pos,tx=latch?2.12:-2.236,tz=latch?-19.176:5.19
   const yaw=latch?pi:-pi/2,turn=lord.root.rotation.y
   const delta=Math.atan2(Math.sin(yaw-turn),Math.cos(yaw-turn))
   lord.pose(x+(tx-x)*u,z+(tz-z)*u,turn+delta*u,t,u<.97?.71:0,0,.056)
   if(latch){
    lord.plant(.115,-.1,.745-.26*pull*u,.058*grip,.072)
    lord.nodes.Torso.rotation.set((.245-.21*Math.sin(pi*pull)+.298*pull)*grip,.059*Math.sin(pi*pull),0)
    lord.head.rotation.x=(-.39+.57*pull)*grip
    contact(lord,'R',lever,grip,.16,.58,0)
    contact(lord,'L',lever,grip,-.16,.58,0)
   }else{
    const twist=Math.sin(fix*6*pi),press=.5-.5*Math.cos(fix*6*pi)
    lord.plant(.136,-.16,.75-(.162+.082*press)*grip,.039*grip,.054)
    lord.nodes.Torso.rotation.set(.358*grip,.162*twist*grip,-.082*twist*grip)
    lord.head.rotation.x=.091*grip
    contact(lord,'L',root,grip,-2.74,.994,5.392)
    contact(lord,'R',root,grip,-2.695-.083*twist,.863+.178*Math.cos(fix*6*pi),4.994+.174*fix)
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
  fx.end()
 }
}
