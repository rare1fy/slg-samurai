// Proposal for pxui's merge tool. Art coordinates and mock values live here.
const ink='#352a22', paper='#faeed6', cream='#fff7e3', gold='#ffdc88', white='#ffffff'
const many=(n,f)=>Array.from({length:n},(_,i)=>f(i))
const group=(id,x,y,w,h,children=[],opts={})=>({id:'ledger_'+id,type:'group',x,y,w,h,children,...opts})
const block=(id,x,y,w,h,fill,opts={})=>group(id,x,y,w,h,[],{fill,...opts})
const img=(id,x,y,w,h,key,opts={})=>({...group(id,x,y,w,h),type:'image',src:'assets/'+key+'.webp',fit:'contain',...opts})
const txt=(id,x,y,w,h,text,color=ink,opts={})=>({...group(id,x,y,w,h),type:'text',text,color,fontSize:12,align:'center',valign:'center',...opts})
const val=(id,x,y,w,h,v,color=ink,opts={})=>txt(id,x,y,w,h,'{v}',color,{mock:{v},...opts})
const btn=(id,x,y,w,h,label,frame='button',opts={})=>({...group(id,x,y,w,h),type:'button',frame,label,fontSize:12,color:cream,outline:'#0d1d2e',...opts})
const badge=(id,x,y,visible=false)=>group(id,x,y,14,14,[],{frame:'badge',visible})
const bar=(id,x,y,w,h,value=0)=>({...group(id,x,y,w,h),type:'bar',value,max:100,showValue:false,bg:'#4d4034',fill:'#398169',fillLo:'#27604e',fillHi:'#54967c'})
const screen=(children)=>({visible:false,z:70,attach:'column',children})
const surface=(id,fill=paper)=>block(id+'_bg',0,0,'fill','fill',fill,{pe:true})
const big={fontSize:24,outline:'#0c1b30'}
const head=(id,title)=>group(id+'_head',0,0,412,46,[
  group(id+'_back',0,0,58,46,[img(id+'_arrow',14,6,36,34,'mono-back',{tint:cream})]),
  txt(id+'_title',66,0,280,46,title,cream,{...big,outline:''}),
  block(id+'_line',0,44,412,2,'#dba861'),
],{frame:'header'})
function prize(id,x,y,size,key,tone,n,opts={}){
 const bag=size>80
 return group(id,x,y,size,size,[
   img(id+'_art',3,3,size-6,size-6,key),
   ...(bag?[
    val(id+'_rank',5,3,35,16,opts.rank||'',gold,{outline:'#2b1709',align:'left'}),
    val(id+'_mark',4,size-21,36,18,opts.mark||'',white,{outline:'#101729',align:'left'}),
    badge(id+'_new',size-15,1,!!opts.fresh),
   ]:[]),
   val(id+'_qty',3,size-21,size-9,18,n,white,{outline:'#071425',align:'right'})
 ],{frame:'item_'+tone,visible:opts.visible!==false})
}
const viewport=(id,x,y,w,h,gap,children)=>group(id+'_view',x,y,w,h,[
 group(id+'_list',0,0,w,'hug',children,{layout:{dir:'column',gap}})
],{clip:true,pe:true})
const stops=many(5,i=>{
 return group('stop_'+i,76+i*69,83,54,67,[
  img('stop_'+i+'_chest',4,0,46,44,i===4?'ceremony-chest':'chest'),
  txt('stop_'+i+'_score',0,48,54,19,String((i+1)*20),cream,{outline:'#412619'}),
  badge('stop_'+i+'_dot',38,0),
  txt('stop_'+i+'_done',2,20,50,18,'已领取',cream,{fill:'#37271adf',visible:false})
 ])
})
const daily=screen([
 surface('daily'),head('daily','每日任务'),
 block('daily_strip',0,46,412,47,ink),
 btn('main',0,46,206,47,'主线','nav',{fontSize:24}),
 badge('main_dot',183,50),
 group('today',206,46,206,47,[
  block('today_line',0,45,206,2,gold),
  txt('today_title',0,0,206,47,'日常',cream,{fontSize:24}),
  val('today_count',171,-4,20,20,1,white,{frame:'badge',outline:'#632515'})
 ],{fill:'#a33321'}),
 group('daily_map',0,93,412,160,[
  img('daily_landscape',0,0,412,160,'b-harvest',{fit:'stretch'}),
  block('clock_bg',282,13,116,28,'#2f251c',{opacity:.9}),
  img('clock_icon',289,18,18,18,'clock'),
  val('clock',309,13,85,28,'07:49:09',white),
  block('track',32,100,350,12,'#372a20'),
  {...bar('score_bar',34,102,345,8),fill:'#d8a254',fillHi:'#ffce7e',fillLo:'#c88a36'},
  img('score_star',18,89,32,32,'star'),
  val('score',12,131,44,19,0,gold,{outline:'#382515'}),
  ...stops
 ],{fill:'#966338'}),
 viewport('daily',8,253,396,471,0,many(6,i=>{
  const k='duty_'+i
  const pay=[['star','herb','gem'],['star','wood','food'],['star','wood'],['star','food'],['star','coin','herb'],['star','food','iron']][i]
  const name=['每日登录','捐献同盟科技','收取制材所产出','收取稻田产出','举办丰收祭','完成士兵训练'][i]
  return group(k,0,0,396,91,[
   block(k+'_strip',5,90,386,1,'#d2bc98'),
   val(k+'_title',11,7,261,29,name,ink,
    {text:'{v}  [c=#854f17]({n}/{max})[/c]',mock:{v:name,n:i?0:1,max:i===1?3:1},align:'left'}),
   ...many(4,j=>prize(k+'_prize_'+j,11+j*47,39,40,pay[j]||'coin',j?(pay[j]==='gem'?'purple':'silver'):'blue',j?i?30:j===1?2:1:i?15:5,{visible:!!pay[j]})),
   btn(k+'_go',284,23,101,45,'{v}','b_pine',{mock:{v:i===2||i===3?'收取':'前往'},visible:i!==0,fontSize:24}),
   btn(k+'_take',284,23,101,45,'领取','b_red',{visible:i===0,fontSize:24}),
   txt(k+'_done',284,23,101,45,'已领取','#38604e',{visible:false})
  ])
 }))
])
const events=screen([
 surface('events'),head('events','每日必做'),
 img('events_harvest',0,46,412,115,'b-harvest',{fit:'stretch'}),
 ...many(6,i=>{
   const k='event_'+i
   return group(k,9,161+i*94,394,94,[
    block(k+'_rule',6,93,381,1,'#d4bc98'),
    img(k+'_icon',9,17,63,62,['quest','siege','lantern','horse','fan','hero'][i]),
    val(k+'_name',87,6,242,25,['日常任务','士兵训练','丰收祭','周边据点','奉行所巡查','分馆'][i],ink,{align:'left',fontSize:24}),
    val(k+'_status',87,31,247,18,['活跃度 0 / 100','可领取 0 / 4','消耗稻米 20','占领 0 / 4','本轮 0 / 7','分馆经营'][i],'#684a30',{align:'left'}),
    ...many(4,j=>prize(k+'_prize_'+j,87+j*43,51,35,['coin','food','wood','gem'][j],'silver',30,{visible:i===3||i===2&&j<2})),
    group(k+'_go',333,16,60,62,[img(k+'_arrow',25,22,18,18,'mono-forward',{tint:'#9f321e'})])
   ])
 })
])
const box=screen([
 surface('box'),head('box','活跃度宝箱'),
 img('box_scene',0,46,412,217,'cover-night',{fit:'stretch'}),
 img('box_treasure',116,69,180,172,'ceremony-chest'),
 val('box_target',26,289,360,35,'20 活跃度宝箱',ink,{fontSize:24}),
 val('box_state',26,331,360,25,'0 / 20','#83541c'),
 img('box_rule',85,370,242,45,'b-heading',{fit:'stretch'}),
 txt('box_reward',160,370,92,45,'奖励',ink),
 group('box_pay',16,435,380,83,many(4,i=>prize('box_prize_'+i,0,0,73,'coin','silver',100,{visible:!i})),{layout:{dir:'row',justify:'center',align:'center',gap:8}}),
 btn('box_return',96,57,220,54,'返回日常','b_red',{ay:'bottom',fontSize:24})
])
const queueContent=many(22,i=>{
 const k='q_'+i,icon=i<5?'sword':i<7?'research':i===9?'ronin':'hero',groupRow=[0,5,7].includes(i)
 return [
  group(k+'_heading',0,0,230,33,[
   img(k+'_symbol',10,7,19,19,'mono-'+icon,{tint:ink}),
   val(k+'_label',38,0,158,33,i===0?'士兵训练':i===5?'同盟科技':'酒屋招募',ink,{align:'left'}),
   val(k+'_chevron',196,0,29,33,'−','#a33321')
  ],{frame:'b_ivory',visible:groupRow}),
  group(k+'_link',0,0,230,33,[
   block(k+'_rule',13,32,205,1,'#52473c'),
   val(k+'_title',14,0,104,29,i<5?'训练场 '+i:i===6?'同盟科技':i===8?'家臣招募':'工匠招募',cream,{align:'left'}),
   bar(k+'_bar',14,27,199,3,i>7?100:0),
   val(k+'_state',119,0,85,29,i<5?'空闲':i===6?'可捐献 29/30':'免费招募','#ffe3ad',{align:'right'}),
   img(k+'_goto_art',211,9,12,12,'mono-forward',{tint:gold})
  ],{visible:!groupRow&&i<10})
 ]
}).flat()
const queues=screen([
 block('outside',0,0,'fill','fill','#000000',{opacity:.18,pe:true}),
 group('drawer',0,0,250,704,[
  viewport('queue',10,10,230,683,1,queueContent),
  group('shut',248,316,29,72,[txt('shut_dir',0,0,29,72,'‹',cream,{fontSize:24})],{frame:'b_seal'}),
 ],{ay:'center',frame:'b_ink',pe:true})
])

