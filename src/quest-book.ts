import {relief} from './items.ts'
import {openingPay,bountyReward,landQuestPay} from './quest-payout.ts'
import {story,posts,lots,sites,type Lot,type Post} from './design.ts'
import {itinerary,task,free,names,orderText,price,type Cost,type State} from './game.ts'
import {mainQuestCount,beats,questIds,current,halls} from './land.ts'
import {materials,tariff,type Tariff} from './deposit.ts'
import {wingTask} from './wings.ts'
import {nextPoint,zones,points,buildings,districtCost} from './campaign.ts'
import {districtWork} from './districtStory.ts'
import {taskHeader,dailyTasks,rewardTiles} from './daily-ui.ts'

// These are chapter endpoints, not an arithmetic sequence. The infirmary,
// rescue and training duties deliberately use out-of-order quest IDs.
const chapters:[number,string,number][]=[
 [8,'奉行上任',147],[17,'审案与放人',139],[26,'扩建牢房',147],
 [32,'轮班看守',147],[38,'重种稻田',135],[48,'铁山擒少主',170],
 [57,'建三座仓库',170],[62,'米仓初报案',144],[68,'官民守城',130],[79,'加固城防',141],
 [85,'宿场街',142],[99,'扩建奉行所',147],[109,'烽火台下',153],
 [117,'训练场',138],[123,'刀锻冶坊',175],[130,'河畔擒弥五郎',151],[138,'银川结盟',158],
 [144,'寻找村人',138],[151,'救出人质',158],[157,'夺回御马牧',170],[165,'河畔休整',170],
 [172,'抢护图纸',151],[179,'清流归万家',141]
]
type Entry={id:number,title:string,location:string,pay?:Cost}
type Chapter={name:string,actor:number,start:number,end:number,items:Entry[]}
let cache:Chapter[]|undefined

function location(where:string){
 if(Object.prototype.hasOwnProperty.call(posts,where))return posts[where as Post].name
 return lots[where as Lot]?.name||'城下'
}

export function questChapters(){
 if(cache)return cache
 const entries:Entry[]=story.map((q,i)=>({id:i+1,title:q.title,pay:openingPay(i+1),location:location(q.where)}))
 for(const id of questIds){
  const tasks=beats.filter(b=>b.id===id)
  const b=tasks[0]
  const title:Record<number,string>={
   45:'启用三间新牢房',64:'收押朝仓义胤',65:'救治两名轻伤员',67:'医师接诊',
   68:'安排候诊',94:'启用三间新牢房',108:'收押望月源十郎',111:'派两名守卫',113:'训练两名捕吏'
  }
  const pay=landQuestPay(id)
  entries.push({id,pay,title:title[id]||b.title,location:b.hall?halls[b.hall]:b.post?location(b.post):
   b.kind==='case'?'铁山':b.kind==='battle'?'战场':b.lot?location(b.lot):'城下'})
 }
 let start=0
 cache=chapters.map(([last,name,actor])=>{
  const end=entries.findIndex(q=>q.id===last)+1
  const part={name,actor,start,end,items:entries.slice(start,end)}
  start=end
  return part
 })
 return cache
}

