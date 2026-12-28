import {Vector3,type Camera} from 'three'
import {siegeLines} from '../siege-lines.ts'
import {dialogue} from '../lines.ts'
import {aperture} from '../articulation.ts'
import {speakFace} from '../../art/edo-cast/face.js'
import {prepareVoice,speak,voiceClock,voicePending} from '../voice'
import type {Person} from './people'

const clamp=(lo:number,x:number,hi:number)=>Math.max(lo,Math.min(x,hi))
const ease=(t:number)=>1-(1-clamp(0,t,1))**3

// Keep the tail attached to the projected head when the body reaches a screen edge.
function outline(w:number,h:number,tip:number,drop:number){
 const b=clamp(3.4,tip+(w*.5-tip)*.31,w-3.4),r=1.57
 return [
  'M'+r+' 0 H'+(w-r),'Q'+w+' 0 '+w+' '+r,'V'+(h-r),'Q'+w+' '+h+' '+(w-r)+' '+h,
  'H'+(b+1.6),'L'+tip+' '+(h+drop),'L'+(b-1.6)+' '+h,
  'H'+r,'Q0 '+h+' 0 '+(h-r),'V'+r,'Q0 0 '+r+' 0Z'
 ].join(' ')
}
type Slot={el:HTMLElement,width:number,height:number,rim:SVGPathElement,plate:SVGPathElement}
const svgNS='http://www.w3.org/2000/svg'

export function siegeBubbles(canvas:HTMLCanvasElement,people:Person[]){
 // Siege speech is driven by the sequence, including off-screen calls and cut-ins.
 const labels=siegeLines.map(({id,...label})=>label)
 return headBubbles(canvas,[...labels,{step:'timber',at:2.52,span:1.05,actor:3,bubble:dialogue('gate_timber_3','荒木到了！'),dx:-5,lift:8}],id=>people[id])
}
export type Callout={actor:number,step:string,at:number,span:number,bubble:string,dx:number,lift:number,speaker?:string,id?:string}
export function headBubbles(canvas:HTMLElement,lines:Callout[],resolve:(id:number)=>Pick<Person,'head'> & {root:{visible:boolean}} & Partial<Pick<Person,'mouth'>>|undefined,minY=24){
 const layer=document.createElement('div')
 layer.className='siege-words'
 layer.setAttribute('aria-live','polite')
 layer.setAttribute('aria-relevant','additions')
 canvas.after(layer)
 const head=new Vector3()
 const live=new Map<Callout,Slot>()
 const spoken=new WeakSet<Callout>()
 const started=new WeakMap<Callout,number>()
 const queue:Callout[]=[]
 let lastStep=''
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const isSpeaking=(c:Callout)=>!!c.id&&spoken.has(c)&&voicePending('land',c.id)
 function nextUpcoming(c:Callout){
  let best:Callout|undefined
  for(const next of lines){
   if(next.step!==c.step||next.at<=c.at||!next.id||spoken.has(next))continue
   if(!best||next.at<best.at)best=next
  }
  return best
 }
 function enqueue(c:Callout){
  if(!queue.includes(c)){
   queue.push(c)
   queue.sort((a,b)=>a.at-b.at)
  }
  if(queue[0]?.id)prepareVoice('land',queue[0].id)
 }
 function say(c:Callout,age:number,delayed=false){
  if(!c.id||spoken.has(c))return
  if(voicePending('land')){
   enqueue(c)
   return
  }
  spoken.add(c)
  started.set(c,delayed?age:c.at)
  const atQueue=queue.indexOf(c)
  if(atQueue>=0)queue.splice(atQueue,1)
  speak('land',c.id)
  const upcoming=queue.find(next=>next.step===c.step&&next.id&&!spoken.has(next))??nextUpcoming(c)
  if(upcoming?.id)prepareVoice('land',upcoming.id)
 }
 function start(c:Callout,w:number){
  const el=document.createElement('span')
  el.className='siege-bubble'
  el.dataset.actor=String(c.actor)
  const title=document.createElement('span')
  title.textContent=c.bubble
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
  return slot
 }
 return {
  draw(camera:Camera,step:string,age:number,w:number,h:number){
   if(step!==lastStep){
    lastStep=step
    queue.length=0
   }
   while(queue.length&&!voicePending('land')){
    const q=queue.shift()!
    if(q.step!==step||spoken.has(q))continue
    if(age>=q.at&&age<q.at+Math.max(q.span,1.5)+2.5){
     say(q,age,true)
     break
    }
   }
   for(const c of lines){
    if(step!==c.step||!c.id||spoken.has(c))continue
    if(age>=c.at&&age<c.at+c.span)say(c,age)
   }
   const active=(c:Callout)=>{
    if(c.step!==step)return false
    if(c.id&&!spoken.has(c))return false
    const origin=started.get(c)??c.at
    const t=age-origin
    return t>=0&&(t<c.span||isSpeaking(c))
   }
   for(const [c,{el}] of live){
    if(active(c))continue
    el.remove();live.delete(c)
   }
   for(const c of lines){
    if(!active(c))continue
    const origin=started.get(c)??c.at
    const t=age-origin
    const person=resolve(c.actor)
    if(!person)continue
    const slot=live.get(c)
    // Offset in camera space. A bow or stagger turns the character's
    // local up vector toward the ground, but the tip stays above the hair.
    person.head.getWorldPosition(head).applyMatrix4(camera.matrixWorldInverse)
    const e=person.head.matrixWorld.elements
    head.y+=.49*Math.hypot(e[4],e[5],e[6])
    head.applyMatrix4(camera.projectionMatrix)
    const x=(1+head.x)*50,y=(1-head.y)*50*h/w
    if(!person.root.visible||head.z>1||head.z< -1||x<0||x>100||y<minY+2||y>100*h/w){
     if(slot)slot.el.hidden=true
     continue
    }
    const {el,width,height,rim,plate}=slot??start(c,w)
    el.hidden=false
    const left=clamp(2.2,x+c.dx-width/2,97.8-width)
    const lift=Math.min(c.lift*.82,y-minY)
    const fadeOut=isSpeaking(c)?1:ease((c.span-t)/.19)
    const alpha=ease(t/.14)*fadeOut
    const d=reduced?0:1.15*(1-alpha)
    el.style.transform='translate('+left+'cqw,'+(y-lift+d)+'cqw) translateY(-100%)'
    const path=outline(width,height,x-left,lift-d)
    rim.setAttribute('d',path)
    plate.setAttribute('d',path)
    el.style.opacity=String(alpha)
    // Speak with the face alone. Prefer real audio envelope when voiced.
    const jaw=c.id?aperture(c.id,voiceClock(c.id,'land')):undefined
    if(jaw!==undefined)speakFace(person.head,'talk',age,jaw)
    else if(person.mouth)person.mouth.visible=t<Math.min(c.span-.17,c.bubble.length*.23)&&Math.sin(t*24)>-.31
   }
  },
  dispose(){live.clear();queue.length=0;lastStep='';layer.remove()}
 }
}
