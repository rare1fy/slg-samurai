import {outlaws,custodyRegister,grants,pursuitNote} from './edo-records.ts'
import './story-panels.css'
import {pursuitStatus} from './field-status.ts'
import {zones} from './campaign.ts'
import {sites} from './design.ts'
import type {State} from './game.ts'
import {researchPanel} from './research.ts'
import {current,type Beat} from './land.ts'
import {bountyReward} from './quest-payout.ts'
import {busts as faces} from './cast-art.ts'

type Pict=(name:string,size?:number)=>string
const header=(pict:Pict,ico:string,name:string,closable=true)=>
 '<h1 id="heading">'+pict(ico)+name+(closable?'<button class="close" data-act="关" aria-label="关闭"></button>':'')+'</h1>'
const btn=(act:string,text:string,cls='',icon='',pict?:Pict)=>
 '<button class="'+cls+'" data-act="'+act+'">'+(icon&&pict?pict(icon):'')+text+'</button>'

export function wantedBoard(s:State,pict:Pict,beat?:Beat){
 const l=s.land
 const statuses=outlaws.map(o=>({o,st:pursuitStatus(s,o,beat)}))
 const caught=statuses.filter(x=>x.st.cleared).length
 const scarDone=!!s.trial?.done
 const cards=statuses.map(({o,st})=>{
  const cls='sp-card'+(st.active?' is-target':st.unlocked?'':' is-locked')
  const stamp=st.cleared?'<span class="sp-stamp">'+o.stamp+'</span>':''
  const pill='<span class="sp-pill'+(st.cleared?' done':st.active?' active':'')+'">'+st.status+'</span>'
  return '<article class="'+cls+'"><div class="sp-portrait"><img src="'+faces[o.actor]+'" alt="">'+stamp+'</div>'+
   '<b>'+o.role+' · '+o.name+'</b><small>据点 · '+o.place+'</small>'+pill+'</article>'
 }).join('')
 const tip=pursuitNote(caught)
 const rewardJade=beat?.kind==='reward'?bountyReward(beat.index).jade:0
 const notice=beat?'<p class="sp-lead">'+(rewardJade?'本次讨捕 · 勾玉 +'+rewardJade+'　':'')+beat.detail+'</p>':''
 const foot=beat&&l
  ?'<div class="duty-receipt">'+btn('任务簿','任务目录','alt','quest',pict)+btn('办妥-'+l.cursor,beat.action||(beat.kind==='reward'?'盖印领赏':'领命出阵'),'',beat.kind==='reward'?'gift':'quest',pict)+'</div>'
  :'<div class="sp-actions">'+btn(caught>=outlaws.length?'战报':'令',caught>=outlaws.length?'查看战报':'前往当前追捕','','sword',pict)+btn('评星','领地功绩','alt','star',pict)+'</div>'
 return header(pict,'quest','赤鬼众人相书')+
  '<div class="sp-view">'+
  '<div class="sp-meta"><span>奉行所案簿（黑田佐助：'+(scarDone?'已收押':'待审')+'）</span><em>已平定 '+caught+' / 6</em></div>'+
  notice+
  '<div class="sp-grid">'+cards+'</div>'+
  '<div class="sp-track"><div class="sp-meta" style="padding:0;border:0;background:none"><span>讨捕进度</span><span>'+caught+' / 6</span></div>'+
  '<div class="sp-track-bar"><i style="width:'+Math.round(caught/6*100)+'%"></i></div></div>'+
  '<div class="sp-advisor"><img src="'+faces[139]+'" alt=""><span>大场源藏：「'+tip+'」</span></div>'+
  foot+'</div>'
}

export type CommendationKind=keyof typeof grants
export function commendationPanel(kind:CommendationKind,mode:'claim'|'use',pict:Pict){
 const {deed,building,order}=grants[kind]
 const use=mode==='use'
 const action=use?'奉命兴建':'接领奉书'
 const document='<span class="merit-paper"><i>御</i><small>江 户 幕 府</small><strong>老中奉书</strong><b>赤松奉行　赤松景久</b><em>'+deed+'</em><em>'+order+'</em><u>御<br>用</u></span>'
 return '<div class="ceremony-view merit-view" role="group" aria-label="'+action+'"><div class="merit-rays"></div>'+
  (use?document+'<button data-act="奉书-用" class="merit-use">'+action+'<small>开设'+building+'</small></button>':
   '<button data-act="奉书-收" class="merit-claim" aria-label="'+action+'">'+document+'<small>轻触接领</small></button>')+'</div>'
}

export function interphonePanel(b:Beat,cursor:number,pict:Pict){
 const actor=b.actor&&faces[b.actor]?faces[b.actor]:faces[147]
 return header(pict,'sword','急报传令 · '+b.title,false)+
  '<div class="sp-view"><div class="sp-interphone">'+
  '<div class="sp-interphone-top"><span class="sp-interphone-tag">紧急军情</span><strong>赤松奉行所急传</strong></div>'+
  '<div class="sp-interphone-body"><img src="'+actor+'" alt=""><p>'+b.detail+'</p></div></div>'+
  '<div class="duty-receipt">'+btn('任务簿','任务目录','alt','quest',pict)+btn('办妥-'+cursor,b.action||'火速驰援','','horse',pict)+'</div></div>'
}

export function beaconPanel(s:State,pict:Pict){
 const l=s.land
 const prisoners=custodyRegister.map(r=>({...r,done:r.actor===171?!!s.trial?.done:!!l?.prisoners.includes(r.actor)}))
 const rows=prisoners.map(p=>
  '<div class="sp-item"><div class="sp-item-left"><img src="'+faces[p.actor]+'" alt=""><div><b>'+p.name+'</b><small>'+p.where+'</small></div></div>'+
  '<span class="sp-pill '+(p.done?'done':'active')+'">'+(p.done?'已押送归案':'追缉中')+'</span></div>'
 ).join('')
 return header(pict,'search','烽火楼 · 情报与押送')+
  '<div class="sp-view">'+
  '<div class="sp-meta"><span>城外清剿 '+s.campaign.cleared+' / '+zones.length+' 街区 · 据点 '+s.owned.length+' / '+Object.keys(sites).length+'</span><em>烽火已燃</em></div>'+
  '<p class="sp-lead">烽火楼俯瞰整片赤松与银川河谷，负责侦知赤鬼众动向并调度重犯押赴幕府重狱「黑壁狱」。</p>'+
  '<div class="sp-list">'+rows+'</div>'+
  '<div class="sp-actions">'+btn('缉捕','赤鬼众人相书','','quest',pict)+btn('搜索','周边据点','sub','world',pict)+'</div></div>'
}

export function storyPanel(s:State,id:string,pict:Pict):string|undefined{
 const b=current(s),l=s.land
 if(id==='缉捕')return wantedBoard(s,pict,b&&(b.kind==='bounty'||b.kind==='reward')?b:undefined)
 if(id==='烽火'||id==='瞭望')return beaconPanel(s,pict)
 if(id==='研究')return researchPanel(s,'tech-list')
 if(id==='奉书-领'&&l?.commendationClaim)return commendationPanel(l.commendationClaim,'claim',pict)
 if(id==='奉书-用'&&l?.commendationUse)return commendationPanel(l.commendationUse,'use',pict)
 if(id==='奉行令'&&b&&l){
  if(b.kind==='bounty'||b.kind==='reward')return wantedBoard(s,pict,b)
  if(b.title==='奉行所急报')return interphonePanel(b,l.cursor,pict)
 }
}
