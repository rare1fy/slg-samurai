import {record} from './civic.ts'
import {relief,previewAttrs,stockItem} from './items.ts'
import {icon} from '../art/preview/icons.mjs'
import {roster} from '../art/edo-cast/roster.js'
import {busts} from './cast-art.ts'
import {buildings,points,isChestOpen,mayMarch,nextPoint,zones} from './campaign.ts'
import {current} from './land.ts'
import {inWave} from './districtStory.ts'
import {keys,sites,lots,distance,home,type Site,type Point} from './design.ts'
import {free,bill,costs,forces,names,note,tactics,marches,availableSquad,squadForce,type Cost,type State,type Stock} from './game.ts'
import {credit,shiftPay} from './quest-payout.ts'

type Controls={
 receipt?:(pay:Cost,page:string)=>void
 show:(id:string)=>void,toast:(s:string)=>void,save:()=>void,close:()=>void,act:(id:string)=>void
}
type Journey={start:number,end:number}
type Contract={id:number,units:number}
type Scout={site:Site,actor:number}
type FieldState={
 cart?:Contract&Journey
 receipts:Contract[]
 orders:(Scout&Journey)[]
 reports:Scout[]
}
type CampaignSave=State&{field?:FieldState}
const empty=():FieldState=>({receipts:[],orders:[],reports:[]})
const read=(s:CampaignSave)=>s.field??empty()
const due=(s:State,t:Journey)=>s.clock>=t.end
const pad=(n:number)=>String(n).padStart(2,'0')
function time(t:number){
 const sec=Math.max(0,Math.ceil(t))
 return [Math.floor(sec/3600),Math.floor(sec/60)%60,sec%60].map(pad).join(':')
}
const meter=(s:State,t:Journey)=>{
 const value=Math.round(100*Math.max(0,Math.min(1,(s.clock-t.start)/(t.end-t.start))))
 return `<span class="field-meter" style="--progress:${value}%">${time(t.end-s.clock)}</span>`
}
const radar=buildings.findIndex(b=>b.style==='radar')
const market=buildings.find(b=>b.style==='merchant')!
const targets=keys(sites)
const siteIcons={rice:'food',bamboo:'wood',port:'herb',fort:'city'}
const isSite=(k:string):k is Site=>targets.some(t=>t===k)
const built=(s:State)=>s.campaign.levels[radar]>0
const chests=points.map((p,i)=>p.kind==='chest'?i:-1).filter(i=>i>=0)
function accessible(s:State,i:number){
 const c=s.campaign
 return s.scene==='city'&&!c.moving&&!!points[i]&&inWave(c,points[i])&&
  (isChestOpen(c,i)||nextPoint(c)===i)&&mayMarch(s,i)
}
export function fieldStatus(s:State){
 const f=read(s)
 return {
  trade:f.cart&&due(s,f.cart)?1:0,
  secret:f.orders.filter(t=>due(s,t)).length,
  radar:built(s)?chests.filter(i=>accessible(s,i)).length:0,
  tower:built(s)
 }
}

function pict(key:string){
 const id=key==='jade'?'gem':key
 // The HUD registers the new atlas once. Isolated panels use the original
 // vector emblems for any icon not present there.
 const source=typeof document!=='undefined'&&document.getElementById('shogun-'+id)
 const shape=source?`<use href="#shogun-${id}" x="-49" y="-49" width="98" height="98"/>`:icon(id,0,0,100)
 return `<svg aria-hidden="true" class="pict" viewBox="-50 -50 100 100">${shape}</svg>`
}
const btn=(a:string,t:string,cls='action',disabled=false,attrs='')=>
 `<button type="button" class="field-${cls}" data-act="field-${a}" ${disabled?'disabled':''} ${attrs}>${t}</button>`
const dot=(n:number)=>n?`<i class="field-count">${n}</i>`:''
const arrow='<svg viewBox="0 0 40 32" aria-hidden="true"><path d="M3 16 18 3v8h17v10H18v8Z" fill="currentColor" stroke="currentColor" stroke-width="3.5" stroke-linejoin="round"/></svg>'
const selected=(on:boolean)=>'aria-pressed="'+on+'"'
const header=(title:string,back='close',right='')=>`<header>${btn(back,arrow,'back',false,'aria-label="返回"')}<h1 id="heading">${title}</h1>${right}</header>`
const wrap=(kind:string,body:string)=>`<div class="field-view field-${kind}">${body}</div>`
const scroll=(body:string)=>`<div class="daily-scroll field-scroll">${body}</div>`
const amount=(k:Stock,n:number)=>`<span class="field-good" ${previewAttrs(stockItem(k,n))} aria-label="${names[k]} ${n}">${relief(k)}${names[k]} <b>${n}</b></span>`
const goods=(c:Cost)=>`<div class="field-goods">${keys(c).map(k=>amount(k,c[k]!)).join('')}</div>`
const tabs=(a:string,left:string,b:string,right:string,onRight:boolean)=>`<div class="field-tabs">${btn(a,left,'tab',false,selected(!onRight))}${btn(b,right,'tab',false,selected(onRight))}</div>`
const stamina=(s:State)=>btn('bag',pict('potion')+Math.floor(s.energy)+' / 120 ＋','supply',false,'aria-label="体力与背包"')

