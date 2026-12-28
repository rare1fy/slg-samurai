import type {State} from './game.ts'
import {campClock,campIncome,archiveIncome,campRate as rate} from './field-status.ts'
export {campClock,campIncome,archiveIncome} from './field-status.ts'
import {battleSlot,validRoster,replaceProgress} from './saves'
import {createRoster,type Roster} from './battle/combat'
import {confirmDistrictBuild} from './campaign'
import {itemFrame,previewAttrs,stockItem,inspectPrize,type Prize} from './items'
import {fx} from './foley'
import './ceremony.css'
import './camp-income.css'

type Payout=(r:DOMRect|undefined,amount:Partial<Record<'experience'|'food'|'wood'|'iron',number>>)=>void
const goods=['food','wood','iron'] as const
const campIcon=(key:typeof goods[number]|'star')=>`<i class="prize-art ci-${key}" aria-hidden="true"></i>`

export function startCampIncome(s:State,now=Date.now()){
 const l=s.land
 if(!l?.seals.includes(2)||l.herdPending||!l.camp.includes(13)||Number.isFinite(l.campIncomeAt))return false
 l.campIncomeAt=now
 return true
}
// Write the reset time, stocks and retainer XP in one transaction. Never
// reset the timer when the roster is unreadable or either store is full.
function credit(s:State,demo:boolean,experience:number,apply:(next:State)=>void){
 let roster:Roster
 try{
  const raw=localStorage.getItem(battleSlot(demo))
  roster=raw===null?createRoster():JSON.parse(raw)
  if(!validRoster(roster))return '无法读取家臣名册，请检查存档'
 }catch{return '无法读取家臣名册，请检查存档'}
 const next=structuredClone(s)
 apply(next)
 roster.experience+=experience
 if(!validRoster(roster)||!replaceProgress(demo,next,roster))return '暂时无法保存，请重试'
 Object.assign(s,next)
 return ''
}
export function collectCampIncome(s:State,demo:boolean,now=Date.now()){
 const gain=campIncome(s,now)
 if(!gain?.minutes)return '驻营满一分钟后可领取'
 return credit(s,demo,gain.experience,next=>{
  for(const k of goods)next.stock[k]+=gain[k]
  next.land!.campIncomeAt=gain.seconds===gain.cap?now:next.land!.campIncomeAt!+gain.minutes*60000
 })
}

export function scheduleArchive(s:State,now=Date.now()){
 const l=s.land
 if(!l||!s.campaign.ready?.includes(11))return
 l.archiveDue??=now+5000
}
export function finishArchive(s:State,now=Date.now()){
 const l=s.land
 if(!l)return ''
 if(l.archiveDue===undefined){
  if(s.campaign.levels[11]&&l.archiveAt===undefined)l.archiveAt=now
  return ''
 }
 if(now<l.archiveDue)return ''
 const stored=archiveIncome(s,l.archiveDue),message=confirmDistrictBuild(s,11)
 if(message){
  l.archiveStored=stored
  l.archiveAt=l.archiveDue
 }
 delete l.archiveDue
 return message
}
export function collectArchive(s:State,demo:boolean,now=Date.now(),deliver?:Payout){
 const accrued=archiveIncome(s,now),amount=Math.floor(accrued)
 if(!amount||s.land?.archiveDue!==undefined)return '史料馆尚在编修'
 const error=credit(s,demo,amount,next=>{
  next.land!.archiveStored=accrued-amount
  next.land!.archiveAt=now
 })
 if(!error&&typeof document!=='undefined'){
  fx('chest')
  const play=document.getElementById('play')
  if(play)deliver?.(play.querySelector('[data-act="史料馆经验"]')?.getBoundingClientRect(),{experience:amount})
 }
 return error
}

export function showCampIncome(play:HTMLElement,s:State,demo:boolean,done:()=>void,deliver?:Payout){
 if(play.querySelector('#camp-income'))return
 const income=campIncome(s)
 if(!income){done();return}
 const origin=play.querySelector('[data-act="营地物资"]')?.getBoundingClientRect()
 const panel=document.createElement('div')
 panel.id='camp-income'
 panel.innerHTML=`<section role="dialog" aria-modal="true" aria-label="骑马营物资">
  <div class="ci-art" aria-hidden="true"></div>
  <header>骑马营物资<button type="button" aria-label="关闭" data-close></button></header>
  <div class="ci-paper">
   <h3>驻营时间</h3>
   <div class="ci-clock"><i></i><time></time></div>
   <div class="ci-rates">${goods.map(k=>`<span>${campIcon(k)}${rate[k].toLocaleString('en-US')}/时</span>`).join('')}</div>
   <div class="ci-drop"><h3>可领物资</h3><div class="ci-items"></div></div>
   <p role="status"></p>
   <button type="button" data-collect>领取物资</button>
  </div></section>`
 play.append(panel)
 const time=panel.querySelector('time')!,bar=panel.querySelector<HTMLElement>('.ci-clock i')!
 const tiles=panel.querySelector('.ci-items')!,msg=panel.querySelector('p')!
 const button=panel.querySelector<HTMLButtonElement>('[data-collect]')!
 let minutes=-1,closed=false
 function render(){
  const gain=campIncome(s)
  if(!gain)return
  time.textContent=campClock(gain.seconds)+' / '+campClock(gain.cap)
  bar.style.width=100*gain.seconds/gain.cap+'%'
  if(gain.minutes===minutes)return
  minutes=gain.minutes
  const prizes:Prize[]=goods.map(k=>({...stockItem(k,gain[k]),art:campIcon(k)}))
  prizes.push({name:'修行经验',amount:gain.experience,tone:'green',art:campIcon('star'),description:'用于提升家臣等级。'})
  tiles.innerHTML=prizes.map(v=>`<div>${itemFrame(v,previewAttrs(v))}<small>${v.name}</small></div>`).join('')
  msg.textContent=minutes?gain.seconds===gain.cap?'营仓已满，请领取物资':'':'驻营满一分钟后可领取'
  button.disabled=!minutes
 }
 render()
 const timer=window.setInterval(render,500)
 function leave(){
  if(closed)return
  closed=true
  window.clearInterval(timer)
  window.removeEventListener('keydown',key,true)
  panel.remove()
  done()
 }
 function key(e:KeyboardEvent){
  if(e.key==='Escape'){e.stopPropagation();leave()}
  else if(e.target instanceof HTMLElement&&e.target.matches('[data-item]')&&(e.key==='Enter'||e.key===' ')){
   e.preventDefault();e.target.click()
  }
 }
 window.addEventListener('keydown',key,true)
 panel.addEventListener('click',e=>{
  if(closed||!(e.target instanceof Element))return
  if(e.target===panel||e.target.closest('[data-close]')){leave();return}
  if(!e.target.closest('[data-collect]')){inspectPrize(panel,e.target,s.stock);return}
  if(button.disabled)return
  const now=Date.now(),gain=campIncome(s,now)
  const error=collectCampIncome(s,demo,now)
  if(error||!gain){msg.textContent=error;return}
  fx('chest')
  deliver?.(origin,{food:gain.food,wood:gain.wood,iron:gain.iron,experience:gain.experience})
  leave()
 })
}
