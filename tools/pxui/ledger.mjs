// Proposal for pxui's merge tool. Art coordinates and mock values live here.
const ink='#192f4a', paper='#f5e6c6', cream='#fff7e3', gold='#ffdc88', white='#ffffff'
const many=(n,f)=>Array.from({length:n},(_,i)=>f(i))
const group=(id,x,y,w,h,children=[],opts={})=>({id:'ledger_'+id,type:'group',x,y,w,h,children,...opts})
const block=(id,x,y,w,h,fill,opts={})=>group(id,x,y,w,h,[],{fill,...opts})
const img=(id,x,y,w,h,key,opts={})=>({...group(id,x,y,w,h),type:'image',src:'assets/'+key+'.webp',fit:'contain',...opts})
const txt=(id,x,y,w,h,text,color=ink,opts={})=>({...group(id,x,y,w,h),type:'text',text,color,fontSize:12,align:'center',valign:'center',...opts})
const val=(id,x,y,w,h,v,color=ink,opts={})=>txt(id,x,y,w,h,'{v}',color,{mock:{v},...opts})
const btn=(id,x,y,w,h,label,frame='button',opts={})=>({...group(id,x,y,w,h),type:'button',frame,label,fontSize:12,color:cream,outline:'#0d1d2e',...opts})
const badge=(id,x,y,visible=false)=>group(id,x,y,14,14,[],{frame:'badge',visible})
const bar=(id,x,y,w,h,value=0)=>({...group(id,x,y,w,h),type:'bar',value,max:100,showValue:false,bg:'#10263d',fill:'#69c642',fillLo:'#3c8531',fillHi:'#a7eb72'})
const screen=(children)=>({visible:false,z:70,attach:'column',children})
const surface=(id,fill=paper)=>block(id+'_bg',0,0,'fill','fill',fill,{pe:true})
const big={fontSize:24,outline:'#0c1b30'}
const head=(id,title)=>group(id+'_head',0,0,412,46,[
  group(id+'_back',0,0,58,46,[img(id+'_arrow',14,6,36,34,'mono-back',{tint:cream})]),
  txt(id+'_title',66,0,286,46,title,cream,{...big,align:'left'}),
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
 const high=i%2===0
 return group('stop_'+i,60+i*66,high?28:108,54,62,[
  img('stop_'+i+'_chest',5,high?2:20,44,40,'chest'),
  txt('stop_'+i+'_score',0,high?44:1,54,17,String((i+1)*20),cream,{outline:'#07172e'}),
  badge('stop_'+i+'_dot',38,high?1:20),
  txt('stop_'+i+'_done',0,high?15:31,54,17,'已领取',gold,{outline:ink,visible:false})
 ])
})
const daily=screen([
 surface('daily'),head('daily','每日任务'),
 block('daily_strip',0,46,412,47,ink),
 btn('main',10,53,192,40,'主线','nav',{fontSize:24}),
 badge('main_dot',183,50),
 group('today',210,51,192,43,[
  block('today_line',0,0,192,3,gold),
  txt('today_title',0,0,192,43,'日常',ink,{fontSize:24}),
  val('today_count',171,-4,20,20,1,white,{frame:'badge',outline:'#632515'})
 ],{fill:paper}),
 group('daily_map',9,101,394,171,[
  img('daily_landscape',1,1,392,169,'daily-bg',{fit:'stretch'}),
  block('clock_bg',5,6,94,24,'#142d48',{opacity:.8}),
  img('clock_icon',8,8,18,18,'clock'),
  val('clock',30,6,64,24,'07:49:09',white,{outline:ink}),
  block('track',13,93,369,16,'#e9be76'),
  bar('score_bar',21,94,330,14),
  block('track_end',351,94,31,14,'#10263d'),
  ...many(5,i=>block('mark_'+i,84+66*i,93,6,16,gold)),
  img('score_star',15,109,36,37,'star'),
  val('score',11,143,44,21,0,white,{outline:'#0f253e'}),
  ...stops
 ],{fill:'#966338'}),
 viewport('daily',8,279,396,453,8,many(6,i=>{
  const k='duty_'+i
  const pay=[['star','herb','gem'],['star','wood','food'],['star','wood'],['star','food'],['star','coin','herb'],['star','food','iron']][i]
  const name=['每日登录','捐献同盟科技','收取制材所产出','收取稻田产出','举办丰收祭','完成士兵训练'][i]
  return group(k,0,0,396,103,[
   block(k+'_strip',3,3,390,26,'#ebdab6'),
   val(k+'_title',17,1,364,29,name,ink,
    {text:'{v}  [c=#854f17]({n}/{max})[/c]',mock:{v:name,n:i?0:1,max:i===1?3:1},align:'left'}),
   ...many(4,j=>prize(k+'_prize_'+j,16+j*58,37,54,pay[j]||'coin',j?(pay[j]==='gem'?'purple':'silver'):'blue',j?i?30:j===1?2:1:i?15:5,{visible:!!pay[j]})),
   btn(k+'_go',273,41,106,45,'{v}','gold',{mock:{v:i===2||i===3?'收取':'前往'},visible:i!==0,fontSize:24}),
   btn(k+'_take',273,41,106,45,'领取','green',{visible:i===0,fontSize:24}),
   txt(k+'_done',273,41,106,45,'已领取','#4e7637',{visible:false})
  ],{frame:'row'})
 }))
])
const events=screen([
 surface('events'),head('events','每日必做'),
 ...many(6,i=>{
   const k='event_'+i
   return group(k,9,57+i*107,394,101,[
    img(k+'_icon',11,16,65,65,['quest','siege','lantern','horse','fan','hero'][i]),
    val(k+'_name',87,7,244,26,['日常任务','士兵训练','丰收祭','周边据点','奉行所巡查','分馆'][i],ink,{align:'left',fontSize:24}),
    val(k+'_status',88,34,237,18,['活跃度 0 / 100','可领取 0 / 4','消耗稻米 20','占领 0 / 4','本轮 0 / 7','分馆经营'][i],'#774a20',{align:'left'}),
    ...many(4,j=>prize(k+'_prize_'+j,87+j*46,53,42,['coin','food','wood','gem'][j],'silver',30,{visible:i===3||i===2&&j<2})),
    group(k+'_go',331,25,49,49,[img(k+'_arrow',11,11,27,27,'mono-forward')],{frame:'blue'})
   ],{frame:'row'})
 })
])
const box=screen([
 surface('box'),head('box','活跃度宝箱'),
 img('box_treasure',131,104,150,142,'chest'),
 val('box_target',26,261,360,35,'20 活跃度宝箱',ink,{fontSize:24}),
 val('box_state',26,301,360,25,'0 / 20','#83541c'),
 group('box_pay',16,350,380,83,many(4,i=>prize('box_prize_'+i,0,0,73,'coin','silver',100,{visible:!i})),{layout:{dir:'row',justify:'center',align:'center',gap:8}}),
 btn('box_return',96,57,220,54,'返回日常','button',{ay:'bottom',fontSize:24})
])
const queueContent=many(14,i=>{
 const k='q_'+i,icon=i<5?'sword':i<7?'research':i===9?'ronin':'hero',groupRow=[0,5,7].includes(i)
 return [
  group(k+'_heading',0,0,222,28,[
   img(k+'_symbol',1,4,18,18,'mono-'+icon),
   val(k+'_label',23,0,172,26,i===0?'士兵训练':i===5?'同盟科技':'酒屋招募',white,{align:'left',outline:ink}),
   val(k+'_chevron',194,0,25,26,'▼',gold)
  ],{visible:groupRow}),
  group(k+'_link',0,0,222,40,[
   group(k+'_circle',5,4,32,32,[img(k+'_pic',5,5,22,22,'mono-'+icon)],{frame:'circle'}),
   val(k+'_title',42,3,144,15,i<5?'训练场 '+i:i===6?'同盟科技':i===8?'家臣招募':'工匠招募','#d7eafa',{outline:ink}),
   bar(k+'_bar',42,21,144,13,i>7?100:0),
   val(k+'_state',41,18,146,18,i<5?'空闲':i===6?'可捐献 29/30':'免费招募',white,{outline:'#0f2339'}),
   group(k+'_goto',191,7,26,26,[img(k+'_goto_art',5,5,16,16,'mono-forward')],{frame:'blue'})
  ],{frame:'nav',visible:!groupRow&&i<10})
 ]
}).flat()
const queues=screen([
 block('outside',0,0,'fill','fill','#000000',{opacity:.18,pe:true}),
 group('drawer',0,0,232,402,[
  viewport('queue',5,4,222,394,3,queueContent),
  group('shut',229,165,27,72,[txt('shut_dir',0,0,27,72,'◀',cream)],{frame:'nav'}),
 ],{ay:'center',frame:'glass',pe:true})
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
 cell.children.push(group('item_'+i+'_focus',-3,-3,93,93,[],{frame:'thin',visible:false}))
 return cell
}
function bagRow(r){
 const id='bag_info_'+r
 return [
  group('bag_line_'+r,0,0,378,94,many(Math.min(4,18-r*4),j=>slot(r*4+j))),
  group(id,0,0,378,82,[
   block(id+'_panel',0,1,378,76,'#253f59'),
   ...many(4,j=>txt(id+'_arrow_'+j,31+j*96,-12,27,16,'▲','#253f59',{visible:j===0})),
   val(id+'_name',11,6,221,22,'药草  × 24',gold,{align:'left'}),
   val(id+'_desc',11,28,215,44,'消耗 5 份药草，恢复最多 40 点体力。',cream,{align:'left',wrap:true}),
   btn(id+'_use',232,18,137,42,'{v}','gold',{mock:{v:'使用 · 5 份药草'}})
  ],{visible:false})
 ]
}
const bag=screen([
 surface('bag','#c9d6e0'),
 group('bag_top',0,0,412,55,[
   group('bag_back',0,0,42,55,[img('bag_arrow',10,15,23,25,'mono-back',{tint:gold})]),
   txt('bag_title',41,0,52,55,'背包',white,big),
   ...many(3,i=>[
    img('wallet_icon_'+i,103+i*82,17,22,22,stock[i]),
    val('wallet_'+i,129+i*82,0,53,55,qty[i],white,{align:'left',outline:ink})
   ]).flat(),
   btn('total',353,8,50,39,'统计','blue')
 ],{frame:'header'}),
 block('bag_strip',0,54,412,61,'#233b53'),
 ...['全部','资源','家臣','特殊'].map((label,i)=>group('tab_'+i,6+101*i,62,97,52,[
  btn('topic_'+i,0,0,97,52,label,'nav',{fontSize:24,visible:!!i}),
  group('picked_'+i,0,0,97,52,[
   block('tab_light_'+i,0,0,97,2,white),
   txt('caption_'+i,0,0,97,52,label,ink,{fontSize:24})
  ],{fill:'#c9d6e0',visible:!i})
 ])),
 badge('special_dot',392,64,true),
 group('bag_rows',17,130,378,550,many(5,bagRow).flat(),{layout:{dir:'column'}}),
 group('bag_foot',0,0,412,61,[
  img('energy_art',16,15,28,31,'potion'),
  val('energy',51,0,151,61,120,white,{text:'体力    {v} / 120',align:'left',outline:ink}),
  btn('replenish',212,9,183,43,'以勾玉换取补给','gold')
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


