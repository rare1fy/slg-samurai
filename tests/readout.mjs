// Record input origins and actual media events across scene changes. Does not alter playback.
export async function recordHandoffs(page,log=console.log){
 page.on('console',msg=>{if(msg.text().startsWith('[play]'))log(msg.text())})
 await page.addInitScript(()=>{
  const say=(...args)=>console.info('[play]',Math.round(performance.now()),...args)
  for(const name of ['pointerdown','pointerup','click','keydown','visibilitychange'])document.addEventListener(name,e=>{
   say(name,e.detail??'',e.pointerType||'',e.sourceCapabilities?.firesTouchEvents||false,e.target?.id||e.target?.tagName||'',document.querySelector('#story')?.dataset.cue||'-')
  },true)
  const original=HTMLMediaElement.prototype.play
  const seen=new WeakSet()
  HTMLMediaElement.prototype.play=function(...args){
   if(!seen.has(this)){
    seen.add(this)
    const label=this.dataset.voice||(this.dataset.track?'BGM/'+this.dataset.track:'')
    if(label)for(const name of ['playing','waiting','ended','pause','error'])this.addEventListener(name,()=>say(label,name,this.currentTime,this.duration))
   }
   return original.apply(this,args)
  }
  setInterval(()=>{
   const t=document.querySelector('#story:not([hidden])')
   if(t)say(t.dataset.cue,t.className,t.dataset.reading||'',document.visibilityState)
  },3500)
 })
}
