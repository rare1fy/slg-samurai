// State-specific overlays from the original B govern and world boards.
// Regenerate the small, text-free textures with tools/b-estate-state-parts.mjs.
export function apply(layout){
 const src=key=>'assets/'+key+'.webp'
 const art=key=>src('b-estate-'+key)
 for(const key of ['cloth-0','cloth-1','cloth-2','vacant','post','inactive','disabled','lane','lane-ready','disc','disc-locked','banner','banner-red']){
  layout.assets[art(key)]??={mode:'smooth',density:2}
 }
 layout.theme.frames.b_estate_disabled={src:art('disabled'),slice:8,mode:'smooth',density:2}
 const byId=new Map()
 function index(n){
  if(n.id)byId.set(n.id,n)
  n.children?.forEach(index)
 }
 for(const [k,v] of Object.entries(layout.screens))if(/^(building|study|profile|training)_/.test(k)&&k!=='training_briefing')index(v)
 const get=k=>byId.get(k)
 const set=(k,props)=>Object.assign(get(k),props)
 const image=(id,x,y,w,h,src,opts={})=>({id,type:'image',x,y,w,h,src,fit:'contain',pe:false,...opts})
 const text=(id,x,y,w,h,value,size,color,opts={})=>({id,type:'text',x,y,w,h,text:value,fontSize:12,displaySize:size,align:'center',valign:'center',color,pe:false,...opts})
 const group=(id,x,y,w,h,opts={})=>({id,type:'group',x,y,w,h,children:[],...opts})
 function add(parent,n,before=''){
  const list=typeof parent==='string'?get(parent).children:parent.children
  if(get(n.id))return get(n.id)
  const i=before?list.findIndex(c=>c.id===before):-1
  list.splice(i<0?list.length:i,0,n)
  index(n)
  return n
 }
 // Reuse all original controls and their routes when laying out a horizontal row.
 function row(parent,id,w,h,keys,props={}){
  if(get(id))return get(id)
  const p=get(parent),children=keys.map(get),at=p.children.indexOf(children[0])
  if(at<0||children.some(n=>!p.children.includes(n)))throw Error('Unrecognized B panel '+parent)
  p.children=p.children.filter(n=>!children.includes(n))
  const wrap=group(id,0,0,w,h,{children,...props})
  p.children.splice(at,0,wrap)
  index(wrap)
  return wrap
 }
 const dark='#392817',vermilion='#a6321b',gold='#eaba67',cream='#fff6de'
 const meter={bg:'#503d2c',fill:gold,fillHi:'#f8d891',fillLo:'#d7a556',showValue:false}

 row('building_service','building_estate_flags',378,139,[0,1,2].map(i=>'building_fabric_'+i),{visible:false})
 for(let i=0;i<3;i++){
  const id='building_fabric_'+i,flag='building_flag_'+i,button='building_cloth_'+i
  set(id,{x:25+i*112,y:10,w:104,h:122})
  set('building_swatch_'+i,{visible:false})
  set(button,{x:0,y:0,w:104,h:122,label:''})
  delete get(button).frame
  add(id,image(flag,20,0,64,83,art('cloth-'+i)),button)
  add(id,text(flag+'_name',0,89,104,28,['绀青','朱赤','松绿'][i],16,dark),button)
  add(id,text(flag+'_selected',45,89,57,28,'已使用',14,vermilion,{visible:i===0}),button)
 }
 for(let i=0;i<4;i++){
  const id='building_post_'+i
  delete get(id).fill
  set(id,{x:25+i*83,y:8,w:79,h:92})
  set(id+'_inner',{visible:false})
  add(id,image(id+'_vacant',1,1,77,90,art('vacant')),id+'_plus')
  add(id+'_person',image(id+'_back',0,0,77,90,art('post')),id+'_wash')
  set(id+'_wash',{opacity:.23})
  set(id+'_pic',{src:src('ceremony-115'),fit:'contain'})
  set(id+'_name',{displaySize:13})
 }
 set('building_assigned_strip',{x:61,y:13,w:256,h:44})
 delete get('building_assigned_strip').frame
 add('building_assigned_strip',image('building_assigned_back',0,0,256,44,art('inactive')),'building_assigned_caption')
 set('building_assigned_caption',{w:256,h:44,displaySize:18,color:cream})
 set('building_dispatch_count',{displaySize:18})
 set('building_service_note',{displaySize:15,h:56,fill:'#e6d5b481'})
 set('building_summary_detail',{x:117,w:225,displaySize:19})
 set('building_job',{h:55})
 set('building_job_bar',{x:28,y:35,w:322,h:8,...meter})
 set('building_job_time',{y:2,h:31,color:dark,displaySize:16})
 delete get('building_job_time').outline
 for(let i=0;i<5;i++){
  const id='building_receipt_'+i
  set(id+'_pic',{visible:false})
  set(id+'_go',{label:'',x:17,y:0,w:344,h:48})
  delete get(id+'_go').frame
  add(id,text(id+'_site',25,0,167,48,'{v}',16,dark,{align:'left',mock:{v:'前哨'}}))
  add(id,text(id+'_state',200,0,153,48,'待确认　›',16,dark,{align:'right'}))
  add(id,group(id+'_rule',18,47,342,1,{fill:'#d9c49f'}))
 }
 const service=get('building_service').children
 const actionAt=service.findIndex(n=>n.id==='building_service_action')
 if(actionAt<service.findIndex(n=>n.id==='building_receipt_0')){
  const action=service.splice(actionAt,1)[0]
  service.splice(service.findIndex(n=>n.id==='building_service_foot'),0,action)
 }
 for(const id of byId.keys())if(/^building_lot_\d+$/.test(id)){
  add(id,{id:id+'_progress',type:'bar',x:13,y:158,w:102,h:8,value:40,max:100,...meter,visible:false,pe:false})
  add(id,image(id+'_lock',95,8,25,26,src('hero-lock'),{visible:false}))
 }
 for(const key of ['drills','clinic']){
  const id='training_'+key+'_'
  set(id+'scene',{src:art(key==='drills'?'banner-red':'banner'),fit:'cover'})
  if(get(id+'shade'))set(id+'shade',{visible:false})
  set(id+'capacity',{...meter,h:7})
 }
 const care='training_drills_care'
 row('training_drills_body',care,340,42,['training_drills_clinic'],{fill:'#286c5012'})
 set('training_drills_clinic',{x:0,y:0,w:340,h:42,color:'#245c4b',label:''})
 delete get('training_drills_clinic').frame
 add(care,image(care+'_herb',7,5,32,32,src('herb')))
 add(care,text(care+'_caption',48,0,252,42,'{v}',16,'#245c4b',{align:'left',mock:{v:'救治伤兵　60 人'}}))
 add(care,text(care+'_more',308,0,27,42,'›',26,'#245c4b'))
 for(let i=0;i<4;i++){
  const id='training_drills_lane_'+i
  set(id+'_flag',{x:3,y:7,w:34,h:46,src:art(i===2?'lane-ready':'lane'),fit:'contain'})
  set(id+'_rank',{x:3,y:7,w:34,h:36,displaySize:17,color:'#ffe7af'})
  set(id+'_label',{x:45,displaySize:14})
  set(id+'_progress',{x:45,y:36,w:190,...meter,value:[0,32,60,0][i],max:60})
  set(id+'_go',{x:248,w:86,frame:['b_pine','b_estate_disabled','b_gold','b_pine'][i],outline:null,mock:{v:['训练','训练中','领取','训练'][i]},color:i===2?dark:cream})
  add(id,group(id+'_inactive',248,8,86,44,{frame:'b_estate_disabled',pe:false,visible:i===1}))
  add(id+'_inactive',text(id+'_inactive_label',0,0,86,44,'{v}',16,cream,{mock:{v:'训练中'}}))
  set(id+'_time',{visible:i===1,mock:{v:'00:00:28'}})
  set(id+'_status',{visible:i!==1,mock:{v:i===2?'足轻 200 人':'空闲'}})
 }

 // Keep the two queue slots and their design previews mutually exclusive.
 for(const prefix of ['tree','popup','list'])for(let i=0;i<2;i++){
  const id='study_'+prefix+'_queue_'+i,w=get(id).w,h=get(id).h
  const locked=i===1&&prefix==='tree',running=!i,claim=!!i&&!locked
  add(id,image(id+'_flag',4,Math.floor((h-25)/2),22,25,src('b-study-flag')),id+'_slot')
  delete get(id+'_slot').frame
  set(id+'_slot',{x:get(id+'_flag').x,y:get(id+'_flag').y-1,h:23,displaySize:14})
  set(id+'_port',{visible:!locked})
  set(id+'_icon',{src:src(i?'food':'build')})
  set(id+'_lock',{visible:locked,x:38,y:Math.floor((h-36)/2),w:35,h:36})
  set(id+'_name',{x:79,y:Math.floor(h/2)-26,w:w-169,h:24,displaySize:16,mock:{v:locked?'第二研究队列':running?'营造术 Lv.3':'稻作 Lv.2'}})
  set(id+'_state',{x:79,y:Math.floor(h/2),w:w-168,h:24,visible:!running,displaySize:14,mock:{v:locked?'学问所 Lv.5 开放':'研究完成'}})
  set(id+'_bar',{...meter,x:79,y:Math.floor(h/2)+8,w:w-229,h:7,value:49,max:100,visible:running})
  set(id+'_time',{x:w-150,y:Math.floor(h/2)-2,w:62,h:26,visible:running,displaySize:14,mock:{v:'04:05'}})
  set(id+'_button',{x:w-86,y:Math.floor((h-43)/2),w:82,h:43,outline:null,visible:!locked,frame:claim?'b_gold':'b_pine',color:claim?dark:cream,mock:{v:claim?'领取':'查看'}})
  delete get(id+'_button').ay
 }
 set('study_branch_1',{y:152})
 for(const id of byId.keys())if(/^study_subject_\d+$/.test(id)){
  const busy=id==='study_subject_1001',locked=!busy&&!!get(id+'_lock').visible
  set(id+'_disc',{src:art(locked?'disc-locked':'disc'),x:4,y:-4,w:86,h:86})
  set(id+'_level',{displaySize:14,...busy?{mock:{v:'04:05'}}:{}})
  set(id+'_band',{fill:locked?'#584633':vermilion})
  set(id+'_name',{displaySize:16})
  set(id+'_slot',{x:66,y:0,w:22,h:21,visible:busy,displaySize:14})
  delete get(id+'_slot').frame
  add(id,image(id+'_flag',66,0,22,25,src('b-study-flag'),{visible:busy}),id+'_slot')
 }
 set('study_effect_back',{src:art('banner-red'),fit:'cover'})
 set('study_effect_tone',{visible:false})
 set('study_effect_art',{src:src('build')})
 set('study_effect_name',{mock:{v:'营造术',level:2}})
 set('study_effect_gain',{mock:{v:'+2%  →  +3%'},color:cream})
 set('study_effect_desc',{mock:{v:'主城建造速度'}})
 set('study_message',{visible:false})
 set('study_busy_bar',{...meter,x:84,y:45,w:148,h:8})
 set('study_busy_time',{x:233,y:34,w:81,h:30,color:dark,displaySize:17})
 delete get('study_busy_time').outline
 set('study_duration_value',{mock:{v:'研究用时    08:00  →  07:52'}})
 const costs=[['city','学问所','Lv.3 / Lv.3'],['food','稻米','4,520 / 1,120'],['wood','木材','3,970 / 1,120'],['iron','铁砂','6,200 / 3,350']]
 for(let i=0;i<7;i++){
  const id='study_cost_'+i,row=costs[i]
  set(id,{visible:!!row})
  if(!row)continue
  set(id+'_icon',{src:src(row[0]),visible:i!==0})
  set(id+'_title',{x:i===0?24:66,mock:{v:row[1]}})
  set(id+'_count',{mock:{v:row[2]},displaySize:16})
 }

 for(const k of ['pact','tech']){
  const id='profile_'+k+'_'
  set(id+'estate_tag',{text:'{v}',x:23,y:27,w:68,mock:{v:k==='pact'?'Lv.2':'Lv.1'}})
  set(id+'hero',{x:22,y:58,w:293,h:48,displaySize:30,mock:{v:k==='pact'?'盟约堂':'同盟军备'}})
 }
 row('profile_pact_panel','profile_pact_controls',370,60,['profile_pact_tech_line','profile_pact_visit_line'])
 for(const [i,id] of ['profile_pact_tech','profile_pact_visit'].entries()){
  set(id+'_line',{x:15+i*174,w:166})
  set(id,{x:0,y:6,w:166,h:46,displaySize:18})
 }
 add('profile_pact_panel',text('profile_pact_empty',0,0,370,64,'暂无同盟成员',16,'#75553d',{visible:false}),'profile_pact_controls')
 function stats(parent,id,keys){
  const width=336/keys.length
  row(parent,id,370,74,keys)
  for(const [i,key] of keys.entries()){
   set(key,{x:17+width*i,y:0,w:width,h:74})
   set(key+'_key',{x:0,y:4,w:width,h:30,align:'center',displaySize:14})
   set(key+'_value',{x:0,y:29,w:width,h:38,align:'center',displaySize:22})
   set(key+'_line',{x:0,y:73,w:width,h:1})
   if(i)add(key,group(key+'_divider',0,9,1,54,{fill:'#d9c49f'}))
  }
 }
 stats('profile_tech_panel','profile_tech_stats',['profile_tech_power','profile_tech_quota'])
 stats('profile_avatar_panel','profile_avatar_stats',['profile_opened','profile_jail','profile_drills'])
 set('profile_donation',{...meter})
 set('profile_tech_progress_key',{mock:{v:'下一级'}})
 set('profile_tech_cost_value',{visible:false})
 for(const [index,name] of ['wood','coin'].entries()){
  const base='profile_tech_cost_'+name,x=208+index*72
  add('profile_tech_cost',image(base,x,7,26,26,src(name)))
  add('profile_tech_cost',text(base+'_qty',x+28,0,43,40,'{v}',16,dark,{mock:{v:'10'},align:'left'}))
 }
 set('profile_warning',{pad:[12,8],h:110,displaySize:17})
 set('profile_mail_empty',{y:371,displaySize:20})
 add(layout.screens.profile_mail,image('profile_mail_illustration',168,298,76,76,src('mail'),{visible:false}))
 for(const id of byId.keys())if(/^profile_mail_\d+_icon$/.test(id))set(id,{src:src('mail')})
}
