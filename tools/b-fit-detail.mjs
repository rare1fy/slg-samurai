// Static viewport corrections, applied after the themed screen passes.
export function apply(layout){
 const byId=new Map()
 function index(n){
  if(n.id)byId.set(n.id,n)
  n.children?.forEach(index)
 }
 Object.values(layout.screens).forEach(index)
 const set=(id,props)=>Object.assign(byId.get(id),props)
 // A backdrop owns its visible extent only, even when its tap dismisses a modal.
 for(const id of ['prize_clear','misc_dose_shade','misc_chat_bg','misc_afk_bg','misc_rank_bg','misc_supply_shade'])set(id,{h:'fill'})
 // Stop on a complete row at rest. The drag handlers read these same heights
 // to determine the final reachable offset.
 set('ledger_drawer',{h:674})
 set('ledger_queue_view',{h:654})
 set('ledger_shut',{y:301})
 for(let i=0;i<6;i++){
  set('ledger_duty_'+i,{h:84})
  set('ledger_duty_'+i+'_strip',{y:83})
  set('ledger_event_'+i,{y:161+i*86,h:86})
  set('ledger_event_'+i+'_rule',{y:85})
  for(let j=0;j<4;j++)set('ledger_event_'+i+'_prize_'+j,{y:48})
 }
 set('ledger_daily_view',{h:5*byId.get('ledger_duty_0').h})
 set('profile_mail_scene',{h:80})
 set('profile_mail_clip',{y:146,w:396,h:7*byId.get('profile_mail_0').h})
 set('building_catalog_pages',{h:568})
 for(let i=0;i<12;i++)set('building_lot_'+i,{y:4+188*Math.floor(i/3)})
 // The study dock ends at y=200. Scale paths and subjects as a unit to keep
 // the last tier inside a 681-unit short screen, and center on taller phones.
 for(const id of byId.keys())if(/^study_branch_\d+$/.test(id))set(id,{ay:'center',y:85,scale:.95,pivot:[.5,0]})
 // Last cargo row, previous/next page and the return command have separate bands.
 for(let i=0;i<5;i++)set('field_record_'+i,{y:113+i*91})
 set('field_history_pager',{y:71})
 set('field_history_go',{y:9})
 for(const key of ['secret','treasure']){
  for(let i=0;i<4;i++){
   const row='field_'+key+'_row_'+i
   set(row,{y:237+94*i,h:92})
   set(row+'_line',{y:93})
  }
 }
 set('field_secret_go',{y:8})
 set('field_treasure_pager',{y:10})
 // Position labels below the three radar icons. The battle shortcut is
 // conditional, so the count must travel with the treasure button.
 set('field_radar_actions',{y:565,h:52})
 set('field_radar_go',{y:7})
 for(const key of ['battle','treasures','archive']){
  set('field_'+key,{h:52,pad:[0,34,0,0],displaySize:14})
  set('field_'+key+'_art',{x:43,w:34,h:34})
 }
 const radar=layout.screens.field_radar
 const badge=byId.get('field_radar_count')
 if(radar.children.includes(badge)){
  radar.children.splice(radar.children.indexOf(badge),1)
  byId.get('field_treasures').children.push(badge)
 }
 set('field_radar_count',{x:74,y:0})
 // Runtime supplies numbers only. Reserve a fixed gap before the jade icon.
 set('hero_pub_tickets',{w:38,mock:{value:'10'}})
 set('hero_pub_jade',{w:46,mock:{value:'55'}})
 // The default review page is the first draw. bindInn toggles the states at
 // runtime, while standalone layout previews have no controller to hide them.
 for(const id of ['inn_close_hint','inn_exit_hint','inn_turn','inn_turn_hint','inn_rise_banner'])set(id,{visible:false})
 set('inn_one',{x:20,mock:{label:'免费寻访',sub:''}})
 set('inn_two',{x:198,frame:'b_dark'})
 set('inn_draw_buttons',{y:398})
 return layout
}
