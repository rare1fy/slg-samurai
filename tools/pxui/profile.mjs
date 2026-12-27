import {exerciseTitles} from '../../src/inspection/profile.ts'

// A shared dialog shape with independent proposal nodes for every screen.
const ink='#162f48',cream='#fff8e8',paper='#e4edf1',slate='#c1d2df',muted='#44637b'
const many=(n,f)=>Array.from({length:n},(_,i)=>f(i))
const node=(key,type,x,y,w,h,opts)=>({id:'profile_'+key,type,x,y,w,h,...opts})
const group=(id,x,y,w,h,children,opts)=>node(id,'group',x,y,w,h,{children,...opts})
const block=(id,x,y,w,h,fill,opts)=>node(id,'group',x,y,w,h,{fill,...opts})
const img=(id,x,y,w,h,key,opts)=>node(id,'image',x,y,w,h,{src:'assets/'+key+'.webp',fit:'contain',...opts})
const text=(id,x,y,w,h,text,color=ink,opts)=>node(id,'text',x,y,w,h,{text,color,fontSize:12,align:'center',valign:'center',...opts})
const val=(id,x,y,w,h,v,color,opts)=>text(id,x,y,w,h,'{v}',color,{mock:{v},...opts})
const btn=(id,x,y,w,h,v,frame='blue',opts)=>node(id,'button',x,y,w,h,{label:'{v}',mock:{v},frame,fontSize:12,color:cream,outline:ink,...opts})
const left={align:'left'},right={align:'right'},big={fontSize:24}
const screen=children=>({visible:false,z:70,attach:'column',children})
function header(k,title,w=370){
 return group(k+'_head',0,0,w,48,[
  group(k+'_back',0,0,54,48,[img(k+'_arrow',9,8,36,32,'mono-back',{tint:cream})]),
  val(k+'_title',57,0,w-66,48,title,cream,{...left,...big,outline:ink})
 ],{frame:'header'})
}
function dialog(k,title,body){
 return screen([
  block(k+'_shade',0,0,'fill','fill','#0b1826',{opacity:.66,pe:true}),
  group(k+'_panel',21,0,370,'hug',[
   header(k,title),...body,block(k+'_foot',0,0,370,13,paper)
  ],{pe:true,fill:paper,ay:'center',layout:{dir:'column'}})
 ])
}
function summary(id,icon,title){
 return group(id+'_summary',0,0,370,86,[
  group(id+'_banner',16,12,338,74,[
   img(id+'_icon',0,0,48,49,icon),
   val(id+'_hero',0,0,'hug',46,title,ink,big)
  ],{fill:slate,layout:{dir:'row',gap:14,align:'center',justify:'center'}})
 ])
}
function stat(k,label,v,h=40){
 return group(k,0,0,370,h,[
  val(k+'_key',17,0,119,h,label,ink,left),
  val(k+'_value',138,0,214,h,v,ink,right),
  block(k+'_line',16,h-1,338,1,'#c4d3dc')
 ])
}
function link(k,label,style='blue',visible=true){
 return group(k+'_line',0,0,370,54,[btn(k,72,7,226,46,label,style,big)],{visible})
}
const power=dialog('power','战力',[
 summary('power','siege','371'),
 ...['基础','奉行武艺','天守阁','武家屋敷','领地','家臣和足轻','分馆','练兵与同盟'].map((label,i)=>stat('power_'+i,label,[10,35,200,46,80,0,0,0][i]))
])
const role=dialog('role','身份',[
 summary('role','fan','赤松景久　奉行'),
 stat('castle','天守阁','Lv.8'),stat('districts','已开放街区','10 / 11'),
 link('role_profile','个人档案','green'),link('role_look','天守阁装扮'),link('role_shield','防护罩')
])
const pact=dialog('pact','同盟',[
 summary('pact','alliance','盟约堂'),
 stat('hall','宿场街','Lv.2'),
 ...many(5,i=>stat('ally_'+i,['绫','玄次','甚六','押运头领','足轻'][i],'战力 +8')),
 link('pact_tech','同盟科技'),link('pact_visit','前往盟约堂','green')
])
const tech=dialog('tech','同盟科技',[
 summary('tech','alliance','同盟军备　Lv.1'),
 stat('tech_power','全军战力','+5'),stat('tech_progress','下一级','1 / 3'),
 stat('tech_quota','今日可捐献','26 / 30'),stat('tech_cost','每次捐献','木材 10　铜钱 10'),
 {...stat('tech_gate','盟约堂','第 4 街区'),visible:false},link('donate','捐献','green')
])
const options=['查看任务列表','继续','去门口看看','回看第一人称小游戏','回看米铺追捕','回看街头突袭','开关声音','查看分馆']
const avatar=dialog('avatar','赤松奉行所',[
 group('story',0,0,370,138,[
  img('portrait',16,16,74,74,'hero-face-0'),
  val('mode',104,16,240,23,'主线进度　38 / 179',muted,left),
  val('quest',104,41,249,48,'审理黑田佐助案',ink,{...left,wrap:true}),
  val('detail',17,90,336,45,'核对悬赏画像和铅弹，审理黑田佐助一案。',ink,{...left,wrap:true})
 ]),
 stat('opened','已开放街区','10 / 11',28),
 stat('jail','牢房 · 审讯间','3 · 2',28),
 stat('drills','已训练步兵','2',28),
 stat('manual','手动存档','尚未保存'),
 group('saves',0,0,370,57,['存档','读档','从头开始'].map((label,i)=>
  btn('save_'+i,14+i*116,6,110,44,label,['green','blue','red'][i]))),
 text('instructions',0,0,370,62,'拖动摇杆或按方向键走路，在光圈里站到进度条走完。\n点左下角「任务」看列表，点任务名称看指引。',muted,{visible:false}),
 group('options',0,0,370,190,options.map((v,i)=>btn('option_'+i,0,0,168,43,v,i===1?'green':'nav')),
  {layout:{dir:'row',gap:6,wrap:true,justify:'center'}}),
 link('switch','切换到演示存档','gold'),
 text('version',0,0,370,26,'单机版 0.7.0　·　自动保存不会覆盖手动存档',muted)
])
const confirm=dialog('confirm','读取存档',[
 stat('saved','手动存档','12月24日 21:00 · 38 / 179'),
 stat('saved_quest','存档任务','审理黑田佐助案'),
 val('warning',0,0,370,92,'读取这份主线存档？\n此后的进度和战斗养成将丢失。','#8b3727',{wrap:true,pad:[24,8]}),
 group('confirm_actions',0,0,370,58,[
  btn('cancel',15,5,165,48,'取消','blue',big),
  btn('confirm_go',190,5,165,48,'确认读档','red',big)
 ])
])
const replayButtons=Object.values(exerciseTitles).map((title,i)=>btn('ex_'+i,0,0,168,48,title,'blue',big))
const replayGap=6
const replayHeight=Math.ceil(replayButtons.length/2)*(replayButtons[0].h+replayGap)-replayGap
const exercises=dialog('exercises','亲手查验',[
 text('replay_intro',0,0,370,40,'回看不会推进任务或发放报酬。',muted),
 group('replays',0,0,370,replayHeight,replayButtons,{layout:{dir:'row',wrap:true,gap:replayGap,justify:'center'}}),
 link('replay_back','返回','nav')
])
const mail=screen([
 block('mail_bg',0,0,'fill','fill',ink,{pe:true}),
 header('mail','邮件',412),
 group('mail_clip',8,55,396,677,[
  group('letters',0,0,396,'hug',many(25,i=>{
   const k='mail_'+i
   return group(k,0,0,396,69,[
    img(k+'_icon',10,15,40,40,'mail'),
    text(k+'_from',61,6,319,19,(i?'':'最新　')+'奉行所来信','#31587c',left),
    val(k+'_body',61,25,320,38,['奉行所的守卫开始轮班了','天守阁升到二级','收取稻米'][i%3],ink,{...left,wrap:true})
   ],{fill:'#d8e3ec',visible:i<10})
  }),{layout:{dir:'column',gap:5}})
 ],{clip:true,pe:true}),
 text('mail_empty',0,230,412,50,'暂无邮件',cream,{visible:false})
])
export const screens={profile_power:power,profile_role:role,profile_pact:pact,profile_tech:tech,profile_avatar:avatar,profile_confirm:confirm,profile_exercises:exercises,profile_mail:mail}

