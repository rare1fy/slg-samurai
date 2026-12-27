import type {InnDisplay} from './pxui/inn'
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

// The player inspects the notice before the outlaw speaks. The live map
// stays in place under the paper until the player dismisses it.
export function showWolfWarrant(display:InnDisplay,done:()=>void){
 const start=performance.now()
 let closing=false
 const finish=(action:string)=>{
  if(action!=='warrant'||closing||performance.now()-start<460)return
  closing=true
  window.removeEventListener('keydown',key,true)
  display({page:'warrant',closing:performance.now()},finish)
  window.setTimeout(()=>{display(null);done()},180)
 }
 function key(e:KeyboardEvent){
  if(e.repeat||!['Enter',' ','Escape'].includes(e.key))return
  e.preventDefault();e.stopImmediatePropagation();finish('warrant')
 }
 window.addEventListener('keydown',key,true)
 display({page:'warrant'},finish)
 fx('page')
}
