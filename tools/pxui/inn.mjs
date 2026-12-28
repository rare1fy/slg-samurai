import {fortChief} from '../../src/edo-records.ts'
// The returned landlord and the first invitation are single-use story steps.
const cream='#fff9e8',gold='#ffdf83',ink='#182e41',paper='#f4e7cc'
const large={fontSize:24},light={...large,outline:'#132037'},left={align:'left'}
const node=(k,type,x,y,w,h,p={})=>({id:'inn_'+k,type,x,y,w,h,...p})
const group=(k,x,y,w,h,children=[],p)=>node(k,'group',x,y,w,h,{children,...p})
const art=(k,key,x,y,w,h=w,p)=>node(k,'image',x,y,w,h,{src:'assets/'+key+'.webp',fit:'contain',...p})
const tint=(k,key,x,y,w,h,tint,p)=>node(k,'image',x,y,w,h,{src:'assets/'+key+'.png',tint,...p})
const label=(k,text,x,y,w,h,color=cream,p)=>node(k,'text',x,y,w,h,{text,fontSize:12,color,align:'center',valign:'center',...p})
const val=(k,v,x,y,w,h,color,p)=>label(k,'{v}',x,y,w,h,color,{mock:{v},...p})
const button=(k,label,x,y,w,h,frame='green',p)=>node(k,'button',x,y,w,h,{frame,label,fontSize:24,color:cream,outline:'#19233a',...p})
const hand=(k,x,y)=>art(k,'hand',x,y,55,55,{anim:'bob'})
const center={ax:'center',ay:'center'}
const screen=(key,...children)=>({attach:'column',visible:false,z:88,children:[
 group(key+'_mask',0,0,'fill','fill',[],{pe:true,fill:'#081329',opacity:.64}),...children
]})
const reward=screen('reward',
 group('medal',0,-69,412,292,[
  tint('rays','ceremony-rays',-93,-154,598,598,'#ffd08099'),
  tint('ribbon','hero-band',0,28,412,60,'#a72911'),
  label('title','平安归来',0,31,412,54,cream,{fontSize:36,outline:'#641800'}),
  group('returned',164,113,84,84,[art('host','agent-148',2,2,80)],{frame:'item_green'}),
  label('host_name','酒井宗平',6,202,400,30,cream,light)
 ],center),
 label('continue','点击屏幕继续',0,84,412,47,cream,{ay:'bottom',...light})
)
const owner=screen('owner',
 group('certificate',0,0,342,361,[
  group('banner',0,0,342,48,[label('new','新职人',0,0,342,48,cream,light)],{frame:'header'}),
  group('picture',12,58,318,161,[
   art('wash','inn-room',0,-175,318,424),
   art('portrait','agent-148',4,4,156,156),
   label('name','酒井宗平',155,53,156,35,gold,light),
   label('role','赤松酒屋 · 掌柜',155,91,156,25,cream,{outline:ink})
  ],{clip:true}),
  label('perk','免费寻访等候时间',12,228,175,47,ink),
  label('time','−2时5分',183,228,148,47,'#23723a',large),
  button('confirm','确认',67,288,208,53)
 ],{...center,fill:paper})
)
const staff=screen('staff',
 group('dispatch_sheet',0,0,350,330,[
  group('head',0,0,350,64,[
   art('building','building-27',3,-5,81,69),
   label('shop_name','赤松酒屋',62,4,226,32,cream,light),
   val('level','1 级',73,35,204,22,gold),
   button('staff_close','×',300,2,48,47,'')
  ],{frame:'header'}),
  group('state',14,80,322,47,[
   label('offer','免费寻访家臣',12,0,184,47,ink,left),
   val('ready','可招募',193,0,118,47,'#29763b',large)
  ],{fill:'#e3d4b9'}),
  label('seats','在岗职人',10,131,330,27,ink),
  ...Array.from({length:4},(_,i)=>group('seat'+i,16+i*81,161,75,76,[
   label('add'+i,'＋',0,0,75,75,'#acf04f',{fontSize:36,outline:ink})
  ],{frame:'nav'})),
  group('assigned',16,161,75,76,[
   art('staff_portrait','agent-148',3,1,69,71),
   label('staff_name','酒井宗平',1,54,73,20,cream,{outline:ink})
  ],{frame:'item_green',visible:false}),
  button('dispatch','{v}',68,258,214,54,'blue',{mock:{v:'派遣'}}),
  hand('go_hint',241,277),hand('close_hint',316,33)
 ],{...center,fill:paper})
)
const table=screen('table',
 group('counter',0,0,384,512,[
  art('room','inn-room',0,0,384,512),
  group('shade',0,0,384,512,[],{fill:'#15122c',opacity:.44}),
  group('hosts',0,0,384,396,[
   art('left_host','agent-139',-28,103,226,255),
   art('right_host','agent-132',196,103,224,255),
   art('middle_host','agent-148',53,49,284,309),
   tint('sill','hero-band',-140,336,664,44,'#6b321b'),
   label('tavern','赤松酒屋',16,6,195,44,cream,{...light,...left})
  ],{clip:true}),
  group('wallet',0,0,384,398,[
   group('inventory',129,340,126,40,[
    art('slips','hero-slips',3,-2,42),
    val('tickets','招募券　2',49,0,74,40,cream,left)
   ],{frame:'glass'}),
   group('balance',229,10,95,32,[
    art('jade','gem',-2,-1,33),
    val('currency',123,35,0,58,32,cream,left)
   ],{frame:'glass'})
  ]),
  group('turn',0,155,98,137,[
   group('reverse',0,0,'fill','fill',[
    art('seal','mono-hero',0,0,'fill','fill',{tint:'#adcae6',fit:'contain',opacity:.69})
   ],{frame:'nav'}),
   group('front',0,0,'fill','fill',[
    art('face','agent-142',0,0,'fill','fill',{fit:'stretch'}),
    label('card_name','坂井玄次',0,105,'fill',26,cream,{outline:ink,frame:'glass'})
   ],{frame:'item_blue',visible:false})
  ],{ax:'center'}),
  hand('turn_hint',192,212),
  group('rise_banner',0,-51,384,44,[
   tint('rising','hero-band',26,0,332,44,'#eea426'),
   val('rise','战力　210　[i=assets/mono-upgrade.webp] 8',0,0,384,44,cream,light)
  ]),
  group('draw_buttons',0,425,384,63,[
   button('two','寻访两次',20,1,166,60,'gold',{sub:'招募券 × 2',subSize:12,subColor:cream}),
   button('one','{label}',198,1,166,60,'green',{sub:'{sub}',mock:{label:'免费寻访',sub:'免费'},subSize:12,subColor:cream})
  ]),
  val('timer','免费寻访　1 次',19,462,350,32,cream,{...left,outline:ink}),
  button('exit','×',331,1,51,51,'',{fontSize:36}),
  hand('draw_hint',124,419),hand('exit_hint',345,31),
  val('notice','',10,290,364,45,cream,{wrap:true,outline:ink,visible:false,frame:'glass'})
 ],center)
)
const join=screen('join',
 group('sky',0,0,'fill','fill',[],{fill:'#3976b9'}),
 group('character',0,0,412,656,[
  tint('burst','ceremony-rays',-180,-131,772,772,'#bce7ff77'),
  tint('light','hero-glow',-81,-60,574,574,'#d9f4ffcb'),
  art('warrior','hero-full-4',65,13,306,471),
  val('rarity','SR',22,55,130,60,'#abfaff',{fontSize:48,outline:'#132865',...left}),
  val('full_name','坂井玄次',22,116,180,39,cream,{...light,...left}),
  val('type','前卫 · 太刀',24,157,160,34,cream,{outline:ink,...left}),
  ...['hero-blade','hero-sword','hero-armor'].map((key,i)=>group('skill'+i,99+i*74,461,66,66,[
   art('ability'+i,key,3,3,60)
  ],{frame:'item_blue'})),
  val('pledge','“前几仗算我帮忙。往后，我跟您守赤松！”',8,532,396,37,cream,{outline:ink}),
  button('recruit','招募',106,576,200,55,'gold'),
  hand('recruit_hint',271,603)
 ],center)
)
// The story invitation is free. No ticket controls or tavern actions are live.
const hunter=screen('hunter',
 group('violet',0,0,'fill','fill',[],{fill:'#6034ac'}),
 tint('violet_fade','hero-fade',0,0,'fill','fill','#977ce8'),
 group('guest',0,0,412,670,[
  tint('guest_rays','ceremony-rays',-188,-131,788,788,'#dec1ff75'),
  tint('guest_glow','hero-glow',-92,-41,596,602,'#ffe1ffe0'),
  art('guest_pic','agent-153',-3,75,465,460),
  tint('guest_shade','hero-fade',-1648,298,3708,147,'#8765db'),
  tint('guest_blend','hero-fade',-1236,356,2884,90,'#8765db'),
  group('guest_foot',-412,443,1236,475,[],{fill:'#8765db'}),
  label('guest_ssr','SSR',23,12,138,61,'#f6ceff',{fontSize:48,outline:'#381469',...left}),
  label('guest_name','山冈甚六',24,77,149,40,cream,{...light,...left}),
  art('guest_class','hero-bow',23,119,41),
  ...['hero-bow','hero-blade','hero-horse'].map((key,i)=>group('guest_skill'+i,99+i*74,437,66,66,[
   art('guest_icon'+i,key,4,3,58)
  ],{frame:'item_purple'})),
  button('guest_accept','招募',142,541,128,52,'gold')
 ],center)
)
const brown='#381e16'
const warrant=screen('warrant',
 group('sheet',0,0,354,457,[
  art('parchment','inn-paper',0,0,354,457,{fit:'stretch',tint:'#ffdfbd'}),
  label('warrant_town','赤松',27,32,52,35,brown,large),
  label('warrant_title','人相书',91,18,172,62,brown,{fontSize:48}),
  label('warrant_seal','奉行',276,32,52,35,brown,large),
  group('warrant_line',25,84,304,2,[],{fill:brown}),
  group('warrant_ink',47,100,260,222,[
   group('warrant_portrait',2,2,256,218,[
    art('warrant_face','agent-166',-22,6,295,274,{tint:'#ffe2c8'}),
    group('warrant_red',202,135,36,67,[
     label('warrant_alias',[...fortChief.role].join('\n'),0,2,36,63,'#ffe9be',large)
    ],{fill:'#9a2e18'})
   ],{fill:'#e6bf92',clip:true})
  ],{fill:brown}),
  label('warrant_name',fortChief.name,21,324,312,52,brown,{fontSize:36}),
  group('warrant_left',52,388,73,2,[],{fill:brown}),
  group('warrant_right',229,388,73,2,[],{fill:brown}),
  label('warrant_stars',fortChief.place,128,372,98,32,brown,{...large,displaySize:18}),
  label('warrant_warning','见此人者，速报奉行所',20,402,314,36,brown,large)
 ],center)
)
export const screens={inn_reward:reward,inn_owner:owner,inn_staff:staff,inn_table:table,inn_join:join,inn_hunter:hunter,inn_warrant:warrant}
