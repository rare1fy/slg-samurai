import * as T from 'three'
import {frameGate,adjustScene} from './engine/frame-budget'
import {ease,pi} from './engine/edo-scenes/joinery'
import {cart,mount} from './engine/edo-scenes/procession'
import {Person} from './engine/people'
import {group,box} from './engine/kit'
import {BrushFX} from './engine/brush-fx'
import {fire} from './engine/fire'
import {headBubbles,type Callout} from './engine/siege-bubbles'
import {trialLines,type TrialLine} from './trial-lines'
import {speak,stopVoice,prepareVoice,voiceClock,voicePending} from './voice'
import {aperture} from './articulation'
import type {MineDisplay,MineHud} from './pxui/mine'
import {fx,prepareFx} from './foley'
import {soundEffect,stopEffect} from './mix'
import {mineBlow} from './early-sounds'
import type {CaseState} from './judgment'
import type {State} from './game'
import type {CaseFrame,View} from './view'
import {buildings} from './campaign'
import {cityAt} from './city-plan'
import {posts,lots,type Point} from './design'
import {slidePlayer} from './path'
import {startDefenseClock} from './field-status'
import {mineBuildSeconds,mineElapsed,mineLine,rememberMine,resumeMine,type MineBeat as Beat} from './mine-progress'
export {savedMineStop,type MineStop} from './mine-progress'
import './case-mine.css'

const iron=buildings[0].at,desk=posts.claim.gate
const isDesk=(beat:Beat)=>['desk','hire','receipt','card','dispatch'].includes(beat)
const isOffice=(beat:Beat)=>['jail','chapter','rebuildPlan','town'].includes(beat)
const isTown=(beat:Beat)=>['return','tasks','gifts'].includes(beat)
const lineupTime=1.12

