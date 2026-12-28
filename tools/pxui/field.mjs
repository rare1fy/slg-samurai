import {sites,route,home} from '../../src/design.ts'

const ink='#162e47',cream='#fff6de',paper='#f7eaca',gold='#ffda81',rust='#913d21'
const many=(n,f)=>Array.from({length:n},(_,i)=>f(i))
const screen=children=>({visible:false,z:70,attach:'column',children})
const node=(name,type,x,y,w,h,opts)=>({id:'field_'+name,type,x,y,w,h,...opts})
const group=(id,x,y,w,h,children,opts)=>node(id,'group',x,y,w,h,{children,...opts})
const block=(id,x,y,w,h,fill,opts)=>node(id,'group',x,y,w,h,{fill,...opts})
const art=(id,x,y,w,h,key,opts)=>node(id,'image',x,y,w,h,{src:'assets/'+key+'.webp',fit:'contain',...opts})
const txt=(id,x,y,w,h,text,color=ink,opts)=>node(id,'text',x,y,w,h,{text,color,fontSize:12,align:'center',valign:'center',...opts})
const val=(id,x,y,w,h,v,color,opts)=>txt(id,x,y,w,h,'{v}',color,{mock:{v},...opts})
const button=(id,x,y,w,h,v,frame='green',opts)=>node(id,'button',x,y,w,h,{frame,fontSize:12,label:'{v}',mock:{v},color:cream,outline:ink,...opts})
const bottom={ay:'bottom'},left={align:'left'},big={fontSize:24},title={...big,...left,outline:ink}
const foot=(id,v)=>button(id+'_go',80,16,252,52,v,'green',{...bottom,...big})
const bar=(id,x,y,w,h)=>node(id,'bar',x,y,w,h,{showValue:false,max:100,value:30,fill:'#6cc438',fillHi:'#a3f757',fillLo:'#408531',bg:'#112b40'})
const badge=(id,x,y)=>val(id,x,y,19,19,1,cream,{frame:'badge',outline:ink,visible:false})
const picture=(id,x,y,k)=>group(id,x,y,53,53,[art(id+'_art',6,6,41,41,k)],{frame:'circle'})
function head(id,text,energy=true,fill=paper){
 return [
  block(id+'_bg',0,0,'fill','fill',fill,{pe:true}),
  group(id+'_head',0,0,412,49,[
   group(id+'_back',0,0,56,49,[art(id+'_arrow',11,8,37,32,'mono-back',{tint:cream})]),
   txt(id+'_heading',62,0,207,49,text,cream,title),
   ...(energy?[group(id+'_bag',275,6,130,37,[
    art(id+'_bottle',10,6,21,25,'potion'),
    val(id+'_energy',36,1,90,35,120,cream,{text:'{v} / 120  ＋',outline:ink})
   ],{frame:'glass'})]:[])
  ],{frame:'header'})
 ]
}
function tabs(id,names,selected){
 return group(id+'_tabs',0,49,412,49,[
  ...names.map((label,i)=>group(id+'_tab_'+i,8+i*200,7,195,42,[
   txt(id+'_label_'+i,0,0,195,42,label,i===selected?ink:cream,big),
   badge(id+'_count_'+i,172,-3)
  ],i===selected?{fill:paper}:{frame:'nav'}))
 ],{fill:ink})
}
const goods=(id,x,y,n=3,size=72)=>group(id,x,y,n*size,33,many(n,i=>{
 const k=id+'_'+i
 return group(k,i*size,0,size,33,[
  art(k+'_icon',0,4,25,25,['coin','wood','food'][i]),
  val(k+'_amount',28,0,size-29,33,[65,20,15][i],ink,left)
 ])
}))
const pager=(id,y=12)=>group(id+'_pager',0,y,412,40,[
 button(id+'_prev',23,0,96,40,'上一页','blue'),
 val(id+'_page',126,0,160,40,'1 / 2',ink),
 button(id+'_next',293,0,96,40,'下一页','blue')
],bottom)
const trade=screen([
 ...head('trade','马车贸易',false),tabs('trade',['我的马车','运单记录'],0),
 art('road',0,98,412,231,'daily-bg',{fit:'stretch'}),
 group('journey',105,102,202,35,[val('journey_name',0,0,202,35,'天守阁  →  商人町',cream,{outline:ink})],{frame:'glass'}),
 art('wagon',129,134,154,155,'study-8'),
 bar('cart_bar',97,294,218,26),
 val('cart_state',97,294,218,26,'往返 00:00:08',cream,{outline:ink}),
 ...many(4,i=>block('rule_'+i,15,412+i*65,382,1,'#cbb18a')),
 val('manifest',18,341,200,60,1,rust,{...left,...big,text:'第 {v} 车 · 补给'}),
 button('minus',239,351,42,42,'−','nav',big),
 val('units',282,351,67,42,1,ink,{text:'{v} 批'}),
 button('plus',352,351,42,42,'＋','blue',big),
 txt('wallet',18,415,111,60,'现有',ink,left),goods('wallet_item',258,430,1,140),
 val('purchase',18,480,120,60,'发车支付',ink,left),goods('jade',258,495,1,140),
 txt('delivery',18,545,111,60,'回城签收',ink,left),goods('cargo',139,560,2,130),
 foot('trade','确认发车')
])
const history=screen([
 ...head('history','马车贸易',false),tabs('history',['我的马车','运单记录'],1),
 group('history_empty',0,206,412,216,[
  art('history_quest',139,0,134,134,'quest'),
  txt('history_none',0,146,412,46,'还没有签收过马车',ink,big)
 ],{visible:false}),
 ...many(5,i=>{
  const id='record_'+i
  return group(id,15,110+96*i,382,92,[
   val(id+'_name',13,6,284,23,'第 1 车　天守阁 · 商人町',rust,left),
   txt(id+'_state',296,6,74,23,'已签收','#235d35'),
   val(id+'_cost',13,30,349,23,3,ink,{text:'付出勾玉 {v}',...left}),
   goods(id+'_cargo',12,52,2,140)
  ],{frame:'row'})
 }),pager('history',89),foot('history','返回马车')
])
function secrets(id,treasure){
 return screen([
  ...head(id,'秘密行动'),tabs(id,['行动','秘藏'],treasure?1:0),
  art(id+'_scene',0,98,412,127,'daily-bg',{fit:'stretch'}),
  block(id+'_shade',0,98,412,127,ink,{opacity:.3}),
  art(id+'_leader',237,98,166,127,'agent-132'),
  txt(id+'_title',23,115,208,43,treasure?'街区秘藏':'侦察据点',cream,title),
  val(id+'_progress',24,156,205,30,'0 / 4',cream,{...left,text:(treasure?'已收取':'已呈报')+'　{v}',outline:ink}),
  bar(id+'_bar',24,191,183,8),
  ...many(4,i=>{
   const k=id+'_row_'+i
   return group(k,12,229+i*103,388,102,[
    picture(k+'_medal',3,21,treasure?'chest':['food','wood','herb','city'][i]),
    val(k+'_title',65,4,209,30,treasure?'第 '+(i+1)+' 街区':Object.values(sites)[i].name,rust,{...left,...big}),
    val(k+'_state',65,34,219,22,'Lv.2    00:00:06','#724423',left),
    goods(k+'_pay',65,56,treasure?2:3,treasure?100:70),
    button(k+'_open',286,26,98,46,treasure?'前往':'派遣'),
    val(k+'_done',286,26,98,46,'已呈报','#235d35',{visible:false}),
    block(k+'_line',2,101,383,1,'#cbb18a')
   ])
  }),
  ...(treasure?[pager(id,22)]:[foot(id,'全部领取')])
 ])
}
const brief=screen([
 ...head('brief','行动详情'),
 picture('brief_medal',179,73,'food'),
 val('brief_title',6,138,400,40,'侦察稻荷村 · Lv.2',ink,big),
 bar('brief_bar',76,187,260,24),
 val('brief_summary',20,184,372,30,'鱼鳞阵　往返 00:00:06　体力 −10'),
 block('pay_band',14,241,384,38,'#ead4a2'),
 txt('pay_title',14,241,384,38,'行动报酬',rust),
 goods('brief_pay',72,290,3,92),
 block('staff_band',14,343,384,38,'#ead4a2'),
 val('brief_staff',14,343,384,38,'选择执行人',rust),
 group('staff',8,396,396,147,many(5,i=>{
  const id='agent_'+i
  return group(id,0,0,76,128,[
   art(id+'_face',2,2,72,95,'agent-'+[132,147,170,142,153][i]),
   val(id+'_name',2,97,72,27,['千代','宗次','绫','玄次','甚六'][i],cream,{outline:ink}),
   txt(id+'_busy',0,33,76,22,'执行中',cream,{fill:'#703225',visible:false}),
   group(id+'_mark',0,0,76,128,[],{frame:'thin',visible:!i})
  ],{frame:'nav'})
 }),{layout:{dir:'row',gap:4,justify:'center'}}),
 foot('brief','派出千代')
])

