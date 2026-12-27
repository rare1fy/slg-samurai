import {subjects} from '../../src/study-topics.ts'

// These templates are compiled into the editable layout. Only the state of
// a node, its content and the action behind it change during play.
const ink='#112940',paper='#d6e2ee',cream='#fff8ea',sky='#cde6f7',gold='#ffdc75'
const many=(n,make)=>Array.from({length:n},(_,i)=>make(i))
const screen=(children,z=70)=>({visible:false,z,attach:'column',children})
const box=(name,type,x,y,w,h,opts)=>({id:'study_'+name,type,x,y,w,h,...opts})
const group=(id,x,y,w,h,children,opts)=>box(id,'group',x,y,w,h,{children,...opts})
const block=(id,x,y,w,h,fill,opts)=>box(id,'group',x,y,w,h,{fill,...opts})
const art=(id,x,y,w,h,icon,opts)=>box(id,'image',x,y,w,h,{src:'assets/'+icon+'.webp',fit:'contain',...opts})
const text=(id,x,y,w,h,text,color=cream,opts)=>box(id,'text',x,y,w,h,{
 text,color,fontSize:12,align:'center',valign:'center',...opts
})
const val=(id,x,y,w,h,v,color=cream,opts)=>text(id,x,y,w,h,'{v}',color,{mock:{v},...opts})
const action=(id,x,y,w,h,v,frame='green',opts)=>box(id,'button',x,y,w,h,{
 frame,label:'{v}',mock:{v},fontSize:12,color:cream,outline:ink,...opts
})
const bar=(id,x,y,w,h)=>box(id,'bar',x,y,w,h,{
 showValue:false,value:32,max:100,bg:'#10273f',fill:'#69bb31',fillLo:'#4a7c24',fillHi:'#b7ea72'
})
const left={align:'left'},bold={fontSize:24,outline:ink}
const background=(id,title)=>[
 block(id+'_bg',0,0,'fill','fill',ink,{pe:true}),
 art(id+'_scene',0,0,'fill','fill','hero-veranda',{fit:'stretch'}),
 block(id+'_tint',0,0,'fill','fill','#112b42',{opacity:.63}),
 group(id+'_head',0,0,412,48,[
  group(id+'_back',0,0,60,48,[art(id+'_arrow',11,6,39,35,'mono-back',{tint:sky})]),
  val(id+'_title',62,0,334,48,title,cream,{...bold,...left})
 ],{frame:'header'})
]
function queue(prefix,popup=false){
 const width=popup?356:396
 return many(2,i=>{
  const id=prefix+'_queue_'+i
  return group(id,popup?11:8,popup?60+i*78:4+i*65,width,popup?72:61,[
   group(id+'_port',7,0,52,52,[
    art(id+'_icon',4,4,44,44,i?'research':'food')
   ],{frame:'glass',ay:'center'}),
   text(id+'_slot',4,3,18,18,String(i+1),cream,{frame:'blue',outline:ink}),
   val(id+'_name',69,8,width-160,19,i?'第二研究队列':'稻作 Lv.1',cream,{...left,outline:ink}),
   val(id+'_state',69,28,width-164,22,i?'学问所 Lv.5 开放':'研究完成','#bbef86',{...left,outline:ink}),
   bar(id+'_bar',69,31,width-169,15),
   val(id+'_time',69,30,width-169,17,'03:18',cream,{outline:ink}),
   action(id+'_button',width-85,0,76,38,'领取','green',{ay:'center',visible:!i}),
   art(id+'_lock',width-55,16,28,28,'hero-lock',{visible:!!i})
  ],{frame:'nav'})
 })
}
const dock=id=>group(id+'_dock',0,0,412,134,queue(id),{ay:'bottom',fill:'#142b42'})
const guide=screen([
 ...background('guide','学问所'),
 art('guide_icon',135,142,142,142,'research'),
 text('guide_title2',20,306,372,36,'学问所尚未开放',cream,bold),
 val('guide_explain',34,356,344,53,'修复学问所，开放研究队列。',sky,{wrap:true,outline:ink}),
 action('guide_go',96,438,220,56,'修复学问所','green',{fontSize:24})
])
function card(i){
 const id='class_'+i,slot=[0,1,2,3,6,7,4,5][i]
 return group(id,11+136*(i%3),55+181*Math.floor(i/3),118,168,[
  group(id+'_tile',0,0,118,168,[
   art(id+'_art',5,5,108,106,'study-'+slot),
   block(id+'_band',3,111,112,28,'#1d3d62'),
   val(id+'_name',3,111,112,28,['发展','经济','家臣','足轻','一番队','四番队','全面发展','繁荣经济'][i],cream,{outline:ink}),
   val(id+'_progress',3,139,112,25,i>=6?'学问所 Lv.13':'0%',gold,{outline:ink})
  ],{frame:'item_blue'}),
  art(id+'_lock',44,39,30,35,'hero-lock',{visible:i>=6}),
  group(id+'_focus',-2,-2,122,172,[],{frame:'thin',visible:i===1}),
  val(id+'_busy',3,3,29,23,1,cream,{frame:'green',outline:ink,visible:i===1})
 ])
}
const list=screen([...background('list','学问所'),...many(8,card),dock('list')])

