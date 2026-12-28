import {fx} from './foley'
import {rng} from './engine/kit'
import './beacon-desk.css'

const lodge=new URL('../ui/assets/building-22.webp',import.meta.url).href
const lodgeSnow=new URL('../ui/assets/building-14.webp',import.meta.url).href
const watermill=new URL('../ui/assets/building-2.webp',import.meta.url).href
const town=new URL('../ui/assets/building-0.webp',import.meta.url).href
const barn=new URL('../ui/assets/building-9.webp',import.meta.url).href
const mine=new URL('../ui/assets/building-7.webp',import.meta.url).href
const prison=new URL('../ui/assets/building-5.webp',import.meta.url).href
const tower=new URL('../ui/assets/building-28.webp',import.meta.url).href
const gate=new URL('../ui/assets/building-12.webp',import.meta.url).href
const places=[
 ['杉木场',lodge,'#ab9353','#6e722f','#b96025'],
 ['雪岭',lodgeSnow,'#dce5ed','#afc2c9','#3d544f'],
 ['芦泽',watermill,'#a6ae6d','#778b62','#426849'],
 ['赤松町',town,'#c89b5a','#997038','#6d7732'],
 ['丰穗田',barn,'#d7ba6e','#8ca950','#5c6c32'],
 ['铁砂山',mine,'#bd8050','#915539','#675445']
] as const

