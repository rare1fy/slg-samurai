import {score,soundEffect,stopEffect} from './mix'
import {fx} from './foley.ts'
import {prepareVoice,speak,stopVoice,voicePending} from './voice'
import {dialogue} from './lines'
import {landStage,type LandId} from './engine/land-stage'
import {examine} from './inspection'
import './land-scenes.css'

import {stories,verdicts,takeName,type Beat} from './land-lines'
import {siegeLines} from './siege-lines.ts'

// Trigger once on the resulting beat, never while waiting on the prompt.
const beatSounds:Partial<Record<string,Parameters<typeof fx>[0]>>={
 halt:'alert',arrest:'assist',pursuit:'block',lift:'plank',free:'bolt',testimony:'page',sentence:'seal',
 caught:'rope',miss:'uiDeny',reveal:'iron',signal:'alert'
}
type Evidence={verified:number,record:(verified:number)=>void,siege?:'rally'|'victory'}
export function openLandScene(host:HTMLElement,id:string,finish:(result:string)=>void,evidence?:Evidence):void{
 if(!Object.hasOwnProperty.call(stories,id))throw new Error('未知地块演出 '+id)
 const scene=id as LandId
 const [title,...sequence]=stories[scene]
 const split=sequence.findIndex(b=>b[0]==='counter')
 const phaseOfSiege=scene==='heir'?evidence?.siege:undefined
 const beats=phaseOfSiege==='rally'?sequence.slice(0,split):phaseOfSiege==='victory'?sequence.slice(split):sequence
 const take=(name:string,decision='')=>takeName(scene,name,decision)
 const first=beats.find(b=>b[2])
 const siege=scene==='heir'
 const firstTake=(name:string)=>siege?siegeLines.find(c=>c.step===name)?.id:take(name)
 const initial=first&&firstTake(first[0])
 if(initial)prepareVoice('land',initial)
 score(scene==='wolf'?'05':scene==='cart'||scene==='rescue'||scene==='heir'?'09':scene.startsWith('receipt')?'01':'03')
 const layer=document.createElement('section')
 layer.id='land-scene';layer.dataset.scene=id;layer.tabIndex=-1
 layer.setAttribute('role','dialog');layer.setAttribute('aria-modal','true');layer.setAttribute('aria-label',title)
 layer.innerHTML=`<canvas aria-hidden="true"></canvas>
  <header><b>录</b><strong>${title}</strong></header>
  <button type="button" data-land-action="next" hidden>快进 »</button>
  <button type="button" class="ld-hit" hidden><i></i><strong></strong></button>
  <div class="ld-page"><em></em><p aria-live="polite"></p>
   <div class="ld-verdict" hidden>
    <button type="button" data-land-action="confess">录供追赃</button>
    <button type="button" data-land-action="track">跟踪同伙</button>
   </div>
   <div class="ld-swing" hidden><div><i></i><b></b></div>
    <button type="button" data-land-action="throw">抛绳</button>
   </div>
   <button type="button" data-land-action="retry" hidden>重新挥绳</button>
  </div>`
 host.append(layer)
 const get=<E extends HTMLElement=HTMLElement>(name:string)=>layer.querySelector<E>(name)!
 const page=get('.ld-page'),caption=get('p'),fast=get('[data-land-action=next]')
 const hit=get<HTMLButtonElement>('.ld-hit'),verdict=get('.ld-verdict'),swing=get('.ld-swing')
 const retry=get('[data-land-action=retry]'),needle=get('.ld-swing b'),seal=get('em')
 const view=landStage(get<HTMLCanvasElement>('canvas'),scene)
 let index=0,step='',duration=0,age=0,time=0,phase=0,result='done'
 let raf=0,last=0,done=false,checking=false
 let verified=evidence?.verified??0
 const good=()=>phase>=.47&&phase<=.76
 function draw(dt:number){
  view.draw(step,duration?Math.min(1,age/duration):0,time,phase,result,dt,hit,age)
  if(step==='swing'){
   layer.dataset.ready=String(good())
   needle.style.left=(phase*100)+'%'
  }
 }
 function enter(beat:Beat){
  const [name,line,seconds]=beat
  if(scene==='wolf'&&name==='inspect'&&verified>=2){next();return}
  step=layer.dataset.step=name;duration=seconds??0;age=0
  delete layer.dataset.ready
  if(name==='swing')phase=0
  const action=!duration&&!['verdict','swing','miss'].includes(name)
  hit.hidden=!action
  hit.dataset.landAction=action?step:''
  hit.querySelector('strong')!.textContent=scene==='wolf'&&name==='inspect'&&verified===1?'比对庄门指纹':action?line:''
  verdict.hidden=step!=='verdict';swing.hidden=step!=='swing';retry.hidden=step!=='miss'
  page.hidden=action||siege;fast.hidden=!duration
  seal.textContent=step==='sentence'?'判':step==='miss'?'失':step==='caught'?'得':'记'
  const id=take(step,result)
  stopVoice('land')
  if(['inbound','ride','escape'].includes(step))soundEffect('wheels',.36)
  else stopEffect('wheels')
  if(step==='board')fx('bolt')
  if(step==='swing')soundEffect('hooves',.28,200,true)
  else stopEffect('hooves')
  const cue=beatSounds[step]
  if(cue&&(scene!=='heir'||step==='halt'||step==='arrest'))fx(cue)
  const original=step==='sentence'?verdicts[result as keyof typeof verdicts]:line
  caption.textContent=siege?'':dialogue(id,original)
  draw(.48)
  // Finish cold shader compilation before starting the take. The screen
  // and audio can then appear together on the first presented frame.
  if(duration&&!siege)speak('land',id)
  const upcoming=beats.slice(index+1).find(b=>b[2])
  const nextTake=upcoming&&upcoming[0]!=='sentence'&&firstTake(upcoming[0])
  if(nextTake)prepareVoice('land',nextTake)
 }
 function next(){
  if(++index<beats.length){enter(beats[index]);return}
  done=true;cancelAnimationFrame(raf)
  window.removeEventListener('keydown',keys,true)
  document.removeEventListener('visibilitychange',resume)
  stopVoice('land');stopEffect('hooves');stopEffect('wheels')
  view.dispose();layer.remove();finish(result)
 }
 function throwRope(){
  fx('ropeSwing')
  if(good())next()
  else enter(['miss',phase<.47?'抛早了，马还没到。':'抛晚了，马已经跑过去了。'])
 }
 function inspectWolf(){
  checking=true
  layer.hidden=true
  examine(host,verified===0?'wolf':'prints',()=>{
   evidence?.record(verified+1)
   verified++
   if(verified===1){inspectWolf();return}
   last=0;checking=false;layer.hidden=false;layer.focus({preventScroll:true})
   next()
  })
 }
 function act(action:string){
  if(done||checking)return
  if(duration){if(action==='next')next();return}
  if(step==='swing'){if(action==='throw')throwRope();return}
  if(step==='miss'){if(action==='retry')enter(beats[index]);return}
  if(step==='verdict'){
   if(action!=='track'&&action!=='confess')return
   result=action;next();return
  }
  if(step===action){
   if(scene==='wolf'&&step==='inspect'){inspectWolf();return}
   if(action==='handoff')fx('seal')
   next()
  }
 }
 function keys(e:KeyboardEvent){
  e.stopPropagation()
  if(e.repeat)return
  if(e.key==='Escape'&&duration){e.preventDefault();next()}
  if((e.key===' '||e.key==='Enter')&&step==='swing'){e.preventDefault();throwRope()}
 }
 function resume(){last=0}
 function tick(now:number){
  if(done)return
  raf=requestAnimationFrame(tick)
  if(document.hidden||checking||(last&&(now-last<(scene==='heir'?13:30))))return
  const dt=last?Math.min((now-last)*.001,.12):0
  last=now;age+=dt;time+=dt
  if(step==='flow'){
   if(age-dt<.2&&age>=.2){fx('plank');fx('splash')}
   if(age>.45&&age<4.5)fx('water',.28)
  }
  if(step==='board'){
   if(age-dt<1.12&&age>=1.12)fx('cloth',.34)
   if(age-dt<1.54&&age>=1.54)fx('plank')
   if(age-dt<2.25&&age>=2.25)soundEffect('latch',.45)
  }
  if(duration&&age>=duration&&(siege||!voicePending('land'))){next();return}
  if(step==='swing'){
   phase=Math.min(1,age/3.6)
   if(phase===1){throwRope();return}
  }
  draw(dt)
 }
 layer.onpointerdown=layer.onpointerup=event=>event.stopPropagation()
 layer.onclick=event=>{
  event.stopPropagation()
  const action=(event.target as Element).closest<HTMLButtonElement>('button')
  if(action&&!action.hidden&&!action.closest('[hidden]'))act(action.dataset.landAction||'')
  else if(duration&&age>.15)act('next')
 }
 window.addEventListener('keydown',keys,true)
 document.addEventListener('visibilitychange',resume)
 layer.focus({preventScroll:true})
 enter(beats[0])
 raf=requestAnimationFrame(tick)
}
