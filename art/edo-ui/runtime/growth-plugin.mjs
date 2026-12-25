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
export function stats(r:Roster,id:number,force:number){
 return Growth.attributes(r,id,force,heroes[id])
}
`+s.slice(end)
 for(const [a,b] of [
  ['const first=won&&','const first=won&&!o.drill&&'],
  ['const xp=won?','const xp=won&&o.drill?1200:won?'],
  ['const seals=first&&o.boss?1:0','const loot=Growth.spoils(r,o,won,first)'],
  ['r.seals+=seals',''],['return {xp,seals,first}','return {xp,loot,first}'],
  ['const base=a.attack*mul','const base=a.attack*mul*(special?(a.ability??1):1)*(b.incoming??1)'],
  ['Math.round(u.attack*2.65)','Math.round(u.attack*2.65*(u.ability??1))'],
  ['const allowed=available(stage)','const allowed=Growth.team(r,available(stage),stage)'],
  ['for(const id of available(stage))deploy(r,id)','for(const id of Growth.team(r,available(stage),stage))deploy(r,id)']
 ])s=patch(s,a,b)
 return s
}
export function battle(code,patch){
 let s=header+code
 for(const [a,b] of [
  [' return r\n}\nfunction read(o:Challenge)',' return Growth.init(r,o.demo)\n}\nfunction read(o:Challenge)'],
  [' r.slots=usableLineup(r,o.stage)',' if(o.drill){o.original=r.slots.slice();auto(r,o.stage);return r}\n r.slots=usableLineup(r,o.stage)'],
  ['const roster=read(o),owned=available(o.stage)','const roster=read(o),owned=Growth.team(roster,available(o.stage),o.stage)'],
  ['JSON.stringify(roster)','JSON.stringify(o.drill?{...roster,slots:o.original}:roster)'],
  ['power(u.max,u.attack)','Growth.rating(u)'],
  ["won?'凯旋回城'", "o.drill?'返回培养':won?'凯旋回城'"],
  ["o.boss?'首领战'","o.drill?'武场演习':o.boss?'首领战'"],
  ["(report.first?'首胜':'复胜')","(o.drill?'演习':report.first?'首胜':'复胜')"],
  ["(report.seals?'　朱印 +1':'')", "('<div class=\"x-loot\">'+report.loot+'</div>')"],
  ['<small>Lv.${roster.levels[id]} · ${h.front?', '<small><b class="x-deck-rank">★${roster.stars[id]}</b> Lv.${roster.levels[id]} ${h.front?']
 ])s=patch(s,a,b)
 return s+'\n'+pack21.toString().replace('function pack21','export function pack21')
}
function pack21(dialog,demo,page){
 const r=readRanks21({demo})
 const [,group,pick]=page.split('-')
 const tokens=heroes.map((h,id)=>({k:'h'+id,name:h.name+'专属碎片',num:r.pieces[id],to:id,avatar:h.role,desc:'凑齐 10 枚可招募未加入的英雄，加入后用于升星。'}))
 for(const q of ['UR','SSR','SR'])tokens.push({k:q,name:q+' 通用碎片',num:r.wild[q],to:Growth.rarity.indexOf(q),icon:'star',desc:'升星时按 1 比 1 补足同品质英雄缺少的专属碎片。'})
 tokens.push({k:'book',name:'技能书',num:r.books,to:0,icon:'slips',tab:2,desc:'用于提升已解锁的武艺。'})
 Growth.rarity.forEach((q,id)=>{if(q==='UR')tokens.push({k:'a'+id,name:heroes[id].name+'觉醒碎片',num:r.awakePieces[id],to:id,tab:3,avatar:heroes[id].role,desc:'英雄达到十星后，集齐 50 枚可觉醒。'})})
 const grid=dialog.querySelector('.pack-grid')
 const data=group==='英雄'?tokens:tokens.filter(t=>t.num)
 const pane=group||'全部'
 const start=group==='英雄'?0:grid.querySelectorAll('.pack-cell').length
 let html='',detail=''
 data.forEach((t,index)=>{
  const active=pick===t.k
  const face=t.avatar?'<img src="'+battlePortrait(t.avatar)+'" alt="">':'<i style="background-image:var(--edo-icon-'+t.icon+')"></i>'
  html+='<button class="pack-cell x-token" data-act="囊-'+pane+(active?'':'-'+t.k)+'" aria-label="'+t.name+'" aria-expanded="'+active+'">'+face+
    '<em>'+(t.tab===3?'觉醒':t.avatar?'专属':t.k==='book'?'技能书':t.k)+'</em><b>'+t.num+'</b></button>'
  if(active)detail='<div class="pack-info"><strong>'+t.name+'　× '+t.num+'</strong><p>'+t.desc+'</p><button data-act="培养-'+t.to+'-'+(t.tab||1)+'">使用</button></div>'
  if((index+start)%4===3||index===data.length-1){html+=detail;detail=''}
 })
 grid.insertAdjacentHTML('beforeend',html)
}
export function mainGrowth(s,patch){
 s=patch(s,"import {heroHome21}","import {heroHome21,pack21}")
 s=patch(s,"function show(id:string){",`let jump21=null
function show(id:string){
 if(id.startsWith('培养-')){
  const [,hero,tab]=id.split('-').map(Number)
  id='ret-detail-'+hero+'-'+tab+'-0-0'
 }`)
 s=patch(s,"if(id==='英雄')heroHome21(dialog,demo,forces(s),s.hero,s.trial?.done||s.campaign.opened)",`if(id==='英雄'){heroHome21(dialog,demo,forces(s),s.hero,s.trial?.done||s.campaign.opened,jump21);jump21=null}
 if(id==='背包'||/^囊-(全部|英雄)/.test(id))pack21(dialog,demo,id)`)
 return patch(s,"const previous=page",`if(id.startsWith('演习-')){
  const [,hero,tab,ability]=id.split('-').map(Number)
  if(hero>=0&&hero<6){
   stopInput();close();inBattle=true;save()
   const restore=()=>{inBattle=false;clock=performance.now();show('ret-detail-'+hero+'-'+tab+'-0-'+ability)}
   openBattle(play,{title:'奉行所 · 武场',stage:3,force:forces(s),boss:false,demo,drill:true,target:hero,onCancel:restore},restore)
   return
  }
 }
 const previous=page`)
}

