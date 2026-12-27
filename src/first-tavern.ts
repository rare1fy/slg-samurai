import {createRoster,heroes,type Roster} from './battle/combat.ts'
import {buildings,develop,resolvePoint} from './campaign.ts'
import {busts,fulls} from './cast-art.ts'
import {fx} from './foley.ts'
import {power,type State} from './game.ts'
import {current,landAct,syncLand,type LandState} from './land.ts'
import {cooldown,pubRecord,transactPub,type PubRecord} from './retainer-pub.ts'
import {autoSlot,battleSlot,replaceProgress,validRoster} from './saves.ts'
import * as growth from '../art/edo-ui/runtime/progression.mjs'
import './first-tavern.css'

type Part='host'|'staff'|'draw'
type Page='reward'|'staff'|'draw'|NonNullable<LandState['firstTavern']>
type Book=Roster&{pub:PubRecord,recruits:boolean[],pieces:number[],books:number,wild:Record<string,number>}
const inn=21,hero=4
const landlord=buildings[inn].staff.fullName,retainer='坂井玄次'
const interval=(72*60-125)*60
const unreadable='无法读取家臣名册，请检查存档。'
const failed='暂时无法存档，请重试。'

function readBook(demo:boolean){
 try{
  const raw=localStorage.getItem(battleSlot(demo))
  const book:Book=raw===null?createRoster():JSON.parse(raw)
  if(!validRoster(book))return
  book.pub=pubRecord(book.pub??{tickets:0} as PubRecord,demo)
  return book
 }catch{return}
}

// One transaction covers both inventories and the removed map object.
export function claimRoadChest(s:State,demo:boolean,index=2){
 if(index!==2&&index!==8)return false
 const next=structuredClone(s),book=readBook(demo)
 if(!book||!resolvePoint(next,index,true))return false
 book.pub.tickets+=index===8?3:2
 if(!replaceProgress(demo,next,book))return false
 Object.assign(s,next)
 return true
}

// Save the current card along with its gameplay effect. Reopening a face-up
// card must never roll another award or reset the time of the free search.
export function tavernOrder(s:State,demo:boolean,action:string,now=Date.now()){
 const next=structuredClone(s),b=current(next),l=next.land,c=next.campaign
 if(!l||s.scene!=='city')return '请先回到城下。'
 const step=l.firstTavern
 let book:Book|undefined
 if(action==='next'&&!step&&b?.kind==='reward'&&b.index===1&&!l.rewards.includes(1)){
  landAct(next,l.cursor)
  if(!l.rewards.includes(1))return '请先完成宿场街的悬赏。'
  l.firstTavern='host'
 }else if(action==='dispatch'&&!step&&b?.kind==='assign'&&b.index===inn){
  // The returned landlord is among the townsfolk freed in the last battle.
  // A restored town may already have sent every available hand elsewhere.
  if(!c.workers.includes(inn)){
   next.artisans=Math.max(1,next.artisans)
   develop(next,inn,'入驻')
  }
  if(!c.workers.includes(inn))return '酒屋还在修缮，请先确认完工。'
  syncLand(next)
  l.firstTavern='ready'
 }else if(action==='free'&&!step&&b?.kind==='summon'&&b.actor===142&&c.workers.includes(inn)){
  book=readBook(demo)
  if(!book)return unreadable
  // This invitation is a guaranteed story recruit, independent of the
  // regular random fragment pool. No tickets or pieces are spent.
  book.pub.count.hero++
  book.pub.next.hero=Math.max(book.pub.next.hero,now+interval*1000)
  l.firstTavern='back'
 }else if(action==='flip'&&step==='back'){
  l.firstTavern='face'
 }else if(action==='recruit'&&step==='face'&&b?.kind==='summon'&&b.actor===142){
  book=readBook(demo)
  if(!book)return unreadable
  growth.init(book,demo)
  book.recruits[hero]=true
  landAct(next,l.cursor)
  if(!l.members.includes(142))return '请先完成酒屋的委任。'
  l.firstTavern='signed'
 }else if(action==='close'&&step==='signed'){
  l.firstTavern='return'
 }else if(action==='confirm'&&step==='host'||action==='close'&&(step==='ready'||step==='return')){
  delete l.firstTavern
 }else if((action==='one'||action==='two')&&(step==='signed'||step==='return')){
  book=readBook(demo)
  if(!book)return unreadable
  growth.init(book,demo)
  const pieces=book.pieces.slice()
  for(let n=action==='two'?2:1;n>0;n--){
   const result=transactPub(book,'hero','one',next.stock.jade,now)
   if(typeof result==='string')return result
  }
  if(book.pub.last)book.pub.last.pieces=book.pieces.map((v,i)=>v-pieces[i])
 }else return '这一步已完成。'
 try{
  if(book){
   if(!replaceProgress(demo,next,book))return failed
  }else{
   next.saved=Date.now()
   localStorage.setItem(autoSlot(demo),JSON.stringify(next))
  }
 }catch{return failed}
 Object.assign(s,next)
 return ''
}