// Props live on the campaign's parcel. Only the actors and effects of this
// chapter come and go. The buildings, workers, lighting and camera are shared.
function scenery(view:View){
 const pit=group(view.root.city,iron[0],.09,iron[1],-pi/4)
 pit.scale.setScalar(.62)
 const hall=group(view.root.prison)
 const flame=new BrushFX(pit,1600)
 const party=([['141',0,6.44],['170',1.56,7.18],['138',-1.58,7.07],
  ['173',3.68,-.1],['155',2.45,-1.68],['162',4.73,-1.53]] as const).map(([role,x,z],i)=>({p:new Person(pit,role,1,i*.37),x,z}))
 // The cross street at the north side of the keep runs east to west.
 const scout=new Person(pit,'165',1,.61)
 // The attackers confer on the approach to the parcel they will burn.
 // Keep all four speakers clear of the pit, the wagons and the defenders.
 const raiders=[
  {p:party[4].p,x:-1.58,z:4.93},{p:party[5].p,x:-.67,z:3.61},
  {p:scout,x:.89,z:3.53},{p:party[3].p,x:1.81,z:5.06}
 ]
 const road=group(view.root.city,iron[0],.057,cityAt(42.21,-21)[1],-pi/2)
 road.scale.setScalar(.51)
 const wagon=cart(road),horse=mount(road,g=>group(g))
 const captive=new Person(wagon.body,'133-held')
 const people=new Map<number,Person>()
 const applicant=new Person(hall,'117',.92)
 const target=group(hall,desk[0],.127,desk[1])
 const sealTex=new T.TextureLoader().load(new URL('../ui/assets/mono-book.webp',import.meta.url).href)
 sealTex.colorSpace=T.SRGBColorSpace
 const seal=new T.Mesh(new T.PlaneGeometry(.58,.58),new T.MeshBasicMaterial({map:sealTex,transparent:true,depthWrite:false}))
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
 const geo=new T.CircleGeometry(.06,12).rotateX(-pi/2)
 const mat=new T.MeshBasicMaterial({color:0xfff9e9,toneMapped:false})
 const dots=new T.InstancedMesh(geo,mat,32),pose=new T.Matrix4()
 dots.frustumCulled=false;hall.add(dots)
 const spot:Point=[posts.lobby.gate[0],17.97]
 function inside(t:number,beat:Beat,stay:number):CaseFrame['stage']{
  return (lord,elder,heir)=>{
   people.set(141,lord);people.set(139,elder);people.set(133,heir)
   const hire=isDesk(beat)
   if(hire){
    applicant.root.visible=true
    applicant.pose(-5.465,16.194,.61,t,0,0,.094)
    if(stay>0){
     lord.root.rotation.y=-1.56
     lord.bow(.5*Math.sin(stay*pi))
    }
   }else{
    applicant.root.visible=false
    lord.root.rotation.y=1.49
    elder.root.visible=true
    elder.pose(12.45,19.07,1.38,t,0,0,.073)
    heir.root.visible=true
    heir.pose(17.1,19.32,-1.45,t,0,0,.082,'angry');heir.bound()
   }
   target.visible=beat==='desk'
   const distance=Math.hypot(spot[0]-desk[0],spot[1]-desk[1])
   corners.forEach((set,i)=>set(stay*4>i))
   dots.count=0
   if(target.visible){
    for(let d=.48;d<distance-.78;d+=.32){
     const f=d/distance
     dots.setMatrixAt(dots.count++,pose.makeTranslation(spot[0]+f*(desk[0]-spot[0]),.119,spot[1]+f*(desk[1]-spot[1])))
    }
    dots.instanceMatrix.needsUpdate=true
   }
  }
 }
 function stage(beat:Beat,t:number,age:number,stay:number,speaker?:number,speakingFor=0,speakingCue?:string):CaseFrame{
  const burn=beat==='attack'||beat==='lineup'||beat==='battle',travel=beat==='cart'
  hall.visible=isOffice(beat)||isDesk(beat)
  const meeting=beat==='meeting'
  pit.visible=burn||travel||meeting
  scout.root.visible=meeting
  road.visible=travel
  if(hall.visible)return {
   at:isDesk(beat)?[spot[0]*.75+desk[0]*.25,spot[1]]:[14.54,21.35],
   scale:1,stage:inside(t,beat,stay)
  }
  if(isTown(beat)){
   const [x,z]=lots.prison.at
   return {at:[x-.95,z+1.5],scale:1.16}
  }
  if(meeting){
   for(const {p} of party)p.root.visible=false
   const lead=raiders.find(({p})=>Number(p.role)===speaker)
   for(const {p,x,z} of raiders){
    p.root.visible=true
    people.set(Number(p.role),p)
    const speaking=lead?.p===p
    const face=Math.atan2(-x,5.46-z)
    p.pose(x,z,face,t,0,0,.016,speaking?'talk':'idle')
    if(speaking)p.reply(speakingFor,speakingCue?aperture(speakingCue,voiceClock(speakingCue,'trial')):undefined)
    else if(lead)p.head.rotation.y+=Math.sin(Math.atan2(lead.x-x,lead.z-z)-face)*.53*ease(0,.36,speakingFor)
   }
   const offset=3.72-.30*ease(0,3.6,age)
   return {at:[iron[0]-offset,iron[1]+offset],scale:.57-.05*ease(0,3.6,age)}
  }
  if(pit.visible){
   wagon.body.visible=horse.body.visible=travel
   if(travel){
    wagon.move([[0,0,-1.23],[2.92,0,9.17]],age)
    horse.move([[0,0,1.21],[2.92,0,11.61]],age)
    captive.pose(0,0,0,t,0,0,.9);captive.bound();captive.kneel(.94)
   }
   const form=beat==='attack'?0:beat==='lineup'?ease(.06,.89,age):1
   for(const [i,{p,x,z}] of party.entries()){
    people.set(Number(p.role),p)
    p.root.visible=burn||i>3
    if(!p.root.visible)continue
    const arriving=i<3,walk=arriving&&form>0&&form<1
    const step=arriving?1.53*(1-form):0
    const yaw=arriving?pi-.32:-.47
    p.pose(x,z+step,yaw,t,+walk,0,.016,travel?'hurt':'battle',arriving?1.53*form:0)
    if(travel)p.kneel(.86)
   }
   flame.begin()
   if(burn)for(let i=0;i<3;i++)fire(flame,-.55+i*.99,.07,1.23-i*.77,t,1.19,i)
   flame.end()
  }
  const push=beat==='attack'?0:beat==='lineup'?ease(0,lineupTime,age):1
  const follow=travel?Math.min(2.92,age)*1.27:0
  const offset=burn?4.75-2.39*push:2.28
  return {
   at:[iron[0]-offset-follow,iron[1]+offset],scale:burn?1.18:travel?1.27:1.1,
   repair:beat==='build'?Math.min(1,age/5):undefined
  }
 }
 return {stage,people,spot,dispose(){
  pit.removeFromParent();hall.removeFromParent();road.removeFromParent()
  flame.dispose();dots.dispose();geo.dispose();mat.dispose()
  seal.geometry.dispose();seal.material.dispose();sealTex.dispose()
  for(const root of [pit,hall,road])root.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose()})
 }}
}

