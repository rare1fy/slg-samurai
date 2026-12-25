import type {Event} from './combat.ts'

// Original 8 × 12 numeral outlines. Broad strokes, open counters and cut
// corners remain legible under the ink keyline at small phone sizes.
const shapes:Record<string,string>={
 '0':'M2 0H6L8 2V10L6 12H2L0 10V2ZM3 2.4V9.6H5V2.4Z',
 '1':'M0 2L3 0H5V9.7H7V12H0V9.7H2V3.5L0 4Z',
 '2':'M0 1L1 0H6L8 2V5.6L6.5 7L3 8.4V9.5H8V12H0V8L1.3 6.6L5 5V2.5H0Z',
 '3':'M0 0H6L8 2V4.6L6.5 6L8 7.3V10L6 12H0V9.5H5V7.1H2V4.8H5V2.5H0Z',
 '4':'M3.3 0H6.8V7H8V9.5H6.8V12H4V9.5H0V6.4ZM4.2 3.1L2.2 7H4.2Z',
 '5':'M0 0H8L7.4 2.5H2.8V4.5H6L8 6.5V10L6 12H0V9.5H5V7H0Z',
 '6':'M2 0H7.7L7 2.4H3V4.6H6.4L8 6.2V10L6 12H2L0 10V2ZM3 6.8V9.7H5V6.8Z',
 '7':'M0 0H8V2.6L4.6 12H1.3L5 2.6H0Z',
 '8':'M1.8 0H6.2L8 1.8V4.6L6.5 5.9L8 7.3V10.2L6.2 12H1.8L0 10.2V7.3L1.5 5.9L0 4.6V1.8ZM2.8 2.2V4.8H5.2V2.2ZM2.8 7V9.8H5.2V7Z',
 '9':'M2 0H6L8 2V10L6 12H.4L1 9.6H5V7.4H1.7L0 5.7V2ZM3 2.3V5.2H5V2.3Z',
 '+':'M3 2H5.4V5H8.4V7.4H5.4V10.4H3V7.4H0V5H3Z'
}
const specs={
 normal:{life:780,h:3.66,lift:4.3,drift:3.65,peak:1.14,layer:1,top:'#fffef1',base:'#e9d8b6'},
 heavy:{life:900,h:4.72,lift:4.7,drift:2.1,peak:1.28,layer:2,top:'#fff1ae',base:'#e99433'},
 crit:{life:1060,h:6.35,lift:5.1,drift:1.1,peak:1.52,layer:4,top:'#fffac7',base:'#ffad30'},
 heal:{life:900,h:4.14,lift:4.9,drift:2.5,peak:1.2,layer:2,top:'#dfffee',base:'#72d79e'},
 highlight:{life:1150,h:5.3,lift:4.3,drift:0,peak:1.44,layer:3,top:'#fff3cf',base:'#e5bc77'}
}
export type Tier=keyof typeof specs
type Region={x:number,y:number,w:number,h:number}
type Slot=Region&{when:number,until:number,unit:number,node:HTMLElement}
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
function numberArt(tier:Tier,text:string,seq:number){
 const {top,base}=specs[tier],gid='battle-ink-'+seq
 const paths=Array.from(text,(c,i)=>'<path transform="translate('+i*9.6+')" d="'+shapes[c]+'"/>').join('')
 const w=text.length*9.6-1.6
 return '<svg aria-hidden="true" viewBox="-2 -2 '+(w+6.5)+' 17" preserveAspectRatio="xMidYMid meet">'+
  '<defs><linearGradient id="'+gid+'" x1="0" x2="0" y1="0" y2="1"><stop offset=".28" stop-color="'+top+'"/><stop offset=".91" stop-color="'+base+'"/></linearGradient></defs>'+
  '<g fill-rule="evenodd" stroke-linejoin="round" transform="translate(2.4 0) skewX(-11)">'+
  '<g transform="translate(0 1.1)" stroke-width="2" fill="#160e0d" stroke="'+(tier==='crit'?'#87261c':'#100b0d')+'">'+paths+'</g>'+
  '<g stroke="#1c1011" stroke-width="1.95" fill="#1c1011">'+paths+'</g><g fill="url(#'+gid+')">'+paths+'</g></g></svg>'
}

// Track impacts in screen space so units in different rows cannot put
// numbers on the same pixels as the camera moves.
export class BattleNumbers{
 private seq=0
 private live:Slot[]=[]
 constructor(private root:HTMLElement){}
 clear(){this.live=[];this.root.replaceChildren()}
 pop(e:Event,pos:{left:number,top:number},bars:Region[],now=performance.now()){
  const tier=tierOf(e),s=specs[tier],unit=e.unit.id
  const title=tier==='highlight'
  const text=title?e.text:e.text.replace(/[^\d+]/g,'')
  if(!text)return
  const ratio=this.root.clientHeight/Math.max(1,this.root.clientWidth)
  const left=pos.left,top=pos.top*ratio
  // In a slow frame CSS animationend may arrive after the following
  // batch of hits. Release the old DOM at the same time as its slot.
  this.live=this.live.filter(v=>{
   if(now>=v.until)v.node.remove()
   return v.node.parentNode===this.root
  })
  const count=this.live.filter(v=>now-v.when<420&&(v.unit===unit||Math.hypot(v.x-left,v.y-top)<9)).length
  const seq=++this.seq
  const side=count?count%2===1?-1:1:Math.abs(e.direction||0)>.12?Math.sign(e.direction!):seq%2?1:-1
  const w=title?s.h*text.length+1.4:(text.length*9.6+4.9)*s.h/12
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
  const el=document.createElement('div')
  this.live.push({...box,when:now,until:now+s.life,unit,node:el})
  el.className='bt-float bt-'+tier
  el.dataset.unit=String(unit)
  el.dataset.kind=e.kind
  el.dataset.value=text
  el.setAttribute('aria-label',(tier==='crit'?'会心 ':tier==='heal'?'治疗 ':title?'':'伤害 ')+text)
  el.style.cssText='left:'+x+'%;top:'+y/ratio+'%;width:'+w+'cqw;height:'+s.h+'cqw;z-index:'+s.layer+';--dx:'+d+'cqw;--rise:-'+s.lift+'cqw;--life:'+s.life+'ms;--peak:'+s.peak
  const ink=document.createElement('span')
  if(title)ink.textContent=text
  else ink.innerHTML=numberArt(tier,text,seq)
  el.append(ink)
  this.root.append(el)
  el.addEventListener('animationend',ev=>{if(ev.target===el)el.remove()})
  return el
 }
}

