import type {BuildingMenu} from '../building-menu.ts'
import type {View} from '../view.ts'
import {stage} from '../viewport.ts'
import {timerLabel} from '../scene-tags.ts'
import {buildings,districtCapacity,districtCost,guidedDistrictTime,production,warehouseProtection,warehouses} from '../campaign.ts'
import {keys,lots,type Lot} from '../design.ts'
import {normalBuildTime,buildTime,power,capacity,castlePrerequisites,free,maxLotLevel,names,price,rates,task,type Cost,type State} from '../game.ts'
import {gainRows} from '../upgrade.ts'
import {peace} from '../services.ts'
import {appointment,builder,millHand,riceHead,riceHand,worker,type Worker} from '../workers.ts'
import {shiftPost,shifts,workerPortrait,mineRate} from '../worker-shifts.ts'
import {attendants,wingIds,wingNames} from '../wings.ts'
import {current} from '../land.ts'
import {estatePortraitSrc} from './estate-portrait.ts'

const lotModel:Record<Lot,number>={castle:0,house:1,mill:2,farm:3,prison:4}
function panorama(art:string){
 const model=Number(art.replace('building-',''))
 const district=buildings[model-6]
 const use=district?.style
 if(model===lotModel.farm||use==='farm'||district?.name==='米仓')return 'view-farm'
 if(model===lotModel.mill||use==='lumber'||district?.name==='木仓')return 'view-mill'
 if(use==='iron'||district?.name==='铁仓')return 'view-mine'
 return 'view-town'
}
const format=(v:number)=>v.toLocaleString('zh-CN',{maximumFractionDigits:2})
type Site={lot?:Lot,index:number,level:number,name:string,model:number}
type Need={ok:boolean,icon:string,title:string,qty:string,link:string,caption:string}

function site(s:State,id:string):Site|undefined{
 if(id.startsWith('l-')){
  const lot=id.slice(2) as Lot
  if(!Object.prototype.hasOwnProperty.call(lots,lot))return
  const level=s.levels[lot]
  return {lot,index:-1,level,name:lots[lot].name,model:lot==='castle'&&level>=4?5:lotModel[lot]}
 }
 if(!/^b-\d+$/.test(id))return
 const index=Number(id.slice(2)),b=buildings[index]
 if(b&&s.campaign.cleared>=b.area&&free(s))return {index,level:s.campaign.levels[index]||0,name:b.name,model:6+index}
}

function requirements(s:State,{lot,index,level}:Site){
 const trial=index===0&&!level&&s.trial&&!s.trial.done
 const escort=index===24&&!level&&!!s.land?.active&&!s.land.done.includes(127)
 const capped=lot!=='castle'&&level>=s.levels.castle
 const prereqs=lot==='castle'?castlePrerequisites(s):[]
 const rows:Need[]=prereqs.map(({ok,icon,title,link})=>({ok,icon,title,link,caption:'前往',qty:''}))
 if(trial)rows.push({ok:false,icon:'sword',title:'铁山审案',qty:'',link:'审案',caption:'前往'})
 if(escort)rows.push({ok:false,icon:'wanted',title:'押送弥五郎',qty:'',link:'令',caption:'前往'})
 if(lot!=='castle')rows.push({ok:!capped,icon:'city',title:'天守阁 '+(level+1)+'级',qty:'',link:'l-castle',caption:'前往'})
 const cost:Cost=lot?price(s,lot):districtCost(level,index)
 let missing=''
 for(const key of keys(cost)){
  const need=cost[key]||0
  if(!need)continue
  const have=Math.floor(s.stock[key]),link=free(s)?'资材-'+key:''
  if(have<need&&!missing)missing=lot?'短缺-'+lot:link
  rows.push({ok:have>=need,icon:key,title:names[key],qty:format(have)+' / '+format(need),link,caption:'获取'})
 }
 if(!prereqs.length)rows.sort((a,b)=>Number(a.ok)-Number(b.ok))
 return {rows,missing,locked:!!trial||escort||capped||prereqs.some(row=>!row.ok)}
}

