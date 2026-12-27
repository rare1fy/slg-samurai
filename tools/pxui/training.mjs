// Training queues, barracks prerequisite and treatment.
const ink='#203950', paper='#fff4ce', green='#2e692f'
const make=(page, title, height, content)=>{
  const key='training_'+page+'_'
  const node=(id,type,x,y,w,h,o)=>({id:key+id,type,x,y,w,h,...o})
  const box=(id,x,y,w,h,children,o)=>node(id,'group',x,y,w,h,{children,...o})
  const text=(id,x,y,w,h,text,o)=>node(id,'text',x,y,w,h,{text,align:'center',valign:'center',fontSize:12,color:ink,...o})
  const value=(id,x,y,w,h,v,o)=>text(id,x,y,w,h,'{v}',{mock:{v},...o})
  const art=(id,x,y,w,h,k,o)=>node(id,'image',x,y,w,h,{src:'assets/'+k+'.webp',fit:'contain',...o})
  const btn=(id,x,y,w,h,v,frame='green',o)=>node(id,'button',x,y,w,h,{
    label:'{v}',mock:{v},frame,color:paper,fontSize:24,outline:'#223019',...o,
  })
  const bar=(id,x,y,w,h,value)=>node(id,'bar',x,y,w,h,{
    value,max:100,bg:'#192f44',fill:'#78b444',fillHi:'#b1dd63',fillLo:'#437829',showValue:false,
  })
  const summary=(artKey,mock)=>box('summary',17,65,340,79,[
    art('symbol',19,9,59,59,artKey),
    value('total',87,10,239,36,mock,{fontSize:24}),
    bar('capacity',93,54,226,9,47),
  ],{frame:'row'})
  return {visible:false,attach:'column',z:70,children:[
    box('mask',0,0,'fill','fill',[],{fill:'#08142599',pe:true}),
    box('panel',19,0,374,height,[
      box('head',0,0,374,53,[
        box('back',3,2,52,49,[art('arrow',12,10,29,29,'mono-back',{tint:paper})],{pe:true}),
        text('title',59,1,276,50,title,{fontSize:24,color:paper,align:'left',outline:'#101b36'}),
      ],{frame:'header'}),
      ...content({node,box,text,value,art,btn,bar,summary}),
    ],{frame:'panel',ay:'center',pe:true}),
  ]}
}
export const screens={
  training_drills: make('drills','士兵训练',518,({box,text,value,art,btn,bar,summary})=>[
    summary('hero-sword','足轻 940 / 2000'),
    box('body',17,151,340,'hug',[
      btn('clinic',0,0,340,38,'救治伤兵　60 人','blue',{fontSize:12}),
      box('cost',0,0,340,47,[
        value('batch',4,0,135,47,'训练 200 人',{align:'left'}),
        ...['food','coin'].map((stock,i)=>box(stock,152+i*93,1,91,45,[
          art(stock+'_icon',1,9,28,28,stock),
          value(stock+'_qty',32,1,58,43,i?'铜钱 50':'稻米 25',{align:'left'}),
        ],{pe:true})),
      ]),
      ...Array.from({length:4},(_,i)=>{
        const id='lane_'+i
        return box(id,0,0,340,60,[
          box(id+'_rule',0,0,340,1,[],{fill:'#b8af93'}),
          text(id+'_label',4,2,71,56,'训练场 '+(i+1),{align:'left'}),
          value(id+'_status',75,3,131,27,['训练中　200 人','空闲','足轻 200 人','空闲'][i],{color:green}),
          bar(id+'_progress',79,33,123,10,[54,0,100,0][i]),
          btn(id+'_go',214,8,124,44,['训练中','训练','领取','训练'][i],i===2?'gold':'green'),
          value(id+'_time',74,3,133,27,'00:00:28',{visible:false}),
        ])
      }),
    ],{layout:{dir:'column',gap:4}}),
  ]),
  training_clinic: make('clinic','药师寮',372,({box,text,value,art,btn,summary})=>[
    summary('herb','伤兵 60 / 100'),
    box('stock',18,154,338,44,[
      art('herb_icon',4,6,29,29,'herb'),
      text('stock_title',40,0,136,42,'可用药草',{align:'left'}),
      value('herbs',209,0,123,42,12,{align:'right'}),
    ],{pe:true}),
    box('rule',20,199,334,1,[],{fill:'#b8af93'}),
    text('per',23,202,157,41,'每份药草',{align:'left'}),
    text('effect',188,202,160,41,'救治 20 人',{align:'right'}),
    value('cost',18,249,338,32,'本次消耗药草 3 份',{color:green}),
    btn('go',67,291,240,56,'救治 60 人'),
  ]),
  training_gate: make('gate','士兵训练',365,({value,art,btn})=>[
    art('building',100,57,174,129,'building-31'),
    value('name',12,186,350,39,'足轻长屋',{fontSize:24}),
    value('state',12,231,350,32,'第 5 街区'),
    btn('go',76,283,222,54,'前往街区','gold'),
  ]),
}
