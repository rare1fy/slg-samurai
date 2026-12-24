// Standalone mock values. An optional local adapter checks project data in the design workspace.
import fs from 'node:fs'
const row=(label,h=17)=>({label,h})
const col=(names)=>({x:3,y:43,ax:'right',w:44,layout:{gap:2},children:names.map(v=>row(v))})
const model={
  hud_top_group:{x:3,y:3,r:3,layout:{gap:2},children:[row('',20),row('',16)]},
  hud_queues_box:{x:3,y:43,w:128,children:[{preview:2,template:{h:20},layout:{gap:2}}]},
  hud_shortcuts:col(['任务','邮件','聊天','背包','排行','收资','更多']),
  hud_shortcuts_world:col(['搜索','行军','集结','战报','邮件','聊天','更多']),
  hud_btn_quest_guide:{x:3,y:28,r:3,ay:'bottom',h:22},
  hud_bottom_nav:{x:3,y:3,r:3,ay:'bottom',h:23,children:['主城','英雄','诊所','地图','联盟'].map(k=>row(k,23))}
}
const local=fs.existsSync(new URL('./verify.local.mjs',import.meta.url))&&fs.existsSync(new URL('../../../slg/public/data/x21-compiled.json',import.meta.url))
 ?await import('./verify.local.mjs'):null
export const hud=local?.hud??model
export const vw=local?.vw??824,vh=local?.vh??1464
export const stages=local?.stages??[{out:false,hero:false},{out:true,hero:false}]
export const manifest=local?.manifest??{}
export const scLabel=local?.scLabel??{hud_nav_hero:'英雄',hud_nav_alliance:'联盟',hud_sc_mail:'邮件',hud_sc_bag:'背包'}
