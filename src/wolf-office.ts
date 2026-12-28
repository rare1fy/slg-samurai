import type {StationView} from './engine/station-shot'
import {wolfOfficeSet} from './engine/wolf-office-set'
import type {Speech} from './engine/panels-film'
import type {LandState} from './land'
import {busts} from './cast-art'
import {fx,prepareFx} from './foley'
import {stopVoice,voicePending,prepareVoice} from './voice'
import './land-scenes.css'
import './wolf-office.css'

type Beat=[number,string,string]
type Phase='entry'|'offer'|'card'|'star'|'order'|'home'
const offer:Beat[]=[
 [141,'赤松景久','甚内，奉行所想请你当差。肯带我们过山吗？'],
 [137,'荒木甚内','巡山费马。我的黑马一天能吃掉半斗豆子，谁来出这笔钱？'],
 [141,'赤松景久','按月支给俸米。沿路驿站的草料，记在我账上。'],
 [137,'荒木甚内','那我可得牵着它多跑几趟。'],
 [139,'大场源藏','有他领路，翻过这座山能省下半个月。'],
 [137,'荒木甚内','人相书给我一份。明早，驿站见。']
]
const order:Beat[]=[
 [139,'大场源藏','昨夜烽火台还挂着赤鬼旗。今天砦主就成了阶下囚。'],
 [141,'赤松景久','先调齐人马，押源十郎去黑壁狱。']
]

function recommendation(){
 return `<div class="wo-recommend" hidden>
  <div class="wo-card">
   <div class="wo-gold"></div><img class="wo-hero" alt="荒木甚内" src="${busts[137]}">
   <div class="wo-quote">“带上人相书，驿站见。”</div>
   <button class="wo-dismiss" aria-label="关闭推荐"></button>
   <div class="wo-name"><em>UR</em>荒木甚内</div>
   <div class="wo-profile">
    <strong>浪人　·　骑将</strong>
    <div class="wo-skill"><i></i><div>破阵<p>策马冲破铁壁阵，直取敌将。</p></div></div>
   </div>
   <button class="wo-keep">收起名帖</button>
  </div>
 </div>`
}

