import {directive} from './quest-book.ts'
import {current,towerDeparture} from './landRoute.ts'
import {task,names,type State} from './game.ts'
import {story} from './design.ts'
import {materials} from './deposit.ts'
import {wingTask} from './wings.ts'

// Localised action phrases. Counters belong to the objective, not the current
// waypoint, the number of items already paid, or the number of lines of dialogue.
const opening=[
 '带弥七去奉行间','押送弥七到羁押室','雇佣1名捕吏','打扫1号牢房','关押弥七','与宗次对话',
 '再雇佣1名捕吏','打扫2号牢房','关押玄次','打扫审讯间','审讯弥七','开启工坊','押送弥七到工坊',
 '审讯玄次','押送玄次到工坊','修理漏水的竹管','保卫制材所','释放2名犯人','重建制材所',
 '派遣1名工匠','收取木材','修理1号牢房','打扫3号牢房','打扫4号牢房','打扫5号牢房',
 '打扫6号牢房','增设审讯间','雇佣1名牢头','雇佣1名看守','雇佣2名审讯官','雇佣1名押送员',
 '请源藏掌管释放处','保卫稻田','开垦稻田','招募1名农夫','派遣1名农夫','收取稻米','升级天守阁至2级'
]
const actions:Record<number,string>={
 41:'招募矿工',42:'派遣矿工',44:'扩建奉行所',45:'打扫3间牢房',46:'打扫审讯间',47:'雇佣1名看守',
 48:'雇佣1名审讯官',53:'派遣木仓管理员',54:'派遣铁仓管理员',55:'派遣粮仓管理员',56:'升级城防',
 57:'升级天守阁至3级',58:'受理百姓报案',61:'雇佣1名记录员',62:'再雇佣1名记录员',65:'救治2名轻伤员',
 66:'招募医师',75:'增派1名木工',76:'增派1名农夫',77:'增派1名矿工',78:'增派1名仓管',
 90:'派遣木工',91:'派遣农夫',92:'派遣矿工',93:'扩建奉行所',94:'打扫3间牢房',95:'打扫审讯间',
 96:'雇佣1名看守',97:'雇佣1名审讯官',98:'升级天守阁至4级',110:'招募两名骑手',111:'派遣两名骑手',
 113:'训练2名捕吏',117:'升级天守阁至5级'
}
const sceneActions:Record<string,string>={
 heir:'赤松保卫战',escort:'押送朝仓义胤',rescue:'营救山冈甚六',wolf:'二审源十郎',
 return:'押送望月源十郎',ranch:'骑马追缉逃犯',cart:'追赶弥五郎的车',receipt:'接回囚车',receiptWolf:'接回囚车'
}
const counted=new Set([2,3,4,5,6,7,8,9,10,11,12,13,14,15,17,18,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,45,46,47,48,57,65,66,67,68,96,97,113])
type Item={text:string,mode:'task'|'claim'|'short'|'done'|'timer',action:string,goal:string}
const history=new WeakMap<State,{step:number,at:number,last:Item,done?:Item}>()
export function taskBanner(s:State,now=performance.now()):Item|null{
 const q=task(s),b=current(s),d=directive(s)
 if(s.scene==='world'&&q.hide)return null
 const wing=s.scene==='wing'
 const id=wing?0:b?.id??(s.step<story.length?s.step+1:0)
 let title=wing?d.title:opening[id-1]||actions[id]||d.title
 if(!wing&&b){
  if(b.kind==='battle'){
   const n=({80:1,81:2,82:3,83:4,100:6,101:7,104:8,105:9,106:10,118:12} as Record<number,number>)[id]
   title=n?'探索第 '+n+' 关':'攻克'+b.title.split(' ').slice(-1)[0]
  }
  if(b.kind==='bounty')title='领命前往'+b.title.replace(/^讨捕状\s*·\s*/,'')
  if(!b.id&&b.kind==='letter'&&b.action)title=b.action
  if(!b.id&&b.kind==='scene')title=sceneActions[b.scene||'']||b.title
  if(b.kind==='flag')title='开放第'+b.index+'片街区'
  if(towerDeparture(b)||b.before==='tower')title='探索第 6 关'
  if(id===67||id===68)title=b.title
 }
 if(!b&&!wing&&s.step>=story.length){
  if(title==='佐助落网')title='审理黑田佐助案'
  title=title.replace('追击 · ','追击')
 }
 const countedHere=wing?d.progress.includes('/'):counted.has(id)
 const total=wing||b?Number(d.progress.split('/')[1])||1:Math.max(1,q.count)
 const n=wing||b?parseInt(d.progress)||0:s.progress
 const value=Math.min(total,Math.max(0,n))
 const label=(num:number)=>title+(countedHere?' ('+num+'/'+total+')':'')
 const live:Item={text:label(value),mode:'task',action:d.claim||'令',goal:label(total)}
 const prev=history.get(s)
 if(!prev||prev.step!==s.step){
  const done=prev&&prev.step+1===s.step&&!wing&&!towerDeparture(b)?{...prev.last,mode:'done' as const,text:prev.last.goal}:undefined
  history.set(s,{step:s.step,at:now,last:live,done})
 }
 const state=history.get(s)!
 if(!wing)state.last=live
 if(d.claim)return {...live,text:d.title,mode:'claim'}
 const deposit=wing?s.wingDeposit:s.deposit
 const cost:import('./deposit').Tariff|undefined=wing?wingTask(s.wings)?.cost:d.cost
 if(deposit?.short&&cost&&(wing||d.paid)){
  const short=materials(cost).find(m=>(cost[m]||0)-deposit.paid[m]>s.stock[m])
  if(short==='coin'&&s.scene==='room'&&b?.cost&&['office','clinic','east','west','dojo'].includes(b.hall!)){
   return {...live,text:'沿白点回放行桌收钱',mode:'short',action:'令'}
  }
  if(short)return {...live,text:names[short]+'不足，前往补给',mode:'short',action:'资材-'+short}
 }
 if(!wing&&state.done&&now-state.at<900)return {...state.done,action:'任务簿'}
 if(d.progress.endsWith('秒'))return {...live,text:d.title+' '+d.progress,mode:'timer'}
 return live
}

