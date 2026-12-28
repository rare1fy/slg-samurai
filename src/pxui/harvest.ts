import {lightTexture} from '../guide-art.ts'
import {resources,type Prize} from '../items.ts'
import {prizeAsset} from '../battle/road-pay.ts'
import type {Stock} from '../game'

type Point={x:number,y:number}
type Kind=Stock|'experience'|'item'
type Delivery={from:Point,amount:number,kind:Kind,key:string,chapter:boolean}
type Flight=Delivery&{to:Point,start:number,count:number,image:HTMLImageElement,waiting:boolean,compact:boolean,target:string}
const maxIconWait=850
const clamp=(x:number)=>Math.min(1,Math.max(0,x))
const ease=(x:number)=>x*x*(3-2*x)
const icons:Record<Kind,string>={jade:'b-icon-gem',coin:'coin',food:'b-icon-food',iron:'b-icon-iron',wood:'b-icon-wood',herb:'herb',experience:'star',item:'wild'}
const iconFile=(kind:Kind)=>'assets/'+icons[kind]+'.webp'

// A display-only queue. Reading a preview or ticking an open panel cannot
// credit anything. Receipt grids supply origins before they are dismissed.
export function harvestLayer(base:HTMLCanvasElement,ui:any,assets:Record<string,string>){
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 const images=new Map<string,HTMLImageElement>()
 let warmed=false
 const image=(key:string,preload=false)=>{
  let im=images.get(key)
  if(!im){
   im=new Image()
   im.fetchPriority=preload?'low':'high'
   im.src=assets[key]||(/^(?:data:image\/|\.\/assets\/)/.test(key)?key:assets['assets/wild.webp'])
   images.set(key,im)
  }else if(!preload&&im.fetchPriority==='low')im.fetchPriority='high'
  return im
 }
 const mid=()=>({x:base.width/4,y:base.height*.26})
 const centre=(id:string):Point|undefined=>{
  const b=ui.rect(id)
  if(b&&!b.hidden&&b.w&&b.h)return {x:b.x+b.w/2,y:b.y+b.h/2}
 }
 function destination(kind:Kind){
  if(kind==='experience')return ui.isShown('home_common')&&ui.node('home_hero').visible?'home_hero_pic':''
  if(kind==='item'||kind==='herb')return ui.isShown('home_bag')?'home_bag_pic':''
  const slot='home_'+(kind==='jade'?'gem':kind)
  return ui.isShown('home_profile')&&ui.node(slot).visible?slot+'_pic':''
 }
 const canvas=document.createElement('canvas')
 canvas.id='harvest-fx'
 canvas.setAttribute('aria-hidden','true')
 canvas.style.pointerEvents='none'
 canvas.hidden=true
 base.after(canvas)
 const ctx=canvas.getContext('2d')!,halo=lightTexture(),spark=lightTexture(true)
 const flights:Flight[]=[]
 const queue:Delivery[]=[]
 let expires=0,holdUntil=0
 function origin(r?:DOMRect):Point{
  const b=base.getBoundingClientRect()
  if(!r?.width||!b.width||!b.height)return mid()
  return {x:(r.left+r.width/2-b.left)*base.width/(2*b.width),y:(r.top+r.height/2-b.top)*base.height/(2*b.height)}
 }
 function enqueue(d:Delivery){
  if(reduce.matches||!(d.amount>0))return
  const existing=queue.find(other=>other.kind===d.kind&&other.key===d.key)
  if(existing)existing.amount+=d.amount
  else if(queue.length<12)queue.push(d)
  image(d.key)
  expires=performance.now()+30000
 }
 function income(source:DOMRect|undefined,gain:Partial<Record<Kind,number>>){
  const from=origin(source)
  for(const kind of Object.keys(gain) as Kind[]){
   enqueue({from,amount:gain[kind]!,kind,key:iconFile(kind),chapter:false})
  }
 }
 function collect(id:string,stock:Stock,amount:number,handoff=false){
  const hit=document.getElementById('markers')?.querySelector('[data-act="'+CSS.escape(id)+'"]')
  if(!hit||!amount||reduce.matches)return
  income(hit.getBoundingClientRect(),{[stock]:amount})
  // Only the two immediate harvest-to-dialogue cuts need to retain the bar.
  if(handoff)holdUntil=performance.now()+910
 }
 let pending:{area:'win'|'reward',items:Prize[]}|undefined
 let report:Delivery[]=[],receipt:Delivery[]=[]
 function remember(area:'win'|'reward',items:Prize[]){
  pending={area,items}
 }
 function readGrid(){
  if(!pending)return
  const {area,items}=pending
  if(!ui.isShown('ceremony_'+area))return
  pending=undefined
  const drops=items.map((p,i):Delivery=>{
   const kind=p.stock||(p.name==='修行经验'?'experience':'item')
   const key=kind==='item'?prizeAsset(p):iconFile(kind)
   image(key)
   const n='ceremony_'+area+'_prize_'+i
   const b=i<(area==='win'?10:6)&&ui.node(n).visible&&centre(n+'_icon')
   return {from:b||mid(),kind,key,amount:p.amount??1,chapter:true}
  })
  if(area==='win')report=drops
  else receipt=drops
 }
 function settle(before:Record<Stock,number>,after:Record<Stock,number>){
  // Hero and item rewards belong to the saved roster. Map stock is only
  // real after resolvePoint; replace all predicted quantities with deltas.
  for(const d of report)if(d.kind==='item'||d.kind==='experience')enqueue(d)
  for(const p of resources(Object.fromEntries((Object.keys(after) as Stock[]).map(k=>[k,after[k]-before[k]])))){
   const kind=p.stock!
   const from=report.find(d=>d.kind===kind)?.from||mid()
   enqueue({from,kind,key:iconFile(kind),amount:p.amount!,chapter:true})
  }
  report=[]
 }
 function launch(now:number){
  if(now>expires||reduce.matches)queue.length=0
  for(const [i,d] of queue.entries()){
   const target=destination(d.kind),to=target&&centre(target)
   // An unopened feature has no icon to fly into. Show its gain locally.
   const count=to?Math.max(1,Math.min(5,Math.ceil(Math.log2(d.amount+1)))):1
   const from=d.chapter&&d.from.x===base.width/4?{...d.from,x:d.from.x+((i%5)-Math.min(queue.length-1,4)/2)*43}:d.from
   const icon=image(d.key)
   flights.push({...d,from,to:to||from,target,count,image:icon,waiting:!icon.complete,start:now+i*52,compact:!to})
  }
  queue.length=0
  if(flights.length>14)flights.splice(0,flights.length-14)
 }
 function flare(im:HTMLCanvasElement,x:number,y:number,size:number,alpha:number){
  ctx.globalAlpha=clamp(alpha)
  ctx.drawImage(im,x-size,y-size,size*2,size*2)
 }
 function shine(x:number,y:number,r:number,a:number){
  flare(spark,x,y,r*1.45,a)
  ctx.fillStyle='#fff9cd'
  ctx.beginPath()
  ctx.moveTo(x-r,y);ctx.quadraticCurveTo(x,y,x,y-r*1.48)
  ctx.quadraticCurveTo(x,y,x+r,y);ctx.quadraticCurveTo(x,y,x,y+r*1.48)
  ctx.quadraticCurveTo(x,y,x-r,y);ctx.fill()
 }
 function paint(f:Flight,ms:number){
  const {from,to,compact,chapter,count,image}=f
  const pop=compact?160:205,run=compact?220:450,stagger=chapter?32:48
  const scatter=clamp(ms/pop)
  if(ms<pop*1.5){
   const a=1-ms/(pop*1.5)
   flare(halo,from.x,from.y,14+29*(1-a*a),a)
   flare(spark,from.x,from.y,28,a*.9)
  }
  const ready=image.complete&&image.naturalWidth
  for(let i=0;i<count;i++){
   const age=ms-stagger*i
   if(age<0||age>=pop+run)continue
   const angle=chapter?i*2.4-.7:Math.atan2(from.y-to.y,from.x-to.x)+(i-(count-1)/2)*.67
   const len=(chapter?24:43)*(1-.08*(i%4))
   const spread=1-(1-clamp(age/pop))**3,t=clamp((age-pop)/run)
   const u=t*t*(1.55-.55*t),bend=Math.sin(Math.PI*t)
   const x0=from.x+Math.cos(angle)*len*spread,y0=from.y+(Math.sin(angle)*len*.86-8)*spread
   const x=Math.max(15,Math.min(base.width/2-15,x0+(to.x-x0)*u+Math.cos(angle)*(compact?6:26)*bend))
   const y=y0+(to.y-y0)*u-(compact?38*u:0)-bend*(compact?9:23)
   const size=(chapter?24:27)*(1+.14*Math.sin(angle))*(.62+.38*spread)*(1-.46*u)
   if(t>.07&&t<.95){
    const dx=(to.x-x0)*.065*t,dy=(to.y-y0)*.065*t
    flare(spark,x-dx,y-dy,5+4*t,.65)
    if(i%2===0)shine(x-dx*2,y-dy*2,2.7,.85)
   }
   flare(spark,x,y,size*.9,.59)
   if(ready){
    ctx.save()
    ctx.translate(x,y);ctx.rotate(Math.sin(angle)*(.14+spread*.48)*(1-t))
    ctx.globalAlpha=clamp(age/49)*clamp((1-t)*6)
    ctx.drawImage(image,-size/2,-size/2,size,size)
    ctx.restore()
   }
  }
  if((!chapter||compact&&f.kind!=='item')&&ms<600){
   ctx.globalAlpha=clamp((600-ms)/160)
   ctx.font='bold 18px "Akamatsu Sans", sans-serif'
   ctx.textAlign='center';ctx.lineJoin='round';ctx.lineWidth=4
   ctx.strokeStyle='#3b200e';ctx.fillStyle='#fff4bf'
   const label='+'+Math.floor(f.amount).toLocaleString('en-US'),y=Math.max(38,from.y-24-22*scatter-10*ms/600)
   ctx.strokeText(label,from.x,y);ctx.fillText(label,from.x,y)
  }
  const hit=ms-pop-run
  if(hit>=-50){
   const t=clamp((hit+50)/(stagger*(count-1)+196))
   const y=to.y-(compact?38:0)
   flare(halo,to.x,y,13+19*t,1-t)
   shine(to.x+8,y-7,10*(1-t),1-t)
   if(ready&&!compact){
    const d=24+8*Math.sin(Math.PI*t)
    ctx.globalAlpha=1-ease(t)
    ctx.drawImage(image,to.x-d/2,y-d/2,d,d)
   }
  }
  return hit<stagger*(count-1)+(compact?76:160)
 }
 function render(home:boolean){
  if(receipt.length&&!ui.isShown('ceremony_reward')){
   receipt.forEach(enqueue);receipt=[]
  }
  readGrid()
  if(!home){
   canvas.hidden=true
   flights.length=0
   return
  }
  // Prime only the small resource icons when their HUD first appears.
  if(!warmed&&!reduce.matches){
   warmed=true
   for(const kind of Object.keys(icons) as Kind[])image(iconFile(kind),true)
  }
  if(!queue.length&&!flights.length)return
  if(canvas.width!==base.width||canvas.height!==base.height){
   canvas.width=base.width;canvas.height=base.height
   flights.length=0
  }
  const now=performance.now()
  if(queue.length)launch(now)
  ctx.setTransform(2,0,0,2,0,0)
  ctx.clearRect(0,0,base.width/2,base.height/2)
  for(let i=flights.length-1;i>=0;i--){
   const f=flights[i]
   if(reduce.matches){flights.splice(i,1);continue}
   if(now<f.start)continue
   if(!f.compact){
    const target=destination(f.kind)
    const point=target&&centre(target)
    if(!point||f.target!==target){flights.splice(i,1);continue}
    f.to=point
   }
   // Pause just this flight while its sprite is in transit. A failed image
   // completes with zero width, so the existing sparks and count still play.
   // Cap the shift so returning to a suspended tab cannot replay stale gains.
   if(f.waiting){
    const latest=f.start+maxIconWait
    if(!f.image.complete&&now<latest)continue
    f.start=Math.min(now,latest)
    f.waiting=false
   }
   if(!paint(f,now-f.start))flights.splice(i,1)
  }
  canvas.hidden=!flights.length
 }
 return {collect,remember,settle,income,render,get holding(){return performance.now()<holdUntil&&!reduce.matches}}
}
