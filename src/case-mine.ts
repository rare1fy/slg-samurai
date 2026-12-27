import * as T from 'three'
import {verticalFovForAspect} from './viewport'
import {daylight} from './engine/edo-scenes/daylight'
import {Carpenter,blue,beam,wood,red,gold,paper,ink,ease,pi} from './engine/edo-scenes/joinery'
import {avenue,gate} from './engine/edo-scenes/landscape'
import {ruin} from './engine/edo-scenes/street'
import {cart,mount} from './engine/edo-scenes/procession'
import {Person,type Role} from './engine/people'
import {group,box} from './engine/kit'
import {BrushFX} from './engine/brush-fx'
import {fire} from './engine/fire'
import {headBubbles,type Callout} from './engine/siege-bubbles'
import {trialLines,type TrialLine} from './trial-lines'
import {speak,stopVoice,prepareVoice,voicePending} from './voice'
import type {MineDisplay,MineHud} from './pxui/mine'
import {fx} from './foley'
import type {CaseState} from './judgment'
import './case-mine.css'

function scenery(scene:T.Scene){
 const town=group(scene),pit=group(scene),hall=group(scene)
 const b=new Carpenter(98)
 b.box(0xb9a57b,0,-.11,0,70,.2,85)
 avenue(b,[0,12],[0,-34],5.6)
 b.at(0,0,0,0,()=>gate(b,true))
 for(const s of [-1,1]){
  for(let j=0;j<6;j++){
   b.at(s*6.1,0,1.8-j*5.55,-s*pi/2,()=>b.house(5.37,4.19,3.4+j%2,0,j%2?red:blue,true))
   b.tree(s*3.8,-j*5.55-.6,1.11,j%2)
  }
 }
 b.flush(town,'赤松町 · 南门')
 b.box(0xc29c75,0,-.15,0,62,.28,68)
 for(let i=-6;i<=6;i++){
  b.ball(0x6b5748,i*2,-.99,-7.24+Math.sin(i),2.77,3.57+Math.cos(i),2.82)
  b.tree(i*2.2,-10.41,1.42,Math.abs(i)%2)
 }
 for(let i=0;i<3;i++){
  b.ball([0x926044,0x694435,0x442e28][i],-4.86,.044+i*.068,-1.62,4.5-i, .096,4.12-i)
 }
 b.fence([-11,0,-4.22],[9,0,-4.22],10)
 for(let i=-6;i<=6;i++)b.box(wood,1.22,.014,i*.62,.81,.04,.12)
 b.flush(pit,'铁山 · 露天矿')
 const fallen=group(pit)
 b.at(0,0,-1.1,0,()=>ruin(b,3.1))
 b.flush(fallen,'倒塌的矿井')
 const lift=group(pit,0,0,-1)
 for(const s of [-1,1]){
  b.box(beam,s*.63,1.78,0,.19,3.56,.32)
  b.bar(wood,[s*1.47,0,0],[s*.63,2.3,0],.14)
 }
 b.box(wood,-.55,3.53,0,4.88,.25,.32)
 b.bar(ink,[-2.48,3.41,0],[-2.48,2.12,0],.034)
 b.house(1.62,1.44,1.4,1,blue,true)
 b.flush(lift,'矿井 · 辘轳')
 const bucket=group(lift,-2.48,2.06,0)
 b.tub(0,0,0);b.flush(bucket,'矿斗')
 const frame=group(pit)
 for(const k of [-1,1]){
  for(const j of [-1,1])b.box(beam,k*1.83,1.62,-1+j*1.63,.13,3.22,.13)
  for(const y of [1.26,2.97]){
   b.box(wood,0,y,-1+1.63*k,3.9,.14,.18)
   b.box(wood,k*1.83,y,-1,.13,.14,3.39)
  }
 }
 b.flush(frame,'木脚手架')
 const flame=new BrushFX(pit,1600)
 // Continue the floor through the foreground and dress the far wall so that
 // the portrait camera never exposes the empty space under the room.
 for(let j=-16;j<=18;j++)b.box(j%2?wood:0x956248,0,-.049,j*.63,17,.09,.624)
 for(let j=-3;j<=3;j++){
  b.box(beam,j*2.1,1.41,-3.51,.16,2.82,.16)
  if(j%2)b.lantern(j*2.1,1.82,-3.14,.2)
 }
 b.box(beam,0,2.62,-3.64,16,.25,.34)
 for(const x of [-3.21,3.21]){
  b.box(beam,x,.04,6.73,3.05,.13,4.94)
  for(let i=0;i<10;i++)b.box(wood,x-1.32+i*.29,.81,4.29,.069,1.52,.076)
  b.box(beam,x,1.58,4.29,3.05,.12,.15)
 }
 b.box(0x41505d,0,.015,7.18,2.55,.025,5.86)
 for(const x of [-1.2,1.2])b.box(gold,x,.036,7.18,.022,.013,5.86)
 b.box(paper,0,1.18,-3.68,14,2.36,.15)
 for(let j=-14;j<=14;j++)b.box(beam,j*.46,1.18,-3.59,.044,2.36,.064)
 b.box(beam,0,2.39,-3.63,14,.16,.18)
 b.box(0x38444e,3,.04,-1.27,3.93,.075,4.42)
 for(let j=0;j<=10;j++)b.box(ink,.99+j*.38,1,.92,.065,2.03,.087)
 for(let j=0;j<10;j++)b.box(ink,.99,1,-3.15+j*.427,.065,2.03,.087)
 for(const y of [.33,1.88])b.box(ink,2.92,y,.92,4.06,.09,.09)
 b.box(beam,-1.36,.78,.67,2.66,.15,1.17)
 for(const x of [-2.4,-.33])b.box(wood,x,.39,.67,.14,.78,.95)
 b.box(paper,-1.34,.88,.72,.69,.045,.44);b.box(red,-.61,.91,.87,.22,.11,.22)
 b.flush(hall,'奉行所 · 羁押间')
 const actor=(parent:T.Group,role:Role)=>new Person(parent,role)
 const lord=actor(hall,'141'),old=actor(hall,'139'),heir=actor(hall,'133-held')
 const miner=actor(pit,'117'),applicant=actor(hall,'117')
 const fighters=([['141',0,4.1],['170',-1.17,4.61],['138',1.23,4.8],['173',2.14,.1],['155',1.91,-1.62],['162',2.85,-1.24]] as const).map(([role,x,z])=>({p:actor(pit,role),x,z}))
 const wagon=cart(pit),horse=mount(pit,g=>group(g))
 const captive=actor(wagon.body,'133-held')
 const target=group(hall,-1.36,.066,1.91)
 // Depth testing keeps the seal on the floor, behind the character's feet.
 const sealTex=new T.TextureLoader().load(new URL('../ui/assets/mono-book.webp',import.meta.url).href)
 sealTex.colorSpace=T.SRGBColorSpace
 const seal=new T.Mesh(new T.PlaneGeometry(.54,.54),new T.MeshBasicMaterial({map:sealTex,transparent:true,depthWrite:false}))
 seal.rotation.x=-Math.PI/2;target.add(seal)
 const corners=[[-1,1],[-1,-1],[1,-1],[1,1]].map(([x,z])=>{
  const marks=[0xffffff,0x96fc44].map(color=>{
   const g=group(target)
   box(g,color,x*.52,0,z*.69,.39,.069,.056)
   box(g,color,x*.69,0,z*.52,.056,.07,.38)
   return g
  })
  return (lit:boolean)=>{marks[0].visible=!lit;marks[1].visible=lit}
 })
 let facing=Math.PI,stride=0
 const trail=Array.from({length:9},()=>box(hall,0xffe195,0,.065,0,.093,.045,.093))
 const spot=[1.65,3.06]
 const people=new Map<number,Person>([[141,lord],[139,old],[133,heir],[117,miner]])
 return {town,pit,hall,people,fighters,flame,spot,dispose(){seal.geometry.dispose();seal.material.dispose();sealTex.dispose()},run(t:number,burning:boolean,depart:number,rebuild:number,working:boolean,hiring:boolean,dx:number,dz:number,stay:number,dt:number,register:boolean){
  if(hall.visible){
   old.pose(-2.41,-.72,1.12,t);lord.pose(-.15,-.68,1.51,t)
   heir.pose(1.96,-.66,-1.41,t);heir.bound()
   applicant.root.visible=false;target.visible=register
   corners.forEach((set,i)=>set(stay*4>i))
   const distance=Math.hypot(spot[0]+1.36,spot[1]-1.91)
   trail.forEach((dot,i)=>{
    const f=(i+1)/10
    dot.visible=register&&distance>.85
    dot.position.set(spot[0]+f*(-1.36-spot[0]),.076,spot[1]+f*(1.91-spot[1]))
    dot.scale.setScalar(1.24+.46*Math.sin(8*t-i))
   })
   if(hiring){
    const distance=Math.hypot(dx,dz),yaw=distance?Math.atan2(dx,dz):stay?Math.PI:facing
    stride+=distance
    facing+=Math.atan2(Math.sin(yaw-facing),Math.cos(yaw-facing))*(1-Math.exp(-18*dt))
    lord.pose(spot[0],spot[1],facing,t,distance?.73:0,0,0,'idle',stride)
    old.pose(-1.36,-.31,0,t,0,.28)
   }
   return
  }
  if(!pit.visible)return
  const travel=depart>=0
  horse.body.visible=wagon.body.visible=travel
  if(travel){
   wagon.move([[0,0,1.6],[2.92,0,12]],depart)
   horse.move([[0,0,4.04],[2.92,0,14.44]],depart)
   captive.pose(0,0,0,t,0,0,.79);captive.bound();captive.kneel(.94)
  }
  for(const {p,x,z} of fighters){
   p.root.visible=burning
   if(burning)p.pose(x,z,z>2?pi:0,t,0,0,.016,'battle')
  }
  flame.begin()
  if(burning)for(let i=0;i<3;i++)fire(flame,-1.04+i*.85,.07,.78-i*.54,t,1.12,i)
  flame.end()
  frame.visible=rebuild>0&&rebuild<5
  frame.position.y=5*(1-ease(0,.51,rebuild))
  fallen.visible=rebuild<4.65;lift.visible=rebuild>=4.65
  lift.scale.y=.025+.975*ease(4.65,5.12,rebuild)
  miner.root.visible=working
  if(working){miner.pose(-1.35,.72,-2.55,t,0,1);bucket.position.y=1.88+.64*Math.sin(t*2.7)}
 }}
}

