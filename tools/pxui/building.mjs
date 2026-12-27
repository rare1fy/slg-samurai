// Building menu and upgrade proposal. Geometry stays editable in layout.json.
const ink='#203950',cream='#fff9e6',gold='#ffdb7d'
const hide={visible:false},center={ax:'center',ay:'center'},outline={outline:'#122236'}
const node=(id,type,x,y,w,h,extra={})=>({id:'building_'+id,type,x,y,w,h,...extra})
const box=(id,x,y,w,h,children=[],props)=>node(id,'group',x,y,w,h,{children,...props})
const rect=(id,x,y,w,h,fill,props)=>node(id,'group',x,y,w,h,{fill,...props})
const pic=(id,name,x,y,w,h=w,props)=>node(id,'image',x,y,w,h,{src:'assets/'+name+'.webp',fit:'contain',...props})
const txt=(id,text,x,y,w,h,color=ink,props)=>node(id,'text',x,y,w,h,{
  text,fontSize:12,align:'center',valign:'center',color,...props
})
const val=(id,v,x,y,w,h,color,props)=>txt(id,'{v}',x,y,w,h,color,{mock:{v},...props})
const bar=(id,x,y,w,h)=>node(id,'bar',x,y,w,h,{
  bg:'#183449',fill:'#508f35',fillHi:'#91c44c',fillLo:'#326329',max:100,value:47,showValue:false
})
const flow=(id,children)=>box(id,0,0,378,'hug',children,{layout:{dir:'column'}})
const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))

// The live 3D anchor moves. The five arrangements share the same 26° arc.
const sector=26*Math.PI/180, radius=3.51*37, originY=74
const examples=[
  [['build','修复','b-0']],
  [['upgrade','升级','l-farm'],['ronin','派工','staff-farm']],
  [['upgrade','升级','l-castle'],['ronin','派工','轮值'],['clinic','进入','prison']],
  [['detail','详情','l-castle'],['shield','防护罩','防护罩'],['speed','加速','加速-castle'],['paint','装扮','装扮']],
  [['detail','详情','l-castle'],['shield','防护罩','防护罩'],['speed','加速','加速-castle'],['paint','装扮','装扮'],['ronin','职人','职人名册']]
]
function wheel(actions){
  const n=actions.length,k='arc_'+n
  const half=Math.max(50,Math.ceil(radius*Math.sin((n-1)*sector/2)*1.045+33))
  const width=n===5?44:n===4?50:56
  return node(k,'world',0,0,2*half,244,{
    pivot:[.5,originY/244],preview:[50,49],clamp:0,visible:n===5,
    // Projection offsets, before applying the game's camera zoom.
    lift:{castle:70,other:101,limit:130},
    children:[
      ...[true,false].map(hq=>{
        const key=k+(hq?'_castle':'_site')
        return box(key,half-68,originY-(hq?60:29),136,34,[
          txt(key+'_level','{v}级',0,0,136,16,gold,{...outline,mock:{v:4}}),
          val(key+'_name',hq?'天守阁':'制材所',0,16,136,17,cream,outline)
        ],{visible:hq})
      }),
      box(k+'_timer',half-36,originY+43,72,24,[
        bar(k+'_progress',3,19,66,3),
        pic(k+'_timer_art','mono-build',4,3,15),
        val(k+'_time','08:10',19,2,51,17,cream,outline)
      ],{frame:'glass',visible:n===5}),
      ...actions.map(([art,label,act],i)=>{
        const id=k+'_item_'+i
        const angle=(i-(n-1)/2)*sector
        const x=half+Math.round(radius*Math.sin(angle))-width/2
        const y=originY+Math.round(radius*Math.cos(angle)-.26*37)-24
        return box(id,x,y,width,60,[
          pic(id+'_button','wheel',width/2-22,0,44),
          pic(id+'_icon','mono-'+art,width/2-14,8,28,28,{tint:'#e2f6ff'}),
          val(id+'_text',label,0,41,width,17,cream,outline)
        ],{act})
      })
    ]
  })
}
const radial={
  visible:false,z:42,attach:'column',children:[
    box('outside',0,0,'fill','fill',[],{act:'关'}),
    node('nearby','world',0,0,26,18,{
      pivot:[.5,.5],preview:[16,26],frame:'nav',lift:{normal:79,limit:108},
      children:[val('nearby_level',3,0,0,26,18,cream,outline)]
    }),
    ...examples.map(wheel)
  ]
}