const stock=['food','wood','iron','coin','herb','gem']
const names=['稻米','木材','铁砂','铜钱','药草','勾玉']
const qty=['3,478','12,423','848','124K','24','32']
function slot(i){
 const hero=i<12?i-6:i-16===0?0:4
 const rank=i<6||i===15?'':i<12||i>15?['UR','SSR','SSR','SR','UR','SR'][hero]:['UR','SSR','SR'][i-12]
 const key=stock[i]||(i===15?'book':i<12||i>15?'hero-face-'+hero:'wild')
 const tone=({UR:'gold',SSR:'purple',SR:'blue'})[rank]||(i===5?'purple':i===2||i===15?'green':'silver')
 const cell=prize('item_'+i,1+96*(i%4),0,87,key,tone,qty[i]||10,{rank,mark:i<6||i>11&&i<16?'':i>=16?'觉醒':'专属',fresh:i===4||i===5})
 cell.w=80;cell.h=80
 Object.assign(cell.children.find(c=>c.id.endsWith('_art')),{x:5,y:5,w:70,h:70})
 Object.assign(cell.children.find(c=>c.id.endsWith('_qty')),{x:2,y:59,w:73,outline:'#352317'})
 Object.assign(cell.children.find(c=>c.id.endsWith('_new')),{x:69,y:-3})
 Object.assign(cell.children.find(c=>c.id.endsWith('_mark')),{y:57})
 cell.children.push(group('item_'+i+'_focus',-3,-3,86,86,[],{frame:'thin',visible:false}))
 return cell
}
function bagRow(r){
 const id='bag_info_'+r
 return [
  group('bag_line_'+r,0,0,378,85,many(Math.min(4,18-r*4),j=>slot(r*4+j))),
  group(id,0,0,378,82,[
   block(id+'_panel',0,1,378,76,'#372c23'),
   ...many(4,j=>txt(id+'_arrow_'+j,29+j*96,-12,27,16,'▲','#372c23',{visible:j===0})),
   val(id+'_name',11,6,221,22,'药草  × 24',gold,{align:'left'}),
   val(id+'_desc',11,28,215,44,'消耗 5 份药草，恢复最多 40 点体力。',cream,{align:'left',wrap:true}),
   btn(id+'_use',232,18,137,42,'{v}','gold',{mock:{v:'使用 · 5 份药草'}})
  ],{visible:false})
 ]
}
const bag=screen([
 surface('bag',paper),
 group('bag_top',0,0,412,61,[
   group('bag_back',0,0,52,60,[img('bag_arrow',15,17,24,25,'mono-back',{tint:cream})]),
   img('bag_flourish',135,5,142,48,'b-heading'),
   txt('bag_title',132,0,148,59,'背包',cream,{fontSize:24}),
   btn('total',333,6,73,46,'统计  ›','',{outline:''})
 ],{frame:'header'}),
 group('wallet',0,61,412,43,[
   ...many(3,i=>[
    img('wallet_icon_'+i,69+i*94,9,25,25,'b-icon-'+stock[i]),
    val('wallet_'+i,100+i*94,0,61,42,qty[i],ink,{align:'left'})
   ]).flat(),
 ]),
 block('bag_strip',0,104,412,43,'#6d5640'),
 ...['全部','资源','家臣','特殊'].map((label,i)=>group('tab_'+i,103*i,104,103,43,[
  btn('topic_'+i,0,0,102,43,label,'',{fill:'#372f28',fontSize:24,visible:!!i}),
  group('picked_'+i,0,0,103,43,[
   block('tab_light_'+i,0,41,103,2,gold),
   txt('caption_'+i,0,0,103,43,label,cream,{fontSize:24})
  ],{fill:'#a33321',visible:!i})
 ])),
 badge('special_dot',380,112,true),
 group('bag_rows',20,159,378,510,many(5,bagRow).flat(),{layout:{dir:'column'}}),
 group('bag_foot',0,0,412,61,[
  img('energy_art',16,15,28,31,'potion'),
  val('energy',51,0,151,61,120,white,{text:'体力    {v} / 120',align:'left',outline:ink}),
  btn('replenish',207,9,183,43,'以勾玉换取补给','b_pine')
 ],{ay:'bottom',frame:'header'})
])
const total=screen([
 surface('summary'),head('summary','资源总览'),
 ...stock.map((k,i)=>group('sum_'+i,18,67+i*82,376,76,[
  img('sum_icon_'+i,12,8,57,57,k),
  txt('sum_name_'+i,83,0,105,76,names[i],ink,{align:'left',fontSize:24}),
  val('sum_qty_'+i,188,0,165,76,qty[i],ink,{align:'right'})
 ],{frame:'row'})),
 val('summary_energy',22,570,368,33,120,ink,{text:'体力  {v} / 120    每三秒恢复一点'}),
 btn('summary_return',96,35,220,54,'返回背包','blue',{ay:'bottom',fontSize:24})
])
export const screens={ledger_queues:queues,ledger_daily:daily,ledger_events:events,ledger_box:box,ledger_bag:bag,ledger_total:total}


