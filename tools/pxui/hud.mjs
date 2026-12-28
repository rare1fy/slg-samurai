// Layout proposal for the portrait play area. The HUD binder supplies only
// content and unlock state. Hidden entries collapse inside their flow groups.
const screen=(...children)=>({visible:false,z:10,attach:'column',children})
const node=(id,type,x,y,w,h,props={})=>({id:'home_'+id,type,x,y,w,h,...props})
const group=(id,x,y,w,h,children,props)=>node(id,'group',x,y,w,h,{children,...props})
const plate=(id,frame,x,y,w,h,props)=>node(id,'group',x,y,w,h,{frame,...props})
const bIcons=new Set('food wood iron sword gem fan build gift lantern alliance mail bag quest hero world city'.split(' '))
const art=(id,key,x,y,w,h=w,props)=>node(id,'image',x,y,w,h,{src:'assets/'+(bIcons.has(key)?'b-icon-':'')+key+'.webp',fit:'contain',...props})
const cut=(id,key,x,y,w,h,props)=>art(id,'b-'+key,x,y,w,h,{fit:'stretch',...props})
const icon=(id,key,x,y,w,props)=>node(id,'icon',x,y,w,w,{icon:key,...props})
const label=(id,text,x,y,w,h,props)=>node(id,'text',x,y,w,h,{
  text,fontSize:12,color:'#fffaf0',align:'center',valign:'center',outline:'#101b28',...props
})
const value=(id,mock,x,y,w,h,props)=>label(id,'{v}',x,y,w,h,{mock:{v:mock},...props})
const bottom={ay:'bottom'}
const ink={color:'#282420',outline:''}
const paper={color:'#fff6df',outline:'#311c14'}
const hidden={visible:false}
const dot=(id,x,y,visible=false)=>plate(id+'_dot','badge',x,y,11,11,{visible})
const count=(id,x,y,mock=1,visible=false)=>group(id+'_count',x,y,17,17,[
  value(id+'_n',mock,0,0,17,17,{outline:'#8b200e'})
],{frame:'badge',visible})
const alert=(id,x,y,mock=0)=>[dot(id,x,y),count(id,x-3,y-3,mock||1,!!mock)]

function resource(id,key,x,y,mock,act='背包',visible=true){
  return group(id,x,y,78,24,[
    cut(id+'_bg',id==='power'?'power':'stock',0,-2,id==='power'?96:85,29),
    art(id+'_pic',key,-2,0,24),
    value(id+'_value',mock,19,1,id==='power'?66:59,22,id==='power'?{color:'#ffdf98',outline:''}:ink)
  ],{act,visible})
}
const profile=screen(
  group('profile',7,8,60,74,[
    cut('portrait_bg','portrait',-2,-2,66,66),
    cut('portrait','lord',-2,-2,66,66),
    cut('energy_bg','energy',0,56,60,16),
    node('energy','bar',1,57,58,14,{
      bg:'#30261e',fill:'#426d65',fillHi:'#426d65',fillLo:'#426d65',value:78,max:120,showValue:false
    }),
    cut('bolt','bolt',-3,53,15,21),
    label('energy_label','{v}/120',10,56,47,16,{mock:{v:78},outline:''})
  ],{act:'头像'}),
  resource('food','food',69,13,'4.5万'),
  resource('wood','wood',153,13,'3.3万'),
  resource('iron','iron',237,13,'5,555'),
  resource('power','sword',70,43,'281','战力'),
  resource('coin','coin',170,43,'1,880','背包',false),
  group('gem',4,9,87,31,[
    cut('gem_bg','jade',0,0,87,31),
    art('gem_pic','gem',-3,2,27),
    value('gem_value','55',22,3,62,25,{...paper,outline:''})
  ],{ax:'right',act:'背包'}),
  label('demo','演示',261,42,46,19,{frame:'glass',...hidden})
)

function queue(id,key,act,mock,y){
  return group(id,4,y,50,51,[
    art(id+'_pic',key,4,-1,42,39),
    cut(id+'_bg','tag',4,31,42,17),
    value(id+'_value',mock,3,32,44,15,{color:'#fffbe8'}),
    ...(id==='research'?[art('research_lock','hero-lock',29,30,18,18,hidden)]:[]),
    dot(id,38,3,id==='research')
  ],{act})
}
const city=screen(
  group('office',3,80,52,51,[
    art('office_pic','fan',1,1,50,38),
    cut('office_band','tag',4,31,44,19),
    label('office_name','奉行',0,31,52,17,{color:'#ffeec2'})
  ],{act:'身份'}),
  queue('construction','build','建造队列','1/1',133),
  queue('research','research','研究','0/2',186)
)

function event(id,act,x,notify=false){
  return group(id,x,0,53,54,[
    art(id+'_pic',id,5,0,43,42),
    cut(id+'_bg','tag',3,35,47,19),
    label(id+'_name',act,0,36,53,16),
    ...(notify?[dot(id,40,3,true)]:[])
  ],{act})
}
const events=group('events',9,58,114,'hug',[
  group('season',0,0,114,54,[event('gift','首礼',0,true),event('lantern','祭典',61,true)]),
  group('activities',0,0,114,54,[event('wanted','缉捕',0),event('siege','攻城',61)])
],{ax:'right',layout:{dir:'column',gap:4}})