function divider(id,mock){
  return box(id,0,0,378,32,[
    rect(id+'_line_l',15,16,138,1,'#92abbf'),
    rect(id+'_line_r',225,16,138,1,'#92abbf'),
    val(id+'_title',mock,151,1,76,31)
  ])
}
const sampleGains=[['建筑等级','4','5'],['战力','191','216'],['街区建筑等级上限','4','5'],['暂存上限','720','900']]
function gain([name,from,to],i){
  const k='gain_'+i
  return box(k,0,0,378,33,[
    rect(k+'_bg',12,0,354,33,i%2?'#d8e4ee':'#bfcede'),
    val(k+'_title',name,26,0,151,33,ink,{align:'left'}),
    val(k+'_old',from,179,0,81,33),
    txt(k+'_arrow','▶',259,0,22,33,'#bb670f'),
    val(k+'_next',to,280,0,78,33,'#185d31')
  ],{visible:i<3})
}
const sampleNeeds=[
  ['wood','木材','2,160 / 120'],['food','稻米','2,610 / 80'],['coin','铜钱','3,390 / 400'],['city','天守阁 5级','']
]
function need([key,name,qty],i){
  const k='need_'+i
  return box(k,0,0,378,45,[
    rect(k+'_bg',12,0,354,45,i%2?'#d8e4ee':'#bfcede'),
    pic(k+'_icon',key,23,7,31),
    val(k+'_title',name,61,0,90,45,ink,{align:'left'}),
    val(k+'_qty',qty,148,0,134,45),
    val(k+'_missing','0 / 120',148,0,134,45,'#a62316',hide),
    node(k+'_check','icon',324,10,24,24,{icon:'check',tint:'#6db959'}),
    node(k+'_link','button',283,4,75,37,{
      frame:'blue',label:'{v}',fontSize:12,color:cream,mock:{v:'获取'},act:'资材-'+key,...hide
    })
  ],{visible:i<3})
}
const upgrade={
  visible:false,z:70,attach:'column',children:[
    rect('dimmer',0,0,'fill','fill','#071629',{opacity:.61,act:'关'}),
    {...flow('card',[
      rect('border',-2,-2,382,'fill','#1b344f',{abs:true,ay:'stretch',b:-2}),
      rect('paper',0,0,'fill','fill','#d5e1ec',{abs:true}),
      box('header',0,0,378,120,[
        box('ribbon',114,19,264,45,[],{frame:'red'}),
        pic('model','building-5',4,0,158,118),
        val('name','天守阁',165,19,160,45,cream,{fontSize:24,align:'left',outline:'#542522'}),
        val('status','4级',166,65,197,31,gold,{align:'left',...outline}),
        node('close','button',330,18,46,46,{label:'×',fontSize:24,act:'关',color:cream}),
        rect('trim',0,117,378,3,'#eba951')
      ],{frame:'header'}),
      divider('effects','升级效果'),
      ...sampleGains.map(gain),
      divider('conditions','所需条件'),
      ...sampleNeeds.map(need),
      box('actions',0,0,378,72,[
        box('submit',65,12,248,57,[
          val('submit_title','升级',0,2,248,32,cream,{fontSize:24,...outline}),
          val('submit_clock','11 秒',0,31,248,21,cream,outline),
          val('submit_single','升级',0,0,248,57,cream,{...outline,fontSize:24,...hide})
        ],{frame:'green',act:'建造-castle'}),
        box('active',22,16,334,42,[
          bar('progress',4,4,326,34),
          txt('remaining','施工中　{v} 秒',4,4,326,34,cream,{...outline,mock:{v:8}})
        ],{frame:'glass',...hide})
      ]),
      box('foot',0,0,378,15)
    ]),...center,pe:true}
  ]
}
const button=(id,label,act,x,y,w,h,frame='blue',props)=>node(id,'button',x,y,w,h,{
  label,frame,act,color:cream,fontSize:12,...props
})
const head=(id,mock,w=378)=>box(id+'_head',0,0,w,46,[
  box(id+'_back',0,0,50,46,[pic(id+'_arrow','mono-back',11,7,32)],{act:'关'}),
  val(id+'_heading',mock,55,0,w-64,46,cream,{fontSize:24,align:'left',...outline}),
  rect(id+'_line',0,44,w,2,'#dda055')
],{frame:'header'})
const pager=(id,y=0,w=378)=>box(id+'_pages',0,y,w,37,[
  button(id+'_prev','上一页','',13,0,91,37,'nav'),
  val(id+'_page','1 / 3',106,0,w-212,37,cream,outline),
  button(id+'_next','下一页','',w-104,0,91,37,'nav')
],{fill:ink})
const catalog={
  visible:false,z:70,attach:'column',children:[
    box('catalog_out',0,0,'fill','fill',[],{act:'关'}),
    box('catalog',0,0,412,307,[
      head('catalog','建造',412),
      box('catalog_pages',0,46,412,215,many(9,i=>{
        const k='lot_'+i,j=i%3
        return box(k,9+133*j,6+Math.floor(i/3)*172,128,166,[
          rect(k+'_paper',2,2,124,162,'#e9eff1'),
          val(k+'_name',['天守阁','武家屋敷','铁山'][j],2,3,124,22),
          pic(k+'_art','building-'+[5,1,6][j],4,23,120,87),
          val(k+'_status','4级　升级',2,111,124,22,cream,{fill:'#405972'}),
          ...['wood','food','coin'].flatMap((key,j)=>[
            pic(k+'_cost_'+j,key,4+j*41,142,14),
            val(k+'_price_'+j,[120,80,400][j],18+j*41,137,27,24),
            val(k+'_low_'+j,120,18+j*41,137,27,24,'#b71a11',hide)
          ])
        ],{act:['l-castle','l-house','b-0'][j],frame:'row'})
      }),{clip:true,pe:true}),
      ...['城内','生产','职人名册'].map((name,i)=>
        button('tab_'+i,name,['建造','营造-生产','职人名册'][i],8+i*133,261,130,46,['gold','blue','red'][i]))
    ],{ay:'bottom',fill:ink,pe:true})
  ]
}
function modal(id,items){
  return {visible:false,z:70,attach:'column',children:[
    rect(id+'_out',0,0,'fill','fill','#081b30',{act:'关',opacity:.61}),
    {...flow(id,[
      rect(id+'_paper',0,0,'fill','fill','#e5edf2',{abs:true}),
      ...items,box(id+'_foot',0,0,378,12)
    ]),...center,pe:true}
  ]}
}
const service=modal('service',[
  head('service','建造加速'),
  box('dispatch_head',0,0,378,57,[
    pic('dispatch_icon','building-3',10,1,71,54),
    val('dispatch_name','稻田　1级',84,0,234,57,cream,{fontSize:24,...outline}),
    box('dispatch_close',324,0,54,54,[txt('dispatch_cross','×',0,0,54,54,cream,{fontSize:36,...outline})],{act:'关'}),
    pic('dispatch_close_hand','hand',344,24,48,48,{anim:'bob',...hide}),
  ],{frame:'header',...hide}),
  box('summary',0,0,378,90,[
    rect('summary_back',14,11,350,74,'#c6d6e4'),
    pic('summary_pic','build',29,15,92,67),
    val('summary_name','天守阁',129,13,230,70,ink,{fontSize:24,align:'left'}),
    val('summary_detail','守城中　00:59:59',125,13,230,70,ink,{align:'left',...hide})
  ]),
  ...many(5,i=>box('info_'+i,0,0,378,39,[
    val('info_'+i+'_key',i?'持有勾玉':'剩余时间',17,0,130,39,ink,{align:'left'}),
    val('info_'+i+'_value',i?'56':'00:08:07',140,0,220,39,ink,{align:'right'}),
    rect('info_'+i+'_rule',17,38,344,1,'#afc5d1')
  ],{visible:i<2})),
  box('posts',0,0,378,99,many(4,i=>box('post_'+i,18+i*87,9,81,80,[
    txt('post_'+i+'_plus','＋',0,0,81,80,'#90ed42',{fontSize:36,...outline}),
    box('post_'+i+'_person',0,0,81,80,[
      pic('post_'+i+'_pic','mono-ronin',11,2,59),
      val('post_'+i+'_name','田畑春吉',0,59,81,18,cream,outline)
    ],hide)
  ],{frame:'nav'})),hide),
  box('job',0,0,378,42,[
    bar('job_bar',16,5,346,31),
    val('job_time','00:08:07',16,5,346,31,cream,outline)
  ],hide),
  val('service_note','出征会解除防护罩。确定继续？',0,0,378,49,ink,{pad:[18,2],wrap:true,...hide}),
  box('service_action',0,0,378,65,[
    button('service_go','{v}','quick-castle-4',30,8,318,53,'green',{mock:{v:'1　立即完成'},fontSize:24}),
    pic('service_gem','gem',86,19,30),
    pic('dispatch_hand','hand',240,16,55,55,{anim:'bob',...hide})
  ]),
  ...['绀青','朱赤','松绿'].map((color,i)=>box('fabric_'+i,0,0,378,53,[
    button('cloth_'+i,'{v}','cloth-'+i,20,4,338,45,'blue',{mock:{v:color}}),
    rect('swatch_'+i,49,14,25,25,['#253949','#bd3527','#368f83'][i])
  ],hide)),
  ...many(5,i=>box('receipt_'+i,0,0,378,48,[
    button('receipt_'+i+'_go','{v}','b-'+i,18,2,342,44,'blue',{mock:{v:'铁山　待确认'}}),
    pic('receipt_'+i+'_pic','tools',46,7,34)
  ],hide)),
  {...pager('queue'),...hide}
])
const book=modal('roster',[
  head('roster','职人名册'),
  box('book_tabs',0,0,378,53,[
    button('book_local','城内与四馆','',10,4,177,45,'gold'),
    button('book_town','{v}','',191,4,177,45,'blue',{mock:{v:'街区　3 / 32'}})
  ]),
  box('book_pages',0,0,378,388,many(11,i=>{
    const k='worker_'+i
    return box(k,0,i*39,378,39,[
      rect(k+'_back',8,0,362,39,i%2?'#e5edf2':'#c4d3e1'),
      val(k+'_site','制材所',17,0,79,39,ink,{align:'left'}),
      val(k+'_role','工匠',96,0,69,39,ink,{align:'left'}),
      val(k+'_name','田畑春吉',165,0,100,39,ink,{align:'left'}),
      val(k+'_status','在岗',264,0,85,39,'#2a654e',{align:'right'}),
      txt(k+'_arrow','▶',350,0,18,39,'#9f5728')
    ],{act:'l-mill'})
  }),{clip:true,pe:true}),
  box('book_nav',0,0,378,55,[
    button('book_visit','{v}','wing',9,7,178,47,'green',{mock:{v:'巡查分馆'}}),
    button('book_new','新田派工','tech-info-2007',191,7,178,47,'blue')
  ])
])
export const screens={
  building_wheel:radial,building_upgrade:upgrade,building_catalog:catalog,
  building_service:service,building_roster:book
}
