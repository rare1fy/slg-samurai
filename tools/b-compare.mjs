// Side-by-side review of the production renderer. Do not package the gallery in the player.
import {copyFileSync,existsSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
const root='art/edo-ui/experience/b-full'
mkdirSync(root,{recursive:true})
const read=p=>readFileSync(p,'utf8')
const layout=JSON.parse(read('ui/layout.json'))
const boards=JSON.parse(read('art/ui-review/浮世朱印/界面映射.json')).screens
const variants={warrant_board:'b_warrant_poster',home_world:'b_world_home_squads',home_defense:'b_notice_focus',home_pursuit:'b_notice_wanted',mine_field:'b_story_mine_repair',mine_board:'b_notice_chapter',home_hall:'b_story_mine_hall',mine_return:'b_story_mine_return',hero_dialog:'b_hero_dialog',shared_notice:'b_story_notice',fair_chase:'b_fair_chase',fair_ride:'b_fair_race'}
const shots={ceremony_win:'report/4-win',building_roster:'play/roster',home_defense:'timed/01-entrance',mine_board:'marks/412'}
const clicked={city:'home_city',hero:'hero_list',attr:'hero_attr',rank:'hero_rank',skill:'hero_skill',pub:'hero_pub',item:'shared_prize',bag:'ledger_bag',daily:'ledger_daily',events:'ledger_events',box:'ledger_box',queues:'ledger_queues',quests:'quest_book',dose:'misc_dose',exchange:'misc_supply',trade:'field_trade',secret:'field_secret',radar:'field_radar',world:'home_world',search:'world_search',catalog:'building_catalog',wheel:'building_wheel',up:'building_upgrade',study:'study_list',tree:'study_tree',research:'study_info',reward:'ceremony_reward'}
for(const [file,key] of Object.entries(clicked))shots[key]='play/'+file
mkdirSync(root+'/实测',{recursive:true})
for(const [key,src] of Object.entries(shots)){
 const path='.local/ui-full/'+src+'.png'
 if(existsSync(path))copyFileSync(path,root+'/实测/'+key+'.png')
}
const groups={home:'主城',building:'建筑',hero:'家臣',mine:'铁山与限时',ledger:'日常与背包',study:'学问所',shared:'提示',misc:'领地',quest:'任务',world:'城外',field:'城外行动',ceremony:'结算',road:'出阵',inn:'酒屋',fair:'骑马祭',profile:'个人与同盟',training:'训练',warrant:'悬赏'}
const names={}
const section=read('src/pxui/runtime.ts').split('const names:Record<string,string>={').pop().split('for(const [area,pairs]')[0]
for(const m of section.matchAll(/(\w+):'([^']+)'/g)){
 const a=m[2].split(' ')
 for(let i=0;i<a.length;i+=2)names[m[1]+'_'+a[i]]=a[i+1]
}
const source=read('ui/layout.json'),hash=createHash('sha256').update(source).digest('hex')
const data=Object.entries(layout.screens).map(([id,screen])=>{
 const refs=boards.filter(x=>x.covers.includes(id)||x.id===variants[id])
 if(variants[id])refs.sort((a,b)=>Number(b.id===variants[id])-Number(a.id===variants[id]))
 const assets=new Set(),actions=[],frames=new Set()
 function visit(n){
  if(n.src)assets.add(n.src)
  if(n.frame){assets.add(layout.theme.frames[n.frame].src);frames.add(n.frame)}
  if(n.act)actions.push(n.id)
  n.children?.forEach(visit)
  if(n.template)visit(n.template)
 }
 visit(screen)
 const state = ref => {
  const file='../b-quality/live/'+ref.id.replace(/^b_/,'')+'.png'
  return existsSync(root+'/'+file)?file:undefined
 }
 const shot=shots[id]&&'实测/'+id+'.png',live=!!shot&&existsSync(root+'/'+shot)
 const path=refs.length&&state(refs[0])|| (live?shot:'screens/'+id+'.jpg')
 const notes=refs.map(r=>({no:r.no,name:r.name,id:r.id,capture:state(r)})).filter(r=>existsSync('art/ui-review/thumbs/'+r.id+'.jpg'))
 if(id==='hero_rank')for(const [file,label] of [
  ['step_0','未点亮'],['step_1','第一瓣'],['step_2','第二瓣'],['step_3','第三瓣'],['step_4','第四瓣'],['step_5','合成五星'],['red_1','红星第一瓣'],['red_4','红星第四瓣'],['full','十星已满']
 ]){
  const capture='../b-quality/steps/hero_'+file+'.png'
  if(existsSync(root+'/'+capture))notes.push({id:'b_hero_rank',no:'098',name:label,capture,series:true})
 }
 for(const [board,all] of [
  ['road_rank',Array.from({length:7},(_,k)=>[k,k===0?'未点亮':k===6?'点亮星心 · 晋升一星':'第'+k+'瓣'])],
  ['road_profile',[['hunter','山冈甚六'],['aya','关口绫'],['swordsman','黑濑重信']]],
  ['road_team',[['team_half','名册 · 三瓣'],['filter_1','前排'],['filter_2','后排']]],
  ['road_skill',[['skill_locked','未解锁'],['skill_2','修习后']]],
  ['hero_list',[[1,'前卫'],[2,'远攻'],[3,'医治']].map(([j,label])=>['filter_'+j,label])],
 ]){
  const ref=notes.find(x=>x.id==='b_'+board)
  if(!ref)continue
  for(const [file,label] of all){
   const capture='../b-quality/steps/'+board.split('_')[0]+'_'+file+'.png'
   if(existsSync(root+'/'+capture))notes.push({...ref,name:label,capture,series:board==='road_rank'})
  }
 }
 if(!existsSync(root+'/'+path))throw Error('Missing capture '+id)
 return {id,name:names[id]||id,group:groups[id.split('_')[0]],notes,path,live:live||!!notes[0]?.capture,assets:Array.from(assets,k=>k.slice(7)),frames:Array.from(frames),actions}
})
const dir='../art/edo-ui/experience/b-full/'
const pxuiCount=data.length
const cases={writ:'writ-poster',likeness:'aya-match',report:'report',marks:'marks',cuffs:'cuffs',range:'range',wash:'wash',scroll:'scroll',dust:'dust',prints:'prints',wolf:'wolf'}
for(const [id,file] of Object.entries(cases)){
 const board=boards.find(x=>x.id==='b_story_case_'+id||x.id==='b_story_'+id)
 if(!board)continue
 const src='.local/dialog-b/cases/'+file+'.png',path='实测/'+board.id+'.png'
 if(existsSync(src))copyFileSync(src,root+'/'+path)
 if(existsSync(root+'/'+path))data.push({id:board.id,name:board.name,group:'剧情与查验',notes:[board],path,live:true,assets:[],frames:[],actions:[]})
}
for(const [id,label,source,ref] of [
 ['office_deposit','缴费和物资气泡','bubble-fx/payment/06-rice','b_story_prison'],
 ['office_hearing','问话与供述','bubble-fx/hearing/hearing-10-0','b_story_prison'],
 ['office_ledger','街区职人 · 窄屏','ui-full/play/roster-town-320',''],
 ['office_dialogue','剧情立绘和场内气泡','dialog-b/17-1','b_story_mine_dialog']
]){
 const path='实测/'+id+'.png',src='.local/'+source+'.png'
 if(existsSync(src))copyFileSync(src,root+'/'+path)
 const notes=boards.filter(b=>ref?b.id===ref:b.covers.includes('building_roster'))
 if(existsSync(root+'/'+path))data.push({id,name:label,group:'室内与对白',notes,path,live:true,assets:[],frames:[],actions:[]})
}
const featured=data.find(x=>x.id==='hero_dialog')
 if(existsSync(root+'/../b-quality/live/hero_box_partial.png'))featured.notes.push({...featured.notes.find(n=>n.id==='b_hero_box'),name:'招募不足五十次',capture:'../b-quality/live/hero_box_partial.png'})
 const report={stateCaptures:new Set(data.flatMap(x=>x.notes.map(y=>y.capture)).filter(Boolean)).size,pxuiCount,layoutSha256:hash,sourceCount:boards.length,screens:data.length,live:data.filter(x=>x.live).length,withoutArt:data.filter(x=>!x.notes.length).map(x=>x.id),pages:data}
writeFileSync(root+'/layout-report.json',JSON.stringify(report,null,2))
const template=read('tools/b-compare.html')
writeFileSync('docs/浮世朱印全界面对照.html',template.replace('@@DATA@@',JSON.stringify(data)).replaceAll('@@BASE@@',dir))
console.log(data.length,'pages;',report.live,'live bindings;',report.withoutArt,'no matching board')

