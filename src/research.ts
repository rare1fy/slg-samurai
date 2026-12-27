import type {State} from './game.ts'
import {buildings,zones,nextPoint} from './campaign.ts'
import {story} from './design.ts'
import {subjects,categories,type StudyItem as Topic} from './study-topics.ts'
import {heroes} from './battle/combat.ts'
import {capacity} from './game.ts'

const topics:readonly Topic[]=subjects
type Resource='food'|'wood'|'iron'
type Boost=typeof subjects[number]['kind']
type Rank=Topic['rows'][number]
type Job={id:number,level:number,time:number,left:number}
type Slot=1|2
type QueueJob=Job&{slot:Slot,name:string}
export type Research={levels:Partial<Record<number,number>>,job?:Job,second?:Job,field?:{assigned:boolean,stored:number}}
type Api={show:(id:string)=>void,toast:(s:string)=>void,save:()=>void,close:()=>void,go?:(id:string)=>void,previous?:string}
const group=(t:Topic)=>Math.floor(t.id/1000)
const topic=(id:number)=>topics.find(t=>t.id===id)
const category=(id:number)=>categories.find(c=>c.id===id)
const inGroup=(id:number)=>topics.filter(t=>group(t)===id)
const secondAt=5
const schoolIndex=buildings.findIndex(b=>b.style==='institute')
const area=buildings[schoolIndex].area
const materials:Resource[]=['food','wood','iron']
const materialNames={food:'稻米',wood:'木材',iron:'铁砂'}
const schoolLevel=(s:State)=>s.step>=story.length&&s.campaign.cleared>=area?s.campaign.levels[schoolIndex]||0:0
const level=(s:State,t:Topic)=>{
 if(!t||!open(s,t))return 0
 const n=s.research?.levels?.[t.id]??0
 return Number.isInteger(n)&&n>=0&&n<=t.rows.length?n:0
}
// CollegeBase.lua:1–2,54–57,109–148 (per mille here), and
// logic/datas/benefit/BenefitData.lua:268–283. Snapshot time at purchase.
const schoolSpeed=[0,7,11,17,22,27,31,37,42,46]
export const schoolBonus=(level:number)=>(schoolSpeed[level]||0)/10
const speed=(s:State)=>(schoolSpeed[schoolLevel(s)]||0)+10*researchPercent(s,'study')
const seconds=(s:State,row:Rank)=>Math.ceil(row[3]*1000/(1000+speed(s)))
const cost=(row:Rank,m:Resource)=>row[m==='iron'?2:1]
const affordable=(s:State,row:Rank)=>materials.every(m=>Number.isFinite(s.stock[m])&&s.stock[m]>=cost(row,m))
const slotKey=(slot:Slot)=>slot===1?'job':'second'
const slots=[1,2] as const
function queueSize(s:State){
 const lv=schoolLevel(s)
 return lv>=secondAt?2:lv>0?1:0
}
export function jobs(s:State):QueueJob[]{
 const entries:QueueJob[]=[]
 for(const slot of slots){
  const job=s.research?.[slotKey(slot)]
  if(slot>queueSize(s)||!job||!Number.isFinite(job.left)||!Number.isFinite(job.time)||job.time<=0||job.left<0||job.left>job.time)continue
  const t=topic(job.id)
  if(t&&job.level===level(s,t)+1&&ready(s,t)&&!entries.some(j=>j.id===t.id))entries.push({...job,slot,name:t.name})
 }
 return entries
}
export function currentJob(s:State):QueueJob|undefined{
 const occupied=jobs(s)
 return occupied.find(j=>j.left===0)??occupied[0]
}

// No queue, spend or benefit is synthesized when an older save is loaded.
export function researchPercent(s:State,kind:Boost|'coin'){
 if(!s.research||kind==='coin'||!schoolLevel(s))return 0
 const t=topics.find(t=>t.kind===kind)
 return t?level(s,t)*t.percent:0
}
export function heroResearch(s:State,i:number){
 const role=heroes[i]?.front?'front':i===2?'healer':'ranged'
 return {attack:researchPercent(s,`${role}-attack`),defense:researchPercent(s,`${role}-defense`)}
}
export function battleResearch(s:State){
 return Object.freeze(heroes.map((_,i)=>Object.freeze(heroResearch(s,i))))
}
export function tickResearch(s:State,dt:number){
 if(!s.research||!Number.isFinite(dt)||dt<=0)return
 for(const slot of slots){
  const job=s.research[slotKey(slot)]
  if(job&&job.left>0&&slot<=queueSize(s))job.left=Math.max(0,job.left-dt)
 }
 const field=s.research.field
 if(field?.assigned&&level(s,topic(2007)!))field.stored=Math.min(capacity(s,'farm'),field.stored+dt*fieldRate(s))
}
const fieldRate=(s:State)=>2*s.levels.farm*(100+researchPercent(s,'food'))/100
// UIMain_City.lua:175–179,359–372 + TechUtils.lua:254–281. Finished
// work counts as free for the HUD, but still opens the queue for collection.
export function researchStatus(s:State){
 const total=queueSize(s)
 const busy=jobs(s).filter(j=>j.left>0).length
 return {total,busy,red:total>busy}
}

