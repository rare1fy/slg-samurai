import './retainers.css'
import {available,cost,createRoster,heroes,strengthen,type Roster as BaseRoster} from './battle/combat.ts'
import {battleSlot,replaceProgress,validRoster} from './saves.ts'
import {heroResearch} from './research.ts'
import {dayOf} from './civic.ts'
import {cooldown,freeIntervals,milestones,offer,piecesPerDraw,pubRecord,transactPub,
 type PubAction,type PubPool,type PubRecord} from './retainer-pub.ts'
import {bill,enough,forces,free,type State} from './game.ts'
import {current} from './land.ts'
import {buildings,zones} from './campaign.ts'
import {battlePortrait} from './engine/portraits.ts'
import {roster as cast,ids} from '../art/edo-cast/roster.js'
import {busts,fulls} from './cast-art.ts'
const host=busts[148]
import {relief,itemFrame} from './items.ts'
import {pict} from './hud.js'
import {fx} from './foley.ts'
import * as growth from '../art/edo-ui/runtime/progression.mjs'

// The Vite battle plugin uses this same progression table and save extension.
type Roster=BaseRoster&{
 steps:number[],books:number,skills:number[][],pieces:number[],recruits:boolean[],
 awake:number[],awakePieces:number[],wild:Record<string,number>,equipped:boolean[][],pub:PubRecord
}
type Controls={show:(id:string)=>void,toast:(s:string)=>void,save:()=>void,close:()=>void}
const filters=['全部','前卫','远攻','医治']
const filterIcons=['','armor','bow','herb']
const emblem=(key:string)=>`<i class="rt-emblem" aria-hidden="true" style="background-image:var(--edo-icon-${key})"></i>`
const pages=['属性','星级','技能','觉醒']
const pub=buildings.findIndex(b=>b.name==='赤松酒屋')
const castIds=heroes.map(h=>ids[h.role==='genji'?'gang':h.role as keyof typeof ids])
const names=castIds.map(id=>cast.get(String(id))!)
const largeFace=(i:number)=>fulls[castIds[i]]||busts[castIds[i]]
const face=(i:number)=>battlePortrait(heroes[i].role)
const portrait=(url:string)=>`<img src="${url}" alt="" draggable="false">`
const number=(n:number)=>n.toLocaleString('zh-CN')
const btn=(key:string,text:string,cls:string,attrs='')=>
 `<button type="button" class="rt-${cls}" data-act="${key}" ${attrs}>${text}</button>`
const on=(active:boolean)=>'aria-pressed="'+active+'"'
const arrow='<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M22 5 3 24l19 19v-9h22V14H22Z" fill="#fff1ca" stroke="#724823" stroke-width="2" stroke-linejoin="round"/><path d="m8 23 12-12v6h21" fill="none" stroke="#fff"/></svg>'
const back=(to:string)=>btn(to,arrow,'back','aria-label="返回"')
const stat=(icon:string,label:string,n:number)=>`<span aria-label="${label} ${n}">${icon==='star'||icon==='book'?relief(icon):pict(icon)}${label} <b>${number(n)}</b></span>`
const scores=(r:Roster)=>`<div class="rt-counters">${stat('star','经验',r.experience)}${stat('book','技能书',r.books)}</div>`
const wrap=(cls:string,body:string)=>`<div class="retainer-view rt-${cls}">${body}</div>`
const title=(name:string,to:string,right='')=>
 `<div class="rt-head">${back(to)}<strong id="heading">${name}</strong>${right}</div>`
const stars=(n:number,count=5)=>`<span class="rt-stars" aria-label="${n}星">${Array.from({length:count},(_,i)=>i+1).map(k=>
 `<svg viewBox="0 0 36 34" aria-hidden="true" class="${n>=k+5?'red':n>=k?'lit':''}"><path d="M18 1 23 11 35 13 26 22 29 33 18 27 7 33 10 22 1 13 13 11Z" stroke="#492510" stroke-linejoin="round" stroke-width="1.5"/><path d="M18 3V18L3 14 14 12Z M18 18 24 21 27 31Z M18 18 9 30 11 21Z" fill="white" opacity=".48"/><path d="M18 18 33 14 25 21 27 31ZM18 18V3L22 12Z" fill="#873203" opacity=".4"/></svg>`).join('')}</span>`