export type Directive={
 title:string,hint:string,detail:string,action:string,progress:string,fraction:number,
 route?:{names:string[],at:number},cost?:Tariff,paid?:boolean,reward?:boolean,claim?:string
}
export function directive(s:State):Directive{
 const q=task(s),b=current(s),n=Math.max(1,q.count),k=s.progress
 const d:Directive={title:q.title,detail:q.detail,hint:'查看任务',action:'前往',progress:k+'/'+n,fraction:k/n}
 if(s.scene==='wing'){
  const w=wingTask(s.wings)
  return w?{...d,title:w.title,detail:w.detail,hint:w.site?'前往战场':'走到标记处站好',progress:w.done+'/'+w.count,fraction:w.done/w.count}:
   {...d,title:'返回城下',hint:'分馆任务已完成',detail:'分馆任务都完成了，回主城吧。',progress:'完成',fraction:1}
 }
 if(s.order&&(b?.lot===s.order.lot||!free(s))){
  const a=s.order
  if(a.left===0)return {...d,title:lots[a.lot].name+'已完工',hint:'点建筑上方的锤子',action:'前往',progress:'待确认',fraction:1}
  return {...d,title:lots[a.lot].name+'营造中',hint:'等待工匠完工',action:'查看',progress:Math.ceil(a.left)+'秒',fraction:1-a.left/a.time}
 }
 if(b){
  if(b.kind==='build'&&b.index!==undefined&&s.campaign.ready?.includes(b.index)){
   const wait=s.warehouseAt!==undefined?Math.max(0,s.warehouseAt-s.clock):0
   if(wait>0)return {...d,title:buildings[b.index].name+'营造中',hint:'等待工匠完工',action:'查看',progress:Math.ceil(wait)+'秒',fraction:1-Math.min(1,wait/5)}
   return {...d,title:buildings[b.index].name+'已完工',hint:'点建筑上方的锤子',action:'前往',progress:'待确认',fraction:1}
  }
  const part=b.id?beats.filter(v=>v.id===b.id):[]
  const count=part.length,at=s.land?.counts[b.id]||0
  if(count>1){
   d.progress=at+'/'+count;d.fraction=at/count
   d.route={names:part.map(v=>v.title),at}
  }else{
   d.progress=b.id?'0/1':''
   d.fraction=0
  }
  const title=b.hall?halls[b.hall]:b.post?posts[b.post].name:''
  if(b.kind==='hall'||b.post){
   d.hint=title+' · '+(b.cost?'站进光圈自动投料':'走到标记处站好')
   d.action='指引'
   d.cost=b.cost
   d.paid=true
  }else{
   const tips:Record<string,string>={case:'铁山 · 审案',build:'建造 · 查看地基',assign:'派人去干活',upgrade:'升级建筑',battle:'查看敌方阵容',scene:'查看现场',letter:'查看信件',summon:'招募家臣',flag:'插旗开放街区',reward:'领取奖励'}
   d.hint=(title?title+' · ':'')+(b.action||tips[b.kind]||'查看任务')
   d.reward=b.kind==='reward'
   if(d.reward&&s.scene==='city')d.claim='办妥-'+s.land!.cursor
   d.action=d.reward?'领奖':b.kind==='scene'||b.kind==='letter'?'查看':'前往'
   if(b.kind==='build'){
    const level=s.campaign.levels[b.index!]||0
    const cost=districtCost(level,b.index!)
    if(Object.keys(cost).length)d.cost=cost as Tariff
   }
   if(b.kind==='upgrade'&&b.lot){
    const cost=price(s,b.lot)
    if(Object.keys(cost).length)d.cost=cost as Tariff
   }
  }
 }else if(free(s)){
  if(s.scene==='city'){
   const c=s.campaign,n=nextPoint(c),work=districtWork(c)
   if(!s.trial?.done&&!c.opened)return {...d,title:'佐助落网',hint:'铁山 · 审案',detail:'核对人相书和铅弹，审理黑田佐助一案。',progress:'卷一',fraction:0}
   if(work>=0)return {...d,title:'修复'+buildings[work].name,hint:'修好后就能开工',detail:'备好铜钱和木材，把建筑修好。',progress:'0/1',fraction:0}
   if(c.cleared>=zones.length)return {...d,title:'全部街区已收复',hint:'赤松与银川 · 查看战报',detail:'十一片街区已全部收复，银川重归清流。',action:'战报',progress:c.cleared+'/'+zones.length,fraction:1}
   return {...d,title:n>=0?'追击 · '+points[n].label:zones[c.cleared]?.name||'全部街区已收复',hint:'查看下一片街区',detail:'赶走敌人，夺回下一个街区。',progress:c.cleared+'/'+zones.length,fraction:c.cleared/zones.length}
  }
  if(s.march)return {...d,title:'出阵'+sites[s.march.site].name,hint:'行军中',progress:Math.ceil(s.march.left)+'秒',fraction:0}
  if(s.scene==='prison')return {...d,title:orderText(s),hint:'奉行所 · 巡查牢房',detail:'跟着箭头巡查。每走完一轮，就能拿到勾玉。',action:'指引',progress:s.duty+'/7',fraction:s.duty/7}
  d.hint='查看目标'
 }else if(q.scene==='prison'){
  const r=itinerary(s),p=r[s.leg]
  d.title=s.scene==='prison'?orderText(s):s.step===21?'回去修一号牢':q.title
  d.cost=tariff(s);d.paid=true
  d.hint=s.scene!=='prison'?'返回奉行所':(p?posts[p].name:'奉行所')+' · '+(d.cost?'站进光圈自动投料':'走到标记处站好')
  d.action='指引'
  if(s.step===15)d.hint='一号牢房 · 点击漏水处止水'
  if(r.length>1){
   d.route={names:r.map(p=>posts[p].name),at:s.leg}
   d.fraction=(k+s.leg/r.length)/n
   if(n===1)d.progress=s.leg+'/'+r.length
  }
 }else{
  d.hint=location(q.where)+' · '+(q.action==='defend'?'迎击赤鬼众':q.action==='assign'?'派人去干活':q.action==='collect'?'收取产出':'查看建筑')
  if(q.action==='build'||q.action==='upgrade'){
   const cost=price(s,q.where as Lot)
   if(Object.keys(cost).length)d.cost=cost as Tariff
  }
 }
 if(d.cost&&d.paid){
  const a=materials(d.cost)
  const paid=a.reduce((n,m)=>n+Math.min(1,s.deposit.paid[m]/d.cost![m]!),0)/Math.max(1,a.length)
  if(paid>0){
   d.hint='还需 '+a.filter(m=>s.deposit.paid[m]<d.cost![m]!).map(m=>names[m]+(d.cost![m]!-s.deposit.paid[m])).join('  ')
   if(paid>=1)d.hint='材料已交齐'
   const total=d.route?.names.length||n
   d.fraction=Math.min(1,d.fraction+paid/total)
  }
 }
 return d
}

