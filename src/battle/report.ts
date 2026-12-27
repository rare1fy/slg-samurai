import {crest,prizeGrid,relief,type Prize} from '../ceremony.ts'
import {heroes,type Unit} from './combat.ts'
import {arakiId} from './wolf-relief.ts'

import {growthItem,type Drop} from '../items.ts'
type Result={xp:number,first:boolean,seals?:number,items?:Drop[]}
type Picture=(id:number)=>string
type Inventory={experience:number,seals:number,books?:number,pieces?:number[],awakePieces?:number[],wild?:Record<string,number>}
export type BattleReport={
 won:boolean,scripted:boolean,retreat:boolean,caption:string,prompt:string,course?:number,recruit?:boolean,
 time:number,allies:Unit[],result:Result,inventory:Inventory,back:string
}
export let activeReport:BattleReport|undefined
export function setBattleReport(report?:BattleReport){activeReport=report}
export function battlePrizes(report:Result,portrait:Picture,inventory?:Inventory){
 return prizeGrid(battlePrizeItems(report,portrait,inventory))
}
export function battlePrizeItems(report:Result,portrait:Picture,inventory?:Inventory){
 const prizes:Prize[]=[]
 if(report.xp)prizes.push({name:'修行经验',art:relief('star'),amount:report.xp,owned:inventory?.experience,tone:'green',description:'用于提升家臣等级。'})
 if(report.seals)prizes.push({name:'朱印',art:relief('wanted'),amount:report.seals,owned:inventory?.seals,tone:'gold'})
 for(const drop of report.items??[]){
  const id=drop.id
  const item=growthItem(drop,id==null?undefined:{name:heroes[id].name,art:portrait(id)})
  item.owned=drop.kind==='books'?inventory?.books:drop.kind==='wild'?inventory?.wild?.[drop.quality!]:
   drop.kind==='piece'?inventory?.pieces?.[id!]:inventory?.awakePieces?.[id!]
  prizes.push(item)
 }
 return prizes
}
const glyphs={
 prizes:'M2 9h20v4H2zm2 5h7v8H4zm9 0h7v8h-7zM11 8C5 8 3 6 5 3c2-3 6 0 7 3 2-3 5-6 7-3 2 3 0 5-6 5h-2ZM10 6C8 3 6 4 7 5l3 1Zm4 0 3-1c1-1-1-2-3 1Z',
 grow:'M12 1 23 11h-6v4H7v-4H1L12 1ZM7 17h10v3H7Z',
 stats:'M21 2l-1 6-9 9 2 2-2 2-3-3-4 4-2-2 4-4-3-3 2-2 2 2 9-10ZM3 2l5 1 3 3-4 4-3-3Zm14 11 2-2 2 2-3 3 4 4-2 2-4-4-3 3-2-2Z',
 taken:'M12 1 22 5v6c0 6-6 10-10 12C8 21 2 17 2 11V5Zm0 4v14q6-4 6-9V7Z'
}
export const reportHeader=(won:boolean,scripted:boolean,retreat:boolean)=>
 crest(won?'win':'loss',won?'战斗胜利':retreat?'撤出伏圈':scripted?'中伏':'战斗失败')
export function tabs(won:boolean,scripted:boolean){
 const tab=(key:string,label:string,path:string,active=false)=>
  `<button data-battle="${key}" role="tab" aria-selected="${active}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}" fill="currentColor" fill-rule="evenodd"/></svg>${label}</button>`
 return `<div class="report-tabs" role="tablist">${tab('prizes',won?'奖励':scripted?'战况':'变强',won?glyphs.prizes:glyphs.grow,true)}${tab('stats','输出',glyphs.stats)}${tab('taken','承伤',glyphs.taken)}</div>`
}
export const scoreName=(u:Unit)=>u.hero===arakiId?u.name+'　Lv.20':u.name
export const scoreValue=(amount:number)=>amount>=1000?(amount/1000).toFixed(1)+'K':String(amount)
export function performanceList(units:Unit[],stat:'damage'|'taken',portrait:(u:Unit)=>string){
 const max=Math.max(1,...units.map(u=>u[stat]))
 const assisted=units.some(u=>u.hero===arakiId)
 return [...units].sort((a,b)=>b[stat]-a[stat]).map(u=>
  `<div class="score-line">${portrait(u)}<div><b>${scoreName(u)}</b><strong>${assisted?scoreValue(u[stat]):u[stat].toLocaleString('en-US')}</strong>
   <div class="score-bar"><i style="width:${u[stat]*100/max}%"></i></div></div></div>`).join('')
}
