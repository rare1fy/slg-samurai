import {bill,free,power,powerParts,task,type State} from '../game.ts'
import {buildings,zones} from '../campaign.ts'
import {ledger,giftCost,donationCap} from '../civic.ts'
import {canGive} from '../services.ts'
import {worker,type Worker} from '../workers.ts'
import {wingTask} from '../wings.ts'
import {readManual} from '../saves.ts'
import {mainQuestCount} from '../land.ts'
import {exerciseTitles} from '../inspection/profile.ts'
import type {Prize} from '../items.ts'
import {estatePortraitSrc} from './estate-portrait.ts'

const hallIndex=buildings.findIndex(b=>b.style==='alliance'),hall=buildings[hallIndex]
const safeText=(v:string)=>v.replace(/\[/g,'［')
const pad=(n:number)=>String(n).padStart(2,'0')
function manualSlot(demo:boolean){
 const data=readManual(demo)
 const state=typeof data==='string'?null:data.state
 const date=new Date(state?.saved??0)
 const time=pad(date.getMonth()+1)+'月'+pad(date.getDate())+'日 '+pad(date.getHours())+':'+pad(date.getMinutes())
 const summary=state?time+' · '+(demo?'天守阁 '+state.levels.castle+' 级':state.step+' / '+mainQuestCount):
  data==='empty'?'尚未保存':data==='invalid'?'存档损坏或版本不兼容':'本机存储不可用'
 return {state,summary,available:data!=='unavailable'}
}

export function bindProfile(ui:any,act:(id:string)=>void,_previewPrize:(p:Prize)=>void){
 const node=(id:string)=>ui.node('profile_'+id)
 const show=(id:string,visible:boolean)=>node(id).set({visible})
 const value=(id:string,v:string|number)=>node(id).set({vars:{v}})
 const covers=node('confirm_panel').data.children.some((c:{id:string})=>c.id==='profile_confirm_scenery')
 const optionsWithIcons=node('options').data.children[0].id==='profile_option_0_row'
 const detailed=node('avatar_panel').data.children.some((d:{id:string})=>d.id==='profile_avatar_stats')
 const routes=new Map<string,string>()
 function tap(key:string,dest:string,enabled=true){
  if(!routes.has(key))node(key).on('tap',()=>{const id=routes.get(key);if(id)act(id)})
  routes.set(key,dest)
  node(key).set({act:dest})
  node(key).disabled=!enabled
 }
 function link(key:string,dest:string,label:string,enabled=true){
  value(key,label)
  tap(key,dest,enabled)
 }
 function stat(key:string,n:string|number,caption?:string){
  if(caption)value(key+'_key',caption)
  value(key+'_value',n)
 }
 for(const id of ['power','role','tech','pact','avatar','confirm','exercises','mail']){
  const target=id==='confirm'||id==='exercises'?'头像':'关'
  tap(id+'_back',target)
  if(id!=='mail')tap(id+'_shade',target)
 }
 tap('role_profile','头像')
 tap('role_look','装扮')
 tap('role_shield','防护罩')
 tap('pact_tech','同盟科技')
 tap('replay_back','头像')
 tap('cancel','头像')
 tap('switch','切档')
 tap('save_2','重置')
 Object.entries(exerciseTitles).forEach(([id,title],i)=>link('ex_'+i,'查验-'+id,title))
 const options=['任务簿','关','审案','亲手查验','追捕','街劫','音效','wing']
 options.forEach((id,i)=>{
  tap('option_'+i,id)
  if(optionsWithIcons)tap('option_'+i+'_icon',id)
 })

 function overview(s:State,demo:boolean){
  const q=task(s),l=s.land,slot=manualSlot(demo),can=free(s)
  value('mode',demo?'演示存档　自由经营':'主线进度　'+s.step+' / '+mainQuestCount)
  value('quest',q.title)
  value('detail',q.detail)
  for(const id of ['opened','jail','drills'])show(id,!!l)
  if(detailed)show('avatar_stats',!!l)
  if(l){
   stat('opened',l.seals.length+' / '+zones.length)
   stat('jail',s.cells+' · '+(2+Number(l.done.includes(46))+Number(l.done.includes(95))))
   stat('drills',l.trained.reduce((n,v)=>n+v,0),'已训练步兵')
  }
  stat('manual',slot.summary)
  tap('save_0','存档',slot.available)
  tap('save_1','读档',!!slot.state)
  show('instructions',!l)
  show(optionsWithIcons?'option_2_row':'option_2',can&&!s.trial?.done)
  show(optionsWithIcons?'option_7_row':'option_7',can)
  value('option_7',l?'奉行所':wingTask(s.wings)?.title||'查看分馆')
  value('switch',demo?'返回主线存档':'切换到演示存档')
 }

 function confirmation(id:string,demo:boolean){
  const reset=id==='重置',load=id==='读档',mode=demo?'演示':'主线'
  const {state,summary,available}=manualSlot(demo)
  value('confirm_title',reset?'从头开始':load?'读取存档':'覆盖存档')
  if(covers)node('confirm_scenery').set({src:'assets/'+(reset?'view-farm':'cover-night')+'.webp'})
  show('saved',!reset)
  stat('saved',summary)
  show('saved_quest',!reset&&!!state)
  if(state)stat('saved_quest',task(state).title)
  if(reset){
   const first=demo?'演示进度将回到四级主城。':'主线将从米铺追捕重新开始。'
   value('warning',first+'\n当前'+mode+'进度和战斗养成将重置。\n手动存档和'+(demo?'主线':'演示')+'进度会保留。')
   link('confirm_go','确认重开','确认从头开始')
  }else if(load){
   value('warning','读取这份'+mode+'存档？\n此后的进度和战斗养成将丢失。')
   link('confirm_go','确认读档','确认读档',!!state)
  }else{
   value('warning','用当前进度覆盖这份'+mode+'手动存档？\n覆盖后无法撤销。')
   link('confirm_go','确认覆盖','确认覆盖',available)
  }
 }

 function alliance(s:State,tech:boolean){
  const c=s.campaign,open=c.cleared>=hall.area,level=c.levels[hallIndex]||0
  const dest=open?'b-'+hallIndex:'推图'
  if(!tech){
   const members=s.land?.members||[]
   if(detailed){
    value('pact_estate_tag',level?'Lv.'+level:open?'待修复':'未收复')
    show('pact_empty',!members.length)
   }
   value('pact_hero',hall.name)
   stat('hall',level?'Lv.'+level:open?'待修复':'未收复',zones[hall.area-1].name)
   for(let i=0;i<5;i++){
    const member=members[i]
    show('ally_'+i,member!==undefined)
    if(member!==undefined){
     stat('ally_'+i,'战力 +8',worker(String(member) as Worker['role']).fullName)
     if(covers)node('ally_'+i+'_portrait').set({src:estatePortraitSrc(member,'b-icon-alliance')})
    }
   }
   link('pact_visit',dest,level?'前往盟约堂':open?'前往修复':'前往街区')
   return
  }
  const enabled=canGive(s)
  if(detailed){
   show('tech_stats',enabled)
   value('tech_estate_tag',enabled?'Lv.'+Math.floor((s.civic?.alliance||0)/3):open?'待修复':'未收复')
  }
  show('tech_summary',enabled||covers)
  for(const k of ['tech_power','tech_progress','tech_quota','tech_cost'])show(k,enabled)
  show('tech_gate',!enabled)
  if(!enabled){
   if(covers)value('tech_hero',hall.name)
   stat('tech_gate',open?'待修复':'第 '+hall.area+' 街区',hall.name)
   link('donate',dest,open?'前往修复':'前往街区')
   return
  }
  const count=s.civic?.alliance||0,today=ledger(s)
  if(covers)node('donation').set({value:count%3})
  value('tech_hero',detailed?'同盟军备':'同盟军备　Lv.'+Math.floor(count/3))
  stat('tech_power','+'+Math.floor(count/3)*5)
  stat('tech_progress',count%3+' / 3','下一级')
  stat('tech_quota',donationCap-today.donations+' / '+donationCap)
  stat('tech_cost',bill(giftCost))
  if(detailed){
   value('tech_cost_wood_qty',giftCost.wood)
   value('tech_cost_coin_qty',giftCost.coin)
  }
  link('donate','contribute-'+today.day,'捐献',today.donations<donationCap)
 }

 let offset=0,limit=0,origin=0
 const mail=node('mail_clip'),letters=node('letters')
 const move=(p:{y:number})=>{
  offset=Math.max(0,Math.min(limit,Math.round(origin-p.y)))
  letters.set({y:letters.data.y-offset})
 }
 mail.on('down',(p:{y:number})=>{origin=p.y+offset}).on('move',move).on('up',move)
 function inbox(s:State){
  const gap=letters.data.layout.gap
  let height=0
  for(let i=0;i<letters.data.children.length;i++){
   const id='mail_'+i
   show(id,i<s.log.length)
   if(i>=s.log.length)continue
   value(id+'_body',safeText(s.log[i]))
   height+=node(id).data.h+gap
  }
  show('mail_empty',!s.log.length)
  if(detailed)show('mail_illustration',!s.log.length)
  limit=Math.max(0,height-gap-mail.data.h)
  offset=Math.min(limit,offset)
  letters.set({y:letters.data.y-offset})
 }

 return (s:State,id:string,demo:boolean):string[]|undefined=>{
  if(id==='邮件'){inbox(s);return ['profile_mail']}
  if(id==='头像'){overview(s,demo);return ['profile_avatar']}
  if(id==='存档'||id==='读档'||id==='重置'){confirmation(id,demo);return ['profile_confirm']}
  if(id==='亲手查验')return ['profile_exercises']
  if(id==='同盟'){alliance(s,false);return ['profile_pact']}
  if(id==='同盟科技'&&free(s)){alliance(s,true);return ['profile_tech']}
  if(id==='身份'){
   stat('castle','Lv.'+s.levels.castle)
   stat('districts',s.campaign.cleared+' / '+zones.length)
   return ['profile_role']
  }
  if(id==='战力'){
   value('power_hero',power(s).toLocaleString('zh-CN'))
   powerParts(s).forEach((v,i)=>stat('power_'+i,v))
   return ['profile_power']
  }
 }
}

