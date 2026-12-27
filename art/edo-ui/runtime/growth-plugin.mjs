// Keep the source game untouched. Fail the build if an integration site moves.
export const header="import * as Growth from '/art/edo-ui/runtime/progression.mjs'\n"
export function combat(code,patch){
 let s=header+code
 const start=s.indexOf(' if(star){',s.indexOf('export function strengthen'))
 const end=s.indexOf('export function reward',start)
 if(start<0||end<0)throw Error('战斗属性接口已变更')
 s=s.slice(0,start)+` if(star)return Growth.rankUp(r,id,false)
 if(r.experience<cost(r.levels[id])||r.levels[id]>=Growth.levelCap)return
 r.experience-=cost(r.levels[id]++)
}
export function stats(r:Roster,id:number,force:number,study){
 return Growth.attributes(r,id,force,heroes[id],study?.[id])
}
`+s.slice(end)
 for(const [a,b] of [
  ['const base=stats(r,id,o.force)','const base=stats(r,id,o.force,o.study)'],
  ['const first=won&&','const first=won&&!o.drill&&'],
  ['const xp=won?','const xp=won&&o.drill?1200:won?'],
  ['const seals=first&&o.boss?1:0','const items=[],loot=Growth.spoils(r,o,won,first,items)'],
  ['r.seals+=seals',''],['return {xp,seals,first}','return {xp,loot,items,first}'],
  ['const base=a.attack*mul','const base=a.attack*mul*(special?(a.ability??1):1)*(b.incoming??1)'],
  ['Math.round(u.attack*2.65)','Math.round(u.attack*2.65*(u.ability??1))'],
  ['const allowed=available(stage)','const allowed=Growth.team(r,available(stage),stage)'],
  ['for(const id of available(stage))deploy(r,id)','for(const id of Growth.team(r,available(stage),stage))deploy(r,id)']
 ])s=patch(s,a,b)
 return s
}
export function battle(code,patch){
 let s=header+code
 // gallery21 is stringified after the Vite config is bundled, so whitespace varies.
 s=s.replace(/stats\((?:r,\s*i,\s*o\.force|data,\s*id,\s*force)\)/g,call=>call.slice(0,-1)+',o.study)')
 for(const [a,b] of [
  ['afterMine,jump) {','afterMine,jump,study) {'],
  ['const o={demo,force,stage:afterMine','const o={demo,force,study,stage:afterMine'],
  [' return r\n}\nfunction read(o:Challenge)',' return Growth.init(r,o.demo)\n}\nfunction read(o:Challenge)'],
  [' r.slots=usableLineup(r,o.stage)',' if(o.drill){o.original=r.slots.slice();auto(r,o.stage);return r}\n r.slots=usableLineup(r,o.stage)'],
  ['const roster=read(o),owned=available(o.stage)','const roster=read(o),owned=Growth.team(roster,available(o.stage),o.stage)'],
  ['const maxLevel=25','const maxLevel=Growth.levelCap'],
  ['JSON.stringify(roster)','JSON.stringify(o.drill?{...roster,slots:o.original}:roster)'],
  ['power(u.max,u.attack)','Growth.rating(u)'],
  ["o.boss?'首领战'","o.drill?'武场演习':o.boss?'首领战'"],
  ['<small>Lv.${roster.levels[id]} · ${h.front?', '<small><b class="x-deck-rank">★${roster.stars[id]}</b> Lv.${roster.levels[id]} ${h.front?']
 ])s=patch(s,a,b)
 return s
}
export function mainGrowth(s,patch){
 s=patch(s,"function show(id:string){",`function show(id:string){
 if(id.startsWith('培养-')){
  const [,hero,tab]=id.split('-').map(Number)
  id='ret-detail-'+hero+'-'+tab+'-0-0'
 }`)
 s=patch(s,"const previous=page",`if(id.startsWith('演习-')){
  const [,hero,tab,ability]=id.split('-').map(Number)
  if(hero>=0&&hero<6){
   stopInput();close();inBattle=true;save()
   const restore=()=>{inBattle=false;clock=performance.now();show('ret-detail-'+hero+'-'+tab+'-0-'+ability)}
   openBattle(play,{title:'奉行所 · 武场',stage:3,force:forces(s),boss:false,demo,drill:true,target:hero,onCancel:restore},restore)
   return
  }
 }
 const previous=page`)
 // The city owns research. Pass a frozen snapshot to encounters, never the persisted roster.
 return "import {battleResearch} from './research.ts'\n"+s.replaceAll('openBattle(play,{','openBattle(play,{study:battleResearch(s),')
}

