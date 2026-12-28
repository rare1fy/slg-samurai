// Road encounters use the same line-up and progression as the district roster.
const cream='#fff5df', pale='#c1d6ec', gold='#ffcc62', ink='#1c2b40'
const many=(n,build)=>Array.from({length:n},(_,i)=>build(i))
function make(area){
 const sid=k=>'road_'+area+'_'+k
 const box=(key,type,x,y,w,h,props)=>({id:sid(key),type,x,y,w,h,...props})
 const group=(key,x,y,w,h,children,props)=>box(key,'group',x,y,w,h,{children,...props})
 const block=(key,x,y,w,h,fill,props)=>box(key,'group',x,y,w,h,{fill,...props})
 const art=(key,x,y,w,h,icon,props)=>box(key,'image',x,y,w,h,{src:'assets/'+icon+'.webp',fit:'contain',...props})
 const fade=(key,x,y,w,h,icon,tint,props)=>box(key,'image',x,y,w,h,{src:'assets/hero-'+icon+'.png',tint,...props})
 // The one-pixel vertical mask has transparent gutters in the shared GL atlas.
 // Clip to its centre so the side portraits fade out all the way to the frame.
 const wash=(key,y,h,tint)=>group(key+'_mask',3,y,378,h,[fade(key,-378*8,0,378*17,h+2,'fade',tint)],{clip:true})
 const text=(key,x,y,w,h,text,fontSize=12,color=cream,props)=>box(key,'text',x,y,w,h,{text,fontSize,color,align:'center',valign:'center',outline:'#112037',...props})
 const value=(key,x,y,w,h,value,size=12,color=cream,props)=>text(key,x,y,w,h,'{value}',size,color,{mock:{value},...props})
 const btn=(key,x,y,w,h,label,frame='blue',props)=>box(key,'button',x,y,w,h,{label,fontSize:24,outline:'#221621',color:cream,frame,...props})
 const action=(key,x,y,w,label,sub,frame='gold')=>btn(key,x,y,w,54,'{label}',frame,{sub:'{sub}',mock:{label,sub},subSize:12,subColor:cream})
 const close=(x,y)=>btn('back',x,y,45,45,'×','',{fontSize:36})
 const mark=(id,x,y)=>block(id,x,y,13,13,'',{frame:'badge',anim:'pulse'})
 const stars=(key,x,y,size)=>group(key,x,y,size*5,size,many(5,i=>art(key+i,i*size,0,size,size,'mono-star',{tint:i?'#8a9db0':'#ffd05d'})))
 const sheet=(width,height,children,props={})=>({visible:false,z:area==='tip'?79:76,attach:'column',children:[
  block('veil',0,0,'fill','fill','#050e1bc5',{pe:true}),
  group('sheet',(412-width)/2,0,width,height,children,{ay:'center',frame:'nav',...props}),
 ]})
 if(area==='action')return {visible:false,z:76,attach:'column',children:[
  group('main',0,0,'fill','fill',[
   ...many(11,i=>box('head'+i,'world',0,0,27,5,{
    visible:i<10,
    fill:'#422929',pivot:[.5,.5],preview:[21+i%5*14,i<5?59:38],clamp:2,children:[
     box('health'+i,'bar',1,1,25,3,{max:100,value:90,showValue:false,bg:'#392222',
      fill:i<5?'#8ce05a':'#ef6459',fillHi:i<5?'#a3e477':'#ff8877',fillLo:i<5?'#73bd45':'#ca4944'}),
    ],
   })),
   // Pooled world labels. Avoid rebuilding the pxui tree in the middle of a volley.
   ...many(20,i=>box('float'+i,'world',0,0,144,28,{
    visible:false,pivot:[.5,.5],children:[
     value('ink'+i,0,0,144,28,'-256',12,cream,{outline:'#241512'}),
    ],
   })),
   group('time',144,8,124,35,[
    fade('time_band',0,0,124,35,'band','#08162aa6'),
    art('clock',14,4,26,26,'clock'),
    value('elapsed',42,0,76,35,'00:09',24),
   ]),
   btn('speed',354,182,50,44,'{value}','gold',{fontSize:12,mock:{value:'1 ×'},ay:'bottom'}),
   btn('skip',354,131,50,44,'跳过','gold',{fontSize:12,ay:'bottom'}),
   group('row',4,16,404,97,many(5,i=>{
    const k='slot'+i,temp=i===4
    return group(k,0,0,55,97,[
     value(k+'_timer',-2,3,59,19,'4.6秒',12,cream,{visible:!temp}),
     group(k+'_body',0,temp?3:23,55,72,[
      block(k+'_frame',0,0,55,55,'',{frame:temp?'item_gold':'item_blue'}),
      art(k+'_face',2,1,51,53,['hero-face-3','hero-face-4','ceremony-aya','agent-153','agent-138'][i]),
      fade(k+'_shade',1,25,53,29,'fade','#10142aee'),
      value(k+'_level',0,35,55,18,temp?'Lv.20':'Lv.15'),
      block(k+'_track',0,57,55,9,'#152031'),
      box(k+'_hp','bar',1,58,53,7,{max:100,value:90,showValue:false,bg:'#efe6d7',fill:'#68b83b',fillHi:'#b7e76b',fillLo:'#478723'}),
     ]),
    ])
   }),{ay:'bottom',layout:{dir:'row',gap:9,justify:'center'}}),
  ]),
 ]}
 if(area==='house')return sheet(384,528,[
  art('scene',3,3,378,522,'hero-veranda',{fit:'stretch'}),
  block('warm',3,3,378,522,'#7a3918a6'),
  fade('halo',0,0,384,393,'glow','#ffb443e0'),
  art('left',3,47,171,206,'hero-bust-3'),
  art('right',207,47,174,206,'hero-bust-4'),
  wash('haze',121,121,'#d28b39'),
  block('backing',3,242,378,148,'#d28b39'),
  art('host',52,122,280,270,'ceremony-aya'),
  wash('mist',282,106,'#db9339'),
  block('foot',3,388,378,137,'#db9339'),
  fade('title_band',3,2,378,56,'band','#351806b2'),
  text('title',14,6,170,42,'赤松酒屋',24,cream,{align:'left'}),
  art('jade',219,12,26,26,'gem'),value('owned',246,12,76,26,'1,200',12,cream,{fill:'#25151dbf'}),
  close(336,3),
  fade('slip_band',79,361,226,36,'band','#3c211bc4'),
  art('slips',137,355,43,43,'hero-slips'),value('tickets',187,361,66,33,6,24),
  action('draw',22,412,164,'寻访一次','招募券 × 1','green'),
  mark('dot',172,409),
  btn('team',198,412,164,54,'查看家臣','gold'),
  value('countdown',8,470,231,34,'下次免费  2天 10:30:45'),
 ])
 if(area==='card')return sheet(384,528,[
  art('scene',3,3,378,522,'hero-veranda',{fit:'stretch'}),
  block('shade',3,3,378,522,'#200f1fc5'),
  fade('halo',7,61,370,379,'glow','#e7914966'),
  close(336,3),
  group('flip',144,158,96,137,[
   block('inset',6,6,84,125,'#1e385b',{frame:'thin'}),
   art('seal',17,31,62,66,'mono-hero',{tint:'#95bce5'}),
   text('hint',4,101,88,26,'轻触翻牌',12,pale),
  ],{frame:'nav',pe:true}),
  group('face',144,158,96,137,[
   art('art',7,5,82,84,'hero-face-4'),
   value('qty',4,71,88,25,'× 10'),
   block('caption',5,96,86,35,'#0d1d389c'),
   value('drop',5,95,86,36,'玄次碎片',12,cream,{wrap:true}),
  ],{frame:'item_blue',visible:false}),
  group('actions',0,386,384,126,[
   value('tickets',68,0,248,31,'招募券 × 5'),
   btn('team',22,41,164,54,'查看家臣','gold'),
   action('draw',198,41,164,'寻访一次','招募券 × 1','green'),
  ],{visible:false}),
 ])
 if(area==='team')return sheet(384,528,[
  text('title',15,3,210,45,'出阵家臣',24,cream,{align:'left'}),close(336,1),
  ...['全部','前排','后排'].map((t,i)=>btn('filter'+i,16+117*i,53,116,44,t,i?'nav':'blue')),
  block('base',8,96,368,345,'#bccee0',{frame:''}),
  group('grid',17,108,350,318,many(5,i=>{
   const k='unit'+i
   return group(k,0,0,83,136,[
    art(k+'_face',2,5,79,90,['hero-face-3','hero-face-4','ceremony-aya','agent-153','agent-138'][i]),
    fade(k+'_shade',2,52,79,81,'fade','#0c1b37e2'),
    value(k+'_name',1,80,81,20,'重信'),
    value(k+'_level',0,98,83,17,'Lv.15'),
    stars(k+'_stars',4,115,15),mark(k+'_dot',70,-3),
   ],{frame:i===1?'item_gold':'item_blue',pe:true})
  }),{layout:{dir:'row',wrap:true,gap:6}}),
  btn('inn',102,455,180,54,'前往酒屋','blue'),
 ])
 if(area==='profile')return sheet(330,566,[
  block('base',3,3,324,560,'#172b43'),
  fade('halo',2,2,326,338,'glow','#779bbaee'),
  art('portrait',24,22,282,318,'hero-bust-3'),
  fade('shade',3,214,324,135,'fade','#182942'),
  value('name',54,6,222,39,'重信',24,gold),close(282,3),
  value('grade',9,40,67,42,'SR',24,gold),
  art('class',24,82,37,37,'hero-sword'),
  fade('power_band',74,261,182,37,'band','#9c5419c7'),
  art('power_icon',102,266,27,27,'sword'),
  value('power',127,261,111,37,'1,128',24,gold),
  btn('prev',0,250,46,55,'‹','',{fontSize:36}),
  btn('next',284,250,46,55,'›','',{fontSize:36}),
  block('stats_bg',22,305,286,115,'#0a1a2bd9'),
  group('attributes',22,305,286,115,[
   value('level',0,1,286,36,'Lv.15',24,gold),
   ...['攻击','体力','战力'].flatMap((t,i)=>[
    art('icon'+i,35+i*95,37,24,23,['sword','mono-shield','mono-sword'][i]),
    text('caption'+i,1+i*95,59,94,20,t,12,pale),
    value('stat'+i,1+i*95,78,94,31,[346,3485,776][i],24),
   ]),
  ]),
  group('ranks',22,305,286,115,[
   stars('star',66,0,30),
   value('progress',0,29,286,18,'本星进度  2 / 6',12,gold),
   ...['攻击','体力','战力'].flatMap((t,i)=>[
    text('rank_label'+i,10,48+i*21,55,20,t),
    value('now'+i,70,48+i*21,72,20,130),
    text('arrow'+i,143,48+i*21,34,20,'→',12,'#89ef68'),
    value('after'+i,184,48+i*21,86,20,158,12,'#89ef68'),
   ]),
  ],{visible:false}),
  group('skill',22,305,286,115,[
   art('skill_art',12,16,56,56,'hero-sword',{frame:'item_blue'}),
   value('technique',76,10,198,28,'燕返斩　Lv.1',12,gold,{align:'left'}),
   value('effect',76,38,198,46,'架住敌刃，反手劈向面前的敌人。',12,cream,{wrap:true,align:'left'}),
   value('bonus',6,83,274,25,'招式伤害 +40%',12,'#9bea91'),
  ],{visible:false}),
  value('guide',9,422,312,27,'长按连续升级',12,pale),
  action('go',88,450,154,'升级','经验 460 / 175'),mark('dot',228,447),
  art('hand',194,427,82,82,'hand',{visible:false,anim:'bob'}),
  art('done_hand',289,15,67,67,'hand',{visible:false,anim:'bob'}),
  ...['属性','星级','技能'].flatMap((t,i)=>[
   btn('tab'+i,9+104*i,516,104,44,t,i?'nav':'blue'),
   ...(i?[mark('tabdot'+i,103+104*i,512)]:[]),
  ]),
 ])
 return sheet(318,227,[
  fade('crown',54,-86,210,142,'glow','#f9c45378'),
  art('crest',119,-53,80,80,'hero-star'),
  text('title',8,26,302,38,'习得新招式',24,gold),
  value('name',10,67,298,34,'燕返斩',24),
  value('message',24,98,270,53,'架住敌刃，反手劈向面前的敌人。',12,pale,{wrap:true}),
  btn('ok',79,163,160,48,'确定','green'),
 ])
}
export const screens=Object.fromEntries(['house','card','team','profile','tip','action'].map(k=>['road_'+k,make(k)]))
