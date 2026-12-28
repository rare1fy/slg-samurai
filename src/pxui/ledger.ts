import {gradeTag} from './grade'
import {available,chestReady,chests,dayOf,donationCap,drills,duties,ledger,pending,score} from '../civic'
import {clock,collapsed,harvestRows} from '../daily-ui'
import {free,marches,visible,type Cost,type State,type Stock} from '../game'
import {lots,patrol,sites} from '../design'
import {production,buildings,districtCapacity} from '../campaign'
import {jobs,researchStatus} from '../research'
import {pubQueues} from '../retainer-pub'
import {canGive,canTrain} from '../services'
import {festivalPay} from '../quest-payout'
import {wingTask,wingNames} from '../wings'
import {directive} from '../quest-book'
import {growthItem,itemName,itemNumber,resources,stockItem,type Prize} from '../items'
import {heroes} from '../battle/combat'
import {readRetainers} from '../retainers'
import {rarity} from '../../art/edo-ui/runtime/progression.mjs'
import {stock,items} from '../../art/edo-ui/runtime/supplies'

const artKeys=new Set('food wood iron gem sword fan build gift lantern alliance mail bag quest hero world city'.split(' '))
const asset=(key:string)=>{
 const icon=key==='jade'?'gem':key
 return 'assets/'+(artKeys.has(icon)?'b-icon-':'')+icon+'.webp'
}
type QueueEntry={act:string,icon:string,title:string,status:string,progress?:number,folded?:boolean}
function queueRows(s:State,demo:boolean){
 const rows:QueueEntry[]=[]
 const line=(act:string,icon:string,title:string,status:string,progress?:number)=>({act,icon,title,status,progress})
 function group(key:string,title:string,icon:string,lines:QueueEntry[]){
  if(!lines.length)return
  const folded=!!collapsed.get(s)?.has(key)
  const heading={...line('daily-fold-'+key,icon,title,''),folded}
  rows.push(heading)
  if(!folded)rows.push(...lines)
 }
 if(canTrain(s))group('training','士兵训练','mono-sword',drills(s).map(q=>
  line('士兵训练','mono-sword','训练场 '+(q.index+1),q.ready?'可领取':q.time?clock(q.left):'空闲',q.time?1-q.left/q.time:0)))
 if(canGive(s))group('alliance','同盟科技','mono-research',[
  line('同盟科技','mono-research','同盟科技','可捐献 '+(donationCap-ledger(s).donations)+'/'+donationCap)])
 group('recruit','酒屋招募','mono-hero',pubQueues(demo).map(q=>
  line(q.act,q.act==='ret-pub-hero'?'mono-hero':'mono-ronin',q.label,q.ready?'免费招募':clock(q.left),1-q.left/q.total)))
 const order=s.order,c=s.campaign,study=jobs(s),labs=researchStatus(s).total
 const research=Array.from({length:Math.max(1,labs)},(_,i)=>{
  const job=study.find(j=>j.slot===i+1)
  return line('研究','mono-research',job?.name||'研究队列'+(labs>1?' '+(i+1):''),job?job.left?clock(job.left):'待领取':labs?'空闲':'未开放',job?1-job.left/job.time:undefined)
 })
 group('work','城内事务','mono-build',[
  line('建造队列','mono-build',order?lots[order.lot].name:'建造队列',order?order.left?clock(order.left):'待确认':c.ready?.length?c.ready.length+' 项待确认':'空闲',order?1-order.left/order.time:undefined),
  ...research,line('职人名册','mono-ronin','职人名册','空闲工匠 '+s.artisans+' 人')])
 const stores=harvestRows(s).map(({k,title,resource,amount,cap})=>line('l-'+k,resource,title,amount+' / '+cap,amount/Math.max(1,cap)))
 for(const i of c.workers){
  const count=Math.floor(c.stored[i]||0),max=districtCapacity(c.levels[i]||1,i,s)
  stores.push(line('b-'+i,production(i),buildings[i].name,count+' / '+max,count/max))
 }
 if(s.guards>=2)stores.push(line('轮值','coin','值班收入',clock(8-s.idle),s.idle/8))
 group('supply','领地产出','wood',stores)
 const army=marches(s).map(m=>line('编队','horse',sites[m.site].name,clock(m.left),1-m.left/m.time))
 group('army','军务','mono-sword',army.length?army:[line('编队','horse','出阵部队','待命')])
 return rows
}

