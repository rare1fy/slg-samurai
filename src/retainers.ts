import './retainers.css'
import {available,cost,createRoster,heroes,strengthen,type Roster as BaseRoster} from './battle/combat.ts'
import {battleSlot,validRoster} from './saves.ts'
import {bill,enough,forces,free,tactics,type State} from './game.ts'
import {current} from './land.ts'
import {buildings,zones} from './campaign.ts'
import {battlePortrait} from './engine/portraits.ts'
import {roster as cast,ids} from '../art/edo-cast/roster.js'
import {busts} from './cast-art.ts'
const host=busts[148]
import {pict} from './hud.js'
import {fx} from './foley.ts'
import * as growth from '../art/edo-ui/runtime/progression.mjs'

// The Vite battle plugin uses this same progression table and save extension.
type Roster=BaseRoster&{
 steps:number[],books:number,skills:number[][],pieces:number[],recruits:boolean[],
 awake:number[],awakePieces:number[],wild:Record<string,number>
}
type Controls={show:(id:string)=>void,toast:(s:string)=>void,save:()=>void,close:()=>void}
const filters=['全部','前卫','远攻','医治']
const pages=['属性','星级','技能','觉醒']
const pub=buildings.findIndex(b=>b.name==='赤松酒屋')
const names=heroes.map(h=>cast.get(String(ids[h.role==='genji'?'gang':h.role as keyof typeof ids]))!)
const face=(i:number)=>battlePortrait(heroes[i].role)
const portrait=(url:string)=>`<img src="${url}" alt="" draggable="false">`
const number=(n:number)=>n.toLocaleString('zh-CN')
const btn=(key:string,text:string,cls:string,attrs='')=>
 `<button type="button" class="rt-${cls}" data-act="${key}" ${attrs}>${text}</button>`
const on=(active:boolean)=>'aria-pressed="'+active+'"'
const arrow='<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M22 5 3 24l19 19v-9h22V14H22Z" fill="#fff1ca" stroke="#724823" stroke-width="2" stroke-linejoin="round"/><path d="m8 23 12-12v6h21" fill="none" stroke="#fff"/></svg>'
const back=(to:string)=>btn(to,arrow,'back','aria-label="返回"')
const stat=(icon:string,label:string,n:number)=>`<span aria-label="${label} ${n}">${pict(icon)}${label} <b>${number(n)}</b></span>`
const scores=(r:Roster)=>`<div class="rt-counters">${stat('star','经验',r.experience)}${stat('quest','技能书',r.books)}</div>`
const wrap=(cls:string,body:string)=>`<div class="retainer-view rt-${cls}">${body}</div>`
const title=(name:string,to:string,right='')=>
 `<div class="rt-head">${back(to)}<strong id="heading">${name}</strong>${right}</div>`
const stars=(n:number)=>`<span class="rt-stars" aria-label="${n}星">${[1,2,3,4,5].map(k=>
 `<svg viewBox="0 0 36 34" aria-hidden="true" class="${n>=k+5?'red':n>=k?'lit':''}"><path d="M18 1 23 11 35 13 26 22 29 33 18 27 7 33 10 22 1 13 13 11Z" stroke="#492510" stroke-linejoin="round" stroke-width="1.5"/><path d="M18 3V18L3 14 14 12Z M18 18 24 21 27 31Z M18 18 9 30 11 21Z" fill="white" opacity=".48"/><path d="M18 18 33 14 25 21 27 31ZM18 18V3L22 12Z" fill="#873203" opacity=".4"/></svg>`).join('')}</span>`