// Use the very same roster that the battle preparation screen reads and the
// manual save snapshots. Never replace an unreadable save with a fresh party.
export {read as readRetainers,party,filtered,listId,detailId,canPay,recruits,figures,names,pubView,pub,clock,claimed}
function read(demo:boolean):Roster|undefined{
 try{
  const raw=localStorage.getItem(battleSlot(demo))
  const r=raw===null?createRoster():JSON.parse(raw)
  if(validRoster(r)){
   const initialized=growth.init(r,demo) as Roster
   initialized.pub=pubRecord(initialized.pub,demo)
   return initialized
  }
 }catch{}
}

// Availability is determined by the encounter. It is separate from the
// story's sworn members, some of whom never appear in a battle slot.
function party(s:State,r:Roster){
 const stage=s.trial?.done||s.campaign.opened||r.wins.includes(3)?4:3
 return [...new Set<number>([0,...growth.team(r,available(stage),stage)])]
}
function filtered(f:number){
 return heroes.map((_,i)=>i).filter(i=>!f||(heroes[i].front?1:i===2?3:2)===f)
}
const listId=(f:number)=>'ret-list-'+f
const detailId=(i:number,page:number,f:number,j=0)=>`ret-detail-${i}-${page}-${f}-${j}`
function canPay(r:Roster,i:number){
 return r.levels[i]<growth.levelCap&&r.experience>=cost(r.levels[i])
}
function recruits(r:Roster,i:number){
 return !r.recruits[i]&&r.pieces[i]>=growth.unitCost
}
function recruitButton(r:Roster,i:number,f:number){
 const ready=recruits(r,i)
 return btn(ready?`ret-recruit-${i}-${f}`:`演习-${i}-0-0`,`<b>${ready?'招募':'武场演习'}</b><span>专属碎片 ${r.pieces[i]} / ${growth.unitCost}</span>`,'gold')
}
function list(s:State,r:Roster,f:number){
 const active=party(s,r),members=filtered(f)
 const tabs=filters.map((name,k)=>btn(listId(k),k?emblem(filterIcons[k]):name,'tab',on(f===k)+` aria-label="${name}"`)).join('')
 const cards=members.map(i=>{
  const slot=r.slots.indexOf(i),usable=active.includes(i)
  const ready=usable?(canPay(r,i)||growth.supply(r,i).can||r.skills[i].some((_,j)=>growth.skill(r,i,j).ready)||
   growth.rarity[i]==='UR'&&r.stars[i]===10&&r.awake[i]<growth.capAwake&&r.awakePieces[i]>=growth.wakeCost(r,i)):recruits(r,i)
  const name=names[i].fullName
  const status=usable?'Lv.'+r.levels[i]:ready?'点击招募':'未加入'
  return btn(!usable&&ready?`ret-recruit-${i}-${f}`:detailId(i,0,f),
   `<span class="rt-card-cut">${portrait(face(i))}</span>
    <span class="rt-crest">${growth.rarity[i]}</span>
    ${slot<0?'':`<span class="rt-slot" aria-label="阵位 ${slot+1}">${slot+1}</span>`}
    <span class="rt-info"><span>${status}</span>${usable?stars(r.stars[i]):`碎片 ${r.pieces[i]}/${growth.unitCost}`}</span>
    ${ready?'<i class="rt-dot" aria-hidden="true"></i>':''}`,
   'card '+growth.rarity[i]+(usable?'':' reserve'),`aria-label="${name} ${status} ${usable?r.stars[i]+'星':''}${ready&&usable?' 可修行':''}"`)
 }).join('')
 const formation=btn('编队',emblem('horse'),'lineup','aria-label="编队" title="编队"')
 return wrap('list',title('家臣','关',formation)+
  `<div class="rt-filters">${tabs}</div>
   <div class="rt-scroll"><div class="rt-grid">${cards}</div>${cards?'':'<div class="rt-empty">尚未上阵</div>'}</div>
   <div class="rt-bottom">${btn('ret-pub-hero-'+f,pict('lantern')+'招募家臣','gold')}</div>`)
}
function figures(r:Roster,i:number,s:State){

 const a=growth.attributes(r,i,forces(s),heroes[i],heroResearch(s,i))
 return {...a,strength:growth.rating(a)}
}
function drill(i:number,page:number,j:number,need:string){
 return btn(`演习-${i}-${page}-${j}`,`<b>武场演习</b><span>${need}</span>`,'gold')
}
function gear(r:Roster,i:number,f:number,canTrain:boolean){
 return '<div class="rt-gear">'+growth.equipment.map(({name,icon,effect},j)=>{
  const worn=r.equipped[i][j],action=worn?'卸下':'穿戴'
  return btn(`ret-${worn?'remove':'equip'}-${i}-${f}-${j}`,
   emblem(icon)+'<span>'+name+'</span>'+(worn||!canTrain?'':'<i>+</i>'),'gear-slot',
   on(worn)+` aria-label="${action}${name}，${effect}" title="${name} · ${effect}"`+(canTrain?'':' disabled'))
 }).join('')+'</div>'
}
function attributes(s:State,r:Roster,i:number,f:number,canTrain:boolean){
 const {attack,hp,defense,troops}=figures(r,i,s),price={coin:s.hero*150,food:s.hero*25}
 const rank=i===0&&free(s)?s.hero>=6?'<span class="rt-max">武艺已满级</span>':
  btn('修习',`<b>修习武艺</b><span>${bill(price)}</span>`,'minor',enough(s,price)?'':'disabled'):''
 const lv=r.levels[i],need=cost(lv)
 const level=!canTrain?recruitButton(r,i,f):lv>=growth.levelCap?'<span class="rt-max">等级已满</span>':
  canPay(r,i)?btn(`ret-level-${i}-${f}`,`<b>升级</b><span>${need} 经验</span>`,'gold'):drill(i,0,0,'升级需 '+need+' 经验')
 const notes=i===0&&free(s)?'奉行武艺 '+s.hero+' 段'+(s.hero<6?'　修习后我军战力 +35':''):''
 return `<div class="rt-data">
   <div class="rt-band">Lv.${lv} ${stars(r.stars[i])}</div>
   <div class="rt-stats"><div>攻击<b>${number(attack)}</b></div><div>体力<b>${number(hp)}</b></div><div>防御<b>${number(defense)}</b></div><div>带兵量<b>${number(troops)}</b></div></div>
  </div><div class="rt-actions">${level}${rank}</div><div class="rt-hint">${notes}</div>`
}
function promotion(s:State,r:Roster,i:number,f:number,canTrain:boolean,wake:boolean){
 const n=r.stars[i],awake=r.awake[i],full=wake?awake>=growth.capAwake:n>=10
 const now=figures(r,i,s),next=figures(growth.preview(r,i,wake?'awake':'star'),i,s)
 const row=(what:string,k:'attack'|'hp'|'defense')=>`<div><span>${what}</span><b>${number(now[k])}</b>${full?'':`<i>➜</i><strong>${number(next[k])}</strong>`}</div>`
 const {owned,can,extra,wild,need}=growth.supply(r,i)
 const heading=wake?'觉醒 '+awake+' / '+growth.capAwake:stars(n)+n+' 星 '+(full?'':r.steps[i]+' / 5 阶')
 let controls='',materials=''
 if(!canTrain)controls=recruitButton(r,i,f)
 else if(full)controls='<span class="rt-max">'+(wake?'觉醒圆满':'已满星')+'</span>'
 else if(wake){
  const amount=growth.wakeCost(r,i),stock=r.awakePieces[i]
  controls=n<10?btn(detailId(i,1,f),'需 10 星 · 前往升星','gold'):
   stock>=amount?btn(`ret-awake-${i}-${f}`,`<b>觉醒</b><span>觉醒碎片 ${stock} / ${amount}</span>`,'gold'):
   drill(i,3,0,'觉醒碎片 '+stock+' / '+amount)
 }else{
  const own=portrait(face(i)),other=relief('wild')
  const price=(icon:string,stock:number,cost:number)=>`<span class="${stock<cost?'short':''}">${icon}${stock}/${cost}</span>`
  materials=`<div class="rt-materials"><div>${price(other,wild,extra)} + ${price(own,owned,need-extra)}</div>
   <div>${price(own,owned,need)}</div></div>`
  controls=btn(`ret-mixed-${i}-${f}`,'通用升星','minor',
   `aria-label="通用升星，消耗通用碎片 ${extra} 枚，专属碎片 ${need-extra} 枚"`+(can?'':' disabled'))+
   btn(`ret-star-${i}-${f}`,'升星','gold',`aria-label="升星，消耗专属碎片 ${need} 枚"`+(extra?' disabled':''))
 }
 return `<div class="rt-data">
  <div class="rt-band">${heading}</div>
  <div class="rt-compare">${row('攻击','attack')}${row('体力','hp')}${row('防御','defense')}</div>
  ${wake?'':slots(r,i,null,f,canTrain)}
  </div>${materials}<div class="rt-actions">${controls}</div>
  ${materials?btn(`演习-${i}-1-0`,'武场演习 · 获取碎片','exercise'):''}`
}
function slots(r:Roster,i:number,j:number|null,f:number,canTrain:boolean){
 const preview=j===null
 return `<div class="${preview?'rt-preview':'rt-abilities'}">`+r.skills[i].map((_,k)=>{
  const v=growth.skill(r,i,k),locked=!canTrain||v.locked
  const name=k?growth.passive[k]:heroes[i].skill
  // Match the battle gallery's active and passive artwork (hero21.mjs).
  const icon=k?['','sword','armor','herb','drum'][k]:['bow','sword','herb','bow','blade','drum'][i]
  const status=locked?'未解锁':'Lv.'+v.lv
  const cls='ability'+(locked?' locked':'')
  if(!preview)return btn(detailId(i,2,f,k),emblem(icon)+'<span>'+status+'</span>',cls,on(k===j)+' aria-label="'+name+'"')
  const badge=locked?emblem('lock'):stars(v.bonuses,growth.bonusAt[k].length)
  const {description,bonuses,hint}=skillInfo(r,i,k,canTrain)
  return `<button type="button" class="rt-${cls}" data-skill-tip aria-label="${name} ${status}">
   ${emblem(icon)}${badge}<template><div class="prize-tip">${name}　${status}</div>
   <div>${k?'被动':'自动施放'}　${description}</div>${v.locked?'<div>'+hint+'</div>':''}
   <div class="rt-bonuses">${bonuses}</div></template></button>`
 }).join('')+'</div>'
}
function skillInfo(r:Roster,i:number,j:number,canTrain:boolean){
 const v=growth.skill(r,i,j),h=heroes[i],name=j?growth.passive[j]:h.skill
 const description=j?'战斗中'+growth.skillType[j]+'提升 '+v.effect+'%':h.description+(i===2?'治疗效果':'战技威力')+' '+v.effect+'%'
 const hint=v.locked?'达到 '+v.needLv+' 级'+(v.needStar?'、'+v.needStar+' 星':'')+' 后解锁':description
 const attribute=j?growth.skillType[j]:i===2?'治疗效果':'战技威力'
 // Take each star threshold directly from the same combat calculation.
 const at=(n:number)=>growth.skill({...r,stars:r.stars.map((star,k)=>i===k?n:star)},i,j).effect
 const bonuses=growth.bonusAt[j].map((n:number)=>{
  const active=canTrain&&!v.locked&&r.stars[i]>=n
  return `<div class="rt-bonus${active?' active':''}">${stars(+active,1)}${n}星　${attribute} +${at(n)-at(n-1)}%</div>`
 }).join('')
 return {v,name,hint,description,bonuses}
}
function ability(r:Roster,i:number,f:number,canTrain:boolean,j:number){
 const {v,name,hint,bonuses}=skillInfo(r,i,j,canTrain)
 const next=r.stars[i]<v.needStar?1:0
 const action=!canTrain?recruitButton(r,i,f):v.locked?btn(detailId(i,next,f),next?'前往升星':'前往升级','gold'):
  v.lv>=v.max?'<span class="rt-max">'+(j===4?'固定 1 级':'技能已满级')+'</span>':
  r.stars[i]<v.gate?btn(detailId(i,1,f),'需 '+v.gate+' 星 · 前往升星','gold'):
  v.ready?btn(`ret-skill-${i}-${f}-${j}`,`<b>升级</b><span>技能书 ${r.books} / ${v.books}</span>`,'gold'):
  drill(i,2,j,'技能书 '+r.books+' / '+v.books)
 return `<div class="rt-data"><div class="rt-band">${name}　${v.locked?'未解锁':'Lv.'+v.lv+' / '+v.max}</div>
  <div class="rt-skill"><strong>${j?'被动':'自动施放'}</strong>${hint}<div class="rt-bonuses">${bonuses}</div></div></div>
  <div class="rt-actions">${action}</div>`
}
function detail(s:State,r:Roster,i:number,page:number,f:number,j:number){
 const members=filtered(f),index=members.indexOf(i),canTrain=party(s,r).includes(i)
 if((growth.rarity[i]!=='UR'||r.stars[i]<10)&&page===3)page=1
 j=Math.min(j,growth.count(i)-1)
 const {strength}=figures(r,i,s)
 const step=(n:number)=>members[index+n]===undefined?'':btn(detailId(members[index+n],page,f,j),arrow,
  n<0?'prev':'next',`aria-label="${n<0?'上一名':'下一名'}家臣"`)
 const body=page===0?attributes(s,r,i,f,canTrain):page===2?ability(r,i,f,canTrain,j):promotion(s,r,i,f,canTrain,page===3)
 const tabs=pages.slice(0,growth.rarity[i]==='UR'&&r.stars[i]>=10?4:3).map((name,k)=>btn(detailId(i,k,f,j),name,'tab',on(page===k))).join('')
 return wrap('detail rt-page-'+page,
  title(names[i].fullName,listId(f))+
  `${page===0?'<div class="rt-rarity '+growth.rarity[i]+'">'+growth.rarity[i]+'</div>':''}
   <div class="rt-position">${pict(heroes[i].front?'hero':'fan')}${names[i].job} · ${heroes[i].front?'前阵':'后阵'}</div>
  <div class="rt-hero${fulls[castIds[i]]?' full':''}">${portrait(largeFace(i))}</div>${step(-1)}${step(1)}${page===2?slots(r,i,j,f,canTrain):page===0?gear(r,i,f,canTrain):''}
   <div class="rt-dossier"><div class="rt-value" aria-label="战力 ${strength}">${pict('sword')} ${number(strength)}</div>
   ${body}${page===1?'':scores(r)}</div><div class="rt-pages">${tabs}</div>`)
}