// The watchmen's maps use the town's own yards over a painted relief.
// Streets, banks, firs and fields are drawn once, even on a long visit.
function survey(canvas:HTMLCanvasElement,i:number){
 const c=canvas.getContext('2d')!,rand=rng(1346+i),[, ,land,shadow,leaves]=places[i]
 const w=canvas.width=480,h=canvas.height=340
 const snowy=i===1
 c.fillStyle=land;c.fillRect(0,0,w,h)
 function dab(x:number,y:number,rx:number,ry:number,color:string){
  c.beginPath();c.ellipse(x,y,rx,ry,-.23,0,Math.PI*2);c.fillStyle=color;c.fill()
 }
 for(let j=0;j<90;j++)dab(rand()*w,rand()*h,17+107*rand(),11+54*rand(),shadow+'2c')
 const line=(d:string,layers:[string,number][])=>{
  const path=new Path2D(d)
  for(const [color,width] of layers){c.lineWidth=width;c.strokeStyle=color;c.stroke(path)}
 }
 if(i===1||i===2||i===5){
  c.save()
  c.translate(i===5?286:0,0)
  line('M32 -24 C18 112 219 45 99 171 S159 286 170 376',[
   [snowy?'#e4f6ff':'#efd598',i===2?86:58],['#617c79',i===2?76:48],['#7fb1af',i===2?66:41]])
  c.restore()
 }
 c.save()
 c.transform(.91,-.37,.61,.62,0,0)
 for(let j=0;j<8;j++)for(let k=0;k<6;k++){
  const x=-187+k*97,y=31+j*81
  if((i===4||i===0)&&rand()>.29){
   c.fillStyle=['#a7913d','#ceaf4f','#5d7c48','#dfbb5f'][Math.floor(rand()*4)]
   c.fillRect(x,y,92,77)
   c.fillStyle='#ffdd8973'
   for(let n=0;n<10;n++)c.fillRect(x+8*n+4,y+4,3,70)
  }
  if(i===3){
   c.fillStyle=rand()>.5?'#7f623f':'#97754d'
   c.fillRect(x+4,y+3,86,74)
   for(let n=0;n<9;n++){
    const u=x+10+n%3*26,v=y+7+Math.floor(n/3)*23
    c.fillStyle='#392b1b85';c.fillRect(u-4,v+4,23,16)
    c.fillStyle=rand()>.5?'#5a5145':'#995c3b';c.fillRect(u,v,20,14)
    c.fillStyle='#daba8a';c.fillRect(u,v,20,4)
   }
  }
 }
 c.restore()
 for(const d of [
  'M-10 259Q80 211 207 195T401 72Q450 31 500 40',
  'M190 -35Q140 56 211 164T335 279Q390 324 367 360']){
  line(d,[[shadow,18],[snowy?'#f4f5ee':'#edd498',12]])
 }
 if(i===5)line('M239 153Q367 196 247 350',[['#573f31',10],['#dba960',4]])
 const woods=Array.from({length:i===3?75:185},()=>[rand()*w,rand()*h,6+rand()*16]).sort((a,b)=>a[1]-b[1])
 for(const [x,y,n] of woods){
  if(Math.hypot(x-240,y-148)<99||Math.abs(y-240+x*.33)<26)continue
  if((i===1||i===2)&&x<143||i===5&&x>289)continue
  dab(x-6,y,n*.77,n*.26,'#30241745')
  if(i===5||snowy&&n>17){
   c.fillStyle=i===5?'#755848':'#81909d'
   c.beginPath();c.moveTo(x-n,y);c.lineTo(x,y-1.45*n);c.lineTo(x+n,y);c.fill()
   c.fillStyle=snowy?'#f6fcff':'#ba9073'
   c.beginPath();c.moveTo(x,y-1.45*n);c.lineTo(x+n,y);c.lineTo(x+2,y-4);c.fill()
  }else{
   c.fillStyle='#4b3526';c.fillRect(x-1,y-12,2,13)
   for(let j=0;j<3;j++){
    const hy=y-4-j*.34*n,r=n*(.49-j*.07)
    c.fillStyle=j===2&&snowy?'#fffeef':j?leaves:'#303c28'
    c.beginPath();c.moveTo(x-r,hy);c.lineTo(x,hy-n*.87);c.lineTo(x+r,hy-2);c.fill()
   }
  }
 }
 for(let j=0;j<5200;j++){
  c.fillStyle=rand()>.5?'#f2dbad36':'#2b251521';c.fillRect(rand()*w,rand()*h,2,2)
 }
}
const refreshAt=new WeakMap<HTMLElement,number>()
export function showBeaconDesk(play:HTMLElement,done:(confirmed:boolean)=>void,patrol=false){
 const sentries=[['寇','营'],['营','矿'],[],['寇','敌','矿'],['敌'],['营']]
 const locations=[[29,30],[72,37],[48,61]]
 const pins=(i:number)=>sentries[i].map((k,j)=>{
  const [x,y]=locations[j]
  return '<button type="button" class="bd-patrol" data-guard="'+k+'" style="left:'+x+'%;top:'+y+'%" aria-label="'+places[i][0]+' · '+k+'"><b>'+k+'</b></button>'
 }).join('')
 const el=document.createElement('div')
 el.className='beacon-desk'
 el.setAttribute('role','dialog');el.setAttribute('aria-label','烽火楼侦察图')
 el.tabIndex=-1
 el.innerHTML=`<div class="bd-table">
   <header><h2>六哨舆图</h2><span>下次换报 <time></time></span></header>
   <button type="button" class="bd-close" aria-label="离开烽火楼">×</button>
   <div class="bd-panes">${places.map(([title,art],i)=>`
    <figure><canvas aria-hidden="true"></canvas>
     <img src="${art}" draggable="false" alt="">
     <figcaption>${title}</figcaption>
     ${patrol?pins(i):i===3?`<span class="bd-target" aria-hidden="true"></span><button type="button" class="bd-task" aria-label="赤松町押送任务"><i></i></button>`:''}
    </figure>`).join('')}</div>
   <div class="bd-ink"><i></i><strong>烽火楼</strong><b>赤松奉行所</b></div>
  </div>
  <div class="bd-route" hidden>
   <div class="bd-order">
    <header>黑壁狱<button type="button" class="bd-close" aria-label="返回侦察图">×</button></header>
    <div class="bd-castle"><img src="${prison}" alt="黑壁狱"><img src="${tower}" alt=""><img src="${tower}" alt=""><img src="${gate}" alt=""></div>
    <p>押送重犯望月源十郎</p>
    <button type="button" class="bd-go">押送囚犯</button>
   </div>
  </div>`
 const note=document.createElement('output')
 note.className='bd-unlock'
 note.textContent='天守阁达到 6 级后开放'
 if(patrol)el.append(note)
 function locked(){
  note.getAnimations().forEach(a=>a.cancel())
  note.animate([{opacity:0},{opacity:1,offset:.08},{opacity:1,offset:.75},{opacity:0}],{duration:1700})
  fx('uiDeny')
 }
 play.append(el)
 el.focus({preventScroll:true})
 el.querySelectorAll('canvas').forEach(survey)
 const route=el.querySelector<HTMLElement>('.bd-route')!,clock=el.querySelector('time')!
 const update=()=>{
  const now=Date.now()
  if((refreshAt.get(play)??0)<=now)refreshAt.set(play,now+3600000)
  const sec=Math.min(3599,Math.floor((refreshAt.get(play)!-now)/1000))
  clock.textContent=[Math.floor(sec/3600),Math.floor(sec/60)%60,sec%60].map(x=>String(x).padStart(2,'0')).join(':')
 }
 update()
 const timer=window.setInterval(update,500),controls=new AbortController(),{signal}=controls
 const show=(open:boolean)=>{
  route.hidden=!open
  el.querySelector<HTMLElement>('.bd-table')!.inert=open
  fx(open?'page':'uiBack')
 }
 const finish=(confirmed:boolean)=>{
  if(signal.aborted)return
  controls.abort()
  window.clearInterval(timer);el.remove()
  fx(confirmed?'stampHeavy':'uiBack')
  done(confirmed)
 }
 // Opening the map on pointerup can leave a compatibility click beneath
 // that finger. Only a new press in the map may open the escort order.
 let pressed=false
 el.addEventListener('pointerdown',e=>{
  const pin=e.target instanceof Element?e.target.closest('.bd-task'):null
  // The browser may retarget a near miss to the closest button. The blue
  // town circle is decorative and should never confirm a prisoner transfer.
  pressed=e.isPrimary
  if(pin){
   const r=pin.getBoundingClientRect()
   pressed=pressed&&e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom
  }
  e.stopPropagation()
 },{signal})
 el.addEventListener('pointercancel',e=>{pressed=false;e.stopPropagation()},{signal})
 for(const event of ['pointerup','pointermove'])el.addEventListener(event,e=>e.stopPropagation(),{signal})
 el.addEventListener('click',e=>{
  e.stopPropagation()
  if(!(e.target instanceof Element)||e.detail&&!pressed)return
  pressed=false
  if(e.target===route||e.target.closest('.bd-route .bd-close'))show(false)
  else if(route.hidden&&e.target.closest('.bd-close'))finish(false)
  else if(patrol&&e.target.closest('.bd-patrol'))locked()
  else if(route.hidden&&e.target.closest('.bd-task'))show(true)
  else if(!route.hidden&&e.target.closest('.bd-go'))finish(true)
 },{signal})
 window.addEventListener('keydown',e=>{
  if(!['Enter',' ','Escape'].includes(e.key))return
  e.stopPropagation();e.preventDefault()
  if(e.repeat)return
  if(e.key==='Escape'){if(route.hidden)finish(false);else show(false)}
  else if(patrol)locked()
  else if(route.hidden)show(true)
  else finish(true)
 },{capture:true,signal})
 fx('map')
 return ()=>finish(false)
}
