import {
 read,due,time,radar,market,targets,siteIcons,isSite,chests,accessible,price,cargo,travel,stockLimit,
 nextOrder,squad,name,occupied,scoutTime,fieldCost
} from '../field-actions.ts'
import {free,tactics,marches,squadForce,availableSquad,forces,type State,type Cost} from '../game.ts'
import {sites,lots,type Site} from '../design.ts'
import {points,zones,isChestOpen,buildings,nextPoint} from '../campaign.ts'
import {current} from '../land.ts'
import {shiftPay} from '../quest-payout.ts'
import {itemNumber,resources,stockItem,type Prize} from '../items.ts'

const artKeys:Record<string,string>={jade:'b-icon-gem',wood:'b-icon-wood',food:'b-icon-food',iron:'b-icon-iron',city:'study-4',alliance:'b-icon-alliance'}
const asset=(key:string)=>'assets/'+(artKeys[key]??key)+'.webp'

export function bindField(ui:any,act:(id:string)=>void,previewPrize:(p:Prize)=>void){
 const node=(id:string)=>ui.node('field_'+id)
 const show=(id:string,visible:boolean)=>node(id).set({visible})
 const value=(id:string,v:string|number)=>node(id).set({vars:{v}})
 const art=(id:string,key:string)=>node(id).set({src:asset(key)})
 const events=new Map<string,()=>void>()
 let page=0,last=''
 function tap(id:string,action:string|(()=>void),active=true){
  if(!events.has(id))node(id).on('tap',()=>events.get(id)?.())
  if(typeof action==='string')node(id).set({act:'field-'+action})
  events.set(id,typeof action==='string'?()=>act('field-'+action):action)
  node(id).disabled=!active
 }
 function action(id:string,route:string,label:string,enabled=true){
  value(id,label)
  tap(id,route,enabled)
 }
 function badge(id:string,n:number){
  show(id,n>0)
  value(id,n)
 }
 function goods(id:string,cost:Cost,names=false){
  const items=cost.jade===0?[stockItem('jade',0)]:resources(cost)
  items.forEach((p,i)=>{
   const key=id+'_'+i
   art(key+'_icon',p.stock!)
   value(key+'_amount',(names?p.name+' ':'')+itemNumber(p.amount!))
   tap(key,()=>previewPrize(p))
  })
 }
 function meter(id:string,s:State,q:{start:number,end:number}){
  node(id).set({value:Math.round((s.clock-q.start)*100/(q.end-q.start))})
 }
 function paginate<T>(id:string,list:T[],limit:number,fill:(i:number,entry:T)=>void){
  const count=Math.ceil(list.length/limit)
  function draw(delta:number){
   page=Math.max(0,Math.min(count-1,page+delta))
   show(id+'_pager',count>1)
   value(id+'_page',(page+1)+' / '+count)
   node(id+'_prev').disabled=page<=0
   node(id+'_next').disabled=page+1>=count
   for(let i=0;i<limit;i++){
    const idx=i+limit*page
    show(id==='history'?'record_'+i:'treasure_row_'+i,idx<list.length)
    if(idx<list.length)fill(i,list[idx])
   }
  }
  tap(id+'_prev',()=>draw(-1))
  tap(id+'_next',()=>draw(1))
  draw(0)
 }
 for(const id of ['trade','history','secret','treasure','brief','radar','locked']){
  tap(id+'_back',id==='brief'?'secret':'close')
  if(id==='trade'||id==='history'){
   tap(id+'_tab_0','trade')
   tap(id+'_tab_1','history')
  }else tap(id+'_bag','bag')
  if(id==='secret'||id==='treasure'){
   tap(id+'_tab_0','secret')
   tap(id+'_tab_1','treasure')
  }
 }
 tap('history_go','trade')
 tap('pin_home','tower')
 tap('archive','archive')
 tap('treasures','treasure')
 tap('radar_go','search')
 function trade(s:State,quote:number,history:boolean){
  const f=read(s),cart=f.cart,ready=!!cart&&due(s,cart)
  const route=lots.castle.name+' [i=assets/mono-forward.webp] '+market.name
  if(history){
   badge('history_count_0',+ready)
   show('history_empty',!f.receipts.length)
   paginate('history',f.receipts,5,(i,r)=>{
    const id='record_'+i
    value(id+'_name','第 '+r.id+' 车　'+route)
    value(id+'_cost',r.units*price)
    goods(id+'_cargo',cargo(r.units),true)
   })
   return ['field_history']
  }
  const max=stockLimit(s),units=cart?.units??Math.max(1,Math.min(max,quote))
  const order=cart?.id??nextOrder(f)
  badge('trade_count_0',+ready)
  value('journey_name',route)
  if(cart)meter('cart_bar',s,cart)
  else node('cart_bar').set({value:0})
  value('cart_state',cart?ready?'货物已送达':time(cart.end-s.clock):'往返 '+time(travel))
  value('manifest',order)
  value('units',units)
  for(const k of ['minus','plus'])show(k,!cart)
  tap('minus','quote-'+(units-1),units>1)
  tap('plus','quote-'+(units+1),units<max)
  value('purchase',cart?'已付':'发车支付')
  goods('wallet_item',{jade:Math.floor(s.stock.jade)},true)
  goods('jade',{jade:units*price},true)
  goods('cargo',cargo(units),true)
  if(cart)action('trade_go','receive-'+order,ready?'签收货物':'运送中',ready)
  else if(units>max)action('trade_go','bag','勾玉不足 · 查看背包')
  else action('trade_go','send-'+units+'-'+order,'确认发车')
  return ['field_trade']
 }

 function secret(s:State,treasure:boolean){
  const id=treasure?'treasure':'secret',f=read(s)
  const ready=f.orders.filter(t=>due(s,t)).length
  const complete=treasure?chests.filter(i=>s.campaign.won.includes(i)).length:f.reports.length
  const total=treasure?chests.length:targets.length
  badge(id+'_count_0',ready)
  badge(id+'_count_1',chests.filter(i=>accessible(s,i)).length)
  value(id+'_progress',complete+' / '+total)
  node(id+'_bar').set({value:complete,max:total})
  if(treasure){
   const known=chests.filter(i=>points[i].area<=s.campaign.opened)
   if(s.campaign.opened<zones.length)known.push(-1)
   paginate(id,known,4,(i,index)=>{
    const k='treasure_row_'+i,p=points[index],won=!!p&&s.campaign.won.includes(index)
    const canGo=!!p&&accessible(s,index),guide=s.scene==='city'
    value(k+'_title',zones[p?p.area-1:s.campaign.opened].name)
    value(k+'_state',p?'街区秘藏':'尚未探索')
    show(k+'_pay',!!p)
    if(p)goods(k+'_pay',{jade:25,coin:250})
    show(k+'_done',won)
    value(k+'_done','已取')
    show(k+'_open',!won)
    node(k+'_open').set({frame:canGo?'b_gold':'b_pine',color:canGo?'#37291f':'#fff1d4'})
    if(canGo)action(k+'_open','point-'+index,'前往')
    else if(!guide)action(k+'_open','home','返回主城')
    else action(k+'_open','guide',p&&isChestOpen(s.campaign,index)?'查看进度':'查看任务')
   })
   return ['field_treasure']
  }
  targets.forEach((key,i)=>{
   const k='secret_row_'+i,q=f.orders.find(t=>t.site===key),report=f.reports.find(t=>t.site===key)
   const returned=!!q&&due(s,q),p=sites[key]
   value(k+'_title',p.name)
   value(k+'_state',report?name(report.actor)+' · '+(s.owned.includes(key)?'已占领':'守军 '+p.guard)
    :q?name(q.actor)+(returned?' · 已返回':'　'+time(q.end-s.clock)):'Lv.'+p.level+'    '+time(scoutTime(s,key)))
   show(k+'_pay',!report)
   if(!report)goods(k+'_pay',shiftPay)
   show(k+'_done',!!report)
   show(k+'_open',!report)
   node(k+'_open').set({frame:returned?'b_gold':'b_pine',color:returned?'#37291f':'#fff1d4'})
   action(k+'_open',(returned?'report-':'brief-')+key,returned?'领取':q?'查看':'派遣')
  })
  show('secret_go',ready>1)
  action('secret_go','report-all','全部领取 · '+ready)
  return ['field_secret']
 }

 function briefing(s:State,key:Site,selected:number){
  const f=read(s),q=f.orders.find(t=>t.site===key),staff=squad(s)
  const actor=q?.actor??staff.find(a=>a.id===selected&&!occupied(s,a.id))?.id??staff.find(a=>!occupied(s,a.id))?.id
  const cost=fieldCost(s),p=sites[key],shown=staff.filter(a=>!q||a.id===actor)
  value('brief_title','侦察'+p.name+' · Lv.'+p.level)
  art('brief_medal_art',siteIcons[key])
  show('brief_bar',!!q)
  if(q)meter('brief_bar',s,q)
  value('brief_summary',q?'[c=#ffffff]'+time(q.end-s.clock)+'[/c]':tactics[s.formation]+'　往返 '+time(scoutTime(s,key))+'　体力 −'+cost)
  value('brief_staff',q?'执行人':'选择执行人')
  goods('brief_pay',shiftPay)
  for(let i=0;i<5;i++){
   const k='agent_'+i,a=shown[i]
   show(k,!!a)
   if(!a)continue
   const busy=occupied(s,a.id)
   art(k+'_face','agent-'+a.id)
   value(k+'_name',name(a.id))
   show(k+'_busy',busy&&!q)
   show(k+'_mark',actor===a.id)
   tap(k,'brief-'+key+'-'+a.id,!busy&&!q)
  }
  if(q)action('brief_go','report-'+key,due(s,q)?'领取报酬':'侦察中',due(s,q))
  else if(s.energy<cost)action('brief_go','bag','体力不足 · 查看背包')
  else action('brief_go','dispatch-'+key+'-'+(actor??0),actor?'派出'+name(actor):'无人空闲',!!actor)
  return ['field_brief']
 }

 function watch(s:State,focus?:Site){
  const rank=s.campaign.levels[radar]||0,area=buildings[radar].area
  if(!rank){
   const built=s.campaign.ready?.includes(radar),canBuild=s.campaign.cleared>=area
   const go=canBuild&&(!s.land?.active||current(s)?.index===radar||built)
   value('locked_hint',built?'已完工，点建筑上方的锤子':canBuild?'建成烽火楼后开放':'收复'+zones[area-1].name+'，建造烽火楼')
   if(go)action('locked_go','tower','前往烽火楼')
   else if(s.scene==='city')action('locked_go','guide','查看当前任务')
   else action('locked_go','home','返回主城')
   return ['field_locked']
  }
  const key=focus??s.march?.site??targets.find(k=>!s.owned.includes(k))??targets[0]
  const p=sites[key],won=s.owned.includes(key),active=marches(s),m=active.find(a=>a.site===key),q=availableSquad(s)
  value('radar_level',rank)
  value('radar_held',s.owned.length+' / '+targets.length)
  value('pin_home_label','烽火楼 Lv.'+rank)
  for(const k of targets){
   const id='pin_'+k,outbound=active.some(a=>a.site===k),taken=s.owned.includes(k)
   art(id+'_pic',outbound?'horse':taken?'alliance':siteIcons[k])
   node(id+'_medal').set({frame:key===k?'item_gold':taken?'item_green':'b_row'})
   tap(id,'radar-'+k)
  }
  value('target_name',p.name+' · Lv.'+p.level)
  art('target_art',siteIcons[key])
  value('target_status',m?(m.load?'采集中　':'行军中　')+time(m.left):won?'已占领':'守军 '+p.guard+'　我军 '+(q?squadForce(s,q):forces(s)))
  action('target_action','site-'+key,m?'查看行军':won?'查看':'查看目标')
  const next=nextPoint(s.campaign),canMarch=accessible(s,next)
  show('battle',canMarch)
  if(canMarch)action('battle','point-'+next,'战场 '+points[next].label)
  badge('radar_count',chests.filter(i=>accessible(s,i)).length)
  return ['field_radar']
 }
 return (s:State,id:string,_demo:boolean):string[]|undefined=>{
  if(!free(s))return
  if(last!==id){last=id;page=0}
  if(id==='马车贸易'||id==='field-trade'||id==='field-history')return trade(s,1,id==='field-history')
  const [,action,key,param]=id.split('-')
  if(id.startsWith('field-quote-')&&Number.isSafeInteger(+key))return trade(s,+key,false)
  if(id!=='秘密行动'&&id!=='瞭望'&&!id.startsWith('field-'))return
  for(const k of ['secret','treasure','brief','radar','locked'])value(k+'_energy',Math.floor(s.energy))
  if(id==='秘密行动'||id==='field-secret'||id==='field-treasure')return secret(s,id==='field-treasure')
  if(id==='瞭望'||id==='field-radar')return watch(s)
  if(!id.startsWith('field-')||!isSite(key))return
  if(action==='radar')return watch(s,key)
  if(action==='brief')return read(s).reports.some(o=>o.site===key)?secret(s,false):briefing(s,key,+param)
 }
}

