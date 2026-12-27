import './story-panels.css'
import {points,zones} from './campaign.ts'
import {sites} from './design.ts'
import type {State} from './game.ts'
import {researchPanel} from './research.ts'
import {current,type Beat} from './land.ts'
import {bountyPay} from './quest-payout.ts'
import {busts as faces} from './cast-art.ts'

type Pict=(name:string,size?:number)=>string
const header=(pict:Pict,ico:string,name:string,closable=true)=>
 '<h1 id="heading">'+pict(ico)+name+(closable?'<button class="close" data-act="关" aria-label="关闭">×</button>':'')+'</h1>'
const btn=(act:string,text:string,cls='',icon='',pict?:Pict)=>
 '<button class="'+cls+'" data-act="'+act+'">'+(icon&&pict?pict(icon):'')+text+'</button>'

type Outlaw={actor:number,alias:string,name:string,place:string,area:number,pointLabel?:string}
const sixOutlaws:Outlaw[]=[
 {actor:166,alias:'黑狼',name:'水野源太',place:'烽火楼',area:2,pointLabel:'2-5'},
 {actor:126,alias:'蛮牛',name:'杉山熊藏',place:'河畔工地',area:4,pointLabel:'4-3'},
 {actor:156,alias:'水獭',name:'谷口右京',place:'银川总坛',area:11,pointLabel:'11-4'},
 {actor:172,alias:'赤焰',name:'赤坂传次',place:'山砦火场',area:2,pointLabel:'2-4'},
 {actor:174,alias:'伏弓',name:'弓削绿',place:'刀锻冶坊',area:3,pointLabel:'3-3'},
 {actor:176,alias:'鬼将',name:'鬼头玄蕃',place:'西门夜袭',area:1}
]
function pointWon(s:State,label?:string){
 if(!label)return false
 const idx=points.findIndex(p=>p.label===label)
 return idx>=0&&s.campaign.won.includes(idx)
}
function outlawStatus(s:State,o:Outlaw,beat?:Beat){
 const l=s.land
 const captured=o.actor===176?!!l?.done.includes(64):
  pointWon(s,o.pointLabel)||!!l?.prisoners.includes(o.actor)
 const claimNow=beat?.kind==='reward'&&beat.index===o.area
 const active=beat?.kind==='bounty'&&beat.index===o.area||
  (!captured&&s.campaign.opened>=o.area)
 const unlocked=captured||active||s.campaign.cleared>=o.area-1
 return {captured,claimNow,active,unlocked}
}

export function wantedBoard(s:State,pict:Pict,beat?:Beat){
 const l=s.land
 const statuses=sixOutlaws.map(o=>({o,st:outlawStatus(s,o,beat)}))
 const caught=statuses.filter(x=>x.st.captured).length
 const scarDone=!!s.trial?.done
 const cards=statuses.map(({o,st})=>{
  const cls='sp-card'+(st.claimNow?' is-ready':st.active?' is-target':st.unlocked?'':' is-locked')
  const stamp=st.captured?(o.actor===176?'<span class="sp-stamp">击溃</span>':'<span class="sp-stamp">伏法</span>'):''
  const pill=st.claimNow?'<span class="sp-pill ready">待领赏 · 勾玉 +'+bountyPay.jade+'</span>':
   st.captured?(o.actor===176?'<span class="sp-pill done">已逐出赤松</span>':'<span class="sp-pill done">已伏法 ✓</span>'):
   st.active?'<span class="sp-pill active">追缉中</span>':'<span class="sp-pill">迷雾未散</span>'
  return '<article class="'+cls+'"><div class="sp-portrait"><img src="'+faces[o.actor]+'" alt="">'+stamp+'</div>'+
   '<b>'+o.alias+' · '+o.name+'</b><small>盘踞：'+o.place+'</small>'+pill+'</article>'
 }).join('')
 const tip=caught>=6?'六恶尽数伏法，赤松与银川彻底太平！':
  caught>=3?'幕府悬赏连破大案，全城百姓都在看着奉行所！':
  '先擒下「黑狼」「蛮牛」「水獭」等赤鬼众恶首，彻底收复城外故土！'
 const notice=beat?'<p class="sp-lead">'+beat.detail+'</p>':''
 const foot=beat&&l
  ?'<div class="duty-receipt">'+btn('任务簿','任务目录','alt','quest',pict)+btn('办妥-'+l.cursor,beat.action||(beat.kind==='reward'?'盖印领赏':'接下悬赏'),'',beat.kind==='reward'?'gift':'quest',pict)+'</div>'
  :'<div class="sp-actions">'+btn('令','前往当前追捕','','sword',pict)+btn('评星','领地功绩','alt','star',pict)+'</div>'
 return header(pict,'quest','赤鬼六恶 · 悬赏榜')+
  '<div class="sp-view">'+
  '<div class="sp-meta"><span>幕府甲级通缉榜（刀疤佐助：'+(scarDone?'已收押':'待审')+'）</span><em>已伏法 '+caught+' / 6</em></div>'+
  notice+
  '<div class="sp-grid">'+cards+'</div>'+
  '<div class="sp-track"><div class="sp-meta" style="padding:0;border:0;background:none"><span>清剿总赏格</span><span>'+caught+' / 6</span></div>'+
  '<div class="sp-track-bar"><i style="width:'+Math.round(caught/6*100)+'%"></i></div></div>'+
  '<div class="sp-advisor"><img src="'+faces[139]+'" alt=""><span>大场源藏：「'+tip+'」</span></div>'+
  foot+'</div>'
}

