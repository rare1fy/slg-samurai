// Shared controls on both the authored screens and the editor's proposals.
// Keep the original box, key and pointer behaviour. Only change its artwork.
export function applyControlArt(screens){
 const marks={'✓':'b-gear-check','↑':'mono-upgrade','›':'mono-forward','→':'mono-forward','»':'mono-forward','‹':'mono-back','◆':'mono-star'}
 const inline=s=>s.replace(/[✓↑›→»‹◆]/gu,ch=>'[i=assets/'+marks[ch]+'.webp]')
 function visit(d){
  if(d.template)visit(d.template)
  d.children?.forEach(visit)
  const {id,color}=d
  if(d.type==='button'&&(d.label==='×'||d.mock?.v==='×')){
   Object.assign(d,{label:'',icon:'assets/mono-cross.webp',iconSize:18})
   delete d.mock
   return
  }
  function art(name,size,tint){
   const x=Math.max(0,Math.floor((d.w-size)/2)),y=Math.max(0,Math.floor((d.h-size)/2))
   for(const k of ['text','icon','fontSize','displaySize','mock','color','align','valign','outline','outlineW','tint'])delete d[k]
   Object.assign(d,{type:'image',src:'assets/'+name+'.webp',fit:'contain'})
   if(x||y)d.pad=[x,y]
   if(tint)d.tint=tint
  }
  if(d.type==='text'&&d.text==='×')art('mono-cross',18,color)
  else if(d.type==='text'&&d.text==='◆')art('b-states-crest',13,color)
  if(typeof d.label==='string')d.label=inline(d.label)
  if(d.type!=='text'&&d.type!=='icon')return
  if(/^(?:home_quest_check|building_need_\d+_check|field_brief_check_\d+|world_search_site_\d+_check|misc_supply_mark)$/.test(id)){
   art('b-gear-check',id.startsWith('world_')?25:id.startsWith('field_')?22:20)
  }else if(/^(?:building_post_\d+_plus|home_add_plus|inn_add\d+)$/.test(id)){
   art('b-gear-add',id==='home_add_plus'?20:32)
  }else if(/^(?:home_drawer_arrow|home_fold_closed|building_worker_\d+_arrow|profile_role_\w+_next|quest_entry_arrow|training_drills_care_more|world_search_site_\d+_arrow)$/.test(id)){
   art('mono-forward',id.startsWith('home_')?18:24,color)
  }else if(/^(?:building_gain_\d+_arrow|hero_(?:rank|awake)_arrow_\d+|ceremony_built_arrow_\d+|road_profile_arrow\d+)$/.test(id)){
   art('mono-forward',23,color)
  }else if(/^ledger_bag_info_\d+_arrow_\d+$/.test(id)){
   art('b-states-pointer',24)
   d.flipY=true
  }else if(/^ledger_q_\d+_chevron$/.test(id)){
   art('b-mine-arrow',18)
  }else if(id==='ledger_shut_dir')art('mono-back',26,color)
  else if(id==='warrant_next'||id==='road_target_arrow')art('b-mine-arrow',16)
  else if(id==='home_fold_arrow'||id==='road_deploy_more')art('b-states-pointer',16)
  if(typeof d.text==='string')d.text=inline(d.text)
  if(typeof d.mock?.v==='string')d.mock.v=inline(d.mock.v)
 }
 for(const screen of Object.values(screens))screen.children.forEach(visit)
}