const pubView=/^ret-pub-(hero|worker)(?:-([0-3]))?(?:-pick-([0-5]))?(?:-(info|box10|box50|deal|result))?$/
const pubAction=/^ret-draw-(free|one|ten|box10|box50|deal)-(hero|worker)(?:-([0-3]))?(?:-pick-([0-5]))?$/
const clock=(left:number)=>[Math.floor(left/3600),Math.floor(left/60)%60,left%60].map(n=>String(n).padStart(2,'0')).join(':')
const ticket=(n:number)=>itemFrame({name:'招募券',art:emblem('slips'),tone:'purple',amount:n})
const dealItems=()=>ticket(offer.tickets)+itemFrame({name:'技能书',art:relief('book'),tone:'green',amount:offer.books})+
 itemFrame({name:'通用碎片',art:relief('wild'),tone:'gold',rank:'UR',amount:offer.wild})
const claimed=(p:PubRecord,pool:PubPool,box:'box10'|'box50')=>!!(p.claimed[pool]&(box==='box10'?1:2))
function pubPopup(p:PubRecord,pool:PubPool,view:string,backTo:string,jade:number){
 if(!view)return ''
 const worker=pool==='worker',last=p.last
 const confirm=(action:PubAction,label:string,enabled=true)=>btn(backTo.replace('ret-pub-','ret-draw-'+action+'-'),label,'gold',enabled?'':'disabled')
 const close=btn(backTo,'确定','minor')
 const dealText=`招募券 × ${offer.tickets}　技能书 × ${offer.books}<br>UR 通用碎片 × ${offer.wild}`
 let heading='',body='',ok=''
 if(view==='info'){
  heading=(worker?'工匠':'家臣')+'招募详情'
  const list=heroes.map((h,i)=>`<span>${portrait(face(i))}${h.name}</span>`).join('')
  body=worker?'每次招募获得 1 名空闲工匠，可到职人名册派工。':
   `每次获得一名家臣的专属碎片 × ${piecesPerDraw}。每位概率均为 1/${heroes.length}，十连独立抽取十次。<div class="rt-pub-rates">${list}</div>未加入的家臣集齐 ${growth.unitCost} 枚可招募，已加入的可用碎片升星。`
  body+=`<p>每 ${freeIntervals[pool]/3600} 小时可免费招募一次。两池共用招募券，冷却与累计次数分别计算。</p>`
 }else if(view==='deal'){
  heading='每日特惠'
  body=`<div class="rt-prizes">${dealItems()}</div>${dealText}<p>每日限兑一次　持有 ${jade} 勾玉</p>`
  if(p.offerDay>=dayOf())ok=btn(backTo,'今日已兑换','minor')
  else ok=confirm('deal',jade<offer.jade?'勾玉不足':`兑换 · ${offer.jade} 勾玉`,jade>=offer.jade)
 }else if(view==='box10'||view==='box50'){
  const {goal,tickets}=milestones[view]
  heading='累计招募宝箱'
  body=`<div class="rt-prizes">${ticket(tickets)}</div>招募券 × ${tickets}<p>${worker?'工匠':'家臣'}累计招募　${p.count[pool]} / ${goal}</p>`
  ok=claimed(p,pool,view)?btn(backTo,'已领取','minor'):p.count[pool]>=goal?confirm(view,'领取'):btn(backTo,'继续招募','minor')
 }else if(view==='result'&&last?.pool===pool){
  const action=last.action
  heading=action==='deal'?'兑换成功':action==='box10'||action==='box50'?'宝箱奖励':'招募结果'
  if(action==='deal')body=`<div class="rt-prizes">${dealItems()}</div>${dealText}`
  else if(action==='box10'||action==='box50')body='获得招募券 × '+milestones[action].tickets
  else if(worker)body='空闲工匠 +'+last.workers
  else body='<div class="rt-pub-rates">'+heroes.map((h,i)=>last.pieces[i]?
   `<span>${portrait(face(i))}${h.name} × ${number(last.pieces[i])}</span>`:'').join('')+'</div>专属碎片已收入背包'
 }else return ''
 return `<div class="rt-curtain"><div class="rt-dialog" role="dialog" aria-modal="true" aria-label="${heading}">
  ${btn(backTo,'×','dismiss','aria-label="关闭"')}<strong>${heading}</strong><div>${body}</div>${ok||close}
 </div></div>`
}
function tavern(s:State,worker:boolean,filter:number|undefined,r:Roster|undefined,pick:number,view=''){
 const from=filter===undefined?'关':listId(filter)
 if(!r)return wrap('pub',title('赤松酒屋',from)+'<div class="rt-empty">无法读取战斗存档</div>')
 const route=(id:string)=>'ret-pub-'+id+(filter===undefined?'':'-'+filter)
 const b=current(s),sworn=s.land?.members.includes(142)
 const summon=b?.kind==='summon'&&b.actor===142,hire=b?.post==='claim'&&b.amount
 const open=s.campaign.workers.includes(pub)&&!!s.campaign.levels[pub]
 const active=party(s,r)
 const candidates=summon?[]:filtered(0).filter(i=>!active.includes(i))
 const focus=candidates.includes(pick)?pick:candidates.find(i=>recruits(r,i))??candidates[0]??4
 const person=worker?buildings[pub].staff:names[focus]
 const who=worker?'掌柜':sworn&&focus===4?'家臣':person.job
 const lead=worker?host:busts[castIds[focus]]
 let note='',key='',label=''
 if(worker){
  if(hire){note=b.detail;key='令';label='前往招工处'}
  else if(s.trial?.phase==='recruit'){note='铁山缺一位矿师';key='审案';label='前往铁山'}
  else if(b?.kind==='assign'&&b.index!==undefined){
   note=b.detail;key='令';label='前往派工'
  }else{
   note=s.campaign.cleared<zones.length?'每收复一片街区，增派三名工匠。':'城内工匠可从工作地点召回。'
   if(free(s)){key='职人名册';label='职人名册'}
  }
 }else if(summon){
  note=b.title
  key=s.scene==='city'?'办妥-'+s.land!.cursor:'令'
  label=s.scene==='city'?b.action||'免费招募':'前往酒屋'
 }else if(candidates.length){
  note='专属碎片　'+r.pieces[focus]+' / '+growth.unitCost
  if(recruits(r,focus)){key='ret-recruit-'+focus+'-0';label='招募'+heroes[focus].name}
  else{key='演习-'+focus+'-0-0';label='演习获取碎片'}
 }else if(sworn){
  note='已加入奉行所　我军战力 +8';key=detailId(4,0,0);label='查看家臣'
 }else{
  note=open?'坂井玄次随主线归顺。':'收复宿场街，修复赤松酒屋并派驻掌柜。'
  if(current(s)){key='令';label='前往任务'}
  else if(free(s)){key='推图';label='前往街区'}
 }
 const tab=(work:boolean)=>btn(route(work?'worker':'hero'),
  portrait(work?host:face(focus))+`<b>${work?'工匠招募':'家臣招募'}</b>`,'pub-tab',on(work===worker))
 const p=r.pub,pool=worker?'worker':'hero'
 const self=route(pool)+(!worker&&candidates.includes(pick)?'-pick-'+pick:'')
 const draw=(action:PubAction)=>self.replace('ret-pub-','ret-draw-'+action+'-')
 const left=cooldown(p,pool)
 const count=`<span aria-label="招募券 ${p.tickets}">${emblem('slips')}招募券 <b>${number(p.tickets)}</b></span>`+stat('gem','勾玉',s.stock.jade)
 const chest=(id:'box10'|'box50')=>{
  const {goal}=milestones[id],done=claimed(p,pool,id),ready=!done&&p.count[pool]>=goal
  return btn(self+'-'+id,pict('gift')+`<span>${done?'已领取':ready?'领取':p.count[pool]+'/'+goal}</span>`+
   (ready?'<i class="rt-dot"></i>':''),'pub-box'+(done?' received':''),`aria-label="累计招募 ${goal} 次宝箱"`)
 }
 const picks=worker||candidates.length<2?'':`<div class="rt-picks">${candidates.map(i=>
  btn(route('hero')+'-pick-'+i,portrait(face(i)),'pick',on(i===focus)+' aria-label="'+names[i].fullName+'"')).join('')}</div>`
 const deal=btn(self+'-deal',`<b>每日特惠</b><span class="rt-prizes">${dealItems()}</span>
  <span class="rt-price">${p.offerDay>=dayOf()?'已兑换':pict('gem')+offer.jade}</span>`,'deal','aria-label="每日特惠 · 查看兑换内容"')
 const context=`<div class="rt-context">${picks}<span>${note}</span>${key?btn(key,label,'pub-link'):''}</div>`
 const draws=`<div class="rt-free">${worker?'空闲工匠 '+s.artisans:'已加入家臣 '+active.length}　·　${left?clock(left)+' 后免费':'本次免费'}</div>
  <div class="rt-actions">${btn(draw(left?'one':'free'),'<b>招募一次</b><span>'+(left?emblem('slips')+' × 1':'免费')+'</span>','minor',left&&p.tickets<1?'disabled':'')}
  ${btn(draw('ten'),'<b>招募10次</b><span>'+emblem('slips')+' × 10</span>','gold',p.tickets<10?'disabled':'')}</div>`
 return wrap('pub',title('赤松酒屋',from,`<div class="rt-counters">${count}</div>`)+
  deal+`<div class="rt-host">${portrait(lead)}</div>
  <div class="rt-chests">${btn(self+'-info',emblem('quest')+'<span>卡池详情</span>','pub-box')}${chest('box10')}${chest('box50')}</div>
  <div class="rt-pub-name"><span>${who}</span>${person.fullName}</div>
  <div class="rt-offer">${context}${draws}</div>
  <div class="rt-pools">${tab(false)}${tab(true)}</div>${pubPopup(p,pool,view,self,s.stock.jade)}`)
}

