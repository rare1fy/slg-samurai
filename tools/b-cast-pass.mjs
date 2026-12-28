// B skin, art boards 016–022, 085–094, 162–175 and 222.
// Leave the state machines in bindInn / bindWarrant / bindFair in charge of
// visibility, flip width, actor substitutions, counters and pointer capture.
export function apply(layout) {
 const ink='#352319',seal='#a73622',cream='#fff3d6',gold='#f4cf8a',pine='#22634f'
 const node={}
 function collect(n){
  if(n.id)node[n.id]=n
  if(n.children){
   n.children=n.children.filter(c=>!c.id.startsWith('b_cast_'))
   n.children.forEach(collect)
  }
 }
 for(const [name,s] of Object.entries(layout.screens)){
  if(!/^(inn_|fair_|warrant_|training_briefing$)/.test(name))continue
  node[name]=s
  collect(s)
 }
 const set=(id,props)=>Object.assign(node[id],props)
 const box=(id,x,y,w,h,props)=>set(id,{x,y,w,h,...props})
 const src=(key)=>{
  const path='assets/'+key+(key.includes('.')?'':'.webp')
  layout.assets[path]??={density:2,mode:'smooth'}
  return path
 }
 const panel=(id,frame='b_paper')=>{delete node[id].fill;set(id,{frame})}
 function add(parent,before,id,type,x,y,w,h,props){
  const n={id:'b_cast_'+id,type,x,y,w,h,...props}
  const kids=node[parent].children
  const pos=before?kids.findIndex(c=>c.id===before):kids.length
  if(pos<0)throw Error(parent+' missing '+before)
  kids.splice(pos,0,n)
  node[n.id]=n
 }
 const image=(p,b,k,asset,x,y,w,h,props)=>add(p,b,k,'image',x,y,w,h,{src:src(asset),fit:'stretch',...props})
 const tag=(p,b,k,frame,x,y,w,h,props)=>add(p,b,k,'group',x,y,w,h,{frame,children:[],...props})
 const caption=(p,b,k,text,x,y,w,h,color=ink,fontSize=12,props)=>add(p,b,k,'text',x,y,w,h,{text,fontSize,color,align:'center',valign:'center',...props})
 const accent=(id,color=ink,scale=1)=>set(id,{color,scale,outline:null})
 const button=(id,frame='b_red',color=cream)=>set(id,{frame,color,outline:null})
 const title=(id,x,y,w,h,color=cream)=>box(id,x,y,w,h,{align:'center',color,outline:null})
 const crest=(p,k,x,y,size=22)=>image(p,null,k,'crest',x,y,size,size)
 const shade=(p,b,k,x,y,w,h)=>image(p,b,k,'b-mine-shade',x,y,w,h)
 const landscape=(p,b,k,x,y,w,h)=>image(p,b,k,'b-study-landscape',x,y,w,h)
 const close=(id,x,y)=>box(id,x,y,42,42,{frame:'b_seal',fontSize:24,color:cream,outline:null})
 const plaque=(id,txt,w,titleSpace)=>{
  panel(id,'b_ink')
  title(txt,0,0,w,52)
  crest(id,id+'_left',w/2-titleSpace-21,16,20)
  crest(id,id+'_right',w/2+titleSpace+1,16,20)
 }
 for(const id of Object.keys(node)){
  if(/^(inn_.*_mask|fair_.*_shade)$/.test(id))set(id,{fill:'#190f0b',opacity:.65})
  if(id.startsWith('inn_')&&node[id].type==='text'&&node[id].outline)set(id,{outline:'#321e12'})
 }

 // Returning landlord and appointment. No claim button on the return splash.
 set('inn_medal',{y:-40,h:370})
 box('inn_rays',-100,-107,610,610,{opacity:.37,tint:gold})
 box('inn_ribbon',12,-8,388,388,{src:src('hero-glow.png'),opacity:.71,tint:'#f9cb70'})
 box('inn_returned',71,59,270,270,{frame:''})
 box('inn_host',1,-4,268,268)
 shade('inn_medal','inn_title','homecoming',64,229,284,103)
 title('inn_title',0,3,412,56)
 title('inn_host_name',6,284,400,39,gold)
 set('inn_continue',{fontSize:12,scale:1.24,color:cream,ay:'center',y:217})
 panel('inn_certificate')
 plaque('inn_banner','inn_new',342,46)
 set('inn_banner',{h:52})
 box('inn_picture',3,52,336,190)
 box('inn_wash',0,-169,336,448)
 box('inn_portrait',56,0,224,224)
 shade('inn_picture','inn_name','owner',0,92,336,100)
 title('inn_name',0,127,336,32)
 title('inn_role',0,159,336,24,gold)
 image('inn_certificate','inn_perk','owner_clock','b-mine-clock',38,256,21,21)
 title('inn_perk',64,242,150,48,ink)
 title('inn_time',207,242,105,48,seal)
 set('inn_time',{fontSize:12,scale:1.28})
 button('inn_confirm','b_pine')
 panel('inn_dispatch_sheet')
 plaque('inn_head','inn_shop_name',350,61)
 set('inn_head',{h:52})
 close('inn_staff_close',302,5)
 box('inn_building',16,61,58,52)
 title('inn_level',74,66,50,41,ink)
 box('inn_state',127,61,208,52,{fill:'#f9e9c9'})
 title('inn_offer',3,0,119,52,ink)
 title('inn_ready',121,0,84,52,seal)
 set('inn_ready',{fontSize:12,scale:1.2})
 title('inn_seats',10,119,330,36,ink)
 set('inn_seats',{scale:1.24})
 for(let i=0;i<4;i++){
  panel('inn_seat'+i,'b_row')
  accent('inn_add'+i,'#927050',.76)
 }
 panel('inn_assigned','b_row')
 set('inn_staff_name',{frame:'b_dark',outline:null})
 button('inn_dispatch','b_pine')
 
 // Keep the balance and the hosts in their own layers. The face-down card
 // and its inscription must disappear as a unit on the flip.
 panel('inn_counter','seal_ink')
 box('inn_room',3,3,378,506,{fit:'stretch'})
 set('inn_shade',{fill:'#201509',opacity:.25})
 tag('inn_counter','inn_hosts','inn_heading','b_ink',0,0,384,52)
 caption('inn_counter','inn_hosts','inn_title','赤松酒屋',0,0,384,52,cream,24)
 crest('inn_counter','inn_crest_left',112,16,20)
 crest('inn_counter','inn_crest_right',252,16,20)
 set('inn_tavern',{visible:false})
 box('inn_left_host',-49,88,267,267)
 box('inn_right_host',165,88,267,267)
 box('inn_middle_host',51,67,283,283)
 set('inn_hosts',{h:512})
 box('inn_sill',3,333,378,176,{src:src('b-mine-dialog'),fit:'stretch',tint:'#ffffff'})
 // The animated hand rises above the first draw. Keep the number outside
 // its sweep, including the tallest phase of the pulse.
 box('inn_inventory',212,343,154,43,{frame:''})
 box('inn_slips',6,1,41,41)
 title('inn_tickets',47,0,100,43,ink)
 set('inn_tickets',{scale:1.21})
 box('inn_balance',8,10,86,32,{frame:''})
 set('inn_jade',{src:src('b-icon-gem')})
 box('inn_turn',0,123,182,242,{frame:'seal_ink'})
 set('inn_reverse',{frame:'b_seal'})
 box('inn_seal',0,73,'fill',79,{src:src('crest'),opacity:1,fit:'contain',tint:'#ffffff'})
 caption('inn_reverse',null,'card_title','侍',0,177,'fill',40,cream,24)
 caption('inn_reverse',null,'flip_caption','翻开名帖',0,253,'fill',41,cream,24)
 set('inn_front',{frame:'seal_ink'})
 box('inn_face',0,4,'fill',229,{src:src('hero-bust-4'),fit:'contain'})
 box('inn_card_name',0,193,'fill',43,{frame:'b_dark',fontSize:24,color:cream,outline:null})
 box('inn_turn_hint',247,266,67,67)
 set('inn_rise_banner',{y:62})
 box('inn_rising',60,0,264,44,{src:src('b-dark'),fit:'stretch',tint:'#ffffff'})
 set('inn_rise',{fontSize:12,scale:1.28,color:gold,outline:null})
 button('inn_two')
 button('inn_one','b_pine')
 title('inn_timer',19,464,350,32,ink)
 close('inn_exit',335,5)
 set('inn_notice',{frame:'b_dark',color:cream,outline:null})

 // Recruitment uses one shared type treatment and approval strip, while
 // each scene retains its own portrait, skills, guide and tap target.
 for(const guest of [false,true]){
  const prefix=guest?'inn_guest_':'inn_'
  const p=guest?'inn_guest':'inn_character'
  const rays=guest?'inn_guest_rays':'inn_burst'
  const badge=guest?'inn_guest_ssr':'inn_rarity'
  const name=guest?'inn_guest_name':'inn_full_name'
  const cta=guest?'inn_guest_accept':'inn_recruit'
  set(guest?'inn_violet':'inn_sky',{fill:'#efe1c0'})
  set(p,{h:672})
  landscape(p,rays,p+'_bg',-272,-146,956,628)
  image(p,rays,p+'_sun','seal-red',299,1,94,94,{opacity:.73})
  box(rays,-135,-126,682,682,{opacity:.23,tint:gold})
  box(guest?'inn_guest_glow':'inn_light',-74,-54,560,560,{opacity:.82,tint:gold})
  box(guest?'inn_guest_pic':'inn_warrior',-7,19,426,426,{src:src(guest?'agent-153':'hero-bust-4'),fit:'contain'})
  shade(p,badge,p+'_shade',-6,197,424,257)
  image(p,badge,p+'_ribbon','b-study-flag',16,4,55,218)
  crest(p,p+'_crest',25,12,37)
  caption(p,badge,p+'_title','家\n臣\n参\n上',17,47,53,148,cream,24)
  tag(p,badge,p+'_sheet','b_paper',-16,446,444,538)
  title(badge,174,310,64,27,ink)
  set(badge,{fontSize:12,frame:'b_gold'})
  title(name,12,341,388,54)
  set(name,{fontSize:36})
  if(guest){
   for(const id of ['inn_violet_fade','inn_guest_shade','inn_guest_blend','inn_guest_foot'])set(id,{visible:false})
   box('inn_guest_class',133,400,29,29)
   caption(p,null,p+'_role','后卫 · 猎手',163,398,110,32,cream,12,{scale:1.2})
   caption(p,null,p+'_oath','“这片山路，我熟。让我给你带路！”',15,452,382,43,ink,12,{scale:1.19})
  }else{
   title('inn_type',16,393,380,40)
   title('inn_pledge',8,452,396,43,ink)
   set('inn_pledge',{scale:1.19})
   box('inn_recruit_hint',272,627,62,62)
  }
  for(let i=0;i<3;i++){
   const id=prefix+'skill'+i
   box(id,81+92*i,499,66,66,{frame:'seal_ink'})
   caption(p,null,id+'_name',(guest?['连珠箭','太刀','马术']:['赤鬼斩','兵法','具足'])[i],73+92*i,565,82,27,ink,12,{scale:1.19})
  }
  box(cta,94,604,224,55)
  button(cta)
 }
 
 // One-off identity sheet and the live board deliberately use different
 // portrait sizes. The six numbered targets stay in the original 3×2 grid.
 panel('inn_warrant_red','b_seal')
 set('inn_warrant_warning',{scale:.84})
 set('inn_warrant_face',{tint:'#e6ceab'})
 set('warrant_wall',{fill:'#36261e'})
 set('warrant_sky',{fill:'#1f3632'})
 for(const x of [1,55,109,163,217,271,325,379])add('warrant_board','warrant_sky','plank_'+x,'group',x,0,2,'fill',{children:[],fill:'#231610',opacity:.37})
 set('warrant_title',{color:gold})
 crest('warrant_cap','warrant_left',64,56,22)
 crest('warrant_cap','warrant_right',326,56,22)
 for(let i=0;i<6;i++){
  panel('warrant_card'+i,'b_paper')
  accent('warrant_card'+i+'_name',ink,1.23)
  set('warrant_card'+i+'_stamp',{frame:'b_seal',color:cream})
 }
 for(const id of ['accept','trial','claim'])button('warrant_'+id,id==='claim'?'b_pine':'b_red')
 panel('warrant_page')
 set('warrant_by',{frame:'b_dark',color:cream,fontSize:24,scale:.89})
 box('warrant_quote',-7,19,426,110,{color:ink,scale:.86})
 set('warrant_next',{color:seal})
 set('warrant_sash',{frame:'b_ink'})
 set('warrant_map',{src:src('b-icon-world')})
 set('warrant_zone',{color:gold})
 
 // Training title, unlike the two guards' speech, belongs to the screen.
 set('muster_intro',{fill:'#17120f'})
 crest('muster_intro','muster_mon',0,0,57)
 set('b_cast_muster_mon',{ax:'center',ay:'center',y:-78})
 set('muster_title',{color:gold,scale:1.23})
 image('muster_intro',null,'muster_cloud','b-mine-clouds',0,-78,303,46,{ax:'center',ay:'center',opacity:.79})
 accent('muster_words',ink,1.42)

 // The three fair illustrations are the existing Edo challenges. The
 // preview reads each row's src and the shop reads the item's src on claim.
 for(const k of ['main','preview','info','cash','shop','gift','result']){
  const root='fair_'+k
  panel(root+'_panel')
  panel(root+'_head','b_ink')
  title(root+'_title',48,0,292,51)
  if(node[root+'_back'])close(root+'_back',340,4)
  image(root+'_head',null,root+'_mon',({cash:'hero-slips',info:'b-icon-mail',shop:'b-icon-gift',gift:'b-icon-gift'})[k]||'hero-horse',8,4,43,43,{fit:'contain'})
 }
 set('fair_points',{fill:'#fff5df'})
 set('fair_main_panel',{h:581})
 set('fair_viewport',{h:375})
 set('fair_shop_link',{y:517})
 title('fair_points_label',2,0,83,56,ink)
 set('fair_points_label',{scale:1.24})
 title('fair_total',83,0,112,56,seal)
 set('fair_total',{align:'left'})
 button('fair_exchange','b_gold',ink)
 set('fair_exchange',{fontSize:24})
 for(let i=0;i<3;i++){
  const row='fair_row'+i
  set(row,{fill:'#3b2519'})
  tag(row,'fair_name'+i,row+'_tag','b_dark',0,21,149,77,{opacity:.85})
  title('fair_name'+i,14,21,132,40)
  set('fair_name'+i,{align:'left'})
  title('fair_count'+i,9,61,128,28)
  set('fair_count'+i,{frame:'b_red'})
  box('fair_rule'+i,302,38,43,43,{frame:'disc_ivory',fontSize:12,displaySize:14,color:ink,outline:null,label:'规则'})
 }
 for(const k of ['fair_shop_link','fair_cash_shop']){
  set(k,{frame:'b_dark'})
  box(k+'_icon',15,4,60,55,{src:src('b-icon-gift')})
  title(k+'_label',75,2,119,60)
  title(k+'_amount',207,4,132,56,cream)
  set(k+'_amount',{scale:1.16})
  image(k,null,k+'_arrow','b-next',344,21,19,21,{fit:'contain'})
 }
 set('fair_preview_panel',{h:433})
 box('fair_preview_art',4,51,380,150,{fit:'stretch'})
 title('fair_preview_name',10,133,145,53)
 set('fair_preview_name',{frame:'b_dark'})
 box('fair_preview_rules',20,218,166,45,{frame:'b_dark',color:cream,fontSize:24,outline:null})
 box('fair_record_link',202,218,166,45,{frame:'b_dark',color:cream,fontSize:24,outline:null})
 title('fair_goal',14,270,360,28,ink)
 set('fair_goal',{scale:1.21})
 title('fair_score_cap',14,299,360,24,seal)
 set('fair_score_cap',{scale:1.2})
 title('fair_preview_count',14,327,360,26,ink)
 set('fair_play',{y:365})
 button('fair_play','b_gold',ink)

 set('fair_info_panel',{h:465})
 landscape('fair_info_panel','fair_number0','rules_land',4,51,380,109)
 for(let i=0;i<3;i++){
  const y=165+62*i
  box('fair_number'+i,19,y+15,32,32,{frame:'b_seal',color:cream,outline:null})
  box('fair_line'+i,64,y,257,56,{pivot:[0,.5],scale:1.17,color:ink,outline:null})
  add('fair_info_panel','fair_line'+i,'rule_line'+i,'group',16,y+60,356,1,{fill:'#c89f73',opacity:.5,children:[]})
 }
 title('fair_reset',12,357,364,30,'#785133')
 box('fair_info_action',77,397,234,49,{fontSize:24})
 button('fair_info_action','b_gold',ink)

 set('fair_cash_panel',{h:487})
 landscape('fair_cash_panel','fair_rate','cash_land',4,51,380,110)
 image('fair_cash_panel','fair_rate','cash_sun','seal-red',231,61,56,56,{opacity:.81})
 caption('fair_cash_panel','fair_rate','cash_caption','总积分',10,168,368,33,ink,24)
 title('fair_rate',10,269,368,30,ink)
 box('fair_cash_card',19,200,350,162,{frame:''})
 title('fair_digits',55,4,240,57)
 set('fair_digits',{frame:'b_dark'})
 box('fair_claim',65,106,220,51)
 button('fair_claim','b_gold',ink)
 title('fair_received',10,366,368,39,pine)
 set('fair_cash_shop',{y:409})
 
 // Border reveal: binder still changes frame when a product is selected.
 set('fair_shop_panel',{h:579})
 box('fair_balance',227,58,146,35,{frame:'b_dark',color:cream,outline:null})
 for(let i=0;i<7;i++){
  const item='fair_item'+i
  set(item,{y:101+Math.floor(i/3)*105})
  tag(item,'fair_item_frame'+i,item+'_paper','b_row',3,3,111,94,{fill:'#fff1d1'})
  set('fair_item_frame'+i,{frame:''})
  accent('fair_item_name'+i)
  accent('fair_price'+i,seal)
 }
 set('fair_item_art2',{src:src('clock')})
 box('fair_detail',11,419,366,149,{frame:'b_row'})
 for(const k of ['product','description','quantity','error'])accent('fair_'+k,['quantity','error'].includes(k)?seal:ink)
 for(const k of ['less','more'])button('fair_'+k,'disc_ivory',ink)
 set('fair_slider',{fill:seal})
 button('fair_buy','b_gold',ink)
 panel('fair_inspect','seal_ink')
 accent('fair_reward_name')
 accent('fair_reward_effect',ink,1.23)
 accent('fair_receipt','#765536')
 set('fair_result_panel',{h:388})
 landscape('fair_result_panel','fair_result_message','result_land',4,51,380,141)
 shade('fair_result_panel','fair_result_message','result_shade',4,81,380,111)
 title('fair_result_message',10,129,368,59)
 title('fair_score',10,197,368,30,ink)
 set('fair_score',{scale:1.2})
 title('fair_score_total',10,226,368,67,seal)
 set('fair_score_total',{fontSize:48})
 set('fair_again',{y:311})
 set('fair_ok',{y:311})
 button('fair_again','b_dark')
 button('fair_ok','b_gold',ink)

 // Leave the atlas, reins press scale, warning blink and draggable balance
 // indicator untouched. A paused field keeps the same backdrop and controls.
 for(const p of ['fair_ride_','chase_']){
  set(p+'pause_ink',{frame:'b_red'})
  set(p+'clock_ink',{frame:'b_dark'})
  set(p+'sand',{src:src('b-mine-clock')})
  set(p+'score_ink',{frame:'b_dark'})
 }
 set('chase_instruction_ink',{frame:'b_dark'})
 set('fair_ride_prompt',{frame:'b_dark'})
 set('fair_ride_rest',{frame:'',color:cream})
 button('fair_ride_continue','b_gold',ink)
 button('fair_ride_retire','b_dark')
 return layout
}