// Use the very same roster that the battle preparation screen reads and the
// manual save snapshots. Never replace an unreadable save with a fresh party.
function read(demo:boolean):Roster|undefined{
 try{
  const raw=localStorage.getItem(battleSlot(demo))
  if(raw===null)return growth.init(createRoster(),demo)
  const r=JSON.parse(raw)
  if(validRoster(r))return growth.init(r,demo)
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
 const tabs=filters.map((name,k)=>btn(listId(k),name,'tab',on(f===k))).join('')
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
    <span class="rt-info"><b>${name}</b><span>${status}</span>${usable?stars(r.stars[i]):`碎片 ${r.pieces[i]}/${growth.unitCost}`}</span>
    ${ready?'<i class="rt-dot" aria-hidden="true"></i>':''}`,
   'card '+growth.rarity[i]+(usable?'':' reserve'),`aria-label="${name} ${status} ${usable?r.stars[i]+'星':''}${ready&&usable?' 可修行':''}"`)
 }).join('')
 const team=`<div class="rt-formation">${pict('horse')}<div><strong>${tactics[s.formation]}</strong><span>我军战力　${number(forces(s))}</span></div>${btn('编队','编队','minor')}</div>`
 return wrap('list',title('家臣','关',scores(r))+
  `<div class="rt-filters">${tabs}</div>
   <div class="rt-scroll"><div class="rt-grid">${cards}</div>${cards?'':'<div class="rt-empty">尚未上阵</div>'}</div>
   ${team}<div class="rt-bottom">${btn('ret-pub-hero-'+f,pict('lantern')+'招募家臣','gold')}</div>`)
}
function figures(r:Roster,i:number,s:State){

 const a=growth.attributes(r,i,forces(s),heroes[i])
 return {...a,strength:growth.rating(a)}
}
function drill(i:number,page:number,j:number,need:string){
 return btn(`演习-${i}-${page}-${j}`,`<b>武场演习</b><span>${need}</span>`,'gold')
}
function attributes(s:State,r:Roster,i:number,f:number,canTrain:boolean){
 const {attack,hp,defense,resist}=figures(r,i,s),price={coin:s.hero*150,food:s.hero*25}
 const rank=i===0&&free(s)?s.hero>=6?'<span class="rt-max">武艺已满级</span>':
  btn('修习',`<b>修习武艺</b><span>${bill(price)}</span>`,'minor',enough(s,price)?'':'disabled'):''
 const lv=r.levels[i],need=cost(lv)
 const level=!canTrain?recruitButton(r,i,f):lv>=growth.levelCap?'<span class="rt-max">等级已满</span>':
  canPay(r,i)?btn(`ret-level-${i}-${f}`,`<b>升级</b><span>${need} 经验</span>`,'gold'):drill(i,0,0,'升级需 '+need+' 经验')
 const notes=i===0&&free(s)?'奉行武艺 '+s.hero+' 段'+(s.hero<6?'　修习后我军战力 +35':''):''
 return `<div class="rt-data">
   <div class="rt-band">Lv.${lv} ${stars(r.stars[i])}</div>
   <div class="rt-stats"><div>攻击<b>${number(attack)}</b></div><div>体力<b>${number(hp)}</b></div><div>防御<b>${number(defense)}</b></div><div>减伤<b>${Math.round(resist*100)}%</b></div></div>
  </div><div class="rt-actions">${level}${rank}</div><div class="rt-hint">${notes}</div>`
}
function promotion(s:State,r:Roster,i:number,f:number,canTrain:boolean,wake:boolean){
 const n=r.stars[i],awake=r.awake[i],full=wake?awake>=growth.capAwake:n>=10
 const now=figures(r,i,s),next=figures(growth.preview(r,i,wake?'awake':'star'),i,s)
 const row=(what:string,k:'attack'|'hp'|'defense')=>`<div><span>${what}</span><b>${number(now[k])}</b>${full?'':`<i>➜</i><strong>${number(next[k])}</strong>`}</div>`
 const {owned,can,extra,wild,need}=growth.supply(r,i)
 const heading=wake?'觉醒 '+awake+' / '+growth.capAwake:stars(n)+n+' 星 '+(full?'':r.steps[i]+' / 5 阶')
 let controls=''
 if(!canTrain)controls=recruitButton(r,i,f)
 else if(full)controls='<span class="rt-max">'+(wake?'觉醒圆满':'已满星')+'</span>'
 else if(wake){
  const amount=growth.wakeCost(r,i),stock=r.awakePieces[i]
  controls=n<10?btn(detailId(i,1,f),'需 10 星 · 前往升星','gold'):
   stock>=amount?btn(`ret-awake-${i}-${f}`,`<b>觉醒</b><span>觉醒碎片 ${stock} / ${amount}</span>`,'gold'):
   drill(i,3,0,'觉醒碎片 '+stock+' / '+amount)
 }else{
  const material='专属碎片 '+owned+' / '+need
  if(extra)controls=btn(`ret-mixed-${i}-${f}`,`<b>通用升星</b><span>专属 ${owned}　通用 ${wild}/${extra}</span>`,'minor',can?'':'disabled')
  controls+=extra?drill(i,1,0,material):btn(`ret-star-${i}-${f}`,`<b>升星</b><span>${material}</span>`,'gold')
 }
 return `<div class="rt-data">
  <div class="rt-band">${heading}</div>
  <div class="rt-compare">${row('攻击','attack')}${row('体力','hp')}${row('防御','defense')}</div>
  </div><div class="rt-actions">${controls}</div>`
}
function slots(r:Roster,i:number,j:number,f:number){
 return '<div class="rt-abilities">'+r.skills[i].map((_,k)=>{
  const v=growth.skill(r,i,k)
  const icon=['sword','fan','hero','potion','star'][k]
  return btn(detailId(i,2,f,k),pict(icon)+'<span>'+(v.locked?'未解锁':'Lv.'+v.lv)+'</span>','ability',
   on(k===j)+' aria-label="'+(k?growth.passive[k]:heroes[i].skill)+'"')
 }).join('')+'</div>'
}
function ability(r:Roster,i:number,f:number,canTrain:boolean,j:number){
 const v=growth.skill(r,i,j),h=heroes[i],name=j?growth.passive[j]:h.skill
 const description=j?'战斗中'+growth.skillType[j]+'提升 '+v.effect+'%':h.description+(i===2?'治疗效果':'战技威力')+' '+v.effect+'%'
 const hint=v.locked?'达到 '+v.needLv+' 级'+(v.needStar?'、'+v.needStar+' 星':'')+' 后解锁':description
 const next=r.stars[i]<v.needStar?1:0
 const action=!canTrain?recruitButton(r,i,f):v.locked?btn(detailId(i,next,f),next?'前往升星':'前往升级','gold'):
  v.lv>=v.max?'<span class="rt-max">'+(j===4?'固定 1 级':'技能已满级')+'</span>':
  r.stars[i]<v.gate?btn(detailId(i,1,f),'需 '+v.gate+' 星 · 前往升星','gold'):
  v.ready?btn(`ret-skill-${i}-${f}-${j}`,`<b>升级</b><span>技能书 ${r.books} / ${v.books}</span>`,'gold'):
  drill(i,2,j,'技能书 '+r.books+' / '+v.books)
 return `<div class="rt-data"><div class="rt-band">${name}　${v.locked?'未解锁':'Lv.'+v.lv+' / '+v.max}</div>
  <div class="rt-skill"><strong>${j?'被动':'自动施放'}</strong>${hint}</div></div>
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
  `<div class="rt-position">${pict(heroes[i].front?'hero':'fan')}${names[i].job} · ${heroes[i].front?'前阵':'后阵'}</div>
  <div class="rt-hero">${portrait(face(i))}</div>${step(-1)}${step(1)}${page===2?slots(r,i,j,f):''}
   <div class="rt-dossier"><div class="rt-value" aria-label="战力 ${strength}">${pict('sword')} ${number(strength)}</div>
   ${body}${scores(r)}</div><div class="rt-pages">${tabs}</div>`)
}

