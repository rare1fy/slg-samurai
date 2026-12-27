import * as T from 'three'
import {daylight} from '../engine/edo-scenes/daylight'
import {drawWarm,releaseWarm} from '../engine/warm-render'
import {mobile,sizeScene,frameGate,adjustScene} from '../engine/frame-budget'
import {fx} from '../foley'
import type {Activity,Stage} from './types'
import './inspection.css'

export type Exercise={
 id:string
 title:string
 create:(stage:Stage)=>Activity
}

// A close-up owns input and its own camera. Its caller keeps the station or
// hearing paused, and commits the quest action only after the result is shown.
export function inspect(host:HTMLElement,exercise:Exercise,complete:()=>void,leave?:()=>void,display?:Stage['display']){
 const layer=document.createElement('div')
 layer.id='inspection'
 layer.dataset.kind=exercise.id
 layer.setAttribute('role','dialog')
 layer.setAttribute('aria-modal','true')
 layer.setAttribute('aria-label',exercise.title)
 layer.tabIndex=-1
 layer.innerHTML=`<canvas aria-hidden="true"></canvas>
  <header><i>验</i><strong></strong><span></span><div><b></b></div></header>
  <footer><p role="status"></p></footer><i class="inspect-cursor" hidden></i>
  <button aria-label="退出回看" hidden>×</button>`
 const canvas=layer.querySelector('canvas')!,label=layer.querySelector('span')!
 const bar=layer.querySelector('b')!,prompt=layer.querySelector('p')!
 const cursor=layer.querySelector<HTMLElement>('.inspect-cursor')!,exit=layer.querySelector('button')!
 layer.querySelector('strong')!.textContent=exercise.title
 exit.hidden=!leave
 host.append(layer)
 layer.focus({preventScroll:true})
 const renderer=new T.WebGLRenderer({canvas,antialias:!mobile})
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.75))
 const scene=new T.Scene(),root=new T.Group(),camera=new T.PerspectiveCamera(40,1,.025,70)
 scene.add(root)
 const {sun}=daylight(scene,1024)
 sun.position.set(-3,5,3)
 Object.assign(sun.shadow.camera,{left:-2.7,right:2.7,top:2.7,bottom:-2.7,near:.1,far:18})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.bias=-.0002
 sun.shadow.normalBias=.005
 function resize(){
  const {clientWidth:w,clientHeight:h}=canvas
  if(!w||!h)return
  camera.aspect=w/h
  camera.updateProjectionMatrix()
  sizeScene(renderer,w,h)
 }
 resize()
 let time=0,last=0,raf=0,ending=0,closed=false,active:number|null=null
 let x=.5,y=.55
 const held=new Set<string>()
 function progress(n:number,total:number){
  const fraction=T.MathUtils.clamp(n/total,0,1),pct=Math.floor(100*fraction)+'%'
  layer.dataset.progress=pct
  bar.style.width=pct
  label.textContent=total>1&&total<10&&Number.isInteger(n)?n+' / '+total:pct
 }
 progress(0,1)
 const game=exercise.create({host:layer,root,scene,camera,progress,display,
  hint(text){if(!ending&&prompt.textContent!==text)prompt.textContent=text},
  finish(text){
   if(ending)return
   ending=time+1.2
   progress(1,1)
   layer.dataset.done='true'
   prompt.textContent=text
   layer.querySelector('header i')!.textContent='成'
   exit.hidden=cursor.hidden=true
   fx('seal')
  }
 })
 camera.updateProjectionMatrix()
 function close(callback:()=>void){
  if(closed)return
  closed=true
  cancelAnimationFrame(raf)
  window.removeEventListener('resize',resize)
  window.removeEventListener('blur',pause)
  window.removeEventListener('keydown',key,true)
  window.removeEventListener('keyup',key,true)
  document.removeEventListener('visibilitychange',pause)
  game.dispose?.()
  root.traverse(o=>{
   if(o instanceof T.InstancedMesh)o.dispose()
   if(o instanceof T.Mesh&&o.name==='FaceSticker'){
    o.geometry.dispose();o.material.map?.dispose();o.material.dispose()
   }
  })
  scene.clear();sun.shadow.dispose()
  releaseWarm(renderer);renderer.dispose();renderer.forceContextLoss()
  layer.remove()
  callback()
 }
 function pause(){
  last=0
  held.clear()
  if(active!==null&&!ending)game.pointer('cancel',x,y)
  active=null
 }
 function point(e:PointerEvent,action:'down'|'move'|'up'){
  const r=canvas.getBoundingClientRect()
  x=T.MathUtils.clamp((e.clientX-r.left)/r.width,0,1)
  y=T.MathUtils.clamp((e.clientY-r.top)/r.height,0,1)
  game.pointer(action,x,y)
 }
 layer.onpointerdown=layer.onpointerup=layer.onclick=e=>e.stopPropagation()
 canvas.onpointerdown=e=>{
  if(ending||active!==null||!e.isPrimary||e.button!==0)return
  cursor.hidden=true;held.clear()
  active=e.pointerId
  canvas.setPointerCapture(active)
  point(e,'down')
 }
 canvas.onpointermove=e=>{if(!ending&&e.pointerId===active)point(e,'move')}
 canvas.onpointerup=e=>{
  if(!ending&&e.pointerId===active)point(e,'up')
  if(e.pointerId===active)active=null
 }
 canvas.onlostpointercapture=canvas.onpointercancel=e=>{if(e.pointerId===active)pause()}
 exit.onclick=()=>{if(leave&&!ending)close(leave)}
 function key(e:KeyboardEvent){
  e.stopImmediatePropagation()
  if(ending)return
  if(e.type==='keyup'){
   held.delete(e.key)
   if(e.key===' '&&active===-1){game.pointer('up',x,y);active=null}
   return
  }
  if(e.ctrlKey||e.altKey||e.metaKey)return
  if(e.key==='Escape'&&leave){close(leave);return}
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(e.key))return
  e.preventDefault()
  if(e.repeat||active!==null&&active!==-1)return
  cursor.hidden=false
  if(e.key===' '){active=-1;game.pointer('down',x,y)}
  else held.add(e.key)
 }
 const due=frameGate()
 function frame(now:number){
  if(closed)return
  raf=requestAnimationFrame(frame)
  if(!due(now))return
  adjustScene(renderer,now)
  if(document.hidden)return
  const dt=last?Math.max(0,Math.min(.1,(now-last)*.001)):0
  last=now;time+=dt
  if(ending&&time>=ending){close(complete);return}
  if(!cursor.hidden&&!ending){
   x=T.MathUtils.clamp(x+dt*(+held.has('ArrowRight')-+held.has('ArrowLeft')),0,1)
   y=T.MathUtils.clamp(y+dt*camera.aspect*(+held.has('ArrowDown')-+held.has('ArrowUp')),0,1)
   cursor.style.left=x*100+'%';cursor.style.top=y*100+'%'
   if(active===-1&&held.size)game.pointer('move',x,y)
  }
  game.frame(dt,time)
  game.renderInset?.(renderer)
  drawWarm(renderer,scene,camera,exercise.id==='range'?'outdoor':'inspection',camera.userData.focusDistance)
 }
 window.addEventListener('resize',resize)
 window.addEventListener('blur',pause)
 window.addEventListener('keydown',key,true)
 window.addEventListener('keyup',key,true)
 document.addEventListener('visibilitychange',pause)
 raf=requestAnimationFrame(frame)
}
