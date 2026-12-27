import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
export const out='浮世朱印/'
export const parts=['port','warrants','records','story','govern','hero','inn','road','world','fair','ledger','profile']
const read=f=>fs.readFileSync(f,'utf8')
const groups=['城下町','限时任务','悬赏追缉','主线任务','营造与职人','奉行所经营','剧情与审案','初访赤松酒屋','家臣与酒屋','世界与行军','出阵与战后寻访','贸易与情报','训练与疗伤','学问所','骑马祭与追逃','战报与礼赏','日常与背包','奉行档案与同盟']
groups.push('天守阁操作分支','出阵目标','主城入口切换','猎户与悬赏令')
const data=parts.flatMap(m=>JSON.parse(read('_qa/'+m+'-list.json')))
for(const row of data){
 if(row.id==='b_inn_hunter')row.name='酒屋通用版式 · 甚六试排'
 if(row.group==='领地事务')row.group='奉行档案与同盟'
 if(['b_story_mine_hall','b_story_prison','b_story_mine_desk','b_story_mine_return'].includes(row.id))row.group='奉行所经营'
 if(row.id==='b_story_mine_board')row.group='限时任务'
 if(row.id==='b_story_rewards')row.group='限时任务'
 if(row.id==='b_world_battle')row.group='出阵与战后寻访'
 if(!groups.includes(row.group))throw Error('unknown group '+row.group)
}
const order='b_notice_first b_story_mine_board b_story_rewards b_notice_chapter b_notice_focus b_notice_claim b_notice_wanted b_records_book b_records_contents b_records_contents2 b_records_contents3 b_story_prison b_story_mine_desk b_story_mine_hall b_story_mine_return'.split(' ')
const weight=a=>order.includes(a.id)?order.indexOf(a.id):-1+100
export const rows=groups.flatMap(g=>data.filter(x=>x.group===g).sort((a,b)=>weight(a)-weight(b)))
rows.forEach((x,i)=>{x.no=String(i+1).padStart(3,'0')})
export const picks='city notice_focus notice_chapter warrant_notice drag wheel govern_upgrade_0 records_book story_prison notice_claim ledger_daily hero_list road_deploy world_home_squads world_study_list fair_main'.split(' ').map(t=>'b_'+t)
export const slides=[
 ['主城与营造',['city','drag','wheel','govern_upgrade_0']],
 ['天守阁操作',['early','guide117','quick117','built']],
 ['建筑轮盘',['one','wheel','speed','cap']],
 ['限时任务',['notice_chapter','notice_focus','notice_claim','notice_wanted']],
 ['左上入口切换',['city','notice_focus','notice_wanted','notice_late']],
 ['剧情与出阵',['story_ronin_entry','story_post','story_range','road_target']],
 ['酒屋与猎户',['inn_join','inn_signed','inn_hunter_guest','inn_warrant']],
 ['悬赏追缉',['warrant_speech','warrant_notice','warrant_claim','warrant_trial']],
 ['奉行所与主线',['story_prison','records_book','warrant_emergency','warrant_merit']],
 ['主城精选',['city','notice_focus','notice_chapter','warrant_notice']],
 ['家臣与经营',['hero_list','hero_attr','world_study_list','ledger_daily']],
 ['出阵与剧情',['story_mine_dialog','story_defense','story_escort','world_home_squads']]
]
export function validate(){
 const seen=new Set(rows.flatMap(r=>r.covers)),files=fs.readdirSync(out+'原图'),layout=Object.keys(JSON.parse(read('../../ui/layout.json')).screens)
 const errors=[]
 for(const r of rows){
   const path=out+'原图/'+r.id+'.png'
   const bytes=fs.readFileSync(path)
   if(bytes.readUInt32BE(16)!==1236||bytes.readUInt32BE(20)!==2196||!fs.existsSync('thumbs/'+r.id+'.jpg'))errors.push(path)
 }
 const warnings=parts.flatMap(m=>JSON.parse(read('_qa/'+m+'.json')))
 const ids=new Set(rows.map(x=>x.id))
 const summary={images:ids.size,renderCount:rows.length,files:files.length,layout:layout.length,missing:layout.filter(v=>!seen.has(v)),extra:[...seen].filter(v=>!layout.includes(v)),warnings,errors,groups:groups.length}
 if(summary.images!==rows.length||files.length!==rows.length||summary.missing.length||summary.errors.length||summary.extra.length||warnings.length)throw Error(JSON.stringify(summary).slice(0,1200))
 fs.writeFileSync('_qa/B-final.json',JSON.stringify(summary,null,2))
 console.log(summary)
 return summary
}
