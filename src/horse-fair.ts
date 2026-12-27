import * as T from 'three'
import type {State} from './game'
import {dayOf} from './civic'
import {replaceProgress} from './saves'
import {readRetainers} from './retainers'
import {busts} from './cast-art'
import {fx} from './foley'
import {group,bake,box,cyl,shade,pi,torus,puff} from './engine/kit'
import {daylight} from './engine/edo-scenes/daylight'
import {mount,trail} from './engine/edo-scenes/procession'
import {interiorKit as craft} from './engine/edo-scenes/interior'
import {Person} from './engine/people'
import './horse-fair.css'

type Finish=(points:number,result:string)=>void
type Hunt=(finish:(caught:number)=>void)=>void
const titles=['套野牛','驯烈马','绕桶竞速']
const rules=[
 ['三十秒内骑马追上牛群。','瞄准前方的野牛，点按绳套。重新收紧绳圈后才可再抛。','每套中一头得二十分。套中十头得满分二百分。'],
 ['点一下缰绳开始。看准指针，点按收缰，松手让它回落。','让指针留在绿色区域。偏离太久或拉到极限就会落马。','每坚持一秒得十分，不满一分舍去。坚持二十秒得满分二百分。'],
 ['按住场地，让马朝手指方向跑。也可用方向键。','按地面箭头从指定一侧依次绕过五只木桶，再返回起点。碰倒一只木桶加罚五秒。','二十秒内完成得二百分。之后每秒扣五分，满六十秒仍未到达得零分。']
]
const goods=[
 ['家臣招募券',100,'slips','招募券','酒屋招募券 +1'],
 ['兵法抄本',1,'book','兵法','技能书 +1'],
 ['营造加速',2,'speed','营造','当前营造或研究缩短五分钟'],
 ['修行经验箱',10,'star','修行','开启后获得修行经验'],
 ['木材补给箱',5,'wood','木材','木材 +500'],
 ['军粮补给箱',5,'food','军粮','军粮 +500'],
 ['铁料补给箱',5,'iron','铁料','铁料 +500']
] as const
const button=(act:string,label:string,cls='',off=false)=>`<button type="button" class="${cls}" data-fair="${act}"${off?' disabled':''}>${label}</button>`
const ticket='<i class="hf-ticket">祭</i>'
const crest=(i:number)=>`<span class="hf-item hf-${goods[i][2]}"></span>`
const cap=(x:number,max:number)=>Math.min(Math.max(0,x),max)

