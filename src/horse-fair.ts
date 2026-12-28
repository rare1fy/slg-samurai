import * as T from 'three'
import {saddlePath,saddlePose} from './engine/saddle'
import {drawWarm,releaseWarm} from './engine/warm-render'
import {mobile,sizeScene,frameGate,adjustScene} from './engine/frame-budget'
import type {State} from './game'
import {dayOf} from './civic'
import {replaceProgress} from './saves'
import {readRetainers} from './retainers'
import type {FairDisplay} from './pxui/fair'
import {fx} from './foley'
import {group,bake,box,cyl,shade,pi,torus,puff} from './engine/kit'
import {daylight} from './engine/edo-scenes/daylight'
import {mount,trail} from './engine/edo-scenes/procession'
import {interiorKit as craft} from './engine/edo-scenes/interior'
import {Person} from './engine/people'
import './horse-fair.css'

type Finish=(points:number,result:string)=>void
type MountedArchery=(finish:(hits:number)=>void)=>void
const titles=['流镝马','御马术','回旗竞速']
const rules=[
 ['三十秒内骑马射靶。','靠近木靶时点按弓箭。拉满弓后才可再射。','每中一靶得二十分。射中十靶得满分二百分。'],
 ['点按「收缰」开始。每点一次收紧少许，停手后缰绳会渐渐放松。','让指针留在绿格内。偏离太久、缰绳过紧或完全松开都会落马。','稳缰每秒得十分，满二十秒得二百分。'],
 ['按住场地，引马朝手指方向跑。也可用方向键。','沿箭头依次绕过五面阵旗，穿过金圈后回到起点。每撞倒一面旗加罚五秒。','二十秒内完成得二百分。此后每秒扣五分，用时满六十秒得零分。']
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
const cap=(x:number,max:number)=>Math.min(Math.max(0,x),max)

export function playHorseFair(play:HTMLElement,s:State,demo:boolean,done:()=>void,runArchery:MountedArchery,display:FairDisplay,save?:()=>void){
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
  closed=true;display(null);release?.();controls.abort();layer.remove()
 }
 const leave=()=>{dispose();done()}
 function remaining(i:number){
  if(fair.day<dayOf()){fair.day=dayOf();fair.used=[0,0,0];fair.record=undefined}
  return Math.max(0,3-fair.used[i])
 }
 let mode='',back='quit',receipt=''
 function show(model:NonNullable<Parameters<FairDisplay>[0]>,exit:string){
  mode=model.page;back=exit
  layer.dataset.mode=mode
  display(model,act)
 }
 function main(){
  release?.();release=undefined;layer.replaceChildren()
  show({page:'main',points:fair.points,tickets:fair.tickets,left:titles.map((_,i)=>remaining(i))},'quit')
 }
 function preview(i:number){
  const goal=['三十秒内射中十靶','稳缰二十秒','二十秒内绕过五面阵旗回到起点'][i]
  show({page:'preview',title:titles[i],index:i,goal,left:remaining(i)},'main')
 }
 function record(i:number){
  const lines=Array.from({length:3},(_,j)=>'第 '+(j+1)+' 场　　　'+(j<fair.used[i]?(fair.record?.[i]?.[j]??0)+' 分':'尚未参赛'))
  show({page:'info',title:titles[i]+' · 今日记录',lines,back:'pick'+i,action:'pick'+i,label:'返回比试'},'pick'+i)
 }
 function help(i:number){
  const exit=mode==='preview'?'pick'+i:'main'
  show({page:'info',title:titles[i]+' · 赛规',lines:rules[i],back:exit,action:'log'+i,label:'今日记录'},exit)
 }
 function exchange(){
  const exit=fromShop?'shop':'main'
  show({page:'cash',points:fair.points,paid:redeemed,tickets:fair.tickets,back:exit},exit)
 }
 function shop(error=''){
  show({page:'shop',back:prior,tickets:fair.tickets,prices:goods.map(g=>g[1]),pick,
   name:pick<0?'':goods[pick][0],description:pick<0?'':description(pick),
   amount,max:pick<0?0:quantity(),error},prior)
 }
 function gift(details=false){
  show({page:'gift',pick,name:goods[pick][0]+' × '+amount,effect:receipt,details},details?'dismiss':'backShop')
 }
 function quantity(){
  const n=Math.floor(fair.tickets/goods[pick][1])
  return pick===2?Math.min(1,n):Math.min(99,n)
 }
 const experience=()=>540*Math.max(1,s.levels.castle)
 const description=(i:number)=>i===3?'按本阵等级发放修行经验 +'+experience():goods[i][4]
 function change(n:number){
  amount=Math.max(1,Math.min(n,quantity()))
  shop()
 }
 function buy(){
  if(pick<0||amount<1||amount>quantity())return
  const error=(t:string)=>{shop(t);fx('uiDeny')}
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
  receipt=pick===3?'修行经验 +'+amount*experience():description(pick)+(amount>1?' × '+amount:'')
  gift()
 }
 function start(i:number){
  if(!remaining(i))return main()
  release?.();release=undefined
  display(null)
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
   show({page:'result',score:n,text,again:remaining(i)>0},'main')
  }
  layer.replaceChildren()
  if(!i){
   mode=layer.dataset.mode='archery';layer.hidden=true
   runArchery(hits=>finish(hits*20,'命中 '+hits+' 靶'))
  }else{
   mode=layer.dataset.mode='ride'
   release=ride(layer,i===2,finish,display)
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
   fromShop=mode==='shop';redeemed=0
   return exchange()
  }
  if(id==='backCash'){fromShop=false;return exchange()}
  if(id==='claim'){
   redeemed=Math.floor(fair.points/10)
   if(redeemed){fair.tickets+=redeemed;fair.points-=redeemed*10;save?.();fx('coins');exchange()}
   return
  }
  if(id==='shop'||id==='backShop'){
   if(id==='shop'){
    if(mode!=='cash'||!fromShop)prior=mode==='cash'?'backCash':'main'
    pick=-1
   }
   amount=1;return shop()
  }
  if(id.startsWith('item')){
   const i=Number(id.slice(4))
   pick=pick===i?-1:i;amount=1
   return shop()
  }
  if(id==='more'||id==='less')return change(amount+(id==='more'?1:-1))
  if(id==='buy')return buy()
  if(id.startsWith('qty')&&pick>=0)return change(Number(id.slice(3)))
  if(id==='inspect')return gift(true)
  if(id==='dismiss')return gift(false)
 }
 for(const type of ['pointerdown','pointerup','pointercancel','pointermove'])layer.addEventListener(type,e=>e.stopPropagation())
 window.addEventListener('keydown',e=>{
  if(layer.hidden||layer.dataset.mode==='ride')return
  if(e.key==='Escape'){
   e.preventDefault();e.stopPropagation()
   act(back)
  }
 },{capture:true,signal:controls.signal})
 main()
 return dispose
}