export function bindBuilding(ui:any,act:(id:string)=>void){
 const node=(id:string)=>ui.node('building_'+id)
 const show=(id:string,visible:boolean)=>node(id).set({visible})
 const picture=(id:string,key:string)=>node(id).set({src:'assets/'+key+'.webp'})
 const detailed=node('service').data.children.some((d:{id:string})=>d.id==='building_estate_flags')
 function value(id:string,v:string|number){
  const h=node(id)
  if(h.vars?.v!==v)h.set({vars:{v}})
 }
 const events=new Map<string,string|(()=>void)>()
 let dragTarget=''
 function tap(id:string,action:string|(()=>void),enabled=true){
  const h=node(id)
  if(!events.has(id))h.on('tap',()=>{
   if(dragTarget===id)return
   const target=events.get(id)
   if(typeof target==='function')target()
   else if(target)act(target)
  })
  events.set(id,action)
  h.disabled=!enabled
  h.set({act:typeof action==='string'?action:''})
 }
 tap('outside','关')
 tap('dimmer','关')
 tap('close','关')

 let menu:BuildingMenu,view:View
 const ndc=(x:number,y:number,hide=false)=>({nx:2*x/stage.w-1,ny:1-2*y/stage.h,hide})
 const nearby=ui.world('building_nearby')
 const arcs=Array.from({length:5},(_,i)=>ui.world('building_arc_'+(i+1)))
 function project(){
  if(!menu)return null
  const [x,y]=view.project(menu.at)
  const {lift}=arcs[menu.actions.length-1].data
  return ndc(x,y-Math.min(lift.limit,(menu.at===lots.castle.at?lift.castle:lift.other)/view.zoom))
 }
 for(const arc of arcs)arc.follow(project)
 function plate(i:number){
  const item=menu.nearby?.[i]
  if(!item)return ndc(0,0,true)
  const {lift,w,h}=nearby.data
  const [x,v]=view.project(item.at),y=v+Math.min(lift.limit,lift.normal/view.zoom)
  const frame=arcs[menu.actions.length-1].data
  const anchor=project()!
  const edge=frame.w,above=frame.h*frame.pivot[1]*2,below=frame.h*2-above
  const cx=Math.max(edge,Math.min(stage.w-edge,(anchor.nx+1)*stage.w/2))
  const cy=Math.max(stage.safeTop+above,Math.min(stage.h-stage.safeBottom-below,(1-anchor.ny)*stage.h/2))
  const covered=Math.abs(x-cx)<edge&&y>cy-above&&y<cy+below
  return ndc(x,y,covered||x<w||x>stage.w-w||y<h||y>stage.h-h)
 }
 const plates:any[]=[]
 function wheel(selected:BuildingMenu,camera:View,_s:State):string[]{
  menu=selected
  view=camera
  const n=menu.actions.length
  if(!n||n>arcs.length)return []
  const k='arc_'+n,hq=menu.at===lots.castle.at
  arcs.forEach((arc,i)=>arc.set({visible:i===n-1}))
  // Only the short castle menus use the closer row. Four and five
  // actions keep the full 26-degree arc, leaving room for the work clock.
  const compact=hq&&n<=3
  const upgrade=n===1&&menu.actions[0].order===2
  show('invitation_hand',n===1&&(menu.actions[0].icon==='ticket'||compact&&upgrade))
  show(k+'_plaque',hq)
  show(k+'_work',hq&&!!menu.timer)
  show(k+'_site',!hq)
  if(hq)value(k+'_caption',(menu.level?menu.level+'级  ':'')+menu.name)
  else{
   show(k+'_site_level',!!menu.level)
   value(k+'_site_level',menu.level)
   value(k+'_site_name',menu.name)
  }
  show(k+'_timer',!!menu.timer&&!hq)
  if(menu.timer){
   const {time,left}=menu.timer
   value(k+(hq?'_clock':'_time'),timerLabel(left,hq))
   node(k+(hq?'_meter':'_progress')).set({value:Math.round(100*(1-left/Math.max(time,.01)))})
  }
  menu.actions.forEach((a,i)=>{
   const id=k+'_item_'+i
   if(n<=3){
    const h=node(id),{x,y,h:height}=h.data
    h.set(compact?h.data.compact:{x,y,h:height})
   }
   const green=a.order===2||a.act==='prison'
   const orange=a.icon==='ronin'||a.icon==='speed'
   node(id+'_face').set({tint:green?'#368f79':orange?'#cd7138':'#496b8a'})
   picture(id+'_icon','mono-'+(a.order===2?'upgrade':a.icon))
   value(id+'_text',a.label)
   tap(id,a.act)
  })
  // Reuse world instances between selections. A slot without a building is
  // hidden by its projection callback and cannot intercept map input.
  menu.nearby?.forEach(({level},i)=>{
   const p=plates[i]??(plates[i]=nearby.spawn(i).follow(()=>plate(i)))
   const text=p.node('building_nearby_level')
   if(text.vars?.v!==level)text.set({vars:{v:level}})
  })
  return ['building_wheel']
 }

 function submit(action:string,caption:string,disabled=false,clock=''){
  const split=clock.length>6
  show('submit_title',split)
  show('submit_clock',split)
  show('submit_single',!split)
  value(split?'submit_title':'submit_single',clock&&!split?caption+' · '+clock:caption)
  if(split)value('submit_clock',clock)
  show('submit',!disabled)
  show('submit_locked',disabled)
  if(disabled)value('submit_reason',clock?caption+' · '+clock:caption)
  tap('submit',action,!disabled)
 }
 function needs(rows:Need[]){
  show('conditions',!!rows.length)
  for(let i=0;i<5;i++){
   const k='need_'+i,r=rows[i]
   show(k,!!r)
   if(!r)continue
   picture(k+'_icon',r.link==='b-6'?'building-12':r.icon)
   node(k+'_title').set({w:r.qty?90:215,color:!r.ok&&!r.qty?'#a62316':'#342820'})
   value(k+'_title',r.title)
   show(k+'_qty',r.ok)
   show(k+'_missing',!r.ok)
   value(k+(r.ok?'_qty':'_missing'),r.qty)
   show(k+'_check',r.ok)
   show(k+'_link',!r.ok&&!!r.link)
   if(!r.ok&&r.link){
    value(k+'_link',r.caption)
    tap(k+'_link',r.link)
   }
  }
 }
 function construction(s:State,id:string,b:Site){
  const {lot,index,level}=b,order=lot?s.order:null
  const active=order&&order.lot===lot?order:null
  const working=!!active&&active.left>0
  const pending=!!active||s.campaign.ready?.includes(index)
  const full=level>=maxLotLevel(lot??'castle')
  const state=working?'施工中':pending?'待确认':full?'已满级':level?level+'级':lot?'待建造':'待修复'
  value('status',state)
  value('effects_title',full?'建筑属性':level?'升级效果':lot?'建造效果':'修复效果')
  const rows=gainRows(s,id,level,!full)
  for(let i=0;i<4;i++){
   const k='gain_'+i,row=rows[i]
   show(k,!!row)
   if(!row)continue
   value(k+'_title',row.title)
   show(k+'_old',!full)
   show(k+'_arrow',!full)
   value(k+'_old',row.old)
   value(k+'_next',row.next)
  }
  show('actions',!full)
  show('active',working)
  show('submit_locked',false)
  show('submit',!working)
  const q=task(s)
  const offTask=!free(s)&&(q.where!==lot||!['build','upgrade'].includes(q.action))
  if(full||pending||offTask){
   needs([])
   if(full)return
   if(active&&working){
    node('progress').set({value:Math.round(100*(1-active.left/active.time))})
    value('remaining',timerLabel(active.left))
   }else if(pending)submit(id,'前往确认')
   else submit('令','查看当前任务')
   return
  }
  const cost=requirements(s,b)
  needs(cost.rows)
  if(order&&!cost.locked)return submit('建造队列',order.left?'查看建造队列':'请先确认完工')
  const action=lot?'建造-'+lot:'修建-'+index
  if(cost.missing&&!cost.locked){
   if(free(s))return submit(cost.missing,lot?'查看缺口':'获取材料')
   return submit(action,'材料不够',true)
  }
  let clock=''
  if(lot&&level){
   const actual=buildTime(s,lot),original=normalBuildTime(s,lot)
   clock=(actual<original?format(original)+' 秒 [i=assets/mono-forward.webp] ':'')+format(actual)+' 秒'
  }
  const gateTime=guidedDistrictTime(s,index)
  if(gateTime)clock=format(gateTime)+' 秒'
  submit(action,level?'升级':lot?'建造':'修复',cost.locked,clock)
 }
 for(const id of ['catalog_out','catalog_back','roster_out','roster_back','service_out','service_back'])tap(id,'关')
 // Keep the original viewport and card IDs. A spare row lets the content
 // follow the finger even when both ends of the visible rows are clipped.
 function scrollable(viewId:string,prefix:string,columns:number){
  const frame=node(viewId)
  let key='',offset=0,limit=0,first=-1
  let start=0,origin=0
  let paint=(_force:boolean)=>{}
  const drag=(id:string)=>{
   node(id).on('down',(ev:{y:number})=>{
    start=ev.y
    origin=offset
    dragTarget=''
   }).on('move',(ev:{y:number})=>{
    const dy=start-ev.y
    if(Math.abs(dy)>=6)dragTarget=id
    const {dpr,S}=ui.metrics
    const next=Math.max(0,Math.min(limit,Math.round(origin+dy*dpr/S)))
    if(next===offset)return
    offset=next
    paint(false)
   })
  }
  let slots=0
  drag(viewId)
  return function render<T>(tab:string,items:T[],bind:(id:string,item:T,index:number)=>void){
   const count=frame.data.children.length
   while(slots<count)drag(prefix+slots++)
   const top=node(prefix+0).data.y,step=node(prefix+columns).data.y-top
   limit=Math.max(0,Math.ceil(items.length/columns)*step+top-frame.data.h)
   offset=key===tab?Math.min(offset,limit):0
   key=tab
   paint=force=>{
    const row=Math.floor(offset/step)
    for(let i=0;i<count;i++){
     const id=prefix+i,h=node(id),index=row*columns+i
     h.set({y:h.data.y+row*step-offset,visible:index<items.length})
     if(index<items.length&&(force||first!==row))bind(id,items[index],index)
    }
    first=row
   }
   paint(true)
  }
 }
 const drawLots=scrollable('catalog_pages','lot_',3)
 const drawWorkers=scrollable('book_pages','worker_',1)
 const pages=new Map<string,number>()
 function paginate<T>(id:string,key:string,items:T[],size:number,refresh:()=>void){
  const total=Math.max(1,Math.ceil(items.length/size))
  const page=Math.min(pages.get(key)||0,total-1)
  const move=(n:number)=>{pages.set(key,n);refresh()}
  value(id+'_page',(page+1)+' / '+total)
  tap(id+'_prev',()=>move(page-1),page>0)
  tap(id+'_next',()=>move(page+1),page<total-1)
  return items.slice(page*size,page*size+size)
 }
 function catalog(s:State,id:string){
  const economic=id==='营造-生产'
  const cards:{id:string,b:Site,status:string,cost:Cost}[]=[]
  for(const lot of keys(lots)){
   if(lot==='prison'||economic!==(lot==='mill'||lot==='farm'))continue
   const action='l-'+lot,b=site(s,action)!
   const busy=s.order?.lot===lot,full=b.level>=maxLotLevel(lot)
   const status=busy?s.order?.left?'施工中':'待确认':full?'已满级':b.level?'升级':'建造'
   cards.push({id:action,b,status,cost:full||busy?{}:price(s,lot)})
  }
  buildings.forEach(({style},i)=>{
   if(economic!==['farm','lumber','warehouse','iron','merchant'].includes(style))return
   const action='b-'+i,b=site(s,action)
   if(!b)return
   const ready=s.campaign.ready?.includes(i),escort=!b.level&&i===24&&!!s.land?.active&&!s.land.done.includes(127)
   const locked=b.level>=s.levels.castle||escort
   const status=ready?'待确认':b.level>=maxLotLevel('castle')?'已满级':locked?(escort?'需先押送':'需升级天守阁'):b.level?'升级':'修复'
   cards.push({id:action,b,status,cost:ready||locked?{}:districtCost(b.level,i)})
  })
  drawLots(id,cards,(k,entry)=>{
   const {id:action,b,status,cost}=entry
   tap(k,action)
   picture(k+'_art','building-'+b.model)
   value(k+'_name',b.name)
   value(k+'_status',(b.level?(detailed?'Lv.'+b.level:b.level+'级')+'　':'')+status)
   if(detailed){
    const order=s.order?.lot===b.lot?s.order:undefined,locked=status==='需升级天守阁'||status==='需先押送'
    const ready=status==='待确认'
    node(k+'_status').set({color:locked?'#735438':ready?'#885016':'#a6321b'})
    node(k+'_progress').set({visible:!!order||ready,value:order?100*(1-order.left/Math.max(order.time,.01)):100})
    show(k+'_lock',locked)
   }
   const costs=keys(cost)
   for(let j=0;j<3;j++){
    const key=costs[j],amount=cost[key]||0,short=s.stock[key]<amount
    show(k+'_cost_'+j,!!key)
    show(k+'_low_'+j,!!key&&short)
    show(k+'_price_'+j,!!key&&!short)
    if(key){
     picture(k+'_cost_'+j,['food','wood','iron'].includes(key)?'b-icon-'+key:key)
     value(k+(short?'_low_':'_price_')+j,amount)
    }
   }
  })
  node('tab_0').set({frame:economic?'b_dark':'b_red'})
  node('tab_1').set({frame:economic?'b_red':'b_dark'})
  tap('tab_0','建造')
  tap('tab_1','营造-生产')
  tap('tab_2','职人名册')
 }

 let town=false
 function roster(s:State){
  const c=s.campaign
  const rows:{name:string,person:Worker,status:string,link:string}[]=[]
  const add=(name:string,person:Worker,status:string,link='')=>rows.push({name,person,status,link})
  if(town){
   buildings.forEach((b,i)=>{
    const open=b.area<=c.cleared
    const status=c.workers.includes(i)?'在岗':!open?'未收复':c.levels[i]?'待安排':'待修复'
    add(b.name,b.staff,status,open&&s.scene==='city'?'b-'+i:'')
   })
  }else{
   add('制材所',millHand,s.assigned.mill?'在岗':'待安排','l-mill')
   add('稻田',riceHead,'负责人','l-farm')
   add('稻田',riceHand,s.assigned.farm?'在岗':'待安排','l-farm')
   for(const post of shifts)if(s.land?.seconds.includes(post.key))add(post.name,post.second,'第二班')
   for(const id of s.land?.members||[])add('奉行所',worker(String(id) as Worker['role'],id===153?'猎户':id===142?'家臣':undefined),'战力 +8')
   if(!s.land)for(const k of wingIds)add(wingNames[k],attendants[k],['待聘','在岗','领班'][s.wings.rooms[k].staff])
  }
  value('book_town','街区　'+c.workers.length+' / '+buildings.length)
  node('book_local').set({frame:town?'b_dark':'b_red'})
  node('book_town').set({frame:town?'b_red':'b_dark'})
  tap('book_local',()=>{town=false;roster(s)})
  tap('book_town',()=>{town=true;roster(s)})
  drawWorkers(town?'town':'local',rows,(k,r,index)=>{
   node(k+'_back').set({fill:node('worker_'+(index%2)+'_back').data.fill})
   value(k+'_site',r.name)
   value(k+'_role',r.person.job)
   value(k+'_name',r.person.fullName)
   if(node(k).data.children.some((d:{id:string})=>d.id==='building_'+k+'_face')){
    node(k+'_face').set({src:estatePortraitSrc(r.person.role,town?'building-'+(index+6):'ronin')})
   }
   value(k+'_status',r.status)
   if(detailed)node(k+'_status').set({color:r.status==='未收复'?'#81674d':/^待/.test(r.status)?'#a6321b':'#226347'})
   show(k+'_arrow',!!r.link)
   tap(k,r.link)
  })
  const goHome=town&&s.scene!=='city'
  value('book_visit',goHome?'返回主城':s.land?'奉行所':'巡查分馆')
  tap('book_visit',goHome?'city':s.land?'prison':'wing')
  show('book_new',!!s.research?.levels[2007])
  tap('book_new','tech-info-2007')
 }

 let assignedAt = 0
 // This is a receipt animation, not a second award. Reopening a saved pair
 // should reveal both seats at once, without replaying the power increase.
 let pendingCamp:{state:State,rows:[string,string][],power:number}|undefined
 function service(s:State,id:string,opening=false){
  const rows:[string,string][]=[]
  let guideFarm=false,settled=false,heldStory=false
  let title='',art='',name='',note='',action='',caption='',blocked=false,occupied=false,dispatch=false
  let posts:Worker[]|undefined
  show('dispatch_gain',false)
  const queue=id==='建造队列',speed=id.startsWith('加速-'),dress=id==='装扮'
  const order=s.order
  const clock=(left:number)=>left>3599?timerLabel(left):'00:'+timerLabel(left)
  if(queue){
   title=id
   art='build'
   rows.push([builder.fullName,(order?1:0)+' / 1'])
   if(order){
    const level=s.levels[order.lot]
    name=lots[order.lot].name+'　'+level+'级 [i=assets/mono-forward.webp] '+(level+1)+'级'
    action='l-'+order.lot
    caption=order.left?'定位建筑':'前往确认'
    node('job_bar').set({value:Math.round(100*(1-order.left/order.time))})
    value('job_time',order.left?detailed?timerLabel(order.left):clock(order.left):'待确认')
   }else{
    name='建造队列空闲'
    caption='前往建造'
    action='建造'
   }
  }else if(id==='铁山派驻'){
   dispatch=guideFarm=true
   art='building-6';name=buildings[0].name+'　1级'
   if(opening)assignedAt=performance.now()
   blocked=s.trial?.phase==='collect'
   settled=blocked&&performance.now()-assignedAt>=950
   const speed=settled?mineRate(s):0,seconds=speed?Math.ceil(districtCapacity(1,0,s)/speed):0
   rows.push(['每小时产出','+'+format(speed*3600)],['产满用时',seconds?Math.floor(seconds/60)+' 分 '+seconds%60+' 秒':'—'])
   posts=blocked?[buildings[0].staff]:[]
   action='assign';caption=blocked?'已派遣':'派遣'
  }else if(id.startsWith('staff-')){
   const k=id.slice(6),q=task(s),shift=shiftPost(s,k)
   title='派工'
   if(shift){
    if(opening)assignedAt=performance.now()
    dispatch=guideFarm=true
    settled=shift.done&&performance.now()-assignedAt>=950
    art=k==='13'&&s.land?.seals.includes(2)?'rider-stable':'building-'+(k==='mill'||k==='farm'?lotModel[k]:6+Number(k))
    name=shift.name
    if(k==='13'&&!shift.done)pendingCamp={state:s,rows:shift.rows,power:power(s)}
    const pair=k==='13'&&shift.done
    const before=pair&&pendingCamp?.state===s?pendingCamp:undefined
    if(pair&&!before)settled=true
    rows.push(...(before&&!settled?before.rows:shift.rows))
    posts=before&&performance.now()-assignedAt<545?shift.people.slice(0,1):shift.people
    if(before&&settled){
     const total=power(s),change=total-before.power
     if(change>0&&performance.now()-assignedAt<3200){
      show('dispatch_gain',true)
      value('dispatch_gain_value','战力　'+format(total)+'　[i=assets/mono-upgrade.webp] '+format(change))
     }else pendingCamp=undefined
    }
    action=shift.action;caption=shift.done?'已派遣':'派遣';blocked=shift.done
   }else if(k==='mill'||k==='farm'){
    const person=k==='mill'?millHand:riceHand
    const assigned=s.assigned[k]
    art='building-'+lotModel[k]
    name=lots[k].name+'　'+s.levels[k]+'级'
    if(k==='farm'&&!free(s)&&(q.action==='assign'||assigned&&q.action==='collect')){
     // Show the seated worker immediately. Reveal the new rates once the placement has settled.
     dispatch=guideFarm=true
     if(opening)assignedAt=performance.now()
     settled=assigned&&performance.now()-assignedAt>=950
     const speed=settled?rates(s).farm:0,seconds=speed?Math.ceil(capacity(s,k)/speed):0
     rows.push(['每小时产出','+'+format(speed*3600)],['产满用时',seconds?Math.floor(seconds/60)+' 分 '+seconds%60+' 秒':'—'])
     posts=assigned?[person]:[]
     action='派遣-farm';caption=assigned?'已派遣':'派遣';blocked=assigned
    }else{
     if(k==='farm')rows.push([riceHead.job,riceHead.fullName])
     rows.push([assigned?'在岗':'候选',appointment(person)])
     if(s.land?.seconds.includes(k))rows.push(['第二班',k==='mill'?'桧山幸':'田畑春吉'])
     rows.push(['库存',Math.floor(s.stockpile[k])+' / '+capacity(s,k)],['每秒产出',format(rates(s)[k])])
     if(!free(s)&&!assigned&&q.where===k&&q.action==='assign'){
      action='派遣-'+k;caption='派遣'+appointment(person)
     }
    }
   }else{
    const i=Number(k),b=buildings[i],level=s.campaign.levels[i]
    if(!b||!level)return false
    const beat=current(s)
    occupied=s.campaign.workers.includes(i)
    name=b.name+'　'+level+'级'
    art='building-'+(6+i)
    if(b.style==='warehouse'&&beat&&beat.id>=53&&beat.id<=56){
     dispatch=guideFarm=true
     if(opening)assignedAt=performance.now()
     const seated=occupied&&performance.now()-assignedAt>=350
     settled=occupied&&performance.now()-assignedAt>=950
     const site=warehouses.find(w=>w.site===i)!
     rows.push([site.resource+'保护','+'+(seated?warehouseProtection(s,i):0)+'%'],['在岗库管',seated?'1 / 4':'0 / 4'])
     posts=seated?[b.staff]:[];action='入驻-'+i;caption=occupied?'已派遣':'派遣';blocked=occupied
    }else{
     heldStory=occupied&&s.land?.heldDispatch===i
     rows.push([occupied?'在岗':'候选',appointment(b.staff)])
     if(s.land?.seconds.includes(k))rows.push(['第二班',i===0?'岩井石松':'益田萩'])
     rows.push(['空闲工匠',s.artisans+' 人'],[names[production(i)]+'库存',Math.floor(s.campaign.stored[i]||0)+' / '+districtCapacity(level,i,s)])
     if(heldStory){
      settled=true;blocked=true;action='入驻-'+i;caption='已派遣'
     }else{
      action=(occupied?'召回-':'入驻-')+i;caption=occupied?'召回':'派工'
     }
    }
   }
  }else if(!free(s))return false
  else if(speed){
   title='建造加速'
   art='build'
   if(order&&order.lot===id.slice(3)&&order.left){
    name=lots[order.lot].name
    art='building-'+(order.lot==='castle'&&s.levels.castle>=4?5:lotModel[order.lot])
    rows.push(['剩余时间',clock(order.left)],['持有勾玉',String(s.stock.jade)])
    action='quick-'+order.lot+'-'+s.levels[order.lot]
    caption='1　立即完成'
    blocked=s.stock.jade<1
   }else{action='建造队列';caption='查看队列'}
  }else if(dress){
   title='天守阁装扮'
   name='旗帜与门柱'
   art='building-'+(s.levels.castle>=4?5:0)
  }else if(id==='防护罩'||id.startsWith('撤防-')){
   const left=peace(s),leaving=id.startsWith('撤防-')
   title=leaving?'解除防护':'防护罩';art='city';name=left?'守城中　'+clock(left):'天守阁'
   note=leaving?'出征会解除防护罩。确定继续？':'本地守城状态持续一小时。主动出征时需要先解除。'
   action=leaving?'confirm-'+id.slice(3):left?'peace-off':'peace-on'
   caption=leaving?'解除并出征':left?'解除防护':'开启防护'
   blocked=!left&&!!s.march
   if(blocked)note+='部队正在行军。'
  }else return false

  // Guided dispatch is dismissed explicitly. A second finger or a stray tap
  // on the dimmer must never start a first delivery.
  tap('service_out',guideFarm||heldStory?()=>{}:'关')
  const closeGuided=dispatch||heldStory
  show('service_head',!closeGuided)
  // Keep the close gesture fully visible above the summary illustration.
  node('dispatch_head').set({visible:closeGuided,z:1})
  show('dispatch_scene',dispatch)
  if(dispatch){
   picture('dispatch_icon',art)
   picture('dispatch_back',panorama(art))
   value('dispatch_name',name)
   value('dispatch_site',name.split('　')[0])
   value('dispatch_count',(posts?.length??0)+' / 4')
   tap('dispatch_close','关',id!=='staff-13'||!blocked||settled)
   name=''
  }else if(heldStory){
   value('dispatch_name',title)
   tap('dispatch_close','关',true)
  }
  show('dispatch_hand',guideFarm&&!blocked)
  show('dispatch_close_hand',guideFarm&&blocked&&settled||heldStory)
  value('service_heading',title)
  show('summary',!!name)
  if(name){
   picture('summary_pic',art)
   const tower=art==='building-5'||art==='building-0'
   const shield=detailed&&art==='city'
   picture('summary_back',shield?id.startsWith('撤防-')?'b-quest-battle':'cover-night':tower||queue?'cover-town':panorama(art))
   show('service_tone',tower||queue||shield)
   show('summary_name',name.length<=8)
   show('summary_detail',name.length>8)
   value(name.length<=8?'summary_name':'summary_detail',name)
  }
  for(let i=0;i<5;i++){
   const k='info_'+i,row=rows[i]
   show(k,!!row)
   if(row){
     value(k+'_key',row[0]);value(k+'_value',row[1])
     node(k+'_value').set({color:settled?'#245646':'#342820'})
    }
  }
  show('job',queue&&!!order)
  show('posts',!!posts)
  if(posts)for(let i=0;i<4;i++){
   const k='post_'+i,person=posts[i]
   show(k+'_plus',!person)
   if(detailed)show(k+'_vacant',!person)
   show(k+'_person',!!person)
   const keeper=person&&warehouses.find(w=>buildings[w.site].staff.role===person.role)
   const rider=id==='staff-13'&&person
   const trades=person&&['107','111','118'].includes(person.role)
   const rarity=rider?i===0:keeper?keeper.site===3:trades?person.role==='118':undefined
   if(person){
    node(k+'_wash').set({fill:rarity===undefined?'#ad825d':rarity?'#829374':'#8d867b'})
    value(k+'_name',person.fullName)
    picture(k+'_pic',workerPortrait(person))
   }
  }
  show('service_note',!!note)
  if(note)value('service_note',note)
  show('service_action',!!action)
  show('service_gem',action.startsWith('quick-'))
  const held=closeGuided&&blocked
  show('service_go',!held)
  show('assigned_strip',held)
  if(held)value('assigned_caption',caption)
  if(action){
   node('service_go').set({frame:blocked?'brush_pale':dispatch?'brush_pine':'brush_red'})
   value('service_go',caption);tap('service_go',action,!blocked)
  }
  if(detailed)show('estate_flags',dress)
  ;['绀青','朱赤','松绿'].forEach((color,i)=>{
   show('fabric_'+i,dress)
   if(dress){
    const selected=i===(s.civic?.banner||0)
    if(detailed){
     show('flag_'+i+'_selected',selected)
     node('flag_'+i+'_name').set({w:selected?48:104})
    }else value('cloth_'+i,color+(selected?'　已使用':''))
    tap('cloth_'+i,'cloth-'+i,!selected)
   }
  })
  const ready=queue?s.campaign.ready||[]:[]
  show('queue_pages',ready.length>5)
  const receipts=ready.length?paginate('queue','queue',ready,5,()=>service(s,id)):[]
  for(let i=0;i<5;i++){
   const k='receipt_'+i,index=receipts[i]
   show(k,index!==undefined)
   if(index!==undefined){
    if(detailed)value(k+'_site',buildings[index].name)
    else value(k+'_go',buildings[index].name+'　待确认　[i=assets/mono-forward.webp]')
    tap(k+'_go','b-'+index)
   }
  }
  return true
 }
 function panel(s:State,id:string,_demo:boolean,opening=false):string[]|undefined{
  if(id==='建造'||id==='营造-生产'){catalog(s,id);return ['building_catalog']}
  if(id==='职人名册'&&free(s)){roster(s);return ['building_roster']}
  if(service(s,id,opening))return ['building_service']
  const b=site(s,id)
  if(!b)return
  picture('model','building-'+b.model)
  const cover=!b.lot&&!b.level?'cover-night':b.lot==='castle'?'cover-town':panorama('building-'+b.model)
  picture('landscape',cover)
  show('cover_shade',cover.startsWith('cover-'))
  value('name',b.name)
  value('banner_name',b.name)
  construction(s,id,b)
  return ['building_upgrade']
 }
 return {wheel,panel}
}