function activities(s:State){
 const entry=(act:string,icon:string,name:string,status:string,pay?:Cost)=>({act,icon,name,status,pay})
 const list=[entry('任务簿-日常','quest','日常任务','活跃度 '+score(ledger(s))+' / 100'+(pending(s)?'　可领取 '+pending(s):''))]
 if(canTrain(s))list.push(entry('士兵训练','siege','士兵训练','可领取 '+drills(s).filter(q=>q.ready).length+' / 4'))
 if(visible(s).events)list.push(entry('祭典','lantern','丰收祭',s.festival?clock(s.festival):'消耗稻米 20',festivalPay))
 const count=Object.keys(sites).length
 if(s.owned.length<count)list.push(entry(s.march?'编队':'搜索','horse','周边据点',
  s.march?'行军至'+sites[s.march.site].name+'　'+clock(s.march.left):'占领 '+s.owned.length+'/'+count,{jade:10,coin:180,wood:30,food:40}))
 if(!s.land?.active)list.push(entry('prison','fan','奉行所巡查','本轮 '+s.duty+'/'+patrol.length,{jade:3}))
 const w=wingTask(s.wings)
 if(w&&!s.land)list.push(entry('wing','hero',wingNames[w.wing],w.title))
 return list
}

type BagEntry={key:string,item:Prize,icon:string,action:string,label:string,disabled?:boolean}
function inventory(s:State,tab:string,demo:boolean){
 const can=free(s),unit=(key:Stock)=>Math.floor(s.stock[key])
 const list:BagEntry[]=[]
 for(const k of stock){
  if(tab!=='全部'&&tab!==(stock.indexOf(k)<4?'资源':'特殊'))continue
  const source=can&&(k!=='iron'||s.scene==='city'&&s.campaign.cleared>=1)
  const e:BagEntry={key:k,item:stockItem(k,unit(k)),icon:k,action:source?items[k][1]:'任务簿',label:source?'前往'+items[k][0]:'查看任务'}
  if(can&&k==='herb'){
   e.disabled=s.energy>=120||unit(k)<5
   e.action='用药'
   e.label=s.energy>=120?'体力已满':unit(k)<5?'药草不足':'使用 · 5 份药草'
  }else if(can&&k==='jade'&&unit(k)>=3){
   e.action='兑换'
   e.label='以勾玉换取补给'
  }
  list.push(e)
 }
 if(tab!=='英雄'&&tab!=='全部')return list
 const roster=readRetainers(demo)
 if(!roster)return list
 const add=(key:string,item:Prize,icon:string,i:number,t:number)=>{
  if(tab==='英雄'||item.amount)list.push({key,item,icon,action:'培养-'+i+'-'+t,label:'使用'})
 }
 function fragment(id:number,awake=false){
  const icon='hero-face-'+id
  const item=growthItem({kind:awake?'awake':'piece',amount:awake?roster!.awakePieces[id]:roster!.pieces[id],quality:rarity[id]},
    {name:heroes[id].name,art:asset(icon)})
  add((awake?'a':'h')+id,item,icon,id,awake?3:1)
 }
 heroes.forEach((_,i)=>fragment(i))
 for(const q of ['UR','SSR','SR'])add(q,growthItem({kind:'wild',amount:roster.wild[q],quality:q}),'wild',rarity.indexOf(q),1)
 add('book',growthItem({kind:'books',amount:roster.books}),'book',0,2)
 heroes.forEach((_,i)=>{if(rarity[i]==='UR')fragment(i,true)})
 return list
}