export function retainerPanel(s:State,id:string,demo=false):string|undefined{
 const pool=pubView.exec(id)
 if(id==='酒馆'||pool)return tavern(s,pool?.[1]==='worker',pool?.[2]===undefined?undefined:+pool[2],read(demo),Number(pool?.[3]),pool?.[4])
 const row=/^ret-list-([0-3])$/.exec(id),card=/^ret-detail-([0-5])-([0-3])-([0-3])-([0-4])$/.exec(id)
 if(id!=='英雄'&&!row&&!card)return
 const r=read(demo)
 if(!r)return wrap('list',title('家臣','关')+'<div class="rt-empty">无法读取战斗存档</div>')
 if(card)return detail(s,r,+card[1],+card[2],+card[3],+card[4])
 return list(s,r,row?+row[1]:0)
}

export function handleRetainer(s:State,id:string,api:Controls,demo=false):boolean{
 const jump=/^培养-([0-5])-([0-3])(?:-([0-4]))?$/.exec(id)
 if(jump){api.show(detailId(+jump[1],+jump[2],0,Number(jump[3]||0)));return true}
 if(id==='英雄'||id==='酒馆'||pubView.test(id)||/^ret-(?:list-[0-3]|detail-[0-5]-[0-3]-[0-3]-[0-4])$/.test(id)){
  api.show(id==='英雄'?listId(0):id==='酒馆'?'ret-pub-hero':id)
  return true
 }
 const order=pubAction.exec(id)
 if(order){
  const r=read(demo),home=id.replace('ret-draw-'+order[1]+'-','ret-pub-')
  if(!r){api.toast('无法读取战斗存档');return true}
  const result=transactPub(r,order[2] as PubPool,order[1] as PubAction,s.stock.jade)
  if(typeof result==='string'){api.show(home);api.toast(result);return true}
  const next={...s,artisans:s.artisans+result.workers,stock:{...s.stock,jade:s.stock.jade-result.spent}}
  if(!replaceProgress(demo,next,r)){api.toast('存档写入失败，未扣除材料');return true}
  s.saved=next.saved
  s.artisans=next.artisans
  s.stock.jade=next.stock.jade
  api.show(home+'-result')
  fx('recruit')
  return true
 }
 const action=/^ret-(level|star|mixed|awake|skill|recruit|equip|remove)-([0-5])-([0-3])(?:-([0-4]))?$/.exec(id)
 if(!action)return false
 const [,kind]=action,i=+action[2],f=+action[3],j=Number(action[4]||0),r=read(demo)
 const page=kind==='star'||kind==='mixed'?1:kind==='awake'?3:kind==='skill'?2:0
 const show=()=>api.show(detailId(i,page,f,kind==='skill'?j:0))
 if(!r){show();return true}
 let changed=false
 if(!party(s,r).includes(i)){
  if(kind==='recruit')changed=growth.recruit(r,i)
 }else if(kind==='level'&&canPay(r,i)){
  const before=r.levels[i]
  strengthen(r,i,false)
  changed=before!==r.levels[i]
 }else if(kind==='star'||kind==='mixed')changed=growth.rankUp(r,i,kind==='mixed')
 else if(kind==='skill'&&j<growth.count(i))changed=growth.learn(r,i,j)
 else if(kind==='awake')changed=growth.awaken(r,i)
 else if((kind==='equip'||kind==='remove')&&j<growth.equipment.length){
  changed=r.equipped[i][j]!==(kind==='equip')
  r.equipped[i][j]=kind==='equip'
 }
 if(!changed){show();return true}
 try{localStorage.setItem(battleSlot(demo),JSON.stringify(r))}
 catch{show();api.toast('战斗存档写入失败，未扣除材料');return true}
 api.save()
 show()
 fx(kind==='recruit'?'recruit':'upgrade')
 if(kind==='equip'||kind==='remove'){
  const gear=growth.equipment[j]
  api.toast(kind==='equip'?`穿戴${gear.name} · ${gear.effect}`:'已卸下'+gear.name)
 }
 return true
}
