import {cost,fighter,formationBuff,ironPass,roadMerit,type Challenge,type Roster} from '../battle/combat'
import {formationRules} from '../battle/lessons'
import {roadLevel} from '../battle/road'
import {fx} from '../foley'
import {battleOverlay} from './battle'
import {frame,portrait,petal,roadCrop} from './road'

type Target={kind:'slot'|'hero',index:number,heroId:number,over:number}
type Point={x:number,y:number,id:number}
type Deployment={
 o:Challenge,r:Roster,team:number[],selected:number,filter:'all'|'front'|'back',
 allyPow:number,foePow:number,foe:string,buffOpen:boolean,levelLimit:number,
 tiers:{name:string,req:string,fx:string,on:boolean}[],
 project:(i:number,h:number)=>{left:number,top:number},
 highlight:(i:number)=>void,drop:(d:Target,remove:boolean)=>void
}
let current:Deployment|undefined
export function battleDeploy(m?:Deployment,act?:(k:string)=>void){
 current=m
 if(!battleOverlay(m?'road_deploy':'',act)){current=undefined;return false}
 return true
}

export function bindDeploy(ui:any,fire:(k:string)=>void){
 const key=(k:string)=>'road_deploy_'+k
 const node=(k:string)=>ui.node(key(k))
 const value=(k:string,value:number|string)=>node(k).set({vars:{value}})
 const bound=new Set<string>()
 let primed=false
 function prime(repaint:()=>void){
  if(primed||bound.size)return
  primed=true
  // pxui requests textures on first draw. Use the time spent reading the
  // enemy card to load the tray, HUD and ranged badges. Restore the live
  // surface and its hit list in the same task, before the browser paints.
  const screens=['road_deploy','road_action']
  // World tags have no anchors yet. Request their arrow via a visible
  // badge slot on this prepass, alongside the dynamic bow and hunter.
  const arrow=node('unit2_class'),bow=node('unit3_class'),hunter=node('unit3_image')
  arrow.src=node('tag0_arrow').src;bow.src='assets/hero-bow.webp';hunter.src=portrait(153)
  ui.show(...screens)
  try{ui.render()}finally{
   arrow.reset('src');bow.reset('src');hunter.reset('src')
   ui.hide(...screens)
   repaint()
  }
 }
 let drag:(Point&Target&{active:boolean})|undefined
 let hand=''
 function clear(){
  if(!drag)return
  drag=undefined
  current?.highlight(-1)
  node('ghost').visible=false
 }
 window.addEventListener('pointercancel',clear,true)
 window.addEventListener('blur',clear)
 function down(e:Point,act:string){
  if(!current||!act||current.buffOpen||ironPass(current.o)||formationRules(current.r,current.o,current.team).guided)return
  const [kind,arg]=act.split('-')
  if(kind!=='slot'&&kind!=='hero')return
  const slots=current.r.slots
  const index=kind==='slot'?+arg:slots.indexOf(+arg)
  const heroId=kind==='slot'?slots[index]:+arg
  if(heroId<0)return
  drag={kind,index,heroId,x:e.x,y:e.y,id:e.id,active:false,over:-1}
 }
 function move(e:Point){
  if(!drag||drag.id!==e.id||!current)return
  const d=drag
  if(!d.active){
   if(Math.hypot(e.x-d.x,e.y-d.y)<16)return
   d.active=true
   fx('cardLift')
   node('moving').src=portrait(d.heroId)
   node('ghost').set({frame:frame(d.heroId,current.o),visible:true})
  }
  d.x=e.x;d.y=e.y
  let over=-1,min=Infinity
  for(let i=0;i<5;i++){
   const r=node('slot'+i).rect()
   if(!r)continue
   const dist=Math.hypot(d.x-r.x-r.w/2,d.y-r.y-r.h/2)
   if(dist<min&&dist<r.w*.95){min=dist;over=i}
  }
  current.highlight(d.over=over)
 }
 function up(e:Point){
  if(!drag||drag.id!==e.id||!current)return
  move(e)
  const d=drag
  clear()
  if(d.active)current.drop(d,e.y>=node('tray').rect().y)
 }
 function tap(k:string,act=k,enabled=true){
  const h=node(k)
  h.set({act:enabled?act:''})
  if(bound.has(k))return
  bound.add(k)
  h.on('tap',()=>{if(h.ov.act)fire(h.ov.act)})
  if(k.startsWith('slot')||k.startsWith('unit')){
   h.on('down',(e:Point)=>down(e,h.ov.act))
   h.on('move',move)
   h.on('up',up)
  }
 }
 const anchor=(i:number,h:number)=>{
  if(!current)return
  const {left,top}=current.project(i,h)
  return {nx:left/50-1,ny:1-top/50}
 }
 let guideTarget=''
 function install(){
  for(let i=0;i<5;i++){
   ui.world(key('slot'+i)).follow(()=>anchor(i,0))
   ui.world(key('tag'+i)).follow(()=>anchor(i,2.14))
  }
  ui.world(key('guide')).follow(()=>{
   const b=guideTarget&&node(guideTarget).rect()
   return b&&{x:b.x+b.w/2,y:b.y+b.h/2}
  })
  ui.world(key('ghost')).follow(()=>drag)
 }
 function open(){
  clear()
  if(!bound.size)install()
  const {o,r,team,selected,filter,allyPow,foePow,foe,buffOpen,tiers,levelLimit}=current!
  const {guided,next,ready,missing,deployFirst,opening}=formationRules(r,o,team)
  const iron=ironPass(o)
  const buff=formationBuff(r.slots)
  const level=(id:number)=>roadLevel(r,id)
  const train=(id:number)=>!iron&&(id===next?.id||!guided&&level(id)<levelLimit&&r.experience>=cost(level(id)))
  function badge(k:string,id:number){
   const front=fighter(o,id).front
   node(k+'_class').set({src:front?'assets/hero-armor.webp':'assets/hero-bow.webp',fill:null})
  }
  value('title',o.title)
  value('stage',o.road?Math.max(1,o.stage-3):o.drill?'演':o.stage)
  value('blue',allyPow.toLocaleString('zh-CN'))
  value('red',foePow.toLocaleString('zh-CN'))
  node('foe').src=foe||'assets/siege.webp'
  // The player leads the expedition even when the first two units trade places.
  node('ally').src=portrait(0)
  node('exit').visible=!next
  tap('exit','exit',!next)
  tap('train','train',!guided&&!iron)
  node('train').visible=!guided&&!iron
  node('dot').visible=!guided&&team.some(train)
  tap('buff')
  tap('clear','buff',buffOpen)
  node('clear').visible=node('summary').visible=buffOpen
  value('heading','阵型羁绊　前 '+buff.frontRow+' · 后 '+buff.backRow)
  tiers.forEach((t,i)=>{
   value('kind'+i,t.name)
   value('req'+i,t.req)
   value('bonus'+i,(t.on?'已生效 ':'')+t.fx)
   node('bonus'+i).color=t.on?'#216044':'#574533'
  })
  tap('auto','auto',!next)
  tap('start','start',ready)
  node('auto').disabled=!!next
  node('start').disabled=!ready
  const filters=['all','front','back']
  filters.forEach((k,i)=>{
   node('filter'+i).set({fill:k===filter?'#a33420':'#35271e'})
   tap('filter'+i,'filter-'+k,!guided)
  })
  const members=team.filter(id=>filter==='all'||fighter(o,id).front===(filter==='front'))
  // Four expedition cards, five regular slots and up to six recruits at
  // the training ground. Scale the whole row so hit boxes follow the art.
  const width=Math.max(388,members.length*97-8)
  node('cards').set({x:206-width/2,w:width,scale:388/width})
  for(let i=0;i<6;i++){
   const k='unit'+i,id=members[i]
   node(k).visible=id!=null
   if(id==null)continue
   const deployed=r.slots.includes(id)
   const earned=o.road?Math.floor(roadMerit(r,id)/6):r.stars[id]??0
   const part=(r as Roster&{steps?:number[]}).steps?.[id]??0
   node(k).frame=frame(id,o)
   node(k+'_image').src=roadCrop(id)
   node(k+'_step').src=o.road?petal(earned>=5?6:roadMerit(r,id)%6):
    'assets/b-petal-5-'+(earned>=10?5:part)+(earned>=5?'-red':'')+'.webp'
   node(k+'_step').visible=!iron
   badge(k,id)
   value(k+'_level','Lv.'+level(id))
   node(k+'_shade').visible=node(k+'_check').visible=deployed
   node(k+'_rank').visible=!iron&&earned>0
   node(k+'_rank').set({vars:{count:earned}})
   tap(k,'hero-'+id,!iron&&(!guided||id===next?.id))
  }
  r.slots.forEach((id,i)=>{
   const k='tag'+i
   tap('slot'+i,'slot-'+i,!guided&&!iron)
   node(k).visible=id>=0
   if(id<0)return
   badge(k,id)
   value(k+'_level','Lv.'+level(id))
   node(k+'_up').visible=train(id)
   tap(k+'_up','train-'+id,train(id)&&(!guided||id===next?.id))
  })
  const slot=next?r.slots.indexOf(next.id):-1
  guideTarget=!next?'':slot>=0?'tag'+slot+'_up':'unit'+members.indexOf(next.id)
  node('hand').visible=node('guide').visible=!!next
  node('focus').visible=slot>=0
  node('dispatch_hand').visible=deployFirst
  hand=deployFirst?'dispatch_hand':next?'hand':''
  const tip=iron?(deployFirst?'点「一键上阵」，让关口绫入阵':'重信迎敌，景久和绫放箭'):
   deployFirst?'点「一键上阵」，前排迎敌，后排压阵':
   next?'点'+(slot>=0?'箭头':'家臣卡')+'，将'+fighter(o,next.id).name+'升到 '+next.level+' 级':
   selected>=0?(opening?'点另一阵位交换':'点另一阵位交换，点原位撤下'):
   missing?'拖拽或点击武将上阵，或一键布阵':opening?'拖拽或点选阵位换位':'拖拽或点选调换阵位，点原位撤下'
  value('tip',tip)
  return ['road_deploy']
 }
 function animate(){
  if(!hand)return
  const pulse=Math.cos(performance.now()*.009)
  node(hand).set({scale:.94+.06*pulse})
  node('glow').set({scale:1+.24*pulse,opacity:.84+.16*pulse})
 }
 return {open,animate,prime}
}