export function playHorseFair(play:HTMLElement,s:State,demo:boolean,done:()=>void,runHunt:Hunt,save?:()=>void){
 const land=s.land
 if(!land){done();return ()=>{}}
 const fair:NonNullable<typeof land.fair>=land.fair??={day:dayOf(),used:[0,0,0],points:0,tickets:0}
 const layer=document.createElement('div')
 layer.id='horse-fair';layer.tabIndex=-1
 layer.setAttribute('role','dialog');layer.setAttribute('aria-label','赤松骑马祭')
 play.append(layer);layer.focus({preventScroll:true})
 const controls=new AbortController()
 let closed=false,release:(()=>void)|undefined,prior='main',pick=-1,amount=1,last=0,redeemed=0
 let fromShop=false
 function dispose(){
  if(closed)return
  closed=true;release?.();controls.abort();layer.remove()
 }
 const leave=()=>{dispose();done()}
 function remaining(i:number){
  if(fair.day<dayOf()){fair.day=dayOf();fair.used=[0,0,0];fair.record=undefined}
  return Math.max(0,3-fair.used[i])
 }
 function screen(id:string,body:string){
  layer.dataset.mode=id;layer.innerHTML=body
 }
 function card(title:string,body:string,back:string,footer=''){
  return `<div class="hf-panel"><header>${title}${button(back,'×','hf-close')}</header><div class="hf-paper">${body}</div>${footer}</div>`
 }
 function main(){
  release?.();release=undefined
  const cards=titles.map((name,i)=>{
   const left=remaining(i)
   const face=`<img src="${busts[[137,141,170][i]]}" alt="">`
   return `<div class="hf-choice">${button('pick'+i,`<strong>${name}</strong><span>今日剩余　${left} / 3</span>${face}`,'hf-card',!left)}
   ${button('rule'+i,'？','hf-rule')}</div>`
  }).join('')
  const count=`<div class="hf-points">积分 <b>${fair.points}</b>${button('exchange','换祭券','hf-gold'+(fair.points>=10?' alert':''))}</div>`
  screen('main',card('赤松骑马祭',count+'<div class="hf-feed">'+cards+'</div>','quit',button('shop',ticket+'　祭典商店　'+fair.tickets,'hf-foot')))
 }
 function preview(i:number){
  const left=remaining(i)
  const goal=['三十秒内套中十头牛','在烈马上坚持二十秒','二十秒内绕过五桶回到起点'][i]
  const banner=`<div class="hf-banner"><img src="${busts[[137,141,170][i]]}" alt=""><div>${goal}<br>最高可得 <b>200</b> 积分</div></div>`
  const info=`<div class="hf-attempts">今日剩余　${left} / 3 ${button('log'+i,'今日记录','hf-alt')}</div>`
  screen('preview',card(titles[i]+' '+button('rule'+i,'？','hf-info'),banner+info,'main',button('play'+i,'开始挑战','hf-gold',!left)))
 }
 function record(i:number){
  const rows=Array.from({length:3},(_,j)=>`<p>第 ${j+1} 场　　　${j<fair.used[i]?(fair.record?.[i]?.[j]??0)+' 分':'尚未参赛'}</p>`).join('')
  screen('record',card(titles[i]+' · 今日记录','<div class="hf-rules">'+rows+'</div>','pick'+i))
 }
 function help(i:number){
  const text=rules[i].map((t,n)=>'<p><b>其'+['一','二','三'][n]+'</b>　'+t+'</p>').join('')
  screen('rules',card(titles[i]+' · 赛规','<div class="hf-rules">'+text+'<hr>每项每日三次，协调世界时零点重置。</div>','main',button('log'+i,'今日记录','hf-gold')))
 }
 function exchange(){
  const n=Math.floor(fair.points/10)
  const machine=`<div class="hf-stall"><div>每 10 积分换 1 张祭券，余分保留</div>
   <div class="hf-box"><div class="hf-digits">${String(fair.points).padStart(5,'0')}</div>
   ${button('claim',n?'领 '+n+' 张':'领券','hf-claim',!n)}
   <div class="hf-slot"></div>${redeemed?`<div class="hf-paper-strip">${ticket} × ${redeemed}</div>`:''}</div>
   <strong>持有祭券　${fair.tickets}</strong></div>`
  screen('exchange',card('积分换券',machine,fromShop?'shop':'main',button('shop',ticket+'　祭典商店','hf-foot')))
 }
 function shop(scroll=0){
  let list=''
  for(let i=0;i<goods.length;i+=3){
   list+=goods.slice(i,i+3).map(([name,price],n)=>button('item'+(n+i),crest(n+i)+name+'<span>'+ticket+' '+price+'</span>','hf-product'+(pick===n+i?' chosen':''))).join('')
   if(pick>=i&&pick<i+3){
    const max=quantity()
    list+=`<div class="hf-details"><strong>${goods[pick][0]}</strong>
    <div>${description(pick)}</div>
    <div class="hf-number">${button('less','−')}<input type="range" min="1" max="${Math.max(1,max)}" value="${amount}" aria-label="购买数量">${button('more','＋')}<output>${amount}</output></div>
    ${button('buy',ticket+' '+amount*goods[pick][1]+'　兑换','hf-gold',!max)}
    <div class="hf-error" role="status"></div></div>`
   }
  }
  const bill=button('exchange',ticket+' '+fair.tickets+' ＋','hf-balance')
  screen('shop',card('祭典商店'+bill,'<div class="hf-shop">'+list+'</div>',prior))
  const grid=layer.querySelector<HTMLElement>('.hf-shop')!
  grid.scrollTop=scroll
  const target=layer.querySelector<HTMLElement>('.hf-details')
  if(target)grid.scrollTop+=Math.max(0,target.getBoundingClientRect().bottom-grid.getBoundingClientRect().bottom+3)
 }
 function quantity(){
  const n=Math.floor(fair.tickets/goods[pick][1])
  return pick===2?Math.min(1,n):Math.min(99,n)
 }
 const experience=()=>180*Math.max(1,s.levels.castle)
 const description=(i:number)=>i===3?'按本阵等级发放修行经验 +'+experience():goods[i][4]
 function change(n:number){
  amount=Math.max(1,Math.min(n,quantity()))
  layer.querySelector('input')!.value=String(amount)
  layer.querySelector('output')!.textContent=String(amount)
  layer.querySelector('[data-fair="buy"]')!.innerHTML=ticket+' '+amount*goods[pick][1]+'　兑换'
 }
 function buy(){
  if(pick<0||amount<1||amount>quantity())return
  const error=(t:string)=>{layer.querySelector('.hf-error')!.textContent=t;fx('uiDeny')}
  const copy=structuredClone(s),roster=readRetainers(demo)
  if(!roster)return error('家臣名册暂时无法读取，已保留祭券。')
  if(pick===0)roster.pub.tickets+=amount
  if(pick===1)roster.books+=amount
  if(pick===2){
   const job=[copy.order,copy.research?.job,copy.research?.second].find(j=>j&&j.left>0)
   if(!job)return error('当前没有营造或研究任务。')
   job.left=Math.max(0,job.left-300)
  }
  if(pick===3)roster.experience+=amount*experience()
  if(pick>=4)copy.stock[(['wood','food','iron'] as const)[pick-4]]+=amount*500
  copy.land!.fair!.tickets-=amount*goods[pick][1]
  if(!replaceProgress(demo,copy,roster))return error('保存失败，已保留祭券。')
  fair.tickets=copy.land!.fair!.tickets
  Object.assign(s.stock,copy.stock)
  if(pick===2){s.order=copy.order;s.research=copy.research}
  save?.();fx('chest')
  const result=pick===3?'修行经验 +'+amount*experience():description(pick)+(amount>1?' × '+amount:'')
  screen('prize',`<div class="hf-gift" data-fair="backShop"><h2>祭典赏品</h2>${button('inspect',crest(pick)+' × '+amount,'hf-reward')}
    <strong>${goods[pick][0]}</strong><div>${result}</div><small>轻触空白处返回</small></div>`)
 }
 function start(i:number){
  if(!remaining(i))return main()
  release?.();release=undefined
  const round=fair.used[i]++
  last=i;save?.();fx('battleStart')
  let complete=false
  const finish:Finish=(score,text)=>{
   if(complete||closed)return
   complete=true
   layer.hidden=false
   const n=Math.floor(cap(score,200))
   ;(fair.record??=[[],[],[]])[i][round]=n
   fair.points+=n;save?.();fx('collect')
   layer.dataset.mode='result'
   layer.insertAdjacentHTML('beforeend',`<div class="hf-gift"><h2>本场结束</h2><strong>${text}</strong>本场积分<b>${n}</b><div>${button('again','再来一次','hf-alt',!remaining(i))}${button('main','确定','hf-gold')}</div></div>`)
  }
  if(!i){
   screen('hunt','');layer.hidden=true
   runHunt(caught=>finish(caught*20,'套中 '+caught+' 头'))
  }else{
   screen('ride','')
   release=ride(layer,i===2,finish)
  }
 }
 function act(id:string){
  if(layer.hidden||closed)return
  if(id==='quit')return leave()
  if(id==='main')return main()
  if(id==='again')return start(last)
  if(id.startsWith('pick'))return preview(Number(id.slice(4)))
  if(id.startsWith('log'))return record(Number(id.slice(3)))
  if(id.startsWith('play'))return start(Number(id.slice(4)))
  if(id.startsWith('rule'))return help(Number(id.slice(4)))
  if(id==='exchange'){
   fromShop=layer.dataset.mode==='shop';redeemed=0
   return exchange()
  }
  if(id==='claim'){
   redeemed=Math.floor(fair.points/10)
   if(redeemed){fair.tickets+=redeemed;fair.points-=redeemed*10;save?.();fx('coins');exchange()}
   return
  }
  if(id==='shop'||id==='backShop'){
   if(id==='shop'){prior=layer.dataset.mode==='exchange'&&!fromShop?'exchange':'main';pick=-1}
   amount=1;return shop()
  }
  if(id.startsWith('item')){
   const i=Number(id.slice(4))
   pick=pick===i?-1:i;amount=1
   return shop(layer.querySelector('.hf-shop')!.scrollTop)
  }
  if(id==='more'||id==='less')return change(amount+(id==='more'?1:-1))
  if(id==='buy')return buy()
  if(id==='inspect'){
   const amountText=pick===3?amount*experience()+' 经验':description(pick)
   layer.insertAdjacentHTML('beforeend',`<div class="hf-note" data-fair="dismiss">${goods[pick][0]} × ${amount}<hr>${amountText}<br>已发放到账</div>`)
  }
  if(id==='dismiss')layer.querySelector('.hf-note')?.remove()
 }
 layer.addEventListener('click',e=>{
  e.stopPropagation()
  const id=(e.target as Element).closest<HTMLElement>('[data-fair]')?.dataset.fair
  if(id)act(id)
 })
 layer.addEventListener('input',e=>{if(e.target instanceof HTMLInputElement)change(+e.target.value)})
 for(const type of ['pointerdown','pointerup','pointercancel','pointermove'])layer.addEventListener(type,e=>e.stopPropagation())
 window.addEventListener('keydown',e=>{
  if(layer.hidden||layer.dataset.mode==='ride')return
  if(e.key==='Escape'){
   e.preventDefault();e.stopPropagation()
   if(layer.dataset.mode==='main')leave()
   else if(layer.dataset.mode==='prize')act('backShop')
   else main()
  }
 },{capture:true,signal:controls.signal})
 main()
 return dispose
}

