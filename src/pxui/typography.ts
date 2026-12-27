// The art board uses a calligraphic face for navigation, never for resource counters.
// Text styles do not alter the editor's grid, hit targets or text wrapping.
export type Face='kai'|'song'|'body'|'digits'|'strong'|'status'
type TextNode={id:string,type:string,fontSize?:number,displaySize?:number}
type Style={face:Face,size?:number,plain?:boolean,bold?:boolean}
const styles={
 title:{face:'kai'},body:{face:'body'},print:{face:'song'},
 nav:{face:'kai',size:14,plain:true},footer:{face:'kai',size:20,plain:true},
 objective:{face:'kai',size:19},headline:{face:'kai',size:27},
 chapter:{face:'kai',size:31},section:{face:'song',size:16},
 reward:{face:'kai',size:16},goal:{face:'body',size:16},row:{face:'body',size:14},
 value:{face:'body',size:15},action:{face:'kai',size:21,plain:true},
} satisfies Record<string,Style>

function choose(d:TextNode):Style{
 const id=d.id
 if(/^profile_(role_(profile|shield|look)|option_\d+|switch)$/.test(id))return {face:'kai',plain:true}
 if(id==='notice_content')return {face:'body',size:15,bold:true,plain:true}
 if(id==='prize_title'||/^home_(shift|chest|goto)_caption$/.test(id))return {face:'kai',size:id==='prize_title'?16:14,plain:true}
 if(id==='home_hall_name')return {face:'kai',size:18,plain:true}
 if(/^misc_(dose_heading|supply_title)$/.test(id)||id==='hero_dialog_title')return {face:'kai',size:22,plain:true}
 if(/^misc_(afk|rank|chat)_title$/.test(id)||id==='ledger_summary_title')return {face:'kai',size:26,plain:true}
 if(/^misc_(afk_(room|bill)_|body_|supply_(name|qty)_|dose_cost|supply_skip|chat_text)/.test(id))return styles.row
 if(/^misc_(rank_name_|afk_output|afk_wait)/.test(id))return {face:'body',bold:true,size:17}
 if(/^misc_.*_label$/.test(id))return {face:'kai',size:20,plain:true}
 if(/^misc_(rank_buff|afk_duration)$/.test(id))return {face:'body',size:23,bold:true}
 if(/^misc_(rank_level|dose_energy)$/.test(id))return {face:'body',size:17,bold:true}
 if(/^ledger_sum_(name|qty)_/.test(id))return {face:'body',size:18,bold:true}
 if(id==='ledger_summary_return'||id==='hero_dialog_ok')return styles.action
 if(/^hero_(dialog_label_|tip_description|tip_gate|pub_terms|pub_free|pub_tickets|pub_jade|pub_note)/.test(id))return {face:'body',size:14,plain:true}
 if(/^hero_pub_(pool_title_[01]|deal_title|once|ten)$/.test(id))return {face:'kai',size:19,plain:true}
 if(/^hero_(pub_title|tip_heading)$/.test(id))return {face:'kai',size:22,plain:true}
 if(/^home_(defense|pursuit)_time$/.test(id))return {face:'body',size:15}
 if(id==='home_power_value')return {face:'body',size:16}
 if(/^home_(food|wood|iron|coin|gem)_value$/.test(id))return styles.row
 if(/^home_msg_\d+_name$/.test(id))return {face:'kai',size:12,plain:true}
 if(/^hero_list_filter_label_\d$/.test(id)||/^ledger_(caption|topic)_\d$/.test(id))return {face:'body',size:15,plain:true}
 if(/^hero_list_card_\d_status$/.test(id))return {face:'song',size:14}
 if(id==='hero_list_owned')return styles.value
 if(/^hero_(attr|rank|skill|awake)_/.test(id)){
  const key=id.replace(/^hero_\w+?_/, '')
  if(key==='name')return styles.headline
  if(/^(stat_value_\d+|next_\d+|strength)$/.test(key))return {face:'body',size:19}
  if(/^(progress|level)$/.test(key))return styles.goal
  if(/^tab_\d+$/.test(key))return {face:'body',size:16,plain:true}
  if(key==='heading')return {face:'song',size:20}
  if(/^(main|train|mixed|star)$/.test(key))return {face:'kai',plain:true}
  if(key==='drill')return styles.nav
 }
 if(/^ledger_(main|today_title)$/.test(id))return {face:'body',size:16,plain:true}
 if(/^ledger_(q_\d+_label|q_\d+_chevron|score|stop_\d+_score)$/.test(id))return styles.reward
 if(/^ledger_(q_\d+_title|clock)$/.test(id))return styles.row
 if(/^ledger_event_\d+_name$/.test(id))return {face:'song',size:18}
 if(id==='ledger_box_reward')return styles.section
 if(id==='ledger_box_state')return styles.value
 if(id==='ledger_box_target')return styles.headline
 if(id==='ledger_box_return')return styles.action
 if(/^ledger_duty_\d+_title$/.test(id))return styles.section
 if(/^ledger_duty_\d+_(go|take)$/.test(id))return {face:'kai',size:17,plain:true}
 if(id==='study_list_title')return styles.headline
 if(/^study_class_\d+_name$/.test(id))return styles.section
 if(/^study_(list_queue_\d+_(name|slot|time)|class_\d+_busy)$/.test(id))return styles.value
 if(/^study_list_queue_\d+_button$/.test(id))return {face:'kai',size:16,plain:true}
 if(/^hero_list_(heading|recruit)$|^ledger_bag_title$/.test(id))return {face:'kai',size:id.endsWith('recruit')?20:25,plain:true}
 if(/^ledger_(total|replenish)$/.test(id))return {face:'kai',size:16,plain:true}
 if(/^ledger_(wallet_\d|energy|item_\d+_qty)$/.test(id))return styles.row
 if(id.startsWith('quest_')){
  const k=id.slice(6)
  if(/^(book_title|order_title|wanted_title|post_name)$/.test(k))return styles.headline
  if(k==='chapter_name')return styles.chapter
  if(k==='merit_title')return {face:'kai',size:44}
  if(/^(deed|post_target|wanted_\d+_title)$/.test(k))return styles.objective
  if(/^(entry_name|active_name|name|contents|wanted_\d+_name|tip|collect_label)$/.test(k))return styles.reward
  if(/^(wanted_reward|warrant|issuer|recipient)$/.test(k))return styles.section
  if(/^(tab_title|daily|overall|number|tally_value|order_result|caught|reward_count)$/.test(k))return styles.row
  if(d.type==='button'&&!k.endsWith('close'))return {face:'kai',size:16,plain:true}
 }
 if(id==='mine_by')return styles.footer
 if(id==='mine_accept')return styles.action
 if(id==='mine_expiry')return {face:'kai',size:17}
 if(/^mine_(desk_hint|home_name)$/.test(id))return styles.reward
 if(/^mine_(order_name|skip)$/.test(id))return styles.nav
 if(id==='mine_enlist_name')return {face:'kai',size:38}
 if(/^mine_(enlist_title|amount_\d+)$/.test(id))return {face:'body',size:13}
 if(/^mine_enlist_skill_label_/.test(id))return {face:'kai',size:15}
 if(/^mine_(enlist|objective_text)$/.test(id))return {face:'kai',size:18}
 if(id==='mine_caption')return {face:'song',size:34}
 if(id==='mine_seconds')return styles.goal
 if(/^home_msg_\d+_text$/.test(id))return styles.print
 if(/^home_quest_(text|short|done)$/.test(id))return styles.objective
 if(/^home_(hero|to_city|to_world|return)_name$/.test(id))return styles.footer
 if(/^home_(gift|lantern|wanted|siege|alliance|mail|bag|office|star)_name$/.test(id))return styles.nav
 if(/^home_\w+_name$/.test(id))return styles.title
 if(id==='mine_title')return {face:'kai',size:34}
 if(id==='mine_gifts_title')return styles.reward
 if(/^mine_goal_/.test(id))return {face:'body',size:15,bold:true}
 if(/^mine_mark_/.test(id))return {face:'status',size:14,plain:true}
 if(id==='world_duty_label'||id==='building_banner_name')return styles.print
 if(/^world_duty_\w+_(key|val)$/.test(id))return styles.row
 if(/^building_(effects|conditions)_title$/.test(id))return styles.section
 if(/^building_(gain|need)_\d+_title$/.test(id)||/^building_info_\d+_key$/.test(id))return styles.row
 if(/^building_(gain_\d+_(old|next)|need_\d+_qty|info_\d+_value|status)$/.test(id))return styles.value
 if(/^building_arc_\d+_(castle_name|site_name|caption|item_\d+_text)$/.test(id))return styles.reward
 if(/^building_(name|service_heading|dispatch_name)$/.test(id))return styles.headline
 if(/^building_(submit_(title|single)|service_go)$/.test(id))return styles.action
 if(/^warrant_card\d+_(stamp|name)$/.test(id))return styles.print
 if(/^warrant_card\d+_title$/.test(id))return styles.title
 if(/^(mine|warrant)_(accept|claim|trial|quote|speaker|by)$/.test(id))return styles.title
 if(d.type==='button'||/_(heading|title|name|caption|alias|stamp|speaker|quote)$/.test(id))return styles.title
 return styles.body
}