const integer=(n:number)=>Math.floor(n).toLocaleString('zh-CN')
function duration(t:number){
 const n=Math.max(0,Math.ceil(t)),two=(v:number)=>String(v).padStart(2,'0')
 return (n>=3600?two(Math.floor(n/3600))+':':'')+two(Math.floor(n/60)%60)+':'+two(n%60)
}
// Existing task/expedition screens own all navigation, repairs and rewards.
function guidance(s:State){
 const c=s.campaign
 if(s.step<story.length)return {text:'完成主城开拓后，前往第 '+area+' 街区。',label:'查看任务',act:'任务簿'}
 if(c.ready?.includes(schoolIndex))return {text:'点学问所上方的锤子，确认完工。',label:'前往学问所',act:'b-'+schoolIndex}
 if(c.cleared>=area)return {text:'修复学问所，开放研究队列。',label:'修复学问所',act:'b-'+schoolIndex}
 const text='收复第 '+area+' 街区后，修复学问所。'
 if(s.land?.active)return {text,label:'前往当前任务',act:'令'}
 const next=zones[c.cleared]
 return {text,label:!s.trial?.done&&!c.opened?'前往铁山':'前往'+next.name,act:'推图'}
}
const glyph=(key:string)=>'<svg class="study-icon" viewBox="0 0 100 100" aria-hidden="true"><use href="#shogun-'+key+'" width="100" height="100"/></svg>'
const back='<svg viewBox="0 0 52 40" aria-hidden="true"><path fill="#e5f4ff" stroke="#b2d9f4" stroke-width="2" stroke-linejoin="round" d="M22 2 2 20l20 18v-9h27V11H22Z"/></svg>'
const lock='<svg class="study-padlock" viewBox="0 0 44 49" aria-hidden="true"><path d="M10 26V16a12 12 0 0 1 24 0V26" fill="none" stroke="#f1f7ff" stroke-width="7"/><rect x="3" y="19" width="38" height="28" rx="5" fill="#f1f7ff"/><path fill="#394b63" d="M20 33a5 5 0 1 1 4 0l1 7h-6Z"/></svg>'
const btn=(id:string,inside:string,cls:string,attrs='')=>
 '<button type="button" class="study-'+cls+'" data-act="tech-'+id+'" '+attrs+'>'+inside+'</button>'
const meter=(job:Job)=>'<div class="study-meter"><i style="width:'+Math.min(100,Math.max(0,100-job.left*100/job.time))+'%"></i><time>'+duration(job.left)+'</time></div>'
const requiredRank=(s:State,t:Topic,min:number)=>group(t)===4?Math.max(min,level(s,t)+1):min
const missing=(s:State,t:Topic)=>t.requires.some(([id,n])=>(level(s,topic(id)!)<requiredRank(s,t,n)))
const open=(s:State,t:Topic)=>schoolLevel(s)>=(category(group(t))?.need??Infinity)
const ready=(s:State,t:Topic)=>open(s,t)&&!missing(s,t)&&schoolLevel(s)>=(t.rows[level(s,t)]?.[0]??Infinity)
const complete=(s:State,t:Topic)=>level(s,t)===t.rows.length
function queueRows(s:State,popup=false){
 const occupied=jobs(s)
 const rows=slots.map(i=>{
  const j=occupied.find(item=>item.slot===i)
  const row=(icon:string,content:string,extra:string,locked=false)=>
   '<div class="study-row'+(locked?' locked':'')+'"><div class="study-port">'+glyph(icon)+'<i>'+i+'</i></div><div class="study-row-info">'+content+'</div>'+extra+'</div>'
  if(i>queueSize(s))return row('research','<b>第二研究队列</b>','<span class="study-locked">'+lock+'学问所 Lv.'+secondAt+' 开放</span>',true)
  if(!j)return row('research','<b>队列空闲</b>',popup?btn('list','研究','take'):'')
  const t=topic(j.id)!
  const name=(group(t)===5||group(t)===8?category(group(t))!.name+' · ':'')+t.name
  return row(t.icon,'<b>'+name+' Lv.'+j.level+'</b>'+(j.left?meter(j):'<span>研究完成</span>'),
   j.left?btn('info-'+j.id,'查看','take'):btn('claim-'+j.id+'-'+j.level,'领取','take'))
 }).join('')
 return '<div class="study-queues">'+rows+'</div>'
}
function windowFrame(title:string,body:string,backId:string,overlay=''){
 return '<div class="study-view"><div class="study-head">'+btn(backId,back,'back','aria-label="返回"')+
 '<strong id="heading">'+title+'</strong></div>'+body+overlay+'</div>'
}
function popup(title:string,body:string,backId:string){
 return '<div class="study-cover" data-act="tech-'+backId+'"></div><div class="study-pop" role="dialog" aria-modal="true" aria-label="'+title+'"><div class="study-caption">'+title+
  btn(backId,'×','dismiss','aria-label="关闭"')+'</div>'+body+'</div>'
}
// TechPanel, ll_techClassItem. Display, sort and unlock checks are distinct.
const artSlot:Record<number,number>={1:0,2:1,3:2,4:3,14:4,15:5,5:6,8:7}
// The pxui renderer reads the same snapshot and gates as the transaction handler.
export {schoolLevel,level,group,topic,category,inGroup,requiredRank,complete,ready,guidance,
 queueSize,secondAt,artSlot,fieldRate,duration,materials,cost,affordable,seconds}