// Shared riding ground. The same saddle takes the magistrate through both
// events. Only the barrel course uses an overhead camera.
function ride(layer:HTMLElement,race:boolean,finish:Finish){
 const barrels=[[-2.94,3.45],[-1.37,-.26],[-3.04,-5.27],[2.66,-4.53],[3.15,1.58]]
 const course=[[-4.52,3.45],[.19,-.26],[-2.18,-6.95],[4.31,-5.69],[1.58,1.58],[0,6.54]]
 layer.innerHTML=`<canvas aria-label="赤松马场"></canvas><div class="hf-riding">
  ${button('pause','Ⅱ','hf-pause')}<output>00:${race?'60':'20'}</output><strong></strong>
  <div class="hf-prompt">${race?'按住场地引马，依次通过金圈':'跟着指针收缰，让它停在绿格内'}</div>
  ${race?'':'<div class="hf-meter"><i></i></div>'+button('reins','收缰','hf-reins hint')}
  </div><div class="hf-break" hidden><h2>歇马</h2>${button('continue','继续','hf-gold')}${button('retire','结束本场','hf-alt')}</div>`
 const canvas=layer.querySelector('canvas')!,timer=layer.querySelector('output')!
 const count=layer.querySelector('strong')!,prompt=layer.querySelector<HTMLElement>('.hf-prompt')!
 const needle=layer.querySelector<HTMLElement>('.hf-meter i')!,pauseMenu=layer.querySelector<HTMLElement>('.hf-break')!
 const renderer=new T.WebGLRenderer({canvas,antialias:true})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.setClearColor(0xe8cd95)
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-6,6,10,-10,.1,90)
 const {sun}=daylight(scene,1024)
 sun.position.set(-5,12,7)
 const extent=race?13:6
 Object.assign(sun.shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent,near:.1,far:39})
 sun.shadow.normalBias=.016;sun.shadow.bias=-.00024;sun.shadow.camera.updateProjectionMatrix()
 const arena=group(scene)
 box(arena,0xbb8c57,0,-.232,0,54,.383,58,0)
 for(let i=0;i<170;i++){
  const a=i*2.39,r=1.74+(i*31%151)*.071
  box(arena,i%3?0xb68853:0xc59764,r*Math.sin(a),-.038,r*Math.cos(a),.16+.2*Math.abs(Math.cos(i)),.017,.084,0).rotation.y=i
 }
 for(const side of [-1,1]){
  const sideX=race?6.05:3.89,endZ=race?8.53:3.88
  for(const yaw of [0,pi/2]){
   const p=group(arena,yaw?sideX*side:0,0,yaw?0:endZ*side,yaw)
   const wide=yaw?endZ:sideX,n=Math.ceil(wide)
   for(let i=-n;i<=n;i++)craft.post(p,wide*i/n,0,1.12,craft.cedar,.141)
   for(const h of [.36,.91])box(p,craft.oak,0,h,0,wide*2,.147,.131)
   for(let i=-n;i<n;i+=3){
    const x=wide*i/n
    box(p,i%2?craft.red:craft.indigo,x,.64,.17,1.29,.66,.059)
    craft.crest(p,x,.65,.234,.23,craft.ivory,i%2?craft.red:craft.indigo)
   }
  }
  for(let i=-5;i<=5;i++){
   const x=side*(sideX+1.22+Math.sin(i*3.44)*.58),z=i*1.89
   cyl(arena,craft.cedar,x,.73,z,.098,1.56)
   for(let j=0;j<3;j++)puff(arena,i%2?0x516644:0xab4c2b,x,1.18+.65*j,z,1.19-.163*j,.89,1.11-.145*j)
  }
  craft.post(arena,1.81*side,-endZ,3.04)
  craft.lantern(arena,1.81*side,-endZ+.29,2.21)
  for(let j=0;j<3;j++)puff(arena,0x5a693e,side*(1.7+j),.49,-endZ-1.32,1.14,.75,.79)
  craft.wall(arena,side*4.8,-endZ-2.83,9.6,2.86)
 }
 box(arena,craft.red,0,2.99,race?-8.53:-3.88,4.68,.36,.44)
 box(arena,craft.ink,0,3.28,race?-8.53:-3.88,5.14,.27,.91)
 if(race){
  for(let j=0;j<12;j++)box(arena,j%2?craft.ivory:craft.ink,(j-5.5)*.245,.009,6.54,.24,.018,.286,0)
 }else torus(arena,0xd8af71,0,-.016,0,2.66,.049).rotation.x=pi/2
 const staticGeo=bake(arena).geometry
 const root=group(scene),horse=mount(root,g=>group(g),undefined,true)
 const {body,trunk,legs}=horse
 const rider=new Person(trunk,'141',.916,.03)
 for(const m of rider.root.children)if(m.type==='Mesh')m.visible=false
 shade(body,0,0,1.97,3.17,.018,.61)
 const dust=trail(root,14,0xd9b379),point=new T.Vector3()
 const gate=group(root)
 torus(gate,0xffdf53,0,.052,0,.81,.061).rotation.x=pi/2
 const chevron=group(gate)
 for(const side of [-1,1])box(chevron,0xfffae1,side*.155,.082,0,.146,.088,.577).rotation.y=-side*.7
 gate.visible=race
 const path=Array.from({length:18},()=>cyl(root,0xfff5c9,0,.036,0,.064,.047,.068,7))
 const tubs=(race?barrels:[]).map(([x,z])=>{
  const g=group(root,x,0,z)
  cyl(g,craft.oak,0,.51,0,.47,1.01,.485,12)
  for(const y of [.155,.914])cyl(g,craft.iron,0,y,0,.491,.097,.491,12)
  cyl(g,craft.red,0,.52,0,.485,.285,.485,12)
  cyl(g,craft.ivory,0,1.021,0,.364,.047,.364,12)
  return {g,geo:bake(g).geometry,hit:-1}
 })
 const controls=new AbortController(),signal=controls.signal,held=new Set<string>()
 let last=0,raf=0,paused=false,ended=false,started=false,time=0,penalty=0,progress=0,until=0
 let x=0,z=race?6.54:0,angle=race?pi:.93,balance=.47,danger=0,fall=-1,travel=0
 let width=0,height=0,goal:number[]|undefined
 function pause(){
  if(ended||fall>=0)return
  paused=!paused;pauseMenu.hidden=!paused
  last=0;goal=undefined;held.clear()
 }
 function settle(){
  if(ended)return
  ended=true;cancelAnimationFrame(raf);controls.abort()
  layer.querySelector<HTMLElement>('.hf-riding')!.hidden=true
  pauseMenu.hidden=true
  const total=Math.min(60,time+penalty)
  const complete=progress===course.length
  const points=race?(complete?Math.floor(cap((60-total)*5,200)):0):Math.floor(Math.min(20,time)*10)
  finish(points,race?(complete?'用时 '+total.toFixed(1)+' 秒':'通过 '+progress+' / 5 桶'):'稳坐 '+Math.min(20,time).toFixed(1)+' 秒')
 }
 function rein(){
  if(paused||ended||race||fall>=0)return
  started=true;prompt.hidden=true
  layer.querySelector('.hf-reins')?.classList.remove('hint')
  balance=Math.min(1,balance+.119);fx('rope',.23,92)
  if(balance>=1)fall=0
 }
 function steer(e:PointerEvent){
  const b=canvas.getBoundingClientRect()
  const u=(e.clientX-b.left)/b.width*2-1,v=(e.clientY-b.top)/b.height*2-1
  goal=[u*cam.right,v*cam.top/Math.sin(1.159)]
 }
 canvas.addEventListener('pointerdown',e=>{
  if(!race||paused||!e.isPrimary)return
  started=true;prompt.hidden=true;canvas.setPointerCapture(e.pointerId);steer(e)
 },{signal})
 canvas.addEventListener('pointermove',e=>{if(goal)steer(e)},{signal})
 for(const name of ['pointerup','pointercancel'])canvas.addEventListener(name,()=>{goal=undefined},{signal})
 layer.addEventListener('click',e=>{
  const act=(e.target as Element).closest<HTMLElement>('[data-fair]')?.dataset.fair
  if(act==='reins')rein()
  if(act==='pause'||act==='continue')pause()
  if(act==='retire')settle()
 },{signal})
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&!paused)pause()},{signal})
 window.addEventListener('keydown',e=>{
  if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Escape',' ','Enter'].includes(e.key))return
  e.preventDefault();e.stopPropagation()
  if(e.repeat)return
  if(e.key==='Escape')pause()
  else if(race&&!paused&&e.key.startsWith('Arrow')){started=true;prompt.hidden=true;held.add(e.key)}
  else if(!race)rein()
 },{capture:true,signal})
 window.addEventListener('keyup',e=>held.delete(e.key),{signal})
 function gallop(dt:number){
  const dx=goal?goal[0]-x:+held.has('ArrowRight')-+held.has('ArrowLeft')
  const dz=goal?goal[1]-z:+held.has('ArrowDown')-+held.has('ArrowUp')
  const len=Math.hypot(dx,dz),step=started&&len>.186?Math.min(dt*3.64,len):0
  if(step){
   const yaw=Math.atan2(dx,dz)-angle
   angle+=Math.atan2(Math.sin(yaw),Math.cos(yaw))*Math.min(1,16*dt)
   x=T.MathUtils.clamp(x+step*dx/len,-5.56,5.56)
   z=T.MathUtils.clamp(z+step*dz/len,-7.76,7.76)
   travel+=step
  }
  for(const tub of tubs){
   const p=tub.g.position
   if(tub.hit<0&&Math.hypot(x-p.x,z-p.z)<.756){
    tub.hit=time;penalty+=5;fx('impact')
    prompt.hidden=false;prompt.textContent='撞倒木桶　罚时 5 秒';until=time+1.06
   }
   if(tub.hit>=0)tub.g.rotation.x=1.57*T.MathUtils.smoothstep(time-tub.hit,0,.29)
  }
  if(started&&time>until)prompt.hidden=true
  if(progress<course.length&&Math.hypot(x-course[progress][0],z-course[progress][1])<.85){progress++;fx('collect')}
  const [a,b]=course[Math.min(progress,5)]
  gate.position.set(a,0,b);gate.rotation.y=Math.atan2(a-x,b-z)
  const distance=Math.hypot(a-x,b-z)
  path.forEach((m,i)=>{
   const f=(i+.8)/path.length
   m.visible=distance*f>.49&&distance*(1-f)>.76
   m.position.set(x+(a-x)*f,.026,z+(b-z)*f)
  })
  count.textContent=progress===5?'返回起点':Math.min(progress,5)+' / 5 桶'
  return step>0?1:0
 }
 function frame(now:number){
  if(ended)return
  raf=requestAnimationFrame(frame)
  const dt=paused||!last?0:Math.min(.26,(now-last)/1000)
  last=now
  if(paused)return
  if(width!==canvas.clientWidth||height!==canvas.clientHeight){
   width=canvas.clientWidth;height=canvas.clientHeight
   if(!width||!height)return
   const w=Math.min(824,Math.round(width*devicePixelRatio))
   renderer.setSize(w,Math.round(w*height/width),false)
   cam.right=race?6.71:2.55;cam.left=-cam.right
   cam.top=cam.right*height/width;cam.bottom=-cam.top
   if(race){cam.position.set(0,18*Math.sin(1.159),18*Math.cos(1.159));cam.lookAt(0,0,0)}
   else{cam.position.set(0,4.86,9.7);cam.lookAt(0,1.32,0)}
   cam.updateProjectionMatrix()
  }
  if(started&&fall<0)time+=dt
  const stride=race?gallop(dt):0
  const left=Math.max(0,(race?60:20)-penalty-time)
  timer.textContent='00:'+String(Math.ceil(left)).padStart(2,'0')
  const beat=time*5.66+.34*Math.sin(time*2.51)
  if(!race){
   if(started&&fall<0){
    balance=Math.max(0,balance-dt*(.316+.007*time+.093*Math.cos(beat)))
    danger=balance<.244||balance>.756?danger+dt:Math.max(0,danger-3*dt)
    if(!balance||danger>.81){fall=0;fx('fall')}
   }
   needle.style.left=(balance*100)+'%'
   needle.parentElement!.classList.toggle('danger',danger>0)
   count.textContent=Math.min(200,Math.floor(time*10))+' 分'
   for(const node of path)node.visible=false
  }
  if(fall>=0)fall+=dt
  const off=T.MathUtils.smoothstep(fall,0,.61)
  const buck=!race&&started?(Math.sin(beat)-.48*Math.sin(beat*2))*(1-off):0
  const spring=Math.max(0,buck),bounce=.031*stride*Math.sin(travel*5.3)
  body.position.set(x,.015,z);body.rotation.y=angle+.073*buck
  trunk.rotation.x=-.32*buck+.046*stride*Math.cos(travel*5.3)
  trunk.position.y=.165*spring+bounce
  for(const {s:side,d,hip,shin} of legs){
   const phase=travel*2.72+(side*d<0?pi:0)+d*.24
   const tuck=Math.max(0,d*buck)
   hip.position.y=.924+trunk.position.y-.49*d*trunk.rotation.x
   hip.rotation.x=stride*.66*Math.sin(phase)-d*.68*tuck
   shin.rotation.x=d*(stride*.72*Math.max(0,Math.cos(phase))+1.15*tuck)
  }
  rider.pose(-.57*off,-.11-.67*off,.17*off,now/1000,0,0,.597+.09*spring-.61*off,off?'hurt':'battle')
  rider.rig.rotation.x=-1.32*off
  rider.nodes.Torso.rotation.x=.21+.28*buck
  for(const side of ['L','R']){
   rider.nodes['Leg_'+side].rotation.set(-.98,0,(side==='L'?1:-1)*.58)
   rider.nodes['Shin_'+side].rotation.x=1.16
  }
  rider.reach('L',point.set(.227,1.54,.278),trunk)
  rider.reach('R',point.set(-.226-.55*spring,1.51+.66*spring,.276-.29*spring),trunk)
  dust(x,z,now/1000,.55*stride+.29*Math.abs(buck))
  renderer.render(scene,cam)
  if(fall>=.62||fall<0&&(!left||progress===course.length))settle()
 }
 raf=requestAnimationFrame(frame)
 return ()=>{
  ended=true;controls.abort();cancelAnimationFrame(raf)
  staticGeo.dispose();for(const tub of tubs)tub.geo.dispose()
  scene.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose()})
  sun.shadow.dispose();renderer.dispose();renderer.forceContextLoss()
 }
}
