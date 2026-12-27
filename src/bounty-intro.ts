import {busts} from './cast-art.ts'
import {zones} from './campaign.ts'
import {fx} from './foley.ts'
import {current,landAct} from './land.ts'
import {startWantedClock,wantedClock,wolfBoardStep} from './field-status.ts'
export {wantedClock,wantedRemaining,wolfBoardStep} from './field-status.ts'
import type {State} from './game.ts'
import {bountyPay} from './quest-payout.ts'
import {itemFrame,resources} from './items.ts'
import {crest} from './ceremony.ts'
import './ceremony.css'
import './land-scenes.css'
import './bounty-intro.css'

const outlaws=[
 [166,'黑狼','水野源太'],[126,'蛮牛','杉山熊藏'],[156,'水獭','谷口右京'],
 [172,'赤焰','赤坂传次'],[174,'伏弓','弓削绿'],[176,'鬼将','鬼头玄蕃']
] as const
const lines=[
 [138,'黑濑重信','大人，守桥的弟兄认出了这张脸。黑狼的人，刚往宿场街去了！'],
 [141,'赤松景久','我记住他了。先把街上的乡亲们接回来，再顺着脚印去找黑狼。']
] as const


const overlays=new WeakMap<HTMLElement,()=>void>()
function overlay(play:HTMLElement,id:string,title:string,done:()=>void){
 overlays.get(play)?.()
 const el=document.createElement('div'),controller=new AbortController()
 el.id=id
 el.className='bounty-intro'
 el.setAttribute('role','dialog')
 el.setAttribute('aria-modal','true')
 el.setAttribute('aria-label',title)
 el.tabIndex=-1
 play.append(el)
 el.focus({preventScroll:true})
 const {signal}=controller
 const close=()=>{
  if(signal.aborted)return
  controller.abort()
  overlays.delete(play)
  el.remove()
 }
 const finish=()=>{if(!signal.aborted){close();done()}}
 overlays.set(play,close)
 for(const type of ['pointerdown','pointermove','pointerup','pointercancel','click']){
  el.addEventListener(type,e=>e.stopPropagation(),{signal})
 }
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return
  e.stopPropagation()
  if(![' ','Enter','Tab','Escape'].includes(e.key))return
  e.preventDefault()
  if(e.repeat||e.key==='Tab')return
  const accept=el.querySelector('button:not([hidden]):not([disabled])') as HTMLButtonElement|null
  if(accept&&!accept.hidden){if(e.key!=='Escape')accept.click()}
  else el.click()
 },{capture:true,signal})
 return {el,signal,finish,close}
}


function wantedWall(){
 startWantedClock()
 const sheets=outlaws.map(([id,title,name],i)=>
  `<div class="wi-sheet" style="--delay:${i*55}ms">
   <strong>${title}</strong><div><img src="${busts[id]}" alt=""></div>
   <span>${name}</span><i aria-label="三星">★★★</i>${id===176?'<em>击溃</em>':''}
  </div>`).join('')
 return `
  <div class="wi-wall"><i></i><i></i></div>
  <div class="wi-posts">
   <div class="wi-timer"><time aria-label="悬赏倒计时"></time></div>
   <h2>赤鬼六恶悬赏榜</h2>
   <div class="wi-grid">${sheets}</div>
  </div>`
}

export function showWantedBoard(play:HTMLElement,done:()=>void){
 const {el,signal,finish,close}=overlay(play,'wanted-intro','赤鬼六恶悬赏榜',done)
 el.innerHTML=wantedWall()+`<div class="film-speech"><img alt=""><div><strong></strong><p></p></div></div>
  <button type="button" hidden>揭榜出城</button>`
 const timer=el.querySelector('time')!,talk=el.querySelector<HTMLElement>('.film-speech')!
 const portrait=talk.querySelector('img')!,speaker=talk.querySelector('strong')!,words=talk.querySelector('p')!
 const accept=el.querySelector('button')!
 let step=0,elapsed=0,last=performance.now(),frame=0
 function tick(){
  timer.textContent=wantedClock()
 }
 function draw(){
  const [id,name,text]=lines[step]
  if(talk.dataset.actor!==String(id)){
   talk.dataset.actor=String(id)
   portrait.src=busts[id]
   speaker.textContent=name
   fx('page')
  }
  const part=text.slice(0,1+Math.floor(elapsed*.023))
  if(words.textContent!==part)words.textContent=part
  talk.classList.toggle('wi-next',part===text)
 }
 function next(){
  if(++step===lines.length){
   talk.hidden=true
   accept.hidden=false
   fx('cardSet')
   cancelAnimationFrame(frame)
  }else{
   last=performance.now();elapsed=0
   draw()
  }
 }
 function animate(now:number){
  if(step>=lines.length)return
  elapsed+=Math.max(0,Math.min(100,now-last))
  last=now
  if(elapsed>lines[step][2].length/.023+1680)next()
  else draw()
  if(step<lines.length)frame=requestAnimationFrame(animate)
 }
 el.addEventListener('click',()=>{
  if(step>=lines.length)return
  if(talk.classList.contains('wi-next'))next()
  else {elapsed=lines[step][2].length/.023;draw()}
 },{signal})
 accept.addEventListener('click',()=>{fx('seal');finish()},{signal})
 tick()
 draw()
 const clock=window.setInterval(tick,1000)
 frame=requestAnimationFrame(animate)
 signal.addEventListener('abort',()=>{cancelAnimationFrame(frame);clearInterval(clock)})
 return close
}


