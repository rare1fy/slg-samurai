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
  const half=Math.max(56,Math.ceil(radius*Math.sin((n-1)*sector/2)*1.045+33))
  const width=n===5?44:n===4?50:n===3?46:n===2?52:56
  const tower=n<=3
  return node(k,'world',0,0,2*half,244,{
    pivot:[.5,originY/244],preview:[50,49],clamp:0,visible:n===5,
    // Projection offsets, before applying the game's camera zoom.
    lift:{castle:70,other:101,limit:130},
    children:[
      box(k+'_site',half-68,originY-29,136,34,[
        txt(k+'_site_level','{v}级',0,0,136,16,gold,{...outline,mock:{v:4}}),
        val(k+'_site_name','制材所',0,16,136,17,cream,outline)
      ],hide),
      box(k+'_plaque',half-56,originY+15,112,26,[
        pic(k+'_paper','brush-ink',-7,-2,126,31,{fit:'stretch'}),
        val(k+'_caption','4级  天守阁',2,0,108,26,'#fff0cf')
      ],hide),
      box(k+'_work',half-41,originY-7,82,15,[
        bar(k+'_meter',0,0,82,15),
        val(k+'_clock','00:00:36',0,0,82,15,'#fff',outline)
      ],hide),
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
        // Keep the label inside the same hit area as the medallion.
        const tagW=n>=4&&label.length>2?56:52
        return box(id,x,y,width,68,[
          pic(id+'_button','seal-ivory',width/2-23,-1,46),
          pic(id+'_face','seal-ivory',width/2-20,2,40,40,{tint:'#496b8a'}),
          pic(id+'_icon','mono-'+art,width/2-14,8,28,28,{tint:'#fff9ef'}),
          box(id+'_tag',0,46,width,21,[
            pic(id+'_paper','brush-ink',(width-tagW)/2,-2,tagW,25,{fit:'stretch'})
          ]),
          val(id+'_text',label,0,46,width,21,cream),
          ...(n===1?[pic('invitation_hand','hand',36,27,48,48,{anim:'bob',visible:false})]:[])
        ],{act,...(tower?{compact:{x:half+(i-(n-1)/2)*54-width/2,y:originY+57+(n===3&&i===1?12:0),h:68}}:{})})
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

// The cut paper, paint and scenery are independent of text and hit targets.
// Keep the illustration under the live building portrait and status.
const sumi='#342820',pine='#245646',paper='#fff4da',goldLine='#cba872',line='#d8c7a6'
const shade={outline:'#362317'}
const banner=(id,land='town')=>pic(id,'view-'+land,18,9,342,89,{fit:'cover'})
const closer=(id,cross)=>box(id,321,4,51,52,[
  box(cross+'_seal',9,9,34,34,[],{frame:'seal_vermilion'}),
  txt(cross,'×',0,0,51,51,cream,{fontSize:24})
],{act:'关'})
function divider(id,mock){
  return box(id,0,0,378,33,[
    rect(id+'_wash',18,1,342,31,'#f3e5c9'),
    rect(id+'_line_l',36,16,105,1,goldLine),
    rect(id+'_line_r',237,16,105,1,goldLine),
    val(id+'_title',mock,143,0,92,33,'#763520')
  ])
}
const sampleGains=[['建筑等级','4','5'],['战力','191','216'],['街区建筑等级上限','4','5'],['暂存上限','720','900']]
function gain([name,from,to],i){
  const k='gain_'+i
  return box(k,0,0,378,34,[
    rect(k+'_bg',23,33,332,1,line),
    val(k+'_title',name,28,0,158,33,sumi,{align:'left'}),
    val(k+'_old',from,185,0,74,33,sumi,{align:'right'}),
    txt(k+'_arrow','→',262,0,30,33,'#976529',{fontSize:24}),
    val(k+'_next',to,290,0,59,33,pine,{align:'right'})
  ],{visible:i<3})
}
const sampleNeeds=[
  ['wood','木材','2,160 / 120'],['food','稻米','2,610 / 80'],['coin','铜钱','3,390 / 400'],
  ['city','天守阁 5级',''],['iron','铁砂','880 / 240']
]
function need([key,name,qty],i){
  const k='need_'+i
  return box(k,0,0,378,40,[
    rect(k+'_bg',23,39,332,1,line),
    pic(k+'_icon',key,23,4,31),
    val(k+'_title',name,61,0,90,39,sumi,{align:'left'}),
    val(k+'_qty',qty,144,0,151,39,sumi,{align:'right'}),
    val(k+'_missing','0 / 120',144,0,151,39,'#a62316',{align:'right',...hide}),
    node(k+'_check','icon',322,9,22,22,{icon:'check',tint:pine}),
    node(k+'_link','button',301,2,58,36,{
      frame:'seal_vermilion',label:'{v}',fontSize:12,color:cream,mock:{v:'获取'},act:'资材-'+key,...hide
    })
  ],{visible:i<3})
}
const upgrade={
  visible:false,z:70,attach:'column',children:[
    rect('dimmer',0,0,'fill','fill','#17110d',{opacity:.59,act:'关'}),
    {...flow('card',[
      box('paper',0,0,'fill','fill',[],{abs:true,frame:'seal_paper'}),
      box('header',0,0,378,60,[
        box('headline',52,0,274,59,[
          pic('crest','crest',0,0,23),
          val('name','天守阁',0,0,'hug',59,paper,{fontSize:24})
        ],{layout:{dir:'row',align:'center',justify:'center',gap:9}}),
        closer('close','upgrade_cross')
      ],{frame:'seal_ink'}),
      box('panorama',0,0,378,125,[
        box('cover',21,10,336,105,[
          pic('landscape','cover-town',0,0,336,105,{fit:'stretch'}),
          // Use the leading ramp of the white opacity strip under the text only.
          node('cover_shade','image',67,0,1310,105,{src:'assets/hero-band.png',fit:'stretch',tint:'#281b10',opacity:.84})
        ],{clip:true}),
        pic('model','building-5',29,11,111,102),
        val('banner_name','天守阁',174,24,167,44,cream,{fontSize:24,align:'right',...shade}),
        val('status','4级',184,69,157,27,gold,{align:'right',...shade})
      ]),
      divider('effects','升级效果'),
      ...sampleGains.map(gain),
      divider('conditions','所需条件'),
      ...sampleNeeds.map(need),
      box('actions',0,0,378,70,[
        box('submit',51,9,276,55,[
          val('submit_title','升级',32,0,104,55,paper,{fontSize:24}),
          val('submit_clock','11 秒',136,0,110,55,paper),
          val('submit_single','升级',0,0,276,55,paper,{fontSize:24,...hide})
        ],{frame:'brush_red',act:'建造-castle'}),
        box('submit_locked',51,9,276,55,[
          val('submit_reason','升级 · 13 秒',0,0,276,55,'#473a2b',{fontSize:24})
        ],{frame:'brush_pale',pe:false,...hide}),
        box('active',20,8,338,54,[
          txt('remaining','营造中　{v}',0,1,338,28,sumi,{mock:{v:'00:36'}}),
          {...bar('progress',6,33,326,10),bg:'#534330',fill:'#c98a3c',fillHi:'#eec274',fillLo:'#a66127'}
        ],hide)
      ]),
      box('foot',0,0,378,9)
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
      id==='service'?box(id+'_paper',0,0,'fill','fill',[],{abs:true,frame:'seal_paper'}):rect(id+'_paper',0,0,'fill','fill','#e5edf2',{abs:true}),
      ...items,box(id+'_foot',0,0,378,12)
    ]),...center,pe:true}
  ]}
}
const service=modal('service',[
  box('service_head',0,0,378,60,[
    val('service_heading','建造加速',50,0,278,60,paper,{fontSize:24}),
    closer('service_back','service_cross')
  ],{frame:'seal_ink'}),
  box('dispatch_gain',0,-54,378,44,[
    node('dispatch_gain_band','image',23,0,332,44,{src:'assets/hero-band.png',tint:'#eea426'}),
    val('dispatch_gain_value','战力',0,0,378,44,cream,{fontSize:24,outline:'#733a1c'})
  ],{abs:true,...hide}),
  box('dispatch_head',0,0,378,60,[
    val('dispatch_name','稻田　1级',50,0,278,60,paper,{fontSize:24}),
    closer('dispatch_close','dispatch_cross'),
    pic('dispatch_close_hand','hand',338,22,48,48,{anim:'bob',...hide})
  ],{frame:'seal_ink',...hide}),
  box('summary',0,0,378,108,[
    banner('summary_back'),
    box('service_tone',18,9,342,89,[
      node('service_shade','image',65,0,1310,89,{src:'assets/hero-band.png',fit:'stretch',tint:'#281b10',opacity:.84})
    ],{clip:true,...hide}),
    pic('summary_pic','build',22,10,123,86),
    val('summary_name','天守阁',137,12,205,83,cream,{fontSize:24,align:'right',...shade}),
    val('summary_detail','守城中　00:59:59',130,13,212,83,paper,{align:'right',...shade,...hide})
  ]),
  box('dispatch_scene',0,0,378,108,[
    banner('dispatch_back','farm'),
    pic('dispatch_icon','building-3',22,10,122,86),
    val('dispatch_site','稻田',139,17,203,45,cream,{fontSize:24,align:'right',...shade}),
    val('dispatch_count','1 / 4',214,59,128,26,paper,{align:'right',...shade})
  ],hide),
  box('posts',0,0,378,107,many(4,i=>box('post_'+i,19+i*87,6,79,92,[
    rect('post_'+i+'_inner',1,1,77,90,'#f0e2c6'),
    txt('post_'+i+'_plus','＋',0,0,79,92,pine,{fontSize:36}),
    box('post_'+i+'_person',1,1,77,90,[
      rect('post_'+i+'_wash',0,0,77,90,'#ae8256'),
      pic('post_'+i+'_pic','mono-ronin',0,0,77,77),
      rect('post_'+i+'_strap',0,69,77,21,'#302117ee'),
      val('post_'+i+'_name','田畑春吉',0,69,77,21,cream)
    ],hide)
  ],{fill:'#c4a678'})),hide),
  ...many(5,i=>box('info_'+i,0,0,378,39,[
    val('info_'+i+'_key',i?'持有勾玉':'剩余时间',24,0,130,39,sumi,{align:'left'}),
    val('info_'+i+'_value',i?'56':'00:08:07',138,0,216,39,sumi,{align:'right'}),
    rect('info_'+i+'_rule',22,38,334,1,line)
  ],{visible:i<2})),
  box('job',0,0,378,42,[
    bar('job_bar',16,5,346,31),
    val('job_time','00:08:07',16,5,346,31,cream,outline)
  ],hide),
  val('service_note','出征会解除防护罩。确定继续？',0,0,378,49,sumi,{pad:[18,2],wrap:true,...hide}),
  box('service_action',0,0,378,68,[
    button('service_go','{v}','quick-castle-4',50,10,278,54,'brush_red',{mock:{v:'1　立即完成'},fontSize:24}),
    // Dispatch is final while this panel remains open. Its read-only strip
    // must not receive taps or dim the caption twice.
    box('assigned_strip',50,10,278,54,[
      val('assigned_caption','已派遣',0,0,278,54,'#473a2b',{fontSize:24})
    ],{frame:'brush_pale',pe:false,...hide}),
    pic('service_gem','gem',76,23,28),
    pic('dispatch_hand','hand',227,22,52,52,{anim:'bob',...hide})
  ]),
  ...['绀青','朱赤','松绿'].map((color,i)=>box('fabric_'+i,0,0,378,53,[
    button('cloth_'+i,'{v}','cloth-'+i,20,4,338,45,'seal_ink',{mock:{v:color}}),
    rect('swatch_'+i,49,14,25,25,['#253949','#bd3527','#368f83'][i])
  ],hide)),
  ...many(5,i=>box('receipt_'+i,0,0,378,48,[
    button('receipt_'+i+'_go','{v}','b-'+i,18,2,342,44,'seal_ink',{mock:{v:'铁山　待确认'}}),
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