// Source positions are in 720-unit coordinates. Paths are drawn behind
// the buttons, so testing prerequisites can never change the topology.
const point=t=>[206+(t.pos[1]-2)*129,120+(t.pos[0]-1)*183]
function link(t,src){
 const id='path_'+t.id+'_'+src,[x,y]=point(t),[u,v]=point(subjects.find(r=>r.id===src))
 const cut=Math.floor((v+y)/2),segments=[[u-3,v,6,cut-v+3],[x-3,cut-3,6,y-cut+3]]
 if(x!==u)segments.push([Math.min(x,u)-3,cut-3,Math.abs(x-u)+6,6])
 return group(id,0,0,412,570,segments.flatMap(([left,top,w,h],i)=>[
  block(id+'_off_'+i,left,top,w,h,'#91a7bd'),
  block(id+'_on_'+i,left,top,w,h,gold,{visible:false})
 ]))
}
function subject(t){
 const id='subject_'+t.id,[x,y]=point(t)
 return group(id,x-47,y-50,94,124,[
  group(id+'_tile',0,0,94,102,[
   art(id+'_art',11,4,72,70,t.icon),
   block(id+'_band',3,75,88,23,'#153555'),
   val(id+'_level',3,75,88,23,'0/'+t.rows.length,cream,{outline:ink})
  ],{frame:'item_blue'}),
  val(id+'_slot',0,0,21,21,1,cream,{frame:'green',visible:false,outline:ink}),
  art(id+'_lock',72,-4,23,26,'hero-lock',{visible:!!t.requires.length}),
  text(id+'_name',-9,103,112,21,t.name,cream,{outline:ink}),
  group(id+'_focus',-2,-2,98,106,[],{frame:'thin',visible:false})
 ])
}
const branches=[...new Set(subjects.map(t=>Math.floor(t.id/1000)))].map(id=>{
 const topics=subjects.filter(t=>Math.floor(t.id/1000)===id)
 return group('branch_'+id,0,0,412,578,[
  ...topics.flatMap(t=>t.from.map(source=>link(t,source))),...topics.map(subject)
 ],{visible:id===1})
})
const tree=screen([...background('tree','发展'),...branches,dock('tree')])
function popup(id,title,body){
 return screen([
  block(id+'_shade',0,0,'fill','fill','#020d21',{opacity:.77,pe:true}),
  group(id+'_panel',17,0,378,'hug',[
   group(id+'_head',0,0,378,48,[
    text(id+'_title',50,0,278,48,title,cream,bold),
    action(id+'_close',327,1,48,46,'×','',{fontSize:24})
   ],{frame:'header'}),
   ...body
  ],{pe:true,ay:'center',fill:paper,layout:{dir:'column'}})
 ],80)
}
const queues=popup('popup','研究队列',[
 group('popup_rows',0,0,378,170,queue('popup',true).map((node,i)=>({...node,y:10+78*i})))
])
const details=popup('info','研究详情',[
 group('effect',0,0,378,106,[
  group('effect_tile',22,11,84,84,[art('effect_art',7,7,70,70,'research')],{frame:'item_blue'}),
  val('effect_name',121,10,250,35,'研读法',ink,{text:'{v}  Lv.{level}',mock:{v:'研读法',level:0},fontSize:24,...left}),
  val('effect_desc',122,44,245,25,'研究速度',ink,left),
  val('effect_gain',122,70,245,23,'+0%   →   +2%','#246325',left)
 ]),
 ...many(7,i=>{
  const id='cost_'+i
  return group(id,0,0,378,41,[
   block(id+'_band',14,0,350,40,'#b5cada'),
   art(id+'_icon',24,4,33,32,['city','build','food','wood','iron','wood','iron'][i]),
   val(id+'_title',66,0,109,40,['学问所','营造术','稻米','木材','铁砂','木材','铁砂'][i],ink,left),
   val(id+'_count',176,0,176,40,'Lv.1 / Lv.3',ink,{align:'right'})
  ],{visible:i<5})
 }),
 group('duration',0,0,378,45,[
  art('duration_icon',83,12,21,21,'clock'),
  val('duration_value',113,0,245,45,'研究用时    13:00  →  12:42',ink,left)
 ]),
 group('busy',0,0,378,81,[
  val('busy_title',16,2,346,32,'队列 1 · 研究中',ink),
  bar('busy_bar',33,37,312,25),
  val('busy_time',33,37,312,25,'03:18',cream,{outline:ink})
 ],{visible:false}),
 val('message',0,0,378,34,'研究条件未满足','#92522b'),
 group('cta',0,0,378,67,[action('commit',86,6,206,46,'开始研究','green',{fontSize:24})]),
 group('field',0,0,378,75,[
  action('assign',20,12,162,46,'分配工匠','blue',{fontSize:24}),
  action('collect',196,12,162,46,'收取稻米','green',{fontSize:24})
 ],{visible:false}),
 block('info_tail',0,0,378,10,paper)
])
export const screens={study_guide:guide,study_list:list,study_tree:tree,study_info:details,study_queue:queues}

