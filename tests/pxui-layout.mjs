import fs from 'node:fs'
import assert from 'node:assert/strict'
const layout=JSON.parse(fs.readFileSync('ui/layout.json','utf8'))
const ids=new Map()
const controls=new Map()
const verify=(entry,screen)=>{
 assert.ok(!ids.has(entry.id), '布局节点重复 '+entry.id+' in '+ids.get(entry.id)+' and '+screen)
 ids.set(entry.id,screen)
 controls.set(entry.id,entry)
 if(entry.src)assert.ok(layout.assets[entry.src],entry.src)
 if(entry.icon)assert.ok(layout.assets[entry.icon],entry.id+' icon '+entry.icon)
 for(const s of [entry.text,entry.label,entry.sub,...Object.values(entry.mock||{})]){
  if(typeof s!=='string')continue
  for(const [,src] of s.matchAll(/\[i=([^\]]+)\]/gu))assert.ok(layout.assets[src],entry.id+' inline '+src)
 }
 if(entry.fontSize)assert.ok([12,24,36,48].includes(entry.fontSize),entry.id)
 if(entry.frame)assert.ok(layout.theme.frames[entry.frame],entry.frame)
 if(entry.template)verify(entry.template,screen)
 entry.children?.forEach(n=>verify(n,screen))
}
for(const [screen,data] of Object.entries(layout.screens))data.children.forEach(node=>verify(node,screen))
for(const id of ['home_quest_check','home_fold_arrow','home_drawer_arrow','hero_rank_arrow_0','ledger_bag_info_0_arrow_0','quest_entry_arrow','world_search_site_0_check']){
 const entry=controls.get(id)
 assert.equal(entry?.type,'image',id)
 assert.ok(entry.src,id)
}
for(const id of ['fair_info_back','quest_order_close','study_info_close','hero_tip_close']){
 const entry=controls.get(id)
 assert.equal(entry?.type,'button',id)
 assert.equal(entry.icon,'assets/mono-cross.webp',id)
}
for(const f of Object.values(layout.theme.frames))if(f.src)assert.ok(layout.assets[f.src],f.src)
for(const path of Object.keys(layout.assets))assert.ok(fs.existsSync('ui/'+path),path)
for(const id of ['home_research','home_hero','home_to_world','ledger_queue_list','building_arc_5_item_4','study_class_0','misc_supply_go','ceremony_reward_next','hero_list_recruit'])assert.ok(ids.has(id),'缺少 '+id)
console.log('pxui',Object.keys(layout.screens).length,'screens',ids.size,'unique nodes',Object.keys(layout.assets).length,'assets')