// The flag flies away from its designated passing side, leaving the gold
// ground marker clear even with the steep overhead camera.
function standard(root:T.Group,x:number,z:number,side:number,index:number){
 const base=group(root,x,0,z),pole=group(base,0,.16,0)
 const color=index%2?craft.indigo:craft.red
 box(pole,craft.ink,0,0,0,.91,.27,.91)
 box(pole,craft.brass,0,.146,0,.825,.055,.825)
 box(pole,color,0,.225,0,.664,.136,.664)
 cyl(pole,craft.iron,0,.377,0,.139,.172,.238,8)
 cyl(pole,craft.cedar,0,1.482,0,.059,2.33)
 cyl(pole,craft.brass,0,2.68,0,.101,.248,.108,8)
 cyl(pole,craft.gold,0,2.92,0,0,.236,.113,8)
 box(pole,craft.ink,.555*side,2.555,0,1.46,.082,.094)
 box(pole,craft.gold,1.263*side,2.555,0,.117,.143,.147)
 const stand=bake(pole).geometry
 const cloth=group(pole,0,2.548,0)
 for(const i of [.19,.66,1.12])box(cloth,craft.ivory,i*side,-.069,0,.079,.213,.068,0)
 const cx=.66*side
 box(cloth,color,cx,-.999,0,1.12,1.756,.048,0)
 for(const y of [-.21,-1.674,-1.789])box(cloth,craft.gold,cx,y,0,1.12,.054,.068,0)
 for(const face of [-1,1])craft.crest(group(cloth,cx,-.856,face*.039,face<0?pi:0),0,0,0,.419,craft.ivory,color)
 const fabric=bake(cloth).geometry
 return {x,z,hit:-1,draw(time:number){
  const fall=this.hit<0?0:T.MathUtils.smoothstep(time-this.hit,0,.29)
  // Pivot around the foot of the stand. The marker cannot be hit twice.
  base.position.y=.30*fall
  pole.rotation.x=pi*.5*fall
  cloth.rotation.x=(-.336+.058*Math.sin(3.65*time+index))*(1-fall)
  cloth.rotation.y=.067*Math.sin(4*time+index*1.7)*(1-fall)
 },dispose(){stand.dispose();fabric.dispose()}}
}

