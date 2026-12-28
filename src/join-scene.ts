import * as T from 'three'
import type {View} from './view'
import type {State} from './game'
import {cityUnit} from './city-plan'
import {lots} from './design'
import {drawWarm,releaseWarm} from './engine/warm-render'
import {mobile,sizeScene,frameGate,adjustScene} from './engine/frame-budget'
import {verticalFovForAspect} from './viewport'
import {daylight} from './engine/edo-scenes/daylight'
import {headBubbles} from './engine/siege-bubbles'
import type {Person} from './engine/people'
import {roninEntry} from './engine/ronin-entry'
import {soundMarks,type SoundMark} from './engine/comic'
import {ridingTrial,ridingDuration,shots} from './inspection/range'
import {recruitAnchor,recruitYard} from './engine/recruit-yard'
import {voiceClock,voicePending,stopVoice,prepareVoice} from './voice'
import {calls,cues,titles,type Part} from './join-lines'
import {fx,prepareFx} from './foley'
import {busts} from './cast-art'
import {trialSpeech} from './trial-speech'
import type {MineDisplay} from './pxui/mine'
import type {TrialLine} from './trial-lines'
import type {Callout} from './engine/siege-bubbles'
import './land-scenes.css'
import './join-scene.css'

export type Choice='inspect'|'pledge'|'patrol'
type Save=(page:number)=>void
const duration={entry:20.8,pay:8.98,post:10.04,range:ridingDuration+.23,join:6.72}
const checkpoint={entry:0,pay:0,post:5,range:8,join:10}
// During a line, let the approach, nod or salute finish but wait for the
// player before turning the horse, changing speakers or revealing the card.
const exchanges:Partial<Record<Part,[number,number,TrialLine][]>>={
 post:[[4.24,6.46,'trial_challenge'],[6.48,7.31,'trial_range']],
 join:[[.95,2.69,'trial_shots'],[2.72,4.32,'trial_offer'],[4.36,6.51,'trial_welcome']]
}
type World={view:View,game:State}
// Only the cast and props belong to the shot. Borrow the actual block or
// station on a separate parent so clear() can never dispose gameplay meshes.
function borrowPlace(scene:T.Scene,{view,game}:World,part:'entry'|'post'|'pay'){
 const town=part==='pay'?undefined:view.cityForOpening(game)
 if(!town)view.draw({...game,scene:'prison',pos:[0,19],dialogue:''},0,false)
 const site=town?.root??view.root.prison
 const parent=site.parent!,visible=site.visible
 const space=new T.Group()
 if(town){
  const [x,z]=lots.prison.at
  space.scale.setScalar(1/cityUnit)
  // The message board stands outside the steps, clear of the entrance.
  space.position.set(-x/cityUnit,part==='entry'?0:-.07,-z/cityUnit-(part==='entry'?0:5.32))
 }else{
  // Look back from the public corridor into the room, across the real desk.
  space.rotation.y=Math.PI
  space.position.set(13.48,-.075,20.78)
 }
 scene.add(space);space.add(site);site.visible=true
 space.updateMatrixWorld(true)
 return {
  draw:town?.draw,slide:town?.slide,
  restore(){
   town?.slide(0);parent.add(site);site.visible=visible
   space.removeFromParent();site.updateMatrixWorld(true)
  }
 }
}
export function openJoin(host:HTMLElement,part:Part,save:Save,done:(choice:Choice)=>void,page=0,display?:MineDisplay,world?:World){
 const layer=document.createElement('section')
 layer.id='land-scene';layer.dataset.scene='join';layer.tabIndex=-1
 layer.setAttribute('role','dialog');layer.setAttribute('aria-modal','true')
 layer.innerHTML='<canvas></canvas><header><b>录</b><strong></strong></header><button data-land-action="next">快进<span aria-hidden="true" class="scene-skip-icon"></span></button><footer></footer>'
 host.append(layer);layer.focus({preventScroll:true})
 const canvas=layer.querySelector('canvas')!,fast=layer.querySelector('button')!,actions=layer.querySelector('footer')!
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(39,1,.065,135)
 const renderer=new T.WebGLRenderer({canvas,antialias:!mobile})
 renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.75))
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 const {sun}=daylight(scene,1024)
 const actors=new Map<number,Person>()
 let root=new T.Group(),place:ReturnType<typeof borrowPlace>|undefined
 const sounds=soundMarks(renderer)
 let marks:SoundMark[]=[]
 let frame:(t:number,dt:number)=>void,release:(()=>void)|undefined
 let raf=0,last=0,age=0,w=0,h=0,ended=false,waiting=false,revealed=false
 let speech:ReturnType<typeof trialSpeech>|undefined,spoken=0,card=false,returning=0
 const remarks:Callout[]=display?calls.filter(c=>!exchanges[c.step as Part]):[...calls]
 const veil=document.createElement('div');veil.className='join-cut';layer.append(veil)
 const bubbles=headBubbles(canvas,remarks,id=>{
  const actor=actors.get(id)
  if(actor)return recruitAnchor(actor)
  const head=root.getObjectByName('talk-'+id)??root.getObjectByName('cast-'+id)?.getObjectByName('Head')
  if(head)return {head,root:head}
  const rider=id===170?root.getObjectByName('骑射·关口绫'):undefined
  if(rider)return {head:rider,root:rider}
 },16)
 function clear(){
  stopVoice('land')
  speech?.dispose();speech=undefined;spoken=0
  if(card){display?.(null);card=false}
  release?.();release=undefined
  place?.restore();place=undefined
  root.traverse(n=>{if(n instanceof T.InstancedMesh)n.dispose()})
  scene.remove(root);root.clear();actors.clear()
 }
 function start(next:Part,resume=0){
  clear()
  part=layer.dataset.step=next
  // ridingTrial fires at the actual release and hit poses, not in cues[].
  prepareFx(next==='range'?['plank','hammer','bow','arrowHit']:cues[next].map(c=>c[1]))
  if(next==='entry')prepareFx(['page','cloth','seal'])
  layer.querySelector('strong')!.textContent=titles[part]
  layer.setAttribute('aria-label',titles[part])
  actions.replaceChildren();fast.hidden=false;waiting=false
  root=new T.Group();scene.add(root)
  if(world&&(next==='entry'||next==='pay'||next==='post'))place=borrowPlace(scene,world,next)
  layer.dataset.place=place?next==='pay'?'prison':'city':'field'
  camera.fov=w&&h?verticalFovForAspect(39,w/h):39;camera.updateProjectionMatrix()
  scene.background=new T.Color(0xb6d3df);scene.fog=new T.Fog(scene.background,14,55)
  sun.position.set(-6,11,6);sun.target.position.set(0,0,0)
  Object.assign(sun.shadow.camera,{left:-11,right:11,bottom:-11,top:11,near:.2,far:55})
  sun.shadow.bias=-.00019;sun.shadow.normalBias=.019;sun.shadow.camera.updateProjectionMatrix()
  revealed=false;veil.textContent='';veil.style.opacity='0';veil.style.background='#130f13'
  if(next==='entry'){
   sun.position.set(7,12,6)
   Object.assign(sun.shadow.camera,{left:-14,right:14,bottom:-14,top:14});sun.shadow.camera.updateProjectionMatrix()
   frame=roninEntry(root,camera,place?.slide)
  }
  else if(next==='range'){
   scene.background=new T.Color(0xf3dda7);scene.fog=new T.Fog(0xedd9b9,14,38)
   sun.position.set(-8,14,6);Object.assign(sun.shadow.camera,{left:-15,right:15,bottom:-15,top:15})
   sun.shadow.camera.updateProjectionMatrix()
   frame=ridingTrial(root,camera,()=>{})
  }
  else{
   const yard=recruitYard(root,camera,next,actors,remarks,!!place)
   frame=(age,dt)=>yard.frame(age,dt,speech,speech?voiceClock(speech.id,'trial'):null);release=yard.dispose
  }
  marks=next==='entry'?[
   {at:8.88,word:'砰!',point:new T.Vector3(-.33,place?2.02:.94,.13),dx:-10,dy:-7,angle:-29,size:10,span:.52},
   {at:12.49,word:'咚!',point:root.getObjectByName('cast-171')!,dx:12,dy:-5,angle:-19,size:7,span:.83}
  ]:next==='range'?shots.map(({hit},i)=>({
   at:hit,word:['笃!','笃!','铮!'][i],point:root.getObjectByName('arrow-board-'+i)!,
   dx:i===1?-7:8,dy:-11,angle:-24-i*3,size:i===2?9:7,span:.61
  })):[]
  const firstCall=remarks.find(c=>c.step===next&&c.id&&(next!=='pay'||resume<4||c.at>=2.4))
  if(firstCall?.id)prepareVoice('land',firstCall.id)
  age=next==='pay'&&resume>=1?(resume>=4?duration.pay-.1:2.45):0;last=0
  draw(0)
 }
 function draw(dt:number){
  const width=layer.clientWidth,height=layer.clientHeight
  if(!width||!height)return
  if(w!==width||h!==height){
   w=width;h=height;camera.aspect=w/h;camera.fov=verticalFovForAspect(39,w/h);camera.updateProjectionMatrix();sizeScene(renderer,w,h)
  }
  if(part==='range'||part==='join'||part==='post'){
   const alpha=part==='post'?Math.min(1,Math.max(0,(age-9.64)/.4)):part==='range'?Math.max(0,1-age/.3,(age-ridingDuration+.04)*4):Math.min(1,Math.max(0,(.91-age)*3.6))
   veil.style.opacity=String(alpha)
   veil.style.background=part==='range'&&age>ridingDuration-.07?'#fff':'#110f12'
   veil.textContent=part==='join'?'招募关口绫':''
  }
  place?.draw?.(age)
  frame(age,dt)
  camera.updateMatrixWorld()
  bubbles.draw(camera,part,age,w,h)
  drawWarm(renderer,scene,camera,part==='pay'?'station':'outdoor',camera.userData.focusDistance)
  sounds.draw(camera,marks,age)
 }
 function pledge(){
  if(returning||ended||!waiting||part!=='join')return
  fx('recruit');actions.replaceChildren()
  if(card){display?.(null);card=false}
  returning=.001
 }
 function close(answer:Choice){
  if(ended)return
  ended=true;cancelAnimationFrame(raf)
  window.removeEventListener('keydown',key,true);document.removeEventListener('visibilitychange',reset)
  sounds.dispose();bubbles.dispose();clear();sun.shadow.dispose();releaseWarm(renderer);renderer.dispose();renderer.forceContextLoss();layer.remove()
  done(answer)
 }
 function atEnd(){
  if(part==='entry'){close('inspect');return}
  if(part==='range'){change('join');return}
  waiting=true;fast.hidden=true
  const button=(id:string,title:string)=>'<button data-case="'+id+'">'+title+'</button>'
  if(part==='pay'){change('post');return}
  if(part==='post'){
   actions.innerHTML=button('reveal','轻触查看')
   return
  }
  if(display){
   card=true
   display({page:'pledge'},action=>{if(action==='pledge')pledge()})
   return
  }
  actions.innerHTML='<div class="aya-card"><div class="aya-flare"></div><img alt="" src="'+busts[170]+'"><div class="aya-title"><small>骑射 · 侍大将</small>关口绫</div><div class="aya-skills">'+
   ['M9 43L43 9M29 9H43V23M15 37L7 36M15 37L16 45M21 31L13 30M21 31L22 39','M9 44Q0 13 42 8Q41 47 9 44L42 8M13 11L42 40M32 40H42V30','M11 28L20 37L42 13M9 13L26 6L43 13V27Q42 39 26 47Q10 39 9 27Z'].map((path,i)=>'<span><svg viewBox="0 0 52 52"><path d="'+path+'"/></svg>'+['疾矢','连射','护送'][i]+'</span>').join('')+'</div>'+button('pledge','招　募')+'</div>'
 }
 function change(next:Part){save(checkpoint[next]);start(next)}
 function step(skip=false,dt=0){
  if(ended||waiting)return
  if(skip&&speech){speech.advance();return}
  const stop=part==='post'&&!revealed?.24:duration[part]
  const line=display&&exchanges[part]?.[spoken]
  const prev=age
  age=skip?stop:Math.min(stop,age+dt,line?.[1]??Infinity)
  if(line&&display&&age>=line[0]&&!skip){
   if(!speech){
    speech=trialSpeech(layer,display,line[2]);fast.hidden=true
    remarks.push({step:part,at:age-.17,span:300,actor:speech.actor,bubble:'…',lift:7,dx:0})
   }
   if(speech.draw(dt)){
    speech.dispose();speech=undefined;spoken++
    // headBubbles retains live slots until the end of their span, even if
    // the original list no longer includes the callout.
    remarks.pop()!.span=0;fast.hidden=false
   }
  }
  if(!skip)for(const [at,sound] of cues[part])if(prev<at&&age>=at)fx(sound)
  draw(dt)
  if(age>=stop){
   if(!skip&&(part==='entry'||part==='pay'||part==='join'||part==='post'&&revealed)&&voicePending('land'))return
   if(part==='post'&&revealed)change('range')
   else atEnd()
  }
 }
 const due=frameGate()
 function tick(now:number){
  if(ended)return
  raf=requestAnimationFrame(tick)
  if(!due(now))return
  if(document.hidden)return
  adjustScene(renderer,now,false,part)
  const dt=last?Math.min(.115,(now-last)*.001):0;last=now
  if(returning){
   returning+=dt
   if(returning>.38){veil.textContent='赤松町';veil.style.opacity='1'}
   if(returning>1.17)close('pledge')
   return
  }
  if(card)display?.({page:'pledge'})
  if(!waiting)step(false,dt)
  else if(layer.clientWidth!==w||layer.clientHeight!==h)draw(0)
 }
 function reset(){last=0}
 function key(e:KeyboardEvent){
  e.stopPropagation()
  if(speech&&(e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();speech.advance();return}
  if(e.key==='Escape'&&!e.repeat){e.preventDefault();step(true)}
 }
 layer.onpointerdown=layer.onpointerup=e=>e.stopPropagation()
 layer.onclick=e=>{
  e.stopPropagation()
  if(ended)return
  const b=(e.target as Element).closest('button')
  if(b===fast&&!waiting){step(true);return}
  if(!waiting||!b)return
  const choice=b.dataset.case
  if(choice==='reveal'){
   revealed=true;waiting=false;actions.replaceChildren();fast.hidden=false;reset()
  }else if(choice==='pledge')pledge()
 }
 window.addEventListener('keydown',key,true);document.addEventListener('visibilitychange',reset)
 start(part,page);raf=requestAnimationFrame(tick)
}
