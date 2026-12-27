// Layout proposal for the portrait play area. The HUD binder supplies only
// content and unlock state. Hidden entries collapse inside their flow groups.
const screen=(...children)=>({visible:false,z:10,attach:'column',children})
const node=(id,type,x,y,w,h,props={})=>({id:'home_'+id,type,x,y,w,h,...props})
const group=(id,x,y,w,h,children,props)=>node(id,'group',x,y,w,h,{children,...props})
const plate=(id,frame,x,y,w,h,props)=>node(id,'group',x,y,w,h,{frame,...props})
const art=(id,key,x,y,w,h=w,props)=>node(id,'image',x,y,w,h,{src:'assets/'+key+'.webp',fit:'contain',...props})
const icon=(id,key,x,y,w,props)=>node(id,'icon',x,y,w,w,{icon:key,...props})
const label=(id,text,x,y,w,h,props)=>node(id,'text',x,y,w,h,{
  text,fontSize:12,color:'#fffaf0',align:'center',valign:'center',outline:'#101b28',...props
})
const value=(id,mock,x,y,w,h,props)=>label(id,'{v}',x,y,w,h,{mock:{v:mock},...props})
const bottom={ay:'bottom'}
const hidden={visible:false}
const dot=(id,x,y,visible=false)=>plate(id+'_dot','badge',x,y,11,11,{visible})
const count=(id,x,y,mock=1,visible=false)=>group(id+'_count',x,y,17,17,[
  value(id+'_n',mock,0,0,17,17,{outline:'#8b200e'})
],{frame:'badge',visible})
const alert=(id,x,y,mock=0)=>[dot(id,x,y),count(id,x-3,y-3,mock||1,!!mock)]

function resource(id,key,x,y,mock,act='背包',visible=true){
  return group(id,x,y,78,24,[
    plate(id+'_bg','glass',4,2,74,20,{opacity:.88}),
    art(id+'_pic',key,-2,0,23),
    value(id+'_value',mock,20,1,55,22)
  ],{act,visible})
}
const profile=screen(
  group('profile',2,2,57,74,[
    plate('portrait_bg','row',0,0,56,56),
    plate('portrait_inside','nav',3,3,50,50),
    art('portrait','portrait',4,2,48,51),
    plate('energy_bg','glass',0,57,57,17),
    node('energy','bar',2,59,53,13,{
      bg:'#15283c',fill:'#548832',fillHi:'#9ad467',fillLo:'#365d27',value:78,max:120,showValue:false
    }),
    icon('bolt','bolt',-8,54,24),
    label('energy_label','{v}/120',11,58,45,15,{mock:{v:78}})
  ],{act:'头像'}),
  resource('food','food',62,4,'4.5万'),
  resource('wood','wood',146,4,'3.3万'),
  resource('iron','iron',230,4,'5,555'),
  resource('power','sword',62,29,'281','战力'),
  resource('coin','coin',146,29,'1,880','背包',false),
  group('gem',4,5,87,43,[
    art('gem_bg','skin-gold',0,0,87,43,{fit:'stretch',tint:'#ffba91',opacity:.95}),
    art('gem_pic','gem',4,5,30),
    value('gem_value','55',30,10,52,28)
  ],{ax:'right',act:'背包'}),
  label('demo','演示',230,31,46,19,{frame:'glass',...hidden})
)

function queue(id,key,act,mock,y){
  return group(id,4,y,50,51,[
    plate(id+'_bg','glass',2,4,46,44,{opacity:.85}),
    art(id+'_pic',key,4,-1,42,39),
    value(id+'_value',mock,3,32,44,15,{color:'#fffbe8'}),
    ...(id==='research'?[art('research_lock','hero-lock',29,30,18,18,hidden)]:[]),
    dot(id,38,3,id==='research')
  ],{act})
}
const city=screen(
  group('office',3,80,52,51,[
    art('office_pic','fan',1,1,50,38),
    plate('office_band','nav',6,31,40,17,{opacity:.9}),
    label('office_name','奉行',0,31,52,17,{color:'#ffeec2'})
  ],{act:'身份'}),
  queue('construction','build','建造队列','1/1',133),
  queue('research','research','研究','0/2',186)
)

function event(id,act,x,notify=false){
  return group(id,x,0,53,54,[
    plate(id+'_bg','circle',7,4,39,39,{opacity:.61}),
    art(id+'_pic',id,5,0,43,42),
    label(id+'_name',act,0,36,53,16),
    ...(notify?[dot(id,40,3,true)]:[])
  ],{act})
}
const events=group('events',9,58,114,'hug',[
  group('season',0,0,114,54,[event('gift','首礼',0,true),event('lantern','祭典',61,true)]),
  group('activities',0,0,114,54,[event('wanted','悬赏',0),event('siege','攻城',61)])
],{ax:'right',layout:{dir:'column',gap:4}})

function right(id,act,y){
  return group(id,5,y,55,51,[
    plate(id+'_bg','nav',3,11,49,37,{opacity:.94}),
    art(id+'_pic',id,8,-3,39,34),
    label(id+'_name',act,0,29,55,17,{color:'#f4f9ff'}),
    ...(id==='mail'?alert(id,43,2,25):[dot(id,43,2)])
  ],{act,ax:'right',...bottom})
}
function quick(id,act,key='mono-'+id,visible=true){
  return group(id,0,0,47,44,[
    plate(id+'_bg','circle',4,2,39,39,{opacity:.74}),
    art(id+'_pic',key,9,7,29,29,{tint:'#f3f5f6'}),
    ...(id==='radar'?[art('radar_lock','hero-lock',29,25,18,18,hidden)]:[]),
    ...(['trade','secret','radar'].includes(id)?alert(id,34,1):[dot(id,34,1,id==='daily')])
  ],{act,visible})
}
const column={layout:{dir:'column',gap:2},...bottom}
const field=screen(
  group('shortcuts',4,124,47,'hug',[
    quick('daily','每日必做'),quick('trade','马车贸易'),quick('secret','秘密行动'),
    quick('radar','雷达'),quick('tools','建造'),quick('search','搜索','mono-search',false)
  ],column)
)
const prison=screen(
  {...quick('shift','轮值','quest'),x:4,y:104},
  group('indoor',4,129,47,'hug',[quick('chest','挂机收益'),quick('goto','令')],column),
  right('star','评星',229)
)