const automatic:TrialLine[]=['trial_meeting','trial_empty','trial_tough','trial_threat']
const scenes:Partial<Record<Beat,TrialLine[]>>={
 meeting:automatic,attack:['trial_stand'],jail:['trial_caught','trial_reprisal','trial_rebuild'],
 rebuildPlan:['trial_rebuild'],
 miner:['trial_miner'],dispatch:['trial_assign'],end:['trial_harvest']
}
export function mineChapter(host:HTMLElement,t:CaseState,apply:(key:string)=>void,finish:(battle:boolean)=>void,checkpoint:()=>void,display:MineDisplay,view:View,game:State){
 const start=resumeMine(t)
 if(start==='formation'){finish(true);return}
 const layer=document.createElement('div')
 layer.id='mine-chapter';layer.tabIndex=-1
 // This transparent host captures input only. The game renderer and scene
 // remain alive underneath, including district workers and the release desk.
 const anchor=document.createElement('span')
 layer.append(anchor);host.append(layer);layer.focus({preventScroll:true})
 const set=scenery(view)
 const speech:Callout[]=[]
 let miner:T.Object3D|undefined
 const bubbles=headBubbles(anchor,speech,id=>{
  if(id!==117)return set.people.get(id)
  // The actual worker is only created once his assignment has been saved.
  miner??=view.root.city.getObjectByName('铁山招工·井助')
  return miner?{head:miner,root:miner}:undefined
 },3)
 const [mx,mz]=iron
 const office:Point=[13.87,19.17]
 let camera:T.Camera=view.camera
 const held=new Set<string>()
 let pointer:{x:number,y:number,id:number}|undefined,dx=0,dz=0,stay=0
 let reading=false
 let beat:Beat,age=0,last=0,raf=0,clock=0,w=0,h=0,done=false
 let line:TrialLine|undefined,lineAge=0,index=0,waiting=false
 let transition:{next:Beat,left:number}|undefined
 const covered=()=>!!host.querySelector('#mine-wipe:not([hidden])')
 function releaseInput(){pointer=undefined;held.clear();dx=dz=0}
 // Both halves use the existing take and actor. The chapter interrupts the
 // scene at a sentence boundary, so each half has its own natural media end.
 const take=(id:TrialLine)=>id==='trial_rebuild'?(beat==='rebuildPlan'?'trial_rebuild_plan':'trial_rebuild_declare'):id
 function startLine(i:number){
  const list=scenes[beat]!
  index=i;line=list[i];lineAge=0;waiting=false
  if(rememberMine(t,beat,i))checkpoint()
  // Reset the arrow with the line. Input can change speakers between two
  // animation frames, before cue() has sampled the next recording.
  layer.dataset.ready='no'
  layer.dataset.line=line
  const actor=trialLines[line].actor
  speech.splice(0)
  if(beat!=='miner')speech.push({step:line,at:age,span:300,actor,bubble:'…',lift:7,dx:0})
  speak('trial',take(line))
  if(list[i+1])prepareVoice('trial',take(list[i+1]))
  else if(beat==='jail')prepareVoice('trial','trial_rebuild_plan')
 }
 function at(next:Beat,initialLine=0,elapsed=0){
  releaseInput()
  if(beat==='cart'){stopEffect('wheels');stopEffect('hooves')}
  if(next==='attack')prepareFx(['armorHit','plank'])
  if(next==='wreck'||next==='build')prepareFx(['hammer','plank','buildDone'])
  if(next==='desk')prepareFx(['collect','cardLift','recruit'])
  if(next==='farm'||next==='assigned')prepareFx(['cardSet','iron','collect'])
  beat=next;age=elapsed;layer.dataset.beat=beat;line=undefined;waiting=false
  delete layer.dataset.line;delete layer.dataset.ready
  speech.splice(0)
  if(beat==='chapter')startDefenseClock(t)
  if(rememberMine(t,beat,initialLine,elapsed))checkpoint()
  if(scenes[beat]&&(beat!=='meeting'||initialLine))startLine(initialLine)
 }
 function fade(next:Beat){
  if(beat==='cart'){stopEffect('wheels');stopEffect('hooves')}
  if(rememberMine(t,next))checkpoint()
  transition={next,left:.68}
  releaseInput()
 }
 function stop(battle:boolean){
  if(done)return
  done=true;cancelAnimationFrame(raf);bubbles.dispose();display(null);stopVoice('trial')
  window.removeEventListener('keydown',key,true);window.removeEventListener('keyup',release,true)
  window.removeEventListener('blur',releaseInput)
  window.removeEventListener('pagehide',saveBuild)
  document.removeEventListener('visibilitychange',saveBuild)
  set.dispose()
  layer.remove()
  finish(battle)
 }
 function advance(){
  if(!line)return
  if(index+1<scenes[beat]!.length){startLine(index+1);return}
  switch(beat){
   case 'meeting':fade('attack');break
   case 'attack':at('lineup');break
   case 'jail':at('chapter');break
   case 'rebuildPlan':fade('wreck');break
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
  if(done||transition||covered()||age<.16)return
  if(reading){if(id==='accept'){reading=false;fx('uiBack')}return}
  if(id==='围剿进度'&&['town','wreck','desk','farm','loot'].includes(beat)){
   releaseInput();reading=true;fx('page');return
  }
  if(id==='skip'){skip();return}
  if(line){
   if(id==='next'&&beat!=='meeting'&&lineAge>.32){
    if(voicePending('trial',take(line)))waiting=true
    else advance()
   }
   return
  }
  if(beat==='return'&&id==='tasks'){fx('page');at('tasks')}
  else if(beat==='tasks'&&id==='accept'){
   apply('chapter')
   if(t.chapterPaid){fx('collect');at('gifts')}
  }
  else if(beat==='gifts'&&id==='continue'){
   fade('meeting')
  }
  else if(beat==='battle'&&id==='marker'){
   if(t.phase==='scout')apply(t.ruling==='decoy'?'tunnel':'bridge')
   if(t.phase==='fight'){
    if(rememberMine(t,'formation'))checkpoint()
    stop(true)
   }
  }else if(beat==='chapter'&&id==='accept')at('rebuildPlan')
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
  if(covered())return
  if(reading){if(e.key==='Escape')reading=false;return}
  if(e.key==='Escape'&&!e.repeat&&!transition)skip()
  else if(beat==='desk')held.add(e.key.toLowerCase())
 }
 layer.onpointerdown=e=>{
  e.stopPropagation()
  if(beat!=='desk'||reading||transition||covered()||!e.isPrimary||e.button!==0)return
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
 // Use foreground simulation time. Leaving the page must neither restart the
 // build nor grant an unseen repair while the app is in the background.
 function saveBuild(){
  if(!done&&beat==='build'&&rememberMine(t,beat,0,age))checkpoint()
 }
 function cue(dt:number){
  if(transition){
   transition.left-=dt
   if(transition.left<=0){const next=transition.next;transition=undefined;at(next)}
  }else if(line){
   lineAge+=dt
   const ready=!voicePending('trial',take(line))&&lineAge>.38
   layer.dataset.ready=ready?'yes':'no'
   if(ready&&(waiting||beat==='meeting'&&lineAge>=Math.max(1.8,trialLines[line].zh.length*.13)))advance()
  }else if(beat==='lineup'&&age>=lineupTime)at('battle')
  else if(beat==='town'&&!reading&&age>.42)fade('wreck')
  else if(beat==='meeting'&&age>=.83)startLine(0)
  else if(beat==='cart'&&age>=2.93)fade('jail')
  else if(beat==='build'){
   if(age>=mineBuildSeconds){fx('buildDone');apply('repair');at('miner')}
   else if(age-(t.mineElapsed??0)>=.5)saveBuild()
  }
  else if(beat==='receipt'&&age>=.36)at('card')
  else if(beat==='produce'&&age>=2.6)at('loot')
 }
 const point=new T.Vector3()
 function project(x:number,y:number,z:number){
  point.set(x,y,z).project(camera)
  return {nx:point.x,ny:point.y}
 }
 function hud():MineHud|null{
  if(reading)return {page:'chapter'}
  if(transition)return {page:'cut'}
  if(line)return {page:beat,line,indoor:beat==='rebuildPlan',next:beat!=='meeting'&&layer.dataset.ready==='yes',skip:beat==='meeting'||beat==='jail'||beat==='attack'}
  switch(beat){
   case 'meeting':return {page:'cut'}
   case 'cart':return {page:'cart',skip:true}
   case 'lineup':return null
   case 'build':return {page:beat,progress:Math.min(1,age/5)}
   case 'battle':case 'wreck':case 'farm':case 'loot':
    return {page:beat,anchor:project(mx,beat==='battle'?2.15:beat==='wreck'?1.15:2.1,mz)}
   case 'desk':return {page:beat,indoor:true,anchor:project(-5.465,2.46,16.194),progress:stay}
   case 'hire':return {page:'铁山招工'}
   case 'card':return {page:'矿师入职'}
   case 'assigned':case 'slots':return {page:'铁山派驻'}
   case 'gifts':return {page:'铁山章赏'}
   case 'receipt':return null
   default:return {page:beat}
  }
 }
 const due=frameGate()
 function tick(now:number){
  if(done)return
  raf=requestAnimationFrame(tick)
  if(!due(now))return
  if(document.hidden){last=0;releaseInput();return}
  const dt=last?Math.min(.14,(now-last)*.001):0;last=now;age+=dt;clock+=dt
  if(!transition){
   const crossed=(at:number)=>age-dt<at&&at<=age
   if(beat==='cart'&&age<2.93){
    soundEffect('wheels',.33,200,true);soundEffect('hooves',.35,200,true)
   }else if(beat==='lineup'){
    if(crossed(.3))fx('armorHit',.26)
    if(crossed(.89))fx('plank',.31)
   }else if(beat==='build'){
    if(crossed(.47))fx('plank')
    if(age>.56&&age<mineBuildSeconds-.16&&mineBlow(true,game.clock+clock,dt))fx('hammer')
   }else if(beat==='produce'&&mineBlow(false,game.clock+clock,dt))fx('iron',.32)
   else if(beat==='receipt'&&crossed(.34))fx('cardLift')
  }
  cue(dt)
  if(done)return
  const width=layer.clientWidth,height=layer.clientHeight
  if(!width||!height)return
  if(w!==width||h!==height){
   w=width;h=height;view.resize()
  }
  if(beat==='desk'&&!transition&&!reading){
   if(!pointer){
    dx=+(held.has('arrowright')||held.has('d'))-+(held.has('arrowleft')||held.has('a'))
    dz=+(held.has('arrowdown')||held.has('s'))-+(held.has('arrowup')||held.has('w'))
   }
   const v=dt*4/Math.max(1,Math.hypot(dx,dz)),p=set.spot
   slidePlayer(p,dx*v,dz*v,true)
   layer.dataset.pos=p.join(',')
   const inside=Math.abs(p[0]-desk[0])<=.69&&Math.abs(p[1]-desk[1])<=.69
   stay=inside&&!dx&&!dz?Math.min(1,stay+dt):0
   layer.dataset.progress=String(stay)
   if(stay>=1){at('hire');fx('collect')}
  }
  const indoor=isOffice(beat)||isDesk(beat)
  adjustScene(view.renderer,now,false,indoor?'mine-office':'mine-town')
  const time=game.clock+clock
  const frame=set.stage(beat,time,age,stay,line?trialLines[line].actor:undefined,lineAge,line?take(line):undefined)
  const pos=isDesk(beat)?set.spot:indoor?office:game.pos
  // The story clock and the real save remain untouched during the handoff.
  // Only the rendering pose changes while the chapter owns input.
  view.draw({...game,clock:time,scene:indoor?'prison':'city',pos,dialogue:'',workTime:0},dt,false,frame)
  camera=indoor?view.perspective:view.camera
  layer.dataset.scene=view.kind
  bubbles.draw(camera,line||beat,age,w,h)
  display(hud(),action)
 }
 if(start==='hire'||start==='card'||start==='dispatch'){
  set.spot[0]=desk[0];set.spot[1]=desk[1];stay=1
 }
 at(start,mineLine(t,scenes[start]?.length??0),mineElapsed(t))
 window.addEventListener('pagehide',saveBuild)
 document.addEventListener('visibilitychange',saveBuild)
 window.addEventListener('keydown',key,true);window.addEventListener('keyup',release,true)
 window.addEventListener('blur',releaseInput)
 raf=requestAnimationFrame(tick)
}
