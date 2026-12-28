// Projected slots, the retainer tray and the two dispatch actions share the
// same logical combat formation. World anchors follow the existing 3D camera.
const make=(k,type,x,y,w,h,p)=>({id:'road_deploy_'+k,type,x,y,w,h,...p})
const box=(k,x,y,w,h,p)=>make(k,'group',x,y,w,h,p)
const group=(k,x,y,w,h,children,p)=>box(k,x,y,w,h,{children,...p})
const world=(k,x,y,w,h,children,p)=>make(k,'world',x,y,w,h,{pivot:[.5,.5],children,...p})
const cream='#fffbef',ink='#15233a'
const image=(k,x,y,w,h,src,p)=>make(k,'image',x,y,w,h,{src:'assets/'+src+'.webp',fit:'contain',...p})
const fade=(k,x,y,w,h,src,tint)=>make(k,'image',x,y,w,h,{src:'assets/hero-'+src+'.png',tint})
const text=(k,x,y,w,h,text,fontSize=12,color=cream,p)=>make(k,'text',x,y,w,h,{text,fontSize,color,outline:'#14233e',align:'center',valign:'center',...p})
const value=(k,x,y,w,h,value,size=12,color=cream,p)=>text(k,x,y,w,h,'{value}',size,color,{mock:{value},...p})
const btn=(k,x,y,w,h,label,frame,size=24,p)=>make(k,'button',x,y,w,h,{label,frame,fontSize:size,color:cream,outline:ink,...p})
const many=(n,f)=>Array.from({length:n},(_,i)=>f(i))
const hand=(k,x,y)=>image(k,x,y,92,92,'hand',{pivot:[.26,.24],visible:false})
const bottom={ay:'bottom'}
const slots=many(5,i=>world('slot'+i,0,-8,58,52,[],{pe:true,preview:[25+i*10,49]}))
const tags=many(5,i=>{
 const k='tag'+i
 return world(k,0,-4,91,38,[
  fade(k+'_strip',0,10,62,19,'band','#172032d0'),
  image(k+'_class',5,10,19,19,'mono-shield'),
  value(k+'_level',23,9,37,20,'Lv.15'),
  group(k+'_up',57,1,34,36,[
   image(k+'_frame',5,6,24,24,'b-pine',{fit:'stretch'}),
   image(k+'_arrow',9,10,16,16,'mono-upgrade'),
  ],{pe:true}),
 ],{pivot:[.34,.5],preview:[25+i*10,42],clamp:1})
})
const cards=many(6,i=>{
 const k='unit'+i
 return group(k,0,0,89,102,[
  image(k+'_image',2,2,85,98,['b-bust-cut-3','b-road-bust-170','b-bust-cut-4','b-road-bust-153','b-bust-cut-2','b-bust-cut-5'][i],{fit:'stretch'}),
  box(k+'_shade',2,2,85,98,{fill:'#111b2b61'}),
  fade(k+'_fade',2,53,85,47,'fade','#081526ec'),
  image(k+'_class',6,76,21,21,'hero-armor'),
  value(k+'_level',27,74,57,21,'Lv.15'),
  image(k+'_check',65,1,23,23,'b-gear-check'),
  text(k+'_rank',2,2,32,19,'　{count}',12,'#ffe983',{visible:false,fill:'#2a2019',mock:{count:1}}),
  image(k+'_step',3,3,17,17,'b-petal-6-0'),
 ],{frame:'item_blue',pe:true,visible:i<4})
})
export const screens={road_deploy:{visible:false,z:75,attach:'column',children:[
 box('title_band',0,0,412,41,{frame:'header'}),
 group('exit',0,0,48,45,[image('arrow',8,5,34,33,'mono-back')],{pe:true}),
 value('title',52,0,275,41,'宿场街 · 1-1',24,cream,{align:'left'}),
 btn('train',336,2,70,37,'养成','nav',12),box('dot',395,1,12,12,{frame:'badge'}),
 group('buff',5,47,139,44,[
  box('ally_band',14,11,123,23,{fill:'#102748d8'}),
  image('ally',1,1,42,42,'hero-face-0',{frame:'item_blue'}),
  image('ally_icon',45,13,18,18,'mono-sword'),
  value('blue',64,11,52,23,'3,755'),
  text('more',115,10,21,25,'▼'),
 ],{pe:true}),
 group('enemy',268,47,139,44,[
  box('foe_band',1,11,117,23,{fill:'#582b21d8'}),
  value('red',8,11,62,23,'2,923'),
  image('enemy_icon',70,13,18,18,'mono-sword'),
  image('foe',93,1,42,42,'hero-face-4',{frame:'item_silver'}),
 ]),
 group('flag',179,44,54,52,[
  box('flag_cloth',3,3,48,45,{frame:'nav'}),
  value('stage',2,1,50,47,'1',24),
 ]),
 ...slots,...tags,
 group('tray',0,0,412,302,[
  box('foot',0,0,412,302,{fill:'#172337'}),
  box('panel',2,2,408,216,{frame:'panel'}),
  box('filter_band',15,17,382,41,{fill:'#b5a28c'}),
  ...['全部','前排','后排'].map((v,i)=>btn('filter'+i,15+i*127,17,127,41,v,i?'':'nav',24)),
  group('cards',12,71,388,106,cards,{layout:{dir:'row',gap:8,align:'center',justify:'center'}}),
  value('tip',20,186,372,27,'拖拽或点选调换阵位，点原位撤下',12,'#534437',{outline:null}),
  btn('auto',41,238,147,54,'一键上阵','green'),
  btn('start',224,238,147,54,'出战','blue'),
  hand('dispatch_hand',118,216),
 ],bottom),
 world('guide',0,0,34,36,[
  fade('glow',-27,-26,88,88,'glow','#ffb336a6'),
  image('focus',9,10,16,16,'mono-upgrade'),
  hand('hand',6,9),
 ],{preview:[51,40],visible:false}),
 world('ghost',0,-22,60,62,[image('moving',2,1,56,60,'hero-face-3')],{frame:'item_blue',visible:false}),
 box('clear',0,0,'fill','fill',{pe:true,fill:'#050e1b66',visible:false}),
 group('summary',34,101,344,209,[
  value('heading',8,9,328,30,'阵型羁绊　前 2 · 后 2',24),
  ...many(3,i=>group('tier'+i,10,44+i*52,324,48,[
   value('kind'+i,7,2,115,21,'前后呼应',12,'#ffd569',{align:'left'}),
   value('bonus'+i,122,2,192,21,'全队攻+5% · 体+5%',12,cream,{align:'right'}),
   value('req'+i,7,24,310,21,'前排后排各一名',12,cream,{align:'left'}),
  ],{fill:'#173653'})),
 ],{frame:'nav',visible:false}),
]}}