// Shared riding ground. Only the flag course uses an overhead camera.
function ride(layer:HTMLElement,race:boolean,finish:Finish,display:FairDisplay){
 const markers=[[-2.94,3.45],[-1.37,-.26],[-3.04,-5.27],[2.66,-4.53],[3.15,1.58]]
 const course=[[-4.52,3.45],[.19,-.26],[-2.18,-6.95],[4.31,-5.69],[1.58,1.58],[0,6.54]]
 const canvas=document.createElement('canvas')
 canvas.setAttribute('aria-label','赤松马场')
 layer.replaceChildren(canvas)
 const renderer=new T.WebGLRenderer({canvas,antialias:!mobile})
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
  box(arena,craft.ivory,0,.009,6.54,3.04,.018,.275,0)
  for(const side of [-1,1])box(arena,craft.red,0,.016,6.54+side*.16,3.04,.018,.06,0)
 }else torus(arena,0xd8af71,0,-.016,0,2.66,.049).rotation.x=pi/2
 const staticGeo=bake(arena).geometry
 const root=group(scene),horse=mount(root,g=>group(g),undefined,true)
 const {body,trunk,legs}=horse
 const rider=new Person(trunk,'141',.916,.03)
 for(const m of rider.root.children)if(m.type==='Mesh')m.visible=false
 shade(body,0,0,1.97,3.17,.018,.61)
 const dust=trail(root,14,0xd9b379),point=new T.Vector3()
 const vertical=new T.Vector3(0,1,0)
 const hands=(['L','R'] as const).map(side=>{
  const sign=side==='L'?1:-1
  const strap=box(trunk,craft.red,0,0,0,.022,1,.024,0)
  const end=new T.Vector3(sign*.24,1.49,.167)
  return (draw:number,off:number)=>{
   rider.reach(side,point.set(sign*(.248+.33*off),1.58+.082*draw-.88*off,.232-.148*draw-.56*off),trunk)
   strap.visible=off<.12
   if(!strap.visible)return
   trunk.worldToLocal(rider.grip[side].getWorldPosition(point)).sub(end)
   strap.position.copy(end).addScaledVector(point,.5)
   strap.scale.y=point.length()
   strap.quaternion.setFromUnitVectors(vertical,point.normalize())
  }
 })
 const gate=group(root)
 torus(gate,0xffdf53,0,.052,0,.81,.061).rotation.x=pi/2
 const chevron=group(gate)
 for(const side of [-1,1])box(chevron,0xfffae1,side*.155,.082,0,.146,.088,.577).rotation.y=-side*.7
 gate.visible=race
 const path=Array.from({length:18},()=>cyl(root,0xfff5c9,0,.036,0,.064,.047,.068,7))
 const flags=(race?markers:[]).map(([x,z],i)=>standard(root,x,z,Math.sign(x-course[i][0]),i))
 const controls=new AbortController(),signal=controls.signal,held=new Set<string>()
 let last=0,raf=0,paused=false,ended=false,started=false,time=0,penalty=0,progress=0,until=0
 let x=0,z=race?6.54:0,angle=race?pi:.93,balance=.47,danger=0,fall=-1,travel=0,lastRein=-1
 let width=0,height=0,goal:number[]|undefined
 const left=()=>Math.max(0,(race?60:20)-penalty-time)
 function hud(){
  const prompt=!started?(race?'按住场地引马，绕旗穿过金圈':'点按收缰，让指针停在绿格内')
   :race&&time<until?'撞倒阵旗　罚时 5 秒':''
  const count=race?(progress===5?'返回起点':'绕旗 '+Math.min(progress,5)+'/5')
   :Math.min(200,Math.floor(time*10))+' 分'
  display({page:'ride',race,paused,seconds:Math.ceil(left()),count,prompt,balance,
   danger:danger>0,first:!started,falling:fall>=0},act)
 }
 function act(id:string){
  if(id==='reins')rein()
  if(id===(paused?'continue':'pause'))pause()
  if(id==='retire'&&paused)settle()
 }
 function pause(){
  if(ended||fall>=0)return
  paused=!paused
  last=0;goal=undefined;held.clear()
  hud()
 }
 function settle(){
  if(ended)return
  ended=true;cancelAnimationFrame(raf);controls.abort()
  const total=Math.min(60,time+penalty)
  const complete=progress===course.length
  const points=race?(complete?Math.floor(cap((60-total)*5,200)):0):Math.floor(Math.min(20,time)*10)
  finish(points,race?(complete?'用时 '+total.toFixed(1)+' 秒':'已绕过 '+progress+' / 5 面旗'):'稳缰 '+(points/10).toFixed(1)+' 秒')
 }
 function rein(){
  if(paused||ended||race||fall>=0)return
  started=true
  lastRein=time;balance=Math.min(1,balance+.119);fx('cloth',.23,92)
  if(balance>=1){fall=0;fx('fall')}
 }
 function steer(e:PointerEvent){
  const b=canvas.getBoundingClientRect()
  const u=(e.clientX-b.left)/b.width*2-1,v=(e.clientY-b.top)/b.height*2-1
  goal=[u*cam.right,v*cam.top/Math.sin(1.159)]
 }
 canvas.addEventListener('pointerdown',e=>{
  if(!race||paused||!e.isPrimary)return
  started=true;canvas.setPointerCapture(e.pointerId);steer(e)
 },{signal})
 canvas.addEventListener('pointermove',e=>{if(goal)steer(e)},{signal})
 for(const name of ['pointerup','pointercancel'])canvas.addEventListener(name,()=>{goal=undefined},{signal})
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&!paused)pause()},{signal})
 window.addEventListener('keydown',e=>{
  if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Escape',' ','Enter'].includes(e.key))return
  e.preventDefault();e.stopPropagation()
  if(e.repeat)return
  if(e.key==='Escape')pause()
  else if(race&&!paused&&e.key.startsWith('Arrow')){started=true;held.add(e.key)}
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
  for(const flag of flags){
   if(flag.hit<0&&Math.hypot(x-flag.x,z-flag.z)<.756){
    flag.hit=time;penalty+=5;fx('impact')
    until=time+1.06
   }
   flag.draw(time)
  }
  if(progress<course.length&&Math.hypot(x-course[progress][0],z-course[progress][1])<.85){progress++;fx('collect')}
  const [a,b]=course[Math.min(progress,5)]
  gate.position.set(a,0,b);gate.rotation.y=Math.atan2(a-x,b-z)
  const distance=Math.hypot(a-x,b-z)
  path.forEach((m,i)=>{
   const f=(i+.8)/path.length
   m.visible=distance*f>.49&&distance*(1-f)>.76
   m.position.set(x+(a-x)*f,.026,z+(b-z)*f)
  })
  return step>0?1:0
 }
 const due=frameGate()
 function frame(now:number){
  if(ended)return
  raf=requestAnimationFrame(frame)
  if(!due(now))return
  adjustScene(renderer,now)
  const dt=paused||!last?0:Math.min(.26,(now-last)/1000)
  last=now
  if(paused)return
  if(width!==canvas.clientWidth||height!==canvas.clientHeight){
   width=canvas.clientWidth;height=canvas.clientHeight
   if(!width||!height)return
   const w=Math.min(824,Math.round(width*devicePixelRatio))
   sizeScene(renderer,w,Math.round(w*height/width))
   cam.right=race?6.71:2.55;cam.left=-cam.right
   cam.top=cam.right*height/width;cam.bottom=-cam.top
   if(race){cam.position.set(0,18*Math.sin(1.159),18*Math.cos(1.159));cam.lookAt(0,0,0)}
   else{cam.position.set(0,4.86,9.7);cam.lookAt(0,1.32,0)}
   cam.updateProjectionMatrix()
  }
  if(started&&fall<0)time+=dt
  const stride=race?gallop(dt):0
  const beat=time*5.66+.34*Math.sin(time*2.51)
  if(!race){
   if(started&&fall<0){
    balance=Math.max(0,balance-dt*(.316+.007*time+.093*Math.cos(beat)))
    danger=balance<.244||balance>.756?danger+dt:Math.max(0,danger-3*dt)
    if(!balance||danger>.81){fall=0;fx('fall')}
   }
   for(const node of path)node.visible=false
  }
  if(fall>=0)fall+=dt
  const off=T.MathUtils.smoothstep(fall,0,.61)
  // A collected march for rein practice. Both hands follow the bridle.
  // Each tap brings the hands in, with a smaller response in the saddle.
  const march=started&&!race?1-off:0
  const tension=(balance-.5)*march
  const pull=march*(1-T.MathUtils.smoothstep(time-lastRein,.028,.228))
  const sway=march*Math.sin(beat)
  body.position.set(x,.015,z);body.rotation.y=angle+.054*tension
  trunk.rotation.x=.032*sway-.048*pull+.046*stride*Math.cos(travel*5.3)
  trunk.position.y=.012*sway+.031*stride*Math.sin(travel*5.3)
  const strideAngle=race?travel*2.72:beat
  for(const {s:side,d,hip,shin} of legs){
   if(race){
    const phase=strideAngle+(side*d<0?pi:0)+d*.24
    hip.position.y=.924+trunk.position.y-.49*d*trunk.rotation.x
    hip.rotation.x=stride*.66*Math.sin(phase)
    shin.rotation.x=d*stride*.72*Math.max(0,Math.cos(phase))
   }else{
    // Move one hoof at a time. The lower link has opposite flexion on
    // the hind legs, and the standing hooves stay on the sand.
    const phase=strideAngle+(side<0?pi:0)+d*side*pi*.25
    const lift=march*Math.max(0,Math.sin(phase)-.28)**2
    const reach=.227*lift
    hip.position.y=.81+trunk.position.y-.49*d*trunk.rotation.x
    const drop=hip.position.y-.011-.276*lift
    const length=Math.min(.853,Math.hypot(drop,reach))
    const pitch=-Math.atan2(reach,drop)
    const knee=pitch+d*Math.acos((.456**2+length**2-.397**2)/(.912*length))
    const ankle=pitch-d*Math.acos((.397**2+length**2-.456**2)/(.794*length))
    hip.rotation.x=knee;shin.rotation.x=ankle-knee
   }
  }
  horse.breathe(now/1000,race?stride:.29*march,strideAngle/(2*pi))
  rider.pose(-.97,-.78,.17,now/1000,0,0,.015,off?'hurt':'battle')
  saddlePath(rider.root,horse,1-off,-1)
  saddlePose(rider.nodes,1-off,-1,false,rider.root.userData.saddleYaw,rider.root.scale.x)
  rider.rig.rotation.x=-1.32*T.MathUtils.smoothstep(off,.65,1)
  rider.nodes.Torso.rotation.x+=.182+.059*stride-.094*pull-.064*tension
  rider.nodes.Torso.rotation.z+=.053*sway+.21*tension
  rider.nodes.Head.rotation.x-=.041*sway-.063*pull
  for(const hold of hands)hold(pull+.47*tension,off)
  dust(x,z,now/1000,.55*stride+.063*Math.abs(sway))
  drawWarm(renderer,scene,cam,'outdoor',race?18:Math.hypot(4.86-1.32,9.7))
  if(fall>=.62||fall<0&&(!left()||progress===course.length))settle()
  else hud()
 }
 raf=requestAnimationFrame(frame)
 hud()
 return ()=>{
  ended=true;controls.abort();cancelAnimationFrame(raf)
  staticGeo.dispose();for(const flag of flags)flag.dispose()
  scene.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose()})
  sun.shadow.dispose();releaseWarm(renderer);renderer.dispose();renderer.forceContextLoss()
 }
}
