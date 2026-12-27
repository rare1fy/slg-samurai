import type {WarrantDisplay,WarrantPage,WarrantPhase} from './pxui/warrant'
import {zones} from './campaign.ts'
import {fx} from './foley.ts'
import {current,landAct} from './land.ts'
import {wolfBoardStep} from './field-status.ts'
export {wantedClock,wantedRemaining,wolfBoardStep} from './field-status.ts'
import type {State} from './game.ts'

export const outlaws=[
 [166,'黑狼','水野源太'],[126,'蛮牛','杉山熊藏'],[156,'水獭','谷口右京'],
 [172,'赤焰','赤坂传次'],[174,'伏弓','弓削绿'],[176,'鬼将','鬼头玄蕃']
] as const
const lines=[
 [138,'黑濑重信','大人，守桥的弟兄认出了这张脸。黑狼的人，刚往宿场街去了！'],
 [141,'赤松景久','我记住他了。先把街上的乡亲们接回来，再顺着脚印去找黑狼。']
] as const


// Use the game surface and its existing modal input owner throughout. During
// a handoff the old page drops its key listener before the next page opens.
function board(display:WarrantDisplay,done:()=>void,action:(id:string)=>void){
 const controller=new AbortController()
 const {signal}=controller
 let page:WarrantPage|undefined
 function show(m:WarrantPage){
  if(signal.aborted)return
  page=m
  display(m,action)
 }
 function close(){
  if(signal.aborted)return
  controller.abort()
  display(null)
 }
 function finish(){if(!signal.aborted){close();done()}}
 function wait(ms:number,fn:()=>void){
  const h=window.setTimeout(()=>{if(!signal.aborted)fn()},ms)
  signal.addEventListener('abort',()=>window.clearTimeout(h),{once:true})
 }
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return
  e.stopPropagation()
  if(![' ','Enter','Tab','Escape'].includes(e.key))return
  e.preventDefault()
  if(!page||e.repeat||e.key==='Tab'||e.key==='Escape')return
  const p=page.phase
  action(p==='speech'?'next':p==='receipt'?'continue':p)
 },{capture:true,signal})
 return {show,signal,close,finish,wait}
}

export function showWantedBoard(display:WarrantDisplay,s:State,done:()=>void){
 let step=0,elapsed=0,last=performance.now(),frame=0,n=0
 const {show,signal,finish,close}=board(display,done,press)
 function draw(){
  const line=lines[step],letters=Math.min(line[2].length,1+Math.floor(elapsed*.023))
  if(letters===n)return
  if(!n)fx('page')
  n=letters
  show({phase:'speech',state:s,line,letters})
 }
 function next(){
  if(++step===lines.length){
   show({phase:'accept',state:s})
   fx('cardSet');cancelAnimationFrame(frame)
  }else{
   last=performance.now();elapsed=n=0
   draw()
  }
 }
 function animate(now:number){
  if(step>=lines.length||signal.aborted)return
  elapsed+=Math.max(0,Math.min(100,now-last))
  last=now
  if(elapsed>lines[step][2].length/.023+1680)next()
  else draw()
  if(step<lines.length)frame=requestAnimationFrame(animate)
 }
 function press(id:string){
  if(signal.aborted)return
  if(step>=lines.length){
   if(id==='accept'){fx('seal');finish()}
   return
  }
  if(id!=='next')return
  if(n===lines[step][2].length)next()
  else {elapsed=lines[step][2].length/.023;draw()}
 }
 draw()
 frame=requestAnimationFrame(animate)
 signal.addEventListener('abort',()=>cancelAnimationFrame(frame),{once:true})
 return close
}

// The reward and its acknowledgement occupy the same quest cursor. Persist
// the receipt independently and never issue the money a second time.
export function showWolfBoard(display:WarrantDisplay,s:State,save:()=>void,done:()=>void){
 let phase:WarrantPhase,locked=false
 const {show,signal,finish,close,wait}=board(display,done,press)
 function state(p:WarrantPhase){
  phase=p
  show({phase,state:s})
 }
 function advance(p:'poster'|'claim'){
  if(!s.land||signal.aborted||phase!==p||wolfBoardStep(current(s))!==p)return false
  const cursor=s.land.cursor
  landAct(s,cursor)
  if(s.land.cursor===cursor)return false
  if(p==='claim')s.land.wolfPanel='receipt'
  save()
  return true
 }
 function press(id:string){
  if(signal.aborted||locked)return
  if(id==='poster'&&advance('poster')){
   state('punch');fx('katana')
   wait(165,()=>fx('slash'))
   wait(335,()=>fx('impact'))
   wait(665,()=>{state('claim');fx('seal')})
  }else if(id==='claim'&&advance('claim')){
   locked=true;state('receipt')
   wait(390,()=>{locked=false})
   fx('chest')
  }else if(id==='continue'&&phase==='receipt'){
   delete s.land!.wolfPanel
   save();state('trial');fx('page')
  }else if(id==='trial'&&phase==='trial'&&wolfBoardStep(current(s))==='trial'){
   s.land!.wolfPanel='hearing'
   save();fx('stampHeavy');finish()
  }
 }
 const step=wolfBoardStep(current(s))
 if(!step){finish();return close}
 state(step==='trial'&&s.land?.wolfPanel==='receipt'?'receipt':step)
 fx('page')
 return close
}

export function showExploration(display:WarrantDisplay,s:State,index:number,done:()=>void){
 const {show,finish,close,wait}=board(display,done,()=>{})
 show({phase:'explore',state:s,title:'探索 '+index+' · '+(zones[index-1]?.name??'城外')})
 fx('map');wait(1530,finish)
 return close
}
