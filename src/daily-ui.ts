import {available,claim,chestReady,chests,dayOf,duties,ledger,pending,score,drills,donationCap} from './civic.ts'
import {relief,itemFrame,previewAttrs,resources} from './items.ts'
import {festivalPay} from './quest-payout.ts'
import {icon} from '../art/preview/icons.mjs'
import {keys,lots,patrol,sites} from './design.ts'
import {capacity,free,marches,visible,type Cost,type State} from './game.ts'
import {buildings,production} from './campaign.ts'
import {pubQueues} from './retainer-pub.ts'
import {canTrain,canGive} from './services.ts'
import {jobs,researchStatus} from './research.ts'
import {wingNames,wingTask} from './wings.ts'

const timeArt='<circle r="44" fill="#f9c341" stroke="#1b3044" stroke-width="5"/><circle r="34" fill="#fff8dc" stroke="#ba7628" stroke-width="4"/><path d="M0 -24V0L18 10" fill="none" stroke="#2c3241" stroke-linecap="round" stroke-width="9"/><circle r="5" fill="#ed6d32"/>'
const pict=(key:string)=>'<svg class="pict" viewBox="-50 -50 100 100" aria-hidden="true">'+
 (key==='time'?timeArt:['research','iron','build','siege'].includes(key)?'<use href="#shogun-'+key+'" x="-50" y="-50" width="100" height="100"/>':icon(key,0,0,100))+'</svg>'
const queuePaths:Record<string,string>={
 sword:'M3 31L9 27Q11 11 26 9L30 3L34 9Q49 12 51 27L57 31L51 33L56 45L44 43L44 50L30 58L16 50V43L4 45L9 33ZM15 32L19 39V47L30 53L41 47V39L45 32L30 37Z',
 research:'M20 5H40V11H37V24L52 43Q59 55 45 55H15Q1 55 8 43L23 24V11H20ZM28 11V26L21 35H39L32 26V11Z',
 hero:'M10 4H50V56H10ZM15 9V51H45V9ZM30 13L35 23L46 25L38 33L40 44L30 39L20 44L22 33L14 25L25 23Z',
 ronin:'M29 4L56 24V28H4V24ZM14 31H46Q44 44 37 46L53 53V57H7V53L23 46Q16 44 14 31Z'
}
const queueIcon=(key:string)=>queuePaths[key]?'<svg class="pict" viewBox="0 0 60 60" aria-hidden="true"><path fill="#eef6fd" fill-rule="evenodd" d="'+queuePaths[key]+'"/></svg>':pict(key)
const arrow='<svg viewBox="0 0 40 32" aria-hidden="true"><path d="M3 16 18 3v8h17v10H18v8Z" fill="currentColor" stroke="currentColor" stroke-width="3.5" stroke-linejoin="round"/></svg>'
const forward='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 26Q3 10 17 10V4L29 15 17 26v-6Q11 18 4 26Z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>'
const pad=(n:number)=>String(n).padStart(2,'0')
export function clock(t:number){
 const n=Math.max(0,Math.ceil(t))
 return [Math.floor(n/3600),Math.floor(n/60)%60,n%60].map(pad).join(':')
}
const headings=(title:string)=>'<h1 id="heading"><button class="daily-back" data-act="关" aria-label="关闭">'+arrow+'</button>'+title+'</h1>'
const harvests=['mill','farm'] as const
export function harvestRows(s:State){
 return harvests.filter(k=>s.assigned[k]&&s.levels[k]).map(k=>{
  const amount=Math.floor(s.stockpile[k]),cap=capacity(s,k)
  const ready=amount>0&&s.order?.lot!==k
  const resource=k==='mill'?'wood':'food'
  return {k,amount,cap,ready,resource,title:lots[k].name}
 })
}

export function rewardTiles(pay:Cost){
 return '<div class="duty-pay">'+resources(pay).map(v=>
  itemFrame(v,previewAttrs(v)+' aria-label="'+v.name+' '+v.amount+'"')).join('')+'</div>'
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
  tab('日常','任务簿-日常',pending(s))+'</div>'
}

const unlocks=Object.keys(sites).length
const patrolText=(s:State)=>s.duty+'/'+patrol.length
const festivalText=(s:State)=>s.festival?clock(s.festival):'消耗稻米 20'
const garrisonText=(s:State)=>s.march?clock(s.march.left):s.owned.length+'/'+unlocks
const victoryPay={jade:10,coin:180,wood:30,food:40}