const button=(action:string,label:string,style='',disabled=false)=>
 `<button type="button" class="${style}" data-tavern-action="${action}" ${disabled?'disabled':''}>${label}</button>`
const close=button('close','<span aria-hidden="true">×</span><i>关闭</i>','tv-close')
const portrait=(id:number,cls='')=>`<img draggable="false" alt="" class="${cls}" src="${busts[id]}">`
const tickets='<i class="tv-ticket"></i>'
const guide='<i class="tv-hand"></i>'
const card=`<div class="tv-face">${portrait(142)}<b>${retainer}</b></div>`
function timer(seconds:number){
 const two=(n:number)=>String(Math.floor(n)%60).padStart(2,'0')
 const days=Math.floor(seconds/86400)
 return (days?days+'天 ':'')+two(seconds%86400/3600)+':'+two(seconds/60)+':'+two(seconds)
}
function drawButtons(count:number,free:boolean){
 return '<div class="tv-actions">'+
  (free?button('free','免费寻访'+guide,'green'):button('one','寻访一次 '+tickets+'1','green',count<1))+
  button('two','寻访两次 '+tickets+'2','gold',free||count<2)+'</div>'
}

function content(s:State,step:Page,book?:Book){
 const count=book?.pub.tickets??0
 if(step==='reward')return button('next',`
  <span class="tv-burst"></span><strong>平安归来</strong>
  <span class="tv-avatar">${portrait(148)}</span><b>${landlord}</b>
  <small>点击屏幕继续</small>`,'tv-reward')
 if(step==='host')return `<div class="tv-hire">
  <h2>新职人</h2><div class="tv-host">${portrait(148)}
  <div><b>${landlord}</b><span>赤松酒屋 · 掌柜</span>
  <p>免费寻访等候时间 <em>−2时5分</em></p></div></div>
  ${button('confirm','确认','green')}</div>`
 if(step==='staff'||step==='ready'){
  const ready=step==='ready'
  return `<div class="tv-staff tv-window">${close}
   <header><i></i><h2>赤松酒屋<small>${s.campaign.levels[inn]} 级</small></h2></header>
   <div class="tv-status">免费寻访家臣<b>${ready?'可招募':'—'}</b></div>
   <h3>在岗职人</h3><div class="tv-seats">${[0,1,2,3].map(i=>!i&&ready?
    '<span class="tv-owner">'+portrait(148)+'<b>'+landlord+'</b></span>':'<span>＋</span>').join('')}</div>
   ${button('dispatch',ready?'已派遣':'派遣'+guide,'blue',ready)}${ready?guide:''}</div>`
 }
 if(step==='draw'||step==='return'){
  const first=step==='draw'
  return `<div class="tv-draw tv-window">${close}
   <header>赤松酒屋<span><i></i>${s.stock.jade}</span></header>
   <div class="tv-party">${portrait(139)}${portrait(132)}${portrait(148)}</div>
   <div class="tv-offer"><b>${first?'“奉行大人，门外有位旧相识求见。”':'“下回再来，我替您留着靠窗的座。”'}</b>
    <span>${tickets}招募券　${count}</span>${drawButtons(count,first)}
    <small>${first?'免费寻访　1 次':'下次免费　<time></time>'}</small>
   </div></div>`
 }
 if(step==='back'||step==='signed'){
  const signed=step==='signed'
  return `<div class="tv-table tv-window">${close}
   ${signed?`<strong class="tv-power">战力　${power(s)}　↑ 8</strong>${guide}
    <div class="tv-card">${card}</div>${drawButtons(count,false)}`:
    `<div class="tv-card"><div class="tv-turn">
     ${button('flip','<span>侍</span>','tv-back')}${card}</div>${guide}</div>
     <p>翻开名帖</p>`}
  </div>`
 }
 return `<div class="tv-intro"><b>${growth.rarity[hero]}</b><h2>${retainer}</h2>
  <span>前卫 · 太刀</span><img class="tv-warrior" src="${fulls[142]}" alt="${retainer}">
  <div class="tv-vow"><p>“前几仗算我帮忙。往后，我跟您守赤松！”</p>
   <div>${[heroes[hero].skill,growth.passive[1],growth.passive[2]].map(label=>'<span>'+label+'</span>').join('')}</div>
   ${button('recruit','招募'+guide,'gold')}</div></div>`
}

