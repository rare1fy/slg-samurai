import {directive,questChapters,type Directive} from '../quest-book.ts'
import {free,names,task,type Cost,type State} from '../game.ts'
import {posts,type Post} from '../design.ts'
import {current,mainQuestCount,type Beat} from '../land.ts'
import {pending} from '../civic.ts'
import {points} from '../campaign.ts'
import {materials} from '../deposit.ts'
import {timedNotice,wantedClock} from '../field-status.ts'
import {bountyPay} from '../quest-payout.ts'
import {resources,type Prize} from '../items.ts'

const chapters=questChapters()
const numerals=['一','二','三','四','五','六','七','八','九','十','十一','十二','十三','十四','十五','十六','十七','十八','十九','二十','二十一','二十二','二十三']
const number=(n:number)=>String(n).padStart(2,'0')
const asset=(key:string)=>'assets/'+(key==='jade'?'gem':key)+'.webp'
type QuestRow={index?:number,title:string,hint:string,pay?:Cost,live:boolean}
type Touch={x:number,y:number}
const outlaws=[
 {actor:166,place:'烽火楼',area:2,target:'2-5'},
 {actor:126,place:'河畔工地',area:4,target:'4-3'},
 {actor:156,place:'银川总坛',area:11,target:'11-4'},
 {actor:172,place:'山砦火场',area:2,target:'2-4'},
 {actor:174,place:'刀锻冶坊',area:3,target:'3-3'},
 {actor:176,place:'西门夜袭',area:1,target:''}
]