// Only input boundaries are durable. A previous build without mineStop still
// resumes using its case phase. No pending action is synthesized on load.
export type MineStop='tasks'|'gifts'|'chapter'|'town'|'wreck'|'miner'|'desk'|'hire'|'card'|'dispatch'|'farm'|'slots'|'assigned'|'produce'|'loot'
type Beat=MineStop|'return'|'meeting'|'attack'|'battle'|'cart'|'jail'|'build'|'receipt'|'end'
const automatic:TrialLine[]=['trial_meeting','trial_empty','trial_tough','trial_threat']
const scenes:Partial<Record<Beat,TrialLine[]>>={
 meeting:automatic,attack:['trial_depart'],jail:['trial_caught','trial_reprisal','trial_rebuild'],
 miner:['trial_miner'],dispatch:['trial_assign'],end:['trial_harvest']
}
const saves:Partial<Record<CaseState['phase'],MineStop[]>>={
 scout:['tasks','gifts'],repair:['chapter','town','wreck'],recruit:['miner','desk','hire','card'],
 assign:['dispatch','farm','slots'],collect:['assigned','produce','loot']
}
function resume(t:CaseState):Beat{
 if(t.mineStop&&saves[t.phase]?.includes(t.mineStop))return t.mineStop
 switch(t.phase){
  case 'scout':return t.chapterPaid?'meeting':'return'
  case 'fight':return 'battle'
  case 'repair':return 'cart'
  case 'recruit':return 'desk'
  case 'assign':return 'farm'
  case 'collect':return 'loot'
  default:return 'end'
 }
}
export function mineChapter(host:HTMLElement,t:CaseState,apply:(key:string)=>void,finish:(battle:boolean)=>void,checkpoint:()=>void,display:MineDisplay){
 const layer=document.createElement('div')
 layer.id='mine-chapter';layer.tabIndex=-1
 const canvas=document.createElement('canvas')
 layer.append(canvas);host.append(layer);layer.focus({preventScroll:true})
 const renderer=new T.WebGLRenderer({canvas,antialias:true})
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.shadowMap.enabled=true
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(37,1,.07,100)
 const {sun}=daylight(scene,1024)
 scene.background=new T.Color(0xe1c9ab);scene.fog=new T.Fog(0xdbc4a6,24,65)
 const set=scenery(scene)
 const speech:Callout[]=[]
 const bubbles=headBubbles(canvas,speech,id=>beat==='attack'?set.fighters.find(f=>f.p.role===String(id))?.p:set.people.get(id),3)
 const held=new Set<string>()
 let pointer:{x:number,y:number,id:number}|undefined,dx=0,dz=0,stay=0
 let beat:Beat,age=0,last=0,raf=0,clock=0,w=0,h=0,done=false
 let line:TrialLine|undefined,lineAge=0,index=0,waiting=false
 let transition:{next:Beat,title:string,left:number}|undefined
 const hint=(step:Beat)=>step==='desk'?'招募矿师':step==='farm'?'派遣职人':''
 function releaseInput(){pointer=undefined;held.clear();dx=dz=0}
 function startLine(i:number){
  const list=scenes[beat]!
  index=i;line=list[i];lineAge=0;waiting=false
  layer.dataset.line=line
  const actor=trialLines[line].actor
  speech.splice(0)
  if(beat!=='meeting'&&beat!=='miner')speech.push({step:line,at:age,span:300,actor,bubble:'…',lift:7,dx:0})
  speak('trial',line)
  if(list[i+1])prepareVoice('trial',list[i+1])
 }
 function at(next:Beat){
  releaseInput()
  beat=next;age=0;layer.dataset.beat=beat;line=undefined;waiting=false
  delete layer.dataset.line;delete layer.dataset.ready
  speech.splice(0)
  if(saves[t.phase]?.some(k=>k===beat)&&t.mineStop!==beat){
   t.mineStop=beat as MineStop;checkpoint()
  }
  if(scenes[beat]&&beat!=='meeting')startLine(0)
 }
 function fade(next:Beat){
  transition={next,title:hint(next),left:.56}
  releaseInput()
 }
 function stop(battle:boolean){
  if(done)return
  done=true;cancelAnimationFrame(raf);bubbles.dispose();display(null);stopVoice('trial')
  window.removeEventListener('keydown',key,true);window.removeEventListener('keyup',release,true)
  window.removeEventListener('blur',releaseInput)
  set.dispose();set.flame.dispose()
  scene.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose()})
  sun.shadow.dispose();renderer.dispose();renderer.forceContextLoss();layer.remove()
  finish(battle)
 }
 function advance(){
  if(!line)return
  if(index+1<scenes[beat]!.length){startLine(index+1);return}
  switch(beat){
   case 'meeting':fade('attack');break
   case 'attack':at('battle');break
   case 'jail':at('chapter');break
   case 'miner':fade('desk');break
   case 'dispatch':fade('farm');break
   case 'end':stop(false);break
  }
 }
 function skip(){
  if(beat==='meeting'||beat==='cart'||beat==='jail'||beat==='attack'){
   stopVoice('trial');at(beat==='meeting'?'attack':beat==='cart'?'jail':beat==='jail'?'chapter':'battle')
  }
 }
 function action(id:string){
  if(done||transition||age<.16)return
  if(id==='skip'){skip();return}
  if(line){
   if(id==='next'&&beat!=='meeting'&&lineAge>.32){
    if(voicePending('trial',line))waiting=true
    else advance()
   }
   return
  }
  if(beat==='return'&&id==='tasks'){fx('page');at('tasks')}
  else if(beat==='tasks'&&id==='accept'){apply('chapter');fx('collect');at('gifts')}
  else if(beat==='gifts'&&id==='continue')at('meeting')
  else if(beat==='battle'&&id==='marker'){
   if(t.phase==='scout')apply(t.ruling==='decoy'?'tunnel':'bridge')
   if(t.phase==='fight')stop(true)
  }else if(beat==='chapter'&&id==='accept')at('town')
  else if(beat==='town'&&id==='city')fade('wreck')
  else if(beat==='wreck'&&id==='marker'){fx('hammer');at('build')}
  else if(beat==='hire'&&id==='领取工人')at('receipt')
  else if(beat==='card'&&id==='领取工人'){apply('recruit');fx('recruit');at('dispatch')}
  else if(beat==='farm'&&id==='marker'){fx('page');at('slots')}
  else if(beat==='slots'&&id==='assign'){apply('assign');fx('cardSet');at('assigned')}
  else if(beat==='slots'&&id==='关')at('farm')
  else if(beat==='assigned'&&id==='关'){fx('uiBack');at('produce')}
  else if(beat==='loot'&&id==='marker'){
   delete t.mineStop;apply('collect');fx('collect');at('end')
  }
 }
 function release(e:KeyboardEvent){held.delete(e.key.toLowerCase())}
 function key(e:KeyboardEvent){
  e.stopPropagation()
  if(e.key==='Escape'&&!e.repeat&&!transition)skip()
  else if(beat==='desk')held.add(e.key.toLowerCase())
 }
 layer.onpointerdown=e=>{
  e.stopPropagation()
  if(beat!=='desk'||transition||!e.isPrimary||e.button!==0)return
  pointer={x:e.clientX,y:e.clientY,id:e.pointerId};layer.setPointerCapture(e.pointerId)
 }
 layer.onpointermove=e=>{
  if(!pointer||pointer.id!==e.pointerId)return
  dx=e.clientX-pointer.x;dz=e.clientY-pointer.y
  if(Math.hypot(dx,dz)<9)dx=dz=0
 }
 layer.onpointerup=layer.onpointercancel=layer.onlostpointercapture=e=>{
  e.stopPropagation()
  if(pointer?.id===e.pointerId)releaseInput()
 }
 function cue(dt:number){
  if(transition){
   transition.left-=dt
   if(transition.left<=0){const next=transition.next;transition=undefined;at(next)}
  }else if(line){
   lineAge+=dt
   const ready=!voicePending('trial',line)&&lineAge>.38
   layer.dataset.ready=ready?'yes':'no'
   if(ready&&(waiting||beat==='meeting'&&lineAge>=Math.max(1.8,trialLines[line].zh.length*.13)))advance()
  }else if(beat==='meeting'&&age>=.83)startLine(0)
  else if(beat==='cart'&&age>=2.93)fade('jail')
  else if(beat==='build'&&age>=5.23){fx('buildDone');apply('repair');at('miner')}
  else if(beat==='receipt'&&age>=.36)at('card')
  else if(beat==='produce'&&age>=2.6)at('loot')
 }
 const point=new T.Vector3()
 function project(x:number,y:number,z:number){
  point.set(x,y,z).project(camera)
  return {nx:point.x,ny:point.y}
 }
 function hud():MineHud|null{
  if(transition)return {page:'cut',title:transition.title}
  if(line)return {page:beat,line,next:beat!=='meeting'&&layer.dataset.ready==='yes',skip:beat==='meeting'||beat==='jail'||beat==='attack'}
  switch(beat){
   case 'meeting':return {page:'cut',title:'赤鬼众密议'}
   case 'cart':return {page:'cart',skip:true}
   case 'build':return {page:beat,progress:Math.min(1,age/5)}
   case 'battle':case 'wreck':case 'farm':case 'loot':
    return {page:beat,anchor:project(0,beat==='battle'?1.5:beat==='wreck'?1.6:3.5,-1)}
   case 'desk':return {page:beat,indoor:true,anchor:project(-1.36,2.06,-.31),progress:stay}
   case 'hire':return {page:'铁山招工'}
   case 'card':return {page:'矿师入职'}
   case 'assigned':case 'slots':return {page:'铁山派驻'}
   case 'gifts':return {page:'铁山章赏'}
   case 'receipt':return null
   default:return {page:beat}
  }
 }
 function tick(now:number){
  if(done)return
  raf=requestAnimationFrame(tick)
  if(document.hidden){last=0;releaseInput();return}
  const dt=last?Math.min(.14,(now-last)*.001):0;last=now;age+=dt;clock+=dt
  cue(dt)
  if(done)return
  const width=layer.clientWidth,height=layer.clientHeight
  if(!width||!height)return
  if(w!==width||h!==height){
   w=width;h=height;camera.aspect=w/h;camera.fov=verticalFovForAspect(37,w/h)
   camera.updateProjectionMatrix();renderer.setSize(w,h,false)
  }
  let movedX=0,movedZ=0
  if(beat==='desk'&&!transition){
   if(!pointer){
    dx=+(held.has('arrowright')||held.has('d'))-+(held.has('arrowleft')||held.has('a'))
    dz=+(held.has('arrowdown')||held.has('s'))-+(held.has('arrowup')||held.has('w'))
   }
   const v=dt*3.61/Math.max(1,Math.hypot(dx,dz)),p=set.spot
   movedX=T.MathUtils.clamp(p[0]+v*dx,-3.51,2.51)-p[0]
   movedZ=T.MathUtils.clamp(p[1]+v*dz,1.5,3.59)-p[1]
   p[0]+=movedX;p[1]+=movedZ
   layer.dataset.pos=p.join(',')
   const inside=Math.abs(p[0]+1.36)<=.69&&Math.abs(p[1]-1.91)<=.69
   stay=inside&&!dx&&!dz?Math.min(1,stay+dt):0
   layer.dataset.progress=String(stay)
   if(stay>=1){at('hire');fx('collect')}
  }
  const town=set.town.visible=['return','tasks','gifts','meeting'].includes(beat)
  const hall=set.hall.visible=['jail','chapter','town','desk','hire','receipt','card','dispatch'].includes(beat)
  set.pit.visible=!town&&!hall
  const working=['assigned','produce','loot','end'].includes(beat)
  const built=working||['miner','desk','hire','receipt','card','dispatch','farm','slots'].includes(beat)
  const attack=beat==='attack'||beat==='battle'
  set.run(clock,attack,beat==='cart'?age:-1,beat==='build'?age:built?6:0,working,built,movedX,movedZ,stay,dt,beat==='desk')
  if(town){
   const push=beat==='meeting'?ease(.75,16,age):0
   camera.position.set(5.2-2.3*push,20.6-2*push,24.25-2.8*push)
   camera.lookAt(0,1.2,-4.7-2*push)
  }else if(hall){
   // Frame both the feet and the target from the first frame on a narrow screen.
   const offset=built?set.spot[0]*.53:0,z=built?set.spot[1]*.65:0
   camera.position.set(.14+offset,12.91,10.3+z);camera.lookAt(-.33+offset,.49,.22+z)
  }else if(beat==='cart'){
   const z=2.81+Math.min(2.92,age)*10.4/2.92
   camera.position.set(12.1,14.4,19.2+z)
   camera.lookAt(0,.87,z)
  }else{
   const push=attack?beat==='battle'?1:ease(.35,2.31,age):0
   camera.position.set(7.74-1.04*push,21.26-2.2*push,22.11-1.8*push)
   camera.lookAt(attack?.63:0,.9,attack?.9:-.71)
  }
  camera.updateMatrixWorld();bubbles.draw(camera,line||beat,age,w,h)
  renderer.render(scene,camera)
  display(hud(),action)
 }
 const start=resume(t)
 if(start==='hire'||start==='card'||start==='dispatch'){
  set.spot[0]=-1.36;set.spot[1]=1.91;stay=1
 }
 at(start)
 window.addEventListener('keydown',key,true);window.addEventListener('keyup',release,true)
 window.addEventListener('blur',releaseInput)
 raf=requestAnimationFrame(tick)
}
