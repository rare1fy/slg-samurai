import {estate} from './estate.mjs'
// The upper left is one slot. Only the normal town template includes home_city.
// Chapter phases reflect the recorded beats 075, 105, 216, 320 and 525.
export function chapterStates({U,icon,base,top,anchor,timer,clouds,data}){
 const cast=(ids)=>'<div class="ch-cast">'+ids.map(id=>U.img('../edo-cast/busts/'+id+'.webp',142)).join('')+'</div>'
 const hand='<div class="ch-pointer"><i></i>'+U.img('hand',57)+'</div>'
 const papers='<div class="ch-papers">'+[126,156,166].map(id=>'<div><b>通缉</b>'+U.img('agent-'+id,32)+'</div>').join('')+'</div>'
 function badge(group,clock,done=false){
  return '<div class="ch-badge'+(done?' done':'')+'"><div class="ch-tile"><div class="ch-art"></div>'+group+'<div class="ch-hour">'+clock+'</div></div></div>'
 }
 const guide=(src,label)=>'<div class="ch-guide"><span>'+U.img(src,49)+'</span>'+(label?'<b>'+label+'</b>':'')+'</div>'
 const old='../edo-cast/avatars/139.webp'
 const first=base+top+badge(cast([170,141,138]),'已完成',true)+guide(old,'')+'<div class="ch-tip">'+hand+'</div>'
 const timed=base+estate(U,icon,'focus')+top+badge(cast([155,162,173]),'23:44:46')+guide(old,'升级天守阁至3级')+'<div class="ch-at-gate">'+hand+'</div>'
 const bounty=base+estate(U,icon,'wanted')+top+badge(papers,'23:58:15')+guide('daily','探索第 1 关')+anchor('hero','家臣')
 function card(done){
   const prize=[['gem','75'],['wood','2,000'],['food','2,000'],['iron','2,000']].map(([i,n])=>'<div>'+icon(i,38)+'<b>'+n+'</b></div>').join('')
   const rows=['升级天守阁','扩建奉行所','听取急报','保卫奉行所'].map(goal=>'<li><i>'+(done?'<svg width="13" height="13" viewBox="0 0 20 20"><path d="M2 10L8 16L18 4" stroke="currentColor" stroke-width="3.6" fill="none"/></svg>':'!')+'</i>'+goal+'</li>').join('')
   return base+'<section class="ch-panel'+(done?' done':'')+'"><div class="ch-page"><div class="ch-image"><div class="ch-sky"></div>'+cast(done?[155,133,176]:[155,162,173])+'<h1>围剿赤鬼众</h1><div class="ch-tick">'+(done?'已完成':timer+'<span>23:59:59</span>')+'</div></div><div class="ch-payout"><div class="ch-key">'+clouds+'奖励'+clouds+'</div><div class="ch-items">'+prize+'</div></div><ul>'+rows+'</ul></div><div class="ch-confirm">'+(done?'领取奖励':'知道了')+'</div>'+(done?'<div class="ch-pointer-claim">'+hand+'</div>':'')+'</section>'
 }
 return [
  data('_first','得力干将 · 完成',first,'m-guided ch-first'),
  data('_focus','围剿赤鬼众 · 进行中',timed,'m-guided ch-second'),
  data('_wanted','赤鬼六恶 · 追缉',bounty,'m-guided ch-third'),
  data('_chapter','围剿赤鬼众 · 开启',card(false),'m-expanded'),
  data('_claim','围剿赤鬼众 · 完成',card(true),'m-expanded')
 ]
}