export function bindQuest(ui:any,act:(id:string)=>void,previewPrize:(item:Prize)=>void){
 const node=(id:string)=>ui.node('quest_'+id)
 const show=(id:string,visible:boolean)=>node(id).set({visible})
 const value=(id:string,v:string|number)=>node(id).set({vars:{v}})
 const picture=(id:string,key:string)=>node(id).set({src:asset(key)})
 const tap=(id:string,action:string)=>{
  node(id).set({act:action}).off('tap').on('tap',()=>act(action))
 }
 for(const id of ['book_back','order_close','wanted_back'])tap(id,'关')
 tap('daily','任务簿-日常')
 tap('main','任务簿')
 tap('directory','任务簿-目录')
 tap('back_current','任务簿')
 tap('order_book','任务簿')
 tap('post_close','关')
 tap('post_out','关')
 tap('post_guide','令')
 tap('merit_collect','嘉奖-收')
 tap('merit_use','嘉奖-用')

 // The action, the item previews and the empty part of each row all start
 // the same touch scroll. The renderer clips both glyphs and hit rectangles.
 let offset=0,key='',list='',limit=0,pressed:{y:number,offset:number}|undefined
 function scroll(y:number){
  offset=Math.max(0,Math.min(limit,Math.round(y)))
  node(list).set({y:node(list).data.y-offset})
 }
 function draggable(h:any,action?:string|(()=>void)){
  h.off('down').off('move').off('up').off('tap')
  h.on('down',(p:Touch)=>{pressed={y:p.y,offset}})
   .on('move',(p:Touch)=>{if(pressed)scroll(pressed.offset+pressed.y-p.y)})
   .on('up',()=>{pressed=undefined})
  if(typeof action==='string')h.set({act:action}).on('tap',()=>act(action))
  else if(action)h.on('tap',action)
 }
 draggable(node('rows_view'))
 draggable(node('chapters_view'))

 // A list render rebuilds the whole pxui tree. Reuse the live row handles
 // while a countdown or the amount still owed is the only change.
 function rows<T>(id:string,items:T[],bind:(r:T,h:any,i:number)=>void){
  const list=ui.list('quest_'+id)
  if(list.length!==items.length)list.render(items,bind)
  else items.forEach((item,i)=>bind(item,list.item(i),i))
 }
 function position(id:string,selected:string,total:number,before:number){
  list=id
  const sa=ui.platform.safeArea()
  const available=ui.metrics.H-(sa?.top||0)-(sa?.bottom||0)
  const viewport=available-['book_head','tabs','cover','meta','navigation'].reduce((n,k)=>n+(node(k).visible?node(k).data.h:0),0)
  limit=Math.max(0,total-viewport)
  if(key!==selected)offset=before-viewport/5
  key=selected
  scroll(offset)
 }
 function bindLive(h:any,d:Directive,s:State){
  const child=(k:string)=>h.node('quest_'+k)
  const go=child('go'),claim=!!d.claim
  go.set({vars:{v:claim?'领取':d.action},frame:claim||s.bridgeEntry==='progress'?'b_pine':'b_red'})
  draggable(go,d.claim||'令')
  child('detail').set({vars:{v:d.detail}})
  if(d.route){
   const {names,at}=d.route
   const v=names.map((name,i)=>(i<at?'✓ ':i===at?'◆ ':'')+name).join(' › ')
   child('route').set({vars:{v}})
  }
  if(d.cost){
   const stock=materials(d.cost)
   for(let i=0;i<4;i++){
    const k='cost_'+i,m=stock[i]
    child(k).set({visible:!!m})
    if(!m)continue
    const left=Math.max(0,d.cost[m]!-(d.paid?s.deposit.paid[m]:0))
    const short=left>s.stock[m],v=names[m]+' '+(left||'✓')
    child(k+'_icon').set({src:asset(m)})
    child(k+'_amount').set({visible:!short,vars:{v}})
    child(k+'_short').set({visible:short,vars:{v}})
   }
  }
 }
 function bindRow(s:State,d:Directive,r:QuestRow,h:any){
  const child=(k:string)=>h.node('quest_'+k)
  const {index,live}=r,finished=index!==undefined&&index<s.step
  const title=r.title+(live&&d.progress&&!d.reward?'　'+d.progress:'')
  child('number').set({visible:index!==undefined,color:live?'#a33720':'#795a3d',vars:{v:index===undefined?'':number(index+1)}})
  child('event').set({visible:index===undefined,src:asset(d.reward?'gift':'quest')})
  child('name').set({visible:!live,vars:{v:title}})
  child('active_name').set({visible:live,vars:{v:title}})
  child('hint').set({vars:{v:r.hint}})
  child('locked').set({visible:!live&&!finished})
  child('finished').set({visible:finished,vars:{v:r.pay?'已到账':'完成'}})
  const prizes=r.pay?resources(r.pay):[]
  for(let i=0;i<6;i++){
   const id='pay_'+i,prize=prizes[i],tile=child(id)
   tile.set({visible:!!prize})
   if(!prize)continue
   child(id+'_icon').set({src:asset(prize.stock!)})
   child(id+'_amount').set({vars:{v:prize.amount}})
   draggable(tile,()=>previewPrize(prize))
  }
  for(const k of ['row_live','row_seal','go','detail'])child(k).set({visible:live})
  child('route').set({visible:live&&!!d.route})
  child('bill').set({visible:live&&!!d.cost})
  if(live)bindLive(h,d,s)
 }
 function book(s:State,id:string,demo:boolean){
  if(!ui.isShown('quest_book'))key=''
  const d=directive(s),guiding=s.bridgeEntry==='progress',directory=id==='任务簿-目录'&&!guiding
  const currentIndex=chapters.findIndex(ch=>s.step<ch.end)
  const here=currentIndex<0?chapters.length-1:currentIndex
  const pick=id==='任务簿'||guiding?here:Number(id.slice(4))
  const page=Number.isInteger(pick)&&chapters[pick]?pick:here
  const chapter=chapters[page],active=page===here
  const total=chapter.items.length,done=Math.max(0,Math.min(total,s.step-chapter.start))
  const ready=pending(s)
  show('tabs',free(s)&&!guiding)
  show('main_msg',!!d.claim)
  show('daily_msg',ready>0)
  value('daily_msg',ready)
  show('cover',!directory)
  show('meta',!guiding)
  show('directory',!directory)
  show('contents',directory)
  node('overall').set({x:directory?149:18,align:directory?'right':'left',color:directory?'#a33720':'#795a3d'})
  value('overall',(directory?'完成 ':demo?'演示存档　':'主线进度　')+s.step+' / '+mainQuestCount)
  show('navigation',!guiding)
  for(const k of ['home','prev','next','rows_view'])show(k,!directory)
  show('chapters_view',directory)
  show('back_current',directory)
  if(directory){
   rows('chapters',chapters,(entry,h,i)=>{
    const size=entry.end-entry.start,n=Math.max(0,Math.min(size,s.step-entry.start)),live=i===currentIndex
    h.node('quest_entry_live').set({visible:live})
    h.node('quest_entry_bar').set({visible:live})
    h.node('quest_entry_actor').set({src:asset('b-quest-portrait-'+entry.actor)})
    const muted=live?'#edc581':'#795a3d'
    h.node('quest_entry_no').set({color:muted,vars:{v:number(i+1)}})
    h.node('quest_entry_name').set({color:live?'#fff2d6':'#31251c',vars:{v:entry.name}})
    h.node('quest_entry_progress').set({color:muted,vars:{v:n===size?'已完成':live?'当前 · '+n+'/'+size:size+' 项'}})
    draggable(h,'任务簿-'+i)
   })
   const height=node('chapters').data.template.h
   position('chapters',id,chapters.length*height,Math.max(0,currentIndex)*height)
   return
  }
  picture('actor','agent-'+chapter.actor)
  value('chapter','第'+numerals[page]+'章')
  value('chapter_name',chapter.name)
  value('tally',total===done?'本章完成':'本章进度')
  value('tally_value',done+' / '+total)
  node('track').set({value:done,max:total})
  tap('prev','任务簿-'+(page-1))
  tap('next','任务簿-'+(page+1))
  node('prev').disabled=page===0
  node('next').disabled=page===chapters.length-1
  tap('home',active?'任务簿-目录':'任务簿')
  value('home',active?'章节一览':'回到当前')

  const extra=demo||s.scene==='wing'||currentIndex<0||current(s)?.id===0
  const live=(index?:number,pay?:Cost):QuestRow=>({index,pay:d.reward?bountyPay:pay,title:d.title,hint:d.hint,live:true})
  const items=chapter.items.map((item,i)=>{
   const index=chapter.start+i
   return index===s.step&&!extra?live(index,item.pay):{index,title:item.title,hint:item.location,pay:item.pay,live:false}
  })
  if(active&&extra)items.splice(currentIndex<0?0:done,0,live())
  rows('rows',items,(r,h)=>bindRow(s,d,r,h))
  const heights=node('rows').data.template.children
  const height=(id:string)=>heights.find((n:{id:string})=>n.id==='quest_'+id).h
  const liveIndex=items.findIndex(row=>row.live)
  const extraHeight=liveIndex<0?0:height('detail')+(d.route?height('route'):0)+(d.cost?height('bill'):0)
  position('rows',id+'-'+s.step,items.length*height('row_main')+extraHeight,Math.max(0,liveIndex)*height('row_main'))
 }

 function order(s:State,b:Beat){
  const urgent=b.title==='奉行所急报',l=s.land!
  const icon=b.actor===144?'lantern':b.kind==='flag'?'city':b.kind==='explore'?'mono-search':urgent?'sword':'quest'
  picture('order_icon',icon)
  picture('order_bg',urgent?'b-quest-battle':'cover-town')
  show('order_icon',!urgent)
  show('order_close_back',!urgent)
  value('order_title',(urgent?'急报传令·':'')+b.title)
  show('order_close',!urgent)
  show('order_urgent',urgent)
  picture('order_actor','agent-'+(b.actor||132))
  value('order_detail',b.detail)
  const result=b.title==='重燃烽火'?(l.branch==='confess'?'口供核对完毕 · 铜钱 +300':'找到藏起来的铁砂 · 铁砂 +100'):''
  const summary=b.kind==='second'||b.kind==='camp'?'空闲人手　'+s.artisans+' 人':
   b.id===64||b.id===108?'收押凭证　'+l.credentials+' / 1':!b.id&&b.actor===170?'增建拨款　铜钱 +850 · 木材 +180':result
  show('order_result',!!summary)
  value('order_result',summary)
  value('order_accept',b.action||(urgent?'火速驰援':'接受任务'))
  tap('order_accept','办妥-'+l.cursor)
 }
 function wanted(s:State,b?:Beat){
  let caught=0
  outlaws.forEach(({actor,area,target,place},i)=>{
   const k='wanted_'+i,index=points.findIndex(p=>p.label===target)
   const captured=actor===176?!!s.land?.done.includes(64):index>=0&&s.campaign.won.includes(index)||!!s.land?.prisoners.includes(actor)
   const claim=b?.kind==='reward'&&b.index===area
   const active=b?.kind==='bounty'&&b.index===area||!captured&&s.campaign.opened>=area
   if(captured)caught++
   show(k+'_stamp',captured)
   value(k+'_stamp',actor===176?'击溃':'伏法')
   value(k+'_place','盘踞：'+place)
   value(k+'_status',claim?'待领赏 · 勾玉 +'+bountyPay.jade:captured?actor===176?'已逐出赤松':'已伏法 ✓':active?'追缉中':'迷雾未散')
   node(k+'_status').set({color:captured&&!claim?'#23604a':active||claim?'#a33720':'#795a3d'})
   node(k+'_art').set({opacity:captured?.65:1})
  })
  value('warrant','幕府甲级通缉榜（刀疤佐助：'+(s.trial?.done?'已收押':'待审')+'）')
  value('caught','已伏法 '+caught+' / 6')
  value('reward_count',caught+' / 6')
  node('wanted_track').set({value:caught,max:6})
  value('notice',b?.detail||'')
  show('notice',!!b?.detail)
  // Keep both footer actions clear of the cards on short devices and in timed mode.
  const safe=ui.platform.safeArea(),top=b?.detail?139:111
  const space=ui.metrics.H-(safe?.top||0)-(safe?.bottom||0)-top-74
  node('wanted_wall').set({scale:Math.min(1,space/521),y:Math.round((top-74)/2)})
  const tip=caught>=6?'六恶尽数伏法，赤松与银川彻底太平！':caught>=3?'幕府悬赏连破大案，全城百姓都在看着奉行所！':'先擒下「黑狼」「蛮牛」「水獭」等赤鬼众恶首，彻底收复城外故土！'
  value('tip','大场源藏：「'+tip+'」')
  node('wanted_book').set({label:b?'任务目录':'前往当前追捕'})
  tap('wanted_book',b?'任务簿':'令')
  value('wanted_action',b?b.action||(b.kind==='reward'?'盖印领赏':'接下悬赏'):'领地功绩')
  tap('wanted_action',b?'办妥-'+s.land!.cursor:'评星')
 }
 return (s:State,id:string,demo:boolean):string[]|undefined=>{
  if(id.startsWith('p-')){
   const k=id.slice(2) as Post
   if(!Object.prototype.hasOwnProperty.call(posts,k))return
   const q=task(s)
   value('post_name',posts[k].name)
   value('post_target',q.title)
   value('post_detail',q.detail)
   return ['quest_post']
  }
  if(id==='嘉奖令-领'||id==='嘉奖令-用'){
   const use=id==='嘉奖令-用',kind=use?s.land?.commendationUse:s.land?.commendationClaim
   if(!kind)return
   value('deed',kind==='heir'?'平定赤鬼众':'擒获黑狼')
   value('merit_use',kind==='heir'?'疗伤所':'武道训练场')
   show('merit_use',use)
   show('merit_collect',!use)
   return ['quest_merit']
  }
  if(id==='任务簿-日常'&&free(s)&&s.bridgeEntry!=='progress')return
  if(id==='任务簿'||id.startsWith('任务簿-')){
   book(s,id,demo)
   return ['quest_book']
  }
  const b=current(s)
  if(id==='悬赏'||id==='通缉榜'||id==='奉行令'&&(b?.kind==='bounty'||b?.kind==='reward')){
   const timed=id==='通缉榜'&&timedNotice(s)==='pursuit'
   show('deadline',timed)
   node('wanted_title').set({x:timed?52:50,w:timed?240:312})
   for(const i of [0,1])show('wanted_finial'+i,!timed)
   if(timed)value('deadline',wantedClock(s))
   wanted(s,b?.kind==='bounty'||b?.kind==='reward'?b:undefined)
   return ['quest_wanted']
  }
  if(id==='奉行令'&&b&&s.land&&b.kind!=='summon'){
   order(s,b)
   return ['quest_order']
  }
 }
}