// Single-player delivery of the same bundle as the X21 supply screen.
// Use the town march speed in campaign.moveParty for the round trip.
const price=3
const cargo=(n:number):Cost=>({wood:60*n,food:60*n})
const travel=Math.ceil(2*distance(lots.castle.at,market.at)/6)
const stockLimit=(s:State)=>Math.floor(s.stock.jade/price)
const nextOrder=(f:FieldState)=>(f.receipts[0]?.id??0)+1
const wagon='<span class="field-wagon" aria-hidden="true"></span>'
function tradePage(s:State,units=1,history=false){
 const f=read(s),cart=f.cart,ready=cart&&due(s,cart)
 const top=header('马车贸易')+tabs('trade','我的马车'+dot(ready?1:0),'history','运单记录',history)
 if(history){
  const rows=f.receipts.map(r=>{
   return `<div class="field-record"><strong>第 ${r.id} 车　${lots.castle.name} · ${market.name}</strong><span>已签收</span>
    <div>付出勾玉 ${r.units*price}</div>${goods(cargo(r.units))}</div>`
  }).join('')
  return wrap('trade',top+scroll(rows||`<div class="field-empty">${pict('quest')}还没有签收过马车</div>`)+btn('trade','返回马车','action foot'))
 }
 if(cart)units=cart.units
 const max=stockLimit(s),id=cart?.id??nextOrder(f)
 const route=`<div class="field-road"><div>${lots.castle.name}<i class="scene-gain-arrow" aria-hidden="true"></i>${market.name}</div>${wagon}
  <div class="field-status">${cart?ready?'货物已送达':meter(s,cart):'往返 '+time(travel)}</div></div>`
 const count=cart?`<strong>${units} 批</strong>`:`<div class="field-counts">${btn('quote-'+(units-1),'−','adjust',units<=1,'aria-label="减少一批"')}
  <strong>${units} 批</strong>${btn('quote-'+(units+1),'＋','adjust',units>=max,'aria-label="增加一批"')}</div>`
 const manifest=`<div class="field-manifest">
  <div><b>第 ${id} 车 · 补给</b>${count}</div>
  <div><span>现有</span>${amount('jade',Math.floor(s.stock.jade))}</div>
  <div><span>${cart?'已付':'发车支付'}</span>${amount('jade',price*units)}</div>
  <div><span>回城签收</span>${goods(cargo(units))}</div>
 </div>`
 const action=cart?btn('receive-'+id,ready?'签收货物':'运送中','action foot',!ready):
  max<units?btn('bag','勾玉不足 · 查看背包','action foot'):
  btn('send-'+units+'-'+id,'确认发车','action foot')
 return wrap('trade',top+route+scroll(manifest)+action)
}

const agents=[
 {id:132,image:busts[132]},
 {id:147,image:busts[147]},
 {id:170,image:busts[170]},
 {id:142,image:busts[142]},
 {id:153,image:busts[153]}
]
const squad=(s:State)=>agents.filter(a=>a.id===132||a.id===147||s.land?.members.includes(a.id))
const name=(actor:number)=>roster.get(String(actor))!.fullName
const occupied=(s:State,actor:number)=>read(s).orders.some(o=>o.actor===actor&&!due(s,o))
const scoutTime=(s:State,k:Site)=>(6+2*targets.indexOf(k))*(s.formation===2?.55:1)
const fieldCost=(s:State)=>costs[s.formation]
// Share read-only route data with the pxui screens. Spending, saving and
// dispatch remain centralized in handleField.
export {read,due,time,radar,market,targets,siteIcons,isSite,chests,accessible,
 price,cargo,travel,stockLimit,nextOrder,squad,name,occupied,scoutTime,fieldCost}
