import type {State} from './game.ts'
import {itemFrame,stockItem} from './items.ts'

export const doseLimit=(s:State)=>Math.max(0,Math.min(Math.floor(s.stock.herb/5),Math.ceil((120-s.energy)/40)))
export function useHerbs(s:State,n:number){
 if(!Number.isInteger(n)||n<1||n>doseLimit(s))return false
 s.stock.herb-=5*n
 s.energy=Math.min(120,s.energy+40*n)
 return true
}
export function medicinePanel(s:State,back:string){
 const max=doseLimit(s)
 return `<div class="works-panel medicine"><h1 id="heading"><button data-act="${back}" class="works-back" aria-label="取消"><i class="scene-next prev" aria-hidden="true"></i></button>使用药草</h1>
 <div class="works-body">
 <div class="works-power">${itemFrame(stockItem('herb',Math.floor(s.stock.herb)))} 体力　${Math.floor(s.energy)} / 120</div>
 <div class="works-row"><span>每份消耗 5 株</span><b>体力 +40</b></div>
 <div class="dose-control">
 <button data-act="dose-down" aria-label="减少" disabled>−</button>
 <input type="range" min="1" max="${max}" value="1" aria-label="选择使用份数">
 <button data-act="dose-up" aria-label="增加" ${max<2?'disabled':''}>＋</button>
 <input type="number" step="1" min="1" max="${max}" value="1" inputmode="numeric" aria-label="使用份数">
 </div>
 <button class="works-go" data-act="dose-confirm">使用 5 株</button></div></div>`
}
export function adjustDose(panel:HTMLElement,action:string){
 const slider=panel.querySelector<HTMLInputElement>('.dose-control input[type=range]')
 const input=panel.querySelector<HTMLInputElement>('.dose-control input[type=number]')
 if(!slider||!input)return
 const max=+slider.max
 const delta=action==='dose-up'?1:action==='dose-down'?-1:0
 const n=Math.min(max,Math.max(1,Math.floor(action==='number'?+input.value:+slider.value+delta)))
 slider.value=String(n)
 if(action!=='number'||input.value!=='')input.value=String(n)
 panel.querySelector<HTMLButtonElement>('[data-act=dose-up]')!.disabled=n===max
 panel.querySelector<HTMLButtonElement>('[data-act=dose-down]')!.disabled=n===1
 const confirm=panel.querySelector<HTMLButtonElement>('[data-act=dose-confirm]')!
 confirm.disabled=!input.value
 confirm.textContent='使用 '+n*5+' 株'
}
