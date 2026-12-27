import {keys,sites,type Site} from './design.ts'
import {availableSquad,costs,free,harvestMaterial,marches,marchDenied,names,planMarch,squadForce,squadLimit,squads,tactics,type March,type Squad,type State} from './game.ts'

const folded=new WeakSet<State>()
const team=(slot:number)=>'一二三四'[slot-1]+'番队'
const clock=(secs:number)=>'00:'+String(Math.ceil(secs)).padStart(2,'0')
const busy=(s:State,q:Squad)=>marches(s).find(m=>(m.slot??1)===q.slot)
const gain={rice:'稻田每秒多产 3 份稻米',bamboo:'制材所每秒多产 3 份木材',port:'每释放一人，多得两份药草',fort:'拿下白川关，守住北边'}
const targets=keys(sites)
const valid=(k:string):k is Site=>targets.includes(k as Site)
export {team,clock,busy,gain,targets,valid}
const label=(x:number,text:string,size=25,color='#fff',anchor='start')=>
 `<text x="${x}" y="1" class="edo-type" dominant-baseline="central" fill="${color}" text-anchor="${anchor}" font-size="${size}">${text}</text>`
const strip=(y:number,id:string,alt:string,body:string)=>
 `<g transform="translate(0 ${y})"><path d="M0 -31H221Q231 -31 231 -21V21Q231 31 221 31H0Z" fill="#0b293bd9"/>${body}<g class="tap" data-act="${id}" role="button" tabindex="0" aria-label="${alt}"><rect x="0" y="-32" width="232" height="64" fill="transparent"/></g></g>`
export function expeditionHud(s:State):string{
 const roster=squads(s),open=!folded.has(s),count=roster.length+'/'+squadLimit
 let html=strip(201,'exp-fold',(open?'收起':'展开')+'小队 '+count,
  `<path d="M14 -7H42L28 10Z" fill="#ffefd0" transform="rotate(${open?0:-90} 28 0)"/>`+label(58,'小队',27)+label(210,count,27,'#fff','end'))
 if(open){
  for(const q of roster){
   const m=busy(s,q),title=m?sites[m.site].name:tactics[q.formation],status=m?clock(m.left):'待命'
   html+=strip(201+66*q.slot,m?'s-'+m.site:'exp-team-'+q.slot,team(q.slot)+' '+title+' '+status,
    `<path d="M12 -20H46V21L29 14L12 21Z" fill="${m?'#b04733':'#397b73'}" stroke="#e1bd87" stroke-width="2"/>`+
    label(29,String(q.slot),23,'#ffe7aa','middle')+label(56,title,24)+label(218,status,23,m?'#ffe198':'#a2f48b','end'))
  }
  if(roster.length<squadLimit)html+=strip(267+66*roster.length,'exp-add','新增小队',
   '<path d="M30 -17V17M13 0H47" stroke="#53993e" stroke-width="13"/><path d="M30 -17V15M13 -1H47" stroke="#a3f369" stroke-width="9"/>'+label(64,'新增小队',26))
 }
 return '<g class="expedition-hud">'+html+'</g>'
}

const btn=(id:string,body:string,css:string,disabled=false)=>`<button data-act="${id}" class="${css}"${disabled?' disabled':''}>${body}</button>`
const icon=(id:string)=>`<svg viewBox="0 0 60 60" aria-hidden="true"><use href="#shogun-${id}" width="60" height="60"/></svg>`
const panel=(title:string,body:string)=>`<div class="works-panel expedition-panel"><h1 id="heading">${btn('关','<svg viewBox="0 0 48 36" aria-label="返回"><path d="M3 18 21 2V11H44V25H21V34Z" fill="#e2f1ff" stroke="#e2f1ff" stroke-linejoin="round" stroke-width="3"/></svg>','works-back')}${title}</h1><div class="works-body">${body}</div></div>`
const row=(title:string,value:string)=>`<div class="works-row"><span>${title}</span><b>${value}</b></div>`
const add=()=>btn('exp-add','＋ 新增小队','works-link')
const order=(m:March)=>`<div class="works-job">${icon(m.load?harvestMaterial[m.site]:'siege')}<div><strong>${team(m.slot??1)} · ${m.load?'采集':'行军至'}${sites[m.site].name}</strong><div class="work-progress"><i style="width:${Math.round(100-100*m.left/m.time)}%"></i><span>${clock(m.left)}</span></div></div></div>`
function prepare(s:State,k?:Site){
 const roster=squads(s),q=availableSquad(s)
 const tabs=roster.map(t=>{
  const m=busy(s,t)
  return btn(m?'s-'+m.site:'exp-team-'+t.slot,team(t.slot)+'<span>'+(m?sites[m.site].name:tactics[t.formation])+'</span>','exp-slot'+(q?.slot===t.slot?' chosen':''))
 }).join('')
 let body=tabs?'<div class="exp-slots">'+tabs+'</div>':''
 if(q){
  body+=row(team(q.slot)+'战力',String(squadForce(s,q)))+
    '<div class="exp-line"><div><b>'+tactics[q.formation]+'</b><span>'+['节省体力','战力 +45','战力 +20，行军更快'][q.formation]+'</span></div>'+
    btn('换阵','换阵','exp-change')+'</div>'
  if(!k)body+=btn('搜索','选择据点','works-go')
 }else if(k)body+='<div class="exp-hint">所有小队都已出发</div>'
 if(roster.length<squadLimit&&(!k||!q))body+=add()
 return body
}