const mark=(key:string)=>`<i class="field-mark">${pict(key)}</i>`
function scouts(s:State,treasure=false){
 const f=read(s),ready=f.orders.filter(t=>due(s,t)).length
 const open=chests.filter(i=>accessible(s,i)).length
 const total=treasure?chests.length:targets.length
 const completed=treasure?chests.filter(i=>s.campaign.won.includes(i)).length:f.reports.length
 const top=header('秘密行动','close',stamina(s))+tabs('secret','行动'+dot(ready),'treasure','秘藏'+dot(open),treasure)
 const lead=`<div class="field-intro"><img alt="" src="${agents[0].image}"><div>
  <b>${treasure?'街区秘藏':'侦察据点'}</b>
  <span>${treasure?'已收取':'已呈报'}　${completed} / ${total}</span>
  <span class="field-progress"><i style="width:${100*completed/total}%"></i></span>
 </div></div>`
 if(treasure){
  const guide=(label:string)=>s.scene==='city'?btn('guide',label,'action muted'):btn('home','返回主城','action muted')
  const known=chests.filter(i=>points[i].area<=s.campaign.opened)
  const rows=known.map(i=>{
   const p=points[i],won=s.campaign.won.includes(i)
   const action=won?'<span class="field-done">已取</span>':accessible(s,i)?btn('point-'+i,'前往'):
    guide(isChestOpen(s.campaign,i)?'查看进度':'查看任务')
   return `<div class="field-row">${mark('gift')}<div><b>${zones[p.area-1].name}</b>${goods({jade:25,coin:250})}</div>${action}</div>`
  }).join('')
  const pending=s.campaign.opened<zones.length?`<div class="field-next"><span>${zones[s.campaign.opened].name} · 尚未探索</span>${guide('查看任务')}</div>`:''
  return wrap('secret',top+lead+scroll(rows+pending))
 }
 const entries=targets.map(k=>{
  const q=f.orders.find(t=>t.site===k),done=f.reports.find(r=>r.site===k)
  const result=done?'<span class="field-done">已呈报</span>':q?
   due(s,q)?btn('report-'+k,'领取'):btn('brief-'+k,'查看','action muted'):btn('brief-'+k,'派遣')
  const status=done?name(done.actor)+' · '+(s.owned.includes(k)?'已占领':'守军 '+sites[k].guard):
   q?name(q.actor)+(due(s,q)?' · 已返回':'　'+time(q.end-s.clock)):'Lv.'+sites[k].level+'　'+time(scoutTime(s,k))
  return `<div class="field-row">${mark(siteIcons[k])}<div><b>${sites[k].name}</b><span>${status}</span>${!done?goods(shiftPay):''}</div>${result}</div>`
 }).join('')
 return wrap('secret',top+lead+scroll(entries)+(ready>1?btn('report-all','全部领取 · '+ready,'action foot'):''))
}
function briefing(s:State,k:Site,selectedId?:number){
 const f=read(s),q=f.orders.find(o=>o.site===k),staff=squad(s)
 const actor=q?.actor??staff.find(a=>a.id===selectedId&&!occupied(s,a.id))?.id??staff.find(a=>!occupied(s,a.id))?.id
 const cards=staff.filter(a=>!q||a.id===actor).map(a=>{
  const busy=occupied(s,a.id)
  return btn('brief-'+k+'-'+a.id,`<img alt="" src="${a.image}"><span>${name(a.id)}</span>${busy&&!q?'<i>执行中</i>':''}`,
   'face',busy||!!q,selected(a.id===actor))
 }).join('')
 const cost=fieldCost(s)
 const action=q?btn('report-'+k,due(s,q)?'领取报酬':'侦察中','action foot',!due(s,q)):
  s.energy<cost?btn('bag','体力不足 · 查看背包','action foot'):
  btn('dispatch-'+k+'-'+(actor??0),actor?'派出'+name(actor):'无人空闲','action foot',!actor)
 return wrap('secret',header('行动详情','secret',stamina(s))+scroll(`<div class="field-detail">
  ${mark(siteIcons[k])}<strong>侦察${sites[k].name} · Lv.${sites[k].level}</strong>
  <span>${q?meter(s,q):tactics[s.formation]+'　往返 '+time(scoutTime(s,k))+'　体力 −'+cost}</span>
  <b>行动报酬</b>${goods(shiftPay)}
  <b>${q?'执行人':'选择执行人'}</b><div class="field-staff">${cards}</div>
 </div>`)+action)
}