// Project the same route waypoints used by world travel. Radar rings and
// road dots are layout nodes, keeping the map editable without a texture.
const position=([x,y])=>[Math.round(186+21*x),Math.round(175+12*y)]
const pins=Object.keys(sites)
function road(k){
 const path=route(k).map(position)
 return path.slice(1).flatMap(([x,y],i)=>{
  const [a,b]=path[i],steps=Math.max(1,Math.round(Math.hypot(x-a,y-b)/11))
  return many(steps,j=>block('route_'+k+'_'+i+'_'+j,
   Math.round(a+(x-a)*j/steps),Math.round(b+(y-b)*j/steps),3,3,'#86c1b7'))
 })
}
function pin(k,i){
 const id='pin_'+k,[x,y]=position(k==='home'?home:sites[k].at)
 return group(id,x-40,y-29,80,84,[
  group(id+'_medal',12,0,56,56,[],{frame:'circle'}),
  art(id+'_pic',18,5,44,46,['food','wood','herb','city','radar'][i]),
  val(id+'_label',4,57,72,22,k==='home'?'Lv.2':sites[k].name,cream,{fill:'#11293e',outline:ink})
 ])
}
const map=group('map',20,94,372,372,[
 ...[48,98,147,183].flatMap((r,i)=>many(24*(i+1),j=>{
  const theta=2*Math.PI*j/(24*(i+1))
  return block('ring_'+i+'_'+j,Math.round(185+r*Math.cos(theta)),Math.round(185+r*Math.sin(theta)),2,2,'#418583')
 })),
 block('horizontal',0,185,372,1,'#408584'),block('vertical',185,0,1,372,'#408584'),
 ...pins.flatMap(road),...pins.map(pin),pin('home',4)
],{fill:'#103f4b'})
const radar=screen([
 ...head('radar','瞭望 · 烽火楼',true,ink),
 val('radar_level',19,49,197,40,2,gold,{text:'烽火楼 Lv.{v}',...left}),
 val('radar_held',215,49,175,40,'0 / 4',gold,{text:'占领 {v}',align:'right'}),map,
 group('radar_target',0,478,412,83,[
  picture('target',18,14,'food'),
  val('target_name',82,7,219,35,'稻荷村 · Lv.2',rust,{...left,...big}),
  val('target_status',82,43,214,23,'守军 85　我军 371',ink,left),
  button('target_action',302,19,96,46,'查看目标')
 ],{fill:paper}),
 group('radar_actions',12,578,388,48,[
  button('battle',0,0,120,44,'战场 10-1','blue'),
  button('treasures',0,0,120,44,'秘藏','blue'),
  button('archive',0,0,120,44,'押送档案','blue')
 ],{layout:{dir:'row',gap:8,justify:'center'}}),
 badge('radar_count',244,575),foot('radar','搜索据点')
])
const locked=screen([
 ...head('locked','瞭望 · 烽火楼'),
 art('locked_scene',0,49,412,312,'hero-veranda',{fit:'stretch'}),
 art('tower',117,101,178,215,'radar'),
 txt('locked_title',14,394,384,41,'烽火楼尚未启用',ink,big),
 val('locked_hint',25,449,362,53,'建成烽火楼后开放',rust,{wrap:true}),
 foot('locked','查看当前任务')
])
export const screens={field_trade:trade,field_history:history,field_secret:secrets('secret',false),field_treasure:secrets('treasure',true),field_brief:brief,field_radar:radar,field_locked:locked}

