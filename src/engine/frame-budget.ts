import type {WebGLRenderer} from 'three'

// Only the 3D canvases share this budget. CSS coordinates, picking, text and
// PXUI remain at their native resolution even while the scene scales down.
export const mobile=typeof navigator!=='undefined'&&(
 /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)||
 (navigator.maxTouchPoints>1&&/Macintosh/.test(navigator.userAgent))
)
const limited=mobile&&((navigator as Navigator&{deviceMemory?:number}).deviceMemory??8)<=4
export const shadowLimit=mobile?(limited?768:1024):2048

// Keep an absolute deadline on 90/120 Hz displays. Callers only update their
// clocks on admitted frames so skipped callbacks do not slow game time.
export function frameGate(enabled=mobile){
 let due=0,period=0
 return (now:number,idle=false)=>{
  if(!enabled)return true
  const ms=1000/(idle?30:60)
  if(ms!==period||now>due+ms||now<due-2*ms){period=ms;due=now}
  if(now+.75<due)return false
  due+=ms
  return true
 }
}

export class SceneBudget {
 private last=0
 private total=0
 private frames=0
 private healthy=0
 private level=0
 private readonly widths=limited?[600,522,450]:[720,612,504]
 width=0
 height=0
 // Don't react to a single shader compilation, a menu, or a background tab.
 // Recover one step only after several good windows to avoid resize churn.
 sample(now:number,idle=false){
  const elapsed=this.last?now-this.last:0
  this.last=now
  if(idle||elapsed>1000||elapsed<=0){
   this.total=this.frames=this.healthy=0
   return false
  }
  // Bound the influence of a single hitch, but count repeated long frames
  // so that a struggling device doesn't keep restarting its sample window.
  this.total+=Math.min(100,elapsed);this.frames++
  if(this.total<1600)return false
  const average=this.total/this.frames
  this.total=this.frames=0
  this.healthy=average<18.5?this.healthy+1:0
  if(average>22&&this.level<this.widths.length-1)this.level++
  else if(this.healthy>=4&&this.level>0){this.level--;this.healthy=0}
  else return false
  return true
 }
 fit(r:WebGLRenderer){
  const ratio=r.getPixelRatio()
  const cap=this.widths[this.level]
  const scale=Math.min(1,cap/(ratio*this.width),Math.sqrt(2.2*cap*cap/(this.width*this.height))/ratio)
  const w=Math.max(1,Math.round(this.width*ratio*scale)),h=Math.max(1,Math.round(this.height*ratio*scale))
  if(r.domElement.width!==w||r.domElement.height!==h)r.setSize(w/ratio,h/ratio,false)
 }
}
const budgets=new WeakMap<WebGLRenderer,SceneBudget>()
export function sizeScene(r:WebGLRenderer,w:number,h:number){
 if(!mobile||!w||!h||!r.getPixelRatio){r.setSize(w,h,false);return}
 let b=budgets.get(r)
 if(!b){b=new SceneBudget();budgets.set(r,b)}
 b.width=w;b.height=h;b.fit(r)
}
export function adjustScene(r:WebGLRenderer,now:number,idle=false){
 if(!mobile)return
 const b=budgets.get(r)
 if(b?.sample(now,idle))b.fit(r)
}
