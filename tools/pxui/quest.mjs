// The main quest book shares the daily ledger's tab strip and reward tiles.
const ink='#20394c',paper='#f4e7c9',cream='#fff8e1',seal='#913626',gold='#ffda80',muted='#735d42'
const hide={visible:false},outline={outline:'#101d30'},big={fontSize:24,...outline}
const many=(n,f)=>Array.from({length:n},(_,i)=>f(i))
const node=(id,type,x,y,w,h,props={})=>({id:'quest_'+id,type,x,y,w,h,...props})
const box=(id,x,y,w,h,children=[],props)=>node(id,'group',x,y,w,h,{children,...props})
const block=(id,x,y,w,h,fill,props)=>node(id,'group',x,y,w,h,{fill,...props})
const pic=(id,key,x,y,w,h=w,props)=>node(id,'image',x,y,w,h,{src:'assets/'+key+'.webp',fit:'contain',...props})
const text=(id,text,x,y,w,h,color=ink,props)=>node(id,'text',x,y,w,h,{text,fontSize:12,color,align:'center',valign:'center',...props})
const val=(id,v,x,y,w,h,color=ink,props)=>text(id,'{v}',x,y,w,h,color,{mock:{v},...props})
const btn=(id,label,x,y,w,h,frame='nav',props)=>node(id,'button',x,y,w,h,{label,frame,fontSize:12,color:cream,...props})
const bar=(id,x,y,w,h)=>node(id,'bar',x,y,w,h,{value:28,max:100,showValue:false,bg:'#193546',fill:'#ecc25c',fillHi:'#ffe6a0',fillLo:'#ad6427'})
const screen=(...children)=>({visible:false,z:70,attach:'column',children})
const column={layout:{dir:'column'}}
const head=(id,title)=>box(id+'_head',0,0,412,46,[
  box(id+'_back',0,0,55,46,[pic(id+'_arrow','mono-back',11,6,34)]),
  text(id+'_title',title,64,0,337,46,cream,{align:'left',...big}),
  block(id+'_trim',0,44,412,2,'#dba861')
],{frame:'header'})
const top=box('tabs',0,0,412,47,[
  block('tab_bg',0,0,412,47,ink),
  box('main',10,4,192,43,[
    block('tab_line',0,0,192,3,gold),
    text('tab_title','主线',0,0,192,43,ink,{fontSize:24}),
    text('main_msg','1',170,-3,19,18,cream,{frame:'badge',...hide})
  ],{fill:paper}),
  btn('daily','日常',210,5,192,40,'nav',{fontSize:24}),
  val('daily_msg',3,377,1,19,18,cream,{frame:'badge'})
])
const cover=box('cover',0,0,412,117,[
  block('cover_back',0,0,412,117,'#253e4a'),
  pic('landscape','daily-bg',0,-174,412,545,{opacity:.25,fit:'stretch'}),
  pic('actor','agent-147',4,0,160,124),
  val('chapter','第一章',165,7,220,22,gold,{align:'left',...outline}),
  val('chapter_name','奉行上任',165,28,237,38,cream,{align:'left',...big}),
  val('tally','本章进度',165,66,110,26,cream,{align:'left',...outline}),
  val('tally_value','1 / 8',281,66,103,26,gold,{align:'right',...outline}),
  bar('track',165,93,220,7),
  block('cover_trim',0,115,412,2,'#cf9d53')
],{clip:true})
const prize=i=>box('pay_'+i,42+i*41,47,38,38,[
  pic('pay_'+i+'_icon','coin',3,1,31),
  val('pay_'+i+'_amount','20',0,21,36,16,cream,{align:'right',...outline})
],{frame:'item_silver',visible:i===0})
const row=box('row',0,0,390,'hug',[
  box('row_main',0,0,390,91,[
    block('row_live',0,0,390,91,'#fff6e1',hide),
    block('row_seal',0,0,4,91,seal,hide),
    val('number','01',4,0,37,90,muted),
    pic('event','quest',7,29,30,30,hide),
    val('name','检查弥七的随身物品',42,1,239,24,ink,{align:'left'}),
    val('active_name','带弥七去羁押室　0/1',42,1,239,24,seal,{align:'left',...hide}),
    val('hint','南门',42,23,242,23,muted,{align:'left',wrap:true}),
    ...many(6,prize),
    val('finished','已到账',289,25,91,39,seal,{frame:'thin'}),
    text('locked','未解锁',289,25,91,39,muted,hide),
    btn('go','{v}　›',289,23,93,45,'red',{mock:{v:'指引'},...hide}),
    block('row_rule',0,90,390,1,'#d3bf97')
  ]),
  val('detail','把门口的弥七带到右边的羁押室。',0,0,390,36,'#533e2a',{pad:[11,3],fill:'#fff6e1',align:'left',wrap:true,...hide}),
  val('route','◆ 羁押室 › 审讯间',0,0,390,36,muted,{pad:[11,3],fill:'#fff6e1',align:'left',wrap:true,...hide}),
  box('bill',0,0,390,30,[
    text('bill_title','还需',3,0,42,30,muted),
    ...many(4,i=>box('cost_'+i,43+86*i,0,86,30,[
      pic('cost_'+i+'_icon','wood',0,4,21),
      val('cost_'+i+'_amount','木材 40',22,0,64,30,ink,{align:'left'}),
      val('cost_'+i+'_short','木材 40',22,0,64,30,seal,{align:'left',...hide})
    ]))
  ],{fill:'#fff6e1',...hide})
],column)
const link=box('entry',0,0,390,48,[
  block('entry_live',0,0,390,48,'#fff6e1',hide),
  block('entry_bar',0,0,4,48,seal,hide),
  val('entry_no','01',5,0,44,48,muted),
  val('entry_name','奉行上任',53,0,202,48,ink,{align:'left'}),
  val('entry_progress','当前 · 1/8',255,0,100,48,muted,{align:'right'}),
  text('entry_arrow','›',359,0,31,48,seal,{fontSize:24}),
  block('entry_rule',0,47,390,1,'#d3bf97')
])
// Keeping the viewport separate from the list means a scroll never moves the tabs.
const viewport=(id,template,preview,visible)=>box(id+'_view',0,0,412,'fill',[
  node(id,'list',11,0,390,'hug',{template,preview,...column})
],{clip:true,visible})
const book=screen(box('book',0,0,'fill','fill',[
  head('book','主线任务'),top,cover,
  box('meta',0,0,412,40,[
    btn('directory','任务目录 ›',10,2,119,36,'nav'),
    text('contents','章节一览',10,0,133,40,ink,{align:'left',...hide}),
    val('overall','主线进度　1 / 180',158,0,237,40,muted,{align:'right'})
  ]),
  viewport('rows',row,5,true),viewport('chapters',link,12,false),
  box('navigation',0,0,412,56,[
    btn('prev','‹ 前章',10,5,103,46),
    btn('home','{v}',120,5,172,46,'nav',{mock:{v:'章节一览'}}),
    btn('next','后章 ›',299,5,103,46),
    btn('back_current','返回当前任务',50,5,312,46,'nav',hide)
  ])
],{...column,fill:paper,pe:true}))
const command=screen(
  block('order_out',0,0,'fill','fill','#0c1c32',{opacity:.65,pe:true}),
  box('order',0,0,384,'hug',[
    box('order_header',0,0,384,54,[
      pic('order_icon','quest',9,5,46),
      val('order_title','交上收押凭证',59,0,280,54,cream,{align:'left',...big}),
      btn('order_close','×',334,3,47,47,'',{fontSize:24})
    ],{frame:'header'}),
    box('order_scene',0,0,384,165,[
      pic('order_bg','daily-bg',0,-124,384,470,{fit:'stretch'}),
      pic('order_actor','agent-132',1,1,165,172),
      val('order_urgent','紧急军情　赤松奉行所急传',156,15,216,32,cream,{frame:'red',...hide}),
      val('order_detail','把收押凭证交给奉行。',155,50,217,94,ink,{fill:paper,pad:[10,8],wrap:true,align:'left'})
    ],{clip:true}),
    val('order_result','收押凭证　1 / 1',0,0,384,47,ink,{wrap:true,pad:[12,6]}),
    box('order_buttons',0,0,384,81,[
      btn('order_book','任务目录',14,14,130,53),
      btn('order_accept','{v}',152,14,218,53,'green',{mock:{v:'交凭证'}})
    ])
  ],{ax:'center',ay:'center',fill:paper,pe:true,...column})
)
const names=['黑狼 · 水野源太','蛮牛 · 杉山熊藏','水獭 · 谷口右京','赤焰 · 赤坂传次','伏弓 · 弓削绿','鬼将 · 鬼头玄蕃']
const wanted=screen(box('wanted',0,0,'fill','fill',[
  head('wanted','赤鬼六恶 · 悬赏榜'),
  val('warrant','幕府甲级通缉榜（刀疤佐助：待审）',10,48,272,30,ink,{align:'left'}),
  val('caught','已伏法 0 / 6',279,48,120,30,seal,{align:'right'}),
  val('notice','接下悬赏。',13,78,386,36,muted,{align:'left',wrap:true}),
  ...names.map((name,i)=>{
    const k='wanted_'+i
    return box(k,10+i%3*132,117+Math.floor(i/3)*146,128,142,[
      box(k+'_art',0,0,128,83,[pic(k+'_face','agent-'+[166,126,156,172,174,176][i],10,1,108,106)],{clip:true,fill:'#3a4c5e'}),
      val(k+'_stamp','伏法',72,3,53,23,cream,{frame:'red',...hide}),
      text(k+'_name',name,0,83,128,20),
      val(k+'_place','盘踞：烽火楼',0,101,128,19,muted),
      val(k+'_status','追缉中',0,120,128,22,cream,{frame:'nav'})
    ],{fill:'#fff6df'})
  }),
  text('wanted_reward','清剿总赏格',13,413,173,24,ink,{align:'left'}),
  val('reward_count','0 / 6',260,413,136,24,ink,{align:'right'}),
  bar('wanted_track',13,440,385,8),
  box('adviser',0,458,412,'fill',[
    pic('advisor_pic','agent-139',9,0,83,83),
    val('tip','大场源藏：「幕府悬赏连破大案，全城百姓都在看着奉行所！」',100,0,297,78,ink,{wrap:true,align:'left'})
  ],{ay:'stretch',b:60,clip:true}),
  btn('wanted_book','前往当前追捕',12,9,176,47,'nav',{ay:'bottom'}),
  btn('wanted_action','{v}',196,9,204,47,'green',{mock:{v:'领地功绩'},ay:'bottom'})
],{fill:paper,pe:true}))
const post=screen(
  block('post_out',0,0,'fill','fill','#101d2b',{opacity:.56}),
  box('post',0,0,366,252,[
    box('post_header',0,0,366,54,[
      pic('post_symbol','mono-clinic',17,9,35),
      val('post_name','羁押室',64,0,244,54,cream,{...big,align:'left'}),
      btn('post_close','×',310,0,56,54,'',{fontSize:24})
    ],{frame:'header'}),
    text('post_target','当前任务 · {v}',17,66,332,32,seal,{mock:{v:'带弥七去羁押室'},align:'left'}),
    block('post_rule',17,99,332,1,'#c8a570'),
    val('post_detail','从奉行间领回弥七，沿着指引送到羁押室。',17,104,332,67,muted,{wrap:true,align:'left'}),
    btn('post_guide','查看指引',65,181,236,53,'green',{fontSize:24})
  ],{ax:'center',ay:'center',fill:paper,pe:true})
)
const merit=screen(
  block('merit_dim',0,0,'fill','fill','#130f11',{opacity:.69,pe:true}),
  node('merit_rays','image',0,-65,482,482,{src:'assets/ceremony-rays.png',ax:'center',ay:'center',fit:'contain'}),
  box('merit_document',0,-64,222,292,[
    block('brown_edge',0,0,222,292,'#753c1f'),
    block('gold_edge',3,3,216,286,'#efc16a'),
    block('paper',8,8,206,276,'#fff0c4'),
    box('paper_scene',8,8,206,276,[
      pic('paper_art','daily-bg',0,-28,275,335,{fit:'stretch',opacity:.23})
    ],{clip:true}),
    box('merit_border',11,11,200,270,[],{frame:'thin'}),
    box('merit_mon',80,-32,62,62,[text('mon_text','桐',0,0,62,62,gold,{fontSize:36})],{frame:'circle'}),
    text('issuer','幕 府 御 赐',0,39,222,19,'#8e5329'),
    text('merit_title','嘉奖令',0,62,222,64,'#492315',{fontSize:48}),
    block('red_rule',39,132,144,1,'#9d683b'),
    text('recipient','赤松奉行　景久',10,135,202,26,'#673a23'),
    block('brown_rule',39,163,144,1,'#9d683b'),
    val('deed','平定赤鬼众',8,167,206,34,'#6b361f',{fontSize:24}),
    block('seal_edge',81,208,60,60,'#ab4229'),
    block('seal_paper',83,210,56,56,'#ffda95'),
    text('seal','奉行\n之印',85,212,52,52,'#ffebc0',{fontSize:24,fill:'#942c1c'})
  ],{ax:'center',ay:'center'}),
  box('merit_collect',0,-39,222,342,[
    text('collect_label','轻触收下',0,295,222,47,cream,{...big,anim:'pulse'})
  ],{ax:'center',ay:'center'}),
  node('merit_use','button',0,156,240,68,{
    label:'使用嘉奖令',sub:'开设{v}',mock:{v:'疗伤所'},fontSize:24,subSize:12,color:cream,subColor:gold,
    frame:'nav',ax:'center',ay:'center',...hide
  })
)
export const screens={quest_book:book,quest_order:command,quest_wanted:wanted,quest_post:post,quest_merit:merit}
