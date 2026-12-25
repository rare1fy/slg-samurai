import {icon} from '../art/preview/icons.mjs'
import {keys,lots,patrol,sites} from './design.ts'
import {capacity,free,names,visible,type Cost,type State} from './game.ts'
import {buildings,production} from './campaign.ts'
import {currentJob,researchStatus} from './research.ts'
import {wingNames,wingTask} from './wings.ts'

const pict=(key:string)=>'<svg class="pict" viewBox="-50 -50 100 100" aria-hidden="true">'+icon(key,0,0,100)+'</svg>'
const arrow='<svg viewBox="0 0 40 32" aria-hidden="true"><path d="M3 16 18 3v8h17v10H18v8Z" fill="currentColor" stroke="currentColor" stroke-width="3.5" stroke-linejoin="round"/></svg>'
const forward='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 26Q3 10 17 10V4L29 15 17 26v-6Q11 18 4 26Z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>'
const pad=(n:number)=>String(n).padStart(2,'0')
function clock(t:number){
 const n=Math.max(0,Math.ceil(t))
 return [Math.floor(n/3600),Math.floor(n/60)%60,n%60].map(pad).join(':')
}
const headings=(title:string)=>'<h1 id="heading"><button class="daily-back" data-act="关" aria-label="关闭">'+arrow+'</button>'+title+'</h1>'
const harvests=['mill','farm'] as const
function harvestRows(s:State){
 return harvests.filter(k=>s.assigned[k]&&s.levels[k]).map(k=>{
  const amount=Math.floor(s.stockpile[k]),cap=capacity(s,k)
  const ready=amount>0&&s.order?.lot!==k
  const resource=k==='mill'?'wood':'food'
  return {k,amount,cap,ready,resource,title:lots[k].name}
 })
}

export function rewardTiles(pay:Cost,paint:(key:string)=>string=pict){
 return '<div class="duty-pay">'+keys(pay).map(k=>
  '<span data-stock="'+k+'" title="'+names[k]+'" aria-label="'+names[k]+' '+pay[k]+'">'+
  paint(k==='jade'?'gem':k)+'<b>'+pay[k]+'</b></span>').join('')+'</div>'
}

// The ledger has its own tabs. The activity list opened from the HUD is
// independent, and the scripted bridge handoff keeps its single action.
export function taskHeader(s:State,active:'主线'|'日常',mainReady:boolean){
 const title=headings(active==='主线'?'主线任务':'每日任务')
 if(!free(s)||s.bridgeEntry==='progress')return title
 const tab=(name:string,id:string,count:number)=>{
  const selected=name===active
  return '<button class="daily-tab" data-act="'+id+'" aria-pressed="'+selected+'">'+name+
   (count?'<i aria-label="'+count+'项可领取">'+count+'</i>':'')+'</button>'
 }
 return title+'<div class="daily-tabs">'+tab('主线','任务簿',+mainReady)+
  tab('日常','任务簿-日常',harvestRows(s).filter(r=>r.ready).length)+'</div>'
}

const unlocks=Object.keys(sites).length
const patrolText=(s:State)=>s.duty+'/'+patrol.length
const festivalText=(s:State)=>s.festival?clock(s.festival):'消耗稻米 20'
const garrisonText=(s:State)=>s.march?clock(s.march.left):s.owned.length+'/'+unlocks
const festivalPay={coin:120,herb:5},victoryPay={jade:10,coin:180,wood:30,food:40}

// Four independently conquerable sites. Their flags and rewards reflect
// the save even when they were taken out of order.
function milestones(s:State){
 const markers=keys(sites).map(k=>{
  const won=s.owned.includes(k),moving=s.march?.site===k
  return '<button class="daily-stop'+(won?' taken':moving?' moving':'')+'" data-act="s-'+k+'" aria-label="'+sites[k].name+
   (won?' 已占领':moving?' 行军中':' 未占领')+'"><i>'+pict(won?'city':moving?'horse':'gift')+'</i><span>'+sites[k].name+'</span></button>'
 }).join('')
 const status=s.march?pict('horse')+clock(s.march.left):'周边据点'
 return '<div class="daily-map"><div class="daily-clock">'+status+'</div><div class="daily-path">'+
  '<div class="daily-score">'+pict('star')+'<b>'+s.owned.length+'/'+unlocks+'</b></div>'+markers+'</div></div>'
}

export function dailyTasks(s:State,mainReady:boolean){
 const row=(name:string,progress:string,pay:Cost,action:string,verb='前往')=>
  '<li class="daily-row"><div>'+name+' <b>('+progress+')</b></div><div>'+rewardTiles(pay)+
   (action?'<button class="daily-action'+(verb==='领取'?' claim':'')+'" data-act="'+action+'" aria-label="'+verb+' · '+name+'">'+verb+'</button>':
   '<span class="duty-check">已完成</span>')+'</div></li>'
 const harvest=harvestRows(s).map(({k,title,amount,cap,ready,resource})=>{
  const pay:Cost=amount?{[resource]:amount}:{}
  const action=ready?'collect-'+k:'l-'+k
  return row('收取'+title+'产出',amount+'/'+cap,pay,action,ready?'领取':'查看')
 }).join('')
 const complete=s.owned.length===unlocks
 return '<div class="daily-view daily-tasks">'+taskHeader(s,'日常',mainReady)+milestones(s)+
  '<ol class="daily-scroll" aria-label="日常任务">'+harvest+
  (visible(s).events?row('举办丰收祭',festivalText(s),festivalPay,'祭典',s.festival?'查看':'前往'):'')+
  (!s.land?.active?row('巡查奉行所',patrolText(s),{jade:3},'prison'):'')+
  row('占领周边据点',garrisonText(s),victoryPay,complete?'':s.march?'编队':'搜索',s.march?'查看':'前往')+
  '</ol></div>'
}