function overview(s:State){
 const school=schoolLevel(s)
 if(!school){
  const guide=guidance(s)
  return windowFrame('学问所','<div class="study-guide">'+glyph('research')+'<b>学问所尚未开放</b>'+guide.text+btn('go',guide.label,'take')+'</div>','close')
 }
 const occupied=jobs(s)
 const available=categories.filter(c=>c.visible<=school).map(c=>{
  const items=inGroup(c.id),progress=Math.floor(items.reduce((p,t)=>p+level(s,t),0)*100/c.total)
  return {c,progress,priority:school<c.need?2:progress>=100?1:0,busy:occupied.filter(j=>items.some(t=>t.id===j.id)).map(j=>j.slot).join('·')}
 }).sort((a,b)=>a.priority-b.priority)
 const cards=available.map(({c,progress,priority,busy})=>{
  const slot=artSlot[c.id],locked=priority===2
  const pic='<i class="study-art" style="background-position:'+(slot%3*50)+'% '+(Math.floor(slot/3)*50)+'%"></i>'
  const content=pic+'<b>'+c.name+'</b>'+(locked?lock+'<span>学问所 Lv.'+c.need+'</span>':
   '<span>'+(progress>=100?'已满级':progress+'%')+'</span>')+(busy?'<em>'+busy+'</em>':'')
  return btn('tree-'+c.id,content,'card'+(busy?' working':''),'aria-label="'+c.name+'"'+(locked?' disabled':''))
 }).join('')
 return windowFrame('学问所','<div class="study-scroll" data-tab="classes"><div class="study-grid">'+cards+'</div></div>'+queueRows(s),'close')
}
// Eyu TechDetail: a fixed 225-unit step between columns and 320 between rows.
// Use SVG positions for connectors, native buttons for hit targets and scrolling.
const coord=(t:Topic)=>[360+(t.pos[1]-2)*225,125+(t.pos[0]-1)*320]
function tree(s:State,id:number,detail?:Topic){
 const c=category(id)
 if(!c||schoolLevel(s)<c.need)return overview(s)
 const items=inGroup(id),occupied=jobs(s),height=270+320*(Math.max(1,...items.map(t=>t.pos[0]))-1)
 let links='',buttons=''
 const focus=Math.max(1,...items.filter(t=>ready(s,t)&&!complete(s,t)).map(t=>t.pos[0]))
 for(const t of items){
  const [x,y]=coord(t),n=level(s,t),job=occupied.find(j=>j.id===t.id),done=complete(s,t)
  const locked=!ready(s,t)&&!done
  for(const source of t.from){
   const before=items.find(p=>p.id===source)
   if(!before)continue
   const [u,v]=coord(before),half=(v+y)/2
   const path=x===u?'M'+u+' '+v+'V'+y:'M'+u+' '+v+' V'+(half-34)+' Q'+u+' '+half+' '+(u+Math.sign(x-u)*34)+' '+half+' H'+(x-Math.sign(x-u)*34)+' Q'+x+' '+half+' '+x+' '+(half+34)+' V'+y
   links+='<path d="'+path+'" stroke="'+(locked?'#8397aa':'#ffc75d')+'"/>'
  }
  const label=job?(job.left?duration(job.left):'领取'):done?(t.id===2007?'管理新田':'已满级'):n+'/'+t.rows.length
  const state=job?'<em>'+job.slot+'</em>':locked?lock:''
  buttons+=btn('info-'+t.id,glyph(t.icon)+'<b>'+label+'</b>'+state+'<span class="study-name">'+t.name+'</span>','node'+(locked?' locked':'')+(job?' working':'')+(done?' full':''),
    'aria-label="'+t.name+' '+label+'" style="left:'+x/7.2+'%;top:'+y*100/height+'%"')
 }
 const content='<div class="study-scroll" data-tab="tree-'+id+'" data-row="'+focus+'"><div class="study-graph" style="height:'+height/7.2+'cqw"><svg class="study-links" viewBox="0 0 720 '+height+'" fill="none" stroke-width="11">'+links+'</svg>'+buttons+'</div></div>'
 const base=content+queueRows(s)
 return windowFrame(c.name,detail?'<div class="study-under" inert>'+base+'</div>':base,'list',detail?nodePanel(s,detail):'')
}
function nodePanel(s:State,t:Topic){
 const n=level(s,t),row=t.rows[n],occupied=jobs(s),job=occupied.find(j=>j.id===t.id)
 const backId='tree-'+group(t),school=schoolLevel(s)
 const benefit=t.percent>0?'+'+(t.percent*n)+'%':''
 const next=row&&t.percent>0?'<i>➜</i><b>+'+Number(((n+1)*t.percent).toFixed(2))+'%</b>':''
 let body='<div class="study-effect">'+glyph(t.icon)+'<div><b>'+t.name+'　Lv.'+n+'</b><span>'+t.effect+'</span></div></div>'+
  (benefit?'<div class="study-compare">'+benefit+next+'</div>':'')
 const wrap=(extra:string)=>popup('研究详情',body+extra,backId)
 if(!row)return wrap(t.id===2007?fieldPanel(s):'<div class="study-note">已满级</div>')
 if(job)return wrap('<div class="study-busy"><b>队列 '+job.slot+' · '+(job.left?'研究中':'研究完成')+'</b>'+meter(job)+'</div>'+
   (job.left?'':btn('claim-'+job.id+'-'+job.level,'领取成果','take')))
 const requirement=(key:string,name:string,v:number,need:number,unit='')=>
  '<div class="study-cost">'+glyph(key)+name+'<span'+(v<need?' class="study-short"':'')+'>'+unit+integer(v)+'</span> / '+unit+integer(need)+'</div>'
 const academy=requirement('city','学问所',school,row[0],'Lv.')
 const pre=t.requires.map(([id,lv])=>{
  const p=topic(id)!
  return requirement(p.icon,p.name,level(s,p),requiredRank(s,t,lv),'Lv.')
 }).join('')
 const costs=materials.map(m=>requirement(m,materialNames[m],s.stock[m],cost(row,m))).join('')
 const hasCosts=row[1]>0||row[2]>0
 body+='<div class="study-needs">'+academy+pre+(hasCosts?costs:'')+'</div>'
 if(row[3]>0)body+='<div class="study-time">研究用时'+(seconds(s,row)!==row[3]?'<s>'+duration(row[3])+'</s>':'')+
  '<b>'+duration(seconds(s,row))+'</b></div>'
 if(!ready(s,t))return wrap(school<row[0]&&row[0]<=8?btn('go','前往学问所','take'):'<div class="study-note">研究条件未满足</div>')
 if(occupied.length===queueSize(s))return wrap('<div class="study-note">'+(occupied.some(j=>!j.left)?'请先领取研究成果':'研究队列已满')+'</div>'+btn('queue','查看队列','take'))
 const enough=affordable(s,row)
 return wrap(btn('start-'+t.id+'-'+(n+1),enough?'开始研究':'材料不足','take',enough?'':'disabled'))
}
function fieldPanel(s:State){
 const field=s.research?.field,working=field?.assigned,amount=Math.floor(field?.stored??0),limit=capacity(s,'farm')
 const dispatch=working?btn('field-recall','召回工匠','take'):btn('field-assign',s.artisans?'分配工匠':'暂无工匠','take',s.artisans&&limit?'':'disabled')
 const rate=working?Number(fieldRate(s).toFixed(2)):0
 return '<div class="study-needs"><div class="study-cost">'+glyph('hero')+'空闲工匠<span>'+integer(s.artisans)+' 人</span></div>'+
  '<div class="study-cost">'+glyph('food')+'稻米产量<span>'+rate+' / 秒</span></div>'+
  '<div class="study-cost">'+glyph('bag')+'新田存粮<span>'+integer(amount)+' / '+integer(limit)+'</span></div></div>'+
  '<div class="study-field">'+dispatch+btn('field-collect','收取稻米','take',amount>0?'':'disabled')+'</div>'
}
function handleField(s:State,id:string,api:Api){
 if(!s.research||!level(s,topic(2007)!))return
 const field=s.research.field??{assigned:false,stored:0}
 let message=''
 if(id==='tech-field-assign'&&!field.assigned&&s.artisans>=1&&capacity(s,'farm')>0){
  field.assigned=true;s.artisans--
  message='工匠已赴新田'
 }else if(id==='tech-field-recall'&&field.assigned){
  field.assigned=false;s.artisans++
  message='已召回一名工匠'
 }else if(id==='tech-field-collect'&&field.stored>=1){
  const amount=Math.floor(field.stored)
  field.stored-=amount;s.stock.food+=amount
  message='新田入库 · 稻米 +'+integer(amount)
 }
 if(message){
  s.research.field=field
  api.save();api.show('tech-info-2007');api.toast(message)
 }
}
export function researchPanel(s:State,id:string):string|undefined{
 if(id!=='研究'&&!id.startsWith('tech-'))return
 if((id==='研究'&&currentJob(s))||id==='tech-queue'&&schoolLevel(s))
  return '<div class="study-view study-float">'+popup('研究队列',queueRows(s,true),'close')+'</div>'
 if(id==='研究'||id==='tech-list'||id==='tech-queue')return overview(s)
 const t=topics.find(t=>id==='tech-info-'+t.id)
 if(t)return tree(s,group(t),t)
 if(id.startsWith('tech-tree-'))return tree(s,Number(id.slice(10)))
}
export function handleResearch(s:State,id:string,api:Api):boolean{
 if(id==='研究'){api.show(id);return true}
 if(!id.startsWith('tech-'))return false
 if(/^tech-field-(assign|recall|collect)$/.test(id)){handleField(s,id,api);return true}
 if(id==='tech-close'){api.close();return true}
 if(id==='tech-go'){
  const act=schoolLevel(s)?'b-'+schoolIndex:guidance(s).act
  if(api.go)api.go(act)
  else if(act==='推图'){
   const point=nextPoint(s.campaign)
   api.show(point<0?'zone':'pt-'+point)
  }else if(s.campaign.ready?.includes(schoolIndex)){api.close();api.toast('请点学问所上方的锤子')}
  else api.show(act==='令'?'任务簿':act)
  return true
 }
 if(id==='tech-list'||id==='tech-queue'||topics.some(t=>id==='tech-info-'+t.id)||
    categories.some(c=>id==='tech-tree-'+c.id&&c.need<=schoolLevel(s))){
  api.show(id);return true
 }
 const match=/^tech-(start|claim)-(\d+)-(\d+)$/.exec(id)
 const t=match&&topic(Number(match[2]))
 if(!match||!t)return false
 const occupied=jobs(s),job=occupied.find(j=>j.id===t.id),rank=Number(match[3]),row=t.rows[rank-1]
 if(!row||rank!==level(s,t)+1||!ready(s,t)){api.show('研究');return true}
 if(match[1]==='start'){
  const slot=slots.find(i=>i<=queueSize(s)&&!occupied.some(j=>j.slot===i))
  if(job||!slot){api.show('tech-queue');return true}
  if(!affordable(s,row)){api.show('tech-info-'+t.id);return true}
  for(const m of materials)s.stock[m]-=cost(row,m)
  const time=seconds(s,row)
  s.research??={levels:{}}
  s.research[slotKey(slot)]={id:t.id,level:rank,time,left:time}
  api.save()
  api.show('tech-info-'+t.id)
 }else{
  if(!job||job.id!==t.id||job.level!==rank||job.left>0){api.show('研究');return true}
  s.research!.levels[t.id]=rank
  delete s.research![slotKey(job.slot)]
  api.save()
  if(t.id===2007&&api.previous)api.show('tech-info-2007')
  else if(api.previous?.startsWith('tech-info-'))api.show('tech-tree-'+group(t))
  else if(api.previous==='tech-list'||api.previous?.startsWith('tech-tree-'))api.show(api.previous)
  else if((api.previous==='研究'||api.previous==='tech-queue')&&currentJob(s))api.show('tech-queue')
  else api.close()
  api.toast(t.name+' 升至 Lv.'+rank)
 }
 return true
}
