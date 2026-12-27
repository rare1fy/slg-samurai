import {busts} from './cast-art'
import {fx} from './foley'
import './wolf-warrant.css'

// Cover the handoff to the formation camera and clear independently of the
// map draw loop, which is paused once combat takes over the canvas.
export function wolfBattleCut(play:HTMLElement){
 const cover=document.createElement('div')
 cover.className='wolf-cut'
 cover.setAttribute('aria-hidden','true')
 play.append(cover)
 const fade=cover.animate([{opacity:0},{opacity:1,offset:.37},{opacity:1,offset:.69},{opacity:0}],
  {duration:530,easing:'linear'})
 fade.onfinish=fade.oncancel=()=>cover.remove()
}

// The notice is a short insert between confirming the encounter and hearing
// the outlaw. The live map stays in place beneath it for the portrait scene.
export function showWolfWarrant(play:HTMLElement,done:()=>void){
 const el=document.createElement('div')
 el.className='wolf-warrant'
 el.setAttribute('role','dialog')
 el.setAttribute('aria-label','奉行所通缉令，黑狼水野源太')
 el.tabIndex=-1
 el.innerHTML=`<article>
  <div class="ww-border">
   <header><i>赤松</i><h2>通缉令</h2><i>奉行</i></header>
   <div class="ww-ink">
    <img src="${busts[166]}" draggable="false" alt="水野源太">
    <b>黑狼</b>
   </div>
   <h3>水野源太</h3>
   <p>赤鬼众头领　生擒重赏</p>
  </div>
 </article>`
 play.append(el)
 el.focus({preventScroll:true})
 fx('page')
 const start=performance.now()
 let closing=false
 const finish=()=>{
  if(closing||performance.now()-start<460)return
  closing=true
  window.clearTimeout(timer)
  el.classList.add('ww-away')
  window.setTimeout(()=>{el.remove();done()},163)
 }
 const timer=window.setTimeout(finish,2200)
 el.addEventListener('click',e=>{e.stopPropagation();finish()})
 el.addEventListener('keydown',e=>{
  e.stopPropagation()
  if(!e.repeat&&['Enter',' ','Escape'].includes(e.key)){e.preventDefault();finish()}
 })
}