type Pict=(name:string,size?:number)=>string
const chapterNumeral=['一','二','三','四','五','六','七','八','九','十','十一','十二','十三','十四','十五','十六','十七','十八','十九','二十','二十一','二十二','二十三']
const no=(n:number)=>String(n).padStart(2,'0')
const track=(fraction:number)=>'<div class="duty-track"><i style="width:'+Math.max(0,Math.min(100,fraction*100))+'%"></i></div>'

// Only the live row exposes a guide or a cursor-checked reward action.
export function questBook(s:State,id:string,demo:boolean,busts:Record<number,string>,pict:Pict){
 const groups=questChapters()
 const currentIndex=groups.findIndex(ch=>s.step<ch.end)
 const here=currentIndex<0?groups.length-1:currentIndex
 const selected=id==='任务簿'?here:Number(id.slice(4))
 const page=Number.isInteger(selected)&&groups[selected]?selected:here
 const guiding=s.bridgeEntry==='progress'
 const d=directive(s)
 if(id==='任务簿-日常'&&free(s)&&!guiding)return dailyTasks(s,!!d.claim)
 const head='<div class="daily-view duty-view">'+taskHeader(s,'主线',!!d.claim)
 if(id==='任务簿-目录'){
  const index=groups.map((entry,i)=>{
   const count=entry.end-entry.start,num=Math.max(0,Math.min(count,s.step-entry.start))
   const current=i===here&&currentIndex>=0
   return '<button class="duty-index-link'+(current?' current':'')+'" data-act="任务簿-'+i+'">'+
    '<span>'+no(i+1)+'</span><strong>'+entry.name+'</strong><span>'+(num===count?'已完成':current?'当前 · '+num+'/'+count:count+' 项')+'</span><i class="scene-next" aria-hidden="true"></i></button>'
  }).join('')
  return head+'<div class="duty-book"><div class="duty-list-head"><b>章节一览</b><span>完成 '+s.step+' / '+mainQuestCount+'</span></div>'+
   '<div class="duty-rows">'+index+'</div><button class="duty-back" data-act="任务簿">返回当前任务</button></div></div>'
 }
 const chapter=groups[page],done=Math.max(0,Math.min(chapter.items.length,s.step-chapter.start))
 const complete=done===chapter.items.length,active=here===page
 const checked='<i class="duty-check" role="img" aria-label="已完成"></i>'
 const route=d.route?'<div class="duty-route">'+d.route.names.map((name,j)=>
  '<span '+(j===d.route!.at?'class="live" aria-current="step"':j<d.route!.at?'class="visited"':'')+'>'+(j<d.route!.at?checked:'')+name+'</span>').join('<i class="scene-next" aria-hidden="true"></i>')+'</div>':''
 const cost=d.cost
 const bill=cost?'<div class="duty-bill">还需'+materials(cost).map(m=>{
  const left=Math.max(0,cost[m]!-(d.paid?s.deposit.paid[m]:0))
  return '<span class="'+(left>s.stock[m]?'short':'')+'">'+relief(m)+names[m]+' <b>'+(left||checked)+'</b></span>'
 }).join('')+'</div>':''
 function payout(amount?:Cost){
  return amount?rewardTiles(amount):''
 }
 // A letter, street encounter or bonus is a step between numbered duties.
 // Keep the next numbered item locked until the event has actually finished.
 const extra=demo||s.scene==='wing'||currentIndex<0||current(s)?.id===0
 function activeRow(index?:number,pay?:Cost){
  const action=d.claim||'令',ready=!!d.claim
  const label=ready?'领取':d.action
  const progress=d.progress&&!d.reward?'<em>'+d.progress+'</em>':''
  const number=index===undefined?'':no(index+1)
  return '<li class="duty-row present" data-number="'+(index===undefined?'event':index+1)+'" aria-current="step">'+
   '<div class="duty-main"><span class="duty-num">'+(number||pict(d.reward?'gift':'quest'))+'</span>'+
   '<div class="duty-task"><b>'+d.title+' '+progress+'</b><span>'+d.hint+'</span>'+
   payout(d.reward?bountyReward(current(s)?.index):pay)+'</div>'+
   '<button class="duty-act'+(ready||guiding?' claim':'')+'" data-act="'+action+'" aria-label="'+label+' · '+d.title+'">'+label+' <i class="scene-next" aria-hidden="true"></i></button></div>'+
   '<div class="duty-now"><p>'+d.detail+'</p>'+route+bill+'</div></li>'
 }
 const rows=chapter.items.map((e,i)=>{
  const index=chapter.start+i,finished=index<s.step
  if(index===s.step&&!extra)return activeRow(index,e.pay)
  const label=finished?(e.pay?'已到账':'完成'):'未解锁'
  return '<li class="duty-row '+(finished?'cleared':'later')+'" data-number="'+(index+1)+'">'+
   '<div class="duty-main"><span class="duty-num">'+no(index+1)+'</span>'+
   '<div class="duty-task"><b>'+e.title+'</b><span>'+e.location+'</span>'+payout(e.pay)+'</div>'+
   '<span class="'+(finished?'duty-check':'duty-lock')+'">'+label+'</span></div></li>'
 })
 if(active&&extra)rows.splice(currentIndex<0?0:done,0,activeRow())
 const list=rows.join('')
 const nav=(n:number,caption:string)=>'<button class="duty-flip" data-act="任务簿-'+n+'" '+(groups[n]?'':'disabled')+'>'+caption+'</button>'
 return head+
  '<div class="duty-book">'+
   '<div class="duty-cover"><img src="'+busts[chapter.actor]+'" alt=""><div>'+
   '<span>第'+chapterNumeral[page]+'章</span><strong>'+chapter.name+'</strong>'+
   '<div class="duty-tally">'+(complete?'本章完成':'本章进度')+' <b>'+done+' / '+chapter.items.length+'</b></div>'+
   track(done/chapter.items.length)+'</div></div>'+
   (guiding?'':'<div class="duty-list-head"><button class="duty-link" data-act="任务簿-目录">任务目录 <i class="scene-next" aria-hidden="true"></i></button><span>'+(demo?'演示存档':'主线进度')+'　'+s.step+' / '+mainQuestCount+'</span></div>')+
   '<ol class="duty-rows" tabindex="0" aria-label="本章任务">'+list+'</ol>'+
   (guiding?'':'<nav>'+nav(page-1,'<i class="scene-next prev" aria-hidden="true"></i> 前章')+'<button data-act="'+(active?'任务簿-目录':'任务簿')+'" class="duty-home">'+(active?'章节一览':'回到当前')+'</button>'+nav(page+1,'后章 <i class="scene-next" aria-hidden="true"></i>')+'</nav>')+
  '</div></div>'
}