function corner(id,key,name,act,left=false,visible=true){
  return group(id,0,0,100,72,[
    plate(id+'_bg','nav',left?-5:0,8,105,70),
    art(id+'_pic',key,7,-12,86,61),
    label(id+'_name',name,0,43,100,27,{fontSize:24,color:'#fff9e9',...(name==='{v}'?{mock:{v:'领地'}}:{})})
  ],{act,visible,ax:left?'left':'right',...bottom})
}
const reports=['收取稻米 ✓','天守阁升到二级 ✓','奉行所的守卫开始轮班了']
const common=screen(
  group('drawer',0,-59,23,66,[
    plate('drawer_bg','nav',-10,4,29,58,{opacity:.87}),
    label('drawer_arrow','▶',0,18,18,30,{color:'#e4f6ff'}),
    dot('drawer',11,5,true)
  ],{ay:'center',act:'队列抽屉'}),
  events,
  right('alliance','同盟',177),right('mail','邮件',126),
  group('footer',0,0,'fill',62,[
    node('footer_bg','group',0,1,412,72,{fill:'#0f1b28',opacity:.73}),
    group('chat',100,0,212,62,reports.map((mock,i)=>
      group('msg_'+i,0,4+i*19,212,18,[
        value('msg_'+i+'_name','城报',4,0,27,18,{align:'left',color:'#ffdf9b'}),
        value('msg_'+i+'_text',mock,34,0,174,18,{align:'left'})
      ])
    ),{act:'记录'}),
    corner('hero','hero','家臣','英雄',true),
    corner('to_world','world','世界','world'),
    corner('to_city','city','{v}','city',false,false)
  ],bottom),
  group('unread',276,75,48,50,[
    art('chat_pic','chat',4,4,40),count('unread',31,0,3,true)
  ],{act:'记录',...bottom})
)

const teamNames=['稻荷村','青竹驿','鹤见港','白川关']
function squad(name,i){
  const slot=i+1,id='team_'+slot
  return group(id,0,0,116,31,[
    plate(id+'_flag','red',5,4,19,23),
    plate(id+'_idle','green',5,4,19,23,hidden),
    label(id+'_number',String(slot),5,4,19,23),
    value(id+'_title',name,28,0,49,31,{align:'left'}),
    value(id+'_time','00:0'+(1+i*2),74,0,37,31,{align:'right',color:'#ffdb77'}),
    label(id+'_ready','待命',74,0,37,31,{align:'right',color:'#b2f992',...hidden})
  ],{frame:'glass',act:'exp-team-'+slot})
}
const world=screen(
  group('squads',0,85,116,'hug',[
    group('fold',0,0,116,31,[
      label('fold_arrow','▼',4,0,20,31),label('fold_closed','▶',4,0,20,31,hidden),
      label('fold_name','小队',29,0,42,31,{align:'left'}),
      label('fold_total','{n}/{max}',68,0,37,31,{align:'right',mock:{n:4,max:4}})
    ],{act:'exp-fold',frame:'glass'}),
    ...teamNames.map(squad),
    group('add',0,0,116,31,[
      label('add_plus','＋',3,2,26,26,{color:'#b2f992',fontSize:24}),
      label('add_name','新增小队',32,0,78,31,{align:'left'})
    ],{frame:'glass',act:'exp-add',...hidden})
  ],{layout:{dir:'column',gap:2}})
)

const quest=screen(
  group('quest',0,75,250,49,[
    plate('quest_bg','glass',-6,6,256,38),
    group('quest_book',0,0,52,49,[
      art('quest_pic','quest',5,1,43,43),...alert('quest',40,1,2)
    ],{act:'任务簿'}),
    group('quest_action',52,0,198,49,[
      value('quest_text','审理黑田佐助案',2,6,166,38,{align:'left',wrap:true}),
      value('quest_short','稻米不足，前往补给',2,6,166,38,{align:'left',wrap:true,color:'#ffac91',...hidden}),
      value('quest_done','打扫牢房 (1/1)',2,6,166,38,{align:'left',wrap:true,color:'#aeef84',...hidden}),
      label('quest_more','›',167,9,26,29,{fontSize:24,color:'#ffcd60'}),
      art('quest_reward','gift',167,11,27,27,hidden),
      icon('quest_check','check',171,15,20,hidden)
    ],{act:'令'}),
    art('quest_hint','hand',224,13,56,56,{anim:'bob',...hidden})
  ],bottom)
)
export const screens={
  home_profile:profile,home_common:common,home_city:city,home_world:world,
  home_field:field,home_prison:prison,home_bag:screen(right('bag','背包',74)),
  home_hall:screen(group('hall',0,80,166,32,[
    label('hall_left','◆',8,0,26,32,{color:'#ffda82'}),
    value('hall_name','奉行所',34,0,98,32,{fontSize:24}),
    label('hall_right','◆',132,0,26,32,{color:'#ffda82'})
  ],{ax:'center',frame:'header'})),
  home_return:screen(corner('return','city','主城','city'),art('return_hint','hand',359,21,46,46,{...bottom,anim:'bob',...hidden})),
  home_quest:quest
}
