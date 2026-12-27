const ink='#16283e',paper='#ccdbe8',white='#fff9eb'
const node=(id,type,x,y,w,h,p={})=>({id:'misc_'+id,type,x,y,w,h,...p})
const group=(id,x,y,w,h,children,p)=>node(id,'group',x,y,w,h,{children,...p})
const img=(id,src,x,y,size)=>node(id,'image',x,y,size,size,{src:'assets/'+src+'.webp',fit:'contain'})
const title=(id,text,x,y,w,h,color=white,fontSize=12,opts)=>node(id,'text',x,y,w,h,{text,color,fontSize,align:'center',valign:'center',...opts})
const val=(id,mock,x,y,w,h,color=ink,size=12,opts)=>title(id,'{v}',x,y,w,h,color,size,{mock:{v:mock},...opts})
const plate=(id,x,y,w,h,frame)=>node(id,'group',x,y,w,h,{frame})
const button=(id,mock,x,y,w,h,frame='blue',opts)=>group(id,x,y,w,h,[plate(id+'_bg',0,0,w,h,frame),val(id+'_label',mock,0,0,w,h,white,h>=46?24:12,{outline:ink})],{pe:true,...opts})
const many=(n,f)=>Array.from({length:n},(_,i)=>f(i))
const screen=(...children)=>({attach:'column',visible:false,z:80,children})
const background=(k,text)=>[
 group(k+'_bg',0,0,412,1400,[],{pe:true,fill:paper}),
 plate(k+'_head',0,0,412,51,'header'),
 group(k+'_back',3,1,51,48,[img(k+'_arrow','mono-back',8,5,38)],{pe:true}),
 title(k+'_title',text,58,0,310,51,white,24,{align:'left',outline:ink})]
