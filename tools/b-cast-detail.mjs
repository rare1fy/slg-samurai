// Apply after b-cast-pass. Only the original screen controllers change the active state.
export function apply(layout){
 const nodes={}
 function index(n){
  if(n.id)nodes[n.id]=n
  if(!n.children)return
  n.children=n.children.filter(c=>!c.id.startsWith('b_detail_cast_'))
  n.children.forEach(index)
 }
 for(const [key,s] of Object.entries(layout.screens))if(/^(inn|warrant|fair)_/.test(key))index(s)
 const set=(id,props)=>Object.assign(nodes[id],props)
 const box=(id,x,y,w,h,props)=>set(id,{x,y,w,h,...props})
 const art=key=>{
  const src='assets/'+key+'.webp'
  layout.assets[src]??={density:3,mode:'smooth'}
  return src
 }
 const add=(parent,before,id,type,x,y,w,h,props)=>{
  const kids=nodes[parent].children
  const i=before?kids.findIndex(n=>n.id===before):kids.length
  if(i<0)throw Error('Cannot place '+id+' before '+before)
  kids.splice(i,0,{id:'b_detail_cast_'+id,type,x,y,w,h,...props})
 }
 const image=(parent,before,id,key,x,y,w,h,props)=>add(parent,before,id,'image',x,y,w,h,{src:art(key),fit:'stretch',...props})
 const text=(parent,before,id,value,x,y,w,h,size,props)=>add(parent,before,id,'text',x,y,w,h,{text:value,fontSize:12,displaySize:size,align:'center',valign:'center',color:'#352319',...props})
 const white='#fff3d6'
 // Recruitment and the signed card use the same live grade, including restored saves.
 for(const r of ['r','sr','ssr','ur'])for(const part of ['medal','quality','card'])art('b-'+part+'-'+r)
 set('inn_rarity',{visible:false})
 image('inn_character','inn_rarity','medal','b-medal-sr',171,348,70,37)
 image('inn_character','inn_warrior','halo','b-hero-disc',-3,23,418,418,{opacity:.87})
 box('inn_warrior',-57,-1,526,789,{src:art('hero-full-4')})
 box('b_cast_inn_character_shade',-6,230,424,256)
 set('b_cast_inn_character_sheet',{y:484})
 set('inn_full_name',{y:383,displaySize:42})
 set('inn_type',{y:431,displaySize:16})
 set('inn_pledge',{y:489,displaySize:14,scale:1})
 for(let i=0;i<3;i++){
  box('inn_skill'+i,91+87*i,535,56,56)
  box('inn_ability'+i,3,3,50,50)
  box('b_cast_inn_skill'+i+'_name',78+87*i,591,82,25,{displaySize:14,scale:1})
 }
 set('inn_recruit',{y:617,h:48,displaySize:21})
 box('inn_recruit_hint',276,641,48,48)
 // The guest is a direct invitation, without the tavern wallet, oath or nameplate.
 set('inn_violet',{fill:'#402440'})
 set('b_cast_inn_guest_bg',{opacity:.26,tint:'#bd85c0'})
 for(const k of ['ribbon','title','crest','role','oath','shade'])set('b_cast_inn_guest_'+k,{visible:false})
 box('b_cast_inn_guest_sun',184,-24,60,60,{tint:'#ffd4ff',opacity:.42})
 box('inn_guest_rays',-191,-125,794,794,{tint:'#f8caff',opacity:.68})
 set('inn_guest_glow',{tint:'#f4ceff',opacity:.72})
 box('inn_guest_pic',-12,54,460,460)
 set('b_cast_inn_guest_sheet',{y:478})
 set('inn_guest_ssr',{visible:false})
 image('inn_guest','inn_guest_name','guest_medal','b-medal-ssr',19,27,105,56)
 box('inn_guest_name',21,82,181,44,{align:'left',displaySize:26})
 box('inn_guest_class',19,126,46,46)
 for(let i=0;i<3;i++){
  box('inn_guest_skill'+i,96+77*i,441,66,66,{frame:'item_purple'})
  set('b_cast_inn_guest_skill'+i+'_name',{visible:false})
 }
 box('inn_guest_accept',110,546,192,54)

 // Return, assignment and two separate table greetings.
 image('inn_medal','b_cast_homecoming','home_disc','b-hero-disc',-2,-45,416,416)
 set('inn_title',{displaySize:36})
 set('inn_shop_name',{text:'掌柜派驻'})
 set('inn_building',{src:art('lantern'),x:12,y:72,w:30,h:30})
 text('inn_head','inn_level','tavern','赤松酒屋',42,66,66,41,13)
 box('inn_level',107,66,41,41)
 set('inn_state',{x:152,w:181})
 set('inn_offer',{text:'免费寻访',x:0,w:100,displaySize:14})
 set('inn_ready',{x:98,w:73,displaySize:14,scale:1})
 set('inn_seats',{scale:1,displaySize:17})
 image('inn_assigned',null,'assigned','b-gear-check',56,-4,22,22)
 box('inn_inventory',124,360,136,36)
 box('inn_slips',5,5,25,25)
 box('inn_tickets',28,0,103,36,{scale:1,displaySize:14})
 box('inn_tavern',5,334,374,32,{visible:true,text:'{v}',mock:{v:'“奉行大人，门外有位旧相识求见。”'},align:'center',outline:null,color:'#352319',fontSize:12,displaySize:15})
 set('inn_timer',{displaySize:14})
 set('inn_one',{displaySize:19})
 set('inn_two',{displaySize:19})
 box('inn_draw_hint',145,421,43,43)
 set('inn_rising',{src:art('b-power-frame')})
 image('inn_rise_banner','inn_rise','power','hero-sword',84,6,32,32)
 set('inn_rise',{x:113,w:190,scale:1,displaySize:16})
 image('inn_front','inn_face','card','b-card-sr',0,0,'fill','fill')
 box('inn_face',0,6,'fill',220,{src:art('b-bust-cut-4'),fit:'contain'})
 image('inn_front','inn_card_name','card_quality','b-quality-sr',6,7,52,28)
 set('inn_reverse',{frame:'b_seal'})
 image('inn_reverse','inn_seal','back_disc','b-hero-disc',0,58,'fill',115,{fit:'contain',opacity:.71})
 set('inn_seal',{y:90,h:50})

 // The posted target, completed stamps and holes are independent board layers.
 image('warrant_cap','warrant_left','clock','b-mine-clock',151,4,20,20)
 set('warrant_time',{displaySize:14})
 image('warrant_card0','warrant_card0_pin','focus','b-card-ur',-3,-3,130,200,{visible:false})
 image('warrant_card0','warrant_card0_pin','focus_paper','b-paper',1,1,122,192,{visible:false})
 for(let i=0;i<6;i++){
  set('warrant_card'+i+'_stamp',{displaySize:17,y:114,h:31})
  set('warrant_card'+i+'_name',{displaySize:15,scale:1})
 }
 for(let i=0;i<3;i++){
  set('warrant_hit'+i,{frame:''})
  set('warrant_hole'+i,{visible:false})
  image('warrant_hit'+i,null,'hole'+i,'crest',-3,-3,24,24,{tint:'#301c10'})
 }

 // Fair shop selection, quantity, reward and unspent points.
 set('b_cast_fair_info_mon',{src:art('book')})
 set('b_cast_fair_gift_mon',{src:art('b-icon-fan')})
 set('fair_balance',{x:208,w:166,displaySize:15})
 image('fair_shop_panel','fair_item0','ticket','hero-slips',220,63,25,25)
 for(let i=0;i<7;i++){
  set('fair_item'+i,{frame:''})
  set('b_cast_fair_item'+i+'_paper',{x:2,y:2,w:113,h:96,frame:''})
 }
 image('fair_detail','fair_product','detail_frame','b-item-purple',12,7,51,51)
 image('fair_detail','fair_product','detail_icon','book',15,10,45,45,{fit:'contain'})
 text('fair_detail','fair_product','detail_qty','{v}',18,34,42,23,14,{align:'right',color:white,outline:'#341a14'})
 box('fair_product',72,6,275,26,{align:'left',displaySize:17})
 box('fair_description',72,32,275,24,{align:'left',displaySize:13})
 set('fair_quantity',{displaySize:20})
 image('fair_range',null,'thumb','b-dot-ready',-12,8,25,25)
 set('fair_inspect',{frame:'item_purple'})
 box('fair_reward_icon',9,9,82,82)
 text('fair_inspect',null,'gift_qty','{v}',10,68,84,29,20,{align:'right',color:white,outline:'#341a14'})
 for(let i=0;i<5;i++)text('fair_cash_card','fair_claim','digit'+i,'{v}',61+46*i,4,43,57,32,{frame:'b_dark',color:white,mock:{v:'0'}})
 set('fair_digits',{visible:false})
 set('fair_goal',{displaySize:19,scale:1})
 set('fair_score_cap',{displaySize:15,scale:1})
 set('fair_preview_count',{displaySize:14})
 set('fair_points_label',{displaySize:17,scale:1})
 set('b_cast_result_land',{src:art('fair-0')})
 set('b_cast_result_shade',{h:116})
 set('fair_result_message',{displaySize:29})
 return layout
}