// The quest cursor is the receipt. Reopening from either side of a save
// restores the punched sheet, the right button and the existing wallet.
export function showWolfBoard(play:HTMLElement,s:State,save:()=>void,done:()=>void){
 const {el,signal,finish,close}=overlay(play,'wolf-board','黑狼悬赏榜',done)
 el.innerHTML=wantedWall()+`
  <button type="button" class="wb-claim" hidden>领取赏金</button>
  <button type="button" class="wb-trial" hidden>立即审讯</button>
  <button type="button" class="wb-receipt" hidden aria-label="收下赏金，返回悬赏榜">
    ${crest('chest','获得赏金')}
    <div class="wb-rewards">${resources(bountyPay).map(p=>`<div>${itemFrame(p)}<span>${p.name}</span></div>`).join('')}</div>
    <small>轻触继续</small>
  </button>`
 const poster=el.querySelector<HTMLElement>('.wi-sheet')!
 poster.insertAdjacentHTML('beforeend',`
  <button type="button" class="wb-post" hidden aria-label="揭下黑狼水野源太的通缉令"></button>
  <div class="wb-punches" hidden><b></b><b></b><b></b></div>`)
 const button=(name:string)=>el.querySelector<HTMLButtonElement>('.wb-'+name)!
 const post=button('post'),claim=button('claim'),trial=button('trial'),receipt=button('receipt')
 const holes=el.querySelector<HTMLElement>('.wb-punches')!,timer=el.querySelector('time')!
 const tick=()=>{timer.textContent=wantedClock()}
 tick()
 const interval=window.setInterval(tick,1000)
 const wait=(ms:number,fn:()=>void)=>{
  const handle=window.setTimeout(()=>{if(!signal.aborted)fn()},ms)
  signal.addEventListener('abort',()=>window.clearTimeout(handle),{once:true})
 }
 signal.addEventListener('abort',()=>window.clearInterval(interval),{once:true})
 function state(phase:'poster'|'punch'|'claim'|'receipt'|'trial'){
  el.dataset.step=phase
  post.hidden=phase!=='poster'
  holes.hidden=phase==='poster'
  claim.hidden=phase!=='claim'
  trial.hidden=phase!=='trial'
  receipt.hidden=phase!=='receipt'
 }
 function advance(phase:'poster'|'claim'){
  if(!s.land||signal.aborted||el.dataset.step!==phase||wolfBoardStep(current(s))!==phase)return false
  const cursor=s.land.cursor
  landAct(s,cursor)
  if(s.land.cursor===cursor)return false
  save()
  return true
 }
 post.addEventListener('click',()=>{
  if(!advance('poster'))return
  state('punch')
  fx('katana')
  wait(165,()=>fx('slash'))
  wait(335,()=>fx('impact'))
  wait(665,()=>{state('claim');fx('seal')})
 },{signal})
 claim.addEventListener('click',()=>{
  if(!advance('claim'))return
  state('receipt')
  receipt.disabled=true
  wait(390,()=>{receipt.disabled=false})
  fx('chest')
 },{signal})
 receipt.addEventListener('click',()=>{
  if(el.dataset.step!=='receipt'||receipt.disabled)return
  state('trial')
  fx('page')
 },{signal})
 trial.addEventListener('click',()=>{
  if(el.dataset.step!=='trial'||wolfBoardStep(current(s))!=='trial')return
  fx('stampHeavy')
  finish()
 },{signal})
 const step=wolfBoardStep(current(s))
 if(!step){finish();return close}
 state(step)
 fx('page')
 return close
}

export function showExploration(play:HTMLElement,index:number,done:()=>void){
 const title='探索 '+index+' · '+(zones[index-1]?.name??'城外')
 const {el,signal,finish,close}=overlay(play,'exploration-intro',title,done)
 el.innerHTML=`<div class="ei-sash">
   <div class="ei-band"></div><div class="ei-sun"></div>
   <div class="ei-scroll" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
   <strong>${title}</strong>
  </div>`
 fx('map')
 const timer=window.setTimeout(finish,1530)
 signal.addEventListener('abort',()=>clearTimeout(timer))
 return close
}
