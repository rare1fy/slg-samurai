import {busts} from './cast-art'
import {score,soundEffect,stopEffect} from './mix'
import {fx} from './foley.ts'
import {prepareVoice,stopVoice} from './voice'
import {dialogue} from './lines'
import {Pursuit,chaseLength} from './pursuit'
import {landStage,type LandId} from './engine/land-stage'
import {examine} from './inspection'
import './land-scenes.css'

import {stories,verdicts,takeName,type Beat} from './land-lines'
import {siegeLines} from './siege-lines.ts'

// Trigger once on the resulting beat, never while waiting on the prompt.
const beatSounds:Partial<Record<string,Parameters<typeof fx>[0]>>={
 halt:'alert',arrest:'assist',pursuit:'block',lift:'plank',free:'bolt',testimony:'page',
 caught:'rope',miss:'uiDeny',reveal:'iron',signal:'alert'
}
type Evidence={livestock?:boolean,paid?:boolean,claim?:()=>void,verified:number,record:(verified:number)=>void,siege?:'rally'|'victory'}
export function openLandScene(host:HTMLElement,id:string,finish:(result:string)=>void,evidence?:Evidence):void{
 if(!Object.hasOwnProperty.call(stories,id))throw new Error('未知地块演出 '+id)
 const scene=id as LandId
 const [title,...sequence]=stories[scene]
 const split=sequence.findIndex(b=>b[0]==='counter')
 const phaseOfSiege=scene==='heir'?evidence?.siege:undefined
 const livestock=!!evidence?.livestock
 const beats=livestock?sequence.slice(2):scene==='escort'&&evidence?.paid?sequence.slice(2):phaseOfSiege==='rally'?sequence.slice(0,split):phaseOfSiege==='victory'?sequence.slice(split):sequence
 const take=(name:string,decision='')=>takeName(scene,name,decision)
 const first=beats.find(b=>b[2])
 const siege=scene==='heir'
 const firstTake=(name:string)=>siege?siegeLines.find(c=>c.step===name)?.id:take(name)
 const initial=siege&&first&&firstTake(first[0])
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

  </div>`
 const reward=document.createElement('div')
 reward.className='gate-chapter';reward.hidden=true
 if(scene==='escort'){
  reward.innerHTML='<article><div>'+[155,176,133].map(i=>'<img src="'+busts[i]+'" alt="">').join('')+'</div><h2>围剿赤鬼众</h2><p>勾玉 ×75　木料 · 稻米 · 铁砂各 2000</p>'+['升级天守阁','扩建奉行所','听取急报','保卫奉行所'].map(txt=>'<b>✓　'+txt+'</b>').join('')+'<button data-land-action="claim">领取奖励</button></article>'
  layer.append(reward)
 }
 host.append(layer)
 const get=<E extends HTMLElement=HTMLElement>(name:string)=>layer.querySelector<E>(name)!
 const page=get('.ld-page'),caption=get('p'),fast=get('[data-land-action=next]')
 const hit=get<HTMLButtonElement>('.ld-hit'),verdict=get('.ld-verdict')
 const seal=get('em')
 const chase=new Pursuit(livestock)
 let paused=false
 const hud=document.createElement('div')
 hud.className='ld-pursuit';hud.hidden=true
 hud.innerHTML='<time></time><b></b><output></output><button type="button" aria-label="抛绳" data-land-action="throw"><svg viewBox="0 0 100 100"><path d="M33 65 C-8 42 72 -8 78 30 S36 81 33 65 C27 54 49 49 43 68 Q40 80 70 83" fill="none" stroke="#ffe4a1" stroke-width="7" stroke-linecap="round"/></svg></button><small>靠近逃犯时抛绳</small>'
 if(scene==='ranch')layer.append(hud)
 if(livestock){
  hud.querySelector('small')!.textContent='靠近牛犊时抛绳'
  hud.insertAdjacentHTML('beforeend','<button class="ld-pause" data-land-action="pause" aria-label="暂停">Ⅱ</button>')
 }
 const timer=hud.querySelector('time')!,num=hud.querySelector('b')!,button=hud.querySelector('button')!,pop=hud.querySelector('output')!
 const view=landStage(get<HTMLCanvasElement>('canvas'),scene,scene==='ranch'?chase:undefined)
 let index=0,step='',duration=0,age=0,time=0,phase=0,result='done'
 let raf=0,last=0,done=false,checking=false
 let verified=evidence?.verified??0
 const good=()=>chase.nearest()!==-1&&chase.cooldown<=0
 function draw(dt:number){
  view.draw(step,duration?Math.min(1,age/duration):0,time,phase,result,dt,hit,age)
  if(step==='swing'){
   layer.dataset.ready=String(good())
   const left=Math.ceil(chaseLength-chase.time)
   timer.textContent='00:'+String(left).padStart(2,'0')
   timer.style.color=left<=5?'#ff7353':'#fff8dc'
   num.textContent=(livestock?'套中 ':'擒获 ')+chase.count
   pop.textContent=chase.outcome
   pop.dataset.outcome=chase.outcome==='落空'?'miss':chase.outcome?'hit':''
   pop.style.opacity=String(Math.max(0,Math.min(1,2.4-(chase.time-chase.released)*2.4)))
   button.disabled=chase.cooldown>0
   button.style.setProperty('--fill',360*(1-chase.cooldown)+'deg')
   hud.querySelector('small')!.hidden=chase.released>=0
  }
 }
 function enter(beat:Beat){
  const [name,line,seconds]=beat
  if(scene==='wolf'&&name==='verdict'){result='confess';next();return}
  if(scene==='wolf'&&name==='inspect'){if(verified>=2)next();else inspectWolf();return}
  step=layer.dataset.step=name;duration=seconds??0;age=0
  if(step==='office')layer.querySelector('header strong')!.textContent='赤松奉行所'
  delete layer.dataset.ready
  hud.hidden=name!=='swing'
  const action=!duration&&!['verdict','swing','miss'].includes(name)
  reward.hidden=step!=='claim'
  hit.hidden=!action||step==='claim'
  hit.dataset.landAction=action&&step!=='claim'?step:''
  hit.querySelector('strong')!.textContent=scene==='wolf'&&name==='inspect'&&verified===1?'比对庄门指纹':action?line:''
  verdict.hidden=step!=='verdict'
  page.hidden=action||siege||scene==='ranch'||!!duration;fast.hidden=!duration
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
  caption.textContent=duration?'':dialogue(id,original)
  draw(.48)
  // Finish cold shader compilation before starting the take. The screen
  // and audio can then appear together on the first presented frame.
  if(step==='handoff')fx('page')
  const upcoming=beats.slice(index+1).find(b=>b[2])
  const nextTake=upcoming&&upcoming[0]!=='sentence'&&firstTake(upcoming[0])
  if(siege&&nextTake)prepareVoice('land',nextTake)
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
  if(!paused&&chase.cast())fx('ropeSwing')
 }
 function inspectWolf(){
  checking=true
  layer.hidden=true
  examine(host,verified===0?'scroll':'dust',()=>{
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
  if(step==='swing'&&action==='pause'&&livestock){
   paused=!paused;last=0
   const toggle=get('[data-land-action=pause]')
   toggle.textContent=paused?'继续':'Ⅱ';toggle.setAttribute('aria-label',paused?'继续':'暂停')
   return
  }
  if(step==='swing'){if(action==='throw')throwRope();return}
  if(step==='miss'){if(action==='retry')enter(beats[index]);return}
  if(step==='verdict'){
   if(action!=='track'&&action!=='confess')return
   result=action;next();return
  }
  if(step===action){
   if(scene==='wolf'&&step==='inspect'){inspectWolf();return}
   if(action==='claim'){evidence?.claim?.();fx('collect')}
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
  if(document.hidden||checking||paused||(last&&now-last<13))return
  const dt=last?Math.min((now-last)*.001,step==='swing'?1:.12):0
  last=now;age+=dt;time+=dt
  if(step==='flow'){
   if(age-dt<.2&&age>=.2){fx('plank');fx('splash')}
   if(age>.45&&age<4.5)fx('water',.28)
  }
  if(step==='sentence'&&age-dt<.4&&age>=.4)fx('stampHeavy')
  if(step==='handoff'&&age-dt<1.48&&age>=1.48)fx('stampHeavy')
  if(step==='board'){
   if(age-dt<1.12&&age>=1.12)fx('cloth',.34)
   if(age-dt<1.54&&age>=1.54)fx('plank')
   if(age-dt<2.25&&age>=2.25)soundEffect('latch',.45)
  }
  if(duration&&age>=duration){next();return}
  if(step==='swing'){
   const event=chase.step(dt)
   if(event)fx(event==='落空'?'uiDeny':'rope')
   if(chase.time>=chaseLength||livestock&&chase.count>=10){result=String(chase.count);next();return}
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