export type CommendationKind='heir'|'wolf'
export function commendationPanel(kind:CommendationKind,mode:'claim'|'use',pict:Pict){
 const heir=kind==='heir'
 const use=mode==='use'
 const label=heir?'平定赤鬼众':'擒获黑狼'
 const action=use?'使用嘉奖令':'收下嘉奖令'
 const document='<span class="merit-paper"><i>桐</i><small>幕 府 御 赐</small><strong>嘉奖令</strong><b>赤松奉行　景久</b><em>'+label+'</em><u>奉行<br>之印</u></span>'
 return '<div class="ceremony-view merit-view" role="group" aria-label="'+action+'"><div class="merit-rays"></div>'+
  (use?document+'<button data-act="嘉奖-用" class="merit-use">'+action+'<small>开设'+(heir?'疗伤所':'武道训练场')+'</small></button>':
   '<button data-act="嘉奖-收" class="merit-claim" aria-label="'+action+'">'+document+'<small>轻触收下</small></button>')+'</div>'
}

export function interphonePanel(b:Beat,cursor:number,pict:Pict){
 const actor=b.actor&&faces[b.actor]?faces[b.actor]:faces[132]
 return header(pict,'sword','急报传令 · '+b.title,false)+
  '<div class="sp-view"><div class="sp-interphone">'+
  '<div class="sp-interphone-top"><span class="sp-interphone-tag">紧急军情</span><strong>赤松奉行所急传</strong></div>'+
  '<div class="sp-interphone-body"><img src="'+actor+'" alt=""><p>'+b.detail+'</p></div></div>'+
  '<div class="duty-receipt">'+btn('任务簿','任务目录','alt','quest',pict)+btn('办妥-'+cursor,b.action||'火速驰援','','horse',pict)+'</div></div>'
}

export function beaconPanel(s:State,pict:Pict){
 const l=s.land
 const prisoners=[
  {actor:171,name:'「刀疤」黑田佐助',done:!!s.trial?.done,where:'奉行所重牢'},
  {actor:133,name:'少主 · 朝仓义胤',done:!!l?.prisoners.includes(133),where:'黑壁狱铁牢'},
  {actor:166,name:'「黑狼」水野源太',done:!!l?.prisoners.includes(166),where:'黑壁狱铁牢'},
  {actor:126,name:'「蛮牛」杉山熊藏',done:!!l?.prisoners.includes(126),where:'黑壁狱重监'},
  {actor:156,name:'「水獭」谷口右京',done:!!l?.prisoners.includes(156),where:'黑壁狱押解'}
 ]
 const rows=prisoners.map(p=>
  '<div class="sp-item"><div class="sp-item-left"><img src="'+faces[p.actor]+'" alt=""><div><b>'+p.name+'</b><small>'+p.where+'</small></div></div>'+
  '<span class="sp-pill '+(p.done?'done':'active')+'">'+(p.done?'已押送归案':'追缉中')+'</span></div>'
 ).join('')
 return header(pict,'search','烽火楼 · 情报与押送')+
  '<div class="sp-view">'+
  '<div class="sp-meta"><span>城外清剿 '+s.campaign.cleared+' / '+zones.length+' 街区 · 据点 '+s.owned.length+' / '+Object.keys(sites).length+'</span><em>烽火在线</em></div>'+
  '<p class="sp-lead">烽火楼俯瞰整片赤松与银川河谷，负责侦知赤鬼众动向并调度重犯押赴幕府重狱「黑壁狱」。</p>'+
  '<div class="sp-list">'+rows+'</div>'+
  '<div class="sp-actions">'+btn('悬赏','赤鬼六恶悬赏榜','','quest',pict)+btn('搜索','周边据点','sub','world',pict)+'</div></div>'
}

export function storyPanel(s:State,id:string,pict:Pict):string|undefined{
 const b=current(s),l=s.land
 if(id==='悬赏')return wantedBoard(s,pict,b&&(b.kind==='bounty'||b.kind==='reward')?b:undefined)
 if(id==='烽火'||id==='雷达')return beaconPanel(s,pict)
 if(id==='研究')return researchPanel(s,'tech-list')
 if(id==='嘉奖令-领'&&l?.commendationClaim)return commendationPanel(l.commendationClaim,'claim',pict)
 if(id==='嘉奖令-用'&&l?.commendationUse)return commendationPanel(l.commendationUse,'use',pict)
 if(id==='奉行令'&&b&&l){
  if(b.kind==='bounty'||b.kind==='reward')return wantedBoard(s,pict,b)
  if(b.title==='奉行所急报')return interphonePanel(b,l.cursor,pict)
 }
}
