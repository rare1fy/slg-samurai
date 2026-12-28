import {icon} from '../art/preview/icons.mjs'
import {relief} from './ceremony.ts'
import {buildings,districtCapacity,districtCost,districtRate,fieldTrades,production} from './campaign.ts'
import {keys,lots,type Lot} from './design.ts'
import {archiveHourlyXP,baseBuildTime,buildTime,capacity,castlePrerequisites,free,maxLotLevel,names,power,price,rates,task,
 type Cost,type State} from './game.ts'
import {researchPercent,schoolBonus} from './research.ts'

const lotModel:Record<Lot,number>={castle:0,house:1,mill:2,farm:3,prison:4}
const format=(v:number)=>v.toLocaleString('zh-CN',{maximumFractionDigits:2})
const iconOf=(key:string)=>key!=='sword'?relief(key).replace('prize-art','upgrade-icon'):'<svg class="upgrade-icon" viewBox="0 0 64 64" aria-hidden="true">'+icon(key,32,32,64)+'</svg>'
const check='<svg class="upgrade-check" viewBox="0 0 38 32" aria-label="已满足"><path d="M4 16 14 26 34 5" stroke="#377c2e" stroke-width="7" fill="none" stroke-linejoin="round"/></svg>'
const arrow='<svg class="upgrade-arrow" viewBox="0 0 40 32" aria-hidden="true"><path d="M3 10H20V3L37 16 20 29V22H3Z" fill="#dc9132" stroke="#905220" stroke-width="1.8" stroke-linejoin="round"/></svg>'
const button=(act:string,label:string,style:string,disabled=false)=>
 '<button type="button" class="upgrade-'+style+'" data-act="'+act+'"'+(disabled?' disabled':'')+'>'+label+'</button>'

function site(s:State,id:string){
 if(id.startsWith('l-')){
  const lot=id.slice(2) as Lot
  if(!Object.prototype.hasOwnProperty.call(lots,lot))return
  const level=s.levels[lot]
  return {lot,index:-1,level,name:lots[lot].name,model:lot==='castle'&&level>=4?5:lotModel[lot]}
 }
 if(!/^b-\d+$/.test(id))return
 const index=Number(id.slice(2)),b=buildings[index]
 if(!b||s.campaign.cleared<b.area||!free(s))return
 return {lot:undefined,index,level:s.campaign.levels[index]||0,name:b.name,model:6+index}
}

// Preview and completion use the same level snapshots, even after the
// order has been collected. Potential income assumes the post is staffed.
export function gainRows(s:State,id:string,from:number,compare=true){
 const b=site(s,id)
 if(!b)return []
 const {lot,index}=b
 const lines:{title:string,old:string,next:string}[]=[]
 function row(label:string,value:(level:number)=>number,unit=''){
  const show=(n:number)=>format(value(n))+unit
  lines.push({title:label,old:show(from),next:show(compare?from+1:from)})
 }
 row('建筑等级',n=>n)
 if(lot){
  const at=(n:number)=>({...s,levels:{...s.levels,[lot]:n}})
  if(lot==='castle'||lot==='house'){
   row('战力',n=>power(at(n)))
   if(lot==='castle'){
    row('街区建筑等级上限',n=>n)
    if(!compare||from<5)row('家臣等级上限',n=>n>=5?25:n===4?15:10)
   }
  }else if(lot==='prison'){
   row('值班铜钱',n=>n*10)
  }else{
   const resource=lot==='farm'?'稻米':'木材'
   row((s.assigned[lot]?'':'派工后')+resource+'产量',n=>n?rates({...at(n),assigned:{...s.assigned,[lot]:true}})[lot]:0,'/秒')
   row('暂存上限',n=>capacity(at(n),lot))
  }
 }else{
  const {siteId,style}=buildings[index]
  if(style==='institute')row('学问所研究加成',schoolBonus,'%')
  if(style==='museum'&&s.land)row('修行经验产量',archiveHourlyXP,'/时')
  const staffed=s.campaign.workers.includes(index)
  if(staffed||![600,1900,1904,2003,2101,2102,2200].includes(siteId??-1)){
   const hourly=fieldTrades.some(t=>t.site===index)
   row((staffed?'':'派工后')+names[production(index)]+'产量',n=>districtRate(s,index,n,researchPercent)*(hourly?3600:1),hourly?'/时':'/秒')
   row('暂存上限',n=>districtCapacity(n,index,s))
  }
 }
 return lines
}
function gains(s:State,id:string,from:number,compare:boolean){
 const lines=gainRows(s,id,from,compare)
 if(!lines.length)return ''
 return '<div class="upgrade-gains">'+lines.map(({title,old,next})=>
  '<div class="upgrade-gain"><span>'+title+'</span>'+
  (compare?'<span>'+old+'</span>'+arrow:'')+'<strong>'+next+'</strong></div>').join('')+'</div>'
}
export function upgradeGains(s:State,id:string,from:number):string{
 return gains(s,id,from,true)
}

