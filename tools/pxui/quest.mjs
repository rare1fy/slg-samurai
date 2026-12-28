import {outlaws,grants,pursuitNote} from '../../src/edo-records.ts'
// Original B boards 023–032. Components exported by tools/b-quest-parts.mjs.
// Runtime owns the chapter, route, amounts, actions, countdown and card states.
const ink='#31251c',paper='#faf0da',cream='#fff3d6',seal='#a33720',gold='#e8c180',muted='#795a3d'
const hide={visible:false},big={fontSize:24}
const many=(n,f)=>Array.from({length:n},(_,i)=>f(i))
const node=(id,type,x,y,w,h,props={})=>({id:'quest_'+id,type,x,y,w,h,...props})
const box=(id,x,y,w,h,children=[],props)=>node(id,'group',x,y,w,h,{children,...props})
const block=(id,x,y,w,h,fill,props)=>node(id,'group',x,y,w,h,{fill,...props})
const pic=(id,key,x,y,w,h=w,props)=>node(id,'image',x,y,w,h,{src:'assets/'+key+'.webp',fit:'contain',...props})
const text=(id,text,x,y,w,h,color=ink,props)=>node(id,'text',x,y,w,h,{text,fontSize:12,color,align:'center',valign:'center',...props})
const val=(id,v,x,y,w,h,color=ink,props)=>text(id,'{v}',x,y,w,h,color,{mock:{v},...props})
const btn=(id,label,x,y,w,h,frame='',props)=>node(id,'button',x,y,w,h,{label,frame,fontSize:12,color:cream,outline:null,...props})
const bar=(id,x,y,w,h)=>node(id,'bar',x,y,w,h,{value:28,max:100,showValue:false,bg:'#544338',fill:'#af3923',fillHi:'#c84e30',fillLo:'#852e1b'})
const screen=(...children)=>({visible:false,z:70,attach:'column',children})
const column={layout:{dir:'column'}}
const left={align:'left'},right={align:'right'}
const head=(id,title)=>box(id+'_head',0,0,412,67,[
  box(id+'_back',0,0,57,64,[pic(id+'_arrow','mono-back',11,12,39,39,{tint:cream})]),
  text(id+'_title',title,50,0,312,62,cream,big),
  ...[id==='book'?134:72,id==='book'?278:340].map((x,i)=>text(id+'_finial'+i,'◆',x-8,0,16,62,gold)),
  block(id+'_trim',0,64,412,1,'#dba861')
],{fill:'#292723'})
const top=box('tabs',0,0,412,45,[
  block('tab_bg',0,0,412,45,'#393029'),
  box('main',0,0,206,45,[
    block('tab_line',0,43,206,2,gold),
    text('tab_title','主线',0,0,206,45,cream),
    text('main_msg','1',125,12,19,18,cream,{frame:'badge',...hide})
  ],{fill:seal}),
  btn('daily','日常',206,0,206,45),
  val('daily_msg',3,331,12,19,18,cream,{frame:'badge'})
])
const cover=box('cover',0,0,412,134,[
  block('cover_back',0,0,412,134,paper),
  pic('landscape','cover-town',0,0,412,134,{fit:'stretch'}),
  pic('actor','agent-147',225,-2,174),
  val('chapter','第一章',20,12,86,24,cream,{frame:'b_seal'}),
  val('chapter_name','奉行上任',20,37,202,42,ink,{...left,...big}),
  val('tally','本章进度',20,79,79,26,ink,left),
  val('tally_value','1 / 8',100,79,89,26,seal,left),
  bar('track',20,106,165,7),
  block('cover_trim',0,133,412,1,'#ad8056')
],{clip:true})
const prize=i=>box('pay_'+i,45+i*55,48,55,34,[
  pic('pay_'+i+'_icon','coin',1,5,23),
  val('pay_'+i+'_amount','20',26,0,29,34,muted,left)
],{visible:i===0})
const row=box('row',0,0,384,'hug',[
  box('row_main',0,0,384,83,[
    block('row_live',0,0,384,83,'#fffbef',hide),
    block('row_seal',0,0,4,83,seal,hide),
    val('number','01',3,6,40,38,muted),
    pic('event','quest',7,11,31,30,hide),
    val('name','检查弥七的随身物品',47,4,239,26,ink,left),
    val('active_name','带弥七去羁押室　0/1',47,4,239,26,seal,{...left,...hide}),
    val('hint','南门',47,29,239,21,muted,{...left,wrap:true}),
    ...many(6,prize),
    val('finished','已到账',293,7,81,39,'#286050'),
    pic('locked','hero-lock',323,15,23,23,{opacity:.62,...hide}),
    btn('go','{v}',289,6,85,41,'b_red',{mock:{v:'指引'},...hide}),
    block('row_rule',0,82,384,1,'#d9cba8')
  ],{fill:'#fff7e7'}),
  val('detail','把门口的弥七带到右边的羁押室。',0,0,384,38,ink,{pad:[15,3],fill:'#fffbef',...left,wrap:true,...hide}),
  val('route','[i=assets/b-dot-ready.webp] 羁押室 [i=assets/mono-forward.webp] 审讯间',0,0,384,36,muted,{pad:[15,3],fill:'#fffbef',...left,wrap:true,...hide}),
  box('bill',0,0,384,32,[
    text('bill_title','还需',3,0,42,30,muted),
    ...many(4,i=>box('cost_'+i,43+84*i,0,84,30,[
      pic('cost_'+i+'_icon','wood',0,4,21),
      val('cost_'+i+'_amount','木材 40',22,0,62,30,'#286050',left),
      val('cost_'+i+'_short','木材 40',22,0,62,30,seal,{...left,...hide})
    ]))
  ],{fill:'#fffbef',...hide})
],column)
const link=box('entry',0,0,384,55,[
  block('entry_live',0,0,384,55,'#39312a',hide),
  block('entry_bar',0,0,4,55,seal,hide),
  val('entry_no','01',2,0,40,55,muted),
  pic('entry_actor','b-quest-portrait-147',44,7,41),
  val('entry_name','奉行上任',98,0,143,55,ink,left),
  val('entry_progress','当前 · 1/8',240,0,108,55,muted,right),
  text('entry_arrow','›',351,0,31,55,'#a78257',big),
  block('entry_rule',0,54,384,1,'#ddceae')
],{fill:'#fff6e4'})
const viewport=(id,template,preview,visible)=>box(id+'_view',0,0,412,'fill',[
  node(id,'list',14,0,384,'hug',{template,preview,...column})
],{clip:true,visible})
const book=screen(box('book',0,0,'fill','fill',[
  head('book','主线任务'),top,cover,
  box('meta',0,0,412,44,[
    btn('directory','任务目录   ›',284,0,122,44,'',{color:seal}),
    text('contents','章节一览',18,0,133,44,ink,{...left,...hide}),
    val('overall','主线进度　1 / 180',18,0,245,44,muted,left)
  ]),
  viewport('rows',row,5,true),viewport('chapters',link,12,false),
  box('navigation',0,0,412,73,[
    block('nav_trim',0,0,412,1,'#bf9f70'),
    btn('prev','‹　前章',10,12,114,48,'',{color:ink}),
    btn('home','{v}',136,13,140,46,'b_dark',{mock:{v:'章节一览'}}),
    btn('next','后章　›',288,12,114,48,'',{color:ink}),
    btn('back_current','返回当前任务',123,13,166,46,'b_red',hide)
  ],{fill:'#ebddbd'})
],{...column,fill:paper,pe:true}))
const command=screen(
  block('order_out',0,0,'fill','fill','#211b18',{opacity:.65,pe:true}),
  box('order',0,0,350,'hug',[
    box('order_scene',0,0,338,116,[
      pic('order_bg','cover-town',0,0,338,116,{fit:'stretch'}),
      pic('order_actor','agent-132',137,-61,177),
      pic('order_icon','quest',15,66,39),
      text('order_urgent','急\n报',15,-8,48,83,cream,{fontSize:24,frame:'b_seal',...hide}),
      box('order_close_back',297,8,33,33,[],{frame:'b_seal'}),
      btn('order_close','×',288,0,50,51,'',big)
    ]),
    box('order_header',0,0,338,61,[
      val('order_title','交上收押凭证',8,6,322,55,ink,big)
    ]),
    val('order_detail','把收押凭证交给奉行。',0,0,196,74,ink,{wrap:true,...left,scale:1.5,ax:'center'}),
    val('order_result','收押凭证　1 / 1',0,0,294,44,'#79331e',{wrap:true,fill:'#ecdbbd',ax:'center',pad:[5,3]}),
    box('order_buttons',0,0,338,83,[
      btn('order_book','任务目录',16,17,115,48,'b_dark'),
      btn('order_accept','{v}',144,17,178,48,'b_red',{mock:{v:'交凭证'}})
    ])
  ],{ax:'center',ay:'center',frame:'b_paper',pe:true,layout:{dir:'column',align:'center'}})
)
const wanted=screen(box('wanted',0,0,'fill','fill',[
  head('wanted','赤鬼众人相书'),
  val('warrant','奉行所案簿（黑田佐助：待审）',16,70,272,33,ink,left),
  val('caught','已平定 0 / 6',279,70,116,33,seal,right),
  val('notice','领命出阵。',16,103,380,33,muted,{...left,wrap:true,...hide}),
  val('deadline','23:59:55',300,17,104,28,cream,{frame:'b_seal',...hide}),
  box('wanted_wall',0,19,412,521,[
   ...outlaws.map(({actor,role,name,place,stamp},i)=>{
    const k='wanted_'+i
    return box(k,16+i%3*130,1+Math.floor(i/3)*205,119,194,[
      pic(k+'_page','b-quest-card',0,0,119,194,{fit:'stretch'}),
      val(k+'_title',role,0,5,119,28,ink,{...big,displaySize:20}),
      box(k+'_art',5,33,109,89,[
        pic(k+'_sun','seal-red',10,7,89),
        pic(k+'_face','agent-'+actor,4,3,101),
        block(k+'_top',0,0,109,1,'#b89468'),
        block(k+'_bottom',0,88,109,1,'#b89468')
      ],{clip:true}),
      val(k+'_stamp',stamp,67,87,47,25,cream,{frame:'b_seal',...hide}),
      val(k+'_name',name,2,123,115,24,ink,{displaySize:16}),
      val(k+'_place','据点 · '+place,1,147,117,18,muted),
      val(k+'_status','行踪待查',4,165,111,22,seal)
    ])
   }),
   text('wanted_reward','讨捕进度',17,408,176,26,ink,left),
   val('reward_count','0 / 6',261,408,134,26,seal,right),
   {...bar('wanted_track',17,438,378,7),value:0,max:outlaws.length},
   box('adviser',17,452,378,61,[
     val('tip','大场源藏：「'+pursuitNote(0)+'」',0,0,305,47,ink,{wrap:true,align:'left',scale:1.22,pivot:[0,0]})
   ])
  ],{ay:'center'}),
  btn('wanted_book','前往当前追捕',16,17,181,47,'b_dark',{ay:'bottom'}),
  btn('wanted_action','{v}',213,17,182,47,'b_red',{mock:{v:'领地功绩'},ay:'bottom'})
],{fill:paper,pe:true}))
const post=screen(
  block('post_out',0,0,'fill','fill','#221c14',{opacity:.65}),
  box('post',0,0,330,348,[
    box('post_header',4,4,322,63,[
      pic('post_symbol','crest',79,20,23),
      val('post_name','羁押室',108,0,134,62,cream,big),
      box('post_seal',274,15,33,33,[],{frame:'b_seal'}),
      btn('post_close','×',264,4,54,54,'',big)
    ],{fill:'#292723'}),
    pic('post_scroll','wanted',130,88,70),
    val('post_target','带弥七去羁押室',18,165,294,35,ink),
    val('post_detail','从奉行间领回弥七，沿着指引送到羁押室。',70,208,190,65,ink,{wrap:true,scale:1.5}),
    btn('post_guide','查看指引',79,283,172,45,'b_red')
  ],{ax:'center',ay:'center',frame:'b_paper',pe:true})
)
const merit=screen(
  block('merit_dim',0,0,'fill','fill','#130f11',{opacity:.69,pe:true}),
  box('merit_document',0,-38,360,478,[
    pic('paper_art','b-quest-scroll',0,0,360,478),
    pic('merit_mon','crest',159,46,42,42,{tint:'#875029'}),
    text('issuer','江 户 幕 府',0,91,360,27,'#6d471f',{displaySize:15}),
    text('merit_title','老中奉书',0,115,360,60,'#8f2418',{fontSize:48,displaySize:45}),
    text('recipient','赤松奉行　赤松景久',0,179,360,32,ink,{displaySize:17}),
    val('deed',grants.heir.deed,0,218,360,28,muted,{displaySize:16}),
    val('permission',grants.heir.order,0,251,360,36,ink,{fontSize:24,displaySize:20}),
    text('signed','老 中 联 署',74,300,166,28,'#6d471f',{displaySize:15}),
    block('seal_edge',243,292,42,46,seal),
    block('seal_paper',245,294,38,42,'#fff5de'),
    text('seal','御用',245,294,38,42,seal,{displaySize:16})
  ],{ax:'center',ay:'center'}),
  box('merit_collect',0,0,360,554,[
    text('collect_label','轻 触 接 领',0,496,360,52,cream,{anim:'pulse'})
  ],{ax:'center',ay:'center'}),
  node('merit_use','button',0,238,232,61,{
    label:'奉命兴建',sub:'开设{v}',mock:{v:'疗伤所'},fontSize:24,subSize:12,color:cream,subColor:cream,outline:null,
    frame:'b_red',ax:'center',ay:'center',...hide
  })
)
export const screens={quest_book:book,quest_order:command,quest_wanted:wanted,quest_post:post,quest_merit:merit}
