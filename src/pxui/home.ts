import {free,marches,power,squadLimit,squads,tactics,task,visible,type State} from '../game.ts'
import {sites} from '../design.ts'
import {current,halls,prisonTarget} from '../land.ts'
import {wardAdmission} from '../station.ts'
import {wantedClock,wolfBoardStep,timedNotice,defenseClock,cityGuidance} from '../field-status.ts'
import {firstChapterClock,firstChapterNotice} from '../first-chapter.ts'
import {taskBanner} from '../task-banner.ts'
import {headline} from '../messages.ts'
import {donationCap,drills,ledger,pending} from '../civic.ts'
import {canGive} from '../services.ts'
import {pubQueues} from '../retainer-pub.ts'
import {hasIncome,starReady} from '../indoor-rewards.ts'
import {fieldStatus} from '../field-actions.ts'
import {researchStatus} from '../research.ts'

const amount=(n:number)=>n>=10000?Math.floor(n/1000)/10+'万':Math.floor(n).toLocaleString('en-US')
// Chat is plain text. User input must never be parsed as a pxui image or style.
function preview(text:string){
 let out='',units=0
 for(const c of text.replace(/\[/g,'［').replace(/\s+/g,' ')){
  units+=c.charCodeAt(0)<128?1:2
  if(units>28)return out+'…'
  out+=c
 }
 return out
}

type LayoutNode={id:string,act?:string,children?:LayoutNode[]}
export function bindHome(ui:any,act:(id:string)=>void){
 const node=(id:string)=>ui.node('home_'+id)
 const show=(id:string,visible:boolean)=>node(id).set({visible})
 // Setting vars unconditionally invalidates text measurement on every frame.
 function value(id:string,v:string|number){
  const h=node(id)
  if(h.vars?.v!==v)h.set({vars:{v}})
 }
 function alert(id:string,n:number|boolean){
  show(id+'_dot',n===true)
  show(id+'_count',typeof n==='number'&&n>0)
  if(typeof n==='number'&&n>0)value(id+'_n',Math.min(99,n))
 }
 const folded=new WeakSet<State>()
 let state:State
 const routes=new Map<string,string>()
 function route(id:string,action:string){
  routes.set('home_'+id,action)
  node(id).set({act:action})
 }
 function bind(d:LayoutNode){
  if(d.act)ui.node(d.id).on('tap',()=>{
   const id=routes.get(d.id)??d.act!
   if(id==='exp-fold'){
    if(folded.has(state))folded.delete(state)
    else folded.add(state)
   }
   if(id==='exp-add')folded.delete(state)
   act(id)
  })
  d.children?.forEach(bind)
 }
 for(const name of ui.screens())if(name.startsWith('home_'))bind(ui.layout.screens[name])

 const rolling=new WeakMap<State,{from:number,to:number,shown:number,at:number}>()
 function displayedPower(s:State){
  const total=power(s)
  let r=rolling.get(s)
  if(!r){
   r={from:total,to:total,shown:total,at:s.clock}
   rolling.set(s,r)
  }
  if(r.to!==total){r.from=r.shown;r.to=total;r.at=s.clock}
  const t=Math.min(1,Math.max(0,s.clock-r.at)/.4)
  r.shown=Math.round(r.from+(r.to-r.from)*(1-(1-t)**3))
  return r.shown.toLocaleString('en-US')
 }
 function profile(s:State){
  const indoor=['prison','wing','room'].includes(s.scene)
  // The interior balance owns the entire slot, including the bag hit area.
  // Restore power and its action as one unit on leaving the office.
  const powerSlot=node('power').data
  show('power',!indoor)
  node('coin').set({visible:indoor,x:powerSlot.x,y:powerSlot.y})
  show('gem',!indoor)
  for(const key of ['food','wood','iron'] as const)value(key+'_value',amount(s.stock[key]))
  // Individual payments must stay visible even above ten thousand.
  if(indoor)value('coin_value',Math.floor(s.stock.coin).toLocaleString('en-US'))
  value('gem_value',amount(s.stock.jade))
  if(indoor)rolling.delete(s)
  else value('power_value',displayedPower(s))
  const energy=Math.floor(s.energy)
  node('energy').set({value:energy})
  value('energy_label',energy)
 }

 function quest(s:State,screens:string[],pendingTasks:number){
  if((current(s)?.id===98||current(s)?.id===106||current(s)?.id===117)&&s.scene==='room')return
  const row=taskBanner(s)
  if(!row)return
  screens.push('home_quest')
  const b=s.scene==='room'&&(s.land?.prisonStop||current(s)?.id===65||current(s)?.id===113)&&current(s)
  const text=b?prisonTarget(s,b).title:row.text
  const done=!b&&row.mode==='done',short=row.mode==='short',claim=row.mode==='claim'
  show('quest_text',!done&&!short)
  show('quest_done',done)
  show('quest_short',short)
  value(done?'quest_done':short?'quest_short':'quest_text',text)
  show('quest_check',done)
  show('quest_reward',claim)
  const focus=s.scene==='city'&&current(s)?.id===57&&timedNotice(s)==='defense'
  show('quest_speaker_disc',focus)
  node('quest_pic').set(focus?{src:'assets/agent-139.webp',x:7,y:-1,w:50,h:50}:{src:'assets/b-icon-quest.webp',x:12,y:3,w:40,h:42})
  node('quest_bg').set(focus?{src:'assets/b-ivory.webp',x:27,y:4,w:214,h:41}:{src:'assets/b-scroll.webp',x:2,y:-4,w:247,h:57})
  for(const name of ['quest_text','quest_short','quest_done'])node(name).set({x:focus?12:2,w:focus?165:156})
  show('quest_more',!done&&!claim&&!focus)
  alert('quest',free(s)?pendingTasks+Number(claim):claim)
  route('quest_action',b?'令':row.action)
  show('quest_hint',s.step===2||s.step===3)
 }

 function expedition(s:State){
  const roster=squads(s),active=marches(s),open=!folded.has(s)
  show('fold_arrow',open)
  show('fold_closed',!open)
  const count=node('fold_total')
  if(count.vars?.n!==roster.length)count.set({vars:{n:roster.length,max:squadLimit}})
  show('add',open&&roster.length<squadLimit)
  for(let slot=1;slot<=squadLimit;slot++){
   const id='team_'+slot,q=roster.find(q=>q.slot===slot)
   show(id,open&&!!q)
   if(!open||!q)continue
   const m=active.find(m=>(m.slot??1)===slot)
   value(id+'_title',m?sites[m.site].name:tactics[q.formation])
   show(id+'_flag',!!m)
   show(id+'_idle',!m)
   show(id+'_ready',!m)
   show(id+'_time',!!m)
   if(m)value(id+'_time','00:'+String(Math.max(0,Math.ceil(m.left))).padStart(2,'0'))
   route(id,m?'s-'+m.site:'exp-team-'+slot)
  }
 }
 function chat(s:State){
  const rows=headline(s)
  for(let i=0;i<3;i++){
   const id='msg_'+i,row=rows[rows.length+i-3]
   show(id,!!row)
   if(row){
    value(id+'_name',row[0])
    const line=preview(row[1])
    value(id+'_text',row[0]==='城报'?line.replace(/\u2713$/,'[i=assets/b-gear-check.webp]'):line)
   }
  }
  const unread=s.civic?.unread||0
  show('unread',unread>0)
  value('unread_n',Math.min(99,unread))
 }
 let pubSecond=-1,pubDemo=false,pubReady=false,firstBadge=false
 function recruitReady(demo:boolean){
  const sec=Math.floor(Date.now()/1000)
  if(sec!==pubSecond||demo!==pubDemo){
   pubSecond=sec
   pubDemo=demo
   pubReady=pubQueues(demo).some(q=>q.ready)
  }
  return pubReady
 }
 return (s:State,demo:boolean,resourcesOnly:boolean):string[]=>{
  state=s
  const screens=['home_profile']
  profile(s)
  const room=s.scene==='room'&&(!!current(s)||s.land?.hall==='clinic'),wing=s.scene==='wing'
  show('demo',demo&&!room&&!wing&&!resourcesOnly)
  const first=!demo&&firstChapterNotice(s)
  if(first!==firstBadge){
   // The mine reuses this same slot over its own camera. Restore its
   // three portrait layers and tap action even on a resource-only draw.
   firstBadge=first
   route('defense',first?'得力干将':'围剿进度')
   node('defense_back').set({src:first?'assets/b-mine-objective.webp':'assets/b-timed.webp'})
   for(const id of ['hero0','hero1','hero2','clock'])show('defense_'+id,!first)
  }
  if(resourcesOnly||room&&wardAdmission(s))return screens
  const notice=first?'first':timedNotice(s)
  if(notice==='defense'||notice==='first'){
   value('defense_time',first?firstChapterClock(s.trial):defenseClock(s))
   screens.push('home_defense')
  }else if(notice==='pursuit'&&!wolfBoardStep(current(s))){
   value('pursuit_time',wantedClock(s))
   screens.push('home_pursuit')
  }
  const pendingTasks=free(s)?pending(s):0
  quest(s,screens,pendingTasks)
  if(room||wing){
   if(room&&s.land?.hall==='blackwall'&&current(s)?.actor===166)return screens
   const beat=current(s)
   const rescue=room&&s.land?.hall==='clinic'&&(beat?.id===103||beat?.id===356||beat?.before==='recover'||beat?.id===106)
   if(room&&!rescue&&s.land&&(s.land.hall==='blackwall'||
    s.land.hall==='office'&&s.pos[0]<-6&&s.pos[1]>=8||
    s.land.hall==='clinic'&&s.pos[0]>26)){
    screens.push('home_hall')
    value('hall_name',halls[s.land.hall])
   }
   if(room&&s.land?.hall==='blackwall')return screens
   if(rescue&&beat?.id!==106)return screens
   if(room&&s.land?.hall==='dojo'&&([112,113].includes(beat?.id??0)||beat?.id===117&&!s.seen.includes('advance')))return screens
   show('return_hint',(current(s)?.id===98||current(s)?.id===106||current(s)?.id===117))
   return [...screens,'home_return']
  }
  const gates=visible(s),city=s.scene==='city',world=s.scene==='world'
  const staffed=s.scene==='prison'&&current(s)
  // Leave the playfield clear while an outside objective is still directed.
  // The hero roster unlocks after the first guided keep upgrade. Before
  // then only the resource bar, chapter and next objective belong in town.
  const guidance=cityGuidance(s)
  if(guidance==='chapter')return screens
  const guided=guidance==='hero'
  for(const k of ['drawer','chat','footer_bg','to_world','siege'])show(k,!guided)
  // The ordinary bounty remains a right-side event. It has no timer.
  show('wanted',!guided)
  if(guided){
   for(const k of ['alliance','mail','to_city','season','gift','unread'])show(k,false)
   return [...screens,'home_common']
  }
  if(!gates.bottom||staffed&&([52,53,74,75,89,90,110,111].includes(staffed.id))){
   if(gates.town&&!city){
    screens.push('home_return')
    show('return_hint',!s.dialogue&&(task(s).scene==='city'||!!staffed&&staffed.id===111))
   }
   if(gates.town&&city&&gates.bag){
    screens.push('home_bag')
    show('bag_dot',false)
   }
   return screens
  }
  screens.push('home_common','home_bag')
  chat(s)
  show('to_world',city)
  show('to_city',!city)
  value('to_city_name',world?'领地':'回城')
  const built=s.order?.left===0||!!s.campaign.ready?.length
  const trained=drills(s).some(q=>q.ready)
  show('drawer_dot',trained||built||recruitReady(demo))
  show('season',gates.events)
  show('gift',!s.gift)
  show('lantern_dot',!s.festival&&s.stock.food>=20)
  show('alliance',gates.social)
  show('mail',gates.social)
  if(gates.social){
   show('alliance_dot',canGive(s)&&ledger(s).donations<donationCap&&s.stock.coin>=10&&s.stock.wood>=10)
   alert('mail',!s.read&&(s.civic?.mail||true))
  }
  show('bag_dot',!!s.civic?.unseen?.length)
  if(city){
   if(!notice)screens.push('home_city')
   const tech=researchStatus(s)
   value('construction_value',s.order?'1/1':'0/1')
   show('construction_dot',built)
   show('research',!!tech.total||demo||s.campaign.cleared>=10)
   show('research_lock',!tech.total)
   show('research_value',!!tech.total)
   value('research_value',tech.busy+'/'+tech.total)
   show('research_dot',tech.red)
  }else if(world){
   screens.push('home_world')
   expedition(s)
  }
  if(s.scene==='prison'){
   screens.push('home_prison')
   show('chest_dot',hasIncome(s))
   show('star',!s.land)
   show('star_dot',!s.land&&starReady(s))
  }else{
   screens.push('home_field')
   const fields=fieldStatus(s)
   show('daily_dot',pendingTasks>0||trained)
   alert('trade',fields.trade)
   alert('secret',fields.secret)
   show('radar',fields.tower||demo||s.campaign.cleared>=2)
   show('radar_lock',!fields.tower)
   alert('radar',fields.tower?fields.radar:0)
   show('tools',city)
   show('tools_dot',built)
   show('search',!city)
  }
  return screens
 }
}