// Project the real world positions and via points onto one survey. Campaign
// encounters use their own map and are only offered when the city permits it.
const xy=([x,y]:Point)=>[50+5.7*x,47+3.25*y]
const routes=targets.map(k=>`<polyline points="${[home,...sites[k].via,sites[k].at].map(p=>xy(p).join(',')).join(' ')}"/>`).join('')
const tower=`<svg class="field-tower" viewBox="0 0 100 118" aria-hidden="true">
 <g stroke="#3d2920" stroke-width="3.5" stroke-linejoin="round">
 <path fill="#94553a" d="m28 56-11 52h10l7-31 27 30h10L40 68h22l9 40h11l-9-52z"/>
 <path fill="#d2934c" d="m32 61-7 38 37-37 7 6-37 38h-13l7-46z"/>
 <path fill="#f0bc68" d="M21 26h58v31H21z"/><path fill="#25394a" d="M30 32h41v19H30z"/>
 <path fill="#f85d26" stroke="none" d="M41 51q-8-7 3-16l2 4 6-13 7 12 3-3q7 15-4 16z"/>
 <path fill="#ffdc5f" stroke="none" d="M50 50q-6-3 1-12 9 8 4 12z"/>
 <path fill="#304958" d="M5 27Q25 26 49 6q20 16 46 21l-9 5H14z"/>
 <path fill="#87482e" d="M12 53h76v11H12z"/><path d="M15 49h70M17 55V43m66 12V43M50 5V1"/>
 </g></svg>`
function watch(s:State,focus?:Site){
 const rank=s.campaign.levels[radar]||0,place=buildings[radar].name
 const top=header('瞭望 · '+place,'close',stamina(s))
 const canBuild=s.campaign.cleared>=buildings[radar].area
 if(!rank){
  const ready=s.campaign.ready?.includes(radar)
  const text=ready?'已完工，点建筑上方的锤子':canBuild?'建成烽火楼后开放':'收复'+zones[buildings[radar].area-1].name+'，建造烽火楼'
  const go=canBuild&&(!s.land?.active||current(s)?.index===radar||ready)
  return wrap('radar',top+`<div class="field-locked">${tower}<b>${place}尚未启用</b><span>${text}</span></div>`+
   (go?btn('tower','前往烽火楼','action foot'):s.scene==='city'?btn('guide','查看当前任务','action foot'):btn('home','返回主城','action foot')))
 }
 const k=focus??s.march?.site??targets.find(t=>!s.owned.includes(t))??targets[0]
 const p=sites[k],won=s.owned.includes(k),active=marches(s),m=active.find(a=>a.site===k),q=availableSquad(s)
 const markers=targets.map(t=>{
  const [x,y]=xy(sites[t].at)
  const outbound=active.some(a=>a.site===t)
  const state=outbound?' outbound':s.owned.includes(t)?' taken':''
  return btn('radar-'+t,`${pict(outbound?'horse':s.owned.includes(t)?'alliance':siteIcons[t])}<b>${sites[t].name}</b>`,
   'pin'+state,false,`style="left:${x}%;top:${y}%" ${selected(t===k)}`)
 }).join('')
 const [x,y]=xy(home)
 const map=`<div class="field-map">
  <svg class="field-roads" viewBox="0 0 100 100" aria-hidden="true">${routes}</svg>
  ${btn('tower',tower+'<b>Lv.'+rank+'</b>','origin',false,`aria-label="前往烽火楼" style="left:${x}%;top:${y}%"`)}
  ${markers}</div>`
 const state=m?(m.load?'采集中　':'行军中　')+time(m.left):won?'已占领':'守军 '+p.guard+'　我军 '+(q?squadForce(s,q):forces(s))
 const detail=`<div class="field-row field-target">${mark(siteIcons[k])}<div><b>${p.name} · Lv.${p.level}</b><span>${state}</span></div>${btn('site-'+k,m?'查看行军':won?'查看':'查看目标')}</div>`
 const n=nextPoint(s.campaign)
 const battle=accessible(s,n)?btn('point-'+n,'战场 '+points[n].label,'minor'):''
 const opened=chests.filter(i=>accessible(s,i)).length
 const extra=`<div class="field-locations">${battle}${btn('treasure','秘藏'+dot(opened),'minor')}${btn('archive','押送档案','minor')}</div>`
 const status=`<div class="field-scan"><span>${place} Lv.${rank}</span><span>占领 ${s.owned.length} / ${targets.length}</span></div>`
 return wrap('radar',top+status+map+detail+extra+btn('search','搜索据点','action foot'))
}