type Touch={x:number,y:number}
export function bindLedger(ui:any,act:(id:string)=>void,preview:(item:Prize)=>void){
 const node=(id:string)=>ui.node('ledger_'+id)
 const show=(id:string,visible:boolean)=>node(id).set({visible})
 const value=(id:string,v:string|number)=>node(id).set({vars:{v}})
 const art=(id:string,key:string)=>node(id).set({src:asset(key)})
 const taps=new Map<string,()=>void>()
 let start:(Touch&{offset:number})|undefined
 let scroll:((pos:number)=>void)|undefined
 let drawer=false,current='',offset=0,dragged=false
 function drag(p:Touch){
  if(!start)return
  const dx=p.x-start.x,dy=p.y-start.y
  if(Math.hypot(dx,dy)>8)dragged=true
  if(dragged&&Math.abs(dy)>=Math.abs(dx))scroll?.(start.offset-dy)
 }
 // pxui retains the initial hit target until release, even over a sibling.
 function tap(id:string,action:string|(()=>void)){
  if(!taps.has(id))node(id)
   .on('down',(p:Touch)=>{start={x:p.x,y:p.y,offset};dragged=false})
   .on('move',drag)
   .on('up',(p:Touch)=>{
    if(!start)return
    const dx=p.x-start.x,dy=p.y-start.y
    drag(p)
    start=undefined
    if(drawer&&dx< -35&&-dx>Math.abs(dy))act('关')
   })
   .on('tap',()=>{if(!dragged)taps.get(id)?.()})
  taps.set(id,typeof action==='string'?()=>act(action):action)
  if(typeof action==='string')node(id).set({act:action})
 }
 for(const id of ['bag_back','daily_back','events_back','outside','shut'])tap(id,'关')
 for(const id of ['drawer','daily_view','queue_view'])tap(id,()=>{})
 for(const id of ['box_return','box_back'])tap(id,'任务簿-日常')
 tap('main','任务簿')
 tap('replenish','兑换')
 const tabs=['全部','资源','英雄','特殊']
 tabs.forEach((tab,i)=>{tap('topic_'+i,'囊-'+tab);tap('tab_'+i,'囊-'+tab)})
 function prize(id:string,item:Prize,icon:string){
  node(id).set({frame:'item_'+(item.tone||'blue')})
  art(id+'_art',icon)
  value(id+'_qty',item.amount?itemNumber(item.amount):'')
 }
 function rewards(id:string,reward:Prize[]){
  for(let i=0;i<4;i++){
   const key=id+'_prize_'+i,item=reward[i]
   show(key,!!item)
   if(!item)continue
   prize(key,item,item.stock||'star')
   tap(key,()=>preview(item))
  }
 }
 // Reuse only the visible rows and one partial row at either edge. Both the
 // scroll bounds and the flow gaps follow edits in the pxui layout.
 function scrollList(id:string,heights:number[],draw:(first:number)=>void){
  const list=node(id+'_list'),gap=list.data.layout.gap
  const limit=heights.reduce((sum,h)=>sum+h+gap,0)-gap-node(id+'_view').data.h
  let first=-1
  scroll=(pos:number)=>{
   offset=Math.max(0,Math.min(limit,Math.round(pos)))
   let skip=0,y=offset
   while(skip<heights.length&&y>=heights[skip]+gap)y-=heights[skip++]+gap
   list.set({y:list.data.y-y})
   if(first!==skip){first=skip;draw(skip)}
  }
  scroll(offset)
 }

 function queues(s:State,demo:boolean){
  const rows=queueRows(s,demo)
  const heights=rows.map(r=>node(r.folded===undefined?'q_0_link':'q_0_heading').data.h)
  scrollList('queue',heights,first=>{
   for(let i=0;i<22;i++){
    const row=rows[first+i],k='q_'+i,heading=row?.folded!==undefined
    show(k+'_heading',heading)
    show(k+'_link',!!row&&!heading)
    if(!row)continue
    if(heading){
     value(k+'_label',row.title)
     node(k+'_chevron').set({src:row.folded?'assets/mono-forward.webp':'assets/b-mine-arrow.webp',tint:row.folded?'#a33321':null})
     art(k+'_symbol',row.icon)
     tap(k+'_heading',row.act)
    }else{
     value(k+'_title',row.title)
     value(k+'_state',row.status)
     node(k+'_state').set({color:/可领取|待领取|免费|可捐献|待确认/.test(row.status)?'#a2d6ae':'#ffe3ad'})
     show(k+'_bar',row.progress!==undefined)
     if(row.progress!==undefined)node(k+'_bar').set({value:Math.round(row.progress*100)})
     tap(k+'_link',row.act)
    }
   }
  })
 }
 function daily(s:State){
  const l=ledger(s),now=Date.now(),total=score(l),remaining=pending(s)
  value('clock',clock(((dayOf(now)+1)*86400000-now)/1000))
  value('score',total)
  value('today_count',remaining)
  show('today_count',remaining>0)
  show('main_dot',!!directive(s).claim)
  node('score_bar').set({value:total})
  chests.forEach((_,i)=>{
   const id='stop_'+i,n=i+1,done=l.boxes.includes(n),ready=chestReady(l,n)
   show(id+'_done',done)
   show(id+'_dot',ready)
   tap(id,'daily-'+(ready?'take':'box')+'-'+l.day+'-'+n)
  })
  const farms=harvestRows(s)
  const rows=duties.filter(d=>!(d.id==='patrol'&&s.land?.active)&&!(d.id==='festival'&&!visible(s).events)).map(d=>{
   const done=l.claimed.includes(d.id),ready=available(l,d),collect=farms.some(row=>row.k===d.id&&row.ready)
   return {d,done,ready,collect,order:done?2:ready?0:1}
  }).sort((a,b)=>a.order-b.order)
  scrollList('daily',rows.map(()=>node('duty_0').data.h),first=>{
   for(let i=0;i<6;i++){
    const id='duty_'+i,row=rows[first+i]
    show(id,!!row)
    if(!row)continue
    const {d,done,ready,collect}=row
    node(id+'_title').set({vars:{v:d.label,n:l.counts[d.id]||0,max:d.need}})
    rewards(id,[{name:'活跃度',amount:d.points,art:asset('star'),owned:total,tone:'blue',description:'领取日常任务奖励可积累活跃度，解锁上方的宝箱。'},...resources(d.pay)])
    show(id+'_take',ready)
    show(id+'_go',!done&&!ready)
    show(id+'_done',done)
    value(id+'_go',collect?'收取':'前往')
    node(id+'_go').set({frame:collect?'b_gold':'b_pine',color:collect?'#542816':'#fff7e3'})
    tap(id+'_take','daily-take-'+l.day+'-'+d.id)
    tap(id+'_go',collect?'collect-'+d.id:d.go)
   }
  })
 }
 function events(s:State){
  const list=activities(s)
  for(let i=0;i<6;i++){
    const id='event_'+i,e=list[i]
    show(id,!!e)
    if(!e)continue
    art(id+'_icon',e.icon)
    value(id+'_name',e.name)
    value(id+'_status',e.status)
    rewards(id,resources(e.pay||{}))
    tap(id+'_go',e.act)
  }
 }
 function bag(s:State,tab:string,focus:string,demo:boolean){
  const list=inventory(s,tab,demo),fresh=s.civic?.unseen||[]
  const selected=list.findIndex(e=>e.key===focus)
  tabs.forEach((t,i)=>{
   show('picked_'+i,t===tab)
   show('topic_'+i,t!==tab)
  })
  stock.slice(0,3).forEach((k,i)=>value('wallet_'+i,itemNumber(Math.floor(s.stock[k]))))
  value('energy',Math.floor(s.energy))
  show('special_dot',fresh.length>0)
  show('replenish',free(s)&&focus!=='jade')
  node('replenish').disabled=Math.floor(s.stock.jade)<3
  tap('total','总览-'+tab)
  for(let i=0;i<18;i++){
   const id='item_'+i,e=list[i]
   show(id,!!e)
   if(!e)continue
   prize(id,e.item,e.icon)
   node(id+'_rank').set(gradeTag(e.item.rank))
   value(id+'_mark',e.item.mark||'')
   show(id+'_new',fresh.includes(e.key))
   show(id+'_focus',i===selected)
   tap(id,'囊-'+tab+(i===selected?'':'-'+e.key))
  }
  for(let r=0;r<5;r++){
   const id='bag_info_'+r,opened=Math.floor(selected/4)===r
   show('bag_line_'+r,r*4<list.length)
   show(id,opened)
   if(!opened)continue
   const entry=list[selected]
   for(let j=0;j<4;j++)show(id+'_arrow_'+j,j===selected%4)
   value(id+'_name',itemName(entry.item)+'  × '+(entry.item.amount||0).toLocaleString('zh-CN'))
   value(id+'_desc',entry.item.description||'')
   value(id+'_use',entry.label)
   node(id+'_use').disabled=!!entry.disabled
   tap(id+'_use',entry.action)
  }
 }
 return (s:State,id:string,demo:boolean):string[]|undefined=>{
  if(current!==id){current=id;offset=0;scroll=undefined}
  drawer=id==='队列抽屉'
  if(id==='背包'||id.startsWith('囊-')){
   const [,tab='全部',focus='']=id.split('-')
   bag(s,tab,focus,demo)
   return ['ledger_bag']
  }
  if(id.startsWith('总览-')){
   const back='囊-'+id.split('-')[1]
   stock.forEach((key,i)=>value('sum_qty_'+i,Math.floor(s.stock[key]).toLocaleString('zh-CN')))
   value('summary_energy',Math.floor(s.energy))
   tap('summary_back',back)
   tap('summary_return',back)
   return ['ledger_total']
  }
  if(!free(s))return
  if(drawer){
   queues(s,demo)
   return ['ledger_queues']
  }
  if(id==='每日必做'){
   events(s)
   return ['ledger_events']
  }
  if(id==='任务簿-日常'&&s.bridgeEntry!=='progress'){
   daily(s)
   return ['ledger_daily']
  }
  if(id.startsWith('daily-box-')){
   const n=Number(id.split('-')[3]),l=ledger(s)
   if(!chests[n-1])return
   value('box_target',n*20+' 活跃度宝箱')
   const progress=Math.min(1,score(l)/(n*20))
   node('box_progress').set({visible:progress>0,w:Math.round(288*progress)})
   value('box_state',l.boxes.includes(n)?'已领取':score(l)+' / '+n*20)
   rewards('box',resources(chests[n-1]))
   return ['ledger_box']
  }
 }
}

