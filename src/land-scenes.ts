import type {ChaseDisplay} from './pxui/chase'
import {frameGate,mobile} from './engine/frame-budget'
import {blows,breakAt,remount} from './ranch-timing'
import type {MineDisplay} from './pxui/mine'
import {score,landScore,soundEffect,stopEffect} from './mix'
import {fx,prepareFx} from './foley.ts'
import {landHits,landMotion,prepareLandSound} from './land-sound.ts'
import {siegeSeconds} from './engine/town-defense'
import {prepareVoice,speak,stopVoice,voiceClock,voicePending} from './voice'
import {beatVoiceBounds,streetCues} from './street-cues.ts'
import {dialogue} from './lines'
import {Pursuit,chaseLength} from './pursuit'
import {landStage,type LandId,type LiveTown} from './engine/land-stage'
import {inspectWolfFile} from './inspection'
import './land-scenes.css'

import {stories,verdicts,takeName,type Beat} from './land-lines'
import {siegeLines} from './siege-lines.ts'

// Trigger once on the resulting beat, never while waiting on the prompt.
const beatSounds:Partial<Record<string,Parameters<typeof fx>[0]>>={
 halt:'alert',arrest:'assist',caught:'cloth',miss:'uiDeny',signal:'alert'
}
type Evidence={archery?:boolean,chase?:ChaseDisplay,paid?:boolean,display?:MineDisplay,panel?:'claim'|'receipt',chapter?:(panel?:'claim'|'receipt')=>void,verified:number,checking?:boolean,marks?:number,note?:(mask:number)=>void,record:(verified:number)=>void,siege?:'rally'|'victory',town?:()=>LiveTown,onAlarmEnd?:()=>void}
export function openLandScene(host:HTMLElement,id:string,finish:(result:string,rioterIds?:number[])=>void,evidence?:Evidence):void{
 if(!Object.hasOwnProperty.call(stories,id))throw new Error('未知地块演出 '+id)
 const scene=id as LandId
 const [storyTitle,...sequence]=stories[scene]
 const split=sequence.findIndex(b=>b[0]==='counter')
 const phaseOfSiege=scene==='heir'?evidence?.siege:undefined
 const archery=!!evidence?.archery
 const title=archery?'流镝马':storyTitle
 const display=scene==='escort'?evidence?.display:undefined
 // The standalone film has no inventory. In the game, both the claim
 // and the item receipt must be acknowledged before the party moves.
 const chapter:Beat[]=[...sequence.slice(0,2),['receipt','点击屏幕继续'],...sequence.slice(2)]
 const resumeAt=evidence?.paid?(evidence.panel==='receipt'?2:3):evidence?.panel==='claim'?1:0
 const siege=scene==='heir'
 const siegeLead:Beat[]=siege&&evidence?.onAlarmEnd&&!phaseOfSiege?[['alarm','',3.4],...sequence]:sequence
 const beats=archery?sequence.slice(sequence.findIndex(b=>b[0]==='swing')):display?chapter.slice(resumeAt):phaseOfSiege==='rally'?sequence.slice(0,split):phaseOfSiege==='victory'?sequence.slice(split):siegeLead
 const take=(name:string,decision='')=>takeName(scene,name,decision)
 // A comic portrait can replace the head label, and a shout can cross a cut.
 // The camera continues in real time while the previous recording finishes.
 const siegeExtra:Record<string,{at:number,id:string}[]>={
  timber:[{at:2.52,id:'gate_timber_3'}],
  arrest:[{at:1.54,id:'gate_arrest_137'}]
 }
 const calls=siege?beats.flatMap(([step],beat)=>[
  ...siegeLines.filter(c=>c.step===step).map(c=>({beat,at:c.at,id:c.id})),
  ...(siegeExtra[step]??[]).map(c=>({beat,at:c.at,id:c.id}))
 ].sort((a,b)=>a.at-b.at)):[]
 let spoken=0
 const sceneCues=siege?[]:streetCues(scene)
 const upcomingVoiceFor=(atIndex:number,choice='done')=>{
  let nextIdx=atIndex+1
  if(scene==='wolf'&&beats[nextIdx]?.[0]==='verdict')nextIdx++
  const nextBeat=beats[nextIdx]
  return nextBeat?beatVoiceBounds(scene,nextBeat[0],scene==='wolf'?'confess':choice,sceneCues).first:undefined
 }
 if(siege){
  if(calls[0])prepareVoice('land',calls[0].id)
 }else{
  let startIndex=0
  if(scene==='wolf'&&beats[0]?.[0]==='hearing'&&(evidence?.verified||evidence?.checking))startIndex=1
  if(scene==='wolf'&&beats[startIndex]?.[0]==='inspect'&&(evidence?.verified??0)>=2)startIndex++
  const startBeat=beats[startIndex]
  const initialVoice=startBeat?beatVoiceBounds(scene,startBeat[0],'done',sceneCues).first??(!startBeat[2]||startBeat[2]<=4.5?upcomingVoiceFor(startIndex):undefined):undefined
  if(initialVoice)prepareVoice('land',initialVoice)
 }
 function sayDueLine(){
  const c=calls[spoken]
  if(!c||c.beat>index||c.beat===index&&age<c.at||voicePending('land'))return
  speak('land',c.id)
  const upcoming=calls[++spoken]
  if(upcoming)prepareVoice('land',upcoming.id)
 }
 score(landScore(scene))
 const layer=document.createElement('section')
 layer.id='land-scene';layer.dataset.scene=id;layer.tabIndex=-1
 if(archery)layer.dataset.archery='true'
 layer.setAttribute('role','dialog');layer.setAttribute('aria-modal','true');layer.setAttribute('aria-label',title)
 layer.innerHTML=`<canvas aria-hidden="true"></canvas>
  <header><b>录</b><strong>${title}</strong></header>
  <button type="button" data-land-action="next" hidden>快进<span aria-hidden="true" class="scene-skip-icon"></span></button>
  <button type="button" class="ld-hit" hidden><i></i><strong></strong></button>
  <div class="ld-page"><em></em><p aria-live="polite"></p>
   <div class="ld-verdict" hidden>
    <button type="button" data-land-action="confess">录供追赃</button>
    <button type="button" data-land-action="track">跟踪同伙</button>
   </div>

  </div>`
 host.append(layer)
 const get=<E extends HTMLElement=HTMLElement>(name:string)=>layer.querySelector<E>(name)!
 const page=get('.ld-page'),caption=get('p'),fast=get('[data-land-action=next]')
 const hit=get<HTMLButtonElement>('.ld-hit'),verdict=get('.ld-verdict')
 const seal=get('em')
 const chase=new Pursuit(archery)
 const chaseDisplay=scene==='ranch'?evidence?.chase:undefined
 let paused=false
 const view=landStage(get<HTMLCanvasElement>('canvas'),scene,scene==='ranch'?chase:undefined,evidence?.town?.())
 let index=0,step='',duration=0,age=0,time=0,phase=0,result='done'
 let raf=0,last=0,done=false,checking=false,riverFlowSpoken=false
 let voiceWasPending=false,primedNext=false,sawLastVoice=false,beatLastVoice:string|undefined,nextBeatVoice:string|undefined
 let verified=evidence?.verified??0,pieces=evidence?.marks??0
 function primeNextVoice(){
  if(siege)return
  if(beatLastVoice&&voiceClock(beatLastVoice,'land'))sawLastVoice=true
  if(primedNext||!nextBeatVoice)return
  if(duration&&duration-age>4.5)return
  if(beatLastVoice&&!sawLastVoice)return
  prepareVoice('land',nextBeatVoice)
  primedNext=true
 }
 const good=()=>chase.nearest()!==-1&&chase.cooldown<=0
 let moving:ReturnType<typeof landMotion>='still'
 function motion(){
  if(scene==='ranch')return
  const clock=siege?siegeSeconds(step,duration?Math.min(1,age/duration):0):undefined
  const now=landMotion(step,age,clock)
  if(now!==moving){
   if(moving==='wagon')stopEffect('wheels')
   if(moving==='rider'||moving==='wagon')stopEffect('hooves')
   if(moving==='foot')stopEffect('walk')
   moving=now
  }
  if(now==='wagon')soundEffect('wheels',.28,150,true)
  if(now==='wagon'||now==='rider')soundEffect('hooves',now==='rider'?.47:.33,150,true)
  if(now==='foot')soundEffect('walk',.36,150,true)
 }
 function draw(dt:number){
  if(display&&(step==='claim'||step==='receipt')){
   view.draw('claim',0,time,phase,result,dt,hit,age)
   display({page:step==='claim'?'defended':'守城章赏'},act)
   return
  }
  view.draw(step,duration?Math.min(1,age/duration):0,time,phase,result,dt,hit,age)
  if(step==='swing'||step==='caught'&&scene==='ranch'){
   const coast=step==='caught'
   layer.dataset.ready=String(!coast&&good())
   layer.dataset.waiting=String(chase.waiting)
   chaseDisplay?.({seconds:Math.ceil(chaseLength-chase.time),count:chase.count,archery,paused,
    ready:good()&&!coast,cooldown:chase.cooldown,outcome:chase.outcome,
    opacity:Math.max(0,Math.min(1,2.4-(chase.time-chase.released)*2.4)),first:chase.released<0,coast},act)
  }
 }
 function enter(beat:Beat){
  const [name,line,seconds]=beat
  if(scene==='wolf'&&name==='hearing'&&(verified||evidence?.checking)){next();return}
  if(scene==='wolf'&&name==='verdict'){result='confess';next();return}
  if(scene==='wolf'&&name==='inspect'){if(verified>=2)next();else inspectWolf();return}
  step=layer.dataset.step=name;duration=seconds??0;age=0
  voiceWasPending=false;primedNext=false;sawLastVoice=false
  const bounds=siege?{}:beatVoiceBounds(scene,step,result,sceneCues)
  beatLastVoice=bounds.last
  nextBeatVoice=siege?undefined:upcomingVoiceFor(index,result)
  if(step==='office')layer.querySelector('header strong')!.textContent='赤松奉行所'
  delete layer.dataset.ready
  if(scene==='ranch'&&name==='swing')get('canvas').style.opacity=''
  const coast=name==='caught'&&scene==='ranch'
  const action=!duration&&!['verdict','swing','miss'].includes(name)
  if(display){
   if(step==='claim'||step==='receipt')evidence?.chapter?.(step)
   if(step==='warrant'){evidence?.chapter?.();display(null)}
  }
  hit.hidden=!action||!!display
  hit.dataset.landAction=hit.hidden?'':step
  hit.querySelector('strong')!.textContent=scene==='wolf'&&name==='inspect'&&verified===1?'比对庄门指印':action?line:''
  verdict.hidden=step!=='verdict'
  page.hidden=action||siege||scene==='ranch'||!!duration;fast.hidden=!duration||coast
  seal.textContent=step==='sentence'?'判':step==='miss'?'失':step==='caught'?'得':'记'
  const id=take(step,result)
  if(!siege)stopVoice('land')
  if(scene==='river'){
   if(step==='banks')speak('land','river_banks')
   else if(step==='open'){prepareVoice('land','river_flow');riverFlowSpoken=false;primedNext=true}
  }else if(!siege){
   if(bounds.first)prepareVoice('land',bounds.first)
   else if(nextBeatVoice&&(!duration||duration<=4.5)){prepareVoice('land',nextBeatVoice);primedNext=true}
  }
  if(scene==='ranch'){
   if(step==='swing'&&!chase.waiting||step==='homeRide')soundEffect('hooves',.28,200,true)
   else stopEffect('hooves')
  }else{
   prepareFx(prepareLandSound(step,beats[index+1]?.[0]))
   motion()
  }
  const cue=beatSounds[step]
  if(cue&&(scene!=='heir'||step==='halt'||step==='arrest'))fx(cue)
  const original=step==='sentence'?verdicts[result as keyof typeof verdicts]:line
  caption.textContent=duration?'':dialogue(id,original)
  draw(.48)
  // Finish cold shader compilation before starting the take. The screen
  // and audio can then appear together on the first presented frame.
  if(step==='handoff')fx('page')
  if(siege)sayDueLine()
  else voiceWasPending=voicePending('land')
 }
 function next(){
  if(step==='alarm')evidence?.onAlarmEnd?.()
  if(++index<beats.length){enter(beats[index]);return}
  done=true;cancelAnimationFrame(raf)
  window.removeEventListener('keydown',keys,true)
  document.removeEventListener('visibilitychange',resume)
  stopVoice('land');stopEffect('hooves');stopEffect('wheels');stopEffect('walk')
  chaseDisplay?.(null,act)
  const rioterIds=view.captured?.()
  view.dispose();layer.remove();finish(result,rioterIds)
 }
 function release(){
  const first=chase.waiting
  if(paused||!chase.cast())return
  if(first){
   last=performance.now()
   soundEffect('hooves',.28,200,true)
  }
  fx(archery?'bow':'cloth')
  draw(0)
 }
 function inspectWolf(){
  checking=true
  layer.hidden=true
  if(verified===1)prepareVoice('land','cue_wolf_admit')
  const note=(mask:number)=>evidence?.note?.(mask)
  note(pieces)
  inspectWolfFile(host,verified===0?'scroll':'dust',{mask:pieces,note},()=>{
   pieces=0
   evidence?.record(verified+1)
   verified++
   if(verified===1){inspectWolf();return}
   last=0;checking=false;layer.hidden=false;layer.focus({preventScroll:true})
   next()
  })
 }
 function act(action:string){
  if(done||checking)return
  if(duration){
   if(action==='next'){
    if(siege){
     stopVoice('land')
     while(calls[spoken]?.beat<=index)spoken++
    }
    next()
   }
   return
  }
  if(step==='swing'&&action==='pause'&&archery){
   paused=!paused;last=0
   if(paused)stopEffect('hooves')
   else soundEffect('hooves',.28,0,true)
   draw(0)
   return
  }
  if(step==='swing'){if(action==='throw')release();return}
  if(step==='miss'){if(action==='retry')enter(beats[index]);return}
  if(step==='verdict'){
   if(action!=='track'&&action!=='confess')return
   result=action;next();return
  }
  if(display&&(step==='claim'||step==='receipt')){
   if(action===(step==='claim'?'accept':'continue'))next()
   return
  }
  if(step===action){
   if(scene==='wolf'&&step==='inspect'){inspectWolf();return}
   if(action==='claim')fx('collect')
   if(action==='handoff')fx('seal')
   next()
  }
 }
 function keys(e:KeyboardEvent){
  e.stopPropagation()
  if(e.repeat||checking)return
  if(e.key==='Escape'&&duration){e.preventDefault();next()}
  else if(e.key==='Escape'&&archery&&step==='swing'){e.preventDefault();act('pause')}
  if((e.key===' '||e.key==='Enter')&&step==='swing'){e.preventDefault();release()}
 }
 function resume(){last=0}
 const due=frameGate()
 function tick(now:number){
  if(done)return
  raf=requestAnimationFrame(tick)
  if(!due(now))return
  // At 90 Hz the mobile gate deliberately alternates 11 and 22 ms gaps.
  if(document.hidden||checking||paused||(!mobile&&last&&now-last<13))return
  const dt=last?Math.min((now-last)*.001,step==='swing'?1:.12):0
  const before=age
  last=now;age+=dt;time+=dt
  motion()
  landHits(step,before,age,fx)
  if(step==='alarm'){
   if(before<1.05&&age>=1.05){fx('impact',.62);fx('iron',.44)}
   if(before<1.85&&age>=1.85)fx('alert',.54)
  }
  if(step==='flow'&&age>.45&&age<4.5)fx('water',.28)
  if(scene==='river'&&step==='flow'&&!riverFlowSpoken&&age>=1.25){riverFlowSpoken=true;speak('land','river_flow')}
  if(step==='handoff'&&age-dt<1.48&&age>=1.48)fx('stampHeavy')
  if(step==='board'&&before<2.25&&age>=2.25)soundEffect('latch',.45)
  if(scene==='ranch'){
   const crossed=(at:number)=>age-dt<at&&age>=at
   if(step==='homeRide'){
    if(crossed(1.57))stopEffect('hooves')
    if(crossed(2.27))fx('plank')
   }
   if(step==='signal'){
    for(const when of blows)if(crossed(when))fx('block')
    if(crossed(breakAt))fx('impact')
   }
   if(step==='prepare'){
    if(crossed(1.94))fx('cloth')
    if(crossed(2.93))soundEffect('hooves',.29,200,true)
    if(age>remount-.43)get('canvas').style.opacity=String(Math.max(0,(remount-age)/.43))
   }
  }
  if(siege)sayDueLine()
  if(duration&&age>=duration){
   if(siege){
    if(index===beats.length-1&&(spoken<calls.length||voicePending('land')))draw(dt)
    else next()
    return
   }
   if(voicePending('land')||voiceWasPending){
    draw(dt)
    if(voicePending('land')){voiceWasPending=true;primeNextVoice();return}
    voiceWasPending=false
   }
   next()
   return
  }
  if(step==='swing'){
   const event=chase.step(dt)
   if(event)fx(event==='落空'?'uiDeny':archery?'arrowHit':'impact')
   if(chase.time>=chaseLength||archery&&chase.count>=10){result=String(chase.count);next();return}
  }
  draw(dt)
  if(!siege){
   voiceWasPending=voicePending('land')
   primeNextVoice()
  }
 }
 let pressed=''
 layer.onpointerdown=event=>{if(event.isPrimary)pressed=step;event.stopPropagation()}
 layer.onpointercancel=()=>{pressed=''}
 layer.onpointerup=event=>event.stopPropagation()
 layer.onclick=event=>{
  event.stopPropagation()
  const action=(event.target as Element).closest<HTMLButtonElement>('button')
  if(action&&!action.hidden&&!action.closest('[hidden]'))act(action.dataset.landAction||'')
  else if(scene!=='ranch'&&duration&&age>.15&&pressed===step)act('next')
  pressed=''
 }
 window.addEventListener('keydown',keys,true)
 document.addEventListener('visibilitychange',resume)
 layer.focus({preventScroll:true})
 enter(beats[0])
 raf=requestAnimationFrame(tick)
}