export function offerHunter(play:HTMLElement,done:()=>void){
 const box=document.createElement('div')
 box.id='first-tavern';box.dataset.step='hunter'
 box.innerHTML='<div class="tv-intro"><b>SSR</b><h2>山冈甚六</h2><span>后卫 · 猎手</span><img class="tv-warrior" src="'+busts[153]+'" alt="山冈甚六"><div class="tv-vow"><p>“后山的路，我熟。让我带路！”</p><div><span>连珠箭</span><span>伏击</span><span>山行</span></div>'+button('recruit','招募'+guide,'gold')+'</div></div>'
 play.append(box)
 const recruit=box.querySelector('button')!
 recruit.addEventListener('click',e=>{e.stopPropagation();box.remove();fx('recruit');done()},{once:true})
 recruit.focus({preventScroll:true})
}
export function openFirstTavern(host:HTMLElement,s:State,demo:boolean,part:Part,done:(msg:string)=>void){
 if(host.querySelector('#first-tavern'))return
 const box=document.createElement('div')
 box.id='first-tavern'
 box.setAttribute('role','dialog')
 box.setAttribute('aria-label','赤松酒屋')
 box.setAttribute('aria-modal','true')
 box.tabIndex=-1
 host.append(box)
 let busy=false,notice=0,clock=0
 let page:Page=s.land?.firstTavern??(part==='host'?'reward':part)
 const say=(text:string)=>{
  const el=box.querySelector('output')!
  el.textContent=text
  clearTimeout(notice)
  notice=window.setTimeout(()=>el.textContent='',2500)
 }
 function draw(){
  const book=readBook(demo)
  box.dataset.step=page
  box.innerHTML=content(s,page,book)+'<output role="status"></output>'
  const time=box.querySelector('time')
  clearInterval(clock)
  if(time&&book){
   const refresh=()=>time.textContent=timer(cooldown(book.pub,'hero'))
   refresh()
   clock=window.setInterval(refresh,1000)
  }
  box.focus({preventScroll:true})
 }
 function finish(){
  clearTimeout(notice);clearInterval(clock)
  box.remove()
  done('')
 }
 function act(action:string){
  if(busy)return
  if(action==='close'&&(page==='staff'||page==='draw')){
   fx('uiBack');finish();return
  }
  if(action==='close'&&page==='back'){
   fx('uiBack');finish();return
  }
  const error=tavernOrder(s,demo,action)
  if(error){fx('uiDeny');say(error);return}
  if(action==='one'||action==='two'){
   draw()
   const gain=readBook(demo)?.pub.last?.pieces
   say('专属碎片　'+gain?.map((n,i)=>n?heroes[i].name+' × '+n:'').filter(Boolean).join('　'))
   fx('chest');return
  }
  const next=s.land?.firstTavern
  if(!next){
   fx(action==='confirm'?'uiConfirm':'uiBack')
   busy=true;box.classList.add('tv-leave')
   window.setTimeout(finish,180);return
  }
  if(action==='flip'){
   busy=true;fx('cardLift')
   box.classList.add('tv-flipping')
   window.setTimeout(()=>{
    busy=false;box.classList.remove('tv-flipping');page=next;draw();fx('cardSet')
   },670)
   return
  }
  fx(action==='close'?'uiBack':action==='next'?'chest':action==='free'?'cardSet':'recruit')
  page=next;draw()
 }
 box.addEventListener('click',e=>{
  const button=(e.target as Element).closest<HTMLButtonElement>('[data-tavern-action]')
  if(button&&!button.disabled)act(button.dataset.tavernAction!)
 })
 box.addEventListener('keydown',e=>{
  if(e.repeat)return
  const selector=e.key==='Escape'?'.tv-close':e.key==='Enter'||e.key===' '?'button:not(.tv-close):not(:disabled)':''
  if(!selector||e.target!==box&&e.key!=='Escape')return
  e.preventDefault()
  box.querySelector<HTMLButtonElement>(selector)?.click()
 })
 draw()
 fx(page==='reward'?'chest':'uiOpen')
}
