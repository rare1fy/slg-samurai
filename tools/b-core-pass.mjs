// B boards 001–015, 053–058, 095–111, 151–153 and 184–201.
// Work with the live editor document. Update decoration without replacing event owners.
import {screens as mine} from './pxui/mine.mjs'
export function apply(layout){
 const range=/^(home|quest|mine|hero|ledger|misc|shared)_/
 const nodes=new Map()
 function index(n){
  if(n.id)nodes.set(n.id,n)
  n.children?.forEach(index)
  if(n.template)index(n.template)
 }
 for(const [k,v] of Object.entries(layout.screens))if(range.test(k))index(v)
 function get(id){if(!nodes.has(id))throw Error('B layer missing '+id);return nodes.get(id)}
 function set(id,attrs){const d=get(id);if(d._locked)return;Object.assign(d,attrs)}
 function place(parent,d,before){
  const children=layout.screens[parent]?.children??get(parent).children
  if(nodes.has(d.id)){set(d.id,d);return}
  const i=children.findIndex(n=>n.id===before)
  if(before&&i<0)throw Error(before)
  children.splice(i<0?children.length:i,0,d)
  index(d)
 }
 const pic=(id,key,x,y,w,h,extra={})=>({id,type:'image',src:'assets/'+key+'.webp',fit:'stretch',x,y,w,h,...extra})
 const panel=(id,x,y,w,h,fill)=>({id,type:'group',x,y,w,h,fill,children:[]})
 const word=(id,text,x,y,w,h,color)=>({id,type:'text',x,y,w,h,color,text,align:'center',valign:'center',fontSize:12})
 const cream='#fff4d9',ink='#39291c',pine='#235e4d',red='#9d301e',brown='#715033'
 const plain={color:ink,outline:''}
 const rule='#a678404f',paper='#fcf1d9'
 // Keep the editable chapter parts in sync with the dedicated chapter test harness.
 function updateMine(d){
  if(/^mine_(board_card|board_block|clock|expiry|disc_\d|mark_\d)$/.test(d.id||'')){
   const {children,...props}=d
   set(d.id,props)
  }
  d.children?.forEach(updateMine)
 }
 updateMine(mine.mine_board)
 for(const [i,n] of [133,176,156].entries())set('home_defense_hero'+i,{src:'assets/b-cast-'+n+'.webp'})
 // The guided chapter has a speaker chip, with the original book and action targets intact.
 place('home_quest_book',pic('home_quest_speaker_disc','seal-ivory',3,-5,58,58,{visible:false}),'home_quest_pic')
 for(const id of [155,162,173])delete layout.assets['assets/b-cast-'+id+'.webp']
 // 110, 111. Only the march drawer changes, no additional actions or slots.
 set('home_fold',{frame:'b_red'})
 set('home_add',{frame:'b_dark'})
 set('home_add_plus',{color:'#f9cf85',outline:''})
 for(const [id,node] of nodes){
  if(/^home_team_\d$/.test(id))set(id,{frame:'b_ivory'})
  if(/^home_team_\d_(title|time|ready)$/.test(id))set(id,{...plain,color:id.endsWith('ready')?pine:id.endsWith('time')?red:ink})
  if(/^home_(fold|add)_/.test(id))set(id,{outline:''})
  if(/^hero_(list|attr|rank|skill|awake)_back$/.test(id)&&node.type==='button')set(id,{label:'←'})
 }
 // The interior uses a chest for offline deposits and a scroll for the current assignment.
 for(const [id,key] of [['shift','b-icon-quest'],['chest','chest'],['goto','quest']]){
  set('home_'+id+'_pic',{src:'assets/'+key+'.webp',tint:'#ffffff',x:4,y:1,w:38,h:37})
  set('home_'+id+'_bg',{visible:false})
  place('home_'+id,pic('home_'+id+'_tag','b-tag',1,30,45,18))
  place('home_'+id,word('home_'+id+'_caption',({shift:'轮值',chest:'收益',goto:'任务'})[id],1,30,45,17,cream))
 }
 set('home_indoor',{layout:{dir:'column',gap:6}})
 set('home_hall_name',{outline:''})
 // 099. Keep the original clamping, close target and pointers for the five possible stars.
 set('hero_tip_dismiss',{fill:'#1c110a47'})
 set('hero_tip_card',{frame:'b_dark'})
 set('hero_tip_close',{frame:'b_red',outline:'',x:308,y:5,w:37,h:36})
 for(const id of ['hero_tip_rule','hero_tip_divider'])set(id,{fill:'#edcb844e'})
 // 103–109. The reel, changing offers and probabilities are live. The lower sheet
 // is anchored to the bottom so it survives safe area and tall-phone changes.
 set('hero_pub_head',{fill:'#29231f'})
 set('hero_pub_wallet',{fill:'#30251c'})
 set('hero_pub_deal',{x:9,y:52,h:65,frame:'b_red'})
 set('hero_pub_deal_title',{h:66,outline:''})
 set('hero_pub_lead',{x:-8,y:119,w:428,b:158})
 set('hero_pub_info',{y:126})
 set('hero_pub_box10',{y:207})
 set('hero_pub_box50',{y:288})
 set('hero_pub_shadow',{opacity:.42})
 set('hero_pub_light',{opacity:.72})
 set('hero_pub_base',{h:178,fill:paper})
 set('hero_pub_offer',{h:237})
 set('hero_pub_context_bg',{tint:'#221911ee'})
 set('hero_pub_free',{color:brown,outline:''})
 set('hero_pub_context_go',{frame:'b_pine'})
 set('hero_pub_tabs_bg',{y:181,h:56,fill:'#31251e'})
 set('hero_pub_tabs_edge',{y:180})
 for(const [i,s] of ['once','ten'].entries())set('hero_pub_'+s,{x:i?214:20,y:94,w:178,h:58,frame:i?'b_red':'b_pine',outline:''})
 for(let i=0;i<2;i++){
  set('hero_pub_pool_'+i,{x:i*206,y:182,w:206,h:55})
  set('hero_pub_pool_icon_'+i,{visible:false})
  set('hero_pub_pool_shade_'+i,{visible:false})
  set('hero_pub_pool_title_'+i,{x:4,y:0,w:198,h:55,outline:''})
 }
 place('hero_pub_offer',{...word('hero_pub_terms','{value}',0,151,412,27,brown),mock:{value:'每次招募可获得专属碎片'}})
 set('hero_dialog_dismiss',{fill:'#1d130cbd'})
 set('hero_dialog_box',{frame:'b_paper',x:18,w:376,h:493})
 place('hero_dialog_box',panel('hero_dialog_strip',4,4,368,50,'#28231e'),'hero_dialog_title')
 set('hero_dialog_title',{x:44,y:4,w:288,h:50,color:cream,outline:''})
 set('hero_dialog_close',{x:326,y:9,w:38,h:38,frame:'b_red',outline:''})
 set('hero_dialog_intro',plain)
 set('hero_dialog_note',{...plain,color:brown})
 set('hero_dialog_ok',{frame:'b_red',y:419,outline:''})
 set('hero_dialog_content',{y:65,x:19,h:344,layout:{dir:'column',gap:13,justify:'center',align:'center'}})
 for(const id of nodes.keys())if(/^hero_dialog_label_/.test(id))set(id,plain)
 // 184–185. Item art follows the selected reward, even when the player
 // presses a different item before the first tooltip has closed.
 set('prize_plate',{frame:'b_dark'})
 place('prize_card',pic('prize_art','wood',12,19,58,58,{fit:'contain'}))
 for(const key of ['title','content','count'])set('prize_'+key,{x:77,w:182,color:key==='title'?'#ffdf91':cream})
 set('notice_content',{frame:'b_dark',pad:[33,8],color:cream,outline:'',ay:'top',align:'center',y:68,mock:{message:'勾玉不足'}})
 // Thin gold separators from the original title strip, sized around each fixed heading.
 for(const [key,width] of [['ledger_box',372],['ledger_summary',310],['ledger_daily',310],['ledger_events',310],['misc_rank',376],['misc_afk',310],['misc_chat',310]]){
  const parent=key.startsWith('ledger')?key+'_head':key==='misc_rank'?'misc_rating':key
  const title=key+'_title'
  const y=key.startsWith('ledger')?6:9
  place(parent,pic(key+'_trim','b-heading',(412-width)/2,y,width,34),title)
  set(title,{x:51,w:310,outline:'',color:cream})
 }
 set('ledger_summary_title',{x:51,w:310})
 // 189–200. The summary uses the same harvest scene as the task register.
 set('ledger_summary_bg',{fill:paper})
 place('ledger_total',pic('ledger_summary_scene','b-harvest',0,46,412,116),'ledger_sum_0')
 for(let i=0;i<6;i++){
  set('ledger_sum_'+i,{x:21,y:164+i*59,w:370,h:59,frame:''})
  set('ledger_sum_icon_'+i,{x:10,y:7,w:45,h:45})
  set('ledger_sum_name_'+i,{x:76,h:59,...plain})
  set('ledger_sum_qty_'+i,{h:59,...plain})
  place('ledger_sum_'+i,panel('ledger_sum_rule_'+i,0,58,370,1,rule))
 }
 set('ledger_summary_energy',{y:534,...plain})
 set('ledger_summary_return',{frame:'b_red',outline:''})
 set('ledger_box_scene',{h:174})
 set('ledger_box_treasure',{y:112,h:150})
 place('ledger_box',panel('ledger_box_track',62,358,288,9,'#503d2d'),'ledger_box_state')
 place('ledger_box',panel('ledger_box_progress',62,358,0,9,pine),'ledger_box_state')
 set('ledger_box_state',{y:370,color:pine})
 set('ledger_box_rule',{y:414})
 set('ledger_box_reward',{y:414})
 set('ledger_box_pay',{y:463})
 set('ledger_box_return',{y:28})
 // 057,058. Behind the dynamic stats sit two separate paintings, matching their respective boards.
 for(const [k,key] of [['afk','cover-night'],['rank','b-quest-battle']]){
  set('misc_'+k+'_bg',{fill:paper})
  const before='misc_'+k+'_'+(k==='rank'?'star':'plaque')
  place('misc_'+(k==='rank'?'rating':'afk'),pic('misc_'+k+'_banner',key,0,51,412,k==='rank'?115:132),before)
  place('misc_'+(k==='rank'?'rating':'afk'),panel('misc_'+k+'_veil',0,51,412,k==='rank'?115:132,'#1f180d53'),before)
  set('misc_'+k+'_meter',{x:19,y:k==='rank'?146:139,w:180,h:6,fill:'#ecbf71',bg:'#231f18'})
 }
 set('misc_afk_plaque',{visible:false})
 set('misc_afk_chest',{visible:false})
 set('misc_afk_elapsed',{x:18,y:62,w:210,align:'left'})
 place('misc_afk',word('misc_afk_limit','最多累计 2 小时',13,149,126,24,cream))
 set('misc_afk_duration',{x:17,y:86,w:216,align:'left',color:'#ffe6ad'})
 set('misc_afk_output',{y:193})
 for(let i=0;i<5;i++){
  set('misc_afk_bg_'+i,{frame:'',y:33,h:1,fill:rule})
  set('misc_afk_line_'+i,{x:15,y:232+i*36,w:382})
 }
 place('misc_afk',panel('misc_afk_pay',16,423,380,86,'#ebd9b5'),'misc_afk_wait')
 set('misc_afk_wait',{y:448,w:124})
 for(let i=0;i<4;i++)set('misc_afk_item_'+i,{x:141+61*i,y:441})
 set('misc_afk_note',{y:519})
 set('misc_afk_see_bg',{frame:'b_dark'})
 set('misc_afk_claim_bg',{frame:'b_red'})
 set('misc_rank_go_bg',{frame:'b_red'})
 set('misc_rank_star',{visible:false})
 set('misc_rank_level',{x:18,y:62,w:233,color:cream,align:'left'})
 set('misc_rank_buff',{x:18,y:100,h:33,w:288,color:'#ffe297',align:'left'})
 for(let i=0;i<4;i++){
  set('misc_rank_card_'+i,{frame:'',fill:rule,y:102,h:1})
  set('misc_rank_icon_'+i,{x:15,y:21,w:54,h:54})
  set('misc_rank_name_'+i,{x:80,y:9})
  set('misc_rank_stat_'+i,{x:80,y:43,w:157})
  for(let j=0;j<3;j++)set('misc_rank_item_'+i+'_'+j,{x:222+j*55})
 }
 // 151–153 & 199. Keep the back event even when the popup uses an X.
 for(const [k,x] of [['dose',292],['supply',320]]){
  const id='misc_'+k+'_'
  set(id+'shade',{fill:'#1c120caa'})
  set(id+'back',{x,y:0,w:50,h:50})
  set(id+'arrow',{visible:false})
  place(id+'back',pic(id+'exit','b-red',5,7,38,36))
  place(id+'back',{...word(id+'cross','×',5,6,38,37,cream),fontSize:24})
 }
 set('misc_dose_submit_bg',{frame:'b_red'})
 for(const k of ['less','more'])set('misc_dose_'+k+'_bg',{frame:'b_dark'})
 set('misc_dose_bar',{fill:'#38715a',bg:'#4c3c2d'})
 set('misc_dose_input_bg',{frame:'b_row'})
 set('misc_dose_input_label',plain)
 set('misc_supply_check',{frame:'b_dark'})
 set('misc_supply',{h:338})
 set('misc_supply_panel',{h:338})
 set('misc_supply_mute',{y:205})
 set('misc_supply_secondary',{y:268})
 set('misc_supply_go',{y:268})
 set('misc_supply_mark',{color:'#c3ecb9'})
 for(let i=0;i<6;i++)set('misc_supply_row_'+i,{frame:'',fill:rule,y:42,h:1})
 // 201. Sender alignment and text bubble widths are bound by misc.ts.
 set('misc_chat_bg',{fill:paper})
 set('misc_chat_plate',{frame:'',fill:'#e6d5b2'})
 set('misc_send_bg',{frame:'b_red'})
 set('misc_chat_mat',{frame:'b_row'})
 set('misc_chat_text',plain)
 for(let i=0;i<55;i++){
  set('misc_chat_card_'+i,{x:7,y:24,w:348,h:54,frame:'b_row'})
  set('misc_sender_'+i,{color:brown})
  set('misc_body_'+i,{x:18,y:25,w:326,...plain})
 }
 for(const [id,d] of nodes){
  if(id.startsWith('misc_')&&d.type==='text'){
   if(['#16283e','#192f4a'].includes(d.color))set(id,plain)
   if(/_(title|label|heading)$/.test(id))set(id,{outline:''})
  }
 }
}

