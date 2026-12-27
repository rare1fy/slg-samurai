import {bill,free,idleMinutes,type State,type Cost} from './game.ts'
import {tours,wingIds,wingNames,wingPower} from './wings.ts'
import {credit} from './quest-payout.ts'
import {rewardTiles} from './daily-ui.ts'

export function hasIncome(s:State){
 const a=s.civic?.away
 return !!a&&(a.coin+a.food+a.wood+a.herb>0)
}
const available=(s:State)=>wingIds.filter(k=>s.wings.rooms[k].auto&&!s.civic?.stars?.includes(k))
export const starReady=(s:State)=>available(s).length>0
export function income(s:State):Cost{
 const a=s.civic?.away
 return a?{coin:a.coin,wood:a.wood,food:a.food,herb:a.herb}:{}
}
function starPay(s:State){
 const pay={coin:0,wood:0,food:0}
 for(const k of available(s))for(const t of ['coin','wood','food'] as const)pay[t]+=tours[k].income[t]
 return pay
}
export function collectIncome(s:State,stars=false){
 if(!free(s)||!(stars?starReady(s):hasIncome(s)))return
 const pay=stars?starPay(s):income(s)
 if(stars)(s.civic??={}).stars=[...(s.civic?.stars||[]),...available(s)]
 else delete s.civic!.away
 credit(s,pay)
 return pay
}
export const duration=(t:number)=>[Math.floor(t/3600),Math.floor(t/60)%60,Math.floor(t)%60].map(n=>String(n).padStart(2,'0')).join(':')
const button=(key:string,text:string,style='works-go',disabled=false)=>`<button data-act="${key}" class="${style}" ${disabled?'disabled':''}>${text}</button>`
const view=(title:string,content:string)=>`<div class="works-view indoor-account">
 <h1 id="heading">${button('关','<svg viewBox="0 0 44 36" aria-label="返回"><path fill="#d8eeff" d="M1 18L21 1V10H43V26H21V35Z"/></svg>','works-back')}${title}</h1>
 <div class="works-scroll"><div class="works-body">${content}</div></div></div>`
const meter=(fraction:number)=>'<div class="work-progress rank-progress"><i style="width:'+Math.min(100,100*fraction)+'%"></i></div>'
const row=(name:string,text:string)=>`<div class="works-row"><span>${name}</span><b>${text}</b></div>`
export function indoorPanel(s:State,id:string,pict:(k:string)=>string){
 if(!free(s))return
 if(id==='挂机收益'){
  const paid=hasIncome(s)
  const shifts=wingIds.filter(k=>s.wings.rooms[k].auto).map(k=>row(wingNames[k],bill(Object.fromEntries(Object.entries(tours[k].income).filter(([,n])=>n>0)))+' / '+tours[k].cycle+' 秒')).join('')
  return view(id,'<div class="works-power">'+pict('gift')+'离线累计　'+duration(s.civic?.away?.seconds||0)+'</div>'+meter((s.civic?.away?.seconds||0)/(idleMinutes(s)*60))+
   '<h2>每轮收益</h2>'+(s.guards>=2?row('奉行所',bill({coin:10*s.levels.prison,herb:s.owned.includes('port')?3:1})+' / 8 秒'):'')+shifts+
   '<h2>待领取</h2>'+(paid?rewardTiles(income(s)):'')+
   '<p>在线轮值直接入账。自由经营后，离线轮值收益存入宝箱，每次离线最多计入 '+idleMinutes(s)+' 分钟。</p>'+
   button('indoor-claim',paid?'领取':'暂无收益','works-go',!paid)+button('wing','查看分馆','works-link'))
 }
 if(id==='评星'){
  const total=wingPower(s.wings)/10
  const rows=wingIds.map((k,i)=>{
   const done=s.wings.rooms[k].auto,claimed=s.civic?.stars?.includes(k)
   return `<div class="rank-row ${done?'lit':''}">${pict('star')}<div><b>${i+1} 星 · ${wingNames[k]}</b><small>${done?'自动轮值　战力 +10':'完成分馆轮值安排'}</small></div>
    ${rewardTiles(tours[k].income)}<span>${claimed?'已领取':done?'可领取':'未开放'}</span></div>`
  }).join('')
  return view('奉行所星级','<div class="works-power">'+pict('star')+'星级　'+total+' / 4</div>'+meter(total/4)+
   row('四馆总增益','战力 +'+wingPower(s.wings))+rows+
   (starReady(s)?button('indoor-stars','领取奖励'):total<4?button('wing','前往分馆'):button('关','已满星','works-link')))
 }
}
type Controls={receipt:(pay:Cost,page:string)=>void,save:()=>void,show:(id:string)=>void}
export function handleIndoor(s:State,id:string,api:Controls){
 if(id!=='indoor-claim'&&id!=='indoor-stars')return false
 const stars=id==='indoor-stars',page=stars?'评星':'挂机收益',pay=collectIncome(s,stars)
 if(pay){api.save();api.receipt(pay,page)}else api.show(page)
 return true
}
