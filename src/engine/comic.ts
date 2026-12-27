import {Vector3,type Object3D,type Camera} from 'three'

const clamp=(x:number)=>Math.min(1,Math.max(0,x))
const ease=(x:number)=>1-(1-clamp(x))**3

// Spoken text lives in the portrait. Only a silent, animated marker belongs to the actor.
export function speakingDots(canvas:HTMLCanvasElement){
 const el=document.createElement('div'),pos=new Vector3()
 el.className='actor-talking';el.hidden=true;el.setAttribute('aria-hidden','true')
 el.innerHTML='<svg viewBox="0 0 88 72"><path d="M40 56C20 55 2 46 2 30C2 -7 86 -7 86 30Q86 52 51 56L43 69Z" fill="#fff6e4" stroke="#201710" stroke-width="3" stroke-linejoin="round"/><g fill="#241a19"><circle cx="24" cy="29" r="6"/><circle cx="44" cy="29" r="6"/><circle cx="64" cy="29" r="6"/></g></svg>'
 const dots=Array.from(el.querySelectorAll('circle'))
 canvas.after(el)
 return (cam:Camera,head?:Object3D,role='',time=0)=>{
  if(!head||!role){el.hidden=true;return}
  for(let o:Object3D|null=head;o;o=o.parent)if(!o.visible){el.hidden=true;return}
  head.getWorldPosition(pos).applyMatrix4(cam.matrixWorldInverse)
  pos.y+=.49
  pos.applyMatrix4(cam.projectionMatrix)
  const x=(1+pos.x)*50,y=(1-pos.y)*50
  el.hidden=pos.z>1||pos.z< -1||x<5||x>95||y<5||y>78
  if(el.hidden)return
  if(el.dataset.speaker!==role)el.dataset.speaker=role
  el.style.left=x+'%';el.style.top=y+'%'
  el.style.transform='translate(-50%,calc(-100% - 1cqw)) scale('+(.58+.42*ease(time/.14))+')'
  const count=Math.min(3,Math.floor((time%1.2)*5))
  dots.forEach((d,i)=>d.style.opacity=i<count?'1':'0')
 }
}

export type SoundMark={at:number,word:string,point:Vector3|Object3D,dx:number,dy:number,angle:number,size:number,span?:number}
// Effects are evaluated on film time, including pauses and jumps. Simultaneous impacts
// keep independent anchors, easing and fade-outs.
export function soundMarks(canvas:HTMLCanvasElement){
 const live=new Map<SoundMark,HTMLElement>(),p=new Vector3()
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches
 function make(mark:SoundMark){
  const el=document.createElement('div')
  el.className='comic-sound';el.setAttribute('aria-hidden','true')
  el.style.fontSize=mark.size+'cqw'
  for(const glyph of mark.word){
   const i=document.createElement('i')
   i.textContent=glyph
   el.append(i)
  }
  canvas.after(el);live.set(mark,el)
  return el
 }
 return {
  draw(cam:Camera,marks:SoundMark[],time:number){
   for(const [m,el] of live)if(!marks.includes(m)||time<m.at||time>=m.at+(m.span??.91)){el.remove();live.delete(m)}
   for(const m of marks){
    const t=time-m.at,span=m.span??.91
    if(t<0||t>=span)continue
    const el=live.get(m)??make(m)
    if(m.point instanceof Vector3)p.copy(m.point)
    else m.point.getWorldPosition(p)
    p.project(cam)
    el.hidden=p.z< -1||p.z>1||Math.abs(p.x)>1.03||Math.abs(p.y)>1.03
    if(el.hidden)continue
    const scale=still?1:.15+.99*ease(t/.15)-.14*ease((t-.15)/.14)
    const lift=still?0:3*t/span
    const x=Math.max(14,Math.min(86,(1+p.x)*50+m.dx))
    el.style.left=x+'%';el.style.top=(1-p.y)*50+'%'
    el.style.transform='translate(-50%,calc(-50% + '+(m.dy-lift)+'cqw)) rotate('+m.angle+'deg) skewX(-11deg) scale('+scale+')'
    el.style.opacity=String(clamp(t/.048)*clamp((span-t)/.31))
   }
  },
  dispose(){for(const el of live.values())el.remove();live.clear()}
 }
}