const roles=new WeakMap<TextNode,Style>()
export function textStyle(d:TextNode){
 let style=roles.get(d)
 if(!style){
  style=choose(d)
  if(d.displaySize)style={...style,size:d.displaySize}
  roles.set(d,style)
 }
 return style
}

export function fontCSS(face:Face,size:number){
 if(face==='status')return '900 '+size+'px "Arial Black", Arial, "Segoe UI Symbol", sans-serif'
 if(face==='strong')return '700 '+size+'px "Akamatsu Sans", sans-serif'
 if(face==='digits')return '700 '+size+'px Arial, "Akamatsu Sans", sans-serif'
 if(face==='kai')return '800 '+size+'px "West Gate Kai", KaiTi, STKaiti, serif'
 if(face==='song')return '650 '+size+'px "Akamatsu Song", "Songti SC", SimSun, serif'
 return '600 '+size+'px "Akamatsu Sans", "Microsoft YaHei", "PingFang SC", sans-serif'
}

// Loading CSS alone cannot invalidate pixels already uploaded to the WebGL atlas.
export async function loadGameFonts(){
 if(!document.fonts)return
 await Promise.all((['kai','song','body','strong'] as const).map(async face=>{
  try{
   const fonts=await document.fonts.load(fontCSS(face,24),'天守阁')
   if(!fonts.length)console.warn('界面字体未注册',face)
  }catch(error){console.warn('界面字体加载失败',face,error)}
 }))
}