function tavern(s:State,worker:boolean,filter:number|undefined,r:Roster|undefined,pick:number){
 const from=filter===undefined?'关':listId(filter)
 const route=(id:string)=>'ret-pub-'+id+(filter===undefined?'':'-'+filter)
 const b=current(s),sworn=s.land?.members.includes(142)
 const summon=b?.kind==='summon'&&b.actor===142,hire=b?.post==='claim'&&b.amount
 const open=s.campaign.workers.includes(pub)&&!!s.campaign.levels[pub]
 const active=r?party(s,r):[]
 const candidates=r&&!summon?filtered(0).filter(i=>!active.includes(i)):[]
 const focus=candidates.includes(pick)?pick:candidates.find(i=>recruits(r!,i))??candidates[0]??4
 const person=worker?buildings[pub].staff:names[focus]
 const who=worker?'掌柜':sworn&&focus===4?'家臣':person.job
 const lead=worker?host:face(focus)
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
 }else if(r&&candidates.length){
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
 const count=worker?stat('ronin','空闲工匠',s.artisans):stat('hero','家臣',active.length)
 const picks=worker||candidates.length<2?'':`<div class="rt-picks">${candidates.map(i=>
  btn(route('hero')+'-pick-'+i,portrait(face(i)),'pick',on(i===focus)+' aria-label="'+names[i].fullName+'"')).join('')}</div>`
 return wrap('pub',title('赤松酒屋',from,`<div class="rt-counters">${count}</div>`)+
  `<div class="rt-lamp">${pict('lantern')}</div>
  <div class="rt-host">${portrait(lead)}</div>${picks}
  <div class="rt-pub-name"><span>${who}</span>${person.fullName}</div>
  <div class="rt-offer">${note}${key?btn(key,label,'gold'):''}</div>
  <div class="rt-pools">${tab(false)}${tab(true)}</div>`)
}

export function retainerPanel(s:State,id:string,demo=false):string|undefined{
 const pool=/^ret-pub-(hero|worker)(?:-([0-3]))?(?:-pick-([0-5]))?$/.exec(id)
 if(id==='酒馆'||pool)return tavern(s,pool?.[1]==='worker',pool?.[2]===undefined?undefined:+pool[2],read(demo),Number(pool?.[3]))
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
 if(id==='英雄'||id==='酒馆'||/^ret-(?:list-[0-3]|detail-[0-5]-[0-3]-[0-3]-[0-4]|pub-(hero|worker)(?:-[0-3])?(?:-pick-[0-5])?)$/.test(id)){
  api.show(id==='英雄'?listId(0):id)
  return true
 }
 const action=/^ret-(level|star|mixed|awake|skill|recruit)-([0-5])-([0-3])(?:-([0-4]))?$/.exec(id)
 if(!action)return false
 const [,kind]=action,i=+action[2],f=+action[3],j=Number(action[4]||0),r=read(demo)
 const page=kind==='star'||kind==='mixed'?1:kind==='awake'?3:kind==='skill'?2:0
 const show=()=>api.show(detailId(i,page,f,j))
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
 if(!changed){show();return true}
 try{localStorage.setItem(battleSlot(demo),JSON.stringify(r))}
 catch{show();api.toast('战斗存档写入失败，未扣除材料');return true}
 api.save()
 show()
 fx(kind==='recruit'?'recruit':'upgrade')
 return true
}