// Gameplay distinguishes unmet prerequisites from missing stock. Keep
// those actions separate, with unmet rows first in each group.
function requirements(s:State,lot:Lot|undefined,index:number,level:number){
 const list:{ok:boolean,html:string}[]=[]
 const add=(ok:boolean,what:string,action:string,caption:string)=>{
  const status=ok?check:action?button(action,caption,'link'):''
  list.push({ok,html:'<div class="upgrade-need'+(ok?'':' missing')+'">'+what+status+'</div>'})
 }
 const trial=index===0&&!level&&s.trial&&!s.trial.done
 const escort=index===24&&!level&&!!s.land?.active&&!s.land.done.includes(127)
 const prereqs=lot==='castle'?castlePrerequisites(s):[]
 const locked=lot==='castle'?prereqs.some(row=>!row.ok):level>=s.levels.castle
 for(const row of prereqs)add(row.ok,iconOf(row.icon)+row.title,row.link,'前往')
 if(trial)add(false,iconOf('sword')+'铁山审案','审案','前往')
 if(escort)add(false,iconOf('wanted')+'押送弥五郎','令','前往')
 if(lot!=='castle')add(!locked,iconOf('city')+'天守阁 Lv.'+(level+1),'l-castle','前往')
 const cost:Cost=lot?price(s,lot):districtCost(level,index)
 let missing=''
 for(const k of keys(cost)){
  const need=cost[k]||0
  if(!need)continue
  const have=Math.floor(s.stock[k])
  const action=free(s)?'资材-'+k:''
  if(have<need&&!missing)missing=lot?'短缺-'+lot:action
  add(have>=need,iconOf(k)+names[k]+'<span><strong>'+format(have)+'</strong> / '+format(need)+'</span>',action,'获取')
 }
 if(!prereqs.length)list.sort((a,b)=>Number(a.ok)-Number(b.ok))
 return {locked:trial||escort||locked,missing,html:'<div class="upgrade-requirements">'+list.map(a=>a.html).join('')+'</div>'}
}

const seconds=(t:number)=>format(t)+' 秒'
function construction(s:State,lot:Lot|undefined,index:number,level:number,id:string){
 const order=lot?s.order:null
 const active=order&&order.lot===lot?order:null
 if(active&&active.left>0){
  const percent=100*(1-active.left/active.time)
  return '<div class="upgrade-progress"><i style="width:'+percent+'%"></i><span>施工中　'+seconds(Math.ceil(active.left))+'</span></div>'
 }
 if(active||s.campaign.ready?.includes(index))return button(id,'前往确认','submit')
 const q=task(s)
 if(!free(s)&&(q.where!==lot||!['build','upgrade'].includes(q.action)))return button('令','查看当前任务','submit')
 const {locked,missing,html}=requirements(s,lot,index,level)
 const action=lot?'建造-'+lot:'修建-'+index
 let submit=action,caption=level?'升级':lot?'建造':'修复'
 let disabled=!!locked,clock=''
 if(order&&!locked){
  submit='建造队列'
  caption=order.left?'查看建造队列':'请先确认完工'
 }else if(missing&&!locked){
  if(free(s)){submit=missing;caption=lot?'查看缺口':'获取材料'}
  else{caption='材料不够';disabled=true}
 }else if(lot&&level>0){
  const actual=buildTime(s,lot),original=baseBuildTime(level)
  clock='<span class="upgrade-time">'+(actual<original?'<s>'+seconds(original)+'</s>':'')+seconds(actual)+'</span>'
 }
 return '<div class="upgrade-divider">所需条件</div>'+html+button(submit,caption+clock,'submit',disabled)
}

export function upgradePanel(s:State,id:string):string{
 const b=site(s,id)
 if(!b)return ''
 const {lot,index,level,model,name}=b
 const full=level>=maxLotLevel(lot??'castle')
 const picture='<i class="structure-model" aria-hidden="true" style="background-position:'+(model%7*100/6)+'% '+Math.floor(model/7)*20+'%"></i>'
 const pending=lot&&s.order?.lot===lot?s.order.left>0?'施工中':'待确认':
  s.campaign.ready?.includes(index)?'待确认':''
 const current=pending||(full?'已满级':level?'Lv.'+level:lot?'待建造':'待修复')
 return '<div class="upgrade-view">'+
  '<div class="upgrade-head">'+picture+'<div class="upgrade-name"><div id="heading">'+name+'</div><span>'+current+'</span></div>'+
  '<button class="upgrade-dismiss" data-act="关" aria-label="关闭"></button></div>'+
  '<div class="upgrade-body"><div class="upgrade-divider">'+(full?'建筑属性':level?'升级效果':lot?'建造效果':'修复效果')+'</div>'+
  gains(s,id,level,!full)+(full?'':construction(s,lot,index,level,id))+'</div></div>'
}