const prize=(k,x,y)=>group(k,x,y,52,52,[
 plate(k+'_edge',0,0,52,52,'item_green'),
 img(k+'_art','herb',3,2,45),val(k+'_qty','55',2,33,46,16,white,12,{align:'right',outline:ink})
],{pe:true})
const bar=(id,x,y,w)=>node(id,'bar',x,y,w,12,{bg:ink,fill:'#77bb34',fillHi:'#ace256',fillLo:'#47891d',value:50,max:100,showValue:false})
export const screens={
 misc_dose:screen(
 group('dose_shade',0,0,412,1260,[],{pe:true,fill:'#08152c91'}),
 group('dose',0,0,342,285,[
 plate('dose_paper',0,0,342,285,'panel'),plate('dose_strip',0,0,342,50,'header'),
 title('dose_heading','使用药草',0,0,342,50,white,24),
 group('dose_back',1,1,50,48,[img('dose_arrow','mono-back',8,5,36)],{pe:true}),
 prize('dose_item',32,70),val('dose_energy','体力   7 / 120',103,65,215,36,ink,24,{align:'left'}),
 title('dose_cost','每份消耗 5 株　体力 +40',105,103,210,20,ink,12,{align:'left'}),
 button('dose_less','−',21,151,40,39),bar('dose_bar',72,165,120),
 group('dose_slide',68,149,128,44,[img('dose_knob','badge',-5,10,24)],{pe:true}),
 button('dose_more','＋',202,151,40,39),
 button('dose_input','1',254,151,62,39,'nav'),
 button('dose_submit','使用 5 株',61,211,220,52,'green')
 ],{ax:'center',ay:'center',pe:true})),
 misc_chat:screen(...background('chat','领地聊天'),
 group('chat_clip',0,57,412,'fill',[
 group('chat_log',0,0,412,55*85,many(55,i=>group('msg_'+i,10,i*85,392,81,[
 plate('chat_card_'+i,0,0,392,81,'row'),
 val('sender_'+i,'领地',14,3,364,22,'#254c7b',12,{align:'left'}),
 val('body_'+i,'奉行所来信',14,23,364,52,ink,12,{align:'left',wrap:true})
 ])))
 ],{ay:'stretch',b:68,clip:true,pe:true}),
 group('chat_footer',0,0,412,64,[
 plate('chat_plate',0,0,412,64,'header'),
 group('chat_input',9,11,293,42,[
 plate('chat_mat',0,0,293,42,'glass'),
 val('chat_text','仅同一浏览器的游戏窗口可见',10,0,273,42,white,12,{align:'left'})
 ],{pe:true}),button('send','发送',310,9,93,46,'green')
 ],{ay:'bottom'})),
 misc_afk:screen(...background('afk','挂机收益'),
 plate('afk_plaque',9,62,394,136,'nav'),img('afk_chest','chest',22,72,91),
 title('afk_elapsed','离线累计',140,81,210,22),
 val('afk_duration','01:05:00',136,101,218,42,'#ffdd88',24),bar('afk_meter',32,167,348),
 title('afk_output','每轮收益',19,200,260,38,ink,12,{align:'left'}),
 ...many(5,i=>group('afk_line_'+i,10,237+i*37,392,34,[
 plate('afk_bg_'+i,0,0,392,34,'row'),
 val('afk_room_'+i,'奉行所',12,0,90,34,ink,12,{align:'left'}),
 val('afk_bill_'+i,'铜钱 30 / 8 秒',107,0,271,34,ink,12,{align:'right'})])),
 title('afk_wait','待领取',19,432,280,32,ink,12,{align:'left'}),
 ...many(4,i=>prize('afk_item_'+i,19+i*62,468)),
 title('afk_note','在线轮值自动入账，离线收益最多累计 2 小时。',12,529,388,32,ink),
 button('afk_see','查看分馆',14,19,180,51,'blue',{ay:'bottom'}),
 button('afk_claim','领取',218,19,180,51,'green',{ay:'bottom'})),
 misc_rating:screen(...background('rank','奉行所星级'),
 img('rank_star','star',33,62,68),val('rank_level','星级   1 / 4',120,61,220,38,ink,24),
 val('rank_buff','战力 +10',120,95,220,24),bar('rank_meter',29,137,354),
 ...many(4,i=>group('rank_row_'+i,8,171+i*111,396,104,[
 plate('rank_card_'+i,0,0,396,104,'row'),img('rank_icon_'+i,'star',12,9,31),
 val('rank_name_'+i,'1 星 · 医馆',48,4,208,41,ink,12,{align:'left'}),
 val('rank_stat_'+i,'自动轮值　战力 +10',19,39,165,42,ink,12,{align:'left'}),
 val('rank_taken_'+i,'可领取',281,1,100,36,'#1b5626'),
 ...many(3,j=>prize('rank_item_'+i+'_'+j,204+j*62,39))])),
 button('rank_go','领取奖励',96,18,220,52,'green',{ay:'bottom'}))
}
screens.misc_supply=screen(
 group('supply_shade',0,0,412,1250,[],{pe:true,fill:'#0b1b2c9e'}),
 group('supply',0,0,370,414,[
 plate('supply_panel',0,0,370,414,'panel'),plate('supply_strip',0,0,370,52,'header'),
 val('supply_title','确认补给',43,0,292,52,white,24),
 group('supply_back',0,0,52,52,[img('supply_arrow','mono-back',6,8,34)],{pe:true}),
 ...many(6,i=>group('supply_line_'+i,14,61+46*i,342,43,[
  plate('supply_row_'+i,0,0,342,43,'row'),img('supply_icon_'+i,'food',4,2,38),
  val('supply_name_'+i,'稻米',52,0,84,43,ink,12,{align:'left'}),
  val('supply_qty_'+i,'+60',130,0,200,43,ink,12,{align:'right'})
 ],{pe:true,visible:i<3})),
 val('supply_note','获取途径',30,137,310,55,ink,12,{wrap:true,visible:false}),
 val('supply_route','稻田',30,202,310,58,ink,24,{visible:false}),
 group('supply_mute',43,248,280,45,[
 plate('supply_check',37,6,32,32,'nav'),
 title('supply_mark','✓',37,5,32,32,'#b1e84b',24,{visible:false}),
 title('supply_skip','本次游戏不再提示',79,0,176,45,ink,12,{align:'left'})
 ],{pe:true}),
 button('supply_secondary','取消',14,343,164,49),
 button('supply_go','确认',191,343,164,49,'gold')
 ],{ax:'center',ay:'center',pe:true}))