function destination(s:State,k:Site){
 const site=sites[k],m=marches(s).find(m=>m.site===k),owned=s.owned.includes(k)
 const title=site.name+'　Lv.'+site.level
 if(m)return panel(title,order(m)+row(m.load?'预期采集':'出阵战力',m.load?names[harvestMaterial[k]]+' +'+m.load:String(m.force))+btn('world','查看行军','works-go')+btn('编队','管理小队','works-link'))
 const q=availableSquad(s)
 let body='<div class="exp-destination">'+icon(owned?harvestMaterial[k]:'siege')+'<div><b>'+(owned?'已占领':'守军战力　'+site.guard)+'</b><span>'+gain[k]+'</span></div></div>'+prepare(s,k)
 if(q){
  const plan=planMarch(s,k,q),weak=!owned&&plan.force<site.guard,denied=marchDenied(s,k)
  if(plan.load)body+=row('预期采集',names[harvestMaterial[k]]+' +'+plan.load)
  body+=row(owned?'采集用时':'行军用时',clock(plan.time))+row('体力',Math.floor(s.energy)+' / 120')
  if(weak||denied)body+='<div class="exp-hint">'+(denied||'战力不足，建议先提升武艺或切换阵法')+'</div>'
  body+=btn('出阵-'+k,(owned?'采集':weak?'强攻':'出阵')+' · 体力 '+costs[q.formation],'works-go',!!denied)
  if(denied)body+=btn('背包','查看背包','works-link')
  else if(weak)body+=btn('英雄','提升武艺','works-link')
 }
 return panel(title,body+btn('搜索','查看其他据点','exp-other'))
}
function search(s:State,focus:string){
 const active=marches(s)
 const selected=valid(focus)?focus:targets.find(k=>!s.owned.includes(k)&&!active.some(m=>m.site===k))??targets[0]
 const choices=targets.map(k=>{
  const m=active.find(a=>a.site===k)
  const text=m?(m.load?'采集中':'行军中'):s.owned.includes(k)?'可采集'+names[harvestMaterial[k]]:'守军 '+sites[k].guard
  return btn('找寻-'+k,icon(harvestMaterial[k])+'<div><b>'+sites[k].name+'　Lv.'+sites[k].level+'</b><span>'+text+'</span></div>','exp-site'+(k===selected?' chosen':''))
 }).join('')
 return panel('世界搜索',choices+btn('s-'+selected,'查看'+sites[selected].name,'works-go')+btn('编队','管理小队','exp-other'))
}
export function expeditionPanel(s:State,id:string):string|undefined{
 if(id==='编队'||id.startsWith('exp-'))return panel('小队编成　'+squads(s).length+'/'+squadLimit,marches(s).map(order).join('')+prepare(s))
 if(id.startsWith('s-')){
  const k=id.slice(2)
  if(valid(k))return destination(s,k)
 }
 if(id==='搜索'||id==='攻城'||id.startsWith('找寻-'))return search(s,id.split('-')[1])
}
type Api={show:(id:string)=>void,save:()=>void,toast:(msg:string)=>void,close:()=>void,previous:string}
export function handleExpedition(s:State,id:string,api:Api):boolean{
 if(!id.startsWith('exp-')&&id!=='换阵')return false
 if(id==='exp-fold'){
  if(folded.has(s))folded.delete(s)
  else folded.add(s)
  return true
 }
 if(!free(s))return true
 const roster=squads(s)
 const page=api.previous.startsWith('s-')?api.previous:'编队'
 let q=availableSquad(s)
 if(id==='exp-add'){
  if(roster.length>=squadLimit){api.toast('最多可编成四支小队');return true}
  q={slot:roster.length+1,formation:roster.length?0:s.formation}
  s.squads=[...roster,q]
  folded.delete(s)
 }else if(id.startsWith('exp-team-')){
  q=roster.find(t=>t.slot===Number(id.slice(9)))
  if(!q||busy(s,q))return true
 }else if(id==='换阵'&&q){
  q.formation=(q.formation+1)%tactics.length
 }else return false
 s.formation=q.formation
 if(s.squads?.length)s.selectedSquad=q.slot
 api.save()
 api.show(page)
 return true
}
