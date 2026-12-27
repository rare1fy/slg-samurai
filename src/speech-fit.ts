// Size against the full localized sentence, before its first typewriter frame.
// Only remeasure when a new sentence, a font or the viewport changes.
const lines=new WeakMap<HTMLElement,string>()
let watch:ResizeObserver|undefined
const selector='#story #say, .pg-talk>span, .film-speech>div>p, .bt-exchange>span, .jc-tale'
function fit(el:HTMLElement){
 const text=lines.get(el)
 if(!text||!el.isConnected||!el.clientWidth||el.closest('[data-cue="p3-0_9"]'))return
 const host=el.closest<HTMLElement>('#play')
 if(!host)return
 const css=getComputedStyle(el)
 const width=el.clientWidth-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight)
 if(width<=0)return
 const unit=host.clientWidth/100
 // Use the browser's real wrapping, including punctuation and fallback glyphs.
 const probe=document.createElement('div')
 probe.setAttribute('aria-hidden','true')
 Object.assign(probe.style,{position:'absolute',inset:'0 auto auto 0',visibility:'hidden',pointerEvents:'none',
  width:width+'px',margin:'0',padding:'0',border:'none',height:'auto',fontFamily:css.fontFamily,fontWeight:css.fontWeight,
  letterSpacing:css.letterSpacing,lineHeight:'1.48',lineBreak:css.lineBreak,overflowWrap:'anywhere',whiteSpace:'normal'})
 probe.textContent=text
 host.append(probe)
 function fits(size:number){
  probe.style.fontSize=(size*unit)+'px'
  return probe.getBoundingClientRect().height<=20.5*unit&&probe.scrollWidth<=Math.ceil(width)
 }
 let size=4.5
 if(!fits(size)){
  let low=1,high=45
  while(low+1<high){
   const mid=(low+high)>>1
   if(fits(mid/10))low=mid
   else high=mid
  }
  size=low/10
 }
 probe.remove()
 el.style.setProperty('--line-size',size+'cqw')
}
export function fitSpeech(el:HTMLElement,text:string){
 if(lines.get(el)===text)return
 lines.set(el,text)
 if(typeof ResizeObserver==='undefined')return
 if(!watch){
  watch=new ResizeObserver(entries=>{for(const entry of entries)fit(entry.target as HTMLElement)})
  document.fonts?.addEventListener('loadingdone',()=>document.querySelectorAll<HTMLElement>(selector).forEach(fit))
 }
 watch.observe(el)
 // Measure immediately when visible so the first painted frame uses the
 // final font size; recheck in a microtask if the panel unhides later.
 if(el.clientWidth)fit(el)
 else queueMicrotask(()=>fit(el))
}