export function fieldPanel(s:State,id:string):string|undefined{
 if(!free(s))return
 if(id==='马车贸易'||id==='field-trade')return tradePage(s)
 if(id==='field-history')return tradePage(s,1,true)
 if(id==='秘密行动'||id==='field-secret')return scouts(s)
 if(id==='field-treasure')return scouts(s,true)
 if(id==='瞭望'||id==='field-radar')return watch(s)
 if(!id.startsWith('field-'))return
 const [,action,key,param]=id.split('-')
 if(action==='quote'&&Number.isSafeInteger(+key)){
  return tradePage(s,Math.max(1,Math.min(+key,stockLimit(s))))
 }
 if(action==='brief'&&isSite(key))return read(s).reports.some(o=>o.site===key)?scouts(s):briefing(s,key,+param)
 if(action==='radar'&&isSite(key))return watch(s,key)
}

export function handleField(s:CampaignSave,id:string,api:Controls):boolean{
 if(!id.startsWith('field-'))return false
 const [,action,key,param]=id.split('-')
 if(action==='close'){api.close();return true}
 if(!free(s)){api.toast('请先完成当前任务');return true}
 const f=read(s)
 function back(page:string,message:string){
  api.show(page);api.toast(message);return true
 }
 function commit(page:string,message:string,pay?:Cost){
  s.field=f
  note(s,message);api.save()
  if(pay&&api.receipt){api.receipt(pay,page);return true}
  api.show(page);return true
 }
 if(action==='send'){
  const n=+key
  if(f.cart||!Number.isSafeInteger(n)||n<1||+param!==nextOrder(f))return back('马车贸易','请重新核对运单')
  if(n>stockLimit(s))return back('马车贸易','勾玉不足')
  s.stock.jade-=n*price
  f.cart={id:+param,units:n,start:s.clock,end:s.clock+travel}
  return commit('马车贸易','马车出发 · 勾玉 −'+n*price)
 }
 if(action==='receive'){
  const c=f.cart
  if(!c||c.id!==+key)return back('马车贸易','请查看当前运单')
  if(!due(s,c))return back('马车贸易','马车还在路上')
  const income=cargo(c.units)
  credit(s,income)
  f.receipts.unshift({id:c.id,units:c.units})
  f.receipts.length=Math.min(f.receipts.length,10)
  record(s,'trade')
  delete f.cart
  return commit('马车贸易','马车签收 · '+bill(income),income)
 }
 if(action==='dispatch'){
  const actor=+param
  if(!isSite(key)||[...f.orders,...f.reports].some(q=>q.site===key))return back('秘密行动','请查看最新行动')
  if(!squad(s).some(a=>a.id===actor)||occupied(s,actor))return back('秘密行动','请重新选择执行人')
  if(s.energy<fieldCost(s))return back('秘密行动','体力不足')
  s.energy-=fieldCost(s)
  f.orders.push({site:key,actor,start:s.clock,end:s.clock+scoutTime(s,key)})
  return commit('秘密行动',name(actor)+'出发侦察'+sites[key].name)
 }
 if(action==='report'){
  const orders=f.orders.filter(o=>(o.site===key||key==='all')&&due(s,o))
  if(!orders.length)return back('秘密行动','暂无可领取的回报')
  const income:Cost={}
  for(const k of keys(shiftPay))income[k]=orders.length*shiftPay[k]
  credit(s,income)
  f.orders=f.orders.filter(o=>!orders.includes(o))
  record(s,'scout',orders.length)
  for(const o of orders)f.reports.push({site:o.site,actor:o.actor})
  return commit('秘密行动','行动报酬 · '+bill(income),income)
 }
 if(action==='point'){
  if(!Number.isInteger(+key)||!accessible(s,+key))return back('field-treasure','请先完成当前任务')
  api.act('pt-'+key);return true
 }
 if(action==='guide'){api.act('令');return true}
 if(action==='home'){api.act('city');return true}
 if(action==='bag'){api.act('背包');return true}
 if(action==='tower'){
  if(!built(s)&&(s.campaign.cleared<buildings[radar].area||
     s.land?.active&&current(s)?.index!==radar&&!s.campaign.ready?.includes(radar)))return back('瞭望','请先完成当前任务')
  api.act('b-'+radar);return true
 }
 if(action==='search'||action==='site'||action==='archive'){
  if(!built(s))return back('瞭望','先建造烽火楼')
  if(action==='site'&&!isSite(key))return false
  api.act(action==='archive'?'烽火':action==='search'?'搜索':'s-'+key)
  return true
 }
 if(['trade','history','quote','secret','treasure','brief','radar'].includes(action)){
  api.show(id);return true
 }
 return false
}