function activities(s:State){
 const entry=(id:string,key:string,title:string,desc:string,pay?:Cost)=>
  '<li><button class="daily-event" data-act="'+id+'">'+pict(key)+'<div><strong>'+title+'</strong><span>'+desc+
  '</span>'+(pay?rewardTiles(pay):'')+'</div><i>'+forward+'</i></button></li>'
 const w=wingTask(s.wings)
 return '<div class="daily-view daily-events">'+headings('每日必做')+'<ul class="daily-scroll" aria-label="已开放活动">'+
  (visible(s).events?entry('祭典','lantern','丰收祭',festivalText(s),festivalPay):'')+
  (s.owned.length<unlocks?entry(s.march?'编队':'搜索','horse','周边据点',s.march?'行军至'+sites[s.march.site].name+'　'+clock(s.march.left):'占领 '+garrisonText(s),victoryPay):'')+
  (!s.land?.active?entry('prison','clinic','奉行所巡查','本轮 '+patrolText(s),{jade:3}):'')+
  (w?entry('wing','hero',wingNames[w.wing],w.title):'')+
  '</ul></div>'
}

// Drawer state is presentation only. Keep individual groups folded during
// timer updates without serializing them into a save or sharing across slots.
const collapsed=new WeakMap<State,Set<string>>()
const categoryIds=['work','supply','army']
const ratio=(n:number,d:number)=>Math.max(0,Math.min(1,n/Math.max(1,d)))
function drawer(s:State){
 function group(key:string,name:string,symbol:string,body:string){
  const hide=!!collapsed.get(s)?.has(key)
  return !body?'':'<div class="daily-group"><button class="daily-fold" data-act="daily-fold-'+key+'" aria-expanded="'+!hide+'">'+
   pict(symbol)+name+'<i></i></button>'+(hide?'':body)+'</div>'
 }
 function line(act:string,key:string,title:string,status:string,progress?:number){
  const state=progress===undefined?'<em>'+status+'</em>':
   '<em class="daily-meter" style="--value:'+(100*progress).toFixed(1)+'%">'+status+'</em>'
  return '<button data-act="'+act+'" class="daily-line"><i>'+pict(key)+'</i><span><b>'+title+'</b>'+state+'</span><i>'+forward+'</i></button>'
 }
 const o=s.order,m=s.march,c=s.campaign,receipt=c.ready?.length,study=currentJob(s)
 const work=line('建造队列','build',o?lots[o.lot].name:'建造队列',o?o.left?clock(o.left):'待确认':receipt?receipt+' 项待确认':'空闲',
  o?ratio(o.time-o.left,o.time):undefined)+line('研究','quest','研究队列',study?study.left?clock(study.left):'待领取':researchStatus(s).total?'空闲':'未开放',
    study?ratio(study.time-study.left,study.time):undefined)+
  line('职人名册','ronin','职人名册','空闲工匠 '+s.artisans+' 人')
 const stores=harvestRows(s).map(({k,title,resource,amount,cap})=>
  line('l-'+k,resource,title,amount+' / '+cap,ratio(amount,cap))).join('')+
  c.workers.map(i=>{
   const count=Math.floor(c.stored[i]||0),max=180*(c.levels[i]||1)
   return line('b-'+i,production(i),buildings[i].name,count+' / '+max,ratio(count,max))
  }).join('')+(s.guards>=2?line('轮值','coin','值班收入',clock(8-s.idle),ratio(s.idle,8)):'')
 const army=line('编队','horse',m?sites[m.site].name:'出阵部队',m?clock(m.left):'待命',m?ratio(m.time-m.left,m.time):undefined)
 return '<div class="daily-drawer"><h1 id="heading">队列</h1><div class="daily-scroll">'+
  group('work','城内事务','city',work)+group('supply','领地产出','wood',stores)+group('army','军务','sword',army)+
  '</div><button class="daily-handle" data-act="关" aria-label="收起队列"><i></i></button></div>'
}

export function dailyPanel(s:State,id:string):string|undefined{
 if(!free(s))return
 if(id==='每日必做')return activities(s)
 if(id==='队列抽屉')return drawer(s)
}
type DailyApi={show:(id:string)=>void,toast:(s:string)=>void,save:()=>void,close:()=>void}
export function handleDaily(s:State,id:string,api:DailyApi):boolean{
 if(!free(s)||!id.startsWith('daily-fold-'))return false
 const key=id.slice('daily-fold-'.length)
 if(!categoryIds.includes(key))return false
 const groups=collapsed.get(s)??new Set<string>()
 if(groups.has(key))groups.delete(key)
 else groups.add(key)
 collapsed.set(s,groups)
 api.show('队列抽屉')
 return true
}