type Visit=NonNullable<LandState['wolfVisit']>
export function playWolfOffice(play:HTMLElement,view:StationView,onDone:()=>void,resume?:Visit,record?:(visit:Visit)=>void){
 const layer=document.createElement('div')
 layer.id='wolf-office';layer.tabIndex=-1
 layer.setAttribute('role','dialog');layer.setAttribute('aria-label','奉行所 · 浪人')
 layer.innerHTML=`<div class="wo-scene" aria-label="赤松奉行间"></div>
  <div class="wo-intro">源十郎收押后</div>
  ${recommendation()}
  <div class="wo-flight" hidden><i></i>${'<span></span>'.repeat(14)}</div>
  <button class="wo-token" aria-label="查看荒木甚内名帖" hidden><img src="${busts[137]}" alt="">荒木甚内</button>
  <button class="wo-home" hidden>回城</button>`
 play.append(layer);layer.focus({preventScroll:true})
 const office=wolfOfficeSet(layer.querySelector<HTMLElement>('.wo-scene')!,view)
 const el=(s:string)=>layer.querySelector<HTMLElement>('.wo-'+s)!
 const entry=el('intro'),card=el('recommend'),star=el('flight'),badge=el('token'),home=el('home')
 const particles=Array.from(star.children) as HTMLElement[]
 const control=new AbortController()
 let phase:Phase='entry',index=0,age=0,now=0,last=0,arrival=0,exit=0,paid=0
 let shown=false,closed=false,raf=0,line:Speech|undefined
 function close(){
  if(closed)return
  closed=true;control.abort();cancelAnimationFrame(raf)
  stopVoice('land');office.dispose();layer.remove()
 }
 function set(next:Phase){
  phase=next;age=0;line=undefined
  layer.dataset.phase=next
  entry.hidden=phase!=='entry'
  card.hidden=phase!=='card'
  star.hidden=phase!=='star'
  home.hidden=phase!=='home'
  badge.hidden=phase!=='home'&&phase!=='order'
  if(phase!=='entry'&&phase!=='star')record?.(shown?{phase:'home',line:0}:{phase,line:index})
  if(phase==='offer'||phase==='order'){
   const list=phase==='offer'?offer:order
   const [id,name,text]=list[index]
   line=[now,id,undefined,name,text,'wolf_'+phase+'_'+index]
   if(index+1<list.length)prepareVoice('land','wolf_'+phase+'_'+(index+1))
   if(phase==='offer'&&index<=2)prepareFx(['coins'])
   if(phase==='offer'&&index===offer.length-1)prepareFx(['recruit'])
   fx('page')
  }
  if(phase==='entry'){prepareFx(['page']);prepareVoice('land','wolf_offer_0')}
  if(phase==='card'){prepareFx(['cloth','collect','page']);fx('recruit');el('keep').focus({preventScroll:true})}
  if(phase==='star'){fx('cloth');if(!shown)prepareVoice('land','wolf_order_0')}
  if(phase==='home')home.focus({preventScroll:true})
 }
 function next(){
  if(phase==='entry'){arrival=1;index=0;set('offer')}
  else if(phase==='offer'){
   if(++index===offer.length){index=0;set('card')}
   else set('offer')
  }else if(phase==='order'){
   if(++index===order.length){shown=true;set('home')}
   else set('order')
  }
 }
 function fly(){
  // Quadratic flight and delayed sparks share one end point on all aspects.
  particles.forEach((point,i)=>{
   const f=Math.min(1,Math.max(0,(age-i*.017)/.69)),fade=i?1-.038*i:1
   const x=50+40*f+(i?1.48*Math.sin(i*12):0)
   const y=53-66*f+31*f*f+(i?1.01*Math.cos(i*18):0)
   point.style.left=x+'%';point.style.top=y+'%'
   point.style.opacity=String(f===1||age<i*.017?0:fade)
   point.style.transform='translate(-50%,-50%) rotate('+Math.round(f*260)+'deg) scale('+fade+')'
  })
  if(age>.7){
   if(badge.hidden){badge.hidden=false;fx('collect')}
   if(age>1.01){index=0;set(shown?'home':'order')}
  }
 }
 function frame(at:number){
  if(closed)return
  raf=requestAnimationFrame(frame)
  if(document.hidden){last=at;return}
  // The fully covered scene does not need to be rendered behind the card.
  if(at-last<(phase==='card'?90:30))return
  const dt=last?Math.min(.13,(at-last)/1000):0
  last=at;now+=dt;age+=dt
  if(phase==='entry'){
   arrival=Math.min(1,age/1.29)
   entry.style.opacity=String(Math.max(0,Math.min(1,1-(age-.86)/.42)))
   if(age>1.29)next()
  }else if(line&&age>1.62+line[4].length/15&&(!line[5]||!voicePending('land',line[5])))next()
  if(index>=2&&phase==='offer'||paid>0)paid+=dt
  if(phase==='card'||phase==='star'||exit>0)exit+=dt
  if(phase==='star')fly()
  office.draw(now,arrival,exit,paid,line)
 }
 function act(target:EventTarget|null,keyboard=false){
  if(closed||age<.15)return
  if(phase==='card'){
   if(keyboard||target===el('keep')||target===el('dismiss'))set('star')
  }else if(phase==='home'){
   if(!keyboard&&target instanceof Node&&badge.contains(target)){set('card');return}
   if(keyboard||target===home){fx('uiConfirm');close();onDone()}
  }else if(phase!=='star')next()
 }
 for(const event of ['pointerdown','pointerup','pointercancel','pointermove']){
  window.addEventListener(event,e=>{
   if(e.target instanceof Node&&layer.contains(e.target))e.stopPropagation()
  },{capture:true,signal:control.signal})
 }
 layer.addEventListener('click',e=>{e.stopPropagation();act(e.target)})
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return
  e.stopPropagation()
  if(!['Enter',' ','Escape'].includes(e.key))return
  e.preventDefault()
  if(!e.repeat&&(e.key!=='Escape'||phase!=='home'))act(e.target,true)
 },{capture:true,signal:control.signal})
 if(resume){
  arrival=1
  if(resume.phase!=='offer'||resume.line>=2)paid=4
  if(resume.phase==='home'||resume.phase==='order')exit=4
  if(resume.phase==='home')shown=true
  index=resume.line
  set(resume.phase)
 }else set('entry')
 raf=requestAnimationFrame(frame)
 return close
}
