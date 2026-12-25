import {Vector3,type Camera} from 'three'
import {siegeLines,type SiegeLine} from '../siege-lines.ts'
import {dialogue} from '../lines.ts'
import {speak} from '../voice'
import type {Person} from './people'

const clamp=(lo:number,x:number,hi:number)=>Math.max(lo,Math.min(x,hi))
const ease=(t:number)=>1-(1-clamp(0,t,1))**3

// Match the cut corners on the roster nameplate. A shared outline keeps
// the gilt edge continuous around the pointer, even at the screen edge.
function outline(w:number,h:number,tip:number,drop:number){
 const b=clamp(4.25,tip+(w*.5-tip)*.24,w-4.25)
 return [
  'M1.5 0H'+(w-1.5),'q0 1.16 1.5 1.5','V'+(h-1.5),'q-1.5 .34 -1.5 1.5',
  'H'+(b+1.66),'L'+tip+' '+(h+drop),'L'+(b-1.66)+' '+h,
  'H1.5Q1.5 '+(h-1.16)+' 0 '+(h-1.5),'V1.5Q1.5 1.16 1.5 0Z'
 ].join(' ')
}
type Slot={el:HTMLElement,width:number,height:number,rim:SVGPathElement,plate:SVGPathElement}
const svgNS='http://www.w3.org/2000/svg'

export function siegeBubbles(canvas:HTMLCanvasElement,people:Person[]){
 const layer=document.createElement('div')
 layer.className='siege-words'
 layer.setAttribute('aria-live','polite')
 layer.setAttribute('aria-relevant','additions')
 canvas.after(layer)
 // The two fills have the same light direction as the lacquered dialogue bars.
 layer.innerHTML='<svg aria-hidden="true" width="0" height="0"><defs>'+
  '<linearGradient id="gate-indigo" x2="0" y2="1"><stop stop-color="#294653"/><stop offset=".55" stop-color="#182e3b"/><stop offset="1" stop-color="#12222f"/></linearGradient>'+
  '<linearGradient id="gate-red" x2="0" y2="1"><stop stop-color="#853f30"/><stop offset=".6" stop-color="#59251f"/><stop offset="1" stop-color="#3b1c1c"/></linearGradient>'+
  '</defs></svg>'
 const head=new Vector3()
 const live=new Map<SiegeLine,Slot>()
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 function start(c:SiegeLine,w:number){
  const el=document.createElement('span')
  el.className='siege-bubble'
  el.dataset.actor=String(c.actor)
  const title=document.createElement('span')
  title.textContent=dialogue(c.id,c.bubble)
  const enemy=c.speaker==='deputy'||c.speaker==='thug'
  el.dataset.side=enemy?'raiders':'town'
  const svg=document.createElementNS(svgNS,'svg')
  svg.setAttribute('aria-hidden','true')
  const rim=document.createElementNS(svgNS,'path')
  const plate=document.createElementNS(svgNS,'path')
  svg.append(rim,plate)
  el.append(svg,title)
  layer.append(el)
  const rect=el.getBoundingClientRect()
  const width=100*rect.width/w,height=100*rect.height/w
  svg.setAttribute('viewBox','0 0 '+width+' '+height)
  const slot={el,width,height,rim,plate}
  live.set(c,slot)
  speak('land',c.id)
  return slot
 }
 return {
  draw(camera:Camera,step:string,age:number,w:number,h:number){
   for(const [c,{el}] of live){
    if(c.step===step&&age>=c.at&&age<c.at+c.span)continue
    el.remove();live.delete(c)
   }
   for(const c of siegeLines){
    const t=age-c.at
    if(step!==c.step||t<0||t>=c.span)continue
    const person=people[c.actor]
    const slot=live.get(c)
    // Offset in camera space. A bow or stagger turns the character's
    // local up vector toward the ground, but the tip stays above the hair.
    person.head.getWorldPosition(head).applyMatrix4(camera.matrixWorldInverse)
    head.y+=.49
    head.applyMatrix4(camera.projectionMatrix)
    const x=(1+head.x)*50,y=(1-head.y)*50*h/w
    if(!person.root.visible||head.z>1||head.z< -1||x<0||x>100||y<26||y>100*h/w){
     if(slot)slot.el.hidden=true
     continue
    }
    const {el,width,height,rim,plate}=slot??start(c,w)
    el.hidden=false
    const left=clamp(2.2,x+c.dx-width/2,97.8-width)
    const lift=Math.min(c.lift*.82,y-24)
    const alpha=ease(t/.14)*ease((c.span-t)/.19)
    const d=reduced?0:1.15*(1-alpha)
    el.style.transform='translate('+left+'cqw,'+(y-lift+d)+'cqw) translateY(-100%)'
    const path=outline(width,height,x-left,lift-d)
    rim.setAttribute('d',path)
    plate.setAttribute('d',path)
    el.style.opacity=String(alpha)
    // Speak with the face alone. Keep the attack and its weapon sockets intact.
    person.mouth.visible=t<Math.min(c.span-.17,c.bubble.length*.23)&&Math.sin(t*24)>-.31
   }
  },
  dispose(){live.clear();layer.remove()}
 }
}
