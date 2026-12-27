// World orders and district checkpoints. Hidden order rows collapse in the column.
const ink='#203950', cream='#fff8df', gold='#ffedaa', green='#215e27'
const count=(n,make)=>Array.from({length:n},(_,i)=>make(i))
const side={align:'left'}
function build(page){
  const prefix='world_'+page+'_'
  const node=(id,type,x,y,w,h,props)=>({id:prefix+id,type,x,y,w,h,...props})
  const box=(id,w,h,children,props)=>node(id,'group',0,0,w,h,{children,...props})
  const image=(id,art,x,y,w,h,props)=>node(id,'image',x,y,w,h,{src:'assets/'+art+'.webp',fit:'contain',...props})
  const value=(id,v,x,y,w,h,props)=>node(id,'text',x,y,w,h,{
    text:'{v}',mock:{v},fontSize:12,color:ink,valign:'center',align:'center',...props,
  })
  const button=(id,v,w=212,frame='green',props)=>node(id,'button',0,0,w,48,{
    label:'{v}',mock:{v},frame,fontSize:24,color:cream,outline:'#182533',...props,
  })
  const link=(id,v,props)=>button(id,v,322,'',{fontSize:12,color:'#234d70',outline:null,h:36,...props})
  const row=(id,label,v,props)=>box(id,336,29,[
    value(id+'_key',label,6,0,166,28,side),
    value(id+'_val',v,174,0,156,28,{align:'right'}),
    node(id+'_rule','group',1,28,334,1,{fill:'#b5ad96a8'}),
  ],props)
  const summary=(art,label,note)=>box('summary',336,74,[
    image('icon',art,12,7,60,60),
    value('label',label,83,7,244,31,{fontSize:24,...side}),
    value('description',note,83,39,244,28,{wrap:true,...side}),
  ],{frame:'row'})
  const panel=(title,children)=>({attach:'column',visible:false,z:70,children:[
    box('mask','fill','fill',[],{pe:true,fill:'#061424a0'}),
    box('sheet',380,'hug',[
      box('header',364,49,[
        box('back',51,49,[image('arrow','mono-back',12,9,29,29,{tint:cream})],{pe:true}),
        value('title',title,53,0,305,49,{fontSize:24,color:cream,outline:'#122036',...side}),
      ],{frame:'header'}),
      ...children,
      box('space',336,1,[]),
    ],{pe:true,frame:'panel',x:16,ay:'center',layout:{dir:'column',align:'center',gap:8}}),
  ]})
  if(page==='search')return panel('世界搜索',[
    ...['稻荷村','青竹驿','鹤见港','白川关'].map((v,i)=>{
      const key='site_'+i
      return box(key,336,64,[
        image(key+'_art',['food','wood','iron','iron'][i],11,9,44,44),
        value(key+'_name',v,65,6,205,31,{fontSize:24,color:i?ink:cream,...side}),
        value(key+'_state','守军 '+[85,130,195,265][i],66,35,214,22,{color:i?ink:gold,...side}),
        value(key+'_check','✓',280,5,47,54,{fontSize:36,color:'#b9fa86',visible:!i}),
      ],{pe:true,frame:i?'row':'nav'})
    }),
    button('inspect','查看稻荷村'),
    link('manage','管理小队'),
  ])
  function order(i){
    const k='order_'+i
    return box(k,336,50,[
      image(k+'_icon','siege',6,3,44,44),
      value(k+'_name','一番队 · 行军至稻荷村',57,0,198,27,side),
      value(k+'_time','00:04',257,0,67,27,{align:'right'}),
      node(k+'_bar','bar',57,29,266,11,{max:6,value:2,bg:'#12263b',fill:'#69ae3a',fillHi:'#c2ed81',fillLo:'#36702c',showValue:false}),
    ],{frame:'row',visible:i===0})
  }
  if(page==='order')return panel('稻荷村　2级',[
    order(0),row('power','出阵战力',291),
    button('follow','查看行军'),link('manage','管理小队'),
  ])
  if(page==='campaign')return panel('宿场街 · 1-4',[
    summary('siege','击退守兵','前排两人挡住敌人，后排三人从侧面进攻。'),
    row('power','战力',291),row('gate','天守阁','4 / 3',{visible:false}),
    button('open','出发迎战'),
  ])
  if(page==='duty'){
    const paper='#fff1d2',sumi='#32251e',umber='#705037'
    const report=(id,label)=>box(id,334,42,[
      value(id+'_key',label,9,0,165,41,{color:umber,...side}),
      box(id+'_result',148,41,[
        ...(id==='income'?[image('coin','coin',0,0,23,23)]:[]),
        value(id+'_val','—',0,0,'hug',41,{pad:[8,0,0,0],color:id==='power'?'#a84a25':sumi,align:'right'})
      ],{x:177,layout:{dir:'row',align:'center',justify:'end',gap:4}}),
      node(id+'_rule','group',0,41,334,1,{fill:'#ddc8a7'}),
    ])
    return {attach:'column',visible:false,z:70,children:[
      box('mask','fill','fill',[],{pe:true,fill:'#19110ccc'}),
      box('sheet',376,'hug',[
        box('paper','fill','fill',[],{abs:true,frame:'seal_paper'}),
        box('header',376,62,[
          box('back',56,54,[image('arrow','mono-back',17,15,24,24,{tint:paper})],{x:5,y:4,pe:true}),
          value('title','值班安排',61,0,254,62,{fontSize:24,color:paper}),
          image('crest','crest',332,19,25,25),
        ],{frame:'seal_ink'}),
        box('banner_space',334,14,[]),
        box('summary',334,105,[
          image('landscape','daily-bg',0,-179,334,503,{fit:'stretch',tint:'#b29a80'}),
          // The left fade ends before the text. Clip away the trailing fade
          // so the right edge stays dark under the last line.
          node('wash','image',-176,0,2160,105,{src:'assets/hero-band.png',fit:'stretch',tint:'#2b1f15',opacity:.96}),
          image('icon','building-4',6,15,102,75),
          value('label','奉行所',120,11,206,39,{...side,fontSize:24,color:paper,outline:'#342417'}),
          value('description','捕吏押送，审讯官查案，\n工匠传授手艺。',120,48,201,39,{...side,color:paper,wrap:true}),
        ],{clip:true}),
        report('cells','牢房'),report('guards','在岗家臣'),report('released','已释放'),
        report('income','每八秒入账'),report('power','家臣和步兵战力'),
        box('notice',334,53,[
          value('note','释放过犯人后，可领取最多两小时的离线收入。',0,9,334,36,{
            ...side,wrap:true,pad:[10,0],fill:'#f3e4c5',color:umber
          })
        ]),
        box('actions',334,56,[
          button('roster','职人名册',162,'brush_pine',{h:48,color:paper,outline:null}),
          button('expand','扩建奉行所',162,'brush_red',{h:48,color:paper,outline:null}),
        ],{layout:{dir:'row',align:'center',justify:'center',gap:8}}),
        box('space',334,14,[]),
      ],{pe:true,ax:'center',ay:'center',layout:{dir:'column',align:'center'}}),
    ]}
  }
  if(page==='archive')return panel('烽火楼 · 情报与押送',[
    summary('building-28','烽火在线','城外清剿 2 / 11 街区 · 据点 2 / 4'),
    value('note','烽火楼俯瞰整片赤松与银川河谷，负责侦知赤鬼众动向\n并调度重犯押赴幕府重狱「黑壁狱」。',0,0,324,40,{wrap:true,...side}),
    ...[
      [171,'「刀疤」黑田佐助','奉行所重牢'],
      [133,'少主 · 朝仓义胤','黑壁狱铁牢'],
      [166,'「黑狼」水野源太','黑壁狱铁牢'],
      [126,'「蛮牛」杉山熊藏','黑壁狱重监'],
      [156,'「水獭」谷口右京','黑壁狱押解'],
    ].map(([actor,name,place],i)=>{
      const id='record_'+actor
      return box(id,336,60,[
        box(id+'_art',60,54,[image(id+'_face','agent-'+actor,0,0,60,78)],{x:4,y:3,clip:true,fill:'#344657'}),
        value(id+'_title',name,74,6,157,25,side),
        value(id+'_place',place,75,30,144,22,{color:'#52616b',...side}),
        value(id+'_state',i<2?'已押送归案':'追缉中',225,12,96,36,{color:i<2?green:'#8d3028',align:'right'}),
      ],{frame:'row'})
    }),
    button('wanted','赤鬼六恶悬赏榜',255),
    link('search','周边据点'),
  ])
  const teams=page==='teams'
  const tabs=box('teams',336,53,count(4,i=>{
    const k='team_'+i
    return box(k,'fill',53,[
      value(k+'_name','一二三四'[i]+'番队',0,5,'fill',21,{color:cream,outline:'#182538'}),
      value(k+'_state',i?'鱼鳞阵':'稻荷村',0,26,'fill',20,{color:cream,outline:'#182538'}),
    ],{pe:true,frame:i===1?'gold':'nav'})
  }),{layout:{dir:'row',gap:4}})
  const formation=box('formation',336,60,[
    value('tactic','鱼鳞阵',12,3,207,31,{fontSize:24,...side}),
    value('effect','节省体力',13,33,207,21,side),
    button('change','换阵',93,'blue',{x:234,y:8,h:43}),
  ],{frame:'row'})
  const shared=[
    tabs,row('force','二番队战力',291),formation,
    ...(teams?[button('search','选择据点')]:[]),
    button('add','＋ 新增小队',336,'blue',{h:43,fontSize:12,visible:false}),
  ]
  return teams ? panel('小队编成　4/4',[...count(4,order),...shared]) :
    panel('青竹驿　3级',[
      summary('siege','守军战力 130','制材所每秒多产 3 份木材'),
      ...shared,
      row('load','预期采集','木材 +110',{visible:false}),
      row('duration','行军用时','00:08'),row('energy','体力','96 / 120'),
      value('hint','战力不足，建议先提升武艺或切换阵法',0,0,332,24,{wrap:true,color:'#9c3c2b',visible:false}),
      button('send','出阵 · 体力 10',265),
      button('boost','提升武艺',336,'blue',{h:39,fontSize:12,visible:false}),
      link('other','查看其他据点'),
    ])
}
export const screens=Object.fromEntries(['search','teams','dispatch','order','campaign','duty','archive'].map(page=>['world_'+page,build(page)]))
