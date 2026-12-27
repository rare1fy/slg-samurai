import type {Event} from './combat.ts'

const specs={
 normal:{life:780,h:3.66,lift:4.3,drift:3.65,peak:1.14,layer:1,top:'#fffef1',base:'#e9d8b6'},
 heavy:{life:900,h:4.72,lift:4.7,drift:2.1,peak:1.28,layer:2,top:'#fff1ae',base:'#e99433'},
 crit:{life:1060,h:6.35,lift:5.1,drift:1.1,peak:1.52,layer:4,top:'#fffac7',base:'#ffad30'},
 heal:{life:900,h:4.14,lift:4.9,drift:2.5,peak:1.2,layer:2,top:'#dfffee',base:'#72d79e'},
 highlight:{life:1150,h:5.3,lift:4.3,drift:0,peak:1.44,layer:3,top:'#fff3cf',base:'#e5bc77'}
}
export type Tier=keyof typeof specs
type Region={x:number,y:number,w:number,h:number}
type Slot=Region&{when:number,until:number,unit:number,node?:HTMLElement}
type Label=Slot&{text:string,tier:Tier,x0:number,y0:number,d:number,lift:number,peak:number,ratio:number,fontH:number,received:boolean}
const compact={
 normal:{life:720,h:3.68,lift:3.1,drift:1.4,peak:1.12},
 heavy:{life:820,h:4.14,lift:3.6,drift:1.4,peak:1.19},
 crit:{life:920,h:5.0,lift:4.1,drift:1.2,peak:1.25},
 heal:{life:850,h:4.02,lift:3.5,drift:1.3,peak:1.15},
 highlight:{life:980,h:4.68,lift:3.6,drift:0,peak:1.15}
}
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v))
function overlap(a:Region,b:Region){
 const x=Math.max(0,(a.w+b.w)*.5-Math.abs(a.x-b.x))
 const y=Math.max(0,(a.h+b.h)*.5-Math.abs(a.y-b.y))
 return x*y
}
export function tierOf(e:Event):Tier{
 if(e.kind==='heal')return 'heal'
 if(e.kind==='skill'||e.kind==='ally')return 'highlight'
 if(e.kind==='crit')return e.critical?'crit':'heavy'
 return 'normal'
}

// Track impacts in screen space so units in different rows cannot put
// numbers on the same pixels as the camera moves.
export class BattleNumbers{
 private seq=0
 private live:Slot[]=[]
 constructor(private root:HTMLElement){}
 readonly labels:Label[]=[]
 clear(){this.labels.length=0;this.live=[];this.root.replaceChildren()}
 pop(e:Event,pos:{left:number,top:number},bars:Region[],now=performance.now(),world=false){
  const tier=tierOf(e),s=world?{...specs[tier],...compact[tier]}:specs[tier],unit=e.unit.id
  const title=tier==='highlight'
  const text=title?e.text:e.text.replace(/[^\d+]/g,'')
  if(!text)return
  const ratio=this.root.clientHeight/Math.max(1,this.root.clientWidth)
  const left=pos.left,top=pos.top*ratio
  // In a slow frame CSS animationend may arrive after the following
  // batch of hits. Release the old DOM at the same time as its slot.
  this.live=this.live.filter(v=>{
   if(now>=v.until){v.node?.remove();return false}
   return !v.node||v.node.parentNode===this.root
  })
  const count=this.live.filter(v=>now-v.when<420&&(v.unit===unit||Math.hypot(v.x-left,v.y-top)<9)).length
  const seq=++this.seq
  const side=count?count%2===1?-1:1:Math.abs(e.direction||0)>.12?Math.sign(e.direction!):seq%2?1:-1
  const w=title?s.h*text.length+1.4:world?(text.length+1)*s.h*.64+1:(text.length*9.6+4.9)*s.h/12
  // Reserve the swept rectangle, including the pop, ink keyline and
  // diagonal drift. Two isolated start positions can still cross in flight.
  const width=w*s.peak+1.2,height=s.h*s.peak+1.35
  const minY=Math.max(23,ratio*14.6)+height*.5+s.lift,maxY=ratio*74.6-height*.5
  const originY=clamp(top-s.h*.65-(title?4:tier==='crit'?2:0),minY,maxY)
  let best:{x:number,y:number,d:number,box:Region}|undefined,loss=Infinity
  const row=height+s.lift+1
  for(const sign of [side,-side])for(const dx of [1.1,4.4,7.8,11.6,15.5,19.9,24.5])for(const dy of [0,-3.3,-6.6,-row,-row-4,-row-8,-row*2,4,8,row]){
   const x=clamp(left+sign*dx,width*.5+s.drift+1,99-width*.5-s.drift)
   const y=clamp(originY+dy,minY,maxY)
   const d=(x>=left?1:-1)*s.drift
   const box={x:x+d*.5,y:y-s.lift*.5,w:width+Math.abs(d),h:height+s.lift}
   let penalty=0
   for(const a of this.live)penalty+=overlap(box,a)*9
   for(const a of bars)penalty+=overlap(box,{...a,w:a.w+1.7,h:a.h+1.5})*13
   const score=penalty+dx*.96+Math.abs(dy)*.85+(dy>0?8:0)+(sign===side?0:1)
   if(score<loss){best={x,y,d,box};loss=score}
  }
  const {x,y,d,box}=best!
  if(world){
   const label={...box,when:now,until:now+s.life,unit,tier,ratio,fontH:s.h,received:e.unit.ally&&tier==='normal',
    text:title||tier==='heal'?text:'-'+text,x0:x,y0:y,d,lift:s.lift,peak:s.peak}
   this.live.push(label);this.labels.push(label)
   return
  }
  const el=document.createElement('div')
  this.live.push({...box,when:now,until:now+s.life,unit,node:el})
  el.className='bt-float bt-'+tier
  el.dataset.unit=String(unit)
  el.dataset.kind=e.kind
  el.dataset.value=text
  el.setAttribute('aria-label',(tier==='crit'?'会心 ':tier==='heal'?'治疗 ':title?'':'伤害 ')+text)
  el.style.cssText='left:'+x+'%;top:'+y/ratio+'%;width:'+w+'cqw;height:'+s.h+'cqw;z-index:'+s.layer+';--dx:'+d+'cqw;--rise:-'+s.lift+'cqw;--life:'+s.life+'ms;--peak:'+s.peak
  const ink=document.createElement('span')
  ink.textContent=title||tier==='heal'?text:'−'+text
  if(!title){
   ink.style.setProperty('--ink-size',s.h+'cqw')
   ink.style.setProperty('--ink-top',s.top)
   ink.style.setProperty('--ink-base',s.base)
  }
  el.append(ink)
  this.root.append(el)
  el.addEventListener('animationend',ev=>{if(ev.target===el)el.remove()})
  return el
 }
}