function milestones(s:State){
 const now=Date.now(),l=ledger(s),total=score(l)
 const markers=chests.map((_,i)=>{
  const n=i+1,done=l.boxes.includes(n),ready=chestReady(l,n)
  const key='daily-'+(ready?'take':'box')+'-'+l.day+'-'+n
  return `<button class="daily-stop${done?' taken':ready?' ready':''}" data-act="${key}" aria-label="${20*n} 活跃度宝箱${done?' 已领取':ready?' 可领取':''}"><i>${pict('gift')}</i><span>${20*n}</span></button>`
 }).join('')
 return `<div class="daily-map">
  <div class="daily-clock" aria-label="日常任务重置倒计时">${pict('time')}${clock(((dayOf(now)+1)*86400000-now)/1000)}</div>
  <div class="daily-path" style="--score:${total}%"><div class="daily-score">${relief('star')}<b>${total}</b></div>${markers}</div></div>`
}

function boxPreview(s:State,n:number){
 if(!chests[n-1])return ''
 const done=ledger(s).boxes.includes(n)
 return `<div class="works-panel daily-chest">${headings(20*n+' 活跃度宝箱').replace('data-act="关"','data-act="任务簿-日常"')}<div class="works-body">
  <div class="works-power">${pict('gift')}${done?'已领取':score(ledger(s))+' / '+n*20}</div>
  ${rewardTiles(chests[n-1])}<button class="works-go" data-act="任务簿-日常">返回日常</button>
  </div></div>`
}
export function dailyTasks(s:State,mainReady:boolean){
 const l=ledger(s)
 const rows=duties.filter(d=>!(d.id==='patrol'&&s.land?.active)&&!(d.id==='festival'&&!visible(s).events)).map(d=>{
  const ready=available(l,d),done=l.claimed.includes(d.id)
  const n=l.counts[d.id]||0
  const point={name:'活跃度',amount:d.points,art:relief('star'),owned:score(l),tone:'blue' as const,description:'领取日常任务奖励可积累活跃度，解锁上方的宝箱。'}
  const reward=rewardTiles(d.pay).replace('class="duty-pay">','class="duty-pay">'+itemFrame(point,previewAttrs(point)+' aria-label="活跃度 '+d.points+'"'))
  const farm=d.id==='mill'||d.id==='farm'?harvestRows(s).find(r=>r.k===d.id):undefined
  const dest=ready?'daily-take-'+l.day+'-'+d.id:farm?.ready?'collect-'+d.id:d.go
  const label=ready?'领取':farm?.ready?'收取':'前往'
  const action=done?'<span class="duty-check">已领取</span>':`<button class="daily-action${ready?' claim':''}" data-act="${dest}" aria-label="${label} · ${d.label}">${label}</button>`
  return {sort:done?2:ready?0:1,html:`<li class="daily-row" data-duty="${d.id}"><div>${d.label} <b>(${n}/${d.need})</b></div><div>${reward}${action}</div></li>`}
 }).sort((a,b)=>a.sort-b.sort)
 return '<div class="daily-view daily-tasks">'+taskHeader(s,'日常',mainReady)+milestones(s)+
  '<ol class="daily-scroll" aria-label="日常任务">'+rows.map(r=>r.html).join('')+'</ol></div>'
}

function activities(s:State){
 const entry=(id:string,key:string,title:string,desc:string,pay?:Cost)=>
  '<li class="daily-event">'+pict(key)+'<div><strong>'+title+'</strong><span>'+desc+
  '</span>'+(pay?rewardTiles(pay):'')+'</div><button class="daily-open" data-act="'+id+'" aria-label="'+title+'">'+forward+'</button></li>'
 const w=wingTask(s.wings)
 return '<div class="daily-view daily-events">'+headings('每日必做')+'<ul class="daily-scroll" aria-label="已开放活动">'+
  entry('任务簿-日常','quest','日常任务','活跃度 '+score(ledger(s))+' / 100'+(pending(s)?'　可领取 '+pending(s):''))+
  (canTrain(s)?entry('士兵训练','sword','士兵训练','可领取 '+drills(s).filter(job=>job.ready).length+' / 4'):'')+
  (visible(s).events?entry('祭典','lantern','丰收祭',festivalText(s),festivalPay):'')+
  (s.owned.length<unlocks?entry(s.march?'编队':'搜索','horse','周边据点',s.march?'行军至'+sites[s.march.site].name+'　'+clock(s.march.left):'占领 '+garrisonText(s),victoryPay):'')+
  (!s.land?.active?entry('prison','clinic','奉行所巡查','本轮 '+patrolText(s),{jade:3}):'')+
  (w&&!s.land?entry('wing','hero',wingNames[w.wing],w.title):'')+
  '</ul></div>'
}

