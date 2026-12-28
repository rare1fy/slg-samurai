import {bill,free,type State} from '../game'
import {type Prize,resources,stockItem,itemNumber} from '../items'
import {doseLimit} from '../stock-use'
import {wingIds,wingNames,wingPower,tours} from '../wings'
import {hasIncome,starReady,income,duration} from '../indoor-rewards'
import type {Touch,TextEntry} from './browser'

type Action=string|(()=>void)
const plain=(s:string)=>s.replace(/\[/g,'［')
export function bindMisc(ui:any,act:(id:string)=>void,preview:(p:Prize)=>void,input:TextEntry,send:(s:string)=>void){
 const node=(id:string)=>ui.node('misc_'+id)
 const text=(id:string,v:string|number)=>node(id).set({vars:{v}})
 const map=new Map<string,Action>()
 const tap=(key:string,a:Action,enabled=true)=>{
  if(!map.has(key))node(key).on('tap',()=>{
   const action=map.get(key)
   if(typeof action==='string')act(action)
   else action?.()
  })
  node(key).disabled=!enabled
  node(key).set({act:typeof a==='string'?a:''})
  map.set(key,a)
 }
 function prize(key:string,p?:Prize){
  node(key).visible=!!p
  if(!p)return
  node(key+'_art').set({src:'assets/'+(p.stock==='jade'?'gem':p.stock)+'.webp'})
  node(key+'_edge').set({frame:'item_'+(p.tone||'silver')})
  text(key+'_qty',itemNumber(p.amount||0))
  tap(key,()=>preview(p))
 }
 let count=1,limit=1,back='背包'
 function adjust(q:number){
  count=Math.min(limit,Math.max(1,Math.floor(q)||1))
  const progress=(count-1)/Math.max(limit-1,1)
  node('dose_bar').set({value:100*progress})
  const grip=node('dose_knob')
  grip.set({x:Math.round(grip.data.x+progress*node('dose_bar').data.w)})
  node('dose_less').disabled=count<=1
  node('dose_more').disabled=count>=limit
  text('dose_input_label',count)
  text('dose_submit_label','使用 '+5*count+' 株')
 }
 tap('dose_less',()=>adjust(count-1))
 tap('dose_more',()=>adjust(count+1))
 tap('dose_input',()=>input.edit(String(count),true,v=>adjust(+v),()=>input.close()))
 tap('dose_submit',()=>act('dose-confirm'))
 const slide=(e:Touch)=>{
  const r=ui.rect('misc_dose_bar')
  adjust(1+Math.round((e.x-r.x)*(limit-1)/r.w))
 }
 node('dose_slide').on('down',slide).on('move',slide)
 function medicine(s:State,from:string,opening:boolean){
  if(opening){back=from||'背包';count=1}
  limit=doseLimit(s)
  tap('dose_back',back);tap('dose_shade',back)
  prize('dose_item',stockItem('herb',Math.floor(s.stock.herb)))
  text('dose_energy','体力   '+Math.floor(s.energy)+' / 120')
  node('dose_submit').disabled=!limit
  adjust(count)
  return ['ledger_bag','misc_dose']
 }
 let draft='',pos=0,prior='',base=0,prev=0
 function update(v:string){
  draft=v
  text('chat_text',(v.length>19?'…':'')+plain(v.slice(-19))||'仅同一浏览器的游戏窗口可见')
  node('send').disabled=!v.trim()
 }
 function submit(){
  if(!draft.trim())return
  send(draft)
  input.close();update('')
 }
 tap('send',submit);tap('chat_back','关')
 tap('chat_input',()=>input.edit(draft,false,update,submit))
 function scroll(v:number){
  const view=ui.rect('misc_chat_clip')
  const height=view?.h||ui.platform.canvasSize().h-node('chat_clip').data.y-node('chat_clip').data.b
  pos=Math.max(0,Math.min(v,prev*node('msg_1').data.y-height))
  node('chat_log').set({y:-Math.round(pos)})
 }
 node('chat_clip').on('down',(p:Touch)=>{input.close();base=p.y+pos}).on('move',(p:Touch)=>scroll(base-p.y))
 function chat(s:State,opening:boolean){
  const rows=s.log.slice(0,5).reverse().map(t=>['城报',t])
  for(const m of s.civic?.messages||[])rows.push([(m.own?'我':'领地')+'　'+new Date(m.time).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'}),m.text])
  const last=JSON.stringify(rows[rows.length-1])
  for(let i=0;i<55;i++){
   const r=rows[i]
   node('msg_'+i).visible=!!r
   if(!r)continue
   const own=r[0].startsWith('我　'),msg=plain(r[1])
   const width=Math.min(362,Math.max(88,Array.from(msg).length*15+27)),x=own?384-width:7
   node('chat_card_'+i).set({x,w:width,frame:own?'b_pine':'b_row'})
   node('body_'+i).set({x:x+12,w:width-24,color:own?'#fff8e9':'#382a1c'})
   node('sender_'+i).set({align:own?'right':'left'})
   text('sender_'+i,r[0]);text('body_'+i,r[0]==='城报'?msg.replace(/\u2713$/,'[i=assets/b-gear-check.webp]'):msg)
  }
  if(opening)update('')
  prev=rows.length
  scroll(opening||last!==prior?Infinity:pos)
  prior=last
  return ['misc_chat']
 }
 tap('afk_back','关');tap('rank_back','关');tap('afk_see','wing')
 function away(s:State){
  const t=s.civic?.away?.seconds||0
  text('afk_duration',duration(t))
  node('afk_meter').set({value:Math.min(100,t/72)})
  const rows=wingIds.filter(k=>s.wings.rooms[k].auto).map(k=>[wingNames[k],bill(Object.fromEntries(Object.entries(tours[k].income).filter(([,v])=>v>0)))+' / '+tours[k].cycle+' 秒'])
  if(s.guards>=2)rows.unshift(['奉行所',bill({coin:10*s.levels.prison,herb:s.owned.includes('port')?3:1})+' / 8 秒'])
  for(let i=0;i<5;i++){
   node('afk_line_'+i).visible=!!rows[i]
   if(rows[i]){text('afk_room_'+i,rows[i][0]);text('afk_bill_'+i,rows[i][1])}
  }
  const items=resources(income(s))
  for(let i=0;i<4;i++)prize('afk_item_'+i,items[i])
  const ready=hasIncome(s)
  node('afk_see').visible=!s.land
  node('afk_claim').set({x:s.land?116:218})
  tap('afk_claim','indoor-claim',ready)
  text('afk_claim_label',ready?'领取':'暂无收益')
  return ['misc_afk']
 }
 function rating(s:State){
  const power=wingPower(s.wings),total=power/10
  text('rank_level','星级   '+total+' / 4')
  text('rank_buff','四馆总增益　战力 +'+power)
  node('rank_meter').set({value:total*25})
  wingIds.forEach((k,i)=>{
   const done=s.wings.rooms[k].auto,claimed=s.civic?.stars?.includes(k)
   text('rank_name_'+i,(i+1)+' 星 · '+wingNames[k])
   text('rank_stat_'+i,done?'自动轮值　战力 +10':'完成分馆轮值安排')
   text('rank_taken_'+i,claimed?'已领取':done?'可领取':'未开放')
   node('rank_icon_'+i).disabled=!done
   const items=resources(tours[k].income)
   for(let j=0;j<3;j++)prize('rank_item_'+i+'_'+j,items[j])
  })
  tap('rank_go',starReady(s)?'indoor-stars':!s.land&&total<4?'wing':'关')
  text('rank_go_label',starReady(s)?'领取奖励':!s.land&&total<4?'前往分馆':'返回')
  return ['misc_rating']
 }
 function panel(s:State,id:string,model:string,opening:boolean){
  if(id==='记录')return chat(s,opening)
  if(!free(s))return
  if(id==='批量用药')return medicine(s,model,opening)
  if(id==='挂机收益')return away(s)
  if(id==='评星')return rating(s)
 }
 return {panel,get dose(){return {count,back}}}
}
