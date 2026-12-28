import {capacity,names,type State} from '../game.ts'
import {categories,type StudyItem} from '../study-topics.ts'
import {
 schoolLevel,level,group,topic,category,inGroup,requiredRank,complete,ready,guidance,queueSize,
 secondAt,artSlot,fieldRate,duration,materials,cost,affordable,seconds,jobs
} from '../research.ts'

const integer=(n:number)=>Math.floor(n).toLocaleString('zh-CN')
const asset=(key:string)=>'assets/'+key+'.webp'
const donePercent=(time:number,left:number)=>100*(1-left/time)
type Requirement={icon:string,name:string,value:string}

export function bindStudy(ui:any,act:(id:string)=>void){
 const routes=new Map<string,string>()
 const node=(key:string)=>ui.node('study_'+key)
 const show=(key:string,visible:boolean)=>node(key).set({visible})
 const value=(key:string,v:string|number)=>node(key).set({vars:{v}})
 const image=(key:string,icon:string)=>node(key).set({src:asset(icon)})
 const detailed=node('subject_1001').data.children.some((d:{id:string})=>d.id==='study_subject_1001_flag')
 function tap(key:string,route:string,enabled=true){
  if(!routes.has(key))node(key).on('tap',()=>{
   const dest=routes.get(key)
   if(dest)act('tech-'+dest)
  })
  routes.set(key,route)
  node(key).set({act:route?'tech-'+route:''})
  node(key).disabled=!enabled
 }
 for(const key of ['guide_back','list_back','popup_close','popup_shade'])tap(key,'close')
 tap('tree_back','list')
 tap('guide_go','go')
 tap('collect','field-collect')

 function queue(s:State,prefix:string){
  const occupied=jobs(s)
  for(let i=0;i<2;i++){
   const id=prefix+'_queue_'+i,job=occupied.find(j=>j.slot===i+1)
   const locked=i>=queueSize(s),t=job&&topic(job.id),running=!!job?.left
   const tag=t&&[5,8].includes(group(t))?category(group(t))!.name+' · ':''
   const action=!!job||!locked&&prefix==='popup'
   value(id+'_name',job?tag+job.name+' Lv.'+job.level:locked?'第二研究队列':'队列空闲')
   image(id+'_icon',t?.icon||'research')
   node(id+'_icon').disabled=locked
   if(detailed)show(id+'_port',!locked)
   show(id+'_lock',locked)
   show(id+'_bar',running)
   show(id+'_time',running)
   show(id+'_state',!running)
   show(id+'_button',action)
   if(running&&job){
    node(id+'_bar').set({value:donePercent(job.time,job.left)})
    value(id+'_time',duration(job.left))
   }else value(id+'_state',locked?'学问所 Lv.'+secondAt+' 开放':job?'研究完成':'')
   if(action){
    const reward=!!job&&!running
    node(id+'_button').set({frame:reward?'b_gold':'b_pine',color:reward?'#48250d':'#fff5db'})
    value(id+'_button',job?running?'查看':'领取':'研究')
    tap(id+'_button',job?running?'info-'+job.id:'claim-'+job.id+'-'+job.level:'list')
   }
  }
 }

 function overview(s:State){
  const school=schoolLevel(s),occupied=jobs(s)
  const cards=categories.filter(c=>c.visible<=school).map(c=>{
   const items=inGroup(c.id)
   const progress=Math.floor(items.reduce((n,t)=>n+level(s,t),0)*100/c.total)
   const slots=occupied.filter(j=>items.some(t=>t.id===j.id)).map(j=>j.slot).join('·')
   return {c,progress,slots,priority:school<c.need?2:progress>=100?1:0}
  }).sort((a,b)=>a.priority-b.priority)
  for(let i=0;i<categories.length;i++){
   const id='class_'+i,card=cards[i]
   show(id,!!card)
   if(!card)continue
   const {c,progress,slots,priority}=card,locked=priority===2
   image(id+'_art','study-'+artSlot[c.id])
   node(id+'_tile').disabled=locked
   value(id+'_name',c.name)
   value(id+'_progress',locked?'学问所 Lv.'+c.need:progress>=100?'已满级':progress+'%')
   show(id+'_lock',locked)
   show(id+'_busy',!!slots)
   show(id+'_focus',!!slots)
   value(id+'_busy',slots)
   tap(id,locked?'':'tree-'+c.id)
  }
  queue(s,'list')
 }
 function tree(s:State,groupId:number){
  const occupied=jobs(s)
  value('tree_title',category(groupId)!.name)
  for(const c of categories)if(inGroup(c.id).length)show('branch_'+c.id,groupId===c.id)
  for(const t of inGroup(groupId)){
   const id='subject_'+t.id,job=occupied.find(j=>j.id===t.id),done=complete(s,t)
   const locked=!ready(s,t)&&!done
   // Grey only the artwork. A locked node must still open its requirements.
   node(id+(detailed?'_art':'_tile')).disabled=locked
   if(detailed){
    image(id+'_disc',locked?'b-estate-disc-locked':'b-estate-disc')
    show(id+'_flag',!!job)
    node(id+'_band').set({fill:locked?'#584633':'#a53620'})
   }
   show(id+'_lock',locked)
   show(id+'_slot',!!job)
   show(id+'_focus',!!job||done)
   if(job)value(id+'_slot',job.slot)
   value(id+'_level',job?job.left?duration(job.left):'领取':done?t.id===2007?'管理新田':'已满级':level(s,t)+'/'+t.rows.length)
   tap(id,'info-'+t.id)
   for(const src of t.from){
    const segments=topic(src)!.pos[1]===t.pos[1]?2:3
    for(let i=0;i<segments;i++)show('path_'+t.id+'_'+src+'_on_'+i,!locked)
   }
  }
  queue(s,'tree')
 }
 function requirements(rows:Requirement[]){
  for(let i=0;i<7;i++){
   const key='cost_'+i,row=rows[i]
   show(key,!!row)
   if(!row)continue
   image(key+'_icon',row.icon)
   if(detailed){
    const material=materials.some(k=>row.icon===k)
    show(key+'_icon',material)
    node(key+'_title').set({x:material?66:24})
   }
   value(key+'_title',row.name)
   value(key+'_count',row.value)
  }
 }
 function field(s:State){
  const field=s.research?.field,working=!!field?.assigned,amount=Math.floor(field?.stored??0),limit=capacity(s,'farm')
  requirements([
   {icon:'hero',name:'空闲工匠',value:integer(s.artisans)+' 人'},
   {icon:'food',name:'稻米产量',value:(working?Number(fieldRate(s).toFixed(2)):0)+' / 秒'},
   {icon:'bag',name:'新田存粮',value:integer(amount)+' / '+integer(limit)}
  ])
  value('assign',working?'召回工匠':s.artisans?'分配工匠':'暂无工匠')
  tap('assign',working?'field-recall':'field-assign',working||s.artisans>0&&limit>0)
  node('collect').disabled=!amount
 }
 function detail(s:State,t:StudyItem){
  const rank=level(s,t),row=t.rows[rank],occupied=jobs(s),job=occupied.find(j=>j.id===t.id)
  const back='tree-'+group(t),school=schoolLevel(s)
  tap('info_close',back)
  tap('info_shade',back)
  value('info_title',t.name)
  if(node('info_panel').data.children.some((d:{id:string})=>d.id==='study_needs_title')){
   show('needs_title',!!row&&!job)
  }
  image('effect_art',t.icon)
  if(detailed)image('effect_back',row&&(job||ready(s,t))?'b-estate-banner-red':'b-estate-banner')
  node('effect_name').set({vars:{v:t.name,level:rank}})
  value('effect_desc',t.effect)
  value('effect_gain',t.percent?'+'+rank*t.percent+'%'+(row?' [i=assets/mono-forward.webp] +'+(rank+1)*t.percent+'%':''):'')
  show('field',!row&&t.id===2007)
  show('busy',!!job)
  show('duration',!!row&&!job&&row[3]>0&&(!detailed||ready(s,t)))
  show('message',false)
  show('cta',false)
  function note(text:string){
   value('message',text)
   show('message',true)
  }
  function button(label:string,action:string,enabled=true){
   value('commit',label)
   tap('commit',action,enabled)
   show('cta',true)
  }
  if(!row){
   if(t.id===2007)field(s)
   else{requirements([]);note('已满级')}
   return
  }
  if(job){
   requirements([])
   value('busy_title','队列 '+job.slot+' · '+(job.left?'研究中':'研究完成'))
   value('busy_time',duration(job.left))
   node('busy_bar').set({value:donePercent(job.time,job.left)})
   if(!job.left)button('领取成果','claim-'+job.id+'-'+job.level)
   return
  }
  const need=(icon:string,name:string,current:number,target:number,unit=''):Requirement=>{
   const v=unit+integer(current)
   return {icon,name,value:(current<target?'[c=#b12a17]'+v+'[/c]':v)+' / '+unit+integer(target)}
  }
  const rows=[need('city','学问所',school,row[0],'Lv.')]
  for(const [id,min] of t.requires){
   const previous=topic(id)!
   rows.push(need(previous.icon,previous.name,level(s,previous),requiredRank(s,t,min),'Lv.'))
  }
  if(row[1]||row[2])for(const key of materials)rows.push(need(key,names[key],s.stock[key],cost(row,key)))
  requirements(rows)
  const time=seconds(s,row)
  value('duration_value','研究用时    '+(time===row[3]?'':duration(row[3])+' [i=assets/mono-forward.webp] ')+duration(time))
  if(!ready(s,t)){
   if(school<row[0]&&row[0]<=8)button('前往学问所','go')
   else note('研究条件未满足')
  }else if(occupied.length===queueSize(s)){
   note(occupied.some(j=>!j.left)?'请先领取研究成果':'研究队列已满')
   button('查看队列','queue')
  }else{
   const enough=affordable(s,row)
   button(enough?'开始研究':'材料不足','start-'+t.id+'-'+(rank+1),enough)
  }
 }
 return (s:State,id:string,_demo:boolean):string[]|undefined=>{
  if(id!=='研究'&&!/^tech-(list|queue|tree-\d+|info-\d+)$/.test(id))return
  const school=schoolLevel(s)
  if(!school){
   const hint=guidance(s)
   value('guide_explain',hint.text)
   value('guide_go',hint.label)
   return ['study_guide']
  }
  if(id==='tech-queue'||id==='研究'&&jobs(s).length){
   queue(s,'popup')
   return ['study_queue']
  }
  const t=id.startsWith('tech-info-')?topic(Number(id.slice(10))):undefined
  const c=category(t?group(t):Number(id.slice(10)))
  if(c&&school>=c.need){
   tree(s,c.id)
   if(t){detail(s,t);return ['study_tree','study_info']}
   return ['study_tree']
  }
  overview(s)
  return ['study_list']
 }
}