// Drawer state is presentation only. Keep individual groups folded during
// timer updates without serializing them into a save or sharing across slots.
export const collapsed=new WeakMap<State,Set<string>>()
const categoryIds=['training','alliance','recruit','work','supply','army']
const ratio=(n:number,d:number)=>Math.max(0,Math.min(1,n/Math.max(1,d)))
function drawer(s:State,demo:boolean){
 function group(key:string,name:string,symbol:string,body:string){
  const hide=!!collapsed.get(s)?.has(key)
  return !body?'':'<div class="daily-group"><button class="daily-fold" data-act="daily-fold-'+key+'" aria-expanded="'+!hide+'">'+
   queueIcon(symbol)+name+'<i></i></button>'+(hide?'':body)+'</div>'
 }
 function line(act:string,key:string,title:string,status:string,progress?:number){
  const state=progress===undefined?'<em>'+status+'</em>':
   '<em class="daily-meter" style="--value:'+(100*progress).toFixed(1)+'%">'+status+'</em>'
  return '<button data-act="'+act+'" class="daily-line"><i>'+queueIcon(key)+'</i><span><b>'+title+'</b>'+state+'</span><i>'+forward+'</i></button>'
 }
 const o=s.order,c=s.campaign,receipt=c.ready?.length,study=jobs(s),labs=researchStatus(s).total
 const training=canTrain(s)?drills(s).map(q=>line('士兵训练','sword','训练场 '+(q.index+1),q.ready?'可领取':q.time?clock(q.left):'空闲',q.time?ratio(q.time-q.left,q.time):0)).join(''):''
 const aid=canGive(s)?line('同盟科技','research','同盟科技','可捐献 '+(donationCap-ledger(s).donations)+'/'+donationCap):''
 const recruit=pubQueues(demo).map(q=>line(q.act,q.act==='ret-pub-hero'?'hero':'ronin',q.label,q.ready?'免费招募':clock(q.left),q.ready?1:ratio(q.total-q.left,q.total))).join('')
 const research=Array.from({length:Math.max(1,labs)},(_,i)=>{
  const item=study.find(job=>job.slot===i+1)
  return line('研究','research',item?.name||'研究队列'+(labs>1?' '+(i+1):''),item?item.left?clock(item.left):'待领取':labs?'空闲':'未开放',
    item?ratio(item.time-item.left,item.time):undefined)
 }).join('')
 const work=line('建造队列','build',o?lots[o.lot].name:'建造队列',o?o.left?clock(o.left):'待确认':receipt?receipt+' 项待确认':'空闲',
  o?ratio(o.time-o.left,o.time):undefined)+research+
  line('职人名册','ronin','职人名册','空闲工匠 '+s.artisans+' 人')
 const stores=harvestRows(s).map(({k,title,resource,amount,cap})=>
  line('l-'+k,resource,title,amount+' / '+cap,ratio(amount,cap))).join('')+
  c.workers.map(i=>{
   const count=Math.floor(c.stored[i]||0),max=180*(c.levels[i]||1)
   return line('b-'+i,production(i),buildings[i].name,count+' / '+max,ratio(count,max))
  }).join('')+(s.guards>=2?line('轮值','coin','值班收入',clock(8-s.idle),ratio(s.idle,8)):'')
 const army=marches(s).map(m=>line('编队','horse',sites[m.site].name,clock(m.left),ratio(m.time-m.left,m.time))).join('')||line('编队','horse','出阵部队','待命')
 return '<div class="daily-drawer"><h1 id="heading">队列</h1><div class="daily-scroll">'+
  group('training','士兵训练','sword',training)+group('alliance','同盟科技','research',aid)+group('recruit','酒馆招募','hero',recruit)+
  group('work','城内事务','city',work)+group('supply','领地产出','wood',stores)+group('army','军务','sword',army)+
  '</div><button class="daily-handle" data-act="关" aria-label="收起队列"><i></i></button></div>'
}

export function dailyPanel(s:State,id:string,demo=false):string|undefined{
 if(!free(s))return
 if(id.startsWith('daily-box-'))return boxPreview(s,Number(id.split('-')[3]))
 if(id==='每日必做')return activities(s)
 if(id==='队列抽屉')return drawer(s,demo)
}
type DailyApi={receipt?:(pay:Cost,page:string)=>void,show:(id:string)=>void,toast:(s:string)=>void,save:()=>void,close:()=>void}
export function handleDaily(s:State,id:string,api:DailyApi):boolean{
 if(!free(s))return false
 if(id.startsWith('daily-take-')){
  const [,,day,key]=id.split('-')
  const pay=claim(s,+day,key)
  if(!pay){api.show('任务簿-日常');return true}
  api.save()
  if(api.receipt)api.receipt(pay,'任务簿-日常')
  else api.show('任务簿-日常')
  return true
 }
 if(!id.startsWith('daily-fold-'))return false
 const key=id.slice('daily-fold-'.length)
 if(!categoryIds.includes(key))return false
 const groups=collapsed.get(s)??new Set<string>()
 if(groups.has(key))groups.delete(key)
 else groups.add(key)
 collapsed.set(s,groups)
 api.show('队列抽屉')
 return true
}
