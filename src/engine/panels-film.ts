import {fitSpeech} from '../speech-fit.ts'
import {busts} from '../cast-art'
import type {Camera, Object3D} from 'three'
import {speakingDots} from './comic'

const clamp=(x:number)=>Math.min(1,Math.max(0,x))
const cutins:[number,number,number,string,string,string][]=[
 [20.04,22.58,137,'荒木甚内','鬼头，来战！','high'],
 [22.62,24.5,176,'鬼头玄蕃','谁敢退！','right'],
 [24.54,26.13,155,'赤鬼众','左翼破了！','left'],
 [26.22,28.35,162,'赤鬼众','快撤！','right']
]
export function battlePanels(canvas:HTMLCanvasElement){
 const el=document.createElement('div')
 el.className='gate-comic';el.hidden=true
 el.innerHTML='<div></div><img alt=""><strong></strong><span></span>'
 const art=el.querySelector('img')!,name=el.querySelector('strong')!,words=el.querySelector('span')!
 canvas.after(el)
 let showing=-1
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches
 return (t:number)=>{
  const i=cutins.findIndex(([a,b])=>t>=a&&t<b)
  el.hidden=i<0
  if(i<0){showing=-1;return}
  const [a,b,id,who,line,side]=cutins[i]
  if(i!==showing){
   el.dataset.side=side;art.src=busts[id];name.textContent=who;words.textContent=line
   showing=i
  }
  const f=clamp((t-a)/.19),g=clamp((b-t)/.17)
  el.style.opacity=String(Math.min(1,f*3,g))
  el.style.transform=still?'none':'translateX('+(side==='right'?1:-1)*((1-f)**3*66+(1-g)**2*24)+'%) scale('+(1+.07*Math.sin(Math.PI*f))+')'
 }
}

export type Speech=[at:number,id:number,actor:Object3D|undefined,title:string,words:string]
export function portraitSpeech(canvas:HTMLCanvasElement){
 const el=document.createElement('div'),dots=speakingDots(canvas)
 el.className='film-speech';el.hidden=true
 el.innerHTML='<img alt=""><div><strong></strong><p></p></div>'
 const art=el.querySelector('img')!,name=el.querySelector('strong')!,copy=el.querySelector('p')!
 canvas.after(el)
 return (cam:Camera,time:number,lines:Speech[])=>{
  let line:Speech|undefined
  for(const o of lines)if(time>=o[0])line=o
  el.hidden=!line
  if(!line){dots(cam);return}
  const [at,id,actor,title,words]=line,t=time-at
  if(el.dataset.actor!==String(id)){
   art.src=busts[id];el.dataset.actor=String(id)
   name.textContent=title
  }
  const text=words.slice(0,1+Math.floor(t*23))
  if(text!==copy.textContent||copy.dataset.unread!==words.slice(text.length)){
   copy.textContent=text;copy.dataset.unread=words.slice(text.length)
   fitSpeech(copy,words)
  }
  const k=1-clamp(t/.19)
  art.style.transform='translateX('+(id===141?-1:1)*22*k*k+'%)'
  dots(cam,actor,String(id),t)
 }
}

