import './game.css'
import './story.css'
import {scenes} from './story'
import {paint,nextLine} from './dialog'
import {floor,walkRoute,slide} from './path'
import {start, demonstration,task, free, visible, finishPost, advance, order, assign, collect, tick, dispatch, train, targetPost, pickupAt,beginBeat} from './game'
import type {State} from './game'
import {posts,keys,patrol,lots,sites,home,distance,story} from './design'
import type {Point,Lot,Site,Post,Scene} from './design'
import {View} from './view'
import type {Fight} from './view'
import {setup,hud,markers} from './hud.js'
import {panel} from './panels'

const byId=(id:string)=>document.getElementById(id)!
const play=byId('play'),sheet=byId('sheet'),dialog=document.querySelector('section')!
const stick=byId('stick'),banner=byId('toast'),canvas=document.querySelector('canvas')!
setup()
function init(){
 try{return new View(canvas)}
 catch(error){byId('loading').textContent='需要支持 WebGL 的浏览器，请开启硬件加速';throw error}
}
const view=init()
const clamp=(n:number,min:number,max:number)=>Math.min(max,Math.max(min,n))
let demo=false,s:State=start(),page='',folded=false,offline='',writable=true
let fight:Fight|null=null,charge=0,destination:Point|null=null,pausedPost=false,clock=performance.now(),savedAt=0
let lastHud='',lastMarks='',noticeUntil=0,lastStep=0,modalAt=0
const held=new Set<string>()
let touch:{x:number,y:number,act:string,id:number}|null=null,drag:Point|null=null
const slot=()=>demo?'akamatsu-demo-v2':'akamatsu-story-v2'
function toast(message:string){
 if(!message)return
 banner.textContent=message;banner.hidden=false;noticeUntil=performance.now()+1750
}
function save(){
 s.saved=Date.now()
 try{localStorage.setItem(slot(),JSON.stringify(s))}
 catch{if(writable)toast('本次进度无法写入本地存档');writable=false}
}
function load(){
 offline=''
 try{
  const raw=localStorage.getItem(slot())
  if(raw){
   const data=JSON.parse(raw) as State
   if(data.step>=0&&data.step<=story.length&&data.scene in view.root&&data.stock&&data.levels&&data.pos?.length===2){
    const seconds=clamp((Date.now()-data.saved)/1000,0,7200),before=data.stock.coin,prev=data.step
    const msg=tick(data,seconds)
    if(!visible(data).town)data.scene='prison'
    if(prev!==data.step&&scenes[data.step])beginBeat(data,String(data.step))
    if(msg)offline=msg
    else if(seconds>15&&before<data.stock.coin)offline='轮值入账 · 铜钱 +'+(data.stock.coin-before)
    return data
   }
  }
 }catch{toast('未读到存档，已创建新进度')}
 return demo?demonstration():start()
}
function stopInput(){
 held.clear();touch=null;drag=null;stick.hidden=true;destination=null;charge=0
}
function close(){
 page='';sheet.hidden=true;dialog.innerHTML=''
}
function show(id:string){
 if(id==='邮件'||id==='记录')s.read=true
 const html=panel(s,id,demo)
 if(!html)return
 stopInput();page=id;dialog.innerHTML=html;sheet.hidden=false;modalAt=s.clock;dialog.scrollTop=0
}
function scene(kind:Scene){
 if(kind==='world'&&!visible(s).world||kind==='city'&&!visible(s).town){
  toast('先完成当前奉行令');return
 }
 stopInput();close();s.scene=kind;pausedPost=false
 if(kind==='city'&&s.step===16)cue('mill')
}
function refreshSlot(reset=false){
 stopInput();close();fight=null;pausedPost=false;folded=false
 s=reset?(demo?demonstration():start()):load()
 lastStep=s.step
 if(offline&&!reset)toast(offline)
 save()
}
function objective(){return targetPost(s)}
function cue(key:string){
 if(!scenes[key]||s.seen.includes(key))return
 stopInput();close();banner.hidden=true
 beginBeat(s,key);paint(s,0)
}
function line(skip=false){
 const done=nextLine(s,skip)
 if(done==='0'){complete(advance(s));banner.hidden=true}
 if(done==='mill')show('l-mill')
 if(done==='38')show('竣工')
 if(done==='workers')walk(posts.claim.gate)
 save()
}
let storyDown=false
byId('story').addEventListener('pointerdown',()=>{storyDown=true})
byId('story').addEventListener('click',e=>{
 if(!s.dialogue||!storyDown&&e.detail)return
 storyDown=false;line(e.target===byId('pass'))
})
function walk(p:Point){
 close();pausedPost=false
 destination=floor(...p,s.step>=12)
}
function guide(){
 close()
 const q=task(s)
 if(free(s)&&s.scene==='prison'){walk(posts[patrol[s.duty]].gate);return}
 if(s.march){scene('world');return}
 if(s.scene!==q.scene)scene(q.scene)
 if(s.dialogue)return
 if(q.scene==='prison')walk(posts[objective()!].gate)
 else show((q.scene==='city'?'l-':'s-')+q.where)
}
function complete(msg:string){
 if(!msg)return
 toast(msg)
 if(s.step===17&&s.progress&&s.leg===0)cue('first')
 if(s.step===17&&s.leg===2)cue('workers')
 if(lastStep!==s.step){
  if(!visible(s).town&&s.scene!=='prison')scene('prison')
  cue(String(s.step))
  lastStep=s.step
 }
 save()
}
function strike(){
 if(!fight)return
 fight.hits++;fight.cool=.235
 if(fight.hits>=6){fight=null;complete(advance(s))}
}
function act(id:string){
 if(fight){strike();return}
 const value=id.split('-')[1]
 const previous=page
 close()
 if(id==='关')return
 if(id==='令'){guide();return}
 if(id==='收起'){folded=!folded;return}
 if(id==='切档'){save();demo=!demo;refreshSlot();return}
 if(id==='确认重开'){refreshSlot(true);toast('已重开当前存档');return}
 if(['prison','city','world'].includes(id)){scene(id as Scene);return}
 if(id==='s-home'){scene('city');return}
 if(id.startsWith('p-')&&value===objective()){walk(posts[value as Post].gate);return}
 if(id==='开战'&&task(s).action==='defend'){
  fight={lot:task(s).where as Lot,life:100,hits:0,time:0,cool:0}
  banner.hidden=true;return
 }
 if(id.startsWith('l-')&&s.scene!=='city')scene('city')
 if(id.startsWith('s-')&&s.scene!=='world')scene('world')
 let msg=''
 if(id.startsWith('建造-'))msg=order(s,value as Lot)
 else if(id.startsWith('派遣-'))msg=assign(s,value as 'farm'|'mill')
 else if(id.startsWith('collect-'))msg=collect(s,value as 'farm'|'mill')
 else if(id==='换阵'){s.formation=(s.formation+1)%3;show(previous)}
 else if(id==='修习')msg=train(s)
 else if(id.startsWith('出阵-')){scene('world');msg=dispatch(s,value as Site)}
 else if(id==='领礼'&&!s.gift){s.gift=true;s.stock.coin+=300;s.stock.jade+=10;msg='已收下贺礼'}
 else if(id==='开祭'&&s.stock.food>=20&&s.festival<=0){
  s.stock.food-=20;s.stock.coin+=120;s.stock.herb+=5;s.festival=60;msg='丰收祭 · 铜钱 +120  药草 +5'
 }
 else if(id==='用药'&&s.stock.herb>=5){s.stock.herb-=5;s.energy=Math.min(120,s.energy+40);msg='已恢复体力'}
 else if(id==='兑换'&&s.stock.jade>=3){s.stock.jade-=3;s.stock.wood+=60;s.stock.food+=60;msg='稻米 +60  木材 +60'}
 else show(id)
 complete(msg);save()
}
function tap(x:number,y:number){
 const pt=view.unproject(x,y)
 if(s.scene==='prison'){
  const target=objective()
  if(target&&distance(posts[target].gate,pt)<1.8){walk(posts[target].gate);return}
  for(const k of keys(posts))if(distance(pt,posts[k].at)<2.412){
   if(target===k)walk(posts[k].gate)
   else show('p-'+k)
   return
  }
  walk(pt)
 }else if(s.scene==='city'){
  for(const k of keys(lots)){
   const [u,v]=view.project(lots[k].at)
   if(Math.hypot(x-u,(y-v+32)*.88)<(k==='castle'?143:108)){act('l-'+k);return}
  }
 }else{
  if(distance(pt,home)<3.88){scene('city');return}
  for(const k of keys(sites)){
   const [u,v]=view.project(sites[k].at)
   if(Math.hypot(x-u,y-v+29)<100){act('s-'+k);return}
  }
 }
}
function updatePlayer(dt:number){
 const dx=+(held.has('d')||held.has('arrowright'))-+(held.has('a')||held.has('arrowleft'))
 const dz=+(held.has('s')||held.has('arrowdown'))-+(held.has('w')||held.has('arrowup'))
 const input:Point=drag||[dx,dz],pos=s.pos
 let [x,z]=input
 if(x||z)destination=null
 const step=dt*10.7
 if(destination){
  const node=walkRoute(pos,destination)[1],d=distance(pos,node)
  if(d<=step+.01){pos[0]=node[0];pos[1]=node[1]}
  else {pos[0]+=(node[0]-pos[0])*step/d;pos[1]+=(node[1]-pos[1])*step/d}
  if(distance(pos,destination)<.04)destination=null
 }else if(x||z){
  const k=step/Math.hypot(x,z)
  slide(pos,x*k,z*k,s.step>=12)
 }
 const p=objective()
 if(!p||distance(pos,posts[p].gate)>.825){charge=0;pausedPost=false;return}
 if(pausedPost||destination)return
 const duration=pickupAt(s) ? .45 : s.step===17 ? .79 : 1.13
 charge+=dt/duration
 if(charge<1)return
 charge=0;destination=null;pausedPost=true
 const message=finishPost(s,p)
 pausedPost=p===objective()
 if(s.escorting&&!held.size&&!drag)walk(posts[objective()!].gate)
 complete(message)
}
function pointer(e:PointerEvent):Point{
 const r=play.getBoundingClientRect()
 return [(e.clientX-r.left)*824/r.width,(e.clientY-r.top)*1464/r.height]
}
function action(e:Event){return (e.target as Element).closest<HTMLElement>('[data-act]')?.dataset.act||''}
play.addEventListener('pointerdown',e=>{
 if(s.dialogue||page||!e.isPrimary||e.button!==0)return
 e.preventDefault()
 const [x,y]=pointer(e);touch={x,y,id:e.pointerId,act:action(e)}
 play.setPointerCapture(e.pointerId)
})
play.addEventListener('pointermove',e=>{
 if(!touch||touch.id!==e.pointerId||touch.act||s.scene!=='prison'||page)return
 const [x,y]=pointer(e),u=x-touch.x,v=y-touch.y,n=Math.hypot(u,v)
 if(n<13&&!drag)return
 drag=[u,v];stick.hidden=false;stick.style.left=touch.x/8.24+'%';stick.style.top=touch.y/14.64+'%'
 const a=25/Math.max(n,115)
 ;(stick.firstElementChild as HTMLElement).style.transform='translate('+u*a+'%,'+v*a+'%)'
})
play.addEventListener('pointerup',e=>{
 if(!touch||touch.id!==e.pointerId)return
 const {x,y,act:id}=touch,wasDrag=drag
 touch=null;drag=null;stick.hidden=true
 if(page||wasDrag)return
 if(fight)strike()
 else if(id)act(id)
 else tap(x,y)
})
play.addEventListener('pointercancel',stopInput)
// A touch that opens a panel can synthesize a click on the new backdrop.
let insidePanel=false
sheet.addEventListener('pointerdown',()=>{insidePanel=true})
sheet.addEventListener('click',e=>{
 if(!insidePanel&&e.detail!==0)return
 insidePanel=false
 const id=action(e)
 if(id)act(id)
 else if(e.target===sheet)close()
})
window.addEventListener('keydown',e=>{
 const key=e.key.toLowerCase()
 if(s.dialogue){e.preventDefault();if(!e.repeat&&[' ','enter','escape'].includes(key))line(key==='escape');return}
 if(key==='escape'){close();return}
 if(page)return
 if(key===' '||key==='enter'){e.preventDefault();if(!e.repeat)act(action(e)||'令');return}
 if(['w','a','s','d','arrowleft','arrowright','arrowup','arrowdown'].includes(key)){held.add(key);e.preventDefault()}
})
window.addEventListener('keyup',e=>held.delete(e.key.toLowerCase()))
window.addEventListener('blur',()=>{stopInput();save()})
window.addEventListener('pagehide',save)
window.addEventListener('resize',()=>view.resize())
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){stopInput();save()}
 else{clock=performance.now();complete(tick(s,clamp((Date.now()-s.saved)/1000,0,7200)))}
})
// Keep focused and pressed HUD nodes in place while counts and timers change.
const scratch=document.createElementNS('http://www.w3.org/2000/svg','svg')
function sync(a:Element,b:Element){
 if(a.childElementCount!==b.childElementCount){a.replaceChildren(...b.childNodes);return}
 if(!b.childElementCount&&a.textContent!==b.textContent)a.textContent=b.textContent
 for(let i=0;i<b.children.length;i++){
  const old=a.children[i],next=b.children[i]
  if(old.tagName!==next.tagName){old.replaceWith(next.cloneNode(true));continue}
  if(old.isEqualNode(next))continue
  for(const key of old.getAttributeNames())if(!next.hasAttribute(key))old.removeAttribute(key)
  for(const key of next.getAttributeNames())if(old.getAttribute(key)!==next.getAttribute(key))old.setAttribute(key,next.getAttribute(key)!)
  sync(old,next)
 }
}
function frame(now:number){
 const elapsed=Math.max(0,(now-clock)/1000),dt=Math.min(.16,elapsed)
 clock=now
 if(document.hidden){requestAnimationFrame(frame);return}
 const result=s.dialogue?'':tick(s,Math.min(elapsed,10))
 if(s.dialogue)s.clock+=dt
 if(result){
  if(page==='编队'||page.startsWith('l-')||page.startsWith('s-'))close()
  complete(result)
 }
 if(!s.dialogue&&!page&&s.scene==='prison')updatePlayer(dt)
 if(fight){
  fight.time+=dt;fight.cool=Math.max(0,fight.cool-dt);fight.life-=dt*7
  if(fight.life<=0){fight=null;toast('山贼未退，重整旗鼓再战！')}
 }
 if(page&&s.clock-modalAt>1&&(page==='祭典'||page==='编队'||page==='建造'||page.startsWith('l-')||page.startsWith('s-'))){
  const text=panel(s,page,demo)
  if(text!==dialog.innerHTML&&!(dialog.querySelector(':active')))dialog.innerHTML=text
  modalAt=s.clock
 }
 if(!page||s.scene!==view.kind||!lastHud)view.draw(s,dt,charge>0,fight)
 paint(s,dt)
 play.dataset.talk=s.dialogue;play.dataset.leg=String(s.leg)
 const fixed=s.dialogue?'':hud(s,demo,folded),moving=s.dialogue?'':markers(s,view,charge,fight)
 if(lastHud!==fixed){scratch.innerHTML=fixed;sync(byId('hud'),scratch);lastHud=fixed}
 if(lastMarks!==moving){byId('markers').innerHTML=moving;lastMarks=moving}
 if(now>=noticeUntil)banner.hidden=true
 if(now-savedAt>2000){save();savedAt=now}
 play.dataset.scene=s.scene;play.dataset.step=String(s.step);play.dataset.task=task(s).action
 requestAnimationFrame(frame)
}
refreshSlot()
byId('loading').hidden=true
frame(clock)
