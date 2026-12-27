// Anchored enemy preview. The card height follows one or two rows of actual spoils.
const paper='#fff1d4',ink='#322117',gold='#f7d798',red='#9f2b19'
const n=(id,type,x,y,w,h,p)=>({id:'road_target_'+id,type,x,y,w,h,...p})
const box=(id,x,y,w,h,fill,children=[],props)=>n(id,'group',x,y,w,h,{fill,children,...props})
const pic=(id,x,y,w,h,key)=>n(id,'image',x,y,w,h,{src:'assets/'+key+'.webp',fit:'contain'})
const text=(id,x,y,w,h,v,color=paper,opts)=>n(id,'text',x,y,w,h,{text:'{v}',mock:{v},color,fontSize:12,align:'center',valign:'center',...opts})
const slots=Array.from({length:10},(_,i)=>{
 const k='drop'+i
 return n(k,'group',10+i%5*43,88+Math.floor(i/5)*43,40,40,{
  frame:'item_green',act:'prize',children:[
   pic(k+'_art',2,1,36,36,['star','coin','food','wood','iron'][i%5]),
   text(k+'_rank',-1,-1,42,15,'',paper,{align:'left',outline:ink}),
   text(k+'_count',0,24,39,15,'100',paper,{align:'right',outline:ink})
  ]})
})
export const screens={road_target:{z:49,visible:false,attach:'column',children:[
 n('outside','group',0,0,'fill','fill',{act:'关',pe:true}),
 n('card','world',0,0,232,232,{pivot:[.5,1],preview:[50,62],clamp:3,children:[
  box('rim',0,0,232,220,'#815335',[],{pe:true}),
  box('sheet',2,2,228,216,paper,[],{pe:true}),
  box('head',4,4,224,59,ink,[
   box('frame',5,4,51,51,red,[pic('portrait',1,1,49,49,'agent-126')]),
   text('name',65,3,150,25,'赤鬼头领',paper,{align:'left',fontSize:24}),
   text('clan',66,28,152,12,'赤鬼众　1-1',gold,{align:'left'}),
   pic('weapon',66,41,16,16,'sword'),
   text('power',86,40,129,17,'敌方战力　1,672',paper,{align:'left'})
  ]),
  box('rule_l',12,75,68,1,'#cdac79'),box('rule_r',152,75,68,1,'#cdac79'),
  text('caption',8,63,216,24,'战利品',red),
  ...slots,
  text('warning',9,86,214,36,'山路有伏兵，护住后队！',ink,{visible:false}),
  n('go','button',64,175,104,39,{frame:'gold',act:'进军',fontSize:24,color:paper,outline:ink,label:'{v}',mock:{v:'出战'}}),
  text('arrow',103,213,26,19,'▼',paper,{outline:'#815335'})
 ]})
]}}
