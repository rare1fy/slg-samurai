// Mounted on the same portrait column as the fight and the city.
// Actor and text fields are rebound on every board opening.
const cream='#f9efd9',ink='#282420',red='#a93320',gold='#efcc90'
const n=(k,type,x,y,w,h,opt)=>({id:'warrant_'+k,type,x,y,w,h,...opt})
const group=(k,x,y,w,h,children,props)=>n(k,'group',x,y,w,h,{children,...props})
const pic=(k,key,x,y,w,h,props)=>n(k,'image',x,y,w,h,{src:'assets/'+key+'.webp',fit:'contain',...props})
const text=(k,v,x,y,w,h,color=ink,size=12,props)=>n(k,'text',x,y,w,h,{text:'{v}',mock:{v},align:'center',valign:'center',fontSize:size,color,...props})
const hidden={visible:false},center={ax:'center',ay:'center'},bottom={ay:'bottom'}
const posters=[166,126,156,172,174,176].map((id,i)=>{
 const k='card'+i
 return group(k,12+132*(i%3),9+204*Math.floor(i/3),124,194,[
   group(k+'_pin',57,-4,10,10,[],{frame:'badge'}),
   text(k+'_title','黑狼',2,6,120,33,ink,24),
   group(k+'_art',1,39,122,108,[
    pic(k+'_sun','seal-red',9,0,104,104),
    pic(k+'_face','agent-'+id,-1,-4,124,125)
   ],{clip:true}),
   text(k+'_name','水野源太',2,147,120,24),
   text(k+'_stars','★ ★ ★',2,168,120,21,red),
   text(k+'_stamp','击溃',64,122,57,24,cream,12,{frame:'seal_vermilion',...hidden})
 ],{frame:'seal_paper'})
})
const action=(key,title,act,frame)=>n(key,'button',111,24,190,49,{
 frame,label:title,act,fontSize:24,color:cream,outline:'#341811',...bottom,...hidden})
export const screens={
 warrant_board:{visible:false,z:71,attach:'column',children:[
  group('wall',0,0,'fill','fill',[],{fill:'#301f19',pe:true}),
  group('sky',0,0,'fill',135,[],{fill:'#183733'}),
  group('frame',0,-30,412,535,[
   group('cap',0,0,412,92,[
    text('time','23:59:55',140,0,132,28,cream,12,{frame:'seal_ink'}),
    text('title','赤鬼六恶悬赏榜',32,39,348,56,gold,24,{frame:'seal_ink'}),
    pic('left','lantern',-3,17,43,56),pic('right','lantern',372,17,43,56)
   ]),
   group('posters',0,105,412,413,[
    ...posters,
    group('hits',12,9,124,194,[[32,79],[85,67],[55,104]].map(([x,y],i)=>
     group('hit'+i,x,y,18,18,[group('hole'+i,3,3,12,12,[],{frame:'disc_red'})],{frame:'disc_ivory'})),hidden),
    group('post',12,9,124,194,[pic('hand','hand',72,89,66,66,{anim:'bob'})],{act:'poster',pe:true,...hidden})
   ]),
   group('trim',0,522,412,3,[],{fill:'#80573d'})
  ],center),
  action('accept','揭榜出城','accept','seal_vermilion'),
  action('claim','领取赏金','claim','seal_vermilion'),
  action('trial','立即审讯','trial','seal_vermilion'),
  group('line',0,0,412,138,[
    group('page',0,0,412,139,[],{frame:'seal_paper'}),
    pic('speaker','agent-138',0,-153,168,170),
    text('by','黑濑重信',9,-19,142,36,cream,12,{frame:'seal_ink'}),
    text('quote','大人，守桥的弟兄认出了这张脸。',23,23,366,92,ink,24,{align:'left',valign:'top',wrap:true}),
    text('next','▼',366,110,28,20,red,12,{anim:'bob'})
  ],{...bottom,...hidden}),
  group('advance',0,0,'fill','fill',[],{act:'next',pe:true,...hidden})
 ]},
 warrant_explore:{visible:false,z:71,attach:'column',children:[
  group('scrim',0,0,'fill','fill',[],{pe:true,fill:'#110d0baa'}),
  group('sash',0,0,412,95,[
   pic('map','world',32,-8,106,104),
   text('zone','探索 1 · 宿场街',137,17,253,62,cream,24,{outline:'#25170f'})
  ],{...center,frame:'seal_ink'})
 ]}
}