function right(id,act,y){
  return group(id,5,y,55,51,[
    art(id+'_pic',id,8,-3,39,34),
    cut(id+'_bg','tag',5,28,45,20),
    label(id+'_name',act,0,29,55,17,{color:'#f4f9ff'}),
    ...(id==='mail'?alert(id,43,2,25):[dot(id,43,2)])
  ],{act,ax:'right',...bottom})
}
function quick(id,act,key='mono-'+id,visible=true){
  return group(id,0,0,47,44,[
    cut(id+'_bg',id==='daily'?'daily':'shortcut',2,0,43,43),
    art(id+'_pic',key,11,9,25,25,{tint:id==='daily'||key==='quest'?'#fffaf0':'#35271f'}),
    ...(id==='radar'?[art('radar_lock','hero-lock',29,25,18,18,hidden)]:[]),
    ...(['trade','secret','radar'].includes(id)?alert(id,34,1):[dot(id,34,1,id==='daily')])
  ],{act,visible})
}
const column={layout:{dir:'column',gap:2},...bottom}
const field=screen(
  group('shortcuts',6,149,47,'hug',[
    quick('daily','每日必做'),quick('trade','马车贸易'),quick('secret','秘密行动'),
    quick('radar','瞭望'),quick('tools','建造'),quick('search','搜索','mono-search',false)
  ],column)
)
const prison=screen(
  {...quick('shift','轮值','quest'),x:4,y:104},
  group('indoor',6,149,47,'hug',[quick('chest','挂机收益'),quick('goto','令')],column),
  right('star','评星',229)
)

function corner(id,key,name,act,left=false,visible=true){
  return group(id,0,0,100,72,[
    cut(id+'_bg',left?'corner-hero':'corner-world',left?0:18,2,82,70),
    art(id+'_pic',key,left?11:29,-11,60,60),
    label(id+'_name',name,left?0:18,45,82,26,{fontSize:24,color:'#ffefc6',...(name==='{v}'?{mock:{v:'领地'}}:{})})
  ],{act,visible,ax:left?'left':'right',...bottom})
}
const reports=['收取稻米 ✓','天守阁升到二级 ✓','奉行所的守卫开始轮班了']
const common=screen(
  group('drawer',0,-59,23,66,[
    plate('drawer_bg','seal_ink',-10,4,29,58,{opacity:.87}),
    label('drawer_arrow','▶',0,18,18,30,{color:'#e4f6ff'}),
    dot('drawer',11,5,true)
  ],{ay:'center',act:'队列抽屉'}),
  events,
  right('alliance','同盟',177),right('mail','邮件',126),
  group('footer',0,0,'fill',62,[
    cut('footer_bg','footer',-20,-10,452,78),
    group('chat',86,-5,240,65,reports.map((mock,i)=>
      group('msg_'+i,0,4+i*20,238,18,[
        cut('msg_'+i+'_tag','report',2,0,36,18),
        value('msg_'+i+'_name','城报',3,0,34,18,{...paper,outline:''}),
        value('msg_'+i+'_text',mock,44,0,192,18,{align:'left',...ink})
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
  group('quest',7,94,264,50,[
    cut('quest_bg','ivory',26,1,236,48),
    group('quest_action',52,7,206,36,[
      value('quest_text','审理黑田佐助案',6,0,174,36,{align:'left',wrap:true,color:'#ffffff',outline:'#0b121c',outlineW:.75}),
      value('quest_short','稻米不足，前往补给',6,0,174,36,{align:'left',wrap:true,color:'#fff5e6',outline:'#2b0d08',outlineW:.75,...hidden}),
      value('quest_done','打扫牢房 (1/1)',6,0,174,36,{align:'left',wrap:true,color:'#f2fff5',outline:'#0a1f16',outlineW:.75,...hidden}),
      cut('quest_more','next',176,2,26,32,hidden),
      art('quest_reward','gift',164,5,26,26,hidden),
      icon('quest_check','check',166,8,20,hidden)
    ],{act:'令',clip:true}),
    group('quest_book',0,0,56,50,[
      art('quest_speaker_disc','seal-ivory',-3,-6,62,62,{fit:'stretch'}),
      art('quest_pic','quest',5,2,46,46),...alert('quest',41,1,2)
    ],{act:'任务簿'}),
    cut('quest_fx','dot',-6,-11,268,72),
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
  home_defense:screen(group('defense',0,104,103,64,[
    cut('defense_back','timed',0,4,101,55),
    ...[0,2,1].map(i=>cut('defense_hero'+i,'cast-'+[133,176,156][i],0,4,101,55)),
    cut('defense_clock','clock',0,4,101,55),
    value('defense_time','23:59:18',0,37,95,21,{color:'#fff9e7',outline:'#2d1b0f'})
  ],{act:'围剿进度'})),
  home_pursuit:screen(group('pursuit',0,104,103,64,[
    cut('pursuit_bg','timed',0,4,101,55),
    art('pursuit_pic','seal-warrants',1,-3,96,58),
    cut('pursuit_plate','clock',0,4,101,55),
    value('pursuit_time','23:59:18',0,37,95,21,{color:'#fff9e7',outline:'#2d1b0f'})
  ],{act:'人相书'})),
  home_quest:quest
}
