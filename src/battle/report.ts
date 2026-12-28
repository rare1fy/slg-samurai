import {crest,prizeGrid,relief,resources,type Prize} from '../ceremony.ts'
import type {Cost} from '../game.ts'
import {heroes,type Roster,type Unit} from './combat.ts'
import {arakiId} from './wolf-relief.ts'

import {growthItem,type Drop} from '../items.ts'
type Result={xp:number,first:boolean,seals?:number,tickets?:number,items?:Drop[]}
type Picture=(id:number)=>string
type Inventory={experience:number,seals:number,books?:number,pieces?:number[],awakePieces?:number[],wild?:Record<string,number>,pub?:{tickets:number}}
const stockOrder=['jade','coin','food','wood','iron','herb'] as const
export type BattleReport={
 won:boolean,scripted:boolean,retreat:boolean,caption:string,prompt:string,course?:number,recruit?:boolean,
 time:number,allies:Unit[],result:Result,inventory:Inventory & Roster,back:string,
 roadRewards?:import('./road-pay.ts').RoadPay,victoryPay?:Cost
}
export let activeReport:BattleReport|undefined
export function setBattleReport(report?:BattleReport){activeReport=report}
export function battlePrizes(report:Result,portrait:Picture,inventory?:Inventory,victoryPay?:Cost){
 return prizeGrid(battlePrizeItems(report,portrait,inventory,victoryPay))
}
export function battlePrizeItems(report:Result,portrait:Picture,inventory?:Inventory,victoryPay?:Cost){
 const prizes:Prize[]=[]
 if(report.xp)prizes.push({name:'修行经验',art:relief('star'),amount:report.xp,owned:inventory?.experience,tone:'green',description:'用于提升家臣等级。'})
 if(victoryPay){
  for(const k of stockOrder){
   const amount=victoryPay[k]
   if(amount&&amount>0){
    const [item]=resources({[k]:amount})
    prizes.push({...item,description:(item.description?item.description+'\n':'')+'关闭战报后到账。'})
   }
  }
 }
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
export const reportHeader=(won:boolean,scripted:boolean,retreat:boolean)=>
 crest(won?'win':'loss',won?'战斗胜利':retreat?'撤出伏圈':scripted?'中伏':'战斗失败')
export function tabs(won:boolean,scripted:boolean){
 const tab=(key:string,label:string,active=false)=>
  `<button data-battle="${key}" role="tab" aria-selected="${active}">${label}</button>`
 return `<div class="report-tabs" role="tablist">${tab('prizes',won?'奖励':scripted?'战况':'变强',true)}${tab('stats','输出')}${tab('taken','承伤')}</div>`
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
